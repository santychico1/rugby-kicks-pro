import {
  collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp,
} from 'firebase/firestore';
import { db, FIREBASE_ENABLED } from './config.js';

const DEMO_KEY = 'pateadores.demoSessions';

function readDemo() {
  try { return JSON.parse(localStorage.getItem(DEMO_KEY) || '[]'); }
  catch { return []; }
}
function writeDemo(arr) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(arr));
}

export async function saveSession({ user, kicks }) {
  const made = kicks.reduce((s, k) => s + k.made, 0);
  const missed = kicks.reduce((s, k) => s + k.missed, 0);
  const total = made + missed;
  const payload = {
    uid: user.uid,
    email: user.email || null,
    firstName: user.firstName, lastName: user.lastName,
    position: user.position, division: user.division, clubId: user.clubId,
    kicks, made, missed, total,
    accuracy: total ? made / total : 0,
  };
  if (!FIREBASE_ENABLED) {
    const all = readDemo();
    all.unshift({ id: `s-${Date.now()}`, createdAt: Date.now(), ...payload });
    writeDemo(all);
    return;
  }
  await addDoc(collection(db, 'sessions'), { ...payload, createdAt: serverTimestamp() });
}

export function subscribeClubSessions(clubId, cb) {
  if (!FIREBASE_ENABLED) {
    const emit = () => cb(readDemo().filter(s => s.clubId === clubId));
    emit();
    const handler = (e) => { if (e.key === DEMO_KEY) emit(); };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }
  const q = query(
    collection(db, 'sessions'),
    where('clubId', '==', clubId),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

/**
 * Suscribe a TODAS las sesiones de la URT (para tab Liga).
 * Sin filtros — el ordering necesita un índice simple sobre createdAt (auto-creado).
 */
export function subscribeAllSessions(cb) {
  if (!FIREBASE_ENABLED) {
    const emit = () => cb(readDemo());
    emit();
    const handler = (e) => { if (e.key === DEMO_KEY) emit(); };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }
  const q = query(collection(db, 'sessions'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  }, (err) => {
    console.error('subscribeAllSessions error:', err);
    cb([]);
  });
}
