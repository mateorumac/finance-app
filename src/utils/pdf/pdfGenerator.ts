import { jsPDF } from 'jspdf';
import type { Snapshot, Scenario } from '../../types';
import { calculateScenarioResults } from '../calculations';
import { formatCurrency } from '../../constants';
import { loadLogoAsBase64 } from './pdfHelpers';
import {
  renderHeader,
  renderSnapshotSection,
  renderScenarioSection,
  renderComparisonSection,
  renderOutcomesSection,
  renderRiskTimelineSection,
  renderWhatIfsSection,
  renderZoneSummarySection,
  computeScenarioHealth,
  computeScenarioHealthFast,
} from './pdfSections';
import { PDF, type PDFAppearance } from './pdfStyles';
import { renderDarkPDF } from './dark/renderDarkPDF';

// ============================================
// Export selections
// ============================================

export interface ExportSelections {
  snapshot: boolean;
  scenarioIds: string[];
  comparison: boolean;
  outcomes: boolean;
  includeWorstCase: boolean;
  riskTimeline: boolean;
  whatIfs: boolean;
  zoneSummary: boolean;
}

export interface PDFExportOptions {
  selections: ExportSelections;
  snapshot: Snapshot;
  scenarios: Scenario[];
  context: 'single' | 'compare';
  appearance: PDFAppearance;
  /** User's currency code, e.g. "USD". Defaults to "EUR" if omitted. */
  currency?: string;
  /** BCP-47 language tag used to localize PDF text, e.g. "hr". */
  lang?: string;
}

// ============================================
// Main generator
// ============================================

export async function generatePDF(options: PDFExportOptions): Promise<void> {
  // Both dark and light use the HTML → html2canvas → jsPDF pipeline.
  // Light mode uses LIGHT_TOKENS + a white page background; the legacy
  // jsPDF vector path is no longer used for either appearance.
  if (options.appearance === 'dark' || options.appearance === 'light') {
    return renderDarkPDF(options);
  }

  const { selections, snapshot, scenarios, context, appearance } = options;
  const currency = options.currency ?? 'EUR';
  const fmt = (v: number) => formatCurrency(v, currency);

  const doc = new jsPDF('p', 'mm', 'a4');
  doc.setFont(PDF.font.regular, 'normal');

  // Load logo
  const logoBase64 = await loadLogoAsBase64();

  let y: number = PDF.spacing.margin;

  // Header
  y = renderHeader(doc, logoBase64, y, appearance);

  // Use stored results as source of truth; recompute only for legacy rows without results
  const selectedScenarios = scenarios.filter(s => selections.scenarioIds.includes(s.id));
  const scenarioResults = selectedScenarios.map(s => ({
    scenario: s,
    results: s.results ?? calculateScenarioResults(snapshot, s),
  }));

  // 1. My Current Situation
  if (selections.snapshot && scenarioResults.length > 0) {
    y = renderSnapshotSection(doc, snapshot, scenarioResults[0].results, y, appearance, fmt);
  }

  // 2. Scenarios
  if (selectedScenarios.length > 0) {
    for (const { scenario, results } of scenarioResults) {
      y = renderScenarioSection(doc, scenario, results, y, appearance, fmt);
    }
  }

  // 3. Comparison
  if (selections.comparison && scenarioResults.length >= 2) {
    y = renderComparisonSection(
      doc,
      scenarioResults[0].scenario,
      scenarioResults[1].scenario,
      scenarioResults[0].results,
      scenarioResults[1].results,
      y,
      appearance,
      fmt
    );
  }

  // 4. Range of Outcomes
  if (selections.outcomes && scenarioResults.length > 0) {
    y = renderOutcomesSection(doc, scenarioResults, selections.includeWorstCase, y, appearance);
  }

  // Compute health data once and reuse for both timeline and what-ifs sections
  const primaryHealth = (() => {
    if (scenarioResults.length === 0) return null;
    const { scenario, results } = scenarioResults[0];
    if (results.exportModel) {
      return computeScenarioHealthFast(results.exportModel, results, fmt);
    }
    console.warn('[PDF] exportModel missing for scenario', scenario.id, '— recomputing from snapshot');
    return computeScenarioHealth(snapshot, scenario, fmt);
  })();

  // 5. Risk Timeline (for first scenario, or most relevant)
  if (selections.riskTimeline && primaryHealth) {
    y = renderRiskTimelineSection(doc, primaryHealth.timeline, y, appearance);
  }

  // 6. What Needs to Go Right
  if (selections.whatIfs && primaryHealth) {
    y = renderWhatIfsSection(
      doc,
      primaryHealth.whatIfs,
      primaryHealth.resilienceChecks,
      primaryHealth.isSafeMode,
      y,
      appearance
    );
  }

  // 7. Zone Summary
  if (selections.zoneSummary && scenarioResults.length > 0) {
    const primary = scenarioResults[0];
    renderZoneSummarySection(
      doc,
      primary.results.zone,
      primary.results.runway.realistic,
      y,
      appearance
    );
  }

  // Save
  const filename = generateFilename(selectedScenarios, context);
  doc.save(filename);
}

function generateFilename(
  scenarios: Scenario[],
  context: 'single' | 'compare'
): string {
  if (context === 'single' && scenarios.length === 1) {
    const safe = scenarios[0].name.replace(/[^a-z0-9]/gi, '-').substring(0, 40);
    return `Decision-Summary-${safe}.pdf`;
  }
  return 'Decision-Summary.pdf';
}
