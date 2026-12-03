import type {
  AuctionState,
  BidLogEntry,
  PitchPosition,
  Player,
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
  REQUIRED_GK: 2,
  REQUIRED_OUTFIELD: 8,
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
  'New Building',
  'Mess Building',
] as const;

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
    title: 'Exact 10-Player Squad Mandate',
    summary: 'Every participating building must finish with exactly 10 players.',
    details:
      'No team may finish below or above 10 players. Bidding locks automatically once a building reaches 10/10 squad capacity.',
  },
  {
    number: 2,
    title: '2 Goalkeepers + 8 Outfield Composition',
    summary: 'Squads must contain exactly 2 Goalkeepers and 8 Outfield Players.',
    details:
      'Teams with 2 Goalkeepers cannot bid on additional Goalkeepers, and teams with 8 Outfield players must reserve their remaining slots exclusively for Goalkeepers.',
  },
  {
    number: 3,
    title: '5 Buildings • 7-a-Side Tournament Format',
    summary: '5 MLV PG buildings compete in the Season 2026 7-a-Side Championship.',
    details:
      'Matchday starting 7 consists of 1 Goalkeeper + 6 Outfield players drawn from each building’s 10-player auction roster.',
  },
  {
    number: 4,
    title: '10,000-Point Purse & 100/Slot Reserve Guardrail',
    summary: 'Each building starts with 10,000 points and reserves 100 pts per remaining slot.',
    details:
      'At 0/10 players, 9 × 100 = 900 points are reserved (Max Bid: 9,100 PTS). No bid may exceed remaining purse or leave a building unable to fill remaining mandatory slots.',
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
    title: 'Unsold Pool & Quota Compliance',
    summary: 'Unbid players move to Unsold; mandatory quotas are tracked live.',
    details:
      'Unsold players can be re-queued by the auctioneer. Any building with unfilled GK or Outfield quotas is flagged clearly until compliant.',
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
  availablePoolCount = 0,
  minBasePrice: number = TOURNAMENT_RULES.MIN_SLOT_RESERVE
): TeamQuotaSummary {
  const squadPlayers = players.filter((p) => p.team_id === team.id && p.status === 'sold');
  const gkCount = squadPlayers.filter((p) => p.squad_category === 'Goalkeeper').length;
  const outfieldCount = squadPlayers.filter((p) => p.squad_category === 'Outfield').length;
  const totalCount = squadPlayers.length;

  const remainingGK = Math.max(0, team.required_gk - gkCount);
  const remainingOutfield = Math.max(0, team.required_outfield - outfieldCount);
  const remainingSlots = Math.max(0, team.squad_size - totalCount);
  const isComplete = remainingSlots === 0 && remainingGK === 0 && remainingOutfield === 0;

  const remainingSlotsAfterNext = Math.max(0, remainingSlots - 1);
  const maxAllowedBid =
    remainingSlots === 0
      ? 0
      : Math.max(0, team.remaining_purse - remainingSlotsAfterNext * minBasePrice);

  const nearEnd = availablePoolCount > 0 && availablePoolCount <= 15;
  const needsMandatoryAttention =
    !isComplete && (nearEnd || (remainingGK > 0 && remainingSlots <= remainingGK + 1));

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
  const remainingSlotsAfterThisBuy = Math.max(0, summary.remainingSlots - 1);
  const reservedPurse = remainingSlotsAfterThisBuy * minBasePrice;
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

  if (activePlayer.squad_category === 'Goalkeeper') {
    if (summary.remainingGK <= 0) {
      return {
        eligible: false,
        reason: `GK quota full (${summary.gkCount}/${team.required_gk})`,
        maxAllowedBid: 0,
        reservedPurse,
        isAlreadyHighestBidder,
        summary,
      };
    }
    const slotsAvailableAfterOutfield = summary.remainingSlots - summary.remainingOutfield;
    if (slotsAvailableAfterOutfield <= 0) {
      return {
        eligible: false,
        reason: `Reserve remaining slots for ${summary.remainingOutfield} Outfield`,
        maxAllowedBid: 0,
        reservedPurse,
        isAlreadyHighestBidder,
        summary,
      };
    }
  } else {
    if (summary.remainingOutfield <= 0) {
      return {
        eligible: false,
        reason: `Outfield quota full (${summary.outfieldCount}/${team.required_outfield})`,
        maxAllowedBid: 0,
        reservedPurse,
        isAlreadyHighestBidder,
        summary,
      };
    }
    const slotsAvailableAfterGK = summary.remainingSlots - summary.remainingGK;
    if (slotsAvailableAfterGK <= 0) {
      return {
        eligible: false,
        reason: `Must reserve slot(s) for ${summary.remainingGK} GK`,
        maxAllowedBid: 0,
        reservedPurse,
        isAlreadyHighestBidder,
        summary,
      };
    }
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

  if (bidAmount > maxAllowedBid) {
    return {
      eligible: false,
      reason: `Must reserve ${reservedPurse.toLocaleString()} pts for ${remainingSlotsAfterThisBuy} slot(s)`,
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
