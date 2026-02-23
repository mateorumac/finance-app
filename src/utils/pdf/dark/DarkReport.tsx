import type { Scenario, CalculationResults, ZoneType } from '../../../types';
import type {
  TimelineMilestone,
  WhatIfResult,
  ResilienceCheck,
} from '../../healthCalculations';
import { formatCurrency, formatMonths } from '../../../constants';
import { ZONE_LABEL } from '../../healthCalculations';
import './DarkReport.css';

// ─── Design tokens ────────────────────────────────────────────────────────────

const ZONE_COLOR: Record<ZoneType, string> = {
  safe:     '#6ee7b7',
  caution:  '#fcd34d',
  stress:   '#fdba74',
  critical: '#fca5a5',
};

const ZONE_BG: Record<ZoneType, string> = {
  safe:     '#0d2e22',
  caution:  '#2e2a0f',
  stress:   '#2e200f',
  critical: '#2e1414',
};

const ZONE_EXPLANATION: Record<ZoneType, string> = {
  safe:     'Your financial situation is stable. You have enough runway and positive or neutral cash flow to sustain this path comfortably.',
  caution:  'You have some time, but it is worth keeping a close eye. Consider building a buffer or adjusting spending if possible.',
  stress:   'Your runway is limited. This is a signal to plan carefully and consider adjustments sooner rather than later.',
  critical: 'Your financial runway is very short. Immediate attention may be needed to avoid running out of resources.',
};

type BgVariant = 'A' | 'B' | 'C';

// ─── Shared helpers ───────────────────────────────────────────────────────────

function getMilestoneColor(m: TimelineMilestone): string {
  if (m.type === 'critical') return ZONE_COLOR.critical;
  if (m.type === 'warning')  return ZONE_COLOR.caution;
  if (m.type === 'success')  return ZONE_COLOR.safe;
  if (m.zone)                return ZONE_COLOR[m.zone];
  return '#8b7cf7';
}

// ─── Small shared components ──────────────────────────────────────────────────

