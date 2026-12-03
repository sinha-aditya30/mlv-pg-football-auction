import { BookOpen, Cloud, Database, ShieldCheck } from 'lucide-react';
import type { RealtimeStatus } from '../services/dataProvider';
import type { DataProviderMode } from '../types/auction';
import { TournamentCrest } from './BuildingCrest';

export type AppRoute =
  | '/'
  | '/register'
  | '/squads'
  | '/projector'
  | '/bid'
  | `/bid/${string}`
  | '/admin';

interface NavbarProps {
  currentPath: string;
  mode: DataProviderMode;
  realtimeStatus: RealtimeStatus;
  hasActiveLot: boolean;
  onNavigate: (path: AppRoute) => void;
  onOpenRulebook: () => void;
}

export function Navbar({
  currentPath,
  mode,
  realtimeStatus,
  hasActiveLot,
  onNavigate,
  onOpenRulebook,
}: NavbarProps) {
  const navItems: { path: AppRoute; label: string }[] = [
    { path: '/', label: 'Live Stage' },
    { path: '/bid', label: 'Team Bid' },
    { path: '/register', label: 'Register' },
    { path: '/squads', label: 'Squads' },
    { path: '/projector', label: 'Projector' },
  ];

  const isRouteActive = (p: AppRoute) =>
    p === '/' ? currentPath === '/' : currentPath.startsWith(p);

  return (
    <header className="sticky top-0 z-40 border-b border-amber-500/20 bg-[#090814]/95 backdrop-blur-md">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left Emblem & Title */}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex items-center gap-3 text-left group"
        >
          <TournamentCrest size={42} />
          <div>
            <h1 className="font-display text-lg sm:text-2xl font-extrabold uppercase tracking-wider text-white leading-none group-hover:text-amber-200 transition-colors">
              MLV TOURNAMENT FOOTBALL AUCTION
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-[11px] sm:text-xs text-slate-300 font-medium">
                MLV PG Service &amp; Mess • Season 2026 (7-a-Side)
              </span>
              {mode === 'supabase' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/40 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <Cloud className="w-3 h-3" />
                  Supabase Cloud Mode •{' '}
                  {realtimeStatus === 'live'
                    ? 'Live'
                    : realtimeStatus === 'connecting'
                      ? 'Connecting'
                      : 'Offline'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/40 text-[10px] font-bold uppercase tracking-wider text-rose-200">
                  <Database className="w-3 h-3" />
                  Local / Mock Preview Mode
                </span>
              )}
            </div>
          </div>
        </button>

        {/* Right Nav + Rulebook + Admin + Round Pill */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = isRouteActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className={`px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-colors relative ${
                    active
                      ? 'text-white font-semibold'
                      : 'text-slate-400 hover:text-amber-200'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-2.5 right-2.5 -bottom-0.5 h-0.5 bg-amber-400 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onOpenRulebook}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#121026] hover:bg-[#1c1938] border border-amber-500/35 text-xs font-semibold text-amber-200 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>Rulebook</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              currentPath.startsWith('/admin')
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-[#121026] hover:bg-[#1c1938] text-slate-200 border-slate-700'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-display font-bold uppercase tracking-wider shadow-crimsonGlow ${
              hasActiveLot
                ? 'bg-gradient-to-r from-emerald-800 to-emerald-700 border-emerald-400/60 text-emerald-100'
                : 'bg-gradient-to-r from-[#881337] to-[#991B1B] border-rose-400/50 text-rose-100'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                hasActiveLot ? 'bg-emerald-300 animate-ping' : 'bg-amber-300 animate-pulse'
              }`}
            />
            <span>{hasActiveLot ? 'LIVE BIDDING' : 'ROUND 1 READY'}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
