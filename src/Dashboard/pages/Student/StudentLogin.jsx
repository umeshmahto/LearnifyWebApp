import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, Lock, Mail } from 'react-feather';
import { useAuth } from '../../../auth/AuthContext';
import { authApi } from '../../../services/apiClient';
import AuthLayout from '../../components/auth/AuthLayout';

function StudentLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await authApi.post('/login', { email: identifier.trim(), password }, {
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.data?.token) throw new Error('The server did not return an access token.');
      login(response.data.token);
      navigate('/', { replace: true });
    } catch (requestError) {
      if (requestError.response) setError('We could not sign you in. Check your email and password.');
      else if (requestError.request) setError('Unable to reach the server. Please try again or contact your institution.');
      else setError(requestError.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout className="auth-form-screen student-auth-screen">
      <button type="button" className="auth-back-link" onClick={() => navigate('/login-panel')}>
        <ArrowLeft size={16} /> All sign-in options
      </button>
      <div className="auth-heading-block auth-form-heading">
        <span className="auth-kicker">STUDENT PORTAL</span>
        <h2>Your learning starts here.</h2>
        <p>Sign in to view your courses and student information.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field-label" htmlFor="student-identifier">Registration number or email</label>
        <div className="auth-input-wrap">
          <Mail size={17} />
          <input id="student-identifier" type="text" autoComplete="username" placeholder="e.g. LRN-2026-ABC123 or you@example.com" required value={identifier} onChange={(event) => setIdentifier(event.target.value)} />
        </div>

        <label className="auth-field-label" htmlFor="student-password">Password</label>
        <div className="auth-input-wrap">
          <Lock size={17} />
          <input id="student-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>

        {error && <div className="auth-error" role="alert">{error}</div>}

        <button type="submit" className="auth-submit-button" disabled={loading}>
          {loading ? <><span className="auth-button-spinner" /> Signing in…</> : <>Sign in <ArrowRight size={16} /></>}
        </button>
      </form>

      <div className="auth-register-prompt">
        New to your institution? <button type="button" onClick={() => navigate('/student-registration-form')}>Create a student account</button>
      </div>
      <div className="auth-security-note"><BookOpen size={16} /><span>Need access? Contact your institution administrator.</span></div>
    </AuthLayout>
  );
}

export default StudentLogin;
