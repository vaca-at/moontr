// DAKKU 웹 — 앱의 창들: 속지 넣기 · 쪽 메뉴 · 종이 · 목차 · 타이핑 칸 · 그날 · 달 바꾸기 · 지도 · 일정 · 사진 · 설정 · 상점 · 책장 · 내보내기
// 쪽은 app.js 의 changed() 로 (j · t 만), 다이어리 설정은 metaEdit(고칠 일) 로 (방금 서버 것에 같은 일만 · 지갑 그대로), 순서는 orderEdit() 로 써요.
import * as M from './model.js';
import { pageBase, coverBase, patternUrl, patternSize, esc } from './render.js';
import * as Sync from './sync.js';
import * as P from './plan.js';
import {
  S, toast, changed, renderAll, rerender, addText, openDrawer, metaEdit, orderEdit, rerenderCal, pageById,
  flushNow, useCloud, openDash, SVG, photoSrc, LOCAL_PHOTO, targetPage, status, metaIdle, picsReady, hasInk, COVER0,
} from './app.js';

const $ = s => document.querySelector(s);

// ── 창 하나
const stack = [];
// 넓은 화면의 메뉴: 왼쪽 세로 메뉴 + 오른쪽 넓은 칸 (2026-12-23 문쌤). 메뉴가 다음 창을 오른쪽 칸에 열게 정해요
let paneNext = null;
function paneSheet(host, title, { foot = false, onClose } = {}) {
  host.__cur?.close(true);
  host.innerHTML = `<div class="sh-h"><b>${esc(title)}</b><button type="button" data-x hidden></button></div><div class="sh-b"></div>${foot ? '<div class="sh-f"></div>' : ''}`;
  const api = { el: host, body: host.querySelector('.sh-b'), foot: host.querySelector('.sh-f'), title: t => { host.querySelector('.sh-h b').textContent = t; }, close, pane: true };
  host.querySelector('[data-x]').addEventListener('click', e => e.stopPropagation());     // 숨은 '닫기'가 메뉴 창까지 닫지 않게
  let closed = false;
  // switching = 왼쪽에서 다른 것을 골라 바뀌는 것. 아니면(쪽으로 가기 · 다른 창 열기 …) 메뉴까지 닫아요
  async function close(switching = false) {
    if (closed) return; closed = true;
    host.querySelector('[data-x]')?.click();          // 창마다 '닫기'에 걸어 둔 마무리(저장 미루기 등)
    if (host.__cur === api) host.__cur = null;
    try { await onClose?.(); } catch (e) { console.error(e); }
    if (!switching) host.__menu?.close();
  }
  host.__cur = api;
  return api;
}
export function sheet(title, { wide = false, foot = false, onClose, done = '다 됐어요' } = {}) {
  if (paneNext) { const h = paneNext; paneNext = null; return paneSheet(h, title, { foot, onClose }); }
  const back = document.createElement('div'); back.className = 'shb';
  back.innerHTML = `<div class="sh ${wide ? 'wide' : ''}" role="dialog" aria-label="${esc(title)}"><div class="grab" aria-hidden="true"></div><div class="sh-h"><b>${esc(title)}</b><button class="sbtn" type="button" data-x>${esc(done)}</button></div><div class="sh-b"></div>${foot ? '<div class="sh-f"></div>' : ''}</div>`;
  document.body.appendChild(back);
  const api = { el: back, body: back.querySelector('.sh-b'), foot: back.querySelector('.sh-f'), title: t => { back.querySelector('.sh-h b').textContent = t; }, close };
  async function close() {
    if (!back.isConnected) return;
    back.remove(); const k = stack.indexOf(api); if (k >= 0) stack.splice(k, 1);
    try { await onClose?.(); } catch (e) { console.error(e); }
  }
  back.addEventListener('click', e => { if (e.target === back || e.target.closest('[data-x]')) close(); });
  // 아래로 끌어 내리면 닫혀요 (2026-12-22 문쌤): 손잡이 · 제목 줄, 또는 맨 위까지 올린 내용에서 아래로
  { const sh = back.querySelector('.sh'), bd = back.querySelector('.sh-b'); let y0 = null, dy = 0;
    sh.addEventListener('touchstart', e => { const t = e.target; if (t.closest('input, textarea, select, button, [contenteditable]') && !t.closest('.sh-h')) { y0 = null; return; }
      if (t.closest('.sh-h, .grab') || bd.scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; } else y0 = null; }, { passive: true });
    sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0;
      if (dy > 0 && (bd.scrollTop <= 0 || e.target.closest('.sh-h, .grab'))) { sh.style.transform = `translateY(${dy}px)`; if (e.cancelable) e.preventDefault(); } else { dy = 0; sh.style.transform = ''; } }, { passive: false });
    sh.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sh.style.transition = 'transform .2s ease';
      if (dy > 90) { sh.style.transform = 'translateY(110%)'; document.activeElement?.blur?.(); setTimeout(close, 180); } else sh.style.transform = ''; dy = 0; }); }
  stack.push(api);
  return api;
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !stack.length) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { document.activeElement.blur(); return; }
  stack[stack.length - 1].close();
});
const closeAll = () => [...stack].forEach(s => s.close());

