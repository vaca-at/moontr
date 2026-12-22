// DAKKU 웹 — 가로 종이 (앱 WidePaper.swift 를 옮김, 2026-12-23 문쌤: 크롬 창이 넓으면 아이패드 가로처럼)
// 종이 1414 × 1000 단위. 글 칸은 세로 종이와 개수 · 차례가 같아요 → 쓴 글이 번호로 이어져 돌려도 그대로.
import * as M from './model.js';
import { esc } from './render.js';

export const W = 1414, H = 1000;
const MG = 60, BOT = 930, R = 1354, C1 = 692, C2 = 722;
export const KINDS = new Set(['monthly', 'weekly', 'daily', 'daily_time', 'journal', 'todo', 'habit', 'bucket', 'reading', 'monthly_review',
  'travel_list', 'lined', 'blank', 'grid', 'grid35', 'dot', 'box4', 'year_cal']);
const INK = '#4a3b36', GRAY = '#96887c', RED = '#d65c54', BLUE = '#5485c4', LINE = '#ded6c8', FAINT = '#e8e1d4', WATER = '#8ED8EC';

const u = v => (v / 14.14).toFixed(3) + 'cqw';
const tx = (t, x, y, s, c = INK, ex = '') => `<div class="t" style="left:${u(x)};top:${u(y)};font-size:${u(s)};color:${c};${ex}">${esc(t)}</div>`;
const tr = (t, x, y, s, c = INK) => `<div class="t" style="right:${u(W - x)};top:${u(y)};font-size:${u(s)};color:${c};text-align:right">${esc(t)}</div>`;
const tc = (t, x, y, s, c = INK, ex = '') => `<div class="t c" style="left:${u(x)};top:${u(y)};font-size:${u(s)};color:${c};${ex}">${esc(t)}</div>`;
const fit = (x, y, w, t, s, c = INK) => `<div class="t ell" style="left:${u(x)};top:${u(y)};width:${u(w)};font-size:${u(s)};color:${c}">${esc(t)}</div>`;
const bx = (x, y, w, h, css) => `<div class="b" style="left:${u(x)};top:${u(y)};width:${u(w)};height:${u(h)};${css}"></div>`;
const L = (x0, y0, x1, y1, c = LINE, w = 1.4) => y0 === y1 ? bx(x0, y0 - w / 2, x1 - x0, w, `background:${c}`) : bx(x0 - w / 2, y0, w, y1 - y0, `background:${c}`);
const box = (x, y, w, h, r = 18, c = LINE) => bx(x, y, w, h, `border:${u(1.6)} solid ${c};border-radius:${u(r)}`);
const check = (r) => box(r.x, r.y, r.w, r.h, 7, '#b4a89a');
const head = (t, y = 120) => tx(t, MG, 30, 50) + L(MG, y, R, y, INK, 2);
const rows = (ss, dy = 4, c = FAINT) => ss.map(s => L(s.x0, s.y + dy, s.x1, s.y + dy, c)).join('');
function grid(x, y, w, h, st) {
  let o = ''; const nx = Math.floor(w / st), ny = Math.floor(h / st);
  for (let i = 0; i <= nx; i++) o += L(x + st * i, y, x + st * i, y + st * ny, FAINT, 1.2);
  for (let i = 0; i <= ny; i++) o += L(x, y + st * i, x + st * nx, y + st * i, FAINT, 1.2);
  return o;
}

