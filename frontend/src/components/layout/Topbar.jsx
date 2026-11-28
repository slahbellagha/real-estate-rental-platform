import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import ThemeToggle from '../ThemeToggle.jsx';

const PAGE_TITLES = [
  ['/property/', 'Property details'],
  ['/reservations', 'Reservations'],
  ['/payments', 'Payments'],
  ['/owner', 'My Listings'],
  ['/admin', 'Administration'],
];

const getPageTitle = (pathname) =>
  PAGE_TITLES.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? 'Explore';

const getInitials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button type="button" className="icon-btn topbar__menu" onClick={onMenuClick} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <span className="topbar__title">{getPageTitle(pathname)}</span>
      </div>

      <div className="topbar__right">
        <ThemeToggle />

        {user ? (
          <div className="topbar__user">
            <div className="topbar__identity">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            <span className="avatar" aria-hidden="true">{getInitials(user.name)}</span>
            <button type="button" className="btn btn--outline btn--sm" onClick={handleLogout}>
              <LogOut size={16} />
              <span className="hide-sm">Sign out</span>
            </button>
          </div>
        ) : (
          <Link to="/login" className="btn btn--primary btn--sm">
            <LogIn size={16} />
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}

