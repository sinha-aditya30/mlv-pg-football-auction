import { BookOpen, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { OFFICIAL_RULES_LIST, TOURNAMENT_RULES } from '../lib/rulebook';

interface RulebookModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulebookModal({ open, onClose }: RulebookModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rulebook-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#0D0C1D] border border-amber-500/40 shadow-goldGlow"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#0D0C1D]/95 backdrop-blur border-b border-amber-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 id="rulebook-title" className="font-display text-xl font-bold uppercase tracking-wide text-white">
                Official Season 2026 Rulebook
              </h2>
              <p className="text-xs text-slate-400">
                MLV PG Football Auction • {TOURNAMENT_RULES.FORMAT_LABEL} •{' '}
                {TOURNAMENT_RULES.TEAMS_COUNT} Participating Buildings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close rulebook"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-[#090814] border border-amber-500/25 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Teams</div>
              <div className="font-display text-xl font-bold text-white">
                {TOURNAMENT_RULES.TEAMS_COUNT} Buildings
              </div>
              <div className="text-[11px] text-amber-300">{TOURNAMENT_RULES.FORMAT_LABEL}</div>
            </div>
            <div className="rounded-xl bg-[#090814] border border-amber-500/25 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Purse</div>
              <div className="font-display text-xl font-bold text-emerald-400">
                {TOURNAMENT_RULES.INITIAL_PURSE.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-400">Points / team</div>
            </div>
            <div className="rounded-xl bg-[#090814] border border-amber-500/25 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Squad Mandate</div>
              <div className="font-display text-xl font-bold text-white">
                {TOURNAMENT_RULES.SQUAD_SIZE} Players
              </div>
              <div className="text-[11px] text-cyan-300">
                {TOURNAMENT_RULES.REQUIRED_GK} GK + {TOURNAMENT_RULES.REQUIRED_OUTFIELD} Outfield
              </div>
            </div>
            <div className="rounded-xl bg-[#090814] border border-amber-500/25 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Bid Step</div>
              <div className="font-display text-xl font-bold text-amber-400">
                +{TOURNAMENT_RULES.BID_INCREMENT} PTS
              </div>
              <div className="text-[11px] text-rose-300">100-pt Base • Fixed Step</div>
            </div>
          </div>

          <div className="space-y-2.5">
            {OFFICIAL_RULES_LIST.map((rule) => (
              <div
                key={rule.number}
                className="rounded-xl bg-[#090814] border border-slate-800 p-4 flex gap-3.5"
              >
                <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {rule.number}
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white">{rule.title}</h3>
                  <p className="text-xs font-medium text-cyan-300">{rule.summary}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{rule.details}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 flex items-start gap-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span>
              Quota guardrails (2 GK + 8 Outfield), 100-pt/slot purse reserves, and strict +100
              increments are enforced across every bid action.
            </span>
          </div>

          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-start gap-2.5 text-xs text-rose-200">
            <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>
              Rule 5: Once confirmed on a building, bids cannot be withdrawn. Auctioneer override is
              strictly limited to accidental entry correction.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
