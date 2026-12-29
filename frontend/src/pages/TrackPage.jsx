import { ArrowRight, PackageCheck, SearchCheck } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ordersApi } from '../lib/api.js';
import { describeQuantity, money } from '../lib/format.js';
import LoadingState from '../components/LoadingState.jsx';
import { useLocale } from '../i18n/LocaleContext.jsx';

const stages = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];
const statusLabels = { Pending: 'Pending', Confirmed: 'Confirmed', Processing: 'Processing', Shipped: 'Shipped', Delivered: 'Delivered', Cancelled: 'Cancelled' };
export default function TrackPage() {
  const { locale, t, tError } = useLocale();
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get('orderId') || '');
  const [mobileNumber, setMobile] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {e.preventDefault();setError('');setOrder(null);setLoading(true);try {const data = await ordersApi.track({ orderId: orderId.trim(), mobileNumber: mobileNumber.replace(/\D/g, '') });setOrder(data.order);} catch (err) {setError(tError(err));} finally {setLoading(false);}};
  const status = order?.status;
  const activeIndex = stages.indexOf(status);
  return <div className="page-shell track-page"><div className="page-banner page-banner--small"><span className="eyebrow">{t("Stay up to date")}</span><h1>{t("Track your") + " "}<em>{t("order")}</em></h1><p>{t("Enter your order number and the mobile number used at checkout.")}</p></div>
    <div className="track-layout"><form className="track-form" onSubmit={submit}><span className="track-form__icon"><SearchCheck /></span><h2>{t("Find your order")}</h2><label className="field"><span>{t("Order number")}</span><input value={orderId} onChange={(e) => setOrderId(e.target.value)} required placeholder={t("For example, MRV-1001")} /></label><label className="field"><span>{t("Mobile number")}</span><input inputMode="numeric" value={mobileNumber} onChange={(e) => setMobile(e.target.value)} required placeholder={t("Mobile used at checkout")} /></label>{error && <div role="alert" className="form-error">{error}</div>}<button className="button button--red button--wide" disabled={loading}>{loading ? t('Searching…') : <>{t("Find order") + " "}<ArrowRight size={17} /></>}</button><small>{t("Your order is shown only when both details match.")}</small></form>
      {loading ? <LoadingState label={t("Looking for your order\u2026")} /> : order ? <section className="track-result"><div className="track-result__heading"><div><span className="eyebrow">{t("Order found")}</span><h2>{order.orderId}</h2></div><span className={`status-badge status-badge--${String(status).toLowerCase()}`}>{t(statusLabels[status] || status)}</span></div><p className="track-date">{t("Order date \xB7") + " "}{new Date(order.createdAt).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <div className="status-timeline">{status === 'Cancelled' ? <div className="timeline-cancelled"><span />{t("This order was cancelled")}</div> : stages.map((stage, index) => <div key={stage} className={`timeline-stage ${index <= activeIndex ? 'is-complete' : ''} ${index === activeIndex ? 'is-current' : ''}`}><span className="timeline-dot">{index < activeIndex ? '✓' : ''}</span><div><b>{t(statusLabels[stage])}</b>{order.statusHistory?.find((h) => h.status === stage) && <small>{new Date(order.statusHistory.find((h) => h.status === stage).at || order.statusHistory.find((h) => h.status === stage).createdAt).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN')}</small>}</div></div>)}</div>
        <div className="track-order-items"><h3><PackageCheck size={17} />{" " + t("Items in your order")}</h3>{order.items?.map((item, index) => <div className="review-item" key={`${item.productName}-${index}`}><div><b>{item.productName}</b><small>{describeQuantity(item.quantity, item.unit, locale)}</small></div><strong>{money(item.lineTotalPaise)}</strong></div>)}</div><div className="summary-total"><span>{t("Total")}</span><strong>{money(order.totalPaise)}</strong></div>
      </section> : <div className="track-placeholder"><span className="track-placeholder__ornament">✳</span><p>{t("Your latest order status will appear here.")}</p></div>}
    </div>
  </div>;
}
