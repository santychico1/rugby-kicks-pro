import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db, FIREBASE_ENABLED } from './config.js';

const DEMO_KEY = 'pateadores.demoUser';

export function isDemo() { return !FIREBASE_ENABLED; }

export async function register({ email, password, firstName, lastName, position, division, clubId, role = 'player' }) {
  if (!FIREBASE_ENABLED) {
    const profile = { uid: `local-${Date.now()}`, email, firstName, lastName, position, division, clubId, role };
    localStorage.setItem(DEMO_KEY, JSON.stringify(profile));
    return profile;
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const profile = { uid: cred.user.uid, email, firstName, lastName, position, division, clubId, role };
  await setDoc(doc(db, 'users', cred.user.uid), profile);
  return profile;
}

export async function login({ email, password }) {
  if (!FIREBASE_ENABLED) {
    const raw = localStorage.getItem(DEMO_KEY);
    if (!raw) throw new Error('No hay cuenta registrada en este dispositivo.');
    return JSON.parse(raw);
  }
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const snap = await getDoc(doc(db, 'users', cred.user.uid));
  if (!snap.exists()) throw new Error('Perfil no encontrado.');
  return { uid: cred.user.uid, ...snap.data() };
}

export async function logout() {
  if (!FIREBASE_ENABLED) {
    localStorage.removeItem(DEMO_KEY);
    return;
  }
  await signOut(auth);
}

export function subscribeAuth(cb) {
  if (!FIREBASE_ENABLED) {
    const raw = localStorage.getItem(DEMO_KEY);
    cb(raw ? JSON.parse(raw) : null);
    return () => {};
  }
  return onAuthStateChanged(auth, async (u) => {
    if (!u) return cb(null);
    const snap = await getDoc(doc(db, 'users', u.uid));
    cb(snap.exists() ? { uid: u.uid, ...snap.data() } : { uid: u.uid, email: u.email || null, needsProfile: true, displayName: u.displayName || null, photoURL: u.photoURL || null });
  });
}

/**
 * Inicia sesión con Google. Devuelve:
 *  - { ...profile }                              si ya tenía perfil completo
 *  - { uid, email, needsProfile: true, displayName, photoURL } si recién entra
 */
export async function loginWithGoogle() {
  if (!FIREBASE_ENABLED) {
    throw new Error('Google sign-in requiere Firebase configurado.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  const u = cred.user;
  const snap = await getDoc(doc(db, 'users', u.uid));
  if (snap.exists()) return { uid: u.uid, ...snap.data() };
  return {
    uid: u.uid,
    email: u.email || null,
    displayName: u.displayName || null,
    photoURL: u.photoURL || null,
    needsProfile: true,
  };
}

/**
 * Completa el perfil de un usuario que se autenticó con Google
 * pero todavía no tiene documento en /users/{uid}.
 */
export async function completeProfile({ uid, email, firstName, lastName, position, division, clubId, photoURL, role = 'player' }) {
  const profile = { uid, email, firstName, lastName, position, division, clubId, photoURL: photoURL || null, role };
  if (!FIREBASE_ENABLED) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(profile));
    return profile;
  }
  await setDoc(doc(db, 'users', uid), profile);
  return profile;
}
