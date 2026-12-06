import {
  OFFICIAL_TEAM_LEADERSHIP,
  TOURNAMENT_RULES,
  evaluateTeamBidEligibility,
  findOfficialRetentionMatch,
  getEffectiveMinBasePrice,
  getNextMinimumBid,
  mapPositionToCategory,
} from '../lib/rulebook';
import type {
  AuctionSnapshot,
  Player,
  RegisterPlayerInput,
  Team,
} from '../types/auction';
import type { DataProvider, UpsertTeamInput } from './dataProvider';
import { DEFAULT_FIVE_BUILDING_TEAMS, createInitialMockSnapshot } from './mockSeed';

const STORAGE_KEY = 'mlv_football_auction_2026_v1';
const BROADCAST_CHANNEL = 'mlv_football_auction_2026_sync';

function stripPhone(player: Player): Player {
  const { phone: _omitted, ...rest } = player;
  return rest;
}

function readLocalSnapshot(): AuctionSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuctionSnapshot;
      if (parsed && Array.isArray(parsed.players) && Array.isArray(parsed.teams) && parsed.auctionState) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed
  }
  const initial = createInitialMockSnapshot();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function writeLocalSnapshot(snapshot: AuctionSnapshot): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  window.dispatchEvent(new CustomEvent(BROADCAST_CHANNEL));
  if (typeof BroadcastChannel !== 'undefined') {
    const ch = new BroadcastChannel(BROADCAST_CHANNEL);
    ch.postMessage('updated');
    ch.close();
  }
}

