/* 오답로그 로그인과 기록 맞추기 (2027-01-02 문쌤: 로그인하면 다른 기기에서도 같이 봐요)
   - 로그인하지 않아도 모두 써요. 로그인하면 사진과 오답을 서버에 올려 같은 계정의 다른 기기와 맞춰요
   - 기록 = odap_users/{로그인 번호} { d: 오답 · 비슷한 문제 · 푼 수(JSON 글), at: 고친 때, v }  본인만 읽고 써요 (관리자도 못 봐요)
   - 사진 = odap_users/{로그인 번호}/photos/{사진 번호} { b: 사진, m: 종류, t }  사진 번호는 기기에서 만든 번호 그대로
   - 맞추기: 지난번에 맞춘 모습(base)과 비교해서, 이 기기에서 고친 것은 이 기기 것, 안 고친 것은 서버 것을 써요.
     다른 기기에서 지운 오답은 여기서도 지워요 (여기서 고치지 않았을 때만)
   - 화면 모양 · 아이콘은 기기마다 따로예요 (맞추지 않아요)
   - 이름 붙은 파이어베이스 앱 "odap" (moontr.site 관리자 로그인과 섞이지 않게) */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithPopup, signInWithCredential, signInWithCustomToken, GoogleAuthProvider, OAuthProvider, signOut, deleteUser } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, doc, getDoc, setDoc, getDocs, deleteDoc, collection, runTransaction, Bytes } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const app = initializeApp({ apiKey:"AIzaSyA3CxawUPIfGeBWyffsNbCSM3ymjKHLH6o", authDomain:"moon-d528d.firebaseapp.com", projectId:"moon-d528d", storageBucket:"moon-d528d.firebasestorage.app", messagingSenderId:"126636401536", appId:"1:126636401536:web:25b8a8296ec42b86f99765" }, "odap");
const auth = getAuth(app), db = initializeFirestore(app, { experimentalAutoDetectLongPolling:true });
const KAKAO = "oidc.kakao", KIND = { "google.com":"구글", "apple.com":"Apple", [KAKAO]:"카카오" };
const OD = window.OD, S = OD.S;

/* 앱: 휴대폰 로그인 창에서 받은 열쇠를 넘겨요 (영어한장 · 다독다독과 같은 방식. 카카오는 로그인 다리 auth/server) */
const APP = !!window.Capacitor?.isNativePlatform?.(), FA = () => APP ? window.Capacitor.Plugins.FirebaseAuthentication : null, AUTH_BRIDGE = "https://moontr-auth.bellachord.workers.dev";
const no = m => Object.assign(new Error(m), { say:m });
async function appIn(kind){
  const P = FA(); if (!P) throw no("앱을 최신 버전으로 업데이트해 주세요");
  if (kind === "apple"){
    const r = await P.signInWithApple({ skipNativeAuth:true }), c = r && r.credential;
    if (!c || !c.idToken) throw no("Apple 로그인을 하지 못했어요. 다시 눌러 주세요");
    return signInWithCredential(auth, new OAuthProvider("apple.com").credential({ idToken:c.idToken, rawNonce:c.nonce }));
  }
  if (kind === "google"){
    const r = await P.signInWithGoogle(), c = r && r.credential;
    if (!c || !c.idToken) throw no("구글 로그인을 하지 못했어요. 다시 눌러 주세요");
    return signInWithCredential(auth, GoogleAuthProvider.credential(c.idToken, c.accessToken || null));
  }
  await P.signInWithOpenIdConnect({ providerId:KAKAO, skipNativeAuth:false });
  const t = await P.getIdToken({ forceRefresh:false }), idToken = t && t.token;
  try { await P.signOut(); } catch (e) {}
  if (!idToken) throw no("카카오 로그인을 하지 못했어요. 다시 눌러 주세요");
  let j = {};
  try { const r = await fetch(AUTH_BRIDGE + "/kakao", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ idToken }) }); j = await r.json().catch(() => ({})); }
  catch (e) { throw no("로그인 서버에 연결하지 못했어요. 인터넷을 확인해 주세요"); }
  if (!j.token) throw no(j.error || "카카오 로그인을 하지 못했어요");
  return signInWithCustomToken(auth, j.token);
}

/* ── 이 기기에 적어 두는 것
   odap-sync  = { uid: 이 기기 기록의 주인, base: 지난번 맞춘 모습 { items: {번호: JSON}, sim: {유형: JSON} }, up: 서버에 있는 사진 번호 }
   odap-guest = 로그인 전에 쓰던 기록을 합치지 않고 치워 둔 것 (로그아웃하면 되돌려요) */
