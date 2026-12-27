// DAKKU 웹 — 대시보드 (앱 Rest.swift · RestTiles.swift · RestLooks.swift 를 옮김)
// 시계 · 다가오는 일정(+ 오늘 할 일 · 메모) · 이번 달 · 체크리스트 · 작은 칸 여덟. 빈 곳을 누르면 다이어리로 돌아가요.
// 모양(LOOKS)은 자료만 더하면 늘어나요. 지금은 앱의 여섯 모양 (2026-12-23 그림일기는 컬러 손그림과 비슷해서 뺐어요).
import * as M from './model.js';
import { esc, patternUrl, patternSize } from './render.js';

const INK = '#4A3B36', SUB = '#857569', WATER = '#8ED8EC', HRED = '#D9534F';
const LOOK_KEY = 'dakku-web-dash-look', REST_KEY = 'dakku-web-rest';

// ── 모양 (RestLook.all 과 같은 순서 · 같은 값)
export const LOOKS = [
  { name: '테이프 다꾸', back: '#F2EDE3', frame: 'paper', rows: ['clock', 'pair', 'events', 'tiles'], head: 'plain', card: '#fff', round: 14, shadow: 0.05, chip: '#F6EFDF',
    tapes: { 0: ['st_tape_heart_coral', -3, false], 1: ['st_tape_gingham_yellow', -2, true], 2: ['st_tape_grid_pink', 2, true], 3: ['st_tape_gingham_mint', -2, true] },
    pets: { 1: 'shop_daily_3', 2: 'shop_daily_7', 3: 'shop_daily_2' },
    buddy: ['shop_daily_8', 'shop_daily_2', 'shop_daily_16', 'shop_daily_10', 'shop_daily_19', 'shop_daily_65'], sample: ['shop_daily_16', 'shop_daily_3', 'shop_daily_10'] },
  { name: '말랑이', base: 1, frame: 'soft', rows: ['big', 'tiles', 'pairR', 'events'], head: 'pill', back: '#FFFEFA', line: 'rgba(74,59,54,.8)', lw: 2.2, round: 26, shadow: 0, chipLine: true,
    tapes: { 2: ['st_tape_stripe_yellow', -2, true] }, pets: { 1: 'dash_mochi_glasses', 2: 'dash_mochi_camellia', 3: 'shop_mochi_1' },
    buddy: ['shop_mochi_161', 'shop_mochi_1', 'shop_mochi_21', 'shop_mochi_41', 'shop_mochi_61', 'shop_mochi_181'], sample: ['shop_mochi_161', 'shop_mochi_31', 'shop_mochi_41'] },
  { name: '크리스마스', frame: 'stitch', rows: ['clock', 'events', 'pair', 'tiles'], head: 'ribbon', back: '#6B1D2A', pattern: 11, patternColor: 'rgba(243,210,122,.30)', shadow: 0.22, chip: '#FBE3DF',
    tapes: { 0: ['st_tape_gingham_red', -4, false], 1: ['st_tape_stripe_red', -2, true], 2: ['st_tape_gingham_mint', 2, true], 3: ['st_tape_dots_red', -2, true] },
    pets: { 1: 'shop_xmas_14', 2: 'shop_xmas_3', 3: 'shop_xmas_7' },   // 2026-12-23 문쌤: 동물 없이 (와인빛 바탕 + 금빛 별, 앱은 반짝임)
    buddy: ['shop_xmas_23', 'shop_xmas_9', 'shop_xmas_11', 'shop_xmas_1', 'shop_xmas_59', 'shop_xmas_18'], sample: ['shop_xmas_9', 'shop_xmas_3', 'shop_xmas_7'] },
  { name: '겨울', frame: 'frost', rows: ['big', 'pair', 'tiles', 'events'], head: 'marker', back: '#DCEAF3', pattern: 12, patternColor: 'rgba(255,255,255,.85)', tile: 52, card: 'rgba(255,255,255,.72)', line: '#fff', lw: 2.4, round: 22, shadow: 0, chip: '#DDECF4',
    tapes: { 0: ['st_tape_star_sky', -4, false], 2: ['st_tape_dots_sky', 2, true], 3: ['st_tape_stripe_sky', -2, true] },
    pets: { 1: 'shop_xmas_1', 2: 'shop_xmas_5', 3: 'shop_xmas_6' },
    buddy: ['shop_xmas_2', 'shop_xmas_26', 'shop_xmas_6', 'shop_xmas_20', 'shop_xmas_19', 'shop_xmas_18'], sample: ['shop_xmas_26', 'shop_xmas_1', 'shop_xmas_6'] },
  { name: '컬러 손그림', frame: 'pop', rows: ['clock', 'tiles', 'events', 'pairR'], head: 'ink', back: '#FFF3DA', line: '#1F1B1A', lw: 2.2, round: 12, shadow: 0, chip: '#FFE27A',
    pets: { 1: 'shop_vivid_147', 2: 'shop_vivid_82', 3: 'shop_vivid_88' },
    buddy: ['shop_vivid_81', 'shop_vivid_41', 'shop_vivid_13', 'shop_vivid_21', 'shop_vivid_31', 'shop_vivid_81'], sample: ['shop_vivid_41', 'shop_vivid_147', 'shop_vivid_88'] },
  { name: '크레용', frame: 'torn', rows: ['clock', 'pairR', 'tiles', 'events'], head: 'pill', back: '#EADBC2', card: '#FFFDF7', round: 0, shadow: 0.16, chip: '#F5E1B5',
    tapes: { 0: ['st_tape_plain_yellow', -4, false], 2: ['st_tape_plain_coral', 2, true], 3: ['st_tape_plain_mint', -2, true] },
    pets: { 1: 'shop_crayon_63', 2: 'shop_crayon_26', 3: 'shop_crayon_8' },
    buddy: ['shop_crayon_1', 'shop_crayon_5', 'shop_crayon_17', 'shop_crayon_16', 'shop_crayon_46', 'shop_crayon_1'], sample: ['shop_crayon_5', 'shop_crayon_63', 'shop_crayon_26'] },
].map(l => Object.assign({ base: 0, card: '#fff', lw: 1.4, round: 14, shadow: 0.05, chip: '#F6EFDF', chipLine: false, tapes: {}, pets: {}, tile: 46, patternColor: 'rgba(255,255,255,.12)' }, l));
const lookAt = n => LOOKS[n] || LOOKS[0];

// ── 바탕화면 (?desk): 대시보드만 창 가득. 모양은 ?desk&look=N (0~5) → 없으면 이 기기에 고른 것
const QS = new URLSearchParams(location.search), DESK = QS.has('desk'), DESK_LOOK = 'dakku-web-desk-look';
// 그림일기(예전 5번)를 뺀 뒤: 이 기기에 기억한 번호를 한 번만 옮겨요 (5 → 4 컬러 손그림, 6 → 5 크레용)
try { if (!localStorage.getItem('dakku-web-look-v2')) { for (const k of [LOOK_KEY, DESK_LOOK]) { const v = localStorage.getItem(k); if (v != null && +v >= 5) localStorage.setItem(k, +v - 1); } localStorage.setItem('dakku-web-look-v2', '1'); } } catch {}
const clampLook = n => Math.max(0, Math.min(LOOKS.length - 1, Math.round(+n) || 0));
let S, H, el, boxOpen = false, pickOpen = false, wallOpen = false, tick, lastMin = '';
let picked = DESK ? clampLook(QS.get('look') ?? localStorage.getItem(DESK_LOOK) ?? localStorage.getItem(LOOK_KEY) ?? 0) : +(localStorage.getItem(LOOK_KEY) || 0);
let insets = null;          // 바탕화면 둘레 여백 (네이티브 창이 메뉴 막대 · Dock 만큼 알려 줄 수 있어요)
let ctlT;                   // 바탕화면 모양 단추 (마우스를 움직이면 잠깐 보여요)
/** 모양 바꾸기 (바탕화면이면 바탕화면 모양으로 따로 기억) */
// 대시보드 설정 (메뉴 › 대시보드): 작은 칸 고르기 · 움직이는 그림 끄기 (이 브라우저에만)
export const TILES = [['weather', '날씨'], ['degrees', '기온'], ['dday', '디데이'], ['timer', '타이머'], ['week', '이번 주 기록'], ['pencils', '모은 연필'], ['watch', '스톱워치']];
const TILE_KEY = 'dakku-web-dash-tiles', STILL_KEY = 'dakku-web-dash-still';
export function tilesOn() { try { const v = JSON.parse(localStorage.getItem(TILE_KEY)); if (Array.isArray(v)) return TILES.map(t => t[0]).filter(k => v.includes(k)); } catch {} return TILES.map(t => t[0]); }
export function setTiles(list) { localStorage.setItem(TILE_KEY, JSON.stringify(TILES.map(t => t[0]).filter(k => list.includes(k)))); redraw(); }
export const still = () => localStorage.getItem(STILL_KEY) === '1';
export function setStill(on) { localStorage.setItem(STILL_KEY, on ? '1' : '0'); redraw(); }
export const auto = () => localStorage.getItem(REST_KEY) !== 'off';
export function setAuto(on) { localStorage.setItem(REST_KEY, on ? 'on' : 'off'); }
export const cityNow = () => skyCity();
export function setCity(c) { localStorage.setItem(CITY_KEY, c); loadSky(true); redraw(); }
/** 모양 고르기 칸 (대시보드 안 '모양' 창과 메뉴 › 대시보드가 같이 써요) */
export function lookGrid() {
  return `<div class="pgrid">${LOOKS.map((l, i) => {
      const bx = boxCss(l, l.round * 0.55, 1), t = l.tapes[0];
      return `<button type="button" class="pl ${i === picked ? 'on' : ''}" data-look="${i}"><div class="pv" style="background:${l.back};${l.pattern ? `background-image:${patternUrl(l.pattern, l.patternColor)};background-size:${patternSize(l.pattern, 150, l.pattern >= 10 ? 26 : null)}` : ''}">
        <div class="pc" style="flex:1"><div class="bg" style="${bx}"></div><img src="${M.img(l.sample[0])}" alt=""><span>9:41</span></div>
        <div style="width:38px;display:flex;flex-direction:column;gap:6px">${[1, 2].map(k => `<div class="pc" style="flex:1"><div class="bg" style="${bx}"></div><img src="${M.img(l.sample[k])}" alt="" style="width:20px;height:20px"></div>`).join('')}</div>
        ${t ? `<img src="${M.img(t[0])}" alt="" style="position:absolute;left:3px;top:-13px;width:44px;transform:rotate(-12deg)">` : ''}</div><div class="pn">${i === picked ? '<span class="ck"></span>' : '<span class="ck no"></span>'}${esc(l.name)}</div></button>`;
    }).join('')}</div>`;
}
export function setLook(n) { picked = clampLook(n); localStorage.setItem(DESK ? DESK_LOOK : LOOK_KEY, picked); if (el && !el.classList.contains('hide')) draw(); return picked; }
export const lookNow = () => picked;
export function setInsets(o) { insets = o ? { top: +o.top || 0, right: +o.right || 0, bottom: +o.bottom || 0, left: +o.left || 0 } : null; redraw(); }
/** 자료가 바뀌었을 때 (열려 있을 때만) */
export function redraw() { if (el && !el.classList.contains('hide')) draw(); }
function deskInsets(W, Hh) {
  if (insets) return insets;
  const m = Math.round(Math.max(18, Math.min(W, Hh) * 0.028)), k = deskK(W, Hh);
  return { top: m + 22, right: m, bottom: Math.round(Math.max(m + 6, 30 * k + 10)), left: m };      // 위는 맥 메뉴 막대만큼 더, 아래는 모양 단추 · 로그인 줄이 들어갈 만큼
}
/** 바탕화면 작은 단추 크기 (화면이 클수록 조금 크게) */
function deskK(W, Hh) { return Math.min(1.6, Math.max(1, Math.min(W, Hh) / 820)); }
const T = { mins: +(localStorage.getItem('dakku-web-restMins') || 10), end: null, left: null, rang: false, from: null, kept: 0 };
const MINS = [5, 10, 15, 20, 30, 40, 50];

