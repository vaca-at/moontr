// DAKKU 웹 — 속지 한 장 그리기 (앱 PageCanvas · MonthPage · WeekPage · SlotLayer 를 옮김)
// 자리는 앱과 같은 1000 × 1414 단위예요. 종이 폭의 1/100 = 1cqw 라서 v 단위는 v/10 cqw 로 적어요.
import * as M from './model.js';

const u = v => (v / 10).toFixed(3) + 'cqw';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const INK = '#4a3b36', SUB = '#857569', RED = '#d65c54', BLUE = '#5485c4', LINE = '#ded6c7', FAINT = '#ebe6d9', WATER = '#8ED8EC';
const UNZF = "'OngleipUnz', sans-serif";
/** 왼쪽 위를 (x, y) 에 두는 글 */
const tx = (t, x, y, size, color = INK, extra = '') => `<div class="t" style="left:${u(x)};top:${u(y)};font-size:${u(size)};color:${color};${extra}">${esc(t)}</div>`;
/** 가운데를 (x, y) 에 두는 글 */
const tc = (t, x, y, size, color = INK, extra = '') => `<div class="t c" style="left:${u(x)};top:${u(y)};font-size:${u(size)};color:${color};${extra}">${esc(t)}</div>`;
const box = (x, y, w, h, css) => `<div class="b" style="left:${u(x)};top:${u(y)};width:${u(w)};height:${u(h)};${css}"></div>`;
const hline = (x0, x1, y, w, c) => box(x0, y - w / 2, x1 - x0, w, `background:${c}`);
const vline = (x, y0, y1, w, c) => box(x - w / 2, y0, w, y1 - y0, `background:${c}`);
const dayCol = (wd, hol) => wd === 0 || hol ? RED : wd === 6 ? BLUE : INK;

/** 쪽 하나의 바탕(종이 · 틀 · 칸 글 · 날짜). 스티커 · 글은 app.js 가 위에 얹어요 */
export function pageBase(p, ctx) {
  const { pages, meta } = ctx;
  let h = '';
  if (p.kind === 'monthly') {
    const [y, m] = M.monthOf(pages, meta, p.id);
    h += monthPage(y, m, meta, p.shape);
  } else if (p.kind === 'weekly') {
    h += `<img class="pg" src="${M.img('pg_weekly')}" alt="">` + weekPage(M.weekOf(pages, meta, p.id), meta);
  } else if (p.kind.startsWith('weekly')) {
    h += `<img class="pg" src="${M.img('pg_' + p.kind)}" alt="">` + weekDates(p.kind, M.weekOf(pages, meta, p.id));
  } else {
    h += `<img class="pg" src="${M.img('pg_' + p.kind)}" alt="" onerror="this.remove()">`;
  }
  h += slotLayer(p, ctx);
  if (M.isMap(p.kind)) h += mapLayer(p, ctx);
  return h;
}

// ── 여행 지도: 칠한 곳 · 제목 · 목록 (Maps.swift MapLayer)
function mapLayer(p, ctx) {
  const us = M.mapUnits(p.kind), ps = p.places || [], font = M.fontCss((ctx.meta.favFonts || [])[0] || M.UNZ);
  let h = '', poly = '';
  for (const q of ps) {
    if (q.unit >= 0) for (const k of M.mapSame(p.kind, q.unit)) poly += `<polygon points="${us[k].r.map(a => a[0] * 1000 + ',' + a[1] * 1414).join(' ')}" fill="${esc(q.color)}" fill-opacity=".75"/>`;
    else poly += `<circle cx="${q.x * 1000}" cy="${q.y * 1414}" r="9" fill="${esc(q.color)}" stroke="#fff" stroke-width="1.5"/>`;
  }
  if (poly) h += `<svg class="b" viewBox="0 0 1000 1414" preserveAspectRatio="none" style="inset:0;width:100%;height:100%">${poly}</svg>`;
  const l = M.mapLabelAt(p.kind);
  if (l) h += tx(p.label ?? M.MAP_TITLES[0], l.x, l.y - 14, 22, '#968779', `font-family:${UNZF}`);
  const rows = M.mapListRows(p.kind);
  ps.slice(0, rows.length).forEach((q, i) => {
    const r = rows[i], name = q.name || (q.unit >= 0 && us[q.unit] ? us[q.unit].n : '');
    if (r[0].x >= 0) h += box(r[0].x, r[0].y, 22, 22, `border-radius:${u(5)};background:${esc(q.color)}`);
    const dot = r[0].x < 0 ? `<span style="display:inline-block;width:${u(14)};height:${u(14)};border-radius:50%;background:${esc(q.color)};margin-right:${u(6)}"></span>` : '';
    h += `<div class="t ell" style="left:${u(r[1])};top:${u(r[3] - 15 - 16)};width:${u(r[2] - r[1])};font-size:${u(26)};font-family:${esc(font)}">${dot}${esc(name)}</div>`;
  });
  return h;
}

