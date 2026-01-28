import { useState, useCallback, useEffect } from 'react';
import type { Range } from '../../types';
import { formatCurrency, CURRENCY_CONFIG } from '../../constants';
import './RangeSlider.css';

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
}: RangeSliderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [minInputValue, setMinInputValue] = useState(value.min.toString());
  const [maxInputValue, setMaxInputValue] = useState(value.max.toString());

  // Sync input values when prop value changes from external sources
  useEffect(() => {
    setMinInputValue(value.min.toString());
  }, [value.min]);

  useEffect(() => {
    setMaxInputValue(value.max.toString());
  }, [value.max]);

  const getPercent = useCallback(
    (val: number) => ((val - min) / (max - min)) * 100,
    [min, max]
  );

  // Round value to nearest step
  const roundToStep = (val: number): number => {
    return Math.round(val / step) * step;
  };

  // Clamp value within bounds
  const clamp = (val: number, minVal: number, maxVal: number): number => {
    return Math.max(minVal, Math.min(maxVal, val));
  };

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

  const handleInputKeyDown = (e: React.KeyboardEvent, isMin: boolean) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (isMin) {
        handleMinInputBlur();
      } else {
        handleMaxInputBlur();
      }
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
          {formatValue(value.min)} – {formatValue(value.max)}
        </span>
      </div>

      {/* Number inputs - side by side grid */}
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
              onKeyDown={(e) => handleInputKeyDown(e, true)}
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
              onKeyDown={(e) => handleInputKeyDown(e, false)}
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

      {helpText && <p className="range-slider__help">{helpText}</p>}

      <div className="range-slider__bounds">
        <span>{formatValue(min)}</span>
        <span>{formatValue(max)}</span>
      </div>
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

  // Sync input value when prop value changes
  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  // Round value to nearest step
  const roundToStep = (val: number): number => {
    return Math.round(val / step) * step;
  };

  // Clamp value within bounds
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

      {/* Single number input */}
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

      <div className="range-slider__bounds">
        <span>{formatValue(min)}</span>
        <span>{formatValue(max)}</span>
      </div>
    </div>
  );
}
