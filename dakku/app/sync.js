// DAKKU 웹 — 로그인(카카오 · Apple · Google)과 내 다이어리 받기 · 올리기
// 앱(Sync.swift)과 같은 자리를 REST 로 읽고 써요:
//   dakku_users/{uid}                 = { m: 다이어리 설정(JSON 글), t }
//   dakku_users/{uid}/pages/{쪽 번호}  = { j: 쪽(JSON 글, 펜 그림 뺌), d: 펜 그림(바이트), t }
//   dakku_users/{uid}/photos/{이름}    = { b: 사진(바이트), t }
// ⚠️ 쪽을 쓸 때는 j 와 t 만 바꿔요 (updateMask) → 앱의 펜 그림 d 는 그대로 남아요.
// ⚠️ 다른 기기가 그새 고쳤으면(updateTime 이 달라짐) 덮어쓰지 않고, 서버 것을 받아 내가 고친 스티커 · 글만 얹어요.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, signOut, setPersistence, browserLocalPersistence, GoogleAuthProvider, OAuthProvider } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const app = initializeApp({
  apiKey: 'AIzaSyA3CxawUPIfGeBWyffsNbCSM3ymjKHLH6o', authDomain: 'moon-d528d.firebaseapp.com', projectId: 'moon-d528d',
  storageBucket: 'moon-d528d.firebasestorage.app', messagingSenderId: '126636401536', appId: '1:126636401536:web:25b8a8296ec42b86f99765',
}, 'dakku');      // 이름 붙은 앱: moontr.site 관리자 로그인과 섞이지 않게
export const auth = getAuth(app);
const KAKAO = 'oidc.kakao';
const prov = k => {
  if (k === 'kakao') return new OAuthProvider(KAKAO);
  if (k === 'apple') { const p = new OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); p.setCustomParameters({ locale: 'ko' }); return p; }
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p;
};
export const kindName = k => k === 'kakao' ? '카카오' : k === 'apple' ? 'Apple' : 'Google';
export const kindOf = u => { const p = u?.providerData?.[0]?.providerId || ''; return p === KAKAO ? 'kakao' : p === 'apple.com' ? 'apple' : p === 'google.com' ? 'google' : ''; };
const INAPP = /KAKAOTALK/i.test(navigator.userAgent) ? 'kakao' : /Instagram|Barcelona|Threads|FBAN|FBAV|NAVER|Line\//i.test(navigator.userAgent) ? 'other' : '';
function errText(e, k) {
  const c = (e && e.code) || '';
  if (/popup-closed|cancelled-popup/.test(c)) return '';
  if (/popup-blocked/.test(c)) return '팝업이 막혔어요. 주소창 오른쪽에서 이 사이트의 팝업을 허용해 주세요.';
  if (/operation-not-allowed|configuration-not-found|invalid-provider-id|admin-restricted|invalid-oauth|unauthorized-domain/.test(c)) return `${kindName(k)} 로그인은 웹에서 준비 중이에요. 다른 방법으로 들어와 주세요.`;
  if (/account-exists-with-different-credential/.test(c)) return '같은 이메일로 다른 방법으로 가입되어 있어요. 처음 가입한 방법으로 들어와 주세요.';
  if (/network/.test(c)) return '인터넷 연결을 확인해 주세요.';
  return `로그인하지 못했어요 (${c || '알 수 없는 문제'})`;
}
export async function signIn(k) {
  if (INAPP === 'kakao') { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); return ''; }
  if (INAPP) return '이 앱 안의 브라우저에서는 로그인이 막혀요. 오른쪽 위 ⋯ 메뉴에서 \'브라우저로 열기\'를 눌러 사파리 · 크롬에서 로그인해 주세요.';
  try { await setPersistence(auth, browserLocalPersistence); await signInWithPopup(auth, prov(k)); return ''; } catch (e) { return errText(e, k); }
}
export const signOutNow = () => signOut(auth);
export const watch = f => onAuthStateChanged(auth, f);

