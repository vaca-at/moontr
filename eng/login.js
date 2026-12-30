/* 영어한장 로그인과 서버 저장 (2026-12-26)
   - 애플, 구글, 카카오로 로그인하면 기기끼리 기록을 이어 써요. 로그인하지 않아도 모두 쓸 수 있어요
   - 기록 = eng_users/{로그인 번호} { d: 기록 전체(JSON 글), at: 고친 때, v } 본인만 읽고 써요 (관리자도 못 봐요)
   - 숫자 = eng_stat/{로그인 번호} { created, lastDay, plat, kinds, days, n } 관리자는 이것만 세요 (n = 마친 학습지 수)
   - 기록 한 묶음에 아이가 여럿 들어가요(store.js 의 pack). 가족 초대와 아이 기기 링크는 /famlink.js 가 해요: 이때 기록의 주인(own)은 초대한 사람이에요
   - 이름 붙은 파이어베이스 앱 "eng" (moontr.site 관리자 로그인과 섞이지 않게) */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { makeFam, readLink, dropQ, dropFam, kidToken } from "/famlink.js";
import { getAuth, onAuthStateChanged, signInWithPopup, signInWithCredential, signInWithCustomToken, GoogleAuthProvider, OAuthProvider, signOut, deleteUser } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, doc, getDoc, setDoc, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const app = initializeApp({ apiKey:"AIzaSyA3CxawUPIfGeBWyffsNbCSM3ymjKHLH6o", authDomain:"moon-d528d.firebaseapp.com", projectId:"moon-d528d", storageBucket:"moon-d528d.firebasestorage.app", messagingSenderId:"126636401536", appId:"1:126636401536:web:25b8a8296ec42b86f99765" }, "eng");
const auth = getAuth(app), db = initializeFirestore(app, { experimentalAutoDetectLongPolling:true });
const KAKAO = "oidc.kakao", KIND = { "google.com":"구글", "apple.com":"Apple", [KAKAO]:"카카오" };
const EN = window.EN, S = EN.S;
/* 아이폰 앱: 휴대폰 로그인 창에서 받은 열쇠를 넘겨요 (다독다독, 미리봄과 같은 방식. 카카오는 로그인 다리 auth/server) */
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
let user = null, ready = false, timer = null, busy = false, pulling = "", own = "";
const LINK = readLink("eng"), fam = makeFam({ db, app:"eng", pre:"en", site:"https://moontr.site/eng/", name:"영어한장", toast:EN.toast });
const kidDev = () => fam.isKid(user);
const ref = () => doc(db, "eng_users", own), sref = u => doc(db, "eng_stat", u.uid);
const day = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`; };
const stat = u => ({ lastDay:day(), plat:APP ? (window.Capacitor.getPlatform?.() === "android" ? "android" : "ios") : "web", kinds:(u.providerData || []).map(p => p.providerId).slice(0, 4), days:{ [day()]:true }, n:EN.nread() });
const note = t => { if (window.ENuser) window.ENuser.note = t; };
const setReady = v => { ready = v; if (window.ENuser) window.ENuser.ready = v; };
const FAIL = "지금은 서버에 저장하지 못했어요. 기록은 이 기기에 그대로 있어요.";
/* 이 기기에 따로 치워 두는 기록: eng-old-번호 = 그 계정이 서버에 못 올린 기록, eng-guest = 로그인하지 않고 쓰던 기록 */
const box = { get:k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, put:(k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del:k => { try { localStorage.removeItem(k); } catch (e) {} } };
/* 로그아웃한 뒤: 기기를 비우고, 로그인 전에 쓰던 기록이 있었으면 되돌려요 */
function leave(){ const g = box.get("eng-guest"); EN.blank(); if (g && EN.load(g)) box.del("eng-guest"); EN.refresh(); }

/* 올리기: 서버 기록을 먼저 읽어 합친 뒤 써요 (다른 기기에서 쓴 것을 덮어쓰지 않게) */
async function push(){
  clearTimeout(timer); timer = null;
  const u = user;
  if (!u || !ready) return false;
  if (navigator.onLine === false){ note(FAIL); return false; }
  let gone = false; const before = EN.raw(), o0 = own;
  try {
    await runTransaction(db, async tx => {
      const s = await tx.get(ref());
      if (user !== u || !ready || own !== o0) throw { code:"switched" };
      gone = !s.exists() && !!S.sv; if (gone) return;
      if (s.exists()){ let o = null; try { o = JSON.parse(s.data().d); } catch (e) {} if (o) EN.merge(o); }
      tx.set(ref(), { d:EN.raw(), at:S.at || 0, v:1 }, { merge:true });   // merge: 가족 번호(fam, code)는 그대로 둬요
    });
  } catch (e) {
    if (user !== u || own !== o0) return false;
    if (/permission-denied/.test(String(e && e.code)) && own !== u.uid){ setReady(false); pull(); return false; }   // 가족에서 빠졌거나 아이 링크가 끊겼어요
    note(FAIL); return false;
  }
  if (user !== u) return false;
  if (gone) return erased(u);
  if (EN.raw() !== before) EN.refresh();
  if (!S.sv){ S.sv = 1; EN.keep(); }
  if (!kidDev()) setDoc(sref(u), stat(u), { merge:true }).catch(() => {});
  note(own !== u.uid ? "가족 기록에 저장했어요." : "기록을 서버에 저장했어요. 다른 기기에서 같은 계정으로 로그인하면 이어져요.");
  return true;
}
/* 전에 서버에 올린 적이 있는데 서버 기록이 없을 때: 다른 기기에서 지운 것이니 마음대로 되살리지 않아요 */
async function erased(u){
  if (document.hidden){ setReady(false); return false; }   // 가려진 탭에서는 물어볼 수 없으니 다시 보일 때
  try { await u.reload(); }
  catch (e) {
    if (!/user-not-found|token-expired|user-disabled|invalid-user-token/.test(String(e && e.code))){ note(FAIL); return false; }
    user = null; setReady(false); await signOut(auth).catch(() => {}); box.del("eng-old-" + u.uid); fam.clear(); leave(); EN.toast("다른 기기에서 계정을 지워서 로그아웃했어요"); return false;
  }
  if (user !== u) return false;
  delete S.sv;
  if (confirm("다른 기기에서 서버 기록을 지웠어요. 이 기기의 기록도 비울까요?")){ EN.blank(); S.uid = own; }
  EN.keep(); setReady(true); EN.refresh();
  return push();
}
window.ENpush = () => { if (!user) return; clearTimeout(timer); timer = setTimeout(() => ready ? push() : pull(), 2500); };

/* 부모 화면 [실시간]: 서버 기록만 읽어 합쳐요 (올릴 것이 남아 있으면 그쪽이 먼저) */
window.ENpull = async () => {
  const u = user, o0 = own; if (!u || !ready || timer || pulling || document.hidden) return;
  try { const s = await getDoc(ref()); if (user !== u || own !== o0 || !s.exists()) return; const b = EN.raw(); EN.merge(JSON.parse(s.data().d)); if (EN.raw() !== b) EN.refresh(); } catch (e) {}
};

/* 받기: 기록의 주인을 먼저 정하고 나서 서버에 물어봐요 (연결이 안 돼도 남의 기록과 섞이지 않게) */
async function pull(){
  const u = user;
  if (!u || pulling === u.uid || document.hidden) return;   // 가려진 탭은 다시 보일 때 받아요
  pulling = u.uid;
  try {
    EN.sync();
    const F = await fam.resolve(u); if (user !== u) return;
    if (!F){ note("지금은 서버에 연결하지 못했어요. 기록은 이 기기에 그대로 있어요."); return; }   // 누구의 기록인지 모를 때는 섞지 않고 기다려요
    if (F.gone){ user = null; own = ""; fam.clear(); await signOut(auth).catch(() => {}); dropQ("kid"); try { localStorage.removeItem("eng-kiddev"); } catch (e) {} leave(); alert("끊긴 링크예요. 엄마나 아빠에게 새 링크를 보내 달라고 해 주세요."); return; }
    own = F.owner; window.ENfam.lock = !!F.kid; let guest = false, had0 = false;
    if (S.uid !== own){
      const had = !S.uid && EN.has(), other = S.uid ? "eng-old-" + S.uid : had && (F.kid || !confirm("이 기기에 있던 기록을 내 계정에 합칠까요?\n\n[취소]를 누르면 합치지 않고 따로 두었다가, 로그아웃하면 되돌려 놓아요.")) ? "eng-guest" : "";
      guest = had && !other; had0 = had;
      if (other){
        if (!box.put(other, EN.raw())){ user = null; await signOut(auth); EN.toast("저장 공간이 모자라 로그인하지 못했어요"); return; }
        EN.blank();
      }
      delete S.sv; S.uid = own; EN.keep(); EN.refresh();
    }
    const old = box.get("eng-old-" + own);
    if (old){ EN.merge(old); if (EN.keep()) box.del("eng-old-" + own); EN.refresh(); }
    let snap;
    try { snap = await getDoc(ref()); }
    catch (e) { if (user === u) note("지금은 서버에 연결하지 못했어요. 기록은 이 기기에 그대로 있어요."); return; }
    if (user !== u) return;
    if (!snap.exists() && S.sv){ await erased(u); return; }
    let changed = true;
    if (snap.exists()){ try { const o = JSON.parse(snap.data().d); if (guest) EN.apart(o, "이 기기"); changed = EN.merge(o); } catch (e) {} S.sv = 1; EN.keep(); if (!F.kid && own === u.uid) fam.info(snap.data()); }
    else if (!F.kid) setDoc(sref(u), { ...stat(u), created:serverTimestamp() }, { merge:true }).catch(() => {});
    if (F.kid){   // 아이 기기: 링크를 보낸 아이로만. 이 기기에서 먼저 쓰던 기록이 있으면 물어보고 그 아이 기록에 더해요
      const k = EN.kids().find(k => k.i === F.kid); if (k) EN.toKid(F.kid);
      if (k && had0 && confirm(`이 기기에서 쓰던 기록이 있어요. ${k.n || "아이"}의 기록에 합칠까요?`)){ EN.mixIn(box.get("eng-guest")); box.del("eng-guest"); changed = true; }
      S.ok = 1; EN.keep();
    }
    setReady(true); EN.refresh();
    if (LINK.fam && !F.kid){ const c = LINK.fam; LINK.fam = ""; dropFam("eng"); setTimeout(() => joinFam(c), 50); }
    if (changed) push(); else note(own !== u.uid ? "가족 기록과 같아요." : "기록이 서버와 같아요. 다른 기기에서 같은 계정으로 로그인하면 이어져요.");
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
    if (APP){ await appIn(kind); EN.shut(); EN.toast("로그인했어요"); return; }
    if (kind === "google"){ p = new GoogleAuthProvider(); p.setCustomParameters({ prompt:"select_account" }); }
    else if (kind === "apple"){ p = new OAuthProvider("apple.com"); p.addScope("email"); p.setCustomParameters({ locale:"ko" }); }
    else p = new OAuthProvider(KAKAO);
    await signInWithPopup(auth, p); EN.shut(); EN.toast("로그인했어요");
  } catch (e) {
    const m = String((e && (e.code || e.message)) || "");
    if (e && e.say) return err(e.say);
    err(/cancel|popup-closed|1001|취소/i.test(m) ? "" : /popup-blocked/.test(m) ? "로그인 창이 막혔어요. 브라우저에서 팝업을 허용해 주세요" : /account-exists/.test(m) ? "이미 다른 방법으로 가입한 이메일이에요. 처음 가입한 방법으로 로그인해 주세요" : /network/.test(m) ? "인터넷 연결을 확인해 주세요" : "로그인하지 못했어요. 다시 눌러 주세요");
  } finally { busy = false; B.forEach(b => b.disabled = false); }
}
async function logout(){
  const u = user; if (!u) return;
  EN.toast("저장하는 중이에요");
  const saved = await push();
  if (user !== u) return;
  if (!confirm(kidDev() ? "이 기기에서 연결을 끊을까요? 기록은 엄마나 아빠의 기기에 그대로 있어요" : saved ? "로그아웃할까요? 이 기기의 기록은 비우고, 다시 로그인하면 돌아와요" : "서버에 저장하지 못했어요. 지금 로그아웃하면 기록을 이 기기에 따로 두었다가, 같은 계정으로 다시 로그인할 때 이어 붙여요. 로그아웃할까요?")) return;
  if (!saved && !box.put("eng-old-" + own, EN.raw())) return EN.toast("저장 공간이 모자라 로그아웃하지 못했어요");
  user = null; own = ""; setReady(false); clearTimeout(timer); timer = null; fam.clear(); dropQ("kid"); try { localStorage.removeItem("eng-kiddev"); } catch (e) {}
  await signOut(auth).catch(() => {}); EN.shut(); leave(); EN.toast("로그아웃했어요");
}
async function del(){
  const u = user, was = ready;
  if (!u || busy || kidDev() || !confirm(fam.st.fam ? "탈퇴할까요? 내 계정을 지우고 가족에서 나가요. 가족이 함께 쓰던 기록은 초대한 사람에게 그대로 있어요" : `탈퇴할까요? 계정과 서버의 기록, 이 기기의 기록을 모두 지워요${fam.st.n ? ". 함께 쓰는 가족도 이 기록을 더는 볼 수 없어요" : ""}. 되돌릴 수 없어요`)) return;
  if (navigator.onLine === false) return EN.toast("인터넷에 연결한 뒤 다시 눌러 주세요");
  busy = true; clearTimeout(timer); timer = null; setReady(false); EN.toast("지우는 중이에요");
  const mine = doc(db, "eng_users", u.uid);
  try { await fam.bye(); await runTransaction(db, async tx => { await tx.get(mine); tx.delete(mine); tx.delete(sref(u)); }); }
  catch (e) { busy = false; setReady(was); return EN.toast("지금은 지우지 못했어요. 인터넷을 확인하거나 잠시 뒤에 다시 눌러 주세요"); }
  box.del("eng-old-" + u.uid); user = null; own = ""; fam.clear();
  let all = true;
  try { await deleteUser(u); } catch (e) { all = false; await signOut(auth).catch(() => {}); }   // 로그인한 지 오래되면 계정 지우기는 다시 로그인해야 돼요
  busy = false; EN.shut(); leave();
  if (all) EN.toast("모두 지웠어요"); else alert("기록은 모두 지웠어요. 로그인 계정까지 지우려면 다시 로그인한 뒤 [회원 탈퇴]를 한 번 더 눌러 주세요.");
}
window.ENlogin = { signIn, logout, del };

/* 가족 함께 쓰기, 아이 기기 연결. 화면은 app.js */
const F = fam.st;
async function joinFam(code){
  if (!user || !ready || kidDev()) return EN.toast("잠시 뒤에 다시 눌러 주세요");
  if (EN.has()) await push();
  const o = await fam.join(code); if (!o) return;
  const mine = EN.has() ? EN.raw() : "";   // 내가 쓰던 기록은 가족 기록에 합쳐요. 내 서버 기록도 그대로 남아 있어서 가족에서 나가면 돌아와요
  setReady(false); own = o; await fam.resolve(user);
  try {
    const s = await getDoc(ref()), srv = JSON.parse((s.data() || {}).d || "{}");
    if (mine) EN.apart(srv, "이 기기"); else EN.blank();
    S.uid = own; S.sv = 1; EN.merge(srv); EN.keep(); setReady(true); await push();
  } catch (e) { S.uid = own; EN.keep(); await pull(); }
  EN.refresh(); EN.family(); EN.toast("이제 가족과 같은 기록을 함께 써요");
}
async function reown(t){ setReady(false); clearTimeout(timer); timer = null; own = ""; EN.blank(); EN.refresh(); await pull(); EN.settings(); EN.toast(t); }
window.ENfam = {
  get fam(){ return F.fam && !F.kid ? F.fam : ""; }, get n(){ return F.n; }, get code(){ return F.code; }, get exp(){ return F.exp; }, get link(){ return F.link; },
  get links(){ if (!F.links){ F.links = []; if (user) fam.loadLinks().then(() => { if (F.links.length && document.querySelector("[data-klink]")) EN.kidphone(); }); } return F.links; },
  lock:false,
  async make(){ if (!ready) return EN.toast("잠시 뒤에 다시 눌러 주세요"); if (!S.sv) await push(); if (await fam.makeCode()) EN.family(); },
  join:joinFam,
  async leave(){ if (!confirm("가족에서 나갈까요? 함께 쓰던 기록은 가족에게 남고, 이 기기는 내 기록으로 돌아와요")) return; if (!await push()) return EN.toast("인터넷에 연결한 뒤 다시 눌러 주세요"); if (await fam.leave()) await reown("가족에서 나왔어요"); },
  async cut(){ if (confirm("함께 쓰기를 모두 끊을까요? 초대한 가족은 이 기록을 더는 볼 수 없어요") && await fam.cutAll()){ EN.family(); EN.toast("모두 끊었어요"); } },
  async kidLink(i){ const k = EN.kids().find(k => k.i === i); if (!k) return; if (!ready || !await push()) return EN.toast("인터넷에 연결한 뒤 다시 눌러 주세요"); if (await fam.kidLink(i, k.n)) EN.kidphone(); },
  async kidCut(id){ if (!confirm("이 링크를 끊을까요? 그 기기에서는 더 이상 기록을 볼 수 없어요")) return; await fam.cutLink(id); EN.kidphone(); },
  share:fam.share, copy:fam.copy
};
/* 아이 링크로 열었을 때: 로그인 없이 그 아이로 들어가요 */
async function openKid(u){
  const t = LINK.kid; if (!t) return false; if (u && u.uid === "en_" + t){ LINK.kid = ""; return false; }
  LINK.kid = "";
  if (u && !fam.isKid(u) && !confirm("이 기기를 아이 기기로 쓸까요? 지금 로그인한 계정은 로그아웃돼요")){ dropQ("kid"); return false; }
  try {
    const j = await kidToken("eng", t);
    if (j.gone){ dropQ("kid"); alert("끊긴 링크예요. 엄마나 아빠에게 새 링크를 보내 달라고 해 주세요."); return false; }
    if (u && ready) await push();
    await signInWithCustomToken(auth, j.token); EN.shut(); EN.toast("연결했어요. 바로 할 수 있어요"); return true;
  } catch (e) { EN.toast("지금은 연결하지 못했어요. 인터넷을 확인하고 다시 열어 주세요"); return false; }
}
onAuthStateChanged(auth, async u => {
  if (await openKid(u)) return;   // 새 번호로 다시 불려요
  user = u; ready = false; own = ""; clearTimeout(timer); timer = null;
  window.ENuser = u ? { kind:(u.providerData || []).map(p => KIND[p.providerId]).filter(Boolean)[0] || (fam.isKid(u) ? "아이 기기" : "계정"), note:"", ready:false } : null;
  if (u) await pull(); else { fam.clear(); window.ENfam.lock = false; EN.sync(); if (LINK.fam){ EN.acct(); EN.toast("가족 초대를 받았어요. 로그인하면 함께 써요"); } }   // 다른 탭에서 로그아웃했으면 그 탭이 남긴 기록에 맞춰요
});