export function open(state, hooks) {
  S = state; H = hooks; el = document.getElementById('dash');
  el.classList.remove('hide'); document.body.style.overflow = 'hidden'; document.body.classList.add('dashing'); const rf = document.getElementById('moontr-refresh'); if (rf) rf.style.visibility = 'hidden';
  boxOpen = false; pickOpen = false; wallOpen = false;
  draw();
  clearInterval(tick); tick = setInterval(() => { const m = new Date().getMinutes() + ':' + innerWidth + 'x' + innerHeight; if (m !== lastMin && !writing()) draw(); else live(); }, 500);
}
function close(go) {
  if (DESK) return;          // 바탕화면은 닫지 않아요
  el.classList.add('hide'); el.innerHTML = ''; document.body.style.overflow = ''; document.body.classList.remove('dashing'); const rf = document.getElementById('moontr-refresh'); if (rf) rf.style.visibility = ''; clearInterval(tick);
  if (go) H.go?.(go);
}
addEventListener('resize', () => { if (el && !writing() && !el.classList.contains('hide')) draw(); });

// ── 그리기
function draw() {
  const now = new Date(), L = lookAt(picked), W = innerWidth, Hh = innerHeight;
  lastMin = now.getMinutes() + ':' + W + 'x' + Hh;
  loadSky();
  const land = W > Hh, phone = Math.min(W, Hh) < 600, I = DESK ? deskInsets(W, Hh) : null;
  el.classList.toggle('still', still());
  el.style.padding = I ? `${I.top}px ${I.right}px ${I.bottom}px ${I.left}px` : '';
  let body, u;
  if (land) {
    const pad = phone ? 22 : 28, w = I ? W - I.left - I.right : W - pad * 2, h = I ? Hh - I.top - I.bottom : Hh - (phone ? 34 : 56); u = phone ? Math.min(w / 740, h / 360) : Math.min(w / 800, h / 600); const gap = 12 * u;
    body = `<div class="dz" style="width:${w}px;height:${h}px;display:flex;gap:${gap}px">
      <div style="width:${(w - gap) * 0.4}px;display:flex;flex-direction:column;gap:${gap}px">${clock(now, u, !phone, L)}<div style="flex:1;min-height:0;display:flex">${events(now, u, 1, L, !phone)}</div>${phone ? '' : `<div style="height:${h * 0.30}px;display:flex">${checks(u, L)}</div>`}</div>
      <div style="flex:1;display:flex;flex-direction:column;gap:${gap}px;min-width:0">
        ${phone ? `<div style="flex:1;display:flex;gap:${gap}px;min-height:0"><div style="width:${(w - gap) * 0.3}px;display:flex">${month(now, u, L)}</div>${checks(u, L)}</div>` : `<div style="flex:1;display:flex;min-height:0">${month(now, u, L)}</div>`}
        <div style="height:${(phone ? 0.44 : 0.32) * h}px">${tiles(now, u, L, false)}</div></div></div>`;
  } else {
    const pad = !phone, w = I ? W - I.left - I.right : W - (pad ? 64 : 32), h = I ? Hh - I.top - I.bottom : Hh - (pad ? 72 : 68); u = pad ? Math.min(w / 600, h / 820) : Math.min(w / 360, h / 720); const gap = (pad ? 13 : 12) * u;
    body = `<div class="dz" style="width:${w}px;height:${h}px;display:flex;flex-direction:column;gap:${gap}px">${L.rows.map(r => row(r, now, u, w, h, gap, pad, L)).join('')}</div>`;
  }
  const back = `background:${L.back};` + (L.pattern ? `background-image:${patternUrl(L.pattern, L.patternColor)};background-size:${patternSize(L.pattern, W, L.pattern >= 10 ? L.tile : null)}` : '');
  const typing = el.querySelector('.cki'), typed = typing ? typing.value : null;     // 체크리스트에 쓰던 글은 다시 그려도 그대로
  drawing = true;      // 다시 그리느라 칸이 빠질 때를 '다 썼다'로 알지 않게
  el.innerHTML = `<style>${CSS}</style><div class="dback" style="${back}" data-close="1"></div>${body}
    ${DESK ? deskBits(I, u) : `<button class="dbtn dx" data-a="close" aria-label="다이어리로">${'\u2715'}</button><button class="dbtn dl" data-a="looks">모양</button>`}<button class="dbtn dr" data-a="reload" aria-label="새로고침" title="새로고침 (고친 내용 바로 보기)">\u21BB</button>
    ${boxOpen ? restBox(u, L) : ''}${pickOpen ? picker() : ''}${wallOpen ? wallBox() : ''}`;
  drawing = false;
  if (typed != null) { const i = el.querySelector('.cki'); if (i) { i.value = typed; i.focus(); } }
  live();
}
const dark = hex => { const v = parseInt(String(hex).slice(1, 7), 16); return ((v >> 16) * 299 + ((v >> 8) & 255) * 587 + (v & 255) * 114) / 1000 < 110; };
/** 바탕화면에만: 오른쪽 위 모양 단추(마우스를 움직이면 잠깐) · 로그인 안 했으면 아래 조용한 한 줄 */
function deskBits(I, u) {
  const k = deskK(innerWidth, innerHeight), name = LOOKS[picked].name;
  const ctl = `<div class="dskc ${ctlT ? 'on' : ''}" style="bottom:${Math.max(3, (I.bottom - 30 * k) / 2)}px;left:${I.left}px;font-size:${13 * k}px"><button data-a="lookprev" aria-label="앞 모양" style="width:${28 * k}px;height:${26 * k}px">\u2039</button><button data-a="looks" style="height:${26 * k}px;padding:0 ${10 * k}px">${esc(name)}</button><button data-a="looknext" aria-label="다음 모양" style="width:${28 * k}px;height:${26 * k}px">\u203A</button><button data-a="full" style="height:${26 * k}px;padding:0 ${10 * k}px">${document.fullscreenElement ? '전체 화면 끝' : '전체 화면'}</button></div>`;
  const out = S.authKnown && !S.user && !S.demo
    ? `<button class="dsko" data-a="login" style="bottom:${Math.max(3, (I.bottom - 20 * k) / 2)}px;font-size:${12.5 * k}px;color:${dark(LOOKS[picked].back) ? '#fff' : INK}">로그인하면 내 일정이 보여요</button>` : '';
  return ctl + out;
}
function row(r, now, u, w, h, gap, pad, L) {
  if (r === 'clock') return clock(now, pad ? u * 1.35 : u, false, L);
  if (r === 'big') return clock(now, pad ? u * 1.25 : u * 0.95, true, L);
  if (r === 'pair' || r === 'pairR') {
    const mw = pad ? (w - gap) * 0.56 : (w - gap) / 2, mo = `<div style="width:${mw}px;flex:none;display:flex">${month(now, u, L)}</div>`, td = checks(u, L);     // 달력 | 체크리스트 (2026-12-23 문쌤: 오늘 할 일과 자리 바꿈)
    return `<div style="height:${h * (pad ? 0.33 : 0.27)}px;flex:none;display:flex;gap:${gap}px">${r === 'pair' ? mo + td : td + mo}</div>`;
  }
  if (r === 'events') return `<div style="flex:1;min-height:0;display:flex">${events(now, u, pad ? 2 : 1, L, pad)}</div>`;   // 다가오는 일정 + 오늘 (2026-12-24 문쌤: 두 칸을 하나로, 앱 1.0.5 와 같이)
  if (r === 'tiles') return `<div style="height:${h * 0.22}px;flex:none">${tiles(now, u, L, !pad)}</div>`;
  return '';
}

