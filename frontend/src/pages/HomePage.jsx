import { ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { catalogApi } from '../lib/api.js';
import { useCart } from '../context/CartContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import FoodIllustration from '../components/FoodIllustration.jsx';
import LoadingState from '../components/LoadingState.jsx';
import { useLocale } from '../i18n/LocaleContext.jsx';

const points = [
{ icon: <Leaf />, title: 'Made at home', text: 'A familiar taste prepared with care.' },
{ icon: <ShieldCheck />, title: 'Simple, trusted ingredients', text: 'Traditional favourites for everyday meals.' },
{ icon: <BadgeCheck />, title: 'Choose your quantity', text: 'Pick the amount and pack that suits you.' }];


export default function HomePage() {
  const { locale, t, tError, categoryName } = useLocale();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const cart = useCart();
  useEffect(() => {
    Promise.all([catalogApi.products({ limit: 8 }), catalogApi.categories()]).
    then(([p, c]) => {setProducts((p.products || []).filter((x) => x.active !== false).slice(0, 4));setCategories(c.categories || []);}).
    catch((e) => setError(tError(e))).finally(() => setLoading(false));
  }, []);
  return <>
    <section className="hero">
      <div className="hero__texture" />
      <div className="hero__copy"><span className="kicker"><Sparkles size={14} />{" " + t("A little warmth in every bite")}</span>
        <h1>{t('Homemade taste,')}<br /><em>{t('purity you can trust.')}</em></h1>
        <p>{t('The bright tang of achar, the crunch of papad, and the comfort of a home kitchen. Bring a little taste of home to your table.')}</p>
        <div className="hero__actions"><Link className="button button--yellow" to="/shop">{t('Shop now')} <ArrowRight size={18} /></Link><Link className="text-link text-link--light" to="/about">{t('Our story')} <ArrowUpRight size={16} /></Link></div>
        <div className="hero__signature"><span className="signature-line" /><span>{t("From \u092E\u093E\u0901 \u0930\u0947\u0916\u093E\u2019s kitchen to your home")}</span></div>
      </div>
      <div className="hero__visual"><div className="hero-art-frame"><div className="hero-art-inner"><FoodIllustration kind="jar" /></div><div className="hero-art-note"><span>{t("A taste of home")}</span><small>{t("At every meal")}</small></div></div><span className="hero__orbit hero__orbit--one" /><span className="hero__orbit hero__orbit--two" /><div className="hero__badge">{t("Pure")}<br /><b>{t("Desi taste")}</b></div></div>
      <a className="hero__scroll" href="#collection"><ArrowDown size={14} />{" " + t("Scroll to explore")}</a>
    </section>
    <section className="marquee-strip" aria-label={t("Our products")}><span>{t("Achar")}</span><i>✦</i><span>{t("Papad")}</span><i>✦</i><span>{t("Chutney")}</span><i>✦</i><span>{t("Vrat favourites")}</span><i>✦</i><span>{t("A taste of home")}</span></section>
    <section className="section section--collection" id="collection"><div className="section-heading"><div><span className="eyebrow">{t("A little kitchen, lots of love")}</span><h2>{t("Favourites from") + " "}<em>{t("home")}</em></h2></div><Link className="text-link" to="/shop">{t("Browse all products") + " "}<ArrowRight size={16} /></Link></div>
      {loading ? <LoadingState label={t("Finding your favourites\u2026")} /> : error ? <div className="inline-error">{t("Products could not be loaded.") + " "}{error} <button onClick={() => window.location.reload()}>{t("Try again")}</button></div> : products.length ? <div className="product-grid">{products.map((p) => <ProductCard key={p._id} product={p} onAdd={cart.add} />)}</div> : <div className="empty-state empty-state--small"><p>{t("Products will appear here soon.")}</p></div>}
    </section>
    <section className="categories-band"><div className="categories-intro"><span className="eyebrow eyebrow--cream">{t("Made for your table")}</span><h2>{t("What sounds good")}<br /><em>{t("today?")}</em></h2><Link to="/shop" className="text-link text-link--light">{t("Browse all") + " "}<ArrowRight size={16} /></Link></div><div className="category-tiles">{categories.map((category, index) => <Link className={`category-tile category-tile--${index + 1}`} key={category._id || category.slug} to={`/shop?category=${category.slug}`}><span className="category-tile__number">0{index + 1}</span><b>{categoryName(category)}</b><span className="category-tile__arrow"><ArrowUpRight size={18} /></span></Link>)}</div></section>
    <section className="section why-section"><div className="why-intro"><span className="eyebrow">{t("From \u092E\u093E\u0901 \u0930\u0947\u0916\u093E\u2019s kitchen")}</span><h2>{t("Good food brings")}<br /><em>{t("us home.")}</em></h2><p>{t("Some flavours are more than flavour \u2014 they carry memories, celebrations, and the joy of sharing a meal.")}</p><Link className="text-link" to="/about">{t("Meet \u092E\u093E\u0901 \u0930\u0947\u0916\u093E") + " "}<ArrowRight size={16} /></Link></div><div className="why-list">{points.map((point, index) => <article className="why-point" key={point.title}><span className="why-point__count">0{index + 1}</span><div className="why-point__icon">{point.icon}</div><div><h3>{t(point.title)}</h3><p>{t(point.text)}</p></div></article>)}</div></section>
    <section className="quality-band"><div className="quality-band__seal"><span>{t("With love")}</span><b>माँ</b><small>{t("from our kitchen")}</small></div><div><span className="eyebrow eyebrow--cream">{t("A little promise")}</span><h2>{t("A familiar flavour,")}<br /><em>{t("in every spoonful.")}</em></h2><p>{t("Welcome to \u092E\u093E\u0901 \u0930\u0947\u0916\u093E \u0905\u091A\u093E\u0930 \u090F\u0935\u0902 \u092A\u093E\u092A\u0921\u093C \u2014 a place for homemade favourites and the comfort of a traditional Indian kitchen.")}</p></div><Link to="/shop" className="button button--outline-light">{t("Find your favourite") + " "}<ArrowRight size={17} /></Link></section>
    <section className="whatsapp-cta"><div className="whatsapp-cta__art"><FoodIllustration kind="papad" /></div><div><span className="eyebrow">{t("Questions? We\u2019re here.")}</span><h2>{t("Your next favourite")}<br /><em>{t("is just a message away.")}</em></h2><p>{t("Ask us about products or your order.")}</p></div><Link to="/contact" className="button button--red">{t("Get in touch") + " "}<ArrowRight size={17} /></Link></section>
  </>;
}