const CK = on => on ? '<svg viewBox="0 0 20 20"><rect x="1" y="1" width="18" height="18" rx="4" fill="#1E686E"/><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  : '<svg viewBox="0 0 20 20"><rect x="2" y="2" width="16" height="16" rx="3" fill="none" stroke="#857569" stroke-width="1.6"/></svg>';
const STAR = on => `<svg viewBox="0 0 24 24" style="width:20px;height:20px"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="${on ? '#f0a040' : 'none'}" stroke="${on ? '#f0a040' : '#b5a99d'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const ICON = {
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="5" height="14" rx="1"/><rect x="10" y="5" width="4" height="14" rx="1"/><rect x="16" y="5" width="5" height="14" rx="1"/></svg>',
  memo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5z"/><path d="M9 10h6M9 14h6M9 18h3"/><path d="M15 3v4h4"/></svg>',
  add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 3h9l4 4v14H6z"/><path d="M12 10v7M8.5 13.5h7"/></svg>',
  paper: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" opacity=".35"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V4H4v13h4"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg>',
  shelf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="16" rx="1"/><path d="M16.5 5.5l3.5 1-3.6 13.5-3.4-.9"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
  dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9.5" r="3"/><path d="M14 8h4M14 11h4M6 15h12M6 18h12"/></svg>',
};
const tile = (a, icon, name, sub = '') => `<button class="tile" type="button" data-a="${a}">${icon}<span>${esc(name)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
/** 작은 쪽 그림 (앱 PageThumb 대신 진짜 쪽을 작게) */
function thumb(p, w = 92) {
  const pat = p.pattern != null ? `<div class="b" style="inset:0;background-image:${patternUrl(p.pattern, 'rgba(74,59,54,.07)')};background-size:${patternSize(p.pattern, '100%')}"></div>` : '';
  return `<div class="paper" style="width:${w}px;background:${M.paperColor(p.paper)};pointer-events:none">${pat}${pageBase(p, { pages: [p], meta: S.meta })}</div>`;
}
const idx = p => S.pages.findIndex(x => x.id === p.id);
const debounce = (fn, ms) => { let t, last; const f = (...a) => { last = a; clearTimeout(t); t = setTimeout(() => { t = null; fn(...last); }, ms); }; f.flush = () => { if (t) { clearTimeout(t); t = null; fn(...last); } }; return f; };
const capOf = p => {
  if (p.kind === 'monthly') { const [y, m] = M.monthOf(S.pages, S.meta, p.id); return `${y}년 ${m}월` + (p.shape ? ' · ' + M.MONTHLY.find(x => x[0] === p.shape)?.[1] : ''); }
  if (p.kind.startsWith('weekly')) { const d = M.weekOf(S.pages, S.meta, p.id), e = M.addDays(d, 6); return `${M.kindName(p.kind)} · ${d.getUTCMonth() + 1}.${d.getUTCDate()} ~ ${e.getUTCMonth() + 1}.${e.getUTCDate()}`; }
  if (M.isDaily(p.kind)) { const d = M.dayOf(S.pages, p.id); return `${M.kindName(p.kind)} · ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; }
  return M.kindName(p.kind);
};
const scrollToPage = id => { const s = document.querySelector(`section[data-id="${id}"]`); if (s) scrollTo({ top: s.getBoundingClientRect().top + scrollY - 64, behavior: 'smooth' }); };

// ════════ 종이를 눌렀을 때 (앱 DiaryView.tapPaper 와 같은 순서)
export async function tapPaper(p, x, y, wide = false) {
  if (wide) {        // 가로 종이 (wide.js): 달 · 주 머리를 누르면 그날, 아니면 가장 가까운 칸
    const Wd = await import('./wide.js');
    if (p.kind === 'monthly') { const h = Wd.monthHit(S.pages, S.meta, p, x, y); if (h?.head) return monthPick(p); if (h) return daySheet(h.key); }
    if (p.kind === 'weekly') { const i = Wd.weekHit(x, y); if (i != null) return daySheet(M.key(M.addDays(M.weekOf(S.pages, S.meta, p.id), i))); }
    let i = Wd.nearest(p.kind, x, y); if (i == null && M.isDaily(p.kind)) i = 0;
    if (i != null) return slotSheet(p, i, x, y);
    return addText(p, x, y);
  }
  if (p.kind === 'monthly') {
    const [yy, mm] = M.monthOf(S.pages, S.meta, p.id), g = M.monthGrid(yy, mm, !!S.meta.monStart, p.shape);
    const d = monthHit(g, x, y, p.shape);
    if (d === 0) return monthPick(p);
    if (d) return daySheet(g.key(d));
  }
  if (p.kind === 'weekly') {
    const X = x * 1000, Y = y * 1414, TOP = 150, RH = (1414 - 150 - 70) / 7;
    if (X < 620 && Y >= TOP && Y < TOP + RH * 7) { const i = Math.floor((Y - TOP) / RH); if (Y - (TOP + RH * i) < 50) return daySheet(M.key(M.addDays(M.weekOf(S.pages, S.meta, p.id), i))); }
  }
  if (M.isMap(p.kind)) {
    await M.loadMaps();
    const u = M.mapHit(p.kind, x, y);
    if (u != null || p.kind === 'world_map' || (p.places || []).length) return mapSheet(p, u ?? -1, x, y);
  }
  let i = M.nearestSlot(p.kind, x, y); if (i == null && M.isDaily(p.kind)) i = 0;
  if (i != null) return slotSheet(p, i, x, y);
  addText(p, x, y);
}
function monthHit(g, x, y, shape) {
  const X = x * 1000, Y = y * 1414;
  if (shape === 'cover') return Y < 400 ? 0 : null;
  if (Y < g.top - 40) return 0;
  if (shape === 'list') {
    const rh = (g.bot - g.top) / 16;
    if (Y < g.top || Y > g.bot || X < g.l || X > g.r) return null;
    const d = (X < 500 ? 0 : 16) + Math.floor((Y - g.top) / rh) + 1;
    return d >= 1 && d <= g.days && (X >= 500 || d <= 16) ? d : null;
  }
  if (X < g.l || X > g.r || Y < g.top || Y > g.top + g.ch * g.rows) return null;
  const k = Math.floor((Y - g.top) / g.ch) * 7 + Math.floor((X - g.l) / g.cw), d = k - g.first + 1;
  return d >= 1 && d <= g.days ? d : null;
}

// ════════ 아래 꾸미기 띠 (입력 창 · 지도 창)
function decoBar(sh, p, x, y) {
  sh.foot.innerHTML = `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="sbtn" data-d="text">${'글 얹기'}</button><button class="sbtn" data-d="stickers">스티커</button><button class="sbtn" data-d="photo">사진</button></div>`;
  sh.foot.addEventListener('click', async e => {
    const b = e.target.closest('[data-d]'); if (!b) return;
    await sh.close(); S.cur = p.id;
    if (b.dataset.d === 'text') addText(pageById(p.id), x, Math.min(0.95, y));
    else if (b.dataset.d === 'stickers') openDrawer();
    else addPhoto(pageById(p.id));
  });
}

// ════════ 타이핑 칸 (Slots.swift SlotSheet)
function slotSheet(p, start, tx, ty) {
  const ss = M.slotsOf(p.kind) || [];
  const re = debounce(() => { rerender(p.id); }, 250);
  const sh = sheet(M.kindName(p.kind), { foot: true, onClose: () => { re.flush(); } });
  const setLine = (i, v) => {
    const l = (p.lines || []).slice(); while (l.length <= i) l.push(''); l[i] = v;
    while (l.length && l[l.length - 1] === '') l.pop();
    if (l.length) p.lines = l; else delete p.lines;
    changed(p.id); re();
  };
  const toggle = m => {
    const s = new Set(p.marks || []); s.has(m) ? s.delete(m) : s.add(m);
    if (s.size) p.marks = [...s].sort((a, b) => a - b); else delete p.marks;
    changed(p.id); rerender(p.id);
  };
  const setScore = j => { if (p.score === j) delete p.score; else p.score = j; changed(p.id); rerender(p.id); draw(); };
  const line = i => (p.lines || [])[i] || '';
  function head() {
    let h = '';
    if (M.isDaily(p.kind)) h += `<div class="grp"><div class="srow"><span class="grow">날짜</span><input type="date" style="width:auto" data-day value="${M.key(M.dayOf(S.pages, p.id))}"></div></div>`;
    if (p.kind === 'daily') h += `<div class="chips"><span class="snote" style="margin:0 4px 0 0;align-self:center">날씨</span>${M.WEATHER.map((w, j) => `<button class="chip ${p.score === j ? 'on' : ''}" data-score="${j}">${w}</button>`).join('')}</div>`;
    if (p.kind === 'reading') h += `<div class="stars" style="display:flex;align-items:center;gap:4px;padding:6px 0"><span class="snote" style="margin:0 6px 0 0">별점</span>${[1, 2, 3, 4, 5].map(j => `<button class="${(p.score || 0) >= j ? 'on' : ''}" data-score="${j}" aria-label="별 ${j}개">\u2605</button>`).join('')}</div>`;
    if (p.kind === 'monthly_review') h += `<div class="snote">이달의 점수</div><div class="chips">${[...Array(10).keys()].map(j => `<button class="chip ${p.score === j ? 'on' : ''}" data-score="${j}">${j + 1}</button>`).join('')}</div>`;
    return h;
  }
  function draw() {
    let h = head();
    if (p.kind === 'habit') {
      const marks = new Set(p.marks || []);
      for (let r = 0; r < 9; r++) {
        h += `<div class="grp-t">습관 ${r + 1}</div><div class="grp"><div class="srow"><input type="text" data-i="${r}" placeholder="습관 이름 (예: 물 2L)" value="${esc(line(r))}"></div>
          <div class="hab">${Array.from({ length: 31 }, (_, d) => { const on = marks.has(r * 100 + d + 1); return `<button data-mark="${r * 100 + d + 1}" style="${on ? `background:${M.HABIT_COLORS[r % 9]};border-color:transparent` : ''}">${d + 1}</button>`; }).join('')}</div></div>`;
      }
    } else {
      const groups = []; ss.forEach((s, i) => { if (groups.length && groups[groups.length - 1][0] === s.group) groups[groups.length - 1][1].push(i); else groups.push([s.group, [i]]); });
      const seen = {};
      for (const [g, is] of groups) {
        const n = (seen[g] = (seen[g] || 0) + 1);
        h += `<div class="grp-t">${esc(n > 1 ? `${g} ${n}` : g)}</div><div class="grp">` + is.map((i, k) => {
          const s = ss[i], on = (p.marks || []).includes(i);
          return `<div class="srow">${s.check ? `<button class="ck" data-mark="${i}" aria-label="체크">${CK(on)}</button>` : ''}${s.label ? `<span class="lab">${esc(s.label)}</span>` : ''}<input type="text" data-i="${i}" placeholder="${s.label ? esc(s.label + ' 써요') : (k === 0 ? '여기에 써요' : '')}" value="${esc(line(i))}"></div>`;
        }).join('') + '</div>';
      }
    }
    sh.body.innerHTML = h;
  }
  draw();
  sh.body.addEventListener('input', e => { const i = e.target.dataset.i; if (i != null) setLine(+i, e.target.value); });
  sh.body.addEventListener('change', e => {
    if (e.target.dataset.day != null && e.target.value) { p.day = e.target.value; changed(p.id); rerenderCal(); }
  });
  sh.body.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || e.target.dataset.i == null) return;
    e.preventDefault(); const all = [...sh.body.querySelectorAll('input[data-i]')], k = all.indexOf(e.target);
    if (all[k + 1]) all[k + 1].focus(); else e.target.blur();
  });
  sh.body.addEventListener('click', e => {
    const m = e.target.closest('[data-mark]'); if (m) { toggle(+m.dataset.mark); const on = (p.marks || []).includes(+m.dataset.mark); if (m.classList.contains('ck')) m.innerHTML = CK(on); else { const r = Math.floor(+m.dataset.mark / 100); m.style.background = on ? M.HABIT_COLORS[r % 9] : ''; m.style.borderColor = on ? 'transparent' : ''; } return; }
    const sc = e.target.closest('[data-score]'); if (sc) setScore(+sc.dataset.score);
  });
  decoBar(sh, p, tx, ty);
  setTimeout(() => { const el = sh.body.querySelector(`input[data-i="${p.kind === 'habit' ? Math.min(start, 8) : start}"]`); if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); } }, 60);
}

// ════════ 일정 글 읽기 (Events.swift EventParse)
function parseLine(raw, today = M.today()) {
  let s = raw.trim();
  const pats = [/^(\d{4})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})일?/, /^(\d{1,2})\s*[/.월]\s*(\d{1,2})\s*일?/];
  for (let i = 0; i < 2; i++) {
    const m = pats[i].exec(s); if (!m) continue;
    let y = i === 0 ? +m[1] : today.getUTCFullYear();
    const mo = i === 0 ? +m[2] : +m[1], d = i === 0 ? +m[3] : +m[2];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
    if (i === 1 && M.D(y, mo, d) < M.addDays(today, -30)) y += 1;
    const dt = M.D(y, mo, d);
    s = s.slice(m[0].length).replace(/^[ ,:]+|[ ,:\-~]+$/g, '');      // 앞의 ~ · - 는 남겨야 여러 날(~1/17)을 알아봐요
    return [M.key(dt), s];
  }
  return [null, s];
}
function parseSpan(raw, today = M.today()) {
  const [d, rest] = parseLine(raw, today);
  if (!d) return [d, null, rest];
  const clean = t => t.replace(/^[ ,:\-~]+|[ ,:\-~]+$/g, '');
  const d0 = M.ymd(d); let s = rest, end = null, m;
  if ((m = /^\s*부터\s*(\d{1,3})\s*일(간|동안)?/.exec(s))) { const n = +m[1]; if (n > 1) end = M.addDays(d0, n - 1); s = s.slice(m[0].length); }
  else if ((m = /^\s*[~～\-–]\s*(\d{1,2})\s*[/.월]\s*(\d{1,2})\s*일?/.exec(s))) { let y = d0.getUTCFullYear(); if (M.D(y, +m[1], +m[2]) < d0) y += 1; end = M.D(y, +m[1], +m[2]); s = s.slice(m[0].length); }
  else if ((m = /^\s*[~～\-–]\s*(\d{1,2})\s*일?(?!\d)/.exec(s))) { let e = M.D(d0.getUTCFullYear(), d0.getUTCMonth() + 1, +m[1]); if (e < d0) e = M.D(d0.getUTCFullYear(), d0.getUTCMonth() + 2, +m[1]); end = e; s = s.slice(m[0].length); }
  const title = s.replace(/^[ ,:\-~]+|[ ,:\-~]+$/g, '');
  if (!end || end <= d0 || (end - d0) / 864e5 >= 366) return [d, null, clean(end ? title : rest)];
  return [d, M.key(end), title];
}
const pretty = k => { const d = M.ymd(k); return d ? `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${M.WD[M.wday(d)]})` : k; };
const newEvent = (date, title, end) => Object.assign({ id: M.uuid(), date, title, dday: false, made: M.todayKey() }, end ? { end } : {});

// ════════ 그날 창 (Calendar.swift DaySheet): 일정 · 할 일 · 줄 메모
export function daySheet(k0) {
  let k = k0, open = null;
  const sh = sheet('', { onClose: async () => { flushAll(); rerenderCal(); } });
  const pend = {};
  const later = (key, fn) => { (pend[key] ||= debounce(f => metaEdit(f), 600))(fn); };
  const flushAll = () => Object.values(pend).forEach(f => f.flush());
  const evs = () => (S.meta.events || []).filter(e => M.covers(e, k));
  function draw() {
    flushAll();
    const d = M.ymd(k), sun = M.addDays(d, -M.wday(d)), hol = M.HOLIDAYS[k];
    sh.title(`${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월`);
    let h = `<div class="week">${[...Array(7).keys()].map(i => {
      const x = M.addDays(sun, i), xk = M.key(x), hx = !!M.HOLIDAYS[xk], has = !!(S.meta.days || {})[xk] || (S.meta.events || []).some(e => e.date === xk);
      return `<button class="${xk === k ? 'on' : ''}" data-k="${xk}"><span class="wd" style="color:${i === 0 || hx ? '#d65c54' : i === 6 ? '#5485c4' : ''}">${M.WD[i]}</span><span class="dn" style="${xk !== k && (i === 0 || hx) ? 'color:#d65c54' : ''}">${x.getUTCDate()}</span><span class="has" style="${has ? '' : 'visibility:hidden'}"></span></button>`;
    }).join('')}</div>`;
    h += `<div class="grp" style="background:#fdf8ec;padding:6px 18px 14px;margin-top:6px">
      <div style="display:flex;align-items:baseline;gap:10px;padding-top:8px"><span style="font-size:58px;line-height:1">${d.getUTCDate()}</span><span style="display:flex;flex-direction:column"><span style="font-size:19px;color:var(--sub)">${d.getUTCMonth() + 1}월 · ${M.WD[M.wday(d)]}요일</span>${hol ? `<span style="color:#d65c54;font-size:15px">${esc(hol)}</span>` : ''}</span><span style="flex:1"></span>
      <button class="sbtn" data-step="-1" aria-label="앞날">\u2039</button><button class="sbtn" data-step="1" aria-label="뒷날">\u203A</button><input type="date" data-pick value="${k}" style="width:34px;opacity:.0;position:absolute;pointer-events:none"></div>`;
    const list = evs();
    h += list.map(e => evRow(e, list.length > 1)).join('');
    h += `<div class="evr" style="border:1.2px dashed #e5ddd0;display:flex;gap:8px;align-items:center"><input class="tin" data-newev placeholder="중요한 일정 넣기 (~1/17 처럼 쓰면 여러 날)"><button class="sbtn main" data-addev>넣기</button></div>`;
    const todos = (S.meta.todos || {})[k] || [];
    h += `<div class="snote" style="margin-top:14px">할 일</div>` + todos.map(t => `<div class="srow" style="min-height:40px;border:0"><button class="ck" data-todo="${t.id}">${CK(t.done)}</button><span class="grow" style="font-size:19px;${t.done ? 'color:var(--sub);text-decoration:line-through' : ''}">${esc(t.text)}</span><button class="ck" data-deltodo="${t.id}" aria-label="지우기" style="color:var(--sub)">\u2715</button></div>`).join('');
    h += `<div class="srow" style="min-height:40px;border:0"><span class="ck" style="opacity:.4">${CK(false)}</span><input class="tin" data-newtodo placeholder="할 일 넣기"></div>`;
    h += `<textarea class="memo" data-memo placeholder="이날의 한 줄 · 할 일">${esc((S.meta.days || {})[k] || '')}</textarea></div>`;
    sh.body.innerHTML = h;
  }
  function evRow(e, many) {
    const col = M.isSpan(e) ? (e.tape != null ? M.TAPE_INKS[e.tape] : '#8ED8EC') : '#8ED8EC', [n, t] = M.nth(e, k), op = open === e.id;
    let h = `<div class="evr" data-ev="${e.id}" style="background:${col}59"><div class="top"><button class="ck" data-a="dday" aria-label="디데이">${STAR(e.dday)}</button><input class="tin" data-a="title" value="${esc(e.title)}" style="font-size:19px">${M.isSpan(e) ? `<span style="color:var(--sub);font-size:14px;white-space:nowrap">${n}/${t}일째</span>` : ''}<span class="dl">${M.dday(e)}</span><button class="sbtn" data-a="open" style="padding:4px 10px">${op ? '접기' : '\u22EF'}</button></div>`;
    if (op) {
      h += `<div class="more"><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" data-a="span" ${M.isSpan(e) ? 'checked' : ''}> 여러 날 일정</label>`;
      if (M.isSpan(e)) {
        h += `<label style="display:flex;align-items:center;gap:8px">끝나는 날 <input type="date" data-a="end" value="${M.evLast(e)}" min="${M.key(M.addDays(M.ymd(e.date), 1))}"></label>`;
        h += `<div class="dots">테이프 색 <button class="cdot ${e.tape == null ? 'on' : ''}" data-a="tape" data-v="" style="background:#8ED8EC"></button>${M.TAPE_INKS.map((c, i) => `<button class="cdot ${e.tape === i ? 'on' : ''}" data-a="tape" data-v="${i}" style="background:${c}"></button>`).join('')}</div>`;
      }
      h += `<div style="display:flex;gap:8px">${many ? '<button class="sbtn" data-a="up">위로</button><button class="sbtn" data-a="down">아래로</button>' : ''}<span style="flex:1"></span><button class="sbtn warn" data-a="del">지우기</button></div></div>`;
    }
    return h + '</div>';
  }
  const evEdit = (id, f) => metaEdit(m => { const e = (m.events || []).find(x => x.id === id); if (!e) return false; f(e); });
  function addEv() {
    const inp = sh.body.querySelector('[data-newev]'), t = (inp?.value || '').trim(); if (!t) return false;
    const d = M.ymd(k), md = `${d.getUTCMonth() + 1}/${d.getUTCDate()} `;
    const [, end, title] = (t.startsWith('~') || t.startsWith('부터')) ? parseSpan(md + t, d) : [null, null, t];
    const ev = newEvent(k, title || t, end);
    metaEdit(m => { (m.events ||= []).push(JSON.parse(JSON.stringify(ev))); });
    inp.value = ''; return true;
  }
  function addTodo() {
    const inp = sh.body.querySelector('[data-newtodo]'), t = (inp?.value || '').trim(); if (!t) return false;
    const td = { id: M.uuid(), text: t, done: false };
    metaEdit(m => { ((m.todos ||= {})[k] ||= []).push({ ...td }); });
    inp.value = ''; return true;
  }
  function moveEv(id, by) {
    const list = evs(), i = list.findIndex(e => e.id === id), o = list[i + by]; if (!o) return;
    metaEdit(m => {
      const es = m.events || [], a = es.findIndex(e => e.id === id), b = es.findIndex(e => e.id === o.id); if (a < 0 || b < 0) return false;
      const [ev] = es.splice(a, 1), nb = es.findIndex(e => e.id === o.id); es.splice(a > b ? nb : nb + 1, 0, ev);
    });
  }
  draw();
  sh.body.addEventListener('click', e => {
    const wk = e.target.closest('[data-k]'); if (wk) { addEv(); addTodo(); k = wk.dataset.k; open = null; draw(); return; }
    const st = e.target.closest('[data-step]'); if (st) { addEv(); addTodo(); k = M.key(M.addDays(M.ymd(k), +st.dataset.step)); open = null; draw(); return; }
    if (e.target.closest('[data-addev]')) { if (addEv()) { draw(); sh.body.querySelector('[data-newev]')?.focus(); } return; }
    const td = e.target.closest('[data-todo]'); if (td) { const id = td.dataset.todo; metaEdit(m => { const t = ((m.todos || {})[k] || []).find(x => x.id === id); if (!t) return false; t.done = !t.done; }); draw(); return; }
    const dt = e.target.closest('[data-deltodo]'); if (dt) { const id = dt.dataset.deltodo; metaEdit(m => { const l = (m.todos || {})[k]; if (!l) return false; m.todos[k] = l.filter(x => x.id !== id); if (!m.todos[k].length) delete m.todos[k]; }); draw(); return; }
    const row = e.target.closest('[data-ev]'), a = e.target.closest('[data-a]')?.dataset.a; if (!row || !a) return;
    const id = row.dataset.ev;
    if (a === 'dday') { evEdit(id, x => { x.dday = !x.dday; }); draw(); }
    else if (a === 'open') { open = open === id ? null : id; draw(); }
    else if (a === 'tape') { const v = e.target.closest('[data-v]').dataset.v; evEdit(id, x => { if (v === '') delete x.tape; else x.tape = +v; }); draw(); }
    else if (a === 'up' || a === 'down') { moveEv(id, a === 'up' ? -1 : 1); draw(); }
    else if (a === 'del') { open = null; metaEdit(m => { m.events = (m.events || []).filter(x => x.id !== id); }); draw(); }
  });
  sh.body.addEventListener('change', e => {
    const a = e.target.dataset.a, row = e.target.closest('[data-ev]');
    if (row && a === 'span') { const on = e.target.checked; evEdit(row.dataset.ev, x => { if (on) x.end = M.key(M.addDays(M.ymd(x.date), 1)); else delete x.end; }); draw(); }
    if (row && a === 'end' && e.target.value) { const v = e.target.value; evEdit(row.dataset.ev, x => { if (v > x.date) x.end = v; }); draw(); }
    if (e.target.dataset.pick != null && e.target.value) { k = e.target.value; draw(); }
  });
  sh.body.addEventListener('input', e => {
    const row = e.target.closest('[data-ev]');
    if (row && e.target.dataset.a === 'title') { const id = row.dataset.ev, v = e.target.value; later('t' + id, m => { const x = (m.events || []).find(z => z.id === id); if (!x) return false; x.title = v; }); }
    if (e.target.dataset.memo != null) { const v = e.target.value, kk = k; later('memo' + kk, m => { if (!v) { if (m.days) delete m.days[kk]; } else (m.days ||= {})[kk] = v; }); }
  });
  sh.body.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (e.target.dataset.newev != null) { e.preventDefault(); if (addEv()) { draw(); sh.body.querySelector('[data-newev]')?.focus(); } }
    if (e.target.dataset.newtodo != null) { e.preventDefault(); if (addTodo()) { draw(); sh.body.querySelector('[data-newtodo]')?.focus(); } }
    if (e.target.dataset.a === 'title') { e.preventDefault(); e.target.blur(); }
  });
  sh.body.addEventListener('focusout', e => {
    if (e.target.dataset.newev != null && e.target.value.trim()) { addEv(); setTimeout(draw, 0); }
    if (e.target.dataset.newtodo != null && e.target.value.trim()) { addTodo(); setTimeout(draw, 0); }
  });
  return sh;
}

