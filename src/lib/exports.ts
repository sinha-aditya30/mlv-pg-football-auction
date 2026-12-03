import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { Player, Team } from '../types/auction';
import { getEffectiveMinBasePrice, getTeamQuotaSummary } from './rulebook';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function slugify(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'team'
  );
}

function sanitizeSheetName(name: string, used: Set<string>): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, '').trim().slice(0, 31) || 'Sheet';
  let candidate = cleaned;
  let n = 2;
  while (used.has(candidate)) {
    const suffix = ` (${n})`;
    candidate = `${cleaned.slice(0, 31 - suffix.length)}${suffix}`;
    n += 1;
  }
  used.add(candidate);
  return candidate;
}

function getDateTag(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * 1. Complete Multi-Section CSV (5-building summary + full player registry with phone numbers)
 */
export function exportCompleteCsv(players: Player[], teams: Team[]): void {
  const teamMap = new Map(teams.map((t) => [t.id, t.name]));
  const minBase = getEffectiveMinBasePrice(players, null);
  const avail = players.filter((p) => p.status === 'approved' || p.status === 'unsold').length;

  const lines: string[][] = [
    ['MLV PG FOOTBALL AUCTION — SEASON 2026 (7-A-SIDE) — COMPLETE ADMIN EXPORT'],
    ['Generated At', new Date().toISOString()],
    [],
    ['SECTION 1: 5 BUILDING TEAMS SUMMARY'],
    [
      'Building / Team',
      'Captain',
      'Initial Purse',
      'Total Spent',
      'Remaining Purse',
      'Max Bid',
      'GK (Req 2)',
      'Outfield (Req 8)',
      'Total Squad (Req 10)',
      'Compliance',
    ],
  ];

  for (const team of teams) {
    const s = getTeamQuotaSummary(team, players, avail, minBase);
    const spent = Math.max(0, team.initial_purse - team.remaining_purse);
    lines.push([
      team.name,
      team.captain || 'TBA',
      String(team.initial_purse),
      String(spent),
      String(team.remaining_purse),
      String(s.maxAllowedBid),
      `${s.gkCount}/${team.required_gk}`,
      `${s.outfieldCount}/${team.required_outfield}`,
      `${s.totalCount}/${team.squad_size}`,
      s.isComplete ? 'COMPLIANT' : `NEEDS ${s.remainingGK} GK, ${s.remainingOutfield} OUT`,
    ]);
  }

  lines.push(
    [],
    ['SECTION 2: ALL PLAYER RECORDS (ADMIN - INCLUDES PRIVATE CONTACT)'],
    [
      'ID',
      'Full Name',
      'Building Name',
      'Room Number',
      'Phone',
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
    ]
  );

  for (const p of players) {
    lines.push([
      p.id,
      p.full_name,
      p.building_name,
      p.room_number,
      p.phone ?? '',
      p.squad_category,
      p.pitch_position,
      p.preferred_foot,
      p.play_style,
      p.bio,
      String(p.base_price),
      p.status,
      p.sold_price != null ? String(p.sold_price) : '',
      p.team_id ? teamMap.get(p.team_id) ?? p.team_id : '',
      p.created_at,
    ]);
  }

  const csvContent = lines.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  downloadBlob(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    `mlv-football-2026-complete-${getDateTag()}.csv`
  );
}

/**
 * 2. Complete Multi-Sheet Excel (.xlsx)
 */
export function exportCompleteExcel(players: Player[], teams: Team[]): void {
  const wb = XLSX.utils.book_new();
  const usedSheets = new Set<string>();
  const teamMap = new Map(teams.map((t) => [t.id, t.name]));
  const minBase = getEffectiveMinBasePrice(players, null);
  const avail = players.filter((p) => p.status === 'approved' || p.status === 'unsold').length;

  // Sheet 1: Squad Summaries
  const summaryRows = teams.map((team) => {
    const s = getTeamQuotaSummary(team, players, avail, minBase);
    return {
      Building: team.name,
      Captain: team.captain || 'TBA',
      'Initial Purse': team.initial_purse,
      'Total Spent': Math.max(0, team.initial_purse - team.remaining_purse),
      'Remaining Purse': team.remaining_purse,
      'Max Bid': s.maxAllowedBid,
      GK: `${s.gkCount}/${team.required_gk}`,
      Outfield: `${s.outfieldCount}/${team.required_outfield}`,
      'Squad Total': `${s.totalCount}/${team.squad_size}`,
      Status: s.isComplete ? 'COMPLIANT' : `Needs ${s.remainingGK} GK, ${s.remainingOutfield} OUT`,
    };
  });
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(summaryRows),
    sanitizeSheetName('Squad Summaries', usedSheets)
  );

  // Sheet 2: All Players (Admin)
  const playerRows = players.map((p) => ({
    'Full Name': p.full_name,
    'Building Name': p.building_name,
    'Room Number': p.room_number,
    Phone: p.phone ?? '',
    'Squad Category': p.squad_category,
    'Pitch Position': p.pitch_position,
    'Preferred Foot': p.preferred_foot,
    'Playing Style': p.play_style,
    Bio: p.bio,
    'Base Price': p.base_price,
    Status: p.status.toUpperCase(),
    'Sold Price': p.sold_price ?? '',
    'Auction Team': p.team_id ? teamMap.get(p.team_id) ?? '' : '',
  }));
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(playerRows),
    sanitizeSheetName('All Players (Admin)', usedSheets)
  );

  // Per-building sheets
  for (const team of teams) {
    const squad = players.filter((p) => p.team_id === team.id && p.status === 'sold');
    const squadRows =
      squad.length > 0
        ? squad.map((p, idx) => ({
            '#': idx + 1,
            'Full Name': p.full_name,
            Category: p.squad_category,
            Position: p.pitch_position,
            'Preferred Foot': p.preferred_foot,
            'Home Building': p.building_name,
            Room: p.room_number,
            Phone: p.phone ?? '',
            'Sold Price': p.sold_price ?? 0,
          }))
        : [
            {
              '#': '-',
              'Full Name': `No players assigned to ${team.name} yet.`,
              Category: '',
              Position: '',
              'Preferred Foot': '',
              'Home Building': '',
              Room: '',
              Phone: '',
              'Sold Price': '',
            },
          ];
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(squadRows),
      sanitizeSheetName(team.name, usedSheets)
    );
  }

  XLSX.writeFile(wb, `mlv-football-2026-complete-${getDateTag()}.xlsx`);
}

