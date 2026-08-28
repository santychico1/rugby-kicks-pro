import { useEffect, useMemo, useState } from 'react';
import { subscribeAllSessions } from '../firebase/sessionsService.js';
import { CLUBS } from '../data/constants.js';
import { getClub } from '../data/mockData.js';
import ClubBadge from './ClubBadge.jsx';

export default function Liga({ user }) {
  const [sessions, setSessions] = useState([]);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const unsub = subscribeAllSessions((s) => { setSessions(s); setLive(true); });
    return unsub;
  }, []);

  // Ranking de clubes
  const clubRanking = useMemo(() => {
    const m = new Map();
    for (const c of CLUBS) m.set(c.id, { ...c, made: 0, missed: 0, total: 0, players: new Set() });
    for (const s of sessions) {
      const c = m.get(s.clubId);
      if (!c) continue;
      c.made   += s.made   || 0;
      c.missed += s.missed || 0;
      c.total  += s.total  || 0;
      c.players.add(s.uid);
    }
    return [...m.values()]
      .map(c => ({ ...c, playersCount: c.players.size, accuracy: c.total ? c.made / c.total : 0 }))
      .sort((a, b) => b.accuracy - a.accuracy || b.made - a.made);
  }, [sessions]);

  // Top pateadores de toda la URT
  const topPateadores = useMemo(() => {
    const m = new Map();
    for (const s of sessions) {
      const cur = m.get(s.uid) || {
        uid: s.uid, firstName: s.firstName, lastName: s.lastName,
        clubId: s.clubId, position: s.position, division: s.division,
        made: 0, missed: 0, total: 0,
      };
      cur.made   += s.made   || 0;
      cur.missed += s.missed || 0;
      cur.total  += s.total  || 0;
      m.set(s.uid, cur);
    }
    return [...m.values()]
      .filter(p => p.total >= 3)
      .map(p => ({ ...p, accuracy: p.made / p.total }))
      .sort((a, b) => b.accuracy - a.accuracy || b.made - a.made)
      .slice(0, 15);
  }, [sessions]);

  const totalURT = useMemo(() => sessions.reduce((a, s) => ({
    made:   a.made   + (s.made   || 0),
    missed: a.missed + (s.missed || 0),
    total:  a.total  + (s.total  || 0),
    sessions: a.sessions + 1,
  }), { made: 0, missed: 0, total: 0, sessions: 0 }), [sessions]);

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-5 py-4 grid gap-4">
      {/* HERO */}
      <section className="card relative overflow-hidden p-5 sm:p-7"
        style={{ background: 'linear-gradient(135deg, #7e22ce, #a855f7 55%, #ec4899)' }}>
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/85">
              <span>Liga URT</span>
              {live && <span className="live-badge"><span className="live-dot"/> EN VIVO</span>}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl mt-1 leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">Torneo Anual A</h1>
          </div>
          <div className="text-5xl sm:text-7xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] hidden xs:block" aria-hidden>🏆</div>
        </div>
        <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(900px 400px at 100% 0%, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 80%)' }}/>
      </section>

      {/* Totales URT */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniKpi label="Clubes"   value={clubRanking.filter(c => c.total > 0).length}/>
        <MiniKpi label="Sesiones" value={totalURT.sessions}/>
        <MiniKpi label="Patadas"  value={totalURT.total}/>
        <MiniKpi label="% URT"    value={totalURT.total ? Math.round(totalURT.made / totalURT.total * 100) + '%' : '—'}/>
      </section>

      {/* Ranking de clubes */}
      <section className="card p-4">
        <h2 className="font-display text-lg sm:text-xl mb-3 flex items-center gap-2"><span>🏟</span> RANKING DE CLUBES</h2>
        <div className="overflow-x-auto -mx-2">
          <table className="w-full text-sm min-w-[600px]">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-white/45">
                <th className="px-2 py-1.5 text-left">#</th>
                <th className="px-2 py-1.5 text-left">Club</th>
                <th className="px-2 py-1.5 text-left">Jugadores</th>
                <th className="px-2 py-1.5 text-left">Patadas</th>
                <th className="px-2 py-1.5 text-left">Metidas</th>
                <th className="px-2 py-1.5 text-right">%</th>
              </tr>
            </thead>
            <tbody>
              {clubRanking.map((c, i) => {
                const noData = c.total === 0;
                const isMine = c.id === user.clubId;
                const rankNum = clubRanking.slice(0, i).filter(x => x.total > 0).length + 1;
                const medal = !noData && rankNum === 1 ? '🥇' : !noData && rankNum === 2 ? '🥈' : !noData && rankNum === 3 ? '🥉' : null;
                return (
                  <tr key={c.id} className={`border-t border-white/5 ${isMine ? 'bg-violet-500/10' : ''} ${noData ? 'opacity-45' : ''}`}>
                    <td className="px-2 py-2">{medal ? <span aria-hidden>{medal}</span> : <span className="text-white/60">{noData ? '·' : rankNum}</span>}</td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <ClubBadge clubId={c.id} size={28}/>
                        <div className="min-w-0">
                          <div className={`font-semibold truncate ${isMine ? 'text-violet-300' : ''}`}>{c.name}</div>
                          {isMine && <span className="text-[10px] text-violet-400">(tu club)</span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2 text-white/70">{c.playersCount}</td>
                    <td className="px-2 py-2 text-white/70">{c.total}</td>
                    <td className="px-2 py-2 text-white/70">{c.made}</td>
                    <td className="px-2 py-2 text-right font-display text-base">
                      {noData ? <span className="text-white/30">—</span> : (
                        <span className={c.accuracy >= 0.7 ? 'text-green-400' : c.accuracy >= 0.5 ? 'text-yellow-400' : 'text-red-400'}>
                          {Math.round(c.accuracy * 100)}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top pateadores URT */}
      <section className="card p-4">
        <h2 className="font-display text-lg sm:text-xl mb-3 flex items-center gap-2"><span>👑</span> TOP PATEADORES URT <span className="text-xs text-white/50 font-body normal-case">· mínimo 3 patadas</span></h2>
        {topPateadores.length === 0 ? (
          <p className="text-sm text-white/55 py-6 text-center">Aún no hay pateadores con suficientes datos.</p>
        ) : (
          <ul className="grid gap-2">
            {topPateadores.map((p, i) => {
              const club = getClub(p.clubId);
              const isMe = p.uid === user.uid;
              const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null;
              return (
                <li key={p.uid} className={`flex items-center gap-3 p-2.5 rounded-xl border ${isMe ? 'bg-violet-500/10 border-violet-400/40' : 'bg-white/5 border-white/10'}`}>
                  <span className="font-display text-lg w-6 text-center">{medal || i + 1}</span>
                  <ClubBadge clubId={p.clubId} size={30}/>
                  <div className="flex-1 min-w-0">
                    <div className={`font-semibold truncate ${isMe ? 'text-violet-300' : ''}`}>
                      {p.firstName} {p.lastName} {isMe && <span className="text-[10px] text-violet-400">(vos)</span>}
                    </div>
                    <div className="text-[11px] text-white/55 truncate">{club.name} · {p.position} · {p.division}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`font-display text-xl leading-none ${p.accuracy >= 0.7 ? 'text-green-400' : p.accuracy >= 0.5 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {Math.round(p.accuracy * 100)}%
                    </div>
                    <div className="text-[10px] text-white/55 mt-0.5">{p.made}/{p.total}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function MiniKpi({ label, value }) {
  return (
    <div className="card p-3 text-center">
      <div className="font-display text-2xl sm:text-3xl brand-grad leading-none">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-white/55 mt-1">{label}</div>
    </div>
  );
}
