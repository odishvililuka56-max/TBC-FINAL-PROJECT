import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import AddressAutocomplete from '../components/AddressAutocomplete';
import api from '../api';
import { money, getError, checkoutDeliveryLocation } from '../utils';

function getCheckoutIdempotencyKey() {
  try {
    const storedKey = sessionStorage.getItem('pc-shop-checkout-key');
    if (storedKey) return storedKey;
  } catch {
    // Continue with an in-memory key when browser storage is unavailable.
  }
  const key = globalThis.crypto.randomUUID();
  try {
    sessionStorage.setItem('pc-shop-checkout-key', key);
  } catch {
    // The request remains protected from duplicate clicks in this page instance.
  }
  return key;
}

export default function CheckoutPage() {
  const { items, total, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const submitLock = useRef(false);
  const idempotencyKey = useRef(getCheckoutIdempotencyKey());
  const savedLocation = checkoutDeliveryLocation(user?.location || '');
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    city: savedLocation.city,
    address: savedLocation.address,
    paymentMethod: 'cash_on_delivery',
    note: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const delivery = total >= 200 ? 0 : 8;
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const selectAddress = suggestion => {
    setForm(current => ({ ...current, address: suggestion.address, city: suggestion.city }));
  };

  const submit = async event => {
    event.preventDefault();
    if (submitLock.current || !items.length) return;
    submitLock.current = true;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/orders', {
        idempotencyKey: idempotencyKey.current,
        items: items.map(item => ({ productId: item._id, quantity: item.quantity })),
        customer: {
          name: form.name,
          email: form.email,
          phone: form.phone,
          city: form.city,
          address: form.address,
        },
        paymentMethod: form.paymentMethod,
        note: form.note,
      });
      if (!data.success || !data.order?._id) {
        setError('შეკვეთის შექმნა ვერ დადასტურდა. სცადე ხელახლა.');
        submitLock.current = false;
        return;
      }
      try { sessionStorage.removeItem('pc-shop-checkout-key'); } catch { /* Optional browser storage. */ }
      clear();
      navigate(`/orders?success=${encodeURIComponent(data.order._id)}`);
    } catch (requestError) {
      setError(getError(requestError));
      submitLock.current = false;
    } finally {
      setLoading(false);
    }
  };

  if (!items.length) {
    return (
      <main className="container page-shell">
        <div className="empty-cart">
          <h2>კალათა ცარიელია</h2>
          <Link to="/shop" className="btn btn-primary">კატალოგში დაბრუნება</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container page-shell">
      <div className="breadcrumb"><Link to="/cart"><ArrowLeft size={14} /> კალათაზე დაბრუნება</Link> / შეკვეთა</div>
      <div className="page-heading">
        <div><span className="eyebrow">CHECKOUT</span><h1>შეკვეთის გაფორმება</h1><p>შეავსე საკონტაქტო და მიწოდების ინფორმაცია.</p></div>
      </div>
      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submit}>
          <h3>მიმღების ინფორმაცია</h3>
          <div className="form-grid">
            <label>სახელი და გვარი<input name="name" required minLength="2" maxLength="80" value={form.name} onChange={change} /></label>
            <label>ელფოსტა<input type="email" name="email" required maxLength="254" value={form.email} onChange={change} /></label>
            <label>ტელეფონი<input name="phone" required minLength="6" maxLength="30" placeholder="5XX XX XX XX" value={form.phone} onChange={change} /></label>
            <label>ქალაქი<input name="city" required minLength="2" maxLength="80" value={form.city} onChange={change} /></label>
            <div className="span-2 checkout-address-field">
              <label htmlFor="checkout-address">მისამართი</label>
              <AddressAutocomplete id="checkout-address" value={form.address} onChange={change} onSelect={selectAddress}/>
            </div>
            <label className="span-2">კომენტარი (არასავალდებულო)<textarea name="note" rows="3" maxLength="500" value={form.note} onChange={change} /></label>
          </div>
          <h3>გადახდის მეთოდი</h3>
          <label className="radio-option"><input type="radio" name="paymentMethod" value="cash_on_delivery" checked={form.paymentMethod === 'cash_on_delivery'} onChange={change} /> კურიერთან გადახდა (მიღებისას)</label>
          <label className="radio-option"><input type="radio" name="paymentMethod" value="bank_transfer" checked={form.paymentMethod === 'bank_transfer'} onChange={change} /> საბანკო გადარიცხვა (ინსტრუქცია დაგიკავშირდება)</label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn btn-primary full-btn" disabled={loading}>
            {loading ? 'შეკვეთა იგზავნება...' : `შეკვეთის დადასტურება • ${money(total + delivery)}`}
          </button>
        </form>
        <aside className="summary-card checkout-summary">
          <h3>შეკვეთის შეჯამება</h3>
          {items.map(item => (
            <div className="checkout-line" key={item._id}><span>{item.name} × {item.quantity}</span><b>{money(item.price * item.quantity)}</b></div>
          ))}
          <div><span>მიწოდება</span><b>{delivery ? money(delivery) : 'უფასო'}</b></div>
          <div className="summary-total"><span>ჯამი</span><strong>{money(total + delivery)}</strong></div>
          <p><CheckCircle2 size={15} /> საბოლოო ფასი და მარაგი შეკვეთისას სერვერზე გადამოწმდება.</p>
        </aside>
      </div>
    </main>
  );
}
