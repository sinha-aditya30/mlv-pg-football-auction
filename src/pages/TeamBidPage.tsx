import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  DoorClosed,
  Eye,
  EyeOff,
  Footprints,
  Gavel,
  Hammer,
  KeyRound,
  Lock,
  ShieldAlert,
  Sparkles,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { BuildingCrest } from '../components/BuildingCrest';
import { CategoryBadge } from '../components/StatusBadge';
import {
  TOURNAMENT_RULES,
  evaluateTeamBidEligibility,
  formatPoints,
  getEffectiveMinBasePrice,
  getLatestValidSoldEntry,
  getNextMinimumBid,
} from '../lib/rulebook';
import { TEAM_SESSION_KEY, getTeamPin, getTeamSlug } from '../lib/teamAuth';
import { auctionService } from '../services/auctionService';
import type { AuctionState, Player, Team } from '../types/auction';

interface TeamBidPageProps {
  currentPath: string;
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
  onRefresh: () => Promise<void>;
  onNavigate: (path: '/bid' | `/bid/${string}`) => void;
}

export function TeamBidPage({
  currentPath,
  players,
  teams,
  auctionState,
  onRefresh,
  onNavigate,
}: TeamBidPageProps) {
  const urlSlug = useMemo(() => {
    const parts = currentPath.split('/').filter(Boolean);
    return parts[0] === 'bid' && parts[1] ? parts[1].toLowerCase() : null;
  }, [currentPath]);

  const slugMatchedTeam = useMemo(
    () => (urlSlug ? teams.find((t) => getTeamSlug(t.name) === urlSlug) ?? null : null),
    [teams, urlSlug]
  );

  const [unlockedTeamId, setUnlockedTeamId] = useState<string | null>(() =>
    sessionStorage.getItem(TEAM_SESSION_KEY)
  );
  const [selectedGateTeamId, setSelectedGateTeamId] = useState<string>('');
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const [showSquadDrawer, setShowSquadDrawer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bidError, setBidError] = useState<string | null>(null);
  const [bidSuccess, setBidSuccess] = useState<string | null>(null);

  // Sync PIN gate pre-selection with URL slug
  useEffect(() => {
    if (slugMatchedTeam) {
      setSelectedGateTeamId(slugMatchedTeam.id);
    } else if (!selectedGateTeamId && teams.length > 0) {
      setSelectedGateTeamId(teams[0].id);
    }
  }, [slugMatchedTeam, selectedGateTeamId, teams]);

  // Determine active unlocked team (if URL specifies another building slug, require its PIN unless unlocked)
  const myTeam = useMemo(() => {
    if (!unlockedTeamId) return null;
    const found = teams.find((t) => t.id === unlockedTeamId) ?? null;
    if (!found) return null;
    if (slugMatchedTeam && slugMatchedTeam.id !== found.id) {
      return null;
    }
    return found;
  }, [unlockedTeamId, teams, slugMatchedTeam]);

  const activePlayer = useMemo(
    () => players.find((p) => p.id === auctionState.active_player_id) ?? null,
    [players, auctionState.active_player_id]
  );

  const highestTeam = useMemo(
    () => teams.find((t) => t.id === auctionState.highest_bidder_id) ?? null,
    [teams, auctionState.highest_bidder_id]
  );

  const nextMinBid = useMemo(
    () => getNextMinimumBid(activePlayer, auctionState),
    [activePlayer, auctionState]
  );

  const minBasePrice = useMemo(
    () => getEffectiveMinBasePrice(players, activePlayer?.id),
    [players, activePlayer?.id]
  );

  useEffect(() => {
    setBidError(null);
  }, [nextMinBid, activePlayer?.id]);

  const myNextBidEval = useMemo(() => {
    if (!myTeam) return null;
    return evaluateTeamBidEligibility(
      myTeam,
      players,
      activePlayer,
      nextMinBid,
      auctionState.highest_bidder_id,
      minBasePrice
    );
  }, [myTeam, players, activePlayer, nextMinBid, auctionState.highest_bidder_id, minBasePrice]);

  const handleUnlockTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTeam = teams.find((t) => t.id === selectedGateTeamId);
    if (!targetTeam) {
      setPinError('Please select a building team first.');
      return;
    }

    const expectedPin = getTeamPin(targetTeam.name);
    if (pinInput.trim() === expectedPin) {
      sessionStorage.setItem(TEAM_SESSION_KEY, targetTeam.id);
      setUnlockedTeamId(targetTeam.id);
      setPinInput('');
      setPinError(null);
      onNavigate(`/bid/${getTeamSlug(targetTeam.name)}`);
    } else {
      setPinError(`Incorrect Team Password for ${targetTeam.name}. Check with the organizer.`);
    }
  };

  const handleLockOrSwitch = () => {
    sessionStorage.removeItem(TEAM_SESSION_KEY);
    setUnlockedTeamId(null);
    setPinInput('');
    setPinError(null);
    onNavigate('/bid');
  };

  const submitBidAmount = async (amount: number) => {
    if (!myTeam || !activePlayer) return;
    setBidError(null);
    setBidSuccess(null);

    if (amount !== nextMinBid) {
      setBidError(
        `Bid must be exactly ${formatPoints(nextMinBid)} (strict +${TOURNAMENT_RULES.BID_INCREMENT} increment).`
      );
      return;
    }

    const check = evaluateTeamBidEligibility(
      myTeam,
      players,
      activePlayer,
      amount,
      auctionState.highest_bidder_id,
      minBasePrice
    );
    if (!check.eligible) {
      setBidError(check.reason || 'Team is not eligible for this bid.');
      return;
    }

    setBusy(true);
    try {
      await auctionService.placeBid(myTeam.id, amount);
      setBidSuccess(`Confirmed bid of ${formatPoints(amount)} for ${activePlayer.full_name}!`);
      await onRefresh();
    } catch (err) {
      setBidError(err instanceof Error ? err.message : 'Failed to place bid.');
    } finally {
      setBusy(false);
    }
  };

  // STEP 1: BUILDING SELECTION & TEAM PIN GATE
  if (!myTeam) {
    const selectedTeamObj = teams.find((t) => t.id === selectedGateTeamId) ?? null;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-amber-300">
            TEAM CAPTAIN BIDDING CONSOLE
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Select your building and enter your Captain Password to place live bids from your device.
          </p>
        </div>

        {teams.length === 0 ? (
          <div className="rounded-2xl bg-[#0D0C1D] border border-amber-500/35 p-8 text-center text-sm text-slate-400">
            No building teams seeded yet. Ask the organizer to seed the 5 default teams in{' '}
            <span className="text-amber-300">/admin</span>.
          </div>
        ) : (
          <div className="space-y-5">
            {/* 5 Building Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {teams.map((team) => {
                const active = selectedGateTeamId === team.id;
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => {
                      setSelectedGateTeamId(team.id);
                      setPinError(null);
                    }}
                    className={`text-left rounded-2xl p-4 border transition-all flex items-center gap-3.5 ${
                      active
                        ? 'bg-[#111936] border-cyan-400 shadow-tealGlow'
                        : 'bg-[#0D0C1D] hover:bg-[#14122b] border-slate-800 hover:border-amber-500/45'
                    }`}
                  >
                    <BuildingCrest
                      crestKey={team.crest_key}
                      teamName={team.name}
                      color={team.color}
                      size={52}
                    />
                    <div className="min-w-0">
                      <div className="font-display text-lg font-extrabold uppercase text-white truncate">
                        {team.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        Capt: {team.captain || 'TBA'} • Owner: {team.owner || 'TBA'}
                      </div>
                      <div className="font-mono text-xs text-amber-300 mt-0.5">
                        {formatPoints(team.remaining_purse)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Team Password Prompt */}
            {selectedTeamObj && (
              <form
                onSubmit={handleUnlockTeam}
                className="max-w-md mx-auto rounded-2xl bg-[#0D0C1D] border border-amber-500/45 p-5 sm:p-6 shadow-goldGlow space-y-4"
              >
                <div className="flex items-center gap-3">
                  <BuildingCrest
                    crestKey={selectedTeamObj.crest_key}
                    teamName={selectedTeamObj.name}
                    color={selectedTeamObj.color}
                    size={48}
                  />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                      Captain Password Verification
                    </div>
                    <h3 className="font-display text-xl font-extrabold uppercase text-white">
                      {selectedTeamObj.name}
                    </h3>
                  </div>
                </div>

                {pinError && (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>{pinError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Team Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPin ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      autoFocus
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Enter Captain Password"
                      className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#090814] border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      aria-label={showPin ? 'Hide password' : 'Show password'}
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-display font-extrabold text-sm uppercase tracking-wider shadow-goldGlow"
                >
                  Unlock {selectedTeamObj.name} Console
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    );
  }

  // STEP 2: SINGLE-BUILDING LIVE BIDDING CONSOLE
  const summary = myNextBidEval!.summary;
  const isLeading = Boolean(highestTeam && highestTeam.id === myTeam.id);
  const isOutbid = Boolean(highestTeam && highestTeam.id !== myTeam.id);
  const currentDisplayBid = activePlayer
    ? Math.max(auctionState.current_bid || activePlayer.base_price, TOURNAMENT_RULES.DEFAULT_BASE_PRICE)
    : 0;
  const latestSold = getLatestValidSoldEntry(players, auctionState);
  const recentBids = auctionState.bid_log.filter((e) => e.entry_type !== 'sold').slice(0, 5);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Captain Identity Bar */}
      <div className="rounded-2xl bg-[#0D0C1D] border border-cyan-500/40 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <BuildingCrest
            crestKey={myTeam.crest_key}
            teamName={myTeam.name}
            color={myTeam.color}
            size={48}
          />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">
              Captain Live Bidding Console
            </div>
            <h2 className="font-display text-xl font-extrabold uppercase text-white truncate">
              {myTeam.name}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLockOrSwitch}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#090814] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex-shrink-0"
        >
          <Lock className="w-3.5 h-3.5 text-amber-400" />
          <span>Switch Building / Lock</span>
        </button>
      </div>

      {/* Top Building HUD */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-[#0D0C1D] border border-amber-500/35 p-3">
          <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-400">
            <Wallet className="w-3 h-3 text-amber-400" />
            <span>Purse</span>
          </div>
          <div className="font-mono text-base sm:text-lg font-extrabold text-amber-300 mt-0.5">
            {myTeam.remaining_purse.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500">
            of {myTeam.initial_purse.toLocaleString()}
          </div>
        </div>

        <div className="rounded-xl bg-[#0D0C1D] border border-cyan-500/35 p-3">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Max Bid</div>
          <div className="font-mono text-base sm:text-lg font-extrabold text-cyan-300 mt-0.5">
            {summary.maxAllowedBid.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500">Remaining purse</div>
        </div>

        <div className="rounded-xl bg-[#0D0C1D] border border-slate-800 p-3">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Squad Slots</div>
          <div className="font-mono text-sm sm:text-base font-extrabold text-white mt-0.5">
            {summary.totalCount}/{myTeam.squad_size}
          </div>
          <div className="font-mono text-[10px] text-amber-300">
            {summary.remainingSlots === 0
              ? 'Squad Full'
              : `${summary.remainingSlots} slot${summary.remainingSlots === 1 ? '' : 's'} open`}
          </div>
        </div>
      </div>

      {/* Collapsible My Signed Squad Drawer */}
      <div className="rounded-xl bg-[#0D0C1D] border border-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSquadDrawer((v) => !v)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-200 hover:bg-slate-800/40"
        >
          <span className="inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            My Signed Squad ({summary.totalCount}/{myTeam.squad_size})
          </span>
          {showSquadDrawer ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showSquadDrawer && (
          <div className="px-4 pb-3 pt-1 border-t border-slate-800 space-y-1.5 max-h-48 overflow-y-auto">
            {summary.squadPlayers.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No players won by {myTeam.name} yet.</p>
            ) : (
              summary.squadPlayers.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#090814] border border-slate-800 text-xs"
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
                    <span className="font-semibold text-white truncate">{p.full_name}</span>
                  </div>
                  <span className="font-mono font-bold text-emerald-400">
                    {p.is_retained
                      ? `RETAINED${p.retention_role ? ` (${p.retention_role})` : ''}`
                      : formatPoints(p.sold_price)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Live Podium Card */}
      {activePlayer ? (
        <div className="rounded-2xl bg-gradient-to-b from-[#171230] via-[#0D0C1D] to-[#090814] border-2 border-amber-400/60 p-5 shadow-goldGlow space-y-4">
          {/* Leading / Outbid Banner */}
          {isLeading ? (
            <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/70 px-4 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-emerald-200 animate-pulse">
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <span>YOU ARE LEADING THIS BID</span>
            </div>
          ) : isOutbid && highestTeam ? (
            <div className="rounded-xl bg-amber-500/20 border border-amber-400/70 px-4 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span>OUTBID — LEADING: {highestTeam.name}</span>
            </div>
          ) : (
            <div className="rounded-xl bg-cyan-950/60 border border-cyan-500/40 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-cyan-200">
              OPENING LOT • NO BIDS YET
            </div>
          )}

          {/* Player Info */}
          <div className="flex items-center gap-4">
            <div
              className={`w-24 h-24 flex-shrink-0 bg-[#090814] border-2 border-amber-400 overflow-hidden flex items-center justify-center ${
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
                <User className="w-10 h-10 text-slate-500" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <CategoryBadge
                category={activePlayer.squad_category}
                position={activePlayer.pitch_position}
              />
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white truncate">
                {activePlayer.full_name}
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <DoorClosed className="w-3.5 h-3.5 text-amber-400" />
                  {activePlayer.building_name}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Footprints className="w-3.5 h-3.5 text-cyan-400" />
                  {activePlayer.preferred_foot}
                </span>
              </div>
              <div className="text-xs text-amber-200/90 font-mono">
                Base Price: {formatPoints(activePlayer.base_price)}
              </div>
            </div>
          </div>

          {/* Current Highest Bid Readout */}
          <div className="rounded-xl bg-[#450A0A]/80 border border-amber-500/45 p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-amber-200">
                {highestTeam ? 'Current Highest Bid' : 'Opening Base Bid'}
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-extrabold text-white">
                {formatPoints(currentDisplayBid)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-300">Next Valid</div>
              <div className="font-mono text-lg font-extrabold text-amber-300">
                {formatPoints(nextMinBid)}
              </div>
            </div>
          </div>

          {bidError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{bidError}</span>
            </div>
          )}

          {bidSuccess && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{bidSuccess}</span>
            </div>
          )}

          {/* One-Tap Bidding Controls */}
          {!myNextBidEval!.eligible ? (
            <div className="rounded-xl bg-[#090814] border border-rose-500/40 p-4 text-center space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold uppercase">
                <Lock className="w-3.5 h-3.5" />
                {isLeading ? 'LEADING — SELF-BID LOCKED' : 'BIDDING LOCKED'}
              </span>
              <p className="text-xs text-slate-300 pt-1">
                {isLeading
                  ? 'You currently hold the highest bid on this player.'
                  : myNextBidEval!.reason}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Primary Full-Width Strict +100 / Base CTA */}
              <button
                type="button"
                disabled={busy}
                onClick={() => submitBidAmount(nextMinBid)}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-display font-extrabold text-xl uppercase tracking-wider shadow-goldGlow flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-50"
              >
                <Gavel className="w-5 h-5" />
                <span>
                  {highestTeam
                    ? `BID ${nextMinBid.toLocaleString()} PTS (+100)`
                    : `BID ${nextMinBid.toLocaleString()} PTS (BASE)`}
                </span>
              </button>

              <p className="text-[11px] text-center text-slate-400">
                Strict +100 PTS per bid • Rule 5: Confirmed bids are final and cannot be withdrawn.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {latestSold && (
            <div className="rounded-2xl bg-gradient-to-r from-emerald-950/90 via-emerald-900/50 to-amber-500/20 border border-emerald-400/60 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-400 text-slate-950">
                  <Hammer className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
                    LATEST COMPLETED SALE
                  </div>
                  <div className="font-display text-lg font-extrabold uppercase text-white">
                    {latestSold.player_name} → {latestSold.team_name}
                  </div>
                </div>
              </div>
              <div className="font-mono text-lg font-extrabold text-amber-300">
                {formatPoints(latestSold.amount)}
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-[#0D0C1D] border border-amber-500/30 p-8 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
            <h3 className="font-display text-xl font-bold uppercase text-white">
              Waiting for Auctioneer to stage next player...
            </h3>
            <p className="text-xs text-slate-400">
              Your bidding controls will activate automatically the moment a player steps onto the podium.
            </p>
          </div>
        </div>
      )}

      {/* Compact Live Bid Feed (Latest 5 Bids) */}
      <div className="rounded-2xl bg-[#0D0C1D] border border-slate-800 p-4 space-y-2.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Live Bid Feed (Latest 5 Bids)
        </div>
        {recentBids.length === 0 ? (
          <p className="text-xs text-slate-500">No bids placed on the current lot yet.</p>
        ) : (
          <div className="space-y-1.5">
            {recentBids.map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs border ${
                  idx === 0
                    ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-100'
                    : 'bg-[#090814] border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: entry.team_color }}
                  />
                  <span className="font-semibold truncate">{entry.team_name}</span>
                </div>
                <span className="font-mono font-bold text-amber-300">
                  {formatPoints(entry.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
