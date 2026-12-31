// DAKKU 웹 — 다이어리 화면 (보기 · 스티커 · 글 · 저장)
// 로그인 안 함 = 이 브라우저(localStorage)에만, 로그인 = 앱과 같은 서버 자리 (sync.js)
import * as M from './model.js';
import { pageBase, itemInner, styledText, coverBase, esc } from './render.js';
import * as Sync from './sync.js';
import { wideBase } from './wide.js';

const $ = s => document.querySelector(s);
const LOCAL = 'dakku-web-diary';
const Q = new URLSearchParams(location.search);

export const S = {
  mode: 'local',      // local · cloud
  uid: null, user: null,
  meta: null, pages: [],
  ink: new Set(),     // 펜 그림이 있는 쪽
  pageT: {},          // 쪽 번호 → 서버에서 받은 t (펜 그림을 다시 받을지 정해요)
  photoT: null,       // photos 이름 → t (ink-… · mine-… 를 알아요). 못 물었으면 null
  mine: [], mineDoc: {},   // 내가 만든 스티커 (앱 my_… 이름) · 그 이름 → photos 문서 이름
  base: {},           // 쪽 번호 → { raw: 마지막으로 맞춘 j, updateTime }
  dirty: new Set(),
  sel: null, editing: null, cur: null,
  saving: false, lastSync: 0, demo: Q.has('demo'),
  book: null,         // null = 첫 다이어리, 아니면 책장의 다른 다이어리 번호
  desk: Q.has('desk'), // 바탕화면 (?desk): 대시보드만 창 가득, 5분마다 · 날이 바뀌면 다시 받아요
  authKnown: false,   // 로그인했는지 알게 됐는지 (모르는 동안엔 '로그인하면…' 줄을 보이지 않아요)
};
if (S.desk) document.documentElement.classList.add('desk');
window.__dakku = S;

// ── 작은 도우미
let toastT;
export function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
const clock = d => d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
function status(t) { $('#status').textContent = t; }
export const pageById = id => (id === 'cover' ? COVER : S.pages.find(p => p.id === id));
// ── 표지도 쪽처럼 고쳐요 (2027-01-01 문쌤). 붙인 것은 다이어리 설정 meta.cover.items 안에 있어요 (앱 Cover.items 와 같은 자리)
export const COVER0 = () => ({ color: 0, pattern: 0, label: 0, font: M.UNZ, sticker: '' });
const coverOf = m => (m.cover = Object.assign(COVER0(), m.cover || {}));
export const COVER = {
  id: 'cover', kind: 'cover', paper: 0,
  get items() { const c = S.meta.cover || coverOf(S.meta); return (c.items ||= []); },
  set items(v) { (S.meta.cover || coverOf(S.meta)).items = v; },
};
let coverWas = '[]';                       // 서버와 마지막으로 맞춘 표지 스티커 · 글
const coverSynced = () => { coverWas = JSON.stringify(S.meta.cover?.items || []); };
const mergeItems = (was, mine, theirs) => merge({ items: JSON.parse(was) }, { items: mine }, { items: theirs }).items;
/** 서버에서 새로 받은 설정으로 바꿀 때: 그 사이 내가 더 고친 표지는 잃지 않고, 안 바뀐 것은 같은 물건 그대로(끄는 중 · 쓰는 중이어도 안 끊기게) */
function adoptMeta(m, was = coverWas) {
  const live = COVER.items, before = JSON.stringify(live), theirs = m.cover?.items || [];
  const out = mergeItems(was, live, theirs).map(it => live.find(x => x.id === it.id && JSON.stringify(x) === JSON.stringify(it)) || it);
  S.meta = m; coverWas = JSON.stringify(theirs); COVER.items = out;
  if (JSON.stringify(out) !== before && !S.editing) drawCover();
}
async function saveCover() {
  const mine = JSON.parse(JSON.stringify(COVER.items)), was = coverWas, sent = JSON.stringify(mine);
  const bad = M.checkPage({ id: 'COVER', kind: 'cover', paper: 0, items: mine });
  if (bad.length) { console.error('앱이 못 읽는 모양', bad); toast('표지를 저장하지 못했어요 (모양 확인 필요)'); S.dirty.delete('cover'); return; }
  const fix = m => { if (m === S.meta) return; coverOf(m).items = mergeItems(was, mine, m.cover?.items || []); };
  fix.sent = sent;
  if (!await metaEdit(fix)) throw new Error('표지 저장 실패');
  if (fix.clean) S.dirty.delete('cover');
}
const ctx = () => ({ pages: S.pages, meta: S.meta });
const SVG = {
  text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 6V4h14v2M12 4v16M9 20h6"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg>',
  rot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg>',
  page: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
};

// ── 글씨체 (구글 폰트에 있는 것만 웹에서 불러요)
function loadFonts() {
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?' + M.GOOGLE_FAMILIES.map(f => 'family=' + f.replace(/ /g, '+')).join('&') + '&display=swap';
  document.head.appendChild(l);
}

// ── 이 브라우저 다이어리
function loadLocal() {
  try { const o = JSON.parse(localStorage.getItem(LOCAL) || 'null'); if (o && o.meta && Array.isArray(o.pages)) return o; } catch { }
  const d = M.starterDiary(); localStorage.setItem(LOCAL, JSON.stringify(d)); return d;
}
export function saveLocal() { if (S.demo) return; localStorage.setItem(LOCAL, JSON.stringify({ meta: S.meta, pages: S.pages })); }
function useLocal() {
  const d = loadLocal();
  S.mode = 'local'; S.meta = d.meta; S.pages = orderPages(d.meta, d.pages); S.ink = new Set(); S.base = {}; S.dirty.clear();
  S.pageT = {}; S.photoT = null; S.mine = []; S.mineDoc = {}; coverSynced();
  if (S.demo) addDemo();
  status('이 브라우저에만 저장돼요');
}
function orderPages(meta, pages) {
  const by = new Map(pages.map(p => [p.id, p]));
  const out = (meta.order || []).map(id => by.get(id)).filter(Boolean);
  if (!meta.order) return pages;
  return out;
}
/** 화면 찍기용 본보기 일정 · 할 일 (?demo, 저장하지 않아요) */
function addDemo() {
  const t = M.today(), k = n => M.key(M.addDays(t, n));
  S.meta.events = [{ id: M.uuid(), date: k(3), title: '가족 여행', dday: false }, { id: M.uuid(), date: k(3), title: '친구들과 파티', dday: false }, { id: M.uuid(), date: k(9), title: '한 해 돌아보기', dday: false },
    { id: M.uuid(), date: k(10), title: '해돋이 보기', dday: false }, { id: M.uuid(), date: k(24), title: '엄마 생일', dday: false }, { id: M.uuid(), date: k(47), title: '설날 귀성', dday: false }, { id: M.uuid(), date: k(70), title: '개학', dday: true }];
  S.meta.todos = { [k(0)]: [{ id: M.uuid(), text: '수학 숙제 걷기', done: false }, { id: M.uuid(), text: '우유 사기', done: false }, { id: M.uuid(), text: '보고서 보내기', done: true }] };
  S.meta.days = { [k(0)]: '운동 30분\n책 20쪽' };
  S.meta.checks = ['택배 보내기', '세탁소 옷 찾기', '엄마 선물 고르기', '도서관 책 반납'].map((text, i) => ({ id: M.uuid(), text, done: i === 1 }));
  S.meta.wallet = { earned: { start: 1000 }, owned: {} };
}

