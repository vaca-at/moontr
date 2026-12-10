// 🏝 교무실 타이쿤 다이나믹 아일랜드 서버 알림 (2026-12-11, 아이폰 앱 1.1.5 부터) — 아직 배포 전이에요
//
//   tyLivePush : 10분마다 (서울 시각). 알림 열쇠를 적어 둔 선생님마다
//     1) 수업 있는 날, '다이나믹 아일랜드 시간' 시작(출근 pre 분 전)이 되면 → 앱이 꺼져 있어도 잠금 화면 판을 켜요 (push-to-start)
//     2) 켜 둔 동안 지금 · 다음 수업이 바뀌면 → 판 내용을 바꿔요 (10분마다 보니까 종보다 길어야 10분 늦을 수 있어요)
//     3) 시작 + hrs 시간이 지나면 → 판을 끝내요
//
//   읽는 곳 (앱 · 웹이 적어요, 규칙은 firestore.rules 의 desk_users)
//     desk_users/{책상}/push/live   : startToken(시작 열쇠) · actTokens(켜진 판 열쇠, 새것부터) · actDay(앱이 판을 켠 날) · sandbox(시험 앱)
//                                   + 서버가 적는 sent = { day, start, key, end } (오늘 무엇을 보냈는지)
//     desk_users/{책상}/data/widget : 웹이 저장한 위젯 글 { j:"{me, hr, inT, outT, days, todos, events, live}", at }
//
//   필요한 것 (없으면 아무것도 하지 않고 조용히 끝나요)
//     비밀값 APNS_KEY     : 애플 개발자 사이트 › Keys 에서 만든 .p8 파일 내용 (firebase functions:secrets:set APNS_KEY < AuthKey_XXXX.p8)
//     APNS_KEY_ID        : 그 키의 Key ID 10자리 — functions/.env 파일에 APNS_KEY_ID=XXXXXXXXXX 한 줄
//     APNS_TEAM_ID       : MTB73F6KMD (바꿀 일이 있으면 .env 에)
//
//   계산은 아이폰 TycoonCore.swift 의 Ty.now · Ty.liveWindow 를 짧게 옮긴 것이에요. 한쪽을 고치면 다른 쪽도 같이 봐 주세요.
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineSecret } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { getFirestore } from 'firebase-admin/firestore';
import http2 from 'node:http2';
import crypto from 'node:crypto';

const APNS_KEY = defineSecret('APNS_KEY');
const TOPIC = 'site.moontr.tycoon.push-type.liveactivity';
const REF = 978307200;          // 애플 날짜(2001-01-01 부터 초)와 보통 날짜(1970 부터 초)의 차이: 판 안의 start · end 는 애플 날짜로
const KST = 9 * 3600e3;
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

// ---------- 시간표 계산 (Ty 를 옮긴 것) ----------
const mins = t => { const m = String(t ?? '').match(/^(\d+):(\d+)$/); return typeof t === 'number' ? t : m ? +m[1] * 60 + +m[2] : 0; };
const isClass = p => /^\d/.test(p || '');
const roomOf = s => { const r = String(s.r || '').trim().replace(' 우리 반', ''); return !r || r === '교무실' || r === '집' ? null : r; };
const full = (r, hr) => (hr ? '★' : '') + (/^\d/.test(r) && r.includes('-') ? r + '반' : r);
// 서울 날짜: 그날 0시(보통 시각 ms) · 요일(0 = 일) · 지금 몇 분 · '2026-12-11'
function kst(ms) {
  const k = new Date(ms + KST), day0 = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST;
  return { day0, wd: k.getUTCDay(), m: k.getUTCHours() * 60 + k.getUTCMinutes(), key: k.toISOString().slice(0, 10), mo: k.getUTCMonth() + 1, y: k.getUTCFullYear() };
}
const slotsOf = (w, wd) => wd < 1 || wd > 5 ? [] : (w.days?.[String(wd)] || []).filter(s => mins(s.b) > mins(s.a)).sort((a, b) => mins(a.a) - mins(b.a));