// ── 월간 달력
function monthPage(y, m, meta, shape) {
  const notes = meta.days || {}, events = M.singleByDay(meta.events), spans = (meta.events || []).filter(M.isSpan);
  const mon = !!meta.monStart, blank = !!meta.monBlank;
  let h = '';
  if (shape === 'cover') {
    h += tx(String(m), 60, 10, 300) + tx(`${y}년 ${m}월`, 74, 330, 30, SUB) + miniCal(y, m, mon, 550, 80, 380, 34, false);
    h += box(70, 410, 860, 700, `border:${u(2)} dashed ${LINE};border-radius:${u(22)}`);
    for (const yy of [1180, 1226, 1272, 1318]) h += hline(70, 930, yy, 1.4, FAINT);
  } else {
    h += tc(String(m), 70 + (m >= 10 ? 60 : 32), 110, 120) + tc(`${y}년`, m >= 10 ? 240 : 185, 128, 30, SUB);
    if (shape === 'list') h += monthList(y, m, notes, events, blank);
    else h += monthGridHtml(y, m, notes, events, spans, shape, mon, blank);
    if (shape === 'side') {
      const pm = m === 1 ? [y - 1, 12] : [y, m - 1], nm = m === 12 ? [y + 1, 1] : [y, m + 1];
      h += miniCal(pm[0], pm[1], mon, 70, 200, 200, 24, true) + miniCal(nm[0], nm[1], mon, 70, 410, 200, 24, true);
      h += tx('할 일', 70, 636, 22, SUB) + checks(70, 270, 690, 4, 50) + tx('메모', 70, 916, 22, SUB);
      for (let yy = 984; yy <= 1324; yy += 44) h += hline(70, 270, yy, 1.4, FAINT);
    }
    if (shape === 'goal') {
      h += box(70, 870, 860, 200, `border:${u(1.6)} solid ${LINE};border-radius:${u(16)}`) + tx('이달 목표', 94, 886, 22, SUB) + checks(94, 906, 932, 3, 44);
      h += box(70, 1090, 860, 234, `border:${u(1.6)} solid ${LINE};border-radius:${u(16)}`) + tx('한 달 돌아보기', 94, 1106, 22, SUB);
      for (const yy of [1188, 1232, 1276]) h += hline(94, 906, yy, 1.4, FAINT);
    }
  }
  h += `<div class="t c brand" style="left:${u(500)};top:${u(1374)};font-size:${u(13)}"><span style="color:${WATER}">&#9829;</span> DAKKU</div>`;
  return h;
}
function checks(x, x1, y0, n, step) {
  let h = '';
  for (let j = 0; j < n; j++) { h += box(x, y0 + step * j, 22, 22, `border:${u(1.6)} solid #b5a899;border-radius:${u(5)}`); h += hline(x + 32, x1, y0 + 24 + step * j, 1.4, FAINT); }
  return h;
}
function monthGridHtml(y, m, notes, events, spans, shape, mon, blank) {
  const g = M.monthGrid(y, m, mon, shape), bs = M.bands(g, spans), laneH = 27, small = !!shape;
  let h = '';
  for (let i = 0; i < 7; i++) h += tc(M.WD[g.wd(i)], g.l + g.cw * (i + 0.5), g.top - 26, 26, dayCol(g.wd(i), false));
  for (let i = 0; i <= g.rows; i++) h += hline(g.l, g.r, g.top + g.ch * i, 1.4, LINE);
  for (let i = 1; i < 7; i++) h += vline(g.l + g.cw * i, g.top, g.top + g.ch * g.rows, 1.2, FAINT);
  h += box(g.l, g.top, g.r - g.l, 2, `background:${INK}`);
  const tk = M.todayKey();
  for (let d = 1; d <= g.days; d++) {
    const c = g.cell(d), wd = g.wd((g.first + d - 1) % 7), k = g.key(d), hol = M.HOLIDAYS[k];
    let inner = '';
    if (!blank) {
      const today = k === tk;
      inner += `<div class="row"><span style="font-size:${u(small ? 26 : 32)};color:${dayCol(wd, hol)};${today ? `background:rgba(142,216,236,.6);border-radius:99px;padding:0 ${u(6)}` : ''}">${d}</span>`;
      if (hol && !small) inner += `<span class="ell" style="font-size:${u(15)};color:${RED};max-width:${u(c.w - 60)};margin-left:${u(4)}">${esc(hol)}</span>`;
      inner += '</div>';
    } else inner += `<div style="height:${u(30)}"></div>`;
    inner += `<div style="height:${u(M.lanesIn(bs, Math.floor((g.first + d - 1) / 7)) * laneH)}"></div>`;
    for (const t of (events[k] || []).slice(0, 2)) inner += `<div class="ev ell" style="font-size:${u(small ? 17 : 21)};max-width:${u(c.w - 16)};padding:${u(1)} ${u(5)};border-radius:${u(5)};margin-top:${u(2)}">${esc(t)}</div>`;
    const n = notes[k];
    if (n) inner += `<div class="note" style="white-space:pre-line;font-size:${u(16)};width:${u(c.w - 14)};-webkit-line-clamp:${Math.max(1, Math.floor((c.h - 50) / 20))};margin-top:${u(2)}">${esc(n.trim())}</div>`;   // 한 일마다 한 줄 (앱처럼 줄 바꿈 그대로, 2026-12-23 문쌤)
    h += `<div class="cell" style="left:${u(c.x + 10)};top:${u(c.y + 8)};width:${u(c.w - 10)};height:${u(c.h - 8)}">${inner}</div>`;
  }
  for (const b of bs) {
    const col = b.ev.tape != null ? M.TAPE_INKS[b.ev.tape % M.TAPE_INKS.length] : WATER;
    h += `<div class="tape ell" style="left:${u(g.l + g.cw * b.c0 + 3)};top:${u(g.top + g.ch * b.row + 50 + laneH * b.lane)};width:${u(g.cw * (b.c1 - b.c0 + 1) - 6)};height:${u(laneH - 4)};font-size:${u(18)};background:${col}9e;transform:rotate(${b.lane === 0 ? -0.6 : 0.5}deg);padding-left:${u(10)}">${esc(b.ev.title)}</div>`;
  }
  return h;
}
function monthList(y, m, notes, events, blank) {
  const g = M.monthGrid(y, m), top = 210, rh = (1324 - top) / 16;
  let h = box(70, top, 860, 2, `background:${INK}`);
  for (let d = 1; d <= g.days; d++) {
    const col = d > 16 ? 1 : 0, row = d > 16 ? d - 17 : d - 1, x0 = col ? 515 : 70, x1 = col ? 930 : 485, yy = top + rh * row;
    const k = g.key(d), wd = (g.first + d - 1) % 7, hol = M.HOLIDAYS[k];
    const t = (events[k] || []).concat([(notes[k] || '').replace(/\n/g, ' · ')]).filter(Boolean).join(' · ');
    h += hline(x0, x1, yy + rh, 1.3, LINE);
    if (!blank) {
      h += `<div class="t" style="left:${u(x0)};top:${u(yy + rh - 40)};width:${u(40)};text-align:right;font-size:${u(28)};color:${dayCol(wd, hol)}">${d}</div>`;
      h += tx(M.WD[wd], x0 + 50, yy + rh - 33, 19, dayCol(wd, hol), wd === 0 || wd === 6 || hol ? '' : 'opacity:.55');
    }
    if (t) h += `<div class="t ell" style="left:${u(x0 + 86)};top:${u(yy + rh - 33)};width:${u(x1 - x0 - 90)};font-size:${u(18)}">${esc(t)}</div>`;
  }
  return h;
}
/** 작은 달력 (왼쪽 위 = x, y) */
function miniCal(y, m, mon, x, yTop, w, big, title) {
  const g = M.monthGrid(y, m, mon), cw = w / 7, y0 = title ? big + 14 : 0;
  let h = title ? tx(`${m}월`, x, yTop, big) : '';
  for (let i = 0; i < 7; i++) { const wd = g.wd(i); h += `<div class="t" style="left:${u(x + cw * i)};top:${u(yTop + y0)};width:${u(cw)};text-align:center;font-size:${u(big * 0.52)};color:${wd === 0 ? RED : wd === 6 ? BLUE : SUB}">${M.WD[wd]}</div>`; }
  for (let d = 1; d <= g.days; d++) {
    const c = g.first + d - 1, wd = g.wd(c % 7), hol = !!M.HOLIDAYS[g.key(d)];
    h += `<div class="t" style="left:${u(x + cw * (c % 7))};top:${u(yTop + y0 + big * 0.95 * (Math.floor(c / 7) + 1))};width:${u(cw)};text-align:center;font-size:${u(big * 0.62)};color:${wd === 0 || hol ? RED : wd === 6 ? BLUE : INK}">${d}</div>`;
  }
  return h;
}

