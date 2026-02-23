import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { DarkReport, type DarkReportProps, type PageSpec, type ScenarioWithResults } from './DarkReport';
import type { PDFExportOptions } from '../pdfGenerator';
import { loadLogoAsBase64, formatPDFDate } from '../pdfHelpers';
import { calculateScenarioResults, calculateRunway, calculateMonthlyCashFlow, determineZone } from '../../calculations';
import { computeScenarioHealth } from '../pdfSections';

// ─── Utility ──────────────────────────────────────────────────────────────────

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
  return chunks;
}

// ─── Page list builder ────────────────────────────────────────────────────────

function buildPageList(options: PDFExportOptions): PageSpec[] {
  const { selections, snapshot, scenarios } = options;

  const selectedScenarios = scenarios.filter(s =>
    selections.scenarioIds.includes(s.id)
  );
  const scenarioResults: ScenarioWithResults[] = selectedScenarios.map(s => ({
    scenario: s,
    results:  calculateScenarioResults(snapshot, s),
  }));

  // Baseline metrics (pure snapshot, no scenario adjustments) for the cover
  const baseRunway   = calculateRunway(snapshot, 'realistic');
  const baseCashFlow = calculateMonthlyCashFlow(snapshot, 'realistic');
  const baseZone     = determineZone(baseRunway);

  const pages: PageSpec[] = [];

  // ── Cover (always present — includes snapshot metrics) ──────────────────
  pages.push({
    type:     'cover',
    zone:     baseZone,
    runway:   baseRunway,
    cashFlow: baseCashFlow,
  });

  // ── Scenarios (4 per page in 2×2 landscape grid) ────────────────────────
  if (scenarioResults.length > 0) {
    const chunks = chunkArray(scenarioResults, 4);
    chunks.forEach((chunk, idx) => {
      const pageLabel =
        chunks.length > 1 ? `Scenarios (${idx + 1}/${chunks.length})` : 'Scenarios';
      pages.push({ type: 'scenarios', items: chunk, pageLabel });
    });
  }

  // ── Comparison ──────────────────────────────────────────────────────────
  if (selections.comparison && scenarioResults.length >= 2) {
    pages.push({
      type: 'comparison',
      a:    scenarioResults[0],
      b:    scenarioResults[1],
    });
  }

  // ── Range of Outcomes ───────────────────────────────────────────────────
  if (selections.outcomes && scenarioResults.length > 0) {
    pages.push({
      type:         'outcomes',
      items:        scenarioResults,
      includeWorst: selections.includeWorstCase,
    });
  }

  // ── Risk Timeline + What Needs to Go Right (smart merge) ────────────────
  // When both are selected and have content → one combined landscape page.
  // When only one is selected → its own page.
  if ((selections.riskTimeline || selections.whatIfs) && scenarioResults.length > 0) {
    const health = computeScenarioHealth(snapshot, scenarioResults[0].scenario);
    const hasWhatIfItems = health.isSafeMode
      ? health.resilienceChecks.length > 0
      : health.whatIfs.length > 0;

    if (selections.riskTimeline && selections.whatIfs && hasWhatIfItems) {
      // Both selected and both have content → combined page
      pages.push({
        type:             'insights',
        milestones:       health.timeline,
        whatIfs:          health.whatIfs,
        resilienceChecks: health.resilienceChecks,
        isSafeMode:       health.isSafeMode,
      });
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

  // ── Zone Summary ────────────────────────────────────────────────────────
  if (selections.zoneSummary && scenarioResults.length > 0) {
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
  const selected = options.scenarios.filter(s =>
    options.selections.scenarioIds.includes(s.id)
  );
  if (options.context === 'single' && selected.length === 1) {
    const safe = selected[0].name.replace(/[^a-z0-9]/gi, '-').substring(0, 40);
    return `Decision-Summary-${safe}.pdf`;
  }
  return 'Decision-Summary.pdf';
}

// ─── Main export ──────────────────────────────────────────────────────────────

export async function renderDarkPDF(options: PDFExportOptions): Promise<void> {
  const [logoBase64, date] = await Promise.all([
    loadLogoAsBase64(),
    Promise.resolve(formatPDFDate()),
  ]);

  const pageSpecs = buildPageList(options);

  // 1. Create hidden off-screen container
  const container = document.createElement('div');
  container.style.cssText =
    'position:fixed;left:-9999px;top:0;pointer-events:none;z-index:-9999;';
  document.body.appendChild(container);

  // 2. Render all pages as a React tree
  const reportProps: DarkReportProps = {
    specs:        pageSpecs,
    logoBase64,
    date,
    snapshotName: options.snapshot.name,
  };

  const root = createRoot(container);
  root.render(createElement(DarkReport, reportProps));

  // 3. Wait for React paint (2× rAF + 200ms settle for fonts/images)
  await new Promise<void>(res =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setTimeout(res, 200))
    )
  );

  // 4. Capture each page and stitch into landscape PDF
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
      backgroundColor: '#0f0f14',
    });

    if (!isFirst) doc.addPage();
    doc.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 297, 210);
    isFirst = false;
  }

  // 5. Clean up
  root.unmount();
  document.body.removeChild(container);

  // 6. Save
  doc.save(buildFilename(options));
}
