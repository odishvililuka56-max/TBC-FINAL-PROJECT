import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, Tag, Snowflake } from 'lucide-react';
import api from '../api';
import ProductCard from '../components/ProductCard';
import { Loading, Empty, ErrorState } from '../components/States';
import { categoryLabels } from '../utils';
import './catalog-pagination.css';

export default function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState([]), [loading, setLoading] = useState(true), [error, setError] = useState(''), [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 60, total: 0, pages: 0 });
  const [q, setQ] = useState(params.get('q') || ''), [min, setMin] = useState(params.get('minPrice') || ''), [max, setMax] = useState(params.get('maxPrice') || '');
  const category = params.get('category') || 'all', sort = params.get('sort') || 'newest', availability = params.get('availability') || 'all', onSale = params.get('onSale') === 'true';

  const load = () => {
    setLoading(true); setError('');
    const query = new URLSearchParams({ limit: '60', sort, page: params.get('page') || '1' });
    if (q) query.set('q', q);
    if (category !== 'all') query.set('category', category);
    if (min) query.set('minPrice', min);
    if (max) query.set('maxPrice', max);
    if (availability !== 'all') query.set('availability', availability);
    if (onSale) query.set('onSale', 'true');
    api.get(`/products?${query}`).then(r => { setItems(r.data.items); setPagination(r.data.pagination); })
      .catch(e => setError(e.userMessage || 'პროდუქტების ჩატვირთვა ვერ მოხერხდა.')).finally(() => setLoading(false));
  };
  useEffect(() => { api.get('/products/categories').then(r => setCategories(r.data.items)).catch(() => {}); }, []);
  useEffect(() => { setQ(params.get('q') || ''); setMin(params.get('minPrice') || ''); setMax(params.get('maxPrice') || ''); }, [params]);
  useEffect(() => { load(); }, [params]);

  const apply = e => {
    e.preventDefault(); const next = {};
    if (q) next.q = q; if (category !== 'all') next.category = category; if (sort !== 'newest') next.sort = sort;
    if (min) next.minPrice = min; if (max) next.maxPrice = max; if (availability !== 'all') next.availability = availability;
    if (onSale) next.onSale = 'true'; setParams(next);
  };
  const clear = () => { setQ(''); setMin(''); setMax(''); setParams({}); };
  const goToPage = page => setParams({ ...Object.fromEntries(params), page: String(page) });
  const updateParam = (key, value) => {
    const next = Object.fromEntries(params);
    if (value && value !== 'all' && value !== false) next[key] = value; else delete next[key];
    delete next.page; setParams(next);
  };

  return <main className="container page-shell">
    <div className="breadcrumb">მთავარი / <b>{onSale ? 'ფასდაკლებები' : 'კატალოგი'}</b></div>
    <div className="page-heading"><div><span className={`eyebrow ${onSale ? 'holiday-eyebrow' : ''}`}>{onSale ? <><Snowflake size={14}/> HOLIDAY DEALS</> : 'PC COMPONENTS'}</span><h1>{onSale ? 'ფასდაკლებული პროდუქტები' : 'პროდუქტების კატალოგი'}</h1><p>{onSale ? 'შეარჩიე საახალწლო შეთავაზებებიდან სასურველი კომპონენტი.' : 'შეარჩიე კომპიუტერის ნაწილები შენი მოთხოვნებისა და ბიუჯეტის მიხედვით.'}</p></div><span className="result-count">{loading ? '...' : `${pagination.total} პროდუქტი`}</span></div>
    <div className="shop-layout">
      <aside className="filter-panel"><div className="filter-title"><b><SlidersHorizontal size={17}/> ფილტრები</b><button onClick={clear}>გასუფთავება</button></div>
        <form onSubmit={apply}>
          <label className="field-label">ძიება</label><div className="filter-search"><Search size={16}/><input value={q} onChange={e => setQ(e.target.value)} placeholder="პროდუქტის სახელი..."/></div>
          <label className="field-label">კატეგორია</label><select value={category} onChange={e => updateParam('category', e.target.value)}><option value="all">ყველა კატეგორია</option>{Object.entries(categoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <label className="field-label">მარაგის სტატუსი</label><select value={availability} onChange={e => updateParam('availability', e.target.value)}><option value="all">ყველა პროდუქტი</option><option value="in-stock">მარაგშია</option><option value="out-of-stock">ამოწურულია</option></select>
          <label className="field-label">ფასი (₾)</label><div className="price-inputs"><input type="number" min="0" placeholder="დან" value={min} onChange={e => setMin(e.target.value)}/><input type="number" min="0" placeholder="მდე" value={max} onChange={e => setMax(e.target.value)}/></div>
          <label className="field-label">დალაგება</label><select value={sort} onChange={e => updateParam('sort', e.target.value)}><option value="newest">უახლესი</option><option value="price_asc">ფასი: დაბლიდან მაღლა</option><option value="price_desc">ფასი: მაღლიდან დაბლა</option><option value="name">სახელით</option><option value="popular">რჩეული</option></select>
          <label className="sale-filter"><input type="checkbox" checked={onSale} onChange={e => updateParam('onSale', e.target.checked ? 'true' : '')}/><Tag size={15}/> მხოლოდ ფასდაკლებული პროდუქტები</label>
          <button className="btn btn-primary filter-submit">ფილტრების გამოყენება</button>
        </form>
        <div className="filter-category-list"><b>კატეგორიები</b><button className={category === 'all' ? 'active' : ''} onClick={() => updateParam('category', 'all')}>ყველა პროდუქტი</button>{categories.map(c => <button key={c._id} className={category === c._id ? 'active' : ''} onClick={() => updateParam('category', c._id)}>{categoryLabels[c._id] || c._id}<span>{c.count}</span></button>)}</div>
      </aside>
      <section className="shop-results"><div className="mobile-filter-row"><span>{pagination.total} პროდუქტი</span><button onClick={() => document.querySelector('.filter-panel')?.classList.toggle('filters-mobile-open')}><SlidersHorizontal size={16}/> ფილტრები</button></div>
        {loading ? <Loading text="პროდუქტები იტვირთება..."/> : error ? <ErrorState message={error} retry={load}/> : items.length ? <div className="product-grid">{items.map(p => <ProductCard key={p._id} product={p}/>)}</div> : <Empty title="პროდუქტები ვერ მოიძებნა" text="სცადე სხვა საძიებო სიტყვა ან გაასუფთავე ფილტრები."/>}
        {!loading && !error && pagination.pages > 1 && <nav className="catalog-pagination" aria-label="კატალოგის გვერდები"><button type="button" disabled={pagination.page <= 1} onClick={() => goToPage(pagination.page - 1)}>წინა</button><span>{pagination.page} / {pagination.pages}</span><button type="button" disabled={pagination.page >= pagination.pages} onClick={() => goToPage(pagination.page + 1)}>შემდეგი</button></nav>}
      </section>
    </div>
  </main>;
}
