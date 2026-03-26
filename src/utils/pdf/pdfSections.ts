import type { jsPDF } from 'jspdf';
import type { Snapshot, Scenario, CalculationResults, ZoneType, ExportModel } from '../../types';
import { formatCurrency, formatMonths } from '../../constants';
import {
  applyAdjustments,
  calculateAvailableFunds,
  calculateMonthlyCashFlow,
  calculateMonthlyExpenses,
  calculateRunway,
  determineZone,
} from '../calculations';
import {
  type TimelineMilestone,
  type WhatIfResult,
  type ResilienceCheck,
  type HealthStrings,
  ZONE_LABEL,
  COMFORT_BUFFER_MONTHS,
  buildRiskTimeline,
  buildSafeTimeline,
  buildRiskWhatIfs,
  buildSafeResilienceChecks,
  getZoneLabel,
  DEFAULT_HEALTH_STRINGS,
} from '../healthCalculations';
import { PDF, getThemeColors, type PDFAppearance } from './pdfStyles';
import {
  wrapText,
  checkPageBreak,
  formatPDFDate,
  renderZoneLabel,
  drawSeparator,
  renderSectionHeading,
} from './pdfHelpers';

// ============================================
// Header
// ============================================

export function renderHeader(
  doc: jsPDF,
  logoBase64: string,
  y: number,
  appearance: PDFAppearance = 'light'
): number {
  const colors = getThemeColors(appearance);
  const centerX = PDF.layout.pageWidth / 2;

  // Logo
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', centerX - 8, y, 16, 16);
      y += 20;
    } catch {
      y += 4;
    }
  }

  // Brand name
  doc.setFont(PDF.font.bold, 'bold');
  doc.setFontSize(PDF.font.size.title);
  doc.setTextColor(colors.brandPurple);
  doc.text('Easeful', centerX, y, { align: 'center' });
  y += 8;

  // Document title
  doc.setFontSize(PDF.font.size.subtitle);
  doc.setTextColor(colors.textSecondary);
  doc.setFont(PDF.font.regular, 'normal');
  doc.text('Decision Summary', centerX, y, { align: 'center' });
  y += 5;

  // Date
  doc.setFontSize(PDF.font.size.tiny);
  doc.setTextColor(colors.textMuted);
  doc.text(`Generated on ${formatPDFDate()}`, centerX, y, { align: 'center' });
  y += 4;

  // Reset
  doc.setTextColor(colors.text);
  doc.setFontSize(PDF.font.size.body);

  return drawSeparator(doc, y, appearance);
}

// ============================================
// Snapshot (My Current Situation)
// ============================================

export function renderSnapshotSection(
  doc: jsPDF,
  snapshot: Snapshot,
  results: CalculationResults,
  y: number,
  appearance: PDFAppearance = 'light',
  fmt: (v: number) => string = formatCurrency
): number {
  const colors = getThemeColors(appearance);
  y = checkPageBreak(doc, y, 45, appearance);
  y = renderSectionHeading(doc, 'My Current Situation', y, appearance);

  const m = PDF.spacing.margin;
  const lh = PDF.font.size.body * PDF.spacing.lineHeight * 0.35;

  // Zone
  doc.setFontSize(PDF.font.size.body);
  doc.setTextColor(colors.textSecondary);
  doc.text('Zone:', m, y);
  renderZoneLabel(doc, m + 18, y, results.zone, appearance);
  y += lh;

  // Runway
  doc.setTextColor(colors.textSecondary);
  doc.text('Runway:', m, y);
  doc.setTextColor(colors.text);
  doc.setFont(PDF.font.bold, 'bold');
  doc.text(formatMonths(results.runway.realistic), m + 22, y);
  doc.setFont(PDF.font.regular, 'normal');
  y += lh;

  // Cash flow sentence
  const cashFlow = results.monthlyCashFlow.realistic;
  const sign = cashFlow >= 0 ? '+' : '';
  doc.setTextColor(colors.textSecondary);
  doc.text(`Net monthly cash flow: ${sign}${fmt(Math.round(cashFlow))}`, m, y);
  y += lh;

  // Snapshot name
  doc.setFontSize(PDF.font.size.small);
  doc.setTextColor(colors.textMuted);
  doc.text(`Based on "${snapshot.name}"`, m, y);
  y += 4;

  doc.setTextColor(colors.text);
  doc.setFontSize(PDF.font.size.body);

  return y + PDF.spacing.sectionGap;
}

