import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, LogOut, X } from 'react-feather';

export default function ConfirmationModal({ isOpen, onCancel, onConfirm, isLoading = false }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  return createPortal(
    <div className="logout-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !isLoading && onCancel()}>
      <section className="logout-dialog" role="dialog" aria-modal="true" aria-labelledby="logout-dialog-title" aria-describedby="logout-dialog-copy">
        <button type="button" className="logout-dialog-close" onClick={onCancel} disabled={isLoading} aria-label="Close dialog"><X size={17} /></button>
        <div className="logout-dialog-icon"><AlertTriangle size={22} /></div>
        <span className="logout-dialog-kicker">END YOUR SESSION</span>
        <h2 id="logout-dialog-title">Sign out of Learnify?</h2>
        <p id="logout-dialog-copy">You’ll be returned to the sign-in screen. Any unsaved changes on this page may be lost.</p>
        <div className="logout-dialog-actions">
          <button type="button" className="logout-cancel-button" onClick={onCancel} disabled={isLoading} ref={cancelRef}>Stay signed in</button>
          <button type="button" className="logout-confirm-button" onClick={onConfirm} disabled={isLoading}>
            {isLoading ? <span className="auth-button-spinner" /> : <LogOut size={15} />}
            {isLoading ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
