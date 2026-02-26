import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { Snapshot, Scenario } from '../../types';
import { generatePDF, type ExportSelections } from '../../utils/pdf/pdfGenerator';
import type { PDFAppearance } from '../../utils/pdf/pdfStyles';
import { useSettings } from '../../context/SettingsContext';
import './ExportModal.css';

interface ExportModalProps {
  isOpen: boolean;
  context: 'single' | 'compare';
  snapshot: Snapshot;
  scenarios: Scenario[];
  onClose: () => void;
}

interface CheckboxItemProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  indent?: boolean;
  secondary?: boolean;
}

function CheckboxItem({ id, label, checked, onChange, indent, secondary }: CheckboxItemProps) {
  return (
    <label
      htmlFor={id}
      className={`export-modal__check${indent ? ' export-modal__check--indent' : ''}${secondary ? ' export-modal__check--secondary' : ''}`}
    >
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="export-modal__checkbox"
      />
      <span className="export-modal__checkmark" />
      <span className="export-modal__check-label">{label}</span>
    </label>
  );
}

interface RadioItemProps {
  name: string;
  value: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: string) => void;
}

function RadioItem({ name, value, label, hint, checked, onChange }: RadioItemProps) {
  const id = `${name}-${value}`;
  return (
    <label htmlFor={id} className="export-modal__radio">
      <input
        type="radio"
        id={id}
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="export-modal__radio-input"
      />
      <span className="export-modal__radio-dot" />
      <span className="export-modal__radio-content">
        <span className="export-modal__radio-label">{label}</span>
        {hint && <span className="export-modal__radio-hint">{hint}</span>}
      </span>
    </label>
  );
}

const EXIT_DURATION = 200; // ms — matches enter timing

