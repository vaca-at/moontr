// Wifi Analyzer 학교 코드로 같이 쓰기 (2026-12-16 문쌤: 아침은 고사계, 1교시 · 3교시는 다른 선생님이 도니까 공용으로)
// 코드 = 학교 번호(지역 · 교육지원청 · 학교, 공개돼도 되는 번호) + 무작위 비밀번호 4자리. 나이스 번호처럼 알아낼 수 있는 번호만으로는 못 들어와요
// 저장: wifi_rooms/{학교번호-비밀번호} (저장한 신호 · 시험 시간표 · 들어온 사람), 그 아래 sessions/{id} (순회 기록). 60일 동안 안 쓰면 지워요 (wifiSweep)
// 같이 쓰는 건 와이파이 이름 · 순회 시각 · 역할뿐이에요. 캡처 사진과 선생님 이름은 받지 않아요
import { randomInt, randomBytes, createHash } from 'node:crypto';

const DAY = 86400000, KEEP = 60 * DAY;
const cut = (x, n) => String(x ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
const num = (x) => (Number.isFinite(+x) ? +x : 0);
const key = (s) => createHash('sha1').update(String(s)).digest('hex').slice(0, 20);
const bad = (status, message) => Object.assign(new Error(message), { status });

export function cleanSession(s) {
  if (!s || !/^[0-9A-Fa-f-]{36}$/.test(s.id || '')) return null;
  const seen = (Array.isArray(s.seen) ? s.seen : []).slice(0, 400).map((x) => ({ name: cut(x?.name, 60), first: num(x?.first), last: num(x?.last), ...(x?.bars ? { bars: Math.min(3, Math.max(1, Math.round(num(x.bars)))) } : {}), ...(x?.near ? { near: num(x.near) } : {}), ...(num(x?.dbm) < 0 ? { dbm: Math.max(-120, Math.round(num(x.dbm))) } : {}) })).filter((x) => x.name);
  return { id: s.id.toUpperCase(), start: num(s.start), end: num(s.end), learn: s.learn === true, sweeps: Math.round(num(s.sweeps)), old: s.old === true, ...(s.fine === true ? { fine: true } : {}), seen };
}
export function cleanExams(l) {
  return (Array.isArray(l) ? l : []).slice(0, 20).filter((e) => /^[0-9A-Fa-f-]{36}$/.test(e?.id || '')).map((e) => ({
    id: e.id.toUpperCase(), school: cut(e.school, 40), title: cut(e.title, 40), from: num(e.from), to: num(e.to), off: (Array.isArray(e.off) ? e.off : []).slice(0, 60).map(num), sample: e.sample === true,
    bells: (Array.isArray(e.bells) ? e.bells : []).slice(0, 15).filter((b) => /^[0-9A-Fa-f-]{36}$/.test(b?.id || '')).map((b) => ({ id: b.id.toUpperCase(), name: cut(b.name, 20), from: Math.round(num(b.from)), to: Math.round(num(b.to)) })),
  }));
}

/// db · now 를 받아서 시험하기 쉽게 나눔 (시험: node wifishare.test.mjs)
export async function handle(db, b, { now = Date.now(), ip = '' } = {}) {
  const op = String(b.op || ''), device = String(b.device || ''), role = cut(b.role, 20) || '감독';
  if (!/^[A-Za-z0-9-]{8,40}$/.test(device)) throw bad(400, '앱을 다시 켜 주세요.');
  const day = new Date(now + 9 * 3600000).toISOString().slice(0, 10);
  if (op === 'create') {
    const school = String(b.school || ''), name = cut(b.name, 40);
    if (!/^\d{6,7}$/.test(school) || !name) throw bad(400, '학교를 골라 주세요.');
    const q = db.doc(`wifi_tries/${day}_c_${key(device)}`), q2 = db.doc(`wifi_tries/${day}_ci_${key(ip)}`);
    return db.runTransaction(async (tx) => {
      const [a, a2] = [await tx.get(q), await tx.get(q2)], n = (a.data()?.n || 0), n2 = (a2.data()?.n || 0);
      if (n >= 5 || n2 >= 30) throw bad(429, '오늘은 코드를 더 만들 수 없어요.');
      let pin, ref, ok = false;
      for (let i = 0; i < 8 && !ok; i++) { pin = String(randomInt(0, 10000)).padStart(4, '0'); ref = db.doc(`wifi_rooms/${school}-${pin}`); ok = !(await tx.get(ref)).exists; }
      if (!ok) throw bad(503, '잠시 뒤에 다시 해 주세요.');
      const token = randomBytes(18).toString('hex');
      tx.set(q, { n: n + 1, at: now }); tx.set(q2, { n: n2 + 1, at: now });
      tx.set(ref, { school, name, made: now, at: now, owner: key(token), known: [], exams: [], members: { [key(token)]: { role, at: now } } });
      return { room: `${school}-${pin}`, name, token, owner: true };
    });
  }
  const room = String(b.room || ''); if (!/^\d{6,7}-\d{4}$/.test(room)) throw bad(400, '코드를 다시 확인해 주세요.');
  const ref = db.doc(`wifi_rooms/${room}`);
  if (op === 'join') {
    // 비밀번호 찍어 맞히기 막기: 학교마다 하루 30번, 한 곳(IP)에서 하루 20번 틀리면 그날은 새로 못 들어와요 (이미 들어온 선생님은 그대로)
    const t1 = db.doc(`wifi_tries/${day}_s_${room.split('-')[0]}`), t2 = db.doc(`wifi_tries/${day}_i_${key(ip)}`);
    const r = await db.runTransaction(async (tx) => {
      const [r0, a, c] = [await tx.get(ref), await tx.get(t1), await tx.get(t2)], n = a.data()?.n || 0, m = c.data()?.n || 0;
      if (n >= 30 || m >= 20) return { status: 429, message: '틀린 코드가 많이 들어와서 오늘은 새로 들어올 수 없어요. 코드를 만든 선생님께 알려 주세요.' };
      if (!r0.exists) { tx.set(t1, { n: n + 1, at: now }); tx.set(t2, { n: m + 1, at: now }); return { status: 404, message: '코드가 맞지 않아요. 비밀번호 4자리를 다시 확인해 주세요.' }; }
      const d = r0.data(); if (Object.keys(d.members || {}).length >= 200) return { status: 429, message: '들어온 사람이 너무 많아요.' };
      const token = randomBytes(18).toString('hex');
      tx.update(ref, { [`members.${key(token)}`]: { role, at: now }, at: now });
      return { room, name: d.name, token, owner: false };
    });
    if (r.status) throw bad(r.status, r.message);      // 틀린 횟수는 남기고 알려요
    return r;
  }
  const me = key(b.token || ''), snap = await ref.get(), d = snap.data();
  if (!snap.exists || !d.members?.[me]) throw bad(403, '이 학교 코드는 더 쓸 수 없어요. 다시 들어와 주세요.');
  if (op === 'leave') {
    if (b.all === true && d.owner === me) { await db.recursiveDelete(ref); return { ok: true }; }
    await db.runTransaction(async (tx) => { const x = (await tx.get(ref)).data(); if (!x) return; const m = { ...x.members }; delete m[me]; tx.update(ref, { members: m }); });
    return { ok: true };
  }
  if (op !== 'sync') throw bad(400, '알 수 없는 요청이에요.');
  // 저장한 신호: 더한 것 · 뺀 것만 받아 순서대로 얹어요. 시험 시간표는 마지막에 고친 사람 것
  const add = (Array.isArray(b.add) ? b.add : []).slice(0, 600).map((x) => cut(x, 60)).filter(Boolean), del = new Set((Array.isArray(b.del) ? b.del : []).slice(0, 600).map((x) => cut(x, 60)));
  let known = d.known || [], exams = d.exams || [], members = d.members;
  const stale = now - (d.members[me].at || 0) > 5 * 60000 || d.members[me].role !== role;
  if (add.length || del.size || Array.isArray(b.exams) || stale) {
    ({ known, exams, members } = await db.runTransaction(async (tx) => {
      const x = (await tx.get(ref)).data(); if (!x?.members?.[me]) throw bad(403, '이 학교 코드는 더 쓸 수 없어요. 다시 들어와 주세요.');
      const k = (x.known || []).filter((n) => !del.has(n)); for (const n of add) if (!k.includes(n) && k.length < 1500) k.push(n);
      const e = Array.isArray(b.exams) ? cleanExams(b.exams) : x.exams || [], m = { ...x.members, [me]: { role, at: now } };
      tx.update(ref, { known: k, exams: e, members: m, at: now }); return { known: k, exams: e, members: m };
    }));
  }
  const col = ref.collection('sessions');
  for (const s of (Array.isArray(b.sessions) ? b.sessions : []).slice(0, 20).map(cleanSession).filter(Boolean)) {
    const r = col.doc(s.id), old = (await r.get()).data(); if (old && old.by !== me) continue;      // 남의 기록은 못 고쳐요
    await r.set({ by: me, role, at: now, data: JSON.stringify(s) });
  }
  for (const id of (Array.isArray(b.gone) ? b.gone : []).slice(0, 50)) {
    if (!/^[0-9A-Fa-f-]{36}$/.test(id)) continue;
    const r = col.doc(String(id).toUpperCase()), old = (await r.get()).data(); if (old?.by === me) await r.set({ by: me, role, at: now, gone: true });
  }
  // 겹쳐 저장된 것을 놓치지 않게 30초 겹쳐서 돌려줘요
  const since = Math.max(0, num(b.since) - 30000), q = await col.where('at', '>', since).orderBy('at').limit(60).get();
  const out = q.docs.map((x) => ({ id: x.id, ...x.data() })), last = out.length ? out[out.length - 1].at : 0;
  return {
    now: out.length >= 60 ? last : now, name: d.name, people: Object.values(members).filter((m) => now - m.at < 12 * 3600000).map((m) => m.role).slice(0, 40), known, exams,
    sessions: out.filter((x) => !x.gone && x.by !== me).map((x) => ({ ...JSON.parse(x.data), by: x.role })), gone: out.filter((x) => x.gone && x.by !== me).map((x) => x.id),
  };
}

/// 60일 동안 안 쓴 방과 지난 기록 · 시도 횟수 지우기
export async function sweep(db, now = Date.now()) {
  const old = await db.collection('wifi_rooms').where('at', '<', now - KEEP).limit(50).get(); for (const r of old.docs) await db.recursiveDelete(r.ref);
  const tries = await db.collection('wifi_tries').where('at', '<', now - 2 * DAY).limit(400).get(); for (const r of tries.docs) await r.ref.delete();
  return { rooms: old.size, tries: tries.size };
}
