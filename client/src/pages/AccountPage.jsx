import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { getError, money } from '../utils';
import { Loading, ErrorState, Empty } from '../components/States';
import AddressAutocomplete from '../components/AddressAutocomplete';

export default function AccountPage() {
  const { user, setUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    name: user?.name || '',
    location: user?.location || '',
  });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    setProfile({
      name: user?.name || '',
      location: user?.location || '',
    });
  }, [user]);

  useEffect(() => {
    api.get('/orders/my')
      .then(response => setOrders(response.data.items))
      .catch(requestError => setError(requestError.userMessage))
      .finally(() => setLoading(false));
  }, []);

  const changeProfile = event => setProfile(current => ({ ...current, [event.target.name]: event.target.value }));
  const selectProfileLocation = suggestion => {
    setProfile(current => ({ ...current, location: `${suggestion.address}, ${suggestion.city}` }));
  };

  const saveProfile = async event => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const response = await api.put('/users/me', profile);
      setUser(response.data.user);
      setMessage(response.data.message);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async event => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    if (password.newPassword !== password.confirmPassword) {
      setError('ახალი პაროლი და დადასტურება ერთმანეთს არ ემთხვევა.');
      setSaving(false);
      return;
    }
    try {
      const response = await api.put('/users/me', {
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      setUser(response.data.user);
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage('პაროლი წარმატებით შეიცვალა.');
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="container page-shell account-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">MY ACCOUNT</span>
          <h1>გამარჯობა, {user?.name || 'მომხმარებელი'}</h1>
          <p>{user?.email}</p>
        </div>
      </div>

      {message && <div className="success-banner" role="status">{message}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="account-layout">
        <form className="account-card" onSubmit={saveProfile}>
          <div className="account-card-title"><UserRound size={20} /><h2>პროფილის მონაცემები</h2></div>
          <div className="account-form-grid">
            <label>სახელი და გვარი
              <input name="name" required minLength="2" value={profile.name} onChange={changeProfile} />
            </label>
            <div className="account-form-field">
              <label htmlFor="account-email">ელფოსტა</label>
              <span className="account-input"><Mail size={16} /><input id="account-email" type="email" value={user?.email || ''} readOnly /></span>
              <Link className="account-contact-link" to="/account/change-email">მეილის შეცვლა</Link>
            </div>
            <div className="account-form-field">
              <label htmlFor="account-phone">ტელეფონის ნომერი</label>
              <span className="account-input"><Phone size={16} /><input id="account-phone" type="tel" value={user?.phone || ''} readOnly /></span>
              <Link className="account-contact-link" to="/account/change-phone">ნომრის შეცვლა</Link>
            </div>
            <div className="account-form-field account-location-field">
              <label htmlFor="account-location">ლოკაცია</label>
              <div className="account-location-search">
                <MapPin size={16}/>
                <AddressAutocomplete
                  id="account-location"
                  name="location"
                  value={profile.location}
                  onChange={changeProfile}
                  onSelect={selectProfileLocation}
                  required={false}
                />
              </div>
            </div>
          </div>
          <button className="btn btn-primary" disabled={saving}><Save size={16} />{saving ? 'ინახება...' : 'მონაცემების შენახვა'}</button>
        </form>

        <form className="account-card" onSubmit={savePassword}>
          <div className="account-card-title"><ShieldCheck size={20} /><h2>პაროლის შეცვლა</h2></div>
          <div className="account-form-grid account-password-grid">
            <label>მიმდინარე პაროლი
              <input type="password" required value={password.currentPassword} onChange={event => setPassword(current => ({ ...current, currentPassword: event.target.value }))} />
            </label>
            <label>ახალი პაროლი
              <input type="password" required minLength="8" value={password.newPassword} onChange={event => setPassword(current => ({ ...current, newPassword: event.target.value }))} />
            </label>
            <label>ახალი პაროლის დადასტურება
              <input type="password" required minLength="8" value={password.confirmPassword} onChange={event => setPassword(current => ({ ...current, confirmPassword: event.target.value }))} />
            </label>
          </div>
          <button className="btn btn-primary" disabled={saving}><Save size={16} />პაროლის შეცვლა</button>
        </form>
      </div>

      <div className="account-shortcuts">
        <Link to="/shop">შოპინგის გაგრძელება →</Link>
        <Link to="/orders">ჩემი შეკვეთები →</Link>
      </div>
      <h2 className="subheading">ბოლო შეკვეთები</h2>
      {loading ? <Loading /> : orders.length ? (
        <div className="orders-list">
          {orders.map(order => (
            <div className="order-row" key={order._id}>
              <div><b>შეკვეთა #{order._id.slice(-7).toUpperCase()}</b><small>{new Date(order.createdAt).toLocaleDateString('ka-GE')}</small></div>
              <span className={`status status-${order.status}`}>{order.status}</span>
              <b>{money(order.total)}</b>
            </div>
          ))}
        </div>
      ) : <Empty title="შეკვეთები ჯერ არ გაქვს" text="შენ მიერ გაფორმებული შეკვეთები აქ გამოჩნდება." />}
    </main>
  );
}
