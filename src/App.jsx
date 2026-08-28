import { useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen.jsx';
import CompleteProfile from './components/CompleteProfile.jsx';
import Navbar from './components/Navbar.jsx';
import Dashboard from './components/Dashboard.jsx';
import Tracker from './components/Tracker.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import Liga from './components/Liga.jsx';
import InstallPrompt from './components/InstallPrompt.jsx';
import { subscribeAuth, logout } from './firebase/authService.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('dashboard');

  useEffect(() => {
    const unsub = subscribeAuth((u) => { setUser(u); setReady(true); });
    return unsub;
  }, []);

  if (!ready) {
    return (
      <div className="min-h-[100dvh] grid place-items-center text-white/60">
        <div className="animate-pulse font-display tracking-widest">Cargando…</div>
      </div>
    );
  }

  if (!user) return <AuthScreen onAuth={setUser}/>;

  if (user.needsProfile) {
    return <CompleteProfile pending={user} onAuth={setUser} onCancel={async () => { await logout(); setUser(null); }}/>;
  }

  return (
    <div className="min-h-[100dvh]">
      <Navbar
        user={user}
        tab={tab}
        onTab={setTab}
        onLogout={async () => { await logout(); setUser(null); }}
        live
      />
      <main style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 1rem)' }}>
        {tab === 'dashboard' && <Dashboard user={user} onGoTracker={() => setTab('tracker')}/>}
        {tab === 'tracker'   && <Tracker user={user}/>}
        {tab === 'liga'      && <Liga user={user}/>}
        {tab === 'admin'     && (user.role === 'coach' ? <AdminPanel user={user}/> : <Dashboard user={user}/>)}
      </main>
      <InstallPrompt/>
    </div>
  );
}
