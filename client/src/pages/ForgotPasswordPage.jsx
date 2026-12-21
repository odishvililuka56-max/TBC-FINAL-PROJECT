import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import api from '../api';
import { getError } from '../utils';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async event => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSent(false);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      setEmail('');
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="forgot-heading">
        <div className="auth-icon"><KeyRound size={25} /></div>
        <span className="eyebrow">DEVSHOP ACCOUNT</span>
        <h1 id="forgot-heading">პაროლის აღდგენა</h1>
        <p>მიუთითე ანგარიშთან დაკავშირებული ელფოსტა და გამოგიგზავნით აღდგენის ბმულს.</p>
        {sent && <div className="success-banner" role="status">თუ ამ ელფოსტით ანგარიში არსებობს, პაროლის აღდგენის მოთხოვნა მიღებულია.</div>}
        <form onSubmit={submit}>
          <label htmlFor="forgot-email">ელფოსტა
            <input id="forgot-email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" />
          </label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn btn-primary full-btn" disabled={loading}>
            {loading ? 'იგზავნება...' : 'აღდგენის ბმულის გაგზავნა'}
          </button>
        </form>
        <div className="auth-switch"><Link to="/login">შესვლის გვერდზე დაბრუნება</Link></div>
      </section>
    </main>
  );
}
