import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { getError } from '../utils';

export default function ContactVerificationPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get('/users/me/contact-change')
      .then(response => setPending(response.data))
      .catch(requestError => setError(getError(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const verifyCode = async event => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const response = await api.post('/users/me/contact-change/verify', { code });
      setUser(response.data.user);
      navigate('/account', { replace: true });
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const resendCode = async () => {
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const response = await api.post('/users/me/contact-change/resend');
      setPending(current => ({ ...current, ...response.data }));
      setMessage(response.data.message);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const deliveryMessage = pending?.field === 'phone' && pending.deliveryChannel === 'email'
    ? 'SMS ვერ გაიგზავნა, ამიტომ კოდი ანგარიშთან დაკავშირებულ ელფოსტაზე გაიგზავნა'
    : pending?.deliveryChannel === 'sms'
      ? 'კოდი SMS-ით გაიგზავნა ნომერზე'
      : 'კოდი გაიგზავნა ელფოსტაზე';

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="contact-verify-heading">
        <div className="auth-icon"><KeyRound size={25} /></div>
        <span className="eyebrow">DEVSHOP ACCOUNT</span>
        <h1 id="contact-verify-heading">
          {loading ? 'დადასტურების კოდი' : pending?.field === 'email' ? 'ელფოსტის შეცვლის კოდი' : 'ნომრის შეცვლის კოდი'}
        </h1>
        {loading ? <p>იტვირთება...</p> : pending ? (
          <>
            <p>{deliveryMessage} <b>{pending.destination}</b>. ჩაწერეთ 6-ნიშნა კოდი {pending.field === 'email' ? 'ელფოსტის' : 'ნომრის'} შეცვლის დასადასტურებლად. კოდი მოქმედებს 10 წუთი.</p>
            <form onSubmit={verifyCode}>
              <label htmlFor="contact-verification-code">დადასტურების კოდი
                <input
                  id="contact-verification-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength="6"
                  required
                  value={code}
                  onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                />
              </label>
              {error && <div className="form-error" role="alert">{error}</div>}
              {message && <div className="success-banner" role="status">{message}</div>}
              <button className="btn btn-primary full-btn" disabled={submitting || code.length !== 6}>
                {submitting ? 'მოწმდება...' : 'კოდის დადასტურება'}
              </button>
            </form>
            <button type="button" className="contact-resend" disabled={submitting} onClick={resendCode}>
              ახალი კოდის გაგზავნა
            </button>
          </>
        ) : (
          <>
            {error && <div className="form-error" role="alert">{error}</div>}
            <p>დადასტურების მოთხოვნა აღარ არის აქტიური. ანგარიშის გვერდიდან ხელახლა მოითხოვეთ კოდი.</p>
          </>
        )}
        {!pending && !loading && <div className="auth-switch"><Link to="/account">ანგარიშის გვერდზე დაბრუნება</Link></div>}
      </section>
    </main>
  );
}
