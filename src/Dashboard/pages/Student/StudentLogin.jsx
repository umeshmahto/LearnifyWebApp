import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Eye, EyeOff, Lock, Mail, UserPlus } from 'react-feather';
import { useAuth } from '../../../auth/AuthContext';
import { authApi } from '../../../services/apiClient';
import AuthLayout from '../../components/auth/AuthLayout';
import GoogleSignInButton from '../../components/auth/GoogleSignInButton';

function StudentLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleUnregistered, setGoogleUnregistered] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setGoogleUnregistered(null);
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

  const handleGoogleCredential = async (idToken) => {
    setGoogleLoading(true);
    setError('');
    setGoogleUnregistered(null);
    try {
      const response = await authApi.post('/google-login', { idToken }, {
        skipAuth: true,
        headers: { 'Content-Type': 'application/json' },
      });
      const payload = response.data || {};
      if (payload.authenticated && payload.token) {
        login(payload.token);
        navigate('/', { replace: true });
        return;
      }
      if (payload.needsRegistration && payload.email) {
        setGoogleUnregistered({
          email: payload.email,
          fullName: payload.fullName || '',
          givenName: payload.givenName || '',
          familyName: payload.familyName || '',
          idToken,
        });
        return;
      }
      setError(payload.message || 'Unable to sign in with Google. Please try again.');
    } catch (requestError) {
      if (requestError.response?.data?.message) {
        setError(requestError.response.data.message);
      } else if (requestError.request) {
        setError('Unable to reach the server. Please try again or contact your institution.');
      } else {
        setError(requestError.message || 'Google Sign-In failed. Please try again.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const proceedToGoogleRegistration = () => {
    if (!googleUnregistered) return;
    navigate('/student-registration-form', {
      state: { googleProfile: googleUnregistered },
    });
  };

  const busy = loading || googleLoading;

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

        {googleUnregistered && (
          <div className="auth-google-onboarding" role="status">
            <div>
              <strong>No student record found for {googleUnregistered.email}</strong>
              <p>Complete your student registration once with your verified Google email to activate portal access.</p>
            </div>
            <button type="button" className="auth-google-register-cta" onClick={proceedToGoogleRegistration}>
              <UserPlus size={15} /> Complete student registration <ArrowRight size={14} />
            </button>
          </div>
        )}

        <button type="submit" className="auth-submit-button" disabled={busy}>
          {loading ? <><span className="auth-button-spinner" /> Signing in…</> : <>Sign in <ArrowRight size={16} /></>}
        </button>
      </form>

      <div className="auth-divider" aria-hidden="true"><span>or</span></div>

      <GoogleSignInButton
        disabled={busy}
        onCredential={handleGoogleCredential}
        onError={(message) => {
          setGoogleUnregistered(null);
          setError(message);
        }}
      />

      {googleLoading && (
        <div className="auth-google-status" role="status">
          <span className="auth-button-spinner auth-button-spinner-dark" /> Verifying your Google account…
        </div>
      )}

      <div className="auth-register-prompt">
        New to your institution? <button type="button" onClick={() => navigate('/student-registration-form')}>Create a student account</button>
      </div>
      <div className="auth-security-note"><BookOpen size={16} /><span>Need access? Contact your institution administrator.</span></div>
    </AuthLayout>
  );
}

export default StudentLogin;