// ============================================
// Scenario Section
// ============================================

export function renderScenarioSection(
  doc: jsPDF,
  scenario: Scenario,
  results: CalculationResults,
  y: number,
  appearance: PDFAppearance = 'light',
  fmt: (v: number) => string = formatCurrency
): number {
  const colors = getThemeColors(appearance);
  y = checkPageBreak(doc, y, 40, appearance);
  y = renderSectionHeading(doc, scenario.name, y, appearance);

  const m = PDF.spacing.margin;
  const lh = PDF.font.size.body * PDF.spacing.lineHeight * 0.35;

  // Description (if exists)
  if (scenario.description) {
    doc.setFontSize(PDF.font.size.small);
    doc.setTextColor(colors.textSecondary);
    const descLines = wrapText(doc, scenario.description, PDF.layout.contentWidth);
    doc.text(descLines, m, y);
    y += descLines.length * (PDF.font.size.small * 0.4) + 3;
    doc.setFontSize(PDF.font.size.body);
  }

  // Zone
  doc.setTextColor(colors.textSecondary);
  doc.text('Zone:', m, y);
  renderZoneLabel(doc, m + 18, y, results.zone, appearance);
  y += lh;

  // Runway
  doc.setTextColor(colors.textSecondary);
  doc.text('Runway:', m, y);
  doc.setTextColor(colors.text);
  doc.setFont(PDF.font.bold, 'bold');
  doc.text(formatMonths(results.runway.realistic), m + 22, y);
  doc.setFont(PDF.font.regular, 'normal');
  y += lh;

  // Cash flow sentence
  const cashFlow = results.monthlyCashFlow.realistic;
  const sign = cashFlow >= 0 ? '+' : '';
  doc.setTextColor(colors.textSecondary);
  const cfText = `Net monthly cash flow: ${sign}${fmt(Math.round(cashFlow))}`;
  doc.text(cfText, m, y);
  y += lh;

  doc.setTextColor(colors.text);

  return y + PDF.spacing.sectionGap - 4;
}

// ============================================
// Comparison (human-readable prose)
// ============================================

export function renderComparisonSection(
  doc: jsPDF,
  scenarioA: Scenario,
  scenarioB: Scenario,
  resultsA: CalculationResults,
  resultsB: CalculationResults,
  y: number,
  appearance: PDFAppearance = 'light',
  fmt: (v: number) => string = formatCurrency
): number {
  const colors = getThemeColors(appearance);
  y = checkPageBreak(doc, y, 50, appearance);
  y = renderSectionHeading(doc, 'Scenario Comparison', y, appearance);

  const m = PDF.spacing.margin;
  const w = PDF.layout.contentWidth;

  const lines: string[] = [];

  // Runway comparison
  const runwayA = resultsA.runway.realistic;
  const runwayB = resultsB.runway.realistic;

  if (runwayA === Infinity && runwayB === Infinity) {
    lines.push(`Both "${scenarioA.name}" and "${scenarioB.name}" show indefinite runway — both are financially sustainable.`);
  } else if (runwayA === Infinity) {
    lines.push(`"${scenarioA.name}" is financially sustainable with indefinite runway, while "${scenarioB.name}" provides approximately ${formatMonths(runwayB)} of runway.`);
  } else if (runwayB === Infinity) {
    lines.push(`"${scenarioB.name}" is financially sustainable with indefinite runway, while "${scenarioA.name}" provides approximately ${formatMonths(runwayA)} of runway.`);
  } else {
    const diff = Math.abs(runwayA - runwayB);
    const longer = runwayA > runwayB ? scenarioA.name : scenarioB.name;
    if (diff < 1) {
      lines.push(`Both scenarios offer a similar runway of approximately ${formatMonths(runwayA)}.`);
    } else {
      lines.push(`"${longer}" extends financial stability approximately ${formatMonths(diff)} longer.`);
    }
  }

  // Zone comparison
  if (resultsA.zone !== resultsB.zone) {
    lines.push(`"${scenarioA.name}" is in the ${ZONE_LABEL[resultsA.zone]} zone, while "${scenarioB.name}" is in the ${ZONE_LABEL[resultsB.zone]} zone.`);
  } else {
    lines.push(`Both scenarios fall in the ${ZONE_LABEL[resultsA.zone]} zone.`);
  }

  // Cash flow comparison
  const cfA = resultsA.monthlyCashFlow.realistic;
  const cfB = resultsB.monthlyCashFlow.realistic;
  const cfDiff = Math.abs(cfA - cfB);
  if (cfDiff > 50) {
    const better = cfA > cfB ? scenarioA.name : scenarioB.name;
    lines.push(`"${better}" has a stronger monthly cash flow by approximately ${fmt(Math.round(cfDiff))}.`);
  }

  // Render paragraphs
  doc.setFontSize(PDF.font.size.body);
  doc.setTextColor(colors.text);

  for (const line of lines) {
    y = checkPageBreak(doc, y, 12, appearance);
    const wrapped = wrapText(doc, line, w);
    doc.text(wrapped, m, y);
    y += wrapped.length * (PDF.font.size.body * 0.4) + 3;
  }

  return y + PDF.spacing.sectionGap - 4;
}

