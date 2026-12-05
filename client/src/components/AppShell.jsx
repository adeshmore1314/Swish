import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Bell, Compass, House, LogOut, Plus, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotificationProvider, useNotifications } from '../context/NotificationContext';
import { Avatar } from './ui';
import Logo from './Logo';

const linkBase = 'flex min-h-11 items-center gap-3 rounded-control px-3 font-medium transition-colors';
const sideLink = ({ isActive }) => `${linkBase} justify-center lg:justify-start ${isActive ? 'bg-sage-50 text-sage-600' : 'text-ink-700 hover:bg-canvas'}`;

function CountBadge({ count, className = '' }) {
  if (!count) return null;
  return <span aria-label={`${count} unread`} className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-sand-500 px-1 text-[11px] font-bold leading-none text-ink-900 ${className}`}>{count > 99 ? '99+' : count}</span>;
}

function Shell() {
  const { user, logout } = useAuth();
  const { unread } = useNotifications();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const profilePath = `/profile/${user._id}`;

  const items = [
    { to: '/', label: 'Home', icon: House, end: true },
    { to: '/explore', label: 'Explore', icon: Compass },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
    { to: profilePath, label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-dvh">
      {/* Tablet rail (72px) and desktop sidebar (240px) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col border-r border-line bg-surface p-3 md:flex lg:w-60 lg:p-4">
        <Link to="/" className="mb-6 flex justify-center px-1 py-2 lg:justify-start" aria-label="Swish home">
          <span className="lg:hidden"><Logo size={36} /></span>
          <span className="hidden lg:inline"><Logo /></span>
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {items.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={label} to={to} end={end} className={sideLink} aria-label={label}>
              <span className="relative"><Icon size={22} aria-hidden="true" /><span className="absolute -right-2 -top-2 lg:hidden"><CountBadge count={badge} /></span></span>
              <span className="hidden lg:inline">{label}</span>
              <span className="ml-auto hidden lg:inline-flex"><CountBadge count={badge} /></span>
            </NavLink>
          ))}
          {user.role === 'admin' && (
            <NavLink to="/admin" className={sideLink} aria-label="Admin dashboard"><ShieldCheck size={22} aria-hidden="true" /><span className="hidden lg:inline">Admin</span></NavLink>
          )}
          <Link to="/create" aria-label="Create post" className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-sage-600 px-3 font-medium text-white hover:bg-sage-700">
            <Plus size={22} aria-hidden="true" /><span className="hidden lg:inline">Create post</span>
          </Link>
        </nav>
        <div className="mt-auto flex items-center gap-2 border-t border-line pt-3">
          <Link to={profilePath} className="flex min-w-0 flex-1 items-center gap-2 rounded-control p-1 hover:bg-canvas" aria-label="Your profile">
            <Avatar user={user} size="sm" />
            <span className="hidden min-w-0 lg:block"><span className="block truncate text-[14px] font-medium">{user.name}</span><span className="block text-[12px] capitalize text-ink-500">{user.role}</span></span>
          </Link>
          <button type="button" onClick={() => { logout(); navigate('/login'); }} aria-label="Log out" className="hidden h-11 w-11 items-center justify-center rounded-control text-ink-500 hover:bg-canvas lg:flex">
            <LogOut size={20} aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface px-4 pt-[env(safe-area-inset-top)] md:hidden">
        <div className="flex h-14 w-full items-center justify-between">
          <Link to="/" aria-label="Swish home"><Logo /></Link>
          <div className="relative flex items-center gap-1">
            <Link to="/notifications" aria-label="Notifications" className="relative flex h-11 w-11 items-center justify-center rounded-control text-ink-700">
              <Bell size={24} aria-hidden="true" /><CountBadge count={unread} className="absolute right-0.5 top-0.5" />
            </Link>
            <button type="button" onClick={() => setMenu((m) => !m)} aria-label="Account menu" aria-expanded={menu} className="flex h-11 w-11 items-center justify-center"><Avatar user={user} size="sm" /></button>
            {menu && (
              <>
                <button type="button" aria-label="Close menu" tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setMenu(false)} />
                <div className="absolute right-0 top-12 z-20 w-44 rounded-control border border-line bg-surface py-1 shadow-modal">
                  {user.role === 'admin' && <Link to="/admin" className="flex min-h-11 items-center gap-2 px-3 hover:bg-canvas"><ShieldCheck size={18} aria-hidden="true" />Admin</Link>}
                  <button type="button" onClick={() => { logout(); navigate('/login'); }} className="flex min-h-11 w-full items-center gap-2 px-3 text-left hover:bg-canvas"><LogOut size={18} aria-hidden="true" />Log out</button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 md:pb-10 md:pl-[calc(72px+1.5rem)] md:pr-6 lg:pl-[calc(15rem+2rem)] lg:pr-8">
        <div className="mx-auto w-full max-w-[1000px]"><Outlet /></div>
      </main>

      {/* Mobile bottom nav */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="mx-auto flex h-16 max-w-md items-center justify-around">
          <BottomLink to="/" label="Home" icon={House} end />
          <BottomLink to="/explore" label="Explore" icon={Compass} />
          <li><Link to="/create" aria-label="Create post" className="flex h-12 w-12 items-center justify-center rounded-full bg-sage-600 text-white hover:bg-sage-700"><Plus size={24} aria-hidden="true" /></Link></li>
          <BottomLink to="/notifications" label="Alerts" icon={Bell} badge={unread} />
          <BottomLink to={profilePath} label="Profile" icon={User} />
        </ul>
      </nav>
    </div>
  );
}

function BottomLink({ to, label, icon: Icon, end, badge }) {
  return (
    <li>
      <NavLink to={to} end={end} aria-label={label} className={({ isActive }) => `relative flex min-h-11 min-w-12 flex-col items-center justify-center text-[11px] font-medium ${isActive ? 'text-sage-600' : 'text-ink-500'}`}>
        <span className="relative"><Icon size={24} aria-hidden="true" /><CountBadge count={badge} className="absolute -right-2 -top-1.5" /></span>
        {label}
      </NavLink>
    </li>
  );
}

export default function AppShell() {
  return <NotificationProvider><Shell /></NotificationProvider>;
}
