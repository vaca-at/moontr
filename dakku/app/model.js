// DAKKU 웹 — 앱과 같은 자료 모양 · 날짜 셈 · 속지 칸 자리 (아이폰 앱 Model.swift · Calendar.swift · Slots.swift 를 옮김)
// ⚠️ 앱이 읽는 모양을 그대로 지켜야 해요: 쪽(DPage)과 스티커 · 글(Item)은 읽은 그대로 두고, 고친 칸만 바꿔요.

export const UNZ = 'font_OngleipUnz.ttf';
export const RES = './res/';
export const img = n => RES + n + '.webp' + (LIVE.pics[n] ? '?v=' + LIVE.pics[n] : '');

// 앱 Res/catalog.json (tools/web_assets.py 가 복사)
export let CAT = { stickers: [], pages: [], fonts: [], papers: [] };
export async function loadCatalog() {
  const [cat, live] = await Promise.all([fetch('./catalog.json').then(r => r.json()), fetch('../live.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null)]);
  CAT = cat; useLive(live); return CAT;
}
// 앱과 웹이 함께 읽는 목록 dakku/live.json (앱 Live.swift · 만들기 tools/live.py): 새 판 · 새 속지 · 이름 · 순서 · 숨기기. 못 읽으면 원래대로
export const LIVE = { packs: [], sheets: [], pages: [], decos: [], order: [], hide: [], names: {}, prices: {}, texts: {}, pics: {} };
export function useLive(d) {
  if (!d || d.format !== 1) return;
  for (const k of Object.keys(LIVE)) if (d[k] && Array.isArray(d[k]) === Array.isArray(LIVE[k])) LIVE[k] = d[k];
  const list = v => v.filter(p => p && p.key && p.name && Array.isArray(p.files) && p.files.length);
  LIVE.packs = list(LIVE.packs); LIVE.sheets = list(LIVE.sheets);
  LIVE.pages = LIVE.pages.filter(p => p && /^w_/.test(p.key) && p.name && p.group);
  CAT.pages = CAT.pages.concat(LIVE.pages.filter(p => !CAT.pages.some(q => q.key === p.key)));
  LIVE.decos = LIVE.decos.filter(p => p && p.kind && p.name && Array.isArray(p.items));
}
export const pageGroups = () => [...new Set(PAGE_GROUPS.concat(LIVE.pages.map(p => p.group)))];
const byOrder = (a, id) => (LIVE.order.length ? a.map((x, i) => [x, (LIVE.order.indexOf(id(x)) + 1) || 1e6, i]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(x => x[0]) : a);
/** 모든 상점 판 (숨긴 것도 — 이미 산 사람은 그대로 써요). 상점에는 packGoods() */
export const allPacks = () => byOrder(PACKS.map(([k, n]) => ({ id: 'pack_' + k, name: LIVE.names['pack_' + k] || n, price: LIVE.prices['pack_' + k] ?? 200, cover: 'shopsheet_' + k, key: k, files: shopFiles(k) }))
  .concat(LIVE.packs.filter(p => !PACKS.some(q => q[0] === p.key)).map(p => ({ id: 'pack_' + p.key, name: p.name, price: p.price ?? 200, cover: p.cover || p.files[0], key: p.key, files: p.files, live: true }))), g => g.id);
export const packGoods = () => allPacks().filter(g => !LIVE.hide.includes(g.id));
export const liveText = (k, base) => LIVE.texts[k] ?? base;
/** 꾸며 둔 속지 → 내 다이어리에 넣을 쪽 */
export function decoPage(d) {
  const num = (v, a, b, z) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : z));
  return { id: uuid(), kind: d.kind, paper: num(d.paper, 0, CAT.papers.length - 1, 1) | 0, items: d.items.filter(i => i && (i.asset || i.text)).map(i => newItem(i.asset ? 'sticker' : 'text', {
    asset: i.asset || '', text: i.asset ? '' : i.text, font: i.font || UNZ, color: i.color || '#4a3b36', bold: !!i.bold, x: num(i.x, 0, 1, .5), y: num(i.y, 0, 1, .5), scale: num(i.scale, .1, 8, 1), rot: +i.rot || 0, ...(i.style != null && !i.asset ? { style: i.style } : {}) })) };
}
export const paperColor = i => (CAT.papers[i] || CAT.papers[1] || ['', '#fcf8ee'])[1];
export const kindName = k => (CAT.pages.find(p => p.key === k) || {}).name || k;

// ── 번호 (앱은 대문자 UUID 를 써요)
export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })).toUpperCase();

