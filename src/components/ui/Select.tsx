import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './Select.css';

const DROPDOWN_OPEN: Parameters<typeof motion.div>[0]['animate'] = {
  height: 'auto',
  opacity: 1,
  transition: {
    height: { duration: 0.21, ease: [0.16, 1, 0.3, 1] },
    opacity: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
  },
};

const DROPDOWN_CLOSE: Parameters<typeof motion.div>[0]['exit'] = {
  height: 0,
  opacity: 0,
  transition: {
    // Slower, gentler ease-in: the collapse is unhurried so any repaint
    // triggered at the end is never abrupt enough to read as a jump.
    height: { duration: 0.28, ease: [0.4, 0, 0.6, 0] },
    opacity: { duration: 0.18, ease: [0.4, 0, 0.6, 0] },
  },
};

export interface SelectOption {
  value: string;
  label: string;
}

// Splits "Euro (€)" → { name: "Euro", symbol: "(€)" }
// Returns null for symbol when the pattern isn't present.
function LabelWithSymbol({ label }: { label: string }) {
  const m = label.match(/^(.+?)\s*(\([^)]+\))$/);
  if (!m) return <>{label}</>;
  return (
    <>
      {m[1]} <strong className="cselect__symbol">{m[2]}</strong>
    </>
  );
}

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function Select({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  disabled,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false);
    }

    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const selectedLabel = options.find((o) => o.value === value)?.label;

  return (
    <div className="cselect" ref={wrapperRef}>
      <button
        type="button"
        className={`cselect__trigger${isOpen ? ' cselect__trigger--open' : ''}`}
        onClick={() => setIsOpen((o) => !o)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        disabled={disabled}
      >
        <span
          className={`cselect__value${!selectedLabel ? ' cselect__value--placeholder' : ''}`}
        >
          {selectedLabel ? <LabelWithSymbol label={selectedLabel} /> : placeholder}
        </span>
        <svg
          className={`cselect__chevron${isOpen ? ' cselect__chevron--open' : ''}`}
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 6l4 4 4-4"
          />
        </svg>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="dropdown"
            className="cselect__dropdown-outer"
            initial={{ height: 0, opacity: 0 }}
            animate={DROPDOWN_OPEN}
            exit={DROPDOWN_CLOSE}
          >
            <div className="cselect__dropdown" role="listbox">
              {options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={opt.value === value}
                  className={`cselect__option${opt.value === value ? ' cselect__option--selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                >
                  <span><LabelWithSymbol label={opt.label} /></span>
                  {opt.value === value && (
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.5 7l3 3 6-6"
                      />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
