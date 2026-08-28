import { useEffect, useState } from 'react';

const DISMISS_KEY = 'pateadores.installDismissedAt';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

function isStandalone() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches
      || window.navigator.standalone === true; // iOS
}

function isIOS() {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
}

function recentlyDismissed() {
  const raw = localStorage.getItem(DISMISS_KEY);
  if (!raw) return false;
  return (Date.now() - parseInt(raw, 10)) < COOLDOWN_MS;
}

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null); // beforeinstallprompt event (Android)
  const [showIOS, setShowIOS] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (isStandalone()) { setInstalled(true); return; }
    if (recentlyDismissed()) return;

    // Android / Chrome / Edge: esperamos el evento del navegador
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('appinstalled', onInstalled);

    // iOS: no hay evento, así que mostramos el banner después de un pequeño delay
    if (isIOS()) {
      const t = setTimeout(() => setShowIOS(true), 2500);
      return () => {
        window.removeEventListener('beforeinstallprompt', onPrompt);
        window.removeEventListener('appinstalled', onInstalled);
        clearTimeout(t);
      };
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setDeferred(null);
    setShowIOS(false);
    setShowIOSInstructions(false);
  }

  async function installAndroid() {
    if (!deferred) return;
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === 'accepted') {
      setInstalled(true);
    } else {
      dismiss();
    }
    setDeferred(null);
  }

  if (installed) return null;

  // Modal grande con instrucciones iOS
  if (showIOSInstructions) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        onClick={dismiss}
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 1rem)' }}
      >
        <div className="card w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-xl grid place-items-center text-2xl bg-gradient-to-br from-violet-500 to-purple-700">🏉</div>
            <div>
              <h3 className="font-display text-xl leading-none">Instalar KickTracker</h3>
              <p className="text-xs text-white/60">En 2 pasos</p>
            </div>
          </div>

          <ol className="grid gap-3 text-sm">
            <li className="flex items-start gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full grid place-items-center font-display bg-violet-500/20 border border-violet-400/40 text-violet-300">1</span>
              <div>
                Tocá el botón <strong>Compartir</strong> <span aria-hidden>⎙</span> en la barra de Safari (abajo en iPhone, arriba en iPad).
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="shrink-0 w-7 h-7 rounded-full grid place-items-center font-display bg-violet-500/20 border border-violet-400/40 text-violet-300">2</span>
              <div>
                Bajá hasta <strong>"Agregar a pantalla de inicio"</strong> <span aria-hidden>➕</span> → tocá <strong>Agregar</strong>.
              </div>
            </li>
          </ol>

          <p className="text-[11px] text-white/55 mt-4">La app aparecerá en tu home con el ícono de la pelota y se abrirá pantalla completa, como nativa.</p>

          <button onClick={dismiss} className="btn btn-primary w-full mt-4">Entendido</button>
        </div>
      </div>
    );
  }

  // Banner inferior
  if (!deferred && !showIOS) return null;

  return (
    <div
      className="fixed inset-x-0 z-40 px-3 sm:px-5 pointer-events-none"
      style={{ bottom: 'max(env(safe-area-inset-bottom), 0.75rem)' }}
    >
      <div className="mx-auto max-w-md pointer-events-auto card p-3 flex items-center gap-3 shadow-2xl border border-violet-400/30">
        <div className="w-10 h-10 rounded-xl grid place-items-center text-xl bg-gradient-to-br from-violet-500 to-purple-700 shrink-0" aria-hidden>🏉</div>
        <div className="flex-1 min-w-0">
          <div className="font-display text-sm leading-tight">Instalá KickTracker</div>
          <div className="text-[11px] text-white/60 leading-tight truncate">
            Acceso directo, pantalla completa, sin barra del navegador.
          </div>
        </div>
        {deferred ? (
          <button onClick={installAndroid} className="btn btn-primary !min-h-9 !py-1.5 !px-3 text-xs shrink-0">Instalar</button>
        ) : (
          <button onClick={() => setShowIOSInstructions(true)} className="btn btn-primary !min-h-9 !py-1.5 !px-3 text-xs shrink-0">Cómo</button>
        )}
        <button onClick={dismiss} className="text-white/55 hover:text-white text-base w-7 h-7 grid place-items-center rounded-lg shrink-0" aria-label="Cerrar">✕</button>
      </div>
    </div>
  );
}
