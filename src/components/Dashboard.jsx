import { useEffect, useMemo, useState } from 'react';
import Heatmap from './Heatmap.jsx';
import ClubBadge from './ClubBadge.jsx';
import { subscribeClubSessions } from '../firebase/sessionsService.js';
import { subscribeClubUsers } from '../firebase/usersService.js';
import { getClub } from '../data/mockData.js';
import { POSITIONS, DIVISIONS } from '../data/constants.js';

const ZONE_LABELS = [
  ['Izq. 5m',     'Centro 5m',     'Der. 5m'],
  ['Izq. 22m',    'Centro 22m',    'Der. 22m'],
  ['Izq. Media',  'Centro Medio',  'Der. Media'],
  ['Ángulo Izq.', 'Centro Lejano', 'Ángulo Der.'],
];

function zoneOf(kick) {
  // x,y en porcentaje (0–100). Cancha vertical: try lines a y=~10 y y=~90.
  const yDist = Math.min(kick.y, 100 - kick.y); // distancia a try line más cercana
  let row;
  if (yDist < 13)      row = 0; // 5m
  else if (yDist < 25) row = 1; // 22m
  else if (yDist < 40) row = 2; // media
  else                 row = 3; // lejano
  const col = kick.x < 33 ? 0 : kick.x < 67 ? 1 : 2;
  return { row, col, key: `${row}-${col}`, label: ZONE_LABELS[row][col] };
}

function fmtDate(ts) {
  const d = typeof ts === 'number' ? new Date(ts) : ts?.toDate?.() || ts?.seconds ? new Date(ts.seconds * 1000) : new Date();
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric', year: 'numeric' });
}

