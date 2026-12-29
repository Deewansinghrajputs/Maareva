export default function BrandMark({ compact = false }) {
  return <span className={`brand-mark ${compact ? 'brand-mark--compact' : ''}`} aria-label="Maareva brand mark">
    <span className="brand-mark__sun">माँ</span><span className="brand-mark__name">रेखा</span>
  </span>
}
