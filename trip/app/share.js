// 여행한편 웹판 · 로그인과 가족 · 친구와 같이 보기 (2026-12-13)
// Firebase 프로젝트 moon-d528d (moontr.site 다른 웹앱과 같은 설정 · 구글 로그인). 웹에서는 구글만 (Apple 로그인은 앱에서만)
// 저장 방식은 아이폰 앱과 같아요 — 바꾸지 마세요
//   trip_invites/{code 12자} = { owner, name, made }                    → 링크 https://moontr.site/trip/app/#/friend/{code} (7일)
//   trip_links/{a_b}          = { members:[a,b], names:{a,b}, invite, made } (a < b, 사전순)
//   trip_shares/{sid 20자}    = { v:1, owner, ownerName, title, country, city, start, end, summary, mates, cover, spots:[…], viewers, names, updated }
//   Storage trip_shares/{sid}/{사진id}.jpg (긴 쪽 1600 · JPEG 0.8 · 2MB 아래)
// 로그인 안 한 사람은 이 파일을 아예 불러오지 않아요 (app.js 가 필요할 때 import)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, signOut, deleteUser, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, deleteField, arrayRemove, collection, query, where } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getStorage, ref, uploadBytes, deleteObject, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';

const firebaseConfig = { apiKey: 'AIzaSyA3CxawUPIfGeBWyffsNbCSM3ymjKHLH6o', authDomain: 'moon-d528d.firebaseapp.com', projectId: 'moon-d528d', storageBucket: 'moon-d528d.firebasestorage.app', messagingSenderId: '126636401536', appId: '1:126636401536:web:25b8a8296ec42b86f99765' };
const app = initializeApp(firebaseConfig, 'trip');
const auth = getAuth(app);
const db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
const st = getStorage(app);

export const INVITE_DAYS = 7;
const WEEK = INVITE_DAYS * 24 * 60 * 60 * 1000;
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const rand = (n) => { const a = new Uint32Array(n); crypto.getRandomValues(a); return Array.from(a, (x) => AZ[x % AZ.length]).join(''); };
export const newSid = () => rand(20);
export const inviteURL = (code) => `https://moontr.site/trip/app/#/friend/${code}`;
export const okPhotoId = (id) => /^[A-Za-z0-9-]+$/.test(String(id || ''));

// ───── 로그인 ─────
export const user = () => auth.currentUser;
export const myName = () => { const u = auth.currentUser; if (!u) return ''; return (u.displayName || (u.email || '').split('@')[0] || '여행자').slice(0, 30); };
export function watch(fn) { return onAuthStateChanged(auth, fn); }
export const ready = new Promise((ok) => { const off = onAuthStateChanged(auth, (u) => { off(); ok(u); }); });
getRedirectResult(auth).catch(() => {});
const gProv = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };
export async function signIn() {
  try { await signInWithPopup(auth, gProv()); return auth.currentUser; }
  catch (e) {
    const c = e && e.code || '';
    if (/popup-closed|cancelled-popup/.test(c)) return null;
    if (/popup-blocked|operation-not-supported/.test(c)) { await signInWithRedirect(auth, gProv()); return null; }
    throw e;
  }
}
export const logOut = () => signOut(auth);

// ───── 사람 잇기 ─────
export async function createInvite() {
  const u = auth.currentUser; if (!u) throw Object.assign(new Error('login'), { code: 'need-login' });
  const code = rand(12), made = Date.now();
  await setDoc(doc(db, 'trip_invites', code), { owner: u.uid, name: myName(), made });
  return { code, made, uid: u.uid };
}
export async function deleteInvite(code) { try { await deleteDoc(doc(db, 'trip_invites', code)); } catch {} }
// 받은 초대 열기 → { status: 'linked'|'already'|'mine'|'expired'|'gone', name, other, id }
export async function acceptInvite(code) {
  const u = auth.currentUser; if (!u) throw Object.assign(new Error('login'), { code: 'need-login' });
  const s = await getDoc(doc(db, 'trip_invites', code));
  if (!s.exists()) return { status: 'gone' };
  const inv = s.data();
  if (inv.owner === u.uid) return { status: 'mine', name: inv.name };
  if (!(Date.now() - inv.made < WEEK)) return { status: 'expired', name: inv.name };
  const [a, b] = [u.uid, inv.owner].sort(), id = `${a}_${b}`;
  const had = await getDoc(doc(db, 'trip_links', id)).catch(() => null);
  if (had && had.exists()) return { status: 'already', name: inv.name, other: inv.owner, id };
  await setDoc(doc(db, 'trip_links', id), { members: [a, b], names: { [u.uid]: myName(), [inv.owner]: String(inv.name || '').slice(0, 40) }, invite: code, made: Date.now() });
  return { status: 'linked', name: inv.name, other: inv.owner, id };
}
// 내 가족 · 친구 [{ id, uid, name, made }]
export async function links() {
  const u = auth.currentUser; if (!u) return [];
  const q = await getDocs(query(collection(db, 'trip_links'), where('members', 'array-contains', u.uid)));
  return q.docs.map((d) => { const x = d.data(), o = (x.members || []).find((m) => m !== u.uid) || ''; return { id: d.id, uid: o, name: (x.names || {})[o] || '이름 없음', made: x.made || 0 }; })
    .filter((x) => x.uid).sort((p, q2) => p.made - q2.made);
}
export const unlink = (id) => deleteDoc(doc(db, 'trip_links', id));