export default function Dashboard({ user, onGoTracker }) {
  const [sessions, setSessions] = useState([]);
  const [clubUsers, setClubUsers] = useState([]);
  const [live, setLive] = useState(false);
  const [selectedUid, setSelectedUid] = useState(user.uid);
  const [heatMode, setHeatMode] = useState('heat');
  const [intensity, setIntensity] = useState(1);
  const [filterDiv, setFilterDiv] = useState('todas');
  const [filterPos, setFilterPos] = useState('todas');

  useEffect(() => {
    const unsubS = subscribeClubSessions(user.clubId, (s) => {
      setSessions(s);
      setLive(true);
    });
    const unsubU = subscribeClubUsers(user.clubId, (u) => setClubUsers(u));
    return () => { unsubS(); unsubU(); };
  }, [user.clubId]);

  const club = getClub(user.clubId);

  // Ranking: base = todos los jugadores registrados en el club.
  // Sobre esa base sumamos las estadísticas de sus sesiones (0 si no pateó).
  const players = useMemo(() => {
    // Usuarios del club como base
    const m = new Map();
    for (const u of clubUsers) {
      m.set(u.uid, {
        uid:       u.uid,
        firstName: u.firstName,
        lastName:  u.lastName,
        position:  u.position || '—',
        division:  u.division || '—',
        role:      u.role || 'player',
        photoURL:  u.photoURL || null,
        made: 0, missed: 0, total: 0, sessions: 0, lastAt: 0,
      });
    }
    // Fallback: incluir también uid que aparecen solo en sesiones (jugadores viejos sin perfil)
    for (const s of sessions) {
      if (!m.has(s.uid)) {
        m.set(s.uid, {
          uid: s.uid,
          firstName: s.firstName || 'Jugador',
          lastName:  s.lastName  || '',
          position:  s.position  || '—',
          division:  s.division  || '—',
          role:      'player',
          photoURL:  null,
          made: 0, missed: 0, total: 0, sessions: 0, lastAt: 0,
        });
      }
    }
    // Sumar estadísticas de sesiones
    for (const s of sessions) {
      const cur = m.get(s.uid);
      if (!cur) continue;
      cur.made   += s.made   || 0;
      cur.missed += s.missed || 0;
      cur.total  += s.total  || 0;
      cur.sessions += 1;
      const t = s.createdAt?.seconds ? s.createdAt.seconds * 1000 : (typeof s.createdAt === 'number' ? s.createdAt : 0);
      if (t > cur.lastAt) cur.lastAt = t;
    }
    return [...m.values()]
      .map(p => ({ ...p, accuracy: p.total ? p.made / p.total : 0 }))
      // Primero los que patearon (por accuracy desc, luego por metidas). Los sin patadas al final por apellido.
      .sort((a, b) => {
        if (a.total === 0 && b.total === 0) return (a.lastName || '').localeCompare(b.lastName || '');
        if (a.total === 0) return 1;
        if (b.total === 0) return -1;
        return b.accuracy - a.accuracy || b.made - a.made;
      });
  }, [clubUsers, sessions]);

  // Filtros
  const filteredRanking = useMemo(() => players.filter(p =>
    (filterDiv === 'todas' || p.division === filterDiv) &&
    (filterPos === 'todas' || p.position === filterPos)
  ), [players, filterDiv, filterPos]);

  const myRank = useMemo(() => {
    const activos = filteredRanking.filter(p => p.total > 0);
    const i = activos.findIndex(p => p.uid === user.uid);
    return i >= 0 ? i + 1 : null;
  }, [filteredRanking, user.uid]);

  // Totales club
  const totals = useMemo(() => {
    return sessions.reduce((a, s) => ({
      made:   a.made   + (s.made   || 0),
      missed: a.missed + (s.missed || 0),
      total:  a.total  + (s.total  || 0),
    }), { made: 0, missed: 0, total: 0 });
  }, [sessions]);

  // Heat points
  const heatPoints = useMemo(() => {
    const pts = [];
    for (const s of sessions) {
      if (selectedUid !== 'all' && s.uid !== selectedUid) continue;
      for (const k of (s.kicks || [])) {
        pts.push({ x: k.x, y: k.y, made: k.made, missed: k.missed });
      }
    }
    return pts;
  }, [sessions, selectedUid]);

  // Stats del jugador seleccionado para el heatmap
  const heatStats = useMemo(() => {
    return heatPoints.reduce((a, p) => ({
      made:   a.made + p.made,
      missed: a.missed + p.missed,
      total:  a.total + p.made + p.missed,
      points: a.points + (p.made + p.missed),
    }), { made: 0, missed: 0, total: 0, points: 0 });
  }, [heatPoints]);

  // Más activos / más precisos (solo jugadores con al menos una patada)
  const masActivos = useMemo(() => players.filter(p => p.total > 0).sort((a, b) => b.total - a.total).slice(0, 5), [players]);
  const masPrecisos = useMemo(() => players.filter(p => p.total >= 5).sort((a, b) => b.accuracy - a.accuracy).slice(0, 5), [players]);

  // Zonas (solo mías)
  const myKicks = useMemo(() => {
    const out = [];
    for (const s of sessions) if (s.uid === user.uid) for (const k of (s.kicks || [])) out.push(k);
    return out;
  }, [sessions, user.uid]);

  const zoneStats = useMemo(() => {
    const map = new Map();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      map.set(`${r}-${c}`, { row: r, col: c, label: ZONE_LABELS[r][c], made: 0, missed: 0, total: 0 });
    }
    for (const k of myKicks) {
      const z = zoneOf(k);
      const cur = map.get(z.key);
      cur.made += k.made; cur.missed += k.missed; cur.total += k.made + k.missed;
    }
    const arr = [...map.values()].map(z => ({ ...z, accuracy: z.total ? z.made / z.total : 0 }));
    const withData = arr.filter(z => z.total > 0);
    const best = withData.length ? withData.reduce((a, b) => b.accuracy > a.accuracy ? b : a) : null;
    const worst = withData.length ? withData.reduce((a, b) => b.accuracy < a.accuracy ? b : a) : null;
    return { arr, best, worst };
  }, [myKicks]);

  // Dropdown: primero jugadores con sesiones, después el resto del club (grisado)
  const players_options = useMemo(() => {
    return players.map(p => ({
      uid: p.uid,
      name: `${p.firstName} ${p.lastName} · ${p.position}`,
      hasData: p.total > 0,
    }));
  }, [players]);

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-5 py-4 grid gap-4">
      {/* HERO */}
      <section className="card relative overflow-hidden p-5 sm:p-7"
        style={{ background: `linear-gradient(135deg, ${club.color}, ${club.color2}aa, rgba(168,85,247,0.6))` }}>
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/80">
              <span>Dashboard</span>
              {live && <span className="live-badge"><span className="live-dot"/> EN VIVO</span>}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl mt-1 leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
              {club.name}
            </h1>
          </div>
          <div className="text-5xl sm:text-7xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] hidden xs:block" aria-hidden>🏉</div>
        </div>
        <div aria-hidden className="absolute inset-0 pointer-events-none"
             style={{ background: 'radial-gradient(900px 400px at 100% 0%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 80%)' }}/>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPI emoji="🏉" label="Pateadas" value={totals.total} grad="kpi-grad-blue"/>
        <KPI emoji="✅" label="Metidas"  value={totals.made}  grad="kpi-grad-green"/>
        <KPI emoji="❌" label="Erradas"  value={totals.missed} grad="kpi-grad-red"/>
        <KPI emoji="📊" label="Promedio" value={totals.total ? Math.round(totals.made / totals.total * 100) + '%' : '—'} grad="kpi-grad-violet"/>
      </section>

      {/* RANKING + HEATMAP */}
      <section className="grid xl:grid-cols-2 gap-4">
        {/* Ranking */}
        <div className="card p-4">
          <header className="flex items-center justify-between mb-3 gap-2">
            <h2 className="font-display text-lg sm:text-xl flex items-center gap-2"><span>🏆</span> RANKING — {club.name.toUpperCase()}</h2>
            {live && <span className="live-badge"><span className="live-dot"/> LIVE</span>}
          </header>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="text-[10px] uppercase tracking-wider text-white/55">Filtros:</span>
            <select className="!w-auto !min-h-8 !py-1 !px-2 text-xs" value={filterDiv} onChange={(e) => setFilterDiv(e.target.value)}>
              <option value="todas">División: todas</option>
              {DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <select className="!w-auto !min-h-8 !py-1 !px-2 text-xs" value={filterPos} onChange={(e) => setFilterPos(e.target.value)}>
              <option value="todas">Posición: todas</option>
              {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <span className="text-[11px] text-white/55 ml-auto">{filteredRanking.length} jugador{filteredRanking.length === 1 ? '' : 'es'}</span>
          </div>

          {filteredRanking.length === 0 ? (
            <p className="text-sm text-white/55 py-6 text-center">Sin jugadores que coincidan.</p>
          ) : (
            <div className="overflow-x-auto -mx-2">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-white/45">
                    <th className="px-2 py-1.5 text-left">#</th>
                    <th className="px-1 py-1.5 text-left">Δ</th>
                    <th className="px-2 py-1.5 text-left">Jugador</th>
                    <th className="px-2 py-1.5 text-left">Pos</th>
                    <th className="px-2 py-1.5 text-left">Div</th>
                    <th className="px-2 py-1.5 text-left">Pat.</th>
                    <th className="px-2 py-1.5 text-right">%</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRanking.map((p, i) => {
                    const isMe = p.uid === user.uid;
                    const isNew = p.total > 0 && (Date.now() - p.lastAt) < 1000 * 60 * 60 * 24;
                    const noData = p.total === 0;
                    const rankNum = filteredRanking.slice(0, i).filter(x => x.total > 0).length + 1;
                    const medal = !noData && rankNum === 1 ? '🥇' : !noData && rankNum === 2 ? '🥈' : !noData && rankNum === 3 ? '🥉' : null;
                    return (
                      <tr key={p.uid} className={`border-t border-white/5 ${isMe ? 'bg-violet-500/10' : ''} ${noData ? 'opacity-55' : ''}`}>
                        <td className="px-2 py-2">
                          {medal ? <span aria-hidden>{medal}</span>
                            : noData ? <span className="text-white/25">·</span>
                            : <span className="text-white/60">{rankNum}</span>}
                        </td>
                        <td className="px-1 py-2 text-white/40">—</td>
                        <td className="px-2 py-2">
                          <div className={`font-semibold ${isMe ? 'text-violet-300' : ''}`}>
                            {p.firstName} {p.lastName}
                            {p.role === 'coach' && <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-400/40 text-amber-200 align-middle">COACH</span>}
                            {isNew && <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-violet-500/30 border border-violet-400/40 align-middle">NEW</span>}
                            {isMe && <span className="ml-1 text-[10px] text-violet-400">(vos)</span>}
                          </div>
                        </td>
                        <td className="px-2 py-2 text-white/70 text-xs">{p.position}</td>
                        <td className="px-2 py-2 text-white/70 text-xs">{p.division}</td>
                        <td className="px-2 py-2 min-w-[80px]">
                          {noData ? (
                            <span className="text-[11px] text-white/40 italic">Sin patadas</span>
                          ) : (
                            <>
                              <div className="text-xs whitespace-nowrap mb-1">{p.made}/{p.total}</div>
                              <div className={`bar ${p.accuracy >= 0.7 ? 'bar-green' : p.accuracy >= 0.5 ? 'bar-yellow' : 'bar-red'}`}>
                                <span style={{ width: `${Math.round(p.accuracy * 100)}%` }}/>
                              </div>
                            </>
                          )}
                        </td>
                        <td className="px-2 py-2 text-right font-display text-base">
                          {noData ? (
                            <span className="text-white/30">—</span>
                          ) : (
                            <span className={p.accuracy >= 0.7 ? 'text-green-400' : p.accuracy >= 0.5 ? 'text-yellow-400' : 'text-red-400'}>
                              {Math.round(p.accuracy * 100)}%
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Heatmap */}
        <div className="card p-4">
          <header className="mb-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="font-display text-lg sm:text-xl flex items-center gap-2"><span>🔥</span> MAPA DE CALOR</h2>
              {live && <span className="live-badge"><span className="live-dot"/> LIVE</span>}
            </div>
            <select className="w-full !min-h-9 !py-1.5 !px-3 text-xs" value={selectedUid} onChange={(e) => setSelectedUid(e.target.value)}>
              <option value="all">⭐ Todo el club</option>
              {players_options.map(p => <option key={p.uid} value={p.uid}>⭐ {p.name}</option>)}
            </select>
          </header>

          <div className="grid grid-cols-4 gap-2 mb-3 text-center">
            <Mini label="Puntos"  value={heatStats.points} color="text-violet-400"/>
            <Mini label="Metidas" value={heatStats.made}   color="text-green-400"/>
            <Mini label="Erradas" value={heatStats.missed} color="text-red-400"/>
            <Mini label="%"       value={heatStats.total ? Math.round(heatStats.made / heatStats.total * 100) + '%' : '—'} color="text-cyan-400"/>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-3">
            <button className={`btn !min-h-9 ${heatMode === 'heat' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setHeatMode('heat')}>🔥 Calor</button>
            <button className={`btn !min-h-9 ${heatMode === 'precision' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setHeatMode('precision')}>🎯 Precisión</button>
          </div>

          <div className="max-w-[420px] mx-auto">
            <Heatmap kicks={heatPoints} mode={heatMode} intensity={intensity}/>
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-white/55 mb-1">
              <span>Intensidad</span><span>{Math.round(intensity * 100)}%</span>
            </div>
            <input type="range" min="0.3" max="2" step="0.1" value={intensity} onChange={(e) => setIntensity(parseFloat(e.target.value))} className="w-full"/>
            <div className="mt-2">
              <div className="text-[10px] uppercase tracking-wider text-white/55 mb-1">Densidad de patadas</div>
              <div className="heat-bar"/>
              <div className="flex justify-between text-[10px] text-white/55 mt-0.5"><span>Pocas</span><span>Muchas</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ACTIVIDAD DEL CLUB */}
      <section className="card p-4">
        <header className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg sm:text-xl flex items-center gap-2"><span>⚡</span> ACTIVIDAD DEL CLUB</h2>
          {live && <span className="live-badge"><span className="live-dot"/> EN VIVO</span>}
        </header>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <KPI emoji="" label="Jugadores"        value={players.length}                                          grad="kpi-grad-violet" compact/>
          <KPI emoji="" label="Con actividad"    value={players.filter(p => p.total > 0).length}                 grad="kpi-grad-green"  compact/>
          <KPI emoji="" label="Patadas"          value={totals.total}                                            grad="kpi-grad-orange" compact/>
          <KPI emoji="" label="% Club"           value={totals.total ? Math.round(totals.made / totals.total * 100) + '%' : '—'} grad="kpi-grad-green" compact/>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <ActivityList title="🏉 Más activos (por volumen)" items={masActivos} metric={(p) => `${p.total}`} metricLabel="patadas" highlight={user.uid}/>
          <ActivityList title="🎯 Más precisos (mínimo 5 patadas)" items={masPrecisos} metric={(p) => `${Math.round(p.accuracy * 100)}%`} metricLabel="acierto" highlight={user.uid}/>
        </div>
      </section>

      {/* RENDIMIENTO POR ZONA */}
      <section className="card p-4">
        <h2 className="font-display text-lg sm:text-xl mb-3 flex items-center gap-2"><span>🎯</span> TU RENDIMIENTO POR ZONA DEL CAMPO</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {zoneStats.arr.slice(0, 6).map(z => <ZoneCard key={z.label} z={z}/>)}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mt-2">
          {zoneStats.arr.slice(6, 12).map(z => <ZoneCard key={z.label} z={z}/>)}
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-3">
            <div className="text-[10px] uppercase tracking-wider text-green-400 mb-1">✅ Mejor zona</div>
            <div className="font-display text-lg">
              {zoneStats.best ? `${zoneStats.best.label} · ${Math.round(zoneStats.best.accuracy * 100)}%` : 'Sin datos'}
            </div>
          </div>
          <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3">
            <div className="text-[10px] uppercase tracking-wider text-red-400 mb-1">⚠ A mejorar</div>
            <div className="font-display text-lg">
              {zoneStats.worst ? `${zoneStats.worst.label} · ${Math.round(zoneStats.worst.accuracy * 100)}%` : 'Sin datos'}
            </div>
          </div>
        </div>
      </section>

      {/* HISTORIAL */}
      <section className="card p-4">
        <h2 className="font-display text-lg sm:text-xl mb-3 flex items-center gap-2"><span>📅</span> HISTORIAL DE SESIONES ({sessions.length})</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-white/55">Sin sesiones aún.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {sessions.slice(0, 24).map(s => (
              <div key={s.id} className="rounded-xl border border-white/10 bg-white/5 p-3 min-w-[140px]">
                <div className="text-[10px] uppercase tracking-wider text-white/55">{fmtDate(s.createdAt)}</div>
                <div className={`font-display text-3xl mt-1 ${s.total && s.made/s.total >= 0.7 ? 'text-green-400' : s.total && s.made/s.total >= 0.5 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {s.total ? Math.round(s.made / s.total * 100) + '%' : '—'}
                </div>
                <div className="text-xs text-white/60 mt-1">{s.made}/{s.total} metidas</div>
                <div className="text-[10px] text-white/45">{s.kicks?.length || 0} puntos</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CTA flotante mobile — botón redondo compacto, no tapa el contenido */}
      <button
        onClick={onGoTracker}
        aria-label="Nueva sesión de patadas"
        className="md:hidden fixed z-30 rounded-full text-white font-display text-2xl shadow-2xl grid place-items-center transition active:scale-95"
        style={{
          right: 'max(env(safe-area-inset-right), 1rem)',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)',
          width: 56,
          height: 56,
          background: 'linear-gradient(180deg, #b366ff, #7e22ce)',
          boxShadow: '0 10px 24px -6px rgba(126,34,206,0.6), 0 0 0 3px rgba(168,85,247,0.15)',
        }}
      >
        +
      </button>
      {/* Spacer para que el último bloque no quede tapado por el FAB */}
      <div className="md:hidden" style={{ height: '4.5rem' }} aria-hidden/>
    </div>
  );
}

function KPI({ emoji, label, value, grad = 'kpi-grad-violet', compact = false }) {
  return (
    <div className="card p-3 sm:p-4 text-center">
      {emoji && <div className="text-2xl sm:text-3xl mb-1" aria-hidden>{emoji}</div>}
      <div className={`kpi-number ${grad} ${compact ? '!text-[clamp(2rem,6vw,3.4rem)]' : ''}`}>{value}</div>
      <div className="text-[10px] sm:text-xs uppercase tracking-wider text-white/55 mt-1">{label}</div>
    </div>
  );
}

function Mini({ label, value, color = '' }) {
  return (
    <div>
      <div className={`font-display text-xl sm:text-2xl leading-none ${color}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-white/55 mt-1">{label}</div>
    </div>
  );
}

function ActivityList({ title, items, metric, metricLabel, highlight }) {
  return (
    <div>
      <h3 className="text-xs uppercase tracking-wider text-white/65 mb-2">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-white/45">Sin datos aún.</p>
      ) : (
        <ul className="grid gap-2">
          {items.map((p, i) => {
            const isMe = p.uid === highlight;
            return (
              <li key={p.uid} className={`flex items-center gap-3 p-2.5 rounded-xl border ${isMe ? 'bg-violet-500/10 border-violet-400/40' : 'bg-white/5 border-white/10'}`}>
                <span className="font-display text-orange-400 text-lg w-5 text-center">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className={`font-semibold truncate ${isMe ? 'text-violet-300' : ''}`}>{p.firstName} {p.lastName}</div>
                  <div className="text-[11px] text-white/55 truncate">{p.position} · {p.division}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-lg leading-none">{metric(p)}</div>
                  <div className="text-[9px] uppercase tracking-wider text-white/55">{metricLabel}</div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ZoneCard({ z }) {
  const pct = Math.round(z.accuracy * 100);
  const tone = !z.total ? 'text-white/40' : z.accuracy >= 0.7 ? 'text-green-400' : z.accuracy >= 0.5 ? 'text-yellow-400' : 'text-red-400';
  const barCls = !z.total ? 'bar-violet' : z.accuracy >= 0.7 ? 'bar-green' : z.accuracy >= 0.5 ? 'bar-yellow' : 'bar-red';
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold truncate">{z.label}</div>
        <div className={`font-display text-base ${tone}`}>{z.total ? `${pct}%` : '—'}</div>
      </div>
      <div className={`bar ${barCls} mt-1.5`}><span style={{ width: `${z.total ? pct : 0}%` }}/></div>
      <div className="text-[10px] text-white/50 mt-1">{z.total ? `${z.total} patada${z.total === 1 ? '' : 's'}` : 'Sin datos'}</div>
    </div>
  );
}
