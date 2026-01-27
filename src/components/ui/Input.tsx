import type { InputHTMLAttributes } from 'react';
import './Input.css';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helpText?: string;
  error?: string;
  prefix?: string;
  suffix?: string;
}

export function Input({
  label,
  helpText,
  error,
  prefix,
  suffix,
  className = '',
  id,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={`input-group ${error ? 'input-group--error' : ''} ${className}`}>
      {label && (
        <label htmlFor={inputId} className="input-label">
          {label}
        </label>
      )}
      <div className="input-wrapper">
        {prefix && <span className="input-prefix">{prefix}</span>}
        <input
          id={inputId}
          className={`input ${prefix ? 'input--has-prefix' : ''} ${suffix ? 'input--has-suffix' : ''}`}
          {...props}
        />
        {suffix && <span className="input-suffix">{suffix}</span>}
      </div>
      {error && <p className="input-error">{error}</p>}
      {helpText && !error && <p className="input-help">{helpText}</p>}
    </div>
  );
}