// ── 칸 바탕 (모양마다 다른 틀)
function boxCss(L, r, u) {
  const R = r * u, sh = `0 ${1.5 * u}px ${3 * u}px rgba(0,0,0,${L.shadow})`;
  switch (L.frame) {
    case 'soft': return `background:${L.card};border:${L.lw * u}px solid ${L.line};border-radius:${R}px`;
    case 'stitch': return `background:${L.card};border-radius:${R}px;box-shadow:0 ${2 * u}px ${4 * u}px rgba(0,0,0,${L.shadow})`;
    case 'frost': return `background:${L.card};-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:${L.lw * u}px solid #fff;border-radius:${R}px;box-shadow:0 ${2 * u}px ${6 * u}px rgba(127,168,192,.18)`;
    case 'pop': return `background:${L.card};border:${L.lw * u}px solid ${L.line};border-radius:${R}px;box-shadow:${4 * u}px ${4 * u}px 0 ${L.line}`;
    case 'double': return `background:${L.card};border:${L.lw * u}px solid ${L.line}`;
    case 'torn': return `background:${L.card};filter:drop-shadow(${u}px ${2 * u}px ${2 * u}px rgba(0,0,0,${L.shadow}));clip-path:${torn()}`;
    default: return `background:${L.card};border-radius:${R}px;box-shadow:${sh}`;
  }
}
/** 칸 틀 위에 덧붙이는 것 (바늘땀 · 눈 · 안쪽 줄) */
function boxDeco(L, r, u) {
  if (L.frame === 'stitch') return `<div class="deco" style="inset:${5 * u}px;border:${1.6 * u}px dashed ${HRED};border-radius:${Math.max(2, r - 5) * u}px"></div>`;
  if (L.frame === 'double') return `<div class="deco" style="inset:${4 * u}px;border:${0.8 * u}px solid ${L.line};opacity:.55"></div>`;
  if (L.frame === 'frost') return `<svg class="deco" viewBox="0 0 100 13" preserveAspectRatio="none" style="left:${r * 0.5 * u}px;right:${r * 0.5 * u}px;top:${-5 * u}px;height:${13 * u}px;width:auto;filter:drop-shadow(0 ${u}px ${0.5 * u}px rgba(157,194,214,.5))"><path d="${snowPath()}" fill="#fff"/></svg>`;
  return '';
}
let tornCache;
function torn() {
  if (tornCache) return tornCache;
  const pts = [], j = k => Math.abs((Math.sin(k * 12.9898 + 3.3) * 43758.5453) % 1) * 0.9;
  let k = 0;
  for (let x = 0; x < 100; x += 2.5) pts.push(`${x}% ${j(k++)}%`);
  for (let y = 0; y < 100; y += 2.5) pts.push(`${100 - j(k++)}% ${y}%`);
  for (let x = 100; x > 0; x -= 2.5) pts.push(`${x}% ${100 - j(k++)}%`);
  for (let y = 100; y > 0; y -= 2.5) pts.push(`${j(k++)}% ${y}%`);
  return (tornCache = `polygon(${pts.join(',')})`);
}
function snowPath() {
  const n = 8, w = 100 / n; let d = `M0 5.85Q0 0 ${w / 2} 0L${100 - w / 2} 0Q100 0 100 5.85`;
  for (let i = n - 1; i >= 0; i--) { const x0 = w * i, deep = i % 2 === 0 ? 1 : 0.72; d += `Q${x0 + w / 2} ${13 * deep * 1.25} ${x0} 5.85`; }
  return d + 'Z';
}
/** 종이 한 장: 테이프는 위에, 스티커는 아래 모서리에 */
function paper(b, L, u, inner, extra = '') {
  const t = L.tapes[b], pet = L.pets[b];
  const tape = t ? `<img class="tp" src="${M.img(t[0])}" alt="" style="width:${74 * u}px;${t[2] ? `left:50%;top:0;transform:translate(-50%,-50%) rotate(${t[1]}deg)` : `left:${20 * u}px;top:${6 * u}px;transform:translate(-50%,-50%) rotate(${t[1] - 14}deg)`}">` : '';
  const pw = (b === 2 ? 46 : 50) * u;
  const petEl = pet ? `<img class="pet bob" src="${M.img(pet)}" alt="" style="width:${pw}px;height:${pw}px;right:${-5 * u}px;bottom:${-5 * u}px">` : '';
  return `<div class="card" data-close="1" style="${extra}"><div class="bg" data-close="1" style="${boxCss(L, L.round, u)}"></div>${boxDeco(L, L.round, u)}<div class="in" data-close="1">${inner}</div>${petEl}${tape}</div>`;
}
const fT = s => `font-size:${(s * 1.12).toFixed(2)}px`, fB = s => `font-size:${(s * 1.1).toFixed(2)}px`;
function head(t, L, u) {
  const base = `display:inline-block;align-self:flex-start;${fT(15 * u)};line-height:1.25;`;
  switch (L.head) {
    case 'pill': return `<span style="${base}color:${INK};padding:${2 * u}px ${10 * u}px;border-radius:99px;background:${L.chip}">${esc(t)}</span>`;
    case 'ink': return `<span style="${base}color:#fff;padding:${2 * u}px ${10 * u}px;border-radius:99px;background:${L.line || INK}">${esc(t)}</span>`;
    case 'marker': return `<span style="${base}color:${INK};background:linear-gradient(transparent 55%, ${L.chip} 55%, ${L.chip} 92%, transparent 92%);padding:0 ${3 * u}px">${esc(t)}</span>`;
    case 'ribbon': return `<span style="${base}color:#fff;padding:${2 * u}px ${16 * u}px ${2 * u}px ${10 * u}px;margin-left:${-12 * u}px;background:#C8463F;clip-path:polygon(0 0,100% 0,calc(100% - ${0.35 * 22 * u}px) 50%,100% 100%,0 100%)">${esc(t)}</span>`;
    default: return `<span style="${base}color:${INK}">${esc(t)}</span>`;
  }
}

// ── 시계
function greet(h) { return h >= 5 && h < 9 ? '좋은 아침이에요' : h < 12 && h >= 9 ? '오전도 천천히' : h >= 12 && h < 14 ? '맛있는 점심 먹어요' : h >= 14 && h < 18 ? '오후도 힘내요' : h >= 18 && h < 22 ? '오늘도 수고했어요' : '푹 쉬어요'; }
/** 바늘 시계: 지금 시각을 따라 움직여요 (바늘은 live() 가 0.5초마다 돌려요) */
function face(w, L) {
  const ink = L.line || INK, lw = Math.max(1.4, L.lw) * 100 / w * 1.0;
  let ticks = '';
  for (let i = 0; i < 12; i++) { const k = i % 3 === 0; ticks += `<line x1="50" y1="${7 + lw}" x2="50" y2="${(k ? 15 : 11) + lw}" stroke="${ink}" stroke-opacity="${k ? 1 : .55}" stroke-width="${(k ? 1.6 : 1) * lw}" stroke-linecap="round" transform="rotate(${i * 30} 50 50)"/>`; }
  return `<svg class="aclk" viewBox="0 0 100 100" style="width:${w}px;height:${w}px;flex:none" aria-hidden="true">
    <circle cx="50" cy="50" r="${50 - lw / 2}" fill="${L.card}" stroke="${ink}" stroke-width="${lw}"/><circle cx="50" cy="50" r="39" fill="${L.chip}" fill-opacity=".55"/>${ticks}
    <line class="hh" x1="50" y1="50" x2="50" y2="26" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
    <line class="mh" x1="50" y1="50" x2="50" y2="15" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
    <line class="sh" x1="50" y1="58" x2="50" y2="12" stroke="#E0584B" stroke-width="1.8" stroke-linecap="round"/><circle cx="50" cy="50" r="3.5" fill="#E0584B"/></svg>`;
}
function hands() {
  const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
  for (const c of el.querySelectorAll('.aclk')) {
    c.querySelector('.hh').setAttribute('transform', `rotate(${h * 30} 50 50)`);
    c.querySelector('.mh').setAttribute('transform', `rotate(${m * 6} 50 50)`);
    c.querySelector('.sh').setAttribute('transform', `rotate(${s * 6} 50 50)`);
  }
}
function buddy(h, w, L) { const k = h < 5 || h >= 22 ? 5 : h < 9 ? 0 : h < 12 ? 1 : h < 14 ? 2 : h < 18 ? 3 : 4; return `<img class="bob" src="${M.img(L.buddy[k])}" alt="" style="width:${w}px;height:${w}px;object-fit:contain;flex:none">`; }
function clock(now, u, tall, L) {
  const h = now.getHours(), m = String(now.getMinutes()).padStart(2, '0'), date = `${now.getMonth() + 1}월 ${now.getDate()}일 (${M.WD[now.getDay()]})`;
  const time = `${h}:${m}`;
  if (tall) return paper(0, L, u, `<div style="padding:${14 * u}px ${14 * u}px ${14 * u}px">
      <div style="display:flex;align-items:center;justify-content:center;gap:${14 * u}px">${face(78 * u, L)}<span class="tm" style="${fT(84 * u)};line-height:1">${time}</span></div>
      <div style="display:flex;align-items:baseline;gap:${8 * u}px;margin-top:${6 * u}px"><span style="${fT(19 * u)}">${date}</span><span style="flex:1"></span><span style="${fB(16 * u)};color:${SUB};text-align:right">${greet(h)}</span></div></div>`, 'flex:none');
  return paper(0, L, u, `<div style="display:flex;align-items:center;gap:${8 * u}px;padding:${8 * u}px ${14 * u}px">${face(54 * u, L)}<span class="tm" style="${fT(50 * u)};line-height:1.15">${time}</span>
      <div style="flex:1;text-align:right;min-width:0"><div style="${fT(15 * u)};white-space:nowrap">${date}</div><div style="${fB(13 * u)};color:${SUB}">${greet(h)}</div></div></div>`, 'flex:none');
}

