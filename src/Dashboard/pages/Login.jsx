import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Shield } from 'react-feather';
import { useAuth } from '../../auth/AuthContext';
import { api } from '../../services/apiClient';
import AuthLayout from '../components/auth/AuthLayout';

function AdminLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/api/login', { email: email.trim(), password }, {
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.data?.token) throw new Error('The server did not return an access token.');
      login(response.data.token);
      navigate('/', { replace: true });
    } catch (requestError) {
      if (requestError.response) setError('We could not sign you in. Check your email and password.');
      else if (requestError.request) setError('Unable to reach the server. Check your connection or API settings.');
      else setError(requestError.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout className="auth-form-screen">
      <button type="button" className="auth-back-link" onClick={() => navigate('/login-panel')}>
        <ArrowLeft size={16} /> All sign-in options
      </button>
      <div className="auth-heading-block auth-form-heading">
        <span className="auth-kicker">ADMINISTRATOR PORTAL</span>
        <h2>Welcome back.</h2>
        <p>Sign in with your administrator credentials to continue.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field-label" htmlFor="admin-email">Email address</label>
        <div className="auth-input-wrap">
          <Mail size={17} />
          <input id="admin-email" type="email" name="email" autoComplete="username" placeholder="name@institution.edu" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>

        <div className="auth-label-row">
          <label className="auth-field-label" htmlFor="admin-password">Password</label>
        </div>
        <div className="auth-input-wrap">
          <Lock size={17} />
          <input id="admin-password" type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>

        {error && <div className="auth-error" role="alert">{error}</div>}

        <button type="submit" className="auth-submit-button" disabled={loading}>
          {loading ? <><span className="auth-button-spinner" /> Signing in…</> : <>Sign in <ArrowRight size={16} className="auth-submit-arrow" /></>}
        </button>
      </form>

      <div className="auth-security-note"><Shield size={16} /><span>Your session is protected by Learnify authentication.</span></div>
    </AuthLayout>
  );
}

export default AdminLogin;
