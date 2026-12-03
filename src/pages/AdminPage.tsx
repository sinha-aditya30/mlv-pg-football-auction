import { useState } from 'react';
import {
  Building2,
  Gavel,
  Lock,
  LogOut,
  Plus,
  Shield,
  Unlock,
  Users,
} from 'lucide-react';
import { AddPlayerModal } from '../components/admin/AddPlayerModal';
import { LiveConsoleTab } from '../components/admin/LiveConsoleTab';
import { ADMIN_SESSION_KEY, PinLogin } from '../components/admin/PinLogin';
import { PlayersAdminTab } from '../components/admin/PlayersAdminTab';
import { TeamsAdminTab } from '../components/admin/TeamsAdminTab';
import { auctionService } from '../services/auctionService';
import type { AuctionState, DataProviderMode, Player, Team } from '../types/auction';

type AdminTab = 'console' | 'players' | 'teams';

interface AdminPageProps {
  mode: DataProviderMode;
  players: Player[];
  teams: Team[];
  auctionState: AuctionState;
  onRefresh: () => Promise<void>;
}

export function AdminPage({
  mode,
  players,
  teams,
  auctionState,
  onRefresh,
}: AdminPageProps) {
  const [authed, setAuthed] = useState(
    () => sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true'
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('console');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [togglingReg, setTogglingReg] = useState(false);

  if (!authed) {
    return <PinLogin onSuccess={() => setAuthed(true)} />;
  }

  const pendingCount = players.filter((p) => p.status === 'pending').length;

  const handleLogout = () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setAuthed(false);
  };

  const handleToggleRegistration = async () => {
    setTogglingReg(true);
    try {
      await auctionService.toggleRegistration(!auctionState.registration_open);
      await onRefresh();
    } finally {
      setTogglingReg(false);
    }
  };

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    { id: 'console', label: 'LIVE AUCTION CONSOLE', icon: <Gavel className="w-4 h-4" /> },
    {
      id: 'players',
      label: 'REGISTRATIONS & PLAYERS',
      icon: <Users className="w-4 h-4" />,
      badge: pendingCount > 0 ? `${pendingCount} NEW` : undefined,
    },
    {
      id: 'teams',
      label: '5 CONNECTED BUILDINGS & EXPORTS',
      icon: <Building2 className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Admin Header Card */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 rounded-2xl bg-[#0D0C1D] border border-amber-500/35 p-4 sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 flex-shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white">
              ADMIN CONTROL ROOM &amp; DATABASE RECORDS
            </h2>
            <p className="text-xs text-slate-400">
              Organizer &amp; Auctioneer Console • Season 2026 (7-a-Side): 5 Buildings • 10 Players (2 GK + 8 Outfield) • 10,000 Purse
            </p>
          </div>
        </div>

        {/* Quick-Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={togglingReg}
            onClick={handleToggleRegistration}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider border transition-colors ${
              auctionState.registration_open
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                : 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/25'
            }`}
          >
            {auctionState.registration_open ? (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>REGISTRATIONS: OPEN (CLICK TO CLOSE)</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>REGISTRATIONS: CLOSED (CLICK TO OPEN)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold uppercase tracking-wider transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>+ ADD PLAYER</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#090814] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-300"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 3 Cricket-Style Sub-Tabs */}
      <nav className="grid grid-cols-1 md:grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#0D0C1D] border border-slate-800">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-display font-bold uppercase tracking-wider transition-all ${
                active
                  ? 'bg-amber-400 text-slate-950 shadow-goldGlow'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-600 text-white shadow">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {activeTab === 'console' && (
        <LiveConsoleTab
          players={players}
          teams={teams}
          auctionState={auctionState}
          onRefresh={onRefresh}
        />
      )}

      {activeTab === 'players' && (
        <PlayersAdminTab
          mode={mode}
          players={players}
          teams={teams}
          auctionState={auctionState}
          onRefresh={onRefresh}
        />
      )}

      {activeTab === 'teams' && (
        <TeamsAdminTab
          teams={teams}
          players={players}
          activePlayerId={auctionState.active_player_id}
          onRefresh={onRefresh}
        />
      )}

      <AddPlayerModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdded={onRefresh}
      />
    </div>
  );
}