export const localProvider: DataProvider = {
  mode: 'local',

  async getSnapshot(includePhone = false): Promise<AuctionSnapshot> {
    const snap = readLocalSnapshot();
    const validBidLog = snap.auctionState.bid_log.filter((entry) => {
      if (entry.entry_type !== 'sold') return true;
      const matching = snap.players.find((p) => p.id === entry.player_id);
      return Boolean(matching && matching.status === 'sold');
    });

    return {
      ...snap,
      players: includePhone ? snap.players : snap.players.map(stripPhone),
      auctionState: {
        ...snap.auctionState,
        bid_log: validBidLog,
      },
    };
  },

  subscribe(onChange: () => void, onStatus?: (status: 'connecting' | 'live' | 'offline') => void): () => void {
    onStatus?.('live');
    const onLocalEvent = () => onChange();
    const onStorageEvent = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) onChange();
    };
    window.addEventListener(BROADCAST_CHANNEL, onLocalEvent);
    window.addEventListener('storage', onStorageEvent);

    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(BROADCAST_CHANNEL);
      ch.onmessage = () => onChange();
    }

    return () => {
      window.removeEventListener(BROADCAST_CHANNEL, onLocalEvent);
      window.removeEventListener('storage', onStorageEvent);
      ch?.close();
    };
  },

  async registerPlayer(input: RegisterPlayerInput): Promise<Player> {
    const snap = readLocalSnapshot();
    if (!input.bypassRegistrationClosed && !snap.auctionState.registration_open) {
      throw new Error('Registration is currently closed by the tournament organizer.');
    }

    const cleanName = input.full_name.trim();
    const cleanBuilding = input.building_name.trim();
    const cleanRoom = input.room_number.trim();
    const cleanPhone = input.phone.trim();

    if (!cleanName || !cleanBuilding || !cleanRoom || !cleanPhone) {
      throw new Error('Full Name, Building, Room Number, and Phone Number are required.');
    }

    const dupNameRoom = snap.players.some(
      (p) =>
        p.full_name.trim().toLowerCase() === cleanName.toLowerCase() &&
        p.room_number.trim().toLowerCase() === cleanRoom.toLowerCase()
    );
    if (dupNameRoom) {
      throw new Error(`${cleanName} (Room ${cleanRoom}) is already registered.`);
    }

    const dupPhone = snap.players.some(
      (p) => p.phone && p.phone.replace(/\D/g, '') === cleanPhone.replace(/\D/g, '')
    );
    if (dupPhone) {
      throw new Error('A player with this phone number is already registered.');
    }

    const newPlayer: Player = {
      id: `p-${Date.now()}`,
      full_name: cleanName,
      building_name: cleanBuilding,
      room_number: cleanRoom,
      phone: cleanPhone,
      squad_category: mapPositionToCategory(input.pitch_position),
      pitch_position: input.pitch_position,
      preferred_foot: input.preferred_foot,
      play_style: input.play_style.trim(),
      bio: input.bio.trim().slice(0, 140),
      crop_mode: input.crop_mode,
      photo_url: input.photoDataUrl,
      base_price: TOURNAMENT_RULES.DEFAULT_BASE_PRICE,
      status: 'pending',
      sold_price: null,
      team_id: null,
      created_at: new Date().toISOString(),
    };

    snap.players.push(newPlayer);
    writeLocalSnapshot(snap);
    return stripPhone(newPlayer);
  },

  async updatePlayer(id: string, patch: Partial<Player>): Promise<void> {
    const snap = readLocalSnapshot();
    const idx = snap.players.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Player not found.');
    snap.players[idx] = { ...snap.players[idx], ...patch };
    writeLocalSnapshot(snap);
  },

  async deletePlayer(id: string): Promise<void> {
    const snap = readLocalSnapshot();
    snap.players = snap.players.filter((p) => p.id !== id);
    if (snap.auctionState.active_player_id === id) {
      snap.auctionState = {
        ...snap.auctionState,
        active_player_id: null,
        current_bid: 0,
        highest_bidder_id: null,
        bid_log: [],
        updated_at: new Date().toISOString(),
      };
    } else if (snap.auctionState.bid_log.some((e) => e.player_id === id)) {
      snap.auctionState = {
        ...snap.auctionState,
        bid_log: snap.auctionState.bid_log.filter((e) => e.player_id !== id),
        updated_at: new Date().toISOString(),
      };
    }
    writeLocalSnapshot(snap);
  },

  async toggleRegistration(open: boolean): Promise<void> {
    const snap = readLocalSnapshot();
    snap.auctionState = {
      ...snap.auctionState,
      registration_open: open,
      updated_at: new Date().toISOString(),
    };
    writeLocalSnapshot(snap);
  },

  async stagePlayer(playerId: string | null): Promise<void> {
    const snap = readLocalSnapshot();
    if (!playerId) {
      snap.auctionState = {
        ...snap.auctionState,
        active_player_id: null,
        current_bid: 0,
        highest_bidder_id: null,
        bid_log: [],
        updated_at: new Date().toISOString(),
      };
      writeLocalSnapshot(snap);
      return;
    }

    const player = snap.players.find((p) => p.id === playerId);
    if (!player) throw new Error('Selected player not found.');

    snap.auctionState = {
      ...snap.auctionState,
      active_player_id: player.id,
      current_bid: Math.max(player.base_price, TOURNAMENT_RULES.DEFAULT_BASE_PRICE),
      highest_bidder_id: null,
      bid_log: [],
      updated_at: new Date().toISOString(),
    };
    writeLocalSnapshot(snap);
  },

  async placeBid(teamId: string, amount: number): Promise<void> {
    const snap = readLocalSnapshot();
    const activePlayer = snap.players.find((p) => p.id === snap.auctionState.active_player_id) ?? null;
    if (!activePlayer) throw new Error('No active player staged on the podium.');

    const team = snap.teams.find((t) => t.id === teamId);
    if (!team) throw new Error('Team not found.');

    const nextMin = getNextMinimumBid(activePlayer, snap.auctionState);
    if (amount !== nextMin) {
      throw new Error(
        `Bid must be exactly ${nextMin} PTS (strict +${TOURNAMENT_RULES.BID_INCREMENT} increment).`
      );
    }

    const minBasePrice = getEffectiveMinBasePrice(snap.players, activePlayer.id);
    const check = evaluateTeamBidEligibility(
      team,
      snap.players,
      activePlayer,
      amount,
      snap.auctionState.highest_bidder_id,
      minBasePrice
    );
    if (!check.eligible) {
      throw new Error(check.reason || 'Team is ineligible for this bid.');
    }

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

    snap.auctionState = {
      ...snap.auctionState,
      current_bid: amount,
      highest_bidder_id: team.id,
      bid_log: [logEntry, ...snap.auctionState.bid_log].slice(0, 20),
      updated_at: new Date().toISOString(),
    };
    writeLocalSnapshot(snap);
  },

  async undoLastBid(): Promise<void> {
    const snap = readLocalSnapshot();
    const activePlayer = snap.players.find((p) => p.id === snap.auctionState.active_player_id) ?? null;
    if (!activePlayer) throw new Error('No active player on podium.');

    const bids = snap.auctionState.bid_log.filter((e) => e.entry_type !== 'sold');
    if (!snap.auctionState.highest_bidder_id && bids.length === 0) {
      throw new Error('No placed bid to undo.');
    }

    const [, ...remaining] = bids;
    const prevBid = remaining[0] ?? null;

    snap.auctionState = {
      ...snap.auctionState,
      current_bid: prevBid
        ? prevBid.amount
        : Math.max(activePlayer.base_price, TOURNAMENT_RULES.DEFAULT_BASE_PRICE),
      highest_bidder_id: prevBid ? prevBid.team_id : null,
      bid_log: remaining,
      updated_at: new Date().toISOString(),
    };
    writeLocalSnapshot(snap);
  },

  async overrideBid(amount: number, resetToOpening: boolean): Promise<void> {
    const snap = readLocalSnapshot();
    const activePlayer = snap.players.find((p) => p.id === snap.auctionState.active_player_id) ?? null;
    if (!activePlayer) throw new Error('No active player on stage.');

    if (resetToOpening) {
      snap.auctionState = {
        ...snap.auctionState,
        current_bid: activePlayer.base_price,
        highest_bidder_id: null,
        bid_log: [],
        updated_at: new Date().toISOString(),
      };
    } else {
      if (amount < activePlayer.base_price) {
        throw new Error(`Override bid cannot be less than base price (${activePlayer.base_price} PTS).`);
      }
      snap.auctionState = {
        ...snap.auctionState,
        current_bid: amount,
        updated_at: new Date().toISOString(),
      };
    }
    writeLocalSnapshot(snap);
  },

  async markSold(): Promise<{ player: Player; team: Team; price: number }> {
    const snap = readLocalSnapshot();
    const playerIdx = snap.players.findIndex((p) => p.id === snap.auctionState.active_player_id);
    const teamIdx = snap.teams.findIndex((t) => t.id === snap.auctionState.highest_bidder_id);

    if (playerIdx === -1 || teamIdx === -1) {
      throw new Error('Cannot mark SOLD without an active player and a leading team.');
    }

    const player = snap.players[playerIdx];
    const team = snap.teams[teamIdx];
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

    snap.players[playerIdx] = {
      ...player,
      status: 'sold',
      sold_price: soldPrice,
      team_id: team.id,
    };
    snap.teams[teamIdx] = {
      ...team,
      remaining_purse: Math.max(0, team.remaining_purse - soldPrice),
    };
    snap.auctionState = {
      ...snap.auctionState,
      active_player_id: null,
      current_bid: 0,
      highest_bidder_id: null,
      bid_log: [soldEntry],
      updated_at: new Date().toISOString(),
    };

    writeLocalSnapshot(snap);
    return {
      player: snap.players[playerIdx],
      team: snap.teams[teamIdx],
      price: soldPrice,
    };
  },

  async markUnsold(): Promise<void> {
    const snap = readLocalSnapshot();
    const playerIdx = snap.players.findIndex((p) => p.id === snap.auctionState.active_player_id);
    if (playerIdx === -1) throw new Error('No active player staged.');

    snap.players[playerIdx] = {
      ...snap.players[playerIdx],
      status: 'unsold',
      team_id: null,
      sold_price: null,
    };
    snap.auctionState = {
      ...snap.auctionState,
      active_player_id: null,
      current_bid: 0,
      highest_bidder_id: null,
      bid_log: [],
      updated_at: new Date().toISOString(),
    };

    writeLocalSnapshot(snap);
  },

  async requeueAllUnsold(): Promise<void> {
    const snap = readLocalSnapshot();
    snap.players = snap.players.map((p) =>
      p.status === 'unsold' ? { ...p, status: 'approved', team_id: null, sold_price: null } : p
    );
    writeLocalSnapshot(snap);
  },

  async upsertTeam(input: UpsertTeamInput): Promise<void> {
    const snap = readLocalSnapshot();
    if (input.id) {
      const idx = snap.teams.findIndex((t) => t.id === input.id);
      if (idx === -1) throw new Error('Team not found.');
      const existing = snap.teams[idx];
      const spent = Math.max(0, existing.initial_purse - existing.remaining_purse);
      snap.teams[idx] = {
        ...existing,
        name: input.name.trim(),
        captain: input.captain.trim(),
        owner: input.owner.trim(),
        color: input.color,
        initial_purse: input.initial_purse,
        remaining_purse: Math.max(0, input.initial_purse - spent),
        required_gk: input.required_gk ?? 0,
        required_outfield: input.required_outfield ?? 0,
        squad_size: input.squad_size,
      };
    } else {
      const newTeam: Team = {
        id: `team-${Date.now()}`,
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
        created_at: new Date().toISOString(),
      };
      snap.teams.push(newTeam);
    }
    writeLocalSnapshot(snap);
  },

  async deleteTeam(teamId: string): Promise<void> {
    const snap = readLocalSnapshot();
    if (snap.players.some((p) => p.team_id === teamId)) {
      throw new Error('Cannot delete a team with assigned players.');
    }
    snap.teams = snap.teams.filter((t) => t.id !== teamId);
    writeLocalSnapshot(snap);
  },

  async seedDefaultTeams(): Promise<number> {
    const snap = readLocalSnapshot();
    const existing = new Set(snap.teams.map((t) => t.name.trim().toLowerCase()));
    const toAdd = DEFAULT_FIVE_BUILDING_TEAMS.filter(
      (t) => !existing.has(t.name.toLowerCase())
    ).map((t, idx) => ({
      ...t,
      id: `team-${Date.now()}-${idx}`,
      created_at: new Date().toISOString(),
    }));
    if (toAdd.length > 0) {
      snap.teams.push(...toAdd);
      writeLocalSnapshot(snap);
    }
    return toAdd.length;
  },

  async syncOfficialRetentions(): Promise<{ teamsUpdated: number; retainedCount: number }> {
    const snap = readLocalSnapshot();
    let teamsUpdated = 0;
    let retainedCount = 0;

    snap.teams = snap.teams.map((t) => {
      const entry = Object.entries(OFFICIAL_TEAM_LEADERSHIP).find(
        ([k]) => k.toLowerCase() === t.name.trim().toLowerCase()
      );
      if (!entry) return t;
      const [, leaders] = entry;
      if (t.captain !== leaders.captain || t.owner !== leaders.owner) {
        teamsUpdated += 1;
      }
      return { ...t, captain: leaders.captain, owner: leaders.owner };
    });

    snap.players = snap.players.map((p) => {
      const match = findOfficialRetentionMatch(p, snap.teams);
      if (!match) return p;
      retainedCount += 1;
      return {
        ...p,
        status: 'sold',
        team_id: match.team.id,
        sold_price: p.sold_price ?? 0,
        is_retained: true,
        retention_role: match.role,
      };
    });

    writeLocalSnapshot(snap);
    return { teamsUpdated, retainedCount };
  },

  async clearLocalDemoData(): Promise<void> {
    const snap = readLocalSnapshot();
    const clearedTeams = snap.teams.map((t) => ({
      ...t,
      remaining_purse: t.initial_purse,
    }));
    writeLocalSnapshot({
      teams: clearedTeams,
      players: [],
      auctionState: {
        id: 1,
        registration_open: true,
        active_player_id: null,
        current_bid: 0,
        highest_bidder_id: null,
        bid_log: [],
        updated_at: new Date().toISOString(),
      },
    });
  },

  async resetDemoData(): Promise<void> {
    const fresh = createInitialMockSnapshot();
    writeLocalSnapshot(fresh);
  },
};
