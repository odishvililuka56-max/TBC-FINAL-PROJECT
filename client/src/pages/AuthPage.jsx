import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getError } from '../utils';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async event => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = isRegister
        ? await register(form)
        : await login({ email: form.email, password: form.password });
      navigate(location.state?.from || (user.role === 'admin' ? '/admin' : '/account'), { replace: true });
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-icon"><ShieldCheck size={26} /></div>
        <span className="eyebrow">DEVSHOP ACCOUNT</span>
        <h1>{isRegister ? 'შექმენი ანგარიში' : 'კეთილი იყოს შენი დაბრუნება'}</h1>
        <p>{isRegister ? 'დარეგისტრირდი, რომ შეინახო შეკვეთები და მართო შენი ანგარიში.' : 'შედი ანგარიშში და გააგრძელე შოპინგი.'}</p>
        {!isRegister && new URLSearchParams(location.search).get('reset') === 'success' && (
          <div className="success-banner" role="status">პაროლი წარმატებით შეიცვალა. შედით ახალი პაროლით.</div>
        )}
        <form onSubmit={submit}>
          {isRegister && (
            <label>სახელი და გვარი
              <input required minLength="2" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="მაგ. გიორგი მაისურაძე" />
            </label>
          )}
          <label>ელფოსტა
            <input type="email" required value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} placeholder="name@example.com" />
          </label>
          <label>პაროლი
            <input type="password" required minLength="8" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} placeholder="მინიმუმ 8 სიმბოლო" />
          </label>
          {!isRegister && <div className="forgot-link"><Link to="/forgot-password">დაგავიწყდა პაროლი?</Link></div>}
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn btn-primary full-btn" disabled={loading}>
            {loading ? 'მიმდინარეობს...' : isRegister ? 'რეგისტრაცია' : 'შესვლა'}
          </button>
        </form>
        <div className="auth-switch">
          {isRegister ? 'უკვე გაქვს ანგარიში?' : 'ჯერ არ გაქვს ანგარიში?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'შესვლა' : 'რეგისტრაცია'}</Link>
        </div>
      </div>
    </main>
  );
}
