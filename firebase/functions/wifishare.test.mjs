// node wifishare.test.mjs — 가짜 저장소로 같이 쓰기 흐름 시험
import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import { handle, sweep } from './wifishare.js';
const M = new Map(), C = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
const ref = (p) => ({ path: p, get: async () => ({ exists: M.has(p), id: p.split('/').pop(), ref: ref(p), data: () => C(M.get(p)) }), set: async (d) => void M.set(p, C(d)), update: async (d) => { const x = M.get(p); assert(x, 'update 없음 ' + p); for (const [k, v] of Object.entries(d)) { const s = k.split('.'); let o = x; while (s.length > 1) o = o[s.shift()] ??= {}; o[s[0]] = C(v); } }, delete: async () => void M.delete(p), collection: (c) => col(p + '/' + c) });
const col = (p, f = [], n = 1e9) => ({ doc: (i) => ref(p + '/' + i), where: (k, o, v) => col(p, [...f, (x) => (o === '>' ? x[k] > v : x[k] < v)], n), orderBy: () => col(p, f, n), limit: (m) => col(p, f, m), get: async () => { const l = [...M].filter(([k, v]) => k.startsWith(p + '/') && k.split('/').length === p.split('/').length + 1 && f.every((g) => g(v))).sort((a, b) => a[1].at - b[1].at).slice(0, n).map(([k, v]) => ({ id: k.split('/').pop(), ref: ref(k), data: () => C(v) })); return { docs: l, size: l.length }; } });
const db = { doc: ref, collection: col, recursiveDelete: async (r) => { for (const k of [...M.keys()]) if (k === r.path || k.startsWith(r.path + '/')) M.delete(k); }, runTransaction: (f) => f({ get: (r) => r.get(), set: (r, d) => r.set(d), update: (r, d) => r.update(d) }) };
let now = 1e12; const go = (b, ip = '1') => handle(db, b, { now: (now += 1000), ip }), err = (s, b, ip) => assert.rejects(go(b, ip), (e) => e.status === s || assert.fail(`${e.status} ${e.message}`));
const A = 'device-aaaa-1', B = 'device-bbbb-2';
const r = await go({ op: 'create', device: A, school: '0115001', name: '시험고등학교', role: '고사계' }); assert.match(r.room, /^0115001-\d{4}$/);
const wrong = r.room.slice(0, -4) + (r.room.endsWith('0000') ? '0001' : '0000');
await err(404, { op: 'join', device: B, room: wrong }); await err(400, { op: 'join', device: B, room: '7010245' });
const j = await go({ op: 'join', device: B, room: r.room, role: '1교시 감독' }); assert.equal(j.name, '시험고등학교');
const s = { id: randomUUID(), start: 1, end: 2, learn: false, seen: [{ name: 'iPhone', first: 1, last: 2, bars: 3 }] }, e = { id: randomUUID(), school: 'x', title: 't', from: 1, to: 2, off: [], bells: [{ id: randomUUID(), name: '1교시', from: 540, to: 590 }] };
let a = await go({ op: 'sync', device: A, room: r.room, token: r.token, role: '고사계', add: ['school_2F', 'library'], exams: [e], sessions: [s], since: 0 }); assert.equal(a.sessions.length, 0);
let b = await go({ op: 'sync', device: B, room: r.room, token: j.token, role: '1교시 감독', add: ['class'], del: ['library'], since: 0 });
assert.deepEqual(b.known, ['school_2F', 'class']); assert.equal(b.sessions[0].by, '고사계'); assert.equal(b.sessions[0].seen[0].bars, 3); assert.equal(b.exams[0].bells[0].from, 540); assert.deepEqual(b.people.sort(), ['1교시 감독', '고사계']);
b = await go({ op: 'sync', device: B, room: r.room, token: j.token, role: '1교시 감독', sessions: [{ ...s, seen: [] }], gone: [s.id], since: 0 }); assert.equal(b.sessions[0].seen.length, 1);      // 남의 기록은 못 고치고 못 지움
now += 60000; b = await go({ op: 'sync', device: B, room: r.room, token: j.token, role: '1교시 감독', since: now }); assert.equal(b.sessions.length, 0);
await go({ op: 'sync', device: A, room: r.room, token: r.token, role: '고사계', gone: [s.id], since: now }); b = await go({ op: 'sync', device: B, room: r.room, token: j.token, role: '1교시 감독', since: now - 2000 }); assert.deepEqual(b.gone, [s.id.toUpperCase()]);
await err(403, { op: 'sync', device: B, room: r.room, token: 'x' });
for (let i = 0; i < 19; i++) await err(404, { op: 'join', device: B, room: wrong }); await err(429, { op: 'join', device: B, room: r.room }); await err(404, { op: 'join', device: B, room: wrong }, '2');
for (let i = 0; i < 9; i++) await err(404, { op: 'join', device: B, room: wrong }, '3'); await err(429, { op: 'join', device: B, room: r.room }, '4'); await go({ op: 'sync', device: B, room: r.room, token: j.token });
await go({ op: 'leave', device: B, room: r.room, token: j.token, all: true }); assert(M.has('wifi_rooms/' + r.room)); await err(403, { op: 'sync', device: B, room: r.room, token: j.token });
now += 61 * 86400000; await sweep(db, now); assert.equal([...M.keys()].length, 0);
console.log('모두 통과');