// ── 칸 (Wide.make)
const CW = (R - MG) / 7, WTOP = 120, WMID = 560, WSPLIT = 345;
const box4R = k => ({ x: k % 2 === 0 ? MG : C2 - 5, y: 70 + Math.floor(k / 2) * 442, w: 637, h: 418 });
const bucketR = k => { const w = (R - MG - 80) / 5; return { x: MG + (k % 5) * (w + 20), y: 150 + Math.floor(k / 5) * 402, w, h: 378 }; };
const reviewR = k => { const w = (R - MG - 48) / 3; return { x: MG + (k % 3) * (w + 24), y: 190 + Math.floor(k / 3) * 382, w, h: 358 }; };
const travelX = [MG, 230, 560, 800, R];
const S_ = (x0, x1, y, size = 30, check = null) => ({ x0, x1, y, size, check });
const two = (n, left, y0, step, size = 30) => Array.from({ length: n }, (_, k) => { const r = k >= left; return S_(r ? C2 : MG, r ? R : C1, y0 + step * (r ? k - left : k), size); });
const cache = {};
export function slots(kind) {
  if (kind in cache) return cache[kind];
  const o = [], col = (x0, x1, y0, st, n, s = 30) => { for (let i = 0; i < n; i++) o.push(S_(x0, x1, y0 + st * i, s)); };
  let r = o;
  switch (kind) {
    case 'weekly': for (let d = 0; d < 7; d++) { const x = MG + CW * d; col(x + 8, x + CW - 8, 400, 60, 3, 24); } for (let k = 0; k < 3; k++) { const x = MG + k * 441; col(x + 4, x + 408, 640, 46, 7, 24); } break;
    case 'daily': r = two(18, 9, 220, 78); break;
    case 'daily_time': col(MG + 80, C1, 200, 78, 10); col(C2 + 80, R, 200, 78, 9); break;
    case 'journal': col(MG + 40, C1, 320, 80, 3); col(C2, R, 190, 52, 15); col(MG + 24, C1 - 24, 740, 1, 1); break;
    case 'todo': for (let k = 0; k < 20; k++) { const x = k < 10 ? MG : C2, y = 170 + 78 * (k % 10); o.push(S_(x + 50, x + 632, y + 30, 30, { x, y, w: 30, h: 30 })); } break;
    case 'bucket': for (let k = 0; k < 10; k++) { const b = bucketR(k); o.push(S_(b.x + 16, b.x + b.w - 16, b.y + 126, 30, { x: b.x + 18, y: b.y + 20, w: 30, h: 30 }), S_(b.x + 16, b.x + b.w - 16, b.y + 196)); } break;
    case 'reading': col(490, C1, 200, 70, 3); col(C2, R, 200, 50, 8); col(MG + 24, C1 - 24, 710, 76, 3); col(C2, R, 690, 74, 4); break;
    case 'monthly_review': for (const k of [0, 1, 2, 3, 5]) { const b = reviewR(k); col(b.x + 20, b.x + b.w - 20, b.y + 80, k === 5 ? 37 : 58, k === 5 ? 8 : 5, 22); } break;
    case 'travel_list': for (let rr = 0; rr < 19; rr++) for (let c = 0; c < 4; c++) o.push(S_(travelX[c] + 8, travelX[c + 1] - 8, 183 + 41 * rr, 22)); break;
    case 'lined': case 'blank': case 'grid35': r = two(27, 14, 110, 60); break;
    case 'grid': case 'dot': r = two(21, 11, 130, 78); break;
    case 'box4': for (let k = 0; k < 4; k++) { const b = box4R(k); col(b.x + 28, b.x + b.w - 28, b.y + 80, 70, 5); } break;
    case 'habit': for (let rr = 0; rr < 9; rr++) o.push(S_(MG, MG + 222, habitY(rr) + 10, 22)); break;
    default: r = null;
  }
  return (cache[kind] = r);
}
const habitY = r => 225 + 78 * r;
const habitDot = (r, d) => { const l = MG + 230, cw = (R - l) / 31; return { x: l + cw * (d - 0.5), y: habitY(r) }; };
function scoreDots(kind) {
  if (kind === 'reading') return [0, 1, 2, 3, 4].map(i => ({ x: 510 + i * 42, y: 410 }));
  if (kind === 'monthly_review') return Array.from({ length: 10 }, (_, i) => ({ x: 860 + i * 52, y: 96 }));
  if (kind === 'daily') return [0, 1, 2, 3].map(i => ({ x: R - 170 + i * 48, y: 96 }));
  return [];
}
/** 누른 자리(0~1)와 가장 가까운 칸 */
export function nearest(kind, x, y) {
  const ss = slots(kind); if (!ss) return null;
  const px = x * W, py = y * H, d = s => (px < s.x0 ? s.x0 - px : px > s.x1 ? px - s.x1 : 0) + Math.abs(py - (s.y - s.size * 0.5)) * 2;
  let b = 0; ss.forEach((s, i) => { if (d(s) < d(ss[b])) b = i; }); return b;
}
/** 주간: 날짜 · 일정 자리를 누르면 그날 (0 = 월요일) */
export function weekHit(x, y) { const X = x * W, Y = y * H; return Y > WTOP && Y < WSPLIT && X >= MG && X < R ? Math.min(6, Math.floor((X - MG) / CW)) : null; }