// ── 다가오는 일정
const md = k => { const p = k.split('-').map(Number); return p.length === 3 ? `${p[1]}/${p[2]}` : k; };
/** 다가오는 일정 + 점선 아래 작은 글씨로 오늘 할 일 · 메모. 오늘 것이 없으면 일정만 칸 가득. pad = 넓은 화면(할 일 | 메모 나란히). 몇 줄 보일지는 fitEvents 가 정해요 */
function events(now, u, cols, L, pad = false) {
  const t = M.todayKey(now), up = (S.meta.events || []).filter(e => M.evLast(e) >= t).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.title < b.title ? -1 : 1);
  const chip = L.chipLine ? `border:${u}px solid rgba(74,59,54,.6)` : `background:${L.chip}`, today = M.ymd(t);
  const rows = up.map(e => `<div class="er" style="height:${31 * u}px;gap:${8 * u}px"><span class="ch" style="width:${50 * u}px;height:${23 * u}px;${fB(14 * u)};${chip}">${esc(M.dday(e, today))}</span><span style="${fB(15 * u)};color:${SUB};min-width:${50 * u}px">${md(e.date)}</span><span class="ell" style="${fB(17 * u)}">${esc(e.title)}</span></div>`);
  const list = up.length ? `<div class="evs" style="column-count:${cols};column-gap:${16 * u}px">${rows.join('')}</div>` : `<div class="evn" style="${fB(15 * u)};color:${SUB}">넣어 둔 일정이 없어요</div>`;
  return paper(1, L, u, `<div class="pad" style="padding:${14 * u}px ${12 * u}px ${12 * u}px;display:flex;flex-direction:column;gap:${8 * u}px;height:100%">${head('다가오는 일정', L, u)}<div class="agd" data-u="${u}" data-cols="${cols}" data-pad="${pad ? 1 : ''}">${list}${todayPart(t, u, L, pad)}</div></div>`, 'flex:1');
}
function todayPart(k, u, L, pad) {
  const l = (S.meta.todos || {})[k] || [], note = ((S.meta.days || {})[k] || '').trim(); if (!l.length && !note) return '';
  const show = l.filter(t => !t.done).concat(l.filter(t => t.done)), sz = `width:${14 * u}px;height:${14 * u}px;flex:none`, both = pad && l.length && note;
  const box = on => on ? `<svg viewBox="0 0 20 20" style="${sz}"><rect x="1" y="1" width="18" height="18" rx="4" fill="${WATER}"/><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    : `<svg viewBox="0 0 20 20" style="${sz}"><rect x="2" y="2" width="16" height="16" rx="2.5" fill="none" stroke="${SUB}" stroke-width="1.6"/></svg>`;
  const rows = show.map(t => `<button class="td" data-todo="${esc(t.id)}" data-day="${k}" style="height:${25 * u}px;gap:${6 * u}px;${fB(14 * u)}">${box(t.done)}<span class="ell" style="${t.done ? `color:${SUB};text-decoration:line-through` : ''}">${esc(t.text)}</span></button>`).join('');
  const nt = note ? `<div class="tn" style="${fB(14 * u)};line-height:1.35;color:${L.frame === 'pop' ? INK : '#5E4F49'};${both ? `padding-top:${2 * u}px` : ''}" data-note="${esc(note)}">${esc(note)}</div>` : '';
  return `<div class="tdy" style="padding-right:${44 * u}px"><div style="display:flex;align-items:center;gap:${7 * u}px;height:${24 * u}px">${todayTag(l.length ? '오늘' : '오늘 메모', L, u)}<span style="flex:1;${memoLine(L, u)}"></span>${l.length ? `<span style="${fB(12 * u)};color:${SUB}">${l.filter(t => t.done).length} / ${l.length}</span>` : ''}</div>
    <div class="tdb" style="${both ? `display:flex;gap:${12 * u}px` : ''}">${rows ? `<div style="${both ? 'flex:1;min-width:0' : ''}">${rows}</div>` : ''}${nt ? `<div style="${both ? 'flex:1;min-width:0' : ''}">${nt}</div>` : ''}</div></div>`;
}
// ── 날씨 (Open-Meteo, 키 없이 · 도시 좌표만 보내요). 한 시간에 한 번, 여섯 시간 지난 것은 안 보여요
export const CITIES = [['서울', 37.567, 126.978], ['인천', 37.456, 126.705], ['수원', 37.264, 127.029], ['춘천', 37.881, 127.730], ['강릉', 37.752, 128.876], ['청주', 36.642, 127.489], ['대전', 36.350, 127.385], ['세종', 36.480, 127.289], ['천안', 36.815, 127.114], ['전주', 35.824, 127.148], ['광주', 35.160, 126.853], ['목포', 34.812, 126.392], ['여수', 34.760, 127.662], ['대구', 35.871, 128.601], ['안동', 36.568, 128.730], ['포항', 36.019, 129.343], ['울산', 35.538, 129.311], ['부산', 35.180, 129.076], ['창원', 35.228, 128.681], ['제주', 33.500, 126.531]];
const CITY_KEY = 'dakku-web-city', SKY_KEY = 'dakku-web-sky';
let sky = null, skyBusy = false, skyTried = 0, skyTomorrow = false;
try { sky = JSON.parse(localStorage.getItem(SKY_KEY) || 'null'); } catch {}
const skyCity = () => { const c = localStorage.getItem(CITY_KEY); return CITIES.some(x => x[0] === c) ? c : '서울'; };
const skyGood = () => sky && sky.city === skyCity() && Date.now() - sky.at < 6 * 3600e3 ? sky : null;
function skyName(c, day) {
  if (c === 0) return [day ? 'sun' : 'moon', '맑음'];
  if (c === 1) return [day ? 'sun' : 'moon', '대체로 맑음'];
  if (c === 2) return ['cloud', '구름 조금'];
  if (c === 3) return ['cloud', '흐림'];
  if (c === 45 || c === 48) return ['cloud', '안개'];
  if (c >= 51 && c <= 57) return ['rain', '약한 비'];
  if (c === 65 || c === 82) return ['rain', '많은 비'];
  if ((c >= 61 && c <= 67) || c === 80 || c === 81) return ['rain', '비'];
  if (c === 75 || c === 86) return ['snow', '많은 눈'];
  if ((c >= 71 && c <= 77) || c === 85) return ['snow', '눈'];
  if (c >= 95) return ['storm', '천둥 번개'];
  return ['cloud', '흐림'];
}
async function loadSky(force = false) {
  const g = skyGood();
  if (skyBusy || (!force && g && Date.now() - g.at < 3600e3)) return;
  if (Date.now() - skyTried < (force ? 5e3 : 300e3) && sky?.city === skyCity()) return;
  const c = CITIES.find(x => x[0] === skyCity()); skyTried = Date.now(); skyBusy = true;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c[1]}&longitude=${c[2]}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=4`);
    if (!r.ok) throw new Error('sky ' + r.status);
    const j = await r.json(), [kind, word] = skyName(j.current.weather_code, j.current.is_day === 1);
    sky = { city: c[0], at: Date.now(), t: Math.round(j.current.temperature_2m), kind, word,
      days: j.daily.time.map((k, i) => ({ key: k, hi: Math.round(j.daily.temperature_2m_max[i]), lo: Math.round(j.daily.temperature_2m_min[i]), rain: Math.round(j.daily.precipitation_probability_max[i] ?? 0) })) };
    try { localStorage.setItem(SKY_KEY, JSON.stringify(sky)); } catch {}
    if (el && !el.classList.contains('hide')) draw();
  } catch (e) { console.warn('날씨를 받지 못했어요', e); }
  finally { skyBusy = false; }
}

