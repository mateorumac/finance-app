import { useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import eyeOpenIcon from '../../assets/icons/eye-open.png';
import eyeClosedIcon from '../../assets/icons/eye-closed.png';
import './PasswordInput.css';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  helpText?: string;
  error?: string;
  /** Renders label as a floating label inside the input field. */
  floating?: boolean;
}

/**
 * Password input with an inline show/hide toggle.
 * Reuses Input's CSS classes (input-group, input-wrapper, input, etc.)
 * so appearance is identical to the regular Input component.
 */
export function PasswordInput({
  label,
  helpText,
  error,
  floating = false,
  className = '',
  id,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={`input-group ${floating ? 'input-group--floating' : ''} ${error ? 'input-group--error' : ''} ${className}`}>
      {!floating && label && (
        <label htmlFor={inputId} className="input-label">
          {label}
        </label>
      )}
      <div className="input-wrapper">
        <input
          id={inputId}
          className="input input--has-suffix"
          type={visible ? 'text' : 'password'}
          {...props}
          placeholder={floating ? ' ' : props.placeholder}
        />
        {floating && label && (
          <label htmlFor={inputId} className="input-label">
            {label}
          </label>
        )}
        <button
          type="button"
          className="pinput__toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          <img
            src={visible ? eyeClosedIcon : eyeOpenIcon}
            alt=""
            width={18}
            height={18}
            className="pinput__icon"
          />
        </button>
      </div>
      {error && <p className="input-error">{error}</p>}
      {helpText && !error && <p className="input-help">{helpText}</p>}
    </div>
  );
}
