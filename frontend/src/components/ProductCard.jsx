import { ArrowUpRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { money, productUnitLabel } from '../lib/format.js';
import FoodIllustration from './FoodIllustration.jsx';
import { useLocale } from '../i18n/LocaleContext.jsx';

const artFor = (type) => type === 'kg' ? 'papad' : type === 'pack_200g' ? 'atta' : 'jar';

export default function ProductCard({ product, onAdd }) {
  const { locale, t, categoryName } = useLocale();
  const rawStock = product.inventory?.tracked ? Number(product.inventory.quantity) : null;
  const amount = product.pricing?.type === 'kg' ? Math.min(500, rawStock == null ? 500 : Math.floor(rawStock / 50) * 50) : 1;
  const canAdd = product.inStock && (product.pricing?.type !== 'kg' || amount >= 50);
  const action = !canAdd ? t('Currently unavailable') : product.pricing?.type === 'kg' ? `${t('Add')} ${amount} ${locale === 'hi' ? 'ग्राम' : 'g'}` : product.pricing?.type === 'packet' ? t('Add 1 packet') : t('Add 1 pack');
  return <article className="product-card">
    <Link to={`/product/${product.slug || product._id}`} className="product-card__media">
      {product.imageUrl ? <img src={product.imageUrl} alt={product.name} loading="lazy" /> : <FoodIllustration kind={artFor(product.pricing?.type)} />}
      {!product.inStock && <span className="product-card__stock">{t('Currently unavailable')}</span>}
    </Link>
    <div className="product-card__body">
      <span className="eyebrow">{categoryName(product.category) || t('Homemade favourites')}</span>
      <Link to={`/product/${product.slug || product._id}`} className="product-card__title">{product.name}<ArrowUpRight size={17} /></Link>
      <p className="product-card__description">{(locale === 'hi' ? product.descriptionHi : product.descriptionEn) || product.description || t('Prepared with care for a taste that feels like home.')}</p>
      <div className="product-card__bottom"><div><strong>{money(product.pricePaise)}</strong><span>{productUnitLabel(product, locale)}</span></div>
        <button className="icon-button add-button" aria-label={`${product.name}, ${action}`} title={action} disabled={!canAdd} onClick={() => onAdd?.(product, amount)}><Plus size={18} /></button>
      </div>
    </div>
  </article>;
}
