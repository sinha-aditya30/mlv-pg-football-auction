import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit2,
  FileSpreadsheet,
  FileText,
  Footprints,
  KeyRound,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import {
  exportCompleteCsv,
  exportCompleteExcel,
  exportCompletePdf,
  exportTeamCsv,
  exportTeamExcel,
  exportTeamPdf,
} from '../../lib/exports';
import {
  TOURNAMENT_RULES,
  formatPoints,
  getEffectiveMinBasePrice,
  getTeamQuotaSummary,
} from '../../lib/rulebook';
import { getTeamBidPath, getTeamPin } from '../../lib/teamAuth';
import { auctionService } from '../../services/auctionService';
import type { Player, Team } from '../../types/auction';
import { BuildingCrest } from '../BuildingCrest';
import { CategoryBadge } from '../StatusBadge';

interface TeamsAdminTabProps {
  teams: Team[];
  players: Player[];
  activePlayerId?: string | null;
  onRefresh: () => Promise<void>;
}

export function TeamsAdminTab({
  teams,
  players,
  activePlayerId = null,
  onRefresh,
}: TeamsAdminTabProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [showManageDrawer, setShowManageDrawer] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [captain, setCaptain] = useState('');
  const [owner, setOwner] = useState('');
  const [color, setColor] = useState('#EAB308');
  const [initialPurse, setInitialPurse] = useState(String(TOURNAMENT_RULES.INITIAL_PURSE));
  const [squadSize, setSquadSize] = useState(String(TOURNAMENT_RULES.SQUAD_SIZE));

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedTeamId, setCopiedTeamId] = useState<string | null>(null);

  const handleCopyCaptainLink = async (team: Team) => {
    const url = `${window.location.origin}${getTeamBidPath(team.name)}`;
    const password = getTeamPin(team.name);
    const shareText = `${team.name} Captain Bidding Link:\n${url}\nTeam Password: ${password}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedTeamId(team.id);
      window.setTimeout(() => setCopiedTeamId((prev) => (prev === team.id ? null : prev)), 2500);
    } catch {
      setFeedback(`Share manually — Link: ${url} | Password: ${password}`);
    }
  };

  useEffect(() => {
    if (teams.length > 0 && !teams.some((t) => t.id === selectedTeamId)) {
      setSelectedTeamId(teams[0].id);
    }
  }, [teams, selectedTeamId]);

  const availablePoolCount = useMemo(
    () => players.filter((p) => p.status === 'approved' || p.status === 'unsold').length,
    [players]
  );

  const minBasePrice = useMemo(
    () => getEffectiveMinBasePrice(players, activePlayerId),
    [players, activePlayerId]
  );

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) ?? teams[0] ?? null,
    [teams, selectedTeamId]
  );

  const selectedSummary = useMemo(
    () =>
      selectedTeam
        ? getTeamQuotaSummary(selectedTeam, players, availablePoolCount, minBasePrice)
        : null,
    [selectedTeam, players, availablePoolCount, minBasePrice]
  );

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCaptain('');
    setOwner('');
    setColor('#EAB308');
    setInitialPurse(String(TOURNAMENT_RULES.INITIAL_PURSE));
    setSquadSize(String(TOURNAMENT_RULES.SQUAD_SIZE));
  };

  const handleEditClick = (team: Team) => {
    setEditingId(team.id);
    setName(team.name);
    setCaptain(team.captain);
    setOwner(team.owner ?? '');
    setColor(team.color);
    setInitialPurse(String(team.initial_purse));
    setSquadSize(String(team.squad_size));
    setShowManageDrawer(true);
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const parsedPurse = Math.max(0, Math.round(Number(initialPurse)));
    const parsedSquad = Math.max(1, Math.round(Number(squadSize)));

    if (!name.trim()) {
      setFeedback('Building / Team name is required.');
      return;
    }

    setBusy(true);
    try {
      await auctionService.upsertTeam({
        id: editingId ?? undefined,
        name,
        captain,
        owner,
        color,
        initial_purse: parsedPurse,
        required_gk: 0,
        required_outfield: 0,
        squad_size: parsedSquad,
      });
      resetForm();
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save team.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedDefaultTeams = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const added = await auctionService.seedDefaultTeams();
      if (added === 0) {
        setFeedback('All 5 default MLV PG building teams already exist.');
      }
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to seed default teams.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncLeadershipAndRetentions = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await auctionService.syncOfficialRetentions();
      setFeedback(
        `Synced official leadership (${res.teamsUpdated} teams updated) & marked ${res.retainedCount} registered Captain/Owner player(s) as Retained.`
      );
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to sync leadership & retentions.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTeam = async (team: Team) => {
    if (!window.confirm(`Delete "${team.name}"?`)) return;
    setBusy(true);
    setFeedback(null);
    try {
      await auctionService.deleteTeam(team.id);
      if (editingId === team.id) resetForm();
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to delete team.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Seed Banner when < 5 teams */}
      {teams.length < TOURNAMENT_RULES.TEAMS_COUNT && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold uppercase text-amber-300">
              {teams.length === 0
                ? 'No Building Teams Seeded in Database Yet'
                : `Only ${teams.length} of ${TOURNAMENT_RULES.TEAMS_COUNT} Default Building Teams Found`}
            </h3>
            <p className="text-xs text-slate-300">
              Seed Parmeshwar Niwas, Shiv Niwas, Ganesh Niwas, Kartikeya Niwas, and Shankar Niwas with 10,000 purse &amp; up to 10 players per squad.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedDefaultTeams}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold uppercase tracking-wider transition-colors self-start sm:self-auto"
          >
            <Sparkles className="w-4 h-4" />
            Seed 5 Default Teams
          </button>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 px-4 py-3 text-xs text-amber-200">
          {feedback}
        </div>
      )}

      {/* SECTION A — ONE-CLICK COMPLETE AUCTION EXPORTS */}
      <section className="rounded-2xl bg-[#0D0C1D] border border-amber-500/40 p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-goldGlow">
        <div className="space-y-1">
          <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide text-amber-300">
            ONE-CLICK COMPLETE AUCTION EXPORTS (ADMIN INCLUDES PRIVATE CONTACT SHEET)
          </h3>
          <p className="text-xs sm:text-sm text-slate-400">
            Download all {teams.length || 5} building squads, purse summaries, and player registry directly from live DB state.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportCompleteCsv(players, teams)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#090814] hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            <span>Complete CSV</span>
          </button>

          <button
            type="button"
            onClick={() => exportCompleteExcel(players, teams)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Complete Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => exportCompletePdf(players, teams)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-200 transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Complete PDF Report</span>
          </button>
        </div>
      </section>

      {/* SECTION B — 5-BUILDING SELECTOR STRIP */}
      <section className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400">
            SELECT BUILDING TO INSPECT SYNCED ROSTER &amp; EXPORTS
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleSyncLeadershipAndRetentions}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[11px] font-bold text-amber-200"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Sync Captains, Owners &amp; Retentions
            </button>
            {teams.length >= TOURNAMENT_RULES.TEAMS_COUNT && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSeedDefaultTeams}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D0C1D] hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-emerald-300"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Seed 5 Default Teams
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowManageDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D0C1D] hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-amber-200"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Edit Team / Captain</span>
              {showManageDrawer ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {teams.map((team) => {
            const summary = getTeamQuotaSummary(team, players, availablePoolCount, minBasePrice);
            const isSelected = selectedTeam?.id === team.id;

            return (
              <button
                key={team.id}
                type="button"
                onClick={() => setSelectedTeamId(team.id)}
                className={`text-left rounded-xl p-3.5 border transition-all flex items-center gap-3 ${
                  isSelected
                    ? 'bg-[#111936] border-cyan-400 shadow-tealGlow'
                    : 'bg-[#0D0C1D] hover:bg-[#14122b] border-slate-800 hover:border-amber-500/45'
                }`}
              >
                <BuildingCrest
                  crestKey={team.crest_key}
                  teamName={team.name}
                  color={team.color}
                  size={46}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-display text-base font-bold uppercase text-white truncate">
                    {team.name}
                  </div>
                  <div className="font-mono text-xs font-bold text-amber-300">
                    {team.remaining_purse.toLocaleString()} Pts
                  </div>
                  <div className="font-mono text-[10px] text-slate-300">
                    {summary.totalCount}/{team.squad_size} Players •{' '}
                    {summary.remainingSlots === 0
                      ? 'Full'
                      : `${summary.remainingSlots} open`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Collapsible Team / Captain Editor Drawer */}
      {showManageDrawer && (
        <section className="rounded-2xl bg-[#0D0C1D] border border-slate-700/80 p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form onSubmit={handleSaveTeam} className="lg:col-span-5 space-y-3">
              <h4 className="font-display text-base font-bold uppercase text-amber-300">
                {editingId ? 'Edit Building Team' : 'Add Custom Team'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Building / Team Name *"
                  className="rounded-xl bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  value={captain}
                  onChange={(e) => setCaptain(e.target.value)}
                  placeholder="Captain Name"
                  className="rounded-xl bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="Owner Name"
                  className="rounded-xl bg-[#090814] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="flex items-center gap-2 rounded-xl bg-[#090814] border border-slate-700 px-2.5 py-1.5">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                  />
                  <span className="font-mono text-[11px] text-slate-300">{color}</span>
                </div>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={initialPurse}
                  onChange={(e) => setInitialPurse(e.target.value)}
                  title="Initial Purse"
                  placeholder="Purse"
                  className="rounded-xl bg-[#090814] border border-slate-700 px-2.5 py-2 font-mono text-xs text-white"
                />
                <input
                  type="number"
                  min={1}
                  value={squadSize}
                  onChange={(e) => setSquadSize(e.target.value)}
                  title="Max Squad Size"
                  placeholder="Max Squad Size"
                  className="rounded-xl bg-[#090814] border border-slate-700 px-2.5 py-2 font-mono text-xs text-white"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold uppercase"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingId ? 'Save Changes' : 'Add Team'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-2">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="rounded-xl bg-[#090814] border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BuildingCrest
                      crestKey={team.crest_key}
                      teamName={team.name}
                      color={team.color}
                      size={32}
                    />
                    <span className="font-bold text-white truncate">{team.name}</span>
                    <span className="text-slate-400 truncate">
                      Capt: {team.captain || 'TBA'} • Owner: {team.owner || 'TBA'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEditClick(team)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteTeam(team)}
                      className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION C — SELECTED BUILDING SYNCED ROSTER CARD */}
      {selectedTeam && selectedSummary && (
        <section className="rounded-2xl bg-[#0D0C1D] border border-cyan-500/40 overflow-hidden">
          <div className="px-5 py-4 bg-[#090814]/80 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <BuildingCrest
                crestKey={selectedTeam.crest_key}
                teamName={selectedTeam.name}
                color={selectedTeam.color}
                size={52}
              />
              <div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white">
                  {selectedTeam.name} — SYNCED ROSTER ({selectedSummary.totalCount}/
                  {selectedTeam.squad_size})
                </h3>
                <p className="text-xs text-cyan-200 mt-0.5">
                  Captain: <strong>{selectedTeam.captain || 'TBA'}</strong> • Owner:{' '}
                  <strong>{selectedTeam.owner || 'TBA'}</strong>
                </p>
                <p className="text-xs font-mono text-slate-300 mt-0.5">
                  Remaining Purse:{' '}
                  <strong className="text-amber-300">
                    {selectedTeam.remaining_purse.toLocaleString()} Pts
                  </strong>{' '}
                  • Max Bid:{' '}
                  <strong className="text-cyan-300">
                    {selectedSummary.maxAllowedBid.toLocaleString()} Pts
                  </strong>{' '}
                  • Total Spent:{' '}
                  <strong className="text-emerald-300">
                    {Math.max(
                      0,
                      selectedTeam.initial_purse - selectedTeam.remaining_purse
                    ).toLocaleString()}{' '}
                    Pts
                  </strong>{' '}
                  • Squad: {selectedSummary.totalCount}/{selectedTeam.squad_size} (
                  {selectedSummary.remainingSlots === 0
                    ? 'Full'
                    : `${selectedSummary.remainingSlots} slots open`}
                  )
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyCaptainLink(selectedTeam)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-xs font-bold text-cyan-200"
              >
                {copiedTeamId === selectedTeam.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Copied Link &amp; Password ({getTeamPin(selectedTeam.name)})</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Captain Link (Password: {getTeamPin(selectedTeam.name)})</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => exportTeamCsv(selectedTeam, players)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D0C1D] hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportTeamExcel(selectedTeam, players)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-300"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() => exportTeamPdf(selectedTeam, players)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-200"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF Roster</span>
              </button>
            </div>
          </div>

          <div className="p-5">
            {selectedSummary.squadPlayers.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                No players assigned to <strong className="text-white">{selectedTeam.name}</strong>{' '}
                yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedSummary.squadPlayers.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-[#090814] border border-slate-800 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-12 h-12 bg-[#0D0C1D] border border-amber-500/45 overflow-hidden flex items-center justify-center flex-shrink-0 ${
                          p.crop_mode === 'square' ? 'rounded-xl' : 'rounded-full'
                        }`}
                      >
                        {p.photo_url ? (
                          <img
                            src={p.photo_url}
                            alt={p.full_name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-5 h-5 text-slate-500" />
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="font-display text-base font-bold uppercase text-white truncate">
                          {p.full_name}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <CategoryBadge category={p.squad_category} position={p.pitch_position} />
                          {p.is_retained && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 text-amber-200 border border-amber-400/50">
                              Retained{p.retention_role ? ` • ${p.retention_role}` : ''}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <Footprints className="w-3 h-3 text-cyan-400" />
                            {p.preferred_foot}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className="font-mono text-sm font-extrabold text-emerald-400">
                        {p.is_retained ? 'RETAINED' : formatPoints(p.sold_price)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {p.building_name} • {p.room_number}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
      {/* SECTION D — CAPTAIN DIRECT BIDDING LINKS & PINS */}
      {teams.length > 0 && (
        <section className="rounded-2xl bg-[#0D0C1D] border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-base font-extrabold uppercase tracking-wide text-white">
                CAPTAIN LIVE BIDDING LINKS &amp; PASSWORDS
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">
              Share each building’s private /bid link &amp; Captain Password with its captain
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2.5">
            {teams.map((team) => {
              const path = getTeamBidPath(team.name);
              const password = getTeamPin(team.name);
              const isCopied = copiedTeamId === team.id;

              return (
                <div
                  key={team.id}
                  className="rounded-xl bg-[#090814] border border-slate-800 p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold uppercase text-white truncate">
                      {team.name}
                    </div>
                    <div className="font-mono text-[11px] text-cyan-300 truncate">{path}</div>
                    <div className="font-mono text-xs text-amber-300 break-all">
                      Password: <strong>{password}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyCaptainLink(team)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0D0C1D] hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-amber-400" />
                        <span>Copy Captain Link</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
