export default function FoodIllustration({ kind = 'jar', className = '' }) {
  if (kind === 'papad') return <div className={`food-art food-art--papad ${className}`} aria-hidden="true"><span className="papad papad-a" /><span className="papad papad-b" /><span className="papad papad-c" /><span className="food-art-label">Homemade papad</span></div>
  if (kind === 'atta') return <div className={`food-art food-art--atta ${className}`} aria-hidden="true"><span className="grain grain-a">✦</span><span className="grain grain-b">✦</span><span className="atta-bag"><i>मा</i><b>Homemade<br />flour</b><small>Made with care</small></span></div>
  return <div className={`food-art food-art--jar ${className}`} aria-hidden="true"><span className="jar-sun" /><span className="jar-lid" /><span className="jar"><i className="jar-pickle">● ● ●</i><b>Homemade<br />pickle</b><small>Made with care</small></span><span className="food-leaf">✦</span></div>
}