/** 새 스티커 · 글 — 앱(Item)이 꼭 바라는 칸을 모두 넣어요 */
export function newItem(kind, o = {}) {
  return Object.assign({ id: uuid(), kind, asset: '', text: '', font: UNZ, bold: false, color: '#4a3b36', x: 0.5, y: 0.5, scale: 1, rot: 0 }, o);
}
export const ITEM_KEYS = { id: 'string', kind: 'string', asset: 'string', text: 'string', font: 'string', bold: 'boolean', color: 'string', x: 'number', y: 'number', scale: 'number', rot: 'number' };
export const PAGE_KEYS = { id: 'string', kind: 'string', paper: 'number', items: 'object' };
/** 앱이 못 읽을 모양이면 무엇이 틀렸는지 (빈 배열 = 괜찮음) */
export function checkPage(p) {
  const bad = [];
  for (const [k, t] of Object.entries(PAGE_KEYS)) if (typeof p[k] !== t) bad.push('쪽.' + k);
  if (!Array.isArray(p.items)) bad.push('쪽.items 배열 아님');
  if (!Number.isInteger(p.paper)) bad.push('쪽.paper 정수 아님');
  if (typeof p.id === 'string' && p.id !== p.id.toUpperCase()) bad.push('쪽.id 소문자');
  for (const it of p.items || []) {
    for (const [k, t] of Object.entries(ITEM_KEYS)) if (typeof it[k] !== t) bad.push(`글 ${it.id}.${k}`);
    if (!['sticker', 'text', 'photo'].includes(it.kind)) bad.push(`글 ${it.id}.kind`);
    for (const k of ['frame', 'styleVar', 'style']) if (it[k] != null && !Number.isInteger(it[k])) bad.push(`글 ${it.id}.${k} 정수 아님`);
    if (typeof it.id === 'string' && it.id !== it.id.toUpperCase()) bad.push(`글 ${it.id} 소문자`);
  }
  for (const k of ['score', 'pattern']) if (p[k] != null && !Number.isInteger(p[k])) bad.push('쪽.' + k + ' 정수 아님');
  return bad;
}
/** 자리 · 크기 숫자를 짧게 (앱은 Double 로 읽어요) */
export const r4 = v => Math.round(v * 10000) / 10000;

// ── 날짜 (글 "2027-01-05" 로 셈, 시간대 걱정 없게 UTC)
const pad = n => String(n).padStart(2, '0');
export const key = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
export const ymd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
export const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
export const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
export const todayKey = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const today = () => ymd(todayKey());
export const wday = d => d.getUTCDay();            // 0 = 일요일
export const monday = d => addDays(d, -((wday(d) + 6) % 7));
export const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const WD = ['일', '월', '화', '수', '목', '금', '토'];

// 우리나라 공휴일 (앱 Calendar.swift HOLIDAYS 와 같게)
export const HOLIDAYS = {
  '2026-12-25': '성탄절',
  '2027-01-01': '새해', '2027-02-06': '설날 연휴', '2027-02-07': '설날', '2027-02-08': '설날 연휴', '2027-02-09': '대체 공휴일',
  '2027-03-01': '삼일절', '2027-05-01': '노동절', '2027-05-03': '대체 공휴일', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-06-06': '현충일',
  '2027-07-17': '제헌절', '2027-07-19': '대체 공휴일', '2027-08-15': '광복절', '2027-08-16': '대체 공휴일', '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴',
  '2027-10-03': '개천절', '2027-10-04': '대체 공휴일', '2027-10-09': '한글날', '2027-10-11': '대체 공휴일',
  '2027-12-25': '성탄절', '2027-12-27': '대체 공휴일',
};

// ── 다이어리 안에서 쪽의 달 · 주 · 날 (앱 Store.monthOf · weekOf · dayOf 와 같게)
export const DAILY = ['daily_dot', 'daily_blank', 'daily_lined', 'daily', 'daily_time', 'daily_diary', 'daily_photo'];
export const isDaily = k => DAILY.includes(k);
export function baseYear(meta) { const y = parseInt(String(meta.subtitle ?? '2027').replace(/\D/g, '').slice(0, 4), 10); return y >= 1900 && y <= 2200 ? y : 2027; }
export function monthOf(pages, meta, id) {
  let y = baseYear(meta) - 1, m = 12;
  for (const p of pages) {
    if (p.kind !== 'monthly') continue;
    const s = p.month; if (s && s.length === 7 && +s.slice(0, 4) && +s.slice(5)) { y = +s.slice(0, 4); m = +s.slice(5); }
    if (p.id === id) return [y, m];
    m += 1; if (m > 12) { m = 1; y += 1; }
  }
  return [y, m];
}
export function weekOf(pages, meta, id) {
  let d = monday(D(baseYear(meta) - 1, 12, 1)), last = null;
  for (const p of pages) {
    if (!p.kind.startsWith('weekly')) continue;
    if (p.kind !== 'weekly' && p.week == null) { if (p.id === id) return last || d; continue; }
    const x = ymd(p.week); if (x) d = x;
    if (p.id === id) return d;
    last = d; d = addDays(d, 7);
  }
  return d;
}
export function dayOf(pages, id) {
  let d = today();
  for (const p of pages) {
    if (!isDaily(p.kind)) continue;
    const x = ymd(p.day); if (x) d = x;
    if (p.id === id) return d;
    d = addDays(d, 1);
  }
  return d;
}
/** 주의 해 · 몇째 주 (앱: 월요일 시작, 1월 1일이 든 주 = 1주) */
export function weekNo(mon) {
  const sun = addDays(mon, 6);
  if (sun.getUTCFullYear() > mon.getUTCFullYear()) return [sun.getUTCFullYear(), 1];
  const y = mon.getUTCFullYear(), w1 = monday(D(y, 1, 1));
  return [y, Math.round((mon - w1) / 604800000) + 1];
}

