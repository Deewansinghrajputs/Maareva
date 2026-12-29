import { useLocale } from "../i18n/LocaleContext.jsx";import { ArrowUpRight, MessageCircle, PhoneCall } from 'lucide-react';
import { useEffect, useState } from 'react';
import { catalogApi } from '../lib/api.js';

export default function ContactPage() {const { t, tError } = useLocale();
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {catalogApi.publicSettings().then((d) => setSettings(d.settings)).catch((e) => setError(tError(e)));}, []);
  const number = settings?.whatsappNumber?.replace(/\D/g, '');
  const whatsappUrl = number ? `https://wa.me/${number}` : '';
  return <div className="page-shell contact-page"><div className="page-banner"><span className="eyebrow">{t("Get in touch")}</span><h1>{t("Here to help,") + " "}<em>{t("just message us")}</em></h1><p>{t("Questions about our products or your order? We\u2019re happy to help.")}</p></div>
    <div className="contact-card"><div className="contact-card__left"><span className="contact-icon"><MessageCircle /></span><span className="eyebrow eyebrow--cream">{t("Message us on WhatsApp")}</span><h2>{t("Let\u2019s talk")}<br /><em>{t("about it.")}</em></h2><p>{t("Want to know more about a product or ask about your order? Send us a message on WhatsApp.")}</p></div><div className="contact-card__right">{error ? <p className="inline-error">{t("Contact details could not be loaded.") + " "}{error}</p> : settings ? <><span className="contact-label"><PhoneCall size={16} />{" " + t("Business WhatsApp")}</span><strong className="contact-number">{settings.whatsappNumber || 'Number unavailable'}</strong>{whatsappUrl ? <a className="button button--green" href={whatsappUrl} target="_blank" rel="noreferrer">{t("Open WhatsApp") + " "}<ArrowUpRight size={17} /></a> : <p>{t("A contact number will be added soon.")}</p>}<small>{t("Press Send in WhatsApp to send your message.")}</small></> : <span>{t("Loading contact details\u2026")}</span>}</div></div>
    <div className="contact-bottom"><span>{t("Want to check your order status?")}</span><a href="/track">{t("Track order") + " "}<ArrowUpRight size={15} /></a></div>
  </div>;
}
