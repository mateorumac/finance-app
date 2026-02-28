import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { DarkReport, type DarkReportProps, type PageSpec, type ScenarioWithResults, DEFAULT_PDF_STRINGS } from './DarkReport';
import type { PDFExportOptions } from '../pdfGenerator';
import { getTranslations, type SupportedLocale } from '../../../i18n';
import { loadLogoAsBase64, loadLogoTextAsBase64, loadLogoTextDarkAsBase64, formatPDFDate } from '../pdfHelpers';
import { calculateScenarioResults, calculateRunway, calculateMonthlyCashFlow, determineZone } from '../../calculations';
import { computeScenarioHealth, computeScenarioHealthFast } from '../pdfSections';
import type { HealthStrings } from '../../healthCalculations';
import { formatCurrency } from '../../../constants';

// ─── Utility ──────────────────────────────────────────────────────────────────

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
  return chunks;
}

function midVal(r: { min: number; max: number }): number {
  return (r.min + r.max) / 2;
}

// ─── Page list builder ────────────────────────────────────────────────────────

function buildPageList(options: PDFExportOptions, strings: typeof DEFAULT_PDF_STRINGS, healthStrings?: HealthStrings): PageSpec[] {
  const { selections, snapshot, scenarios } = options;
  const currency = options.currency ?? 'EUR';
  const fmt = (v: number) => formatCurrency(v, currency);

  const selectedScenarios = scenarios.filter(s =>
    selections.scenarioIds.includes(s.id)
  );
  // Use stored results as source of truth; recompute only for legacy rows without results
  const scenarioResults: ScenarioWithResults[] = selectedScenarios.map(s => ({
    scenario: s,
    results: s.results ?? calculateScenarioResults(snapshot, s),
  }));

  // Baseline metrics for cover
  const baseRunway   = calculateRunway(snapshot, 'realistic');
  const baseCashFlow = calculateMonthlyCashFlow(snapshot, 'realistic');
  const baseZone     = determineZone(baseRunway);

  // Snapshot detail values for cover
  const income      = midVal(snapshot.primaryIncome) + midVal(snapshot.sideIncome);
  const expenses    = midVal(snapshot.fixedCosts) + midVal(snapshot.variableCosts) + midVal(snapshot.monthlyDebtPayment);
  const liquidAssets = snapshot.liquidSavings + snapshot.investments * 0.7;

  const pages: PageSpec[] = [];

  // ── Cover (always — includes all snapshot data) ──────────────────────────
  pages.push({
    type:         'cover',
    zone:         baseZone,
    runway:       baseRunway,
    cashFlow:     baseCashFlow,
    income,
    expenses,
    liquidAssets,
    totalDebt:    snapshot.totalDebt,
  });

  // ── Scenarios — up to 6 per page (3 rows × 2 cols in landscape) ─────────
  if (scenarioResults.length > 0) {
    const chunks = chunkArray(scenarioResults, 6);
    chunks.forEach((chunk, idx) => {
      const pageLabel =
        chunks.length > 1
          ? `${strings.scenariosTitle} (${idx + 1}/${chunks.length})`
          : strings.scenariosTitle;
      pages.push({ type: 'scenarios', items: chunk, pageLabel });
    });
  }

  // ── Comparison ──────────────────────────────────────────────────────────
  if (selections.comparison && scenarioResults.length >= 2) {
    pages.push({ type: 'comparison', a: scenarioResults[0], b: scenarioResults[1] });
  }

  // ── Range of Outcomes — paginated to prevent clipping ───────────────────
  // 2-column grid layout: landscape page gives ~596px of card area.
  // Card height ~143px (3 bars) or ~126px (2 bars) → 3 or 4 rows per page.
  if (selections.outcomes && scenarioResults.length > 0) {
    const OUTCOMES_PER_PAGE = selections.includeWorstCase ? 6 : 8;
    const outcomeChunks = chunkArray(scenarioResults, OUTCOMES_PER_PAGE);
    outcomeChunks.forEach((chunk, idx) => {
      const pageLabel = outcomeChunks.length > 1
        ? `${strings.outcomesTitle} (${idx + 1}/${outcomeChunks.length})`
        : strings.outcomesTitle;
      pages.push({
        type:         'outcomes',
        items:        chunk,
        includeWorst: selections.includeWorstCase,
        pageLabel,
      });
    });
  }

  // ── Insights / Timeline / WhatIfs — smart merging ───────────────────────
  let zoneHandled = false;

  if ((selections.riskTimeline || selections.whatIfs) && scenarioResults.length > 0) {
    const primary = scenarioResults[0];
    const health = primary.results.exportModel
      ? computeScenarioHealthFast(primary.results.exportModel, primary.results, fmt, healthStrings)
      : (console.warn('[PDF] exportModel missing for scenario', primary.scenario.id, '— recomputing from snapshot'),
         computeScenarioHealth(snapshot, primary.scenario, fmt, healthStrings));
    const hasWhatIfItems = health.isSafeMode
      ? health.resilienceChecks.length > 0
      : health.whatIfs.length > 0;

    if (selections.riskTimeline && selections.whatIfs && hasWhatIfItems) {
      // Both selected → two-column combined page; zone merged in at bottom if selected
      pages.push({
        type:             'insights',
        milestones:       health.timeline,
        whatIfs:          health.whatIfs,
        resilienceChecks: health.resilienceChecks,
        isSafeMode:       health.isSafeMode,
        ...(selections.zoneSummary && {
          zone:   primary.results.zone,
          runway: primary.results.runway.realistic,
        }),
      });
      if (selections.zoneSummary) zoneHandled = true;

    } else if (selections.riskTimeline && !selections.whatIfs && selections.zoneSummary && scenarioResults.length > 0) {
      // Timeline only + zone selected → stack both on one page
      pages.push({
        type:       'timeline-zone',
        milestones: health.timeline,
        zone:       primary.results.zone,
        runway:     primary.results.runway.realistic,
      });
      zoneHandled = true;

    } else {
      // Separate pages
      if (selections.riskTimeline) {
        pages.push({ type: 'timeline', milestones: health.timeline });
      }
      if (selections.whatIfs && hasWhatIfItems) {
        pages.push({
          type:             'whatifs',
          whatIfs:          health.whatIfs,
          resilienceChecks: health.resilienceChecks,
          isSafeMode:       health.isSafeMode,
        });
      }
    }
  }

  // ── Zone Summary (if not already embedded in timeline-zone) ─────────────
  if (selections.zoneSummary && !zoneHandled && scenarioResults.length > 0) {
    const primary = scenarioResults[0];
    pages.push({
      type:   'zone',
      zone:   primary.results.zone,
      runway: primary.results.runway.realistic,
    });
  }

  return pages;
}

