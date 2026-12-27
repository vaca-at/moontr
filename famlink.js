/* 가족 함께 쓰기 · 아이 기기 연결 (2026-12-27, 다독다독 · 미리봄이 함께 써요. 수학한장은 같은 방식이 자기 파일 안에 있어요)
   - 가족 초대: 6자리 번호를 30분 동안 써요. {앱}_codes/{번호} { uid, exp } · {앱}_users/{주인}.fam 에 들어온 사람 번호 · 들어온 사람 문서에는 link = 주인 번호
   - 아이 기기: 링크 ?kid=무작위24자 → 로그인 다리(auth/server 의 /kid)가 '머리말_…' 번호로 들어가게 해 줘요. 문서 {앱}_kidlinks/{머리말_…} 를 지우면 바로 끊겨요
   - 보안 규칙: firestore.rules 의 dadok_ · miribom_ 부분 */
import { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, query, where, arrayUnion, arrayRemove, deleteField, Timestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const BRIDGE = "https://moontr-auth.bellachord.workers.dev";
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
export const denied = e => /permission-denied/.test(String(e && (e.code || e.message)));

/* 주소에서 초대 번호(?fam=)와 아이 링크(?kid=)를 읽어요. fam 은 읽고 나면 주소에서 지우고, kid 는 남겨요(홈 화면에 추가한 아이콘이 그 주소로 다시 열려야 해서) */
export function readLink(app){
  const q = new URLSearchParams(location.search), o = { kid:(q.get("kid") || "").replace(/[^A-Za-z0-9]/g, ""), fam:(q.get("fam") || "").replace(/\D/g, "").slice(0, 6) };
  if (o.kid.length !== 24) o.kid = "";
  try { if (o.fam) sessionStorage.setItem(app + "-fam", o.fam); else o.fam = sessionStorage.getItem(app + "-fam") || ""; } catch (e) {}
  if (q.has("fam")) dropQ("fam");
  return o;
}
export const dropQ = k => { const q = new URLSearchParams(location.search); q.delete(k); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); };
export const dropFam = app => { try { sessionStorage.removeItem(app + "-fam"); } catch (e) {} };

/* 아이 링크로 들어갈 열쇠 받기. 끊긴 링크면 { gone:true } */
export async function kidToken(app, t){
  const r = await fetch(BRIDGE + "/kid", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ app, token:t }) });
  const j = await r.json().catch(() => ({}));
  if (j.token) return { token:j.token };
  if (r.status === 404 && j.gone) return { gone:true };
  throw new Error(j.error || "연결하지 못했어요");
}

