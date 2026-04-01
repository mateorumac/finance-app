import type { Scenario, CalculationResults, ZoneType } from "../../../types";
import type {
  TimelineMilestone,
  WhatIfResult,
  ResilienceCheck,
} from "../../healthCalculations";
import { createContext, useContext } from "react";
import { formatCurrency, formatMonths } from "../../../constants";
import rArrowSrc from "../../../assets/rArrow.png";
import "./DarkReport.css";

// ─── PDF strings interface and context ────────────────────────────────────────

export interface PdfStrings {
  // Cover
  decisionReport: string; decisionSummary: string; tagline: string;
  financialZone: string; runway: string; netMonthly: string;
  basedOnSnapshot: string; monthlyIncome: string; monthlyExpenses: string;
  liquidAssets: string; totalDebt: string; none: string; indefinite: string;
  runwaySuffix: string; monthUnit: string;
  // Cash flow labels
  monthlySurplus: string; monthlyDeficit: string;
  // Stability snapshot
  riskCritical: string; savingsDepletion: string; riskHigh: string;
  savingsDeclining: string; riskModerate: string; savingsStable: string;
  comfortBuffer: string;
  // Scenario insights
  insightSafeLongTerm: string; insightSafePositiveCF: string; insightSafeAssets: string;
  insightCautionBuffer: string; insightCautionReserve: string;
  insightStressNegCF: string; insightStressRunway: string; insightCritical: string;
  // Scenarios page
  scenariosTitle: string; scenariosSubtitle: string;
  // Comparison page
  comparisonSectionName: string; comparisonTitle: string; comparisonSubtitle: string;
  runwayEqual: string; runwayBothUnlimited: string; runwayApproxEqual: string;
  runwaySimilar: string; cfApproxEqual: string; cfSimilarFlow: string;
  bothScenarios: string; vsZone: string;
  runwayAdvantage: string; monthlyAdvantage: string; financialZoneMetric: string;
  bufferStrength: string; monthlyPosition: string; deltaFromBaseline: string;
  financialZoneFallback: string; structuralConsequence: string;
  // Comparison conclusion templates
  conclusionBetterZone: string; conclusionBothIndefinite: string;
  conclusionAIndefinite: string; conclusionBIndefinite: string;
  conclusionSimilarRunway: string; conclusionLonger: string;
  // Zone labels (badges / metric values)
  zoneLabelSafe: string; zoneLabelCaution: string; zoneLabelStress: string; zoneLabelCritical: string;
  // Zone labels in sentence context (grammatically declined; same as label in EN)
  zoneInSentenceSafe: string; zoneInSentenceCaution: string; zoneInSentenceStress: string; zoneInSentenceCritical: string;
  // Zone explanations
  zoneExplanationSafe: string; zoneExplanationCaution: string;
  zoneExplanationStress: string; zoneExplanationCritical: string;
  // Outcomes page
  outcomesTitle: string; outcomesSubtitle: string; outcomeSpread: string;
  outcomeIndefinite: string; outcomeNone: string; outcomeBestCase: string;
  outcomeRealistic: string; outcomeWorstCase: string; outcomeIdentical: string;
  // Outcome interpretations
  interpIndefinite: string; interpConservativeStable: string; interpLowVolatility: string;
  interpSafeModerate: string; interpSafeStrong: string; interpCautionModerate: string;
  interpCautionWide: string; interpStressModerate: string; interpStressHigh: string;
  interpCritical: string;
  // Timeline
  timelineTitle: string; timelineIntro: string; timelineEmpty: string;
  // WhatIfs / Resilience
  resilienceChecksTitle: string; whatNeedsTitle: string;
  resilienceIntro: string; whatNeedsIntro: string;
  // Combined Insights
  insightsSectionName: string; financialPositionTitle: string; financialPositionSubtitle: string;
  // Timeline+Zone
  riskOverviewSectionName: string;
  // Zone Summary
  zoneSummarySectionName: string; zoneSummaryTitle: string;
  // Invest page
  investSectionName: string; investPageTitle: string; investPageSubtitle: string;
  invest5yrTitle: string; invest5yrSubtitle: string;
  investTotalLabel: string;
  investGoodLabel: string; investAvgLabel: string; investPoorLabel: string;
  investGoodRate: string; investAvgRate: string; investPoorRate: string;
  investReturnsNote: string;
  investLiquidityTitle: string; investLiquiditySubtitle: string;
  investedAmount: string; investLiquidAfter: string;
  investBufferLabel: string; investBufferUnit: string;
  investAssessmentSafe: string; investAssessmentBorderline: string; investAssessmentRisky: string;
  investAssessmentLabel: string;
  investMonthlyTitle: string; investMonthlySubtitle: string;
  investMonthlyAmount: string; investMonthlyCashFlow: string;
  investSustainableSafe: string; investSustainableTight: string; investSustainableRisky: string;
  investSustainabilityLabel: string;
  investNoMonthlyTitle: string; investNoMonthlyDesc: string;
  investZoneLabel: string;
}

export const DEFAULT_PDF_STRINGS: PdfStrings = {
  decisionReport: 'Decision Report',
  decisionSummary: 'Decision Summary',
  tagline: 'A clear overview of your financial position and projected outcomes.',
  financialZone: 'Financial Zone',
  runway: 'Runway',
  netMonthly: 'Net Monthly',
  basedOnSnapshot: 'Based on your snapshot',
  monthlyIncome: 'Monthly Income',
  monthlyExpenses: 'Monthly Expenses',
  liquidAssets: 'Liquid / Investable Assets',
  totalDebt: 'Total Debt',
  none: 'None',
  indefinite: 'Indefinite',
  runwaySuffix: 'runway',
  monthUnit: 'mo',
  monthlySurplus: 'Monthly surplus',
  monthlyDeficit: 'Monthly deficit',
  riskCritical: 'Risk level: Critical',
  savingsDepletion: 'Savings depletion: Active',
  riskHigh: 'Risk level: High',
  savingsDeclining: 'Savings trajectory: Declining',
  riskModerate: 'Risk level: Moderate',
  savingsStable: 'Savings trajectory: Stable',
  comfortBuffer: 'Comfort buffer: {n} months',
  insightSafeLongTerm: 'This path supports long-term financial stability.',
  insightSafePositiveCF: 'Positive cash flow positions this scenario for sustained stability.',
  insightSafeAssets: 'Asset reserves support this path through the projected period.',
  insightCautionBuffer: 'Building a buffer now will reduce long-term financial exposure.',
  insightCautionReserve: 'A stronger reserve would reinforce the resilience of this path.',
  insightStressNegCF: 'Negative cash flow requires adjustment to preserve remaining runway.',
  insightStressRunway: 'Constrained runway warrants early planning to expand available options.',
  insightCritical: 'Immediate stabilization is required.',
  scenariosTitle: 'Scenarios',
  scenariosSubtitle: 'These scenarios illustrate how different decisions impact your financial runway.',
  comparisonSectionName: 'Comparison',
  comparisonTitle: 'Scenario Comparison',
  comparisonSubtitle: 'How these two paths differ in financial structure and outcome.',
  runwayEqual: 'Equal',
  runwayBothUnlimited: 'Both unlimited',
  runwayApproxEqual: '≈ Equal',
  runwaySimilar: 'Similar runway',
  cfApproxEqual: '≈ Equal',
  cfSimilarFlow: 'Similar monthly flow',
  bothScenarios: 'Both scenarios',
  vsZone: 'vs {zone}',
  runwayAdvantage: 'Runway advantage',
  monthlyAdvantage: 'Monthly advantage',
  financialZoneMetric: 'Financial zone',
  bufferStrength: 'Buffer Strength',
  monthlyPosition: 'Monthly Position',
  deltaFromBaseline: 'Delta from baseline',
  financialZoneFallback: 'Financial zone',
  structuralConsequence: 'Structural Consequence',
  conclusionBetterZone: '{betterSubject} maintains a {betterZone} financial position. {worseSubject} places you in the {worseZone} zone, a different risk class that reshapes your financial options over the months ahead.',
  conclusionBothIndefinite: 'Both paths are indefinitely sustainable. {strongerSubject} carries stronger monthly reserves, an advantage that compounds quietly but consistently over time.',
  conclusionAIndefinite: '{aSubject} sustains itself indefinitely. {bSubject} provides approximately {runway} of runway, a defined horizon that limits long-term flexibility.',
  conclusionBIndefinite: '{bSubject} sustains itself indefinitely. {aSubject} provides approximately {runway} of runway, a defined horizon that limits long-term flexibility.',
  conclusionSimilarRunway: 'Both scenarios leave you with nearly identical runway. The real distinction is monthly cash flow, a {cashDiff} gap that compounds in one direction or the other over time.',
  conclusionLonger: '{longerSubject} extends your financial stability by approximately {diff}. This represents a meaningfully wider planning horizon, giving you more time to adapt if circumstances shift.',
  zoneLabelSafe: 'Safe',
  zoneLabelCaution: 'Caution',
  zoneLabelStress: 'Stress',
  zoneLabelCritical: 'Critical',
  zoneInSentenceSafe: 'safe',
  zoneInSentenceCaution: 'caution',
  zoneInSentenceStress: 'stress',
  zoneInSentenceCritical: 'critical',
  zoneExplanationSafe: 'Your financial situation is stable. You have enough runway and positive or neutral cash flow to sustain this path comfortably.',
  zoneExplanationCaution: 'You have some time, but it is worth keeping a close eye. Consider building a buffer or adjusting spending if possible.',
  zoneExplanationStress: 'Your runway is limited. This is a signal to plan carefully and consider adjustments sooner rather than later.',
  zoneExplanationCritical: 'Your financial runway is very short. Immediate attention may be needed to avoid running out of resources.',
  outcomesTitle: 'Range of Outcomes',
  outcomesSubtitle: 'Each scenario shows how your projected runway shifts across optimistic, realistic, and conservative conditions.',
  outcomeSpread: 'Spread',
  outcomeIndefinite: 'Indefinite',
  outcomeNone: 'None',
  outcomeBestCase: 'Best case',
  outcomeRealistic: 'Realistic',
  outcomeWorstCase: 'Worst case',
  outcomeIdentical: 'Best and worst case are identical under current assumptions.',
  interpIndefinite: 'Indefinitely sustainable under realistic conditions.',
  interpConservativeStable: 'Stable even under conservative assumptions.',
  interpLowVolatility: 'Low volatility across projections. Outcomes are tightly clustered.',
  interpSafeModerate: 'Stable with moderate upside. Downside remains well-contained.',
  interpSafeStrong: 'Strong upside potential with manageable downside exposure.',
  interpCautionModerate: 'Moderate variability. Buffer margin warrants ongoing attention.',
  interpCautionWide: 'Wide outcome range. Planning flexibility becomes a key advantage.',
  interpStressModerate: 'Notable downside exposure. Buffer is constrained under pressure.',
  interpStressHigh: 'High downside risk with limited recovery margin.',
  interpCritical: 'Extreme outcome range. Immediate planning attention is advised.',
  timelineTitle: 'Risk Timeline',
  timelineIntro: 'Key financial milestones based on your current trajectory and scenario assumptions.',
  timelineEmpty: 'No milestones for this scenario.',
  resilienceChecksTitle: 'Resilience Checks',
  whatNeedsTitle: 'What Needs to Go Right',
  resilienceIntro: 'Checks to help you sustain your current financial health over time.',
  whatNeedsIntro: 'Key conditions that need to hold for this scenario to work as planned.',
  insightsSectionName: 'Insights',
  financialPositionTitle: 'Financial Position',
  financialPositionSubtitle: 'A clear view of your financial stability and long-term flexibility.',
  riskOverviewSectionName: 'Risk Overview',
  zoneSummarySectionName: 'Zone Summary',
  zoneSummaryTitle: 'Zone Summary',
  investSectionName: 'Investment Analysis',
  investPageTitle: 'Investment Analysis',
  investPageSubtitle: 'A breakdown of the financial impact of this investing scenario.',
  invest5yrTitle: '5-Year Projection',
  invest5yrSubtitle: 'Illustrative growth at different return rates. Not a guarantee.',
  investTotalLabel: 'Total invested over 5 years',
  investGoodLabel: 'Good', investAvgLabel: 'Average', investPoorLabel: 'Poor',
  investGoodRate: '~7% / year', investAvgRate: '~3.5% / year', investPoorRate: '~−1% / year',
  investReturnsNote: 'These are illustrative projections only. Real returns vary and are not guaranteed.',
  investLiquidityTitle: 'Liquidity Impact',
  investLiquiditySubtitle: 'What changes immediately when you move money into investments.',
  investedAmount: 'Amount invested',
  investLiquidAfter: 'Liquid savings remaining',
  investBufferLabel: 'Emergency buffer',
  investBufferUnit: 'months',
  investAssessmentSafe: 'Safe to invest. Your emergency fund stays healthy.',
  investAssessmentBorderline: 'Borderline. Consider investing a slightly smaller amount.',
  investAssessmentRisky: 'Risky. Emergency reserve falls below safe levels.',
  investAssessmentLabel: 'Assessment',
  investMonthlyTitle: 'Monthly Contribution',
  investMonthlySubtitle: 'How your regular investment affects cash flow and runway.',
  investMonthlyAmount: 'Monthly contribution',
  investMonthlyCashFlow: 'Net cash flow',
  investSustainableSafe: 'Sustainable. Fits within income without touching savings.',
  investSustainableTight: 'Manageable, but watch your buffer. Runway: {runway}.',
  investSustainableRisky: 'Too aggressive. Consider a smaller monthly amount.',
  investSustainabilityLabel: 'Monthly sustainability',
  investNoMonthlyTitle: 'One-time investment only',
  investNoMonthlyDesc: 'No monthly contribution was set for this scenario.',
  investZoneLabel: 'Scenario zone',
};

