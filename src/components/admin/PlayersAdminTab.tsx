import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Lock,
  Phone,
  RotateCcw,
  Search,
  Trash2,
  Unlock,
  User,
  XCircle,
} from 'lucide-react';
import { exportPlayersToCsv } from '../../lib/csv';
import { TOURNAMENT_RULES, formatPoints } from '../../lib/rulebook';
import { auctionService } from '../../services/auctionService';
import type {
  AuctionState,
  DataProviderMode,
  Player,
  PlayerStatus,
  RetentionRole,
  Team,
} from '../../types/auction';
import { CategoryBadge, StatusBadge } from '../StatusBadge';

interface PlayersAdminTabProps {
  mode: DataProviderMode;
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
  onRefresh: () => Promise<void>;
}

export function PlayersAdminTab({
  mode,
  players,
  teams,
  auctionState,
  onRefresh,
}: PlayersAdminTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PlayerStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [togglingReg, setTogglingReg] = useState(false);
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.building_name.toLowerCase().includes(q) ||
        p.room_number.toLowerCase().includes(q) ||
        (p.phone ?? '').toLowerCase().includes(q) ||
        p.pitch_position.toLowerCase().includes(q)
      );
    });
  }, [players, search, statusFilter]);

  const handleToggleRegistration = async () => {
    setTogglingReg(true);
    setFeedback(null);
    try {
      await auctionService.toggleRegistration(!auctionState.registration_open);
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to toggle registration.');
    } finally {
      setTogglingReg(false);
    }
  };

  const handleStatusChange = async (player: Player, status: PlayerStatus) => {
    setBusyId(player.id);
    setFeedback(null);
    try {
      const patch: Partial<Player> = { status };
      if (status !== 'sold') {
        patch.team_id = null;
        patch.sold_price = null;
        patch.is_retained = false;
        patch.retention_role = null;
      }
      await auctionService.updatePlayer(player.id, patch);
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRetainPlayer = async (player: Player, role: RetentionRole) => {
    const matchedTeam =
      teams.find((t) => t.name.trim().toLowerCase() === player.building_name.trim().toLowerCase()) ??
      teams[0];
    if (!matchedTeam) {
      setFeedback('Seed the 5 building teams before retaining players.');
      return;
    }

    setBusyId(player.id);
    setFeedback(null);
    try {
      await auctionService.updatePlayer(player.id, {
        status: 'sold',
        team_id: matchedTeam.id,
        sold_price: 0,
        is_retained: true,
        retention_role: role,
      });
      await onRefresh();
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? `${err.message} (Run supabase/retention_migration.sql if DB columns are not added yet.)`
          : 'Failed to retain player.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveBasePrice = async (player: Player) => {
    const raw = priceEdits[player.id] ?? String(player.base_price);
    const parsed = Math.round(Number(raw));
    if (!Number.isFinite(parsed) || parsed < TOURNAMENT_RULES.MIN_BASE_PRICE) {
      setFeedback(`Base price must be at least ${TOURNAMENT_RULES.MIN_BASE_PRICE} PTS.`);
      return;
    }

    setBusyId(player.id);
    setFeedback(null);
    try {
      await auctionService.updatePlayer(player.id, { base_price: parsed });
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update base price.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (player: Player) => {
    if (player.status === 'sold') {
      setFeedback('Cannot delete a SOLD player directly.');
      return;
    }
    if (auctionState.active_player_id === player.id) {
      setFeedback('Cannot delete the player currently staged on the podium.');
      return;
    }
    if (!window.confirm(`Delete ${player.full_name} (${player.building_name}, Room ${player.room_number})?`)) {
      return;
    }

    setBusyId(player.id);
    setFeedback(null);
    try {
      await auctionService.deletePlayer(player.id);
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to delete player.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearLocalDemo = async () => {
    if (!auctionService.clearLocalDemoData) return;
    if (
      !window.confirm(
        'Clear all local mock players and reset team purses/auction state so nothing mock carries over?'
      )
    ) {
      return;
    }
    await auctionService.clearLocalDemoData();
    await onRefresh();
  };

  const handleResetDemo = async () => {
    if (!auctionService.resetDemoData) return;
    if (!window.confirm('Reset local demo data back to the 5 buildings and 15 seeded players?')) {
      return;
    }
    await auctionService.resetDemoData();
    await onRefresh();
  };

  const counts = useMemo(
    () => ({
      all: players.length,
      pending: players.filter((p) => p.status === 'pending').length,
      approved: players.filter((p) => p.status === 'approved').length,
      sold: players.filter((p) => p.status === 'sold').length,
      unsold: players.filter((p) => p.status === 'unsold').length,
    }),
    [players]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0D0C1D] border border-amber-500/30 p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={togglingReg}
            onClick={handleToggleRegistration}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
              auctionState.registration_open
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                : 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/25'
            }`}
          >
            {auctionState.registration_open ? (
              <>
                <Unlock className="w-4 h-4" />
                Registration Open (Click to Close)
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                Registration Closed (Click to Open)
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => exportPlayersToCsv(players, teams, { includePhone: true })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export Admin CSV (with Phones)
          </button>

          {mode === 'local' && auctionService.clearLocalDemoData && (
            <button
              type="button"
              onClick={handleClearLocalDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-300" />
              Clear Local Demo Data
            </button>
          )}

          {mode === 'local' && auctionService.resetDemoData && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#090814] hover:bg-slate-800 border border-slate-700 text-slate-300"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              Reset Demo Seed
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(
            [
              ['all', `All (${counts.all})`],
              ['pending', `Pending (${counts.pending})`],
              ['approved', `Verified (${counts.approved})`],
              ['sold', `Sold (${counts.sold})`],
              ['unsold', `Unsold (${counts.unsold})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                statusFilter === key
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-[#090814] text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-xs text-rose-200">
          {feedback}
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search registrations by name, building, room, phone, or position..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D0C1D] border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
        />
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#0D0C1D] border border-slate-800 p-8 text-center text-sm text-slate-400">
            No players found for this filter.
          </div>
        ) : (
          filtered.map((player) => {
            const isBusy = busyId === player.id;
            const currentInput = priceEdits[player.id] ?? String(player.base_price);
            const dirtyPrice = Number(currentInput) !== player.base_price;
            const team = player.team_id ? teamMap.get(player.team_id) : null;

            return (
              <div
                key={player.id}
                className="rounded-2xl bg-[#0D0C1D] border border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-14 h-14 bg-[#090814] border border-amber-500/40 overflow-hidden flex items-center justify-center flex-shrink-0 ${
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
                      <User className="w-6 h-6 text-slate-500" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-lg font-bold uppercase text-white">
                        {player.full_name}
                      </h3>
                      <StatusBadge
                        status={player.status}
                        isRetained={player.is_retained}
                        retentionRole={player.retention_role}
                      />
                      <CategoryBadge
                        category={player.squad_category}
                        position={player.pitch_position}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>
                        {player.building_name} • Room {player.room_number}
                      </span>
                      <span>{player.preferred_foot}</span>
                      {player.phone && (
                        <span className="inline-flex items-center gap-1 text-cyan-300 font-mono">
                          <Phone className="w-3 h-3" />
                          {player.phone}
                        </span>
                      )}
                      {team && (
                        <span className="text-emerald-400 font-semibold">
                          {player.is_retained
                            ? `Retained${player.retention_role ? ` (${player.retention_role})` : ''} • ${team.name}`
                            : `Sold to ${team.name} (${formatPoints(player.sold_price)})`}
                        </span>
                      )}
                    </div>
                    {player.play_style && (
                      <p className="text-xs text-slate-300">{player.play_style}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 bg-[#090814] border border-slate-800 rounded-xl px-2.5 py-1.5">
                    <span className="text-[11px] text-slate-400">Base:</span>
                    <input
                      type="number"
                      min={TOURNAMENT_RULES.MIN_BASE_PRICE}
                      step={100}
                      value={currentInput}
                      onChange={(e) =>
                        setPriceEdits((prev) => ({ ...prev, [player.id]: e.target.value }))
                      }
                      className="w-20 bg-transparent font-mono text-xs font-bold text-white focus:outline-none"
                    />
                    {dirtyPrice && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSaveBasePrice(player)}
                        className="px-2 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 text-[11px] font-bold"
                      >
                        Save
                      </button>
                    )}
                  </div>

                  {player.status !== 'approved' && player.status !== 'sold' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(player, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  )}

                  {player.status === 'pending' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(player, 'unsold')}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  )}

                  {player.status !== 'sold' ? (
                    <select
                      value=""
                      disabled={isBusy || teams.length === 0}
                      onChange={(e) => {
                        const val = e.target.value as RetentionRole | '';
                        if (val) void handleRetainPlayer(player, val);
                      }}
                      className="rounded-xl bg-[#090814] border border-amber-500/35 px-2.5 py-2 text-xs font-semibold text-amber-200 focus:outline-none"
                    >
                      <option value="">Retain as...</option>
                      <option value="Captain">Retain as Captain</option>
                      <option value="Owner">Retain as Owner</option>
                    </select>
                  ) : player.is_retained ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(player, 'approved')}
                      className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
                    >
                      Unretain
                    </button>
                  ) : null}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(player)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 transition-colors"
                    title="Delete player"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
