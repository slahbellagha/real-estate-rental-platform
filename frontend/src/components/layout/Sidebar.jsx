import { NavLink } from 'react-router-dom';
import {
  Building2,
  CalendarCheck,
  CreditCard,
  Heart,
  House,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLE_LABELS } from '../../constants.js';

const SIGNED_IN = ['client', 'owner', 'admin'];

const NAV_ITEMS = [
  { to: '/', label: 'Explore', icon: House, end: true },
  { to: '/reservations', label: 'Reservations', icon: CalendarCheck, roles: SIGNED_IN },
  { to: '/payments', label: 'Payments', icon: CreditCard, roles: SIGNED_IN },
  { to: '/owner', label: 'My Listings', icon: LayoutDashboard, roles: ['owner'] },
  { to: '/admin', label: 'Administration', icon: ShieldCheck, roles: ['admin'] },
];

const UPCOMING_ITEMS = [
  { label: 'Favorites', icon: Heart },
  { label: 'Messages', icon: MessageSquare },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const items = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(user?.role));

  return (
    <aside className={`sidebar${open ? ' sidebar--open' : ''}`} aria-label="Main navigation">
      <div className="sidebar__brand">
        <span className="sidebar__logo">
          <Building2 size={20} />
        </span>
        <span className="sidebar__name">
          Ben Younes
          <small>Immobilier</small>
        </span>
        <button type="button" className="icon-btn sidebar__close" onClick={onClose} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>

      {user && <span className="sidebar__role">{ROLE_LABELS[user.role]} space</span>}

      <nav className="sidebar__nav">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="nav-link" onClick={onClose}>
            <Icon size={18} />
            {label}
          </NavLink>
        ))}

        <p className="sidebar__section-label">Coming soon</p>
        {UPCOMING_ITEMS.map(({ label, icon: Icon }) => (
          <span key={label} className="nav-link nav-link--disabled" aria-disabled="true">
            <Icon size={18} />
            {label}
            <span className="nav-link__badge">Soon</span>
          </span>
        ))}
      </nav>

      <p className="sidebar__footer">© {new Date().getFullYear()} Ben Younes Immobilier</p>
    </aside>
  );
}
