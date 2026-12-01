/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from 'react';
import { authApi } from '../../../services/apiClient';

const GSI_SCRIPT_ID = 'google-identity-services-script';
const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.31h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.67Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}

function loadGoogleScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GSI_SCRIPT_ID);
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Unable to load Google Sign-In script.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => reject(new Error('Unable to load Google Sign-In script.'));
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({ onCredential, onError, disabled = false }) {
  const containerRef = useRef(null);
  const callbackRef = useRef(onCredential);
  const errorCallbackRef = useRef(onError);
  callbackRef.current = onCredential;
  errorCallbackRef.current = onError;

  const [clientId, setClientId] = useState(() => (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim());
  const [configResolved, setConfigResolved] = useState(() => Boolean((import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()));
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState('');

  useEffect(() => {
    if (clientId) {
      setConfigResolved(true);
      return;
    }
    let active = true;
    authApi.get('/google-config', { skipAuth: true })
      .then((response) => {
        if (!active) return;
        const remoteClientId = String(response.data?.clientId || '').trim();
        setClientId(remoteClientId);
        setConfigResolved(true);
      })
      .catch(() => {
        if (active) setConfigResolved(true);
      });
    return () => { active = false; };
  }, [clientId]);

  useEffect(() => {
    if (!clientId || disabled) {
      setSdkReady(false);
      return;
    }

    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response?.credential) {
              callbackRef.current?.(response.credential);
            } else {
              errorCallbackRef.current?.('Google did not return a sign-in credential. Please try again.');
            }
          },
          ux_mode: 'popup',
        });
        containerRef.current.innerHTML = '';
        const buttonWidth = Math.min(Math.max(containerRef.current.offsetWidth || 360, 260), 400);
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: buttonWidth,
        });
        setSdkError('');
        setSdkReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setSdkReady(false);
          setSdkError('Unable to load Google Sign-In. Check your internet connection.');
        }
      });

    return () => { cancelled = true; };
  }, [clientId, disabled]);

  const handleFallbackClick = () => {
    if (!configResolved) return;
    if (!clientId) {
      errorCallbackRef.current?.('Google Sign-In is not configured yet. Set GOOGLE_CLIENT_ID on the server or VITE_GOOGLE_CLIENT_ID in the frontend .env.');
    } else if (sdkError) {
      errorCallbackRef.current?.(sdkError);
    }
  };

  return (
    <div className="google-signin-box">
      {clientId && !disabled ? (
        <>
          <div
            ref={containerRef}
            className="google-gsi-slot"
            style={{ display: sdkReady ? 'flex' : 'none' }}
          />
          {!sdkReady && (
            <button
              type="button"
              className="google-fallback-button"
              onClick={handleFallbackClick}
              disabled={!sdkError}
            >
              <GoogleGlyph />
              <span>{sdkError ? 'Google Sign-In unavailable' : 'Loading Google Sign-In…'}</span>
            </button>
          )}
        </>
      ) : (
        <button
          type="button"
          className="google-fallback-button"
          onClick={handleFallbackClick}
          disabled={disabled || !configResolved}
        >
          <GoogleGlyph />
          <span>Continue with Google</span>
          {configResolved && !clientId && <small className="google-setup-pill">Setup needed</small>}
        </button>
      )}
    </div>
  );
}
