import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, PanelsTopLeft, CircuitBoard, MemoryStick, HardDrive, Zap, ShieldCheck, Truck, Headset, Sparkles, Snowflake, Tag } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../api';
import ProductCard from '../components/ProductCard';
import { Loading, ErrorState } from '../components/States';
import { categoryLabels } from '../utils';

const cats = [['CPU', Cpu], ['GPU', PanelsTopLeft], ['MOTHERBOARD', CircuitBoard], ['RAM', MemoryStick], ['STORAGE', HardDrive], ['PSU', Zap]];

export default function HomePage() {
  const [items, setItems] = useState([]), [saleItems, setSaleItems] = useState([]);
  const [loading, setLoading] = useState(true), [saleLoading, setSaleLoading] = useState(true), [error, setError] = useState('');
  const load = () => {
    setLoading(true);
    api.get('/products?featured=true&limit=8&sort=popular').then(r => setItems(r.data.items)).catch(e => setError(e.userMessage)).finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
    api.get('/products/discounted?limit=8').then(r => setSaleItems(r.data.items)).catch(() => setSaleItems([])).finally(() => setSaleLoading(false));
  }, []);

  return <>
    <div className="holiday-ribbon"><div className="container"><Snowflake size={15}/><span>საახალწლო შეთავაზებები DevShop-ში</span><span className="holiday-ribbon-dot">✦</span><span>შერჩეულ პროდუქტებზე სპეციალური ფასები</span><Snowflake size={15}/></div></div>
    <section className="hero-section"><div className="container hero-grid"><div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot"/> PC COMPONENTS STORE</span><h1>შენი შემდეგი<br/><em>Build</em> იწყება აქ.</h1><p>შეარჩიე სანდო კომპონენტები, შეადარე მახასიათებლები და ააწყვე კომპიუტერი, რომელიც შენს მიზნებს ზუსტად ერგება.</p><div className="hero-actions"><Link to="/shop" className="btn btn-primary">პროდუქტების ნახვა <ArrowRight size={18}/></Link><Link to="/assistant" className="btn btn-outline"><Sparkles size={17}/> Smart Assistant</Link></div><div className="hero-stats"><div><b>14+</b><span>კატეგორია</span></div><div><b>GEL</b><span>ფასები ლარში</span></div><div><b>Rules</b><span>კატალოგზე დაფუძნებული რჩევები</span></div></div></div><div className="hero-art"><div className="hero-art-glow"/><div className="hero-chip chip-one"><Cpu/><span><b>CPU</b><small>Processing power</small></span></div><div className="hero-chip chip-two"><PanelsTopLeft/><span><b>GPU</b><small>Graphics performance</small></span></div><div className="hero-chip chip-three"><MemoryStick/><span><b>RAM</b><small>Fast memory</small></span></div><div className="hero-tower"><div className="tower-side"><div className="tower-fan f1"/><div className="tower-fan f2"/><div className="tower-fan f3"/><div className="tower-light"/></div><div className="tower-front"><div/><div/><div/></div></div><div className="hero-art-caption">BUILD YOUR OWN SETUP <span>●●●</span></div></div></div></section>
    <section className="trust-strip"><div className="container trust-grid"><div><ShieldCheck/><span><b>შერჩეული კომპონენტები</b><small>დეტალური სპეციფიკაციები</small></span></div><div><Truck/><span><b>მარტივი შეკვეთა</b><small>კალათა და შეკვეთის ისტორია</small></span></div><div><Headset/><span><b>Smart Assistant</b><small>კატალოგზე დაფუძნებული რჩევები</small></span></div></div></section>
    {saleLoading ? <section className="section container"><Loading text="საახალწლო შეთავაზებები იტვირთება..."/></section> : saleItems.length > 0 && <section className="section holiday-deals-section"><div className="container"><div className="section-heading"><div><span className="eyebrow holiday-eyebrow"><Snowflake size={14}/> LIMITED HOLIDAY DEALS</span><h2>საახალწლო ფასდაკლებები</h2><p>შერჩეული კომპონენტები სპეციალური ფასით.</p></div><Link to="/shop?onSale=true" className="text-link holiday-link">ყველა შეთავაზება <ArrowRight size={16}/></Link></div><div className="product-grid">{saleItems.slice(0, 8).map(p => <ProductCard key={p._id} product={p}/>)}</div></div></section>}
    <section className="section container"><div className="section-heading"><div><span className="eyebrow">SHOP BY CATEGORY</span><h2>აირჩიე კატეგორია</h2><p>იპოვე საჭირო ნაწილი რამდენიმე წამში.</p></div><Link to="/shop" className="text-link">ყველა პროდუქტი <ArrowRight size={16}/></Link></div><div className="category-grid">{cats.map(([id, Icon]) => <Link to={`/shop?category=${id}`} className="category-tile" key={id}><span><Icon size={25}/></span><b>{categoryLabels[id]}</b><ArrowRight size={16}/></Link>)}</div></section>
    <section className="section featured-section"><div className="container"><div className="section-heading"><div><span className="eyebrow">HAND-PICKED FOR YOU</span><h2>რჩეული პროდუქტები</h2><p>პოპულარული კომპონენტები ჩვენი კატალოგიდან.</p></div><Link to="/shop" className="text-link">კატალოგის ნახვა <ArrowRight size={16}/></Link></div>{loading ? <Loading text="რჩეული პროდუქტები იტვირთება..."/> : error ? <ErrorState message={error} retry={load}/> : items.length ? <div className="product-grid">{items.map(p => <ProductCard key={p._id} product={p}/>)}</div> : <div className="empty-banner">კატალოგში პროდუქტები ჯერ არ არის. დაამატე პროდუქტები ადმინისტრატორის პანელიდან.</div>}</div></section>
    <section className="ai-banner container"><div className="ai-banner-icon"><Sparkles size={34}/></div><div><span className="eyebrow">SMART PC ASSISTANT</span><h2>არ იცი რომელი კომპონენტი გჭირდება?</h2><p>აღწერე შენი მიზანი და ბიუჯეტი — კატალოგზე დაფუძნებული ასისტენტი პროდუქტების შერჩევასა და კონფიგურაციაში დაგეხმარება.</p></div><Link to="/assistant" className="btn btn-dark">კონსულტაციის დაწყება <ArrowRight size={17}/></Link></section>
  </>;
}
