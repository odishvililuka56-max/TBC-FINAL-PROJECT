import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Package, ShoppingCart, Users, Save, X, Boxes, Tag } from 'lucide-react';
import api from '../api';
import { money, categoryLabels, getError } from '../utils';
import { Loading, ErrorState, Empty } from '../components/States';
import AdminOrders from '../components/AdminOrders';

const blank = {
  name: '', brand: '', category: 'CPU', regularPrice: '', discountPercent: '0', stock: '1', imageUrl: '',
  summary: '', description: '', specsText: '{}', isFeatured: false, active: true,
  priceIsEstimate: true, stockIsDemo: true, promotionLabel: 'საახალწლო შეთავაზება',
};

const salePrice = (price, percent) => Math.round(Number(price || 0) * (1 - Number(percent || 0) / 100));

export default function AdminPage() {
  const [products, setProducts] = useState([]), [orders, setOrders] = useState([]), [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [tab, setTab] = useState('products');
  const [editing, setEditing] = useState(null), [form, setForm] = useState(blank), [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(''), [search, setSearch] = useState(''), [stockFilter, setStockFilter] = useState('all'), [saleFilter, setSaleFilter] = useState('all');

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/products/admin/all'), api.get('/orders/admin/all'), api.get('/users/admin/all')])
      .then(([p, o, u]) => { setProducts(p.data.items); setOrders(o.data.items); setUsers(u.data.items); })
      .catch(e => setError(getError(e)))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const startNew = () => { setEditing('new'); setForm(blank); setMessage(''); };
  const startEdit = p => {
    setEditing(p._id);
    setForm({
      name: p.name, brand: p.brand, category: p.category,
      regularPrice: p.regularPrice ?? p.oldPrice ?? p.price,
      discountPercent: p.discountPercent ?? (p.oldPrice > p.price && p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0),
      stock: p.stock, imageUrl: p.imageUrl || '', summary: p.summary || '', description: p.description || '',
      specsText: JSON.stringify(p.specs || {}, null, 2), isFeatured: !!p.isFeatured, active: p.active !== false,
      priceIsEstimate: !!p.priceIsEstimate, stockIsDemo: !!p.stockIsDemo,
      promotionLabel: p.promotionLabel || 'საახალწლო შეთავაზება',
    });
    setMessage('');
  };

  const submit = async e => {
    e.preventDefault(); setSaving(true); setMessage('');
    try {
      let specs;
      try { specs = JSON.parse(form.specsText || '{}'); }
      catch { throw new Error('ტექნიკური მახასიათებლები სწორი JSON ფორმატით შეიყვანე.'); }
      const regularPrice = Number(form.regularPrice);
      const discountPercent = Math.min(90, Math.max(0, Number(form.discountPercent || 0)));
      const payload = {
        ...form, price: regularPrice, regularPrice, discountPercent,
        priceIsEstimate: false, stockIsDemo: false, discountIsDemo: false,
        stock: Number(form.stock), specs,
        isOnSale: discountPercent > 0,
        oldPrice: discountPercent > 0 ? regularPrice : null,
        promotionLabel: discountPercent > 0 ? (form.promotionLabel || 'საახალწლო შეთავაზება') : '',
        promotionEndsAt: discountPercent > 0 ? '2027-01-05T23:59:59.000Z' : null,
      };
      delete payload.specsText;
      if (editing === 'new') await api.post('/products', payload);
      else await api.put(`/products/${editing}`, payload);
      setEditing(null); setMessage('პროდუქტი წარმატებით შეინახა. ფასდაკლების ფასი ავტომატურად გამოითვალა.'); load();
    } catch (e) { setMessage(getError(e)); }
    finally { setSaving(false); }
  };

  const remove = async id => { if (!confirm('ნამდვილად გსურს პროდუქტის წაშლა?')) return; try { await api.delete(`/products/${id}`); load(); } catch (e) { setError(getError(e)); } };
  const removeUser = async id => {
    if (!confirm('ნამდვილად გსურს მომხმარებლისა და მისი შეკვეთების წაშლა?')) return;
    try {
      await api.delete(`/users/admin/${id}`);
      setMessage('მომხმარებელი და მისი შეკვეთები MongoDB-დან წაიშალა.');
      load();
    } catch (e) { setMessage(getError(e)); }
  };
  const setStatus = async (id, status) => { try { await api.patch(`/orders/${id}/status`, { status }); load(); } catch (e) { setError(getError(e)); } };
  const visible = useMemo(() => products.filter(p => {
    const text = `${p.name} ${p.brand}`.toLowerCase();
    const matches = text.includes(search.toLowerCase());
    const inStock = Number(p.stock) > 0;
    const stockOk = stockFilter === 'all' || (stockFilter === 'in-stock' && inStock) || (stockFilter === 'out-of-stock' && !inStock);
    const saleOk = saleFilter === 'all' || (saleFilter === 'sale' && p.isOnSale) || (saleFilter === 'regular' && !p.isOnSale);
    return matches && stockOk && saleOk;
  }), [products, search, stockFilter, saleFilter]);

  if (loading) return <main className="container page-shell"><Loading text="ადმინისტრატორის მონაცემები იტვირთება..."/></main>;
  if (error) return <main className="container page-shell"><ErrorState message={error} retry={load}/></main>;
  const inStockCount = products.filter(p => p.stock > 0).length, outOfStockCount = products.filter(p => p.stock <= 0).length;
  const discountedCount = products.filter(p => p.isOnSale).length;
  const previewPrice = salePrice(form.regularPrice, form.discountPercent);

  return <main className="container page-shell admin-page">
    <div className="page-heading"><div><span className="eyebrow">STORE MANAGEMENT</span><h1>ადმინისტრატორის პანელი</h1><p>მართე პროდუქტები, ფასდაკლებები, მარაგი, მომხმარებლები და შეკვეთები.</p></div><button className="btn btn-primary" onClick={startNew}><Plus size={18}/> პროდუქტის დამატება</button></div>
    <div className="admin-stats"><div><Package/><span><b>{products.length}</b><small>პროდუქტი</small></span></div><div><ShoppingCart/><span><b>{orders.length}</b><small>შეკვეთა</small></span></div><div><Users/><span><b>{users.length}</b><small>მომხმარებელი</small></span></div><div><Boxes/><span><b>{inStockCount} / {outOfStockCount}</b><small>მარაგში / ამოწურული</small></span></div></div>
    <div className="admin-tabs"><button className={tab === 'products' ? 'active' : ''} onClick={() => { setTab('products'); setEditing(null); }}>პროდუქტები</button><button className={tab === 'orders' ? 'active' : ''} onClick={() => { setTab('orders'); setEditing(null); }}>შეკვეთები</button><button className={tab === 'users' ? 'active' : ''} onClick={() => { setTab('users'); setEditing(null); }}>მომხმარებლები ({users.length})</button><span className="admin-sale-count"><Tag size={14}/> ფასდაკლებული: {discountedCount}</span></div>
    {message && <div className="success-banner">{message}</div>}
    {editing && <form className="admin-form" onSubmit={submit}>
      <div className="form-title"><h3>{editing === 'new' ? 'ახალი პროდუქტი' : 'პროდუქტის რედაქტირება'}</h3><button type="button" onClick={() => setEditing(null)}><X/></button></div>
      <div className="form-grid">
        <label>პროდუქტის სახელი<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></label>
        <label>ბრენდი<input required value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })}/></label>
        <label>კატეგორია<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{Object.entries(categoryLabels).map(([k, v]) => <option value={k} key={k}>{v}</option>)}</select></label>
        <label>ჩვეულებრივი ფასი (GEL)<input required type="number" min="0" value={form.regularPrice} onChange={e => setForm({ ...form, regularPrice: e.target.value })}/></label>
        <label>ფასდაკლება (%)<input type="number" min="0" max="90" step="1" value={form.discountPercent} onChange={e => setForm({ ...form, discountPercent: e.target.value })}/><small>0 = ფასდაკლება გამორთულია. 1–90 = ავტომატურად ჩაირთვება.</small></label>
        <label>მარაგის რაოდენობა<input type="number" min="0" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })}/></label>
        <label className="span-2">ფასდაკლების წარწერა<input value={form.promotionLabel} onChange={e => setForm({ ...form, promotionLabel: e.target.value })} placeholder="საახალწლო შეთავაზება"/></label>
        <div className={`sale-preview span-2 ${Number(form.discountPercent) > 0 ? 'active' : ''}`}><Tag size={18}/><div><b>{Number(form.discountPercent) > 0 ? `ფასდაკლება აქტიურია — ${form.discountPercent}%` : 'ფასდაკლება გამორთულია'}</b><small>საიტზე გამოჩნდება: {money(previewPrice)} {Number(form.discountPercent) > 0 && <del>{money(form.regularPrice)}</del>}</small></div></div>
        <label className="span-2">სურათის URL<input type="text" placeholder="/images/products/photo.png ან https://..." value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })}/></label>
        <label className="span-2">მოკლე აღწერა<input value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })}/></label>
        <label className="span-2">სრული აღწერა<textarea rows="3" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}/></label>
        <label className="span-2">ტექნიკური მახასიათებლები (JSON)<textarea className="code-field" rows="6" value={form.specsText} onChange={e => setForm({ ...form, specsText: e.target.value })}/></label>
        <label className="check-label"><input type="checkbox" checked={form.isFeatured} onChange={e => setForm({ ...form, isFeatured: e.target.checked })}/> რჩეული პროდუქტი</label>
        <label className="check-label"><input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })}/> აქტიური</label>
        <label className="check-label"><input type="checkbox" checked={form.priceIsEstimate} onChange={e => setForm({ ...form, priceIsEstimate: e.target.checked })}/> ფასი სატესტო/სავარაუდოა</label>
        <label className="check-label"><input type="checkbox" checked={form.stockIsDemo} onChange={e => setForm({ ...form, stockIsDemo: e.target.checked })}/> მარაგი სატესტოა</label>
      </div>
      <button className="btn btn-primary" disabled={saving}><Save size={17}/>{saving ? 'ინახება...' : 'შენახვა'}</button>
    </form>}
    {tab === 'products' && <><div className="admin-toolbar"><div className="filter-search"><Search size={16}/><input placeholder="პროდუქტის ძიება..." value={search} onChange={e => setSearch(e.target.value)}/></div><select value={stockFilter} onChange={e => setStockFilter(e.target.value)}><option value="all">ყველა მარაგი</option><option value="in-stock">In Stock</option><option value="out-of-stock">Out of Stock</option></select><select value={saleFilter} onChange={e => setSaleFilter(e.target.value)}><option value="all">ყველა ფასი</option><option value="sale">ფასდაკლებული</option><option value="regular">ჩვეულებრივი ფასი</option></select><span>{visible.length} პროდუქტი</span></div>
      {visible.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>პროდუქტი</th><th>კატეგორია</th><th>ფასი</th><th>მარაგი</th><th>სტატუსი</th><th>მოქმედება</th></tr></thead><tbody>{visible.map(p => <tr key={p._id}><td><b>{p.name}</b><small>{p.brand}</small></td><td>{categoryLabels[p.category] || p.category}</td><td>{p.isOnSale && p.oldPrice > p.price ? <><b className="sale-price">{money(p.price)}</b><small><del>{money(p.oldPrice)}</del> · -{p.discountPercent}%</small></> : <>{money(p.price)}{p.priceIsEstimate && <small>სავარაუდო ფასი</small>}</>}</td><td>{p.stock}</td><td><span className={`status ${p.stock > 0 ? 'status-completed' : 'status-cancelled'}`}>{p.stock > 0 ? 'In Stock' : 'Out of Stock'}</span>{p.isOnSale && <small className="sale-mini">ფასდაკლება</small>}{!p.active && <small>გამორთული</small>}</td><td><button className="table-icon" onClick={() => startEdit(p)} aria-label="რედაქტირება"><Edit2 size={16}/></button><button className="table-icon danger" onClick={() => remove(p._id)} aria-label="წაშლა"><Trash2 size={16}/></button></td></tr>)}</tbody></table></div> : <Empty title="პროდუქტები ვერ მოიძებნა"/>}</>}
    {tab === 'orders' && <AdminOrders orders={orders} onStatusChange={setStatus}/>}
    {tab === 'users' && <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>სახელი</th><th>ელფოსტა</th><th>როლი</th><th>რეგისტრაციის თარიღი</th><th>სტატუსი</th><th>მოქმედება</th></tr></thead><tbody>{users.map(u => <tr key={u._id}><td><b>{u.name}</b></td><td>{u.email}</td><td>{u.role === 'admin' ? 'ადმინისტრატორი' : 'მომხმარებელი'}</td><td>{new Date(u.createdAt).toLocaleDateString('ka-GE')}</td><td><span className={`status ${u.isActive === false ? 'status-cancelled' : 'status-completed'}`}>{u.isActive === false ? 'გამორთული' : 'აქტიური'}</span></td><td>{u.role !== 'admin' ? <button className="table-icon danger" onClick={() => removeUser(u._id)} aria-label="მომხმარებლის წაშლა"><Trash2 size={16}/></button> : <span>—</span>}</td></tr>)}</tbody></table>{!users.length && <Empty title="მომხმარებლები ჯერ არ არის" text="ახალი რეგისტრაციის შემდეგ მომხმარებელი აქ გამოჩნდება."/>}</div>}
  </main>;
}