// ── 일정
export const evLast = e => (e.end && e.end > e.date ? e.end : e.date);
export const isSpan = e => evLast(e) > e.date;
export const covers = (e, k) => k >= e.date && k <= evLast(e);
export function nth(e, k) { const a = ymd(e.date), b = ymd(evLast(e)), x = ymd(k); if (!a || !b || !x) return [1, 1]; return [Math.round((x - a) / 864e5) + 1, Math.round((b - a) / 864e5) + 1]; }
export function dday(e, now = today()) {
  const t = key(now);
  if (isSpan(e) && covers(e, t)) return nth(e, t)[0] + '일째';
  const d = ymd(e.date); if (!d) return '';
  const n = Math.round((d - now) / 864e5);
  return n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + (-n);
}
export function singleByDay(events) { const o = {}; for (const e of events || []) if (!isSpan(e)) (o[e.date] ||= []).push(e.title); return o; }
export function eventsByDay(events) {
  const o = {};
  for (const e of events || []) {
    if (!isSpan(e)) { (o[e.date] ||= []).push(e.title); continue; }
    const a = ymd(e.date); if (!a) continue; const n = nth(e, evLast(e))[1];
    for (let i = 0; i < Math.min(n, 366); i++) (o[key(addDays(a, i))] ||= []).push(`${e.title} ${i + 1}/${n}`);
  }
  return o;
}
export const TAPE_INKS = ['#9FD6B8', '#F5CF6A', '#F2A7A0', '#F2B8CF', '#C5B4EA', '#F7B27A', '#9FC3E8'];
export function mainDday(events) {
  const t = todayKey(), up = (events || []).filter(e => evLast(e) >= t).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  return up.find(e => e.dday) || up[0] || null;
}

// ── 월간 달력 칸 (MonthGrid)
export function monthGrid(y, m, mon = false, shape = null) {
  const g = { y, m, mon, l: 70, r: 930, top: 210, bot: 1324 };
  if (shape === 'side') g.l = 300; else if (shape === 'goal') g.bot = 840;
  const s = wday(D(y, m, 1));
  g.first = mon ? (s + 6) % 7 : s;
  g.wd = c => mon ? (c + 1) % 7 : c;
  g.days = daysIn(y, m);
  g.rows = Math.floor((g.first + g.days + 6) / 7);
  g.cw = (g.r - g.l) / 7; g.ch = (g.bot - g.top) / g.rows;
  g.cell = d => { const k = g.first + d - 1; return { x: g.l + (k % 7) * g.cw, y: g.top + Math.floor(k / 7) * g.ch, w: g.cw, h: g.ch }; };
  g.key = d => `${y}-${pad(m)}-${pad(d)}`;
  return g;
}
/** 여러 날 일정 → 주마다 끊은 띠 (두 줄까지) */
export function bands(g, spans, maxLanes = 2) {
  const a = g.key(1), b = g.key(g.days), out = [];
  const used = Array.from({ length: g.rows }, () => Array.from({ length: maxLanes }, () => Array(7).fill(false)));
  const list = spans.filter(e => e.date <= b && evLast(e) >= a).sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : (evLast(y) < evLast(x) ? -1 : 1));
  for (const e of list) {
    const sd = e.date < a ? 1 : ymd(e.date).getUTCDate(), ed = evLast(e) > b ? g.days : ymd(evLast(e)).getUTCDate();
    const k0 = g.first + sd - 1, k1 = g.first + ed - 1;
    for (let r = Math.floor(k0 / 7); r <= Math.floor(k1 / 7); r++) {
      const c0 = r === Math.floor(k0 / 7) ? k0 % 7 : 0, c1 = r === Math.floor(k1 / 7) ? k1 % 7 : 6;
      let lane = -1;
      for (let l = 0; l < maxLanes; l++) { let free = true; for (let c = c0; c <= c1; c++) if (used[r][l][c]) free = false; if (free) { lane = l; break; } }
      if (lane < 0) continue;
      for (let c = c0; c <= c1; c++) used[r][lane][c] = true;
      out.push({ ev: e, row: r, c0, c1, lane });
    }
  }
  return out;
}
export const lanesIn = (bs, row) => bs.filter(b => b.row === row).reduce((m, b) => Math.max(m, b.lane + 1), 0);

