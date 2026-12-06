import type {
  AuctionSnapshot,
  DataProviderMode,
  Player,
  RegisterPlayerInput,
  Team,
} from '../types/auction';

export interface UpsertTeamInput {
  id?: string;
  name: string;
  captain: string;
  owner: string;
  color: string;
  initial_purse: number;
  required_gk?: number;
  required_outfield?: number;
  squad_size: number;
}

export type RealtimeStatus = 'connecting' | 'live' | 'offline';

export interface DataProvider {
  readonly mode: DataProviderMode;
  getSnapshot(includePhone?: boolean): Promise<AuctionSnapshot>;
  subscribe(onChange: () => void, onStatus?: (status: RealtimeStatus) => void): () => void;
  registerPlayer(input: RegisterPlayerInput): Promise<Player>;
  updatePlayer(id: string, patch: Partial<Player>): Promise<void>;
  deletePlayer(id: string): Promise<void>;
  toggleRegistration(open: boolean): Promise<void>;
  stagePlayer(playerId: string | null): Promise<void>;
  placeBid(teamId: string, amount: number): Promise<void>;
  undoLastBid(): Promise<void>;
  overrideBid(amount: number, resetToOpening: boolean): Promise<void>;
  markSold(): Promise<{ player: Player; team: Team; price: number }>;
  markUnsold(): Promise<void>;
  requeueAllUnsold(): Promise<void>;
  upsertTeam(input: UpsertTeamInput): Promise<void>;
  deleteTeam(teamId: string): Promise<void>;
  seedDefaultTeams(): Promise<number>;
  syncOfficialRetentions(): Promise<{ teamsUpdated: number; retainedCount: number }>;
  clearLocalDemoData?(): Promise<void>;
  resetDemoData?(): Promise<void>;
}
