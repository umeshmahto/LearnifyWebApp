import { NavLink } from 'react-router-dom';
import {
  Activity, Award, BookOpen, Briefcase, Calendar, CreditCard, Grid,
  Layers, Settings, Shield, Users, X,
} from 'react-feather';
import logo from '../../assets/learnify-mark.svg';
import { useAuth } from '../../auth/AuthContext';

const adminSections = [
  {
    title: 'Workspace',
    items: [{ label: 'Overview', path: '/', icon: Grid }],
  },
  {
    title: 'Academic management',
    items: [
      { label: 'Courses', path: '/courses', icon: BookOpen },
      { label: 'Batches', path: '/batches', icon: Layers },
      { label: 'Students', path: '/students', icon: Users },
      { label: 'Enrollments', path: '/enrollments', icon: Layers },
      { label: 'Attendance', path: '/attendance', icon: Calendar },
      { label: 'Fees & payments', path: '/fees', icon: CreditCard },
      { label: 'Instructors', path: '/instructors', icon: Users },
      { label: 'Certifications', path: '/certification', icon: Shield },
    ],
  },
  {
    title: 'Administration',
    items: [{ label: 'System settings', path: '/settings', icon: Settings }],
  },
];

const studentSections = [
  { title: 'Workspace', items: [{ label: 'Overview', path: '/', icon: Grid }] },
  { title: 'Learning', items: [
    { label: 'My learning', path: '/my-learning', icon: BookOpen },
    { label: 'Explore courses', path: '/courses', icon: Briefcase },
    { label: 'Attendance', path: '/attendance', icon: Calendar },
    { label: 'Fees & payments', path: '/fees', icon: CreditCard },
    { label: 'Certifications', path: '/certification', icon: Award },
  ] },
  { title: 'Account', items: [{ label: 'My account', path: '/settings', icon: Settings }] },
];

export default function Sidebar({ mobileOpen = false, onClose = () => {} }) {
  const { role, name, email } = useAuth();
  const isAdmin = role === 'ROLE_ADMIN';
  const sections = isAdmin ? adminSections : studentSections;
  const initials = (name || 'U').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  return (
    <>
      <div className={`sidebar-backdrop ${mobileOpen ? 'visible' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`app-sidebar ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-symbol"><img src={logo} alt="Learnify" /></div>
          <div className="brand-copy">
            <span className="brand-name">Learnify</span>
            <span className="brand-caption">INSTITUTION SUITE</span>
          </div>
          <button className="sidebar-close" type="button" onClick={onClose} aria-label="Close navigation"><X size={19} /></button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-avatar"><Briefcase size={17} /></div>
          <div className="workspace-copy"><strong>{isAdmin ? 'My Institution' : 'Student workspace'}</strong><span>{isAdmin ? 'Primary workspace' : 'Personal learning space'}</span></div>
          <Activity className="workspace-status" size={15} />
        </div>

        <nav className="sidebar-nav">
          {sections.map((section) => (
            <div className="nav-section" key={section.title}>
              <p className="nav-section-title">{section.title}</p>
              {section.items.map(({ label, path, icon: Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={path === '/'}
                  onClick={onClose}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                  {path === '/settings' && <span className="nav-link-dot" />}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon"><Shield size={17} /></div>
            <div><strong>Workspace secure</strong><span>Session protected</span></div>
          </div>
          <div className="sidebar-user">
            <div className="user-avatar">{initials || 'U'}</div>
            <div className="user-meta"><strong>{name || 'Workspace user'}</strong><span>{email || role || 'Signed in'}</span></div>
            <span className="online-indicator" title="Signed in" />
          </div>
          <div className="sidebar-version">LEARNIFY <span>•</span> v1.0.0</div>
        </div>
      </aside>
    </>
  );
}
