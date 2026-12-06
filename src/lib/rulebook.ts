import type {
  AuctionState,
  BidLogEntry,
  PitchPosition,
  Player,
  RetentionRole,
  SquadCategory,
  Team,
  TeamBidEligibility,
  TeamQuotaSummary,
} from '../types/auction';

export const TOURNAMENT_RULES = {
  TEAMS_COUNT: 5,
  FORMAT_LABEL: '7-a-Side',
  INITIAL_PURSE: 10000,
  SQUAD_SIZE: 10,
  REQUIRED_GK: 0,
  REQUIRED_OUTFIELD: 0,
  MIN_BID_INCREMENT: 100,
  BID_INCREMENT: 100,
  MIN_BASE_PRICE: 100,
  DEFAULT_BASE_PRICE: 100,
  MIN_SLOT_RESERVE: 100,
} as const;

export const BUILDING_NAMES = [
  'Parmeshwar Niwas',
  'Shiv Niwas',
  'Ganesh Niwas',
  'Kartikeya Niwas',
  'Shankar Niwas',
] as const;

export const OFFICIAL_TEAM_LEADERSHIP: Record<string, { captain: string; owner: string }> = {
  'Parmeshwar Niwas': { captain: 'Mayank Raj', owner: 'Om Sharma' },
  'Shiv Niwas': { captain: 'Khushagra', owner: 'Ritik Raj' },
  'Ganesh Niwas': { captain: 'Ayush Barai', owner: 'Nitish' },
  'Kartikeya Niwas': { captain: 'Ripon Roy', owner: 'Ashish Kumar' },
  'Shankar Niwas': { captain: 'Shubham Tiwari', owner: 'Nalin' },
};

function matchesLeaderName(player: Player, leaderName: string, buildingName: string): boolean {
  const pName = player.full_name.trim().toLowerCase();
  const target = leaderName.trim().toLowerCase();
  if (!pName || !target) return false;
  if (pName === target) return true;
  // For single-word names (e.g. Khushagra, Nitish, Nalin), also match first token within their building
  if (!target.includes(' ') && player.building_name.trim().toLowerCase() === buildingName.toLowerCase()) {
    return pName.startsWith(`${target} `);
  }
  return false;
}

export function findOfficialRetentionMatch(
  player: Player,
  teams: Team[]
): { team: Team; role: RetentionRole } | null {
  for (const [buildingName, leaders] of Object.entries(OFFICIAL_TEAM_LEADERSHIP)) {
    const team = teams.find((t) => t.name.trim().toLowerCase() === buildingName.toLowerCase());
    if (!team) continue;
    if (matchesLeaderName(player, leaders.captain, buildingName)) {
      return { team, role: 'Captain' };
    }
    if (matchesLeaderName(player, leaders.owner, buildingName)) {
      return { team, role: 'Owner' };
    }
  }
  return null;
}

export const PLAYING_STYLES_BY_POSITION: Record<PitchPosition, string[]> = {
  Goalkeeper: [
    'Shot Stopper / Reflex Keeper',
    'Sweeper Keeper / Long Distribution',
    'Commanding Box / Penalty Specialist',
  ],
  Defender: [
    'Ball-Playing Center Back',
    'Overlapping Wingback',
    'No-Nonsense Stopper / Tackler',
  ],
  Midfielder: [
    'Box-to-Box Engine',
    'Deep-Lying Playmaker',
    'Attacking Midfielder / Set-Piece Specialist',
  ],
  Forward: [
    'Clinical Finisher / Striker',
    'Inverted Winger / Pace Threat',
    'Target Forward / Hold-Up Play',
  ],
};

export function mapPositionToCategory(position: PitchPosition): SquadCategory {
  return position === 'Goalkeeper' ? 'Goalkeeper' : 'Outfield';
}

export interface OfficialRuleItem {
  number: number;
  title: string;
  summary: string;
  details: string;
}

export const OFFICIAL_RULES_LIST: OfficialRuleItem[] = [
  {
    number: 1,
    title: 'Up to 10-Player Squad Cap',
    summary: 'Every participating building may build a squad of up to 10 players.',
    details:
      'Teams can acquire up to 10 players with no mandatory role or goalkeeper quota. Bidding locks automatically once a building reaches 10/10 squad capacity.',
  },
  {
    number: 2,
    title: 'Open Position Drafting (No Role Quota)',
    summary: 'Teams can freely sign Goalkeepers, Defenders, Midfielders, or Forwards in any mix.',
    details:
      'There is no compulsory goalkeeper or outfield quota. Captains and owners can bid on any available player regardless of position.',
  },
  {
    number: 3,
    title: '5 Buildings • 7-a-Side Tournament Format',
    summary: '5 MLV PG buildings compete in the Season 2026 7-a-Side Championship.',
    details:
      'Matchday starting 7 players are drawn from each building’s auction roster (up to 10 players per squad).',
  },
  {
    number: 4,
    title: '10,000-Point Purse Limit',
    summary: 'Each building starts with 10,000 points for the auction.',
    details:
      'Bidding is validated strictly against each team’s remaining purse balance and 10-player squad cap.',
  },
  {
    number: 5,
    title: '100-Pt Base, Strict +100 Step & Non-Withdrawable Bids',
    summary: 'Bidding opens at 100-pt base price and advances strictly by +100 points per bid.',
    details:
      'Multi-jump bids are disabled. Once a bid is placed and confirmed on a building, it is final and cannot be withdrawn; Undo/Override is reserved strictly for accidental misclicks.',
  },
  {
    number: 6,
    title: 'Unsold Pool & Live Squad Tracking',
    summary: 'Unbid players move to Unsold; squad counts and purses sync live.',
    details:
      'Unsold players can be re-queued by the auctioneer for Round 2 bidding at any time.',
  },
];