// ── 타이핑 칸 (Slots.swift, 1000 × 1414 단위)
const PW = 1000, PH = 1414, M = 70;
const rows = (ys, x0, x1, g, size = 30) => ys.map(y => ({ x0, x1, y, group: g, label: '', size }));
const stride = (a, b, s) => { const o = []; for (let v = a; v <= b + 1e-9; v += s) o.push(v); return o; };
const slotCache = {};
export function slotsOf(kind) {
  if (kind in slotCache) return slotCache[kind];
  return (slotCache[kind] = makeSlots(kind));
}
function makeSlots(kind) {
  if (kind.startsWith('w_')) { const p = LIVE.pages.find(q => q.key === kind); return p && p.slots && p.slots.length ? p.slots.map(s => ({ x0: s.x0, x1: s.x1, y: s.y, group: s.group || '', label: s.label || '', size: s.size || 30, ...(Array.isArray(s.check) && s.check.length === 4 ? { check: { x: s.check[0], y: s.check[1], w: s.check[2], h: s.check[3] } } : {}) })) : null; }
  const S_ = (x0, x1, y, group = '', label = '', o = {}) => Object.assign({ x0, x1, y, group, label, size: 30 }, o);
  switch (kind) {
    case 'daily': return rows(stride(250, 1300, 60), M, PW - M, '오늘');
    case 'daily_lined': return rows(stride(196, 1334, 46), M, PW - M, '오늘');
    case 'daily_diary':
      return [0, 1, 2, 3, 4].map(k => S_(M + 40, PW - M, 254 + 52 * k, '오늘 할 일', '', { check: { x: M, y: 226 + 52 * k, w: 26, h: 26 } }))
        .concat(rows(stride(592, 1334, 46), M, PW - M, '오늘 하루'));
    case 'daily_photo': return rows(stride(866, 1334, 46), M, PW - M, '한 줄');
    case 'daily_time': { const rh = (PH - 80 - 170) / 19; return Array.from({ length: 19 }, (_, h) => S_(190, PW - M, 170 + rh * (h + 1) - 4, '시간', `${6 + h}시`)); }
    case 'journal':
      return [0, 1, 2].map(i => S_(M + 40, PW - M, 292 + 52 * i, '오늘의 세 가지', `${i + 1}.`))
        .concat(rows(stride(478, 1174, 48), M, PW - M, '오늘 이야기'), [S_(M + 24, PW - M - 24, 1290, '오늘의 한 줄')]);
    case 'todo': return Array.from({ length: 20 }, (_, k) => { const y = 190 + 56 * k; return S_(M + 50, PW - M, y + 30, '할 일', '', { check: { x: M, y, w: 30, h: 30 } }); });
    case 'bucket': {
      const w = (PW - 2 * M - 30) / 2, h = (PH - 80 - 190 - 4 * 24) / 5, o = [];
      for (let k = 0; k < 10; k++) {
        const x = M + (k % 2) * (w + 30), y = 190 + Math.floor(k / 2) * (h + 24);
        o.push(S_(x + 20, x + w - 20, y + 96, '언젠가 꼭', String(k + 1).padStart(2, '0'), { check: { x: x + 20, y: y + 20, w: 30, h: 30 } }), S_(x + 20, x + w - 20, y + 146, '언젠가 꼭', ''));
      }
      return o;
    }
    case 'reading':
      return [S_(M + 120, PW - M, 222, '책', '제목'), S_(M + 120, PW - M, 286, '책', '지은이'), S_(M + 120, PW - M, 350, '책', '읽은 날')]
        .concat(rows(stride(512, 838, 46), M + 330, PW - M, '읽고 나서'), rows([992, 1038, 1084], M + 24, PW - M - 24, '마음에 남은 문장'), rows(stride(1182, 1340, 46), M, PW - M, '메모'));
    case 'monthly_review': {
      const boxes = [['좋았던 일', M, 260, PW / 2 - 13, 560], ['아쉬웠던 일', PW / 2 + 13, 260, PW - M, 560], ['새로 배운 것', M, 586, PW / 2 - 13, 886], ['고마운 사람', PW / 2 + 13, 586, PW - M, 886], ['다음 달의 나에게', PW / 2 + 13, 912, PW - M, PH - 80]];
      return boxes.flatMap(b => rows(stride(b[2] + 80, b[4] - 14, 44).map(v => v - 2), b[1] + 20, b[3] - 20, b[0], 22));
    }
    case 'travel_list': {
      const xs = [M, M + 150, M + 380, M + 540, PW - M], names = ['날짜', '어디로', '누구와', '한 줄'], o = [];
      for (let r = 0; r < 19; r++) for (let c = 0; c < 4; c++) o.push(S_(xs[c] + 8, xs[c + 1] - 8, 190 + 56 * (r + 2) - 12, `${r + 1}번째 여행`, names[c], { size: 22 }));
      return o;
    }
    case 'lined': case 'blank': return rows(stride(116, 1344, 46), M, PW - M, '노트');
    case 'weekly': {
      const rh = (PH - 150 - 70) / 7, o = [], names = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
      for (let k = 0; k < 7; k++) { const yy = 150 + rh * k; for (const v of [86, 124, 162]) o.push(S_(M + 112, PW * 0.62 - 22, yy + v, names[k], '', { size: 24 })); }
      return o.concat(rows(stride(262, 1318, 52), 646, PW - M - 6, '메모', 24));
    }
    case 'box4': {
      const top = 90, gap = 24, h = (PH - 80 - top - gap * 3) / 4, o = [];
      for (let k = 0; k < 4; k++) { const y = top + k * (h + gap); o.push(...rows(stride(y + 12 + 46, y + h - 14, 46), M + 28, PW - M - 28, `${k + 1}번째 칸`)); }
      return o;
    }
    case 'grid': case 'dot': return rows(stride(130, 1344, 60), M, PW - M, '노트');
    case 'grid35': return rows(stride(116, 1344, 46), M, PW - M, '노트');
    case 'habit': return Array.from({ length: 9 }, (_, r) => S_(M, M + 222, habitY(r, 0) + 10, '습관', '', { size: 22 }));
    default: return null;
  }
}
/** 누른 자리(0~1)와 가장 가까운 칸 (Slots.nearest) */
export function nearestSlot(kind, x, y) {
  const ss = slotsOf(kind); if (!ss) return null;
  const px = x * PW, py = y * PH;
  const d = s => (px < s.x0 ? s.x0 - px : px > s.x1 ? px - s.x1 : 0) + Math.abs(py - (s.y - s.size * 0.5)) * 2;
  let best = 0; ss.forEach((s, i) => { if (d(s) < d(ss[best])) best = i; });
  return best;
}
export const habitLeft = M + 230, habitCW = (PW - M - habitLeft) / 16;
export function habitY(r, half) { return 190 + half * 600 + 30 + r * 58 + 29; }
export function habitDot(r, d) { const half = d > 16 ? 1 : 0, i = d - 1 - half * 16; return { x: habitLeft + habitCW * i + habitCW / 2, y: habitY(r, half) }; }
export function scoreDots(kind) {
  switch (kind) {
    case 'reading': return [0, 1, 2, 3, 4].map(i => ({ x: M + 140 + i * 54, y: 404 }));
    case 'monthly_review': return Array.from({ length: 10 }, (_, i) => ({ x: M + 197 + i * 52, y: 199 }));
    case 'daily': return [0, 1, 2, 3].map(i => ({ x: PW - M - 175 + i * 41.6, y: 100 }));
    default: return [];
  }
}
export const HABIT_COLORS = ['#8ED8EC', '#9FD6B8', '#F5CF6A', '#F2A7A0', '#C5B4EA', '#F7B27A', '#9FC3E8', '#E8A9C9', '#B8D98F'];
export const WIDE_KINDS = new Set(['monthly', 'weekly', 'daily', 'daily_time', 'journal', 'todo', 'habit', 'bucket', 'reading', 'monthly_review', 'travel_list', 'lined', 'blank', 'grid', 'grid35', 'dot', 'box4', 'year_cal']);

