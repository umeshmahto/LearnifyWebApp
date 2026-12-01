import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Mail, Shield, X } from 'react-feather';

const OTP_LENGTH = 6;
const emptyDigits = () => Array.from({ length: OTP_LENGTH }, () => '');

export default function OTPModal({ isOpen, onClose, otp, setOtp, handleVerifyOtp, loading = false, email = '' }) {
  const inputRefs = useRef([]);
  const [digits, setDigits] = useState(emptyDigits);

  useEffect(() => {
    if (!isOpen) return undefined;

    setDigits((otp || '').slice(0, OTP_LENGTH).split('').concat(emptyDigits()).slice(0, OTP_LENGTH));
    const frame = window.requestAnimationFrame(() => inputRefs.current[0]?.focus());
    return () => window.cancelAnimationFrame(frame);
    // The code is reset by the parent when the dialog is opened again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const updateDigits = (nextDigits) => {
    setDigits(nextDigits);
    setOtp(nextDigits.join(''));
  };

  const distributeDigits = (startIndex, rawValue) => {
    const incoming = String(rawValue || '').replace(/\D/g, '').slice(0, OTP_LENGTH - startIndex);
    if (!incoming) return;

    const next = [...digits];
    incoming.split('').forEach((digit, offset) => {
      const targetIndex = startIndex + offset;
      if (targetIndex < OTP_LENGTH) next[targetIndex] = digit;
    });
    updateDigits(next);

    const nextFocus = Math.min(startIndex + incoming.length, OTP_LENGTH - 1);
    inputRefs.current[nextFocus]?.focus();
  };

  const handleInputChange = (index, event) => {
    const rawValue = event.target.value;
    const incoming = rawValue.replace(/\D/g, '');

    if (!incoming) {
      const next = [...digits];
      next[index] = '';
      updateDigits(next);
      return;
    }

    // Handles browser/email OTP autofill as well as pasted multi-digit values.
    if (incoming.length > 1) {
      distributeDigits(index, incoming);
      return;
    }

    const next = [...digits];
    next[index] = incoming.slice(-1);
    updateDigits(next);
    if (index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = '';
      updateDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    const next = emptyDigits();
    pasted.split('').forEach((digit, index) => { next[index] = digit; });
    updateDigits(next);
    inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const isComplete = digits.every(Boolean);

  return (
    <div className="registration-otp-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !loading) onClose();
    }}>
      <section className="registration-otp-dialog" role="dialog" aria-modal="true" aria-labelledby="registration-otp-title">
        <button className="registration-otp-close" type="button" onClick={onClose} disabled={loading} aria-label="Close verification dialog">
          <X size={17} />
        </button>
        <span className="registration-otp-icon"><Mail size={21} /></span>
        <span className="auth-kicker">EMAIL VERIFICATION</span>
        <h2 id="registration-otp-title">Check your inbox.</h2>
        <p>We sent a verification code to <strong>{email}</strong>. Enter it below to complete your registration.</p>

        <form onSubmit={handleVerifyOtp}>
          <label id="registration-otp-label">6-digit verification code</label>
          <div className="registration-otp-cells" role="group" aria-labelledby="registration-otp-label" onPaste={handlePaste}>
            {digits.map((digit, index) => (
              <input
                // eslint-disable-next-line react/no-array-index-key
                key={index}
                ref={(element) => { inputRefs.current[index] = element; }}
                className={`registration-otp-cell${digit ? ' is-filled' : ''}`}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={OTP_LENGTH}
                pattern="[0-9]*"
                aria-label={`Verification digit ${index + 1}`}
                value={digit}
                onChange={(event) => handleInputChange(index, event)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onFocus={(event) => event.target.select()}
                disabled={loading}
                required
              />
            ))}
          </div>
          <div className="registration-otp-note"><Shield size={13} /> Your code is used only to verify this registration.</div>
          <button className="registration-submit-button registration-otp-submit" type="submit" disabled={loading || !isComplete}>
            {loading ? <><span className="auth-button-spinner" /> Verifying…</> : <>Verify and complete <ArrowRight size={15} /></>}
          </button>
        </form>
      </section>
    </div>
  );
}
