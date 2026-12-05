import { Compass, Heart, ShieldCheck, Users } from 'lucide-react';
import Logo from './Logo';
import campusPattern from '../assets/campus-pattern.svg';

const POINTS = [
  { icon: ShieldCheck, text: 'Campus only' },
  { icon: Heart, text: 'Share moments' },
  { icon: Users, text: 'Build your network' },
];

// Shared by Login and Register. Desktop: brand panel + form. Mobile/tablet: compact brand header + form card.
export default function AuthLayout({ children }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink-900 text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img src={campusPattern} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-ink-900/60" />
        <div className="relative"><Logo light /></div>
        <div className="relative">
          <h1 className="text-[30px] font-bold leading-[38px]">Your Campus. Your Community.</h1>
          <p className="mt-2 text-[16px] text-sage-100">Connect · Share · Belong</p>
          <ul className="mt-8 space-y-3">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3"><Icon size={20} className="text-sage-100" aria-hidden="true" />{text}</li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-[13px] text-sage-100"><Compass size={16} aria-hidden="true" />Private to verified students and faculty</p>
      </aside>

      <div className="flex min-h-dvh flex-col bg-canvas lg:min-h-0 lg:bg-surface">
        <header className="bg-ink-900 px-4 py-6 text-white lg:hidden">
          <Logo light />
          <p className="mt-2 text-[15px] text-sage-100">Your Campus. Your Community.</p>
        </header>
        <main className="flex flex-1 items-start justify-center p-4 sm:p-6 lg:items-center">
          <div className="w-full max-w-[380px] rounded-card border border-line bg-surface p-5 shadow-card lg:border-0 lg:p-0 lg:shadow-none">{children}</div>
        </main>
      </div>
    </div>
  );
}