// 방학 중인지: 오늘 전 가장 최근 '방학식' ~ 그 뒤 첫 '개학' 전날 (개학 일정이 없으면 겨울 3월 2일 · 여름 9월 1일까지)
function onVacation(w, K) {
  const ev = (w.events || []).map(e => ({ d: String(e.d || '').slice(0, 10), t: String(e.t || '') })).filter(e => /^\d{4}-\d\d-\d\d$/.test(e.d));
  const v = ev.filter(e => e.t.includes('방학식') && e.d < K.key).sort((a, b) => b.d.localeCompare(a.d))[0];
  if (!v) return false;
  const back = ev.filter(e => e.t.includes('개학') && e.d > v.d).sort((a, b) => a.d.localeCompare(b.d))[0];
  if (back) return K.key < back.d;
  const y = +v.d.slice(0, 4), mo = +v.d.slice(5, 7), winter = mo === 12 || mo <= 2, summer = mo >= 6 && mo <= 8;
  const cap = winter ? `${mo === 12 ? y + 1 : y}-03-02` : summer ? `${y}-09-01` : new Date(Date.parse(v.d) + 60 * 86400e3).toISOString().slice(0, 10);
  return K.key < cap;
}

// 오늘 판을 켜 둘 때 [from, to) — 끄기 · 주말 · 방학 · 수업 없는 날은 null
function liveWindow(w, K) {
  const l = w.live || {}, on = l.on !== false, pre = Math.min(180, Math.max(0, +(l.pre ?? 60) || 0)), hrs = Math.min(8, Math.max(1, +l.hrs || 8));
  if (!on || onVacation(w, K)) return null;
  if (!slotsOf(w, K.wd).some(s => isClass(s.p) && roomOf(s))) return null;
  const from = K.day0 + (mins(w.inT || '08:10') - pre) * 60e3;
  return { from, to: from + hrs * 3600e3 };
}

// 지금 판에 보일 것 (Ty.now 의 '출근 ~ 퇴근' 부분)
function state(w, ms) {
  const K = kst(ms), at = m => K.day0 + m * 60e3;
  const hrT = !!w.hr, all = slotsOf(w, K.wd).filter(s => hrT || (s.p !== '조회' && s.p !== '종례')), cls = all.filter(s => isClass(s.p));
  const m = K.m, inT = mins(w.inT || '08:10'), outT = mins(w.outT || '16:10');
  const o = { tag: '', big: '', nextTxt: '', nextRoom: null, start: ms, end: ms, goto: false, beforeWork: false };
  if (!cls.length || m >= outT) {
    // 퇴근 뒤: 다음 출근까지
    o.tag = '퇴근 후'; o.big = '수고했어요'; o.goto = true; o.beforeWork = true; o.start = at(outT); o.end = at(outT) + 60e3;
    for (let k = 1; k <= 7; k++) {
      const wd = (K.wd + k) % 7;
      if (slotsOf(w, wd).some(s => isClass(s.p) && roomOf(s))) { o.end = K.day0 + k * 86400e3 + inT * 60e3; o.nextTxt = `${k === 1 ? `내일(${DAYS[wd]})` : `${DAYS[wd]}요일`} 출근 ${w.inT || '08:10'}`; break; }
    }
    return o;
  }
  const nextClass = t => cls.find(s => mins(s.a) >= t && roomOf(s));
  const nextLine = (s, pre = '다음') => { if (s) { o.nextTxt = `${pre} · ${s.p}교시 ${s.a}`; o.nextRoom = full(roomOf(s), !!s.hr); } else o.nextTxt = pre === '다음' ? '오늘 수업 끝' : '그다음 수업 없음'; };
  const cur = all.find(s => mins(s.a) <= m && m < mins(s.b) && !(m < inT && s.p !== '조회' && (!isClass(s.p) || !roomOf(s))));
  const jo = all.find(s => s.p === '조회' && mins(s.a) > m), nx = nextClass(m);
  if (cur) {
    o.start = at(mins(cur.a)); o.end = at(mins(cur.b));
    if (isClass(cur.p)) { o.tag = `지금 · ${cur.p}교시`; o.big = roomOf(cur) ? full(roomOf(cur), !!cur.hr) : '공강시간'; }
    else { o.tag = cur.p === '점심' ? '점심' : `${cur.p} 시간`; o.big = cur.p === '점심' ? '점심시간' : cur.p; }
    nextLine(nextClass(mins(cur.b)));
  } else if (jo) {
    o.goto = true; o.tag = m < inT ? '출근 전 · 조회' : '출근 · 조회'; o.big = '조회';
    o.start = at(inT); o.end = at(mins(jo.a));
    if (m < inT) { o.beforeWork = true; o.start = at(inT - 90); o.end = at(inT); }
    nextLine(nextClass(mins(jo.b)), '그다음');
  } else if (nx) {
    const prev = [...all].reverse().find(s => mins(s.b) <= m);
    o.goto = true; o.tag = prev ? '쉬는 시간 · 다음 수업' : '출근 · 첫 수업'; o.big = full(roomOf(nx), !!nx.hr);
    o.start = at(prev ? mins(prev.b) : Math.min(m, inT)); o.end = at(mins(nx.a));
    if (m < inT) { o.beforeWork = true; o.tag = '출근 전 · 첫 수업'; o.start = at(inT - 90); o.end = at(inT); }
    nextLine(nextClass(mins(nx.b)), '그다음');
  } else {
    const last = cls[cls.length - 1];
    o.tag = '오늘 수업 끝'; o.big = m >= outT - 60 ? '조금만 더 힘내세요' : '수업 끝';
    o.start = at(mins(last.b)); o.end = at(Math.max(outT, mins(last.b) + 1));
    const n2 = all.find(s => mins(s.a) > m); o.nextTxt = n2 ? `다음 · ${n2.p} ${n2.a}` : '';
  }
  return o;
}

