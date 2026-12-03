import { useCallback, useEffect, useState } from 'react';
import { auctionService } from '../services/auctionService';
import type { RealtimeStatus } from '../services/dataProvider';
import type { AuctionState, DataProviderMode, Player, Team } from '../types/auction';

const EMPTY_STATE: AuctionState = {
  id: 1,
  registration_open: true,
  active_player_id: null,
  current_bid: 0,
  highest_bidder_id: null,
  bid_log: [],
  updated_at: new Date().toISOString(),
};

export function useAuctionData({ includePhone = false }: { includePhone?: boolean } = {}) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [auctionState, setAuctionState] = useState<AuctionState>(EMPTY_STATE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>(
    auctionService.mode === 'supabase' ? 'connecting' : 'live'
  );

  const mode: DataProviderMode = auctionService.mode;

  const refresh = useCallback(async () => {
    try {
      const snapshot = await auctionService.getSnapshot(includePhone);
      setPlayers(snapshot.players);
      setTeams(snapshot.teams);
      setAuctionState(snapshot.auctionState);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load auction data.');
    } finally {
      setLoading(false);
    }
  }, [includePhone]);

  useEffect(() => {
    void refresh();
    const unsubscribe = auctionService.subscribe(
      () => {
        void refresh();
      },
      (status) => setRealtimeStatus(status)
    );
    return unsubscribe;
  }, [refresh]);

  return {
    mode,
    realtimeStatus,
    players,
    teams,
    auctionState,
    loading,
    error,
    refresh,
  };
}
