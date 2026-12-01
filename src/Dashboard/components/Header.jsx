import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, Menu, Search, Settings, LogOut } from 'react-feather';
import { useAuth } from '../../auth/AuthContext';
import ConfirmationModal from './auth/ConfirmationModal';

const pageNames = {
  '/': 'Overview',
  '/courses': 'Courses',
  '/batches': 'Batches',
  '/enrollments': 'Enrollments',
  '/fees': 'Fees & payments',
  '/students': 'Students',
  '/instructors': 'Instructors',
  '/certification': 'Certifications',
  '/my-learning': 'My learning',
  '/attendance': 'Attendance',
  '/settings': 'Settings',
};

export default function Header({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { name, role, logout } = useAuth();
  const isAdmin = role === 'ROLE_ADMIN';
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const pageTitle = pageNames[location.pathname] || (location.pathname.startsWith('/students') ? 'Students' : 'Workspace');
  const initials = (name || 'U').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchText.trim().toLowerCase();
    const destinations = [
      { terms: ['course', 'courses', 'catalogue', 'catalog'], path: '/courses' },
      { terms: ['learning', 'enrolled', 'my courses'], path: '/my-learning' },
      { terms: ['attendance', 'classes'], path: '/attendance' },
      ...(isAdmin ? [
        { terms: ['student', 'students'], path: '/students' },
        { terms: ['instructor', 'faculty'], path: '/instructors' },
      ] : []),
      { terms: ['certification', 'certificate'], path: '/certification' },
      { terms: ['setting', 'configuration', 'api'], path: '/settings' },
      { terms: ['overview', 'dashboard', 'home'], path: '/' },
    ];
    const match = destinations.find((item) => item.terms.some((term) => term.includes(query) || query.includes(term)));
    if (match) navigate(match.path);
    setSearchText('');
  };

  const openLogoutConfirmation = () => {
    setMenuOpen(false);
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = async () => {
    setLogoutBusy(true);
    try {
      await logout();
      setLogoutConfirmOpen(false);
      navigate('/login-panel', { replace: true });
    } finally {
      setLogoutBusy(false);
    }
  };

  return (
    <header className="app-header">
      <div className="header-left">
        <button className="mobile-menu-button" type="button" onClick={onMenuClick} aria-label="Open navigation"><Menu size={20} /></button>
        <div className="header-breadcrumb">
          <span>Workspace</span><ChevronRight size={14} /><strong>{pageTitle}</strong>
        </div>
      </div>

      <div className="header-actions">
        <form className="header-search" onSubmit={handleSearch} role="search">
          <Search size={16} />
          <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Find a section…" aria-label="Find a section" />
          <kbd>↵</kbd>
        </form>
        <div className="profile-menu-wrap">
          <button className={`profile-trigger ${menuOpen ? 'open' : ''}`} type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen}>
            <span className="profile-avatar">{initials || 'U'}</span>
            <span className="profile-label"><strong>{name || 'Account'}</strong><small>{isAdmin ? 'Administrator' : 'Student'}</small></span>
            <ChevronDown size={15} />
          </button>
          {menuOpen && (
            <>
              <button className="menu-dismiss" type="button" aria-label="Close account menu" onClick={() => setMenuOpen(false)} />
              <div className="profile-dropdown">
                <div className="dropdown-user"><div className="profile-avatar">{initials || 'U'}</div><div><strong>{name || 'Account'}</strong><span>{role || 'User'}</span></div></div>
                <Link to="/settings" onClick={() => setMenuOpen(false)}><Settings size={16} /> {isAdmin ? 'System settings' : 'My account'}</Link>
                <button type="button" onClick={openLogoutConfirmation}><LogOut size={16} /> Sign out</button>
              </div>
            </>
          )}
        </div>
      </div>
      <ConfirmationModal isOpen={logoutConfirmOpen} onCancel={() => setLogoutConfirmOpen(false)} onConfirm={confirmLogout} isLoading={logoutBusy} />
    </header>
  );
}
