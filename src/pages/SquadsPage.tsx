import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DoorClosed,
  Download,
  Footprints,
  Search,
  User,
  Wallet,
} from 'lucide-react';
import { BuildingCrest } from '../components/BuildingCrest';
import { PlayerCardModal } from '../components/PlayerCardModal';
import { CategoryBadge, StatusBadge } from '../components/StatusBadge';
import { exportPlayersToCsv } from '../lib/csv';
import {
  formatPoints,
  getEffectiveMinBasePrice,
  getTeamQuotaSummary,
} from '../lib/rulebook';
import type { AuctionState, Player, PublicPlayer, Team } from '../types/auction';

type PoolFilter = 'All' | 'Goalkeepers' | 'Outfield' | 'Defender' | 'Midfielder' | 'Forward';

interface SquadsPageProps {
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
}

const FILTERS: PoolFilter[] = [
  'All',
  'Goalkeepers',
  'Outfield',
  'Defender',
  'Midfielder',
  'Forward',
];

export function SquadsPage({ players, teams, auctionState }: SquadsPageProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PoolFilter>('All');
  const [selectedPlayer, setSelectedPlayer] = useState<PublicPlayer | null>(null);

  const availableCount = players.filter(
    (p) => p.status === 'approved' || p.status === 'unsold'
  ).length;
  const minBasePrice = getEffectiveMinBasePrice(players, auctionState.active_player_id);
  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const filteredPool = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players.filter((p) => {
      if (filter === 'Goalkeepers' && p.squad_category !== 'Goalkeeper') return false;
      if (filter === 'Outfield' && p.squad_category !== 'Outfield') return false;
      if (
        (filter === 'Defender' || filter === 'Midfielder' || filter === 'Forward') &&
        p.pitch_position !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.building_name.toLowerCase().includes(q) ||
        p.room_number.toLowerCase().includes(q) ||
        p.play_style.toLowerCase().includes(q) ||
        p.pitch_position.toLowerCase().includes(q)
      );
    });
  }, [players, filter, search]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-amber-300">
            BUILDING SQUADS, ANALYTICS &amp; PLAYER POOL
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Mandatory Season 2026 Quota: 10 Players per Building (2 Goalkeepers + 8 Outfield) • 10,000-Pt Purse
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportPlayersToCsv(players, teams, { includePhone: false })}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D0C1D] hover:bg-[#171530] border border-amber-500/40 text-xs font-bold text-amber-200 self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-amber-400" />
          Export Public Roster CSV
        </button>
      </div>

      {/* 5 Building Squad Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {teams.map((team) => {
          const summary = getTeamQuotaSummary(team, players, availableCount, minBasePrice);
          const pursePct = Math.max(
            0,
            Math.min(100, (team.remaining_purse / Math.max(1, team.initial_purse)) * 100)
          );

          return (
            <div
              key={team.id}
              className={`rounded-2xl bg-[#0D0C1D] border p-5 space-y-4 ${
                summary.isComplete
                  ? 'border-emerald-500/55 shadow-[0_0_24px_rgba(16,185,129,0.2)]'
                  : summary.needsMandatoryAttention
                    ? 'border-amber-500/60'
                    : 'border-amber-500/30'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <BuildingCrest crestKey={team.crest_key} color={team.color} size={42} />
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-extrabold uppercase text-white truncate">
                      {team.name}
                    </h3>
                    <p className="text-xs text-slate-400 truncate">
                      Captain: {team.captain || 'TBA'}
                    </p>
                  </div>
                </div>

                {summary.isComplete ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Compliant 10/10
                  </span>
                ) : summary.needsMandatoryAttention ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Quota Watch
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-300">
                    Max Bid {summary.maxAllowedBid.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Purse Progress */}
              <div className="rounded-xl bg-[#090814] border border-slate-800 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-slate-400">
                    <Wallet className="w-3.5 h-3.5 text-amber-400" />
                    Remaining Purse
                  </span>
                  <span className="font-mono font-bold text-sm text-amber-300">
                    {formatPoints(team.remaining_purse)}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pursePct}%`, backgroundColor: team.color }}
                  />
                </div>
              </div>

              {/* Quotas */}
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div
                  className={`rounded-lg py-1.5 border ${
                    summary.remainingGK === 0
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-[#090814] border-slate-800 text-amber-300'
                  }`}
                >
                  <div className="text-[10px] text-slate-400 font-sans">GK</div>
                  <strong>
                    {summary.gkCount}/{team.required_gk}
                  </strong>
                </div>
                <div
                  className={`rounded-lg py-1.5 border ${
                    summary.remainingOutfield === 0
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-[#090814] border-slate-800 text-cyan-300'
                  }`}
                >
                  <div className="text-[10px] text-slate-400 font-sans">Outfield</div>
                  <strong>
                    {summary.outfieldCount}/{team.required_outfield}
                  </strong>
                </div>
                <div
                  className={`rounded-lg py-1.5 border ${
                    summary.isComplete
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-[#090814] border-slate-800 text-white'
                  }`}
                >
                  <div className="text-[10px] text-slate-400 font-sans">Total</div>
                  <strong>
                    {summary.totalCount}/{team.squad_size}
                  </strong>
                </div>
              </div>

              {/* Roster List */}
              <div className="space-y-1.5">
                <div className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Signed Roster</span>
                  <span>
                    Needs {summary.remainingGK} GK • {summary.remainingOutfield} Outfield
                  </span>
                </div>
                {summary.squadPlayers.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">No players acquired yet.</p>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                    {summary.squadPlayers.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#090814] border border-slate-800 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              p.squad_category === 'Goalkeeper'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-cyan-500/20 text-cyan-300'
                            }`}
                          >
                            {p.squad_category === 'Goalkeeper'
                              ? 'GK'
                              : p.pitch_position.slice(0, 3).toUpperCase()}
                          </span>
                          <span className="text-slate-200 truncate">{p.full_name}</span>
                        </div>
                        <span className="font-mono text-emerald-400 flex-shrink-0">
                          {(p.sold_price ?? 0).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Searchable Public Player Pool */}
      <section className="space-y-4 pt-2">
        <div className="rounded-2xl bg-[#0D0C1D] border border-slate-800 p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Registered Player Pool ({players.length})
            </h3>
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, building, room, position..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#090814] border border-slate-700 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  filter === f
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-[#090814] text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPool.map((player) => {
            const soldTeam = player.team_id ? teamMap.get(player.team_id) : null;
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => setSelectedPlayer(player)}
                className="text-left rounded-2xl bg-[#0D0C1D] hover:bg-[#131129] border border-slate-800 hover:border-amber-500/45 p-4 space-y-3 transition-all"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-16 h-16 bg-[#090814] border border-amber-500/45 overflow-hidden flex items-center justify-center flex-shrink-0 ${
                      player.crop_mode === 'square' ? 'rounded-xl' : 'rounded-full'
                    }`}
                  >
                    {player.photo_url ? (
                      <img
                        src={player.photo_url}
                        alt={player.full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-7 h-7 text-slate-500" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-lg font-bold uppercase text-white truncate">
                        {player.full_name}
                      </h4>
                      <StatusBadge status={player.status} />
                    </div>
                    <CategoryBadge
                      category={player.squad_category}
                      position={player.pitch_position}
                    />
                  </div>
                </div>

                {player.play_style && (
                  <p className="text-xs text-slate-300 truncate">{player.play_style}</p>
                )}

                <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-400">
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <DoorClosed className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      {player.building_name} • {player.room_number}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Footprints className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                      {player.preferred_foot}
                    </span>
                  </div>

                  {player.status === 'sold' && player.sold_price ? (
                    <span className="font-mono font-bold text-emerald-400">
                      {formatPoints(player.sold_price)}
                      {soldTeam ? ` • ${soldTeam.name}` : ''}
                    </span>
                  ) : (
                    <span className="font-mono font-bold text-amber-300">
                      Base {formatPoints(player.base_price)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <PlayerCardModal
        player={selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        title="Season 2026 Player Pass"
      />
    </div>
  );
}