// 판 내용 (아이폰 TyLiveAttributes.ContentState 와 같은 모양, 날짜는 애플 날짜)
function contentState(w, ms) {
  const o = state(w, ms), todos = (w.todos || []).filter(t => !t.d).map(t => String(t.t || ''));
  const cs = { tag: o.tag, big: o.big, nextTxt: o.nextTxt, start: Math.min(o.start, o.end) / 1000 - REF, end: o.end / 1000 - REF, goto: o.goto, beforeWork: o.beforeWork, todos: todos.slice(0, 2), todoN: todos.length };
  if (o.nextRoom) cs.nextRoom = o.nextRoom;
  return { cs, endMs: o.end, key: `${o.tag}|${o.big}|${o.nextTxt}|${o.nextRoom || ''}|${todos.slice(0, 2).join('/')}|${todos.length}` };
}

// ---------- 애플 알림(APNs) 보내기 ----------
let jwtCache = { t: '', at: 0 };
function apnsJwt(key, kid, team) {
  if (jwtCache.t && Date.now() - jwtCache.at < 40 * 60e3) return jwtCache.t;     // 한 시간까지 쓸 수 있어요. 40분마다 새로
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const body = `${b64({ alg: 'ES256', kid })}.${b64({ iss: team, iat: Math.floor(Date.now() / 1000) })}`;
  const sig = crypto.sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  jwtCache = { t: `${body}.${sig}`, at: Date.now() };
  return jwtCache.t;
}
function sendApns(session, jwt, token, payload, priority = 10) {
  return new Promise(resolve => {
    const req = session.request({
      ':method': 'POST', ':path': `/3/device/${token}`,
      authorization: `bearer ${jwt}`, 'apns-topic': TOPIC, 'apns-push-type': 'liveactivity', 'apns-priority': String(priority),
      'content-type': 'application/json'
    });
    let status = 0, data = '';
    req.setTimeout(10000, () => { req.close(); resolve({ status: 0, reason: 'timeout' }); });
    req.on('response', h => { status = h[':status']; });
    req.on('data', c => { data += c; });
    req.on('end', () => { let reason = ''; try { reason = JSON.parse(data || '{}').reason || ''; } catch (e) {} resolve({ status, reason }); });
    req.on('error', e => resolve({ status: 0, reason: e.code || 'error' }));
    req.end(JSON.stringify(payload));
  });
}