const box = { get:k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, put:(k, v) => { try { localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); return true; } catch (e) { return false; } }, del:k => { try { localStorage.removeItem(k); } catch (e) {} } };
let st = box.get("odap-sync") || {};
const keepSt = () => box.put("odap-sync", st);
const J = x => JSON.stringify(x);
let user = null, ready = false, timer = null, busy = false, running = null, again = false;
const meRef = () => doc(db, "odap_users", user.uid), picRef = id => doc(db, "odap_users", user.uid, "photos", id);
const note = t => { if (window.ODuser){ window.ODuser.note = t; OD.draw(); } };
const FAIL = "지금은 서버에 저장하지 못했어요. 기록은 이 기기에 그대로 있어요.";
const pics = L => L.flatMap(i => [i.ph, i.p2, i.p3]).filter(x => typeof x === "string" && x);
const mine = () => ({ items:S.items, sim:S.sim, dy:S.dy });
function snap(){ st.base = { items:Object.fromEntries(S.items.map(i => [String(i.id), J(i)])), sim:Object.fromEntries(Object.entries(S.sim || {}).map(([k, v]) => [k, J(v)])) }; }
function blank(dropPics){ if (dropPics) pics(S.items).forEach(OD.delP); S.items = []; S.sim = {}; S.dy = {}; OD.keep(); }

/* 서버 기록 R 을 이 기기 기록에 합쳐요. 바뀌었으면 true */
function merge(R){
  const B = st.base || { items:{}, sim:{} }, RI = new Map((Array.isArray(R.items) ? R.items : []).filter(i => i && Number.isFinite(+i.id)).map(i => [String(i.id), i]));
  const out = [], drop = []; let ch = false;
  for (const l of S.items){
    const id = String(l.id), r = RI.get(id), b = B.items[id], lj = J(l);
    RI.delete(id);
    if (r){ if (b !== undefined && lj === b && J(r) !== lj){ out.push(r); ch = true; } else out.push(l); }
    else if (b !== undefined && lj === b){ drop.push(l); ch = true; }          // 다른 기기에서 지웠어요
    else out.push(l);                                                         // 이 기기에서 새로 담았거나 고쳤어요
  }
  for (const [id, r] of RI) if (B.items[id] === undefined){ out.push(r); ch = true; }   // 다른 기기에서 새로 담았어요 (여기서 지운 것은 빼요)
  const keep = new Set(pics(out)); pics(drop).forEach(p => { if (!keep.has(p)) OD.delP(p); });
  S.items = out;
  const ls = S.sim || {}, rs = R.sim && typeof R.sim === "object" ? R.sim : {}, sim = {};
  for (const k of new Set([...Object.keys(ls), ...Object.keys(rs)])){
    const l = ls[k], r = rs[k], b = B.sim[k];
    if (l && r) sim[k] = b !== undefined && J(l) === b ? r : l;
    else if (l) { if (!(b !== undefined && J(l) === b)) sim[k] = l; }
    else if (b === undefined) sim[k] = r;
    if (J(sim[k]) !== J(l)) ch = true;
  }
  S.sim = sim;
  const dy = { ...(S.dy || {}) };
  for (const [k, v] of Object.entries(R.dy || {})) if (Array.isArray(v)){ const a = dy[k] || [0, 0], m = [Math.max(a[0] || 0, +v[0] || 0), Math.max(a[1] || 0, +v[1] || 0)]; if (J(m) !== J(dy[k])){ dy[k] = m; ch = true; } }
  S.dy = dy;
  return ch;
}

/* 맞추기: 서버를 읽어 합치고, 합친 것을 다시 써요 (다른 기기에서 쓴 것을 덮어쓰지 않게). 그다음 사진 */
async function sync(){
  clearTimeout(timer); timer = null;
  if (!user || !ready) return false;
  if (running){ again = true; return running; }
  running = (async () => {
    const u = user; let ch = false;
    if (navigator.onLine === false){ note(FAIL); return false; }
    try {
      await runTransaction(db, async tx => {
        const s = await tx.get(meRef());
        if (user !== u) throw { code:"switched" };
        let R = null; if (s.exists()){ try { R = JSON.parse(s.data().d); } catch (e) {} }
        if (R && merge(R)) ch = true;
        const d = J(mine());
        if (!R || d !== s.data().d) tx.set(meRef(), { d, at:Date.now(), v:1 });
      });
    } catch (e) { if (user === u) note(/resource-exhausted|too large|exceeds/i.test(String(e && (e.code || e.message))) ? "기록이 너무 커서 서버에 다 못 올렸어요. 다 익힌 문제를 조금 지워 주세요." : FAIL); return false; }
    if (user !== u) return false;
    snap(); keepSt(); OD.keep(); if (ch) OD.draw();
    await photos(u);
    if (user === u) note("사진과 오답을 서버에 저장했어요. 같은 계정으로 다른 기기에서 로그인하면 이어져요.");
    return true;
  })();
  try { return await running; } finally { running = null; if (again){ again = false; ODpush(); } }
}

