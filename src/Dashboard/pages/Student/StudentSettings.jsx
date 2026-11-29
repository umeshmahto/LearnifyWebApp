import { useAuth } from '../../../auth/AuthContext';
import { BookOpen, Mail, Shield, User } from 'react-feather';

export default function StudentSettings() {
  const { name, email, registrationNo } = useAuth();
  const initials = (name || 'Student').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return (
    <div className="dashboard-page student-module-page">
      <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> ACCOUNT PREFERENCES</div><h1>My account</h1><p>Review the account information associated with your student access.</p></div></div>
      <section className="surface-card student-profile-card">
        <div className="student-profile-top"><span className="student-profile-avatar">{initials}</span><div><span className="card-kicker">STUDENT ACCOUNT</span><h2>{name || 'Student account'}</h2><p>Your verified Learnify profile</p></div><span className="student-account-status"><i /> Active session</span></div>
        <div className="student-profile-fields">
          <div><span><User size={15} /> Full name</span><strong>{name || 'Not available in login token'}</strong></div>
          <div><span><Mail size={15} /> Email address</span><strong>{email || 'Not available in login token'}</strong></div>
          <div><span><BookOpen size={15} /> Registration number</span><strong>{registrationNo || 'Not included in current login token'}</strong></div>
        </div>
      </section>
      <div className="student-account-note"><Shield size={18} /><div><strong>Account security</strong><p>Password update and recovery actions will be available after the backend exposes the student password-management endpoints. Never share your temporary password with anyone.</p></div></div>
    </div>
  );
}
