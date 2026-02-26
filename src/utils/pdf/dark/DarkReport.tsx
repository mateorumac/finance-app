import type { Scenario, CalculationResults, ZoneType } from "../../../types";
import type {
  TimelineMilestone,
  WhatIfResult,
  ResilienceCheck,
} from "../../healthCalculations";
import { createContext, useContext } from "react";
import { formatCurrency, formatMonths } from "../../../constants";
import { ZONE_LABEL } from "../../healthCalculations";
import rArrowSrc from "../../../assets/rArrow.png";
import "./DarkReport.css";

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

const ZONE_EXPLANATION: Record<ZoneType, string> = {
  safe: "Your financial situation is stable. You have enough runway and positive or neutral cash flow to sustain this path comfortably.",
  caution:
    "You have some time, but it is worth keeping a close eye. Consider building a buffer or adjusting spending if possible.",
  stress:
    "Your runway is limited. This is a signal to plan carefully and consider adjustments sooner rather than later.",
  critical:
    "Your financial runway is very short. Immediate attention may be needed to avoid running out of resources.",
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
  return (
    <span
      className="dr-zone-badge"
      style={{ background: zoneBg[zone], color: zoneColor[zone] }}
    >
      <span
        className="dr-zone-badge__dot"
        style={{ background: zoneColor[zone] }}
      />
      <span className="dr-zone-badge__label">{ZONE_LABEL[zone]}</span>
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
  const runwayStr = runway === Infinity ? "Indefinite" : formatMonths(runway);
  const cfSign = cashFlow >= 0 ? "+" : "\u2212";
  const fmt = useFmt();
  const cfStr = `${cfSign} ${fmt(Math.abs(Math.round(cashFlow)))} / mo`;
  const { cfPositive, cfNegative } = useTheme();
  const cfColor = cashFlow >= 0 ? cfPositive : cfNegative;

  const detailRows = [
    { label: "Monthly Income", value: fmt(Math.round(income)) },
    { label: "Monthly Expenses", value: fmt(Math.round(expenses)) },
    {
      label: "Liquid / Investable Assets",
      value: fmt(Math.round(liquidAssets)),
    },
    {
      label: "Total Debt",
      value: totalDebt > 0 ? fmt(totalDebt) : "None",
    },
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
        <div className="dr-cover__eyebrow">Decision Report</div>

        {/* Hero title */}
        <div className="dr-cover__title">Decision Summary</div>

        {/* Supporting sentence */}
        <div className="dr-cover__tagline">
          A clear overview of your financial position and projected outcomes.
        </div>

        {/* Thin purple divider */}
        <div className="dr-cover__divider" />

        {/* Date */}
        <div className="dr-cover__date">{date}</div>

        {/* Hero metrics row */}
        <div className="dr-cover__metric-trio">
          <div className="dr-cover__metric-block">
            <div className="dr-cover__metric-block__label">Financial Zone</div>
            <ZoneBadge zone={zone} />
          </div>
          <div className="dr-cover__metric-sep" />
          <div className="dr-cover__metric-block">
            <div className="dr-cover__metric-block__label">Runway</div>
            <div className="dr-cover__metric-block__value">{runwayStr}</div>
          </div>
          <div className="dr-cover__metric-sep" />
          <div className="dr-cover__metric-block">
            <div className="dr-cover__metric-block__label">Net Monthly</div>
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
            Based on your snapshot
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
): string {
  if (zone === "critical") return "Risk level: Critical";
  if (zone === "stress")
    return cashFlow < 0 ? "Savings depletion: Active" : "Risk level: High";
  if (zone === "caution")
    return cashFlow < 0
      ? "Savings trajectory: Declining"
      : "Risk level: Moderate";
  // safe
  if (runway === Infinity) return "Savings trajectory: Stable";
  return `Comfort buffer: ${Math.round(runway)} months`;
}

// Derives a short strategic interpretation from existing scenario data
function getScenarioInsight(
  zone: ZoneType,
  runway: number,
  cashFlow: number,
): string {
  if (zone === "safe") {
    if (runway === Infinity && cashFlow > 0)
      return "This path supports long-term financial stability.";
    if (cashFlow > 0)
      return "Positive cash flow positions this scenario for sustained stability.";
    return "Asset reserves support this path through the projected period.";
  }
  if (zone === "caution") {
    if (cashFlow < 0)
      return "Building a buffer now will reduce long-term financial exposure.";
    return "A stronger reserve would reinforce the resilience of this path.";
  }
  if (zone === "stress") {
    if (cashFlow < 0)
      return "Negative cash flow requires adjustment to preserve remaining runway.";
    return "Constrained runway warrants early planning to expand available options.";
  }
  return "Immediate stabilization is required.";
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
  const runway = results.runway.realistic;
  const cashFlow = results.monthlyCashFlow.realistic;
  const cfColor = cashFlow >= 0 ? cfPositive : cfNegative;
  const runwayStr = runway === Infinity ? "Indefinite" : formatMonths(runway);
  const cfLabel = cashFlow >= 0 ? "Monthly surplus" : "Monthly deficit";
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

  const stability = getStabilitySnapshot(results.zone, runway, cashFlow);
  const insight = getScenarioInsight(results.zone, runway, cashFlow);

  return (
    <div className="dr-scenario-card" style={style}>
      <div
        className="dr-scenario-card__bar"
        style={{ background: zoneColor[results.zone] }}
      />
      <div className="dr-scenario-card__body">
        {/* A) Header: name + status line */}
        <div className="dr-scenario-card__name">{scenario.name}</div>
        <div className="dr-scenario-card__status-row">
          <ZoneBadge zone={results.zone} />
          <span className="dr-scenario-card__status-sep">•</span>
          <span className="dr-scenario-card__runway-text">
            {runwayStr} runway
            {delta !== null && (
              <span
                className="dr-scenario-card__delta"
                style={{
                  color: delta >= 0 ? zoneColor.safe : zoneColor.stress,
                }}
              >
                {" "}
                {delta >= 0 ? "+" : ""}
                {Math.round(delta)}mo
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
      <div className="dr-section-heading">
        <div className="dr-section-heading__bar" style={{ height: "22px" }} />
        <span
          className="dr-section-heading__text"
          style={{ fontSize: "26px" }}
        >
          Scenarios
        </span>
      </div>
      <p className="dr-scenarios-subtitle">
        These scenarios illustrate how different decisions impact your financial
        runway.
      </p>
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
function colorizeZones(text: string, tokens: ThemeTokens): React.ReactNode {
  const entries = Object.entries(ZONE_LABEL) as [ZoneType, string][];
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
  "New Job / Raise": "Moving to a higher income or raise",
  "Move to a new place": "Moving to a new place",
  "Buy something big": "Making a large purchase",
  "Reduce Hours (50%)": "Reducing your work hours",
};

// Returns a natural subject phrase for predefined names; quoted for custom names.
// "Cut expenses (X%)" names are matched by pattern since X is dynamic.
function scenarioSubject(name: string): string {
  if (PREDEFINED_SUBJECTS[name]) return PREDEFINED_SUBJECTS[name];
  if (/^Cut expenses \(\d+%\)$/.test(name)) return "Reducing your monthly expenses";
  return `"${name}"`;
}

function getComparisonConclusion(
  a: ScenarioWithResults,
  b: ScenarioWithResults,
  fmt: (v: number) => string = formatCurrency,
): string {
  const runwayA = a.results.runway.realistic;
  const runwayB = b.results.runway.realistic;
  const cfA = a.results.monthlyCashFlow.realistic;
  const cfB = b.results.monthlyCashFlow.realistic;
  const zoneA = a.results.zone;
  const zoneB = b.results.zone;

  if (zoneA !== zoneB) {
    const betterIsA = ZONE_ORDER[zoneA] < ZONE_ORDER[zoneB];
    const betterSubject = scenarioSubject(betterIsA ? a.scenario.name : b.scenario.name);
    const worseSubject = scenarioSubject(betterIsA ? b.scenario.name : a.scenario.name);
    const betterZone = betterIsA ? zoneA : zoneB;
    const worseZone = betterIsA ? zoneB : zoneA;
    return `${betterSubject} maintains a ${ZONE_LABEL[betterZone]} financial position. ${worseSubject} places you in the ${ZONE_LABEL[worseZone]} zone, a different risk class that reshapes your financial options over the months ahead.`;
  }

  if (runwayA === Infinity && runwayB === Infinity) {
    const strongerSubject = scenarioSubject(cfA >= cfB ? a.scenario.name : b.scenario.name);
    return `Both paths are indefinitely sustainable. ${strongerSubject} carries stronger monthly reserves, an advantage that compounds quietly but consistently over time.`;
  }

  if (runwayA === Infinity) {
    const bSubject = scenarioSubject(b.scenario.name);
    return `${scenarioSubject(a.scenario.name)} sustains itself indefinitely. ${bSubject} provides approximately ${formatMonths(runwayB)} of runway, a defined horizon that limits long-term flexibility.`;
  }

  if (runwayB === Infinity) {
    const aSubject = scenarioSubject(a.scenario.name);
    return `${scenarioSubject(b.scenario.name)} sustains itself indefinitely. ${aSubject} provides approximately ${formatMonths(runwayA)} of runway, a defined horizon that limits long-term flexibility.`;
  }

  const diff = Math.abs(runwayA - runwayB);
  if (diff < 1) {
    return `Both scenarios leave you with nearly identical runway. The real distinction is monthly cash flow, a ${fmt(Math.round(Math.abs(cfA - cfB)))} gap that compounds in one direction or the other over time.`;
  }
  const longerSubject = scenarioSubject(runwayA > runwayB ? a.scenario.name : b.scenario.name);
  return `${longerSubject} extends your financial stability by approximately ${formatMonths(Math.round(diff))}. This represents a meaningfully wider planning horizon, giving you more time to adapt if circumstances shift.`;
}

function CompactCard({ item }: { item: ScenarioWithResults }) {
  const { scenario, results } = item;
  const { zoneColor, cfPositive, cfNegative } = useTheme();
  const fmt = useFmt();
  const runway = results.runway.realistic;
  const cashFlow = results.monthlyCashFlow.realistic;
  const runwayStr = runway === Infinity ? "Indefinite" : formatMonths(runway);
  const cfLabel = cashFlow >= 0 ? "Monthly surplus" : "Monthly deficit";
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
        <div className="dr-cmp-card__name">{scenario.name}</div>
        <div className="dr-cmp-card__status">
          <ZoneBadge zone={results.zone} />
          <span className="dr-cmp-card__runway">{runwayStr} runway</span>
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
  const { zoneColor, brand, cfPositive, cfNegative, bufferFromColor } = tokens;
  const fmt = useFmt();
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
    runwayVal = "Equal";
    runwaySub = "Both unlimited";
    runwayMetricColor = zoneColor.safe;
  } else if (runwayA === Infinity) {
    runwayVal = "Indefinite";
    runwaySub = a.scenario.name;
    runwayMetricColor = zoneColor.safe;
  } else if (runwayB === Infinity) {
    runwayVal = "Indefinite";
    runwaySub = b.scenario.name;
    runwayMetricColor = zoneColor.safe;
  } else {
    const diff = Math.abs(runwayA - runwayB);
    if (diff < 1) {
      runwayVal = "≈ Equal";
      runwaySub = "Similar runway";
      runwayMetricColor = brand;
    } else {
      runwayVal = `+${formatMonths(Math.round(diff))}`;
      runwaySub = runwayA > runwayB ? a.scenario.name : b.scenario.name;
      runwayMetricColor = zoneColor.safe;
    }
  }

  // ── Metric 2: Monthly cash flow advantage ──────────────────────────────────
  const cfDiff = Math.abs(cfA - cfB);
  let cfVal: string;
  let cfSub: string;

  if (cfDiff < 50) {
    cfVal = "≈ Equal";
    cfSub = "Similar monthly flow";
  } else {
    cfVal = `+ ${fmt(Math.round(cfDiff))}`;
    cfSub = cfA > cfB ? a.scenario.name : b.scenario.name;
  }

  // ── Metric 3: Financial zone ───────────────────────────────────────────────
  let zoneVal: string;
  let zoneSub: string;
  let zoneMetricColor: string;

  if (zoneA === zoneB) {
    zoneVal = ZONE_LABEL[zoneA];
    zoneSub = "Both scenarios";
    zoneMetricColor = zoneColor[zoneA];
  } else {
    const betterIsA = ZONE_ORDER[zoneA] < ZONE_ORDER[zoneB];
    const betterZone = betterIsA ? zoneA : zoneB;
    const worseZone = betterIsA ? zoneB : zoneA;
    zoneVal = ZONE_LABEL[betterZone];
    zoneSub = `vs ${ZONE_LABEL[worseZone]}`;
    zoneMetricColor = zoneColor[betterZone];
  }

  const conclusion = getComparisonConclusion(a, b, fmt);

  // ── Buffer band variables ──────────────────────────────────────────────────
  const bufRunwayA = runwayA === Infinity ? "Indefinite" : formatMonths(Math.round(runwayA));
  const bufRunwayB = runwayB === Infinity ? "Indefinite" : formatMonths(Math.round(runwayB));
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
    recoveryColLabel = "Delta from baseline";
    recoveryAVal = `${deltaA >= 0 ? "+" : ""}${deltaA} mo`;
    recoveryAColor = deltaA >= 0 ? zoneColor.safe : zoneColor.stress;
    recoveryBVal = deltaB !== null ? `${deltaB >= 0 ? "+" : ""}${deltaB} mo` : "—";
    recoveryBColor =
      deltaB !== null
        ? deltaB >= 0
          ? zoneColor.safe
          : zoneColor.stress
        : "#8882a0";
  } else {
    recoveryColLabel = "Financial zone";
    recoveryAVal = ZONE_LABEL[zoneA];
    recoveryBVal = ZONE_LABEL[zoneB];
    recoveryAColor = zoneColor[zoneA];
    recoveryBColor = zoneColor[zoneB];
  }

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Comparison"
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      {/* 1. Title — same system as Scenarios */}
      <div className="dr-section-heading">
        <div className="dr-section-heading__bar" style={{ height: "22px" }} />
        <span className="dr-section-heading__text" style={{ fontSize: "26px" }}>
          Scenario Comparison
        </span>
      </div>
      <p className="dr-scenarios-subtitle">
        How these two paths differ in financial structure and outcome.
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
          <div className="dr-cmp-metric__label">Runway advantage</div>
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
          <div className="dr-cmp-metric__label">Monthly advantage</div>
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
          <div className="dr-cmp-metric__label">Financial zone</div>
          <div className="dr-cmp-metric__sub">{zoneSub}</div>
        </div>
      </div>

      {/* 4. Financial Buffer Impact — analytical band */}
      <div className="dr-cmp-buffer">
        <div className="dr-cmp-buffer__col">
          <div className="dr-cmp-buffer__label">Buffer Strength</div>
          <div className="dr-cmp-buffer__comparison">
            <span className="dr-cmp-buffer__value" style={{ color: bufferFromColor }}>
              {bufRunwayA}
            </span>
            <img src={rArrowSrc} alt="" aria-hidden="true" className="dr-cmp-buffer__arrow-img" />
            <span
              className="dr-cmp-buffer__value"
              style={{
                color:
                  runwayB === Infinity || runwayB >= runwayA
                    ? zoneColor.safe
                    : zoneColor.stress,
              }}
            >
              {bufRunwayB}
            </span>
          </div>
        </div>
        <div className="dr-cmp-buffer__col-sep" />
        <div className="dr-cmp-buffer__col">
          <div className="dr-cmp-buffer__label">Monthly Position</div>
          <div className="dr-cmp-buffer__comparison">
            <span className="dr-cmp-buffer__value" style={{ color: cfAColor }}>
              {bufCfA}
            </span>
            <img src={rArrowSrc} alt="" aria-hidden="true" className="dr-cmp-buffer__arrow-img" />
            <span className="dr-cmp-buffer__value" style={{ color: cfBColor }}>
              {bufCfB}
            </span>
          </div>
        </div>
        <div className="dr-cmp-buffer__col-sep" />
        <div className="dr-cmp-buffer__col">
          <div className="dr-cmp-buffer__label">{recoveryColLabel}</div>
          <div className="dr-cmp-buffer__comparison">
            <span
              className="dr-cmp-buffer__value"
              style={{ color: recoveryAColor }}
            >
              {recoveryAVal}
            </span>
            <img src={rArrowSrc} alt="" aria-hidden="true" className="dr-cmp-buffer__arrow-img" />
            <span
              className="dr-cmp-buffer__value"
              style={{ color: recoveryBColor }}
            >
              {recoveryBVal}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Structural Consequence — editorial statement */}
      <div className="dr-cmp-statement">
        <div className="dr-cmp-statement__eyebrow">Structural Consequence</div>
        <div className="dr-cmp-statement__text">{colorizeZones(conclusion, tokens)}</div>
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
  const pct =
    months === Infinity ? 100 : Math.min(100, (months / maxMonths) * 100);
  const display = months === Infinity ? "Indefinite" : formatMonths(months);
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
): string {
  if (realistic === Infinity) return "Indefinitely sustainable under realistic conditions.";
  if (pessimistic === Infinity) return "Stable even under conservative assumptions.";
  const finiteOpt = optimistic === Infinity ? realistic * 1.5 : optimistic;
  const spread = finiteOpt - pessimistic;
  if (spread <= 3) return "Low volatility across projections. Outcomes are tightly clustered.";
  if (zone === "safe") {
    return spread <= 12
      ? "Stable with moderate upside. Downside remains well-contained."
      : "Strong upside potential with manageable downside exposure.";
  }
  if (zone === "caution") {
    return spread <= 12
      ? "Moderate variability. Buffer margin warrants ongoing attention."
      : "Wide outcome range. Planning flexibility becomes a key advantage.";
  }
  if (zone === "stress") {
    return spread <= 12
      ? "Notable downside exposure. Buffer is constrained under pressure."
      : "High downside risk with limited recovery margin.";
  }
  return "Extreme outcome range. Immediate planning attention is advised.";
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
          Range of Outcomes
        </span>
      </div>
      <p className="dr-scenarios-subtitle">
        Each scenario shows how your projected runway shifts across optimistic, realistic, and conservative conditions.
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
              ? "Indefinite"
              : spreadRaw === 0
                ? "None"
                : formatMonths(spreadRaw);

          return (
            <div
              key={scenario.id}
              className={`dr-card dr-outcomes-card${isLastOdd ? " dr-outcomes-card--full" : ""}`}
              style={{ borderTop: `3px solid ${zoneColor[results.zone]}` }}
            >
              <div className="dr-outcomes-card-header">
                <div className="dr-outcomes-scenario-name">{scenario.name}</div>
                <div className="dr-outcomes-spread">
                  <span className="dr-outcomes-spread__label">Spread</span>
                  <span className="dr-outcomes-spread__value">{spreadDisplay}</span>
                </div>
              </div>

              {allIdentical ? (
                <>
                  <OutcomeBar
                    label="Realistic"
                    months={realistic}
                    maxMonths={maxMonths}
                    color={brand}
                    isRealistic
                  />
                  <div className="dr-outcomes-identical-note">
                    Best and worst case are identical under current assumptions.
                  </div>
                </>
              ) : (
                <>
                  <OutcomeBar
                    label="Best case"
                    months={optimistic}
                    maxMonths={maxMonths}
                    color={zoneColor.safe}
                  />
                  <OutcomeBar
                    label="Realistic"
                    months={realistic}
                    maxMonths={maxMonths}
                    color={brand}
                    isRealistic
                  />
                  {includeWorst && (
                    <OutcomeBar
                      label="Worst case"
                      months={pessimistic}
                      maxMonths={maxMonths}
                      color={zoneColor.stress}
                    />
                  )}
                </>
              )}

              <div className="dr-outcomes-interpretation">
                {getOutcomeInterpretation(optimistic, realistic, pessimistic, results.zone)}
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
  return (
    <div className="dr-h-resilience">
      {whatIfs.slice(0, 4).map((wi, i) => (
        <div
          key={i}
          className="dr-h-resilience__item"
          style={{ borderLeft: `3px solid ${zoneColor[wi.zone]}` }}
        >
          <div className="dr-h-resilience__label" style={{ color: whatIfConditionText }}>
            {wi.condition}
          </div>
          {wi.runway !== undefined && (
            <div
              className="dr-h-resilience__desc"
              style={{ color: zoneColor[wi.zone], fontWeight: 600 }}
            >
              {wi.runway}mo
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

function MilestoneList({ milestones }: { milestones: TimelineMilestone[] }) {
  const tokens = useTheme();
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
        <p className="dr-empty-state">No milestones for this scenario.</p>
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
  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Risk Timeline"
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <SectionHeading title="Risk Timeline" />
      <div className="dr-split-layout">
        <div className="dr-split-intro">
          <p>
            Key financial milestones based on your current trajectory and
            scenario assumptions.
          </p>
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
            {wi.runway !== undefined && (
              <span className="dr-whatif-item__runway">{wi.runway}mo</span>
            )}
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
  const title = isSafeMode ? "Resilience Checks" : "What Needs to Go Right";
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
          <p>
            {isSafeMode
              ? "Checks to help you sustain your current financial health over time."
              : "Key conditions that need to hold for this scenario to work as planned."}
          </p>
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
  const zoneColor = zone ? zoneColorMap[zone] : undefined;
  const runwayStr =
    runway !== undefined
      ? runway === Infinity
        ? "Indefinite"
        : formatMonths(runway)
      : undefined;
  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Insights"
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
              Financial Position
            </span>
          </div>
          <p className="dr-scenarios-subtitle" style={{ margin: 0 }}>
            A clear view of your financial stability and long-term flexibility.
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
              {ZONE_LABEL[zone]}
            </div>
            <div className="dr-verdict__runway">{runwayStr} runway</div>
            <p className="dr-verdict__explanation">{ZONE_EXPLANATION[zone]}</p>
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
  const color = zoneColor[zone];
  const bg = zoneBg[zone];
  const runwayStr = runway === Infinity ? "Indefinite" : formatMonths(runway);

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Risk Overview"
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <div className="dr-tz-layout">
        {/* Top: Risk Timeline */}
        <div className="dr-tz-top">
          <SectionHeading title="Risk Timeline" />
          <div className="dr-split-layout">
            <div className="dr-split-intro">
              <p>
                Key financial milestones based on your current trajectory and
                scenario assumptions.
              </p>
            </div>
            <div className="dr-split-content">
              <MilestoneList milestones={milestones} />
            </div>
          </div>
        </div>

        <div className="dr-tz-sep" />

        {/* Bottom: Zone Summary (compact) */}
        <div className="dr-tz-bottom">
          <SectionHeading title="Zone Summary" />
          <div
            className="dr-tz-zone-row"
            style={{ background: bg, border: `1px solid ${color}` }}
          >
            <div className="dr-tz-zone-left">
              <ZoneBadge zone={zone} />
              <span className="dr-tz-zone-runway">{runwayStr} runway</span>
            </div>
            <p className="dr-tz-zone-explanation">{ZONE_EXPLANATION[zone]}</p>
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
  const color = zoneColor[zone];
  const bg = zoneBg[zone];
  const runwayStr = runway === Infinity ? "Indefinite" : formatMonths(runway);

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Zone Summary"
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoTextBase64={logoTextBase64}
    >
      <SectionHeading title="Zone Summary" />
      <div className="dr-zone-summary-center">
        <div
          className="dr-zone-big"
          style={{ background: bg, border: `1px solid ${color}` }}
        >
          <div className="dr-zone-big__label" style={{ color }}>
            {ZONE_LABEL[zone]}
          </div>
          <div className="dr-zone-big__runway">{runwayStr} runway</div>
        </div>
        <p className="dr-zone-summary-explanation">{ZONE_EXPLANATION[zone]}</p>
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
  | { type: "zone"; zone: ZoneType; runway: number };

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
}: DarkReportProps) {
  const tokens = theme === 'light' ? LIGHT_TOKENS : DARK_TOKENS;
  const fmt = (v: number) => formatCurrency(v, currency);
  return (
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
  );
}
