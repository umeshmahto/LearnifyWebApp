import { createPortal } from 'react-dom';

const transitionCopy = {
  bootstrap: {
    title: 'Preparing your workspace',
    description: 'Checking your secure session and getting Learnify ready.',
  },
  login: {
    title: 'Signing you in',
    description: 'Verifying your credentials and preparing your learning workspace.',
  },
  logout: {
    title: 'Signing you out',
    description: 'Closing your secure session and returning you to sign in.',
  },
};

export default function AuthTransitionLoader({ active, mode = 'bootstrap' }) {
  if (!active || typeof document === 'undefined') return null;

  const copy = transitionCopy[mode] || transitionCopy.login;

  return createPortal(
    <div className="auth-transition-overlay" role="status" aria-live="polite" aria-busy="true">
      <div className="auth-transition-card">
        <div className="auth-transition-brand">
          <span className="auth-transition-mark-wrap">
            <span className="auth-transition-orbit" />
            <img src="/learnify-mark.svg" alt="" />
          </span>
          <span className="auth-transition-brand-copy">
            <strong>Learnify</strong>
            <small>INSTITUTION SUITE</small>
          </span>
        </div>

        <div className="auth-transition-spinner" aria-hidden="true">
          <span className="auth-transition-spinner-core" />
        </div>

        <div className="auth-transition-message">
          <strong>{copy.title}</strong>
          <span>{copy.description}</span>
        </div>

        <div className="auth-transition-progress" aria-hidden="true"><span /></div>
        <small className="auth-transition-footnote">Please keep this window open</small>
      </div>
    </div>,
    document.body,
  );
}