// ── 서버 다이어리
async function useCloud(uid) {
  status('다이어리를 받는 중…');
  const meta = await Sync.getMeta(uid, S.book);
  if (!meta) {
    useLocal(); renderAll();
    banner('이 계정에는 아직 다이어리가 없어요. 아이폰 · 아이패드 DAKKU 앱에서 같은 계정으로 로그인하면 여기서도 같은 다이어리가 보여요. 지금은 이 브라우저 다이어리를 보여 드려요.');
    return;
  }
  if (S.desk) {        // 바탕화면: 대시보드에 쓰는 설정(일정 · 할 일 · 메모)만 받아요
    S.mode = 'cloud'; S.uid = uid; S.meta = meta.meta; S.metaUpdate = meta.updateTime; S.pages = []; S.lastSync = Date.now();
    renderAll(); return;
  }
  const [remote, ink, photos] = await Promise.all([Sync.listPages(uid, S.book), Sync.pagesWithInk(uid, S.book), Sync.listPhotos(uid)]);
  S.mode = 'cloud'; S.uid = uid; S.meta = meta.meta; S.metaUpdate = meta.updateTime; coverSynced();
  S.base = {}; S.dirty.clear(); S.pageT = {};
  for (const [id, r] of Object.entries(remote)) { S.base[id] = { raw: r.raw, updateTime: r.updateTime }; S.pageT[id] = r.t; }
  readPhotos(photos);
  S.pages = (meta.meta.order || []).filter(id => remote[id]).map(id => remote[id].page);
  S.ink = ink || new Set();
  S.inkUnknown = !ink;
  S.lastSync = Date.now();
  status('이어 쓰기 켜짐 · ' + clock(new Date()) + '에 맞췄어요');
  renderAll();
}
/** 다른 기기에서 고친 것 받기 (창으로 돌아올 때) */
async function repull(force = false) {
  if (S.mode !== 'cloud' || S.dirty.size || S.saving || S.editing || (!force && Date.now() - S.lastSync < 15000)) return false;
  S.lastSync = Date.now();
  try {
    const meta = await Sync.getMeta(S.uid, S.book); if (!meta) return false;
    if (S.desk) {         // 바탕화면: 설정만
      if (meta.updateTime === S.metaUpdate) return false;
      S.meta = meta.meta; S.metaUpdate = meta.updateTime; renderAll(); return true;
    }
    const [remote, photos] = await Promise.all([Sync.listPages(S.uid, S.book), Sync.listPhotos(S.uid)]);
    if (S.dirty.size || S.editing) return false;
    const changed = meta.updateTime !== S.metaUpdate || Object.keys(remote).some(id => S.base[id]?.updateTime !== remote[id].updateTime) || Object.keys(remote).length !== Object.keys(S.base).length;
    const picsChanged = photos && JSON.stringify(picsOf(photos)) !== JSON.stringify(picsOf(S.photoT || {}));      // 앱이 펜 그림 · 내 스티커를 새로 올림
    if (!changed && !picsChanged) return false;
    if (photos) readPhotos(photos);
    if (changed) {
      S.meta = meta.meta; S.metaUpdate = meta.updateTime; coverSynced();
      S.base = {}; S.pageT = {}; for (const [id, r] of Object.entries(remote)) { S.base[id] = { raw: r.raw, updateTime: r.updateTime }; S.pageT[id] = r.t; }
      S.pages = (meta.meta.order || []).filter(id => remote[id]).map(id => remote[id].page);
      const ink = await Sync.pagesWithInk(S.uid, S.book); if (ink) { S.ink = ink; S.inkUnknown = false; }
    }
    renderAll(); toast('다른 기기에서 고친 것을 받았어요');
    status('이어 쓰기 켜짐 · ' + clock(new Date()) + '에 맞췄어요');
    return true;
  } catch { return false; }
}
/** photos 목록 중 펜 그림 · 내 스티커만 (바뀌었는지 볼 때) */
const picsOf = o => Object.fromEntries(Object.entries(o).filter(([n]) => n.startsWith('ink-') || n.startsWith('mine-')).sort());
/** photos 목록 → 내 스티커 이름들. 앱 이름 my_… 를 photos 의 mine-… 에서 찾아요 (mine-my_… 와 mine-… 둘 다 알아들어요) */
function readPhotos(list) {
  S.photoT = list || null; S.mine = []; S.mineDoc = {};
  if (!list) return;
  for (const [n] of Object.entries(list).filter(([n]) => n.startsWith('mine-')).sort((a, b) => b[1] - a[1])) {
    const x = n.slice(5).replace(/\.png$/i, ''), asset = x.startsWith('my_') ? x : 'my_' + x;
    if (!S.mineDoc[asset]) { S.mineDoc[asset] = n; S.mine.push(asset); }
  }
}
// ── 펜 그림 (앱이 올린 photos/ink-{쪽 번호}, 투명 PNG) · 내 스티커 (photos/mine-…)
export const hasInk = p => S.mode === 'cloud' && !!p && (S.ink.has(p.id) || (!!S.inkUnknown && !!S.photoT && ('ink-' + p.id) in S.photoT));
const inkVer = id => `${S.photoT?.['ink-' + id] ?? ''}|${S.pageT[id] ?? ''}`;
/** 펜 그림 주소 ('' = 아직 없음). 쪽 t · 그림 t 가 그대로면 받아 둔 것 */
export function inkSrc(id) {
  if (S.mode !== 'cloud') return Promise.resolve('');
  if (S.photoT && !(('ink-' + id) in S.photoT)) return Promise.resolve('');
  return Sync.picUrl(S.uid, 'ink-' + id, inkVer(id));
}
export const isMine = it => it.kind === 'sticker' && String(it.asset || '').startsWith('my_');
/** 내 스티커 그림 주소 ('' = 못 찾음, 로그인 안 함) */
export function mineSrc(asset) {
  if (S.mode !== 'cloud') return Promise.resolve('');
  const doc = S.mineDoc[asset];
  if (doc) return Sync.picUrl(S.uid, doc, String(S.photoT?.[doc] ?? ''));
  if (S.photoT) return Promise.resolve('');
  return Sync.picUrl(S.uid, 'mine-' + asset).then(u => u || Sync.picUrl(S.uid, 'mine-' + asset.replace(/^my_/, '')));
}
/** 인쇄 · 그림 저장 전에: 펜 그림 · 사진 · 내 스티커를 다 받을 때까지 */
export async function picsReady(pages = S.pages) {
  const w = [];
  for (const p of pages) {
    if (hasInk(p)) w.push(inkSrc(p.id));
    for (const it of p.items || []) { if (isMine(it)) w.push(mineSrc(it.asset)); else if (it.kind === 'photo' && it.asset) w.push(photoSrc(it.asset)); }
  }
  await Promise.all(w); await new Promise(r => setTimeout(r, 60));
}