// ── 스티커 판 (Stickers.swift 의 기본 일곱 판 + 상점 판)
const FACE_ORDER = ['smile', 'wink', 'happy', 'laugh', 'love', 'star', 'wow', 'sleepy', 'meh', 'pout', 'cry', 'angry'];
// 순서 (2026-12-23 문쌤): 컬러 손그림 → 크레용 → 종이 오리기 → 나머지 (앱 Good.packs 와 같게)
export const PACKS = [['vivid', '컬러 손그림'], ['crayon', '크레용 그림'], ['cut', '종이 오리기'], ['diary', '그림일기'], ['xmas', '크리스마스 · 겨울'], ['sched', '하루 스케줄'], ['tree', '나무 · 숲'], ['abc', '잡지 글자'], ['mochi', '말랑이 하루'], ['puffy', '볼록 단추 · 리본'], ['felt', '펠트 패치'], ['caption', '예능 자막'], ['washi', '그림 마스킹테이프'], ['paper', '물감 · 메모지'], ['pals', '꼬마 별친구'], ['animal', '동물'], ['friend', '친구 얼굴'], ['mind', '마음 챙김 말'], ['tape', '꾸밈 메모지'], ['daily', '간식 · 일상'], ['doodle', '검정 낙서']];
const EXTRA = { mochi: [201, 202] }, DROP = { mochi: [71, 72] };     // 나중에 더한 그림(판 맨 앞) · 판에서 뺀 그림 (앱 Good.extra · drop 과 같이)
const shopFiles = (k, n = 200) => (EXTRA[k] || []).concat(Array.from({ length: n }, (_, i) => i + 1).filter(i => !(DROP[k] || []).includes(i))).map(i => `shop_${k}_${i}`);
export function stickerGroups(meta) {
  const all = Object.fromEntries(CAT.stickers.map(g => [g.key, g.files.map(f => f.replace(/\.png$/, ''))]));
  const part = (f, i) => f.split('_')[i] || '';
  const pick = (k, styles, colors) => styles.flatMap(s => (all[k] || []).filter(f => part(f, 2) === s && (!colors || colors.includes(part(f, 3)))));
  const hearts = (all.heart || []).filter(f => !['cluster', 'flat'].includes(part(f, 2)));
  const bands = pick('tape', ['plain', 'gingham', 'dots', 'stripe', 'heart', 'flower', 'lace']).concat(pick('hilite', ['under', 'wave', 'band', 'circle', 'check', 'scribble']),
    pick('bubble', ['round', 'chat', 'cloud', 'think', 'shout', 'heart'], ['coral', 'lilac', 'mint', 'pink', 'red', 'sky', 'white', 'yellow']), pick('line', ['heart', 'stars', 'vine', 'wave', 'scallop', 'ribbon']));
  const cs = ['coral', 'hotpink', 'lilac', 'mint', 'pink', 'red', 'sky', 'yellow'], ws = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN', 'SPRING', 'SUMMER', 'AUTUMN', 'WINTER', 'DAY', 'NIGHT'];
  const st = ['bubble', 'chip', 'crayon', 'hand', 'outline', 'retro', 'type'].map(s => 'st_word_' + s).concat(['beads', 'hilite', 'script', 'stamp', 'tiles'].map(s => 'st_word2_' + s));
  const have = new Set((all.word || []).concat(all.word2 || []));
  const words = [0, 4].flatMap(k => st.flatMap((s, i) => ws.map((w, j) => `${s}_${cs[(i + j + k) % 8]}_${w}`))).filter(n => have.has(n)).slice(0, 200);
  const out = [
    { key: 'heart', name: '하트 · 얼굴', files: hearts.concat(pick('face', FACE_ORDER), shopFiles('newface', 32)) },
    { key: 'tape', name: '테이프 · 말풍선', files: bands },
    { key: 'basic', name: '기본 표시', files: shopFiles('basic') }, { key: 'plan', name: '일정', files: shopFiles('plan') }, { key: 'days', name: '요일 · 날짜', files: shopFiles('days') },
    { key: 'number', name: '숫자', files: pick('number', ['hand', 'bubble', 'sticker', 'chip', 'retro'], ['coral', 'yellow', 'mint', 'sky']) },
    { key: 'word', name: '영단어', files: words },
  ];
  const owned = (meta && meta.wallet && meta.wallet.owned) || {};
  for (const g of LIVE.sheets) out.push({ key: g.key, name: g.name, files: g.files });
  const base = byOrder(out.filter(g => !LIVE.hide.includes(g.key)).map(g => ({ ...g, name: LIVE.names[g.key] || g.name })), g => g.key);
  return base.concat(allPacks().filter(g => owned[g.id] != null).map(g => ({ key: g.id, name: g.name, files: g.files, shop: true })));
}
/** 연필 수 = 번 것 - 쓴 것 */
export function balance(meta) {
  const w = (meta && meta.wallet) || {}, s = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
  return Math.max(0, s(w.earned) - s(w.owned));
}

