import { useLocale } from "../i18n/LocaleContext.jsx";import { ArrowLeft, ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart, useFreshCart } from '../context/CartContext.jsx';
import { money, productUnitLabel } from '../lib/format.js';
import FoodIllustration from '../components/FoodIllustration.jsx';
import QuantityControl from '../components/QuantityControl.jsx';

function lineTotal(item) {return Math.round(item.pricePaise * (item.pricing?.type === 'kg' ? item.quantity / 1000 : item.quantity));}
function stockLimit(item) {return item.stockLimit == null ? null : item.pricing?.type === 'kg' ? Math.floor(item.stockLimit / 50) * 50 : item.stockLimit;}
export default function CartPage() {const { locale, t, tError } = useLocale();
  const cart = useCart();
  const { refreshing, availability } = useFreshCart();
  const subtotal = cart.items.reduce((sum, item) => sum + lineTotal(item), 0);
  if (!cart.items.length) return <div className="page-shell"><div className="empty-state cart-empty"><span className="empty-state__seal"><ShoppingBag /></span><h1>{t("Your cart is empty")}</h1><p>{t("Add a few homemade favourites to get started.")}</p><Link to="/shop" className="button button--red">{t("Browse the shop") + " "}<ArrowRight size={17} /></Link></div></div>;
  return <div className="page-shell cart-page"><div className="page-banner page-banner--small"><span className="eyebrow">{t("Your selected favourites")}</span><h1>{t("Your") + " "}<em>{t("cart")}</em></h1></div>
    <div className="cart-layout"><section className="cart-lines"><div className="cart-lines__header"><span>{t("Product")}</span><span>{t("Quantity")}</span><span>{t("Price")}</span></div>
      {cart.items.map((item) => <article key={item.productId} className="cart-line"><Link to={`/product/${item.slug || item.productId}`} className="cart-line__image">{item.imageUrl ? <img src={item.imageUrl} alt="" /> : <FoodIllustration kind={item.pricing?.type === 'kg' ? 'papad' : item.pricing?.type === 'pack_200g' ? 'atta' : 'jar'} />}</Link>
        <div className="cart-line__product"><Link to={`/product/${item.slug || item.productId}`}>{item.name}</Link><small>{money(item.pricePaise)} / {productUnitLabel(item, locale)}</small>{availability[item.productId] && <small className="field-error">{availability[item.productId].message}</small>}<button className="remove-link" onClick={() => cart.remove(item.productId)}><Trash2 size={14} />{" " + t("Remove")}</button></div>
        <QuantityControl compact type={item.pricing?.type} value={item.quantity} maxValue={stockLimit(item)} onChange={(n) => cart.setQuantity(item.productId, n)} />
        <strong className="cart-line__total">{money(lineTotal(item))}</strong>
      </article>)}
      <Link to="/shop" className="back-link cart-continue"><ArrowLeft size={15} />{" " + t("Continue shopping")}</Link>
    </section>
    <aside className="cart-summary"><span className="eyebrow">{t("Cart summary")}</span><h2>{t("Your total")}</h2><div className="summary-row"><span>{t("Items subtotal")}</span><strong>{money(subtotal)}</strong></div><div className="summary-row"><span>{t("Delivery")}</span><span>{t("Calculated at checkout")}</span></div><div className="summary-total"><span>{t("Total")}</span><strong>{money(subtotal)}*</strong></div><small className="summary-note">{t("* Delivery is added at checkout. The server verifies the final total.")}</small>{refreshing && <p className="delivery-pending">{t("Checking current prices and availability\u2026")}</p>}{Object.keys(availability).length > 0 && <p className="field-error">{t("Resolve availability issues before continuing.")}</p>}<Link aria-disabled={refreshing || Object.keys(availability).length > 0} onClick={(e) => {if (refreshing || Object.keys(availability).length > 0) e.preventDefault();}} to="/checkout" className={`button button--red button--wide ${refreshing || Object.keys(availability).length > 0 ? 'is-disabled' : ''}`}>{t("Proceed to checkout") + " "}<ArrowRight size={18} /></Link></aside></div>
  </div>;
}
