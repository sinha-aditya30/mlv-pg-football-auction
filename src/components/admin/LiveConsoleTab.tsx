import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DoorClosed,
  Footprints,
  Gavel,
  Hammer,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Undo2,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import {
  TOURNAMENT_RULES,
  evaluateTeamBidEligibility,
  formatPoints,
  getEffectiveMinBasePrice,
  getNextMinimumBid,
  getTeamQuotaSummary,
} from '../../lib/rulebook';
import { auctionService } from '../../services/auctionService';
import type {
  AuctionState,
  PitchPosition,
  Player,
  SquadCategory,
  Team,
} from '../../types/auction';
import { BuildingCrest } from '../BuildingCrest';
import { CategoryBadge, StatusBadge } from '../StatusBadge';

interface LiveConsoleTabProps {
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
  onRefresh: () => Promise<void>;
}

type RandomFilter = 'Any' | SquadCategory;
type QueueTab = 'verified' | 'unsold';
type QueueRoleFilter = 'All Roles' | PitchPosition;

const QUEUE_ROLE_FILTERS: QueueRoleFilter[] = [
  'All Roles',
  'Goalkeeper',
  'Defender',
  'Midfielder',
  'Forward',
];

interface SoldCelebration {
  playerName: string;
  teamName: string;
  teamColor: string;
  price: number;
}

