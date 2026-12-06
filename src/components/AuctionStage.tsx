import { DoorClosed, Footprints, Gavel, Hammer, Shield, User } from 'lucide-react';
import { formatPoints, getLatestValidSoldEntry, getNextMinimumBid } from '../lib/rulebook';
import type { AuctionState, Player, Team } from '../types/auction';
import { BuildingCrest, TournamentCrest } from './BuildingCrest';

interface AuctionStageProps {
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
  compact?: boolean;
}

const LADDER_ROW_1 = [100, 200, 300, 400, 500];
const LADDER_ROW_2 = [600, 700, 800, 900, 1000];

export function AuctionStage({ players, teams, auctionState, compact = false }: AuctionStageProps) {
  const activePlayer = players.find((p) => p.id === auctionState.active_player_id) ?? null;
  const highestTeam = teams.find((t) => t.id === auctionState.highest_bidder_id) ?? null;

  const verifiedPoolCount = players.filter((p) => p.status === 'approved').length;
  const soldCount = players.filter((p) => p.status === 'sold').length;

  const latestSoldEntry = getLatestValidSoldEntry(players, auctionState);

  const bidEntries = auctionState.bid_log.filter((e) => e.entry_type !== 'sold');

  const displayBid = activePlayer
    ? Math.max(auctionState.current_bid || activePlayer.base_price, 100)
    : latestSoldEntry
      ? latestSoldEntry.amount
      : 100;
  const nextBid = activePlayer ? getNextMinimumBid(activePlayer, auctionState) : 100;

  const renderLadderStep = (val: number, isThousandPlus = false) => {
    const reached = activePlayer
      ? isThousandPlus
        ? displayBid >= 1000
        : displayBid === val
      : false;
    const passed = activePlayer && displayBid > val;

    return (
      <span
        key={val}
        className={`px-2 py-1 rounded text-center font-mono text-xs sm:text-sm font-bold transition-all ${
          reached
            ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(234,179,8,0.65)] scale-105'
            : passed
              ? 'text-amber-300/80'
              : 'text-slate-400'
        }`}
      >
        {isThousandPlus ? '1000+' : val}
      </span>
    );
  };

  return (
    <section
      className={`stage-curtains rounded-2xl border border-amber-500/20 px-4 sm:px-8 ${
        compact ? 'py-5' : 'py-7 sm:py-9'
      } relative overflow-hidden`}
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* LEFT: BID LADDER & LOG */}
        <div className="lg:col-span-4 rounded-xl bg-[#0D0C1D]/95 border border-amber-500/40 p-4 sm:p-5 shadow-goldGlow space-y-4">
          <div className="border border-amber-500/45 bg-[#121026] rounded-lg py-2 px-3 text-center">
            <h2 className="font-display text-base sm:text-lg font-extrabold uppercase tracking-widest text-amber-100">
              BID LADDER &amp; LOG
            </h2>
          </div>

          <div className="space-y-1.5 pb-3 border-b border-amber-500/20">
            <div className="grid grid-cols-5 gap-1">{LADDER_ROW_1.map((v) => renderLadderStep(v))}</div>
            <div className="grid grid-cols-5 gap-1">
              {LADDER_ROW_2.map((v) => renderLadderStep(v, v === 1000))}
            </div>
          </div>

          <div className="space-y-2.5 min-h-[140px] flex flex-col justify-center">
            {latestSoldEntry ? (
              <div className="rounded-xl bg-emerald-950/60 border border-emerald-400/55 p-3.5 text-center space-y-1.5 animate-podium-pop">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-emerald-300">
                  <Hammer className="w-3.5 h-3.5" />
                  <span>LATEST SOLD LOT</span>
                </div>
                <div className="font-display text-lg font-extrabold uppercase text-white">
                  {latestSoldEntry.player_name}
                </div>
                <div className="text-xs text-cyan-200 font-semibold">
                  Sold to {latestSoldEntry.team_name}
                </div>
                <div className="font-mono text-base font-extrabold text-amber-300">
                  {formatPoints(latestSoldEntry.amount)}
                </div>
              </div>
            ) : bidEntries.length === 0 ? (
              <>
                <p className="text-xs sm:text-sm text-slate-400 text-center">
                  {activePlayer
                    ? 'Awaiting opening bid on stage...'
                    : 'Waiting for Admin to stage a player'}
                </p>
                <div className="space-y-3 pt-2">
                  <div className="h-px bg-slate-800/90" />
                  <div className="h-px bg-slate-800/90" />
                  <div className="h-px bg-slate-800/90" />
                </div>
              </>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {bidEntries.slice(0, 5).map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                      idx === 0
                        ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-100'
                        : 'bg-[#090814]/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: entry.team_color }}
                      />
                      <span className="font-semibold truncate">{entry.team_name}</span>
                    </div>
                    <span className="font-mono font-bold text-amber-300 flex-shrink-0">
                      {entry.amount.toLocaleString()} PTS
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CENTER: ORNATE GOLD PROSCENIUM PODIUM ARCH */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <div className="relative w-full max-w-[330px] pt-4 pb-6 px-3">
            {/* Gold Arch Frame */}
            <div className="relative rounded-t-[170px] border-[7px] border-b-0 border-amber-400 bg-gradient-to-b from-[#171230] via-[#0B0A18] to-[#090814] shadow-[0_0_40px_rgba(234,179,8,0.28)] pt-7 pb-10 px-5 min-h-[295px] flex flex-col items-center justify-center text-center">
              {/* Inner metallic trim */}
              <div className="pointer-events-none absolute inset-2 rounded-t-[160px] border border-amber-200/30" />

              {activePlayer ? (
                <div className="relative z-10 space-y-2.5 animate-podium-pop w-full">
                  <div
                    className={`w-28 h-28 mx-auto overflow-hidden border-[3px] border-amber-400 bg-[#090814] shadow-goldGlow flex items-center justify-center ${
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
                      <User className="w-12 h-12 text-slate-500" />
                    )}
                  </div>

                  <div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        activePlayer.squad_category === 'Goalkeeper'
                          ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                          : 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                      }`}
                    >
                      {activePlayer.pitch_position} ({activePlayer.squad_category})
                    </span>
                    <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white mt-1 truncate">
                      {activePlayer.full_name}
                    </h3>
                    <p className="text-xs text-amber-200/90 font-medium">
                      {activePlayer.building_name} • Room {activePlayer.room_number}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-3 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Footprints className="w-3 h-3 text-amber-400" />
                      {activePlayer.preferred_foot}
                    </span>
                    <span>•</span>
                    <span className="truncate max-w-[140px]">{activePlayer.play_style}</span>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 space-y-3 py-4">
                  <div className="flex justify-center">
                    <TournamentCrest size={54} />
                  </div>
                  <div className="space-y-1">
                    {latestSoldEntry ? (
                      <>
                        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
                          <Hammer className="w-3 h-3" />
                          SOLD
                        </div>
                        <div className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white leading-tight">
                          {latestSoldEntry.player_name}
                        </div>
                        <p className="text-xs font-bold text-amber-300">
                          {latestSoldEntry.team_name} • {formatPoints(latestSoldEntry.amount)}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-amber-300 leading-tight">
                          STAGE READY FOR
                          <br />
                          NEXT LOT
                        </div>
                        <p className="text-xs text-slate-300">
                          Verified Pool: <strong className="text-white">{verifiedPoolCount}</strong> •
                          Sold: <strong className="text-emerald-300">{soldCount}</strong>
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Ornate Crimson & Cream Ribbon */}
            <div className="relative -mt-4 mx-auto w-[96%] flex items-center justify-center">
              <div className="hidden sm:block w-5 h-9 bg-gradient-to-b from-rose-700 to-rose-900 -mr-2 rounded-l-sm shadow" />
              <div className="relative z-10 flex-1 rounded-md bg-gradient-to-b from-[#FFFBEB] to-[#FDE68A] border-2 border-amber-500 px-4 py-2 text-center shadow-lg">
                <div className="font-crest text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                  MLV Auction Podium
                </div>
                <div className="text-[11px] font-medium text-slate-700 truncate">
                  {activePlayer
                    ? `Base ${activePlayer.base_price} PTS • ${activePlayer.bio || 'Season 2026 Official Lot'}`
                    : 'Awaiting Next Player • Register at /register'}
                </div>
              </div>
              <div className="hidden sm:block w-5 h-9 bg-gradient-to-b from-rose-700 to-rose-900 -ml-2 rounded-r-sm shadow" />
            </div>
          </div>
        </div>

        {/* RIGHT: CRIMSON GAVEL & BID CARD */}
        <div className="lg:col-span-4 pt-6 lg:pt-0">
          <div className="relative rounded-2xl bg-gradient-to-b from-[#7F1D1D] via-[#5F1313] to-[#3B0808] border-2 border-amber-400/75 px-5 pt-11 pb-5 shadow-crimsonGlow text-center space-y-3.5">
            {/* Overlapping Gold Gavel Coin */}
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 w-[72px] h-[72px] rounded-full bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700 p-1 shadow-[0_0_24px_rgba(234,179,8,0.65)]">
              <div className="w-full h-full rounded-full bg-gradient-to-b from-[#78350F] to-[#451A03] border-2 border-amber-200 flex items-center justify-center">
                <Gavel className="w-8 h-8 text-amber-200 -rotate-12" />
              </div>
            </div>

            <div>
              <div className="font-display text-xs sm:text-sm font-bold uppercase tracking-widest text-amber-200/90">
                {activePlayer && highestTeam
                  ? 'CURRENT HIGHEST BID:'
                  : latestSoldEntry
                    ? 'LAST SOLD PRICE:'
                    : 'BASE PRICE:'}
              </div>
              <div className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white mt-0.5">
                {formatPoints(displayBid)}
              </div>
            </div>

            {/* Leading Team Teal Ribbon */}
            <div className="rounded-lg bg-gradient-to-r from-cyan-950 via-teal-900 to-cyan-950 border border-cyan-400/60 px-3.5 py-2 flex items-center justify-center gap-2 shadow-tealGlow">
              {highestTeam ? (
                <>
                  <BuildingCrest
                    crestKey={highestTeam.crest_key}
                    teamName={highestTeam.name}
                    color={highestTeam.color}
                    size={28}
                  />
                  <span className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-cyan-100 truncate">
                    LEADING: {highestTeam.name} ({displayBid.toLocaleString()} PTS)
                  </span>
                </>
              ) : latestSoldEntry ? (
                <span className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-emerald-200 truncate">
                  SOLD TO: {latestSoldEntry.team_name}
                </span>
              ) : (
                <>
                  <span className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-cyan-100">
                    LEADING: AWAITING BID
                  </span>
                  <Shield className="w-4 h-4 text-cyan-300" />
                </>
              )}
            </div>

            {/* Next Bid Box */}
            <div className="rounded-xl bg-[#3A0A0A]/90 border border-amber-500/45 px-4 py-3 flex items-center justify-center gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-500/20 border border-amber-400/60 flex items-center justify-center flex-shrink-0">
                <Gavel className="w-4 h-4 text-amber-300" />
              </div>
              <div className="text-left">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200/90">
                  NEXT BID (+100):
                </div>
                <div className="font-display text-2xl font-extrabold text-white leading-none mt-0.5">
                  {formatPoints(nextBid)}
                </div>
              </div>
            </div>

            {activePlayer && (
              <div className="flex items-center justify-center gap-2 text-[11px] text-rose-100/80 pt-0.5">
                <DoorClosed className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  Base {activePlayer.base_price} PTS • Non-withdrawable once confirmed
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
