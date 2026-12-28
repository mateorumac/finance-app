import { useTranslation } from '../../context/I18nContext';
import type { Range } from '../../types';
import { isReversed } from '../../utils/ranges';
import './RangeErrors.css';

/** Names each field whose minimum is above its maximum. Renders nothing if none is. */
export function RangeErrors({ fields }: { fields: { label: string; value: Range }[] }) {
  const { t } = useTranslation();
  const bad = fields.filter(field => isReversed(field.value));
  if (bad.length === 0) return null;
  return (
    <div className="range-errors" role="alert">
      {bad.map(field => (
        <p key={field.label}>{t.snapshot.rangeError.replace('{label}', field.label)}</p>
      ))}
    </div>
  );
}