// ─── Filename ─────────────────────────────────────────────────────────────────

function buildFilename(options: PDFExportOptions): string {
  const prefix = options.lang === 'hr' ? 'Sažetak-odluke' : 'Decision-Summary';
  const selected = options.scenarios.filter(s =>
    options.selections.scenarioIds.includes(s.id)
  );
  if (options.context === 'single' && selected.length === 1) {
    const safe = selected[0].name.replace(/[^a-z0-9]/gi, '-').substring(0, 40);
    return `${prefix}-${safe}.pdf`;
  }
  return `${prefix}.pdf`;
}

// ─── html2canvas baseline alignment fix ───────────────────────────────────────
//
// html2canvas measures each font's baseline by appending a hidden test element
// to <body> using line-height:normal.  When a captured element has a different
// line-height (e.g. line-height:1), the measured offset is applied against a
// shorter line box, shifting text ~1 px lower than the browser renders it.
// This produces the persistent dot/label, bar/title, and footer drift.
//
// Solution: immediately before the capture loop, inject a temporary <style>
// that forces line-height:normal on every element inside whatever div
// html2canvas last appended to <body> (its internal clone container).  This
// makes html2canvas's baseline measurement and the clone's own line boxes
// agree, eliminating the drift.  The img rule additionally stabilises image
// vertical-align inside the clone.
//
// The <style> element is removed as soon as all pages are captured so it
// never touches the main app UI.
//
function injectH2CAlignmentFix(): HTMLStyleElement {
  const style = document.createElement('style');
  document.head.appendChild(style);
  style.sheet?.insertRule(
    'body > div:last-child img { display: inline-block !important; }'
  );
  style.sheet?.insertRule(
    'body > div:last-child * { line-height: normal !important; }'
  );
  return style;
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function renderDarkPDF(options: PDFExportOptions): Promise<void> {
  const theme = options.appearance === 'light' ? 'light' : 'dark';

  const [logoBase64, logoTextBase64, date] = await Promise.all([
    loadLogoAsBase64(),
    theme === 'light' ? loadLogoTextDarkAsBase64() : loadLogoTextAsBase64(),
    Promise.resolve(formatPDFDate()),
  ]);

  const lang = options.lang as SupportedLocale | undefined;
  const strings = lang
    ? getTranslations(lang).pdf
    : DEFAULT_PDF_STRINGS;

  const healthStrings = lang ? getTranslations(lang).health as unknown as HealthStrings : undefined;
  const pageSpecs = buildPageList(options, strings, healthStrings);

  // Scenario name resolver: maps stored English names → localized names
  const resolveScenarioName = lang
    ? (() => {
        const t = getTranslations(lang).scenarios;
        const nameMap: Record<string, string> = {
          'Stay at Current Job': t.nameStay,
          'Stay': t.nameStay,
          'Quit Job': t.nameQuit,
          'Quit': t.nameQuit,
          'Quit Job + Side Income': t.nameQuitSide,
          'New Job / Raise': t.nameRaise,
          'Move to a new place': t.nameMove,
          'Buy something big': t.nameBuy,
        };
        return (name: string) => nameMap[name] ?? name;
      })()
    : undefined;

  // Localized month formatter
  const fmtMonths = lang === 'hr'
    ? (months: number): string => {
        if (months < 1) return 'Manje od 1 mj.';
        if (months < 24) return `${Math.round(months)} mj.`;
        return `${(months / 12).toFixed(1)} god.`;
      }
    : undefined;

  // 1. Create hidden off-screen container.
  //    Use top:-9999px (not left:-9999px) so getBoundingClientRect x is 0 —
  //    html2canvas can have coordinate drift when the captured element sits at
  //    a large negative x position.
  const pageBg = theme === 'light' ? '#ffffff' : '#0f0f14';

  const container = document.createElement('div');
  container.style.cssText =
    'position:fixed;left:0;top:-9999px;pointer-events:none;width:1123px;';
  document.body.appendChild(container);

  // 2. Render all pages as a React tree
  const reportProps: DarkReportProps = {
    specs:                pageSpecs,
    logoBase64,
    logoTextBase64,
    date,
    snapshotName:         options.snapshot.name,
    theme,
    currency:             options.currency ?? 'EUR',
    strings,
    resolveScenarioName,
    fmtMonths,
  };

  const root = createRoot(container);
  root.render(createElement(DarkReport, reportProps));

  // 3. Wait for React paint (2× rAF + 200ms settle)
  await new Promise<void>(res =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setTimeout(res, 200))
    )
  );

  // 4. Inject baseline-alignment fix immediately before html2canvas runs
  const h2cStyle = injectH2CAlignmentFix();

  // Capture each page and stitch into landscape PDF
  const pageEls = Array.from(
    container.querySelectorAll<HTMLElement>('[data-pdf-page]')
  );

  // A4 landscape: 297mm × 210mm
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let isFirst = true;

  for (const el of pageEls) {
    const pageEl = (el.firstElementChild as HTMLElement | null) ?? el;

    const canvas = await html2canvas(pageEl, {
      scale:           2,
      useCORS:         true,
      logging:         false,
      backgroundColor: pageBg,
    });

    // JPEG at 0.88 quality: dark radial gradients compress 10-20× better than
    // lossless PNG. Text stays sharp at scale 2. Expected: ~600KB/page vs ~10MB/page.
    if (!isFirst) doc.addPage();
    doc.addImage(canvas.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, 297, 210);
    isFirst = false;
  }

  // 5. Remove injected style immediately after capture, then clean up and save
  h2cStyle.remove();
  root.unmount();
  document.body.removeChild(container);
  doc.save(buildFilename(options));
}
