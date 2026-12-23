// DAKKU 웹 — 넓은 화면의 왼쪽 쪽 목록 · 오른쪽 목차 띠 (앱 DiaryView.thumbs · rail, 2026-12-23 문쌤: 웹에서 안 보였어요)
// 왼쪽: 표지 + 쪽 미리보기(보일 때만 그려요) · 누르면 그 쪽으로 · 맨 끝에 넣기
// 오른쪽: 표지 → 2027(계획) → 먼슬리 · 위클리 · 데일리 → 나머지 묶음. 날짜 묶음은 오늘과 가까운 쪽으로, 나머지는 그 묶음의 다음 쪽으로
import * as M from './model.js';
import { pageBase, coverBase, patternUrl, patternSize, esc } from './render.js';
import { S, targetPage } from './app.js';

const $ = s => document.querySelector(s);
const TW = 84;

function railGroup(k) {
  if (k === 'year_cal') return '연간';      // 2026-12-23 문쌤: 연력을 지우면 '2027' 띠도 없어지게 (나머지 계획 속지는 '계획' 띠)
  if (k === 'monthly' || k === 'monthly_side' || k === 'monthly_blank') return '먼슬리';
  if (k.startsWith('weekly')) return '위클리';
  if (M.isDaily(k)) return '데일리';
  return (M.CAT?.pages || []).find(p => p.key === k)?.group || '';
}
const railName = g => ({ 날짜: '달력', 연간: String(M.baseYear(S.meta)), '빈 속지': '노트' })[g] || g;

function goTo(id) {
  S.cur = id === 'cover' ? null : id;
  const s = document.querySelector(`section[data-id="${id}"]`);
  if (s) scrollTo({ top: s.getBoundingClientRect().top + scrollY - 64, behavior: 'smooth' });
  setTimeout(mark, 450);
}
/** 오늘과 가장 가까운 먼슬리(이번 달) · 위클리(이번 주) · 데일리(오늘) 쪽 */
function nearest(g) {
  const t = M.today(), target = g === '먼슬리' ? Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) : g === '위클리' ? +M.monday(t) : +t;
  let best = null, bd = Infinity;
  for (const p of S.pages) {
    if (railGroup(p.kind) !== g) continue;
    let d;
    if (g === '먼슬리') { const [y, m] = M.monthOf(S.pages, S.meta, p.id); d = Date.UTC(y, m - 1, 1); }
    else if (g === '위클리') d = +M.weekOf(S.pages, S.meta, p.id); else d = +M.dayOf(S.pages, p.id);
    const gap = Math.abs(d - target); if (gap < bd) { bd = gap; best = p.id; }
  }
  return best;
}
function curId() {
  const cv = document.querySelector('section[data-id="cover"]')?.getBoundingClientRect();
  if (cv && cv.bottom > innerHeight * 0.45) return 'cover';
  return targetPage()?.id || 'cover';
}

let io = null;
export function drawSide() {
  let L = $('#sideL'), R = $('#sideR');
  if (!L) { L = document.createElement('aside'); L.id = 'sideL'; L.setAttribute('aria-label', '쪽 목록'); document.body.appendChild(L); L.addEventListener('click', clickL); }
  if (!R) { R = document.createElement('nav'); R.id = 'sideR'; R.setAttribute('aria-label', '목차'); document.body.appendChild(R); R.addEventListener('click', clickR); }
  if (!S.meta || S.desk) { L.innerHTML = R.innerHTML = ''; return; }
  // 왼쪽: 자리만 먼저, 그림은 보일 때
  L.innerHTML = `<button class="th" data-go="cover" type="button"><div class="paper cover" style="width:${TW}px">${coverBase(S.meta)}</div><span>표지</span></button>`
    + S.pages.map((p, i) => `<button class="th" data-go="${p.id}" type="button" aria-label="${i + 1}쪽"><div class="ph" data-th="${p.id}" style="width:${TW}px;aspect-ratio:800/1131"></div><span>${i + 1}</span></button>`).join('')
    + `<button class="th add" data-add type="button"><div class="ph plus" style="width:${TW}px;height:58px">+</div><span>맨 끝에 넣기</span></button>`;
  io?.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, p = S.pages.find(x => x.id === el.dataset.th); io.unobserve(el); if (!p) return;
    const pat = p.pattern != null ? `<div class="b" style="inset:0;background-image:${patternUrl(p.pattern, 'rgba(74,59,54,.07)')};background-size:${patternSize(p.pattern, '100%')}"></div>` : '';
    try { el.outerHTML = `<div class="paper" data-th="${p.id}" style="width:${TW}px;background:${M.paperColor(p.paper)}">${pat}${pageBase(p, { pages: S.pages, meta: S.meta })}</div>`; } catch (_) { /* 못 그리면 빈 칸 그대로 */ }
  }), { root: L, rootMargin: '300px 0px' });
  L.querySelectorAll('.ph[data-th]').forEach(el => io.observe(el));
  // 오른쪽 목차 띠
  const order = ['연간', '먼슬리', '위클리', '데일리'];
  for (const p of M.CAT?.pages || []) if (p.group && !order.includes(p.group) && p.group !== '날짜') order.push(p.group);
  const have = new Set(S.pages.map(p => railGroup(p.kind)));
  R.innerHTML = `<button type="button" data-g="cover">${[...'표지'].map(c => `<i>${c}</i>`).join('')}</button>`
    + order.filter(g => have.has(g)).map(g => `<button type="button" data-g="${esc(g)}">${[...railName(g)].map(c => `<i>${esc(c)}</i>`).join('')}</button>`).join('');
  mark();
}
function clickL(e) {
  if (e.target.closest('[data-add]')) return import('./more.js').then(m => m.addPageSheet(S.pages.length - 1));
  const b = e.target.closest('[data-go]'); if (b) goTo(b.dataset.go);
}
function clickR(e) {
  const b = e.target.closest('[data-g]'); if (!b) return;
  const g = b.dataset.g; if (g === 'cover') return goTo('cover');
  if (['먼슬리', '위클리', '데일리'].includes(g)) { const id = nearest(g); if (id) goTo(id); return; }
  const now = curId(), ps = S.pages.filter(p => railGroup(p.kind) === g), at = S.pages.findIndex(p => p.id === now);
  const next = railGroup(pageKind(now)) === g ? (ps.find(p => S.pages.indexOf(p) > at) || ps[0]) : (ps.find(p => S.pages.indexOf(p) >= at) || ps[0]);
  if (next) goTo(next.id);
}
const pageKind = id => S.pages.find(p => p.id === id)?.kind || '';
/** 지금 보고 있는 쪽 · 묶음 표시 */
function mark() {
  const L = $('#sideL'), R = $('#sideR'); if (!L || !R) return;
  const id = curId(), g = id === 'cover' ? 'cover' : railGroup(pageKind(id));
  L.querySelectorAll('.th.on').forEach(b => b.classList.remove('on'));
  const b = L.querySelector(`[data-go="${id}"]`);
  if (b) { b.classList.add('on'); const r = b.getBoundingClientRect(), lr = L.getBoundingClientRect(); if (r.top < lr.top || r.bottom > lr.bottom) L.scrollTop += r.top - lr.top - lr.height / 2 + r.height / 2; }
  R.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.g === g));
}
let raf = 0;
addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; mark(); }); }, { passive: true });
