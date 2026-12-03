import { CheckCircle2, DoorClosed, Footprints, Sparkles, User, X } from 'lucide-react';
import type { PublicPlayer } from '../types/auction';
import { formatPoints } from '../lib/rulebook';
import { CategoryBadge, StatusBadge } from './StatusBadge';

interface PlayerCardModalProps {
  player: PublicPlayer | null;
  onClose: () => void;
  title?: string;
}

export function PlayerCardModal({
  player,
  onClose,
  title = 'Official Season 2026 Player Pass',
}: PlayerCardModalProps) {
  if (!player) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-gradient-to-b from-[#171230] via-[#0D0C1D] to-[#090814] border-2 border-amber-400/55 shadow-goldGlow overflow-hidden animate-podium-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-gradient-to-r from-amber-500/25 via-rose-900/30 to-transparent border-b border-amber-500/25 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-bold uppercase tracking-wider text-amber-200">
              {title}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close player pass"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-24 h-24 overflow-hidden bg-[#090814] border-2 border-amber-400/70 flex-shrink-0 flex items-center justify-center ${
                player.crop_mode === 'square' ? 'rounded-2xl' : 'rounded-full'
              }`}
            >
              {player.photo_url ? (
                <img
                  src={player.photo_url}
                  alt={player.full_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-10 h-10 text-slate-500" />
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <StatusBadge status={player.status} />
              <h3 className="font-display text-2xl font-extrabold uppercase text-white truncate">
                {player.full_name}
              </h3>
              <CategoryBadge category={player.squad_category} position={player.pitch_position} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#090814] border border-slate-800 p-2.5">
              <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                <DoorClosed className="w-3 h-3 text-amber-400" />
                Building
              </div>
              <div className="mt-0.5 text-[11px] font-bold text-white leading-tight">
                {player.building_name}
              </div>
              <div className="font-mono text-[10px] text-amber-300">Room {player.room_number}</div>
            </div>
            <div className="rounded-xl bg-[#090814] border border-slate-800 p-2.5">
              <div className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
                <Footprints className="w-3 h-3 text-cyan-400" />
                Foot
              </div>
              <div className="mt-1 text-xs font-bold text-white">{player.preferred_foot}</div>
            </div>
            <div className="rounded-xl bg-[#090814] border border-slate-800 p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Base Price</div>
              <div className="mt-1 font-mono text-xs font-bold text-emerald-400">
                {formatPoints(player.base_price)}
              </div>
            </div>
          </div>

          {player.play_style && (
            <div className="rounded-xl bg-[#090814] border border-slate-800 px-3.5 py-2.5 text-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                Playing Style
              </span>
              <span className="text-xs font-semibold text-amber-200">{player.play_style}</span>
              {player.bio && <p className="text-[11px] text-slate-400 mt-1 italic">“{player.bio}”</p>}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] text-slate-400">
            <span className="flex items-center gap-1 text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              MLV PG • Season 2026
            </span>
            <span className="font-mono">7-a-Side Auction</span>
          </div>
        </div>
      </div>
    </div>
  );
}