/* 사진: 이 기기에만 있는 것은 올리고, 서버에만 있는 것은 받고, 이제 안 쓰는 것은 서버에서 지워요 */
async function shrink(b){
  if (b.size <= 900e3) return b;
  const im = await createImageBitmap(b); let s = Math.min(1, 1800 / Math.max(im.width, im.height)), q = .82, out = b;
  for (let k = 0; k < 6 && out.size > 900e3; k++){
    const c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    out = await new Promise(r => c.toBlob(r, "image/jpeg", q)) || out; q -= .12; s *= .85;
  }
  return out;
}
async function photos(u){
  const up = new Set(st.up || []), used = new Set(pics(S.items)); let got = 0;
  for (const id of used){
    if (user !== u) return;
    if (up.has(id)) { if (!await OD.getP(id)) { if (await fetchPic(id)) got++; } continue; }
    const b = await OD.getP(id);
    try {
      if (b){ const x = await shrink(b); await setDoc(picRef(id), { b:Bytes.fromUint8Array(new Uint8Array(await x.arrayBuffer())), m:x.type || "image/jpeg", t:Date.now() }); up.add(id); }
      else if (await fetchPic(id)){ up.add(id); got++; }
    } catch (e) { note("사진 몇 장은 아직 못 올렸어요. 인터넷이 될 때 다시 올려요."); }
    st.up = [...up]; keepSt();
  }
  for (const id of [...up]) if (!used.has(id)){ try { await deleteDoc(picRef(id)); up.delete(id); } catch (e) {} }
  st.up = [...up]; keepSt();
  if (got) OD.draw();
}
async function fetchPic(id){
  try {
    const s = await getDoc(picRef(id)); if (!s.exists()) return false;
    const d = s.data(); await OD.setP(id, new Blob([d.b.toUint8Array()], { type:d.m || "image/jpeg" })); return true;
  } catch (e) { return false; }
}

/* app.js 의 save() 가 불러요: 3초 동안 더 고치지 않으면 맞춰요 */
function ODpush(){ if (!user || !ready) return; clearTimeout(timer); timer = setTimeout(sync, 3000); }
window.ODpush = ODpush;
let seen = Date.now();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden"){ seen = Date.now(); if (timer) sync(); }
  else if (user && ready && Date.now() - seen > 60000) sync();   // 1분 넘게 비웠다 돌아오면 다른 기기 기록을 다시 받아요
});
addEventListener("online", () => { if (user && ready) sync(); });

/* 로그인한 뒤: 이 기기 기록의 주인을 정하고 맞춰요 */
async function start(u){
  if (st.uid !== u.uid){
    if (st.uid) blank(true);                                   // 다른 계정의 기록이 남아 있었어요 (보통은 로그아웃할 때 비워요)
    else if (S.items.length && !confirm("이 기기에 있던 오답을 내 계정에 합칠까요?\n\n[취소]를 누르면 합치지 않고 따로 두었다가, 로그아웃하면 되돌려 놓아요.")){
      if (!box.put("odap-guest", mine())){ await signOut(auth).catch(() => {}); OD.toast("저장 공간이 모자라 로그인하지 못했어요"); return; }
      blank(false);
    }
    st = { uid:u.uid, base:{ items:{}, sim:{} }, up:[] }; keepSt();
  }
  ready = true; OD.draw();
  await sync();
}

