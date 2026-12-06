import { TOURNAMENT_RULES } from '../lib/rulebook';
import type { AuctionSnapshot, PitchPosition, Player, PreferredFoot, Team } from '../types/auction';

function createJerseyAvatar(
  initials: string,
  accentColor: string,
  positionTag: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
    <defs>
      <radialGradient id="bg" cx="50%" cy="35%" r="70%">
        <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#090814"/>
      </radialGradient>
      <linearGradient id="jersey" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${accentColor}"/>
        <stop offset="100%" stop-color="#0D0C1D"/>
      </linearGradient>
    </defs>
    <rect width="320" height="320" fill="url(#bg)"/>
    <circle cx="160" cy="108" r="46" fill="#1E1B3A" stroke="#EAB308" stroke-width="3"/>
    <path d="M72 288 C72 214, 108 176, 160 176 C212 176, 248 214, 248 288 Z" fill="url(#jersey)" stroke="#EAB308" stroke-width="3"/>
    <text x="160" y="123" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="38" fill="#FEF08A">${initials}</text>
    <rect x="108" y="216" width="104" height="30" rx="15" fill="#090814" fill-opacity="0.82" stroke="${accentColor}" stroke-width="2"/>
    <text x="160" y="236" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="14" fill="#F8FAFC">${positionTag}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_FIVE_BUILDING_TEAMS: Omit<Team, 'id' | 'created_at'>[] = [
  {
    name: 'Parmeshwar Niwas',
    crest_key: 'parmeshwar',
    captain: 'Mayank Raj',
    owner: 'Om Sharma',
    color: '#3B82F6',
    initial_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    remaining_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    required_gk: TOURNAMENT_RULES.REQUIRED_GK,
    required_outfield: TOURNAMENT_RULES.REQUIRED_OUTFIELD,
    squad_size: TOURNAMENT_RULES.SQUAD_SIZE,
  },
  {
    name: 'Shiv Niwas',
    crest_key: 'shiv',
    captain: 'Khushagra',
    owner: 'Ritik Raj',
    color: '#06B6D4',
    initial_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    remaining_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    required_gk: TOURNAMENT_RULES.REQUIRED_GK,
    required_outfield: TOURNAMENT_RULES.REQUIRED_OUTFIELD,
    squad_size: TOURNAMENT_RULES.SQUAD_SIZE,
  },
  {
    name: 'Ganesh Niwas',
    crest_key: 'ganesh',
    captain: 'Ayush Barai',
    owner: 'Nitish',
    color: '#EF4444',
    initial_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    remaining_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    required_gk: TOURNAMENT_RULES.REQUIRED_GK,
    required_outfield: TOURNAMENT_RULES.REQUIRED_OUTFIELD,
    squad_size: TOURNAMENT_RULES.SQUAD_SIZE,
  },
  {
    name: 'Kartikeya Niwas',
    crest_key: 'kartikeya',
    captain: 'Ripon Roy',
    owner: 'Ashish Kumar',
    color: '#10B981',
    initial_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    remaining_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    required_gk: TOURNAMENT_RULES.REQUIRED_GK,
    required_outfield: TOURNAMENT_RULES.REQUIRED_OUTFIELD,
    squad_size: TOURNAMENT_RULES.SQUAD_SIZE,
  },
  {
    name: 'Shankar Niwas',
    crest_key: 'shankar',
    captain: 'Shubham Tiwari',
    owner: 'Nalin',
    color: '#F59E0B',
    initial_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    remaining_purse: TOURNAMENT_RULES.INITIAL_PURSE,
    required_gk: TOURNAMENT_RULES.REQUIRED_GK,
    required_outfield: TOURNAMENT_RULES.REQUIRED_OUTFIELD,
    squad_size: TOURNAMENT_RULES.SQUAD_SIZE,
  },
];

interface SeedPlayerDef {
  id: string;
  full_name: string;
  building_name: string;
  room_number: string;
  phone: string;
  pitch_position: PitchPosition;
  preferred_foot: PreferredFoot;
  play_style: string;
  bio: string;
  base_price: number;
  status: 'approved' | 'pending';
  accent: string;
}

const SEED_PLAYERS: SeedPlayerDef[] = [
  {
    id: 'p-101',
    full_name: 'Aarav Sharma',
    building_name: 'Parmeshwar Niwas',
    room_number: '204',
    phone: '9876543210',
    pitch_position: 'Goalkeeper',
    preferred_foot: 'Right',
    play_style: 'Shot Stopper / Reflex Keeper',
    bio: 'Golden Glove winner MLV 2025 • 4 clean sheets in 7-a-side knockouts',
    base_price: 500,
    status: 'approved',
    accent: '#F59E0B',
  },
  {
    id: 'p-102',
    full_name: 'Kabir Mehta',
    building_name: 'Shiv Niwas',
    room_number: '112',
    phone: '9876543211',
    pitch_position: 'Goalkeeper',
    preferred_foot: 'Left',
    play_style: 'Sweeper Keeper / Long Distribution',
    bio: 'Quick off the line, strong 1v1 saves and accurate throws',
    base_price: 400,
    status: 'approved',
    accent: '#06B6D4',
  },
  {
    id: 'p-103',
    full_name: 'Devansh Kulkarni',
    building_name: 'Ganesh Niwas',
    room_number: '308',
    phone: '9876543212',
    pitch_position: 'Goalkeeper',
    preferred_foot: 'Right',
    play_style: 'Commanding Box / Penalty Specialist',
    bio: 'Saved 3 penalties in inter-hostel winter cup',
    base_price: 400,
    status: 'approved',
    accent: '#EF4444',
  },
  {
    id: 'p-104',
    full_name: 'Rohan Verma',
    building_name: 'Parmeshwar Niwas',
    room_number: '105',
    phone: '9876543213',
    pitch_position: 'Defender',
    preferred_foot: 'Right',
    play_style: 'Ball-Playing Center Back',
    bio: 'Aerial dominance and calm composure building from the back',
    base_price: 500,
    status: 'approved',
    accent: '#3B82F6',
  },
  {
    id: 'p-105',
    full_name: 'Vikram Joshi',
    building_name: 'Kartikeya Niwas',
    room_number: '402',
    phone: '9876543214',
    pitch_position: 'Defender',
    preferred_foot: 'Left',
    play_style: 'Overlapping Wingback',
    bio: 'Relentless stamina on the left flank with whipped crosses',
    base_price: 400,
    status: 'approved',
    accent: '#10B981',
  },
  {
    id: 'p-106',
    full_name: 'Nikhil Rao',
    building_name: 'Shankar Niwas',
    room_number: '219',
    phone: '9876543215',
    pitch_position: 'Defender',
    preferred_foot: 'Right',
    play_style: 'No-Nonsense Stopper / Tackler',
    bio: 'Clean slide tackles and tight man-marking in 7-a-side',
    base_price: 300,
    status: 'approved',
    accent: '#F59E0B',
  },
  {
    id: 'p-107',
    full_name: 'Karan Patel',
    building_name: 'Shiv Niwas',
    room_number: '301',
    phone: '9876543216',
    pitch_position: 'Midfielder',
    preferred_foot: 'Both',
    play_style: 'Deep-Lying Playmaker',
    bio: 'Controls tempo with two-footed switches and through balls',
    base_price: 600,
    status: 'approved',
    accent: '#06B6D4',
  },
  {
    id: 'p-108',
    full_name: 'Siddharth Nair',
    building_name: 'Ganesh Niwas',
    room_number: '214',
    phone: '9876543217',
    pitch_position: 'Midfielder',
    preferred_foot: 'Right',
    play_style: 'Box-to-Box Engine',
    bio: 'High pressing engine, scored 5 goals from midfield last season',
    base_price: 500,
    status: 'approved',
    accent: '#EF4444',
  },
  {
    id: 'p-109',
    full_name: 'Pranav Iyer',
    building_name: 'Kartikeya Niwas',
    room_number: '108',
    phone: '9876543218',
    pitch_position: 'Midfielder',
    preferred_foot: 'Left',
    play_style: 'Attacking Midfielder / Set-Piece Specialist',
    bio: 'Dead-ball specialist • curled free-kicks & tight-space dribbles',
    base_price: 500,
    status: 'approved',
    accent: '#10B981',
  },
  {
    id: 'p-110',
    full_name: 'Arjun Deshmukh',
    building_name: 'Shankar Niwas',
    room_number: '116',
    phone: '9876543219',
    pitch_position: 'Forward',
    preferred_foot: 'Right',
    play_style: 'Clinical Finisher / Striker',
    bio: 'Top scorer 2025 with 11 goals • ruthless inside the D',
    base_price: 700,
    status: 'approved',
    accent: '#F59E0B',
  },
  {
    id: 'p-111',
    full_name: 'Zaid Khan',
    building_name: 'Parmeshwar Niwas',
    room_number: '410',
    phone: '9876543220',
    pitch_position: 'Forward',
    preferred_foot: 'Both',
    play_style: 'Inverted Winger / Pace Threat',
    bio: 'Explosive 1v1 pace on counter-attacks',
    base_price: 500,
    status: 'approved',
    accent: '#3B82F6',
  },
  {
    id: 'p-112',
    full_name: 'Harshvardhan Singh',
    building_name: 'Shiv Niwas',
    room_number: '207',
    phone: '9876543221',
    pitch_position: 'Forward',
    preferred_foot: 'Right',
    play_style: 'Target Forward / Hold-Up Play',
    bio: 'Strong link-up play and long-range strikes',
    base_price: 400,
    status: 'approved',
    accent: '#06B6D4',
  },
  {
    id: 'p-113',
    full_name: 'Yashwant Gowda',
    building_name: 'Ganesh Niwas',
    room_number: '103',
    phone: '9876543222',
    pitch_position: 'Goalkeeper',
    preferred_foot: 'Right',
    play_style: 'Shot Stopper / Reflex Keeper',
    bio: 'Fresh PG entrant • former college district squad keeper',
    base_price: 300,
    status: 'pending',
    accent: '#EF4444',
  },
  {
    id: 'p-114',
    full_name: 'Aditya Bansal',
    building_name: 'Kartikeya Niwas',
    room_number: '315',
    phone: '9876543223',
    pitch_position: 'Defender',
    preferred_foot: 'Right',
    play_style: 'Ball-Playing Center Back',
    bio: 'Calm defender with crisp diagonal passes',
    base_price: 300,
    status: 'pending',
    accent: '#10B981',
  },
  {
    id: 'p-115',
    full_name: 'Ishaan Chatterjee',
    building_name: 'Shankar Niwas',
    room_number: '309',
    phone: '9876543224',
    pitch_position: 'Midfielder',
    preferred_foot: 'Left',
    play_style: 'Box-to-Box Engine',
    bio: 'Tireless runner with high interception rate',
    base_price: 400,
    status: 'pending',
    accent: '#F59E0B',
  },
];

export function createInitialMockSnapshot(): AuctionSnapshot {
  const now = new Date().toISOString();

  const teams: Team[] = DEFAULT_FIVE_BUILDING_TEAMS.map((t, idx) => ({
    ...t,
    id: `team-${idx + 1}`,
    created_at: now,
  }));

  const players: Player[] = SEED_PLAYERS.map((p, idx) => {
    const initials = p.full_name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    const posShort =
      p.pitch_position === 'Goalkeeper'
        ? 'GK'
        : p.pitch_position === 'Defender'
          ? 'DEF'
          : p.pitch_position === 'Midfielder'
            ? 'MID'
            : 'FWD';

    return {
      id: p.id,
      full_name: p.full_name,
      building_name: p.building_name,
      room_number: p.room_number,
      phone: p.phone,
      squad_category: p.pitch_position === 'Goalkeeper' ? 'Goalkeeper' : 'Outfield',
      pitch_position: p.pitch_position,
      preferred_foot: p.preferred_foot,
      play_style: p.play_style,
      bio: p.bio,
      crop_mode: 'circle',
      photo_url: createJerseyAvatar(initials, p.accent, posShort),
      base_price: TOURNAMENT_RULES.DEFAULT_BASE_PRICE,
      status: p.status,
      sold_price: null,
      team_id: null,
      created_at: new Date(Date.now() - (20 - idx) * 60000).toISOString(),
    };
  });

  return {
    teams,
    players,
    auctionState: {
      id: 1,
      registration_open: true,
      active_player_id: null,
      current_bid: 0,
      highest_bidder_id: null,
      bid_log: [],
      updated_at: now,
    },
  };
}
