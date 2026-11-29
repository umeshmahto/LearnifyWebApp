import { ArrowUpRight, BookOpen, Shield, Users } from 'react-feather';
import { useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout';

export default function LoginPanel() {
  const navigate = useNavigate();

  return (
    <AuthLayout className="auth-entry-screen">
      <div className="auth-heading-block">
        <span className="auth-kicker">WELCOME TO LEARNIFY</span>
        <h2>Sign in to your workspace</h2>
        <p>Choose the portal that matches how you use Learnify.</p>
      </div>

      <div className="auth-portal-list">
        <button type="button" className="auth-portal-card" onClick={() => navigate('/admin-login')}>
          <span className="auth-portal-icon admin"><Shield size={20} /></span>
          <span className="auth-portal-copy">
            <strong>Administrator</strong>
            <small>Manage courses, students, faculty and institution settings.</small>
          </span>
          <span className="auth-portal-arrow"><ArrowUpRight size={17} /></span>
        </button>
        <button type="button" className="auth-portal-card" onClick={() => navigate('/student-login')}>
          <span className="auth-portal-icon student"><BookOpen size={20} /></span>
          <span className="auth-portal-copy">
            <strong>Student</strong>
            <small>Access your learning account and academic information.</small>
          </span>
          <span className="auth-portal-arrow"><ArrowUpRight size={17} /></span>
        </button>
      </div>

      <div className="auth-entry-note">
        <Users size={16} />
        <span>One connected platform for your institution.</span>
      </div>
    </AuthLayout>
  );
}