// ════════ 달 바꾸기 (MonthPickSheet)
function monthPick(p) {
  const [y0, m0] = M.monthOf(S.pages, S.meta, p.id);
  const sh = sheet('이 달력의 달', { done: '닫기' });
  sh.body.innerHTML = `<div class="grp"><div class="srow"><span class="grow">해</span><select data-y>${Array.from({ length: 12 }, (_, i) => 2024 + i).map(y => `<option ${y === y0 ? 'selected' : ''}>${y}</option>`).join('')}</select></div>
    <div class="srow"><span class="grow">달</span><select data-m>${Array.from({ length: 12 }, (_, i) => i + 1).map(m => `<option value="${m}" ${m === m0 ? 'selected' : ''}>${m}월</option>`).join('')}</select></div></div>
    <p class="snote">이 달력 다음의 달력들은 이어지는 달로 저절로 바뀌어요.</p><div style="display:flex;justify-content:flex-end"><button class="sbtn main" data-ok>바꾸기</button></div>`;
  sh.body.querySelector('[data-ok]').onclick = () => {
    p.month = M.ym(+sh.body.querySelector('[data-y]').value, +sh.body.querySelector('[data-m]').value);
    changed(p.id); renderAll(); sh.close();
  };
}

// ════════ 지도 (Maps.swift MapSheet)
function mapSheet(p, unit, x, y) {
  let pid = null;
  const sh = sheet(M.kindName(p.kind), { foot: true });
  const us = M.mapUnits(p.kind), name = u => us[u]?.n || '';
  const own0 = M.MAP_TITLES.includes(p.label ?? M.MAP_TITLES[0]) ? '' : (p.label || '');
  const isWorld = p.kind === 'world_map';
  if (unit >= 0 || (isWorld && y > 0.14 && y < 0.39)) {
    const ps = p.places || [], same = unit >= 0 ? M.mapSame(p.kind, unit) : [];
    const ex = unit >= 0 && ps.find(q => same.includes(q.unit));
    if (ex) pid = ex.id;
    else { const q = { id: M.uuid(), unit, x: M.r4(x), y: M.r4(y), name: '', color: M.MAP_COLORS[ps.length % M.MAP_COLORS.length] }; p.places = ps.concat([q]); pid = q.id; changed(p.id); rerender(p.id); }
  }
  const re = debounce(() => rerender(p.id), 250);
  function draw() {
    const ps = p.places || [], cur = ps.find(q => q.id === pid);
    let h = '';
    if (M.mapLabelAt(p.kind)) h += `<div class="grp-t">지도 제목</div><div class="chips">${M.MAP_TITLES.map(t => `<button class="chip ${(p.label ?? M.MAP_TITLES[0]) === t ? 'on' : ''}" data-title="${esc(t)}">${esc(t)}</button>`).join('')}</div><div class="grp"><div class="srow"><input type="text" data-own placeholder="제목 직접 쓰기" value="${esc(own0)}"></div></div>`;
    if (cur) {
      const rn = name(cur.unit) || '고른 곳';
      h += `<div class="grp-t">${esc(rn)}</div><div class="grp"><div class="srow"><input type="text" data-name placeholder="${p.kind === 'korea_map' ? '어디였나요? (예: 속초 · 양양)' : '어디였나요? (예: 2026.8 가족 여행)'}" value="${esc(cur.name)}"></div>
        <div class="dots"><span class="snote" style="margin:0 6px 0 0">칠할 색</span>${M.MAP_COLORS.map(c => `<button class="cdot ${cur.color === c ? 'on' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}</div>
        <div class="srow"><button class="sbtn warn" data-del>색칠 지우기</button></div></div>`;
    }
    if (ps.length) h += `<div class="grp-t">칠한 곳 (${ps.length})</div><div class="grp">${ps.map(q => `<div class="srow" data-pick="${q.id}" style="cursor:pointer"><span style="width:14px;height:14px;border-radius:50%;background:${esc(q.color)};flex:none"></span><span class="grow">${esc(q.name || name(q.unit))}</span>${q.id === pid ? '<span class="snote">지금</span>' : ''}</div>`).join('')}</div>`;
    else if (!cur) h += '<p class="snote">지도에서 지역을 누르면 색칠돼요.</p>';
    sh.body.innerHTML = h;
  }
  draw();
  const edit = f => { f(); changed(p.id); re(); };
  sh.body.addEventListener('click', e => {
    const t = e.target.closest('[data-title]'); if (t) { edit(() => { p.label = t.dataset.title; }); draw(); return; }
    const c = e.target.closest('[data-color]'); if (c) { edit(() => { p.places.find(q => q.id === pid).color = c.dataset.color; }); draw(); return; }
    if (e.target.closest('[data-del]')) { edit(() => { p.places = p.places.filter(q => q.id !== pid); if (!p.places.length) delete p.places; }); pid = null; draw(); return; }
    const pk = e.target.closest('[data-pick]'); if (pk) { pid = pk.dataset.pick; draw(); }
  });
  sh.body.addEventListener('input', e => {
    if (e.target.dataset.name != null) edit(() => { p.places.find(q => q.id === pid).name = e.target.value; });
  });
  sh.body.addEventListener('change', e => { if (e.target.dataset.own != null && e.target.value.trim()) { edit(() => { p.label = e.target.value.trim(); }); draw(); } });
  decoBar(sh, p, x, y);
  if (pid) setTimeout(() => sh.body.querySelector('[data-name]')?.focus(), 80);
}

// ════════ 쪽 메뉴
export function pageMenu(p) {
  if (!p) return;
  const i = idx(p), sh = sheet(`${i + 1}쪽 · ${capOf(p)}`, { done: '닫기' });
  sh.body.innerHTML = `<div class="tiles">${tile('add', ICON.add, '속지 넣기', '이 쪽 뒤에')}${tile('paper', ICON.paper, '종이 · 모양')}${tile('copy', ICON.copy, '복제하기')}
    ${tile('up', ICON.up, '앞으로')}${tile('down', ICON.down, '뒤로')}${tile('index', ICON.list, '목차')}${tile('png', ICON.image, '그림으로 저장')}${tile('del', ICON.trash, '이 쪽 지우기')}</div>
    <div data-ask></div>`;
  sh.body.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'add') { sh.close(); addPageSheet(idx(p)); }
    else if (a === 'paper') { sh.close(); paperSheet(p); }
    else if (a === 'copy') { const c = M.freshCopy(p), w = S.pages.slice(); w.splice(idx(p) + 1, 0, c); sh.close(); await orderEdit(w, { added: [c] }); toast('복제했어요'); scrollToPage(c.id); }
    else if (a === 'up' || a === 'down') { const k = idx(p), j = k + (a === 'up' ? -1 : 1); if (j < 0 || j >= S.pages.length) return toast(a === 'up' ? '맨 앞 쪽이에요' : '맨 뒤 쪽이에요'); const w = S.pages.slice(); [w[k], w[j]] = [w[j], w[k]]; sh.close(); await orderEdit(w); scrollToPage(p.id); }
    else if (a === 'index') { sh.close(); indexSheet(); }
    else if (a === 'png') { sh.close(); exportPng(p); }
    else if (a === 'del') {
      sh.body.querySelector('[data-ask]').innerHTML = `<div class="grp" style="padding:14px"><div style="font-size:17px;margin-bottom:6px">이 쪽을 지울까요?</div><p class="snote">붙인 스티커 · 글 · 칸에 쓴 글${hasInk(p) ? ' · 앱에서 그린 펜 그림' : ''}이 함께 지워져요. 다른 기기에서도 지워져요.</p><div style="display:flex;gap:8px;justify-content:flex-end"><button class="sbtn" data-a="keep">그대로 두기</button><button class="sbtn warn" data-a="really">지우기</button></div></div>`;
    }
    else if (a === 'keep') sh.body.querySelector('[data-ask]').innerHTML = '';
    else if (a === 'really') { sh.close(); await orderEdit(S.pages.filter(x => x.id !== p.id), { removed: [p.id] }); toast('지웠어요'); }
  });
}

// ════════ 속지 넣기 (PageGrid.swift AddPageSheet · KindBrowser)
export function addPageSheet(after = S.pages.length - 1) {
  let kind = '', count = 1; const closed = new Set();
  const sh = sheet('속지 넣기', { wide: true, foot: true, done: '닫기' });
  const nm = k => M.kindName(k);
  const parts = g => {
    if (g === '날짜') return [['먼슬리', M.MONTHLY.map(([s, n]) => [s ? 'monthly@' + s : 'monthly', n])],
      ['위클리', M.WEEKLY.map(k => [k, nm(k).replace('위클리 (', '').replace(')', '')])],
      ['데일리', M.DAILY.map(k => [k, nm(k).replace('데일리 (', '').replace(')', '')])]];
    return [['', M.CAT.pages.filter(p => p.group === g).map(p => [p.key, p.name])]];
  };
  const t = M.today(), demo = key => {
    const [k, s] = key.split('@'), p = { id: 'thumb-' + key, kind: k, paper: 1, items: [] };
    if (k === 'monthly') { p.month = M.ym(t.getUTCFullYear(), t.getUTCMonth() + 1); if (s) p.shape = s; }
    if (k.startsWith('weekly')) p.week = M.key(M.monday(t));
    if (M.isDaily(k)) p.day = M.key(t);
    return p;
  };
  const decos = M.LIVE.decos.map(d => [d, M.decoPage(d)]);      // 꾸며 둔 속지 (앱 AddPageSheet 와 같게)
  function body() {
    let h = decos.length ? `<div style="font-size:18px;margin:4px 4px 6px">꾸며 둔 속지 <small class="snote">누르면 바로 들어가요</small></div><div class="kgrid">${decos.map(([d, p], i) => `<button class="kcell" data-deco="${i}">${thumb(p)}<span>${esc(d.name)}</span></button>`).join('')}</div>` : '';
    for (const g of M.pageGroups()) {
      const ps = parts(g), n = ps.reduce((a, b) => a + b[1].length, 0), c = closed.has(g);
      h += `<button class="ghead ${c ? 'closed' : ''}" data-g="${esc(g)}">${esc(g)} <small>${n}</small><span class="chev">\u2304</span></button>`;
      if (c) continue;
      for (const [pn, ks] of ps) {
        if (pn) h += `<div style="font-size:16px;margin:4px 4px 6px">${esc(pn)}</div>`;
        h += `<div class="kgrid">${ks.map(([k, n]) => `<button class="kcell ${k === kind ? 'on' : ''}" data-k="${k}">${thumb(demo(k))}<span>${esc(n)}</span></button>`).join('')}</div>`;
      }
    }
    sh.body.innerHTML = h;
  }
  function foot() {
    const name = !kind ? '속지를 골라요' : kind.startsWith('monthly@') ? '먼슬리 · ' + M.MONTHLY.find(x => x[0] === kind.slice(8))[1] : nm(kind);
    const setup = (S.meta.setup || []).reduce((a, r) => a + (r.count || 0), 0);
    sh.foot.innerHTML = `${setup ? `<div style="text-align:center;margin-bottom:8px"><button class="sbtn" data-bundle>처음 정한 순서로 한 묶음 넣기 (${setup}장)</button></div>` : ''}
      <div style="display:flex;align-items:center;gap:10px"><span class="grow" style="flex:1;font-size:16px;${kind ? '' : 'color:var(--sub)'}">${esc(name)}</span>
      <div class="step"><button data-n="-1" aria-label="하나 빼기">\u2212</button><span style="min-width:44px;text-align:center">${count}${kind.startsWith('monthly') ? '달' : '장'}</span><button data-n="1" aria-label="하나 더">+</button></div>
      <button class="sbtn main" data-go ${kind ? '' : 'disabled'} style="font-size:17px;padding:9px 22px">넣기</button></div>`;
  }
  body(); foot();
  sh.body.addEventListener('click', async e => {
    const dc = e.target.closest('[data-deco]');
    if (dc) { const np = M.decoPage(decos[+dc.dataset.deco][0]), pages = S.pages.slice(); pages.splice(after + 1, 0, np); sh.close(); await orderEdit(pages, { added: [np] }); scrollToPage(np.id); toast('한 장 넣었어요'); return; }
    const g = e.target.closest('[data-g]'); if (g) { closed.has(g.dataset.g) ? closed.delete(g.dataset.g) : closed.add(g.dataset.g); body(); return; }
    const c = e.target.closest('[data-k]'); if (c) { kind = c.dataset.k; sh.body.querySelectorAll('.kcell').forEach(x => x.classList.toggle('on', x.dataset.k === kind)); foot(); }
  });
  sh.foot.addEventListener('click', async e => {
    const n = e.target.closest('[data-n]'); if (n) { count = Math.min(50, Math.max(1, count + +n.dataset.n)); foot(); return; }
    if (e.target.closest('[data-bundle]')) {
      let pages = S.pages, added = [], at = after;
      for (const r of S.meta.setup || []) { const o = M.insertPages(S.meta, pages, r.kind, r.count, at); pages = o.pages; added = added.concat(o.added); at += r.count; }
      sh.close(); await orderEdit(pages, { added }); if (added[0]) scrollToPage(added[0].id); toast(`${added.length}장 넣었어요`); return;
    }
    if (e.target.closest('[data-go]') && kind) {
      const [k, shape] = kind.split('@');
      const o = M.insertPages(S.meta, S.pages, k, count, after, shape || null);
      sh.close(); await orderEdit(o.pages, { added: o.added });
      if (o.added[0]) scrollToPage(o.added[0].id);
      toast(`${o.added.length}장 넣었어요`);
    }
  });
}

// ════════ 종이 · 모양 (DiaryView.swift PaperSheet)
const ownedPatterns = () => SHOP_PATTERNS.filter(g => owned(g.id));
function paperSheet(p) {
  const sh = sheet('종이 · 모양', { done: '다 됐어요' });
  function draw() {
    let h = '';
    if (p.kind === 'monthly') h += `<div class="grp-t">먼슬리 모양</div><div class="chips">${M.MONTHLY.map(([s, n]) => `<button class="chip ${(p.shape || null) === s ? 'on' : ''}" data-shape="${s || ''}">${esc(n)}</button>`).join('')}</div>`;
    else if (p.kind.startsWith('weekly')) h += `<div class="grp-t">위클리 모양</div><div class="chips">${M.WEEKLY.map(k => `<button class="chip ${p.kind === k ? 'on' : ''}" data-kind="${k}">${esc(M.kindName(k).replace('위클리 (', '').replace(')', ''))}</button>`).join('')}</div>`;
    else if (M.isDaily(p.kind)) h += `<div class="grp-t">데일리 모양</div><div class="chips">${M.DAILY.map(k => `<button class="chip ${p.kind === k ? 'on' : ''}" data-kind="${k}">${esc(M.kindName(k).replace('데일리 (', '').replace(')', ''))}</button>`).join('')}</div>`;
    h += `<div class="grp-t">종이 색</div><div class="dots" style="gap:12px">${M.CAT.papers.map(([n, c], i) => `<button data-paper="${i}" style="border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;padding:0"><span class="cdot ${p.paper === i ? 'on' : ''}" style="background:${c};width:40px;height:40px;display:block"></span>${esc(n)}</button>`).join('')}</div>`;
    // 무늬 (2026-12-23 문쌤: 있는 줄도 몰랐어요 → 여섯 가지를 다 그림으로, 안 산 것은 눌러서 상점으로)
    const bg = (M.CAT.papers[p.paper] || M.CAT.papers[0])[1];
    const patCell = g => { const on = (p.pattern ?? null) === (g ? g.pattern : null), own = !g || owned(g.id);
      return `<button ${own ? `data-pat="${g ? g.pattern : ''}"` : 'data-shop'} style="border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;padding:0;width:66px;flex:none;cursor:pointer;color:var(--ink)">
        <span style="position:relative;display:block;width:58px;height:58px;border-radius:10px;background:${bg};${g ? `background-image:${patternUrl(g.pattern, 'rgba(74,59,54,.24)', 15)};background-size:${patternSize(g.pattern, '100%', 15)};` : ''}box-shadow:inset 0 0 0 ${on ? 3 : 1}px ${on ? 'rgba(74,59,54,.75)' : 'rgba(0,0,0,.12)'}">${g ? '' : '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--sub);font-size:20px">⦸</span>'}${own ? '' : '<span style="position:absolute;top:4px;right:4px;width:16px;height:16px;border-radius:50%;background:rgba(74,59,54,.55);color:#fff;font-size:9px;display:flex;align-items:center;justify-content:center">🔒</span>'}</span>
        ${esc(g ? g.name : '없음')}<span class="snote" style="margin:0;font-size:11px">${own ? '&nbsp;' : `연필 ${g.price}`}</span></button>`; };
    h += `<div class="grp-t">무늬</div><div style="display:flex;gap:8px;overflow-x:auto;padding:2px 0">${patCell(null)}${SHOP_PATTERNS.map(patCell).join('')}</div>`;
    h += `<div style="display:flex;gap:10px;margin-top:14px"><button class="sbtn" style="flex:1" data-all>모든 쪽을 이 종이로</button><button class="sbtn" style="flex:1" data-new>새 속지만 이 색으로</button></div>`;
    h += `<p class="snote">지금 새 속지 기본 색: ${esc((M.CAT.papers[Math.min(S.meta.fixedPaper ?? 1, M.CAT.papers.length - 1)] || ['크림'])[0])}${S.meta.autoPaper ? ' (그때그때 다른 색)' : ''}</p>`;
    // 전체 속지 구성 (2026-12-23 문쌤: 종이 창에서 바로) — 설정의 '속지 구성'과 같은 것
    const m = S.meta;
    h += `<div class="grp-t">전체 속지 구성</div><div class="grp">
      <div class="srow"><span class="grow">먼슬리 시작 요일</span><select data-mb="monStart"><option value="0" ${m.monStart ? '' : 'selected'}>일요일</option><option value="1" ${m.monStart ? 'selected' : ''}>월요일</option></select></div>
      <div class="srow"><span class="grow">먼슬리 날짜</span><select data-mb="monBlank"><option value="0" ${m.monBlank ? '' : 'selected'}>넣기</option><option value="1" ${m.monBlank ? 'selected' : ''}>비워 두기</option></select></div></div>
      <p class="snote">먼슬리 · 위클리 · 데일리 구성과 시작 달 ~ 끝 달은 앱의 종이 창 › '속지 구성 바꾸기'에서 바꿔요. 쓴 쪽은 지우지 않아요.</p>`;
    sh.body.innerHTML = h;
  }
  draw();
  const edit = f => { f(); changed(p.id); rerender(p.id); draw(); };
  sh.body.addEventListener('click', e => {
    const s = e.target.closest('[data-shape]'); if (s) return edit(() => { if (s.dataset.shape) p.shape = s.dataset.shape; else delete p.shape; });
    const k = e.target.closest('[data-kind]'); if (k) return edit(() => {
      if (p.kind.startsWith('weekly') && p.week == null) p.week = M.key(M.weekOf(S.pages, S.meta, p.id));
      if (M.isDaily(p.kind) && p.day == null) p.day = M.key(M.dayOf(S.pages, p.id));
      p.kind = k.dataset.kind;
    });
    const pp = e.target.closest('[data-paper]'); if (pp) return edit(() => { p.paper = +pp.dataset.paper; });
    const pt = e.target.closest('[data-pat]'); if (pt) return edit(() => { if (pt.dataset.pat === '') delete p.pattern; else p.pattern = +pt.dataset.pat; });
    if (e.target.closest('[data-shop]')) { sh.close(); shopSheet(); return; }
    if (e.target.closest('[data-all]')) {
      for (const q of S.pages) { if (q.paper === p.paper && q.pattern === p.pattern) continue; q.paper = p.paper; if (p.pattern == null) delete q.pattern; else q.pattern = p.pattern; changed(q.id); }
      metaEdit(m => { m.autoPaper = false; m.fixedPaper = p.paper; }); renderAll(); sh.close(); toast('모든 쪽을 이 종이로 바꿨어요'); return;
    }
    if (e.target.closest('[data-new]')) { metaEdit(m => { m.autoPaper = false; m.fixedPaper = p.paper; }); sh.close(); toast('새 속지는 이 색으로 넣어요'); }
  });
  sh.body.addEventListener('change', e => { const t = e.target; if (t.dataset.mb) { const v = t.value === '1'; metaEdit(m => { m[t.dataset.mb] = v; }); renderAll(); draw(); } });
}

// ════════ 목차 (IndexSheet)
export function indexSheet() {
  const sh = sheet('목차', { wide: true, done: '닫기' });
  function draw() {
    sh.body.innerHTML = `<div class="grp">${S.pages.map((p, i) => `<div class="srow" data-id="${p.id}">
      <span style="width:30px;color:var(--sub);font-size:14px">${i + 1}</span><span style="flex:none">${thumb(p, 34)}</span>
      <button class="grow" data-go style="border:0;background:none;text-align:left;font-size:16px;padding:6px 0">${esc(capOf(p))}${(p.items || []).length || (p.lines || []).some(Boolean) ? '' : ' <small style="color:var(--sub)">· 빈 쪽</small>'}</button>
      <button class="ck" data-a="up" aria-label="앞으로" style="width:32px;height:32px">${ICON.up}</button><button class="ck" data-a="down" aria-label="뒤로" style="width:32px;height:32px">${ICON.down}</button>
      <button class="ck" data-a="menu" aria-label="메뉴" style="width:32px;height:32px">${SVG.more}</button></div>`).join('') || '<div class="srow">속지가 없어요</div>'}</div>
      <div style="display:flex;justify-content:center;margin:10px 0"><button class="sbtn main" data-add>속지 넣기</button></div>`;
    sh.body.querySelectorAll('.ck svg').forEach(s => { s.style.width = '18px'; s.style.height = '18px'; });
  }
  draw();
  sh.body.addEventListener('click', async e => {
    if (e.target.closest('[data-add]')) { sh.close(); return addPageSheet(S.pages.length - 1); }
    const row = e.target.closest('[data-id]'); if (!row) return;
    const id = row.dataset.id, p = pageById(id), a = e.target.closest('[data-a]')?.dataset.a;
    if (e.target.closest('[data-go]')) { sh.close(); scrollToPage(id); return; }
    if (a === 'menu') { sh.close(); return pageMenu(p); }
    if (a === 'up' || a === 'down') {
      const k = idx(p), j = k + (a === 'up' ? -1 : 1); if (j < 0 || j >= S.pages.length) return;
      const w = S.pages.slice(); [w[k], w[j]] = [w[j], w[k]];
      const top = sh.body.scrollTop; await orderEdit(w); draw(); sh.body.scrollTop = top;
    }
  });
}

// ════════ 중요한 일정 · 디데이 (Events.swift EventsSheet)
export function eventsSheet() {
  let editId = null;
  const sh = sheet('중요한 일정 · 디데이', { onClose: () => rerenderCal() });
  function draw() {
    const inp = sh.body.querySelector('[data-in]'), keep = inp ? inp.value : '';
    const up = (S.meta.events || []).slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0), t = M.todayKey();
    let h = `<div class="grp-t">한 줄에 하나씩 쓰고 엔터</div><div class="grp"><div class="srow"><textarea data-in rows="1" placeholder="1/15 엄마 생일" style="font-size:20px;resize:none">${esc(keep)}</textarea><button class="sbtn main" data-add>넣기</button></div><div class="srow" data-hint></div></div>
      <p class="snote">'3/2 개학', '2027.5.5 어린이날'처럼 날짜를 앞에 쓰면 그날 달력에 들어가요. '1/15~1/17 제주 여행', '1/15부터 3일 제주 여행'처럼 쓰면 여러 날 일정이 되어 달력에 마스킹테이프로 붙어요. 여러 줄을 한꺼번에 붙여 넣어도 돼요.</p>`;
    let g = '';
    for (const e of up) {
      const lab = `${e.date.slice(0, 4)}년 ${+e.date.slice(5, 7)}월`;
      if (lab !== g) { if (g) h += '</div>'; h += `<div class="grp-t">${lab}</div><div class="grp">`; g = lab; }
      const past = M.evLast(e) < t;
      h += `<div class="srow" data-ev="${e.id}"><button class="grow" data-edit style="border:0;background:none;text-align:left;padding:4px 0;display:flex;flex-direction:column"><span style="font-size:19px;${past ? 'color:var(--sub)' : ''}">${esc(e.title || '(제목 없음)')}</span><span class="snote" style="margin:0">${pretty(e.date)}${M.isSpan(e) ? ' ~ ' + pretty(M.evLast(e)) : ''}</span></button>
        <span style="padding:4px 10px;border-radius:99px;background:${e.dday ? 'var(--water)' : 'var(--bg)'};font-size:17px;white-space:nowrap">${M.dday(e)}</span><button class="ck" data-star aria-label="디데이">${STAR(e.dday)}</button></div>`;
      if (editId === e.id) h += editForm(e);
    }
    if (g) h += '</div>'; else h += '<div class="grp"><div class="srow" style="color:var(--sub)">아직 일정이 없어요</div></div>';
    sh.body.innerHTML = h; hint();
  }
  function editForm(e) {
    return `<div class="srow" data-ev="${e.id}" style="flex-wrap:wrap;gap:8px;padding:10px 0">
      <input type="text" data-f="title" value="${esc(e.title)}" style="flex:1 1 100%;font-size:18px;border-bottom:1px solid var(--line)">
      <label>날짜 <input type="date" data-f="date" value="${e.date}"></label>
      <label><input type="checkbox" data-f="span" ${M.isSpan(e) ? 'checked' : ''}> 여러 날</label>
      ${M.isSpan(e) ? `<label>끝나는 날 <input type="date" data-f="end" value="${M.evLast(e)}"></label>` : ''}
      <span style="flex:1"></span><button class="sbtn warn" data-f="del">지우기</button></div>`;
  }
  function hint() {
    const el = sh.body.querySelector('[data-hint]'), v = (sh.body.querySelector('[data-in]')?.value || '').split('\n')[0].trim();
    if (!v) { el.innerHTML = `<span class="grow snote" style="margin:0">날짜를 안 쓰면</span><input type="date" data-pick value="${pick}" style="width:auto">`; return; }
    const [d, end] = parseSpan(v);
    el.innerHTML = d ? `<span class="snote" style="margin:0;color:var(--deep)">${pretty(d)}${end ? ' ~ ' + pretty(end) : ''}</span>` : `<span class="grow snote" style="margin:0">날짜를 안 쓰면</span><input type="date" data-pick value="${pick}" style="width:auto">`;
  }
  let pick = M.todayKey();
  function addAll() {
    const ta = sh.body.querySelector('[data-in]'), lines = ta.value.split('\n').map(s => s.trim()).filter(Boolean); if (!lines.length) return;
    const evs = lines.map(l => { const [d, end, t] = parseSpan(l); return newEvent(d || pick, t || l, end); });
    metaEdit(m => { (m.events ||= []).push(...JSON.parse(JSON.stringify(evs))); });
    ta.value = ''; draw(); sh.body.querySelector('[data-in]').focus();
  }
  draw();
  const evEdit = (id, f) => metaEdit(m => { const e = (m.events || []).find(x => x.id === id); if (!e) return false; f(e); });
  sh.body.addEventListener('input', e => { if (e.target.dataset.in != null) { if (e.target.value.includes('\n') && !e.isComposing) addAll(); else hint(); } });
  sh.body.addEventListener('keydown', e => { if (e.target.dataset.in != null && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); addAll(); } });
  sh.body.addEventListener('click', e => {
    if (e.target.closest('[data-add]')) return addAll();
    const row = e.target.closest('[data-ev]'); if (!row) return; const id = row.dataset.ev;
    if (e.target.closest('[data-star]')) { evEdit(id, x => { x.dday = !x.dday; }); draw(); }
    else if (e.target.closest('[data-edit]')) { editId = editId === id ? null : id; draw(); }
    else if (e.target.closest('[data-f="del"]')) { editId = null; metaEdit(m => { m.events = (m.events || []).filter(x => x.id !== id); }); draw(); }
  });
  sh.body.addEventListener('change', e => {
    if (e.target.dataset.pick != null) { pick = e.target.value || M.todayKey(); return; }
    const row = e.target.closest('[data-ev]'), f = e.target.dataset.f; if (!row || !f) return; const id = row.dataset.ev, v = e.target.value;
    if (f === 'title') evEdit(id, x => { x.title = v; });
    if (f === 'date' && v) evEdit(id, x => { x.date = v; if (x.end && x.end <= v) delete x.end; });
    if (f === 'span') { const on = e.target.checked; evEdit(id, x => { if (on) x.end = M.key(M.addDays(M.ymd(x.date), 1)); else delete x.end; }); }
    if (f === 'end' && v) evEdit(id, x => { if (v > x.date) x.end = v; });
    draw();
  });
}

// ════════ 사진 넣기 (Photo.swift): 자르기 비율 · 틀 → 앱처럼 '번호.jpg' (서버 사진은 850KB 안)
const CROPS = ['자유', '가로', '세로', '정사각'], FRAMES = ['그냥', '흰 테두리', '폴라로이드', '마스킹테이프', '둥근 모서리'];
export function addPhoto(page) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    let bmp; try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { toast('이 사진은 열 수 없어요'); return; }
    photoSheet(bmp, page || targetPage());
  };
  inp.click();
}
async function encode(bmp, crop, side) {
  const r = [null, 4 / 3, 3 / 4, 1][crop];
  let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
  if (r) { if (sw / sh > r) { const w = sh * r; sx = (sw - w) / 2; sw = w; } else { const h = sw / r; sy = (sh - h) / 2; sh = h; } }
  const s = Math.min(1, side / Math.max(sw, sh)), c = document.createElement('canvas');
  c.width = Math.round(sw * s); c.height = Math.round(sh * s);
  c.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(b => res(b), 'image/jpeg', 0.86));
}
export function photoSheet(bmp, page) {
  let crop = 0, frame = 0, url = '';
  const sh = sheet('사진 넣기', { foot: true, done: '그만두기' });
  async function prev() {
    const b = await encode(bmp, crop, 700); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b);
    const w = 220, pad = { 1: 'padding:9px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.15)', 2: 'padding:13px 13px 48px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.15)', 4: 'border-radius:18px;overflow:hidden' }[frame] || '';
    sh.body.querySelector('[data-pv]').innerHTML = `<div style="position:relative;display:inline-block;${pad}"><img src="${url}" style="width:${w}px;display:block">${frame === 3 ? `<img src="${M.img('st_tape_dots_sky')}" style="position:absolute;left:50%;top:-14px;width:110px;transform:translateX(-50%) rotate(-4deg)">` : ''}</div>`;
  }
  sh.body.innerHTML = `<div data-pv style="display:flex;justify-content:center;padding:18px 0;min-height:240px;background:#efe9de;border-radius:14px"></div>
    <div class="grp-t">자르기</div><div class="chips" data-crops>${CROPS.map((c, i) => `<button class="chip ${i === crop ? 'on' : ''}" data-crop="${i}">${c}</button>`).join('')}</div>
    <div class="grp-t">틀</div><div class="chips" data-frames>${FRAMES.map((c, i) => `<button class="chip ${i === frame ? 'on' : ''}" data-frame="${i}">${c}</button>`).join('')}</div>
    ${S.mode === 'local' ? '<p class="snote">로그인하지 않으면 사진은 이 브라우저에만 저장돼요. 로그인하면 앱에서도 보여요.</p>' : ''}`;
  sh.foot.innerHTML = '<div style="display:flex;justify-content:flex-end"><button class="sbtn main" data-ok style="font-size:17px;padding:9px 22px">넣기</button></div>';
  prev();
  sh.body.addEventListener('click', e => {
    const c = e.target.closest('[data-crop]'); if (c) { crop = +c.dataset.crop; sh.body.querySelectorAll('[data-crop]').forEach(x => x.classList.toggle('on', +x.dataset.crop === crop)); prev(); }
    const f = e.target.closest('[data-frame]'); if (f) { frame = +f.dataset.frame; sh.body.querySelectorAll('[data-frame]').forEach(x => x.classList.toggle('on', +x.dataset.frame === frame)); prev(); }
  });
  sh.foot.querySelector('[data-ok]').onclick = async () => {
    const btn = sh.foot.querySelector('[data-ok]'); btn.disabled = true; btn.textContent = '올리는 중…';
    try {
      let blob = null;
      for (const side of S.mode === 'local' ? [1000, 800, 600] : [1400, 1100, 900, 700, 500]) { blob = await encode(bmp, crop, side); if (blob.size < (S.mode === 'local' ? 400_000 : 850_000)) break; }
      const name = M.uuid() + '.jpg', bytes = await blob.arrayBuffer();
      if (S.mode === 'cloud') await Sync.putPhoto(S.uid, name, bytes);
      else {
        const dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
        try { localStorage.setItem(LOCAL_PHOTO + name, dataUrl); } catch { toast('이 브라우저에 자리가 모자라요. 로그인하면 앱과 같은 곳에 저장돼요'); btn.disabled = false; btn.textContent = '넣기'; return; }
      }
      const p = pageById(page.id) || targetPage(); if (!p) return;
      const it = M.newItem('photo', { asset: name, frame, x: 0.5, y: 0.42, rot: frame === 2 ? M.r4(Math.random() * 8 - 4) : 0 });
      (p.items ||= []).push(it); S.sel = it.id; S.cur = p.id;
      rerender(p.id); changed(p.id); sh.close();
      scrollToPage(p.id);
    } catch (e) { console.error(e); toast('사진을 올리지 못했어요'); btn.disabled = false; btn.textContent = '넣기'; }
  };
}

// ════════ 속지 구성 바꾸기 (앱 PlanPicker, 2026-12-23 문쌤: 웹 메뉴에서 바로). 쓴 쪽은 그대로, 빈 틀만 더하고 빼요
export function planSheet() {
  const now0 = P.guess(S.pages, S.meta); let plan = { ...now0 }, busy = false;
  const sh = sheet('속지 구성', { wide: true, foot: true, done: '닫기' });
  const strip = c => `<div class="pstrip">${[...P.STRIP[c]].map(k => `<span class="${k}">${k.toUpperCase()}</span>`).join('')}<em>…</em></div>`;
  async function draw() {
    const d = await P.apply(S.pages, S.meta, S.book, plan, hasInk, { ids: false }), kept = S.pages.filter(p => P.written(p, hasInk)).length;
    const same = plan.combo === now0.combo && plan.from === now0.from && plan.to === now0.to && !!S.meta.plan;
    sh.body.innerHTML = `<div class="snote" style="margin:0 2px 10px">지금: ${esc(P.NAME[now0.combo])} · ${P.ymText(now0.from)} ~ ${P.ymText(now0.to)}</div>
      <div class="pcards">${P.ORDER.map(c => `<button class="pcard ${plan.combo === c ? 'on' : ''}" data-combo="${c}"><div class="pt"><b>${esc(P.NAME[c])}</b>${c === 1 ? '<span class="rec">추천</span>' : ''}<span class="grow"></span><span class="pc ${plan.combo === c ? 'on' : ''}"></span></div><div class="snote" style="margin:2px 0 0">${esc(P.NOTE[c])}</div>${strip(c)}</button>`).join('')}</div>
      <div class="grp-t">기간</div><div class="grp"><div class="srow" style="gap:10px;flex-wrap:wrap"><label class="pmon">시작 달<input type="month" data-pm="from" value="${plan.from}"></label><span style="font-size:18px;color:var(--sub)">~</span><label class="pmon">끝 달<input type="month" data-pm="to" value="${plan.to}"></label></div></div>
      <p class="snote">언제든 바꿀 수 있어요 · 쓴 내용은 그대로 남아요</p>
      <div class="grp-t">바뀌는 것</div><div class="grp"><div class="srow">${d.add === 0 && d.drop === 0 ? '없어요' : `빈 틀 ${d.add}장 더하기 · ${d.drop}장 빼기`}</div></div>
      <div class="grp-t">그대로인 것</div><div class="grp"><div class="srow" style="display:block;line-height:1.7">· 글 · 스티커 · 펜 · 사진이 있는 쪽 ${kept}장<br>· 달력 칸에 쓴 일정 · 메모 모두<br>· 노트 · 할 일 같은 다른 속지</div></div>
      ${plan.combo !== 1 ? '<p class="snote">데일리는 이번 달까지 먼저 넣고, 다음 달은 앱을 열면 그달에 저절로 더해요.</p>' : ''}`;
    sh.foot.innerHTML = `<div style="display:flex;align-items:center;gap:10px"><span class="grow snote" style="flex:1;margin:0">쓴 쪽은 지우지 않아요. 빈 틀만 더하고 빼요.</span><button class="sbtn main" data-plan-go ${same || busy ? 'disabled' : ''} style="font-size:17px;padding:9px 22px">${busy ? '바꾸는 중…' : '바꾸기'}</button></div>`;
  }
  draw();
  sh.body.addEventListener('click', e => { const c = e.target.closest('[data-combo]'); if (c) { plan.combo = +c.dataset.combo; draw(); } });
  sh.body.addEventListener('change', e => {
    const f = e.target.dataset.pm; if (!f || !/^\d{4}-\d{2}$/.test(e.target.value)) return;
    plan[f] = e.target.value;
    if (plan.to < plan.from) { if (f === 'from') plan.to = plan.from; else plan.from = plan.to; }
    const [fy, fm] = P.ymOf(plan.from), [ty, tm] = P.ymOf(plan.to);      // 5년이 넘으면 반대쪽을 당겨요
    if (ty * 12 + tm - fy * 12 - fm >= 60) { if (f === 'from') { const x = fy * 12 + fm - 1 + 59; plan.to = `${Math.floor(x / 12)}-${String(x % 12 + 1).padStart(2, '0')}`; } else { const x = ty * 12 + tm - 1 - 59; plan.from = `${Math.floor(x / 12)}-${String(x % 12 + 1).padStart(2, '0')}`; } }
    draw();
  });
  sh.foot.addEventListener('click', async e => {
    if (!e.target.closest('[data-plan-go]') || busy) return;
    busy = true; draw();
    try {
      const d = await P.apply(S.pages, S.meta, S.book, plan, hasInk);
      const have = new Set(S.pages.map(p => p.id)), add = d.added.filter(p => !have.has(p.id));
      for (const [p, f, v] of d.stamp) { p[f] = v; if (!d.removed.includes(p.id)) changed(p.id); }
      const ok = await orderEdit(d.out, { added: add, removed: d.removed });
      if (ok !== false) await metaEdit(m => { m.plan = { combo: plan.combo, from: plan.from, to: plan.to }; });
      toast(ok === false ? '저장하지 못했어요 · 새로고침해 주세요' : `속지 구성을 바꿨어요 · 빈 틀 ${d.add}장 더하고 ${d.drop}장 뺐어요`);
      sh.close();
    } catch (err) { console.error(err); toast('속지 구성을 바꾸지 못했어요'); busy = false; draw(); }
  });
}

// ════════ 메모 (2026-12-23 문쌤): 메뉴에서 쓰면 다이어리 맨 뒤 노트 속지(lined)에 날짜와 함께 들어가요.
//  이 기기에서 지난번에 메모를 넣은 노트 쪽이 남아 있고 줄이 남으면 그 아래에 이어서, 아니면 새 노트 쪽을 맨 뒤에 넣어요.
const MEMO_KEY = () => 'dakku-web-memo-page-' + (S.book || 'main'), MEMO_WRAP = 28;
function memoLines(text) {
  const t = M.today(), wd = '일월화수목금토'[t.getUTCDay()], out = [`${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일 (${wd}) 메모`];
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    let l = raw.trimEnd(); if (!l) { out.push(''); continue; }
    while (l.length > MEMO_WRAP) { let k = l.lastIndexOf(' ', MEMO_WRAP); if (k < MEMO_WRAP * 0.5) k = MEMO_WRAP; out.push(l.slice(0, k).trimEnd()); l = l.slice(k).trimStart(); }
    out.push(l);
  }
  while (out.length > 1 && out[out.length - 1] === '') out.pop();
  return out;
}
async function putMemo(text) {
  const add = memoLines(text), cap = (M.slotsOf('lined') || []).length || 27;
  let p = pageById(localStorage.getItem(MEMO_KEY()) || '');
  if (p && p.kind === 'lined') {
    const l = (p.lines || []).slice(); while (l.length && l[l.length - 1] === '') l.pop();
    if (l.length + (l.length ? 1 : 0) + add.length <= cap) {
      p.lines = l.length ? l.concat([''], add) : add; changed(p.id); rerender(p.id); return p;
    }
  }
  const o = M.insertPages(S.meta, S.pages, 'lined', 1, S.pages.length - 1), np = o.added[0];
  np.lines = add.slice(0, cap);
  await orderEdit(o.pages, { added: o.added });
  localStorage.setItem(MEMO_KEY(), np.id);
  return np;
}
export function memoSheet() {
  const sh = sheet('메모', { wide: true, foot: true, done: '닫기' });
  sh.body.innerHTML = `<div class="snote" style="margin:2px 2px 10px">쓴 글은 다이어리 맨 뒤 노트 속지에 날짜와 함께 들어가요. 다음 메모는 같은 쪽 아래에 이어서, 쪽이 차면 새 노트 쪽에 넣어요.</div>
    <textarea class="memo" data-memo-new placeholder="떠오른 생각, 장 볼 것, 들은 말 …" style="min-height:300px"></textarea>
    <div data-memo-last class="snote" style="margin:10px 2px 0"></div>`;
  sh.foot.innerHTML = `<div style="display:flex;align-items:center;gap:10px"><span class="grow snote" style="flex:1;margin:0">Ctrl · ⌘ + Enter 로도 넣어요</span><button class="sbtn main" data-memo-go style="font-size:17px;padding:9px 22px">다이어리에 넣기</button></div>`;
  const ta = sh.body.querySelector('[data-memo-new]'), last = sh.body.querySelector('[data-memo-last]'), go = sh.foot.querySelector('[data-memo-go]');
  setTimeout(() => ta.focus(), 50);
  const run = async () => {
    const v = ta.value; if (!v.trim()) { ta.focus(); return; }
    go.disabled = true;
    try {
      const p = await putMemo(v), n = S.pages.findIndex(x => x.id === p.id) + 1;
      ta.value = ''; ta.focus();
      last.innerHTML = `${n}쪽 노트에 넣었어요 · <button class="sbtn" data-memo-see="${esc(p.id)}" style="padding:3px 12px">그 쪽 보기</button>`;
      toast(`메모를 ${n}쪽에 넣었어요`);
    } catch (e) { console.error(e); toast('메모를 넣지 못했어요'); }
    go.disabled = false;
  };
  go.addEventListener('click', run);
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.isComposing) { e.preventDefault(); run(); } });
  last.addEventListener('click', e => { const b = e.target.closest('[data-memo-see]'); if (b) { sh.close(); scrollToPage(b.dataset.memoSee); } });
}

// ════════ 대시보드 설정 (메뉴 › 대시보드): 모양 · 움직이는 그림 · 작은 칸 고르기 · 날씨 도시. 이 브라우저에만 (앱과 따로)
export function dashSheet() {
  const sh = sheet('대시보드', { done: '닫기', foot: true });      // 메뉴 오른쪽 칸에 열리게 먼저 (import 를 기다리면 따로 뜬 창이 돼요)
  sh.body.classList.add('dset');
  let D;
  import('./dash.js').then(m => { D = m; draw(); });
  function draw() {
    const on = D.tilesOn();
    sh.body.innerHTML = `<div class="grp-t">모양</div>${D.lookGrid()}
      <div class="grp-t">움직임</div><div class="grp"><div class="srow"><span class="grow">그림 살랑살랑 움직이기<br><small style="color:var(--sub)">끄면 인사하는 친구 · 펫 그림이 가만히 있어요</small></span><input type="checkbox" data-d="move" ${D.still() ? '' : 'checked'}></div></div>
      <div class="grp-t">작은 칸 <small style="color:var(--sub)">${on.length} / ${D.TILES.length}개 · 바로가기는 늘 있어요</small></div><div class="grp dtl">${D.TILES.map(([k, n]) => `<label class="srow"><span class="grow">${esc(n)}</span><input type="checkbox" data-tile="${k}" ${on.includes(k) ? 'checked' : ''}></label>`).join('')}</div>
      <div class="grp-t">날씨 도시</div><div class="grp"><div class="srow"><span class="grow">고른 도시의 날씨만 받아요<br><small style="color:var(--sub)">내 위치는 쓰지 않아요</small></span><select data-d="city">${D.CITIES.map(([c]) => `<option ${c === D.cityNow() ? 'selected' : ''}>${c}</option>`).join('')}</select></div></div>
      <div class="grp-t">열기</div><div class="grp"><div class="srow"><span class="grow">3분 동안 손대지 않으면 저절로 열기</span><input type="checkbox" data-d="auto" ${D.auto() ? 'checked' : ''}></div></div>
      <p class="snote">모양 · 작은 칸은 이 브라우저에만 기억해요. 앱은 앱대로 따로 골라요.</p>`;
  }
  sh.foot.innerHTML = `<div style="display:flex;justify-content:flex-end"><button type="button" class="sbtn main" data-d="open" style="font-size:17px;padding:9px 22px">대시보드 열기</button></div>`;
  sh.foot.addEventListener('click', e => { if (e.target.closest('[data-d="open"]')) { sh.close(); openDash(); } });
  sh.body.addEventListener('click', e => {
    const l = e.target.closest('[data-look]'); if (l && D) { D.setLook(+l.dataset.look); draw(); return; }
  });
  sh.body.addEventListener('change', e => {
    const t = e.target, d = t.dataset.d; if (!D) return;
    if (t.dataset.tile) { D.setTiles([...sh.body.querySelectorAll('[data-tile]:checked')].map(x => x.dataset.tile)); draw(); }
    if (d === 'move') D.setStill(!t.checked);
    if (d === 'city') D.setCity(t.value);
    if (d === 'auto') D.setAuto(t.checked);
  });
}

// ════════ 메뉴 (위쪽 '메뉴'). 넓은 화면은 왼쪽 세로 메뉴 + 오른쪽 넓은 칸, 휴대폰은 단추 칸
const MENU = () => {
  const bal = M.balance(S.meta);
  // 순서 (2026-12-23 문쌤): 속지 구성 · 목차 · 메모 · 중요한 일정 · 나머지. 사진 넣기는 아래 글 쓰기 막대에만
  return [['plan', ICON.plan, '속지 구성', P.NAME[P.guess(S.pages, S.meta).combo]], ['index', ICON.list, '목차', `${S.pages.length}쪽`], ['memo', ICON.memo, '메모', '노트 속지에 들어가요'], ['events', ICON.cal, '중요한 일정', '디데이'],
    ['add', ICON.add, '속지 넣기', ''], ['shop', ICON.shop, '상점', S.meta.wallet ? `연필 ${bal}개` : ''], ['shelf', ICON.shelf, '책장', ''],
    ['print', ICON.print, '인쇄 · PDF', '모든 쪽'], ['dash', ICON.dash, '대시보드', '모양 · 작은 칸']];
};
const MENU_RUN = { plan: () => planSheet(), memo: () => memoSheet(), add: () => addPageSheet(Math.max(-1, idx(targetPage() || { id: '' }))), index: indexSheet, events: eventsSheet, photo: () => addPhoto(), shop: shopSheet, shelf: shelfSheet, print: printAll, dash: () => dashSheet(), settings: settingsSheet };
const MENU_PANE = new Set(['plan', 'memo', 'add', 'index', 'events', 'shop', 'shelf', 'dash']);    // 오른쪽 칸에 여는 것 (나머지는 메뉴를 닫고 바로)
let menuLast = 'plan';
export function mainMenu() {
  const split = innerWidth >= 760;
  const sh = sheet('메뉴', { done: '닫기', wide: split, onClose: () => pane?.__cur?.close(true) });
  let pane = null;
  if (!split) {
    sh.body.innerHTML = `<div class="tiles">${MENU().map(([a, ic, n, sub]) => tile(a, ic, n, sub)).join('')}</div>`;
    sh.body.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; sh.close(); MENU_RUN[a]?.(); });
    return;
  }
  sh.el.querySelector('.sh').classList.add('split');
  sh.body.innerHTML = `<nav class="mnav">${MENU().map(([a, ic, n, sub]) => `<button type="button" data-a="${a}">${ic}<span>${esc(n)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`).join('')}</nav><section class="mpane"></section>`;
  pane = sh.body.querySelector('.mpane'); pane.__menu = sh;
  const pick = a => {
    if (!MENU_PANE.has(a)) { sh.close(); MENU_RUN[a]?.(); return; }
    menuLast = a;
    sh.body.querySelectorAll('.mnav button').forEach(b => b.classList.toggle('on', b.dataset.a === a));
    paneNext = pane; try { MENU_RUN[a](); } finally { paneNext = null; }
  };
  sh.body.querySelector('.mnav').addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) pick(a); });
  pick(menuLast);
}

// ════════ 상점 · 연필 (Shop.swift · Wallet.swift). 산 것은 지갑 owned 에 '그때 값'으로 (앱과 같은 합치기: 큰 값)
export const SHOP_PATTERNS = [[10, '잔꽃', 80], [11, '별', 80], [12, '눈송이', 80], [13, '물결', 100], [14, '잎사귀', 100], [15, '하트', 100]].map(([p, n, c]) => ({ id: 'pat_' + p, name: n, price: c, pattern: p }));
const owned = id => ((S.meta.wallet || {}).owned || {})[id] != null;
export function shopSheet() {
  const sh = sheet('상점', { wide: true, done: '닫기' });
  let ask = null;
  const canBuy = () => S.mode === 'cloud' && !S.book || S.demo;
  function draw() {
    const w = S.meta.wallet, bal = M.balance(S.meta), gift = !owned('gift_pack');
    let h = `<div class="grp" style="padding:16px 18px"><div style="display:flex;align-items:center;gap:10px"><span class="coin"><i style="width:30px;height:30px"></i></span><span style="font-size:30px">${bal}개</span></div>
      <p class="snote">다이어리에 쓰면 저절로 쌓여요. 10글자나 펜 10획에 1개, 다 한 일을 체크하면 2개, 그날 처음 쓰면 5개, 7일 이어 쓰면 20개를 더 받아요. 연필은 앱에서 쓴 만큼 쌓여요.</p>
      ${!canBuy() ? `<p class="snote" style="color:var(--deep)">${S.book ? '연필은 첫 다이어리에 모여요. 책장에서 첫 다이어리를 펴면 살 수 있어요.' : '로그인하면 앱에서 모은 연필로 살 수 있어요.'}</p>` : ''}</div>`;
    if (gift && w) h += `<div class="grp" style="background:rgba(142,216,236,.35);padding:14px 16px;font-size:15px">첫 판은 선물이에요. 마음에 드는 스티커 판 하나를 골라 무료로 받으세요.</div>`;
    if (ask) {
      const g = ask, free = gift && !g.pattern;
      h += `<div class="grp" style="padding:16px;border:2px solid var(--water)"><div style="font-size:18px">${esc(g.name)} ${g.pattern ? '무늬' : '스티커 판'}</div>
        <p class="snote">${free ? '첫 판 선물은 한 판만 고를 수 있어요. 이 판으로 받을까요?' : `지금 ${bal}개 있고, 사면 ${bal - g.price}개가 남아요.`}</p>
        <div style="display:flex;gap:8px;justify-content:flex-end"><button class="sbtn" data-no>다음에</button><button class="sbtn main" data-yes>${free ? '선물로 받기' : `연필 ${g.price}개로 사기`}</button></div></div>`;
    }
    const card = g => {
      const own = owned(g.id), free = gift && !g.pattern && !!w, can = canBuy() && (free || bal >= g.price);
      return `<div class="good">${g.pattern ? `<div class="pat" style="background-image:${patternUrl(g.pattern, 'rgba(74,59,54,.26)', 22)};background-size:${patternSize(g.pattern, '100%', 22)}"></div>` : `<img src="${M.img(g.cover)}" alt="${esc(g.name)} 크게 보기" data-peek="${g.id}" loading="lazy">`}
        <div class="nm">${esc(g.name)}</div><div class="bt">${g.pattern ? '' : `<span>${g.files.length}장</span>`}<span style="flex:1"></span>${own ? '<span style="color:var(--deep)">있어요</span>' : `<button class="sbtn ${can ? 'main' : ''}" data-buy="${g.id}" ${can ? '' : 'disabled'} style="padding:5px 12px"><span class="coin">${free ? '무료' : `<i></i>${g.price}`}</span></button>`}</div>
        ${!own && canBuy() && !free && bal < g.price ? `<div class="snote" style="margin:0">${g.price - bal}개 더 모으면 살 수 있어요</div>` : ''}</div>`;
    };
    // 2026-12-23 문쌤: 무늬가 스티커 판 맨 아래라 있는 줄 몰랐어요 → 위로
    h += `<div class="grp-t" style="font-size:18px;color:var(--ink)">종이 무늬 <small class="snote">표지와 속지 종이에 깔아요. 종이 창에서도 골라요</small></div><div class="goods">${SHOP_PATTERNS.map(card).join('')}</div>`;
    h += `<div class="grp-t" style="font-size:18px;color:var(--ink)">스티커 판 <small class="snote">${esc(M.liveText('shop.packs', '한 판에 200장, 누르면 크게 보여요'))}</small></div><div class="goods">${M.packGoods().map(card).join('')}</div>`;
    h += '<p class="snote" style="text-align:center">연필은 쓰면서 모으는 것이라 돈으로 살 수 없어요.</p>';
    sh.body.innerHTML = h;
    if (ask) sh.body.scrollTop = 0;
  }
  draw();
  sh.body.addEventListener('click', async e => {
    const pk = e.target.closest('[data-peek]'); if (pk) { const g = M.packGoods().find(x => x.id === pk.dataset.peek); const v = sheet(g.name, { wide: true, done: '닫기' }); v.body.innerHTML = `<img src="${M.img(g.cover)}" style="width:100%;border-radius:12px" alt="">`; return; }
    const b = e.target.closest('[data-buy]'); if (b) { ask = [...M.packGoods(), ...SHOP_PATTERNS].find(x => x.id === b.dataset.buy); draw(); return; }
    if (e.target.closest('[data-no]')) { ask = null; draw(); return; }
    if (e.target.closest('[data-yes]') && ask) {
      const g = ask; ask = null;
      const ok = await buy(g);
      toast(ok ? (g.pattern ? `${g.name} 무늬가 생겼어요` : `${g.name} 판이 스티커 서랍에 생겼어요`) : '사지 못했어요 (연필이 모자라거나 이미 있어요)');
      draw();
    }
  });
}
/** 사기: 서버 지갑을 방금 읽어 → 남은 연필을 다시 셈 → owned 에 한 칸만 더해요 (earned 는 건드리지 않아요) */
export function buy(g) {
  const fn = m => {
    const w = m.wallet; if (!w) return false;
    w.owned ||= {}; if (w.owned[g.id] != null) return false;
    const free = w.owned.gift_pack == null && !g.pattern;
    if (free) { w.owned[g.id] = 0; w.owned.gift_pack = 0; return; }
    if (M.balance(m) < g.price) return false;
    w.owned[g.id] = g.price;
  };
  if (S.demo) { const r = fn(S.meta); return Promise.resolve(r !== false); }
  if (S.mode !== 'cloud' || S.book) return Promise.resolve(false);
  return metaEdit(fn, { wallet: true }).then(ok => ok && owned(g.id));
}

// ════════ 책장 (Shelf.swift): 서버에 있는 다이어리 여러 권 — 펴 보기 · 쓰기. 새 권 만들기는 앱에서 (연필 500개 · 속지 구성)
export async function shelfSheet() {
  const sh = sheet('책장', { done: '닫기' });
  if (S.mode !== 'cloud' && !S.book) { sh.body.innerHTML = '<div class="grp" style="padding:16px">로그인하면 앱의 책장(다이어리 여러 권)이 여기에도 보여요. 지금은 이 브라우저 다이어리 한 권이에요.</div>'; return; }
  sh.body.innerHTML = '<p class="snote">책장을 여는 중…</p>';
  try {
    const main = S.book ? (await Sync.getMeta(S.uid))?.meta : S.meta;
    const books = [{ id: null, meta: main || {} }].concat(await Sync.listBooks(S.uid));
    sh.body.innerHTML = `<div class="goods" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">${books.map(b => `<button class="good" data-book="${b.id || ''}" style="cursor:pointer;align-items:center;${(b.id || null) === S.book ? 'border:2px solid var(--ink)' : ''}">
      <div class="paper cover" style="width:110px;border-radius:9px;pointer-events:none">${coverBase(b.meta)}</div><span class="nm" style="text-align:center">${esc(b.meta.title || '나의 다이어리')}</span><span class="snote" style="margin:0">${b.id ? '' : '첫 다이어리 · '}${(b.meta.order || []).length}쪽${(b.id || null) === S.book ? ' · 지금' : ''}</span></button>`).join('')}</div>
      <p class="snote">새 다이어리는 앱의 설정 › 책장에서 만들어요 (연필 500개). 만든 다이어리는 여기에도 보여요.</p>`;
  } catch (e) { console.error(e); sh.body.innerHTML = '<p class="snote">책장을 열지 못했어요. 인터넷을 확인해 주세요.</p>'; }
  sh.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-book]'); if (!b) return;
    const id = b.dataset.book || null; if (id === S.book) return sh.close();
    sh.close(); await flushNow(); await metaIdle();
    S.book = id; S.sel = null; S.editing = null;
    try { await useCloud(S.uid); scrollTo(0, 0); toast(`${S.meta.title || '다이어리'}를 폈어요`); } catch (err) { console.error(err); toast('다이어리를 열지 못했어요'); }
  });
}

