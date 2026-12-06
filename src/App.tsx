import { useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Navbar, type AppRoute } from './components/Navbar';
import { RulebookModal } from './components/RulebookModal';
import { useAuctionData } from './hooks/useAuctionData';
import { AdminPage } from './pages/AdminPage';
import { LiveStagePage } from './pages/LiveStagePage';
import { ProjectorPage } from './pages/ProjectorPage';
import { RegisterPage } from './pages/RegisterPage';
import { SquadsPage } from './pages/SquadsPage';
import { TeamBidPage } from './pages/TeamBidPage';

export function App() {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [rulebookOpen, setRulebookOpen] = useState(false);

  const isAdminRoute = path.startsWith('/admin');
  const { mode, realtimeStatus, players, teams, auctionState, loading, error, refresh } =
    useAuctionData({
      includePhone: isAdminRoute,
    });

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (nextPath: AppRoute) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090814]">
      <Navbar
        currentPath={path}
        mode={mode}
        realtimeStatus={realtimeStatus}
        hasActiveLot={Boolean(auctionState.active_player_id)}
        onNavigate={navigate}
        onOpenRulebook={() => setRulebookOpen(true)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-5 space-y-6">
        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-4 flex items-center gap-3 text-sm text-rose-200">
            <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
            <span className="text-sm font-medium">Loading MLV Football Auction Stage...</span>
          </div>
        ) : path.startsWith('/admin') ? (
          <AdminPage
            mode={mode}
            players={players}
            teams={teams}
            auctionState={auctionState}
            onRefresh={refresh}
          />
        ) : path.startsWith('/register') ? (
          <RegisterPage
            registrationOpen={auctionState.registration_open}
            onRegistered={refresh}
          />
        ) : path.startsWith('/squads') ? (
          <SquadsPage players={players} teams={teams} auctionState={auctionState} />
        ) : path.startsWith('/projector') ? (
          <ProjectorPage players={players} teams={teams} auctionState={auctionState} />
        ) : path === '/bid' || path.startsWith('/bid/') ? (
          <TeamBidPage
            currentPath={path}
            players={players}
            teams={teams}
            auctionState={auctionState}
            onRefresh={refresh}
            onNavigate={navigate}
          />
        ) : (
          <LiveStagePage
            players={players}
            teams={teams}
            auctionState={auctionState}
            onNavigate={navigate}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        MLV Tournament Football Auction • Season 2026 (7-a-Side) • 5 Buildings • Up to 10 Players per Squad
      </footer>

      <RulebookModal open={rulebookOpen} onClose={() => setRulebookOpen(false)} />
    </div>
  );
}

export default App;
