import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, CheckCircle, Cloud, Database, Globe, BookOpen, Lock, RefreshCw, Save, Server, Shield, Sliders, Users, Zap } from 'react-feather';
import { toast, ToastContainer } from 'react-toastify';
import { useAuth } from '../../auth/AuthContext';
import { api, applyApiConfig, checkApiConnection } from '../../services/apiClient';
import { environmentConfig, getRuntimeConfig, resetRuntimeConfig } from '../../config/runtimeConfig';
import 'react-toastify/dist/ReactToastify.css';

const fieldDefinitions = [
  { key: 'apiBaseUrl', label: 'Backend base URL', placeholder: 'http://localhost:8080', hint: 'Root URL for your Spring Boot backend. Do not include a trailing slash.' },
  { key: 'authServicePath', label: 'Authentication service path', placeholder: '/authservice/api', hint: 'Used by authentication and student sign-in API calls.' },
  { key: 'masterServicePath', label: 'Master data service path', placeholder: '/masterservice/api', hint: 'Used by courses, cities and other master data APIs.' },
  { key: 'studentServicePath', label: 'Student service path', placeholder: '/studentservice/api', hint: 'Used by public student registration endpoints.' },
  { key: 'healthCheckPath', label: 'Health-check endpoint', placeholder: '/actuator/health', hint: 'Path used by the Test connection action. Enable this endpoint in Spring Boot or enter your own health URL path.' },
];

