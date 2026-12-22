// ?selftest=cloud — 진짜 서버 대신 이 창 안의 가짜 Firestore(REST)로 웹이 쓰는 것을 끝까지 시험해요.
// 앱이 쓴 펜 그림 d · 지갑 · 모르는 칸이 남는지, 그새 앱이 고친 것과 겹쳐도 합쳐지는지 봐요. (진짜 서버에는 아무것도 보내지 않아요)
import * as M from './model.js';
import * as Sync from './sync.js';
import { S, changed, flushNow, orderEdit, metaEdit, metaIdle, useCloud, useLocal, renderAll, repull, openDrawer, inkSrc, mineSrc } from './app.js';

const BASE = 'https://firestore.googleapis.com/v1/projects/moon-d528d/databases/(default)/documents/';
const db = new Map(); let tick = 0;
const ut = () => new Date(Date.UTC(2026, 11, 1) + (++tick) * 1000).toISOString().replace('Z', '123456Z');
const put = (path, fields) => db.set(path, { fields, updateTime: ut() });
const doc = (path, mask) => { const d = db.get(path), f = {}; for (const [k, v] of Object.entries(d.fields)) if (!mask.length || mask.includes(k)) f[k] = v; return { name: 'projects/moon-d528d/databases/(default)/documents/' + path, fields: f, updateTime: d.updateTime }; };
const res = (code, o) => new Response(JSON.stringify(o), { status: code, headers: { 'Content-Type': 'application/json' } });
const realFetch = window.fetch.bind(window);
let calls = [];
async function fake(url, opt = {}) {
  if (typeof url !== 'string' || !url.startsWith(BASE)) return realFetch(url, opt);
  const u = new URL(url), path = decodeURIComponent(u.pathname.split('/documents/')[1]), q = u.searchParams, method = opt.method || 'GET';
  calls.push(method + ' ' + path + ' ' + u.search);
  if (path.endsWith(':runQuery')) {
    const parent = path.slice(0, -9) + '/pages/';
    const out = [...db.keys()].filter(k => k.startsWith(parent) && !k.slice(parent.length).includes('/') && db.get(k).fields.d).map(k => ({ document: { name: 'x/' + k } }));
    return res(200, out.length ? out : [{ readTime: 'now' }]);
  }
  const segs = path.split('/').length, isDoc = segs % 2 === 0;
  const pre = q.get('currentDocument.updateTime'), ex = q.get('currentDocument.exists'), cur = db.get(path);
  if (pre && (!cur || cur.updateTime !== pre)) return res(400, { error: { code: 400, status: 'FAILED_PRECONDITION', message: 'the stored version does not match the required base version' } });
  if (ex === 'false' && cur) return res(409, { error: { code: 409, status: 'ALREADY_EXISTS', message: 'Document already exists' } });
  if (method === 'GET') {
    if (isDoc) return cur ? res(200, doc(path, q.getAll('mask.fieldPaths'))) : res(404, { error: { status: 'NOT_FOUND' } });
    const docs = [...db.keys()].filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => doc(k, q.getAll('mask.fieldPaths')));
    return res(200, docs.length ? { documents: docs } : {});
  }
  if (method === 'DELETE') { db.delete(path); return res(200, {}); }
  if (method === 'PATCH') {
    const body = JSON.parse(opt.body), mask = q.getAll('updateMask.fieldPaths');
    const f = mask.length ? Object.assign({}, cur ? cur.fields : {}) : {};
    if (mask.length) for (const k of mask) { if (k in body.fields) f[k] = body.fields[k]; else delete f[k]; } else Object.assign(f, body.fields);
    put(path, f); return res(200, doc(path, []));
  }
  return res(400, {});
}
const j = p => JSON.parse(db.get(p).fields.j.stringValue), m = () => JSON.parse(db.get('dakku_users/U1').fields.m.stringValue);

