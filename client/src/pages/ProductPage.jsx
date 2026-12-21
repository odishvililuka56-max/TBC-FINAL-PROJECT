import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, ShieldCheck, Truck, Tag, Snowflake } from 'lucide-react';
import api from '../api';
import ProductVisual from '../components/ProductVisual';
import ProductCard from '../components/ProductCard';
import { Loading, ErrorState } from '../components/States';
import { money, categoryLabels } from '../utils';
import { useCart } from '../context/CartContext';

export default function ProductPage() {
  const { slug } = useParams(); const [data, setData] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const [qty, setQty] = useState(1); const { add } = useCart();
  const load = () => { setLoading(true); setError(''); api.get(`/products/${slug}`).then(r => setData(r.data)).catch(e => setError(e.userMessage)).finally(() => setLoading(false)); };
  useEffect(load, [slug]);
  if (loading) return <main className="container page-shell"><Loading/></main>;
  if (error) return <main className="container page-shell"><ErrorState message={error} retry={load}/></main>;
  const p = data.product, discounted = Boolean(p.isOnSale && Number(p.oldPrice) > Number(p.price));
  return <main className="container page-shell">
    <div className="breadcrumb"><Link to="/">მთავარი</Link> / <Link to="/shop">კატალოგი</Link> / <b>{p.name}</b></div>
    <div className="product-detail-grid"><div className="detail-visual"><ProductVisual product={p} large/></div>
      <div className="detail-info"><span className="eyebrow">{p.brand} • {categoryLabels[p.category] || p.category}</span><h1>{p.name}</h1><p className="detail-summary">{p.summary}</p>
        <div className="detail-price-row"><div className={`detail-price ${discounted ? 'sale-price' : ''}`}>{money(p.price)} {discounted && <del>{money(p.oldPrice)}</del>}</div>{discounted && <span className="detail-sale-badge"><Tag size={14}/>{p.discountPercent || Math.round((1 - p.price / p.oldPrice) * 100)}% ფასდაკლება</span>}</div>
        {discounted && <div className="product-promotion-note"><Snowflake size={15}/>{p.promotionLabel || 'საახალწლო შეთავაზება'}{p.promotionEndsAt && <small> დასრულდება: {new Date(p.promotionEndsAt).toLocaleDateString('ka-GE')}</small>}</div>}
        <div className="stock-line"><span className={p.stock > 0 ? 'stock-dot' : 'stock-dot out'}/>{p.stock > 0 ? `მარაგშია — ${p.stock} ცალი` : 'არ არის მარაგში'}{p.stockIsDemo && <small> • სატესტო მარაგი</small>}</div>
        {p.priceIsEstimate && <div className="notice warning">ფასი სატესტო/სავარაუდოა და რეალურ შეთავაზებას არ წარმოადგენს.</div>}
        <div className="quantity-row"><div className="quantity-control"><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span>{qty}</span><button onClick={() => setQty(Math.min(20, qty + 1))}>+</button></div><button disabled={p.stock <= 0} className="btn btn-primary add-detail" onClick={() => add(p, qty)}><ShoppingCart size={18}/> კალათაში დამატება</button></div>
        <div className="detail-benefits"><span><ShieldCheck/> უსაფრთხო შეკვეთა</span><span><Truck/> მიწოდების პირობები checkout-ზე</span></div>
      </div>
    </div>
    {data.related?.length > 0 && <section className="section"><div className="section-heading"><h2>მსგავსი პროდუქტები</h2></div><div className="product-grid">{data.related.map(x => <ProductCard key={x._id} product={x}/>)}</div></section>}
  </main>;
}
