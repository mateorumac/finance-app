import type { Snapshot, ZoneType } from '../../types';
import {
  calculateRunway,
  calculateMonthlyCashFlow,
  determineZone,
} from '../../utils/calculations';
import { formatCurrency } from '../../constants';
import './MonthlyCheckIn.css';

interface MonthlyCheckInProps {
  currentSnapshot: Snapshot;
  previousSnapshot: Snapshot;
}

function formatZoneLabel(zone: ZoneType): string {
  return zone.charAt(0).toUpperCase() + zone.slice(1);
}

function formatCashFlowSummary(current: number, previous: number): string {
  const delta = current - previous;

  if (Math.abs(delta) < 1) {
    return 'Cash flow steady';
  }

  const sign = delta >= 0 ? '+' : '';
  return `Cash flow ${sign}${formatCurrency(delta)}`;
}

function formatRunwaySummary(current: number, previous: number): string {
  // Handle infinite runway cases
  if (current === Infinity && previous === Infinity) {
    return 'Runway stable';
  }
  if (current === Infinity) {
    return 'Runway sustainable';
  }
  if (previous === Infinity) {
    return 'Runway limited';
  }

  const delta = current - previous;

  if (Math.abs(delta) < 0.1) {
    return 'Runway unchanged';
  }

  const sign = delta >= 0 ? '+' : '';
  return `Runway ${sign}${delta.toFixed(1)}mo`;
}

function formatZoneSummary(current: ZoneType, previous: ZoneType): string {
  if (current === previous) {
    return `Zone stable (${formatZoneLabel(current)})`;
  }

  return `${formatZoneLabel(previous)} → ${formatZoneLabel(current)}`;
}

export function MonthlyCheckIn({ currentSnapshot, previousSnapshot }: MonthlyCheckInProps) {
  // Calculate values for current snapshot (baseline = "Stay at Job")
  const currentRunway = calculateRunway(currentSnapshot, 'realistic');
  const currentCashFlow = calculateMonthlyCashFlow(currentSnapshot, 'realistic');
  const currentZone = determineZone(currentRunway);

  // Calculate values for previous snapshot
  const previousRunway = calculateRunway(previousSnapshot, 'realistic');
  const previousCashFlow = calculateMonthlyCashFlow(previousSnapshot, 'realistic');
  const previousZone = determineZone(previousRunway);

  // Format summaries for single-line display
  const cashFlowSummary = formatCashFlowSummary(currentCashFlow, previousCashFlow);
  const runwaySummary = formatRunwaySummary(currentRunway, previousRunway);
  const zoneSummary = formatZoneSummary(currentZone, previousZone);

  // Determine which values actually changed (for selective bolding)
  const cashFlowChanged = Math.abs(currentCashFlow - previousCashFlow) >= 1;
  const runwayChanged =
    (currentRunway === Infinity) !== (previousRunway === Infinity) ||
    (currentRunway !== Infinity && previousRunway !== Infinity && Math.abs(currentRunway - previousRunway) >= 0.1);
  const zoneChanged = currentZone !== previousZone;

  return (
    <div className="snapshot-banner">
      <span className="snapshot-banner__label">Compared to last snapshot</span>
      <span className="snapshot-banner__summary">
        {cashFlowChanged ? <strong>{cashFlowSummary}</strong> : cashFlowSummary}
        <span className="snapshot-banner__dot">&middot;</span>
        {runwayChanged ? <strong>{runwaySummary}</strong> : runwaySummary}
        <span className="snapshot-banner__dot">&middot;</span>
        {zoneChanged ? <strong>{zoneSummary}</strong> : zoneSummary}
      </span>
    </div>
  );
}