export async function run(out) {
  const ok = (name, cond) => out.push((cond ? '통과 ' : '틀림 ') + '[가짜 서버] ' + name);
  window.fetch = fake; window.__dakkuTest = true;
  try {
    const P1 = 'AAAAAAAA-1111-4111-8111-111111111111', P2 = 'BBBBBBBB-2222-4222-8222-222222222222';
    const meta0 = { order: [P1, P2], setup: [], favFonts: [M.UNZ], autoPaper: false, fixedPaper: 1, title: '시험 다이어리', subtitle: '2027', cover: { color: 0, pattern: 0, label: 0, font: M.UNZ, sticker: '' }, days: {}, events: [], todos: {}, monStart: false, monBlank: false,
      wallet: { earned: { devA: 300, start: 50 }, owned: { pack_vivid: 200 } }, futureMeta: { keep: 1 } };
    put('dakku_users/U1', { m: { stringValue: JSON.stringify(meta0) }, t: { doubleValue: 1 } });
    put(`dakku_users/U1/pages/${P1}`, { j: { stringValue: JSON.stringify({ id: P1, kind: 'weekly', paper: 1, items: [], week: '2026-12-21', future: { keep: 1 } }) }, d: { bytesValue: 'AAECAw==' }, t: { doubleValue: 1 } });
    put(`dakku_users/U1/pages/${P2}`, { j: { stringValue: JSON.stringify({ id: P2, kind: 'daily', paper: 1, items: [], day: '2026-12-22' }) }, t: { doubleValue: 1 } });
    Sync.__testUser({ uid: 'U1', getIdToken: async () => 'test' });
    await useCloud('U1');
    ok('받기: 쪽 둘 · 펜 그림 있는 쪽 알아봄', S.mode === 'cloud' && S.pages.length === 2 && S.ink.has(P1));
    // 1) 스티커 붙이고 저장
    const p1 = S.pages[0]; p1.items.push(M.newItem('sticker', { asset: 'st_heart_gloss_red' })); changed(P1); await flushNow();
    ok('쪽 저장: 펜 그림 d 그대로', db.get(`dakku_users/U1/pages/${P1}`).fields.d?.bytesValue === 'AAECAw==');
    ok('쪽 저장: 스티커 들어감 · 모르는 칸 future 그대로 · t 새로', j(`dakku_users/U1/pages/${P1}`).items.length === 1 && j(`dakku_users/U1/pages/${P1}`).future.keep === 1 && db.get(`dakku_users/U1/pages/${P1}`).fields.t.doubleValue > 1);
    // 2) 그새 앱이 같은 쪽에 글을 넣음 → 웹이 고친 것과 합쳐요
    const app = j(`dakku_users/U1/pages/${P1}`); app.items.push(M.newItem('text', { text: '앱에서 쓴 글' })); app.lines = ['앱 줄'];
    put(`dakku_users/U1/pages/${P1}`, Object.assign({}, db.get(`dakku_users/U1/pages/${P1}`).fields, { j: { stringValue: JSON.stringify(app) } }));
    p1.items[0].x = 0.2; p1.items.push(M.newItem('text', { text: '웹에서 쓴 글' })); changed(P1); await flushNow();
    const mg = j(`dakku_users/U1/pages/${P1}`);
    ok('겹침: 앱 글 · 앱 줄 · 웹 글 · 웹이 옮긴 자리 모두', mg.items.some(i => i.text === '앱에서 쓴 글') && mg.items.some(i => i.text === '웹에서 쓴 글') && mg.lines[0] === '앱 줄' && mg.items[0].x === 0.2);
    ok('겹침: 펜 그림 d 그대로', db.get(`dakku_users/U1/pages/${P1}`).fields.d?.bytesValue === 'AAECAw==');
    // 3) 속지 넣기 (먼슬리 한 묶음)
    const o = M.insertPages(S.meta, S.pages, 'monthly', 1, 1);
    await orderEdit(o.pages, { added: o.added });
    const m1 = m();
    ok(`속지 넣기: 새 쪽 ${o.added.length}장 서버에 · 순서에`, o.added.every(p => db.has(`dakku_users/U1/pages/${p.id}`)) && o.added.every(p => m1.order.includes(p.id)) && m1.order.length === 2 + o.added.length);
    ok('속지 넣기: 새 쪽이 앱 모양', o.added.every(p => M.checkPage(j(`dakku_users/U1/pages/${p.id}`)).length === 0));
    ok('설정 쓰기: 지갑 · 모르는 칸 그대로', JSON.stringify(m1.wallet) === JSON.stringify(meta0.wallet) && m1.futureMeta.keep === 1 && db.get('dakku_users/U1').fields.t.doubleValue > 1);
    // 4) 그새 앱이 일정을 넣음 → 웹이 할 일을 넣어도 둘 다 남아요
    const am = m(); am.events.push({ id: M.uuid(), date: '2027-01-15', title: '앱 일정', dday: false });
    put('dakku_users/U1', { m: { stringValue: JSON.stringify(am) }, t: { doubleValue: Date.now() } });
    await metaEdit(x => { ((x.todos ||= {})['2027-01-02'] ||= []).push({ id: M.uuid(), text: '웹 할 일', done: false }); });
    const m2 = m();
    ok('설정 겹침: 앱 일정 + 웹 할 일', m2.events.some(e => e.title === '앱 일정') && m2.todos['2027-01-02'][0].text === '웹 할 일');
    // 5) 상점: 무늬 사기 → 첫 판 선물 → 연필 모자람
    const { buy, SHOP_PATTERNS, PACK_GOODS } = await import('./more.js');
    const b1 = await buy(SHOP_PATTERNS[0]), m3 = m();
    ok('사기: 무늬 owned 에 값 80 · earned 그대로', b1 && m3.wallet.owned.pat_10 === 80 && JSON.stringify(m3.wallet.earned) === JSON.stringify(meta0.wallet.earned) && m3.wallet.owned.pack_vivid === 200);
    const b2 = await buy(PACK_GOODS[1]), m4 = m();
    ok('첫 판 선물: 값 0 · gift_pack', b2 && m4.wallet.owned.pack_diary === 0 && m4.wallet.owned.gift_pack === 0);
    const b3 = await buy(PACK_GOODS[2]), m5 = m();
    ok('연필 모자라면 안 사짐 (남은 70개)', !b3 && m5.wallet.owned.pack_xmas == null && M.balance(m5) === 70);
    // 6) 쪽 지우기 · 순서 바꾸기
    await orderEdit(S.pages.filter(p => p.id !== P2), { removed: [P2] });
    ok('쪽 지우기: 서버에서 빠지고 순서에서도 빠짐', !db.has(`dakku_users/U1/pages/${P2}`) && !m().order.includes(P2));
    const w = S.pages.slice(); [w[0], w[1]] = [w[1], w[0]]; await orderEdit(w);
    ok('순서 바꾸기', m().order[0] === w[0].id && m().order[1] === P1);
    // 7) 그새 앱이 새 쪽을 넣었는데 웹이 순서를 바꿈 → 앱 쪽이 사라지지 않아요
    const P3 = 'CCCCCCCC-3333-4333-8333-333333333333', am2 = m(); am2.order.splice(1, 0, P3);
    put(`dakku_users/U1/pages/${P3}`, { j: { stringValue: JSON.stringify({ id: P3, kind: 'blank', paper: 1, items: [] }) }, t: { doubleValue: 2 } });
    put('dakku_users/U1', { m: { stringValue: JSON.stringify(am2) }, t: { doubleValue: Date.now() } });
    const w2 = S.pages.slice(); w2.reverse(); await orderEdit(w2);
    ok('순서 겹침: 앱이 넣은 쪽이 순서에 남음', m().order.includes(P3) && m().order.length === S.pages.length + 1);
    // 8) 사진 올리기
    await Sync.putPhoto('U1', 'TEST.jpg', new Uint8Array([255, 216, 255, 217]).buffer);
    ok('사진: photos/{이름} 에 b 바이트', db.get('dakku_users/U1/photos/TEST.jpg')?.fields.b.bytesValue === btoa(String.fromCharCode(255, 216, 255, 217)));
    const pp = calls.filter(c => c.startsWith('PATCH ') && c.includes('/pages/')), mp = calls.filter(c => c.startsWith('PATCH dakku_users/U1 '));
    ok(`쪽 쓰기 ${pp.length}번 모두 j · t 만 (updateMask)`, pp.length > 0 && pp.every(c => /updateMask\.fieldPaths=j&updateMask\.fieldPaths=t(&|$)/.test(c) && (c.match(/updateMask/g) || []).length === 2));
    ok(`설정 쓰기 ${mp.length}번 모두 m · t 만 + 그새 안 바뀌었을 때만`, mp.length > 0 && mp.every(c => (c.match(/updateMask/g) || []).length === 2 && c.includes('fieldPaths=m') && c.includes('currentDocument.updateTime')));
    await metaIdle();
    // 9) 앱이 올린 펜 그림 ink-{쪽} · 내 스티커 mine-… (투명 PNG)
    const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const P4 = 'DDDDDDDD-4444-4444-8444-444444444444', am3 = m(); am3.order.push(P4);
    put(`dakku_users/U1/pages/${P4}`, { j: { stringValue: JSON.stringify({ id: P4, kind: 'blank', paper: 1, items: [] }) }, d: { bytesValue: 'AAE=' }, t: { doubleValue: 3 } });
    put('dakku_users/U1', { m: { stringValue: JSON.stringify(am3) }, t: { doubleValue: Date.now() } });
    put(`dakku_users/U1/photos/ink-${P1}`, { b: { bytesValue: PNG }, t: { doubleValue: 10 } });
    put('dakku_users/U1/photos/mine-my_abc12345', { b: { bytesValue: PNG }, t: { doubleValue: 11 } });
    put('dakku_users/U1/photos/mine-my_old00000', { b: { bytesValue: PNG }, t: { doubleValue: 9 } });
    Sync.__picCacheClear();
    await useCloud('U1');
    const inkGets = () => calls.filter(c => c.startsWith(`GET dakku_users/U1/photos/ink-${P1}`)).length;
    await inkSrc(P1); await new Promise(r => setTimeout(r, 50));
    const sec = id => document.querySelector(`section[data-id="${id}"]`);
    ok('펜 그림: 쪽 위에 그림이 얹힘 (안내 글 없음)', /^blob:/.test(sec(P1)?.querySelector('.inkl img.ink')?.src || '') && !sec(P1).querySelector('.inknote'));
    await inkSrc(P4); await new Promise(r => setTimeout(r, 50));
    ok('펜 그림: 그림을 아직 안 올린 쪽은 작은 안내만', !!sec(P4)?.querySelector('.inknote') && !sec(P4).querySelector('img.ink'));
    ok('펜 그림: 펜 없는 쪽엔 아무것도 없음', S.pages.filter(p => p.id !== P1 && p.id !== P4).every(p => !sec(p.id)?.querySelector('.inkl')));
    const g0 = inkGets();
    S.pages.find(p => p.id === P1).items.push(M.newItem('sticker', { asset: 'st_heart_gloss_red' })); changed(P1); await flushNow();
    renderAll(); await inkSrc(P1);
    ok('펜 그림: 웹에서 쪽을 저장해도 다시 받지 않음', g0 === 1 && inkGets() === 1);
    // 앱이 다시 그림 → 쪽 t · 그림 t 가 바뀜 → 새로 받아요
    const pj = db.get(`dakku_users/U1/pages/${P1}`); put(`dakku_users/U1/pages/${P1}`, Object.assign({}, pj.fields, { t: { doubleValue: Date.now() + 5 } }));
    put(`dakku_users/U1/photos/ink-${P1}`, { b: { bytesValue: PNG }, t: { doubleValue: 20 } });
    await repull(true); await inkSrc(P1);
    ok('펜 그림: 앱에서 다시 그리면 새로 받음', inkGets() === 2);
    // 내 스티커: 서랍 맨 앞 칸 · 붙이기 · 저장 · 그리기
    ok('내 스티커: mine- 둘을 새것부터', S.mine.join() === 'my_abc12345,my_old00000');
    openDrawer(); await new Promise(r => setTimeout(r, 80));
    const tab0 = document.querySelector('#tabs button')?.textContent, btn = document.querySelector('#grid button[data-n="my_abc12345"]');
    ok('내 스티커: 서랍 첫 칸 · 그림이 보임', tab0 === '내 스티커' && /^blob:/.test(btn?.querySelector('img')?.src || ''));
    sec(P1).scrollIntoView({ block: "center" }); S.cur = P1; btn.click(); await flushNow();
    const placed = j(`dakku_users/U1/pages/${P1}`).items.find(i => i.asset === 'my_abc12345');
    ok('내 스티커: 붙이면 앱과 같은 이름(my_…)의 스티커로 저장 · 앱 모양', placed && placed.kind === 'sticker' && M.checkPage(j(`dakku_users/U1/pages/${P1}`)).length === 0);
    await mineSrc('my_abc12345'); await new Promise(r => setTimeout(r, 50));
    ok('내 스티커: 쪽에 그림으로 그려짐', /^blob:/.test(sec(P1)?.querySelector(`.item[data-id="${placed?.id}"] img`)?.src || ''));
    ok('내 스티커 · 펜 그림: photos 에는 아무것도 쓰지 않음', !calls.some(c => /^(PATCH|DELETE) dakku_users\/U1\/photos\/(ink|mine)-/.test(c)));
    document.getElementById('drawer').classList.remove('open');
  } catch (e) { console.error(e); out.push('틀림 [가짜 서버] 멈춤: ' + e.message); }
  finally {
    window.fetch = realFetch; window.__dakkuTest = false; Sync.__testUser(null); Sync.__picCacheClear(); S.book = null; useLocal(); renderAll();
  }
}
