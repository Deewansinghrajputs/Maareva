import { useLocale } from "../i18n/LocaleContext.jsx";import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { catalogApi, ordersApi } from '../lib/api.js';
import { useCart, useFreshCart } from '../context/CartContext.jsx';
import { describeQuantity, money, productUnitLabel } from '../lib/format.js';
import LoadingState from '../components/LoadingState.jsx';

const initial = { fullName: '', mobile: '', alternateMobile: '', houseStreetArea: '', landmark: '', city: '', state: '', pincode: '', completeAddress: '', notes: '' };
const phoneValid = (value) => /^[6-9]\d{9}$/.test(value.replace(/\D/g, ''));
const pincodeValid = (value) => /^\d{6}$/.test(value.trim());
function checkoutKey() {
  const keyName = 'maareva-checkout-idempotency-key';
  let key = sessionStorage.getItem(keyName);
  if (!key) {key = globalThis.crypto?.randomUUID?.() || `mrv-${Date.now()}-${Math.random().toString(36).slice(2)}`;sessionStorage.setItem(keyName, key);}
  return key;
}
function indicativeLine(item) {return Math.round((item.pricePaise || 0) * (item.pricing?.type === 'kg' ? item.quantity / 1000 : item.quantity));}

export default function CheckoutPage() {const { locale, t, tError } = useLocale();
  const cart = useCart();
  const { refreshing: refreshingCart, availability } = useFreshCart();
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [settings, setSettings] = useState(null);
  const [settingsError, setSettingsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  useEffect(() => {catalogApi.publicSettings().then((d) => setSettings(d.settings)).catch((e) => setSettingsError(tError(e)));}, []);
  const subtotal = useMemo(() => cart.items.reduce((sum, item) => sum + indicativeLine(item), 0), [cart.items]);
  const delivery = settings?.deliveryFeePaise;
  const total = subtotal + (Number(delivery) || 0);
  const update = (key) => (e) => {setForm((v) => ({ ...v, [key]: e.target.value }));setErrors((v) => ({ ...v, [key]: '' }));};
  const validate = () => {
    const next = {};
    for (const key of ['fullName', 'mobile', 'houseStreetArea', 'city', 'state', 'pincode', 'completeAddress']) if (!form[key].trim()) next[key] = t('This field is required.');
    if (form.mobile && !phoneValid(form.mobile)) next.mobile = t('Enter a valid 10-digit mobile number.');
    if (form.alternateMobile && !phoneValid(form.alternateMobile)) next.alternateMobile = t('Enter a valid 10-digit mobile number.');
    if (form.pincode && !pincodeValid(form.pincode)) next.pincode = t('Enter a valid 6-digit PIN code.');
    if (!cart.items.length) next.cart = t('Your cart is empty.');
    setErrors(next);return Object.keys(next).length === 0;
  };
  const submit = async (e) => {
    e.preventDefault();setError('');
    if (!validate()) return;
    if (refreshingCart || Object.keys(availability).length) {setError(t('Check prices and stock, then resolve availability issues before continuing.'));return;}
    if (!settings?.deliveryConfigured) {setError(t('The store must configure delivery charges before accepting orders. Please contact the business.'));return;}
    const whatsappTab = window.open('about:blank', '_blank');
    setSubmitting(true);
    try {
      const data = await ordersApi.create({ customer: { fullName: form.fullName.trim(), mobile: form.mobile.replace(/\D/g, ''), ...(form.alternateMobile ? { alternateMobile: form.alternateMobile.replace(/\D/g, '') } : {}), address: { houseStreetArea: form.houseStreetArea.trim(), ...(form.landmark ? { landmark: form.landmark.trim() } : {}), city: form.city.trim(), state: form.state.trim(), pincode: form.pincode.trim(), completeAddress: form.completeAddress.trim() }, ...(form.notes ? { notes: form.notes.trim() } : {}) }, items: cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity })) }, checkoutKey());
      cart.clear();
      sessionStorage.removeItem('maareva-checkout-idempotency-key');
      if (data.whatsappUrl && whatsappTab) whatsappTab.location.href = data.whatsappUrl;else
      if (!data.whatsappUrl && whatsappTab) whatsappTab.close();
      navigate(`/order-confirmation/${data.order.orderId}`, { state: { order: data.order, whatsappUrl: data.whatsappUrl } });
    } catch (e2) {if (whatsappTab) whatsappTab.close();setError(tError(e2));} finally {setSubmitting(false);}
  };
  if (!cart.items.length) return <div className="page-shell"><div className="empty-state"><h1>{t("Your cart is empty")}</h1><Link to="/shop" className="button button--red">{t("Browse the shop")}</Link></div></div>;
  return <div className="page-shell checkout-page"><Link to="/cart" className="back-link"><ArrowLeft size={15} />{" " + t("Back to cart")}</Link><div className="page-banner page-banner--small"><span className="eyebrow">{t("Just a few details")}</span><h1>{t("Delivery") + " "}<em>{t("details")}</em></h1><p>{t("No account needed. Tell us where to deliver your order.")}</p></div>
    <form className="checkout-layout" onSubmit={submit} noValidate><div className="checkout-form"><section className="form-card"><div className="form-card__heading"><span>01</span><div><h2>{t("Your information")}</h2><p>{t("So we can get your order to the right place.")}</p></div></div><div className="form-grid">
      <Field label={t("Full name")} error={errors.fullName} className="field--full"><input autoComplete="name" value={form.fullName} onChange={update('fullName')} placeholder={t("Your name")} /></Field>
      <Field label={t("Mobile number")} error={errors.mobile}><input inputMode="numeric" autoComplete="tel" value={form.mobile} onChange={update('mobile')} placeholder={t("10-digit mobile number")} maxLength={14} /></Field>
      <Field label={t("Alternate mobile")} error={errors.alternateMobile} optional><input inputMode="numeric" value={form.alternateMobile} onChange={update('alternateMobile')} placeholder={t("Optional")} maxLength={14} /></Field>
    </div></section>
    <section className="form-card"><div className="form-card__heading"><span>02</span><div><h2>{t("Delivery address")}</h2><p>{t("Where should we deliver your order?")}</p></div></div><div className="form-grid">
      <Field label={t("House number / street / area")} error={errors.houseStreetArea} className="field--full"><input autoComplete="street-address" value={form.houseStreetArea} onChange={update('houseStreetArea')} placeholder={t("House, street and area")} /></Field>
      <Field label={t("Landmark")} optional><input value={form.landmark} onChange={update('landmark')} placeholder={t("Optional")} /></Field>
      <Field label={t("City")} error={errors.city}><input autoComplete="address-level2" value={form.city} onChange={update('city')} /></Field>
      <Field label={t("State")} error={errors.state}><input autoComplete="address-level1" value={form.state} onChange={update('state')} /></Field>
      <Field label={t("PIN code")} error={errors.pincode}><input inputMode="numeric" autoComplete="postal-code" value={form.pincode} onChange={update('pincode')} maxLength={6} /></Field>
      <Field label={t("Complete delivery address")} error={errors.completeAddress} className="field--full"><textarea rows="3" value={form.completeAddress} onChange={update('completeAddress')} placeholder={t("Include the full address, area, city and PIN code")} /></Field>
      <Field label={t("Order notes")} optional className="field--full"><textarea rows="2" value={form.notes} onChange={update('notes')} placeholder={t("Optional")} /></Field>
    </div></section>
    <div className="privacy-note"><LockKeyhole size={16} /><span>{t("Your details are used only to deliver and confirm this order.")}</span></div>
    </div>
    <aside className="order-review"><span className="eyebrow">{t("Review your order")}</span><h2>{t("Order summary")}</h2><section className="checkout-customer-review"><h3>{t('Customer details')}</h3><dl><div><dt>{t('Name')}</dt><dd>{form.fullName || '—'}</dd></div><div><dt>{t('Mobile number')}</dt><dd>{form.mobile || '—'}</dd></div><div><dt>{t('Delivery address')}</dt><dd>{[form.houseStreetArea, form.landmark, form.completeAddress, form.city, form.state, form.pincode].filter(Boolean).join(', ') || '—'}</dd></div>{form.notes.trim() && <div><dt>{t('Order notes')}</dt><dd>{form.notes}</dd></div>}</dl></section><div className="review-items">{cart.items.map((item) => <div className="review-item" key={item.productId}><div><b>{item.name}</b><small>{describeQuantity(item.quantity, item.pricing?.type, locale)} × {money(item.pricePaise)} / {productUnitLabel(item, locale)}</small></div><strong>{money(indicativeLine(item))}</strong></div>)}</div>
      {refreshingCart && <div className="notice-box">{t("Checking current prices and stock\u2026")}</div>}
      {Object.entries(availability).map(([id, issue]) => <div className="notice-box" key={id}>{issue.message}<button type="button" className="remove-link" onClick={() => cart.remove(id)}>{t("Remove product")}</button></div>)}
      <div className="summary-row"><span>{t("Items subtotal")}</span><strong>{money(subtotal)}</strong></div>
      <div className="summary-row"><span>{t("Delivery charge")}</span>{settingsError ? <span className="delivery-pending">{t("Unavailable")}</span> : settings?.deliveryConfigured ? <strong>{money(delivery)}</strong> : settings ? <span className="delivery-pending">{t("Not configured")}</span> : <span>{t("Loading\u2026")}</span>}</div>
      <div className="summary-total"><span>{t("Estimated total")}</span><strong>{settings?.deliveryConfigured ? money(total) : money(subtotal)}</strong></div>
      <p className="estimate-note">{t("The server verifies current prices and stock before confirming the order.")}</p>
      {settings && !settings.deliveryConfigured && <div className="notice-box">{t("The business must configure delivery charges before accepting orders.") + " "}<Link to="/contact">{t("Contact us")}</Link></div>}
      {settingsError && <div className="notice-box">{t("Delivery information could not be loaded. Please try again.")}</div>}
      {errors.cart && <p className="field-error">{errors.cart}</p>}{error && <div role="alert" className="form-error">{error}</div>}
      <button className="button button--red button--wide" type="submit" disabled={submitting || refreshingCart || Object.keys(availability).length > 0 || !settings || !settings.deliveryConfigured}>{submitting ? 'Saving your order…' : <>{t("Place order") + " "}<ArrowRight size={17} /></>}</button><small className="review-disclaimer">{t("After your order is saved, a WhatsApp message will open. Press Send in WhatsApp to send it.")}</small>
    </aside></form>
  </div>;
}

function Field({ label, children, error, optional, className = '' }) {const { t } = useLocale();return <label className={`field ${className}`}><span>{t(label)}{optional && <small>{t('Optional')}</small>}</span>{children}{error && <small className="field-error">{error}</small>}</label>;}