// ── 월간 (MonthWide 1160 × 820 을 종이에 맞춰 늘린 것)
const SC = W / 1160;
function monthGeo(y, m, mon) {
  const g = M.monthGrid(y, m, mon), pad = 22 * SC;
  g.l = pad; g.r = W - pad; g.top = (92 + 34) * SC; g.bot = H - pad;
  g.cw = (g.r - g.l) / 7; g.ch = (g.bot - g.top) / g.rows;
  g.cell = d => { const k = g.first + d - 1; return { x: g.l + (k % 7) * g.cw, y: g.top + Math.floor(k / 7) * g.ch, w: g.cw, h: g.ch }; };
  return g;
}
export function monthHit(pages, meta, p, x, y) {
  const [yy, mm] = M.monthOf(pages, meta, p.id), g = monthGeo(yy, mm, !!meta.monStart), X = x * W, Y = y * H;
  if (Y < g.top - 34 * SC) return { head: true };
  if (X < g.l || X >= g.r || Y < g.top || Y >= g.bot) return null;
  const d = Math.floor((Y - g.top) / g.ch) * 7 + Math.floor((X - g.l) / g.cw) - g.first + 1;
  return d >= 1 && d <= g.days ? { key: g.key(d) } : null;
}
function month(y, m, meta) {
  const g = monthGeo(y, m, !!meta.monStart), notes = meta.days || {}, events = M.singleByDay(meta.events), spans = (meta.events || []).filter(M.isSpan);
  const bs = M.bands(g, spans), laneH = 22 * SC, tk = M.todayKey(), s = v => v * SC;
  let h = tx(String(m), g.l, s(6), s(72)) + tx(`${y}년`, g.l + s(m >= 10 ? 96 : 56), s(46), s(24), '#857569');
  h += `<div class="t brand" style="right:${u(g.l)};top:${u(s(40))};font-size:${u(s(12))}"><span style="color:${WATER}">\u2665</span> DAKKU</div>`;
  for (let i = 0; i < 7; i++) { const wd = g.wd(i); h += tc(M.WD[wd], g.l + g.cw * (i + 0.5), s(92 + 17), s(19), wd === 0 ? RED : wd === 6 ? BLUE : INK); }
  h += L(g.l, g.top, g.r, g.top, INK, 2);
  for (let r = 1; r <= g.rows; r++) h += L(g.l, g.top + g.ch * r, g.r, g.top + g.ch * r, LINE, 1);
  for (let c = 1; c < 7; c++) h += L(g.l + g.cw * c, g.top, g.l + g.cw * c, g.bot, LINE, 1);
  for (let d = 1; d <= g.days; d++) {
    const c = g.cell(d), k = g.key(d), wd = g.wd((g.first + d - 1) % 7), hol = M.HOLIDAYS[k], row = Math.floor((g.first + d - 1) / 7);
    const evs = events[k] || [], note = (notes[k] || '').trim(), lanes = M.lanesIn(bs, row);
    let inner = `<div class="row"><span style="font-size:${u(s(24))};color:${wd === 0 || hol ? RED : wd === 6 ? BLUE : INK};${k === tk ? `background:rgba(142,216,236,.6);border-radius:99px;padding:0 ${u(s(6))}` : ''}">${d}</span>`;
    if (hol) inner += `<span class="ell" style="font-size:${u(s(13))};color:${RED};max-width:${u(c.w - s(50))};margin-left:${u(s(5))}">${esc(hol)}</span>`;
    inner += `</div><div style="height:${u(lanes * laneH)}"></div>`;
    const nEv = Math.max(1, Math.floor((c.h / SC - 40 - lanes * 22) / 24));
    for (const t of evs.slice(0, nEv)) inner += `<div class="ev ell" style="display:table;font-size:${u(s(17))};max-width:${u(c.w - s(14))};padding:${u(s(1))} ${u(s(5))};border-radius:${u(s(5))};margin-top:${u(s(3))}">${esc(t)}</div>`;
    if (note) inner += `<div class="note" style="white-space:pre-line;font-size:${u(s(13))};width:${u(c.w - s(14))};-webkit-line-clamp:${Math.max(1, Math.floor((c.h / SC - 40 - Math.min(evs.length, 2) * 24) / 20))};margin-top:${u(s(3))}">${esc(note)}</div>`;
    h += `<div class="cell" style="left:${u(c.x + s(7))};top:${u(c.y + s(5))};width:${u(c.w - s(10))};height:${u(c.h - s(6))}">${inner}</div>`;
  }
  for (const b of bs) {
    const col = b.ev.tape != null ? M.TAPE_INKS[b.ev.tape % M.TAPE_INKS.length] : WATER;
    h += `<div class="tape ell" style="left:${u(g.l + g.cw * b.c0 + 3)};top:${u(g.top + g.ch * b.row + s(36) + laneH * b.lane)};width:${u(g.cw * (b.c1 - b.c0 + 1) - 6)};height:${u(laneH - 3)};font-size:${u(s(15))};background:${col}9e;transform:rotate(${b.lane === 0 ? -0.6 : 0.5}deg);padding-left:${u(10)}">${esc(b.ev.title)}</div>`;
  }
  return h;
}

