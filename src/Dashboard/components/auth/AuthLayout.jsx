import { BookOpen, CheckCircle, Shield, Users } from 'react-feather';
import logo from '../../../assets/learnify-mark.svg';

const features = [
  { icon: Users, label: 'Academic operations' },
  { icon: BookOpen, label: 'Student lifecycle' },
  { icon: Shield, label: 'One secure workspace' },
];

export default function AuthLayout({ children, className = '' }) {
  return (
    <div className={`auth-screen ${className}`.trim()}>
      <aside className="auth-brand-rail">
        <div className="auth-brand-lockup">
          <span className="auth-brand-mark"><img src={logo} alt="" /></span>
          <span className="auth-brand-words">
            <strong>Learnify</strong>
            <small>INSTITUTION MANAGEMENT</small>
          </span>
        </div>

        <div className="auth-brand-message">
          <span className="auth-rail-eyebrow">A calmer way to manage your institution</span>
          <h1>Everything that keeps learning moving.</h1>
          <p>Bring academic operations, people and everyday administration into one considered workspace.</p>
          <div className="auth-feature-list">
            {features.map(({ icon: Icon, label }) => (
              <div className="auth-feature" key={label}>
                <span><Icon size={16} /></span>
                <span>{label}</span>
                <CheckCircle size={14} className="auth-feature-check" />
              </div>
            ))}
          </div>
        </div>

        <div className="auth-rail-footer">
          <span>LEARNIFY</span>
          <span>INSTITUTION SUITE <i /> {new Date().getFullYear()}</span>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-main-inner">{children}</div>
        <p className="auth-copyright">© {new Date().getFullYear()} Learnify. All rights reserved.</p>
      </main>
    </div>
  );
}
