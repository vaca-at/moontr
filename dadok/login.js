/* 다독다독 로그인과 서버 저장 (2026-12-26)
   - 애플, 구글, 카카오로 로그인하면 기기끼리 기록을 이어 써요. 로그인하지 않아도 모두 쓸 수 있어요
   - 기록 = dadok_users/{로그인 번호} { d: 기록 전체(JSON 글), at: 고친 때, v } 본인만 읽고 써요 (관리자도 못 봐요)
   - 숫자 = dadok_stat/{로그인 번호} { created, lastDay, plat, kinds, days, n } 관리자는 이것만 세요 (n = 읽은 글 수)
   - 이름 붙은 파이어베이스 앱 "dadok" (moontr.site 관리자 로그인과 섞이지 않게) */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithPopup, signInWithCredential, signInWithCustomToken, GoogleAuthProvider, OAuthProvider, signOut, deleteUser } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, doc, getDoc, setDoc, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const app = initializeApp({ apiKey:"AIzaSyA3CxawUPIfGeBWyffsNbCSM3ymjKHLH6o", authDomain:"moon-d528d.firebaseapp.com", projectId:"moon-d528d", storageBucket:"moon-d528d.firebasestorage.app", messagingSenderId:"126636401536", appId:"1:126636401536:web:25b8a8296ec42b86f99765" }, "dadok");
