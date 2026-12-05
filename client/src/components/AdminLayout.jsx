import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { FileText, Flag, LayoutDashboard, LogOut, Menu, Users, House } from 'lucide-react';
import { adminApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Avatar, Button } from './ui';
import BackButton from './BackButton';
import Logo from './Logo';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/posts', label: 'Posts', icon: FileText },
  { to: '/admin/reports', label: 'Reports', icon: Flag, badge: true },
];

// Admin shell (FR-09): ink sidebar on desktop, slide-over menu on mobile/tablet.
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isDashboard = pathname.replace(/\/$/, '') === '/admin';
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState(null);

  const refreshStats = useCallback(() => { adminApi.stats().then((d) => setStats(d.stats)).catch(() => {}); }, []);
  useEffect(() => { refreshStats(); }, [refreshStats]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="min-h-dvh">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-ink-900 p-4 text-white transition-transform duration-200 lg:w-60 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 px-1 py-2"><Logo light /></div>
        <nav aria-label="Admin" className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-control px-3 font-medium ${isActive ? 'bg-ink-700 text-white' : 'text-sage-100 hover:bg-ink-700'}`}>
              <Icon size={20} aria-hidden="true" />{label}
              {badge && stats?.openReports > 0 && <span className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold">{stats.openReports}</span>}
            </NavLink>
          ))}
          <Link to="/" className="mt-2 flex min-h-11 items-center gap-3 rounded-control px-3 font-medium text-sage-100 hover:bg-ink-700"><House size={20} aria-hidden="true" />Back to Swish</Link>
        </nav>
        <div className="mt-auto flex items-center gap-2 border-t border-ink-700 pt-3">
          <Avatar user={user} size="sm" />
          <div className="min-w-0"><p className="truncate text-[14px] font-medium">{user.name}</p><p className="text-[12px] text-sage-100">Administrator</p></div>
        </div>
      </aside>
      {open && <button type="button" aria-label="Close menu" tabIndex={-1} className="fixed inset-0 z-30 bg-ink-900/45 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-surface px-4 pt-[env(safe-area-inset-top)] md:px-6">
          <div className="flex h-14 w-full items-center gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="flex h-11 w-11 items-center justify-center rounded-control hover:bg-canvas lg:hidden"><Menu size={22} aria-hidden="true" /></button>
            {!isDashboard && <BackButton fallback="/admin" compact />}
            <p className="min-w-0 flex-1 truncate text-[18px] font-medium">Admin Dashboard</p>
            <Button variant="secondary" onClick={() => { logout(); navigate('/login'); }}><LogOut size={18} aria-hidden="true" />Log out</Button>
          </div>
        </header>
        <main className="p-4 pb-10 md:p-6 lg:p-8"><Outlet context={{ stats, refreshStats }} /></main>
      </div>
    </div>
  );
}
