import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import ChatAssistant from '../ChatAssistant.jsx';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  // Start each page at the top and close the mobile menu after navigating.
  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [pathname]);

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}

      <div className="main">
        <Topbar onMenuClick={() => setMenuOpen(true)} />
        <main className="page">
          <Outlet />
        </main>
      </div>

      <ChatAssistant />
    </div>
  );
}