// ── 글씨체: 앱 파일 이름 → 웹 글꼴 (구글 폰트에 있는 것은 그대로, 없으면 언즈체)
const GF = {
  'Gaegu-Bold': 'Gaegu', Jua: 'Jua', 'GamjaFlower-Regular': 'Gamja Flower', 'SingleDay-Regular': 'Single Day', 'NanumPenScript-Regular': 'Nanum Pen Script',
  'NanumBrushScript-Regular': 'Nanum Brush Script', 'HiMelody-Regular': 'Hi Melody', 'PoorStory-Regular': 'Poor Story', 'CuteFont-Regular': 'Cute Font',
  'YeonSung-Regular': 'Yeon Sung', 'Dongle-Regular': 'Dongle', 'KirangHaerang-Regular': 'Kirang Haerang', 'EastSeaDokdo-Regular': 'East Sea Dokdo',
  'DoHyeon-Regular': 'Do Hyeon', 'GowunDodum-Regular': 'Gowun Dodum', 'GowunBatang-Regular': 'Gowun Batang', 'Sunflower-Medium': 'Sunflower',
  'Stylish-Regular': 'Stylish', 'BlackHanSans-Regular': 'Black Han Sans', 'SongMyung-Regular': 'Song Myung', 'Gugi-Regular': 'Gugi', 'Dokdo-Regular': 'Dokdo',
  'NanumGothic-Regular': 'Nanum Gothic', 'NanumMyeongjo-Regular': 'Nanum Myeongjo', 'Diphylleia-Regular': 'Diphylleia', 'Orbit-Regular': 'Orbit',
  'GothicA1-Regular': 'Gothic A1', Pacifico: 'Pacifico', Fredoka: 'Fredoka', 'CourierPrime-Bold': 'Courier Prime',
  'Pretendard-Regular': 'Pretendard', 'Pretendard-Bold': 'Pretendard',
};
export const GOOGLE_FAMILIES = [...new Set(Object.values(GF))].filter(f => f !== 'Pretendard');
export function fontCss(file) {
  const base = String(file || '').replace(/^font_/, '').replace(/\.ttf$/, '');
  const f = GF[base];
  return (f ? `'${f}', ` : '') + "'OngleipUnz', 'Apple SD Gothic Neo', sans-serif";      // 작은따옴표: style="…" 안에 들어가도 깨지지 않게
}
export const fontWeight = file => /Pretendard-Bold|Bold/.test(file || '') && /Pretendard|Goorm|Kakao|Heejoy|NanumSquare/.test(file || '') ? 700 : 400;

