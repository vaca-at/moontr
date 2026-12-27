import { maum, tstat, Quota } from "./maum.js";   // 🌿 마음한편 AI 한편이 (POST /maum)
import { ai2027 } from "./ai2027.js";      // 📝 2027ai 연수 AI 총평 · 워드 클라우드 핵심 낱말 (POST /ai2027, 로그인 없음 · IP 마다 하루 횟수)
import { note10 } from "./note10.js";      // 📒 우리반 생기부노트 AI (POST /note10, 관리자 구글 로그인 · moon-15f88)
export { Quota };
/* 🔑 moontr 로그인 다리 (moon-d528d · 먼저 플래너 · 교무실 타이쿤 아이폰 앱의 카카오 로그인)
   왜 필요해요? 아이폰 앱에서 카카오(OpenID Connect) 로그인은 휴대폰 안 파이어베이스에서만 끝나고,
   그 열쇠(id token)는 한 번 쓰면 다시 못 써서 웹 화면(파이어베이스 웹)으로 넘길 수 없어요.
   그래서: 앱이 휴대폰 안 로그인 표(Firebase ID 토큰)를 보내면 → 진짜인지 파이어베이스에 물어보고 →
   같은 사람(같은 uid)의 '커스텀 토큰'을 만들어 돌려줘요 → 웹 화면은 signInWithCustomToken 으로 같은 계정에 들어가요.
   POST /kakao  { idToken }  →  { token }
   POST /merge  { main, other }  →  { ok, linked }  (같은 사람의 두 계정을 하나로, 아래 설명)
   비밀값: FB_SA = 파이어베이스 서비스 계정 키(JSON 통째로) · 바깥 라이브러리 없이 WebCrypto 만 써요 */
const API_KEY = "AIzaSyA3CxawUPIfGeBWyffsNbCSM3ymjKHLH6o";   // moon-d528d 웹 공개 키 (웹 화면에도 있는 값)
const ORIGINS = ["capacitor://localhost", "ionic://localhost", "http://localhost", "https://localhost", "https://moontr.site"];

const cors = (req) => { const o = req.headers.get("Origin") || ""; return { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" }; };
const json = (req, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors(req) } });
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uStr = (s) => b64u(new TextEncoder().encode(s));

// 서비스 계정 키로 커스텀 토큰(JWT, RS256) 만들기
async function customToken(sa, uid) {
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const head = b64uStr(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64uStr(JSON.stringify({ iss: sa.client_email, sub: sa.client_email, aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit", iat: now, exp: now + 3600, uid }));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64u(sig)}`;
}

// 로그인 표(Firebase ID 토큰)가 진짜인지 파이어베이스에 물어봐요 (가짜 · 지난 표면 실패) → 그 사람 정보
async function lookup(idToken) {
  if (!idToken || typeof idToken !== "string" || idToken.length > 4000) return { err: "로그인 표가 없어요" };
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) });
  const j = await r.json().catch(() => ({})), u = (j.users || [])[0];
  return r.ok && u && u.localId ? { u } : { err: "로그인 표를 확인하지 못했어요 (" + ((j.error || {}).message || r.status) + ")" };
}
// 관리자 열쇠(구글 OAuth access token): 계정 지우기 · 로그인 방법 붙이기에 써요 (50분 동안 다시 써요)
let ADM = { t: "", exp: 0 };
async function adminToken(sa) {
  if (ADM.t && Date.now() < ADM.exp) return ADM.t;
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const head = b64uStr(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = b64uStr(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${head}.${body}`));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=${encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")}&assertion=${head}.${body}.${b64u(sig)}` });
  const j = await r.json(); if (!j.access_token) throw new Error("관리자 열쇠 " + (j.error || r.status));
  ADM = { t: j.access_token, exp: Date.now() + 50 * 60e3 }; return ADM.t;
}
const admin = async (sa, path, body) => {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/${path}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await adminToken(sa)) }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error((j.error || {}).message || r.status); return j;
};
const KINDS = { "google.com": "구글", "apple.com": "Apple", "oidc.kakao": "카카오" };