function ZoneBadge({ zone }: { zone: ZoneType }) {
  return (
    <span
      className="dr-zone-badge"
      style={{ background: ZONE_BG[zone], color: ZONE_COLOR[zone] }}
    >
      <span
        className="dr-zone-badge__dot"
        style={{ background: ZONE_COLOR[zone] }}
      />
      {ZONE_LABEL[zone]}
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
  logoBase64: string;
  children: React.ReactNode;
}

function PageShell({
  bgVariant,
  sectionName,
  pageNum,
  totalPages,
  snapshotName,
  logoBase64,
  children,
}: PageShellProps) {
  return (
    <div className={`dr-page dr-page--bg-${bgVariant.toLowerCase()}`}>
      {/* Global header */}
      <div className="dr-header">
        <div className="dr-header__brand">
          {logoBase64 && (
            <img src={logoBase64} alt="" className="dr-header__logo" crossOrigin="anonymous" />
          )}
          <span className="dr-header__name">Easeful</span>
        </div>
        <span className="dr-header__section">{sectionName}</span>
        <span className="dr-header__pager">{pageNum} / {totalPages}</span>
      </div>

      {/* Content area */}
      <div className="dr-content">
        {children}
      </div>

      {/* Global footer */}
      <div className="dr-footer">
        <span className="dr-footer__label">{snapshotName}</span>
      </div>
    </div>
  );
}

// ─── Cover page ───────────────────────────────────────────────────────────────

interface CoverPageProps {
  logoBase64: string;
  date: string;
  snapshotName: string;
  zone: ZoneType;
  runway: number;
  cashFlow: number;
}

function CoverPage({ logoBase64, date, snapshotName, zone, runway, cashFlow }: CoverPageProps) {
  const runwayStr = runway === Infinity ? '∞' : formatMonths(runway);
  const cfSign = cashFlow >= 0 ? '+' : '';
  const cfStr = `${cfSign}${formatCurrency(Math.round(cashFlow))} / mo`;
  const cfColor = cashFlow >= 0 ? ZONE_COLOR.safe : ZONE_COLOR.stress;

  return (
    <div className="dr-page dr-page--bg-a">
      <div className="dr-cover">
        {logoBase64 && (
          <img src={logoBase64} alt="" className="dr-cover__logo" crossOrigin="anonymous" />
        )}
        <div className="dr-cover__eyebrow">Easeful</div>
        <div className="dr-cover__title">Decision Summary</div>
        <div className="dr-cover__snapshot">{snapshotName}</div>
        <div className="dr-cover__date">{date}</div>
        <div className="dr-cover__divider" />

        {/* Key metrics */}
        <div className="dr-cover__metrics">
          <div className="dr-cover__metric-card">
            <div className="dr-cover__metric-label">Financial Zone</div>
            <ZoneBadge zone={zone} />
          </div>

          <div className="dr-cover__metric-card">
            <div className="dr-cover__metric-label">Runway</div>
            <div className="dr-cover__metric-value">{runwayStr}</div>
          </div>

          <div className="dr-cover__metric-card">
            <div className="dr-cover__metric-label">Net Monthly</div>
            <div className="dr-cover__metric-value" style={{ color: cfColor }}>{cfStr}</div>
          </div>
        </div>

        <div className="dr-cover__tagline">Financial clarity for life decisions</div>
      </div>
    </div>
  );
}

// ─── Scenarios page (CSS grid, landscape 2×2) ─────────────────────────────────

export interface ScenarioWithResults {
  scenario: Scenario;
  results: CalculationResults;
  baselineRunway?: number;
}

interface ScenariosPageProps {
  items: ScenarioWithResults[];
  pageLabel: string;
  bgVariant: BgVariant;
  logoBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function ScenarioCard({ item }: { item: ScenarioWithResults }) {
  const { scenario, results, baselineRunway } = item;
  const runway = results.runway.realistic;
  const cashFlow = results.monthlyCashFlow.realistic;
  const cfSign = cashFlow >= 0 ? '+' : '';
  const cfColor = cashFlow >= 0 ? ZONE_COLOR.safe : ZONE_COLOR.stress;
  const zoneColor = ZONE_COLOR[results.zone];

  const delta =
    baselineRunway !== undefined && runway !== Infinity && baselineRunway !== Infinity
      ? runway - baselineRunway
      : null;

  return (
    <div className="dr-scenario-card">
      <div className="dr-scenario-card__bar" style={{ background: zoneColor }} />
      <div className="dr-scenario-card__body">
        <div className="dr-scenario-card__name">{scenario.name}</div>

        {scenario.description && (
          <div className="dr-scenario-card__desc">{scenario.description}</div>
        )}

        <ZoneBadge zone={results.zone} />

        <div className="dr-scenario-card__metrics">
          <div className="dr-scenario-card__metric-row">
            <span className="dr-scenario-card__metric-label">Runway</span>
            <span className="dr-scenario-card__metric-value">
              {runway === Infinity ? '∞' : formatMonths(runway)}
              {delta !== null && (
                <span
                  className="dr-scenario-card__delta"
                  style={{ color: delta >= 0 ? ZONE_COLOR.safe : ZONE_COLOR.stress }}
                >
                  {delta >= 0 ? '+' : ''}{Math.round(delta)}mo
                </span>
              )}
            </span>
          </div>
          <div className="dr-scenario-card__metric-row">
            <span className="dr-scenario-card__metric-label">Net monthly</span>
            <span className="dr-scenario-card__metric-sub" style={{ color: cfColor }}>
              {cfSign}{formatCurrency(Math.round(cashFlow))}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScenariosPage({
  items,
  pageLabel,
  bgVariant,
  logoBase64,
  snapshotName,
  pageNum,
  totalPages,
}: ScenariosPageProps) {
  // Responsive grid: 1 col for single scenario, 2 cols otherwise
  const cols = items.length === 1 ? 1 : 2;
  const rows = items.length <= 2 ? 1 : 2;

  const gridStyle: React.CSSProperties = {
    gridTemplateColumns: `repeat(${cols}, 1fr)`,
    gridTemplateRows: rows >= 2 ? '1fr 1fr' : 'auto',
    height: rows >= 2 ? 'calc(100% - 48px)' : 'auto',
  };

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={pageLabel}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoBase64={logoBase64}
    >
      <SectionHeading title="Scenarios" />
      <div className="dr-scenario-grid" style={gridStyle}>
        {items.map((item, i) => (
          <ScenarioCard key={i} item={item} />
        ))}
      </div>
    </PageShell>
  );
}

// ─── Comparison page ──────────────────────────────────────────────────────────

interface ComparisonPageProps {
  a: ScenarioWithResults;
  b: ScenarioWithResults;
  bgVariant: BgVariant;
  logoBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function ComparisonPage({
  a,
  b,
  bgVariant,
  logoBase64,
  snapshotName,
  pageNum,
  totalPages,
}: ComparisonPageProps) {
  const runwayA = a.results.runway.realistic;
  const runwayB = b.results.runway.realistic;

  const prose: string[] = [];

  if (runwayA === Infinity && runwayB === Infinity) {
    prose.push('Both scenarios show indefinite runway — both are financially sustainable.');
  } else if (runwayA === Infinity) {
    prose.push(`"${a.scenario.name}" is financially sustainable. "${b.scenario.name}" provides approximately ${formatMonths(runwayB)} of runway.`);
  } else if (runwayB === Infinity) {
    prose.push(`"${b.scenario.name}" is financially sustainable. "${a.scenario.name}" provides approximately ${formatMonths(runwayA)} of runway.`);
  } else {
    const diff = Math.abs(runwayA - runwayB);
    if (diff < 1) {
      prose.push(`Both scenarios offer a similar runway of approximately ${formatMonths(runwayA)}.`);
    } else {
      const longer = runwayA > runwayB ? a.scenario.name : b.scenario.name;
      prose.push(`"${longer}" extends financial stability approximately ${formatMonths(diff)} longer.`);
    }
  }

  if (a.results.zone !== b.results.zone) {
    prose.push(`"${a.scenario.name}" is in the ${ZONE_LABEL[a.results.zone]} zone, while "${b.scenario.name}" is in the ${ZONE_LABEL[b.results.zone]} zone.`);
  } else {
    prose.push(`Both scenarios fall in the ${ZONE_LABEL[a.results.zone]} zone.`);
  }

  const cfA = a.results.monthlyCashFlow.realistic;
  const cfB = b.results.monthlyCashFlow.realistic;
  const cfDiff = Math.abs(cfA - cfB);
  if (cfDiff > 50) {
    const better = cfA > cfB ? a.scenario.name : b.scenario.name;
    prose.push(`"${better}" shows a stronger monthly cash flow by approximately ${formatCurrency(Math.round(cfDiff))}.`);
  }

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Comparison"
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoBase64={logoBase64}
    >
      <SectionHeading title="Scenario Comparison" />

      <div className="dr-comparison-layout">
        <div className="dr-comparison-prose">
          {prose.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </div>

        <div className="dr-comparison-cards">
          <ScenarioCard item={a} />
          <ScenarioCard item={b} />
        </div>
      </div>
    </PageShell>
  );
}

// ─── Range of Outcomes page ───────────────────────────────────────────────────

interface OutcomesPageProps {
  items: ScenarioWithResults[];
  includeWorst: boolean;
  bgVariant: BgVariant;
  logoBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function OutcomeBar({
  label,
  months,
  maxMonths,
  color,
}: {
  label: string;
  months: number;
  maxMonths: number;
  color: string;
}) {
  const pct = months === Infinity ? 100 : Math.min(100, (months / maxMonths) * 100);
  const display = months === Infinity ? '∞' : formatMonths(months);

  return (
    <div className="dr-outcome-bar-row">
      <span className="dr-outcome-bar-label">{label}</span>
      <div className="dr-outcome-bar-track">
        <div
          className="dr-outcome-bar-fill"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <span className="dr-outcome-bar-value">{display}</span>
    </div>
  );
}

function OutcomesPage({
  items,
  includeWorst,
  bgVariant,
  logoBase64,
  snapshotName,
  pageNum,
  totalPages,
}: OutcomesPageProps) {
  const allFinite = items
    .flatMap(({ results }) => [
      results.runway.optimistic,
      results.runway.realistic,
      ...(includeWorst ? [results.runway.pessimistic] : []),
    ])
    .filter((v) => v !== Infinity);
  const maxMonths = Math.max(...allFinite, 1);

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Range of Outcomes"
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoBase64={logoBase64}
    >
      <SectionHeading title="Range of Outcomes" />

      <div className="dr-outcomes-list">
        {items.map(({ scenario, results }) => (
          <div key={scenario.id} className="dr-card">
            <div className="dr-outcomes-scenario-name">{scenario.name}</div>
            <OutcomeBar label="Best case"  months={results.runway.optimistic}  maxMonths={maxMonths} color={ZONE_COLOR.safe} />
            <OutcomeBar label="Realistic"  months={results.runway.realistic}   maxMonths={maxMonths} color="#8b7cf7" />
            {includeWorst && (
              <OutcomeBar label="Worst case" months={results.runway.pessimistic} maxMonths={maxMonths} color={ZONE_COLOR.stress} />
            )}
          </div>
        ))}
      </div>
    </PageShell>
  );
}

// ─── Risk Timeline page (standalone) ─────────────────────────────────────────

interface TimelinePageProps {
  milestones: TimelineMilestone[];
  bgVariant: BgVariant;
  logoBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function TimelinePage({
  milestones,
  bgVariant,
  logoBase64,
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
      logoBase64={logoBase64}
    >
      <SectionHeading title="Risk Timeline" />

      <div className="dr-split-layout">
        <div className="dr-split-intro">
          <p>Key financial milestones based on your current trajectory and scenario assumptions.</p>
        </div>

        <div className="dr-split-content">
          <div className="dr-timeline-list">
            {milestones.map((m, i) => {
              const color = getMilestoneColor(m);
              const isLast = i === milestones.length - 1;
              return (
                <div key={i} className="dr-timeline-item">
                  <div className="dr-timeline-item__track">
                    <div className="dr-timeline-item__dot" style={{ background: color }} />
                    {!isLast && <div className="dr-timeline-item__line" />}
                  </div>
                  <div className="dr-timeline-item__body">
                    <div className="dr-timeline-item__label">{m.label}</div>
                    <div className="dr-timeline-item__desc">{m.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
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
  logoBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function WhatIfsPage({
  whatIfs,
  resilienceChecks,
  isSafeMode,
  bgVariant,
  logoBase64,
  snapshotName,
  pageNum,
  totalPages,
}: WhatIfsPageProps) {
  const title = isSafeMode ? 'Resilience Checks' : 'What Needs to Go Right';

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName={title}
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoBase64={logoBase64}
    >
      <SectionHeading title={title} />

      <div className="dr-split-layout">
        <div className="dr-split-intro">
          <p>
            {isSafeMode
              ? 'Checks to help you sustain your current financial health over time.'
              : 'Key conditions that need to hold for this scenario to work as planned.'}
          </p>
        </div>

        <div className="dr-split-content">
          {isSafeMode ? (
            resilienceChecks.map((check, i) => (
              <div key={i} className="dr-card dr-resilience-item">
                <div className="dr-resilience-item__label">{check.label}</div>
                <div className="dr-resilience-item__desc">{check.description}</div>
              </div>
            ))
          ) : (
            whatIfs.map((wi, i) => {
              const zoneColor = ZONE_COLOR[wi.zone];
              return (
                <div
                  key={i}
                  className="dr-whatif-item"
                  style={{ borderLeft: `3px solid ${zoneColor}` }}
                >
                  <div className="dr-whatif-item__condition">{wi.condition}</div>
                  <div className="dr-whatif-item__right">
                    <ZoneBadge zone={wi.zone} />
                    {wi.runway !== undefined && (
                      <span className="dr-whatif-item__runway">{wi.runway}mo</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </PageShell>
  );
}

// ─── Combined Insights page (timeline + whatifs on one page) ──────────────────

interface CombinedInsightsPageProps {
  milestones: TimelineMilestone[];
  whatIfs: WhatIfResult[];
  resilienceChecks: ResilienceCheck[];
  isSafeMode: boolean;
  bgVariant: BgVariant;
  logoBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function CombinedInsightsPage({
  milestones,
  whatIfs,
  resilienceChecks,
  isSafeMode,
  bgVariant,
  logoBase64,
  snapshotName,
  pageNum,
  totalPages,
}: CombinedInsightsPageProps) {
  const whatIfTitle = isSafeMode ? 'Resilience Checks' : 'What Needs to Go Right';

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Insights"
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoBase64={logoBase64}
    >
      <div className="dr-insights-grid">
        {/* Left column: Risk Timeline */}
        <div className="dr-insights-col">
          <div className="dr-insights-col__heading">Risk Timeline</div>
          <div className="dr-timeline-list">
            {milestones.map((m, i) => {
              const color = getMilestoneColor(m);
              const isLast = i === milestones.length - 1;
              return (
                <div key={i} className="dr-timeline-item">
                  <div className="dr-timeline-item__track">
                    <div className="dr-timeline-item__dot" style={{ background: color }} />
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
        </div>

        {/* Right column: What Needs to Go Right */}
        <div className="dr-insights-col">
          <div className="dr-insights-col__heading">{whatIfTitle}</div>
          <div className="dr-split-content">
            {isSafeMode ? (
              resilienceChecks.map((check, i) => (
                <div key={i} className="dr-card dr-resilience-item">
                  <div className="dr-resilience-item__label">{check.label}</div>
                  <div className="dr-resilience-item__desc">{check.description}</div>
                </div>
              ))
            ) : (
              whatIfs.map((wi, i) => {
                const zoneColor = ZONE_COLOR[wi.zone];
                return (
                  <div
                    key={i}
                    className="dr-whatif-item"
                    style={{ borderLeft: `3px solid ${zoneColor}` }}
                  >
                    <div className="dr-whatif-item__condition">{wi.condition}</div>
                    <div className="dr-whatif-item__right">
                      <ZoneBadge zone={wi.zone} />
                      {wi.runway !== undefined && (
                        <span className="dr-whatif-item__runway">{wi.runway}mo</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}

// ─── Zone Summary page ────────────────────────────────────────────────────────

interface ZoneSummaryPageProps {
  zone: ZoneType;
  runway: number;
  bgVariant: BgVariant;
  logoBase64: string;
  snapshotName: string;
  pageNum: number;
  totalPages: number;
}

function ZoneSummaryPage({
  zone,
  runway,
  bgVariant,
  logoBase64,
  snapshotName,
  pageNum,
  totalPages,
}: ZoneSummaryPageProps) {
  const color = ZONE_COLOR[zone];
  const bg    = ZONE_BG[zone];
  const runwayStr = runway === Infinity ? 'indefinite' : formatMonths(runway);

  return (
    <PageShell
      bgVariant={bgVariant}
      sectionName="Zone Summary"
      pageNum={pageNum}
      totalPages={totalPages}
      snapshotName={snapshotName}
      logoBase64={logoBase64}
    >
      <SectionHeading title="Zone Summary" />

      <div className="dr-zone-summary-center">
        <div
          className="dr-zone-big"
          style={{ background: bg, border: `1px solid ${color}` }}
        >
          <div className="dr-zone-big__label" style={{ color }}>{ZONE_LABEL[zone]}</div>
          <div className="dr-zone-big__runway">{runwayStr} runway</div>
        </div>

        <p className="dr-zone-summary-explanation">{ZONE_EXPLANATION[zone]}</p>
      </div>
    </PageShell>
  );
}

// ─── Page spec union type ─────────────────────────────────────────────────────

export type PageSpec =
  | { type: 'cover';    zone: ZoneType; runway: number; cashFlow: number }
  | { type: 'scenarios'; items: ScenarioWithResults[]; pageLabel: string }
  | { type: 'comparison'; a: ScenarioWithResults; b: ScenarioWithResults }
  | { type: 'outcomes';  items: ScenarioWithResults[]; includeWorst: boolean }
  | { type: 'timeline';  milestones: TimelineMilestone[] }
  | { type: 'whatifs';   whatIfs: WhatIfResult[]; resilienceChecks: ResilienceCheck[]; isSafeMode: boolean }
  | { type: 'insights';  milestones: TimelineMilestone[]; whatIfs: WhatIfResult[]; resilienceChecks: ResilienceCheck[]; isSafeMode: boolean }
  | { type: 'zone';      zone: ZoneType; runway: number };

// ─── DarkReport (root component) ─────────────────────────────────────────────

export interface DarkReportProps {
  specs: PageSpec[];
  logoBase64: string;
  date: string;
  snapshotName: string;
}

const BG_CYCLE: BgVariant[] = ['A', 'B', 'C'];

function PageRenderer({
  spec,
  bgVariant,
  pageNum,
  totalPages,
  logoBase64,
  date,
  snapshotName,
}: {
  spec: PageSpec;
  bgVariant: BgVariant;
  pageNum: number;
  totalPages: number;
  logoBase64: string;
  date: string;
  snapshotName: string;
}) {
  const common = { bgVariant, pageNum, totalPages, logoBase64, snapshotName };

  switch (spec.type) {
    case 'cover':
      return (
        <CoverPage
          logoBase64={logoBase64}
          date={date}
          snapshotName={snapshotName}
          zone={spec.zone}
          runway={spec.runway}
          cashFlow={spec.cashFlow}
        />
      );
    case 'scenarios':
      return <ScenariosPage {...common} items={spec.items} pageLabel={spec.pageLabel} />;
    case 'comparison':
      return <ComparisonPage {...common} a={spec.a} b={spec.b} />;
    case 'outcomes':
      return <OutcomesPage {...common} items={spec.items} includeWorst={spec.includeWorst} />;
    case 'timeline':
      return <TimelinePage {...common} milestones={spec.milestones} />;
    case 'whatifs':
      return (
        <WhatIfsPage
          {...common}
          whatIfs={spec.whatIfs}
          resilienceChecks={spec.resilienceChecks}
          isSafeMode={spec.isSafeMode}
        />
      );
    case 'insights':
      return (
        <CombinedInsightsPage
          {...common}
          milestones={spec.milestones}
          whatIfs={spec.whatIfs}
          resilienceChecks={spec.resilienceChecks}
          isSafeMode={spec.isSafeMode}
        />
      );
    case 'zone':
      return <ZoneSummaryPage {...common} zone={spec.zone} runway={spec.runway} />;
    default:
      return null;
  }
}

export function DarkReport({ specs, logoBase64, date, snapshotName }: DarkReportProps) {
  return (
    <div>
      {specs.map((spec, i) => (
        <div key={i} data-pdf-page="">
          <PageRenderer
            spec={spec}
            bgVariant={BG_CYCLE[i % 3]}
            pageNum={i + 1}
            totalPages={specs.length}
            logoBase64={logoBase64}
            date={date}
            snapshotName={snapshotName}
          />
        </div>
      ))}
    </div>
  );
}
