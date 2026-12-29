import { useLocale } from "../i18n/LocaleContext.jsx";import { ArrowLeft, Check, Heart, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { catalogApi } from '../lib/api.js';
import { useCart } from '../context/CartContext.jsx';
import { money, productUnitLabel, quantityLabel } from '../lib/format.js';
import FoodIllustration from '../components/FoodIllustration.jsx';
import LoadingState from '../components/LoadingState.jsx';

export default function ProductPage() {const { locale, t, tError, categoryName } = useLocale();
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(500);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);
  const cart = useCart();
  useEffect(() => {setProduct(null);catalogApi.product(slug).then((d) => {setProduct(d.product);setQuantity(d.product.pricing?.type === 'kg' ? 500 : 1);}).catch((e) => setError(tError(e)));}, [slug]);
  if (error) return <div className="page-shell"><div className="empty-state"><h1>{t("Product not found")}</h1><p>{error}</p><Link to="/shop" className="button button--red">{t("Back to shop")}</Link></div></div>;
  if (!product) return <LoadingState />;
  const type = product.pricing?.type;
  const minimum = type === 'kg' ? 50 : 1;
  const rawStock = product.inventory?.tracked ? Number(product.inventory.quantity) : null;
  const maxQuantity = rawStock == null ? type === 'kg' ? 100000 : 999 : type === 'kg' ? Math.floor(rawStock / 50) * 50 : rawStock;
  const update = (next) => setQuantity(Math.max(minimum, Math.min(next, maxQuantity)));
  const subtotal = Math.round((product.pricePaise || 0) * (type === 'kg' ? quantity / 1000 : quantity));
  return <div className="page-shell product-detail"><Link to="/shop" className="back-link"><ArrowLeft size={16} />{" " + t("Back to shop")}</Link><div className="product-detail__grid">
    <div className="product-detail__media">{product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : <FoodIllustration kind={type === 'kg' ? 'papad' : type === 'pack_200g' ? 'atta' : 'jar'} />}</div>
    <div className="product-detail__info"><span className="eyebrow">{categoryName(product.category) || t('From माँ रेखा’s kitchen')}</span><h1>{product.name}</h1><p className="product-detail__desc">{(locale === 'hi' ? product.descriptionHi : product.descriptionEn) || product.description || t('A familiar flavour, prepared with care for your table.')}</p><div className="detail-price"><strong>{money(product.pricePaise)}</strong><span>{productUnitLabel(product, locale)}</span></div>
      <div className="detail-divider" /><div className="detail-meta"><span>{t("Choose your quantity")}</span><span className="muted-label">{type === 'kg' ? t('From 50 g') : type === 'packet' ? t('Whole packets') : t('200 g packs')}</span></div>
      <div className="quantity-control quantity-control--large"><button onClick={() => update(quantity - (type === 'kg' ? 50 : 1))} disabled={quantity <= minimum} aria-label={t("Decrease quantity")}><Minus size={17} /></button><span>{quantityLabel(quantity, type, locale)}</span><button onClick={() => update(quantity + (type === 'kg' ? 50 : 1))} disabled={quantity + (type === 'kg' ? 50 : 1) > maxQuantity} aria-label={t("Increase quantity")}><Plus size={17} /></button></div>
      {product.inventory?.tracked && <p className="stock-note">{product.inStock ? <>{t('In stock')} · {type === 'kg' ? `${rawStock} ${locale === 'hi' ? 'ग्राम' : 'g'}` : rawStock} {type === 'packet' ? t('packets') : type === 'pack_200g' ? t('packs') : ''}</> : t('Currently unavailable')}</p>}
      <div className="product-detail__total"><span>{t("Your selected total")}</span><strong>{money(subtotal)}</strong></div>
      <button className="button button--red button--wide" disabled={!product.inStock || maxQuantity < minimum || quantity > maxQuantity} onClick={() => {cart.add(product, quantity);setAdded(true);setTimeout(() => setAdded(false), 2200);}}>{added ? <><Check size={18} />{" " + t("Added to cart")}</> : <><ShoppingBag size={18} />{" " + t("Add to cart")}</>}</button>
      <p className="detail-footnote"><Heart size={14} />{" " + t("Delivery charges are shown at checkout.")}</p>
    </div>
  </div></div>;
}
