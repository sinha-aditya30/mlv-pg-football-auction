import { Hammer, Maximize2, Minimize2 } from 'lucide-react';
import { useState } from 'react';
import { AuctionStage } from '../components/AuctionStage';
import { BuildingTeamsStrip } from '../components/BuildingTeamsStrip';
import { formatPoints, getLatestValidSoldEntry } from '../lib/rulebook';
import type { AuctionState, Player, Team } from '../types/auction';

interface ProjectorPageProps {
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
}

export function ProjectorPage({ players, teams, auctionState }: ProjectorPageProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const latestSold = getLatestValidSoldEntry(players, auctionState);

  return (
    <div className="space-y-5">
      {latestSold && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-950/90 via-emerald-900/50 to-amber-500/20 border-2 border-emerald-400/70 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 animate-podium-pop">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-400 text-slate-950">
              <Hammer className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 block">
                HAMMER DOWN • SOLD
              </span>
              <span className="font-display text-xl sm:text-2xl font-extrabold uppercase text-white">
                {latestSold.player_name} →{' '}
                <span style={{ color: latestSold.team_color }}>{latestSold.team_name}</span>
              </span>
            </div>
          </div>
          <span className="font-mono text-2xl font-extrabold text-amber-300">
            {formatPoints(latestSold.amount)}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wider text-amber-300">
            HALL PROJECTOR DISPLAY — READ-ONLY LIVE FEED
          </h2>
          <p className="text-xs text-slate-400">
            MLV PG Football Auction • Season 2026 (7-a-Side) • 100-Pt Base • Strict +100 Step
          </p>
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0D0C1D] hover:bg-[#171530] border border-amber-500/40 text-xs font-bold text-amber-200"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4" />
              Exit Fullscreen
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4" />
              Fullscreen Hall View
            </>
          )}
        </button>
      </div>

      <AuctionStage players={players} teams={teams} auctionState={auctionState} />

      <BuildingTeamsStrip
        teams={teams}
        players={players}
        activePlayerId={auctionState.active_player_id}
        highestBidderId={auctionState.highest_bidder_id}
      />
    </div>
  );
}