export function LiveConsoleTab({
  players,
  teams,
  auctionState,
  onRefresh,
}: LiveConsoleTabProps) {
  const [randomFilter, setRandomFilter] = useState<RandomFilter>('Any');
  const [manualPlayerId, setManualPlayerId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<SoldCelebration | null>(null);
  const [showOverride, setShowOverride] = useState(false);
  const [overrideBidInput, setOverrideBidInput] = useState('');
  const [queueTab, setQueueTab] = useState<QueueTab>('verified');
  const [queueRoleFilter, setQueueRoleFilter] = useState<QueueRoleFilter>('All Roles');

  const activePlayer = useMemo(
    () => players.find((p) => p.id === auctionState.active_player_id) ?? null,
    [players, auctionState.active_player_id]
  );

  const highestTeam = useMemo(
    () => teams.find((t) => t.id === auctionState.highest_bidder_id) ?? null,
    [teams, auctionState.highest_bidder_id]
  );

  const approvedPlayers = useMemo(
    () => players.filter((p) => p.status === 'approved'),
    [players]
  );
  const unsoldPlayers = useMemo(() => players.filter((p) => p.status === 'unsold'), [players]);

  const queuePlayers = useMemo(() => {
    const source = queueTab === 'verified' ? approvedPlayers : unsoldPlayers;
    return source.filter((p) =>
      queueRoleFilter === 'All Roles' ? true : p.pitch_position === queueRoleFilter
    );
  }, [queueTab, queueRoleFilter, approvedPlayers, unsoldPlayers]);

  const nextMinBid = useMemo(
    () => getNextMinimumBid(activePlayer, auctionState),
    [activePlayer, auctionState]
  );

  const minBasePrice = useMemo(
    () => getEffectiveMinBasePrice(players, activePlayer?.id),
    [players, activePlayer?.id]
  );

  const availablePoolCount = approvedPlayers.length + unsoldPlayers.length;

  const teamEvaluations = useMemo(
    () =>
      teams.map((team) =>
        evaluateTeamBidEligibility(
          team,
          players,
          activePlayer,
          nextMinBid,
          auctionState.highest_bidder_id,
          minBasePrice
        )
      ),
    [teams, players, activePlayer, nextMinBid, auctionState.highest_bidder_id, minBasePrice]
  );

  const teamsWithQuotaAlerts = useMemo(
    () =>
      teams
        .map((t) => getTeamQuotaSummary(t, players, availablePoolCount, minBasePrice))
        .filter((s) => !s.isComplete && (s.needsMandatoryAttention || availablePoolCount <= 12)),
    [teams, players, availablePoolCount, minBasePrice]
  );

  const stagePlayer = async (player: Player) => {
    setBusy(true);
    setError(null);
    setCelebration(null);
    try {
      if (player.status === 'unsold') {
        await auctionService.updatePlayer(player.id, {
          status: 'approved',
          team_id: null,
          sold_price: null,
        });
      }
      await auctionService.stagePlayer(player.id);
      setManualPlayerId('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to stage player.');
    } finally {
      setBusy(false);
    }
  };

  const handleQueueRandomNext = async () => {
    if (queuePlayers.length === 0) {
      setError(
        `No ${queueTab === 'verified' ? 'Verified' : 'Round 2 Unsold'} players matching ${queueRoleFilter}.`
      );
      return;
    }
    const pool =
      queuePlayers.length > 1 && activePlayer
        ? queuePlayers.filter((p) => p.id !== activePlayer.id)
        : queuePlayers;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    await stagePlayer(chosen);
  };

  const handleUndoLastBid = async () => {
    setBusy(true);
    setError(null);
    try {
      await auctionService.undoLastBid();
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to undo last bid.');
    } finally {
      setBusy(false);
    }
  };

  const handlePickRandom = async () => {
    const candidates = approvedPlayers.filter((p) =>
      randomFilter === 'Any' ? true : p.squad_category === randomFilter
    );
    if (candidates.length === 0) {
      setError(`No verified ${randomFilter === 'Any' ? '' : randomFilter + ' '}players available.`);
      return;
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    await stagePlayer(chosen);
  };

  const handleSelectManual = async (id: string) => {
    setManualPlayerId(id);
    if (!id) return;
    const chosen = approvedPlayers.find((p) => p.id === id);
    if (chosen) await stagePlayer(chosen);
  };

  const handlePlaceTeamBid = async (team: Team) => {
    if (!activePlayer) return;
    setError(null);
    setBusy(true);
    try {
      await auctionService.placeBid(team.id, nextMinBid);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place bid.');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkSold = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await auctionService.markSold();
      setCelebration({
        playerName: result.player.full_name,
        teamName: result.team.name,
        teamColor: result.team.color,
        price: result.price,
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete SOLD.');
    } finally {
      setBusy(false);
    }
  };

  const handleMarkUnsold = async () => {
    setBusy(true);
    setError(null);
    try {
      await auctionService.markUnsold();
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark unsold.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequeueUnsold = async () => {
    setBusy(true);
    setError(null);
    try {
      await auctionService.requeueAllUnsold();
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to re-queue unsold players.');
    } finally {
      setBusy(false);
    }
  };

  const handleCorrectionOverride = async (resetToOpening: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const parsed = Math.round(Number(overrideBidInput));
      await auctionService.overrideBid(parsed, resetToOpening);
      setShowOverride(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply correction.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {celebration && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-900/70 via-emerald-800/40 to-amber-500/20 border-2 border-emerald-400/70 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 animate-podium-pop">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-emerald-400 text-slate-950">
              <Hammer className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-300">
                SOLD! HAMMER DOWN
              </div>
              <div className="font-display text-2xl font-extrabold uppercase text-white">
                {celebration.playerName} →{' '}
                <span style={{ color: celebration.teamColor }}>{celebration.teamName}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="font-mono text-2xl font-extrabold text-amber-300">
              {formatPoints(celebration.price)}
            </div>
            <button
              type="button"
              onClick={() => setCelebration(null)}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {teamsWithQuotaAlerts.length > 0 && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/45 px-4 py-3 flex flex-wrap items-center gap-3 text-xs text-amber-200">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <AlertTriangle className="w-4 h-4" />
            <span>Quota Compliance Watch ({availablePoolCount} pool players left):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {teamsWithQuotaAlerts.map((s) => (
              <span
                key={s.team.id}
                className="px-2.5 py-1 rounded-lg bg-[#090814] border border-amber-500/30 font-medium"
              >
                {s.team.name}: needs <strong className="text-amber-300">{s.remainingGK} GK</strong>,{' '}
                <strong className="text-cyan-300">{s.remainingOutfield} OUT</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Stage Controls */}
      <div className="rounded-2xl bg-[#0D0C1D] border border-amber-500/35 p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-[#090814] border border-slate-800 p-1">
            {(['Any', 'Goalkeeper', 'Outfield'] as RandomFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setRandomFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  randomFilter === f
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={busy || approvedPlayers.length === 0}
            onClick={handlePickRandom}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider shadow-goldGlow disabled:opacity-50"
          >
            <Shuffle className="w-4 h-4" />
            Pick Next Random Approved ({approvedPlayers.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={manualPlayerId}
            disabled={busy || approvedPlayers.length === 0}
            onChange={(e) => handleSelectManual(e.target.value)}
            className="rounded-xl bg-[#090814] border border-slate-700 px-3.5 py-2.5 text-xs font-medium text-white focus:outline-none focus:border-amber-400 min-w-[230px]"
          >
            <option value="">Manual Pick Approved Player...</option>
            {approvedPlayers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.pitch_position} • Base {p.base_price})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={busy || unsoldPlayers.length === 0}
            onClick={handleRequeueUnsold}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#090814] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Re-queue Unsold ({unsoldPlayers.length})
          </button>

          {(activePlayer || auctionState.bid_log.length > 0 || celebration) && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  setCelebration(null);
                  await auctionService.stagePlayer(null);
                  await onRefresh();
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Failed to clear podium.');
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#090814] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300"
            >
              Clear Podium
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {activePlayer ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Spotlight Card */}
          <div className="xl:col-span-5 rounded-2xl bg-gradient-to-b from-[#171230] via-[#0D0C1D] to-[#090814] border-2 border-amber-400/60 p-6 shadow-goldGlow flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  STAGED ON PODIUM
                </span>
                <StatusBadge status={activePlayer.status} />
              </div>

              <div className="flex flex-col items-center text-center gap-3">
                <div
                  className={`w-36 h-36 bg-[#090814] border-2 border-amber-400 overflow-hidden flex items-center justify-center shadow-goldGlow ${
                    activePlayer.crop_mode === 'square' ? 'rounded-2xl' : 'rounded-full'
                  }`}
                >
                  {activePlayer.photo_url ? (
                    <img
                      src={activePlayer.photo_url}
                      alt={activePlayer.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-14 h-14 text-slate-500" />
                  )}
                </div>

                <CategoryBadge
                  category={activePlayer.squad_category}
                  position={activePlayer.pitch_position}
                />
                <h2 className="font-display text-3xl font-extrabold uppercase text-white">
                  {activePlayer.full_name}
                </h2>
                <p className="text-xs text-amber-200">{activePlayer.play_style}</p>

                <div className="flex items-center gap-4 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <DoorClosed className="w-3.5 h-3.5 text-amber-400" />
                    {activePlayer.building_name} • {activePlayer.room_number}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Footprints className="w-3.5 h-3.5 text-cyan-400" />
                    {activePlayer.preferred_foot}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-800">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#090814] border border-slate-800 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Base Price
                  </div>
                  <div className="font-mono text-lg font-bold text-white mt-0.5">
                    {formatPoints(activePlayer.base_price)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#450A0A]/80 border border-amber-500/45 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-amber-200">
                    Current Bid
                  </div>
                  <div className="font-mono text-xl font-extrabold text-amber-300 mt-0.5">
                    {formatPoints(auctionState.current_bid || activePlayer.base_price)}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#090814] border border-cyan-500/35 p-3 flex items-center justify-between gap-2">
                <span className="text-xs uppercase tracking-wider text-slate-400">
                  Leading Bid
                </span>
                {highestTeam ? (
                  <span className="inline-flex items-center gap-2 font-display text-lg font-bold uppercase text-cyan-200 truncate">
                    <BuildingCrest crestKey={highestTeam.crest_key} color={highestTeam.color} size={22} />
                    <span>
                      {highestTeam.name} •{' '}
                      <span className="text-amber-300 font-mono">
                        {(auctionState.current_bid || activePlayer.base_price).toLocaleString()} PTS
                      </span>
                    </span>
                  </span>
                ) : (
                  <span className="text-xs font-bold uppercase text-amber-300">
                    Awaiting Opening Bid
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busy || !highestTeam}
                  onClick={handleMarkSold}
                  className="py-3.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm sm:text-base uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  <span className="truncate">
                    {highestTeam ? `MARK SOLD → ${highestTeam.name.split(' ')[0]}` : 'MARK SOLD'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleMarkUnsold}
                  className="py-3.5 rounded-xl bg-rose-900/60 hover:bg-rose-800/70 border border-rose-500/50 text-rose-100 font-display font-bold text-base uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  <XCircle className="w-5 h-5" />
                  MARK UNSOLD
                </button>
              </div>
            </div>
          </div>

          {/* Right Bid Stepper & Building Bid Buttons */}
          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl bg-[#0D0C1D] border border-amber-500/35 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold uppercase text-white flex items-center gap-2">
                    <Gavel className="w-4 h-4 text-amber-400" />
                    Strict +100 Bidding Controls
                  </h3>
                  <p className="text-xs text-slate-400">
                    Fixed step: <strong className="text-amber-300 font-mono">+{TOURNAMENT_RULES.BID_INCREMENT} PTS</strong>{' '}
                    • Slot reserve: <strong className="text-slate-200 font-mono">{formatPoints(minBasePrice)}</strong>
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase text-slate-400">
                    {highestTeam ? 'Next Valid Bid (+100)' : 'Opening Base Bid'}
                  </div>
                  <div className="font-mono text-2xl font-extrabold text-amber-300">
                    {formatPoints(nextMinBid)}
                  </div>
                </div>
              </div>

              {/* Rule 5 Non-Withdrawable Notice + One-Click Undo Last Bid & Correction */}
              <div className="rounded-xl bg-rose-950/50 border border-rose-500/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200">
                <span className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0" />
                  <strong>Rule 5:</strong> Confirmed bids cannot be withdrawn.
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busy || !highestTeam}
                    onClick={handleUndoLastBid}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[11px] font-bold text-amber-200 disabled:opacity-40"
                    title="Revert accidental last bid"
                  >
                    <Undo2 className="w-3 h-3" />
                    <span>Undo Last Bid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOverrideBidInput(String(auctionState.current_bid || activePlayer.base_price));
                      setShowOverride((v) => !v);
                    }}
                    className="text-[11px] font-semibold underline text-amber-300 hover:text-amber-200"
                  >
                    {showOverride ? 'Hide Correction' : 'Auctioneer Correction'}
                  </button>
                </div>
              </div>

              {showOverride && (
                <div className="rounded-xl bg-[#090814] border border-rose-500/45 p-3.5 space-y-2.5">
                  <p className="text-[11px] text-rose-200">
                    Auctioneer Override strictly for accidental data-entry mistakes:
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={activePlayer.base_price}
                      step={100}
                      value={overrideBidInput}
                      onChange={(e) => setOverrideBidInput(e.target.value)}
                      className="w-32 rounded-lg bg-[#0D0C1D] border border-slate-700 px-3 py-1.5 font-mono text-xs text-white"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleCorrectionOverride(false)}
                      className="px-3 py-1.5 rounded-lg bg-rose-700/50 hover:bg-rose-700/70 border border-rose-500/50 text-xs font-bold text-white"
                    >
                      Apply Correction
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleCorrectionOverride(true)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                    >
                      Reset to Opening ({activePlayer.base_price})
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 5 Building Bid Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {teamEvaluations.map((ev) => {
                const { team } = ev.summary;
                const isLeading = ev.isAlreadyHighestBidder;
                return (
                  <button
                    key={team.id}
                    type="button"
                    disabled={busy || !ev.eligible}
                    onClick={() => handlePlaceTeamBid(team)}
                    className={`text-left rounded-2xl border p-4 transition-all flex flex-col justify-between gap-2.5 ${
                      isLeading
                        ? 'bg-cyan-950/50 border-cyan-400 shadow-tealGlow'
                        : ev.eligible
                          ? 'bg-[#0D0C1D] hover:bg-[#171530] border-amber-500/40 hover:border-amber-400 cursor-pointer'
                          : 'bg-[#090814]/80 border-slate-800/80 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BuildingCrest crestKey={team.crest_key} color={team.color} size={32} />
                        <div className="min-w-0">
                          <div className="font-display text-base font-bold uppercase text-white truncate">
                            {team.name}
                          </div>
                          <div className="font-mono text-[11px] text-amber-300">
                            Purse: {formatPoints(team.remaining_purse)}
                          </div>
                        </div>
                      </div>

                      {ev.eligible ? (
                        <span className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-mono text-xs font-extrabold flex-shrink-0">
                          Bid {nextMinBid.toLocaleString()} {highestTeam ? '(+100)' : '(Base)'}
                        </span>
                      ) : isLeading ? (
                        <span className="px-2.5 py-1 rounded-xl bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 text-[11px] font-bold flex-shrink-0">
                          Leading
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-400 text-[10px] font-semibold flex-shrink-0">
                          Locked
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                      <span className="font-mono">
                        GK {ev.summary.gkCount}/{team.required_gk} • OUT {ev.summary.outfieldCount}/
                        {team.required_outfield} • {ev.summary.totalCount}/{team.squad_size}
                      </span>
                      <span className="font-mono text-cyan-300">
                        Max Bid: {ev.maxAllowedBid.toLocaleString()}
                      </span>
                    </div>

                    {!ev.eligible && ev.reason && !isLeading && (
                      <div className="text-[11px] font-medium text-rose-300">{ev.reason}</div>
                    )}
                  </button>
                );
              })}
            </div>
            {/* Live Bid Feed */}
            {auctionState.bid_log.some((e) => e.entry_type !== 'sold') && (
              <div className="rounded-2xl bg-[#0D0C1D] border border-slate-800 p-4 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Live Bid Log (Latest First)
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {auctionState.bid_log
                    .filter((e) => e.entry_type !== 'sold')
                    .map((entry, idx) => (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs border ${
                          idx === 0
                            ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-100'
                            : 'bg-[#090814] border-slate-800 text-slate-300'
                        }`}
                      >
                        <span className="font-semibold">{entry.team_name}</span>
                        <span className="font-mono font-bold text-amber-300">
                          {formatPoints(entry.amount)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#0D0C1D] border border-amber-500/30 p-12 text-center space-y-3">
          <Sparkles className="w-10 h-10 text-amber-400 mx-auto" />
          <h3 className="font-display text-2xl font-bold uppercase text-white">
            Podium Ready for Next Lot
          </h3>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Click <strong>Pick Next Random Approved</strong> or choose a player from the{' '}
            <strong>Player Queue Manager</strong> below to stage them on the MLV Auction Podium.
          </p>
        </div>
      )}

      {/* Compact Player Queue Manager */}
      <section className="rounded-2xl bg-[#0D0C1D] border border-amber-500/35 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-display text-lg font-extrabold uppercase tracking-wide text-white">
                PLAYER QUEUE MANAGER
              </h3>
              <p className="text-xs text-slate-400">
                Click any player row to stage immediately on the podium
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Queue Tabs */}
            <div className="inline-flex rounded-xl bg-[#090814] border border-slate-800 p-1">
              <button
                type="button"
                onClick={() => setQueueTab('verified')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  queueTab === 'verified'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Verified ({approvedPlayers.length})
              </button>
              <button
                type="button"
                onClick={() => setQueueTab('unsold')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  queueTab === 'unsold'
                    ? 'bg-rose-500 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Round 2 Unsold ({unsoldPlayers.length})
              </button>
            </div>

            <button
              type="button"
              disabled={busy || queuePlayers.length === 0}
              onClick={handleQueueRandomNext}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold uppercase tracking-wider disabled:opacity-40"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Random Next Player</span>
            </button>
          </div>
        </div>

        {/* Football Role Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {QUEUE_ROLE_FILTERS.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setQueueRoleFilter(role)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                queueRoleFilter === role
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-[#090814] text-slate-300 border-slate-800 hover:text-white'
              }`}
            >
              {role}
            </button>
          ))}
        </div>

        {/* Clickable Player Rows */}
        {queuePlayers.length === 0 ? (
          <div className="rounded-xl bg-[#090814] border border-slate-800 py-8 text-center text-xs text-slate-400">
            No players in {queueTab === 'verified' ? 'Verified' : 'Round 2 Unsold'} queue for{' '}
            <strong>{queueRoleFilter}</strong>.
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {queuePlayers.map((p) => {
              const isOnPodium = activePlayer?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={busy}
                  onClick={() => stagePlayer(p)}
                  className={`w-full text-left rounded-xl px-3.5 py-2.5 border transition-all flex items-center justify-between gap-3 ${
                    isOnPodium
                      ? 'bg-cyan-950/50 border-cyan-400 shadow-tealGlow'
                      : 'bg-[#090814] hover:bg-[#14122b] border-slate-800 hover:border-amber-500/45'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 bg-[#0D0C1D] border border-amber-500/40 overflow-hidden flex items-center justify-center flex-shrink-0 ${
                        p.crop_mode === 'square' ? 'rounded-lg' : 'rounded-full'
                      }`}
                    >
                      {p.photo_url ? (
                        <img
                          src={p.photo_url}
                          alt={p.full_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-slate-500" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-base font-bold uppercase text-white truncate">
                          {p.full_name}
                        </span>
                        <CategoryBadge category={p.squad_category} position={p.pitch_position} />
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {p.building_name} • Room {p.room_number} • {p.preferred_foot} Foot
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="font-mono text-xs font-bold text-amber-300">
                      {formatPoints(p.base_price)}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase ${
                        isOnPodium
                          ? 'bg-cyan-400 text-slate-950'
                          : 'bg-amber-500/15 text-amber-200 border border-amber-500/35'
                      }`}
                    >
                      {isOnPodium ? 'On Podium' : 'Stage'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
