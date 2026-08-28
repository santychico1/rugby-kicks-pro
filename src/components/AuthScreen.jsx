import { useState } from 'react';
import { CLUBS, POSITIONS, DIVISIONS } from '../data/constants.js';
import { login, register, loginWithGoogle, completeProfile, isDemo } from '../firebase/authService.js';

export default function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [pending, setPending] = useState(null); // perfil google sin completar
  const [form, setForm] = useState({
    email: '', password: '',
    firstName: '', lastName: '',
    position: POSITIONS[0], division: DIVISIONS[0],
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
      const profile = mode === 'login' ? await login(form) : await register(form);
      onAuth(profile);
    } catch (e) {
      setErr(prettyAuthError(e));
    } finally { setLoading(false); }
  }

  async function google() {
    setErr(null); setLoading(true);
    try {
      const result = await loginWithGoogle();
      if (result.needsProfile) {
        // pre-rellenar nombre / apellido desde Google si hay displayName
        const [firstName = '', ...rest] = (result.displayName || '').split(' ');
        const lastName = rest.join(' ');
        setForm(s => ({ ...s, firstName: firstName || s.firstName, lastName: lastName || s.lastName, email: result.email || '' }));
        setPending(result);
      } else {
        onAuth(result);
      }
    } catch (e) {
      setErr(prettyAuthError(e));
    } finally { setLoading(false); }
  }

  async function finishGoogle(e) {
    e.preventDefault();
    setErr(null); setLoading(true);
    try {
      const profile = await completeProfile({
        uid: pending.uid,
        email: pending.email || form.email,
        photoURL: pending.photoURL,
        firstName: form.firstName,
        lastName: form.lastName,
        position: form.position,
        division: form.division,
        clubId: form.clubId,
        role: form.role,
      });
      onAuth(profile);
    } catch (e) {
      setErr(prettyAuthError(e));
    } finally { setLoading(false); }
  }

  // Step 2: usuario Google sin perfil → completar datos
  if (pending) {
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
          <form onSubmit={finishGoogle} className="grid gap-3">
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
            <button type="submit" className="btn btn-primary mt-1" disabled={loading}>
              {loading ? '...' : 'Crear mi perfil'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-start sm:justify-center py-6 px-4">
      <div className="w-full max-w-md card p-5 sm:p-7">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-xl grid place-items-center text-2xl bg-gradient-to-br from-violet-500 to-purple-700 shadow-[0_4px_14px_rgba(126,34,206,0.5)]" aria-hidden>🏉</div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl leading-none">KICK<span className="brand-grad">TRACKER</span></h1>
            <p className="text-xs text-white/60">Unión de Rugby de Tucumán</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-4 p-1 bg-white/5 rounded-xl">
          {['login','register'].map(m => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`btn !min-h-10 ${mode === m ? 'btn-primary' : 'btn-ghost !border-0 !bg-transparent'}`}
            >
              {m === 'login' ? 'Ingresar' : 'Registrarme'}
            </button>
          ))}
        </div>

        {/* Google */}
        <button
          type="button"
          onClick={google}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 min-h-12 rounded-xl bg-white text-[#202124] font-semibold hover:bg-white/95 transition disabled:opacity-50 mb-3"
        >
          <GoogleG/> Continuar con Google
        </button>

        <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-white/40 my-1">
          <div className="flex-1 h-px bg-white/10"/>o<div className="flex-1 h-px bg-white/10"/>
        </div>

        <form onSubmit={submit} className="grid gap-3 mt-3">
          {mode === 'register' && (
            <>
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
            </>
          )}

          <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required autoComplete="email"/>
          <input type="password" placeholder="Contraseña" value={form.password} onChange={set('password')} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}/>

          {err && <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">{err}</div>}

          <button type="submit" className="btn btn-primary mt-1" disabled={loading}>
            {loading ? '...' : mode === 'login' ? 'Ingresar' : 'Crear cuenta'}
          </button>

          {isDemo() && (
            <p className="text-[11px] text-white/50 text-center mt-1">
              Sin conexión a la base · los datos se guardan en este dispositivo
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

function prettyAuthError(e) {
  const code = e?.code || '';
  if (code === 'auth/popup-closed-by-user') return 'Cerraste la ventana antes de terminar.';
  if (code === 'auth/popup-blocked')        return 'El navegador bloqueó la ventana de Google. Permitilo y reintentá.';
  if (code === 'auth/account-exists-with-different-credential') return 'Ya hay una cuenta con ese email usando otro método.';
  if (code === 'auth/invalid-credential')   return 'Email o contraseña incorrectos.';
  if (code === 'auth/wrong-password')       return 'Contraseña incorrecta.';
  if (code === 'auth/user-not-found')       return 'No existe un usuario con ese email.';
  if (code === 'auth/email-already-in-use') return 'Ese email ya está registrado. Iniciá sesión.';
  if (code === 'auth/weak-password')        return 'La contraseña es muy débil (mínimo 6 caracteres).';
  if (code === 'auth/operation-not-allowed') return 'El método no está habilitado en Firebase. Activá Google en Authentication.';
  return e?.message || 'Error de autenticación';
}

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 18 18" aria-hidden>
      <path d="M17.64 9.2c0-.64-.06-1.25-.17-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.71v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.61z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.32A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
      <path d="M3.97 10.72A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.18.28-1.72V4.96H.96A9.002 9.002 0 0 0 0 9c0 1.45.35 2.83.96 4.04l3.01-2.32z" fill="#FBBC05"/>
      <path d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A8.997 8.997 0 0 0 .96 4.96l3.01 2.32C4.68 5.16 6.66 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  );
}

function RoleToggle({ value, onChange }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-white/60 mb-2">Yo soy</p>
      <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-xl">
        <button
          type="button"
          onClick={() => onChange('player')}
          className={`btn !min-h-10 !py-2 ${value === 'player' ? 'btn-primary' : 'btn-ghost !border-0 !bg-transparent'}`}
        >
          🏉 Jugador
        </button>
        <button
          type="button"
          onClick={() => onChange('coach')}
          className={`btn !min-h-10 !py-2 ${value === 'coach' ? 'btn-primary' : 'btn-ghost !border-0 !bg-transparent'}`}
        >
          👔 Entrenador
        </button>
      </div>
      {value === 'coach' && (
        <p className="text-[10px] text-white/50 mt-1.5">Como entrenador vas a ver el panel completo del club con las estadísticas de todos los pateadores.</p>
      )}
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