// ───── 여행 공유 (보내는 쪽) ─────
const photoRef = (sid, pid) => ref(st, `trip_shares/${sid}/${pid}.jpg`);
// 문서를 먼저 쓰고(사진 규칙이 이 문서의 owner 를 봐요) 새 사진 올리기 · 빠진 사진 지우기. onStep(올린 수, 올릴 수)
export async function pushShare(sid, data, { upload = [], remove = [], blobOf, onStep }) {
  const u = auth.currentUser; if (!u) throw Object.assign(new Error('login'), { code: 'need-login' });
  await setDoc(doc(db, 'trip_shares', sid), { ...data, v: 1, owner: u.uid, ownerName: myName(), updated: Date.now() });
  const done = [], fail = [];
  let n = 0;
  onStep && onStep(0, upload.length);
  for (const pid of upload) {
    if (!okPhotoId(pid)) { fail.push(pid); continue; }
    try {
      const b = await blobOf(pid);
      if (!b) { fail.push(pid); } else { await uploadBytes(photoRef(sid, pid), b, { contentType: 'image/jpeg', cacheControl: 'private, max-age=31536000' }); done.push(pid); }
    } catch (e) { if (e && /unauthorized|permission/i.test(e.code || '')) throw e; fail.push(pid); }
    onStep && onStep(++n, upload.length);
  }
  for (const pid of remove) { try { await deleteObject(photoRef(sid, pid)); } catch {} }
  // 못 올린 사진(이 브라우저에서 열 수 없는 사진 등)은 문서에서 빼요 → 같이 보는 사람에게 빈 칸이 안 보이게
  if (fail.length) {
    const bad = new Set(fail), keep = (a) => (a || []).filter((x) => !bad.has(x));
    const spots = (data.spots || []).map((s) => ({ ...s, photos: keep(s.photos), favs: keep(s.favs), photoMemo: Object.fromEntries(Object.entries(s.photoMemo || {}).filter(([k]) => !bad.has(k))) }));
    await setDoc(doc(db, 'trip_shares', sid), { ...data, spots, cover: bad.has(data.cover) ? '' : (data.cover || ''), v: 1, owner: u.uid, ownerName: myName(), updated: Date.now() });
  }
  return { done, fail };
}
// 공유 그만하기: 사진부터 지우고 문서를 지워요 (사진 규칙이 문서를 보니까)
export async function stopShare(sid, photoIds = []) {
  let ids = photoIds;
  try { const s = await getDoc(doc(db, 'trip_shares', sid)); if (s.exists()) ids = [...new Set([...ids, ...(s.data().spots || []).flatMap((p) => p.photos || [])])]; } catch {}
  for (const pid of ids) { if (okPhotoId(pid)) { try { await deleteObject(photoRef(sid, pid)); } catch {} } }
  await deleteDoc(doc(db, 'trip_shares', sid));
}
export async function mineShared() {
  const u = auth.currentUser; if (!u) return [];
  const q = await getDocs(query(collection(db, 'trip_shares'), where('owner', '==', u.uid)));
  return q.docs.map((d) => ({ sid: d.id, ...d.data() }));
}

// ───── 같이 보는 여행 (받는 쪽) ─────
export async function sharedWithMe() {
  const u = auth.currentUser; if (!u) return [];
  const q = await getDocs(query(collection(db, 'trip_shares'), where('viewers', 'array-contains', u.uid)));
  return q.docs.map((d) => ({ sid: d.id, ...d.data() })).sort((a, b) => (a.start < b.start ? 1 : -1));
}
export async function getShare(sid) { const s = await getDoc(doc(db, 'trip_shares', sid)); return s.exists() ? { sid, ...s.data() } : null; }
export async function leaveShare(sid) {
  const u = auth.currentUser; if (!u) return;
  await updateDoc(doc(db, 'trip_shares', sid), { viewers: arrayRemove(u.uid), [`names.${u.uid}`]: deleteField() });
}
const urls = new Map();
export function photoURL(sid, pid) {
  const k = sid + '/' + pid;
  if (!urls.has(k)) urls.set(k, getDownloadURL(photoRef(sid, pid)).catch(() => { urls.delete(k); return ''; }));
  return urls.get(k);
}

// ───── 계정 지우기: 내가 공유한 여행 · 사진, 이어진 사람, 초대, 내가 보던 여행에서 나를 빼고 → 계정 지우기 ─────
export async function deleteAccount(inviteCodes = [], onStep) {
  const u = auth.currentUser; if (!u) return;
  onStep && onStep('공유한 여행과 사진을 지우는 중');
  for (const s of await mineShared().catch(() => [])) { try { await stopShare(s.sid); } catch {} }
  onStep && onStep('같이 보던 여행에서 나를 빼는 중');
  for (const s of await sharedWithMe().catch(() => [])) { try { await leaveShare(s.sid); } catch {} }
  onStep && onStep('이어진 가족 · 친구를 끊는 중');
  for (const l of await links().catch(() => [])) { try { await unlink(l.id); } catch {} }
  for (const c of inviteCodes) await deleteInvite(c);
  onStep && onStep('계정을 지우는 중');
  try { await deleteUser(u); }
  catch (e) { if (/requires-recent-login/.test(e.code || '')) { await reauthenticateWithPopup(u, gProv()); await deleteUser(u); } else throw e; }
}

// 오류를 사람 말로
export function why(e) {
  const c = String((e && e.code) || (e && e.message) || '');
  if (/permission-denied|unauthorized|storage\/unauthorized/.test(c)) return 'denied';
  if (/unavailable|network|offline|failed-precondition|deadline/.test(c)) return 'network';
  if (/need-login|unauthenticated/.test(c)) return 'login';
  if (/quota|resource-exhausted/.test(c)) return 'quota';
  return 'etc';
}
