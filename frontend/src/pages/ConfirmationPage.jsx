import { useLocale } from "../i18n/LocaleContext.jsx";import { ArrowRight, Check, ExternalLink, PackageCheck } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { describeQuantity, money } from '../lib/format.js';

export default function ConfirmationPage() {const { locale, t, tError } = useLocale();
  const { orderId } = useParams();
  const { state } = useLocation();
  const order = state?.order;
  return <div className="page-shell confirmation-page"><div className="confirmation-card"><span className="confirmation-check"><Check size={25} /></span><span className="eyebrow">{t("Your order is confirmed")}</span><h1>{t("Thank you for")}<br /><em>{t("choosing a taste of home.")}</em></h1><p>{t("Your order has been received by \u092E\u093E\u0901 \u0930\u0947\u0916\u093E. Review the WhatsApp message and press Send to send it.")}</p><div className="confirmation-id"><span>{t("Order number")}</span><strong>{order?.orderId || orderId}</strong></div>
    {order && <><div className="confirmation-items">{order.items?.map((item, index) => <div className="review-item" key={`${item.productName}-${index}`}><div><b>{item.productName}</b><small>{describeQuantity(item.quantity, item.unit, locale)} · {money(item.unitPricePaise)} / {locale === 'hi' ? item.unitLabelHi || item.unit : item.unit}</small></div><strong>{money(item.lineTotalPaise)}</strong></div>)}</div><div className="summary-row"><span>{t("Items subtotal")}</span><strong>{money(order.subtotalPaise)}</strong></div><div className="summary-row"><span>{t("Delivery")}</span><strong>{money(order.deliveryFeePaise)}</strong></div><div className="summary-total"><span>{t("Total")}</span><strong>{money(order.totalPaise)}</strong></div></>}
    <div className="confirmation-next"><PackageCheck size={19} /><span>{t("Track your order status anytime with your order number and mobile number.")}</span></div>
    <div className="confirmation-actions"><Link className="button button--red" to={`/track?orderId=${encodeURIComponent(order?.orderId || orderId)}`}>{t("Track order") + " "}<ArrowRight size={17} /></Link>{state?.whatsappUrl && <a className="button button--outline" href={state.whatsappUrl} target="_blank" rel="noreferrer">{t("Open WhatsApp") + " "}<ExternalLink size={16} /></a>}<Link className="text-link" to="/shop">{t("Back to the shop")}</Link></div>
    {!order && <p className="muted-label">{t("Private order details are not shown when reopening this page. Enter your order number and mobile number to track it.")}</p>}
  </div></div>;
}