// ── 늘 보이는 체크리스트 (2026-12-23 문쌤, 앱 Rest.swift checks 와 같이): 날짜 없이 meta.checks. ＋ 넣기 · 누르면 체크 · ✕ 지우기
let addingCheck = false, drawing = false;
const writing = () => el?.contains(document.activeElement) && document.activeElement.classList.contains('cki');      // 쓰는 중에는 시계나 자판 때문에 다시 그리지 않아요
function checks(u, L, narrow = false) {
  const l = S.meta.checks || [], show = l.filter(t => !t.done).concat(l.filter(t => t.done)), done = l.filter(t => t.done).length;
  const box = (on) => on ? `<svg viewBox="0 0 20 20" style="width:${16 * u}px;height:${16 * u}px;flex:none"><rect x="1" y="1" width="18" height="18" rx="4" fill="${WATER}"/><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    : `<svg viewBox="0 0 20 20" style="width:${16 * u}px;height:${16 * u}px;flex:none"><rect x="2" y="2" width="16" height="16" rx="2.5" fill="none" stroke="${SUB}" stroke-width="1.6"/></svg>`;
  const chip = L.chipLine ? `border:${u}px solid rgba(74,59,54,.6);background:none` : `background:${L.chip}`;
  const rows = show.map(t => `<div class="ckr" style="min-height:${26 * u}px;padding:${3 * u}px 0"><button class="td" data-check="${esc(t.id)}" style="align-items:flex-start;text-align:left;gap:${7 * u}px;${fB(16 * u)};flex:1;min-width:0">${box(t.done).replace('flex:none', `flex:none;margin-top:${2 * u}px`)}<span style="line-height:1.3;word-break:keep-all;overflow-wrap:anywhere;${t.done ? `color:${SUB};text-decoration:line-through` : ''}">${esc(t.text)}</span></button><button class="ckx" data-checkdel="${esc(t.id)}" aria-label="지우기" title="지우기" style="width:${24 * u}px;height:${24 * u}px;${fB(13 * u)}">\u2715</button></div>`).join('');
  const input = addingCheck ? `<input class="cki" maxlength="60" placeholder="예: 우유 사기 (Enter)" style="height:${28 * u}px;${fB(15 * u)};margin-bottom:${4 * u}px">` : '';
  const empty = !l.length && !addingCheck ? `<div style="${fB(14 * u)};color:${SUB};line-height:1.5">장 볼 것 · 챙길 것을<br>＋로 넣어 두세요</div>` : '';
  return paper(4, L, u, `<div class="pad" style="padding:${14 * u}px ${12 * u}px ${12 * u}px;display:flex;flex-direction:column;gap:${6 * u}px;height:100%"><div style="display:flex;align-items:center;gap:${6 * u}px"><span style="white-space:nowrap">${head('체크리스트', L, u)}</span><span style="flex:1"></span>${l.length && !narrow ? `<span style="${fB(13 * u)};color:${SUB};white-space:nowrap">${done} / ${l.length}</span>` : ''}<button class="cka" data-a="checkadd" aria-label="체크리스트에 넣기" style="width:${30 * u}px;height:${26 * u}px;${fB(16 * u)};${chip}">＋</button></div><div class="ckl" data-r="${26 * u}" style="flex:1;min-height:0;overflow:hidden">${input}${rows}${empty}<div class="ckm" style="${fB(13 * u)};color:${SUB};height:${24 * u}px;display:none;align-items:center"></div></div></div>`, 'flex:1');
}
function fitChecks() {
  for (const l of el.querySelectorAll('.ckl')) {
    const rh = +l.dataset.r, inp = l.querySelector('.cki'), H = l.clientHeight - (inp ? inp.offsetHeight + 4 : 0), cks = [...l.querySelectorAll('.ckr')], more = l.querySelector('.ckm');
    cks.forEach(c => { c.style.display = ''; });      // 줄이 넘어가면 칸 높이가 달라서 실제 높이로 세요
    let fit = 0, y = 0; const hs = cks.map(c => c.offsetHeight);
    while (fit < cks.length && y + hs[fit] <= H) y += hs[fit++];
    if (fit < cks.length) { while (fit > 0 && y + rh > H) y -= hs[--fit]; }
    if (!fit && cks.length) fit = 1;
    cks.forEach((c, i) => { c.style.display = i < fit ? '' : 'none'; });
    more.style.display = cks.length > fit ? 'flex' : 'none'; more.textContent = `그 밖에 ${cks.length - fit}개`;
  }
}
function addCheck(text) {
  const t = text.trim(); if (!t) return;
  const it = { id: M.uuid(), text: t, done: false };
  H.metaEdit(m => { (m.checks ||= []).push({ ...it }); }).then(() => draw());
  draw();
}
document.addEventListener('keydown', e => {
  if (!e.target.classList?.contains('cki')) return;
  if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const v = e.target.value; addingCheck = false; addCheck(v); }
  if (e.key === 'Escape') { addingCheck = false; draw(); }
});
document.addEventListener('change', e => { if (e.target.dataset?.a === 'city' && el?.contains(e.target)) { localStorage.setItem(CITY_KEY, e.target.value); loadSky(true); draw(); } });
document.addEventListener('focusout', e => { if (e.target.classList?.contains('cki') && addingCheck && !drawing) { const v = e.target.value; addingCheck = false; if (v.trim()) addCheck(v); else draw(); } });

// 칸에 들어가는 만큼만 보이게 (그리고 나서 줄 수를 맞춰요)
function fitEvents() {
  for (const g of el.querySelectorAll('.agd')) {
    const u = +g.dataset.u, cols = +g.dataset.cols, pad = !!g.dataset.pad, G = g.clientHeight, evs = g.querySelector('.evs'), ers = evs ? [...evs.children] : [], tdy = g.querySelector('.tdy');
    let used = 0;
    if (tdy) {
      const tds = [...tdy.querySelectorAll('.td')], nt = tdy.querySelector('.tn'), both = pad && tds.length && nt, tr = 25 * u, lh = 14 * 1.1 * u * 1.35;
      // 오늘 것은 칸의 절반까지, 일정이 적으면 남는 만큼 더
      const want = Math.max(1, Math.ceil(ers.length / cols)) * 31 * u, room = Math.max(G * (pad ? 0.56 : 0.5), G - want - 6 * u) - 24 * u;
      let lines = 0;
      if (nt) { nt.style.cssText += ';display:block;-webkit-line-clamp:none'; if (nt.textContent !== nt.dataset.note) nt.textContent = nt.dataset.note; lines = Math.max(1, Math.round((nt.scrollHeight - (both ? 2 * u : 0)) / lh)); }
      const nTd = tds.length ? Math.max(1, Math.floor((room - (both ? 0 : Math.min(lines, 2) * lh)) / tr + 0.02)) : 0, shown = Math.min(nTd, tds.length);
      tds.forEach((t, i) => { t.style.display = i < shown ? '' : 'none'; });
      if (nt) {
        const n = Math.min(lines, Math.max(1, Math.floor((room - (both ? 2 * u : shown * tr)) / lh + 0.05)));
        nt.style.cssText += `;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${n}`;
        if (n < lines) nt.textContent = nt.dataset.note.split('\n').filter(x => x.trim()).join(' · ');      // 줄이 모자라면 ' · ' 로 이어서
      }
      used = tdy.offsetHeight + 6 * u;
    }
    if (!evs) continue;
    const H = Math.max(27 * u, G - used), n = Math.max(1, Math.floor(H / ((pad ? 24 : 27) * u) + 0.02)), rh = Math.min(31 * u, H / n);
    evs.style.height = Math.min(n, Math.ceil(ers.length / cols)) * rh + 'px';
    ers.forEach((c, i) => { c.style.display = i < n * cols ? '' : 'none'; c.style.height = rh + 'px'; });
  }
}

// ── 이번 달
let shiftM = 0;      // 달력 칸: 이번 달에서 몇 달 옮겼는지 (◀ ▶)
function month(now, u, L) {
  const fm = new Date(now.getFullYear(), now.getMonth() + shiftM, 1), thisM = shiftM === 0;
  const y = fm.getFullYear(), m = fm.getMonth() + 1, first = new Date(y, m - 1, 1).getDay(), n = M.daysIn(y, m), rows = Math.floor((first + n + 6) / 7);
  const key = d => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, evs = S.meta.events || [];
  let g = '';
  for (let r = -1; r < rows; r++) {
    g += '<div class="mr">';
    for (let w = 0; w < 7; w++) {
      const d = r * 7 + w - first + 1, red = w === 0 || (r >= 0 && d >= 1 && M.HOLIDAYS[key(d)]);
      if (r < 0) g += `<span class="mc wd" style="color:${red ? HRED : SUB}">${M.WD[w]}</span>`;
      else if (d >= 1 && d <= n) {
        const today = thisM && d === now.getDate(), dot = !today && evs.some(e => M.covers(e, key(d)));
        g += `<span class="mc"><span class="dn ${today ? 'today' : ''} ${dot ? 'dot' : ''}" style="color:${red ? HRED : INK}">${d}</span></span>`;
      } else g += '<span class="mc"></span>';
    }
    g += '</div>';
  }
  return paper(2, L, u, `<div class="pad" style="padding:${14 * u}px ${12 * u}px ${12 * u}px;display:flex;flex-direction:column;height:100%;gap:${2 * u}px"><div style="display:flex;align-items:center;gap:${6 * u}px">${head(y === now.getFullYear() ? m + '월' : `${y}년 ${m}월`, L, u)}${thisM ? '' : `<button class="mnow" data-a="mnow" style="${fB(12 * u)};color:${SUB}">이번 달</button>`}<span style="flex:1"></span><button class="marr" data-a="mprev" aria-label="이전 달" style="width:${30 * u}px;height:${26 * u}px;font-size:${12 * u}px;${L.chipLine ? `border:${u}px solid rgba(74,59,54,.6)` : `background:${L.chip}`}">\u25C0</button><button class="marr" data-a="mnext" aria-label="다음 달" style="width:${30 * u}px;height:${26 * u}px;font-size:${12 * u}px;${L.chipLine ? `border:${u}px solid rgba(74,59,54,.6)` : `background:${L.chip}`}">\u25B6</button></div><div class="mon" data-rows="${rows + 1}" style="flex:1;min-height:0;display:flex;flex-direction:column">${g}</div></div>`, 'flex:1');
}
function fitMonth() {
  for (const mo of el.querySelectorAll('.mon')) {
    const r = mo.getBoundingClientRect(), ch = r.height / +mo.dataset.rows, z = Math.min(ch * 0.58, r.width / 7 * 0.46);
    mo.style.setProperty('--z', z.toFixed(2) + 'px'); mo.style.setProperty('--ch', ch.toFixed(2) + 'px');
  }
}

/** '오늘' 머리줄: 작은 표(제목 꾸밈과 같은 결) + 모양마다 칸 틀에 맞춘 선 */
function todayTag(name, L, u) {
  const t = `font-size:${(12 * u * 1.12).toFixed(2)}px;line-height:1.35;white-space:nowrap;padding:0 ${7 * u}px;border-radius:99px`;
  return {
    pill: `<span style="${t};color:${INK};background:${L.chip}">${name}</span>`,
    ink: `<span style="${t};color:#fff;background:${L.line || INK}">${name}</span>`,
    marker: `<span style="${t};border-radius:0;padding:0 ${2 * u}px;color:${INK};background:linear-gradient(transparent 50%, ${L.chip} 50%, ${L.chip} 92%, transparent 92%)">${name}</span>`,
    ribbon: `<span style="${t};padding:0;color:#C8463F">${name}</span>`,
  }[L.head] || `<span style="${t};padding:0;color:${SUB}">${name}</span>`;
}
function memoLine(L, u) {
  return {
    paper: `border-top:${Math.max(1, u)}px dashed rgba(74,59,54,.25)`,
    soft: `border-top:${1.6 * u}px dotted rgba(74,59,54,.5)`,
    stitch: `border-top:${1.4 * u}px dashed ${HRED}`,
    frost: `border-top:${1.4 * u}px solid #BFD8E6`,
    pop: `border-top:${1.6 * u}px solid ${L.line}`,
    double: `border-top:${2.4 * u}px double ${L.line}`,
    torn: `border-top:${2 * u}px dotted rgba(140,110,80,.5)`,
  }[L.frame] || `border-top:${Math.max(1, u)}px solid rgba(74,59,54,.2)`;
}

