export type SquadCategory = 'Goalkeeper' | 'Outfield';

export type PitchPosition = 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Forward';

export type PreferredFoot = 'Right' | 'Left' | 'Both';

export type CropMode = 'circle' | 'square';

export type PlayerStatus = 'pending' | 'approved' | 'sold' | 'unsold';

export type BuildingCrestKey =
  | 'parmeshwar'
  | 'shiv'
  | 'ganesh'
  | 'new'
  | 'mess'
  | 'kartikeya'
  | 'shankar'
  | 'default';

export const REGISTRATION_BUILDING_OPTIONS = [
  'Parmeshwar Niwas',
  'Shiv Niwas',
  'Ganesh Niwas',
  'Kartikeya Niwas',
  'Shankar Niwas',
  'Others',
] as const;

export type RegistrationBuildingOption = (typeof REGISTRATION_BUILDING_OPTIONS)[number];

export type DataProviderMode = 'local' | 'supabase';

export type RetentionRole = 'Captain' | 'Owner';

export interface Player {
  id: string;
  full_name: string;
  building_name: string;
  room_number: string;
  phone?: string | null;
  squad_category: SquadCategory;
  pitch_position: PitchPosition;
  preferred_foot: PreferredFoot;
  play_style: string;
  bio: string;
  crop_mode: CropMode;
  photo_url: string | null;
  base_price: number;
  status: PlayerStatus;
  sold_price: number | null;
  is_retained?: boolean;
  retention_role?: RetentionRole | null;
  team_id: string | null;
  created_at: string;
}

export type PublicPlayer = Omit<Player, 'phone'>;

export interface Team {
  id: string;
  name: string;
  crest_key: BuildingCrestKey;
  captain: string;
  owner: string;
  color: string;
  initial_purse: number;
  remaining_purse: number;
  required_gk: number;
  required_outfield: number;
  squad_size: number;
  created_at: string;
}

export interface BidLogEntry {
  id: string;
  entry_type?: 'bid' | 'sold';
  player_id: string;
  player_name: string;
  team_id: string;
  team_name: string;
  team_color: string;
  amount: number;
  timestamp: string;
}

export interface AuctionState {
  id: number;
  registration_open: boolean;
  active_player_id: string | null;
  current_bid: number;
  highest_bidder_id: string | null;
  bid_log: BidLogEntry[];
  updated_at: string;
}

export interface AuctionSnapshot {
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
}

export interface RegisterPlayerInput {
  full_name: string;
  building_name: string;
  room_number: string;
  phone: string;
  pitch_position: PitchPosition;
  preferred_foot: PreferredFoot;
  play_style: string;
  bio: string;
  crop_mode: CropMode;
  photoDataUrl: string | null;
  photoBlob: Blob | null;
  photoFilePath: string | null;
  bypassRegistrationClosed?: boolean;
}

export interface TeamQuotaSummary {
  team: Team;
  squadPlayers: Player[];
  gkCount: number;
  outfieldCount: number;
  totalCount: number;
  remainingGK: number;
  remainingOutfield: number;
  remainingSlots: number;
  isComplete: boolean;
  needsMandatoryAttention: boolean;
  maxAllowedBid: number;
}

export interface TeamBidEligibility {
  eligible: boolean;
  reason: string | null;
  maxAllowedBid: number;
  reservedPurse: number;
  isAlreadyHighestBidder: boolean;
  summary: TeamQuotaSummary;
}