// ── 주간
function week(monday, meta, ss) {
  const end = M.addDays(monday, 6), m0 = monday.getUTCMonth() + 1, m1 = end.getUTCMonth() + 1;
  const events = M.eventsByDay(meta.events), notes = meta.days || {};
  let h = tx(`${m0}월 ${monday.getUTCDate()}일 ~ ${m0 === m1 ? '' : m1 + '월 '}${end.getUTCDate()}일`, MG, 30, 52);
  for (let i = 0; i < 7; i++) {
    const d = M.addDays(monday, i), k = M.key(d), hol = M.HOLIDAYS[k], x = MG + CW * i, w = CW - 12;
    h += tx(String(d.getUTCDate()), x + 8, 122, 40, i === 6 || hol ? RED : i === 5 ? BLUE : INK) + tx(['월', '화', '수', '목', '금', '토', '일'][i], x + 58, 140, 22, GRAY);
    if (hol) h += fit(x + 84, 144, w - 80, hol, 17, RED);
    let y = 186;
    for (const t of (events[k] || []).slice(0, 3)) { h += bx(x + 6, y, w, 32, `background:rgba(142,216,236,.55);border-radius:${u(6)}`) + fit(x + 13, y + 2, w - 14, t, 22); y += 38; }
    const n = (notes[k] || '').trim();
    if (n) h += `<div class="t note" style="left:${u(x + 8)};top:${u(y + 2)};width:${u(w - 4)};font-size:${u(19)};color:${GRAY};white-space:pre-line;-webkit-line-clamp:${Math.max(1, Math.floor((WSPLIT - y) / 24))}">${esc(n)}</div>`;
    if (i > 0) h += L(x, WTOP, x, WMID);
  }
  return h + L(MG, WTOP, R, WTOP, INK, 2) + L(MG, WMID, R, WMID) + tx('메모', MG, 562, 20, GRAY) + rows(ss);
}
function mini(y, m, ox, oy) {
  const g = M.monthGrid(y, m), cw = 41.8;
  let h = tx(String(m), ox + 6, oy - 14, 30);
  for (let i = 0; i < 7; i++) h += tc(['일', '월', '화', '수', '목', '금', '토'][i], ox + cw * (i + 0.5), oy + 50, 15, i === 0 ? RED : i === 6 ? BLUE : GRAY);
  for (let d = 1; d <= g.days; d++) { const k = g.first + d - 1, hol = M.HOLIDAYS[g.key(d)]; h += tc(String(d), ox + cw * (k % 7 + 0.5), oy + 80 + 31 * Math.floor(k / 7), 21, k % 7 === 0 || hol ? RED : k % 7 === 6 ? BLUE : INK); }
  return h;
}

