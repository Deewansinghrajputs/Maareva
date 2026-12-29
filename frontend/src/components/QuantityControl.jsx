import { useLocale } from "../i18n/LocaleContext.jsx";import { Minus, Plus } from 'lucide-react';
import { quantityLabel } from '../lib/format.js';

export default function QuantityControl({ type, value, onChange, compact = false, maxValue = null }) {const { locale, t } = useLocale();
  const step = type === 'kg' ? 50 : 1;
  const minimum = type === 'kg' ? 50 : 1;
  const label = type === 'kg' ? quantityLabel(value, 'kg', locale) : quantityLabel(value, type, locale);
  return <div className={`quantity-control ${compact ? 'quantity-control--compact' : ''}`}>
    <button type="button" aria-label={t("Decrease quantity")} onClick={() => onChange(Math.max(minimum, value - step))} disabled={value <= minimum}><Minus size={15} /></button>
    <span>{label}</span>
    <button type="button" aria-label={t("Increase quantity")} onClick={() => onChange(value + step)} disabled={maxValue != null && value + step > maxValue}><Plus size={15} /></button>
  </div>;
}