/* 📊 관리자 허브 숫자 (2026-12-22): 고양이의 하루 · 여행한편 · Wifi Analyzer · DAKKU. 내용은 읽지 않고 개수 · 고친 때만 세요 */
async function hubCounts(env) {
  const sa = JSON.parse(env.FB_SA || ""), tok = await adminToken(sa);
  const H = { Authorization: "Bearer " + tok };
  const k = new Date(Date.now() + 9 * 36e5); k.setUTCHours(0, 0, 0, 0); const t0 = k.getTime() - 9 * 36e5, w7 = Date.now() - 7 * 864e5;
  // 문서 목록 (고른 칸만)
  const list = async (col, fields) => { const out = []; let page = "";
    do {
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${col}?pageSize=300${fields.map((f) => "&mask.fieldPaths=" + f).join("")}${page ? "&pageToken=" + encodeURIComponent(page) : ""}`, { headers: H });
      const j = await r.json(); if (!r.ok) throw new Error((j.error || {}).message || r.status);
      (j.documents || []).forEach((d) => out.push({ id: d.name.split("/").pop(), f: d.fields || {}, t: Date.parse(d.updateTime || 0) || 0 })); page = j.nextPageToken || "";
    } while (page);
    return out; };
  const num = (v) => Number(v?.integerValue ?? v?.doubleValue ?? 0);
  const out = {};
  try {   // 🐱 고양이의 하루
    const bucket = sa.project_id + ".firebasestorage.app", seen = {}; let page = "";
    do {
      const r = await fetch(`https://storage.googleapis.com/storage/v1/b/${bucket}/o?prefix=catsave/&fields=items(name,updated),nextPageToken${page ? "&pageToken=" + encodeURIComponent(page) : ""}`, { headers: H });
      const j = await r.json(); if (!r.ok) throw new Error((j.error || {}).message || r.status);
      (j.items || []).forEach((o) => { const uid = o.name.split("/")[1], t = Date.parse(o.updated); if (uid) seen[uid] = Math.max(seen[uid] || 0, t); }); page = j.nextPageToken || "";
    } while (page);
    const T = Object.values(seen); out.cat = { all: T.length, d1: T.filter((t) => t >= t0).length, w7: T.filter((t) => t >= w7).length };
  } catch (e) { out.cat = { error: String(e.message).slice(0, 80) }; }
  try {   // 🧳 여행한편
    const [inv, links, shares] = await Promise.all([list("trip_invites", ["owner"]), list("trip_links", ["members"]), list("trip_shares", ["owner", "viewers"])]);
    const P = new Set();
    inv.forEach((d) => d.f.owner?.stringValue && P.add(d.f.owner.stringValue));
    links.forEach((d) => (d.f.members?.arrayValue?.values || []).forEach((v) => v.stringValue && P.add(v.stringValue)));
    shares.forEach((d) => { if (d.f.owner?.stringValue) P.add(d.f.owner.stringValue); (d.f.viewers?.arrayValue?.values || []).forEach((v) => v.stringValue && P.add(v.stringValue)); });
    const S1 = new Set(); shares.forEach((d) => { if (d.t >= t0 && d.f.owner?.stringValue) S1.add(d.f.owner.stringValue); });
    out.trip = { people: P.size, links: links.length, shares: shares.length, d1: S1.size };
  } catch (e) { out.trip = { error: String(e.message).slice(0, 80) }; }
  try {   // 📶 Wifi Analyzer
    const R = await list("wifi_rooms", ["members", "at"]);
    out.wifi = { rooms: R.length, members: R.reduce((n, d) => n + Object.keys(d.f.members?.mapValue?.fields || {}).length, 0), d1: R.filter((d) => num(d.f.at) >= t0).length };
  } catch (e) { out.wifi = { error: String(e.message).slice(0, 80) }; }
  try {   // 📒 DAKKU (dakku_users 의 t = 마지막으로 쓴 때, 밀리초)
    const count = async (since) => {
      const q = { from: [{ collectionId: "dakku_users" }] };
      if (since) q.where = { fieldFilter: { field: { fieldPath: "t" }, op: "GREATER_THAN_OR_EQUAL", value: { doubleValue: since } } };
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents:runAggregationQuery`, { method: "POST",
        headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: q, aggregations: [{ alias: "n", count: {} }] } }) });
      const j = await r.json(); if (!r.ok) throw new Error(((j[0] || j).error || {}).message || r.status);
      return Number(j[0]?.result?.aggregateFields?.n?.integerValue || 0);
    };
    const [all, d1, w] = await Promise.all([count(0), count(t0), count(w7)]); out.dakku = { all, d1, w7: w };
  } catch (e) { out.dakku = { error: String(e.message).slice(0, 80) }; }
  return out;
}
// 오늘 쓴 수를 날마다 남겨요 (하루 안에서는 큰 값만 남겨요, 밤 11시 50분에 한 번 더 · wrangler.toml crons)
async function hubSave(env, out) {
  const vals = {}; for (const k of ["dakku", "cat", "trip", "wifi"]) if (out[k] && !out[k].error) vals[k] = out[k].d1 || 0;
  const q = env.QUOTA.get(env.QUOTA.idFromName("hub"));
  await q.fetch("https://q/hubput", { method: "POST", body: JSON.stringify(vals) }).catch(() => {});
}

export default {
  // ⏰ 밤 11시 50분(우리나라): 오늘 쓴 수를 한 번 더 남겨요 (허브를 안 열어도 날마다 쌓이게)
  async scheduled(evt, env, ctx) { ctx.waitUntil(hubCounts(env).then((o) => hubSave(env, o)).catch((e) => console.log("hub cron", String(e.message).slice(0, 80)))); },
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
    const url = new URL(req.url);
    if (req.method !== "POST" || !["/kakao", "/merge", "/maum", "/maum/stats", "/maum/tstat", "/dakku/stats", "/hub/counts", "/hub/days", "/ai2027", "/note10", "/math/kid", "/kid"].includes(url.pathname)) return json(req, { error: "없는 주소예요" }, 404);
    // 📝 2027ai 연수 AI 총평: 닉네임만 쓰는 연수라 로그인 표 없이, ai2027.js 가 IP 마다 하루 횟수로 막아요
    if (url.pathname === "/ai2027") return ai2027(req, env, json);
    // 📒 우리반 생기부노트: 선생님 PC 마다 키를 넣지 않게 이 서버 키로 Claude (note10.js 가 로그인 표 · 관리자 확인)
    if (url.pathname === "/note10") return note10(req, env, json);
    // 📊 마음한편 검사 숫자 (2026-12-10): 시작 · 끝 · 그만둔 문항 번호만 세요. 로그인 없이 (손님도 세요), 누구인지 · 답은 받지 않아요
    if (url.pathname === "/maum/tstat") return tstat(req, env, json);
    /* 📒 POST /dakku/stats { idToken } — DAKKU 계정 수만 (2026-12-22, 관리자 허브 스토어 앱 표). 관리자 구글 계정만.
       dakku_users 의 칸 수 · 마지막으로 맞춘 때(t, 밀리초)만 세요. 다이어리 내용(m · 쪽 · 사진)은 읽지 않아요 */
    if (url.pathname === "/dakku/stats") {
      const body = await req.json().catch(() => ({}));
      const a = await lookup(body.idToken);
      if (a.err) return json(req, { error: a.err }, 401);
      const em = String(a.u.email || "").toLowerCase();
      if (!(em === "anstjsdud@sen.go.kr" || (em === "bellachord@gmail.com" && a.u.emailVerified))) return json(req, { error: "관리자만 볼 수 있어요" }, 403);
      try {
        const sa = JSON.parse(env.FB_SA || ""), tok = await adminToken(sa);
        const count = async (since) => {
          const q = { from: [{ collectionId: "dakku_users" }] };
          if (since) q.where = { fieldFilter: { field: { fieldPath: "t" }, op: "GREATER_THAN_OR_EQUAL", value: { doubleValue: since } } };
          const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents:runAggregationQuery`, { method: "POST",
            headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" },
            body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: q, aggregations: [{ alias: "n", count: {} }] } }) });
          const j = await r.json(); if (!r.ok) throw new Error(((j[0] || j).error || {}).message || r.status);
          return Number(j[0]?.result?.aggregateFields?.n?.integerValue || 0);
        };
        // 오늘 = 우리나라 시각 0시부터
        const k = new Date(Date.now() + 9 * 36e5); k.setUTCHours(0, 0, 0, 0); const t0 = k.getTime() - 9 * 36e5;
        const [all, d1, w7] = await Promise.all([count(0), count(t0), count(Date.now() - 7 * 864e5)]);
        return json(req, { all, d1, w7 });
      } catch (e) { return json(req, { error: String(e.message).slice(0, 80) }, 500); }
    }
    /* 📊 POST /hub/counts { idToken } — 관리자 허브 스토어 앱 표 숫자 (2026-12-22). 관리자 구글 계정만. 내용은 읽지 않고 개수 · 때만 세요
       고양이의 하루 = Storage catsave/{로그인 번호}/ (로그인해서 기록을 맡긴 사람)
       여행한편 = trip_invites · trip_links · trip_shares 에 나오는 로그인 번호 (같이 보기를 쓴 사람)
       Wifi Analyzer = wifi_rooms (학교 코드 방 · 들어온 선생님 수) */
    if (url.pathname === "/hub/counts") {
      const body = await req.json().catch(() => ({}));
      const a = await lookup(body.idToken);
      if (a.err) return json(req, { error: a.err }, 401);
      const em = String(a.u.email || "").toLowerCase();
      if (!(em === "anstjsdud@sen.go.kr" || (em === "bellachord@gmail.com" && a.u.emailVerified))) return json(req, { error: "관리자만 볼 수 있어요" }, 403);
      try { const out = await hubCounts(env); await hubSave(env, out); return json(req, out); }
      catch (e) { return json(req, { error: String(e.message).slice(0, 80) }, 500); }
    }
    /* 📊 POST /hub/days { idToken } — 위 숫자 중 '오늘 쓴' 수를 날마다 남긴 것 (허브 '하루 이용자 비교'). 관리자만 */
    if (url.pathname === "/hub/days") {
      const body = await req.json().catch(() => ({}));
      const a = await lookup(body.idToken);
      if (a.err) return json(req, { error: a.err }, 401);
      const em = String(a.u.email || "").toLowerCase();
      if (!(em === "anstjsdud@sen.go.kr" || (em === "bellachord@gmail.com" && a.u.emailVerified))) return json(req, { error: "관리자만 볼 수 있어요" }, 403);
      const q = env.QUOTA.get(env.QUOTA.idFromName("hub"));
      return json(req, await q.fetch("https://q/hubget").then((r) => r.json()));
    }
    /* 📊 POST /maum/stats { idToken } — 마음한편 관리자 숫자 (moontr.site/maum/#admin). 관리자 구글 계정만.
       AI 마음 티쳐 날마다 횟수 · 쓴 사람 수 · 위험한 말 횟수 + 다른 기기와 맞춘 계정 수(Firestore maum_users 아래 칸 수). 기록 내용은 읽지 않아요 */
    if (url.pathname === "/maum/stats") {
      const body = await req.json().catch(() => ({}));
      const a = await lookup(body.idToken);
      if (a.err) return json(req, { error: a.err }, 401);
      const em = String(a.u.email || "").toLowerCase();
      const isAdmin = em === "anstjsdud@sen.go.kr" || (em === "bellachord@gmail.com" && a.u.emailVerified);
      if (!isAdmin) return json(req, { error: "관리자만 볼 수 있어요" }, 403);
      const q = env.QUOTA.get(env.QUOTA.idFromName("maum"));
      const s = await q.fetch("https://q/stats").then((r) => r.json());
      let accounts = null;
      try {
        const sa = JSON.parse(env.FB_SA || "");
        const tok = await adminToken(sa); let page = "", n = 0;
        do {
          const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/maum_users?pageSize=300&showMissing=true${page ? "&pageToken=" + encodeURIComponent(page) : ""}`, { headers: { Authorization: "Bearer " + tok } });
          const j = await r.json(); if (!r.ok) throw new Error((j.error || {}).message || r.status);
          n += (j.documents || []).length; page = j.nextPageToken || "";
        } while (page);
        accounts = n;
      } catch (e) { console.log("maum stats accounts", String(e.message).slice(0, 80)); }
      return json(req, { ...s, accounts });
    }
    // 🌿 마음한편 AI: 로그인 표만 확인하고 maum.js 로 (서비스 계정 키는 쓰지 않아요)
    if (url.pathname === "/maum") {
      const body = await req.json().catch(() => ({}));
      const a = await lookup(body.idToken);
      if (a.err) return json(req, { error: a.err }, 401);
      return maum(req, env, body, a.u, json);
    }
    let sa; try { sa = JSON.parse(env.FB_SA || ""); } catch (e) { return json(req, { error: "서버 설정(FB_SA)이 없어요" }, 500); }
    const body = await req.json().catch(() => ({}));

    /* 👧 POST /kid { app, token } — 다독다독 · 미리봄 · 영어한장 '아이 기기 연결' (2026-12-27, /famlink.js 가 불러요)
       수학한장(/math/kid)과 같은 방식. 링크 문서({앱}_kidlinks/{머리말_…})가 살아 있을 때만 그 번호의 커스텀 토큰을 돌려줘요 */
    if (url.pathname === "/kid") {
      const PRE = { dadok: "dk", miribom: "mb", eng: "en" }, app = String(body.app || ""), t = String(body.token || ""), pre = Object.hasOwn(PRE, app) ? PRE[app] : "";
      if (!pre || !/^[A-Za-z0-9]{24}$/.test(t)) return json(req, { error: "링크가 올바르지 않아요" }, 400);
      try {
        const id = `${pre}_${t}`;
        const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/${app}_kidlinks/${id}`, { headers: { Authorization: "Bearer " + (await adminToken(sa)) } });
        if (r.status === 404) return json(req, { error: "끊긴 링크예요", gone: true }, 404);
        if (!r.ok) throw new Error("링크 확인 " + r.status);
        return json(req, { token: await customToken(sa, id) });
      } catch (e) { return json(req, { error: "지금은 연결하지 못했어요. 잠시 뒤에 다시 열어 주세요" }, 500); }
    }
    /* ✏️ POST /math/kid { token } — 수학한장 '아이 폰 연결' (2026-12-20)
       엄마아빠가 문자로 보낸 링크(moontr.site/math/?kid=…)를 아이 폰에서 열면, 그 링크가 아직 살아 있는지(Firestore math_kidlinks/mk_…) 보고
       'mk_…' 번호의 커스텀 토큰을 돌려줘요. 아이 폰은 그 번호로 들어가고, 보안 규칙이 그 가족 기록만 읽고 쓰게 해요. 엄마아빠가 끊으면(문서 지움) 바로 막혀요 */
    if (url.pathname === "/math/kid") {
      const t = String(body.token || "");
      if (!/^[A-Za-z0-9]{24}$/.test(t)) return json(req, { error: "링크가 올바르지 않아요" }, 400);
      try {
        const r = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/math_kidlinks/mk_${t}`, { headers: { Authorization: "Bearer " + (await adminToken(sa)) } });
        if (r.status === 404) return json(req, { error: "끊긴 링크예요. 엄마아빠에게 새 링크를 보내 달라고 해 주세요" }, 404);
        if (!r.ok) return json(req, { error: "잠깐 연결이 안 돼요. 조금 뒤에 다시 열어 주세요" }, 502);
        return json(req, { token: await customToken(sa, "mk_" + t) });
      } catch (e) { return json(req, { error: "잠깐 연결이 안 돼요. 조금 뒤에 다시 열어 주세요" }, 502); }
    }


    /* 🔗 POST /merge { main, other } — 같은 사람의 두 계정을 하나로 (2026-11-16 '애플 · 카카오 · 구글 어느 쪽으로 들어와도 같은 계정')
       main = 지금 쓰는 계정의 로그인 표, other = 따로 만들어진 계정의 로그인 표 (두 계정 모두 본인이 방금 로그인해 증명)
       other 의 로그인 방법(구글 · Apple · 카카오)을 떼어 main 에 붙이고 other 계정은 지워요. 기록 합치기 · other 기록 지우기는 앱이 먼저 해요 */
    if (url.pathname === "/merge") {
      const a = await lookup(body.main), b = await lookup(body.other);
      if (a.err || b.err) return json(req, { error: a.err || b.err }, 401);
      const U = a.u, O = b.u;
      if (U.localId === O.localId) return json(req, { ok: true, same: true, linked: [] });
      const P = (O.providerUserInfo || []).filter((p) => KINDS[p.providerId]);
      const has = new Set((U.providerUserInfo || []).map((p) => p.providerId));
      const dup = P.find((p) => has.has(p.providerId));
      if (dup) return json(req, { error: `이 계정에는 이미 다른 ${KINDS[dup.providerId]} 계정이 연결돼 있어요` }, 409);
      try {
        await admin(sa, "accounts:delete", { localId: O.localId });
        for (const p of P) await admin(sa, "accounts:update", { localId: U.localId, linkProviderUserInfo: { providerId: p.providerId, rawId: p.rawId, ...(p.email ? { email: p.email } : {}), ...(p.displayName ? { displayName: p.displayName } : {}) } });
        return json(req, { ok: true, linked: P.map((p) => p.providerId) });
      } catch (e) { return json(req, { error: "계정을 합치지 못했어요 (" + e.message + ")" }, 500); }
    }

    // 1) 휴대폰 안 로그인 표가 진짜인지 파이어베이스에 물어봐요
    const L = await lookup(body.idToken);
    if (L.err) return json(req, { error: L.err }, 401);
    const u = L.u;
    // 2) 카카오로 들어온 계정만 (이 다리는 카카오용)
    if (!(u.providerUserInfo || []).some((p) => p.providerId === "oidc.kakao")) return json(req, { error: "카카오 계정이 아니에요" }, 403);
    // 3) 같은 사람의 웹 로그인 열쇠
    try { return json(req, { token: await customToken(sa, u.localId) }); }
    catch (e) { return json(req, { error: "열쇠를 만들지 못했어요 (" + e.message + ")" }, 500); }
  }
};