// ── 글 꾸밈 색 (PageCanvas.swift)
export const LABEL_COLORS = ['#4a3b36', '#e5786d', '#ef9fb7', '#f0a35e', '#7fb77e', '#6f9fd8', '#a58bd0', '#8ED8EC'];
export const TAPE_COLORS = ['#faf4e4', '#f9d9e0', '#d6ecd2', '#d4e9f5', '#fbe6b8', '#e4dbf2'];
export const MARK_COLORS = ['#f5cf6b', '#f6a9c0', '#9fe0c4', '#9fd5ef', '#c9b5ec', '#f7b27a'];
export const COVER_COLORS = ['#FBFAF7', '#F0EEE9', '#E8D8BE', '#DCEEF0', '#F4E1E3', '#E3EFE5', '#E9E4F3', '#2F4858', '#3B3A3A'];
export const TEXT_INKS = ['#4a3b36', '#e5786d', '#ef9fb7', '#f0a35e', '#7fb77e', '#6f9fd8', '#a58bd0', '#1e686e'];

// ── 로그인 안 했을 때 처음 다이어리 (이 브라우저에만)
export function starterDiary() {
  const t = today(), y = t.getUTCFullYear(), m = t.getUTCMonth() + 1;
  const pages = [
    { id: uuid(), kind: 'monthly', paper: 1, items: [], month: `${y}-${pad(m)}` },
    { id: uuid(), kind: 'weekly', paper: 1, items: [], week: key(monday(t)) },
    { id: uuid(), kind: 'daily', paper: 1, items: [
      newItem('sticker', { asset: 'st_tape_gingham_mint', x: 0.5, y: 0.965, scale: 2.4, rot: -3 }),
      newItem('sticker', { asset: 'st_heart_gloss_red', x: 0.82, y: 0.2, rot: 10 }),
      newItem('text', { text: '빈 곳을 누르면 글을 써요', x: 0.45, y: 0.32, scale: 0.9 }),
    ], day: key(t) },
    { id: uuid(), kind: 'blank', paper: 1, items: [] },
  ];
  const meta = {
    order: pages.map(p => p.id), setup: [], favFonts: [UNZ, 'font_LeeSeoyun.ttf', 'font_HakgyoansimDunggeunmiso.ttf', 'font_Cafe24Ssurround.ttf', 'font_Cafe24Oneprettynight.ttf'],
    autoPaper: false, fixedPaper: 1, title: '나의 다이어리', subtitle: String(m === 12 ? y + 1 : y), cover: { color: 0, pattern: 0, label: 0, font: UNZ, sticker: '' },
    days: {}, events: [], todos: {}, monStart: false, monBlank: false,
  };
  return { meta, pages };
}

