import { useState } from 'react';
import { CLUBS, POSITIONS, DIVISIONS } from '../data/constants.js';
import { completeProfile } from '../firebase/authService.js';

export default function CompleteProfile({ pending, onAuth, onCancel }) {
  const [firstName, fn1] = (pending.displayName || '').split(' ');
  const [form, setForm] = useState({
    firstName: firstName || '',
    lastName: fn1 || '',
    position: POSITIONS[0],
    division: DIVISIONS[0],
    clubId: CLUBS[0].id,
    role: 'player',
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const set = (k) => (e) => setForm(s => ({ ...s, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setErr(null); setLoading(true);
    try {
      const profile = await completeProfile({
        uid: pending.uid,
        email: pending.email,
        photoURL: pending.photoURL,
        ...form,
      });
      onAuth(profile);
    } catch (e) {
      setErr(e.message || 'No se pudo crear el perfil.');
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-start sm:justify-center py-6 px-4">
      <div className="w-full max-w-md card p-5 sm:p-7">
        <div className="flex items-center gap-3 mb-5">
          {pending.photoURL ? (
            <img src={pending.photoURL} alt="" className="w-12 h-12 rounded-xl object-cover border border-white/20"/>
          ) : (
            <div className="w-12 h-12 rounded-xl grid place-items-center text-2xl bg-gradient-to-br from-violet-500 to-purple-700">🏉</div>
          )}
          <div className="min-w-0">
            <div className="text-xs text-violet-300 uppercase tracking-wider">Bienvenido</div>
            <h1 className="font-display text-xl leading-tight truncate">{pending.displayName || pending.email}</h1>
            <p className="text-[11px] text-white/60 truncate">{pending.email}</p>
          </div>
        </div>
        <p className="text-sm text-white/70 mb-4">Completá tus datos para terminar de registrarte:</p>
        <form onSubmit={submit} className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Nombre" value={form.firstName} onChange={set('firstName')} required/>
            <input placeholder="Apellido" value={form.lastName} onChange={set('lastName')} required/>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={form.position} onChange={set('position')}>
              {POSITIONS.map(p => <option key={p}>{p}</option>)}
            </select>
            <select value={form.division} onChange={set('division')}>
              {DIVISIONS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>
          <ClubPicker value={form.clubId} onChange={(id) => setForm(s => ({ ...s, clubId: id }))}/>
          <RoleToggle value={form.role} onChange={(role) => setForm(s => ({ ...s, role }))}/>
          {err && <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">{err}</div>}
          <div className="flex gap-2 mt-1">
            <button type="button" onClick={onCancel} className="btn btn-ghost">Cancelar</button>
            <button type="submit" className="btn btn-primary flex-1" disabled={loading}>
              {loading ? '...' : 'Crear mi perfil'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RoleToggle({ value, onChange }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-white/60 mb-2">Yo soy</p>
      <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-xl">
        <button type="button" onClick={() => onChange('player')} className={`btn !min-h-10 !py-2 ${value === 'player' ? 'btn-primary' : 'btn-ghost !border-0 !bg-transparent'}`}>🏉 Jugador</button>
        <button type="button" onClick={() => onChange('coach')} className={`btn !min-h-10 !py-2 ${value === 'coach' ? 'btn-primary' : 'btn-ghost !border-0 !bg-transparent'}`}>👔 Entrenador</button>
      </div>
    </div>
  );
}

function ClubPicker({ value, onChange }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-white/60 mb-2">Tu club</p>
      <div className="grid grid-cols-3 xs:grid-cols-3 sm:grid-cols-4 gap-2">
        {CLUBS.map(c => {
          const active = c.id === value;
          const bg = `linear-gradient(135deg, ${c.color} 0%, ${c.color} 55%, ${c.color2} 55%, ${c.color2} 100%)`;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onChange(c.id)}
              className={`relative overflow-hidden rounded-xl border transition shadow-sm ${active ? 'border-white scale-[1.03] ring-2 ring-white/40' : 'border-white/10'}`}
              style={{ background: bg, minHeight: 68 }}
              aria-pressed={active}
            >
              <div className="relative z-10 p-2 text-center bg-black/35 backdrop-blur-[1px] h-full">
                <div className="font-display text-lg leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{c.short}</div>
                <div className="text-[9px] mt-1 leading-tight text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{c.name}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