// ============================================
// Range of Outcomes
// ============================================

export function renderOutcomesSection(
  doc: jsPDF,
  scenarios: { scenario: Scenario; results: CalculationResults }[],
  includeWorstCase: boolean,
  y: number,
  appearance: PDFAppearance = 'light'
): number {
  const colors = getThemeColors(appearance);
  y = checkPageBreak(doc, y, 30, appearance);
  y = renderSectionHeading(doc, 'Range of Outcomes', y, appearance);

  const m = PDF.spacing.margin;
  const lh = PDF.font.size.body * PDF.spacing.lineHeight * 0.35;

  for (const { scenario, results } of scenarios) {
    y = checkPageBreak(doc, y, 18, appearance);

    doc.setFont(PDF.font.bold, 'bold');
    doc.setFontSize(PDF.font.size.body);
    doc.setTextColor(colors.text);
    doc.text(scenario.name, m, y);
    y += lh;

    doc.setFont(PDF.font.regular, 'normal');
    doc.setTextColor(colors.textSecondary);

    // Best case
    const best = results.runway.optimistic;
    const realistic = results.runway.realistic;
    doc.text(
      `Best case: ${formatMonths(best)}  ·  Realistic: ${formatMonths(realistic)}`,
      m,
      y
    );
    y += lh;

    // Worst case (opt-in only)
    if (includeWorstCase) {
      const worst = results.runway.pessimistic;
      doc.text(`Worst case: ${formatMonths(worst)}`, m, y);
      y += lh;
    }

    y += 2;
  }

  doc.setTextColor(colors.text);
  return y + PDF.spacing.sectionGap - 6;
}

// ============================================
// Risk Timeline
// ============================================

export function renderRiskTimelineSection(
  doc: jsPDF,
  timeline: TimelineMilestone[],
  y: number,
  appearance: PDFAppearance = 'light'
): number {
  const colors = getThemeColors(appearance);
  y = checkPageBreak(doc, y, 30, appearance);
  y = renderSectionHeading(doc, 'Risk Timeline', y, appearance);

  const m = PDF.spacing.margin;
  const lh = PDF.font.size.body * PDF.spacing.lineHeight * 0.35;

  for (const milestone of timeline) {
    y = checkPageBreak(doc, y, 10, appearance);

    // Marker dot
    const dotColor = milestone.type === 'critical' ? colors.zone.critical
      : milestone.type === 'warning' ? colors.zone.caution
      : milestone.type === 'success' ? colors.zone.safe
      : milestone.zone ? colors.zone[milestone.zone]
      : colors.brandPurple;

    doc.setFillColor(dotColor);
    doc.circle(m + 2, y - 1.5, 1.5, 'F');

    // Label + description
    doc.setFont(PDF.font.bold, 'bold');
    doc.setFontSize(PDF.font.size.body);
    doc.setTextColor(colors.text);
    doc.text(milestone.label, m + 7, y);

    const labelWidth = doc.getTextWidth(milestone.label);
    doc.setFont(PDF.font.regular, 'normal');
    doc.setTextColor(colors.textSecondary);
    doc.text(` — ${milestone.description}`, m + 7 + labelWidth, y);

    y += lh;
  }

  doc.setTextColor(colors.text);
  return y + PDF.spacing.sectionGap - 4;
}

// ============================================
// What Needs to Go Right (What-Ifs / Resilience)
// ============================================

