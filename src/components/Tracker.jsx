import { useRef, useState } from 'react';
import RugbyField, { FIELD_W, FIELD_H } from './RugbyField.jsx';
import { saveSession } from '../firebase/sessionsService.js';
import { getClub } from '../data/mockData.js';

function colorFor(made, missed) {
  const t = made + missed;
  if (!t) return '#9ca3af';
  const acc = made / t;
  if (acc >= 0.7) return '#22c55e';
  if (acc >= 0.5) return '#facc15';
  return '#ef4444';
}

export default function Tracker({ user }) {
  const [kicks, setKicks] = useState([]);
  const [popup, setPopup] = useState(null); // { x, y, made, missed, editId? }
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(null);
  const wrapRef = useRef(null);

  function onTap({ pctX, pctY, originalEvent }) {
    if (originalEvent.target.closest('[data-kick]')) return;
    if (pctX < 2 || pctX > 98 || pctY < 2 || pctY > 98) return;
    setPopup({ x: pctX, y: pctY, made: 1, missed: 0, editId: null });
  }

  function editKick(k) {
    setPopup({ x: k.x, y: k.y, made: k.made, missed: k.missed, editId: k.id });
  }

  function confirmPopup() {
    if (!popup) return;
    if (popup.editId) {
      setKicks(arr => arr.map(p => p.id === popup.editId ? { ...p, made: popup.made, missed: popup.missed } : p));
    } else {
      const id = `k-${Date.now()}`;
      setKicks(arr => [...arr, { id, x: popup.x, y: popup.y, made: popup.made, missed: popup.missed }]);
    }
    setPopup(null);
  }

  function deletePopup() {
    if (!popup?.editId) return setPopup(null);
    setKicks(arr => arr.filter(p => p.id !== popup.editId));
    setPopup(null);
  }

  async function finish() {
    if (!kicks.length) return;
    setSaving(true);
    try {
      await saveSession({ user, kicks });
      setSavedMsg('Sesión guardada ✓');
      setKicks([]); setPopup(null);
      setTimeout(() => setSavedMsg(null), 2500);
    } catch (e) {
      setSavedMsg('Error: ' + (e.message || e));
    } finally { setSaving(false); }
  }

  const totalMade = kicks.reduce((s,k) => s + k.made, 0);
  const totalMiss = kicks.reduce((s,k) => s + k.missed, 0);
  const total = totalMade + totalMiss;
  const acc = total ? Math.round((totalMade / total) * 100) : 0;
  const club = getClub(user.clubId);

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-5 py-4 grid md:grid-cols-[1fr,300px] xl:grid-cols-[1fr,340px] gap-4">
      {/* CANCHA */}
      <div className="card p-3 sm:p-4">
        <div className="text-[10px] uppercase tracking-wider text-white/55 mb-2">Tocá el campo para registrar una patada</div>
        <div ref={wrapRef} className="relative max-w-[520px] mx-auto">
          <RugbyField onTap={onTap}>
            {kicks.map(k => {
              const cx = (k.x/100)*FIELD_W;
              const cy = (k.y/100)*FIELD_H;
              return (
                <g key={k.id} data-kick onClick={(e) => { e.stopPropagation(); editKick(k); }} style={{ cursor: 'pointer' }}>
                  <circle cx={cx} cy={cy} r="3.0" fill="rgba(0,0,0,0.55)"/>
                  <circle cx={cx} cy={cy} r="2.4" fill={colorFor(k.made, k.missed)} stroke="#fff" strokeWidth="0.4"/>
                  <text x={cx} y={cy + 0.9} fontSize="2.2" fontWeight="700" textAnchor="middle" fill="#0c1812">
                    {k.made + k.missed || ''}
                  </text>
                </g>
              );
            })}
          </RugbyField>

          {popup && <KickPopup popup={popup} setPopup={setPopup} onConfirm={confirmPopup} onDelete={deletePopup} containerRef={wrapRef}/>}
        </div>
      </div>

      {/* PANEL LATERAL */}
      <aside className="card p-4 h-fit md:sticky md:top-24 grid gap-4">
        <div>
          <h3 className="text-[10px] uppercase tracking-wider text-white/55 mb-2">Sesión actual</h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini label="Puntos" value={kicks.length} color="text-violet-400"/>
            <Mini label="Metidas" value={totalMade} color="text-green-400"/>
            <Mini label="Efec." value={`${acc}%`} color="text-cyan-400"/>
          </div>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-wider text-white/55 mb-2">Puntos ({kicks.length})</div>
          {kicks.length === 0 ? (
            <p className="text-xs text-white/45 text-center py-4">Tocá el campo para agregar una patada</p>
          ) : (
            <ul className="grid gap-1.5 max-h-56 overflow-y-auto pr-1 no-scrollbar">
              {kicks.map((k, i) => {
                const t = k.made + k.missed;
                const pct = t ? Math.round(k.made / t * 100) : 0;
                return (
                  <li key={k.id} className="flex items-center gap-2 text-xs bg-white/5 rounded-lg px-2 py-1.5">
                    <span className="font-display text-white/55 w-5">{i + 1}</span>
                    <span style={{ background: colorFor(k.made, k.missed) }} className="w-2 h-2 rounded-full"/>
                    <span className="flex-1">{k.made} ✓ · {k.missed} ✗</span>
                    <span className="font-display text-sm">{pct}%</span>
                    <button onClick={() => editKick(k)} className="text-white/40 hover:text-white text-xs">✎</button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <button onClick={finish} className="btn btn-primary w-full" disabled={!kicks.length || saving}>
          {saving ? 'Guardando…' : kicks.length ? 'Guardar sesión' : 'Registrá al menos una patada'}
        </button>

        {kicks.length > 0 && (
          <button onClick={() => { setKicks([]); setPopup(null); }} className="btn btn-ghost w-full">Limpiar</button>
        )}

        <div className="rounded-xl border border-white/10 bg-white/5 p-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full grid place-items-center text-lg" style={{ background: `linear-gradient(135deg, ${club.color}, ${club.color2})` }}>🏉</div>
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-white/55">Jugador</div>
            <div className="font-semibold text-violet-300 truncate">{user.firstName} {user.lastName}</div>
            <div className="text-[11px] text-white/55 truncate">{user.position} · {user.division} · {club.name}</div>
          </div>
        </div>

        {savedMsg && <div className="text-sm text-center bg-green-500/10 border border-green-500/30 text-green-300 rounded-xl p-2">{savedMsg}</div>}
      </aside>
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

function KickPopup({ popup, setPopup, onConfirm, onDelete, containerRef }) {
  // posiciona el popup encima del punto. Si toca cerca del borde derecho/inferior, lo ajusta.
  const left = `clamp(8px, ${popup.x}% - 95px, calc(100% - 200px))`;
  const top  = `clamp(8px, ${popup.y}% - 120px, calc(100% - 180px))`;
  const isEdit = !!popup.editId;
  return (
    <div className="absolute z-20" style={{ left, top, width: 200 }}>
      <div className="rounded-xl border border-violet-400/40 bg-[#15101f] shadow-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] uppercase tracking-wider text-violet-300 font-bold">{isEdit ? '✏ Editar patada' : '+ Nueva patada'}</div>
          <button onClick={() => setPopup(null)} className="text-white/55 hover:text-white text-sm w-6 h-6 grid place-items-center rounded">✕</button>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <NumberField label="Metidas" value={popup.made}   onChange={(v) => setPopup({ ...popup, made: Math.max(0, v) })} color="text-green-400"/>
          <NumberField label="Erradas" value={popup.missed} onChange={(v) => setPopup({ ...popup, missed: Math.max(0, v) })} color="text-red-400"/>
        </div>
        <div className="flex gap-2">
          <button onClick={onConfirm} className="btn btn-primary flex-1 !min-h-9 !py-1.5">{isEdit ? 'Guardar' : 'Agregar'}</button>
          {isEdit && <button onClick={onDelete} className="btn btn-danger !min-h-9 !py-1.5 !px-2">🗑</button>}
        </div>
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange, color = '' }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-wider text-white/55 mb-0.5">{label}</div>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(value - 1)} className="w-7 h-8 rounded bg-white/5 border border-white/15 text-sm">−</button>
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value || '0', 10))}
          className={`!min-h-8 !py-1 !px-1 text-center !text-base font-display ${color}`}
        />
        <button onClick={() => onChange(value + 1)} className="w-7 h-8 rounded bg-white/5 border border-white/15 text-sm">+</button>
      </div>
    </div>
  );
}
