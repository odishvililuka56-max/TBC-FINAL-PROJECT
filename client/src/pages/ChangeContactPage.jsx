import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';
import api from '../api';
import { getError } from '../utils';

export default function ChangeContactPage({ field }) {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const isEmail = field === 'email';
  const label = isEmail ? 'ელფოსტა' : 'ტელეფონის ნომერი';

  const submit = async event => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/users/me/contact-change', { field, value: value.trim() });
      navigate('/account/verify-contact');
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="change-contact-heading">
        <div className="auth-icon">{isEmail ? <Mail size={25} /> : <Phone size={25} />}</div>
        <span className="eyebrow">DEVSHOP ACCOUNT</span>
        <h1 id="change-contact-heading">{isEmail ? 'მეილის შეცვლა' : 'ნომრის შეცვლა'}</h1>
        <p>
          {isEmail
            ? 'შეიყვანეთ ახალი ელფოსტა. ცვლილების დასადასტურებლად კოდი ახალ მისამართზე გაიგზავნება.'
            : 'შეიყვანეთ ახალი ნომერი საერთაშორისო ფორმატით. SMS თუ ვერ გაიგზავნა, კოდს ანგარიშთან დაკავშირებულ ელფოსტაზე გამოგიგზავნით.'}
        </p>
        <form onSubmit={submit}>
          <label htmlFor="new-contact-value">{label}
            <input
              id="new-contact-value"
              type={isEmail ? 'email' : 'tel'}
              autoComplete={isEmail ? 'email' : 'tel'}
              maxLength={isEmail ? 254 : 16}
              pattern={isEmail ? undefined : '\\+[1-9][0-9]{7,14}'}
              title={isEmail ? undefined : 'გამოიყენეთ საერთაშორისო ფორმატი, მაგალითად +9955XXXXXXXX'}
              required
              value={value}
              onChange={event => setValue(event.target.value)}
              placeholder={isEmail ? 'name@example.com' : '+9955XXXXXXXX'}
            />
          </label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn btn-primary full-btn" disabled={submitting}>
            {submitting ? 'კოდი იგზავნება...' : 'კოდის გაგზავნა'}
          </button>
        </form>
        <div className="auth-switch"><Link to="/account">ანგარიშის გვერდზე დაბრუნება</Link></div>
      </section>
    </main>
  );
}
