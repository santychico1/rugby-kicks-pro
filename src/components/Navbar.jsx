import { useEffect, useRef, useState } from 'react';
import ClubBadge from './ClubBadge.jsx';
import { getClub } from '../data/mockData.js';

export default function Navbar({ user, tab, onTab, onLogout, live }) {
  const club = getClub(user.clubId);
  const isCoach = user.role === 'coach';
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menu) return;
    const onDoc = (e) => { if (!menuRef.current?.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
    };
  }, [menu]);

  const tabs = [
    { id: 'dashboard', icon: '📊', label: 'STATS' },
    { id: 'tracker',   icon: '🏉', label: 'TRACKER' },
    { id: 'liga',      icon: '🏆', label: 'LIGA' },
  ];
  if (isCoach) tabs.push({ id: 'admin', icon: '👔', label: 'GESTIÓN' });

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  const shortName = user.firstName || fullName.split(' ')[0] || 'Vos';

  return (
    <header
      className="sticky top-0 z-30 backdrop-blur bg-[rgba(10,10,20,0.82)] border-b border-white/10"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      {/* Row 1: brand + LIVE + avatar/menu */}
      <div className="mx-auto max-w-7xl px-3 sm:px-5 py-2 flex items-center gap-2 sm:gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <ClubBadge clubId={user.clubId} size={32}/>
          <div className="font-display text-lg xs:text-xl sm:text-2xl leading-none tracking-wide whitespace-nowrap">
            KICK<span className="brand-grad">TRACKER</span>
          </div>
          {live && (
            <span className="live-badge ml-1 !px-1.5 !py-0.5 !text-[9px]">
              <span className="live-dot"/> LIVE
            </span>
          )}
        </div>

        {/* Tabs - desde md, en el centro */}
        <nav className="hidden md:flex flex-1 justify-center gap-2">
          {tabs.map(t => (
            <TabBtn key={t.id} active={tab === t.id} onClick={() => onTab(t.id)} icon={t.icon} label={t.label}/>
          ))}
        </nav>

        {/* Perfil expandido: solo desde sm */}
        <div className="ml-auto hidden sm:flex items-center gap-3 min-w-0">
          <div className="text-right min-w-0 max-w-[180px] lg:max-w-none">
            <div className="text-sm font-semibold truncate flex items-center gap-1.5 justify-end">
              {fullName}
              {isCoach && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/40 text-amber-200 shrink-0">COACH</span>}
            </div>
            <div className="text-[11px] text-white/55 truncate">{club.name} · {user.division || '—'}</div>
          </div>
          <Avatar user={user}/>
          <button onClick={onLogout} className="btn btn-ghost !min-h-9 !py-1.5 !px-3 text-xs shrink-0">Salir</button>
        </div>

        {/* Perfil compacto: solo avatar + menú, en mobile */}
        <div className="ml-auto sm:hidden relative" ref={menuRef}>
          <button
            onClick={() => setMenu(m => !m)}
            aria-label="Menú del perfil"
            className="flex items-center gap-1.5"
          >
            <Avatar user={user}/>
            <span className="text-white/60 text-xs" aria-hidden>▾</span>
          </button>
          {menu && (
            <div className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-1.5rem)] card p-3 shadow-2xl border-white/15 z-40">
              <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
                <Avatar user={user} size={40}/>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold flex items-center gap-1.5 flex-wrap">
                    <span className="truncate">{shortName}</span>
                    {isCoach && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/40 text-amber-200">COACH</span>}
                  </div>
                  <div className="text-[11px] text-white/60 truncate">{fullName}</div>
                  {user.email && <div className="text-[10px] text-white/45 truncate">{user.email}</div>}
                </div>
              </div>
              <div className="py-2 text-xs text-white/70 space-y-1">
                <div className="flex justify-between"><span className="text-white/50">Club</span><span className="truncate ml-2">{club.name}</span></div>
                <div className="flex justify-between"><span className="text-white/50">Posición</span><span>{user.position || '—'}</span></div>
                <div className="flex justify-between"><span className="text-white/50">División</span><span>{user.division || '—'}</span></div>
              </div>
              <button
                onClick={() => { setMenu(false); onLogout(); }}
                className="btn btn-ghost w-full !min-h-9 !py-1.5 text-xs mt-2"
              >
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: tabs mobile scrollable con padding lateral */}
      <nav className="md:hidden overflow-x-auto no-scrollbar">
        <div className="mx-auto max-w-7xl px-3 sm:px-5 pb-2 flex gap-2 min-w-max">
          {tabs.map(t => (
            <TabBtn key={t.id} active={tab === t.id} onClick={() => onTab(t.id)} icon={t.icon} label={t.label}/>
          ))}
        </div>
      </nav>
    </header>
  );
}

function Avatar({ user, size = 34 }) {
  if (user.photoURL) {
    return <img src={user.photoURL} alt="" style={{ width: size, height: size }} className="rounded-full object-cover border border-white/20 shrink-0"/>;
  }
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full grid place-items-center text-lg bg-gradient-to-br from-amber-200 to-amber-600 shadow-[0_4px_10px_rgba(0,0,0,0.4)] shrink-0"
      aria-hidden
    >
      🏉
    </div>
  );
}

function TabBtn({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`btn !min-h-10 !py-2 !px-4 shrink-0 ${active ? 'btn-primary' : 'btn-ghost'}`}
    >
      <span aria-hidden>{icon}</span>{label}
    </button>
  );
}