export const tyLivePush = onSchedule(
  { schedule: 'every 10 minutes', timeZone: 'Asia/Seoul', region: 'asia-northeast3', secrets: [APNS_KEY], timeoutSeconds: 300, memory: '256MiB' },
  async () => {
    const key = String(APNS_KEY.value() || '').trim(), kid = String(process.env.APNS_KEY_ID || '').trim(), team = String(process.env.APNS_TEAM_ID || 'MTB73F6KMD').trim();
    if (!key.includes('PRIVATE KEY') || !kid) return;      // 키가 아직 없으면 조용히 끝
    const db = getFirestore(), now = Date.now(), K = kst(now), nowSec = Math.floor(now / 1000);
    let jwt; try { jwt = apnsJwt(key, kid, team); } catch (e) { logger.warn('tyLivePush: APNs 키를 읽지 못했어요'); return; }
    const sessions = {};
    const session = sandbox => { const h = sandbox ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com'; if (!sessions[h] || sessions[h].closed || sessions[h].destroyed) { sessions[h] = http2.connect(h); sessions[h].on('error', () => {}); } return sessions[h]; };
    let started = 0, updated = 0, ended = 0;
    try {
      const pushes = await db.collectionGroup('push').get();
      for (const p of pushes.docs) {
        if (p.id !== 'live') continue;
        try {
          const P = p.data(), desk = p.ref.parent.parent;
          const sent0 = P.sent && P.sent.day === K.key ? P.sent : { day: K.key }, sent = { ...sent0 };
          const wd = await desk.collection('data').doc('widget').get();
          let w = null; try { w = JSON.parse(wd.exists ? wd.data().j || '' : ''); } catch (e) {}
          const win = w ? liveWindow(w, K) : null, ses = session(!!P.sandbox);
          const actTokens = P.actDay === K.key ? (P.actTokens || []).filter(Boolean) : [];
          let bad = [];
          const toActs = async payload => { for (const t of actTokens) { const r = await sendApns(ses, jwt, t, payload); if (r.status === 400 || r.status === 410) bad.push(t); } };
          if (win && now >= win.from && now < win.to) {
            const c = contentState(w, now);
            if (!sent.start) {
              sent.start = true; sent.key = c.key;
              // 앱이 오늘 벌써 판을 켰으면 또 켜지 않아요
              if (!actTokens.length && P.startToken && now < win.to - 15 * 60e3) {
                const r = await sendApns(ses, jwt, P.startToken, { aps: {
                  timestamp: nowSec, event: 'start', 'content-state': c.cs, 'attributes-type': 'TyLiveAttributes', attributes: { me: w.me || '' },
                  alert: { title: '교무실 타이쿤', body: `${c.cs.tag} · ${c.cs.big}` }, 'stale-date': Math.floor(c.endMs / 1000) + 60 } });
                if (r.status === 200) started++; else logger.info('tyLivePush 시작 못 함', { status: r.status, reason: r.reason });
              }
            } else if (c.key !== sent.key && actTokens.length) {
              sent.key = c.key;
              await toActs({ aps: { timestamp: nowSec, event: 'update', 'content-state': c.cs, 'stale-date': Math.floor(c.endMs / 1000) + 60 } });
              updated++;
            }
          } else if (sent.start && !sent.end && (!win || now >= win.to)) {
            // 시간이 끝났거나 (설정에서 끔) → 판 끝내기
            sent.end = true;
            if (actTokens.length && w) { await toActs({ aps: { timestamp: nowSec, event: 'end', 'content-state': contentState(w, now).cs, 'dismissal-date': nowSec } }); ended++; }
          }
          const up = {};
          if (JSON.stringify(sent) !== JSON.stringify(P.sent || {})) up.sent = sent;
          if (bad.length) up.actTokens = (P.actTokens || []).filter(t => !bad.includes(t));
          if (Object.keys(up).length) await p.ref.set(up, { merge: true });
        } catch (e) { logger.warn('tyLivePush 한 선생님 건너뜀', { err: String(e && e.message || e).slice(0, 200) }); }
      }
    } finally { Object.values(sessions).forEach(s => { try { s.close(); } catch (e) {} }); }
    if (started || updated || ended) logger.info('tyLivePush', { started, updated, ended });
  }
);

// 시험용 (배포와 상관없어요): node -e "import('./tylive.js').then(m => console.log(m._test))"
export const _test = { state, contentState, liveWindow, kst };