// ── 저장 (고친 뒤 2초)
let saveT;
export function changed(pid) { S.dirty.add(pid); clearTimeout(saveT); saveT = setTimeout(save, 2000); status('저장하는 중…'); }
export function metaChanged() { if (S.mode === 'local') { saveLocal(); } }
async function save() {
  if (S.mode === 'local') { saveLocal(); S.dirty.clear(); status('이 브라우저에 저장했어요'); return; }
  if (S.saving) { clearTimeout(saveT); saveT = setTimeout(save, 1000); return; }
  S.saving = true;
  try {
    for (const id of [...S.dirty]) {
      if (id === 'cover') { await saveCover(); continue; }
      const p = pageById(id); if (!p) { S.dirty.delete(id); continue; }
      const bad = M.checkPage(p); if (bad.length) { console.error('앱이 못 읽는 모양', bad); toast('저장하지 못했어요 (모양 확인 필요)'); S.dirty.delete(id); continue; }
      let r = await Sync.putPage(S.uid, p, S.base[id]?.updateTime, S.book);
      if (r.conflict) {
        // 그새 앱에서 고친 쪽 → 서버 것에 내가 고친 것만 얹어서 다시
        const fresh = await Sync.getPage(S.uid, id, S.book);
        if (!fresh) { S.pages = S.pages.filter(x => x.id !== id); S.dirty.delete(id); renderAll(); toast('다른 기기에서 지운 쪽이에요'); continue; }
        const merged = merge(S.base[id] ? JSON.parse(S.base[id].raw) : null, p, fresh.page);
        S.base[id] = { raw: fresh.raw, updateTime: fresh.updateTime };
        Object.keys(p).forEach(k => delete p[k]); Object.assign(p, merged);
        r = await Sync.putPage(S.uid, p, fresh.updateTime, S.book);
        if (r.conflict) { toast('다른 기기와 겹쳐서 잠시 뒤 다시 저장해요'); continue; }
        rerender(id);
      }
      S.base[id] = { raw: r.raw, updateTime: r.updateTime };
      { const was = inkVer(id); S.pageT[id] = r.t; Sync.picRekey('ink-' + id, was, inkVer(id)); }      // 웹은 펜 그림을 건드리지 않으니 다시 받지 않아요
      if (JSON.stringify(p) === r.raw) S.dirty.delete(id);
    }
    status(S.dirty.size ? '저장하는 중…' : '이어 쓰기 켜짐 · ' + clock(new Date()) + '에 저장했어요');
  } catch (e) {
    console.error(e); status('저장하지 못했어요 · 인터넷을 확인해 주세요');
    clearTimeout(saveT); saveT = setTimeout(save, 8000);
  } finally { S.saving = false; if (S.dirty.size) { clearTimeout(saveT); saveT = setTimeout(save, 2000); } }
}
/** 세 갈래 합치기: base(지난번 맞춘 것) → mine(내가 고친 것), theirs(서버 지금). 내가 바꾼 칸 · 스티커만 서버 것 위에 얹어요 */
export function merge(base, mine, theirs) {
  const out = JSON.parse(JSON.stringify(theirs)), b = base || {};
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  for (const k of new Set([...Object.keys(b), ...Object.keys(mine)])) {
    if (k === 'items' || k === 'id') continue;
    if (!same(b[k], mine[k])) { if (mine[k] === undefined) delete out[k]; else out[k] = JSON.parse(JSON.stringify(mine[k])); }
  }
  const bi = new Map((b.items || []).map(i => [i.id, i])), mi = new Map((mine.items || []).map(i => [i.id, i]));
  let items = out.items || [];
  for (const [id, it] of mi) if (!bi.has(id) || !same(bi.get(id), it)) { const k = items.findIndex(x => x.id === id); if (k >= 0) items[k] = JSON.parse(JSON.stringify(it)); else items.push(JSON.parse(JSON.stringify(it))); }
  for (const id of bi.keys()) if (!mi.has(id)) items = items.filter(x => x.id !== id);
  out.items = items;
  return out;
}

