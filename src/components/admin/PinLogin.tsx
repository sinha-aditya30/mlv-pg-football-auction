import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';

interface PinLoginProps {
  onSuccess: () => void;
}

export const ADMIN_SESSION_KEY = 'mlv_pg_auction_admin_authed';

export function getExpectedAdminPin(): string {
  return (import.meta.env.VITE_ADMIN_PIN as string | undefined)?.trim() || 'Admin@2026';
}

export function PinLogin({ onSuccess }: PinLoginProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() === getExpectedAdminPin()) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      setError(null);
      onSuccess();
    } else {
      setError('Invalid Admin Password. Check VITE_ADMIN_PIN and try again.');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 rounded-2xl bg-[#0D0C1D] border border-amber-500/45 shadow-goldGlow overflow-hidden">
      <div className="px-6 py-5 bg-gradient-to-r from-amber-500/20 via-rose-900/20 to-transparent border-b border-amber-500/25 flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-white">
            Organizer &amp; Auctioneer Gate
          </h2>
          <p className="text-xs text-slate-400">Protected Season 2026 Control Console</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Admin Password
          </label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              autoFocus
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Admin Password"
              className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#090814] border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-display font-extrabold text-sm uppercase tracking-wider shadow-goldGlow transition-all"
        >
          Unlock Auction Console
        </button>
      </form>
    </div>
  );
}