const INAPP = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|\bLine\/|DaumApps|BAND\/|; wv\)/i.test(navigator.userAgent);
const err = t => { const e = document.getElementById("gErr"); if (e) e.textContent = t; };
async function signIn(kind){
  if (busy) return; err("");
  if (!APP && INAPP){
    if (/KAKAOTALK/i.test(navigator.userAgent)){ location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href); return; }
    return err("이 앱 안의 브라우저에서는 로그인이 막혀요. 사파리나 크롬으로 열어 주세요");
  }
  busy = true; const B = document.querySelectorAll(".gb"); B.forEach(b => b.disabled = true);
  try {
    if (APP) await appIn(kind);
    else {
      let p;
      if (kind === "google"){ p = new GoogleAuthProvider(); p.setCustomParameters({ prompt:"select_account" }); }
      else if (kind === "apple"){ p = new OAuthProvider("apple.com"); p.addScope("email"); p.setCustomParameters({ locale:"ko" }); }
      else p = new OAuthProvider(KAKAO);
      await signInWithPopup(auth, p);
    }
    OD.toast("로그인했어요");
  } catch (e) {
    const m = String((e && (e.code || e.message)) || "");
    if (e && e.say) return err(e.say);
    err(/cancel|popup-closed|1001|취소/i.test(m) ? "" : /popup-blocked/.test(m) ? "로그인 창이 막혔어요. 브라우저에서 팝업을 허용해 주세요" : /account-exists/.test(m) ? "이미 다른 방법으로 가입한 이메일이에요. 처음 가입한 방법으로 로그인해 주세요" : /network/.test(m) ? "인터넷 연결을 확인해 주세요" : "로그인하지 못했어요. 다시 눌러 주세요");
  } finally { busy = false; B.forEach(b => b.disabled = false); }
}
async function logout(){
  const u = user; if (!u) return;
  OD.toast("저장하는 중이에요");
  const saved = await sync();
  if (user !== u) return;
  if (!confirm(saved ? "로그아웃할까요? 이 기기의 사진과 오답은 비우고, 다시 로그인하면 돌아와요" : "서버에 다 저장하지 못했어요. 지금 로그아웃하면 저장하지 못한 것은 없어져요. 로그아웃할까요?")) return;
  user = null; ready = false; clearTimeout(timer); timer = null;
  leave();                                   // 먼저 비워요 (로그아웃 알림이 와서 한 번 더 비우지 않게)
  await signOut(auth).catch(() => {});
  OD.toast("로그아웃했어요");
}
/* 로그아웃 · 탈퇴한 뒤: 이 기기를 비우고, 로그인 전에 쓰던 기록이 있었으면 되돌려요 */
function leave(){
  const g = box.get("odap-guest"), gp = new Set(g ? pics(g.items || []) : []);
  pics(S.items).forEach(p => { if (!gp.has(p)) OD.delP(p); });
  S.items = g && Array.isArray(g.items) ? g.items : []; S.sim = g?.sim || {}; S.dy = g?.dy || {};
  box.del("odap-guest"); st = {}; keepSt(); OD.keep(); window.ODuser = null; OD.draw();
}
async function del(){
  const u = user;
  if (!u || busy || !confirm("탈퇴할까요? 계정과 서버의 사진 · 오답, 이 기기의 기록을 모두 지워요. 되돌릴 수 없어요")) return;
  if (navigator.onLine === false) return OD.toast("인터넷에 연결한 뒤 다시 눌러 주세요");
  busy = true; clearTimeout(timer); timer = null; ready = false; OD.toast("지우는 중이에요");
  try {
    const L = await getDocs(collection(db, "odap_users", u.uid, "photos"));
    for (const d of L.docs) await deleteDoc(d.ref);
    await deleteDoc(doc(db, "odap_users", u.uid));
  } catch (e) { busy = false; ready = true; return OD.toast("지금은 지우지 못했어요. 인터넷을 확인하거나 잠시 뒤에 다시 눌러 주세요"); }
  user = null; box.del("odap-guest"); leave();
  let all = true;
  try { await deleteUser(u); } catch (e) { all = false; await signOut(auth).catch(() => {}); }   // 로그인한 지 오래되면 계정 지우기는 다시 로그인해야 돼요
  busy = false;
  if (all) OD.toast("모두 지웠어요"); else alert("기록은 모두 지웠어요. 로그인 계정까지 지우려면 다시 로그인한 뒤 [회원 탈퇴]를 한 번 더 눌러 주세요.");
}
window.ODlogin = { signIn, logout, del, sync };

onAuthStateChanged(auth, async u => {
  user = u; ready = false; clearTimeout(timer); timer = null;
  window.ODuser = u ? { kind:(u.providerData || []).map(p => KIND[p.providerId]).filter(Boolean)[0] || "계정", note:"맞추는 중이에요" } : null;
  OD.draw();
  if (u) await start(u);
  else if (st.uid) leave();            // 다른 탭에서 로그아웃했어요
});
