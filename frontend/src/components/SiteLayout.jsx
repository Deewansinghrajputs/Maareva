import { Heart, Menu, ShoppingBag, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useCart } from '../context/CartContext.jsx';
import BrandMark from './BrandMark.jsx';
import { useLocale } from '../i18n/LocaleContext.jsx';

const links = [['Shop', '/shop'], ['Our Story', '/about'], ['Contact', '/contact'], ['Track Order', '/track']];

export default function SiteLayout() {
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const cart = useCart();
  const location = useLocation();
  return <>
    <div className="announcement"><span>{t('A taste of home, with purity you can trust')}</span><span className="announcement__right">{t('Made in small batches, with care')}</span></div>
    <header className="site-header">
      <Link to="/" className="site-logo" onClick={() => setOpen(false)}><BrandMark /><span><b>माँ रेखा</b><small>अचार एवं पापड़</small></span></Link>
      <nav className={`main-nav ${open ? 'main-nav--open' : ''}`}>
        {links.map(([label, path]) => <NavLink key={path} to={path} onClick={() => setOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>{t(label)}</NavLink>)}
      </nav>
      <div className="header-actions"><button className="locale-toggle" type="button" aria-label={locale === 'en' ? 'Switch to Hindi' : 'Switch to English'} onClick={() => setLocale(locale === 'en' ? 'hi' : 'en')}>{locale === 'en' ? 'हिन्दी' : 'English'}</button><Link className="cart-link" to="/cart"><ShoppingBag size={19} /><span>{t('Cart')}</span><b>{cart.items.length}</b></Link>
        <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X /> : <Menu />}</button>
      </div>
    </header>
    <main key={location.pathname}><Outlet /></main>
    <footer className="site-footer">
      <div className="footer-main"><div><Link to="/" className="site-logo site-logo--footer"><BrandMark /><span><b>माँ रेखा</b><small>अचार एवं पापड़</small></span></Link><p className="footer-tagline">{t("Homemade taste,")}<br />{t("purity you can trust.")}</p></div>
        <div><span className="footer-label">{t("Explore")}</span><Link to="/shop">{t("All products")}</Link><Link to="/about">{t("Our story")}</Link><Link to="/contact">{t("Contact us")}</Link></div>
        <div><span className="footer-label">{t("Help")}</span><Link to="/track">{t("Track an order")}</Link><Link to="/cart">{t("Your cart")}</Link><span>{t("Orders are confirmed on WhatsApp")}</span></div>
        <div className="footer-note"><span className="footer-stamp">{t("A taste of home") + " "}<Heart size={14} fill="currentColor" /></span><p>{t("A little warmth in every jar,")}<br />{t("a taste that brings you home.")}</p></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} माँ रेखा अचार एवं पापड़</span><Link to="/admin/login">{t("Business login")}</Link><span>{t("Made with care in India")}</span></div>
    </footer>
  </>;
}
