import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import { api } from '../services/apiClient';
import AuthTransitionLoader from './AuthTransitionLoader';

const AuthContext = createContext(null);

function normalizeRole(value) {
  const candidates = Array.isArray(value) ? value : [value];
  const role = candidates.map((item) => (typeof item === 'string' ? item : item?.authority || item?.role || '')).find((item) => typeof item === 'string' && item.trim());
  if (!role) return '';
  const normalized = role.trim().toUpperCase();
  return normalized.startsWith('ROLE_') ? normalized : `ROLE_${normalized}`;
}

function readIdentity(token) {
  const payload = jwtDecode(token);
  const registrationNo = payload.registrationNo || payload.registrationNumber || payload.regNo || payload.registration_no || '';
  const detectedRole = normalizeRole(payload.role || payload.roles || payload.authorities || payload.authority);
  const role = detectedRole === 'ROLE_USER' && registrationNo ? 'ROLE_STUDENT' : detectedRole;
  return {
    role,
    name: payload.name || payload.fullName || payload.fullname || payload.full_name || payload.sub || 'User',
    email: payload.email || payload.mail || '',
    registrationNo,
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [registrationNo, setRegistrationNo] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [authTransition, setAuthTransition] = useState({ active: false, mode: 'bootstrap' });

  const clearSession = useCallback(() => {
    localStorage.removeItem('token');
    setToken('');
    setRole('');
    setName('');
    setEmail('');
    setRegistrationNo('');
  }, []);

  const applyToken = useCallback((nextToken) => {
    const identity = readIdentity(nextToken);
    localStorage.setItem('token', nextToken);
    setToken(nextToken);
    setRole(identity.role);
    setName(identity.name);
    setEmail(identity.email);
    setRegistrationNo(identity.registrationNo);
    return identity;
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => clearSession();
    const handleAuthTransition = (event) => {
      const detail = event.detail || {};
      setAuthTransition({ active: Boolean(detail.active), mode: detail.mode || 'login' });
    };
    window.addEventListener('learnify:session-expired', handleSessionExpired);
    window.addEventListener('learnify:auth-transition', handleAuthTransition);
    return () => {
      window.removeEventListener('learnify:session-expired', handleSessionExpired);
      window.removeEventListener('learnify:auth-transition', handleAuthTransition);
    };
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const validateSession = async () => {
      const savedToken = localStorage.getItem('token');
      if (!savedToken) {
        if (active) setAuthReady(true);
        return;
      }

      try {
        const identity = readIdentity(savedToken);
        const response = await api.get('/api/check-validity', {
          headers: { Authorization: `Bearer ${savedToken}` },
        });
        if (!active || localStorage.getItem('token') !== savedToken) return;
        const valid = response.data === true || response.data === 'true' || response.data?.valid === true || response.data?.data === true;
        if (!valid) {
          clearSession();
        } else if (active) {
          setToken(savedToken);
          setRole(identity.role);
          setName(identity.name);
          setEmail(identity.email);
          setRegistrationNo(identity.registrationNo);
        }
      } catch (error) {
        if (!active || localStorage.getItem('token') !== savedToken) return;
        // A backend outage should not silently destroy a stored session. The user
        // can retry after the API configuration is corrected in Settings.
        if (error.response?.status === 401 || error.response?.status === 403) {
          clearSession();
        } else {
          try {
            const identity = readIdentity(savedToken);
            if (active) {
              setToken(savedToken);
              setRole(identity.role);
              setName(identity.name);
              setEmail(identity.email);
              setRegistrationNo(identity.registrationNo);
            }
          } catch {
            clearSession();
          }
        }
      } finally {
        if (active) setAuthReady(true);
      }
    };

    validateSession();
    return () => { active = false; };
  }, [clearSession]);

  const login = useCallback((nextToken) => applyToken(nextToken), [applyToken]);

  const logout = useCallback(async () => {
    const currentToken = localStorage.getItem('token');
    try {
      if (currentToken) {
        await api.post('/api/log-out', {}, {
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      }
    } catch (error) {
      // Always clear the local session, even if the remote logout endpoint is down.
      console.warn('Remote logout was unavailable; local session cleared.', error);
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(() => ({
    isAuthenticated: Boolean(token),
    authReady,
    token,
    role,
    name,
    email,
    registrationNo,
    login,
    logout,
  }), [authReady, email, login, logout, name, registrationNo, role, token]);

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthTransitionLoader active={!authReady || authTransition.active} mode={!authReady ? 'bootstrap' : authTransition.mode} />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