export default function Settings() {
  const { login } = useAuth();
  const [config, setConfig] = useState(() => getRuntimeConfig());
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [connection, setConnection] = useState({ status: 'idle', message: 'Connection has not been tested in this session.' });
  const [activeTab, setActiveTab] = useState('api');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => { setConfig(getRuntimeConfig()); }, []);

  const isUsingOverrides = useMemo(() => JSON.stringify(config) !== JSON.stringify(environmentConfig), [config]);

  const updateField = (key, value) => {
    setConfig((current) => ({ ...current, [key]: key === 'timeoutMs' ? Number(value) : value }));
    setSaved(false);
    setConnection({ status: 'idle', message: 'Configuration changed. Test the connection after saving.' });
  };

  const validateConfig = () => {
    let parsedUrl;
    try { parsedUrl = new URL(config.apiBaseUrl); } catch { throw new Error('Enter a valid absolute backend URL, for example http://localhost:8080.'); }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('The backend URL must use HTTP or HTTPS.');
    if (!Number.isFinite(Number(config.timeoutMs)) || Number(config.timeoutMs) < 1000 || Number(config.timeoutMs) > 120000) throw new Error('Request timeout must be between 1,000 and 120,000 milliseconds.');
  };

  const handleSave = () => {
    try {
      validateConfig();
      const next = applyApiConfig(config, true);
      setConfig(next);
      setSaved(true);
      setConnection({ status: 'idle', message: 'Configuration saved in this browser. Test the connection to verify the backend.' });
    } catch (error) {
      setSaved(false);
      setConnection({ status: 'error', message: error.message || 'Unable to save configuration.' });
    }
  };

  const handleReset = () => {
    const defaults = resetRuntimeConfig();
    applyApiConfig(defaults, false);
    setConfig(defaults);
    setSaved(true);
    setConnection({ status: 'idle', message: 'Runtime overrides cleared. Environment defaults are now active.' });
  };

  const handleTestConnection = async () => {
    try { validateConfig(); } catch (error) { setConnection({ status: 'error', message: error.message }); return; }
    setTesting(true);
    setConnection({ status: 'testing', message: 'Checking the configured health endpoint…' });
    try {
      const response = await checkApiConnection(config);
      setConnection({ status: 'success', message: `Backend responded successfully (HTTP ${response.status}).` });
    } catch (error) {
      const status = error.response?.status;
      const message = status
        ? `The server responded with HTTP ${status}. Check the health endpoint and backend permissions.`
        : 'Could not reach the backend. Check the URL, server status, network and CORS configuration.';
      setConnection({ status: 'error', message });
    } finally {
      setTesting(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordError('');
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setChangingPassword(true);
    try {
      const response = await api.post('/api/user/change-password', { currentPassword, newPassword });
      if (response.data?.token) login(response.data.token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(response.data?.message || 'Administrator password updated.');
    } catch (requestError) {
      setPasswordError(requestError.response?.data?.message || 'Unable to update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="dashboard-page settings-page">
      <ToastContainer position="top-right" autoClose={2800} />
      <div className="page-heading">
        <div><div className="eyebrow"><span className="eyebrow-dot" /> PLATFORM CONTROL</div><h1>System settings</h1><p>Manage the institution workspace and its connection to your backend services.</p></div>
        <span className="environment-chip"><span /> {import.meta.env.MODE.toUpperCase()} ENVIRONMENT</span>
      </div>

      <div className="settings-layout">
        <aside className="settings-nav surface-card">
          <div className="settings-nav-label">CONFIGURATION</div>
          <button className={activeTab === 'api' ? 'selected' : ''} type="button" onClick={() => setActiveTab('api')}><Server size={17} /> API & services</button>
          <button className={activeTab === 'security' ? 'selected' : ''} type="button" onClick={() => setActiveTab('security')}><Shield size={17} /> Security</button>
          <button className={activeTab === 'about' ? 'selected' : ''} type="button" onClick={() => setActiveTab('about')}><Sliders size={17} /> Application</button>
          <div className="settings-nav-note"><Cloud size={16} /><span>Configuration overrides are stored in this browser. Use environment variables for deployment-wide defaults.</span></div>
        </aside>

        <section className="settings-main">
          {activeTab === 'api' && (
            <>
              <article className="surface-card settings-card">
                <div className="settings-card-heading"><div className="settings-card-icon"><Globe size={19} /></div><div><h2>Backend connection</h2><p>Point Learnify to your Spring Boot environment.</p></div><span className="config-state">{isUsingOverrides ? 'RUNTIME OVERRIDE' : 'ENV DEFAULTS'}</span></div>
                <div className="settings-form-grid">
                  {fieldDefinitions.map((field) => (
                    <label className={`settings-field ${field.key === 'apiBaseUrl' ? 'full-width' : ''}`} key={field.key}>
                      <span>{field.label}</span>
                      <input value={config[field.key] || ''} onChange={(event) => updateField(field.key, event.target.value)} placeholder={field.placeholder} spellCheck="false" />
                      <small>{field.hint}</small>
                    </label>
                  ))}
                  <label className="settings-field">
                    <span>Request timeout (milliseconds)</span>
                    <input type="number" min="1000" max="120000" step="1000" value={config.timeoutMs} onChange={(event) => updateField('timeoutMs', event.target.value)} />
                    <small>Maximum wait time before an API request is treated as timed out.</small>
                  </label>
                </div>
                <div className="settings-actions"><button className="button-secondary" type="button" onClick={handleReset}><RefreshCw size={16} /> Reset to environment</button><div><button className="button-secondary test-button" type="button" onClick={handleTestConnection} disabled={testing}><Zap size={16} /> {testing ? 'Testing…' : 'Test connection'}</button><button className="button-primary" type="button" onClick={handleSave}><Save size={16} /> Save configuration</button></div></div>
                {connection.status !== 'idle' && <div className={`connection-alert ${connection.status}`}><span>{connection.status === 'success' ? <CheckCircle size={18} /> : connection.status === 'error' ? <AlertCircle size={18} /> : <RefreshCw className="spin" size={18} />}</span><div><strong>{connection.status === 'success' ? 'Connection successful' : connection.status === 'error' ? 'Connection check failed' : connection.status === 'testing' ? 'Testing backend' : 'Configuration updated'}</strong><p>{connection.message}</p></div></div>}
                {saved && <div className="saved-inline"><CheckCircle size={15} /> Configuration saved and applied to API clients.</div>}
              </article>

              <article className="surface-card service-map-card">
                <div className="card-heading"><div><span className="card-kicker">SERVICE ROUTING</span><h2>Configured service clients</h2><p>Frontend modules use these shared API clients.</p></div></div>
                <div className="service-list">
                  <div className="service-row"><span className="service-icon blue"><Shield size={17} /></span><div><strong>Core API</strong><small>Token validation, logout and root endpoints</small></div><code>{config.apiBaseUrl || 'Not configured'}</code></div>
                  <div className="service-row"><span className="service-icon violet"><Users size={17} /></span><div><strong>Authentication</strong><small>Sign-in and identity endpoints</small></div><code>{config.authServicePath}</code></div>
                  <div className="service-row"><span className="service-icon green"><Database size={17} /></span><div><strong>Master data</strong><small>Courses and lookup data</small></div><code>{config.masterServicePath}</code></div>
                  <div className="service-row"><span className="service-icon amber"><BookOpen size={17} /></span><div><strong>Student services</strong><small>Registration and student workflows</small></div><code>{config.studentServicePath}</code></div>
                </div>
              </article>
            </>
          )}

          {activeTab === 'security' && (
            <>
              <article className="surface-card settings-card informational-settings">
                <div className="settings-card-heading"><div className="settings-card-icon"><Shield size={19} /></div><div><h2>Security baseline</h2><p>Current frontend authentication behaviour and recommended backend controls.</p></div></div>
                <div className="security-check-list">
                  <div><CheckCircle size={17} /><span><strong>JWT bearer authentication</strong><small>Stored token is attached to protected API requests by a shared Axios interceptor.</small></span></div>
                  <div><CheckCircle size={17} /><span><strong>Role-based route guards</strong><small>Admin-only screens are protected in the frontend and enforced in Spring Security.</small></span></div>
                  <div><AlertCircle size={17} /><span><strong>Token storage</strong><small>The current app uses browser localStorage. For higher security, consider a backend-managed HttpOnly, Secure, SameSite cookie session.</small></span></div>
                  <div><AlertCircle size={17} /><span><strong>Transport security</strong><small>Use HTTPS in production and configure an explicit CORS allowlist in Spring Boot.</small></span></div>
                </div>
              </article>

              <article className="surface-card settings-card" style={{ marginTop: '18px' }}>
                <div className="settings-card-heading"><div className="settings-card-icon"><Lock size={19} /></div><div><h2>Change administrator password</h2><p>Rotate your administrator password and refresh your current session token.</p></div></div>
                <form onSubmit={handlePasswordSubmit} className="course-form-grid">
                  <label className="form-field full-width">
                    <span>Current password</span>
                    <input required type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Enter current password" />
                  </label>
                  <label className="form-field">
                    <span>New password <small>Min 8 characters</small></span>
                    <input required type="password" minLength={8} maxLength={72} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter new password" />
                  </label>
                  <label className="form-field">
                    <span>Confirm new password</span>
                    <input required type="password" minLength={8} maxLength={72} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat new password" />
                  </label>
                  {passwordError && <div className="form-error full-width">{passwordError}</div>}
                  <div className="form-actions full-width">
                    <button className="button-primary" type="submit" disabled={changingPassword}>
                      {changingPassword ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {changingPassword ? 'Updating…' : 'Update password'}
                    </button>
                  </div>
                </form>
              </article>
            </>
          )}

          {activeTab === 'about' && (
            <article className="surface-card settings-card informational-settings">
              <div className="settings-card-heading"><div className="settings-card-icon"><Sliders size={19} /></div><div><h2>Application information</h2><p>Build and runtime configuration used by this frontend.</p></div></div>
              <div className="app-info-grid"><div><span>Application</span><strong>Learnify Institution Suite</strong></div><div><span>Version</span><strong>1.0.0</strong></div><div><span>Build mode</span><strong>{import.meta.env.MODE}</strong></div><div><span>Frontend</span><strong>React + Vite</strong></div><div><span>API client</span><strong>Axios · shared clients</strong></div><div><span>Backend</span><strong>Spring Boot</strong></div></div>
              <div className="settings-tip"><AlertCircle size={17} /><p>Environment variables are read when Vite builds or starts the app. Browser overrides are local to this browser and take precedence until reset.</p></div>
            </article>
          )}
        </section>
      </div>
    </div>
  );
}

