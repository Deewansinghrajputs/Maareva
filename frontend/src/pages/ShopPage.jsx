import { useLocale } from "../i18n/LocaleContext.jsx";import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { catalogApi } from '../lib/api.js';
import { useCart } from '../context/CartContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import LoadingState from '../components/LoadingState.jsx';

export default function ShopPage() {const { locale, t, tError, categoryName } = useLocale();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const cart = useCart();
  const category = params.get('category') || '';
  useEffect(() => {catalogApi.categories().then((d) => setCategories(d.categories || [])).catch(() => {});}, []);
  useEffect(() => {
    setLoading(true);setError('');
    catalogApi.products({ category: category || undefined, search: search || undefined, limit: 100 }).
    then((d) => setProducts((d.products || []).filter((p) => p.active !== false))).
    catch((e) => setError(tError(e))).finally(() => setLoading(false));
  }, [category, search]);
  return <div className="page-shell shop-page"><div className="page-banner"><span className="eyebrow">{t("From \u092E\u093E\u0901 \u0930\u0947\u0916\u093E\u2019s kitchen")}</span><h1>{t("Shop our") + " "}<em>{t("favourites")}</em></h1><p>{t("Choose what you love and select your quantity.")}</p></div>
    <div className="shop-toolbar"><div className="category-filter"><SlidersHorizontal size={16} /><button className={!category ? 'is-selected' : ''} onClick={() => setParams({ ...(search ? { search } : {}) })}>{t("All")}</button>{categories.map((c) => <button className={category === c.slug ? 'is-selected' : ''} key={c._id || c.slug} onClick={() => setParams({ ...(search ? { search } : {}), category: c.slug })}>{categoryName(c)}</button>)}</div>
      <form className="search-box" onSubmit={(e) => {e.preventDefault();setParams({ ...(category ? { category } : {}), ...(search ? { search } : {}) });}}><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Search products\u2026")} aria-label={t("Search products")} /></form></div>
    {loading ? <LoadingState label={t("Loading products\u2026")} /> : error ? <div className="inline-error">{t("Products could not be loaded.") + " "}{error}</div> : products.length ? <><p className="result-count">{products.length} {products.length === 1 ? t('item') : t('items')}{" " + t("found")}</p><div className="product-grid">{products.map((p) => <ProductCard key={p._id} product={p} onAdd={cart.add} />)}</div></> : <div className="empty-state"><span className="empty-state__seal">✿</span><h2>{t("No products found")}</h2><p>{t("Try another search or category.")}</p></div>}
  </div>;
}