// ── 속지 넣기 (Store.insert · monthSet · nextMonth · nextPaper 와 같게)
export const MONTHLY = [[null, '먼슬리'], ['side', '옆칸'], ['list', '날짜 목록'], ['goal', '목표 · 돌아보기'], ['cover', '표지형']];
export const WEEKLY = ['weekly_split', 'weekly_todo', 'weekly_story', 'weekly', 'weekly_planner'];
export const PAGE_GROUPS = ['날짜', '계획', '기록', '빈 속지', '여행'];
export const WEATHER = ['맑음', '흐림', '비', '눈'];
export const ym = (y, m) => `${y}-${pad(m)}`;
export function nextPaper(meta, pages, idx) {
  const n = CAT.papers.length || 10;
  if (!meta.autoPaper) return Number.isInteger(meta.fixedPaper) ? meta.fixedPaper : 1;
  const recent = new Set(pages.slice(0, Math.max(0, idx + 1)).slice(-3).map(p => p.paper));
  const ch = [...Array(n).keys()].filter(i => !recent.has(i));
  return ch.length ? ch[Math.floor(Math.random() * ch.length)] : Math.floor(Math.random() * n);
}
export const blankPage = (kind, paper, o = {}) => Object.assign({ id: uuid(), kind, paper, items: [] }, o);
/** 새 쪽들을 넣은 새 목록과 넣은 쪽들 → { pages, added } (pages 는 고치지 않아요) */
export function insertPages(meta, pages0, kind, count, after, shape = null) {
  const pages = pages0.slice(), added = [];
  let at = Math.min(after + 1, pages.length);
  const put = p => { pages.splice(at, 0, p); added.push(p); at += 1; };
  const np = () => nextPaper(meta, pages, at - 1);
  if (meta.plan != null && (kind === 'monthly' || kind.startsWith('weekly'))) {
    const cur = after >= 0 && after < pages.length ? pages[after] : null;
    let base = today();
    if (cur) {
      if (cur.kind === 'monthly') { const [y, m] = monthOf(pages, meta, cur.id); base = D(y, m, 1); }
      else if (cur.kind.startsWith('weekly')) base = weekOf(pages, meta, cur.id);
      else if (isDaily(cur.kind)) base = dayOf(pages, cur.id);
    }
    for (let n = 0; n < count; n++) {
      if (kind === 'monthly') { const y = base.getUTCFullYear(), m0 = base.getUTCMonth() + n; const p = blankPage('monthly', np(), { month: ym(y + Math.floor(m0 / 12), m0 % 12 + 1) }); if (shape) p.shape = shape; put(p); }
      else put(blankPage(kind, np(), { week: key(addDays(monday(base), 7 * n)) }));
    }
    return { pages, added };
  }
  if (kind === 'monthly') {
    for (let n = 0; n < count; n++) {
      const ms = pages.filter(p => p.kind === 'monthly').map(p => monthOf(pages, meta, p.id));
      let y, m;
      if (!ms.length) { y = baseYear(meta) - 1; m = 12; }
      else { const l = ms.reduce((a, b) => (b[0] * 12 + b[1] > a[0] * 12 + a[1] ? b : a)); [y, m] = l[1] === 12 ? [l[0] + 1, 1] : [l[0], l[1] + 1]; }
      const mp = blankPage('monthly', np(), { month: ym(y, m) }); if (shape) mp.shape = shape; put(mp);
      const have = new Set(pages.filter(p => p.kind === 'weekly' && p.week).map(p => p.week));
      const last = D(y, m, daysIn(y, m));
      for (let w = monday(D(y, m, 1)); w <= last; w = addDays(w, 7)) if (!have.has(key(w))) put(blankPage('weekly', np(), { week: key(w) }));
    }
    return { pages, added };
  }
  if (kind === 'weekly') {
    for (let n = 0; n < count; n++) {
      const ws = pages.filter(p => p.kind === 'weekly').map(p => weekOf(pages, meta, p.id).getTime());
      const next = ws.length ? addDays(new Date(Math.max(...ws)), 7) : monday(D(baseYear(meta) - 1, 12, 1));
      put(blankPage('weekly', np(), { week: key(next) }));
    }
    return { pages, added };
  }
  if (isDaily(kind)) {
    for (let n = 0; n < count; n++) {
      const ds = pages.filter(p => isDaily(p.kind)).map(p => dayOf(pages, p.id).getTime());
      const next = ds.length ? addDays(new Date(Math.max(...ds)), 1) : today();
      put(blankPage(kind, np(), { day: key(next) }));
    }
    return { pages, added };
  }
  for (let n = 0; n < count; n++) put(blankPage(kind, np()));
  return { pages, added };
}
/** 쪽 복사 (새 번호, 스티커 · 글도 새 번호) — 앱 IndexSheet.fresh 와 같게. 펜 그림은 웹에서 못 옮겨요 */
export function freshCopy(p) {
  const c = JSON.parse(JSON.stringify(p)); c.id = uuid(); c.items = (c.items || []).map(i => Object.assign(i, { id: uuid() })); delete c.drawing; return c;
}
/** 다른 기기에서 바뀐 순서 위에 내가 바꾼 것만 얹기 */
export function mergeOrder(base, want, cur) {
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  if (same(base, cur)) return want.slice();
  const b = new Set(base), w = new Set(want), c = new Set(cur), added = new Set(want.filter(x => !b.has(x)));
  const out = want.filter(id => c.has(id) || added.has(id));
  cur.forEach((id, i) => {
    if (w.has(id) || b.has(id) || out.includes(id)) return;          // 내가 지운 것 · 이미 있는 것
    const prev = i > 0 ? out.indexOf(cur[i - 1]) : -1;
    if (prev >= 0) out.splice(prev + 1, 0, id); else if (i === 0) out.unshift(id); else out.push(id);
  });
  return out;
}

// ── 여행 지도 (Maps.swift, 땅 조각은 앱 Res/maps.json 을 복사)
export const isMap = k => k === 'korea_map' || k === 'world_map' || k.startsWith('map_');
export let MAPS = null;
let mapsP = null;
export function loadMaps() { return mapsP ||= fetch('./maps.json').then(r => r.json()).then(j => (MAPS = j)).catch(() => ({})); }
export const mapUnits = k => (MAPS && MAPS[k]) || [];
function inside(x, y, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export function mapHit(k, x, y) { const us = mapUnits(k); for (let i = 0; i < us.length; i++) if (inside(x, y, us[i].r)) return i; return null; }
export function mapSame(k, u) { const us = mapUnits(k); if (!us[u]) return []; const n = us[u].n; return n ? us.map((x, i) => x.n === n ? i : -1).filter(i => i >= 0) : [u]; }
export const MAP_TITLES = ['다녀온 곳', '꼭 가고 싶은 곳', '여행 코스', '맛있게 먹은 곳'];
export const MAP_COLORS = ['#9FD6B8', '#8ED8EC', '#F5CF6A', '#F2A7A0', '#C5B4EA', '#F7B27A'];
export const mapLabelAt = k => k === 'korea_map' ? { x: 660, y: 200 } : k.startsWith('map_') ? { x: 70, y: 950 } : null;
export function mapListRows(k) {
  if (k === 'korea_map') return Array.from({ length: 20 }, (_, i) => [{ x: -1, y: 0 }, 660, 930, 270 + 52 * i]);
  if (k.startsWith('map_')) { const w = 415; return Array.from({ length: 14 }, (_, i) => { const x = 70 + (i % 2) * (w + 30), y = 1000 + Math.floor(i / 2) * 54; return [{ x, y }, x + 34, x + w, y + 24]; }); }
  const yb = 200 + 142 * (860 / 360) + 50;
  return Array.from({ length: 13 }, (_, i) => { const y = yb + 60 + i * 50; return [{ x: 70, y }, 104, 930, y + 24]; });
}
