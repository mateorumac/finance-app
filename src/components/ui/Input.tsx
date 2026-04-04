import type { InputHTMLAttributes } from 'react';
import './Input.css';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helpText?: string;
  error?: string;
  prefix?: string;
  suffix?: string;
  /** Renders label as a floating label inside the input field. */
  floating?: boolean;
}

export function Input({
  label,
  helpText,
  error,
  prefix,
  suffix,
  floating = false,
  className = '',
  id,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  if (floating) {
    // Label renders after <input> so CSS sibling selectors work.
    // Placeholder is forced to a space so :placeholder-shown tracks empty vs filled.
    return (
      <div className={`input-group input-group--floating ${error ? 'input-group--error' : ''} ${className}`}>
        <div className="input-wrapper">
          {prefix && <span className="input-prefix">{prefix}</span>}
          <input
            id={inputId}
            className={`input ${prefix ? 'input--has-prefix' : ''} ${suffix ? 'input--has-suffix' : ''}`}
            {...props}
            placeholder=" "
          />
          {label && (
            <label htmlFor={inputId} className="input-label">
              {label}
            </label>
          )}
          {suffix && <span className="input-suffix">{suffix}</span>}
        </div>
        {error && <p className="input-error">{error}</p>}
        {helpText && !error && <p className="input-help">{helpText}</p>}
      </div>
    );
  }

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