// ── 주간
function weekHead(mon) {
  const end = M.addDays(mon, 6), m0 = mon.getUTCMonth() + 1, m1 = end.getUTCMonth() + 1;
  return `${m0}월 ${mon.getUTCDate()}일 ~ ` + (m0 === m1 ? '' : `${m1}월 `) + `${end.getUTCDate()}일`;
}
function weekPage(mon, meta) {
  const notes = meta.days || {}, events = M.eventsByDay(meta.events), TOP = 150, RH = (1414 - 150 - 70) / 7, SPLIT = 620;
  const [wy, wn] = M.weekNo(mon);
  let h = tx(weekHead(mon), 70, 52, 54) + `<div class="t" style="left:${u(70)};top:${u(78)};width:${u(860)};text-align:right;font-size:${u(26)};color:${SUB}">${wy}년 ${wn}번째 주</div>`;
  for (let i = 0; i < 7; i++) {
    const d = M.addDays(mon, i), yy = TOP + RH * i, k = M.key(d), hol = M.HOLIDAYS[k];
    const col = i === 6 || hol ? RED : i === 5 ? BLUE : INK;
    if (hol) h += tx(hol, 74, yy + 62, 20, RED);
    h += tx(String(d.getUTCDate()), 74, yy + 8, 42, col) + tx('월화수목금토일'[i], 132, yy + 20, 24, SUB);
    const ev = events[k] || [], n = (notes[k] || '').replace(/\n/g, ' · ');
    if (ev.length || n) {
      h += `<div class="t row" style="left:${u(182)};top:${u(yy + 8)};width:${u(SPLIT - 200)};gap:${u(8)}">`
        + (ev.length ? `<span class="ev ell" style="font-size:${u(23)};padding:${u(2)} ${u(8)};border-radius:${u(6)};flex:none;max-width:100%">${esc(ev.join(' · '))}</span>` : '')
        + (n ? `<span class="ell" style="font-size:${u(20)};color:${SUB}">${esc(n)}</span>` : '') + '</div>';
    }
  }
  return h;
}
function weekDates(kind, mon) {
  const big = kind === 'weekly_split' || kind === 'weekly_todo', y = mon.getUTCFullYear(), m0 = mon.getUTCMonth() + 1;
  let h = tx(weekHead(mon), 70, big ? 52 : 46, big ? 54 : 46);
  if (kind === 'weekly_split') h += miniCal(y, m0, true, 730, 40, 200, 18, true);
  else if (kind === 'weekly_todo') h += miniCal(y, m0, true, 70, 716, 220, 24, true) + miniCal(m0 === 12 ? y + 1 : y, m0 % 12 + 1, true, 70, 926, 220, 24, true);
  for (let i = 0; i < 7; i++) {
    const d = M.addDays(mon, i), n = String(d.getUTCDate()), col = i === 6 || M.HOLIDAYS[M.key(d)] ? RED : i === 5 ? BLUE : INK;
    if (kind === 'weekly_split') h += tx(n, 74, 200 + (1414 - 80 - 200) / 7 * i + 4, 34, col);
    else if (kind === 'weekly_todo') h += tx(n, 336, 150 + (1414 - 80 - 150) / 7 * i + 4, 32, col);
    else if (kind === 'weekly_story') {
      const w = (1000 - 140 - 26) / 2, hh = (1414 - 80 - 160 - 66) / 4, x = 70 + (i % 2) * (w + 26), yy = 160 + Math.floor(i / 2) * (hh + 22);
      h += `<div class="t" style="left:${u(x + 18)};top:${u(yy + 10)};width:${u(w - 36)};text-align:right;font-size:${u(26)};color:${col}">${n}</div>`;
    } else if (kind === 'weekly_planner') { const left = 126, cw = (1000 - 70 - left) / 7; h += tc(n, left + cw * (i + 0.5), 178, 22, col); }
  }
  return h;
}