export function makeFam({ db, app, pre, site, name, toast }){
  const st = { user:null, fam:null, kid:null, n:0, code:"", exp:0, links:null, link:null };
  const U = uid => doc(db, app + "_users", uid), KEY = app + "-famown";
  const isKid = u => !!u && u.uid.startsWith(pre + "_");
  const owner = () => st.fam || (st.user && st.user.uid);
  const say = (e, t) => { console.warn(e && (e.code || e.message)); toast(t); };
  const info = d => { d = d || {}; st.n = (d.fam || []).length; st.code = d.code || ""; st.exp = d.codeExp ? d.codeExp.toMillis() : 0; };
  /* 로그인한 사람이 쓰는 기록의 주인을 알아내요. 인터넷이 안 되면 마지막으로 알아낸 것을 써요(그것도 없으면 null) */
  async function resolve(u){
    Object.assign(st, { user:u, fam:null, kid:null, n:0, code:"", exp:0, links:null, link:null });
    try {
      if (isKid(u)){
        let L = null; try { L = await getDoc(doc(db, app + "_kidlinks", u.uid)); } catch (e) { if (!denied(e)) throw e; }
        if (st.user !== u) return null;
        if (!L || !L.exists()) return { gone:true };
        st.fam = L.data().uid; st.kid = L.data().kid;
      } else {
        const me = await getDoc(U(u.uid)); if (st.user !== u) return null;
        const link = me.exists() && me.data().link || null;
        if (link){
          let ok = true; try { ok = (await getDoc(U(link))).exists(); } catch (e) { if (!denied(e)) throw e; ok = false; }
          if (st.user !== u) return null;
          if (ok) st.fam = link; else { await setDoc(U(u.uid), { link:deleteField() }, { merge:true }).catch(() => {}); toast("가족 연결이 끊겨서 내 기록으로 돌아왔어요"); }
        }
        if (!st.fam) info(me.exists() ? me.data() : null);
      }
      try { localStorage.setItem(KEY, JSON.stringify({ uid:u.uid, fam:st.fam, kid:st.kid })); } catch (e) {}
    } catch (e) {
      if (st.user !== u) return null;
      let c = null; try { c = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (x) {}
      if (!c || c.uid !== u.uid) return null;
      st.fam = c.fam; st.kid = c.kid;
    }
    return { owner:owner(), kid:st.kid };
  }
  const clear = () => { Object.assign(st, { user:null, fam:null, kid:null, n:0, code:"", exp:0, links:null, link:null }); try { localStorage.removeItem(KEY); } catch (e) {} };

  async function makeCode(){
    const u = st.user; if (!u || st.fam) return false;
    const code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000), exp = Timestamp.fromMillis(Date.now() + 30 * 60e3);
    try { await setDoc(doc(db, app + "_codes", code), { uid:u.uid, exp }); await setDoc(U(u.uid), { code, codeExp:exp }, { merge:true }); st.code = code; st.exp = exp.toMillis(); return true; }
    catch (e) { say(e, "초대 링크를 만들지 못했어요. 인터넷을 확인하고 다시 눌러 주세요"); return false; }
  }
  /* 받은 번호로 들어가기. 성공하면 주인 번호를 돌려줘요. 내 기록 합치기는 앱이 해요 */
  async function join(code){
    const u = st.user; code = String(code || "").replace(/\D/g, "");
    if (!u || isKid(u)) return null;
    if (code.length !== 6){ toast("숫자 여섯 자리를 넣어 주세요"); return null; }
    if (st.fam){ toast("벌써 가족과 함께 쓰고 있어요"); return null; }
    if (st.n){ toast("내가 초대한 가족이 있어요. 먼저 함께 쓰기를 끊어 주세요"); return null; }
    try {
      const c = await getDoc(doc(db, app + "_codes", code));
      if (!c.exists() || c.data().exp.toMillis() < Date.now()){ toast("번호가 없거나 30분이 지났어요. 새 링크를 보내 달라고 해 주세요"); return null; }
      const o = c.data().uid; if (o === u.uid){ toast("내가 만든 번호예요. 가족의 기기에서 넣어 주세요"); return null; }
      await updateDoc(U(o), { fam:arrayUnion(u.uid), join:code });
      await setDoc(U(u.uid), { link:o }, { merge:true });
      return o;
    } catch (e) { say(e, "함께 쓰기를 하지 못했어요. 번호를 확인하고 다시 눌러 주세요"); return null; }
  }
  async function leave(){
    const u = st.user; if (!u || !st.fam || isKid(u)) return false;
    try { await setDoc(U(u.uid), { link:deleteField() }, { merge:true }); await updateDoc(U(st.fam), { fam:arrayRemove(u.uid) }).catch(() => {}); return true; }
    catch (e) { say(e, "나가지 못했어요. 인터넷을 확인해 주세요"); return false; }
  }
  async function cutAll(){
    const u = st.user; if (!u || st.fam) return false;
    try { await setDoc(U(u.uid), { fam:[], code:deleteField(), codeExp:deleteField() }, { merge:true }); st.n = 0; st.code = ""; st.exp = 0; return true; }
    catch (e) { say(e, "끊지 못했어요. 인터넷을 확인해 주세요"); return false; }
  }
  async function kidLink(kid, kname){
    if (!st.user || isKid(st.user)) return false;
    const t = [...crypto.getRandomValues(new Uint8Array(24))].map(x => ABC[x % ABC.length]).join("");
    try { await setDoc(doc(db, app + "_kidlinks", pre + "_" + t), { uid:owner(), kid, name:String(kname || "").slice(0, 12), at:Date.now() }); st.link = { kid, name:kname || "", url:`${site}?kid=${t}` }; await loadLinks(); return true; }
    catch (e) { say(e, "링크를 만들지 못했어요. 인터넷을 확인해 주세요"); return false; }
  }
  async function loadLinks(){
    if (!st.user || isKid(st.user)) return;
    try { st.links = (await getDocs(query(collection(db, app + "_kidlinks"), where("uid", "==", owner())))).docs.map(d => ({ id:d.id, ...d.data() })).sort((a, b) => b.at - a.at); } catch (e) { st.links = st.links || []; }
  }
  async function cutLink(id){
    try { await deleteDoc(doc(db, app + "_kidlinks", id)); if (st.link && st.link.url.endsWith("=" + id.slice(pre.length + 1))) st.link = null; toast("연결을 끊었어요"); } catch (e) { say(e, "끊지 못했어요. 인터넷을 확인해 주세요"); }
    await loadLinks();
  }
  /* 계정을 지우기 전에: 가족에서 나가거나, 내가 주인이면 아이 링크와 번호를 치워요 */
  async function bye(){
    const u = st.user; if (!u || isKid(u)) return;
    if (st.fam) await updateDoc(U(st.fam), { fam:arrayRemove(u.uid) }).catch(() => {});
    else { await loadLinks(); for (const l of st.links || []) await deleteDoc(doc(db, app + "_kidlinks", l.id)).catch(() => {}); if (st.code) await deleteDoc(doc(db, app + "_codes", st.code)).catch(() => {}); }
  }
  const text = k => k === "fam" ? `[${name}] 가족 초대예요. 30분 안에 이 링크를 열고 로그인하면 아이들의 기록을 함께 봐요.\n${site}?fam=${st.code}` : `[${name}] ${st.link.name ? st.link.name + " " : ""}기기에서 이 링크를 열면 로그인하지 않고 바로 써요.\n${st.link.url}`;
  async function copy(k){ const t = text(k); try { await navigator.clipboard.writeText(t); toast("복사했어요. 문자나 카톡에 붙여 넣어 보내 주세요"); } catch (e) { prompt("이 글을 길게 눌러 복사해 주세요", t); } }
  async function share(k){ const t = text(k); if (navigator.share){ try { await navigator.share({ text:t }); return; } catch (e) { if (e && e.name === "AbortError") return; } } if (/iPhone|iPad|Android/.test(navigator.userAgent)) location.href = `sms:${/Android/.test(navigator.userAgent) ? "?" : "&"}body=${encodeURIComponent(t)}`; else copy(k); }
  return { st, isKid, owner, resolve, info, clear, makeCode, join, leave, cutAll, kidLink, loadLinks, cutLink, bye, share, copy };
}
