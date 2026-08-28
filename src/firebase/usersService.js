import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db, FIREBASE_ENABLED } from './config.js';

const DEMO_USER = 'pateadores.demoUser';

/**
 * Suscribe a todos los usuarios registrados en un club.
 * En modo demo devuelve solo el usuario local guardado.
 */
export function subscribeClubUsers(clubId, cb) {
  if (!FIREBASE_ENABLED) {
    try {
      const raw = localStorage.getItem(DEMO_USER);
      const u = raw ? JSON.parse(raw) : null;
      cb(u && u.clubId === clubId ? [u] : []);
    } catch {
      cb([]);
    }
    return () => {};
  }
  const q = query(collection(db, 'users'), where('clubId', '==', clubId));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map(d => ({ uid: d.id, ...d.data() })));
  }, (err) => {
    console.error('subscribeClubUsers error:', err);
    cb([]);
  });
}

/**
 * Suscribe a TODOS los usuarios de la URT (para tab Liga / vista super-admin).
 */
export function subscribeAllUsers(cb) {
  if (!FIREBASE_ENABLED) { cb([]); return () => {}; }
  return onSnapshot(collection(db, 'users'), (snap) => {
    cb(snap.docs.map(d => ({ uid: d.id, ...d.data() })));
  }, (err) => {
    console.error('subscribeAllUsers error:', err);
    cb([]);
  });
}