/**
 * 3. Complete Formatted PDF Report
 */
export function exportCompletePdf(players: Player[], teams: Team[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const minBase = getEffectiveMinBasePrice(players, null);
  const avail = players.filter((p) => p.status === 'approved' || p.status === 'unsold').length;

  doc.setFillColor(13, 12, 29);
  doc.rect(0, 0, 595, 76, 'F');
  doc.setTextColor(250, 204, 21);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('MLV PG FOOTBALL AUCTION — SEASON 2026 (7-A-SIDE)', 36, 34);
  doc.setTextColor(203, 213, 225);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Complete Official Admin Report • Generated ${new Date().toLocaleString()} • 10,000 Purse • 2 GK + 8 Outfield`,
    36,
    54
  );

  // Summary Table
  autoTable(doc, {
    startY: 92,
    head: [['Building Team', 'Captain', 'Remaining', 'Spent', 'GK', 'Outfield', 'Total', 'Status']],
    body: teams.map((team) => {
      const s = getTeamQuotaSummary(team, players, avail, minBase);
      const spent = Math.max(0, team.initial_purse - team.remaining_purse);
      return [
        team.name,
        team.captain || 'TBA',
        `${team.remaining_purse.toLocaleString()}`,
        `${spent.toLocaleString()}`,
        `${s.gkCount}/${team.required_gk}`,
        `${s.outfieldCount}/${team.required_outfield}`,
        `${s.totalCount}/${team.squad_size}`,
        s.isComplete ? 'Compliant' : `Needs ${s.remainingGK} GK, ${s.remainingOutfield} OUT`,
      ];
    }),
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [127, 29, 29], textColor: [254, 240, 138] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  // Each Building Roster
  for (const team of teams) {
    const s = getTeamQuotaSummary(team, players, avail, minBase);
    const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
    let nextY = lastY + 20;
    if (nextY > 740) {
      doc.addPage();
      nextY = 40;
    }

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(
      `${team.name} — Roster (${s.totalCount}/${team.squad_size}) | Purse: ${team.remaining_purse.toLocaleString()} Pts`,
      36,
      nextY
    );

    autoTable(doc, {
      startY: nextY + 6,
      head: [['#', 'Player Name', 'Category', 'Position', 'Foot', 'Home Building / Room', 'Phone', 'Sold Price']],
      body:
        s.squadPlayers.length > 0
          ? s.squadPlayers.map((p, idx) => [
              String(idx + 1),
              p.full_name,
              p.squad_category,
              p.pitch_position,
              p.preferred_foot,
              `${p.building_name} • ${p.room_number}`,
              p.phone ?? '-',
              `${(p.sold_price ?? 0).toLocaleString()} Pts`,
            ])
          : [['-', `No players assigned to ${team.name} yet.`, '', '', '', '', '', '-']],
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
    });
  }

  doc.save(`mlv-football-2026-complete-report-${getDateTag()}.pdf`);
}

/**
 * 4. Per-Building CSV Roster
 */
export function exportTeamCsv(team: Team, players: Player[]): void {
  const minBase = getEffectiveMinBasePrice(players, null);
  const avail = players.filter((p) => p.status === 'approved' || p.status === 'unsold').length;
  const s = getTeamQuotaSummary(team, players, avail, minBase);
  const spent = Math.max(0, team.initial_purse - team.remaining_purse);

  const lines: string[][] = [
    [`${team.name} — SYNCED ROSTER (${s.totalCount}/${team.squad_size})`],
    [
      'Captain',
      team.captain || 'TBA',
      'Remaining Purse',
      String(team.remaining_purse),
      'Total Spent',
      String(spent),
      'Max Bid',
      String(s.maxAllowedBid),
      'Quotas',
      `GK ${s.gkCount}/${team.required_gk}, Outfield ${s.outfieldCount}/${team.required_outfield}`,
    ],
    [],
    ['#', 'Full Name', 'Category', 'Position', 'Preferred Foot', 'Home Building', 'Room', 'Phone', 'Sold Price'],
  ];

  s.squadPlayers.forEach((p, idx) => {
    lines.push([
      String(idx + 1),
      p.full_name,
      p.squad_category,
      p.pitch_position,
      p.preferred_foot,
      p.building_name,
      p.room_number,
      p.phone ?? '',
      String(p.sold_price ?? 0),
    ]);
  });

  const csvContent = lines.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  downloadBlob(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    `${slugify(team.name)}-roster-${getDateTag()}.csv`
  );
}

/**
 * 5. Per-Building Excel (.xlsx) Roster
 */
export function exportTeamExcel(team: Team, players: Player[]): void {
  const minBase = getEffectiveMinBasePrice(players, null);
  const avail = players.filter((p) => p.status === 'approved' || p.status === 'unsold').length;
  const s = getTeamQuotaSummary(team, players, avail, minBase);
  const spent = Math.max(0, team.initial_purse - team.remaining_purse);

  const wb = XLSX.utils.book_new();
  const used = new Set<string>();

  const summaryRows = [
    {
      Team: team.name,
      Captain: team.captain || 'TBA',
      'Initial Purse': team.initial_purse,
      'Total Spent': spent,
      'Remaining Purse': team.remaining_purse,
      'Max Bid': s.maxAllowedBid,
      GK: `${s.gkCount}/${team.required_gk}`,
      Outfield: `${s.outfieldCount}/${team.required_outfield}`,
      Squad: `${s.totalCount}/${team.squad_size}`,
    },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), sanitizeSheetName('Summary', used));

  const rosterRows =
    s.squadPlayers.length > 0
      ? s.squadPlayers.map((p, idx) => ({
          '#': idx + 1,
          'Full Name': p.full_name,
          Category: p.squad_category,
          Position: p.pitch_position,
          'Preferred Foot': p.preferred_foot,
          'Home Building': p.building_name,
          Room: p.room_number,
          Phone: p.phone ?? '',
          'Sold Price': p.sold_price ?? 0,
        }))
      : [
          {
            '#': '-',
            'Full Name': `No players assigned to ${team.name} yet.`,
            Category: '',
            Position: '',
            'Preferred Foot': '',
            'Home Building': '',
            Room: '',
            Phone: '',
            'Sold Price': '',
          },
        ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rosterRows), sanitizeSheetName('Roster', used));

  XLSX.writeFile(wb, `${slugify(team.name)}-roster-${getDateTag()}.xlsx`);
}

/**
 * 6. Per-Building PDF Roster
 */
export function exportTeamPdf(team: Team, players: Player[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const minBase = getEffectiveMinBasePrice(players, null);
  const avail = players.filter((p) => p.status === 'approved' || p.status === 'unsold').length;
  const s = getTeamQuotaSummary(team, players, avail, minBase);
  const spent = Math.max(0, team.initial_purse - team.remaining_purse);

  doc.setFillColor(13, 12, 29);
  doc.rect(0, 0, 595, 82, 'F');
  doc.setTextColor(250, 204, 21);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`${team.name.toUpperCase()} — SYNCED ROSTER (${s.totalCount}/${team.squad_size})`, 36, 34);
  doc.setTextColor(203, 213, 225);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Remaining Purse: ${team.remaining_purse.toLocaleString()} Pts • Max Bid: ${s.maxAllowedBid.toLocaleString()} Pts • Total Spent: ${spent.toLocaleString()} Pts`,
    36,
    52
  );
  doc.text(
    `Quotas: GK ${s.gkCount}/${team.required_gk}, Outfield ${s.outfieldCount}/${team.required_outfield} • Captain: ${team.captain || 'TBA'}`,
    36,
    67
  );

  autoTable(doc, {
    startY: 98,
    head: [['#', 'Player Name', 'Category', 'Position', 'Foot', 'Home Building / Room', 'Phone', 'Sold Price']],
    body:
      s.squadPlayers.length > 0
        ? s.squadPlayers.map((p, idx) => [
            String(idx + 1),
            p.full_name,
            p.squad_category,
            p.pitch_position,
            p.preferred_foot,
            `${p.building_name} • ${p.room_number}`,
            p.phone ?? '-',
            `${(p.sold_price ?? 0).toLocaleString()} Pts`,
          ])
        : [['-', `No players assigned to ${team.name} yet.`, '', '', '', '', '', '-']],
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [14, 116, 144], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(`${slugify(team.name)}-roster-${getDateTag()}.pdf`);
}
