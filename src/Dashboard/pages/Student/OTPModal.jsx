import { ArrowRight, Mail, Shield, X } from 'react-feather';

export default function OTPModal({ isOpen, onClose, otp, setOtp, handleVerifyOtp, loading = false, email = '' }) {
  if (!isOpen) return null;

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
          <label htmlFor="registration-otp">Verification code</label>
          <input
            id="registration-otp"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            pattern="[0-9]{4,8}"
            placeholder="Enter your code"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 8))}
            required
            autoFocus
          />
          <div className="registration-otp-note"><Shield size={13} /> Your code is used only to verify this registration.</div>
          <button className="registration-submit-button registration-otp-submit" type="submit" disabled={loading}>
            {loading ? <><span className="auth-button-spinner" /> Verifying…</> : <>Verify and complete <ArrowRight size={15} /></>}
          </button>
        </form>
      </section>
    </div>
  );
}
