import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import api from '../api';
import { getError } from '../utils';

function getStrength(password) {
  if (!password) return 0;
  return [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length;
}

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [invalidToken, setInvalidToken] = useState(false);
  const [completed, setCompleted] = useState(false);
  const strength = getStrength(password);

  useEffect(() => {
    if (!completed) return undefined;
    const timer = setTimeout(() => navigate('/login?reset=success', { replace: true }), 1200);
    return () => clearTimeout(timer);
  }, [completed, navigate]);

  const submit = async event => {
    event.preventDefault();
    setError('');
    setInvalidToken(false);
    if (password.length < 8 || password.length > 128) {
      setError('პაროლი უნდა შეიცავდეს 8-დან 128 სიმბოლომდე.');
      return;
    }
    if (password !== confirmation) {
      setError('პაროლები ერთმანეთს არ ემთხვევა.');
      return;
    }
    setLoading(true);
    try {
      await api.post(`/auth/reset-password/${encodeURIComponent(token)}`, { password });
      setCompleted(true);
    } catch (err) {
      if (err.response?.status === 400) {
        setInvalidToken(true);
        setError('აღდგენის ბმული არასწორია ან ვადა გაუვიდა.');
      } else {
        setError(getError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="reset-heading">
        <div className="auth-icon"><KeyRound size={25} /></div>
        <span className="eyebrow">DEVSHOP ACCOUNT</span>
        <h1 id="reset-heading">ახალი პაროლი</h1>
        <p>შექმენი ახალი, მინიმუმ 8 სიმბოლოსგან შემდგარი პაროლი.</p>
        {completed && <div className="success-banner" role="status">პაროლი შეიცვალა. შესვლის გვერდზე გადამისამართება...</div>}
        {!completed && <form onSubmit={submit}>
          <label htmlFor="new-password">ახალი პაროლი
            <span className="password-field">
              <input id="new-password" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" required minLength="8" maxLength="128" value={password} onChange={event => setPassword(event.target.value)} />
              <button className="password-visibility" type="button" aria-label={showPasswords ? 'პაროლის დამალვა' : 'პაროლის ჩვენება'} onClick={() => setShowPasswords(!showPasswords)}>
                {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>
          <div className="strength-wrap">
            <div className="strength-track" role="progressbar" aria-label="პაროლის სიძლიერე" aria-valuemin="0" aria-valuemax="4" aria-valuenow={strength}>
              <span className={`strength-fill strength-${strength}`} />
            </div>
            <small>{!password ? 'პაროლის სიძლიერე' : strength <= 1 ? 'სუსტი' : strength <= 2 ? 'საშუალო' : strength === 3 ? 'კარგი' : 'ძლიერი'}</small>
          </div>
          <label htmlFor="confirm-password">გაიმეორე ახალი პაროლი
            <span className="password-field">
              <input id="confirm-password" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" required minLength="8" maxLength="128" value={confirmation} onChange={event => setConfirmation(event.target.value)} />
              <button className="password-visibility" type="button" aria-label={showPasswords ? 'პაროლის დამალვა' : 'პაროლის ჩვენება'} onClick={() => setShowPasswords(!showPasswords)}>
                {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="btn btn-primary full-btn" disabled={loading}>
            {loading ? 'მიმდინარეობს...' : 'პაროლის შეცვლა'}
          </button>
        </form>}
        {invalidToken
          ? <div className="auth-switch"><Link to="/forgot-password">მოითხოვე ახალი აღდგენის ბმული</Link></div>
          : <div className="auth-switch"><Link to="/login">შესვლის გვერდზე დაბრუნება</Link></div>}
      </section>
    </main>
  );
}