export function renderWhatIfsSection(
  doc: jsPDF,
  whatIfs: WhatIfResult[],
  resilienceChecks: ResilienceCheck[],
  isSafeMode: boolean,
  y: number,
  appearance: PDFAppearance = 'light'
): number {
  const colors = getThemeColors(appearance);
  const items = isSafeMode ? resilienceChecks : whatIfs;
  if (items.length === 0) return y;

  y = checkPageBreak(doc, y, 30, appearance);

  const title = isSafeMode ? 'Resilience Checks' : 'What Needs to Go Right';
  y = renderSectionHeading(doc, title, y, appearance);

  const m = PDF.spacing.margin;
  const w = PDF.layout.contentWidth;

  if (isSafeMode) {
    for (const check of resilienceChecks) {
      y = checkPageBreak(doc, y, 14, appearance);

      doc.setFont(PDF.font.bold, 'bold');
      doc.setFontSize(PDF.font.size.body);
      doc.setTextColor(colors.text);
      doc.text(check.label, m, y);
      y += 4.5;

      doc.setFont(PDF.font.regular, 'normal');
      doc.setTextColor(colors.textSecondary);
      const lines = wrapText(doc, check.description, w);
      doc.text(lines, m, y);
      y += lines.length * (PDF.font.size.body * 0.4) + 4;
    }
  } else {
    for (const whatIf of whatIfs) {
      y = checkPageBreak(doc, y, 10, appearance);

      doc.setFontSize(PDF.font.size.body);
      doc.setTextColor(colors.textSecondary);
      const condText = `${whatIf.condition}: `;
      doc.text(condText, m, y);

      const condWidth = doc.getTextWidth(condText);
      doc.setTextColor(colors.zone[whatIf.zone]);
      doc.setFont(PDF.font.bold, 'bold');
      const resultText = whatIf.runway !== undefined
        ? `${whatIf.label} (${whatIf.runway}mo)`
        : whatIf.label;
      doc.text(resultText, m + condWidth, y);
      doc.setFont(PDF.font.regular, 'normal');
      y += PDF.font.size.body * PDF.spacing.lineHeight * 0.35;
    }
  }

  doc.setTextColor(colors.text);
  return y + PDF.spacing.sectionGap - 4;
}

// ============================================
// Zone Summary
// ============================================

const ZONE_EXPLANATION: Record<ZoneType, string> = {
  safe: 'Your financial situation is stable. You have enough runway and positive or neutral cash flow to sustain this path comfortably.',
  caution: 'You have some time, but it is worth keeping a close eye. Consider building a buffer or adjusting spending if possible.',
  stress: 'Your runway is limited. This is a signal to plan carefully and consider adjustments sooner rather than later.',
  critical: 'Your financial runway is very short. Immediate attention may be needed to avoid running out of resources.',
};

export function renderZoneSummarySection(
  doc: jsPDF,
  zone: ZoneType,
  runway: number,
  y: number,
  appearance: PDFAppearance = 'light'
): number {
  const colors = getThemeColors(appearance);
  y = checkPageBreak(doc, y, 30, appearance);
  y = renderSectionHeading(doc, 'Zone Summary', y, appearance);

  const m = PDF.spacing.margin;
  const w = PDF.layout.contentWidth;

  // Zone badge
  renderZoneLabel(doc, m, y, zone, appearance);
  const labelWidth = doc.getTextWidth(ZONE_LABEL[zone]);
  doc.setTextColor(colors.text);
  doc.setFont(PDF.font.regular, 'normal');
  doc.setFontSize(PDF.font.size.body);
  doc.text(` · ${formatMonths(runway)} runway`, m + labelWidth + 2, y);
  y += 7;

  // Explanation
  doc.setTextColor(colors.textSecondary);
  const lines = wrapText(doc, ZONE_EXPLANATION[zone], w);
  doc.text(lines, m, y);
  y += lines.length * (PDF.font.size.body * 0.4) + 3;

  doc.setTextColor(colors.text);
  return y + PDF.spacing.sectionGap;
}

// ============================================
// Helper: compute all health data for a scenario
// ============================================