// ── 그리기
function banner(t) { const b = document.createElement('div'); b.className = 'banner'; b.textContent = t; $('#main').prepend(b); }
function capFor(p) {
  const n = M.kindName(p.kind);
  if (p.kind === 'monthly') { const [y, m] = M.monthOf(S.pages, S.meta, p.id); return `${y}년 ${m}월`; }
  if (p.kind.startsWith('weekly')) { const d = M.weekOf(S.pages, S.meta, p.id), e = M.addDays(d, 6); return `${n} · ${d.getUTCMonth() + 1}.${d.getUTCDate()} ~ ${e.getUTCMonth() + 1}.${e.getUTCDate()}`; }
  if (M.isDaily(p.kind)) { const d = M.dayOf(S.pages, p.id); return `${n} · ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; }
  return n;
}
/** 가로 종이: 펜 그림이 있으면 그린 방향, 없으면 창이 가로로 넓을 때 (앱 PageCanvas.isWide · 아이패드 가로처럼, 2026-12-23) */
export const landWide = () => !S.desk && (Q.has('land') || innerWidth >= 1000 && innerWidth > innerHeight * 1.05);   // ?land = 늘 가로 (시험용)
const isWide = p => M.WIDE_KINDS.has(p.kind) && !p.shape && (hasInk(p) ? p.wide === true : landWide());
let wasLand = null;
addEventListener('resize', () => { const l = landWide(); document.documentElement.classList.toggle('land', l); if (wasLand !== null && l !== wasLand && S.meta && !S.desk) renderAll(); wasLand = l; });
export { useCloud, useLocal, openDash, status, SVG, isWide, repull };
export function renderAll() {
  wasLand = landWide(); document.documentElement.classList.toggle('land', wasLand);
  if (S.desk) { import('./dash.js').then(m => m.redraw()); return; }      // 바탕화면은 대시보드만
  const main = $('#main'); main.innerHTML = '';
  $('#title').innerHTML = esc(S.meta.title || '나의 다이어리') + (S.meta.subtitle ? `<small>${esc(S.meta.subtitle)}</small>` : '');
  const cv = document.createElement('section'); cv.className = 'sheet cover'; cv.dataset.id = 'cover'; main.appendChild(cv); drawCover();
  S.pages.forEach((p, i) => { const s = document.createElement('section'); s.dataset.id = p.id; main.appendChild(s); drawPage(s, p, i); });
  if (!S.pages.length) banner('아직 속지가 없어요. 위 메뉴의 속지 넣기로 넣어요.');
  if (!M.MAPS && S.pages.some(p => M.isMap(p.kind))) M.loadMaps().then(() => S.pages.filter(p => M.isMap(p.kind)).forEach(p => rerender(p.id)));
  paintTools();
  import('./side.js').then(m => m.drawSide());      // 넓은 화면: 왼쪽 쪽 목록 · 오른쪽 목차 띠
}
function drawCover() {
  const cv = document.querySelector('#main > section[data-id="cover"]'); if (!cv) return;
  cv.innerHTML = `<div class="paper">${coverBase(S.meta)}<div class="items"></div></div><div class="cap"><span>표지</span><span class="capr"><button class="sbtn" data-coveredit type="button">제목 · 색 · 무늬</button></span></div>`;
  drawItems(cv, COVER, false, false);
}
function drawPage(s, p, i = S.pages.indexOf(p)) {
  const wide = isWide(p);
  s.className = 'sheet' + (wide ? ' wide' : '');
  const pat = p.pattern != null ? `<div class="b" style="inset:0;background-image:${patUrl(p.pattern)};background-size:${patternSize(p.pattern, '100%')}"></div>` : '';
  const base = wide ? wideBase(p, ctx()) : pageBase(p, ctx());
  const ink = hasInk(p);
  s.innerHTML = `<div class="paper" style="background:${M.paperColor(p.paper)}">${pat}${base}${ink ? '<div class="inkl"></div>' : ''}<div class="items"></div></div><div class="cap"><span>${esc(capFor(p))}</span><span class="capr">${i + 1}<button class="pmenu" data-pmenu="${p.id}" type="button" aria-label="이 쪽 메뉴">${SVG.more}</button></span></div>`;
  drawItems(s, p, false, wide);
  if (ink) {
    const box = s.querySelector('.inkl');
    inkSrc(p.id).then(url => { if (box.isConnected) box.innerHTML = url ? `<img class="ink" src="${url}" alt="" draggable="false">` : '<div class="inknote">펜 그림은 앱에서 보여요</div>'; });
  }
}
import { patternUrl, patternSize } from './render.js';
const patUrl = k => patternUrl(k, 'rgba(74,59,54,.08)');      // 앱과 같은 진하기 (2026-12-23)
export function rerender(id) { const s = document.querySelector(`section[data-id="${id}"]`); if (!s) return; if (id === 'cover') return drawCover(); drawPage(s, pageById(id)); }
function drawItems(s, p, locked, wide) {
  const lay = s.querySelector('.items'); lay.innerHTML = '';
  for (const it of p.items || []) lay.appendChild(itemEl(it, locked, wide));
}
function itemEl(it, locked, wide) {
  const el = document.createElement('div');
  el.className = 'item' + (S.sel === it.id && !locked ? ' sel' : '');
  el.dataset.id = it.id; if (locked) el.dataset.locked = '1';
  el.style.left = it.x * 100 + '%'; el.style.top = it.y * 100 + '%'; el.style.setProperty('--r', (it.rot || 0) + 'deg');
  let inner = S.editing === it.id ? styledText(it, true).replace('></div>', ' ></div>') : itemInner(it, null);
  if (wide) inner = inner.replace(/([\d.]+)cqw/g, (_, v) => (v * 800 / 1131).toFixed(3) + 'cqw');
  el.innerHTML = inner;
  if (S.editing === it.id) {
    const t = el.querySelector('.txt'); t.classList.add('edit'); t.contentEditable = 'plaintext-only'; if (t.contentEditable !== 'plaintext-only') t.contentEditable = 'true';
    t.textContent = it.text; t.spellcheck = false;
    t.addEventListener('input', () => { it.text = t.innerText.replace(/\n$/, ''); });
    t.addEventListener('blur', () => setTimeout(() => { if (S.editing === it.id) endEdit(); }, 0));
    t.addEventListener('keydown', e => { if (e.key === 'Escape') t.blur(); });
    setTimeout(() => { t.focus(); const r = document.createRange(); r.selectNodeContents(t); r.collapse(false); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }, 0);
  }
  const later = it.kind === 'photo' && it.asset ? photoSrc(it.asset) : isMine(it) ? mineSrc(it.asset) : null;
  if (later) later.then(url => { if (url && el.isConnected) { let h = itemInner(it, url); if (wide) h = h.replace(/([\d.]+)cqw/g, (_, v) => (v * 800 / 1131).toFixed(3) + 'cqw'); el.innerHTML = h; if (S.sel === it.id) addHandles(el); } });
  if (S.sel === it.id && !locked && S.editing !== it.id) addHandles(el);
  return el;
}
/** 사진 주소: 서버 사진 · 이 브라우저 사진 */
export const LOCAL_PHOTO = 'dakku-web-photo:';
export function photoSrc(name) {
  if (S.mode === 'cloud') return Sync.photoUrl(S.uid, name);
  return Promise.resolve(localStorage.getItem(LOCAL_PHOTO + name) || '');
}
function addHandles(el) {
  el.insertAdjacentHTML('beforeend', `<div class="h del" data-h="del" title="지우기">${SVG.x}</div><div class="h rot" data-h="rot" title="돌리기 · 크기">${SVG.rot}</div>`);
}
function findItem(id) {
  for (const p of [COVER, ...S.pages]) { const it = (p.items || []).find(i => i.id === id); if (it) return [p, it]; }
  return [null, null];
}
function redrawItem(id) {
  const [p, it] = findItem(id); if (!p) return;
  const s = document.querySelector(`section[data-id="${p.id}"]`), old = s && s.querySelector(`.item[data-id="${id}"]`);
  if (old) old.replaceWith(itemEl(it, false, isWide(p)));
}
export function select(id) {
  const prev = S.sel; S.sel = id;
  if (prev && prev !== id) redrawItem(prev);
  if (id) { redrawItem(id); S.cur = findItem(id)[0]?.id || S.cur; }
  paintTools();
}
function startEdit(id) { S.editing = id; S.sel = id; redrawItem(id); paintTools(); }
function endEdit() {
  const id = S.editing; if (!id) return;
  S.editing = null; justEnded = Date.now();
  const [p, it] = findItem(id);
  if (p && !it.text.trim()) { p.items = p.items.filter(x => x.id !== id); S.sel = null; rerender(p.id); changed(p.id); paintTools(); return; }
  if (p) { redrawItem(id); changed(p.id); }
  paintTools();
}

// ── 손짓: 빈 종이 = 글, 스티커 · 글 = 고르기 · 끌기, 손잡이 = 돌리기 · 크기
let drag = null, lastTap = 0, justEnded = 0;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.h'), itemNode = e.target.closest('.item');
  if (h && itemNode) {
    e.preventDefault(); e.stopPropagation();
    const [p, it] = findItem(itemNode.dataset.id); if (!it) return;
    if (h.dataset.h === 'del') { p.items = p.items.filter(x => x.id !== it.id); S.sel = null; rerender(p.id); changed(p.id); paintTools(); return; }
    const r = itemNode.closest('.paper').getBoundingClientRect(), c = { x: r.left + it.x * r.width, y: r.top + it.y * r.height };
    drag = { kind: 'rot', it, p, el: itemNode, c, a0: Math.atan2(e.clientY - c.y, e.clientX - c.x), d0: Math.max(8, Math.hypot(e.clientX - c.x, e.clientY - c.y)), rot0: it.rot || 0, sc0: it.scale, wide: isWide(p) };
    h.setPointerCapture(e.pointerId); return;
  }
  if (itemNode && !itemNode.dataset.locked && S.editing !== itemNode.dataset.id) {
    const [p, it] = findItem(itemNode.dataset.id); if (!it) return;
    if (e.pointerType === 'mouse' || S.sel === it.id) {
      const r = itemNode.closest('.paper').getBoundingClientRect();
      drag = { kind: 'move', it, p, el: itemNode, r, sx: e.clientX, sy: e.clientY, x0: it.x, y0: it.y, moved: false, wasSel: S.sel === it.id };
      itemNode.setPointerCapture(e.pointerId);
      if (e.pointerType === 'mouse') e.preventDefault();
    }
  }
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  if (drag.kind === 'move') {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) { drag.moved = true; if (S.sel !== drag.it.id) { select(drag.it.id); drag.el = document.querySelector(`.item[data-id="${drag.it.id}"]`); drag.el.setPointerCapture?.(e.pointerId); } drag.el.classList.add('dragging'); }
    drag.it.x = M.r4(Math.min(1, Math.max(0, drag.x0 + dx / drag.r.width))); drag.it.y = M.r4(Math.min(1, Math.max(0, drag.y0 + dy / drag.r.height)));
    drag.el.style.left = drag.it.x * 100 + '%'; drag.el.style.top = drag.it.y * 100 + '%';
  } else {
    const a = Math.atan2(e.clientY - drag.c.y, e.clientX - drag.c.x), d = Math.max(8, Math.hypot(e.clientX - drag.c.x, e.clientY - drag.c.y));
    drag.it.rot = M.r4(drag.rot0 + (a - drag.a0) * 180 / Math.PI);
    drag.it.scale = M.r4(Math.min(6, Math.max(0.2, drag.sc0 * d / drag.d0)));
    let h = itemInner(drag.it, drag.el.querySelector('img[src^="blob:"]')?.src);
    if (drag.wide) h = h.replace(/([\d.]+)cqw/g, (_, v) => (v * 800 / 1131).toFixed(3) + 'cqw');
    drag.el.style.setProperty('--r', drag.it.rot + 'deg');
    const keep = [...drag.el.querySelectorAll('.h')]; drag.el.innerHTML = h; keep.forEach(k => drag.el.appendChild(k));
  }
});
function endDrag(e) {
  if (!drag) return;
  const d = drag; drag = null;
  d.el.classList.remove('dragging');
  if (d.kind === 'rot' || d.moved) { changed(d.p.id); S.cur = d.p.id; return; }
  // 움직이지 않음 = 누름
  if (d.wasSel && d.it.kind === 'text') startEdit(d.it.id); else select(d.it.id);
  d.clicked = true; lastTap = Date.now();
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', () => { if (drag) { drag.el.classList.remove('dragging'); drag = null; } });
document.addEventListener('click', e => {
  if (Date.now() - lastTap < 350) return;          // 끌기 끝에 생긴 누름
  if (Date.now() - justEnded < 400) { if (!e.target.closest('#tools, #drawer')) select(null); return; }   // 글 쓰기를 마친 누름
  if (e.target.closest('#tools, #drawer, header, #loginBox, #dash, footer, .banner, .shb')) return;
  const pm = e.target.closest('[data-pmenu]'); if (pm) { import('./more.js').then(m => m.pageMenu(pageById(pm.dataset.pmenu))); return; }
  if (e.target.closest('[data-coveredit]')) { import('./more.js').then(m => m.coverSheet()); return; }
  const itemNode = e.target.closest('.item');
  if (itemNode) {
    if (itemNode.dataset.locked) return;
    if (S.editing === itemNode.dataset.id) return;
    const [, it] = findItem(itemNode.dataset.id);
    if (S.sel === itemNode.dataset.id && it?.kind === 'text') startEdit(it.id); else select(itemNode.dataset.id);
    return;
  }
  if (!$('#loginBox').classList.contains('hide')) { $('#loginBox').classList.add('hide'); return; }
  const paper = e.target.closest('.paper'), sec = paper && paper.closest('section');
  if (S.editing) { document.activeElement?.blur?.(); return; }
  if (S.sel) { select(null); return; }
  if (!paper || !sec) return;
  if (sec.dataset.id === 'cover') { S.cur = 'cover'; import('./more.js').then(m => m.coverSheet()); return; }      // 빈 자리 · 제목을 누르면 제목 · 색 · 무늬
  const p = pageById(sec.dataset.id); if (!p) return;
  const r = paper.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  S.cur = p.id;
  import('./more.js').then(m => m.tapPaper(p, x, y, sec.classList.contains('wide')));
});
document.addEventListener('keydown', e => {
  if (S.editing || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || document.querySelector('.shb')) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && S.sel) { e.preventDefault(); delSel(); }
  if (e.key === 'Escape') { if (S.sel) select(null); closeDrawer(); }
});
function delSel() { const [p] = findItem(S.sel); if (!p) return; p.items = p.items.filter(x => x.id !== S.sel); S.sel = null; rerender(p.id); changed(p.id); paintTools(); }

// ── 넣기
let look = { font: null, color: null, style: null, styleVar: null, bold: false };     // 지난번 글 모양을 이어서
export function addText(p, x, y) {
  const k = p.kind;
  const it = M.newItem('text', { font: look.font || (S.meta.favFonts || [])[0] || M.UNZ, color: look.color || localStorage.getItem('dakku-web-textColor') || '#4a3b36', x: M.r4(x), y: M.r4(y), bold: !!look.bold });
  if (look.style) { it.style = look.style; if (look.styleVar) it.styleVar = look.styleVar; }
  if (/monthly|cal|weekly|yearly/.test(k)) it.scale = 0.6;
  (p.items ||= []).push(it);
  S.cur = p.id; S.sel = it.id; S.editing = it.id;
  const s = document.querySelector(`section[data-id="${p.id}"]`);
  s.querySelector('.items').appendChild(itemEl(it, false, isWide(p)));
  paintTools();
}
export function targetPage() {
  if (S.cur && pageById(S.cur)) {
    const r = document.querySelector(`section[data-id="${S.cur}"]`)?.getBoundingClientRect();
    if (r && r.bottom > 60 && r.top < innerHeight - 60) return pageById(S.cur);
  }
  let best = null, bd = 1e9;
  for (const s of document.querySelectorAll('section[data-id]')) {
    const r = s.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - innerHeight / 2);
    if (d < bd) { bd = d; best = s.dataset.id; }
  }
  return pageById(best);
}
function addSticker(name) {
  const p = targetPage(); if (!p) return;
  const it = M.newItem('sticker', { asset: name, x: M.r4(0.5 + (Math.random() - 0.5) * 0.2), y: M.r4(0.45 + (Math.random() - 0.5) * 0.2), rot: M.r4((Math.random() - 0.5) * 16) });
  if (name.startsWith('st_tape') || name.startsWith('st_line')) { it.scale = 2.4; it.rot = M.r4((Math.random() - 0.5) * 8); }
  (p.items ||= []).push(it); S.cur = p.id;
  const prev = S.sel; S.sel = it.id; if (prev) redrawItem(prev);
  rerender(p.id); changed(p.id); closeDrawer(); paintTools();
  document.querySelector(`section[data-id="${p.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// ── 아래 도구
const STYLE_NAMES = ['그냥', '스티커', '흰 라벨', '색 라벨', '마스킹테이프', '형광펜', '말풍선', '테두리'];
function paintTools() {
  const t = $('#tools');
  const [p, it] = S.sel ? findItem(S.sel) : [null, null];
  if (!it) {
    t.innerHTML = `<button data-a="text">${SVG.text}글 쓰기</button><button data-a="stickers">${SVG.heart}스티커</button><button data-a="photo">${SVG.photo}사진</button><button data-a="page">${SVG.page}이 쪽</button>`;
    return;
  }
  let h = '';
  if (it.kind === 'text') {
    h += `<button data-a="edit">${SVG.pen}글 고치기</button><div class="sep"></div>`;
    h += `<select data-a="font" aria-label="글씨체">${M.CAT.fonts.map(f => `<option value="${esc(f.file)}" ${f.file === it.font ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>`;
    h += `<select data-a="style" aria-label="꾸밈">${[0, 2, 3, 4, 5, 6, 7, 1].map(s => `<option value="${s}" ${(it.style || 0) === s ? 'selected' : ''}>${STYLE_NAMES[s]}</option>`).join('')}</select>`;
    if ([3, 4, 5, 7].includes(it.style || 0)) h += `<button data-a="var" title="색 · 모양 바꾸기">바꾸기</button>`;
    h += `<button data-a="bold" class="${it.bold ? 'on' : ''}" style="font-weight:bold">굵게</button><div class="sep"></div>`;
    h += M.TEXT_INKS.map(c => `<button class="dot ${it.color.toLowerCase() === c.toLowerCase() ? 'on' : ''}" data-a="color" data-v="${c}" style="background:${c}" aria-label="글자색"></button>`).join('');
    h += '<div class="sep"></div>';
  }
  h += `<button data-a="del">${SVG.trash}지우기</button><button data-a="stickers">${SVG.heart}스티커</button><button data-a="done">다 됐어요</button>`;
  t.innerHTML = h;
}
$('#tools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'text') { const p = targetPage(); if (p) { addText(p, 0.5, 0.4); document.querySelector(`section[data-id="${p.id}"]`)?.scrollIntoView({ block: 'nearest' }); } return; }
  if (a === 'stickers') { if (S.editing) document.activeElement?.blur?.(); return openDrawer(); }
  if (a === 'photo') return import('./more.js').then(m => m.addPhoto());
  if (a === 'page') { const p = targetPage(); if (p) import('./more.js').then(m => (p === COVER ? m.coverSheet() : m.pageMenu(p))); return; }
  const [p, it] = findItem(S.sel); if (!it) return;
  if (a === 'edit') startEdit(it.id);
  else if (a === 'del') delSel();
  else if (a === 'done') { if (S.editing) document.activeElement?.blur?.(); select(null); }
  else if (a === 'bold') { it.bold = !it.bold; look.bold = it.bold; redrawItem(it.id); changed(p.id); paintTools(); }
  else if (a === 'color') { it.color = b.dataset.v; look.color = it.color; redrawItem(it.id); changed(p.id); paintTools(); }
  else if (a === 'var') { const n = { 3: 8, 4: 6, 5: 6, 7: 6 }[it.style] || 1; it.styleVar = ((it.styleVar || 0) + 1) % n; look.styleVar = it.styleVar; redrawItem(it.id); changed(p.id); }
});
$('#tools').addEventListener('change', e => {
  const [p, it] = findItem(S.sel); if (!it) return;
  if (e.target.dataset.a === 'font') { it.font = e.target.value; look.font = it.font; }
  if (e.target.dataset.a === 'style') { const s = +e.target.value; if (s) it.style = s; else delete it.style; delete it.styleVar; look.style = s || null; look.styleVar = null; }
  redrawItem(it.id); changed(p.id); paintTools();
});
$('#tools').addEventListener('pointerdown', e => { if (S.editing && e.target.closest('button,select')) e.preventDefault(); });

// ── 스티커 서랍
let groups = [], tab = 0;
export function openDrawer() {
  groups = M.stickerGroups(S.meta);
  if (S.mode === 'cloud') {      // 로그인하면: 앱에서 만든 내 스티커 (있으면 맨 앞, 없으면 맨 뒤에 안내)
    const g = { key: 'mine', name: '내 스티커', files: S.mine.slice(), mine: true };
    if (g.files.length) groups.unshift(g); else groups.push(g);
  }
  tab = Math.min(tab, groups.length - 1);
  $('#tabs').innerHTML = groups.map((g, i) => `<button data-i="${i}" class="${i === tab ? 'on' : ''}">${esc(g.name)}</button>`).join('');
  paintGrid(); $('#drawer').classList.add('open');
}
function paintGrid() {
  const g = groups[tab] || groups[0];
  if (g.mine) {
    $('#grid').innerHTML = g.files.length ? g.files.map(f => `<button data-n="${esc(f)}"><img data-mine="${esc(f)}" alt=""></button>`).join('')
      : '<p class="gnote">아직 내 스티커가 없어요. 아이폰 · 아이패드 DAKKU 앱에서 종이 위 글이나 사진을 꾹 눌러 고른 뒤 \'내 스티커로\'를 누르면 여기에도 보여요.</p>';
    $('#grid').querySelectorAll('img[data-mine]').forEach(im => mineSrc(im.dataset.mine).then(u => { if (u) im.src = u; else im.closest('button')?.remove(); }));
  } else $('#grid').innerHTML = g.files.map(f => `<button data-n="${esc(f)}"><img loading="lazy" src="${M.img(f)}" alt=""></button>`).join('');
  $('#grid').scrollTop = 0;
  [...$('#tabs').children].forEach((b, i) => b.classList.toggle('on', i === tab));
}
function closeDrawer() { $('#drawer').classList.remove('open'); }
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = +b.dataset.i; paintGrid(); } });
$('#grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) addSticker(b.dataset.n); });
$('#drawerX').addEventListener('click', closeDrawer);

// ── 로그인
// 오른쪽 위 '설정' (2026-12-23 문쌤: 내 계정 → 설정, 계정은 설정 안에). 바탕화면(?desk)은 예전처럼 로그인 상자
$('#loginBtn').addEventListener('click', e => { e.stopPropagation(); if (S.desk) { $('#loginBox').classList.toggle('hide'); return; } import('./more.js').then(m => m.settingsSheet()); });
$('#loginBox').addEventListener('click', async e => {
  e.stopPropagation();
  const b = e.target.closest('[data-k]'); if (!b) return;
  $('#loginErr').textContent = '';
  const err = await Sync.signIn(b.dataset.k); if (err) $('#loginErr').textContent = err;
});
$('#logoutBtn').addEventListener('click', async () => { await flushNow(); await Sync.signOutNow(); $('#loginBox').classList.add('hide'); });
export async function flushNow() { if (S.dirty.size) { clearTimeout(saveT); await save(); } }
Sync.watch(async u => {
  if (window.__dakkuTest) return;          // ?selftest=cloud 가 가짜 서버로 시험하는 동안
  S.user = u; S.authKnown = true;
  $('#loginOut').classList.toggle('hide', !!u); $('#loginIn').classList.toggle('hide', !u);
  if (u) {
    $('#whoName').textContent = `${Sync.kindName(Sync.kindOf(u))}로 로그인했어요`;
    $('#loginBox').classList.add('hide');
    try { await useCloud(u.uid); } catch (e) { console.error(e); useLocal(); renderAll(); banner('서버에서 다이어리를 받지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'); }
  } else if (S.mode === 'cloud' || !S.meta) { S.uid = null; useLocal(); renderAll(); }
  if (S.desk) renderAll();
});
addEventListener('focus', repull);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') repull(); else flushNow(); });
addEventListener('beforeunload', e => { if (S.dirty.size) { save(); if (S.mode === 'cloud') { e.preventDefault(); e.returnValue = ''; } } });

// ── 대시보드
$('#dashBtn').addEventListener('click', () => openDash());
$('#menuBtn').addEventListener('click', () => import('./more.js').then(m => m.mainMenu()));
async function openDash() { const m = await import('./dash.js'); m.open(S, { toggleTodo, toast, go, metaEdit }); }
/** 대시보드 바로가기: 오늘 쪽 · 이번 달 · 이번 주 · 스티커 */
function go(k) {
  const t = M.today(), tk = M.key(t);
  let p = null;
  if (k === 'stickers') return openDrawer();
  if (k === 'today') p = S.pages.find(x => M.isDaily(x.kind) && M.key(M.dayOf(S.pages, x.id)) === tk);
  if (k === 'month') p = S.pages.find(x => x.kind === 'monthly' && M.monthOf(S.pages, S.meta, x.id).join('-') === `${t.getUTCFullYear()}-${t.getUTCMonth() + 1}`);
  if (k === 'week') p = S.pages.find(x => x.kind.startsWith('weekly') && M.key(M.weekOf(S.pages, S.meta, x.id)) === M.key(M.monday(t)));
  if (['today', 'month', 'week'].includes(k)) {
    if (p) { S.cur = p.id; const s = document.querySelector(`section[data-id="${p.id}"]`); if (s) scrollTo(0, s.getBoundingClientRect().top + scrollY - 64); }
    else toast({ today: '오늘 데일리 쪽이 없어요', month: '이번 달 달력 쪽이 없어요', week: '이번 주 위클리 쪽이 없어요' }[k]);
    return;
  }
  if (k) import('./more.js').then(m => ({ events: m.eventsSheet, index: m.indexSheet, shelf: m.shelfSheet, shop: m.shopSheet, settings: m.settingsSheet })[k]?.());
}
/** 오늘 할 일 체크 (앱처럼 다이어리 설정 meta 안). 서버면 방금 것을 읽어 그 칸만 바꿔요 */
async function toggleTodo(day, id) {
  const flip = m => { const l = (m.todos || {})[day]; const t = l && l.find(x => x.id === id); if (!t) return false; t.done = !t.done; };
  metaEdit(flip).then(() => rerenderCal());
  return true;
}

// ── 다이어리 설정(meta) 고치기: 고칠 일을 함수로 받아 → 내 화면에 바로, 서버엔 방금 것을 읽어 같은 일만 (지갑 · 모르는 칸 그대로)
let metaQ = Promise.resolve(), metaPending = 0;
export function metaEdit(fn, opt = {}) {
  if (fn(S.meta) === false) return Promise.resolve(false);
  if (S.mode === 'local') { saveLocal(); return Promise.resolve(true); }
  if (opt.wallet) fn.wallet = true;
  metaPending++; status('저장하는 중…');
  const run = metaQ.then(async () => {
    let ok = true;
    try { const r = await Sync.editMeta(S.uid, fn, S.book); S.metaUpdate = r.updateTime; S.lastSync = Date.now(); fn.clean = JSON.stringify(COVER.items) === fn.sent; if (metaPending === 1) adoptMeta(r.meta, fn.sent); ok = r.meta !== undefined; }
    catch (e) { console.error(e); ok = false; toast('저장하지 못했어요 · 인터넷을 확인해 주세요'); }
    finally { metaPending--; if (!metaPending) status('이어 쓰기 켜짐 · ' + clock(new Date()) + '에 저장했어요'); }
    return ok;
  });
  metaQ = run; return run;
}
/** 밀린 설정 쓰기가 끝날 때까지 */
export const metaIdle = () => metaQ;
/** 일정 · 날 글이 바뀌면 달력 · 주간 쪽만 다시 */
export function rerenderCal() {
  for (const p of S.pages) if (p.kind === 'monthly' || p.kind.startsWith('weekly') || M.isDaily(p.kind)) rerender(p.id);
}
/** 쪽 순서 바꾸기 · 넣기 · 지우기: 새 쪽 먼저 올리고 → 순서(meta.order)만 고치고 → 지운 쪽은 마지막에 */
export async function orderEdit(want, { added = [], removed = [] } = {}) {
  const before = S.pages.map(p => p.id), ids = want.map(p => p.id);
  if (S.sel && !want.some(p => (p.items || []).some(i => i.id === S.sel))) S.sel = null;
  S.pages = want;
  if (S.mode === 'local') { S.meta.order = ids; saveLocal(); renderAll(); return true; }
  renderAll(); status('저장하는 중…');
  try {
    for (const p of added) {
      const bad = M.checkPage(p); if (bad.length) throw new Error('모양: ' + bad.join(', '));
      const r = await Sync.putPage(S.uid, p, undefined, S.book);
      if (r.conflict) throw new Error('이미 있는 쪽 번호');
      S.base[p.id] = { raw: r.raw, updateTime: r.updateTime };
    }
    const ok = await metaEdit(m => { m.order = M.mergeOrder(before, ids, m.order || []); });
    if (!ok) throw new Error('순서 저장 실패');
    for (const id of removed) {
      let r = await Sync.deletePage(S.uid, id, S.base[id]?.updateTime, S.book);
      if (r.conflict) r = await Sync.deletePage(S.uid, id, undefined, S.book);
      delete S.base[id]; S.dirty.delete(id);
    }
    return true;
  } catch (e) { console.error(e); toast('저장하지 못했어요 · 새로고침해 주세요'); status('저장하지 못했어요'); return false; }
}
// 3분 동안 손대지 않으면 대시보드 (앱처럼)
let idle = Date.now();
for (const k of ['pointerdown', 'keydown', 'wheel', 'scroll']) addEventListener(k, () => { idle = Date.now(); }, { passive: true, capture: true });
setInterval(() => {
  if (localStorage.getItem('dakku-web-rest') === 'off' || !S.meta || S.editing || !$('#dash').classList.contains('hide') || document.visibilityState !== 'visible') return;
  if (Date.now() - idle > 180000) openDash();
}, 5000);

// ── 바탕화면 (?desk): 네이티브 창이 부를 수 있게 window.__dakkuDesk = { look, looks, setLook(n), refresh(), setInsets({top,right,bottom,left}) }
let deskDay = M.todayKey(), deskBusy = null, deskLast = 0;
/** 다시 받기: 로그인 = 서버 설정, 아니면 이 브라우저 다이어리 → 대시보드 다시 그리기 */
function deskRefresh() {
  deskLast = Date.now();
  return deskBusy ||= (async () => {
    try {
      if (S.mode === 'cloud') await repull(true);
      else if (!S.demo) { const d = loadLocal(); S.meta = d.meta; S.pages = orderPages(d.meta, d.pages); }
      (await import('./dash.js')).redraw();
    } catch (e) { console.error(e); } finally { deskBusy = null; }
    return true;
  })();
}
async function startDesk() {
  const D = await import('./dash.js');
  window.__dakkuDesk = {
    get look() { return D.lookNow(); }, looks: D.LOOKS.map(l => l.name),
    setLook: n => D.setLook(n), refresh: deskRefresh, setInsets: o => D.setInsets(o),
  };
  setInterval(deskRefresh, 5 * 60 * 1000);
  setInterval(() => { const d = M.todayKey(); if (d !== deskDay) { deskDay = d; deskRefresh(); } }, 20 * 1000);
  const soon = () => { if (Date.now() - deskLast > 15000) deskRefresh(); };      // 창으로 돌아올 때 (15초에 한 번까지)
  addEventListener('focus', soon);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(); });
  addEventListener('storage', e => { if (e.key === LOCAL && S.mode === 'local') deskRefresh(); });      // 같은 브라우저 다른 창에서 고침
}

// ── 시작
(async function start() {
  if (S.desk) await startDesk();
  loadFonts();
  await M.loadCatalog();
  if (!S.user) { useLocal(); renderAll(); }
  if (Q.has('selftest')) (await import('./selftest.js')).run();
  if (Q.has('dash') || S.desk) openDash();
})();
