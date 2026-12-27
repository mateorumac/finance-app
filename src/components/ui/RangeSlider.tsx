import { useState } from 'react';
import type { Range } from '../../types';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../context/I18nContext';
import './RangeSlider.css';

type InputMode = 'range' | 'exact';

interface RangeSliderProps {
  label: string;
  value: Range;
  onChange: (value: Range) => void;
  min: number;
  max: number;
  step?: number;
  helpText?: string;
  formatValue?: (value: number) => string;
  currencySymbol?: string;
  allowModeToggle?: boolean;
}

export function RangeSlider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  helpText,
  formatValue,
  currencySymbol,
  allowModeToggle = true,
}: RangeSliderProps) {
  const { formatMoney, currencySymbol: defaultSymbol } = useSettings();
  const { t } = useTranslation();
  const effectiveFmt = formatValue ?? formatMoney;
  const effectiveSymbol = currencySymbol ?? defaultSymbol;
  const [minInputValue, setMinInputValue] = useState(value.min.toString());
  const [maxInputValue, setMaxInputValue] = useState(value.max.toString());

  // Determine mode based on whether min equals max
  const [mode, setMode] = useState<InputMode>(
    value.min === value.max && value.min > 0 ? 'exact' : 'range'
  );
  const [exactInputValue, setExactInputValue] = useState(
    value.min === value.max ? value.min.toString() : ((value.min + value.max) / 2).toString()
  );

  // Sync input values when prop value changes from external sources
  const [synced, setSynced] = useState({ min: value.min, max: value.max, mode });
  if (synced.min !== value.min || synced.max !== value.max || synced.mode !== mode) {
    setSynced({ min: value.min, max: value.max, mode });
    if (synced.min !== value.min) setMinInputValue(value.min.toString());
    if (synced.max !== value.max) setMaxInputValue(value.max.toString());
    if (mode === 'exact') setExactInputValue(value.min.toString());
  }

  const roundToStep = (val: number): number => {
    return Math.round(val / step) * step;
  };

  const clamp = (val: number, minVal: number, maxVal: number): number => {
    return Math.max(minVal, Math.min(maxVal, val));
  };

  const handleModeToggle = () => {
    const newMode = mode === 'range' ? 'exact' : 'range';
    setMode(newMode);

    if (newMode === 'exact') {
      // Switch to exact: use average of current range
      const avg = roundToStep((value.min + value.max) / 2);
      const clamped = clamp(avg, min, max);
      onChange({ min: clamped, max: clamped });
      setExactInputValue(clamped.toString());
    } else {
      // Switch to range: create a spread around current value
      const current = value.min;
      const spread = Math.max(step * 10, current * 0.1);
      const newMin = roundToStep(clamp(current - spread, min, max - step));
      const newMax = roundToStep(clamp(current + spread, min + step, max));
      onChange({ min: newMin, max: newMax });
    }
  };

  const handleMinInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMinInputValue(e.target.value);
  };

  const handleMaxInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMaxInputValue(e.target.value);
  };

  const handleMinInputBlur = () => {
    const parsed = parseFloat(minInputValue.replace(/[^0-9.-]/g, ''));
    if (isNaN(parsed)) {
      setMinInputValue(value.min.toString());
      return;
    }
    // Clamp to slider bounds only - don't constrain to current max
    const clamped = clamp(parsed, min, max);
    onChange({ ...value, min: clamped });
    setMinInputValue(clamped.toString());
  };

  const handleMaxInputBlur = () => {
    const parsed = parseFloat(maxInputValue.replace(/[^0-9.-]/g, ''));
    if (isNaN(parsed)) {
      setMaxInputValue(value.max.toString());
      return;
    }
    // Clamp to slider bounds only - don't constrain to current min
    const clamped = clamp(parsed, min, max);
    onChange({ ...value, max: clamped });
    setMaxInputValue(clamped.toString());
  };

  const handleExactInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setExactInputValue(e.target.value);
  };

  const handleExactInputBlur = () => {
    const parsed = parseFloat(exactInputValue.replace(/[^0-9.-]/g, ''));
    if (isNaN(parsed)) {
      setExactInputValue(value.min.toString());
      return;
    }
    // Allow any value - only clamp to bounds, don't snap to step
    const clamped = clamp(parsed, min, max);
    onChange({ min: clamped, max: clamped });
    setExactInputValue(clamped.toString());
  };

  const handleInputKeyDown = (e: React.KeyboardEvent, handler: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handler();
      (e.target as HTMLInputElement).blur();
    }
  };

  return (
    <div className="range-slider">
      <div className="range-slider__header">
        <label className="range-slider__label">{label}</label>
        <span className="range-slider__values">
          {mode === 'exact' || value.min === value.max
            ? effectiveFmt(value.min)
            : `${effectiveFmt(value.min)} – ${effectiveFmt(value.max)}`}
        </span>
      </div>

      {helpText && <p className="range-slider__help">{helpText}</p>}

      {allowModeToggle && (
        <div className="range-slider__mode-toggle">
          <button
            type="button"
            className={`range-slider__mode-btn ${mode === 'range' ? 'range-slider__mode-btn--active' : ''}`}
            onClick={() => mode !== 'range' && handleModeToggle()}
          >
            {t.ui.sliderRange}
          </button>
          <button
            type="button"
            className={`range-slider__mode-btn ${mode === 'exact' ? 'range-slider__mode-btn--active' : ''}`}
            onClick={() => mode !== 'exact' && handleModeToggle()}
          >
            {t.ui.sliderExact}
          </button>
        </div>
      )}

      {mode === 'range' ? (
        <div className="range-slider__inputs">
          <div className="range-slider__input-group">
            <span className="range-slider__input-label">{t.ui.sliderMin}</span>
            <div className="range-slider__number-wrapper">
              <span className="range-slider__currency">{effectiveSymbol}</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={minInputValue}
                onChange={handleMinInputChange}
                onBlur={handleMinInputBlur}
                onKeyDown={(e) => handleInputKeyDown(e, handleMinInputBlur)}
                onFocus={(e) => e.target.select()}
                className="range-slider__number-input"
                aria-label={t.ui.sliderAriaMin.replace('{label}', label)}
              />
            </div>
          </div>
          <div className="range-slider__input-group">
            <span className="range-slider__input-label">{t.ui.sliderMax}</span>
            <div className="range-slider__number-wrapper">
              <span className="range-slider__currency">{effectiveSymbol}</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={maxInputValue}
                onChange={handleMaxInputChange}
                onBlur={handleMaxInputBlur}
                onKeyDown={(e) => handleInputKeyDown(e, handleMaxInputBlur)}
                onFocus={(e) => e.target.select()}
                className="range-slider__number-input"
                aria-label={t.ui.sliderAriaMax.replace('{label}', label)}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="range-slider__inputs range-slider__inputs--single">
          <div className="range-slider__input-group">
            <span className="range-slider__input-label">{t.ui.sliderValue}</span>
            <div className="range-slider__number-wrapper">
              <span className="range-slider__currency">{effectiveSymbol}</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={exactInputValue}
                onChange={handleExactInputChange}
                onBlur={handleExactInputBlur}
                onKeyDown={(e) => handleInputKeyDown(e, handleExactInputBlur)}
                onFocus={(e) => e.target.select()}
                className="range-slider__number-input"
                aria-label={t.ui.sliderAriaExact.replace('{label}', label)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface SingleSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  helpText?: string;
  formatValue?: (value: number) => string;
  currencySymbol?: string;
}

export function SingleSlider({
  label,
  value,
  onChange,
  min,
  max,
  helpText,
  formatValue,
  currencySymbol,
}: SingleSliderProps) {
  const { formatMoney, currencySymbol: defaultSymbol } = useSettings();
  const { t } = useTranslation();
  const effectiveFmt = formatValue ?? formatMoney;
  const effectiveSymbol = currencySymbol ?? defaultSymbol;
  const [inputValue, setInputValue] = useState(value.toString());

  const [syncedValue, setSyncedValue] = useState(value);
  if (syncedValue !== value) {
    setSyncedValue(value);
    setInputValue(value.toString());
  }

  const clamp = (val: number, minVal: number, maxVal: number): number => {
    return Math.max(minVal, Math.min(maxVal, val));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleInputBlur = () => {
    const parsed = parseFloat(inputValue.replace(/[^0-9.-]/g, ''));
    if (isNaN(parsed)) {
      setInputValue(value.toString());
      return;
    }
    // Allow any value - only clamp to bounds, don't snap to step
    const clamped = clamp(parsed, min, max);
    onChange(clamped);
    setInputValue(clamped.toString());
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleInputBlur();
      (e.target as HTMLInputElement).blur();
    }
  };

  return (
    <div className="range-slider">
      <div className="range-slider__header">
        <label className="range-slider__label">{label}</label>
        <span className="range-slider__values">{effectiveFmt(value)}</span>
      </div>

      {helpText && <p className="range-slider__help">{helpText}</p>}

      <div className="range-slider__inputs range-slider__inputs--single">
        <div className="range-slider__input-group">
          <span className="range-slider__input-label">{t.ui.sliderValue}</span>
          <div className="range-slider__number-wrapper">
            <span className="range-slider__currency">{effectiveSymbol}</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={inputValue}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              onKeyDown={handleInputKeyDown}
              onFocus={(e) => e.target.select()}
              className="range-slider__number-input"
              aria-label={t.ui.sliderAriaExact.replace('{label}', label)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