// ════════ 내보내기: 한 쪽 그림(PNG) · 모든 쪽 인쇄 · PDF
async function printAll() {
  S.sel = null; renderAll();
  toast('인쇄 창에서 "PDF로 저장"을 고르면 PDF 가 돼요');
  await picsReady();          // 펜 그림 · 사진 · 내 스티커를 받은 뒤에
  setTimeout(() => print(), 400);
}
const toData = async url => { const b = await (await fetch(url)).blob(); return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); };
async function fontFaces(families, text) {
  let css = '';
  if (families.has('OngleipUnz')) css += `@font-face{font-family:'OngleipUnz';src:url(${await toData('https://cdn.jsdelivr.net/gh/projectnoonnu/2406-1@1.0/Ownglyph_UNZ-Rg.woff2')}) format('woff2');}`;
  const g = [...families].filter(f => M.GOOGLE_FAMILIES.includes(f));
  if (!g.length) return css;
  const codes = [...new Set([...text].map(c => c.codePointAt(0)))];
  const src = await (await fetch('https://fonts.googleapis.com/css2?' + g.map(f => 'family=' + f.replace(/ /g, '+')).join('&') + '&display=swap')).text();
  for (const b of src.split('@font-face').slice(1)) {
    const m = /url\((https:[^)]+)\)/.exec(b), r = /unicode-range:\s*([^;]+);/.exec(b); if (!m) continue;
    if (r) {        // 이 쪽에 쓴 글자가 든 조각만
      const rs = r[1].split(',').map(x => x.trim().replace(/^U\+/i, '')).map(x => { const [a, z] = x.split('-'); return [parseInt(a.replace(/\?/g, '0'), 16), parseInt((z || a).replace(/\?/g, 'F'), 16)]; });
      if (!codes.some(c => rs.some(([a, z]) => c >= a && c <= z))) continue;
    }
    try { css += '@font-face' + b.replace(m[1], await toData(m[1])); } catch { }
  }
  return css;
}
export async function exportPng(p) {
  const sec = document.querySelector(`section[data-id="${p.id}"]`); if (!sec) return;
  toast('그림을 만드는 중…');
  try {
    const prevSel = S.sel; if (prevSel) { S.sel = null; rerender(p.id); }
    await picsReady([p]);       // 펜 그림 · 사진 · 내 스티커가 종이에 들어온 뒤에
    const paper = document.querySelector(`section[data-id="${p.id}"] .paper`);
    const W = 800, H = Math.round(W * paper.offsetHeight / paper.offsetWidth);
    const clone = paper.cloneNode(true);
    clone.style.width = W + 'px'; clone.style.boxShadow = 'none'; clone.style.borderRadius = '0';
    clone.querySelectorAll('.inknote').forEach(n => n.remove());
    for (const im of clone.querySelectorAll('img')) { try { im.src = await toData(im.src); } catch { im.remove(); } }
    const fams = new Set(['OngleipUnz']);
    for (const el of [paper, ...paper.querySelectorAll('*')]) { const f = getComputedStyle(el).fontFamily; f.split(',').forEach(x => fams.add(x.trim().replace(/^["']|["']$/g, ''))); }
    const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n') + await fontFaces(fams, paper.textContent || '');
    const html = `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${new XMLSerializer().serializeToString(clone)}</div>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%">${html}</foreignObject></svg>`;
    const perr = new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror');
    if (perr) throw new Error('svg: ' + perr.textContent.slice(0, 200));
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode(); await new Promise(r => setTimeout(r, 300));
    const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
    const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(img, 0, 0, W, H);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `DAKKU-${idx(p) + 1}쪽.png`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (prevSel) { S.sel = prevSel; rerender(p.id); }
    window.__lastExport = blob;
    toast('그림으로 저장했어요');
  } catch (e) { console.error(e); toast('그림을 만들지 못했어요. 인쇄 · PDF 를 써 주세요'); }
}

// ════════ 표지: 제목 · 작은 글 · 색 · 무늬 · 꾸밈 (Onboarding.swift CoverEditor). 설정과 표지 창이 같이 써요
function coverRows() {
  const m = S.meta, cv = m.cover || {};
  return `<div class="srow"><span class="lab" style="min-width:64px">제목</span><input type="text" data-m="title" value="${esc(m.title || '')}" placeholder="나의 다이어리"></div>
      <div class="srow"><span class="lab" style="min-width:64px">작은 글</span><input type="text" data-m="subtitle" value="${esc(m.subtitle || '')}" placeholder="예: 2027"></div>
      <div class="srow" style="flex-wrap:wrap"><span class="lab" style="min-width:64px">표지 색</span><span class="dots">${M.COVER_COLORS.map((c, i) => `<button class="cdot ${(cv.color || 0) === i ? 'on' : ''}" data-cv="color" data-v="${i}" style="background:${c}"></button>`).join('')}</span></div>
      <div class="srow" style="flex-wrap:wrap"><span class="lab" style="min-width:64px">무늬</span><span class="chips">${['무지', '체크', '도트', '줄무늬', '모눈'].map((n, i) => [i, n]).concat(ownedPatterns().map(g => [g.pattern, g.name])).map(([i, n]) => `<button class="chip ${(cv.pattern || 0) === i ? 'on' : ''}" data-cv="pattern" data-v="${i}">${esc(n)}</button>`).join('')}</span></div>
      <div class="srow" style="flex-wrap:wrap"><span class="lab" style="min-width:64px">제목 꾸밈</span><span class="chips">${['글만', '흰 라벨', '마스킹테이프'].map((n, i) => `<button class="chip ${(cv.label || 0) === i ? 'on' : ''}" data-cv="label" data-v="${i}">${n}</button>`).join('')}</span></div>
      <div class="srow" style="flex-wrap:wrap"><span class="lab" style="min-width:64px">테두리</span><span class="chips">${['없음', '박스', '위아래 줄', '따옴표'].map((n, i) => `<button class="chip ${(cv.frame || 0) === i ? 'on' : ''}" data-cv="frame" data-v="${i}">${n}</button>`).join('')}</span></div>
      <div class="srow" style="flex-wrap:wrap"><span class="lab" style="min-width:64px">제목 글씨</span><span class="chips">${TITLE_FONTS.map(f => `<button class="chip ${(cv.font || M.UNZ) === f ? 'on' : ''}" data-cvf="${f}" style="font-family:${esc(M.fontCss(f))};font-size:17px">${esc((m.title || '다이어리').slice(0, 5))}</button>`).join('')}</span></div>`;
}
/** 표지 칸들이 움직이게. 돌려주는 것 = 쓰던 제목을 바로 저장하는 함수 */
function bindCover(sh, draw) {
  const wait = {}; let t;
  const flush = () => { clearTimeout(t); const w = Object.entries(wait); if (!w.length) return; for (const k in wait) delete wait[k]; metaEdit(m => { for (const [k, v] of w) m[k] = v; }); renderAll(); };
  const cover = f => { flush(); metaEdit(m => { m.cover = Object.assign(COVER0(), m.cover || {}); f(m.cover); }); renderAll(); draw(); };
  sh.body.addEventListener('input', e => { const k = e.target.dataset.m; if (k) { S.meta[k] = wait[k] = e.target.value; clearTimeout(t); t = setTimeout(flush, 700); rerender('cover'); } });
  sh.body.addEventListener('click', e => {
    const c = e.target.closest('[data-cv]'); if (c) { const k = c.dataset.cv, v = +c.dataset.v; return cover(x => { if (k === 'frame' && v === 0) delete x.frame; else x[k] = v; }); }
    const f = e.target.closest('[data-cvf]'); if (f) return cover(x => { x.font = f.dataset.cvf; });
  });
  return flush;
}
export function coverSheet() {
  let flush = () => {};
  const sh = sheet('표지', { done: '다 됐어요', onClose: () => flush() });
  const draw = () => { sh.body.innerHTML = `<div class="grp">${coverRows()}</div><p class="snote">스티커 · 글 · 사진은 이 창을 닫고 아래 단추로 붙여요. 붙인 것은 끌어서 옮기고, 모서리 손잡이로 돌리거나 크기를 바꿔요.</p>`; };
  draw(); flush = bindCover(sh, draw);
}

// ════════ 설정 (Settings.swift 중 웹에서 쓸 수 있는 것)
export function settingsSheet() {
  const sh = sheet('설정', { done: '닫기' });
  const COLS = ['#4a3b36', '#d65c54', '#e07a9a', '#f0a040', '#5a9a6a', '#5484c4', '#8a6ac0'];
  async function draw() {
    const m = S.meta, cv = m.cover || {}, u = S.user;
    const looks = (await import('./dash.js')).LOOKS || [];
    const look = +(localStorage.getItem('dakku-web-dash-look') || 0), auto = localStorage.getItem('dakku-web-rest') !== 'off';
    const tc = localStorage.getItem('dakku-web-textColor') || '#4a3b36';
    const LOGIN = [['kakao', '카카오로 로그인', 'kakao'], ['apple', 'Apple로 로그인', 'apple'], ['google', 'Google로 로그인', '']];
    let h = `<div class="grp-t">내 계정</div><div class="grp">${u
      ? `<div class="srow"><span class="grow">${esc(Sync.kindName(Sync.kindOf(u)))}로 로그인했어요<br><small style="color:var(--sub)">앱과 같은 다이어리를 보고 있어요. 고친 것은 2초 뒤 저절로 저장돼요.</small></span><button class="sbtn" data-a="logout">로그아웃</button></div>`
      : `<div class="srow" style="flex-direction:column;align-items:stretch;gap:0"><span class="snote" style="margin:0 0 4px">앱에서 쓰던 계정으로 들어오면 같은 다이어리가 보여요. 로그인하지 않으면 이 브라우저에만 저장돼요.</span>${LOGIN.map(([k, n, c]) => `<button class="lbtn ${c}" data-login="${k}" type="button">${$(`#loginOut [data-k="${k}"]`)?.querySelector('svg, img')?.outerHTML || ''}${n}</button>`).join('')}<div class="snote" data-lerr style="color:#b4473f;margin:6px 0 0"></div></div>`}</div>`;
    h += `<div class="grp-t">내 다이어리</div><div class="grp">
      ${coverRows()}
      <div class="srow"><span class="grow">책장 · 다이어리 여러 권</span><button class="sbtn" data-a="shelf">열기</button></div></div>`;
    h += `<div class="grp-t">속지 구성</div><div class="grp">
      <div class="srow"><span class="grow">먼슬리 시작 요일</span><select data-mb="monStart"><option value="0" ${m.monStart ? '' : 'selected'}>일요일</option><option value="1" ${m.monStart ? 'selected' : ''}>월요일</option></select></div>
      <div class="srow"><span class="grow">먼슬리 날짜</span><select data-mb="monBlank"><option value="0" ${m.monBlank ? '' : 'selected'}>넣기</option><option value="1" ${m.monBlank ? 'selected' : ''}>비워 두기</option></select></div></div>
      <p class="snote">시작 요일 · 날짜는 모든 먼슬리에 함께 적용돼요. 먼슬리 · 위클리 · 데일리 구성과 시작 달 ~ 끝 달은 메뉴 › 속지 구성에서 바꿔요.</p>`;
    h += `<div class="grp-t">종이 · 글씨</div><div class="grp">
      <div class="srow"><span class="grow">새 속지는 그때그때 다른 색으로</span><input type="checkbox" data-mb="autoPaper" ${m.autoPaper ? 'checked' : ''}></div>
      ${m.autoPaper ? '' : `<div class="srow"><span class="grow">새 속지 종이 색</span><select data-mi="fixedPaper">${M.CAT.papers.map(([n], i) => `<option value="${i}" ${(m.fixedPaper ?? 1) === i ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`}
      <div class="srow"><span class="grow">새 글 글씨체</span><select data-font>${M.CAT.fonts.map(f => `<option value="${esc(f.file)}" ${f.file === (m.favFonts || [])[0] ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></div>
      <div class="srow"><span class="grow">새 글 색 (이 브라우저)</span><span class="dots">${COLS.map(c => `<button class="cdot ${tc === c ? 'on' : ''}" data-tc="${c}" style="background:${c};width:24px;height:24px"></button>`).join('')}</span></div></div>`;
    h += `<div class="grp-t">대시보드</div><div class="grp">
      <div class="srow"><span class="grow">3분 쉬면 저절로 뜨기</span><input type="checkbox" data-rest ${auto ? 'checked' : ''}></div>
      <div class="srow"><span class="grow">모양</span><select data-look>${looks.map((l, i) => `<option value="${i}" ${i === look ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></div>
      <div class="srow"><span class="grow">지금 보기</span><button class="sbtn" data-a="dash">열기</button></div></div>`;
    h += `<div class="grp-t">도움</div><div class="grp"><div class="srow"><a class="grow" href="/dakku/guide/" target="_blank" rel="noopener">사용 설명서</a></div><div class="srow"><a class="grow" href="/dakku/privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a></div></div>
      <p class="snote">펜 그림 · 사진으로 스티커 만들기 · 잠금 · 위젯은 아이폰 · 아이패드 DAKKU 앱에서 해요.</p>`;
    sh.body.innerHTML = h;
  }
  draw();
  const flushCover = bindCover(sh, draw);
  sh.body.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.mb) { const k = t.dataset.mb, v = t.type === 'checkbox' ? t.checked : t.value === '1'; metaEdit(m => { m[k] = v; }); renderAll(); draw(); }
    if (t.dataset.mi) { const k = t.dataset.mi, v = +t.value; metaEdit(m => { m[k] = v; }); }
    if (t.dataset.font != null) { const f = t.value; metaEdit(m => { const l = (m.favFonts || []).filter(x => x !== f); l.unshift(f); m.favFonts = l.slice(0, Math.max(5, (m.favFonts || []).length)); }); renderAll(); }
    if (t.dataset.rest != null) localStorage.setItem('dakku-web-rest', t.checked ? 'on' : 'off');
    if (t.dataset.look != null) localStorage.setItem('dakku-web-dash-look', t.value);
  });
  sh.body.addEventListener('click', e => {
    const tc = e.target.closest('[data-tc]'); if (tc) { localStorage.setItem('dakku-web-textColor', tc.dataset.tc); draw(); return; }
    const lg = e.target.closest('[data-login]');
    if (lg) { Sync.signIn(lg.dataset.login).then(err => { if (err) { const el = sh.body.querySelector('[data-lerr]'); if (el) el.textContent = err; } else sh.close(); }); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;

    if (a === 'logout') { sh.close(); $('#logoutBtn').click(); }
    if (a === 'shelf') { sh.close(); shelfSheet(); }
    if (a === 'dash') { sh.close(); openDash(); }
  });
  sh.el.querySelector('[data-x]').addEventListener('click', flushCover);
}
const TITLE_FONTS = [M.UNZ, 'font_Gaegu-Bold.ttf', 'font_Jua.ttf', 'font_GamjaFlower-Regular.ttf', 'font_YeonSung-Regular.ttf', 'font_KirangHaerang-Regular.ttf', 'font_SingleDay-Regular.ttf', 'font_Dongle-Regular.ttf', 'font_GowunBatang-Regular.ttf', 'font_NanumMyeongjo-Regular.ttf', 'font_Gugi-Regular.ttf'];

export { closeAll, status };
