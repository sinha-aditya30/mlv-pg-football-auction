export const TEAM_SESSION_KEY = 'mlv_pg_team_bidder_id';

const DEFAULT_TEAM_PINS: Record<string, string> = {
  'parmeshwar-niwas': 'Parmeshwar@2026',
  'shiv-niwas': 'Shiv@2026',
  'ganesh-niwas': 'Ganesh@2026',
  'kartikeya-niwas': 'Kartikeya@2026',
  'shankar-niwas': 'Shankar@2026',
};

function buildDefaultBuildingPin(teamName: string): string {
  const firstToken = teamName.trim().split(/\s+/)[0] || '';
  const clean = firstToken.replace(/[^a-zA-Z0-9]/g, '');
  if (!clean) return 'Team@2026';
  return `${clean.charAt(0).toUpperCase()}${clean.slice(1).toLowerCase()}@2026`;
}

export function getTeamSlug(teamName: string): string {
  return (
    teamName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'team'
  );
}

function parseConfiguredTeamPins(): Record<string, string> {
  const raw = (import.meta.env.VITE_TEAM_PINS as string | undefined)?.trim();
  if (!raw) return {};

  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as Record<string, string>;
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        out[getTeamSlug(k)] = String(v).trim();
      }
      return out;
    } catch {
      return {};
    }
  }

  const map: Record<string, string> = {};
  for (const pair of raw.split(',')) {
    const [k, v] = pair.split(':');
    if (k && v) {
      map[getTeamSlug(k)] = v.trim();
    }
  }
  return map;
}

export function getTeamPin(teamName: string): string {
  const slug = getTeamSlug(teamName);
  const configured = parseConfiguredTeamPins();
  if (configured[slug]) return configured[slug];
  if (DEFAULT_TEAM_PINS[slug]) return DEFAULT_TEAM_PINS[slug];
  return buildDefaultBuildingPin(teamName);
}

export function getTeamBidPath(teamName: string): string {
  return `/bid/${getTeamSlug(teamName)}`;
}