const PdfStringsContext = createContext<PdfStrings>(DEFAULT_PDF_STRINGS);
const usePdfStrings = () => useContext(PdfStringsContext);

// Scenario name resolver: maps stored English names → display names (localized)
type NameResolver = (name: string) => string;
const ScenarioNameContext = createContext<NameResolver>((n: string) => n);
const useScenarioName = () => useContext(ScenarioNameContext);

// Subject resolver: maps scenario names → grammatical subjects for conclusion prose
// Default uses scenarioSubject() (hoisted function declaration below)
const ScenarioSubjectContext = createContext<NameResolver>((n: string) => scenarioSubject(n));
const useScenarioSubject = () => useContext(ScenarioSubjectContext);

// Localized month formatter
type MonthFmt = (months: number) => string;
const MonthFmtContext = createContext<MonthFmt>(formatMonths);
const useFmtMonths = () => useContext(MonthFmtContext);

// Zone label/explanation helpers
function getZoneLabelStr(zone: ZoneType, s: PdfStrings): string {
  switch (zone) {
    case 'safe': return s.zoneLabelSafe;
    case 'caution': return s.zoneLabelCaution;
    case 'stress': return s.zoneLabelStress;
    case 'critical': return s.zoneLabelCritical;
  }
}

function getZoneInSentenceStr(zone: ZoneType, s: PdfStrings): string {
  switch (zone) {
    case 'safe': return s.zoneInSentenceSafe;
    case 'caution': return s.zoneInSentenceCaution;
    case 'stress': return s.zoneInSentenceStress;
    case 'critical': return s.zoneInSentenceCritical;
  }
}

function getZoneExplanation(zone: ZoneType, s: PdfStrings): string {
  switch (zone) {
    case 'safe': return s.zoneExplanationSafe;
    case 'caution': return s.zoneExplanationCaution;
    case 'stress': return s.zoneExplanationStress;
    case 'critical': return s.zoneExplanationCritical;
  }
}

// ─── Theme tokens ─────────────────────────────────────────────────────────────
//
// All color values that vary between dark and light live here.
// CSS-class-based colors (backgrounds, borders, static text) are handled by
// the .dr-theme-light override block in DarkReport.css.
// JS-driven colors (zone pills, bar fills, accent strips) come from ThemeContext.

interface ThemeTokens {
  zoneColor: Record<ZoneType, string>;
  zoneBg: Record<ZoneType, string>;
  /** Brand accent — section bars, default milestone dots, realistic bar fill */
  brand: string;
  /** Surplus / positive cash flow */
  cfPositive: string;
  /** Deficit / negative cash flow */
  cfNegative: string;
  /** Left accent strips on resilience cards [break-even, stress-test] */
  resilienceAccents: readonly [string, string];
  /** Condition label text in what-if cards (non-safe mode) */
  whatIfConditionText: string;
  /** "From" value color in the comparison buffer band */
  bufferFromColor: string;
  /** Status colors for invest assessment/sustainability pills */
  assessmentColors: { safe: string; borderline: string; risky: string };
  isLight: boolean;
}

const DARK_TOKENS: ThemeTokens = {
  zoneColor: { safe: "#6ee7b7", caution: "#fcd34d", stress: "#fdba74", critical: "#fca5a5" },
  zoneBg:    { safe: "#0d2e22", caution: "#2e2a0f", stress: "#2e200f", critical: "#2e1414" },
  brand:     "#8b7cf7",
  cfPositive: "#6ee7b7",
  cfNegative: "#fdba74",
  resilienceAccents: ["#6ee7b7", "#8b7cf7"],
  whatIfConditionText: "#c0bed2",
  bufferFromColor: "#c0bed2",
  assessmentColors: { safe: "#6ee7b7", borderline: "#fcd34d", risky: "#fca5a5" },
  isLight: false,
};

const LIGHT_TOKENS: ThemeTokens = {
  zoneColor: { safe: "#059669", caution: "#b45309", stress: "#c2410c", critical: "#b91c1c" },
  zoneBg:    { safe: "#d1fae5", caution: "#fef3c7", stress: "#ffedd5", critical: "#fee2e2" },
  brand:     "#6d56f0",
  cfPositive: "#059669",
  cfNegative: "#c2410c",
  resilienceAccents: ["#059669", "#6d56f0"],
  whatIfConditionText: "#374151",
  bufferFromColor: "#374151",
  assessmentColors: { safe: "#059669", borderline: "#b45309", risky: "#b91c1c" },
  isLight: true,
};

const ThemeContext = createContext<ThemeTokens>(DARK_TOKENS);
const useTheme = () => useContext(ThemeContext);

// ─── Format context ────────────────────────────────────────────────────────────
// Provides a currency-aware money formatter to all page sub-components.

const FmtContext = createContext<(v: number) => string>(formatCurrency);
const useFmt = () => useContext(FmtContext);

// Zone order for comparison: lower index = financially stronger
const ZONE_ORDER: Record<ZoneType, number> = {
  safe: 0,
  caution: 1,
  stress: 2,
  critical: 3,
};


type BgVariant = "A" | "B" | "C";

// ─── Shared helpers ───────────────────────────────────────────────────────────

function getMilestoneColor(m: TimelineMilestone, tokens: ThemeTokens): string {
  if (m.type === "critical") return tokens.zoneColor.critical;
  if (m.type === "warning") return tokens.zoneColor.caution;
  if (m.type === "success") return tokens.zoneColor.safe;
  if (m.zone) return tokens.zoneColor[m.zone];
  return tokens.brand;
}

// ─── Small shared components ──────────────────────────────────────────────────

function ZoneBadge({ zone }: { zone: ZoneType }) {
  const { zoneColor, zoneBg } = useTheme();
  const s = usePdfStrings();
  return (
    <span
      className="dr-zone-badge"
      style={{ background: zoneBg[zone], color: zoneColor[zone] }}
    >
      <span
        className="dr-zone-badge__dot"
        style={{ background: zoneColor[zone] }}
      />
      <span className="dr-zone-badge__label">{getZoneLabelStr(zone, s)}</span>
    </span>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="dr-section-heading">
      <div className="dr-section-heading__bar" />
      <span className="dr-section-heading__text">{title}</span>
    </div>
  );
}

// ─── PageShell ────────────────────────────────────────────────────────────────

interface PageShellProps {
  bgVariant: BgVariant;
  sectionName: string;
  pageNum: number;
  totalPages: number;
  snapshotName: string;
  /** Combined icon+text logo for the header strip */
  logoTextBase64: string;
  children: React.ReactNode;
}