// ── 작은 칸 여덟
function tiles(now, u, L, tight) {
  const st = L.base, r = Math.max(6, L.round - 2);
  const inPad = L.frame === 'stitch' || L.frame === 'double' ? `${8.5 * u}px ${9.5 * u}px` : `${5 * u}px ${7 * u}px`;      // 바늘땀 · 안쪽 줄 안으로 (2026-12-23)
  const cell = (inner, a = '', css = '') => `<div class="tl" ${a ? `data-a="${a}"` : 'data-close="1"'} style="${css}"><div class="bg" ${a ? '' : 'data-close="1"'} style="${boxCss(L, r, u)}"></div>${boxDeco(L, r, u)}<div class="tin" ${a ? '' : 'data-close="1"'} style="padding:${inPad}">${inner}</div></div>`;
  const pic = (k, w) => `<img src="${M.img(k)}" alt="" style="width:${w * u}px;height:${w * u}px;object-fit:contain;flex:none">`;
  const big = (t, s = 24) => `<div class="ell" style="${fT(s * u)};line-height:1.15">${t}</div>`;
  const small = (t, s = 12) => `<div class="ell" style="${fB(s * u)};color:${SUB};line-height:1.25">${t}</div>`;
  const pair = (a, b) => `<div style="display:flex;${tight ? 'flex-direction:column' : ''};align-items:center;gap:${(tight ? 1 : 5) * u}px;height:100%;justify-content:center"><div>${a}</div><div style="text-align:center;min-width:0">${b}</div></div>`;
  // 날씨 (2026-12-23, 앱 Sky 와 같이): 고른 도시만 물어봐요. 아직 못 받았으면 오늘 날짜 · 올해 남은 날
  const sk = skyGood(), cityN = skyCity();
  const skyPic = k => ({ sun: ['shop_diary_85', 'shop_doodle_21'], moon: ['shop_diary_81', 'shop_doodle_17'], cloud: ['shop_diary_83', 'shop_doodle_19'], rain: ['shop_diary_88', 'shop_doodle_24'], snow: ['shop_xmas_1', 'shop_doodle_49'], storm: ['shop_vivid_152', 'shop_doodle_193'] }[k] || ['shop_diary_83', 'shop_doodle_19'])[st];
  const dayK = M.todayKey(skyTomorrow ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) : now), sd = sk && sk.days.find(d => d.key === dayK);
  const today = pair(pic(['shop_daily_167', 'shop_mochi_161'][st], tight ? 24 : 32), big(`${now.getMonth() + 1}월 ${now.getDate()}일`, 18) + small(M.WD[now.getDay()] + '요일'));
  const y = now.getFullYear(), start = new Date(y, 0, 1), nd = Math.floor((new Date(y, now.getMonth(), now.getDate()) - start) / 864e5) + 1, all = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365;
  const year = `<div style="display:flex;flex-direction:column;justify-content:center;height:100%;gap:${4 * u}px"><div style="display:flex">${small(y + '년')}<span style="flex:1"></span>${small(Math.floor(nd / all * 100) + '%')}</div><div style="height:${7 * u}px;border-radius:99px;background:rgba(74,59,54,.1);overflow:hidden"><div style="height:100%;width:${nd / all * 100}%;background:${WATER};border-radius:99px"></div></div>${small('남은 날 ' + (all - nd) + '일')}</div>`;
  const weather = sk ? pair(pic(skyPic(sk.kind), tight ? 26 : 36), (tight ? big(`${sk.t}° ${esc(sk.word)}`, 17) : big(`${sk.t}°`) + small(esc(sk.word))) + small(`${esc(cityN)} · Open-Meteo`, 8.5)) : today;
  const degrees = sd ? pair(pic(sd.rain >= 50 ? 'shop_mochi_101' : sd.hi < 10 ? ['shop_animal_133', 'shop_mochi_65'][st] : sd.hi >= 27 ? ['shop_daily_7', 'shop_mochi_14'][st] : ['shop_animal_142', 'shop_mochi_106'][st], tight ? 25 : 34),
    (tight ? '' : small(skyTomorrow ? '내일' : '오늘', 11)) + big(`${sd.hi}° / ${sd.lo}°`, 18) + small(`${tight ? (skyTomorrow ? '내일 ' : '오늘 ') : '비 · 눈 '}${sd.rain}%`)) : year;
  const e = M.mainDday(S.meta.events);
  const dd = e ? `<div class="cc">${big(esc(M.dday(e, M.ymd(M.todayKey(now)))), 27)}${small(esc(e.title), 14)}</div>` : `<div class="cc">${pic(['shop_plan_19', 'shop_mochi_31'][st], 28)}${small('디데이 정하기')}</div>`;
  const chip = L.chipLine ? `border:${u}px solid rgba(74,59,54,.6)` : `background:${L.chip}`;
  const mini = (t, a, flex = 1) => `<button class="mini" data-a="${a}" style="height:${20 * u}px;${fB(12 * u)};${chip};flex:${flex}">${t}</button>`;
  const reset = `<svg viewBox="0 0 24 24" style="width:${11 * u}px;height:${11 * u}px"><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const dial = (name, a, id) => `<button class="dial" data-a="${a}">${small(name, 11)}<div id="${id}" class="ell" style="${fT(25 * u)};line-height:1.1;font-variant-numeric:tabular-nums"></div></button>`;
  const go = (a, id) => `<button class="mini go" data-a="${a}" id="${id}G" data-chip="${esc(chip)}" style="height:${20 * u}px;${fB(12 * u)};${chip};flex:1"></button>`;      // 시작 · 멈춤 (글은 live() 가 써요)
  const again = a => `<button class="again" data-a="${a}" aria-label="처음으로" style="width:${22 * u}px;height:${22 * u}px;top:${(inPad[0] === '8' ? -6 : -3) * u}px;right:${(inPad[0] === '8' ? -7 : -4) * u}px">${reset}</button>`;      // 처음으로: 칸 오른쪽 위
  const timer = `<div style="position:relative;display:flex;flex-direction:column;height:100%;gap:${2 * u}px">${dial('타이머', 'timer', 'dTimer')}<div style="display:flex;gap:${5 * u}px">${mini(T.mins + '분', 'mins')}${go('timer', 'dTimer')}</div>${again('treset')}</div>`;
  const watch = `<div style="position:relative;display:flex;flex-direction:column;height:100%;gap:${2 * u}px">${dial('스톱워치', 'watch', 'dWatch')}<div style="display:flex;justify-content:center"><div style="width:calc(50% - ${2.5 * u}px);display:flex">${go('watch', 'dWatch')}</div></div>${again('wreset')}</div>`;
  // 이번 주 기록: 그날 칸에 글이 있거나 할 일을 끝낸 날
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), mon = new Date(t0 - ((t0.getDay() + 6) % 7) * 864e5), tk = M.todayKey(now);
  const days = [...Array(7)].map((_, i) => M.todayKey(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)));
  const wrote = days.map(k => k <= tk && (!!((S.meta.days || {})[k] || '').trim() || ((S.meta.todos || {})[k] || []).some(t => t.done)));
  const week = `<div style="display:flex;flex-direction:column;justify-content:center;height:100%;gap:${5 * u}px"><div style="display:flex">${small('이번 주 기록')}<span style="flex:1"></span>${small(wrote.filter(Boolean).length + '일')}</div><div style="display:flex">${days.map((k, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:${2 * u}px"><span style="${fB(10 * u)};color:${k === tk ? INK : SUB}">${'월화수목금토일'[i]}</span><span style="height:${14 * u}px;display:flex;align-items:center">${wrote[i] ? pic('st_heart_gloss_pink', 13) : `<span style="width:${9 * u}px;height:${9 * u}px;border-radius:50%;border:${u}px solid rgba(74,59,54,.18)"></span>`}</span></div>`).join('')}</div></div>`;
  const pencils = pair(coin((tight ? 24 : 30) * u), big(String(M.balance(S.meta)), tight ? 20 : 22) + small('모은 연필'));
  const folder = `<div class="cc" style="gap:${3 * u}px">${[0, 1].map(r => `<div style="display:flex;gap:${4 * u}px">${[0, 1, 2, 3].map(c => boxPic(r * 4 + c, (tight ? 15 : 18) * u, st)).join('')}</div>`).join('')}${small('바로가기', 11)}</div>`;
  const gap = 8 * u;
  const cellOf = { weather: cell(weather, 'sky'), degrees: cell(degrees, sk ? 'skyday' : ''), dday: cell(dd, 'dday'), timer: cell(timer), week: cell(week), pencils: cell(pencils), watch: cell(watch) };
  const cs = tilesOn().map(k => cellOf[k]).concat(cell(folder, 'box')), top = cs.length <= 3 ? cs.length : Math.ceil(cs.length / 2);      // 고른 칸 + 바로가기를 두 줄로 (셋 이하는 한 줄)
  const rowOf = l => `<div class="trow" style="gap:${gap}px">${l.join('')}</div>`;
  return `<div style="display:flex;flex-direction:column;gap:${gap}px;height:100%">${rowOf(cs.slice(0, top))}${cs.length > top ? rowOf(cs.slice(top)) : ''}</div>`;
}
function coin(s) {
  return `<svg viewBox="0 0 100 100" style="width:${s}px;height:${s}px;flex:none"><circle cx="50" cy="50" r="45" fill="#F6CF6B" stroke="#8A6410" stroke-width="6"/><g transform="rotate(40 50 50)"><rect x="41" y="20" width="18" height="9" fill="#E98F88"/><rect x="41" y="29" width="18" height="31" fill="#FFFDF6"/><path d="M41 60h18l-9 20z" fill="#8A6410"/></g></svg>`;
}
const BOX = [['today', '오늘 쪽'], ['month', '이번 달'], ['week', '이번 주'], ['events', '일정 넣기'], ['index', '목차'], ['shelf', '책장'], ['stickers', '스티커'], ['shop', '상점']];
function boxPic(n, h, st) {
  if (st === 0 && n === 7) return coin(h * 0.84);
  const k = st === 0 ? ['shop_daily_176', 'shop_plan_19', 'shop_daily_136', 'shop_daily_121', 'shop_daily_151', 'shop_plan_6', 'st_heart_gloss_pink', ''][n] : ['shop_mochi_161', 'shop_mochi_31', 'shop_mochi_111', 'shop_mochi_1', 'shop_mochi_191', 'shop_mochi_61', 'shop_mochi_51', 'shop_mochi_11'][n];
  if (st === 0 && (n === 1 || n === 5)) return `<span style="width:${h}px;height:${h}px;overflow:hidden;display:inline-block;flex:none"><img src="${M.img(k)}" alt="" style="width:${h}px;height:${h * 1.42}px;object-fit:contain;object-position:top"></span>`;
  return `<img src="${M.img(k)}" alt="" style="width:${h}px;height:${h}px;object-fit:contain;flex:none">`;
}
function restBox(u, L) {
  u = Math.min(u * 1.1, 2);
  return `<div class="rbx" data-a="boxclose"><div class="rbin" style="padding:${16 * u}px;gap:${10 * u}px"><div class="bg" style="${boxCss(L, 22, u)}"></div>${boxDeco(L, 22, u)}<div style="position:relative;${fT(17 * u)};text-align:center">바로가기</div>
    ${[0, 1].map(r => `<div style="position:relative;display:flex;gap:${10 * u}px">${[0, 1, 2, 3].map(c => { const n = r * 4 + c; return `<button class="rb" data-go="${BOX[n][0]}" style="width:${72 * u}px;height:${78 * u}px;gap:${5 * u}px">${boxPic(n, 42 * u, L.base)}<span style="${fT(14 * u)}">${BOX[n][1]}</span></button>`; }).join('')}</div>`).join('')}</div></div>`;
}
function picker() {
  const auto = localStorage.getItem(REST_KEY) !== 'off';
  return `<div class="rbx" data-a="pickclose"><div class="pick"><div style="display:flex;align-items:center"><b style="font-weight:normal;font-size:19px">대시보드 모양</b><span style="flex:1"></span><button class="dbtn" style="position:static" data-a="pickclose" aria-label="닫기">\u2715</button></div>
    ${lookGrid()}
    <label class="auto">날씨 도시 <select data-a="city" style="font:inherit;margin-left:6px;padding:3px 6px;border-radius:8px;border:1px solid rgba(74,59,54,.25);background:#fff;color:${INK}">${CITIES.map(([c]) => `<option ${c === skyCity() ? 'selected' : ''}>${c}</option>`).join('')}</select><span style="color:${SUB};font-size:13px;margin-left:8px">고른 도시의 날씨만 받아요 (내 위치는 쓰지 않아요)</span></label>
    ${DESK ? '' : `<label class="auto"><input type="checkbox" data-a="auto" ${auto ? 'checked' : ''}> 3분 동안 손대지 않으면 저절로 열기 (화면보호기처럼)</label>
    <div class="wrow"><button class="wbig" data-a="wall">바탕화면으로 쓰기</button><button class="wbig ghost" data-a="full">이 창을 전체 화면으로</button></div>`}</div></div>`;
}
/** 바탕화면으로 쓰기 안내 (교무실 타이쿤과 같은 방법: 주소 하나를 바탕화면 프로그램 · 크롬 시작 화면에) */
const deskUrl = () => `${location.origin}/dakku/app/?desk&look=${picked}`;
function wallBox() {
  return `<div class="rbx" data-a="wallclose"><div class="pick wall"><div style="display:flex;align-items:center"><b style="font-weight:normal;font-size:19px">바탕화면으로 쓰기</b><span style="flex:1"></span><button class="dbtn" style="position:static" data-a="wallclose" aria-label="닫기">\u2715</button></div>
    <p>컴퓨터 바탕화면이나 두 번째 모니터에 <b>대시보드만 가득</b> 띄워 둘 수 있어요. 일정 · 할 일은 5분마다 저절로 새로 받아요. 주소는 하나예요.</p>
    <div class="wurl"><code>${esc(deskUrl())}</code><button class="wbig" data-a="wallcopy">주소 복사</button></div>
    <ol class="wst">
      <li><b>크롬 시작 화면 (프로그램 없이)</b> 크롬 설정 › 시작 그룹 › 특정 페이지 열기에 주소를 넣어요. 크롬을 켜면 대시보드가 열리고, 아래 왼쪽 [전체 화면]을 누르면 화면 가득 보여요.</li>
      <li><b>맥 · Plash (무료)</b> App Store에서 Plash를 받아 메뉴 막대 아이콘 › Add Website에 주소를 넣어요. 로그인은 Plash의 Browsing Mode를 켜고 한 번 해요.</li>
      <li><b>윈도우 · Lively Wallpaper (무료)</b> Microsoft Store에서 받아 [+] 배경 추가 › URL에 주소를 넣어요. 로그인은 그 배경의 ⋯ › 사용자 지정에서 한 번 해요.</li>
    </ol>
    <p class="wnote">바탕화면 프로그램 안에서 로그인이 막히면 크롬 시작 화면 방법이 가장 확실해요. 마우스를 움직이면 아래 왼쪽에 모양 바꾸기 · 전체 화면 단추가 잠깐 보여요.</p>
    <div class="wrow"><button class="wbig" data-a="wallopen">지금 바탕화면으로 열어 보기</button></div></div></div>`;
}

// ── 움직이는 것 (타이머 · 스톱워치) · 칸 맞추기
const fmt = s => { const n = Math.floor(s), h = Math.floor(n / 3600); return h > 0 ? `${h}:${String(Math.floor(n / 60) % 60).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}` : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const remain = () => T.end ? Math.max(0, (T.end - Date.now()) / 1000) : T.left ?? T.mins * 60;
function goBtn(sel, on, rang) {
  const g = el.querySelector(sel); if (!g) return;
  const t = rang ? '\u2713 확인' : on ? '\u275A\u275A 멈춤' : '\u25B6 시작';
  if (g.textContent !== t) g.textContent = t;
  g.style.cssText = g.style.cssText.replace(/;?background:[^;]*|;?color:[^;]*/g, '') + (on ? `;background:${WATER};color:#fff` : `;${g.dataset.chip};color:${INK}`);
  g.setAttribute('aria-label', rang ? '다 됐어요, 확인' : on ? '멈추기' : '시작하기');
}
function live() {
  if (T.end && Date.now() >= T.end) { T.end = null; T.left = null; T.rang = true; try { navigator.vibrate?.([200, 100, 200]); } catch { } }
  const a = el.querySelector('#dTimer'), b = el.querySelector('#dWatch');
  if (a) { a.textContent = T.rang ? '다 됐어요' : fmt(Math.ceil(remain())); goBtn('#dTimerG', !!T.end, T.rang); }
  if (b) { b.textContent = fmt(T.kept + (T.from ? (Date.now() - T.from) / 1000 : 0)); goBtn('#dWatchG', !!T.from, false); }
  hands();
  fitMonth(); fitEvents(); fitChecks();
}

// ── 옆으로 밀면 다른 모양 (2026-12-23, 터치 화면)
let swX = null, swY = 0;
document.addEventListener('touchstart', e => { if (!el || el.classList.contains('hide') || !el.contains(e.target) || e.touches.length !== 1 || pickOpen || boxOpen || wallOpen || e.target.closest('input, select, textarea')) { swX = null; return; } swX = e.touches[0].clientX; swY = e.touches[0].clientY; }, { passive: true });
document.addEventListener('touchend', e => {
  if (swX == null) return; const t = e.changedTouches[0], dx = t.clientX - swX, dy = t.clientY - swY; swX = null;
  if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 1.8) setLook((picked + (dx < 0 ? 1 : LOOKS.length - 1)) % LOOKS.length);
}, { passive: true });

// ── 누르기
document.addEventListener('click', async e => {
  if (!el || el.classList.contains('hide') || !el.contains(e.target)) return;
  const look = e.target.closest('[data-look]');
  if (look) { setLook(+look.dataset.look); return; }
  if (DESK) {
    const lb = document.getElementById('loginBox');
    if (lb && !lb.classList.contains('hide') && !e.target.closest('[data-a="login"]')) lb.classList.add('hide');
    const da = e.target.closest('[data-a]')?.dataset.a;
    if (da === 'lookprev' || da === 'looknext') { setLook((picked + (da === 'looknext' ? 1 : LOOKS.length - 1)) % LOOKS.length); return; }
    if (da === 'login') { e.stopPropagation(); lb?.classList.toggle('hide'); return; }
    if (da === 'full') { toggleFull(); return; }
    // 다이어리로 가는 것(바로가기 · 디데이)은 새 창으로
    const g = e.target.closest('[data-go]');
    if (g || da === 'dday') { window.open(location.pathname, '_blank'); boxOpen = false; draw(); return; }
  }
  const ck = e.target.closest('[data-check]'), ckd = e.target.closest('[data-checkdel]');
  if (ckd) { const id = ckd.dataset.checkdel; H.metaEdit(m => { const n = (m.checks || []).length; m.checks = (m.checks || []).filter(t => t.id !== id); if (m.checks.length === n) return false; }).then(() => draw()); draw(); return; }
  if (ck) { const id = ck.dataset.check; H.metaEdit(m => { const t = (m.checks || []).find(x => x.id === id); if (!t) return false; t.done = !t.done; }).then(() => draw()); draw(); return; }
  // 체크리스트 칸은 ＋ 를 조금 빗나가도 다이어리로 가지 않고 넣기 줄이 떠요 (2026-12-28 문쌤, 앱 Rest.swift 와 같이)
  if (e.target.closest('.cki')) return;
  if (e.target.closest('[data-a="checkadd"]') || e.target.closest('.card')?.querySelector('.ckl')) { addingCheck = true; draw(); el.querySelector('.cki')?.focus(); return; }
  const todo = e.target.closest('[data-todo]');
  if (todo) { const ok = await H.toggleTodo(todo.dataset.day, todo.dataset.todo); if (ok) draw(); return; }
  const go = e.target.closest('[data-go]');
  if (go) { const k = go.dataset.go; close(); H.go?.(k); return; }
  const b = e.target.closest('[data-a]'), a = b?.dataset.a;
  if (a === 'auto') { localStorage.setItem(REST_KEY, b.checked ? 'on' : 'off'); return; }
  if (a === 'close') return close();
  if (a === 'looks') { pickOpen = true; draw(); return; }
  if (a === 'full') { toggleFull(); return; }
  if (a === 'wall') { pickOpen = false; wallOpen = true; draw(); return; }
  if (a === 'wallcopy') { try { await navigator.clipboard.writeText(deskUrl()); b.textContent = '복사했어요'; } catch { b.textContent = '주소를 골라 복사해요'; } return; }
  if (a === 'wallopen') { window.open(deskUrl(), '_blank'); return; }
  if (a === 'wallclose') { if (e.target === b || e.target.closest('button[data-a="wallclose"]')) { wallOpen = false; draw(); } return; }
  if (a === 'pickclose') { if (e.target === b || e.target.closest('button[data-a="pickclose"]')) { pickOpen = false; draw(); } return; }
  if (a === 'box') { boxOpen = true; draw(); return; }
  if (a === 'boxclose') { if (e.target === b) { boxOpen = false; draw(); } return; }
  if (a === 'sky') { loadSky(true); return; }
  if (a === 'skyday') { skyTomorrow = !skyTomorrow; draw(); return; }
  if (a === 'city') return;
  if (a === 'dday') { close(); H.go?.('events'); return; }
  if (a === 'timer') { if (T.rang) { T.rang = false; T.left = null; } else if (T.end) { T.left = remain(); T.end = null; } else { T.end = Date.now() + remain() * 1000; T.left = null; } live(); return; }
  if (a === 'mins') { T.end = null; T.left = null; T.rang = false; T.mins = MINS.find(m => m > T.mins) || MINS[0]; localStorage.setItem('dakku-web-restMins', T.mins); draw(); return; }
  if (a === 'mprev' || a === 'mnext') { shiftM += a === 'mprev' ? -1 : 1; draw(); return; }
  if (a === 'mnow') { shiftM = 0; draw(); return; }
  if (a === 'reload') { if (DESK) location.reload(); else { const q = new URL(location.href); q.searchParams.set('dash', '1'); location.replace(q); } return; }
  if (a === 'treset') { T.end = null; T.left = null; T.rang = false; live(); return; }
  if (a === 'watch') { if (T.from) { T.kept += (Date.now() - T.from) / 1000; T.from = null; } else T.from = Date.now(); live(); return; }
  if (a === 'wreset') { T.from = null; T.kept = 0; live(); return; }
  if (e.target.closest('[data-close]') && !e.target.closest('button')) close();
});
function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else (document.documentElement.requestFullscreen?.() || Promise.resolve()).catch(() => { });
}
document.addEventListener('fullscreenchange', () => { if (el && !el.classList.contains('hide')) draw(); });
// 바탕화면: 두 번 누르면 전체 화면
if (DESK) document.addEventListener('dblclick', e => { if (el && el.contains(e.target) && !e.target.closest('button')) toggleFull(); });
// 바탕화면: 마우스를 움직이면 모양 단추를 잠깐 보여요
if (DESK) addEventListener('mousemove', () => {
  const c = el && el.querySelector('.dskc'); if (!c) return;
  c.classList.add('on'); clearTimeout(ctlT); ctlT = setTimeout(() => { ctlT = null; c.classList.remove('on'); }, 2600);
}, { passive: true });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && el && !el.classList.contains('hide') && !e.target.classList?.contains('cki')) { if (pickOpen || boxOpen || wallOpen) { pickOpen = boxOpen = wallOpen = false; draw(); } else close(); } });