/** 가로 종이의 틀 + 칸 글 (pageBase 의 가로판) */
export function wideBase(p, ctx) {
  const { pages, meta } = ctx, kind = p.kind, ss = slots(kind) || [];
  let h = '';
  if (kind === 'monthly') { const [y, m] = M.monthOf(pages, meta, p.id); h += month(y, m, meta); }
  else {
    switch (kind) {
      case 'weekly': h += week(M.weekOf(pages, meta, p.id), meta, ss); break;
      case 'daily':
        h += L(MG, 150, R, 150, INK, 2) + scoreDots(kind).map((q, i) => tc(['\u2600', '\u2601', '\u2602', '\u2744'][i], q.x, q.y, 26, GRAY, 'font-family:sans-serif')).join('');
        h += grid(MG, 181, 632, 742, 39) + grid(C2, 181, 632, 742, 39); break;
      case 'daily_time':
        h += L(MG, 130, R, 130, INK, 2);
        for (let k = 0; k < 19; k++) { const x = k < 10 ? MG : C2, y = 130 + 78 * (k % 10 + 1); h += tx(`${6 + k}시`, x + 4, y - 40, 24, GRAY) + L(x, y, x + 632, y, FAINT); }
        break;
      case 'journal':
        h += tx('오늘', MG, 44, 30, GRAY) + tr('오늘의 기분', C1, 44, 22, GRAY);
        for (let k = 0; k < 5; k++) h += tc('\u2661', C1 - 18 - k * 48, 106, 32, '#dc8c96', 'font-family:sans-serif');
        h += L(MG, 150, C1, 150, INK, 2) + tx('오늘의 세 가지', MG, 196, 24, GRAY);
        for (let k = 0; k < 3; k++) h += tx(`${k + 1}.`, MG, ss[k].y - 36, 30) + L(MG + 40, ss[k].y + 4, C1, ss[k].y + 4);
        h += tx('오늘 이야기', C2, 96, 24, GRAY) + rows(ss.slice(3, 18)) + box(MG, 600, 632, BOT - 600, 22) + tx('오늘의 한 줄', MG + 24, 618, 22, GRAY);
        break;
      case 'todo': h += head('할 일') + ss.map(s => (s.check ? check(s.check) : '') + L(s.x0, s.y + 4, s.x1, s.y + 4, FAINT)).join(''); break;
      case 'bucket':
        h += head('언젠가 꼭') + tr('하고 싶은 것 열 가지', R, 70, 24, GRAY);
        for (let k = 0; k < 10; k++) { const b = bucketR(k); h += box(b.x, b.y, b.w, b.h) + check(ss[k * 2].check) + tx(String(k + 1).padStart(2, '0'), b.x + 62, b.y + 14, 28, GRAY) + rows([ss[k * 2], ss[k * 2 + 1]]) + tr('이룬 날     .     .', b.x + b.w - 18, b.y + b.h - 40, 18, GRAY); }
        break;
      case 'reading':
        h += head('독서 기록') + box(MG, 160, 300, 400, 16) + tc('책 사진', 210, 360, 22, LINE);
        ['제목', '지은이', '읽은 날'].forEach((n, k) => { h += tx(n, 390, ss[k].y - 30, 24, GRAY) + L(490, ss[k].y + 4, C1, ss[k].y + 4); });
        h += tx('별점', 390, 392, 24, GRAY) + scoreDots(kind).map(q => tc('\u2606', q.x, q.y, 32, '#dcb45a', 'font-family:sans-serif')).join('');
        h += tx('읽고 나서', C2, 132, 22, GRAY) + rows(ss.slice(3, 11)) + tx('마음에 남은 문장', MG, 586, 24, GRAY) + box(MG, 632, 632, BOT - 632) + rows(ss.slice(11, 14)) + tx('메모', C2, 598, 24, GRAY) + rows(ss.slice(14, 18));
        break;
      case 'monthly_review':
        h += tx('한 달 돌아보기', MG, 30, 50) + tr('이달의 점수', 840, 82, 24, GRAY) + L(MG, 150, R, 150, INK, 2);
        h += scoreDots(kind).map((q, i) => box(q.x - 17, q.y - 17, 34, 34, 17) + tc(String(i + 1), q.x, q.y, 18, GRAY)).join('');
        ['좋았던 일', '아쉬웠던 일', '새로 배운 것', '고마운 사람', '이달의 한 장', '다음 달의 나에게'].forEach((n, k) => { const b = reviewR(k); h += box(b.x, b.y, b.w, b.h) + tx(n, b.x + 20, b.y + 10, 22, GRAY); if (k === 4) h += tc('사진 붙이는 곳', b.x + b.w / 2, b.y + b.h / 2 + 10, 20, LINE); });
        h += rows(ss); break;
      case 'travel_list':
        h += tx('여행 기록', MG, 24, 46) + ['날짜', '어디로', '누구와', '한 줄'].map((n, i) => tx(n, travelX[i] + 8, 114, 22, GRAY)).join('') + L(MG, 150, R, 150, INK, 2);
        for (let r = 1; r <= 19; r++) h += L(MG, 150 + 41 * r, R, 150 + 41 * r, FAINT);
        for (const x of travelX.slice(1, 4)) h += L(x, 110, x, 150 + 41 * 19, FAINT);
        break;
      case 'lined': h += rows(ss, 4, LINE) + L((C1 + C2) / 2, 60, (C1 + C2) / 2, BOT, FAINT); break;
      case 'grid': h += grid(MG + 3.5, 56, 1287, 858, 39); break;
      case 'grid35': h += grid(MG + 2, 54, 1290, 870, 30); break;
      case 'dot': { let d = ''; for (let i = 0; i <= 33; i++) for (let j = 0; j <= 22; j++) d += `<circle cx="${MG + 3.8 + 39 * i}" cy="${55.8 + 39 * j}" r="1.8"/>`; h += `<svg class="b" viewBox="0 0 ${W} ${H}" style="inset:0;width:100%;height:100%" fill="#c8beb0">${d}</svg>`; break; }
      case 'box4': for (let k = 0; k < 4; k++) { const b = box4R(k); h += box(b.x, b.y, b.w, b.h); } h += rows(ss); break;
      case 'habit':
        h += head('습관 기록');
        for (let d = 1; d <= 31; d++) h += tc(String(d), habitDot(0, d).x, 164, 22);
        for (let r = 0; r < 9; r++) { h += L(MG, habitY(r) + 38, R, habitY(r) + 38, FAINT); for (let d = 1; d <= 31; d++) { const q = habitDot(r, d); h += box(q.x - 13, q.y - 13, 26, 26, 13, '#c8beb0'); } }
        break;
      case 'year_cal': { const y = M.baseYear(meta); h += tc(String(y), W / 2, 62, 64); for (let m = 1; m <= 12; m++) h += mini(y, m, MG + ((m - 1) % 4) * 333.5, 116 + Math.floor((m - 1) / 4) * 274); break; }
    }
    h += `<div class="t brand" style="left:${u(W / 2 - 50)};top:${u(956)};font-size:${u(16)}"><span style="color:${WATER}">\u2665</span> DAKKU</div>`;
  }
  return h + slotLayer(p, ctx, ss);
}
function slotLayer(p, ctx, ss) {
  const font = M.fontCss((ctx.meta.favFonts || [])[0] || M.UNZ), lines = p.lines || [], marks = new Set(p.marks || []);
  let h = '';
  if (M.isDaily(p.kind)) {     // 하루 날짜 (세로와 같은 자리 · 크기를 가로 단위로)
    const d = M.dayOf(ctx.pages, p.id), m = d.getUTCMonth() + 1, dd = d.getUTCDate(), wd = M.wday(d), col = wd === 0 ? RED : wd === 6 ? BLUE : '#473d36';
    if (p.kind === 'daily') { const s = `${m}.${dd}`; h += tx(s, 70, 30, 84, '#473d36') + tx(M.WD[wd] + '요일', 70 + s.length * 40 + 30, 78, 30, col); }
    else h += tx(`${m}월 ${dd}일`, 70, 40, 56, '#473d36') + tx(M.WD[wd] + '요일', 330, 70, 26, col);
  }
  ss.forEach((s, i) => {
    const t = i < lines.length ? lines[i] : '', done = marks.has(i);
    if (t) h += `<div class="t slot ell" style="left:${u(s.x0)};top:${u(s.y - s.size * 1.15)};width:${u(s.x1 - s.x0)};font-size:${u(s.size)};font-family:${esc(font)};color:${INK};${done && p.kind === 'todo' ? 'opacity:.45;text-decoration:line-through' : ''}">${esc(t)}</div>`;
    if (s.check && done) h += `<svg class="b" viewBox="0 0 10 10" style="left:${u(s.check.x)};top:${u(s.check.y)};width:${u(s.check.w)};height:${u(s.check.h)}"><path d="M1.8 5.2 4.2 7.6 8.6 2.2" fill="none" stroke="#1f696e" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  });
  if (p.kind === 'habit') for (const mk of marks) {
    const r = Math.floor(mk / 100), d = mk % 100;
    if (r < 9 && d >= 1 && d <= 31) { const c = habitDot(r, d); h += bx(c.x - 12, c.y - 12, 24, 24, `border-radius:50%;background:${M.HABIT_COLORS[r % 9]};opacity:.85`); }
  }
  if (p.score != null) {
    const dots = scoreDots(p.kind);
    if (p.kind === 'reading') for (let j = 0; j < Math.min(p.score, 5); j++) h += tc('\u2605', dots[j].x, dots[j].y, 34, '#f5c759', 'font-family:sans-serif');
    else if (p.score >= 0 && p.score < dots.length) h += bx(dots[p.score].x - 20, dots[p.score].y - 20, 40, 40, `border:${u(2.5)} solid #d65c54;border-radius:50%`);
  }
  return h;
}
