import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { DarkReport, type DarkReportProps, type PageSpec, type ScenarioWithResults, DEFAULT_PDF_STRINGS } from './DarkReport';
import type { PDFExportOptions } from '../pdfGenerator';
import { getTranslations, type SupportedLocale } from '../../../i18n';
import { loadLogoAsBase64, loadLogoTextAsBase64, loadLogoTextDarkAsBase64, formatPDFDate } from '../pdfHelpers';
import { calculateScenarioResults, calculateRunway, calculateMonthlyCashFlow, calculateMonthlyExpenses, determineZone } from '../../calculations';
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

/** Compound growth: lump sum + optional monthly contributions (mirrors ResultsPage logic) */
function projectValue(principal: number, monthly: number, annualRate: number, years: number): number {
  const n = years * 12;
  const r = annualRate / 12;
  const fvLump = principal * Math.pow(1 + annualRate, years);
  const fvMonthly = monthly > 0
    ? (Math.abs(r) < 0.0001 ? monthly * n : monthly * ((Math.pow(1 + r, n) - 1) / r))
    : 0;
  return fvLump + fvMonthly;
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

  // ── Invest scenario detail pages ────────────────────────────────────────
  const INVEST_YEARS = 5;
  for (const swr of scenarioResults) {
    if (swr.scenario.type !== 'invest') continue;
    const adj = swr.scenario.adjustments as {
      investments?: number; liquidSavings?: number; monthlyInvestment?: number;
    };
    const amount = (adj.investments ?? 0) - (snapshot.investments ?? 0);
    const liquidAfter = adj.liquidSavings ?? 0;
    const monthlyExpenses = calculateMonthlyExpenses(snapshot, 'realistic');
    const bufferMonths = monthlyExpenses > 0 ? liquidAfter / monthlyExpenses : Infinity;
    const assessment: 'safe' | 'borderline' | 'risky' =
      bufferMonths >= 6 ? 'safe' : bufferMonths >= 3 ? 'borderline' : 'risky';
    const monthlyInvestment = adj.monthlyInvestment ?? 0;
    const totalInvested = amount + monthlyInvestment * 12 * INVEST_YEARS;
    const projections = [
      { label: strings.investGoodLabel, rate: strings.investGoodRate, rate_n: 0.07 },
      { label: strings.investAvgLabel,  rate: strings.investAvgRate,  rate_n: 0.035 },
      { label: strings.investPoorLabel, rate: strings.investPoorRate, rate_n: -0.01 },
    ].map(({ label, rate, rate_n }) => {
      const value = projectValue(amount, monthlyInvestment, rate_n, INVEST_YEARS);
      return { label, rate, value, delta: value - totalInvested };
    });
    const netCashFlow = swr.results.monthlyCashFlow.realistic;
    const sustainability: 'safe' | 'tight' | 'risky' =
      netCashFlow >= 0 ? 'safe' : swr.results.runway.realistic > 12 ? 'tight' : 'risky';
    const sustainabilityText = sustainability === 'safe'
      ? strings.investSustainableSafe
      : sustainability === 'tight'
        ? strings.investSustainableTight.replace('{runway}', `${Math.round(swr.results.runway.realistic)} ${strings.monthUnit}`)
        : strings.investSustainableRisky;
    pages.push({
      type: 'invest',
      item: swr,
      metrics: { amount, liquidAfter, bufferMonths, assessment, monthlyInvestment,
        totalInvested, projections, netCashFlow, sustainability, sustainabilityText },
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

const H2C_SCALE = 1.5;

// ─── Profiling helper ─────────────────────────────────────────────────────────

function lap(label: string, t0: number): number {
  const now = performance.now();
  console.log(`[PDF] ${label}: ${(now - t0).toFixed(0)}ms`);
  return now;
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function renderDarkPDF(options: PDFExportOptions): Promise<void> {
  const T_START = performance.now();
  const theme = options.appearance === 'light' ? 'light' : 'dark';

  // ── Step 1: logos (cached after first load) ──────────────────────────────
  let t = performance.now();
  const [logoBase64, logoTextBase64, date] = await Promise.all([
    loadLogoAsBase64(),
    theme === 'light' ? loadLogoTextDarkAsBase64() : loadLogoTextAsBase64(),
    Promise.resolve(formatPDFDate()),
  ]);
  t = lap('Logo loading', t);

  // ── Step 2: build page data (sync; uses exportModel when available) ──────
  const lang = options.lang as SupportedLocale | undefined;
  const strings = lang
    ? getTranslations(lang).pdf
    : DEFAULT_PDF_STRINGS;

  const healthStrings = lang ? getTranslations(lang).health as unknown as HealthStrings : undefined;
  const pageSpecs = buildPageList(options, strings, healthStrings);
  t = lap(`buildPageList (${pageSpecs.length} pages)`, t);

  // Scenario name resolver: maps stored English names → localized names
  const resolveScenarioName = lang
    ? (() => {
        const tr = getTranslations(lang).scenarios;
        const nameMap: Record<string, string> = {
          'Stay at Current Job': tr.nameStay,
          'Stay': tr.nameStay,
          'Quit Job': tr.nameQuit,
          'Quit': tr.nameQuit,
          'Quit Job + Side Income': tr.nameQuitSide,
          'New Job / Raise': tr.nameRaise,
          'Move to a new place': tr.nameMove,
          'Buy something big': tr.nameBuy,
          'Freelance / Self-Employed': tr.nameFreelance,
          'Start Investing': tr.nameInvest,
          'Pay Off Part of Debt': tr.namePayDebt,
          'Emergency Expense': tr.nameEmergency,
        };
        return (name: string) => {
          if (nameMap[name]) return nameMap[name];
          // Percentage-based names: match and substitute {pct}
          const cutMatch = /^Cut expenses \((\d+)%\)$/.exec(name);
          if (cutMatch) return tr.nameCutExpenses.replace('{pct}', cutMatch[1]);
          const reduceMatch = /^Reduced Hours \(−(\d+)%\)$/.exec(name);
          if (reduceMatch) return tr.nameReduceHours.replace('{pct}', reduceMatch[1]);
          const roommateMatch = /^Share Housing \(−(\d+)%\)$/.exec(name);
          if (roommateMatch) return tr.nameRoommate.replace('{pct}', roommateMatch[1]);
          const inflationMatch = /^Inflation \(\+(\d+)%\)$/.exec(name);
          if (inflationMatch) return tr.nameInflation.replace('{pct}', inflationMatch[1]);
          return name;
        };
      })()
    : undefined;

  // Subject resolver: maps stored English names → grammatical subject phrases for conclusion prose
  const PREDEFINED_SUBJECTS_HR: Record<string, string> = {
    'Stay at Current Job':      'Ostanak na poslu',
    'Stay at Job':              'Ostanak na poslu',
    'Stay':                     'Ostanak na poslu',
    'Quit Job':                 'Davanje otkaza',
    'Quit':                     'Davanje otkaza',
    'Quit Job + Side Income':   'Davanje otkaza uz dodatni prihod',
    'New Job / Raise':          'Novi posao ili povišica',
    'Move to a new place':      'Preseljenje',
    'Buy something big':        'Velika kupovina',
    'Freelance / Self-Employed':'Prelazak na freelance',
    'Start Investing':          'Početak investiranja',
    'Pay Off Part of Debt':     'Otplata dijela duga',
    'Emergency Expense':        'Izvanredni trošak',
  };
  const resolveScenarioSubject = lang === 'hr'
    ? (name: string): string => {
        if (PREDEFINED_SUBJECTS_HR[name]) return PREDEFINED_SUBJECTS_HR[name];
        if (/^Cut expenses \(\d+%\)$/.test(name))        return 'Smanjenje troškova';
        if (/^Reduced Hours \(−\d+%\)$/.test(name))      return 'Smanjenje radnog vremena';
        if (/^Share Housing \(−\d+%\)$/.test(name))      return 'Dijeljenje stanovanja';
        if (/^Inflation \(\+\d+%\)$/.test(name))         return 'Rast cijena';
        return `\u201E${name}\u201C`; // „name" (Croatian quotation marks)
      }
    : undefined;

  // Localized month formatter
  const fmtMonths = lang === 'hr'
    ? (months: number): string => {
        if (months < 1) return 'Manje od 1 mj.';
        if (months < 24) return `${Math.round(months)} mj.`;
        return `${(months / 12).toFixed(1)} god.`;
      }
    : undefined;

  const pageBg = theme === 'light' ? '#ffffff' : '#0f0f14';

  const container = document.createElement('div');
  container.style.cssText =
    'position:fixed;left:0;top:-9999px;pointer-events:none;width:1123px;';
  document.body.appendChild(container);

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
    resolveScenarioSubject,
    fmtMonths,
  };

  const root = createRoot(container);
  root.render(createElement(DarkReport, reportProps));

  // Wait for React paint (2× rAF + 200ms settle)
  await new Promise<void>(res =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setTimeout(res, 200))
    )
  );
  t = lap('React render + settle', t);

  // ── Step 4: capture each page ────────────────────────────────────────────
  // Inject baseline-alignment fix immediately before html2canvas runs
  const h2cStyle = injectH2CAlignmentFix();

  const pageEls = Array.from(
    container.querySelectorAll<HTMLElement>('[data-pdf-page]')
  );

  // A4 landscape: 297mm × 210mm
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  let isFirst = true;

  for (let i = 0; i < pageEls.length; i++) {
    const el = pageEls[i];
    const pageEl = (el.firstElementChild as HTMLElement | null) ?? el;

    const tPage = performance.now();
    const canvas = await html2canvas(pageEl, {
      scale:           H2C_SCALE,
      useCORS:         true,
      logging:         false,
      backgroundColor: pageBg,
    });
    const tEncode = performance.now();
    console.log(`[PDF] html2canvas page ${i + 1}/${pageEls.length}: ${(tEncode - tPage).toFixed(0)}ms`);

    // JPEG at 0.88: dark radial gradients compress 10-20× better than PNG.
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    console.log(`[PDF] JPEG encode page ${i + 1}: ${(performance.now() - tEncode).toFixed(0)}ms`);

    if (!isFirst) doc.addPage();
    doc.addImage(dataUrl, 'JPEG', 0, 0, 297, 210);
    isFirst = false;

    // Yield after each page so the UI can repaint (progress indicator) and
    // any concurrent background work (state updates) gets a turn on the thread.
    await new Promise<void>(r => setTimeout(r, 0));
  }

  lap(`Total capture (${pageEls.length} pages)`, t);

  // ── Step 5: cleanup and save ─────────────────────────────────────────────
  h2cStyle.remove();
  root.unmount();
  document.body.removeChild(container);
  doc.save(buildFilename(options));

  console.log(`[PDF] Grand total: ${(performance.now() - T_START).toFixed(0)}ms`);
}