function PageShell({
  bgVariant,
  sectionName,
  pageNum,
  totalPages,
  snapshotName,
  logoTextBase64,
  children,
}: PageShellProps) {
  return (
    <div className={`dr-page dr-page--bg-${bgVariant.toLowerCase()}`}>
      <div className="dr-header">
        <div className="dr-header__brand">
          {logoTextBase64 && (
            <img
              src={logoTextBase64}
              alt="Easeful"
              className="dr-header__logo-text"
              crossOrigin="anonymous"
            />
          )}
        </div>
        <span className="dr-header__section">{sectionName}</span>
        <span className="dr-header__pager">
          {pageNum} / {totalPages}
        </span>
      </div>

      <div className="dr-content">{children}</div>

      <div className="dr-footer">
        <span className="dr-footer__label">{snapshotName}</span>
      </div>
    </div>
  );
}

// ─── Cover page (landscape split — full snapshot on cover) ────────────────────

interface CoverPageProps {
  /** Combined icon+text logo for the cover page */
  logoTextBase64: string;
  date: string;
  snapshotName: string;
  zone: ZoneType;
  runway: number;
  cashFlow: number;
  income: number;
  expenses: number;
  liquidAssets: number;
  totalDebt: number;
}

function CoverPage({
  logoTextBase64,
  date,
  snapshotName,
  zone,
  runway,
  cashFlow,
  income,
  expenses,
  liquidAssets,
  totalDebt,
}: CoverPageProps) {
  const s = usePdfStrings();
  const fmtMo = useFmtMonths();
  const runwayStr = runway === Infinity ? s.indefinite : fmtMo(runway);
  const cfSign = cashFlow >= 0 ? "+" : "\u2212";
  const fmt = useFmt();
  const cfStr = `${cfSign} ${fmt(Math.abs(Math.round(cashFlow)))} / ${s.monthUnit}`;
  const { cfPositive, cfNegative } = useTheme();
  const cfColor = cashFlow >= 0 ? cfPositive : cfNegative;

  const detailRows = [
    { label: s.monthlyIncome, value: fmt(Math.round(income)) },
    { label: s.monthlyExpenses, value: fmt(Math.round(expenses)) },
    { label: s.liquidAssets, value: fmt(Math.round(liquidAssets)) },
    { label: s.totalDebt, value: totalDebt > 0 ? fmt(totalDebt) : s.none },
  ];

  return (
    <div className="dr-page dr-page--bg-a">
      <div className="dr-cover">
        {/* Logo — icon+text combined (central anchor) */}
        {logoTextBase64 && (
          <img
            src={logoTextBase64}
            alt="Easeful"
            className="dr-cover__logo-text"
            crossOrigin="anonymous"
          />
        )}

        {/* Eyebrow */}
        <div className="dr-cover__eyebrow">{s.decisionReport}</div>

        {/* Hero title */}
        <div className="dr-cover__title">{s.decisionSummary}</div>

        {/* Supporting sentence */}
        <div className="dr-cover__tagline">
          {s.tagline}
        </div>

        {/* Thin purple divider */}
        <div className="dr-cover__divider" />

        {/* Date */}
        <div className="dr-cover__date">{date}</div>

        {/* Hero metrics row */}
        <div className="dr-cover__metric-trio">
          <div className="dr-cover__metric-block">
            <div className="dr-cover__metric-block__label">{s.financialZone}</div>
            <ZoneBadge zone={zone} />
          </div>
          <div className="dr-cover__metric-sep" />
          <div className="dr-cover__metric-block">
            <div className="dr-cover__metric-block__label">{s.runway}</div>
            <div className="dr-cover__metric-block__value">{runwayStr}</div>
          </div>
          <div className="dr-cover__metric-sep" />
          <div className="dr-cover__metric-block">
            <div className="dr-cover__metric-block__label">{s.netMonthly}</div>
            <div
              className="dr-cover__metric-block__value"
              style={{ color: cfColor }}
            >
              {cfStr}
            </div>
          </div>
        </div>

        {/* Snapshot context */}
        <div className="dr-cover__snapshot-ctx">
          <span className="dr-cover__snapshot-ctx__label">
            {s.basedOnSnapshot}
          </span>
          <span className="dr-cover__snapshot-ctx__name">{snapshotName}</span>
        </div>

        {/* Financial breakdown */}
        <div className="dr-cover__detail-table-wrap">
          <div className="dr-detail-table">
            {detailRows.map((row, i) => (
              <div key={i} className="dr-detail-row">
                <span className="dr-detail-row__label">{row.label}</span>
                <span className="dr-detail-row__value">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Scenarios page (CSS grid, up to 6 per page) ──────────────────────────────

export interface ScenarioWithResults {
  scenario: Scenario;
  results: CalculationResults;
  baselineRunway?: number;
}

interface ScenariosPageProps {
  items: ScenarioWithResults[];
  pageLabel: string;
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

// Derives a one-line stability indicator from existing scenario data
function getStabilitySnapshot(
  zone: ZoneType,
  runway: number,
  cashFlow: number,
  s: PdfStrings,
): string {
  if (zone === "critical") return s.riskCritical;
  if (zone === "stress")
    return cashFlow < 0 ? s.savingsDepletion : s.riskHigh;
  if (zone === "caution")
    return cashFlow < 0 ? s.savingsDeclining : s.riskModerate;
  // safe
  if (runway === Infinity) return s.savingsStable;
  return s.comfortBuffer.replace('{n}', String(Math.round(runway)));
}

// Derives a short strategic interpretation from existing scenario data
function getScenarioInsight(
  zone: ZoneType,
  runway: number,
  cashFlow: number,
  s: PdfStrings,
): string {
  if (zone === "safe") {
    if (runway === Infinity && cashFlow > 0) return s.insightSafeLongTerm;
    if (cashFlow > 0) return s.insightSafePositiveCF;
    return s.insightSafeAssets;
  }
  if (zone === "caution") {
    if (cashFlow < 0) return s.insightCautionBuffer;
    return s.insightCautionReserve;
  }
  if (zone === "stress") {
    if (cashFlow < 0) return s.insightStressNegCF;
    return s.insightStressRunway;
  }
  return s.insightCritical;
}

function ScenarioCard({
  item,
  style,
}: {
  item: ScenarioWithResults;
  style?: React.CSSProperties;
}) {
  const { scenario, results, baselineRunway } = item;
  const { zoneColor, cfPositive, cfNegative } = useTheme();
  const fmt = useFmt();
  const s = usePdfStrings();
  const resolveName = useScenarioName();
  const fmtMo = useFmtMonths();
  const runway = results.runway.realistic;
  const cashFlow = results.monthlyCashFlow.realistic;
  const cfColor = cashFlow >= 0 ? cfPositive : cfNegative;
  const runwayStr = runway === Infinity ? s.indefinite : fmtMo(runway);
  const cfLabel = cashFlow >= 0 ? s.monthlySurplus : s.monthlyDeficit;
  const cfValueStr =
    cashFlow >= 0
      ? `+ ${fmt(Math.round(cashFlow))}`
      : `\u2212 ${fmt(Math.abs(Math.round(cashFlow)))}`;


  const delta =
    baselineRunway !== undefined &&
    runway !== Infinity &&
    baselineRunway !== Infinity
      ? runway - baselineRunway
      : null;

  const stability = getStabilitySnapshot(results.zone, runway, cashFlow, s);
  const insight = getScenarioInsight(results.zone, runway, cashFlow, s);

  return (
    <div className="dr-scenario-card" style={style}>
      <div
        className="dr-scenario-card__bar"
        style={{ background: zoneColor[results.zone] }}
      />
      <div className="dr-scenario-card__body">
        {/* A) Header: name + status line */}
        <div className="dr-scenario-card__name">{resolveName(scenario.name)}</div>
        <div className="dr-scenario-card__status-row">
          <ZoneBadge zone={results.zone} />
          <span className="dr-scenario-card__status-sep">•</span>
          <span className="dr-scenario-card__runway-text">
            {runwayStr} {s.runwaySuffix}
            {delta !== null && (
              <span
                className="dr-scenario-card__delta"
                style={{
                  color: delta >= 0 ? zoneColor.safe : zoneColor.stress,
                }}
              >
                {" "}
                {delta >= 0 ? "+" : ""}
                {Math.round(delta)}{s.monthUnit}
              </span>
            )}
          </span>
        </div>

        {/* B) Key Result: surplus/deficit label + colored value */}
        <div className="dr-scenario-card__cashflow">
          <span className="dr-scenario-card__cashflow-label">{cfLabel}</span>
          <span
            className="dr-scenario-card__cashflow-value"
            style={{ color: cfColor }}
          >
            {cfValueStr}
          </span>
        </div>

        {/* C) Stability Snapshot */}
        <div className="dr-scenario-card__stability">{stability}</div>

        {/* D) Interpretive Insight */}
        <div className="dr-scenario-card__insight">{insight}</div>
      </div>
    </div>
  );
}

function ScenariosHeadingBlock() {
  const s = usePdfStrings();
  return (
    <>
      <div className="dr-section-heading">
        <div className="dr-section-heading__bar" style={{ height: "22px" }} />
        <span className="dr-section-heading__text" style={{ fontSize: "26px" }}>
          {s.scenariosTitle}
        </span>
      </div>
      <p className="dr-scenarios-subtitle">{s.scenariosSubtitle}</p>
    </>
  );
}

function ScenariosPage({
  items,
  pageLabel,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: ScenariosPageProps) {
  // 1–2 scenarios: single centered column; 3+ scenarios: 2-column grid
  const cols = items.length <= 2 ? 1 : 2;
  const rows = cols === 1 ? items.length : items.length <= 4 ? 2 : 3;

  // 3-row grids cap at 182px so they don't overflow the content area (682px);
  // 1–2-row grids have room for taller, more spacious cards.
  const rowHeight = rows >= 3 ? 182 : 200;

  const gridStyle: React.CSSProperties = {
    gridTemplateColumns: `repeat(${cols}, 1fr)`,
    gridTemplateRows: `repeat(${rows}, minmax(${rowHeight}px, auto))`,
    // Narrower max-width for single-column so cards don't stretch edge-to-edge
    ...(cols === 1 && { maxWidth: "520px" }),
  };

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={pageLabel}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      {/* Inline heading: 26px scoped to this slide only; shared class stays at 18px */}
      <ScenariosHeadingBlock />
      <div className="dr-scenario-grid" style={gridStyle}>
        {items.map((item, i) => {
          const isLastOdd =
            cols === 2 && items.length % 2 !== 0 && i === items.length - 1;
          return (
            <ScenarioCard
              key={i}
              item={item}
              style={isLastOdd ? { gridColumn: "1 / -1" } : undefined}
            />
          );
        })}
      </div>
    </PageShell>
  );
}

// ─── Comparison page ──────────────────────────────────────────────────────────

// Wraps zone label words in the conclusion text with their zone color
function colorizeZones(text: string, tokens: ThemeTokens, zoneLabelMap: Record<ZoneType, string>): React.ReactNode {
  const entries = Object.entries(zoneLabelMap) as [ZoneType, string][];
  const pattern = new RegExp(`(${entries.map(([, l]) => l).join("|")})`, "gi");
  const parts = text.split(pattern);
  const labelToZone: Record<string, ZoneType> = {};
  for (const [zone, label] of entries) {
    labelToZone[label.toLowerCase()] = zone;
  }
  return parts.map((part, i) => {
    const zone = labelToZone[part.toLowerCase()];
    if (zone) {
      return (
        <span key={i} style={{ color: tokens.zoneColor[zone], fontWeight: 700 }}>
          {part}
        </span>
      );
    }
    return part;
  });
}

interface ComparisonPageProps {
  a: ScenarioWithResults;
  b: ScenarioWithResults;
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

// Maps known predefined scenario names to natural subject phrases (no quotes needed)
const PREDEFINED_SUBJECTS: Record<string, string> = {
  "Stay at Current Job": "Staying at your current job",
  "Stay at Job": "Staying at your current job",
  "Quit Job": "Quitting your job",
  "Quit Job + Side Income": "Quitting your job while keeping side income",
  "New Job / Raise": "Moving to a higher income",
  "Move to a new place": "Moving to a new place",
  "Buy something big": "Making a large purchase",
  "Freelance / Self-Employed": "Switching to freelance work",
  "Start Investing": "Starting to invest",
  "Pay Off Part of Debt": "Paying off debt",
  "Emergency Expense": "Facing an emergency expense",
};

// Returns a natural subject phrase for predefined names; quoted for custom names.
// Percentage-based names are matched by pattern since the value is dynamic.
function scenarioSubject(name: string): string {
  if (PREDEFINED_SUBJECTS[name]) return PREDEFINED_SUBJECTS[name];
  if (/^Cut expenses \(\d+%\)$/.test(name))    return "Reducing your monthly expenses";
  if (/^Reduced Hours \(−\d+%\)$/.test(name))  return "Reducing your work hours";
  if (/^Share Housing \(−\d+%\)$/.test(name))  return "Sharing your housing costs";
  if (/^Inflation \(\+\d+%\)$/.test(name))     return "Factoring in inflation";
  return `"${name}"`;
}

function getComparisonConclusion(
  a: ScenarioWithResults,
  b: ScenarioWithResults,
  fmt: (v: number) => string = formatCurrency,
  s: PdfStrings = DEFAULT_PDF_STRINGS,
  subjectFn: NameResolver = scenarioSubject,
  fmtMo: MonthFmt = formatMonths,
): string {
  const runwayA = a.results.runway.realistic;
  const runwayB = b.results.runway.realistic;
  const cfA = a.results.monthlyCashFlow.realistic;
  const cfB = b.results.monthlyCashFlow.realistic;
  const zoneA = a.results.zone;
  const zoneB = b.results.zone;

  if (zoneA !== zoneB) {
    const betterIsA = ZONE_ORDER[zoneA] < ZONE_ORDER[zoneB];
    const betterSubject = subjectFn(betterIsA ? a.scenario.name : b.scenario.name);
    const worseSubject = subjectFn(betterIsA ? b.scenario.name : a.scenario.name);
    const betterZone = betterIsA ? zoneA : zoneB;
    const worseZone = betterIsA ? zoneB : zoneA;
    return s.conclusionBetterZone
      .replace('{betterSubject}', betterSubject)
      .replace('{betterZone}', getZoneInSentenceStr(betterZone, s))
      .replace('{worseSubject}', worseSubject)
      .replace('{worseZone}', getZoneInSentenceStr(worseZone, s));
  }

  if (runwayA === Infinity && runwayB === Infinity) {
    const strongerSubject = subjectFn(cfA >= cfB ? a.scenario.name : b.scenario.name);
    return s.conclusionBothIndefinite.replace('{strongerSubject}', strongerSubject);
  }

  if (runwayA === Infinity) {
    return s.conclusionAIndefinite
      .replace('{aSubject}', subjectFn(a.scenario.name))
      .replace('{bSubject}', subjectFn(b.scenario.name))
      .replace('{runway}', fmtMo(runwayB));
  }

  if (runwayB === Infinity) {
    return s.conclusionBIndefinite
      .replace('{bSubject}', subjectFn(b.scenario.name))
      .replace('{aSubject}', subjectFn(a.scenario.name))
      .replace('{runway}', fmtMo(runwayA));
  }

  const diff = Math.abs(runwayA - runwayB);
  if (diff < 1) {
    return s.conclusionSimilarRunway
      .replace('{cashDiff}', fmt(Math.round(Math.abs(cfA - cfB))));
  }
  const longerSubject = subjectFn(runwayA > runwayB ? a.scenario.name : b.scenario.name);
  return s.conclusionLonger
    .replace('{longerSubject}', longerSubject)
    .replace('{diff}', fmtMo(Math.round(diff)));
}

function CompactCard({ item }: { item: ScenarioWithResults }) {
  const { scenario, results } = item;
  const { zoneColor, cfPositive, cfNegative } = useTheme();
  const fmt = useFmt();
  const s = usePdfStrings();
  const resolveName = useScenarioName();
  const fmtMo = useFmtMonths();
  const runway = results.runway.realistic;
  const cashFlow = results.monthlyCashFlow.realistic;
  const runwayStr = runway === Infinity ? s.indefinite : fmtMo(runway);
  const cfLabel = cashFlow >= 0 ? s.monthlySurplus : s.monthlyDeficit;
  const cfSign = cashFlow >= 0 ? "+" : "\u2212";
  const cfColor = cashFlow >= 0 ? cfPositive : cfNegative;
  const cfValueStr = `${cfSign} ${fmt(Math.abs(Math.round(cashFlow)))}`;

  return (
    <div className="dr-cmp-card">
      <div
        className="dr-cmp-card__bar"
        style={{ background: zoneColor[results.zone] }}
      />
      <div className="dr-cmp-card__body">
        <div className="dr-cmp-card__name">{resolveName(scenario.name)}</div>
        <div className="dr-cmp-card__status">
          <ZoneBadge zone={results.zone} />
          <span className="dr-cmp-card__runway">{runwayStr} {s.runwaySuffix}</span>
        </div>
        <div className="dr-cmp-card__cf">
          <span className="dr-cmp-card__cf-label">{cfLabel}</span>
          <span className="dr-cmp-card__cf-value" style={{ color: cfColor }}>
            {cfValueStr}
          </span>
        </div>
      </div>
    </div>
  );
}

function ComparisonPage({
  a,
  b,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: ComparisonPageProps) {
  const tokens = useTheme();
  const { zoneColor, brand, cfPositive, cfNegative, bufferFromColor, isLight } = tokens;
  const fmt = useFmt();
  const s = usePdfStrings();
  const resolveName = useScenarioName();
  const subjectFn = useScenarioSubject();
  const fmtMo = useFmtMonths();
  const runwayA = a.results.runway.realistic;
  const runwayB = b.results.runway.realistic;
  const cfA = a.results.monthlyCashFlow.realistic;
  const cfB = b.results.monthlyCashFlow.realistic;
  const zoneA = a.results.zone;
  const zoneB = b.results.zone;

  // ── Metric 1: Runway advantage ─────────────────────────────────────────────
  let runwayVal: string;
  let runwaySub: string;
  let runwayMetricColor: string;

  if (runwayA === Infinity && runwayB === Infinity) {
    runwayVal = s.runwayEqual;
    runwaySub = s.runwayBothUnlimited;
    runwayMetricColor = zoneColor.safe;
  } else if (runwayA === Infinity) {
    runwayVal = s.indefinite;
    runwaySub = resolveName(a.scenario.name);
    runwayMetricColor = zoneColor.safe;
  } else if (runwayB === Infinity) {
    runwayVal = s.indefinite;
    runwaySub = resolveName(b.scenario.name);
    runwayMetricColor = zoneColor.safe;
  } else {
    const diff = Math.abs(runwayA - runwayB);
    if (diff < 1) {
      runwayVal = s.runwayApproxEqual;
      runwaySub = s.runwaySimilar;
      runwayMetricColor = brand;
    } else {
      runwayVal = `+${fmtMo(Math.round(diff))}`;
      runwaySub = resolveName(runwayA > runwayB ? a.scenario.name : b.scenario.name);
      runwayMetricColor = zoneColor.safe;
    }
  }

  // ── Metric 2: Monthly cash flow advantage ──────────────────────────────────
  const cfDiff = Math.abs(cfA - cfB);
  let cfVal: string;
  let cfSub: string;

  if (cfDiff < 50) {
    cfVal = s.cfApproxEqual;
    cfSub = s.cfSimilarFlow;
  } else {
    cfVal = `+ ${fmt(Math.round(cfDiff))}`;
    cfSub = resolveName(cfA > cfB ? a.scenario.name : b.scenario.name);
  }

  // ── Metric 3: Financial zone ───────────────────────────────────────────────
  let zoneVal: string;
  let zoneSub: string;
  let zoneMetricColor: string;

  if (zoneA === zoneB) {
    zoneVal = getZoneLabelStr(zoneA, s);
    zoneSub = s.bothScenarios;
    zoneMetricColor = zoneColor[zoneA];
  } else {
    const betterIsA = ZONE_ORDER[zoneA] < ZONE_ORDER[zoneB];
    const betterZone = betterIsA ? zoneA : zoneB;
    const worseZone = betterIsA ? zoneB : zoneA;
    zoneVal = getZoneLabelStr(betterZone, s);
    zoneSub = s.vsZone.replace('{zone}', getZoneLabelStr(worseZone, s));
    zoneMetricColor = zoneColor[betterZone];
  }

  const conclusion = getComparisonConclusion(a, b, fmt, s, subjectFn, fmtMo);

  // ── Buffer band variables ──────────────────────────────────────────────────
  const bufRunwayA = runwayA === Infinity ? s.indefinite : fmtMo(Math.round(runwayA));
  const bufRunwayB = runwayB === Infinity ? s.indefinite : fmtMo(Math.round(runwayB));
  const posSign = (v: number) => (v >= 0 ? "+" : "\u2212");
  const bufCfA = `${posSign(cfA)} ${fmt(Math.abs(Math.round(cfA)))}`;
  const bufCfB = `${posSign(cfB)} ${fmt(Math.abs(Math.round(cfB)))}`;
  const cfAColor = cfA >= 0 ? cfPositive : cfNegative;
  const cfBColor = cfB >= 0 ? cfPositive : cfNegative;

  // Recovery to baseline: use baselineRunway delta if available, else zone labels
  const baseA = a.baselineRunway;
  const baseB = b.baselineRunway;
  let recoveryColLabel: string;
  let recoveryAVal: string;
  let recoveryBVal: string;
  let recoveryAColor: string;
  let recoveryBColor: string;

  if (
    baseA !== undefined &&
    baseA !== Infinity &&
    runwayA !== Infinity
  ) {
    const deltaA = Math.round(runwayA - baseA);
    const deltaB =
      baseB !== undefined && baseB !== Infinity && runwayB !== Infinity
        ? Math.round(runwayB - baseB)
        : null;
    recoveryColLabel = s.deltaFromBaseline;
    recoveryAVal = `${deltaA >= 0 ? "+" : ""}${deltaA} ${s.monthUnit}`;
    recoveryAColor = deltaA >= 0 ? zoneColor.safe : zoneColor.stress;
    recoveryBVal = deltaB !== null ? `${deltaB >= 0 ? "+" : ""}${deltaB} ${s.monthUnit}` : "—";
    recoveryBColor =
      deltaB !== null
        ? deltaB >= 0
          ? zoneColor.safe
          : zoneColor.stress
        : "#8882a0";
  } else {
    recoveryColLabel = s.financialZoneFallback;
    recoveryAVal = getZoneLabelStr(zoneA, s);
    recoveryBVal = getZoneLabelStr(zoneB, s);
    recoveryAColor = zoneColor[zoneA];
    recoveryBColor = zoneColor[zoneB];
  }

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={s.comparisonSectionName}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      {/* 1. Title — same system as Scenarios */}
      <div className="dr-section-heading">
        <div className="dr-section-heading__bar" style={{ height: "22px" }} />
        <span className="dr-section-heading__text" style={{ fontSize: "26px" }}>
          {s.comparisonTitle}
        </span>
      </div>
      <p className="dr-scenarios-subtitle">
        {s.comparisonSubtitle}
      </p>

      {/* 2. Side-by-side summary cards */}
      <div className="dr-cmp-cards">
        <CompactCard item={a} />
        <CompactCard item={b} />
      </div>

      {/* 3. Difference metrics block */}
      <div className="dr-cmp-metrics">
        <div className="dr-cmp-metric">
          <div
            className="dr-cmp-metric__value"
            style={{ color: runwayMetricColor }}
          >
            {runwayVal}
          </div>
          <div className="dr-cmp-metric__label">{s.runwayAdvantage}</div>
          <div className="dr-cmp-metric__sub">{runwaySub}</div>
        </div>
        <div className="dr-cmp-metric-sep" />
        <div className="dr-cmp-metric">
          <div
            className="dr-cmp-metric__value"
            style={{ color: zoneColor.safe }}
          >
            {cfVal}
          </div>
          <div className="dr-cmp-metric__label">{s.monthlyAdvantage}</div>
          <div className="dr-cmp-metric__sub">{cfSub}</div>
        </div>
        <div className="dr-cmp-metric-sep" />
        <div className="dr-cmp-metric">
          <div
            className="dr-cmp-metric__value"
            style={{ color: zoneMetricColor }}
          >
            {zoneVal}
          </div>
          <div className="dr-cmp-metric__label">{s.financialZoneMetric}</div>
          <div className="dr-cmp-metric__sub">{zoneSub}</div>
        </div>
      </div>

      {/* 4. Financial Buffer Impact — analytical band */}
      <div className="dr-cmp-buffer">
        <div className="dr-cmp-buffer__col">
          <div className="dr-cmp-buffer__label">{s.bufferStrength}</div>
          {bufRunwayA === bufRunwayB ? (
            <div className="dr-cmp-buffer__comparison">
              <span className="dr-cmp-buffer__value" style={{ color: zoneColor.safe }}>
                {bufRunwayA}
              </span>
            </div>
          ) : (
            <div className="dr-cmp-buffer__comparison">
              <span className="dr-cmp-buffer__value" style={{ color: bufferFromColor }}>
                {bufRunwayA}
              </span>
              {isLight
                ? <div className="dr-cmp-buffer__arrow" aria-hidden="true" />
                : <img src={rArrowSrc} alt="" aria-hidden="true" className="dr-cmp-buffer__arrow-img" />}
              <span
                className="dr-cmp-buffer__value"
                style={{ color: runwayB === Infinity || runwayB >= runwayA ? zoneColor.safe : zoneColor.stress }}
              >
                {bufRunwayB}
              </span>
            </div>
          )}
        </div>
        <div className="dr-cmp-buffer__col-sep" />
        <div className="dr-cmp-buffer__col">
          <div className="dr-cmp-buffer__label">{s.monthlyPosition}</div>
          <div className="dr-cmp-buffer__comparison">
            <span className="dr-cmp-buffer__value" style={{ color: cfAColor }}>
              {bufCfA}
            </span>
            {isLight
  ? <div className="dr-cmp-buffer__arrow" aria-hidden="true" />
  : <img src={rArrowSrc} alt="" aria-hidden="true" className="dr-cmp-buffer__arrow-img" />}
            <span className="dr-cmp-buffer__value" style={{ color: cfBColor }}>
              {bufCfB}
            </span>
          </div>
        </div>
        <div className="dr-cmp-buffer__col-sep" />
        <div className="dr-cmp-buffer__col">
          <div className="dr-cmp-buffer__label">{recoveryColLabel}</div>
          {recoveryAVal === recoveryBVal ? (
            <div className="dr-cmp-buffer__comparison">
              <span className="dr-cmp-buffer__value" style={{ color: recoveryAColor }}>
                {recoveryAVal}
              </span>
            </div>
          ) : (
            <div className="dr-cmp-buffer__comparison">
              <span className="dr-cmp-buffer__value" style={{ color: recoveryAColor }}>
                {recoveryAVal}
              </span>
              {isLight
                ? <div className="dr-cmp-buffer__arrow" aria-hidden="true" />
                : <img src={rArrowSrc} alt="" aria-hidden="true" className="dr-cmp-buffer__arrow-img" />}
              <span className="dr-cmp-buffer__value" style={{ color: recoveryBColor }}>
                {recoveryBVal}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 5. Structural Consequence — editorial statement */}
      <div className="dr-cmp-statement">
        <div className="dr-cmp-statement__eyebrow">{s.structuralConsequence}</div>
        <div className="dr-cmp-statement__text">{colorizeZones(conclusion, tokens, { safe: s.zoneInSentenceSafe, caution: s.zoneInSentenceCaution, stress: s.zoneInSentenceStress, critical: s.zoneInSentenceCritical })}</div>
      </div>
    </PageShell>
  );
}

// ─── Range of Outcomes page ───────────────────────────────────────────────────

interface OutcomesPageProps {
  items: ScenarioWithResults[];
  includeWorst: boolean;
  pageLabel: string;
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function OutcomeBar({
  label,
  months,
  maxMonths,
  color,
  isRealistic = false,
}: {
  label: string;
  months: number;
  maxMonths: number;
  color: string;
  isRealistic?: boolean;
}) {
  const s = usePdfStrings();
  const fmtMo = useFmtMonths();
  const pct =
    months === Infinity ? 100 : Math.min(100, (months / maxMonths) * 100);
  const display = months === Infinity ? s.outcomeIndefinite : fmtMo(months);
  return (
    <div className={`dr-outcome-bar-row${isRealistic ? " dr-outcome-bar-row--realistic" : ""}`}>
      <span className={`dr-outcome-bar-label${isRealistic ? " dr-outcome-bar-label--realistic" : ""}`}>
        {label}
      </span>
      <div className={`dr-outcome-bar-track${isRealistic ? " dr-outcome-bar-track--realistic" : ""}`}>
        <div
          className="dr-outcome-bar-fill"
          style={{ width: `${pct}%`, background: color, opacity: isRealistic ? 1 : 0.5 }}
        />
      </div>
      <span className={`dr-outcome-bar-value${isRealistic ? " dr-outcome-bar-value--realistic" : ""}`}>
        {display}
      </span>
    </div>
  );
}


// One-sentence executive interpretation based on spread magnitude and zone
function getOutcomeInterpretation(
  optimistic: number,
  realistic: number,
  pessimistic: number,
  zone: ZoneType,
  s: PdfStrings,
): string {
  if (realistic === Infinity) return s.interpIndefinite;
  if (pessimistic === Infinity) return s.interpConservativeStable;
  const finiteOpt = optimistic === Infinity ? realistic * 1.5 : optimistic;
  const spread = finiteOpt - pessimistic;
  if (spread <= 3) return s.interpLowVolatility;
  if (zone === "safe") {
    return spread <= 12 ? s.interpSafeModerate : s.interpSafeStrong;
  }
  if (zone === "caution") {
    return spread <= 12 ? s.interpCautionModerate : s.interpCautionWide;
  }
  if (zone === "stress") {
    return spread <= 12 ? s.interpStressModerate : s.interpStressHigh;
  }
  return s.interpCritical;
}

function OutcomesPage({
  items,
  includeWorst,
  pageLabel,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: OutcomesPageProps) {
  const { zoneColor, brand } = useTheme();
  const s = usePdfStrings();
  const resolveName = useScenarioName();
  const fmtMo = useFmtMonths();
  const allFinite = items
    .flatMap(({ results }) => [
      results.runway.optimistic,
      results.runway.realistic,
      ...(includeWorst ? [results.runway.pessimistic] : []),
    ])
    .filter((v) => v !== Infinity);
  const maxMonths = Math.max(...allFinite, 1);

  // Sort by zone stability (safe first), then by spread tightness
  const sorted = [...items].sort((a, b) => {
    const zoneDiff = ZONE_ORDER[a.results.zone] - ZONE_ORDER[b.results.zone];
    if (zoneDiff !== 0) return zoneDiff;
    const sA =
      a.results.runway.optimistic === Infinity
        ? 999
        : a.results.runway.optimistic - a.results.runway.pessimistic;
    const sB =
      b.results.runway.optimistic === Infinity
        ? 999
        : b.results.runway.optimistic - b.results.runway.pessimistic;
    return sA - sB;
  });

  const isOddCount = sorted.length % 2 !== 0;

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={pageLabel}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <div className="dr-section-heading">
        <div className="dr-section-heading__bar" style={{ height: "22px" }} />
        <span className="dr-section-heading__text" style={{ fontSize: "26px" }}>
          {s.outcomesTitle}
        </span>
      </div>
      <p className="dr-scenarios-subtitle">
        {s.outcomesSubtitle}
      </p>
      <div className="dr-outcomes-grid">
        {sorted.map(({ scenario, results }, idx) => {
          const { optimistic, realistic, pessimistic } = results.runway;
          const isLastOdd = isOddCount && idx === sorted.length - 1;

          // Show a single Realistic bar when all values are identical
          const allIdentical =
            optimistic === realistic &&
            (!includeWorst || realistic === pessimistic);

          const spreadRaw =
            optimistic !== Infinity && pessimistic !== Infinity
              ? Math.max(0, Math.round(optimistic - pessimistic))
              : null;
          const spreadDisplay =
            spreadRaw === null
              ? s.outcomeIndefinite
              : spreadRaw === 0
                ? s.outcomeNone
                : fmtMo(spreadRaw);

          return (
            <div
              key={scenario.id}
              className={`dr-card dr-outcomes-card${isLastOdd ? " dr-outcomes-card--full" : ""}`}
              style={{ borderTop: `3px solid ${zoneColor[results.zone]}` }}
            >
              <div className="dr-outcomes-card-header">
                <div className="dr-outcomes-scenario-name">{resolveName(scenario.name)}</div>
                <div className="dr-outcomes-spread">
                  <span className="dr-outcomes-spread__label">{s.outcomeSpread}</span>
                  <span className="dr-outcomes-spread__value">{spreadDisplay}</span>
                </div>
              </div>

              {allIdentical ? (
                <>
                  <OutcomeBar
                    label={s.outcomeRealistic}
                    months={realistic}
                    maxMonths={maxMonths}
                    color={brand}
                    isRealistic
                  />
                  <div className="dr-outcomes-identical-note">
                    {s.outcomeIdentical}
                  </div>
                </>
              ) : (
                <>
                  <OutcomeBar
                    label={s.outcomeBestCase}
                    months={optimistic}
                    maxMonths={maxMonths}
                    color={zoneColor.safe}
                  />
                  <OutcomeBar
                    label={s.outcomeRealistic}
                    months={realistic}
                    maxMonths={maxMonths}
                    color={brand}
                    isRealistic
                  />
                  {includeWorst && (
                    <OutcomeBar
                      label={s.outcomeWorstCase}
                      months={pessimistic}
                      maxMonths={maxMonths}
                      color={zoneColor.stress}
                    />
                  )}
                </>
              )}

              <div className="dr-outcomes-interpretation">
                {getOutcomeInterpretation(optimistic, realistic, pessimistic, results.zone, s)}
              </div>
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}

// ─── Risk Timeline page (standalone) ─────────────────────────────────────────

interface TimelinePageProps {
  milestones: TimelineMilestone[];
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

// ─── Horizontal milestone list (Combined Insights slide only) ─────────────────

function HorizontalMilestoneList({ milestones }: { milestones: TimelineMilestone[] }) {
  const tokens = useTheme();
  if (milestones.length === 0) return null;
  return (
    <div className="dr-h-timeline">
      {milestones.map((m, i) => {
        const color = getMilestoneColor(m, tokens);
        const isFirst = i === 0;
        const isLast = i === milestones.length - 1;
        return (
          <div key={i} className="dr-h-timeline__item">
            <div className="dr-h-timeline__dot-row">
              {/* Left half-line: hidden on first item */}
              <div
                className="dr-h-timeline__half-line"
                style={{ visibility: isFirst ? "hidden" : undefined }}
              />
              <div className="dr-h-timeline__dot" style={{ background: color }} />
              {/* Right half-line: hidden on last item */}
              <div
                className="dr-h-timeline__half-line"
                style={{ visibility: isLast ? "hidden" : undefined }}
              />
            </div>
            <div className="dr-h-timeline__item-label">{m.label}</div>
            <div className="dr-h-timeline__item-desc">{m.description}</div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Resilience checks / what-ifs row (Combined Insights slide only) ──────────

function InsightsMiddleSection({
  isSafeMode,
  resilienceChecks,
  whatIfs,
}: {
  isSafeMode: boolean;
  resilienceChecks: ResilienceCheck[];
  whatIfs: WhatIfResult[];
}) {
  const { resilienceAccents, zoneColor, whatIfConditionText } = useTheme();
  const s = usePdfStrings();

  if (isSafeMode) {
    return (
      <div className="dr-h-resilience">
        {resilienceChecks.slice(0, 2).map((check, i) => (
          <div
            key={i}
            className="dr-h-resilience__item"
            style={{ borderLeft: `3px solid ${resilienceAccents[i] ?? resilienceAccents[1]}` }}
          >
            <div className="dr-h-resilience__label">{check.label}</div>
            <div className="dr-h-resilience__desc">{check.description}</div>
          </div>
        ))}
      </div>
    );
  }

  const items = whatIfs.slice(0, 4);
  // Single what-if: collapse to one centred column so the card doesn't
  // sit alone in the left half of a two-column grid.
  const gridStyle: React.CSSProperties = items.length === 1
    ? { gridTemplateColumns: '1fr', maxWidth: 440 }
    : {};

  return (
    <div className="dr-h-resilience" style={gridStyle}>
      {items.map((wi, i) => (
        <div
          key={i}
          className="dr-h-resilience__item"
          style={{ borderLeft: `3px solid ${zoneColor[wi.zone]}` }}
        >
          {/* Condition — what has to change */}
          <div className="dr-h-resilience__label" style={{ color: whatIfConditionText }}>
            {wi.condition}
          </div>
          {/* Outcome — always shown: zone label + runway (or Indefinite) */}
          <div
            className="dr-h-resilience__desc"
            style={{ color: zoneColor[wi.zone], fontWeight: 600 }}
          >
            {wi.label}
            {' · '}
            {wi.runway !== undefined ? `${wi.runway} ${s.monthUnit}` : s.outcomeIndefinite}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

function MilestoneList({ milestones }: { milestones: TimelineMilestone[] }) {
  const tokens = useTheme();
  const s = usePdfStrings();
  return (
    <div className="dr-timeline-list">
      {milestones.map((m, i) => {
        const color = getMilestoneColor(m, tokens);
        const isLast = i === milestones.length - 1;
        return (
          <div key={i} className="dr-timeline-item">
            <div className="dr-timeline-item__track">
              <div
                className="dr-timeline-item__dot"
                style={{ background: color }}
              />
              {!isLast && <div className="dr-timeline-item__line" />}
            </div>
            <div className="dr-timeline-item__body">
              <div className="dr-timeline-item__label">{m.label}</div>
              <div className="dr-timeline-item__desc">{m.description}</div>
            </div>
          </div>
        );
      })}
      {milestones.length === 0 && (
        <p className="dr-empty-state">{s.timelineEmpty}</p>
      )}
    </div>
  );
}

function TimelinePage({
  milestones,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: TimelinePageProps) {
  const s = usePdfStrings();
  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={s.timelineTitle}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <SectionHeading title={s.timelineTitle} />
      <div className="dr-split-layout">
        <div className="dr-split-intro">
          <p>{s.timelineIntro}</p>
        </div>
        <div className="dr-split-content">
          <MilestoneList milestones={milestones} />
        </div>
      </div>
    </PageShell>
  );
}

// ─── What Needs to Go Right page (standalone) ────────────────────────────────

interface WhatIfsPageProps {
  whatIfs: WhatIfResult[];
  resilienceChecks: ResilienceCheck[];
  isSafeMode: boolean;
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function WhatIfsList({
  whatIfs,
  resilienceChecks,
  isSafeMode,
}: {
  whatIfs: WhatIfResult[];
  resilienceChecks: ResilienceCheck[];
  isSafeMode: boolean;
}) {
  const { zoneColor } = useTheme();
  const s = usePdfStrings();
  if (isSafeMode) {
    return (
      <>
        {resilienceChecks.map((check, i) => (
          <div key={i} className="dr-card dr-resilience-item">
            <div className="dr-resilience-item__label">{check.label}</div>
            <div className="dr-resilience-item__desc">{check.description}</div>
          </div>
        ))}
      </>
    );
  }
  return (
    <>
      {whatIfs.map((wi, i) => (
        <div
          key={i}
          className="dr-whatif-item"
          style={{ borderLeft: `3px solid ${zoneColor[wi.zone]}` }}
        >
          <div className="dr-whatif-item__condition">{wi.condition}</div>
          <div className="dr-whatif-item__right">
            <ZoneBadge zone={wi.zone} />
            <span className="dr-whatif-item__runway">
              {wi.runway !== undefined ? `${wi.runway} ${s.monthUnit}` : s.outcomeIndefinite}
            </span>
          </div>
        </div>
      ))}
    </>
  );
}

function WhatIfsPage({
  whatIfs,
  resilienceChecks,
  isSafeMode,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: WhatIfsPageProps) {
  const s = usePdfStrings();
  const title = isSafeMode ? s.resilienceChecksTitle : s.whatNeedsTitle;
  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={title}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <SectionHeading title={title} />
      <div className="dr-split-layout">
        <div className="dr-split-intro">
          <p>{isSafeMode ? s.resilienceIntro : s.whatNeedsIntro}</p>
        </div>
        <div className="dr-split-content">
          <WhatIfsList
            whatIfs={whatIfs}
            resilienceChecks={resilienceChecks}
            isSafeMode={isSafeMode}
          />
        </div>
      </div>
    </PageShell>
  );
}

// ─── Combined Insights page (timeline + whatifs, two columns) ─────────────────

interface CombinedInsightsPageProps {
  milestones: TimelineMilestone[];
  whatIfs: WhatIfResult[];
  resilienceChecks: ResilienceCheck[];
  isSafeMode: boolean;
  zone?: ZoneType;
  runway?: number;
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function CombinedInsightsPage({
  milestones,
  whatIfs,
  resilienceChecks,
  isSafeMode,
  zone,
  runway,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: CombinedInsightsPageProps) {
  const { zoneColor: zoneColorMap } = useTheme();
  const s = usePdfStrings();
  const fmtMo = useFmtMonths();
  const zoneColor = zone ? zoneColorMap[zone] : undefined;
  const runwayStr =
    runway !== undefined
      ? runway === Infinity
        ? s.indefinite
        : fmtMo(runway)
      : undefined;
  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={s.insightsSectionName}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <div className="dr-insights-layout">
        {/* Title + subtitle grouped — 52px margin below subtly pushes content block down */}
        <div style={{ marginBottom: 68 }}>
          <div className="dr-section-heading" style={{ marginBottom: 0 }}>
            <div className="dr-section-heading__bar" style={{ height: "22px" }} />
            <span className="dr-section-heading__text" style={{ fontSize: "26px" }}>
              {s.financialPositionTitle}
            </span>
          </div>
          <p className="dr-scenarios-subtitle" style={{ margin: 0 }}>
            {s.financialPositionSubtitle}
          </p>
        </div>

        {/* Horizontal timeline — full width, evenly distributed milestones */}
        <HorizontalMilestoneList milestones={milestones} />

        {/* Resilience checks (safe mode) or what-ifs — displayed side by side */}
        <InsightsMiddleSection
          isSafeMode={isSafeMode}
          resilienceChecks={resilienceChecks}
          whatIfs={whatIfs}
        />

        {/* Typographic verdict — fills remaining height, text centered within */}
        {zone && zoneColor && runwayStr && (
          <div className="dr-verdict">
            <div
              className="dr-verdict__zone"
              style={{
                color: zoneColor,
                textShadow: `0 0 32px ${zoneColor}33`,
              }}
            >
              {getZoneLabelStr(zone, s)}
            </div>
            <div className="dr-verdict__runway">{runwayStr} {s.runwaySuffix}</div>
            <p className="dr-verdict__explanation">{getZoneExplanation(zone, s)}</p>
          </div>
        )}
      </div>
    </PageShell>
  );
}

// ─── Timeline + Zone Summary combined page ────────────────────────────────────

interface TimelineZonePageProps {
  milestones: TimelineMilestone[];
  zone: ZoneType;
  runway: number;
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function TimelineZonePage({
  milestones,
  zone,
  runway,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: TimelineZonePageProps) {
  const { zoneColor, zoneBg } = useTheme();
  const s = usePdfStrings();
  const fmtMo = useFmtMonths();
  const color = zoneColor[zone];
  const bg = zoneBg[zone];
  const runwayStr = runway === Infinity ? s.indefinite : fmtMo(runway);

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={s.riskOverviewSectionName}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <div className="dr-tz-layout">
        {/* Top: Risk Timeline */}
        <div className="dr-tz-top">
          <SectionHeading title={s.timelineTitle} />
          <div className="dr-split-layout">
            <div className="dr-split-intro">
              <p>{s.timelineIntro}</p>
            </div>
            <div className="dr-split-content">
              <MilestoneList milestones={milestones} />
            </div>
          </div>
        </div>

        <div className="dr-tz-sep" />

        {/* Bottom: Zone Summary (compact) */}
        <div className="dr-tz-bottom">
          <SectionHeading title={s.zoneSummaryTitle} />
          <div
            className="dr-tz-zone-row"
            style={{ background: bg, border: `1px solid ${color}` }}
          >
            <div className="dr-tz-zone-left">
              <ZoneBadge zone={zone} />
              <span className="dr-tz-zone-runway">{runwayStr} {s.runwaySuffix}</span>
            </div>
            <p className="dr-tz-zone-explanation">{getZoneExplanation(zone, s)}</p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

// ─── Zone Summary page (standalone) ──────────────────────────────────────────

interface ZoneSummaryPageProps {
  zone: ZoneType;
  runway: number;
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function ZoneSummaryPage({
  zone,
  runway,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: ZoneSummaryPageProps) {
  const { zoneColor, zoneBg } = useTheme();
  const s = usePdfStrings();
  const fmtMo = useFmtMonths();
  const color = zoneColor[zone];
  const bg = zoneBg[zone];
  const runwayStr = runway === Infinity ? s.indefinite : fmtMo(runway);

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={s.zoneSummarySectionName}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <SectionHeading title={s.zoneSummaryTitle} />
      <div className="dr-zone-summary-center">
        <div
          className="dr-zone-big"
          style={{ background: bg, border: `1px solid ${color}` }}
        >
          <div className="dr-zone-big__label" style={{ color }}>
            {getZoneLabelStr(zone, s)}
          </div>
          <div className="dr-zone-big__runway">{runwayStr} {s.runwaySuffix}</div>
        </div>
        <p className="dr-zone-summary-explanation">{getZoneExplanation(zone, s)}</p>
      </div>
    </PageShell>
  );
}

// ─── Invest scenario page ─────────────────────────────────────────────────────

interface InvestPageProps {
  item: ScenarioWithResults;
  metrics: {
    amount: number;
    liquidAfter: number;
    bufferMonths: number;
    assessment: 'safe' | 'borderline' | 'risky';
    monthlyInvestment: number;
    totalInvested: number;
    projections: Array<{ label: string; rate: string; value: number; delta: number }>;
    netCashFlow: number;
    sustainability: 'safe' | 'tight' | 'risky';
    sustainabilityText: string;
  };
  bgVariant: BgVariant;
  logoTextBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function InvestPage({
  item,
  metrics,
  bgVariant,
  logoTextBase64,
  snapshotName,
  pageNum,
  totalPages,
}: InvestPageProps) {
  const s = usePdfStrings();
  const fmt = useFmt();
  const fmtMo = useFmtMonths();
  const { zoneColor, brand, cfPositive, cfNegative, assessmentColors } = useTheme();

  const assessmentColor = assessmentColors[metrics.assessment];
  const sustainabilityColor = metrics.sustainability === 'safe' ? assessmentColors.safe
    : metrics.sustainability === 'tight' ? assessmentColors.borderline
    : assessmentColors.risky;
  const cfColor = metrics.netCashFlow >= 0 ? cfPositive : cfNegative;
  const cfSign = metrics.netCashFlow >= 0 ? '+' : '−';

  const PROJ_COLORS = ['#6ee7b7', brand, '#fca5a5'] as const;

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={s.investSectionName}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <div className="dr-invest-page">
        {/* Page heading */}
        <div className="dr-section-heading">
          <div className="dr-section-heading__bar" style={{ height: '22px' }} />
          <span className="dr-section-heading__text" style={{ fontSize: '26px' }}>
            {s.investPageTitle}
          </span>
        </div>
        <p className="dr-scenarios-subtitle">{s.investPageSubtitle}</p>

        {/* Main content — vertically centered */}
        <div className="dr-invest-body">

          {/* ── Row 1: Liquidity card + Monthly card ─── */}
          <div className="dr-invest-top-row">

            {/* Card: Liquidity Impact */}
            <div className="dr-invest-card">
              <div className="dr-invest-card__title">{s.investLiquidityTitle}</div>
              <div className="dr-invest-card__rows">
                <div className="dr-invest-kv">
                  <span className="dr-invest-kv__label">{s.investedAmount}</span>
                  <span className="dr-invest-kv__value">{fmt(Math.round(metrics.amount))}</span>
                </div>
                <div className="dr-invest-kv dr-invest-kv--hi">
                  <span className="dr-invest-kv__label">{s.investLiquidAfter}</span>
                  <span className="dr-invest-kv__value">{fmt(Math.round(metrics.liquidAfter))}</span>
                </div>
                <div className="dr-invest-kv">
                  <span className="dr-invest-kv__label">{s.investBufferLabel}</span>
                  <span className="dr-invest-kv__value">
                    {metrics.bufferMonths === Infinity
                      ? s.indefinite
                      : `${Math.round(metrics.bufferMonths)} ${s.investBufferUnit}`}
                  </span>
                </div>
              </div>
              <div className="dr-invest-section-label">{s.investAssessmentLabel}</div>
              <div
                className="dr-invest-pill"
                style={{ background: `${assessmentColor}1a`, border: `1px solid ${assessmentColor}33`, color: assessmentColor }}
              >
                <div className="dr-invest-pill__dot" style={{ background: assessmentColor }} />
                {metrics.assessment === 'safe' ? s.investAssessmentSafe
                  : metrics.assessment === 'borderline' ? s.investAssessmentBorderline
                  : s.investAssessmentRisky}
              </div>
              <div className="dr-invest-section-label">{s.investZoneLabel}</div>
              <div className="dr-invest-zone-strip">
                <ZoneBadge zone={item.results.zone} />
                <span className="dr-invest-zone-runway" style={{ color: zoneColor[item.results.zone] }}>
                  {item.results.runway.realistic === Infinity
                    ? s.indefinite
                    : `${fmtMo(Math.round(item.results.runway.realistic))} ${s.runwaySuffix}`}
                </span>
              </div>
            </div>

            {/* Card: Monthly Contribution */}
            <div className="dr-invest-card">
              <div className="dr-invest-card__title">{s.investMonthlyTitle}</div>
              {metrics.monthlyInvestment > 0 ? (
                <>
                  <div className="dr-invest-card__rows">
                    <div className="dr-invest-kv">
                      <span className="dr-invest-kv__label">{s.investMonthlyAmount}</span>
                      <span className="dr-invest-kv__value">{fmt(Math.round(metrics.monthlyInvestment))}</span>
                    </div>
                    <div className="dr-invest-kv dr-invest-kv--hi">
                      <span className="dr-invest-kv__label">{s.investMonthlyCashFlow}</span>
                      <span className="dr-invest-kv__value" style={{ color: cfColor }}>
                        {cfSign} {fmt(Math.abs(Math.round(metrics.netCashFlow)))}
                      </span>
                    </div>
                  </div>
                  <div className="dr-invest-section-label">{s.investSustainabilityLabel}</div>
                  <div
                    className="dr-invest-pill"
                    style={{ background: `${sustainabilityColor}1a`, border: `1px solid ${sustainabilityColor}33`, color: sustainabilityColor }}
                  >
                    <div className="dr-invest-pill__dot" style={{ background: sustainabilityColor }} />
                    {metrics.sustainabilityText}
                  </div>
                </>
              ) : (
                <div className="dr-invest-empty">
                  <p className="dr-invest-empty__title">{s.investNoMonthlyTitle}</p>
                  <p className="dr-invest-empty__desc">{s.investNoMonthlyDesc}</p>
                </div>
              )}
            </div>
          </div>

          {/* ── Row 2: 5-Year Projection card ─────────── */}
          <div className="dr-invest-proj-section">
            <div className="dr-invest-proj-section__head">
              <div className="dr-invest-proj-section__title">{s.invest5yrTitle}</div>
              <div className="dr-invest-proj-section__total">
                <span className="dr-invest-proj-section__total-label">{s.investTotalLabel}</span>
                <span className="dr-invest-proj-section__total-value">{fmt(Math.round(metrics.totalInvested))}</span>
              </div>
            </div>
            <div className="dr-invest-proj-section__cols">
              {metrics.projections.map(({ label, rate, value, delta }, i) => (
                <>
                  {i > 0 && <div key={`sep-${i}`} className="dr-invest-proj-section__sep" />}
                  <div key={i} className="dr-invest-proj-col">
                    <div className="dr-invest-proj-col__label" style={{ color: PROJ_COLORS[i] }}>{label}</div>
                    <div className="dr-invest-proj-col__value">{fmt(Math.round(value))}</div>
                    <div className="dr-invest-proj-col__rate">{rate}</div>
                    <div
                      className="dr-invest-proj-col__delta"
                      style={{ color: delta >= 0 ? '#6ee7b7' : '#fca5a5' }}
                    >
                      {delta >= 0 ? `+ ${fmt(Math.round(delta))}` : `− ${fmt(Math.abs(Math.round(delta)))}`}
                    </div>
                  </div>
                </>
              ))}
            </div>
            <p className="dr-invest-proj-section__note">{s.investReturnsNote}</p>
          </div>

        </div>
      </div>
    </PageShell>
  );
}

// ─── Page spec union type ─────────────────────────────────────────────────────

export type PageSpec =
  | {
      type: "cover";
      zone: ZoneType;
      runway: number;
      cashFlow: number;
      income: number;
      expenses: number;
      liquidAssets: number;
      totalDebt: number;
    }
  | { type: "scenarios"; items: ScenarioWithResults[]; pageLabel: string }
  | { type: "comparison"; a: ScenarioWithResults; b: ScenarioWithResults }
  | {
      type: "outcomes";
      items: ScenarioWithResults[];
      includeWorst: boolean;
      pageLabel: string;
    }
  | { type: "timeline"; milestones: TimelineMilestone[] }
  | {
      type: "whatifs";
      whatIfs: WhatIfResult[];
      resilienceChecks: ResilienceCheck[];
      isSafeMode: boolean;
    }
  | {
      type: "insights";
      milestones: TimelineMilestone[];
      whatIfs: WhatIfResult[];
      resilienceChecks: ResilienceCheck[];
      isSafeMode: boolean;
      zone?: ZoneType;
      runway?: number;
    }
  | {
      type: "timeline-zone";
      milestones: TimelineMilestone[];
      zone: ZoneType;
      runway: number;
    }
  | { type: "zone"; zone: ZoneType; runway: number }
  | {
      type: "invest";
      item: ScenarioWithResults;
      /** Pre-computed invest metrics passed from buildPageList */
      metrics: {
        amount: number;
        liquidAfter: number;
        bufferMonths: number;
        assessment: 'safe' | 'borderline' | 'risky';
        monthlyInvestment: number;
        totalInvested: number;
        projections: Array<{ label: string; rate: string; value: number; delta: number }>;
        netCashFlow: number;
        sustainability: 'safe' | 'tight' | 'risky';
        sustainabilityText: string;
      };
    };

// ─── DarkReport (root component) ─────────────────────────────────────────────

export interface DarkReportProps {
  specs: PageSpec[];
  /** Icon-only logo — kept for caller compatibility, no longer rendered */
  logoBase64?: string;
  /** Combined icon+text logo — used on cover and every page header strip */
  logoTextBase64: string;
  date: string;
  snapshotName: string;
  /** 'dark' (default) or 'light' — selects the theme token set */
  theme?: 'dark' | 'light';
  /** User's currency code, e.g. "USD". Defaults to "EUR". */
  currency?: string;
  /** Localized PDF strings. Defaults to English (DEFAULT_PDF_STRINGS). */
  strings?: PdfStrings;
  /** Maps stored English scenario names to localized display names. */
  resolveScenarioName?: (name: string) => string;
  /** Maps stored English scenario names to grammatical subject phrases for conclusion prose. */
  resolveScenarioSubject?: (name: string) => string;
  /** Localized month formatter (e.g. "3 mj." in Croatian). */
  fmtMonths?: (months: number) => string;
}

const BG_CYCLE: BgVariant[] = ["A", "B", "C"];

function PageRenderer({
  spec,
  bgVariant,
  pageNum,
  totalPages,
  logoTextBase64,
  date,
  snapshotName,
}: {
  spec: PageSpec;
  bgVariant: BgVariant;
  pageNum: number;
  totalPages: number;
  logoTextBase64: string;
  date: string;
  snapshotName: string;
}) {
  const common = {
    bgVariant,
    pageNum,
    totalPages,
    logoTextBase64,
    snapshotName,
  };

  switch (spec.type) {
    case "cover":
      return (
        <CoverPage
          logoTextBase64={logoTextBase64}
          date={date}
          snapshotName={snapshotName}
          zone={spec.zone}
          runway={spec.runway}
          cashFlow={spec.cashFlow}
          income={spec.income}
          expenses={spec.expenses}
          liquidAssets={spec.liquidAssets}
          totalDebt={spec.totalDebt}
        />
      );
    case "scenarios":
      return (
        <ScenariosPage
          {...common}
          items={spec.items}
          pageLabel={spec.pageLabel}
        />
      );
    case "comparison":
      return <ComparisonPage {...common} a={spec.a} b={spec.b} />;
    case "outcomes":
      return (
        <OutcomesPage
          {...common}
          items={spec.items}
          includeWorst={spec.includeWorst}
          pageLabel={spec.pageLabel}
        />
      );
    case "timeline":
      return <TimelinePage {...common} milestones={spec.milestones} />;
    case "whatifs":
      return (
        <WhatIfsPage
          {...common}
          whatIfs={spec.whatIfs}
          resilienceChecks={spec.resilienceChecks}
          isSafeMode={spec.isSafeMode}
        />
      );
    case "insights":
      return (
        <CombinedInsightsPage
          {...common}
          milestones={spec.milestones}
          whatIfs={spec.whatIfs}
          resilienceChecks={spec.resilienceChecks}
          isSafeMode={spec.isSafeMode}
          zone={spec.zone}
          runway={spec.runway}
        />
      );
    case "timeline-zone":
      return (
        <TimelineZonePage
          {...common}
          milestones={spec.milestones}
          zone={spec.zone}
          runway={spec.runway}
        />
      );
    case "zone":
      return (
        <ZoneSummaryPage {...common} zone={spec.zone} runway={spec.runway} />
      );
    case "invest":
      return (
        <InvestPage {...common} item={spec.item} metrics={spec.metrics} />
      );
    default:
      return null;
  }
}

export function DarkReport({
  specs,
  logoTextBase64,
  date,
  snapshotName,
  theme = 'dark',
  currency = 'EUR',
  strings,
  resolveScenarioName,
  resolveScenarioSubject,
  fmtMonths: fmtMonthsProp,
}: DarkReportProps) {
  const tokens = theme === 'light' ? LIGHT_TOKENS : DARK_TOKENS;
  const fmt = (v: number) => formatCurrency(v, currency);
  return (
    <PdfStringsContext.Provider value={strings ?? DEFAULT_PDF_STRINGS}>
    <ScenarioNameContext.Provider value={resolveScenarioName ?? ((n) => n)}>
    <ScenarioSubjectContext.Provider value={resolveScenarioSubject ?? scenarioSubject}>
    <MonthFmtContext.Provider value={fmtMonthsProp ?? formatMonths}>
    <ThemeContext.Provider value={tokens}>
      <FmtContext.Provider value={fmt}>
      <div className={theme === 'light' ? 'dr-theme-light' : undefined}>
        {specs.map((spec, i) => (
          <div key={i} data-pdf-page="">
            <PageRenderer
              spec={spec}
              bgVariant={BG_CYCLE[i % 3]}
              pageNum={i + 1}
              totalPages={specs.length}
              logoTextBase64={logoTextBase64}
              date={date}
              snapshotName={snapshotName}
            />
          </div>
        ))}
      </div>
      </FmtContext.Provider>
    </ThemeContext.Provider>
    </MonthFmtContext.Provider>
    </ScenarioSubjectContext.Provider>
    </ScenarioNameContext.Provider>
    </PdfStringsContext.Provider>
  );
}
