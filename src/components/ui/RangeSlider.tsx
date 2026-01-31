import { useState, useCallback, useEffect } from 'react';
import type { Range } from '../../types';
import { formatCurrency, CURRENCY_CONFIG } from '../../constants';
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
  formatValue = formatCurrency,
  currencySymbol = CURRENCY_CONFIG.symbol,
  allowModeToggle = true,
}: RangeSliderProps) {
  const [isDragging, setIsDragging] = useState(false);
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
  useEffect(() => {
    setMinInputValue(value.min.toString());
  }, [value.min]);

  useEffect(() => {
    setMaxInputValue(value.max.toString());
  }, [value.max]);

  useEffect(() => {
    if (mode === 'exact') {
      setExactInputValue(value.min.toString());
    }
  }, [value.min, mode]);

  const getPercent = useCallback(
    (val: number) => ((val - min) / (max - min)) * 100,
    [min, max]
  );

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

  // Range mode handlers
  const handleMinSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMin = Math.min(Number(e.target.value), value.max - step);
    onChange({ ...value, min: newMin });
  };

  const handleMaxSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMax = Math.max(Number(e.target.value), value.min + step);
    onChange({ ...value, max: newMax });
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
    const rounded = roundToStep(parsed);
    const clamped = clamp(rounded, min, value.max - step);
    onChange({ ...value, min: clamped });
    setMinInputValue(clamped.toString());
  };

  const handleMaxInputBlur = () => {
    const parsed = parseFloat(maxInputValue.replace(/[^0-9.-]/g, ''));
    if (isNaN(parsed)) {
      setMaxInputValue(value.max.toString());
      return;
    }
    const rounded = roundToStep(parsed);
    const clamped = clamp(rounded, value.min + step, max);
    onChange({ ...value, max: clamped });
    setMaxInputValue(clamped.toString());
  };

  // Exact mode handlers
  const handleExactSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    onChange({ min: val, max: val });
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
    const rounded = roundToStep(parsed);
    const clamped = clamp(rounded, min, max);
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

  const minPercent = getPercent(value.min);
  const maxPercent = getPercent(value.max);

  return (
    <div className={`range-slider ${isDragging ? 'range-slider--dragging' : ''}`}>
      <div className="range-slider__header">
        <label className="range-slider__label">{label}</label>
        <span className="range-slider__values">
          {mode === 'exact' || value.min === value.max
            ? formatValue(value.min)
            : `${formatValue(value.min)} – ${formatValue(value.max)}`}
        </span>
      </div>

      {allowModeToggle && (
        <div className="range-slider__mode-toggle">
          <button
            type="button"
            className={`range-slider__mode-btn ${mode === 'range' ? 'range-slider__mode-btn--active' : ''}`}
            onClick={() => mode !== 'range' && handleModeToggle()}
          >
            Range
          </button>
          <button
            type="button"
            className={`range-slider__mode-btn ${mode === 'exact' ? 'range-slider__mode-btn--active' : ''}`}
            onClick={() => mode !== 'exact' && handleModeToggle()}
          >
            Exact
          </button>
        </div>
      )}

      {mode === 'range' ? (
        <>
          <div className="range-slider__inputs">
            <div className="range-slider__input-group">
              <span className="range-slider__input-label">Min</span>
              <div className="range-slider__number-wrapper">
                <span className="range-slider__currency">{currencySymbol}</span>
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
                  aria-label={`${label} minimum value`}
                />
              </div>
            </div>
            <div className="range-slider__input-group">
              <span className="range-slider__input-label">Max</span>
              <div className="range-slider__number-wrapper">
                <span className="range-slider__currency">{currencySymbol}</span>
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
                  aria-label={`${label} maximum value`}
                />
              </div>
            </div>
          </div>

          <div className="range-slider__track-container">
            <div className="range-slider__track">
              <div
                className="range-slider__range"
                style={{
                  left: `${minPercent}%`,
                  width: `${maxPercent - minPercent}%`,
                }}
              />
            </div>

            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={value.min}
              onChange={handleMinSliderChange}
              onMouseDown={() => setIsDragging(true)}
              onMouseUp={() => setIsDragging(false)}
              onTouchStart={() => setIsDragging(true)}
              onTouchEnd={() => setIsDragging(false)}
              className="range-slider__slider range-slider__slider--min"
              aria-label={`${label} minimum slider`}
            />
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={value.max}
              onChange={handleMaxSliderChange}
              onMouseDown={() => setIsDragging(true)}
              onMouseUp={() => setIsDragging(false)}
              onTouchStart={() => setIsDragging(true)}
              onTouchEnd={() => setIsDragging(false)}
              className="range-slider__slider range-slider__slider--max"
              aria-label={`${label} maximum slider`}
            />
          </div>
        </>
      ) : (
        <>
          <div className="range-slider__inputs range-slider__inputs--single">
            <div className="range-slider__input-group">
              <span className="range-slider__input-label">Value</span>
              <div className="range-slider__number-wrapper">
                <span className="range-slider__currency">{currencySymbol}</span>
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
                  aria-label={`${label} value`}
                />
              </div>
            </div>
          </div>

          <div className="range-slider__track-container range-slider__track-container--single">
            <div className="range-slider__track">
              <div
                className="range-slider__range"
                style={{
                  left: '0%',
                  width: `${minPercent}%`,
                }}
              />
            </div>

            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={value.min}
              onChange={handleExactSliderChange}
              onMouseDown={() => setIsDragging(true)}
              onMouseUp={() => setIsDragging(false)}
              onTouchStart={() => setIsDragging(true)}
              onTouchEnd={() => setIsDragging(false)}
              className="range-slider__slider"
              aria-label={label}
            />
          </div>
        </>
      )}

      {helpText && <p className="range-slider__help">{helpText}</p>}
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
  step = 1,
  helpText,
  formatValue = formatCurrency,
  currencySymbol = CURRENCY_CONFIG.symbol,
}: SingleSliderProps) {
  const [inputValue, setInputValue] = useState(value.toString());

  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  const roundToStep = (val: number): number => {
    return Math.round(val / step) * step;
  };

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
    const rounded = roundToStep(parsed);
    const clamped = clamp(rounded, min, max);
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
        <span className="range-slider__values">{formatValue(value)}</span>
      </div>

      <div className="range-slider__inputs range-slider__inputs--single">
        <div className="range-slider__input-group">
          <span className="range-slider__input-label">Value</span>
          <div className="range-slider__number-wrapper">
            <span className="range-slider__currency">{currencySymbol}</span>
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
              aria-label={`${label} value`}
            />
          </div>
        </div>
      </div>

      <div className="range-slider__track-container range-slider__track-container--single">
        <div className="range-slider__track">
          <div
            className="range-slider__range"
            style={{
              left: '0%',
              width: `${((value - min) / (max - min)) * 100}%`,
            }}
          />
        </div>

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="range-slider__slider"
          aria-label={label}
        />
      </div>

      {helpText && <p className="range-slider__help">{helpText}</p>}
    </div>
  );
}