// ── 칸 글 · 체크 · 하루 날짜 · 습관 · 점수
function slotLayer(p, ctx) {
  let h = '';
  const font = M.fontCss((ctx.meta.favFonts || [])[0] || M.UNZ);
  if (M.isDaily(p.kind)) {
    const d = M.dayOf(ctx.pages, p.id), m = d.getUTCMonth() + 1, dd = d.getUTCDate(), wd = M.wday(d);
    const col = wd === 0 ? RED : wd === 6 ? BLUE : '#473d36';
    if (p.kind === 'daily') { const s = `${m}.${dd}`; h += tx(s, 70, 44, 84, '#473d36') + tx(M.WD[wd] + '요일', 70 + s.length * 40 + 30, 88, 30, col); }
    else h += tx(`${m}월 ${dd}일`, 70, 52, 56, '#473d36') + tx(M.WD[wd] + '요일', 330, 80, 26, col);
  }
  const lines = p.lines || [], marks = new Set(p.marks || []);
  const ss = M.slotsOf(p.kind);
  if (ss) ss.forEach((s, i) => {
    const t = i < lines.length ? lines[i] : '', done = marks.has(i);
    if (t) {
      const dim = done && p.kind === 'todo';
      h += `<div class="t slot ell" style="left:${u(s.x0)};top:${u(s.y - s.size * 1.15)};width:${u(s.x1 - s.x0)};font-size:${u(s.size)};font-family:${esc(font)};color:${INK};${dim ? 'opacity:.45;text-decoration:line-through' : ''}">${esc(t)}</div>`;
    }
    if (s.check && done) h += `<svg class="b" viewBox="0 0 10 10" style="left:${u(s.check.x)};top:${u(s.check.y)};width:${u(s.check.w)};height:${u(s.check.h)}"><path d="M1.8 5.2 4.2 7.6 8.6 2.2" fill="none" stroke="#1f696e" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  });
  if (p.kind === 'habit') {
    lines.slice(0, 9).forEach((n, r) => { if (n) h += `<div class="t ell" style="left:${u(70)};top:${u(M.habitY(r, 1) + 10 - 13 - 14)};width:${u(222)};font-size:${u(22)};font-family:${esc(font)}">${esc(n)}</div>`; });
    for (const mk of marks) {
      const r = Math.floor(mk / 100), d = mk % 100;
      if (r < 9 && d >= 1 && d <= 31) { const c = M.habitDot(r, d); h += box(c.x - 12, c.y - 12, 24, 24, `border-radius:50%;background:${M.HABIT_COLORS[r % 9]};opacity:.85`); }
    }
  }
  if (p.score != null) {
    const dots = M.scoreDots(p.kind);
    if (p.kind === 'reading') for (let j = 0; j < Math.min(p.score, 5); j++) h += tc('\u2605', dots[j].x, dots[j].y, 34, '#f5c759', 'font-family:sans-serif');
    else if (p.score >= 0 && p.score < dots.length) h += box(dots[p.score].x - 20, dots[p.score].y - 20, 40, 40, `border:${u(2.5)} solid #d65c54;border-radius:50%`);
  }
  return h;
}

// ── 스티커 · 글 · 사진 하나 (안쪽 모양만, 자리는 app.js)
export function itemInner(it, photoUrl) {
  if (it.kind === 'sticker') {
    const w = (26 * it.scale).toFixed(3);
    // 내가 만든 스티커(my_…)는 서버 photos/mine-… 그림 (photoUrl 로 받아요). 받기 전 · 못 받으면 빈 자리만
    if (String(it.asset || '').startsWith('my_')) return photoUrl ? `<img src="${photoUrl}" alt="" draggable="false" style="width:${w}cqw">` : `<div class="nomine" style="width:${w}cqw;height:${w}cqw"></div>`;
    return `<img src="${M.img(it.asset)}" alt="" draggable="false" style="width:${w}cqw">`;
  }
  if (it.kind === 'photo') {
    const w = 40 * it.scale, fr = it.frame || 0;
    const pic = photoUrl ? `<img src="${photoUrl}" alt="" draggable="false" style="width:${w.toFixed(3)}cqw;display:block">` : `<div class="nophoto" style="width:${w.toFixed(3)}cqw;height:${w.toFixed(3)}cqw">사진</div>`;
    const pad = { 1: `padding:${(w * .04).toFixed(3)}cqw;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.15)`, 2: `padding:${(w * .06).toFixed(3)}cqw ${(w * .06).toFixed(3)}cqw ${(w * .22).toFixed(3)}cqw;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.15)`, 4: `border-radius:${(w * .08).toFixed(3)}cqw;overflow:hidden` }[fr] || '';
    const tape = fr === 3 ? `<img src="${M.img('st_tape_dots_sky')}" alt="" style="position:absolute;left:50%;top:${(-w * .06).toFixed(3)}cqw;width:${(w * .5).toFixed(3)}cqw;transform:translate(-50%,-30%) rotate(-4deg)">` : '';
    return `<div style="position:relative;${pad}">${pic}${tape}</div>`;
  }
  return styledText(it);
}
export function styledText(it, editing = false) {
  const fs = 5.5 * it.scale, s = it.style || 0, v = Math.max(0, it.styleVar || 0), c = it.color || INK;
  const pad = fs * 0.35, f = v => v.toFixed(3) + 'cqw';
  const bold = it.bold ? (() => { const d = Math.max(0.6, fs / 28 * 4) / 4; return `text-shadow:${[0, 60, 120, 180, 240, 300].map(a => `${f(Math.cos(a * Math.PI / 180) * d * 0.25)} ${f(Math.sin(a * Math.PI / 180) * d * 0.25)} 0 ${c}`).join(',')};`; })() : '';
  let css = `font-family:${M.fontCss(it.font)};font-size:${f(fs)};color:${c};${bold}`;
  const body = editing ? '' : esc(it.text || ' ');
  switch (s) {
    case 1: css += `text-shadow:${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => `${f(Math.cos(a * Math.PI / 180) * fs * .11)} ${f(Math.sin(a * Math.PI / 180) * fs * .11)} 0 #fff`).join(',')};filter:drop-shadow(0 ${f(fs * .04)} ${f(fs * .06)} rgba(0,0,0,.22))`; break;
    case 2: css += `background:#fff;padding:${f(pad * .5)} ${f(pad)};border-radius:${f(fs * .2)};box-shadow:0 ${f(fs * .03)} ${f(fs * .06)} rgba(0,0,0,.15)`; break;
    case 3: css += `color:#fff;background:${v === 0 ? c : M.LABEL_COLORS[v % 8]};padding:${f(pad * .5)} ${f(pad)};border-radius:999px`; break;
    case 4: css += `background:${M.TAPE_COLORS[v % 6]}eb;padding:${f(pad * .45)} ${f(pad * 1.4)};transform:rotate(-1.5deg);clip-path:polygon(0 0,100% 0,97% 25%,100% 50%,97% 75%,100% 100%,0 100%,3% 75%,0 50%,3% 25%)`; break;
    case 5: css += `padding:0 ${f(pad * .3)};background:linear-gradient(transparent 52%, ${M.MARK_COLORS[v % 6]}a6 52%, ${M.MARK_COLORS[v % 6]}a6 92%, transparent 92%)`; break;
    case 6: css += `background:#fff;border:${f(Math.max(.1, fs * .05))} solid ${c}cc;border-radius:${f(fs * .9)};padding:${f(pad * .7)} ${f(pad * 1.2)};margin-bottom:${f(fs * .35)}`; break;
    case 7: {
      const k = v % 6, w = f(Math.max(.15, fs * .06)), r = f(fs * .18);
      const st = ['solid', 'dashed', 'dotted', 'double', 'dashed', 'solid'][k];
      css += `padding:${f(pad * .6)} ${f(pad * 1.1)};border:${k === 3 || k === 4 ? f(fs * .16) + ' double' : w + ' ' + st} ${c};border-radius:${k === 5 ? '999px' : k === 0 ? '0' : r};margin:${f(fs * .08)}`;
      break;
    }
  }
  return `<div class="txt" style="${css}">${body}</div>`;
}

// ── 표지 (CoverArt)
export function coverBase(meta) {
  const cv = meta.cover || {}, col = cv.color || 0, dark = col >= 7, ink = dark ? 'rgba(255,255,255,.92)' : INK, line = dark ? 'rgba(255,255,255,.35)' : 'rgba(74,59,54,.22)';
  const font = M.fontCss(cv.font || M.UNZ), label = cv.label || 0, fr = cv.frame || 0, tcol = label === 1 ? INK : ink;
  const title = meta.title || '나의 다이어리', sub = meta.subtitle || '';
  let h = `<div class="b" style="inset:0;background:${M.COVER_COLORS[col % M.COVER_COLORS.length]}"></div>` + patternLayer(cv.pattern || 0, dark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.06)');
  h += `<div class="b" style="left:7.5%;top:0;bottom:0;width:1.2px;background:${line}"></div><div class="b" style="left:9%;top:0;bottom:0;width:.8px;background:${line};opacity:.6"></div>`;
  let lab = '';
  if (label === 1) lab = `<div style="position:absolute;width:66cqw;height:36cqw;background:rgba(255,255,255,.95);border:1px solid rgba(74,59,54,.15);border-radius:2cqw"></div>`;
  else if (label === 2) lab = `<img src="${M.img('st_tape_plain_mint')}" alt="" style="position:absolute;width:78cqw;transform:rotate(-2deg)">`;
  const q = s => fr === 3 ? `<span style="font-size:14cqw;opacity:.6;position:relative;top:-3cqw">${s}</span>` : '';
  const ln = fr === 2 ? `<div style="width:46cqw;height:1.3px;background:${tcol};opacity:.7;margin:2cqw auto"></div>` : '';
  h += `<div class="cover-t" style="font-family:${font};color:${tcol}">${lab}<div style="position:relative;width:70cqw;text-align:center;${fr === 1 ? `border:1.3px solid ${tcol};padding:5cqw 4cqw;box-sizing:border-box` : ''}">${ln}<div style="font-size:10.5cqw;line-height:1.15">${q('\u201C')}${esc(title)}${q('\u201D')}</div><div style="font-size:5.5cqw;opacity:.7;margin-top:2cqw">${esc(sub)}</div>${ln}</div></div>`;
  h += `<div class="t c brand" style="left:54%;top:93%;font-size:3cqw;letter-spacing:.2em;color:${ink};opacity:.35;font-family:-apple-system,sans-serif;font-weight:600">DAKKU</div>`;
  return h;
}

/** 무늬 (Pattern 1 체크 · 2 도트 · 3 줄무늬 · 4 모눈 · 10~15 상점 무늬) — SVG 바탕 */
export function patternLayer(kind, color, tile) {
  const url = patternUrl(kind, color, tile);
  return url ? `<div class="b" style="inset:0;background-image:${url};background-size:${patternSize(kind, '100%', tile)}"></div>` : '';
}
/** 무늬 한 칸 크기 (앱: 폭/14 마다, 상점 무늬는 tile) — W 는 '100%' 또는 숫자(px) */
export function patternSize(kind, W, tile) {
  if (kind >= 10) { const t = tile || (typeof W === 'number' ? W / 9 : null); return t ? (kind === 13 ? `${t}px ${t * 0.62}px` : `${t * 2.4}px ${t * 1.8}px`) : (kind === 13 ? '11.1% auto' : '26.7% auto'); }
  const k = { 1: 1, 2: 1, 3: 0.9, 4: 1 / 1.5 }[kind] || 1;
  return typeof W === 'number' ? `${W / 14 * k}px auto` : `${100 / 14 * k}% auto`;
}
export function patternUrl(kind, color, tile) {
  if (!kind) return '';
  let svg;
  if (kind === 1) svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="10" height="20" fill="${color}"/><rect width="20" height="10" fill="${color}"/></svg>`;
  else if (kind === 2) svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="34.4"><circle cx="10" cy="10" r="3.2" fill="${color}"/><circle cx="20" cy="27.2" r="3.2" fill="${color}"/><circle cx="0" cy="27.2" r="3.2" fill="${color}"/></svg>`;
  else if (kind === 3) svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="9" height="20" fill="${color}"/></svg>`;
  else if (kind === 4) svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="1" height="20" fill="${color}"/><rect width="20" height="1" fill="${color}"/></svg>`;
  else if (kind >= 10 && kind <= 15) {
    const t = 100, r = t * 0.21, mot = (x, y, deg) => `<g transform="translate(${x} ${y}) rotate(${deg})">${motif(kind, color, r)}</g>`;
    if (kind === 13) svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t * 0.62}"><path d="M0 ${t * .31} q${t / 8} ${-t * .28} ${t / 4} 0 t${t / 4} 0 t${t / 4} 0 t${t / 4} 0" fill="none" stroke="${color}" stroke-width="${t * .045}" stroke-linecap="round"/></svg>`;
    else svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${t * 2.4}" height="${t * 1.8}">${mot(t / 2, t / 2, -30)}${mot(t * 1.7, t / 2, 17)}${mot(t * 1.1, t * 1.4, 4)}${mot(t * 2.3, t * 1.4, -13)}${mot(-t * .1, t * 1.4, 21)}</svg>`;
  } else return '';
  return `url('data:image/svg+xml;utf8,${encodeURIComponent(svg)}')`;
}
function motif(kind, col, r) {
  if (kind === 10) return [0, 72, 144, 216, 288].map(a => `<ellipse transform="rotate(${a})" cx="0" cy="${-r * .6}" rx="${r * .34}" ry="${r * .4}" fill="${col}"/>`).join('');
  if (kind === 11) { const pts = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * .48 : r; pts.push((Math.cos(a) * k).toFixed(2) + ',' + (Math.sin(a) * k).toFixed(2)); } return `<polygon points="${pts.join(' ')}" fill="${col}"/>`; }
  if (kind === 12) {
    let d = '';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, cx = Math.cos(a), cy = Math.sin(a);
      d += `M0 0L${cx * r} ${cy * r}`;
      for (const s of [-1, 1]) d += `M${cx * r * .55} ${cy * r * .55}l${Math.cos(a + s * .8) * r * .32} ${Math.sin(a + s * .8) * r * .32}`;
    }
    return `<path d="${d}" stroke="${col}" stroke-width="${r * .16}" stroke-linecap="round" fill="none"/>`;
  }
  if (kind === 14) return [-38, 38].map(a => `<path transform="rotate(${a})" d="M0 ${r * .5}Q${r * .75} ${-r * .25} 0 ${-r}Q${-r * .75} ${-r * .25} 0 ${r * .5}Z" fill="${col}"/>`).join('');
  if (kind === 15) return `<path d="M0 ${r * .85}C${-r * 1.5} ${-r * .1} ${-r * .6} ${-r * 1.2} 0 ${-r * .4}C${r * .6} ${-r * 1.2} ${r * 1.5} ${-r * .1} 0 ${r * .85}Z" fill="${col}"/>`;
  return '';
}
