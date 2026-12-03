import type { Player, Team } from '../types/auction';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportPlayersToCsv(
  players: Player[],
  teams: Team[],
  options: { includePhone?: boolean } = { includePhone: true }
): void {
  const includePhone = options.includePhone ?? true;
  const teamMap = new Map(teams.map((t) => [t.id, t.name]));

  const headers = [
    'ID',
    'Full Name',
    'Building Name',
    'Room Number',
    ...(includePhone ? ['Phone'] : []),
    'Squad Category',
    'Pitch Position',
    'Preferred Foot',
    'Playing Style',
    'Bio',
    'Base Price',
    'Status',
    'Sold Price',
    'Auction Team',
    'Created At',
  ];

  const rows = players.map((p) => [
    p.id,
    p.full_name,
    p.building_name,
    p.room_number,
    ...(includePhone ? [p.phone ?? ''] : []),
    p.squad_category,
    p.pitch_position,
    p.preferred_foot,
    p.play_style,
    p.bio,
    p.base_price,
    p.status,
    p.sold_price ?? '',
    p.team_id ? teamMap.get(p.team_id) ?? p.team_id : '',
    p.created_at,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `mlv-football-auction-2026-${includePhone ? 'admin' : 'public'}-${dateTag}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