const auth = getAuth(app), db = initializeFirestore(app, { experimentalAutoDetectLongPolling:true });
const KAKAO = "oidc.kakao", KIND = { "google.com":"구글", "apple.com":"Apple", [KAKAO]:"카카오" };
const DD = window.DD, S = DD.S;
/* 아이폰 앱: 휴대폰 로그인 창에서 받은 열쇠를 넘겨요 (미리봄, 수학한장과 같은 방식. 카카오는 로그인 다리 auth/server) */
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
let user = null, ready = false, timer = null, busy = false, pulling = "";
const ref = u => doc(db, "dadok_users", u.uid), sref = u => doc(db, "dadok_stat", u.uid);
const day = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`; };
const stat = u => ({ lastDay:day(), plat:APP ? "ios" : "web", kinds:(u.providerData || []).map(p => p.providerId).slice(0, 4), days:{ [day()]:true }, n:S.read.length });
const note = t => { if (window.DDuser) window.DDuser.note = t; };
const setReady = v => { ready = v; if (window.DDuser) window.DDuser.ready = v; };
const FAIL = "지금은 서버에 저장하지 못했어요. 기록은 이 기기에 그대로 있어요.";
/* 이 기기에 따로 치워 두는 기록: dadok-old-번호 = 그 계정이 서버에 못 올린 기록, dadok-guest = 로그인하지 않고 쓰던 기록 */
const box = { get:k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, put:(k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del:k => { try { localStorage.removeItem(k); } catch (e) {} } };
/* 로그아웃한 뒤: 기기를 비우고, 로그인 전에 쓰던 기록이 있었으면 되돌려요 */
function leave(){ const g = box.get("dadok-guest"); DD.blank(); if (g && DD.load(g)) box.del("dadok-guest"); DD.refresh(); }

/* 올리기: 서버 기록을 먼저 읽어 합친 뒤 써요 (다른 기기에서 쓴 것을 덮어쓰지 않게) */
async function push(){
  clearTimeout(timer); timer = null;
  const u = user;
  if (!u || !ready) return false;
  if (navigator.onLine === false){ note(FAIL); return false; }
  let gone = false; const before = DD.raw();
  try {
    await runTransaction(db, async tx => {
      const s = await tx.get(ref(u));
      if (user !== u || !ready) throw { code:"switched" };
      gone = !s.exists() && !!S.sv; if (gone) return;
      if (s.exists()){ let o = null; try { o = JSON.parse(s.data().d); } catch (e) {} if (o) DD.merge(o); }
      tx.set(ref(u), { d:DD.raw(), at:S.at || 0, v:1 });
    });
  } catch (e) { if (user === u) note(FAIL); return false; }
  if (user !== u) return false;
  if (gone) return erased(u);
  if (DD.raw() !== before) DD.refresh();
  if (!S.sv){ S.sv = 1; DD.keep(); }
  setDoc(sref(u), stat(u), { merge:true }).catch(() => {});
  note("기록을 서버에 저장했어요. 다른 기기에서 같은 계정으로 로그인하면 이어져요.");
  return true;
}
/* 전에 서버에 올린 적이 있는데 서버 기록이 없을 때: 다른 기기에서 지운 것이니 마음대로 되살리지 않아요 */
async function erased(u){
  if (document.hidden){ setReady(false); return false; }   // 가려진 탭에서는 물어볼 수 없으니 다시 보일 때
  try { await u.reload(); }
  catch (e) {
    if (!/user-not-found|token-expired|user-disabled|invalid-user-token/.test(String(e && e.code))){ note(FAIL); return false; }
    user = null; setReady(false); await signOut(auth).catch(() => {}); box.del("dadok-old-" + u.uid); leave(); DD.toast("다른 기기에서 계정을 지워서 로그아웃했어요"); return false;
  }
  if (user !== u) return false;
  delete S.sv;
  if (confirm("다른 기기에서 서버 기록을 지웠어요. 이 기기의 기록도 비울까요?")){ DD.blank(); S.uid = u.uid; }
  DD.keep(); setReady(true); DD.refresh();
  return push();
}
window.DDpush = () => { if (!user) return; clearTimeout(timer); timer = setTimeout(() => ready ? push() : pull(), 2500); };

/* 받기: 기록의 주인을 먼저 정하고 나서 서버에 물어봐요 (연결이 안 돼도 남의 기록과 섞이지 않게) */
async function pull(){
  const u = user;
  if (!u || pulling === u.uid || document.hidden) return;   // 가려진 탭은 다시 보일 때 받아요
  pulling = u.uid;
  try {
    DD.sync();
    if (S.uid !== u.uid){
      const other = S.uid ? "dadok-old-" + S.uid : DD.has() && !confirm("이 기기에 있던 기록을 내 계정에 합칠까요?\n\n[취소]를 누르면 합치지 않고 따로 두었다가, 로그아웃하면 되돌려 놓아요.") ? "dadok-guest" : "";
      if (other){
        if (!box.put(other, DD.raw())){ user = null; await signOut(auth); DD.toast("저장 공간이 모자라 로그인하지 못했어요"); return; }
        DD.blank();
      }
      S.uid = u.uid; DD.keep(); DD.refresh();
    }
    const old = box.get("dadok-old-" + u.uid);
    if (old){ DD.merge(old); if (DD.keep()) box.del("dadok-old-" + u.uid); DD.refresh(); }
    let snap;
    try { snap = await getDoc(ref(u)); }
    catch (e) { if (user === u) note("지금은 서버에 연결하지 못했어요. 기록은 이 기기에 그대로 있어요."); return; }
    if (user !== u) return;
    if (!snap.exists() && S.sv){ await erased(u); return; }
    let changed = true;
    if (snap.exists()){ try { changed = DD.merge(JSON.parse(snap.data().d)); } catch (e) {} S.sv = 1; DD.keep(); }
    else setDoc(sref(u), { ...stat(u), created:serverTimestamp() }, { merge:true }).catch(() => {});
    setReady(true); DD.refresh();
    if (changed) push(); else note("기록이 서버와 같아요. 다른 기기에서 같은 계정으로 로그인하면 이어져요.");
  } finally { if (pulling === u.uid) pulling = ""; }
}
let seen = Date.now();
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden"){ seen = Date.now(); if (timer && ready) push(); }
  else if (user && (!ready || Date.now() - seen > 60000)) pull();   // 1분 넘게 비웠다 돌아오면 다른 기기 기록을 다시 받아요
});
addEventListener("online", () => { if (!user) return; ready ? push() : pull(); });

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
    let p;
    if (APP){ await appIn(kind); DD.shut(); DD.toast("로그인했어요"); return; }
    if (kind === "google"){ p = new GoogleAuthProvider(); p.setCustomParameters({ prompt:"select_account" }); }
    else if (kind === "apple"){ p = new OAuthProvider("apple.com"); p.addScope("email"); p.setCustomParameters({ locale:"ko" }); }
    else p = new OAuthProvider(KAKAO);
    await signInWithPopup(auth, p); DD.shut(); DD.toast("로그인했어요");
  } catch (e) {
    const m = String((e && (e.code || e.message)) || "");
    if (e && e.say) return err(e.say);
    err(/cancel|popup-closed|1001|취소/i.test(m) ? "" : /popup-blocked/.test(m) ? "로그인 창이 막혔어요. 브라우저에서 팝업을 허용해 주세요" : /account-exists/.test(m) ? "이미 다른 방법으로 가입한 이메일이에요. 처음 가입한 방법으로 로그인해 주세요" : /network/.test(m) ? "인터넷 연결을 확인해 주세요" : "로그인하지 못했어요. 다시 눌러 주세요");
  } finally { busy = false; B.forEach(b => b.disabled = false); }
}
async function logout(){
  const u = user; if (!u) return;
  DD.toast("저장하는 중이에요");
  const saved = await push();
  if (user !== u) return;
  if (!confirm(saved ? "로그아웃할까요? 이 기기의 기록은 비우고, 다시 로그인하면 돌아와요" : "서버에 저장하지 못했어요. 지금 로그아웃하면 기록을 이 기기에 따로 두었다가, 같은 계정으로 다시 로그인할 때 이어 붙여요. 로그아웃할까요?")) return;
  if (!saved && !box.put("dadok-old-" + u.uid, DD.raw())) return DD.toast("저장 공간이 모자라 로그아웃하지 못했어요");
  user = null; setReady(false); clearTimeout(timer); timer = null;
  await signOut(auth).catch(() => {}); DD.shut(); leave(); DD.toast("로그아웃했어요");
}
async function del(){
  const u = user, was = ready;
  if (!u || busy || !confirm("계정과 서버의 기록, 이 기기의 기록을 모두 지울까요? 되돌릴 수 없어요")) return;
  if (navigator.onLine === false) return DD.toast("인터넷에 연결한 뒤 다시 눌러 주세요");
  busy = true; clearTimeout(timer); timer = null; setReady(false); DD.toast("지우는 중이에요");
  try { await runTransaction(db, async tx => { await tx.get(ref(u)); tx.delete(ref(u)); tx.delete(sref(u)); }); }
  catch (e) { busy = false; setReady(was); return DD.toast("지금은 지우지 못했어요. 인터넷을 확인하거나 잠시 뒤에 다시 눌러 주세요"); }
  box.del("dadok-old-" + u.uid); user = null;
  let all = true;
  try { await deleteUser(u); } catch (e) { all = false; await signOut(auth).catch(() => {}); }   // 로그인한 지 오래되면 계정 지우기는 다시 로그인해야 돼요
  busy = false; DD.shut(); leave();
  if (all) DD.toast("모두 지웠어요"); else alert("기록은 모두 지웠어요. 로그인 계정까지 지우려면 다시 로그인한 뒤 [계정과 서버 기록 지우기]를 한 번 더 눌러 주세요.");
}
window.DDlogin = { signIn, logout, del };
onAuthStateChanged(auth, async u => {
  user = u; ready = false; clearTimeout(timer); timer = null;
  window.DDuser = u ? { kind:(u.providerData || []).map(p => KIND[p.providerId]).filter(Boolean)[0] || "계정", note:"", ready:false } : null;
  if (u) await pull(); else DD.sync();   // 다른 탭에서 로그아웃했으면 그 탭이 남긴 기록에 맞춰요
});