const CSS = `
#dash{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;color:${INK};font-family:'OngleipUnz',sans-serif;user-select:none;-webkit-user-select:none}
#dash .dback{position:absolute;inset:0}
#dash .dz{position:relative}
#dash .card{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0}
#dash .card>.bg,#dash .tl>.bg,#dash .rbin>.bg,#dash .pc>.bg{position:absolute;inset:0}
#dash .deco{position:absolute;pointer-events:none}
#dash .in{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
#dash .in>div{flex:1}
#dash .tp{position:absolute;pointer-events:none;z-index:3}
#dash .pet{position:absolute;object-fit:contain;pointer-events:none;z-index:2}
#dash .bob{animation:dbob 3s ease-in-out infinite}
#dash.still *{animation:none!important}
@keyframes dbob{50%{transform:translateY(-3.5%)}}
@media (prefers-reduced-motion:reduce){#dash .bob{animation:none}}
#dash .tm{font-variant-numeric:tabular-nums;white-space:nowrap}
#dash .ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
#dash .er{display:flex;align-items:center;break-inside:avoid}
#dash .ch{display:flex;align-items:center;justify-content:center;border-radius:99px;flex:none;white-space:nowrap}
#dash .mr{display:flex;height:var(--ch,20px)}
#dash .mc{flex:1;display:flex;align-items:center;justify-content:center;font-size:calc(var(--z,12px)*1.1)}
#dash .mc.wd{font-size:calc(var(--z,12px)*.78*1.1)}
#dash .dn{position:relative;display:inline-flex;align-items:center;justify-content:center;width:calc(var(--z,12px)*1.6);height:calc(var(--z,12px)*1.6);border-radius:50%}
#dash .dn.today{background:${WATER}}
#dash .dn.dot::after{content:'';position:absolute;left:50%;bottom:calc(var(--z,12px)*.02);width:calc(var(--z,12px)*.24);height:calc(var(--z,12px)*.24);margin-left:calc(var(--z,12px)*-.12);border-radius:50%;background:#E79A93}
#dash .td{display:flex;align-items:center;width:100%;border:0;background:none;padding:0;text-align:left;color:${INK};font-family:inherit}
#dash .ckr{display:flex;align-items:center}
#dash .ckx{flex:none;border:0;background:none;color:${SUB};opacity:0;cursor:pointer;border-radius:50%;font-family:inherit;padding:0}
#dash .ckr:hover .ckx,#dash .ckx:focus-visible{opacity:.75}
@media (hover:none){#dash .ckx{opacity:.4}}
#dash .cka{flex:none;border-radius:99px;border:0;color:${INK};cursor:pointer;font-family:inherit;padding:0;display:flex;align-items:center;justify-content:center}
#dash .cki{width:100%;box-sizing:border-box;border:1px solid rgba(74,59,54,.25);border-radius:8px;padding:0 8px;font-family:inherit;color:${INK};background:#fff;outline:none}
#dash .cki:focus{border-color:${WATER}}
#dash .tn{white-space:pre-line;overflow:hidden;overflow-wrap:anywhere}
#dash .agd{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
#dash .tdy{flex:none}
#dash .trow{flex:1;display:flex;min-height:0}
#dash .tl{position:relative;flex:1;min-width:0;display:flex}
#dash .tl[data-a]{cursor:pointer}
#dash .tin{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center}
#dash .cc{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;text-align:center}
#dash .dial{flex:1;border:0;background:none;color:${INK};font-family:inherit;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:0}
#dash .mini{border:0;border-radius:99px;color:${INK};font-family:inherit;display:flex;align-items:center;justify-content:center;padding:0}
#dash .dbtn{position:absolute;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:5;border:0;background:rgba(255,255,255,.55);color:${INK};border-radius:99px;height:30px;min-width:30px;padding:0 11px;font-family:inherit;font-size:14px;opacity:.6}
#dash .dbtn:hover{opacity:1}
#dash .dx{left:10px}
#dash .dl{right:10px}
#dash .dr{right:${DESK ? 10 : 70}px}${DESK ? '\n#dash .dr{opacity:0;transition:opacity .3s}#dash:hover .dr{opacity:.6}' : ''}
#dash .again{position:absolute;border:0;background:none;color:${SUB};padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer}
#dash .marr{border:0;border-radius:99px;color:${INK};padding:0;cursor:pointer;flex:none}
#dash .mnow{border:0;background:none;padding:2px 6px;cursor:pointer;font-family:inherit}
#dash .rbx{position:fixed;inset:0;z-index:10;background:rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center}
#dash .rbin{position:relative;display:flex;flex-direction:column;align-items:center}
#dash .rb{border:0;background:none;color:${INK};font-family:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0}
#dash .pick{background:#F2EDE3;border-radius:20px;padding:16px;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 40px);overflow:auto;display:flex;flex-direction:column;gap:12px}
#dash .pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:14px;padding-top:12px}
#dash .pl{border:0;background:none;padding:0;font-family:inherit;color:${INK};display:flex;flex-direction:column;gap:7px}
#dash .pv{position:relative;display:flex;gap:7px;padding:10px;height:84px;border-radius:12px;box-shadow:0 0 0 1px rgba(74,59,54,.15)}
#dash .pl.on .pv{box-shadow:0 0 0 2.5px ${INK}}
#dash .pc{position:relative;display:flex;align-items:center;justify-content:center;gap:4px;font-size:17px;min-width:0}
#dash .pc img{position:relative;width:24px;height:24px;object-fit:contain}
#dash .pc span{position:relative}
#dash .pn{display:flex;align-items:center;justify-content:center;gap:5px;font-size:15px}
#dash .ck{width:14px;height:14px;border-radius:50%;background:${INK};box-shadow:inset 0 0 0 3px #F2EDE3, 0 0 0 1.5px ${INK}}
#dash .ck.no{background:none;box-shadow:0 0 0 1.5px ${SUB}}
#dash .dskc{position:absolute;z-index:6;display:flex;gap:2px;padding:2px;border-radius:99px;background:rgba(255,255,255,.72);box-shadow:0 1px 6px rgba(0,0,0,.08);opacity:0;transition:opacity .35s}
#dash .dskc.on,#dash .dskc:hover,#dash .dskc:focus-within{opacity:1}
#dash .dskc button{border:0;background:none;border-radius:99px;color:${INK};font:inherit;font-family:inherit;display:flex;align-items:center;justify-content:center;padding:0;white-space:nowrap;cursor:pointer}
#dash .dskc button:hover{background:rgba(74,59,54,.08)}
#dash .dsko{position:absolute;left:50%;transform:translateX(-50%);z-index:6;border:0;background:none;padding:2px 8px;color:inherit;font-family:inherit;opacity:.55;cursor:pointer;white-space:nowrap}
#dash .dsko:hover{opacity:.9;text-decoration:underline}
#dash .auto{display:flex;align-items:center;gap:8px;font-size:15px;padding-top:4px}
#dash .wrow{display:flex;gap:8px;flex-wrap:wrap}
#dash .wbig{border:0;border-radius:99px;background:${INK};color:#fff;font-family:inherit;font-size:15px;padding:9px 16px;cursor:pointer}
#dash .wbig.ghost{background:rgba(74,59,54,.08);color:${INK}}
#dash .wall p{margin:0;font-size:15px;line-height:1.55}
#dash .wall b{font-weight:normal;color:${INK}}
#dash .wurl{display:flex;gap:8px;align-items:center;background:#fff;border-radius:12px;padding:8px 8px 8px 12px}
#dash .wurl code{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;user-select:all;-webkit-user-select:all}
#dash .wst{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:9px;font-size:14.5px;line-height:1.55}
#dash .wst b{display:block;font-size:15.5px}
#dash .wnote{color:${SUB};font-size:13.5px!important}
`;
