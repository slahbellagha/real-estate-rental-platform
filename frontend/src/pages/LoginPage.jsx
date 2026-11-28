import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Building2, House, KeyRound } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_OPTIONS = [
  { value: 'client', label: 'Client', description: 'I want to find a place', icon: House },
  { value: 'owner', label: 'Owner', description: 'I want to list properties', icon: KeyRound },
];

const HOME_BY_ROLE = { owner: '/owner', admin: '/admin', client: '/' };
const MIN_PASSWORD_LENGTH = 8;

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'client' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={HOME_BY_ROLE[user.role] ?? '/'} replace />;

  const isRegister = mode === 'register';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (isRegister && form.password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(form);
        setMode('login');
        setForm((current) => ({ ...current, password: '' }));
        setNotice('Account created! You can now sign in.');
      } else {
        const signedIn = await login({ email: form.email, password: form.password, role: form.role });
        navigate(location.state?.from ?? HOME_BY_ROLE[signedIn.role] ?? '/', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page__toolbar">
        <ThemeToggle />
      </div>

      <div className="auth-card">
        <Link to="/" className="auth-card__brand">
          <span className="sidebar__logo">
            <Building2 size={20} />
          </span>
          Ben Younes Immobilier
        </Link>

        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">
          {isRegister ? 'Join the platform in less than a minute.' : 'Sign in to manage your reservations and listings.'}
        </p>

        <div className="auth-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={!isRegister} className={`auth-tab${!isRegister ? ' active' : ''}`} onClick={() => switchMode('login')}>
            Sign in
          </button>
          <button type="button" role="tab" aria-selected={isRegister} className={`auth-tab${isRegister ? ' active' : ''}`} onClick={() => switchMode('register')}>
            Register
          </button>
        </div>

        <Alert>{error}</Alert>
        <Alert variant="success">{notice}</Alert>

        <form className="form" onSubmit={handleSubmit}>
          {isRegister && (
            <div className="field">
              <label htmlFor="auth-name">Full name</label>
              <input id="auth-name" className="input" autoComplete="name" placeholder="Amira Ben Salah" value={form.name} onChange={update('name')} required />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email address</label>
            <input id="auth-email" className="input" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={update('email')} required />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder={isRegister ? `At least ${MIN_PASSWORD_LENGTH} characters` : 'Your password'}
              value={form.password}
              onChange={update('password')}
              required
            />
          </div>

          <fieldset className="field">
            <legend>{isRegister ? 'Account type' : 'I am signing in as'}</legend>
            <div className="role-picker">
              {ROLE_OPTIONS.map(({ value, label, description, icon: Icon }) => (
                <label key={value} className={`role-option${form.role === value ? ' selected' : ''}`}>
                  <input type="radio" name="role" value={value} checked={form.role === value} onChange={update('role')} />
                  <Icon size={20} />
                  <strong>{label}</strong>
                  <small>{description}</small>
                </label>
              ))}
            </div>
          </fieldset>

          <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
