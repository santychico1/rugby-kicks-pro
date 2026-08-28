import { useEffect, useMemo, useState } from 'react';
import { subscribeClubSessions } from '../firebase/sessionsService.js';
import { subscribeClubUsers } from '../firebase/usersService.js';
import { getClub } from '../data/mockData.js';
import { POSITIONS, DIVISIONS } from '../data/constants.js';
import Heatmap from './Heatmap.jsx';

/**
 * Panel completo para entrenadores: lista de todos los jugadores del club
 * con acciones (ver detalle + heatmap individual).
 */
export default function AdminPanel({ user }) {
  const [users, setUsers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [filterDiv, setFilterDiv] = useState('todas');
  const [filterPos, setFilterPos] = useState('todas');
  const [q, setQ] = useState('');

  useEffect(() => {
    const uu = subscribeClubUsers(user.clubId, setUsers);
    const us = subscribeClubSessions(user.clubId, setSessions);
    return () => { uu(); us(); };
  }, [user.clubId]);

  const club = getClub(user.clubId);

  const rows = useMemo(() => {
    const m = new Map();
    for (const u of users) m.set(u.uid, {
      ...u,
      made: 0, missed: 0, total: 0, sessions: 0, lastAt: 0,
    });
    for (const s of sessions) {
      if (!m.has(s.uid)) m.set(s.uid, {
        uid: s.uid, firstName: s.firstName || 'Jugador', lastName: s.lastName || '',
        position: s.position || '—', division: s.division || '—', email: null, photoURL: null,
        made: 0, missed: 0, total: 0, sessions: 0, lastAt: 0,
      });
      const r = m.get(s.uid);
      r.made   += s.made || 0;
      r.missed += s.missed || 0;
      r.total  += s.total || 0;
      r.sessions += 1;
      const t = s.createdAt?.seconds ? s.createdAt.seconds * 1000 : (typeof s.createdAt === 'number' ? s.createdAt : 0);
      if (t > r.lastAt) r.lastAt = t;
    }
    return [...m.values()]
      .map(r => ({ ...r, accuracy: r.total ? r.made / r.total : 0 }))
      .filter(r => (filterDiv === 'todas' || r.division === filterDiv))
      .filter(r => (filterPos === 'todas' || r.position === filterPos))
      .filter(r => !q || `${r.firstName} ${r.lastName} ${r.email || ''}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => {
        if (a.total === 0 && b.total === 0) return (a.lastName || '').localeCompare(b.lastName || '');
        if (a.total === 0) return 1;
        if (b.total === 0) return -1;
        return b.accuracy - a.accuracy || b.made - a.made;
      });
  }, [users, sessions, filterDiv, filterPos, q]);

  const totalActivos = rows.filter(r => r.total > 0).length;

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-5 py-4 grid gap-4">
      <section
        className="card relative overflow-hidden p-4 sm:p-5"
        style={{ background: `linear-gradient(135deg, ${club.color}, ${club.color2}aa, rgba(168,85,247,0.55))` }}
      >
        <div className="relative z-10">
          <div className="text-xs uppercase tracking-[0.2em] text-white/80 flex items-center gap-2">
            <span>👔 Panel de entrenador</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl mt-1 leading-none">{club.name}</h1>
          <p className="text-xs text-white/70 mt-1">{rows.length} jugador{rows.length === 1 ? '' : 'es'} · {totalActivos} con actividad</p>
        </div>
        <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(900px 400px at 100% 0%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 80%)' }}/>
      </section>

      <section className="card p-4">
        <div className="flex flex-wrap gap-2 mb-3">
          <input
            type="search"
            placeholder="Buscar por nombre o email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="flex-1 min-w-[180px] !min-h-9 !py-1.5 !px-3 text-sm"
          />
          <select className="!w-auto !min-h-9 !py-1.5 !px-2 text-xs" value={filterDiv} onChange={(e) => setFilterDiv(e.target.value)}>
            <option value="todas">División: todas</option>
            {DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select className="!w-auto !min-h-9 !py-1.5 !px-2 text-xs" value={filterPos} onChange={(e) => setFilterPos(e.target.value)}>
            <option value="todas">Posición: todas</option>
            {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-white/55 py-6 text-center">Sin jugadores que coincidan.</p>
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-white/45">
                  <th className="px-2 py-1.5 text-left">Jugador</th>
                  <th className="px-2 py-1.5 text-left">Email</th>
                  <th className="px-2 py-1.5 text-left">Pos</th>
                  <th className="px-2 py-1.5 text-left">Div</th>
                  <th className="px-2 py-1.5 text-left">Sesiones</th>
                  <th className="px-2 py-1.5 text-left">Patadas</th>
                  <th className="px-2 py-1.5 text-right">%</th>
                  <th className="px-2 py-1.5"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => {
                  const noData = r.total === 0;
                  return (
                    <tr key={r.uid} className={`border-t border-white/5 ${noData ? 'opacity-55' : ''}`}>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {r.photoURL ? (
                            <img src={r.photoURL} alt="" className="w-7 h-7 rounded-full object-cover border border-white/20"/>
                          ) : (
                            <div className="w-7 h-7 rounded-full grid place-items-center text-xs bg-gradient-to-br from-violet-500 to-purple-700">🏉</div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold truncate">{r.firstName} {r.lastName}</div>
                            {r.role === 'coach' && <span className="text-[9px] px-1 py-0 rounded bg-amber-500/25 border border-amber-400/40 text-amber-200">COACH</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-white/60 text-xs">{r.email || '—'}</td>
                      <td className="px-2 py-2 text-white/70 text-xs">{r.position}</td>
                      <td className="px-2 py-2 text-white/70 text-xs">{r.division}</td>
                      <td className="px-2 py-2 text-white/70 text-xs">{r.sessions}</td>
                      <td className="px-2 py-2 min-w-[110px]">
                        {noData ? (
                          <span className="text-[11px] text-white/40 italic">Sin patadas</span>
                        ) : (
                          <>
                            <div className="text-xs whitespace-nowrap mb-1">{r.made}/{r.total}</div>
                            <div className={`bar ${r.accuracy >= 0.7 ? 'bar-green' : r.accuracy >= 0.5 ? 'bar-yellow' : 'bar-red'}`}>
                              <span style={{ width: `${Math.round(r.accuracy * 100)}%` }}/>
                            </div>
                          </>
                        )}
                      </td>
                      <td className="px-2 py-2 text-right font-display text-base">
                        {noData ? <span className="text-white/30">—</span> : (
                          <span className={r.accuracy >= 0.7 ? 'text-green-400' : r.accuracy >= 0.5 ? 'text-yellow-400' : 'text-red-400'}>
                            {Math.round(r.accuracy * 100)}%
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2 text-right">
                        <button
                          onClick={() => setSelected(r)}
                          className="btn btn-ghost !min-h-8 !py-1 !px-2 text-[11px]"
                        >
                          Ver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && <PlayerModal player={selected} sessions={sessions.filter(s => s.uid === selected.uid)} onClose={() => setSelected(null)}/>}
    </div>
  );
}

function PlayerModal({ player, sessions, onClose }) {
  const kicks = useMemo(() => {
    const out = [];
    for (const s of sessions) for (const k of (s.kicks || [])) out.push(k);
    return out;
  }, [sessions]);
  const totalMade = sessions.reduce((s, x) => s + (x.made || 0), 0);
  const totalMiss = sessions.reduce((s, x) => s + (x.missed || 0), 0);
  const total = totalMade + totalMiss;
  const acc = total ? Math.round(totalMade / total * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3"
      onClick={onClose}
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.75rem)' }}
    >
      <div className="card w-full max-w-2xl p-4 sm:p-5 max-h-[90dvh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center gap-3 mb-4">
          {player.photoURL ? (
            <img src={player.photoURL} alt="" className="w-12 h-12 rounded-xl object-cover border border-white/20"/>
          ) : (
            <div className="w-12 h-12 rounded-xl grid place-items-center text-2xl bg-gradient-to-br from-violet-500 to-purple-700">🏉</div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-xl leading-tight truncate">{player.firstName} {player.lastName}</h3>
            <p className="text-[11px] text-white/60 truncate">{player.position} · {player.division} · {player.email || 'sin email'}</p>
          </div>
          <button onClick={onClose} className="btn btn-ghost !min-h-9 !py-1 !px-3 text-xs">Cerrar</button>
        </header>

        <div className="grid grid-cols-4 gap-2 mb-4 text-center">
          <Mini label="Sesiones" value={sessions.length} color="text-violet-400"/>
          <Mini label="Patadas"  value={total}            color="text-cyan-400"/>
          <Mini label="Metidas"  value={totalMade}        color="text-green-400"/>
          <Mini label="%"        value={total ? acc + '%' : '—'} color={acc >= 70 ? 'text-green-400' : acc >= 50 ? 'text-yellow-400' : 'text-red-400'}/>
        </div>

        {kicks.length > 0 ? (
          <div className="max-w-[380px] mx-auto mb-4">
            <Heatmap kicks={kicks} mode="heat" intensity={1}/>
          </div>
        ) : (
          <p className="text-center text-white/55 py-6">Este jugador todavía no registró patadas.</p>
        )}

        {sessions.length > 0 && (
          <div>
            <h4 className="text-xs uppercase tracking-wider text-white/60 mb-2">Historial ({sessions.length})</h4>
            <ul className="grid gap-1.5">
              {sessions.map(s => {
                const t = s.total || 0;
                const a = t ? Math.round((s.made / t) * 100) : 0;
                const d = s.createdAt?.toDate?.() || (s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date());
                return (
                  <li key={s.id} className="flex items-center justify-between text-xs bg-white/5 rounded-lg px-3 py-2">
                    <span className="text-white/70">{d.toLocaleDateString('es-AR')}</span>
                    <span className="text-white/50">{s.made}/{t}</span>
                    <span className={`font-display text-sm ${a >= 70 ? 'text-green-400' : a >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>{a}%</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function Mini({ label, value, color = '' }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-2">
      <div className={`font-display text-xl leading-none ${color}`}>{value}</div>
      <div className="text-[9px] uppercase tracking-wider text-white/55 mt-1">{label}</div>
    </div>
  );
}
