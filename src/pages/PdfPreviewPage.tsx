import { useEffect, useState } from 'react';
import {
  DarkReport,
  type PageSpec,
  type ScenarioWithResults,
} from '../utils/pdf/dark/DarkReport';
import {
  loadLogoAsBase64,
  loadLogoTextAsBase64,
  formatPDFDate,
} from '../utils/pdf/pdfHelpers';
import type { Scenario, CalculationResults } from '../types';

// ─── Mock data ────────────────────────────────────────────────────────────────

const SCENARIO_A: Scenario = {
  id: 'preview-a',
  snapshotId: 'preview',
  createdAt: new Date().toISOString(),
  name: 'Current Situation',
  type: 'stay',
  description: 'Keep everything as is and observe the natural runway.',
  adjustments: { primaryIncome: null, sideIncome: null, fixedCosts: null, variableCosts: null },
};

const RESULTS_A: CalculationResults = {
  scenarioId: 'preview-a',
  calculatedAt: new Date().toISOString(),
  runway: { optimistic: 26, realistic: 18, pessimistic: 11 },
  monthlyCashFlow: { optimistic: 900, realistic: 400, pessimistic: -150 },
  zone: 'safe',
  zoneThresholds: { safe: 12, caution: 6, stress: 3 },
};

const SCENARIO_B: Scenario = {
  id: 'preview-b',
  snapshotId: 'preview',
  createdAt: new Date().toISOString(),
  name: 'Quit Job, Go Freelance',
  type: 'quit',
  description: 'Leave employment and transition to freelance income over 3 months.',
  adjustments: {
    primaryIncome: { min: 1500, max: 3500 },
    sideIncome: null,
    fixedCosts: null,
    variableCosts: null,
  },
};

const RESULTS_B: CalculationResults = {
  scenarioId: 'preview-b',
  calculatedAt: new Date().toISOString(),
  runway: { optimistic: 15, realistic: 8, pessimistic: 4 },
  monthlyCashFlow: { optimistic: 200, realistic: -350, pessimistic: -900 },
  zone: 'caution',
  zoneThresholds: { safe: 12, caution: 6, stress: 3 },
  comparison: { baselineScenarioId: 'preview-a', runwayDifference: -10, riskChange: 'higher' },
};

const SR_A: ScenarioWithResults = { scenario: SCENARIO_A, results: RESULTS_A, baselineRunway: 18 };
const SR_B: ScenarioWithResults = { scenario: SCENARIO_B, results: RESULTS_B, baselineRunway: 18 };

const MOCK_PAGES: PageSpec[] = [
  {
    type: 'cover',
    zone: 'safe',
    runway: 18,
    cashFlow: 400,
    income: 4500,
    expenses: 4100,
    liquidAssets: 28000,
    totalDebt: 5000,
  },
  {
    type: 'scenarios',
    items: [SR_A, SR_B],
    pageLabel: 'Scenarios',
  },
  {
    type: 'comparison',
    a: SR_A,
    b: SR_B,
  },
  {
    type: 'outcomes',
    items: [SR_A, SR_B],
    includeWorst: true,
    pageLabel: 'Range of Outcomes',
  },
  {
    type: 'insights',
    milestones: [
      { label: 'Today', description: 'Your current financial position is stable.', type: 'today', zone: 'safe' },
      { label: 'Month 6', description: 'Savings buffer begins to thin. Monitor spending closely.', type: 'warning', zone: 'caution' },
      { label: 'Month 12', description: 'One year in — runway still healthy if income holds steady.', type: 'success', zone: 'safe' },
      { label: 'Month 18', description: 'Liquid savings approach minimum safety threshold.', type: 'critical', zone: 'stress' },
    ],
    whatIfs: [
      { condition: 'Income drops 20%', zone: 'caution', label: 'Caution', runway: 11 },
      { condition: 'Unexpected €3,000 expense', zone: 'caution', label: 'Caution', runway: 13 },
      { condition: 'Income stops entirely', zone: 'critical', label: 'Critical', runway: 5 },
    ],
    resilienceChecks: [],
    isSafeMode: false,
  },
  {
    type: 'zone',
    zone: 'safe',
    runway: 18,
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export function PdfPreviewPage() {
  const [logos, setLogos] = useState<{ icon: string; text: string } | null>(null);

  useEffect(() => {
    Promise.all([loadLogoAsBase64(), loadLogoTextAsBase64()]).then(([icon, text]) =>
      setLogos({ icon, text })
    );
  }, []);

  return (
    <div
      style={{
        background: '#0a0a0f',
        minHeight: '100vh',
        padding: '32px 24px',
        boxSizing: 'border-box',
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '28px',
          paddingBottom: '16px',
          borderBottom: '1px solid #2a2a3a',
        }}
      >
        <h1
          style={{
            color: '#8b7cf7',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '16px',
            fontWeight: 700,
            margin: 0,
            letterSpacing: '-0.02em',
          }}
        >
          PDF Preview — Dark Report
        </h1>
        <span
          style={{
            color: '#8882a0',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '12px',
          }}
        >
          {MOCK_PAGES.length} pages · Edit DarkReport.tsx / DarkReport.css and save to hot-reload
        </span>
      </div>

      {/* Pages */}
      {!logos ? (
        <p style={{ color: '#8882a0', fontFamily: 'system-ui, sans-serif', fontSize: '14px' }}>
          Loading logos…
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', alignItems: 'flex-start' }}>
          <DarkReport
            specs={MOCK_PAGES}
            logoBase64={logos.icon}
            logoTextBase64={logos.text}
            date={formatPDFDate()}
            snapshotName="Preview Snapshot"
          />
        </div>
      )}
    </div>
  );
}