export function getEffectiveMinBasePrice(players: Player[], activePlayerId?: string | null): number {
  const pool = players.filter(
    (p) =>
      p.id !== activePlayerId &&
      (p.status === 'approved' || p.status === 'unsold') &&
      p.base_price >= TOURNAMENT_RULES.MIN_SLOT_RESERVE
  );
  if (pool.length === 0) {
    return TOURNAMENT_RULES.MIN_SLOT_RESERVE;
  }
  return Math.max(TOURNAMENT_RULES.MIN_SLOT_RESERVE, Math.min(...pool.map((p) => p.base_price)));
}

export function getTeamQuotaSummary(
  team: Team,
  players: Player[],
  _availablePoolCount = 0,
  _minBasePrice: number = TOURNAMENT_RULES.MIN_SLOT_RESERVE
): TeamQuotaSummary {
  const squadPlayers = players.filter((p) => p.team_id === team.id && p.status === 'sold');
  const gkCount = squadPlayers.filter((p) => p.squad_category === 'Goalkeeper').length;
  const outfieldCount = squadPlayers.filter((p) => p.squad_category === 'Outfield').length;
  const totalCount = squadPlayers.length;

  const remainingGK = 0;
  const remainingOutfield = 0;
  const remainingSlots = Math.max(0, team.squad_size - totalCount);
  const isComplete = remainingSlots === 0;
  const maxAllowedBid = remainingSlots === 0 ? 0 : team.remaining_purse;
  const needsMandatoryAttention = false;

  return {
    team,
    squadPlayers,
    gkCount,
    outfieldCount,
    totalCount,
    remainingGK,
    remainingOutfield,
    remainingSlots,
    isComplete,
    needsMandatoryAttention,
    maxAllowedBid,
  };
}

export function getNextMinimumBid(activePlayer: Player | null, state: AuctionState | null): number {
  if (!activePlayer) return TOURNAMENT_RULES.DEFAULT_BASE_PRICE;
  const openingMin = Math.max(activePlayer.base_price, TOURNAMENT_RULES.MIN_BASE_PRICE);
  if (!state || !state.highest_bidder_id || state.current_bid === 0) {
    return openingMin;
  }
  return Math.max(state.current_bid, openingMin) + TOURNAMENT_RULES.BID_INCREMENT;
}

export function evaluateTeamBidEligibility(
  team: Team,
  players: Player[],
  activePlayer: Player | null,
  bidAmount: number,
  highestBidderId: string | null,
  minBasePrice: number
): TeamBidEligibility {
  const availableCount = players.filter(
    (p) => p.status === 'approved' || p.status === 'unsold'
  ).length;
  const summary = getTeamQuotaSummary(team, players, availableCount, minBasePrice);
  const isAlreadyHighestBidder = Boolean(highestBidderId && highestBidderId === team.id);
  const reservedPurse = 0;
  const maxAllowedBid = summary.maxAllowedBid;

  if (!activePlayer) {
    return {
      eligible: false,
      reason: 'No active player on podium',
      maxAllowedBid,
      reservedPurse,
      isAlreadyHighestBidder,
      summary,
    };
  }

  if (summary.remainingSlots <= 0 || summary.totalCount >= team.squad_size) {
    return {
      eligible: false,
      reason: `Squad full (${summary.totalCount}/${team.squad_size})`,
      maxAllowedBid: 0,
      reservedPurse: 0,
      isAlreadyHighestBidder,
      summary,
    };
  }

  if (isAlreadyHighestBidder) {
    return {
      eligible: false,
      reason: 'Already leading bid',
      maxAllowedBid,
      reservedPurse,
      isAlreadyHighestBidder,
      summary,
    };
  }

  if (bidAmount > team.remaining_purse) {
    return {
      eligible: false,
      reason: `Exceeds purse (${team.remaining_purse.toLocaleString()} pts)`,
      maxAllowedBid,
      reservedPurse,
      isAlreadyHighestBidder,
      summary,
    };
  }

  return {
    eligible: true,
    reason: null,
    maxAllowedBid,
    reservedPurse,
    isAlreadyHighestBidder,
    summary,
  };
}

export function formatPoints(amount: number | null | undefined): string {
  return `${(amount ?? 0).toLocaleString('en-IN')} PTS`;
}

/**
 * Returns the latest sold banner entry only if the corresponding player still exists
 * with status === 'sold' in the players list (prevents ghost SOLD banners if test rows are deleted).
 */
export function getLatestValidSoldEntry(
  players: Player[],
  auctionState: AuctionState
): BidLogEntry | null {
  if (auctionState.active_player_id) return null;
  const entry = auctionState.bid_log[0];
  if (!entry || entry.entry_type !== 'sold') return null;
  const matchingPlayer = players.find((p) => p.id === entry.player_id);
  if (!matchingPlayer || matchingPlayer.status !== 'sold') return null;
  return entry;
}