export function ExportModal({
  isOpen,
  context,
  snapshot,
  scenarios,
  onClose,
}: ExportModalProps) {
  const { currency } = useSettings();
  const modalRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loaderLate, setLoaderLate] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Section toggles
  const [selSnapshot, setSelSnapshot] = useState(true);
  const [selScenarioIds, setSelScenarioIds] = useState<string[]>(() =>
    scenarios.map(s => s.id)
  );
  const [selComparison, setSelComparison] = useState(context === 'compare');
  const [selOutcomes, setSelOutcomes] = useState(true);
  const [selWorstCase, setSelWorstCase] = useState(false);
  const [selTimeline, setSelTimeline] = useState(true);
  const [selWhatIfs, setSelWhatIfs] = useState(true);
  const [selZone, setSelZone] = useState(true);
  const [appearance, setAppearance] = useState<PDFAppearance>('dark');

  // Track mount/unmount with exit animation
  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setIsClosing(false);
    } else if (mounted) {
      // Was open, now closing — play exit animation
      setIsClosing(true);
      const timer = setTimeout(() => {
        setMounted(false);
        setIsClosing(false);
      }, EXIT_DURATION);
      return () => clearTimeout(timer);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Trigger close with animation
  const handleClose = useCallback(() => {
    if (isClosing) return;
    onClose();
  }, [isClosing, onClose]);

  // Reset state when modal opens with new scenarios
  useEffect(() => {
    if (isOpen) {
      setSelScenarioIds(scenarios.map(s => s.id));
      setSelComparison(context === 'compare');
      setIsGenerating(false);
    }
  }, [isOpen, scenarios, context]);

  // Switch loader message after ~2.2s
  useEffect(() => {
    if (!isGenerating) {
      setLoaderLate(false);
      return;
    }
    const t = setTimeout(() => setLoaderLate(true), 2200);
    return () => clearTimeout(t);
  }, [isGenerating]);

  // Keyboard + scroll lock
  useEffect(() => {
    if (!mounted || isClosing) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mounted, isClosing, handleClose]);

  const toggleScenario = useCallback((id: string, checked: boolean) => {
    setSelScenarioIds(prev =>
      checked ? [...prev, id] : prev.filter(s => s !== id)
    );
  }, []);

  const hasAnythingSelected =
    selSnapshot ||
    selScenarioIds.length > 0 ||
    selComparison ||
    selOutcomes ||
    selTimeline ||
    selWhatIfs ||
    selZone;

  const handleExport = async () => {
    setIsGenerating(true);
    try {
      const selections: ExportSelections = {
        snapshot: selSnapshot,
        scenarioIds: selScenarioIds,
        comparison: selComparison,
        outcomes: selOutcomes,
        includeWorstCase: selWorstCase,
        riskTimeline: selTimeline,
        whatIfs: selWhatIfs,
        zoneSummary: selZone,
      };

      await generatePDF({
        selections,
        snapshot,
        scenarios,
        context,
        appearance,
        currency,
      });

      handleClose();
    } catch (err) {
      console.error('PDF generation failed:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  if (!mounted) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) handleClose();
  };

  const showComparison = context === 'compare' || selScenarioIds.length >= 2;
  const showScenarioSubs = scenarios.length >= 2;

  const closingClass = isClosing ? ' is-closing' : '';

  return createPortal(
    <>
    {isGenerating && (
      <div className="pdf-loader" aria-live="polite" aria-atomic="true">
        <div className="pdf-loader__glow" />
        <p className="pdf-loader__msg">
          {loaderLate ? 'Finalizing your report\u2026' : 'Preparing your Decision Summary\u2026'}
        </p>
      </div>
    )}
    <div className={`export-modal__backdrop${closingClass}`} onClick={handleBackdropClick}>
      <div
        ref={modalRef}
        className={`export-modal${closingClass}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
      >
        <h2 id="export-modal-title" className="export-modal__title">
          Export Decision Summary
        </h2>
        <p className="export-modal__subtitle">
          Choose what you want to include.
        </p>

        <div className="export-modal__body">
          <div className="export-modal__sections">
            <CheckboxItem
              id="exp-snapshot"
              label="My Current Situation"
              checked={selSnapshot}
              onChange={setSelSnapshot}
            />

            {/* Scenarios */}
            {showScenarioSubs ? (
              <>
                <div className="export-modal__group-label">Scenarios</div>
                {scenarios.map(s => (
                  <CheckboxItem
                    key={s.id}
                    id={`exp-scenario-${s.id}`}
                    label={s.name}
                    checked={selScenarioIds.includes(s.id)}
                    onChange={(checked) => toggleScenario(s.id, checked)}
                    indent
                  />
                ))}
              </>
            ) : scenarios.length === 1 ? (
              <CheckboxItem
                id="exp-scenario-single"
                label={scenarios[0].name}
                checked={selScenarioIds.includes(scenarios[0].id)}
                onChange={(checked) => toggleScenario(scenarios[0].id, checked)}
              />
            ) : null}

            {showComparison && (
              <CheckboxItem
                id="exp-comparison"
                label="Scenario Comparison"
                checked={selComparison}
                onChange={setSelComparison}
              />
            )}

            <CheckboxItem
              id="exp-outcomes"
              label="Range of Outcomes"
              checked={selOutcomes}
              onChange={setSelOutcomes}
            />

            {selOutcomes && (
              <CheckboxItem
                id="exp-worst"
                label="Include worst case"
                checked={selWorstCase}
                onChange={setSelWorstCase}
                indent
                secondary
              />
            )}

            <CheckboxItem
              id="exp-timeline"
              label="Risk Timeline"
              checked={selTimeline}
              onChange={setSelTimeline}
            />

            <CheckboxItem
              id="exp-whatifs"
              label="What Needs to Go Right"
              checked={selWhatIfs}
              onChange={setSelWhatIfs}
            />

            <CheckboxItem
              id="exp-zone"
              label="Zone Summary"
              checked={selZone}
              onChange={setSelZone}
            />
          </div>

          <div className="export-modal__appearance">
            <div className="export-modal__group-label">Appearance</div>
            <div className="export-modal__radios">
              <RadioItem
                name="appearance"
                value="dark"
                label="Dark (App style)"
                hint="Recommended"
                checked={appearance === 'dark'}
                onChange={(v) => setAppearance(v as PDFAppearance)}
              />
              <RadioItem
                name="appearance"
                value="light"
                label="Light (Print friendly)"
                hint="Better for printing and saving ink."
                checked={appearance === 'light'}
                onChange={(v) => setAppearance(v as PDFAppearance)}
              />
            </div>
          </div>
        </div>

        <div className="export-modal__actions">
          <button
            className="export-modal__btn export-modal__btn--cancel"
            onClick={handleClose}
            disabled={isGenerating}
          >
            Cancel
          </button>
          <button
            className="export-modal__btn export-modal__btn--confirm"
            onClick={handleExport}
            disabled={!hasAnythingSelected || isGenerating}
          >
            {isGenerating ? 'Generating…' : 'Generate PDF'}
          </button>
        </div>
      </div>
    </div>
    </>,
    document.body
  );
}
