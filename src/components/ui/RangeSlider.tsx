import { useState, useCallback } from 'react';
import type { Range } from '../../types';
import { formatCurrency } from '../../constants';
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
}: RangeSliderProps) {
  const [isDragging, setIsDragging] = useState(false);

  const getPercent = useCallback(
    (val: number) => ((val - min) / (max - min)) * 100,
    [min, max]
  );

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMin = Math.min(Number(e.target.value), value.max - step);
    onChange({ ...value, min: newMin });
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newMax = Math.max(Number(e.target.value), value.min + step);
    onChange({ ...value, max: newMax });
  };

  const minPercent = getPercent(value.min);
  const maxPercent = getPercent(value.max);

  return (
    <div className={`range-slider ${isDragging ? 'range-slider--dragging' : ''}`}>
      <div className="range-slider__header">
        <label className="range-slider__label">{label}</label>
        <span className="range-slider__values">
          {formatValue(value.min)} - {formatValue(value.max)}
        </span>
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
          onChange={handleMinChange}
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onTouchStart={() => setIsDragging(true)}
          onTouchEnd={() => setIsDragging(false)}
          className="range-slider__input range-slider__input--min"
          aria-label={`${label} minimum`}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value.max}
          onChange={handleMaxChange}
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onTouchStart={() => setIsDragging(true)}
          onTouchEnd={() => setIsDragging(false)}
          className="range-slider__input range-slider__input--max"
          aria-label={`${label} maximum`}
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
}: SingleSliderProps) {
  return (
    <div className="range-slider">
      <div className="range-slider__header">
        <label className="range-slider__label">{label}</label>
        <span className="range-slider__values">{formatValue(value)}</span>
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
          className="range-slider__input"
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
