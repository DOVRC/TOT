import { NavLink, Outlet } from 'react-router-dom';
import {
  BookOpen,
  Compass,
  Cpu,
  Globe2,
  GraduationCap,
  LayoutDashboard,
  Settings,
  WandSparkles,
} from 'lucide-react';
import { StatusRail } from './StatusRail';

const nav = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/master-studio', label: 'Master Studio', icon: WandSparkles },
  { to: '/library', label: 'Skill Library', icon: BookOpen },
  { to: '/community', label: 'Community', icon: Globe2 },
  { to: '/apprentice', label: 'Apprentice Mode', icon: GraduationCap },
  { to: '/diagnostics', label: 'AI Diagnostics', icon: Cpu },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  return (
    <div className="app-shell">
      <aside className="panel border-y-0 border-l-0 px-6 py-8 flex flex-col gap-8">
        <div className="animate-fade-rise">
          <div className="flex items-center gap-3">
            <img src="/icons/tot-mark.svg" alt="" className="h-11 w-11 rounded-xl" />
            <div>
              <p className="font-display text-3xl leading-none tracking-wide">TOT</p>
              <p className="text-xs uppercase tracking-[0.18em] muted mt-1">
                Transfer of Techniques
              </p>
            </div>
          </div>
          <p className="aside-blurb mt-5 text-sm leading-relaxed muted">
            Don&apos;t just preserve knowledge. Preserve the ability to do.
          </p>
        </div>

        <nav className="flex flex-col gap-1" aria-label="Primary">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                [
                  'nav-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                  isActive ? 'nav-link-active' : 'nav-link-idle',
                ].join(' ')
              }
            >
              <Icon size={18} aria-hidden className="nav-link-icon" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="aside-foot mt-auto space-y-3">
          <div className="rounded-xl bg-[var(--surface)] px-3 py-3 text-xs muted">
            <div className="inline-flex items-center gap-2 text-[var(--obsidian)]">
              <Compass size={14} aria-hidden />
              <span className="font-medium">Hybrid by design</span>
            </div>
            <p className="mt-2 leading-relaxed">
              Local practice stays private. Cloud synthesis only after explicit approval.
            </p>
          </div>
          <StatusRail />
        </div>
      </aside>

      <main className="px-6 py-8 md:px-10">
        <Outlet />
      </main>
    </div>
  );
}
