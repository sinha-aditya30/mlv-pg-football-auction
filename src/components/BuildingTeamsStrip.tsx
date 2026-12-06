import { CheckCircle2 } from 'lucide-react';
import { getEffectiveMinBasePrice, getTeamQuotaSummary } from '../lib/rulebook';
import type { Player, Team } from '../types/auction';
import { BuildingCrest } from './BuildingCrest';

interface BuildingTeamsStripProps {
  teams: Team[];
  players: Player[];
  activePlayerId: string | null;
  highestBidderId: string | null;
}

export function BuildingTeamsStrip({
  teams,
  players,
  activePlayerId,
  highestBidderId,
}: BuildingTeamsStripProps) {
  const availableCount = players.filter(
    (p) => p.status === 'approved' || p.status === 'unsold'
  ).length;
  const minBasePrice = getEffectiveMinBasePrice(players, activePlayerId);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      {teams.map((team) => {
        const summary = getTeamQuotaSummary(team, players, availableCount, minBasePrice);
        const isLeading = highestBidderId === team.id;

        return (
          <div
            key={team.id}
            className={`rounded-xl bg-[#0D0C1D]/95 border px-3.5 py-3 transition-all flex items-center gap-3 ${
              isLeading
                ? 'border-cyan-400 shadow-tealGlow bg-[#111936]'
                : summary.isComplete
                  ? 'border-emerald-500/50'
                  : 'border-amber-500/30 hover:border-amber-400/55'
            }`}
          >
            <BuildingCrest
              crestKey={team.crest_key}
              teamName={team.name}
              color={team.color}
              size={46}
            />

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <h3 className="font-display text-base font-bold text-white truncate">
                  {team.name}
                </h3>
                {summary.isComplete ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                ) : null}
              </div>

              <div className="font-mono text-[11px] text-slate-300">
                <span className="text-amber-300 font-bold">
                  {team.remaining_purse.toLocaleString()}
                </span>{' '}
                • {summary.totalCount}/{team.squad_size} • Max{' '}
                <span className="text-cyan-300">{summary.maxAllowedBid.toLocaleString()}</span>
              </div>

              <div className="text-[10px] font-mono text-slate-400">
                {summary.isComplete
                  ? `Squad Full (${team.squad_size}/${team.squad_size})`
                  : `${summary.remainingSlots} slot${summary.remainingSlots === 1 ? '' : 's'} open`}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