export function computeScenarioHealth(
  snapshot: Snapshot,
  scenario: Scenario,
  fmt: (v: number) => string = formatCurrency,
  strings?: HealthStrings
) {
  const adjusted = applyAdjustments(snapshot, scenario);
  const availableFunds = calculateAvailableFunds(adjusted);
  const realisticCashFlow = calculateMonthlyCashFlow(adjusted, 'realistic');
  const realisticExpenses = calculateMonthlyExpenses(adjusted, 'realistic');
  const realisticRunway = calculateRunway(adjusted, 'realistic');
  const currentZone = determineZone(realisticRunway);
  const comfortBufferAmount = realisticExpenses * COMFORT_BUFFER_MONTHS;
  const isSafeMode = currentZone === 'safe';

  const timeline = isSafeMode
    ? buildSafeTimeline(availableFunds, realisticCashFlow, comfortBufferAmount, realisticRunway, fmt, strings)
    : buildRiskTimeline(currentZone, realisticRunway, realisticCashFlow, availableFunds, comfortBufferAmount, strings);

  const whatIfs = isSafeMode ? [] : buildRiskWhatIfs(adjusted, scenario.type, fmt, strings);
  const resilienceChecks = isSafeMode
    ? buildSafeResilienceChecks(realisticCashFlow, realisticExpenses, availableFunds, comfortBufferAmount, fmt, strings)
    : [];

  return { timeline, whatIfs, resilienceChecks, isSafeMode };
}

// ============================================
// Fast health data from stored exportModel
// ============================================

/**
 * Reconstruct PDF health data from stored exportModel without calling applyAdjustments
 * or running any heavy simulations. Drop-in replacement for computeScenarioHealth.
 *
 * Timeline milestones are rebuilt by calling the same builders as computeScenarioHealth,
 * but using stored availableFunds/realisticExpenses instead of recomputing them.
 * What-ifs and resilience are reconstructed inline from stored numeric data + i18n strings.
 */
export function computeScenarioHealthFast(
  exportModel: ExportModel,
  results: CalculationResults,
  fmt: (v: number) => string = formatCurrency,
  strings?: HealthStrings,
): ReturnType<typeof computeScenarioHealth> {
  const s = strings ?? DEFAULT_HEALTH_STRINGS;
  const { availableFunds, realisticExpenses, isSafeMode } = exportModel;
  const comfortBuffer = realisticExpenses * COMFORT_BUFFER_MONTHS;
  const cashFlow = results.monthlyCashFlow.realistic;
  const runway = results.runway.realistic;

  // Timeline: call existing builders with stored values — no applyAdjustments needed
  const timeline = isSafeMode
    ? buildSafeTimeline(availableFunds, cashFlow, comfortBuffer, runway, fmt, s)
    : buildRiskTimeline(results.zone, runway, cashFlow, availableFunds, comfortBuffer, s);

  // What-ifs: inline reconstruction from stored numerics + runtime i18n strings
  const whatIfs: WhatIfResult[] = [];
  if (!isSafeMode && exportModel.whatIfs) {
    const { sideIncome: si, expenseReduction: er } = exportModel.whatIfs;
    if (si) {
      whatIfs.push({
        type: 'side-income',
        amount: si.amount,
        condition: s.sideIncomeCondition.replace('{amount}', fmt(si.amount)),
        zone: si.zone,
        label: getZoneLabel(si.zone, s),
        runway: si.runway !== null ? si.runway : undefined,
      });
    }
    if (er) {
      whatIfs.push({
        type: 'expense-cut',
        amount: er.amount,
        condition: s.expenseDropCondition.replace('{amount}', fmt(er.amount)),
        zone: er.zone,
        label: getZoneLabel(er.zone, s),
        runway: er.runway !== null ? er.runway : undefined,
      });
    }
  }

  // Resilience: inline reconstruction from stored numerics + runtime i18n strings
  const resilienceChecks: ResilienceCheck[] = [];
  if (isSafeMode && exportModel.resilience) {
    const { breakEvenMargin, stressAmount, stressMonthBelowBuffer } = exportModel.resilience;
    resilienceChecks.push({
      label: s.breakEvenMarginLabel,
      description: breakEvenMargin > 0
        ? s.breakEvenCanLose.replace('{amount}', fmt(breakEvenMargin))
        : s.breakEvenAtBreakEven,
      type: 'margin',
    });
    resilienceChecks.push({
      label: s.stressTestLabel,
      description: stressMonthBelowBuffer !== null
        ? s.stressBreaks
            .replace('{amount}', fmt(stressAmount))
            .replace('{month}', String(stressMonthBelowBuffer))
            .replace('{months}', stressMonthBelowBuffer === 1 ? 'month' : 'months')
        : s.stressNotBreached.replace('{amount}', fmt(stressAmount)),
      type: 'stress',
    });
  }

  return { timeline, whatIfs, resilienceChecks, isSafeMode };
}
