import {
  OFFICIAL_TEAM_LEADERSHIP,
  TOURNAMENT_RULES,
  evaluateTeamBidEligibility,
  findOfficialRetentionMatch,
  getEffectiveMinBasePrice,
  getNextMinimumBid,
  mapPositionToCategory,
} from '../lib/rulebook';
import {
  ADMIN_PLAYER_COLUMNS,
  PUBLIC_PLAYER_COLUMNS,
  supabase,
} from '../lib/supabase';
import type {
  AuctionSnapshot,
  AuctionState,
  Player,
  RegisterPlayerInput,
  Team,
} from '../types/auction';
import type { DataProvider, UpsertTeamInput } from './dataProvider';
import { DEFAULT_FIVE_BUILDING_TEAMS } from './mockSeed';

const FALLBACK_STATE: AuctionState = {
  id: 1,
  registration_open: true,
  active_player_id: null,
  current_bid: 0,
  highest_bidder_id: null,
  bid_log: [],
  updated_at: new Date().toISOString(),
};

export const supabaseProvider: DataProvider = {
  mode: 'supabase',

  async getSnapshot(includePhone = false): Promise<AuctionSnapshot> {
    const playersQuery = includePhone
      ? supabase
          .from('players')
          .select(ADMIN_PLAYER_COLUMNS)
          .order('created_at', { ascending: true })
      : supabase
          .from('players')
          .select(PUBLIC_PLAYER_COLUMNS)
          .order('created_at', { ascending: true });

    const [playersRes, teamsRes, stateRes] = await Promise.all([
      playersQuery,
      supabase.from('teams').select('*').order('created_at', { ascending: true }),
      supabase.from('auction_state').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (playersRes.error) throw playersRes.error;
    if (teamsRes.error) throw teamsRes.error;
    if (stateRes.error) throw stateRes.error;

    const players = (playersRes.data as unknown as Player[]) ?? [];
    const teams = (teamsRes.data as Team[]) ?? [];
    const rawState = stateRes.data as AuctionState | null;
    const rawBidLog = Array.isArray(rawState?.bid_log) ? rawState.bid_log : [];

    // Strip stale 'sold' banner entries if the player was deleted or is no longer status === 'sold'
    const validBidLog = rawBidLog.filter((entry) => {
      if (entry.entry_type !== 'sold') return true;
      const matching = players.find((p) => p.id === entry.player_id);
      return Boolean(matching && matching.status === 'sold');
    });

    return {
      players,
      teams,
      auctionState: rawState
        ? { ...rawState, bid_log: validBidLog }
        : FALLBACK_STATE,
    };
  },

  subscribe(
    onChange: () => void,
    onStatus?: (status: 'connecting' | 'live' | 'offline') => void
  ): () => void {
    onStatus?.('connecting');
    const channel = supabase
      .channel('mlv-football-auction-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teams' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'auction_state' }, onChange)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          onStatus?.('live');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatus?.('offline');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  },

  async registerPlayer(input: RegisterPlayerInput): Promise<Player> {
    const cleanName = input.full_name.trim();
    const cleanBuilding = input.building_name.trim();
    const cleanRoom = input.room_number.trim();
    const cleanPhone = input.phone.trim();

    const { data: dup } = await supabase
      .from('players')
      .select('id')
      .ilike('full_name', cleanName)
      .ilike('room_number', cleanRoom)
      .limit(1);

    if (dup && dup.length > 0) {
      throw new Error(`${cleanName} (Room ${cleanRoom}) is already registered.`);
    }

    let photoUrl: string | null = null;
    if (input.photoBlob && input.photoFilePath) {
      const { error: uploadErr } = await supabase.storage
        .from('player-photos')
        .upload(input.photoFilePath, input.photoBlob, {
          contentType: 'image/jpeg',
          upsert: false,
        });
      if (uploadErr) throw new Error(uploadErr.message);

      const { data: publicUrl } = supabase.storage
        .from('player-photos')
        .getPublicUrl(input.photoFilePath);
      photoUrl = publicUrl.publicUrl;
    }

    const { data: inserted, error } = await supabase
      .from('players')
      .insert({
        full_name: cleanName,
        building_name: cleanBuilding,
        room_number: cleanRoom,
        phone: cleanPhone || null,
        squad_category: mapPositionToCategory(input.pitch_position),
        pitch_position: input.pitch_position,
        preferred_foot: input.preferred_foot,
        play_style: input.play_style.trim(),
        bio: input.bio.trim().slice(0, 140),
        crop_mode: input.crop_mode,
        photo_url: photoUrl,
        base_price: TOURNAMENT_RULES.DEFAULT_BASE_PRICE,
        status: 'pending',
      })
      .select(PUBLIC_PLAYER_COLUMNS)
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error(`${cleanName} (Room ${cleanRoom}) is already registered.`);
      }
      throw new Error(error.message);
    }
    return inserted as Player;
  },

  async updatePlayer(id: string, patch: Partial<Player>): Promise<void> {
    const { error } = await supabase.from('players').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async deletePlayer(id: string): Promise<void> {
    const { data: stateRow } = await supabase
      .from('auction_state')
      .select('active_player_id, bid_log')
      .eq('id', 1)
      .maybeSingle();

    const { error } = await supabase.from('players').delete().eq('id', id);
    if (error) throw new Error(error.message);

    if (stateRow) {
      const currentLog = Array.isArray(stateRow.bid_log) ? stateRow.bid_log : [];
      const referencesDeleted =
        stateRow.active_player_id === id ||
        currentLog.some((entry: { player_id?: string }) => entry.player_id === id);

      if (referencesDeleted) {
        const filteredLog = currentLog.filter(
          (entry: { player_id?: string }) => entry.player_id !== id
        );
        await supabase
          .from('auction_state')
          .update(
            stateRow.active_player_id === id
              ? {
                  active_player_id: null,
                  current_bid: 0,
                  highest_bidder_id: null,
                  bid_log: [],
                }
              : { bid_log: filteredLog }
          )
          .eq('id', 1);
      }
    }
  },

  async toggleRegistration(open: boolean): Promise<void> {
    const { error } = await supabase
      .from('auction_state')
      .update({ registration_open: open })
      .eq('id', 1);
    if (error) throw new Error(error.message);
  },

  async stagePlayer(playerId: string | null): Promise<void> {
    if (!playerId) {
      const { error } = await supabase
        .from('auction_state')
        .update({
          active_player_id: null,
          current_bid: 0,
          highest_bidder_id: null,
          bid_log: [],
        })
        .eq('id', 1);
      if (error) throw new Error(error.message);
      return;
    }

    const { data: player, error: pErr } = await supabase
      .from('players')
      .select(PUBLIC_PLAYER_COLUMNS)
      .eq('id', playerId)
      .single();
    if (pErr || !player) throw new Error(pErr?.message ?? 'Player not found.');

    const { error } = await supabase
      .from('auction_state')
      .update({
        active_player_id: player.id,
        current_bid: Math.max((player as Player).base_price, TOURNAMENT_RULES.DEFAULT_BASE_PRICE),
        highest_bidder_id: null,
        bid_log: [],
      })
      .eq('id', 1);
    if (error) throw new Error(error.message);
  },

  async placeBid(teamId: string, amount: number): Promise<void> {
    const snap = await this.getSnapshot(false);
    const activePlayer =
      snap.players.find((p) => p.id === snap.auctionState.active_player_id) ?? null;
    const team = snap.teams.find((t) => t.id === teamId);
    if (!activePlayer || !team) throw new Error('Invalid active player or team.');

    const nextMin = getNextMinimumBid(activePlayer, snap.auctionState);
    if (amount !== nextMin) {
      throw new Error(
        `Bid must be exactly ${nextMin} PTS (strict +${TOURNAMENT_RULES.BID_INCREMENT} increment).`
      );
    }

    const minBase = getEffectiveMinBasePrice(snap.players, activePlayer.id);
    const check = evaluateTeamBidEligibility(
      team,
      snap.players,
      activePlayer,
      amount,
      snap.auctionState.highest_bidder_id,
      minBase
    );
    if (!check.eligible) throw new Error(check.reason ?? 'Team ineligible.');

    const logEntry = {
      id: `bid-${Date.now()}`,
      entry_type: 'bid' as const,
      player_id: activePlayer.id,
      player_name: activePlayer.full_name,
      team_id: team.id,
      team_name: team.name,
      team_color: team.color,
      amount,
      timestamp: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('auction_state')
      .update({
        current_bid: amount,
        highest_bidder_id: team.id,
        bid_log: [logEntry, ...snap.auctionState.bid_log].slice(0, 20),
      })
      .eq('id', 1);
    if (error) throw new Error(error.message);
  },

  async undoLastBid(): Promise<void> {
    const snap = await this.getSnapshot(false);
    const activePlayer =
      snap.players.find((p) => p.id === snap.auctionState.active_player_id) ?? null;
    if (!activePlayer) throw new Error('No active player on podium.');

    const bids = snap.auctionState.bid_log.filter((e) => e.entry_type !== 'sold');
    if (!snap.auctionState.highest_bidder_id && bids.length === 0) {
      throw new Error('No placed bid to undo.');
    }

    const [, ...remaining] = bids;
    const prevBid = remaining[0] ?? null;

    const { error } = await supabase
      .from('auction_state')
      .update({
        current_bid: prevBid
          ? prevBid.amount
          : Math.max(activePlayer.base_price, TOURNAMENT_RULES.DEFAULT_BASE_PRICE),
        highest_bidder_id: prevBid ? prevBid.team_id : null,
        bid_log: remaining,
      })
      .eq('id', 1);
    if (error) throw new Error(error.message);
  },

  async overrideBid(amount: number, resetToOpening: boolean): Promise<void> {
    const snap = await this.getSnapshot(false);
    const activePlayer =
      snap.players.find((p) => p.id === snap.auctionState.active_player_id) ?? null;
    if (!activePlayer) throw new Error('No active player.');

    const payload = resetToOpening
      ? { current_bid: activePlayer.base_price, highest_bidder_id: null, bid_log: [] }
      : { current_bid: amount };

    const { error } = await supabase.from('auction_state').update(payload).eq('id', 1);
    if (error) throw new Error(error.message);
  },

  async markSold(): Promise<{ player: Player; team: Team; price: number }> {
    const snap = await this.getSnapshot(false);
    const player = snap.players.find((p) => p.id === snap.auctionState.active_player_id);
    const team = snap.teams.find((t) => t.id === snap.auctionState.highest_bidder_id);
    if (!player || !team) {
      throw new Error('Cannot mark SOLD without an active player and leading bidder.');
    }

    const soldPrice = Math.max(
      snap.auctionState.current_bid,
      player.base_price,
      TOURNAMENT_RULES.DEFAULT_BASE_PRICE
    );

    const minBase = getEffectiveMinBasePrice(snap.players, player.id);
    const saleCheck = evaluateTeamBidEligibility(team, snap.players, player, soldPrice, null, minBase);
    if (!saleCheck.eligible) {
      throw new Error(saleCheck.reason || 'Winning team does not satisfy Season 2026 rulebook limits.');
    }

    const soldEntry = {
      id: `sold-${Date.now()}`,
      entry_type: 'sold' as const,
      player_id: player.id,
      player_name: player.full_name,
      team_id: team.id,
      team_name: team.name,
      team_color: team.color,
      amount: soldPrice,
      timestamp: new Date().toISOString(),
    };

    const { error: pErr } = await supabase
      .from('players')
      .update({ status: 'sold', sold_price: soldPrice, team_id: team.id })
      .eq('id', player.id);
    if (pErr) throw new Error(pErr.message);

    const nextPurse = Math.max(0, team.remaining_purse - soldPrice);
    const { error: tErr } = await supabase
      .from('teams')
      .update({ remaining_purse: nextPurse })
      .eq('id', team.id);
    if (tErr) throw new Error(tErr.message);

    const { error: sErr } = await supabase
      .from('auction_state')
      .update({
        active_player_id: null,
        current_bid: 0,
        highest_bidder_id: null,
        bid_log: [soldEntry],
      })
      .eq('id', 1);
    if (sErr) throw new Error(sErr.message);

    return {
      player: { ...player, status: 'sold', sold_price: soldPrice, team_id: team.id },
      team: { ...team, remaining_purse: nextPurse },
      price: soldPrice,
    };
  },

  async markUnsold(): Promise<void> {
    const snap = await this.getSnapshot(false);
    if (!snap.auctionState.active_player_id) throw new Error('No active player staged.');

    const { error: pErr } = await supabase
      .from('players')
      .update({ status: 'unsold', team_id: null, sold_price: null })
      .eq('id', snap.auctionState.active_player_id);
    if (pErr) throw new Error(pErr.message);

    const { error: sErr } = await supabase
      .from('auction_state')
      .update({
        active_player_id: null,
        current_bid: 0,
        highest_bidder_id: null,
        bid_log: [],
      })
      .eq('id', 1);
    if (sErr) throw new Error(sErr.message);
  },

  async requeueAllUnsold(): Promise<void> {
    const { error } = await supabase
      .from('players')
      .update({ status: 'approved', team_id: null, sold_price: null })
      .eq('status', 'unsold');
    if (error) throw new Error(error.message);
  },

  async upsertTeam(input: UpsertTeamInput): Promise<void> {
    if (input.id) {
      const { data: existing } = await supabase
        .from('teams')
        .select('*')
        .eq('id', input.id)
        .single();
      const spent = existing
        ? Math.max(0, (existing as Team).initial_purse - (existing as Team).remaining_purse)
        : 0;
      const { error } = await supabase
        .from('teams')
        .update({
          name: input.name.trim(),
          captain: input.captain.trim(),
          owner: input.owner.trim(),
          color: input.color,
          initial_purse: input.initial_purse,
          remaining_purse: Math.max(0, input.initial_purse - spent),
          required_gk: input.required_gk ?? 0,
          required_outfield: input.required_outfield ?? 0,
          squad_size: input.squad_size,
        })
        .eq('id', input.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from('teams').insert({
        name: input.name.trim(),
        crest_key: 'default',
        captain: input.captain.trim(),
        owner: input.owner.trim(),
        color: input.color,
        initial_purse: input.initial_purse,
        remaining_purse: input.initial_purse,
        required_gk: input.required_gk ?? 0,
        required_outfield: input.required_outfield ?? 0,
        squad_size: input.squad_size,
      });
      if (error) throw new Error(error.message);
    }
  },

  async deleteTeam(teamId: string): Promise<void> {
    const { error } = await supabase.from('teams').delete().eq('id', teamId);
    if (error) throw new Error(error.message);
  },

  async seedDefaultTeams(): Promise<number> {
    const { data: current } = await supabase.from('teams').select('name');
    const existingNames = new Set(
      ((current as { name: string }[]) ?? []).map((t) => t.name.trim().toLowerCase())
    );
    const missing = DEFAULT_FIVE_BUILDING_TEAMS.filter(
      (t) => !existingNames.has(t.name.toLowerCase())
    );
    if (missing.length === 0) return 0;
    const { error } = await supabase.from('teams').insert(missing);
    if (error) throw new Error(error.message);
    return missing.length;
  },

  async syncOfficialRetentions(): Promise<{ teamsUpdated: number; retainedCount: number }> {
    const snap = await this.getSnapshot(false);
    let teamsUpdated = 0;
    let retainedCount = 0;

    for (const team of snap.teams) {
      const entry = Object.entries(OFFICIAL_TEAM_LEADERSHIP).find(
        ([k]) => k.toLowerCase() === team.name.trim().toLowerCase()
      );
      if (!entry) continue;
      const [, leaders] = entry;
      if (team.captain !== leaders.captain || team.owner !== leaders.owner) {
        const { error } = await supabase
          .from('teams')
          .update({ captain: leaders.captain, owner: leaders.owner })
          .eq('id', team.id);
        if (error) {
          throw new Error(
            `${error.message} — If columns are missing, run supabase/retention_migration.sql in Supabase SQL Editor.`
          );
        }
        teamsUpdated += 1;
      }
    }

    for (const player of snap.players) {
      const match = findOfficialRetentionMatch(player, snap.teams);
      if (!match) continue;
      const { error } = await supabase
        .from('players')
        .update({
          status: 'sold',
          team_id: match.team.id,
          sold_price: player.sold_price ?? 0,
          is_retained: true,
          retention_role: match.role,
        })
        .eq('id', player.id);
      if (error) {
        throw new Error(
          `${error.message} — Run supabase/retention_migration.sql in Supabase SQL Editor first.`
        );
      }
      if (snap.auctionState.active_player_id === player.id) {
        await this.stagePlayer(null);
      }
      retainedCount += 1;
    }

    return { teamsUpdated, retainedCount };
  },
};
