import { ArrowRight, BarChart3, Hammer, MonitorPlay, UserPlus, Users } from 'lucide-react';
import { AuctionStage } from '../components/AuctionStage';
import { BuildingTeamsStrip } from '../components/BuildingTeamsStrip';
import type { AppRoute } from '../components/Navbar';
import { formatPoints, getLatestValidSoldEntry } from '../lib/rulebook';
import type { AuctionState, Player, Team } from '../types/auction';

interface LiveStagePageProps {
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
  onNavigate: (path: AppRoute) => void;
}

export function LiveStagePage({
  players,
  teams,
  auctionState,
  onNavigate,
}: LiveStagePageProps) {
  const verifiedPoolCount = players.filter((p) => p.status === 'approved').length;
  const pendingCount = players.filter((p) => p.status === 'pending').length;
  const soldPlayers = players.filter((p) => p.status === 'sold');
  const totalPointsSpent = soldPlayers.reduce((sum, p) => sum + (p.sold_price ?? 0), 0);
  const latestSold = getLatestValidSoldEntry(players, auctionState);

  return (
    <div className="space-y-6">
      {latestSold && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-950/90 via-emerald-900/50 to-amber-500/20 border border-emerald-400/60 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-podium-pop">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-400 text-slate-950">
              <Hammer className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 block">
                LATEST COMPLETED SALE
              </span>
              <span className="font-display text-lg sm:text-xl font-extrabold uppercase text-white">
                {latestSold.player_name} →{' '}
                <span style={{ color: latestSold.team_color }}>{latestSold.team_name}</span>
              </span>
            </div>
          </div>
          <span className="font-mono text-xl font-extrabold text-amber-300">
            {formatPoints(latestSold.amount)}
          </span>
        </div>
      )}

      {/* 3-Column Live Auction Stage */}
      <AuctionStage players={players} teams={teams} auctionState={auctionState} />

      {/* 5 Building Teams Strip */}
      <BuildingTeamsStrip
        teams={teams}
        players={players}
        activePlayerId={auctionState.active_player_id}
        highestBidderId={auctionState.highest_bidder_id}
      />

      {/* Tournament Portals & Live Database Pulse */}
      <section className="pt-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-amber-300">
              TOURNAMENT PORTALS &amp; LIVE DATABASE PULSE
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              All 5 participating buildings sync in real time with strict +100 bid increments and 2 GK + 8 Outfield quotas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/squads')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D0C1D] hover:bg-[#171530] border border-amber-500/35 text-xs font-semibold text-amber-200 transition-colors self-start sm:self-auto"
          >
            <BarChart3 className="w-4 h-4 text-amber-400" />
            View Squads, Analytics &amp; Exports
          </button>
        </div>

        {/* 4 KPI Boxes */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl bg-[#0D0C1D] border border-slate-800 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              VERIFIED AUCTION POOL
            </div>
            <div className="font-display text-3xl font-extrabold text-white mt-1.5">
              {verifiedPoolCount}
            </div>
          </div>

          <div className="rounded-xl bg-[#0D0C1D] border border-slate-800 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              PENDING APPROVALS
            </div>
            <div className="font-display text-3xl font-extrabold text-amber-400 mt-1.5">
              {pendingCount}
            </div>
          </div>

          <div className="rounded-xl bg-[#0D0C1D] border border-slate-800 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              PLAYERS SOLD
            </div>
            <div className="font-display text-3xl font-extrabold text-cyan-400 mt-1.5">
              {soldPlayers.length}
            </div>
          </div>

          <div className="rounded-xl bg-[#0D0C1D] border border-slate-800 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              TOTAL POINTS SPENT
            </div>
            <div className="font-display text-3xl font-extrabold text-amber-300 mt-1.5">
              {totalPointsSpent.toLocaleString()}
            </div>
          </div>
        </div>

        {/* 3 Portal Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="text-left rounded-2xl bg-[#0D0C1D] hover:bg-[#131129] border border-slate-800 hover:border-amber-500/45 p-5 space-y-3 transition-all group"
          >
            <div className="flex items-center justify-between">
              <UserPlus className="w-5 h-5 text-amber-300" />
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                  auctionState.registration_open
                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                }`}
              >
                {auctionState.registration_open ? 'OPEN' : 'CLOSED'}
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-extrabold uppercase tracking-wide text-white">
                PLAYER REGISTRATION PORTAL
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Submit player profile with mandatory cropped photo, playing position, preferred foot, and building details.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 group-hover:translate-x-1 transition-transform">
              <span>OPEN REGISTRATION</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/squads')}
            className="text-left rounded-2xl bg-[#0D0C1D] hover:bg-[#131129] border border-slate-800 hover:border-cyan-500/45 p-5 space-y-3 transition-all group"
          >
            <div className="flex items-center justify-between">
              <BarChart3 className="w-5 h-5 text-cyan-300" />
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-200 border border-slate-700">
                {teams.length} BUILDINGS
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-extrabold uppercase tracking-wide text-white">
                SQUADS, ANALYTICS &amp; EXPORTS
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Inspect building rosters, remaining purses, GK/Outfield quotas, player pool, and download reports.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300 group-hover:translate-x-1 transition-transform">
              <span>VIEW BUILDING SQUADS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/projector')}
            className="text-left rounded-2xl bg-[#0D0C1D] hover:bg-[#131129] border border-slate-800 hover:border-amber-500/45 p-5 space-y-3 transition-all group"
          >
            <div className="flex items-center justify-between">
              <MonitorPlay className="w-5 h-5 text-amber-300" />
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                READ-ONLY HALL
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-extrabold uppercase tracking-wide text-white">
                HALL PROJECTOR DISPLAY
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Clean fullscreen projector view for the tournament hall showing live bids, podium, and team purses.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 group-hover:translate-x-1 transition-transform">
              <span>LAUNCH HALL PROJECTOR</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>

        {/* Bottom Buildings Bar */}
        <div className="rounded-xl bg-[#0D0C1D] border border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-300 flex-wrap">
            <Users className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <span className="font-semibold text-white">
              {teams.length} Participating Buildings:
            </span>
            <span className="text-slate-400">{teams.map((t) => t.name).join(' · ')}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/squads')}
            className="text-cyan-300 hover:text-cyan-200 font-bold uppercase tracking-wider text-[11px] inline-flex items-center gap-1"
          >
            INSPECT LIVE ROSTERS <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>
    </div>
  );
}