// ── REST
const BASE = 'https://firestore.googleapis.com/v1/projects/moon-d528d/databases/(default)/documents';
export class Bad extends Error { constructor(code, body) { super('firestore ' + code); this.code = code; this.body = body; } }
/** 시험(?selftest 의 가짜 서버)에서만: 로그인 대신 쓸 사용자 */
let testUser = null;
export const __testUser = u => { testUser = u; };
async function req(path, method = 'GET', body) {
  const u = testUser || auth.currentUser; if (!u) throw new Bad(401);
  const token = await u.getIdToken();
  const r = await fetch(BASE + '/' + path, { method, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let o = null; try { o = text ? JSON.parse(text) : null; } catch { }
  if (r.status === 404) return { code: 404, o };
  if (r.status >= 400) throw new Bad(r.status, o);
  return { code: r.status, o };
}
const t = f => { const v = f?.t; return v ? (v.doubleValue ?? +(v.integerValue ?? 0)) : 0; };
const lastName = n => String(n || '').split('/').pop();
const root = (uid, book) => book ? `dakku_users/${uid}/books/${book}` : `dakku_users/${uid}`;
const isPrecond = e => e instanceof Bad && (e.code === 400 || e.code === 409 || e.code === 412) && /FAILED_PRECONDITION|precondition/i.test(JSON.stringify(e.body || ''));

/** 다이어리 설정 { meta, t, updateTime } — 없으면 null */
export async function getMeta(uid, book) {
  const { code, o } = await req(root(uid, book));
  if (code === 404 || !o?.fields?.m?.stringValue) return null;
  const s = o.fields.m.stringValue;
  if (s === 'gone') return null;
  return { meta: JSON.parse(s), raw: s, t: t(o.fields), updateTime: o.updateTime };
}
/** 쪽 모두 (펜 그림 d 는 받지 않아요): { id: { page, raw, t, updateTime } } */
export async function listPages(uid, book) {
  const out = {}; let token = '';
  do {
    const { code, o } = await req(`${root(uid, book)}/pages?pageSize=300&mask.fieldPaths=j&mask.fieldPaths=t` + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
    if (code === 404 || !o) break;
    for (const doc of o.documents || []) {
      const s = doc.fields?.j?.stringValue; if (!s) continue;
      try { out[lastName(doc.name)] = { page: JSON.parse(s), raw: s, t: t(doc.fields), updateTime: doc.updateTime }; } catch { }
    }
    token = o.nextPageToken || '';
  } while (token);
  return out;
}
/** 펜 그림이 있는 쪽 번호들 (그림은 받지 않고 이름만). 못 물으면 null */
export async function pagesWithInk(uid, book) {
  try {
    const parent = root(uid, book);
    const { o } = await req(`${parent}:runQuery`, 'POST', { structuredQuery: { from: [{ collectionId: 'pages' }], where: { fieldFilter: { field: { fieldPath: 'd' }, op: 'NOT_EQUAL', value: { nullValue: null } } }, select: { fields: [{ fieldPath: '__name__' }] } } });
    return new Set((o || []).map(r => r.document && lastName(r.document.name)).filter(Boolean));
  } catch { return null; }
}
/** 쪽 하나 다시 받기 (j · t 만) */
export async function getPage(uid, id, book) {
  const { code, o } = await req(`${root(uid, book)}/pages/${id}?mask.fieldPaths=j&mask.fieldPaths=t`);
  if (code === 404 || !o?.fields?.j) return null;
  return { page: JSON.parse(o.fields.j.stringValue), raw: o.fields.j.stringValue, t: t(o.fields), updateTime: o.updateTime };
}
/** 쪽 쓰기: j · t 만 (펜 그림 d 는 건드리지 않아요). updateTime 이 있으면 그새 바뀌었을 때 실패해요 → { conflict:true } */
export async function putPage(uid, page, updateTime, book) {
  const j = JSON.stringify(page), now = Date.now();
  let q = `${root(uid, book)}/pages/${page.id}?updateMask.fieldPaths=j&updateMask.fieldPaths=t`;
  q += updateTime ? '&currentDocument.updateTime=' + encodeURIComponent(updateTime) : '&currentDocument.exists=false';
  try {
    const { code, o } = await req(q, 'PATCH', { fields: { j: { stringValue: j }, t: { doubleValue: now } } });
    if (code === 404) return { conflict: true, gone: true };
    return { raw: j, t: now, updateTime: o.updateTime };
  } catch (e) { if (isPrecond(e) || (e instanceof Bad && e.code === 404)) return { conflict: true }; throw e; }
}
/** 쪽 지우기 (펜 그림까지). 그새 바뀌었으면 실패 */
export async function deletePage(uid, id, updateTime, book) {
  try { await req(`${root(uid, book)}/pages/${id}` + (updateTime ? '?currentDocument.updateTime=' + encodeURIComponent(updateTime) : ''), 'DELETE'); return {}; }
  catch (e) { if (isPrecond(e)) return { conflict: true }; throw e; }
}
/** 다이어리 설정 고치기: 서버에서 방금 것을 읽어 fix(meta) 로 고친 뒤, 그새 안 바뀌었을 때만 써요 (세 번까지 다시).
 *  m 은 읽은 그대로에서 고친 칸만 바뀌어요 (지갑 wallet 등 모르는 칸도 그대로). */
export async function editMeta(uid, fix, book) {
  for (let n = 0; n < 3; n++) {
    const cur = await getMeta(uid, book);
    if (!cur) throw new Bad(404);
    const m = JSON.parse(cur.raw);
    const walletBefore = JSON.stringify(m.wallet ?? null);
    if (fix(m) === false) return cur;
    if (JSON.stringify(m.wallet ?? null) !== walletBefore && !fix.wallet) throw new Error('지갑이 바뀌면 안 돼요');
    const s = JSON.stringify(m), now = Date.now();
    try {
      const { o } = await req(`${root(uid, book)}?updateMask.fieldPaths=m&updateMask.fieldPaths=t&currentDocument.updateTime=${encodeURIComponent(cur.updateTime)}`, 'PATCH', { fields: { m: { stringValue: s }, t: { doubleValue: now } } });
      return { meta: m, raw: s, t: now, updateTime: o.updateTime };
    } catch (e) { if (!isPrecond(e)) throw e; }
  }
  throw new Error('다른 기기와 겹쳐서 저장하지 못했어요');
}
/** 사진 받기 → blob 주소 */
const photoCache = {};
export function photoUrl(uid, name) {
  if (!photoCache[name]) photoCache[name] = (async () => {
    const { code, o } = await req(`dakku_users/${uid}/photos/${encodeURIComponent(name)}`);
    const b = code === 200 && o?.fields?.b?.bytesValue; if (!b) return '';
    const bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([a], { type: /\.png$/i.test(name) ? 'image/png' : 'image/jpeg' }));
  })().catch(() => '');
  return photoCache[name];
}
/** photos 에 있는 이름 · 올린 때(t) 모두 (바이트는 받지 않아요) → { 이름: t }. 못 물으면 null
 *  앱이 올리는 것: ink-{쪽 번호} = 펜 그림 PNG(투명 바탕, 쪽 크기), mine-… = 내가 만든 스티커 PNG */
export async function listPhotos(uid) {
  try {
    const out = {}; let token = '';
    do {
      const { code, o } = await req(`dakku_users/${uid}/photos?pageSize=300&mask.fieldPaths=t` + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
      if (code === 404 || !o) break;
      for (const d of o.documents || []) out[decodeURIComponent(lastName(d.name))] = t(d.fields);
      token = o.nextPageToken || '';
    } while (token);
    return out;
  } catch { return null; }
}
/** 그림 문서 하나 → blob 주소 ('' = 없음). ver 가 같으면 받아 둔 것을 써요 (ver 가 바뀌면 새로 받아요) */
const picCache = {};
export function picUrl(uid, name, ver = '') {
  const c = picCache[name];
  if (c && c.ver === ver) return c.p;
  const p = (async () => {
    const { code, o } = await req(`dakku_users/${uid}/photos/${encodeURIComponent(name)}`);
    const b = code === 200 && o?.fields?.b?.bytesValue; if (!b) return '';
    const bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([a], { type: 'image/png' }));
  })().catch(() => '');
  if (c) c.p.then(u => { if (u) setTimeout(() => URL.revokeObjectURL(u), 5000); });      // 예전 그림은 조금 뒤 놓아 줘요
  picCache[name] = { ver, p };
  return p;
}
/** 웹이 쪽을 저장해도 펜 그림은 그대로 → 받아 둔 그림의 ver 만 바꿔요 (다시 받지 않게) */
export function picRekey(name, from, to) { const c = picCache[name]; if (c && c.ver === from) c.ver = to; }
export const __picCacheClear = () => { for (const k in picCache) delete picCache[k]; };
/** 사진 올리기 (850KB 안). 이름은 앱처럼 번호.jpg */
export async function putPhoto(uid, name, bytes) {
  let s = ''; const a = new Uint8Array(bytes); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
  await req(`dakku_users/${uid}/photos/${encodeURIComponent(name)}`, 'PATCH', { fields: { b: { bytesValue: btoa(s) }, t: { doubleValue: Date.now() } } });
  photoCache[name] = Promise.resolve(URL.createObjectURL(new Blob([a], { type: 'image/jpeg' })));
}
export const listBooks = async uid => {
  const { code, o } = await req(`dakku_users/${uid}/books?pageSize=100&mask.fieldPaths=m&mask.fieldPaths=t`).catch(() => ({ code: 403 }));
  if (code !== 200 || !o) return [];
  return (o.documents || []).map(d => ({ id: lastName(d.name), raw: d.fields?.m?.stringValue })).filter(b => b.raw && b.raw !== 'gone').map(b => { try { return { id: b.id, meta: JSON.parse(b.raw) }; } catch { return null; } }).filter(Boolean);
};
