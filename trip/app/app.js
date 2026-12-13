// 여행한편 웹판 (2026-12-13) — 아이폰 앱(~/Documents/trip-ios, SwiftUI)의 화면 · 기능을 웹으로
// 탭: 여행 · 계획 · 홈(가운데) · 지도 · AI 도우미. 여행 하나 = 일기장(표지 · 날짜 색인 · 줄 공책)
// 저장: localStorage 'trip.data.v1' (여행 · 계획 · 사진 정보) + IndexedDB(사진 사본, photos.js). 로그인 없이 다 써요
// 가족 · 친구와 같이 보기 (share.js): 로그인은 메뉴 · 같이 볼 사람 · 초대 링크에서만, 고른 여행만 서버(trip_shares)에
// 앱과 다른 점: 사진첩 대신 사진 파일을 골라요 · 애플 지도 대신 OpenStreetMap · 위젯 · 알림은 없어요
import * as P from './photos.js?v=20261213p';

// ───── 작은 도구 ─────
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(36).slice(2) + Date.now().toString(36));
const fz = (n) => `font-size:${(n * 1.12).toFixed(1)}px`;   // 언즈체는 손글씨라 조금 크게 (앱 Font.hand 와 같이)
const C = { bg: '#FBF1DF', ink: '#2D4253', mute: '#6B7480', mint: '#3FC4A3', mint2: '#8FE8D0', sea: '#22977D', clay: '#F0805A', coral: '#FF9F7A', yel: '#FFD34D', pink: '#FF8A9C', olive: '#6E8B5A', rule: '#E6D9C0', sand: '#EFE3CB', paper: '#FBF1DF', blue: '#6FA8DC', sea35: 'rgba(34,151,125,.35)', clay30: 'rgba(240,128,90,.3)' };
const ls = {
  get: (k, d = '') => { const v = localStorage.getItem(k); return v == null ? d : v; },
  set: (k, v) => { try { localStorage.setItem(k, String(v)); } catch {} },
  num: (k, d = 0) => { const v = localStorage.getItem(k); return v == null || isNaN(+v) ? d : +v; },
  bool: (k) => localStorage.getItem(k) === '1',
  del: (k) => localStorage.removeItem(k),
};

// ───── 날짜 (앱 D) ─────
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');
const D = {
  today: () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); },
  parse: (s) => { if (!s) return null; const m = String(s).match(/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null; },
  str: (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
  dt: (d) => `${D.str(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`,
  day: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()),
  add: (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n),
  days: (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000),
  nights: (a, b) => { const n = Math.max(0, D.days(a, b)); return n === 0 ? '당일' : `${n}박 ${n + 1}일`; },
  f: (d, fmt) => fmt.replace(/yyyy|yy|MM|M|dd|d|HH|mm|E/g, (k) => ({ yyyy: d.getFullYear(), yy: String(d.getFullYear()).slice(2), MM: pad(d.getMonth() + 1), M: d.getMonth() + 1, dd: pad(d.getDate()), d: d.getDate(), HH: pad(d.getHours()), mm: pad(d.getMinutes()), E: WD[d.getDay()] })[k]),
  md: (d) => D.f(d, 'M.d'), hm: (d) => D.f(d, 'HH:mm'), ymd: (d) => D.f(d, 'yyyy.M.d'),
  left: (ms) => { const m = Math.max(0, Math.floor(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; },
};

// ───── 데이터 (앱 Models.swift · PlanTab.Plan) ─────
const KEY = 'trip.data.v1';
let S = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.trips)) return { plans: [], meta: {}, ...v }; } catch {} return { trips: [], plans: [], meta: {} }; })();
// 2026-12-13 문쌤: 이름 모를 곳은 '충주시 어딘가' 대신 '충주시'로 (예전에 만든 장소도 고쳐요)
S.trips.forEach((t) => (t.spots || []).forEach((sp) => { if (/ 어딘가$/.test(sp.name || '')) sp.name = sp.name.replace(/ 어딘가$/, ''); }));
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { toast('이 브라우저 저장 공간이 꽉 찼어요. 설정 › 기록 내보내기로 보관해 주세요'); }
  if (S.trips.some((t) => t.share)) syncSoon();   // 같이 보는 여행이 바뀌면 잠시 뒤 다시 올려요
}
const KINDS = { flight: '항공편', stay: '숙소', food: '식당', cafe: '카페', sight: '볼거리', shop: '가게', move: '이동', etc: '그 밖' };
const KIND_IC = { flight: 'plane', stay: 'bed', food: 'fork', cafe: 'cup', sight: 'camera', shop: 'bag', move: 'tram', etc: 'pin' };
const STATUS = { seen: '알아본 곳', want: '가고 싶은 곳', maybe: '후보', fixed: '확정', visited: '다녀옴' };
function newTrip(o) {
  return { id: uid(), title: '', country: '', city: '', start: D.str(D.today()), end: D.str(D.today()), made: Date.now(), fromPhotos: false, photoCount: 0, summary: '', memo: '', mates: '', coverTall: false, coverX: 0.5, coverY: 0.4, coverID: '', finished: true, keepSimilar: false, oneSimilar: false, spots: [], ...o };
}
function newSpot(o) {
  return { id: uid(), name: '', kind: 'etc', status: 'seen', start: null, end: null, lat: null, lon: null, city: '', country: '', photoIDs: [], note: '', stars: 0, again: false, must: false, order: 0, noTime: false, favIDs: [], hiddenIDs: [], photoMemo: {}, url: '', code: '', from: '', to: '', ...o };
}
const T = {
  s: (t) => D.parse(t.start), e: (t) => D.parse(t.end),
  nights: (t) => D.nights(T.s(t), T.e(t)),
  dayCount: (t) => Math.max(1, D.days(T.s(t), T.e(t)) + 1),
  sorted: (t) => [...t.spots].sort((a, b) => (a.start || '9999') < (b.start || '9999') ? -1 : (a.start || '9999') > (b.start || '9999') ? 1 : 0),
  day: (t, i) => { const d = D.str(D.add(T.s(t), i)); return T.sorted(t).filter((s) => s.start && s.start.slice(0, 10) === d); },
  loose: (t) => t.spots.filter((s) => !s.start),
  outside: (t) => { const a = t.start, b = D.str(D.add(T.s(t), T.dayCount(t))); return T.sorted(t).filter((s) => s.start && (s.start.slice(0, 10) < a || s.start.slice(0, 10) >= b)); },
  flight: (t) => T.sorted(t).find((s) => s.kind === 'flight'),
  stay: (t) => t.spots.find((s) => s.kind === 'stay'),
  count: (t, st) => t.spots.filter((s) => s.status === st && s.kind !== 'flight' && s.kind !== 'stay').length,
  title: (t) => t.title || '이름 없는 여행',
};
const tripsAsc = () => [...S.trips].sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0);
const todayS = () => D.str(D.today());
const getTrip = (id) => S.trips.find((t) => t.id === id);
function findSpot(id) { for (const t of S.trips) { const s = t.spots.find((x) => x.id === id); if (s) return [t, s]; } return [null, null]; }
function when() {
  const td = todayS(), all = tripsAsc();
  const d = all.find((t) => t.start <= td && td <= t.end); if (d) return { k: 'during', t: d };
  const b = all.find((t) => t.start > td); if (b) return { k: 'before', t: b };
  return { k: 'after' };
}

// ───── 겹치는 사진 묶기 (앱 Shots): 4초 안 연속 사진은 한 장, '비슷한 사진 한 장만'이면 90초 안 · 40m 안 ─────
function groups(ids, strong) {
  const list = ids.map((id) => ({ id, m: S.meta[id] })).filter((x) => x.m).sort((a, b) => a.m[0] - b.m[0]);
  const out = []; let last = null;
  for (const x of list) {
    const near = () => last.m[1] == null || x.m[1] == null || P.km(last.m[1], last.m[2], x.m[1], x.m[2]) * 1000 <= 40;
    if (last && (x.m[0] - last.m[0] <= 4000 || (strong && x.m[0] - last.m[0] <= 90000 && near()))) out[out.length - 1].push(x.id);
    else out.push([x.id]);
    last = x;
  }
  const found = new Set(list.map((x) => x.id));
  ids.filter((i) => !found.has(i)).forEach((i) => out.push([i]));
  return out;
}
const Shots = {
  groups: (s, t, hidden = false) => {
    const all = t && t.keepSimilar ? s.photoIDs.map((i) => [i]) : groups(s.photoIDs, t && t.oneSimilar && !t.keepSimilar);
    const h = new Set(s.hiddenIDs);
    return all.filter((g) => h.has(g[0]) === hidden);
  },
  shown: (s, t) => { const l = Shots.groups(s, t).map((g) => g[0]), f = new Set(s.favIDs); return [...l.filter((i) => f.has(i)), ...l.filter((i) => !f.has(i))]; },
};
const img = (id, cls = '', big = false) => `<img data-pid="${esc(id)}"${big ? ' data-big="1"' : ''} class="${cls}" alt="">`;
function hydrate(root = document) {
  $$('img[data-pid]:not([data-done])', root).forEach((el) => {
    el.dataset.done = '1';
    P.photoURL(el.dataset.pid, el.dataset.big === '1').then((u) => { if (u) el.src = u; });
  });
  // 같이 보는 여행 사진 (Storage, data-sp="sid/사진id")
  const sp = $$('img[data-sp]:not([data-done])', root);
  if (sp.length) fb().then((m) => sp.forEach((el) => { el.dataset.done = '1'; const [sid, pid] = el.dataset.sp.split('/'); m.photoURL(sid, pid).then((u) => { if (u) el.src = u; else el.classList.add('noimg'); }); })).catch(() => {});
}

// ───── 그림 (SF Symbols 대신 직접 그린 선 그림) ─────
const IC = {
  plane: ['f', 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z'],
  bed: ['', 'M2 4v16M2 8h17a3 3 0 0 1 3 3v9M2 16h20M6 8v8'],
  fork: ['', 'M7 2v20M4 2v6a3 3 0 0 0 6 0V2M17 22V2c-2.2 1.2-3.5 4-3.5 8h3.5'],
  cup: ['', 'M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4ZM7 2v2.5M11 2v2.5'],
  camera: ['', 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3Z M15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  bag: ['', 'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0'],
  tram: ['', 'M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM4 10h16M8 21l2-4M16 21l-2-4M8.5 13.5h.01M15.5 13.5h.01'],
  pin: ['', 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  suitcase: ['', 'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18'],
  map: ['', 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14'],
  house: ['f', 'M12 2.8 1.6 11.6h3V21h5.6v-6.2h3.6V21h5.6v-9.4h3z'],
  chat: ['', 'M3 11a7 7 0 0 1 7-7h1a7 7 0 0 1 7 7v0a7 7 0 0 1-7 7H8l-4 3v-4.5A7 7 0 0 1 3 11ZM14.5 19.5A7 7 0 0 0 21 14'],
  gear: ['', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z'],
  menu: ['', 'M4 7h16M4 12h16M4 17h16'],
  plus: ['', 'M12 5v14M5 12h14'],
  chevR: ['', 'm9 6 6 6-6 6'], chevL: ['', 'm15 6-6 6 6 6'], chevD: ['', 'm6 9 6 6 6-6'], chevU: ['', 'm6 15 6-6 6 6'],
  arrowR: ['', 'M5 12h14M13 6l6 6-6 6'], arrowUp: ['', 'M12 19V5M6 11l6-6 6 6'], ext: ['', 'M7 17 17 7M8 7h9v9'],
  send: ['f', 'M2.5 11.2 21.5 3l-8.2 19-2.4-8.3z'],
  sparkles: ['f', 'M11 2.5l1.9 5.6 5.6 1.9-5.6 1.9L11 17.5l-1.9-5.6L3.5 10l5.6-1.9zM18.5 14l1 2.9 2.9 1-2.9 1-1 2.9-1-2.9-2.9-1 2.9-1z'],
  heart: ['', 'M12 20.5s-7.6-4.6-9.4-9.4C1.3 7.7 3.4 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.3 0 5.4 3.2 4.1 6.6-1.8 4.8-9.4 9.4-9.4 9.4Z'],
  heartF: ['f', 'M12 20.5s-7.6-4.6-9.4-9.4C1.3 7.7 3.4 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.3 0 5.4 3.2 4.1 6.6-1.8 4.8-9.4 9.4-9.4 9.4Z'],
  star: ['', 'M12 2.8 14.9 8.7l6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5L2.6 9.6l6.5-.9z'],
  starF: ['f', 'M12 2.8 14.9 8.7l6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5L2.6 9.6l6.5-.9z'],
  eye: ['', 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'],
  eyeOff: ['', 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM3 3l18 18'],
  photo: ['', 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM10.5 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM21 15l-5-5-11 10'],
  photos: ['', 'M8 3h11a2 2 0 0 1 2 2v11M5 7h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM18 17l-4.5-4.5L5 21'],
  trash: ['', 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10.5v6M14 10.5v6'],
  pencil: ['', 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4'],
  check: ['', 'M5 12.5l4.5 4.5L19 7'], x: ['', 'M6 6l12 12M18 6 6 18'],
  refresh: ['', 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7'],
  calendar: ['', 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4M16 3v4'],
  book: ['', 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5'],
  lock: ['', 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2ZM8 11V7a4 4 0 0 1 8 0v4'],
  help: ['', 'M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l1.9-5.3A8.5 8.5 0 1 1 21 11.5ZM8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01'],
  thumbs: ['', 'M7 10v11M2 10h5v11H2zM7 10l4-8a3 3 0 0 1 3 3v4h6a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.6 21H7'],
  crop: ['', 'M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2'],
  dots: ['f', 'M5 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6ZM12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6ZM19 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6Z'],
  device: ['', 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM11 18h2'],
  server: ['', 'M5 3h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM5 14h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2ZM7 6.5h.01M7 17.5h.01'],
  num: ['', 'M4 9h16M4 15h16M10 3 8 21M16 3l-2 18'],
  tray: ['', 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z'],
  down: ['', 'M12 3v12M7 10l5 5 5-5M5 21h14'], up: ['', 'M12 15V3M7 8l5-5 5 5M5 21h14'],
  no: ['', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM5.6 5.6l12.8 12.8'],
  brush: ['', 'M18 2l4 4-9.5 9.5-4-4zM8.5 11.5c-3 0-4.5 2-4.5 4.5 0 1.5-1 2.8-2 3.5 3 1.2 8.5.5 8.5-4'],
  home2: ['', 'M3 11 12 3l9 8M5 9.5V21h5v-6h4v6h5V9.5'],
  globe: ['', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z'],
  hand: ['', 'M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V4a1.5 1.5 0 0 1 3 0v6M15 10V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L3.2 15a1.6 1.6 0 0 1 2.4-2.1L9 15.5V11'],
  people: ['', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 3.2a4 4 0 0 1 0 7.6M22 21v-1a6 6 0 0 0-4-5.6'],
  link: ['', 'M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2'],
  shareUp: ['', 'M12 15V3M7.5 7.5 12 3l4.5 4.5M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8'],
  logout: ['', 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10'],
  user: ['', 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3.5 21a8.5 8.5 0 0 1 17 0'],
  bubbleText: ['f', 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 5v2h10V8Zm0 4v2h7v-2Z'],
};
const ic = (n, cls = '') => { const [f, d] = IC[n] || IC.pin; return `<svg class="i ${f} ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; };

// ───── 앱 디자인 부품 (Design.swift) ─────
const tape = (color, w, h, css = '') => `<i class="tape" style="background-color:${color};width:${w}px;height:${h}px;${css}"></i>`;
function handTitle(t, color = C.yel, size = 32) {
  const w = Math.min(160, t.length * size * 0.55 + 24);
  return `<h1 class="ul hand" style="${fz(size)};margin:0">${tape(color, w, 14, 'left:-8px;bottom:-4px;transform:rotate(-3deg)')}${esc(t)}</h1>`;
}
function label2(t, color = C.yel) {
  const i = t.indexOf(' ('), main = i < 0 ? t : t.slice(0, i), sub = i < 0 ? '' : t.slice(i + 2).replace(/\)$/, '');
  const w = Math.min(110, main.length * 12 + 18);
  return `<div class="label2"><span class="m ul">${tape(color, w, 9, 'left:-5px;bottom:-2px')}${esc(main)}</span>${sub ? `<span class="s">${esc(sub)}</span>` : ''}</div>`;
}
function pbox(title, color, content, note) {
  const w = Math.min(130, title.length * 13 + 22);
  return `<section class="pbox"><div class="pt"><span class="ul">${tape(color, w, 11, 'left:-6px;bottom:-3px')}${esc(title)}</span></div>${content}${note ? `<div class="note">${esc(note)}</div>` : ''}</section>`;
}
const choice = (items, sel, act, cls = '') => `<div class="choice ${items.length > 4 ? 'many' : ''} ${cls}">${items.map(([t, v]) => `<button type="button" class="${String(v) === String(sel) ? 'on' : ''}" data-a="${act}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
const pbtn = (t, icon, color, act, data = '') => `<button type="button" class="pbtn" style="--c:${color}" data-a="${act}" ${data}>${icon ? ic(icon) : ''}<span>${esc(t)}</span></button>`;
function suitcase(w = 52, h = 58) {
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" style="overflow:visible">
  <rect x="${w * .32}" y="${h * .04}" width="${w * .36}" height="${h * .2}" rx="${w * .12}" fill="none" stroke="${C.ink}" stroke-width="${w * .07}"/>
  <rect x="${w * .07}" y="${h * .2}" width="${w * .86}" height="${h * .72}" rx="${w * .16}" fill="${C.mint2}" style="filter:drop-shadow(0 3px 3px rgba(13,58,50,.25))"/>
  <rect x="${w * .15}" y="${h * .28}" width="${w * .7}" height="${h * .56}" rx="${w * .12}" fill="#fff"/>
  <rect x="${w * .07}" y="${h * .45}" width="${w * .86}" height="${h * .1}" rx="3" fill="${C.coral}"/>
  <rect x="${w * .39}" y="${h * .42}" width="${w * .22}" height="${h * .16}" rx="3" fill="${C.yel}"/>
  <circle cx="${w * .28}" cy="${h * .96}" r="${w * .06}" fill="${C.ink}"/><circle cx="${w * .72}" cy="${h * .96}" r="${w * .06}" fill="${C.ink}"/></svg>`;
}
const starSticker = (size = 32, color = C.yel) => { const pts = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? size / 2 * .48 : size / 2; pts.push(`${(size / 2 + r * Math.cos(a)).toFixed(1)},${(size / 2 + r * Math.sin(a)).toFixed(1)}`); } return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="filter:drop-shadow(0 2px 2px rgba(13,58,50,.28))"><polygon points="${pts.join(' ')}" fill="${color}"/></svg>`; };

// 홈 꾸미기 고를 것 (앱 Deco, 순서 그대로)
const Deco = {
  papers: [['흰 종이', '#fff'], ['민트', C.mint2], ['노랑', C.yel], ['분홍', C.pink], ['주황', C.coral]],
  tapes: [['분홍', C.pink], ['노랑', C.yel], ['민트', C.mint2], ['주황', C.coral], ['없음', null]],
  stickers: ['비행기', '별', '가방', '하트', '없음'],
  stamps: ['동그라미', '우표', '없음'],
  inks: [['주황', C.clay], ['민트', C.sea], ['잉크', C.ink], ['분홍', C.pink]],
  pick: (a, i) => a[Math.min(Math.max(i, 0), a.length - 1)],
  defaultTitle: '여행한편',
};
function sticker(k) {
  k = Math.min(Math.max(k, 0), 4);
  if (k === 0) return `<span style="color:${C.sea};font-size:28px;display:inline-block;transform:rotate(-30deg);filter:drop-shadow(0 2px 2px rgba(13,58,50,.25))">${ic('plane')}</span>`;
  if (k === 1) return `<span style="display:inline-block;transform:rotate(12deg)">${starSticker(32)}</span>`;
  if (k === 2) return `<span style="display:inline-block;transform:rotate(8deg)">${suitcase(28, 32)}</span>`;
  if (k === 3) return `<span style="color:${C.pink};font-size:28px;display:inline-block;transform:rotate(-10deg);filter:drop-shadow(0 2px 2px rgba(13,58,50,.25))">${ic('heartF')}</span>`;
  return '';
}
function stamp(kind, color, scale = 1) {
  kind = Math.min(Math.max(kind, 0), 2);
  if (kind === 2) return `<div style="width:${104 * scale}px;height:${104 * scale}px"></div>`;
  const d = new Date();
  const inner = `<span class="s1">TRIP · 여행한편</span><span class="s2">${D.f(d, 'M.d')}</span><span class="s3">${D.f(d, 'yyyy · E')}</span>`;
  const box = `<div class="stamp ${kind === 0 ? 'circle' : 'post'}" style="--c:${color}">${inner}</div>`;
  return scale === 1 ? box : `<div style="width:${104 * scale}px;height:${104 * scale}px;display:grid;place-items:center"><div style="transform:scale(${scale})">${box}</div></div>`;
}
function headerArt(title, sub, d) {
  const tp = Deco.pick(Deco.tapes, d.tape)[1];
  return `<div class="nameplate hand" style="background:${Deco.pick(Deco.papers, d.paper)[1]};box-shadow:var(--shadow);position:relative">${tp ? tape(tp, 58, 20, 'left:-14px;top:-9px;transform:rotate(-20deg)') : ''}<b>${esc(title)}</b></div><span class="sticker">${sticker(d.sticker)}</span>
  <div class="hsub">${esc(sub)}</div>
  <div class="stampwrap">${stamp(d.stamp, Deco.pick(Deco.inks, d.ink)[1])}</div>`;
}
const deco = () => ({ paper: ls.num('hd.paper'), tape: ls.num('hd.tape'), sticker: ls.num('hd.sticker'), stamp: ls.num('hd.stamp'), ink: ls.num('hd.ink') });

// ───── 창 · 묻기 · 메뉴 · 쪽지 ─────
const sheets = [];
function openSheet(o) {
  const bg = document.createElement('div');
  bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet ${o.big ? 'big' : ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title || '창')}">
    ${o.tape === false ? '' : tape(o.tape || C.pink, 140, 22, '').replace('class="tape"', 'class="tape stape"')}
    <div class="grab"></div><div class="sbar"></div><div class="sbody ${o.flush ? 'flush' : ''}"></div>${o.foot ? '<div class="sfoot"></div>' : ''}</div>`;
  document.body.appendChild(bg);
  o.el = bg;
  o.redraw = () => drawSheet(o);
  o.close = () => closeSheet(o);
  sheets.push(o);
  drawSheet(o, true);
  bg.addEventListener('click', (e) => { if (e.target === bg && !o.locked) closeSheet(o); });
  document.documentElement.style.overflow = 'hidden';
  requestAnimationFrame(() => requestAnimationFrame(() => bg.classList.add('in')));
  return o;
}
function drawSheet(o, first) {
  const bar = $('.sbar', o.el);
  const b = (x, side) => x ? `<button type="button" class="sb ${x.strong ? 'strong' : ''} ${x.icon ? 'x' : ''}" data-side="${side}" ${x.label ? `aria-label="${esc(x.label)}"` : ''}>${x.icon ? ic(x.icon) : esc(x.t)}</button>` : '<span class="sp"></span>';
  const L = typeof o.left === 'function' ? o.left() : o.left, R = typeof o.right === 'function' ? o.right() : o.right;
  const title = typeof o.title === 'function' ? o.title() : o.title;
  bar.innerHTML = `${b(L, 'l')}<div class="ttl">${o.showTitle === false ? '' : esc(title || '')}</div>${b(R === undefined ? { icon: 'x', label: '닫기' } : R, 'r')}`;
  $$('[data-side]', bar).forEach((x) => x.onclick = () => { const it = x.dataset.side === 'l' ? L : (R === undefined ? { fn: () => closeSheet(o) } : R); it && it.fn && it.fn(); });
  const body = $('.sbody', o.el), st = first ? 0 : body.scrollTop;
  body.innerHTML = o.render();
  body.scrollTop = st;
  if (o.foot) $('.sfoot', o.el).innerHTML = o.foot();
  bindInputs(o.el, o);
  o.mount && o.mount(o.el, first);
  hydrate(o.el);
}
function closeSheet(o) {
  if (!o) o = sheets[sheets.length - 1];
  if (!o) return;
  const i = sheets.indexOf(o); if (i >= 0) sheets.splice(i, 1);
  o.el.classList.remove('in');
  setTimeout(() => o.el.remove(), 260);
  if (!sheets.length) document.documentElement.style.overflow = '';
  o.onClose && o.onClose();
  render();
}
const topSheet = () => sheets[sheets.length - 1];
// 글 칸 바로 이어 쓰기: data-k = 고칠 칸 이름 (o.model 에 넣어요)
function bindInputs(root, o) {
  $$('[data-k]', root).forEach((el) => {
    const m = () => (typeof o.model === 'function' ? o.model() : o.model);
    const k = el.dataset.k;
    el.addEventListener(el.type === 'checkbox' || el.type === 'date' || el.type === 'datetime-local' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
      const model = m(); if (!model) return;
      model[k] = el.type === 'checkbox' ? el.checked : el.value;
      save();
      if (o.onInput) o.onInput(k, el);
    });
  });
}
function ask({ q, m = '', ok = '확인', cancel = '취소', danger = false, input = null }) {
  return new Promise((res) => {
    const bg = document.createElement('div');
    bg.className = 'ask-bg';
    bg.innerHTML = `<div class="askbox" role="alertdialog" aria-modal="true">${tape(danger ? C.pink : C.mint2, 84, 20, 'top:-10px;left:50%;margin-left:-42px;transform:rotate(-4deg)')}
      <div class="q">${esc(q)}</div>${m ? `<div class="m">${esc(m)}</div>` : '<div style="height:14px"></div>'}
      ${input ? `<input class="field" maxlength="${input.max || 40}" placeholder="${esc(input.ph || '')}" value="${esc(input.value || '')}">` : ''}
      <div class="bt">${pbtn(ok, danger ? 'trash' : 'check', danger ? C.clay : C.sea, 'askok')}<button type="button" class="ghost" data-a="askno">${esc(cancel)}</button></div></div>`;
    document.body.appendChild(bg);
    const inp = $('input', bg);
    const done = (v) => { bg.classList.remove('in'); setTimeout(() => bg.remove(), 220); res(v); };
    bg.addEventListener('click', (e) => {
      if (e.target === bg) done(input ? null : false);
      const a = e.target.closest('[data-a]'); if (!a) return;
      e.stopPropagation();
      if (a.dataset.a === 'askok') done(input ? inp.value.trim() : true); else done(input ? null : false);
    });
    if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(inp.value.trim()); });
    requestAnimationFrame(() => { bg.classList.add('in'); (inp || $('.pbtn', bg)).focus(); });
  });
}
function openMenu(anchor, items) {
  const bg = document.createElement('div');
  bg.className = 'menu-bg';
  const r = anchor.getBoundingClientRect();
  const left = Math.max(10, Math.min(window.innerWidth - 286, r.right - 276));
  bg.innerHTML = `<div class="menu" role="menu" style="top:${r.bottom + 8}px;left:${left}px">${tape(C.yel, 58, 18, 'top:-9px;right:22px;transform:rotate(6deg)')}${items.map((it, i) => it === '-' ? '<hr>' : `<button type="button" role="menuitem" data-i="${i}" class="${it.small ? 'small' : ''}">${ic(it.icon)}<span>${esc(it.t)}</span></button>`).join('')}</div>`;
  document.body.appendChild(bg);
  const close = () => { bg.remove(); document.removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  bg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    close();
    if (b) items[+b.dataset.i].fn();
  });
  $('button', bg)?.focus();
}
let toastT;
function toast(t) {
  $('.toast')?.remove(); clearTimeout(toastT);
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; el.setAttribute('role', 'status');
  document.body.appendChild(el);
  toastT = setTimeout(() => el.remove(), 3600);
}

// ───── 사진 고르기 ─────
function pickFiles(cb) {
  const inp = $('#filepick');
  inp.value = '';
  inp.onchange = () => { const f = [...inp.files]; if (f.length) cb(f); };
  inp.click();
}

// ═════════════════════ 화면 ═════════════════════
let navDepth = 0;
const route = () => { const h = location.hash.replace(/^#\/?/, ''); const [p, id] = h.split('/'); return { p: p || 'home', id: id ? decodeURIComponent(id) : '' }; };
const go = (h) => { navDepth++; location.hash = h; };
const maps = [];
function render() {
  maps.splice(0).forEach((m) => { try { m.remove(); } catch {} });
  const r = route(), v = $('#view');
  let html = '';
  v.className = 'view';
  if (r.p === 'trip' && getTrip(r.id)) html = vTrip(getTrip(r.id));
  else if (r.p === 'shared' && r.id) html = vShared(r.id);
  else if (r.p === 'trips') { html = vTrips(); v.className = 'view wide'; }
  else if (r.p === 'plan') { html = vPlan(); v.className = 'view wide'; }
  else if (r.p === 'map') { html = vMap(); v.className = 'view wide'; }
  else if (r.p === 'chat') { html = vChat(); v.className = 'view chatv'; }
  else { html = vHome(); v.className = 'view wide'; }
  v.innerHTML = html;
  renderTabs(r.p);
  mountMaps(v);
  hydrate(v);
  sheets.forEach((o) => o.sync && o.sync());
}

// ── 아래 탭 줄 (PaperTabBar)
function renderTabs(p) {
  const cur = p === 'trip' || p === 'shared' ? '' : p;
  const t = (k, name, icon, color) => `<button type="button" class="t ${cur === k ? 'on' : ''}" data-a="tab" data-v="${k}" style="--c:${color}" aria-label="${name}" ${cur === k ? 'aria-current="page"' : ''}><span class="ic">${ic(icon)}</span><span class="nm">${name}</span></button>`;
  $('#tabbar').innerHTML = `${tape(C.pink, 46, 16, 'left:-6px;top:-4px;transform:rotate(-24deg)')}${tape(C.mint2, 46, 16, 'right:-6px;top:-4px;transform:rotate(22deg)')}
    ${t('trips', '여행', 'suitcase', C.clay)}${t('plan', '계획', 'map', C.yel)}
    <button type="button" class="home ${cur === 'home' ? 'on' : ''}" data-a="tab" data-v="home" aria-label="홈"><span>${ic('house')}</span></button>
    ${t('map', '지도', 'pin', C.pink)}${t('chat', 'AI 도우미', 'chat', C.mint)}`;
}

// ───────── 홈 (HomeView) ─────────
let planPick = null;
function vHome() {
  const w = when();
  const title = w.k === 'during' ? `${w.t.title} ${D.days(T.s(w.t), new Date()) + 1}일째` : (ls.get('hd.title') || Deco.defaultTitle);
  const done = S.trips.filter((t) => t.end < todayS()).length, found = ls.num('foundTrips', -1);
  const l = [];
  if (found > 0) l.push(`사진에서 찾은 여행 ${found}번`);
  if (done > 0 || found > 0) l.push(`일기와 사진으로 정리한 여행 ${done}번`);
  const sub = l.length ? l.join('\n') : '사진이 여행 일기가 되는 곳';
  // 홈 = 기록 (2026-12-13 문쌤: [기록 | 계획] 스위치 뺌, 계획은 두 번째 '계획' 탭에서)
  const left = [w.k === 'during' ? duringHome(w.t) : '', aiCard()].join('');
  const right = oneTrip('rec');
  return `<header class="head">${headerArt(title, sub, deco())}
    <div class="btns"><button type="button" class="round" data-a="deco" data-v="0" aria-label="내 홈 꾸미기 · 설정">${ic('gear')}</button><button type="button" class="round" data-a="mainmenu" aria-label="메뉴">${ic('menu')}</button></div></header>
    <div class="home-grid"><div class="col">${left}</div><div class="col">${right}</div></div>`;
}

// 가기 전: 탑승권 · 사다리 · 확정한 것
function boardingPass(t, link = true) {
  const f = PL.out(t), b = PL.back(t), n = D.days(new Date(), T.s(t)), stays = PL.stays(t), st = stays[0] || T.stay(t);
  const fs = f && f.start ? D.parse(f.start) : null, fe = f && f.end ? D.parse(f.end) : null;
  // 계획 화면(link=false)에서는 항공편 · 숙소 칸을 누르면 넣기 창 (2026-12-13 문쌤: '항공편 없음'에 클릭하면 넣게)
  const ed = !link, codes = [f, b].filter(Boolean).map((x) => x.code || '편명 없음').join(' · ');
  const fchip = ed ? `<button type="button" class="pchip ${f ? '' : 'empty'}" data-a="pl-flight" data-id="${t.id}">${ic(f ? 'plane' : 'plus')}<span>${esc(codes || '항공편 없음')}</span></button>` : `<span>${esc(f && f.code ? f.code : '항공편 없음')}</span>`;
  const sname = st ? `숙소 ${st.name}${stays.length > 1 ? ` 외 ${stays.length - 1}` : ''}` : '숙소 아직';
  const schip = ed ? `<button type="button" class="pchip ${st ? '' : 'empty'}" data-a="pl-stay" data-id="${t.id}">${ic(st ? 'bed' : 'plus')}<span>${esc(sname)}</span></button>` : `<span>${esc(sname)}</span>`;
  const mc = PL.must(t);
  return `<${link ? `button type="button" data-a="opentrip" data-id="${t.id}"` : 'div'} class="pass ${ed ? 'edit' : ''}">
    <div class="top"><span class="nm">${esc(T.title(t))} ${T.nights(t)}</span><span class="dd">${n > 0 ? `D-${n}` : n === 0 ? '오늘' : `${D.days(T.s(t), new Date()) + 1}일째`}</span></div>
    <${ed ? `button type="button" data-a="pl-flight" data-id="${t.id}" aria-label="항공편 넣기"` : 'div'} class="route"><div><div class="ap">${esc(f && f.from ? f.from : '출발')}</div><div class="cap" style="opacity:.85">${fs ? `${D.md(fs)} ${D.hm(fs)}` : ed ? `${D.md(T.s(t))} 시각 넣기` : D.md(T.s(t))}</div></div>
    <div class="dash">${ic('plane')}</div>
    <div style="text-align:right"><div class="ap">${esc(f && f.to ? f.to : '도착')}</div><div class="cap" style="opacity:.85">${fe ? D.hm(fe) : b && b.start ? `오는 편 ${D.hm(D.parse(b.start))}` : D.md(T.e(t))}</div></div></${ed ? 'button' : 'div'}>
    <div class="cut"></div>
    <div class="foot">${fchip}${schip}<span>${mc ? `♡ ${mc}` : `확정 ${T.count(t, 'fixed')}`}</span></div>
  </${link ? 'button' : 'div'}>`;
}
const ladder = (t) => `<div class="ladder">${['seen', 'want', 'maybe', 'fixed'].map((s) => `<div class="${s === 'fixed' ? 'last' : ''}"><b>${T.count(t, s)}</b><span>${STATUS[s]}</span></div>`).join('')}</div>`;
function beforeHome(t) {
  const fixed = t.spots.filter((s) => s.status === 'fixed' && s.kind !== 'flight' && s.kind !== 'stay');
  return `${boardingPass(t)}
  <div class="stack s10" style="margin-top:0">${label2('맛집 · 가볼 곳')}${ladder(t)}</div>
  ${fixed.length ? `<div class="card stack s10" style="padding:12px">${label2('확정한 것')}${fixed.slice(0, 4).map((s) => `<div class="row" style="gap:10px"><span style="color:${C.sea};width:20px">${ic(KIND_IC[s.kind])}</span><span class="sub b grow ell">${esc(s.name)}</span><span class="cap mute">${s.start ? `${D.md(D.parse(s.start))} ${D.hm(D.parse(s.start))}` : '날짜 미정'}</span></div>`).join('')}</div>` : ''}`;
}
// 여행 중: 지금 · 다음 · 오늘 노선
function duringHome(t) {
  const now = new Date(), list = T.day(t, D.days(T.s(t), now));
  const cur = list.find((s) => D.parse(s.start) <= now && now <= D.parse(s.end || s.start));
  const next = list.find((s) => D.parse(s.start) > now);
  let top;
  if (cur) {
    const a = D.parse(cur.start), e = cur.end ? D.parse(cur.end) : null;
    const pct = e ? Math.min(100, Math.max(0, (now - a) / Math.max(60000, e - a) * 100)) : 0;
    top = `<div class="cap">지금 · ${D.hm(a)} ~ ${e ? D.hm(e) : ''}</div><div class="big">${esc(cur.name)}</div>${e ? `<div class="cap">${D.left(e - now)} 남았어요</div><div class="bar"><i style="width:${pct}%"></i></div>` : ''}`;
  } else top = `<div class="cap">지금</div><div class="big">${next ? '자유 시간' : '오늘 남은 일정이 없어요'}</div>`;
  return `<div class="now">${top}</div>
  ${next ? `<div class="card row" style="gap:12px;padding:12px"><b>${D.hm(D.parse(next.start))}</b><div><div class="sub b">${esc(next.name)}</div><div class="cap mute">${KINDS[next.kind]} · ${STATUS[next.status]}</div></div></div>` : ''}
  ${list.length ? `<div class="stack s10" style="margin-top:0">${label2('오늘 노선')}<div class="route-line">${list.map((s) => `<div class="st ${D.parse(s.start) <= now ? 'done' : ''}"><i></i><span>${esc(s.name)}</span></div>`).join('')}</div></div>` : ''}
  <button type="button" class="fullbtn" style="--c:${C.sea}" data-a="opentrip" data-id="${t.id}"><div class="grow"><div class="t">여행 전체 일정 보기</div><div class="s">${T.nights(t)} · ${t.spots.length}곳</div></div>${ic('chevR')}</button>`;
}
// 기록 · 계획 스위치
const planSwitch = (plan) => `<button type="button" class="switch" data-a="planswitch" aria-label="${plan ? '여행 기록 모드로 전환' : '여행 계획 모드로 전환'}">
  <div class="grow"><div class="t">${plan ? '다녀온 여행을 정리할까요?' : '여행을 계획 중이세요?'}</div><div class="s">${plan ? '여행 기록 모드로 전환' : '여행 계획 모드로 전환'}</div></div>
  <span class="tg ${plan ? 'plan' : ''}"><i></i><span>기록</span><span>계획</span></span></button>`;

// 날짜 칸 (크림 종이 위 큰 숫자, 누르면 달력)
function dateTile(label, val, act, min, max) {
  const d = D.parse(val);
  return `<label class="datetile"><div class="l">${esc(label)}</div><div class="d hand">${D.f(d, 'M.d')}</div><div class="cap2 mute">${D.f(d, 'yyyy · E')}</div>
    <input type="date" value="${val}" ${min ? `min="${min}"` : ''} ${max ? `max="${max}"` : ''} data-ch="${act}" aria-label="${esc(label)}"></label>`;
}
// 특정 여행만 기록하기 · 갈 여행 만들기 (OneTripBox)
const OT = {
  rec: { a: D.str(D.add(D.today(), -7)), b: D.str(D.add(D.today(), -4)), err: '', busy: '' },
  plan: { a: D.str(D.add(D.today(), 30)), b: D.str(D.add(D.today(), 33)), name: '', err: '' },
};
function oneTrip(mode) {
  const o = OT[mode], plan = mode === 'plan', ready = plan ? !!o.name.trim() : !o.busy;
  return `<section class="card onetrip stack s10" data-ot="${mode}">
    <div class="hd"><b class="hand">${plan ? '갈 여행 만들기' : '특정 여행만 기록하기'}</b><span class="cap mute">${plan ? '날짜와 이름을 넣어요' : '날짜를 넣고 그때 사진을 골라요'}</span></div>
    ${plan ? `<input class="name" placeholder="여행 이름 (예: 오사카)" value="${esc(o.name)}" data-in="otname" aria-label="여행 이름" maxlength="40">` : ''}
    <div class="row">
      ${dateTile('가는 날', o.a, `ot-a-${mode}`, plan ? todayS() : '', plan ? '' : todayS())}
      ${dateTile('오는 날', o.b, `ot-b-${mode}`, o.a, '')}
      <button type="button" class="go" data-a="otgo" data-v="${mode}" ${ready ? '' : 'disabled'}>${o.busy ? '<span class="spin"></span>' : plan ? '만들기' : '추가'}</button>
    </div>
    ${o.busy ? `<div class="cap mute">${esc(o.busy)}</div>` : ''}
    ${o.err ? `<div class="foot b" style="color:${C.clay}">${esc(o.err)}</div>` : ''}
  </section>`;
}

// ── AI 도우미 대화 (HomeChat · ChatStore)
const Chat = { msgs: (() => { try { return JSON.parse(sessionStorage.getItem('trip.chat') || '[]'); } catch { return []; } })(), busy: false, open: false, hidden: false, text: '' };
const chatUsed = () => ls.get('chat.day') === todayS() ? ls.num('chat.n') : 0;
const chatLeft = () => Math.max(0, 10 - chatUsed());
function chatContext() {
  const td = D.today(), all = tripsAsc(), c = { today: todayS() };
  const w = when();
  if (w.k !== 'after') {
    const t = w.t, during = w.k === 'during', n = D.days(td, T.s(t));
    c.current = {
      state: during ? 'during' : 'before', title: t.title, city: t.city, country: t.country, start: t.start, end: t.end, nights: T.nights(t),
      dday: during ? `${D.days(T.s(t), td) + 1}일째` : (n > 0 ? `D-${n}` : '오늘 출발'),
      spots: [...T.sorted(t).filter((s) => s.start), ...T.loose(t)].slice(0, 80).map((s) => ({ day: s.start ? D.days(T.s(t), D.parse(s.start)) + 1 : 0, time: s.start ? D.hm(D.parse(s.start)) : '', name: s.name, kind: KINDS[s.kind], status: STATUS[s.status] })),
      empty: emptySlots(t),
    };
  }
  const past = all.filter((t) => t.end < todayS()).reverse();
  c.pastCount = past.length;
  c.past = past.slice(0, 15).map((t) => ({ title: t.title, start: t.start, end: t.end, nights: T.nights(t), spots: t.spots.length, names: T.sorted(t).slice(0, 8).map((s) => s.name) }));
  return c;
}
function emptySlots(t) {
  const out = [], n = T.dayCount(t);
  for (let i = 0; i < Math.min(n, 14); i++) {
    const busy = T.day(t, i).filter((s) => ['fixed', 'maybe', 'visited'].includes(s.status)).map((s) => D.parse(s.start).getHours());
    for (const [nm, lo, hi] of [['아침', 0, 11], ['점심', 11, 15], ['저녁', 17, 24]]) {
      if (busy.some((h) => h >= lo && h < hi)) continue;
      if ((i === 0 && nm === '아침') || (i === n - 1 && nm === '저녁')) continue;
      out.push(`${i + 1}일째 ${nm}`);
    }
  }
  return out;
}
function localLine() {
  const td = D.today(), w = when();
  if (w.k !== 'after') {
    const t = w.t, name = t.city || t.title;
    if (w.k === 'during') return `${t.title} ${D.days(T.s(t), td) + 1}일째예요. 오늘 일정을 물어보세요`;
    const n = D.days(td, T.s(t)), e = emptySlots(t)[0];
    return e ? `${name}까지 ${n}일! ${e}이 비어 있어요` : `${name}까지 ${n}일! 챙길 것을 물어보세요`;
  }
  const past = tripsAsc().filter((t) => t.end < todayS());
  if (past.length) return `다녀온 여행 ${past.length}번, 마지막은 ${past[past.length - 1].title}였어요`;
  return '언제 여행을 다녀오셨나요? 무엇이든 물어보세요';
}
// AI 도우미 탭 물어보기 칸 위 짧은 칩 [보이는 말, 보내는 질문] (2026-12-13 문쌤: 글을 줄여 채팅 쓰는 칸 곁에)
function chips() {
  const td = todayS();
  const t = tripsAsc().find((x) => x.start > td);
  if (t) { const n = t.title || '다음 여행'; return [['준비물', `${n} 준비물 알려 주세요`], ['날씨', `${n} 날씨는 어때요?`], ['빈 일정 채우기', '비어 있는 일정 채워 주세요']]; }
  if (S.trips.some((x) => x.end < td)) return [['한 줄 정리', '지난 여행 한 줄로 정리해 주세요'], ['다시 갈 곳', '다시 가고 싶은 곳 알려 주세요'], ['다음 여행지', '다음엔 어디 가면 좋을까요?']];
  return [['2박 3일 일정', '2박 3일 일정 짜 주세요'], ['가까운 해외', '가까운 해외 여행지 추천해 주세요'], ['준비물', '여행 준비물 알려 주세요']];
}
function suggest() {
  const td = todayS();
  const t = tripsAsc().find((x) => x.start > td);
  if (t) { const n = t.title || '다음 여행'; return [`${n} 준비물 알려 주세요`, `${n} 날씨는 어때요?`, '비어 있는 일정 채워 주세요']; }
  if (S.trips.some((x) => x.end < td)) return ['지난 여행 한 줄로 정리해 주세요', '다시 가고 싶은 곳 알려 주세요', '다음엔 어디 가면 좋을까요?'];
  return ['2박 3일 일정 짜 주세요', '가까운 해외 여행지 추천해 주세요', '여행 준비물 알려 주세요'];
}
function homeChat() {
  const m = Chat.msgs;
  return `<section class="chat" aria-label="AI 도우미 대화">${tape(C.mint2, 56, 18, 'right:-6px;top:-8px;transform:rotate(14deg)')}
    <div class="row" style="gap:6px"><span style="color:${C.sea}">${ic('sparkles')}</span><span class="hand" style="${fz(20)}">AI 도우미</span><span class="grow"></span>
    ${m.length ? `<span class="cap2 mute">오늘 ${chatLeft()}번 남았어요</span><button type="button" class="pill" data-a="chathide">${Chat.hidden ? '대화 보기' : '접기'} ${ic(Chat.hidden ? 'chevD' : 'chevU')}</button>` : ''}</div>
    ${Chat.hidden ? '' : `${m.length > 2 ? `<button type="button" class="cap b mute row" style="gap:4px" data-a="chatopen">${Chat.open ? '지난 대화 접기' : `지난 대화 ${Math.floor((m.length - 1) / 2)}개 보기`} ${ic(Chat.open ? 'chevU' : 'chevD')}</button>` : ''}
      ${m.map((x, i) => Chat.open || i >= m.length - 2 ? `<div class="bubble ${x.me ? 'me' : 'ai'}"><span>${esc(x.text)}</span></div>` : '').join('')}
      ${Chat.busy ? '<div class="bubble ai" style="opacity:.6"><span>생각하고 있어요…</span></div>' : ''}`}
    <div class="sugg">${suggest().map((q) => `<button type="button" data-a="chatq" data-v="${esc(q)}" ${Chat.busy || chatLeft() <= 0 ? 'disabled' : ''}>${esc(q)}</button>`).join('')}</div>
    <div class="ask"><textarea rows="1" placeholder="…AI 도우미에게 물어보기" data-in="chattext" data-enter="chatsend" aria-label="AI 도우미에게 물어보기" maxlength="300">${esc(Chat.text)}</textarea>
    <button type="button" class="send" data-a="chatsend" aria-label="보내기" ${canSend() ? '' : 'disabled'}>${ic('arrowUp')}</button></div>
  </section>`;
}
const canSend = () => !Chat.busy && chatLeft() > 0 && !!Chat.text.trim();
function chatSend(q) {
  q = (q ?? Chat.text).trim();
  if (!q || Chat.busy || chatLeft() <= 0) return;
  if (!ls.bool('aiConsent.chat')) { Chat.text = q; consentSheet('chat', () => chatSend(q), () => {}); return; }
  const hist = [];
  for (let i = 0; i < Chat.msgs.length - 1; i++) if (Chat.msgs[i].me && !Chat.msgs[i + 1].me) hist.push({ q: Chat.msgs[i].text, a: Chat.msgs[i + 1].text });
  Chat.msgs.push({ me: true, text: q }); Chat.text = ''; Chat.busy = true; Chat.open = false; Chat.hidden = false;
  saveChat(); render();
  fetch(P.CHAT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ who: P.who(), task: 'chat', ctx: chatContext(), q: q.slice(0, 300), history: hist.slice(-6) }) })
    .then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (r.status === 429) { ls.set('chat.day', todayS()); ls.set('chat.n', 10); }
      if (!r.ok) throw new Error(j.error || 'AI 도우미와 연결하지 못했어요. 잠시 뒤 다시 해 주세요');
      ls.set('chat.day', todayS()); ls.set('chat.n', chatUsed() + 1);
      Chat.msgs.push({ me: false, text: j.reply || '답을 쓰지 못했어요. 다시 물어봐 주세요' });
    })
    .catch((e) => Chat.msgs.push({ me: false, text: e.message && e.message !== 'Failed to fetch' ? e.message : '인터넷이 안 되는 것 같아요. 연결된 뒤 다시 물어봐 주세요' }))
    .finally(() => { Chat.busy = false; saveChat(); render(); if (route().p === 'chat') scrollTo(0, document.body.scrollHeight); });
}
const saveChat = () => { try { sessionStorage.setItem('trip.chat', JSON.stringify(Chat.msgs.slice(-40))); } catch {} };

// ── 사진이 여행을 찾아 드려요 (AIHelperCard, 웹: 사진첩 대신 고른 사진)
const AI = { looking: false, scanned: 0, total: 0, guesses: [], searched: false, scope: 0, picks: [], note: '' };
const STEPS5 = ['고른 사진을 살펴요', '머문 곳을 묶어요', '지도에서 이름을 찾아요', 'AI 도우미가 사진을 봐요', '일정을 입력할게요'];
const overlapTrip = (g) => S.trips.find((t) => t.fromPhotos && t.start <= P.ymd(g.end) && P.ymd(g.start) <= t.end);
const inScope = (g) => AI.scope === 0 || g.abroad === (AI.scope === 2);
function aiCard() {
  const gs = AI.guesses, todo = gs.filter((g) => inScope(g) && !overlapTrip(g)), todoN = todo.length;
  const headline = AI.looking ? '고른 사진에서\n여행을 찾는 중이에요' : gs.length ? `고른 사진에서\n여행 ${gs.length}번을 찾았어요` : '사진이\n여행을 찾아 드려요';
  const doneItems = gs.length ? gs.filter((g) => inScope(g) && overlapTrip(g)).map((g) => [g, overlapTrip(g)]) : S.trips.filter((t) => t.fromPhotos).map((t) => [{ place: t.city || t.title, abroad: t.country ? !/^(대한민국|한국|South Korea|Korea)$/.test(t.country) : null, id: t.id }, t]);
  const btn = !gs.length ? '사진 골라서 여행 찾기' : AI.picks.length > 1 ? `AI 도우미에게 ${AI.picks.length}개 맡기기` : 'AI 도우미에게 맡기기';
  return `<section class="aicard" data-drop="1" aria-label="AI 도우미">${tape(C.pink, 84, 22, 'top:-10px;left:50%;margin-left:-82px;transform:rotate(-5deg)')}
    <div class="row" style="align-items:flex-start"><div class="hl grow">${headline}</div>
    ${gs.length && !AI.looking ? `<button type="button" class="round" style="width:34px;height:34px;color:${C.sea};font-size:15px" data-a="airefind" aria-label="다른 사진으로 다시 찾기">${ic('refresh')}</button>` : ''}<span class="chip-ai">AI 도우미</span></div>
    <div class="sub" style="margin-top:8px;opacity:.95">찍은 사진을 고르면 여행 간 날을 찾아<br>장소 · 일정을 일기로 정리해 드려요</div>
    <div class="steps3">${['사진을\n골라요', '시각 · 위치를\n살펴요', '여행 간 날을\n묶어요'].map((s, i) => `<div><b>${i + 1}</b><span>${s}</span></div>`).join('')}</div>
    <div class="cutline"></div>
    ${AI.looking ? `<div class="row cap b" style="margin-bottom:10px"><span class="spin"></span> 사진 ${AI.scanned} / ${AI.total}장 살펴보는 중</div>` : ''}
    ${!AI.looking && gs.length ? guessChips(todo, todoN) : ''}
    ${!AI.looking && AI.searched && !gs.length ? '<div class="cap b" style="margin-bottom:10px">고른 사진에서 여행 같은 날을 찾지 못했어요. 아래에서 날짜를 넣어 주세요.</div>' : ''}
    ${magicButton(btn)}
    ${AI.note ? `<div class="foot b" style="margin-top:8px">${esc(AI.note)}</div>` : ''}
    ${doneItems.length ? `<div class="cutline"></div>${doneTrips(doneItems)}` : ''}
    <div class="cap2" style="margin-top:10px;opacity:.88">사진 원본은 내 기기에 그대로 있어요. 작게 줄인 사본만 이 브라우저에 담아요. 동의하면 머문 곳마다 작게 줄인 사진 한 장과 근처 장소 이름 · 날짜만 AI(Claude)에 보내 일정을 쓰고, 서버에 저장하지 않아요. 넓은 화면에선 사진을 이 카드에 끌어다 놓아도 돼요.</div>
  </section>`;
}
const GCOL = [C.coral, C.yel, C.pink, C.mint2];
function guessChips(todo, todoN) {
  const gs = AI.guesses;
  return `<div class="scope">${['전체', '국내', '해외'].map((t, i) => `<button type="button" class="${AI.scope === i ? 'on' : ''}" data-a="aiscope" data-v="${i}">${t} ${gs.filter((g) => i === 0 || g.abroad === (i === 2)).length}</button>`).join('')}</div>
    <div class="hand" style="${fz(19)}">정리 안 한 여행 ${todoN}번</div>
    <div class="cap b" style="opacity:.9">${todo.length ? '골라서 맡겨 주세요 · 여러 개 골라도 돼요' : '이 칸의 여행은 모두 정리했어요'}</div>
    <div class="gchips">${todo.map((g, n) => {
      const on = AI.picks.includes(g.id), s = new Date(g.start), e = new Date(g.end);
      return `<button type="button" class="gchip ${on ? 'on' : ''}" style="background:${GCOL[n % 4]};transform:rotate(${n % 2 ? 1.5 : -2}deg)" data-a="aipick" data-v="${g.id}" aria-pressed="${on}">
        <div class="p">${esc(g.place || '어딘가')}${g.abroad != null ? `<span class="ab" style="background:${g.abroad ? C.clay : C.sea}">${g.abroad ? '해외' : '국내'}</span>` : ''}</div>
        <div class="m">${D.f(s, 'yy.M.d')}~${D.f(e, 'M.d')} · ${D.nights(s, e)}</div><div class="n">사진 ${g.photos}장</div></button>`;
    }).join('')}</div>`;
}
function magicButton(t) {
  const col = [C.mint2, C.yel, C.pink, C.paper, C.mint];
  return `<button type="button" class="magic" data-a="aitap" aria-label="${esc(t)}">${col.map((c, i) => `<i class="ph" style="background:${c}" data-i="${i}"></i>`).join('')}<span class="bag">${suitcase()}</span><span class="t">${esc(t)}</span><span class="go">${ic('arrowR')}</span></button>`;
}
// 정리한 여행 (DoneTrips: 이어쓰기 · 꼬리표 · 한 줄씩, 구분 연도 · 국내/해외 · 함께 간 사람)
let doneAll = false;
function doneTrips(items) {
  const style = ls.get('doneStyle', 'flow'), group = ls.get('doneGroup', 'year');
  let gs;
  if (group === 'place') { const m = {}; items.forEach((it) => { const k = it[0].abroad == null ? '어딘가' : it[0].abroad ? '해외' : '국내'; (m[k] = m[k] || []).push(it); }); gs = ['해외', '국내', '어딘가'].filter((k) => m[k]).map((k) => [k, m[k]]); }
  else if (group === 'mates') { const m = {}; items.forEach((it) => { const k = it[1].mates || '아직 몰라요'; (m[k] = m[k] || []).push(it); }); gs = Object.keys(m).sort((a, b) => a === '아직 몰라요' ? 1 : b === '아직 몰라요' ? -1 : m[b].length - m[a].length).map((k) => [k, m[k]]); }
  else { const m = {}; items.forEach((it) => { const k = it[1].start.slice(0, 4); (m[k] = m[k] || []).push(it); }); gs = Object.keys(m).sort().reverse().map((k) => [k, m[k]]); }
  const lb = (t) => `<span class="lb">${esc(t)}</span>`;
  const nm = (it) => `<button type="button" class="nm" data-a="opentrip" data-id="${it[1].id}">${esc(it[1].title || it[0].place || '어딘가')}</button>`;
  const dot = '<span class="dot">·</span>';
  let body;
  if (style === 'tags') body = `<div class="tags">${gs.map(([k, l]) => lb(k) + l.map((it, i) => `<button type="button" class="tag" style="transform:rotate(${i % 2 ? 1.2 : -1.5}deg)" data-a="opentrip" data-id="${it[1].id}"><b>${esc(it[1].title || '어딘가')}</b><i>${D.f(T.s(it[1]), 'yy.M')}</i></button>`).join('')).join('')}</div>`;
  else if (style === 'rows') body = `<div class="rows">${gs.map(([k, l]) => `<div>${lb(k)}<div class="row" style="flex-wrap:wrap;gap:4px">${l.map((it, i) => nm(it) + (i < l.length - 1 ? dot : '')).join('')}</div></div>`).join('')}</div>`;
  else body = `<div class="flow ${doneAll ? 'all' : ''}">${gs.map(([k, l]) => lb(k) + l.map((it, i) => nm(it) + (i < l.length - 1 ? dot : '')).join('')).join('')}</div>${items.length > 6 ? `<button type="button" class="cap bb" style="background:#fff;color:${C.ink};padding:3px 8px;border-radius:8px;margin-top:4px" data-a="doneall">${doneAll ? '접기' : '모두 보기 ›'}</button>` : ''}`;
  return `<div class="done-list stack s10"><div class="row"><span class="hand grow" style="${fz(20)}">정리한 여행 ${items.length}번</span><span class="cap b">구분</span>
    <label class="sel">${esc(({ place: '국내/해외', year: '연도', mates: '함께 간 사람' })[group])} ${ic('chevD')}<select data-ch="donegroup" aria-label="구분">${[['국내/해외', 'place'], ['연도', 'year'], ['함께 간 사람', 'mates']].map(([t, v]) => `<option value="${v}" ${v === group ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>${body}</div>`;
}
async function aiFind(files) {
  AI.looking = true; AI.scanned = 0; AI.total = files.length; AI.guesses = []; AI.picks = []; AI.note = ''; render();
  const shots = await P.scanFiles(files, (i, n) => { AI.scanned = i; AI.total = n; const el = $('.aicard .spin'); if (el) el.parentElement.lastChild.textContent = ` 사진 ${i} / ${n}장 살펴보는 중`; });
  const gs = P.findTrips(shots);
  AI.looking = false; AI.searched = true; AI.guesses = gs;
  const noExif = shots.filter((s) => !s.exif).length;
  if (noExif && noExif === shots.length) AI.note = '사진에 찍은 시각 정보가 없어 파일 날짜로 묶었어요';
  ls.set('foundTrips', gs.length);
  const first = gs.find((g) => !overlapTrip(g));
  if (first) AI.picks = [first.id];
  render();
  // 보이는 칩만 도시 이름 찾기 (1초에 한 번)
  for (const g of gs.slice(0, 20)) {
    if (g.lat == null || g.place) continue;
    g.place = await P.cityName(g.lat, g.lon);
    if (!sheets.length && route().p === 'home') { const el = $(`[data-a="aipick"][data-v="${g.id}"] .p`); if (el) el.firstChild.textContent = g.place || '어딘가'; }
  }
  if (route().p === 'home') render();
}
async function aiGo() {
  const list = AI.guesses.filter((g) => AI.picks.includes(g.id)).sort((a, b) => a.start - b.start);
  if (!list.length) { AI.note = '찾은 여행을 먼저 골라 주세요 (여러 개 골라도 돼요)'; render(); return; }
  withConsent(async (useAI) => {
    let last = null, made = 0;
    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      const t = await runImport(g.shots, { start: g.start, end: g.end, useAI, batch: list.length > 1 ? [i + 1, list.length, g.place] : null, keepOpen: i < list.length - 1 });
      if (t) { last = t; made++; } else break;
    }
    AI.picks = [];
    if (list.length > 1) AI.note = `${made}개 여행을 정리했어요` + (made < list.length ? ` (${list.length - made}개는 못 했어요. 다시 골라 맡겨 주세요)` : '');
    render();
    if (list.length === 1 && last) openTrip(last.id, true);
  });
}
function withConsent(fn) {
  if (ls.bool('aiConsent.photos')) return fn(true);
  consentSheet('photos', () => fn(true), () => fn(false));
}

// 일정 쓰는 동안 진행 화면 (민트 바탕 · 비행기 · 다섯 단계)
const W = { el: null, stage: 0, step: '', progress: 0, found: 0, batch: null, useAI: false, raf: 0 };
function showWriting(useAI, batch) {
  W.useAI = useAI; W.batch = batch;
  if (!W.el) {
    W.el = document.createElement('div'); W.el.className = 'writing'; W.el.setAttribute('role', 'dialog'); W.el.setAttribute('aria-live', 'polite');
    document.body.appendChild(W.el);
    document.documentElement.style.overflow = 'hidden';
    W.el.innerHTML = `<div class="in"><canvas aria-hidden="true"></canvas><span class="chip-ai" style="align-self:flex-start">AI 도우미</span><div class="hl">사진을 보면서\n일정을 쓰고 있어요</div><div class="wb"></div>
      <div class="sub b wn" style="opacity:.95"></div><div class="steps5">${tape(C.pink, 84, 22, 'top:-10px;left:50%;margin-left:-100px;transform:rotate(-5deg)')}<div class="ws"></div></div><div class="cap2 wp" style="opacity:.88"></div></div>`;
    flightScene($('canvas', W.el));
  }
  W.stage = 0; W.progress = 0; W.step = ''; W.found = 0;
  wDraw();
}
function wDraw() {
  if (!W.el) return;
  $('.wb', W.el).innerHTML = W.batch ? `<span class="hand" style="${fz(21)};color:${C.ink};background:#fff;padding:4px 10px;border-radius:8px;display:inline-block">${W.batch[0]} / ${W.batch[1]}번째 여행${W.batch[2] ? ` · ${esc(W.batch[2])}` : ''}</span>` : '';
  $('.wn', W.el).textContent = W.batch ? '고른 여행을 차례로 정리해요. 다 끝나면 홈으로 돌아가요.' : '다 쓰면 여행 일기가 바로 열려요. 이 창을 닫지 말고 잠시만 기다려 주세요.';
  $('.ws', W.el).innerHTML = STEPS5.map((s, i) => { const n = i + 1, done = W.stage > n, now = W.stage === n; return `<div class="s ${done ? 'done' : now ? 'cur' : ''}"><i>${done ? ic('check') : now ? '<span class="spin"></span>' : n}</i><b>${s}</b>${n === 1 && W.found ? `<span class="cap b" style="color:${C.sea}">사진 ${W.found}장</span>` : ''}</div>`; }).join('') +
    `<div class="prog"><i style="width:${Math.round(W.progress * 100)}%"></i></div><div class="cap mute">${esc(W.step)}</div>`;
  $('.wp', W.el).textContent = W.useAI ? '머문 곳마다 작게 줄인 사진 한 장과 근처 장소 이름 · 날짜만 AI(Claude)에 보내요. 원본은 내 기기에 그대로, 서버에 저장하지 않아요.' : 'AI 없이 OpenStreetMap 으로 장소 이름을 찾고 있어요. 사진은 이 브라우저에만 있어요.';
}
function hideWriting() { if (!W.el) return; cancelAnimationFrame(W.raf); W.el.remove(); W.el = null; if (!sheets.length) document.documentElement.style.overflow = ''; }
let wTick = 0;
const ui = {
  stage: (n) => { W.stage = n; wDraw(); }, found: (n) => { W.found = n; },
  step: (t) => { W.step = t; const now = Date.now(); if (now - wTick > 120) { wTick = now; wDraw(); } },
  progress: (p) => { W.progress = p; },
};
async function runImport(shots, { title = '', start, end, useAI, batch = null, keepOpen = false }) {
  showWriting(useAI, batch);
  const guard = (e) => { e.preventDefault(); e.returnValue = ''; };
  addEventListener('beforeunload', guard);
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}
  try {
    const r = await P.writeTrip(shots, { title, useAI, start, end, ui });
    Object.assign(S.meta, r.meta);
    S.trips.push(r.trip); save();
    const notes = [r.aiNote, r.skipped ? `열 수 없는 사진 ${r.skipped}장은 뺐어요` : ''].filter(Boolean);
    if (notes.length) toast(notes.join(' · '));
    await new Promise((res) => setTimeout(res, 500));
    return r.trip;
  } catch (e) {
    toast(e.message || '정리하지 못했어요');
    AI.note = e.message || '';
    return null;
  } finally {
    removeEventListener('beforeunload', guard);
    if (!keepOpen) hideWriting();
  }
}
// 비행기가 점선 길을 그리며 날고, 구름 · 반짝이가 흘러가요 (FlightScene)
function flightScene(cv) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plane = new Path2D(IC.plane[1]);
  const draw = (ms) => {
    if (!cv.isConnected) return;
    const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const t = still ? 2 : ms / 1000;
    [[0, .22, 9, 70], [.45, .62, 6, 54], [.8, .35, 12, 44]].forEach(([k0, k1, sp, cw]) => {
      let x = (k0 * (w + 120) - t * sp) % (w + 120); if (x < 0) x += w + 120;
      const cx = x - 60, cy = k1 * h;
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath();
      c.roundRect ? c.roundRect(cx - cw / 2, cy, cw, cw * .32, cw * .16) : c.rect(cx - cw / 2, cy, cw, cw * .32);
      c.ellipse(cx - cw * .3 + cw * .21, cy - cw * .2 + cw * .21, cw * .21, cw * .21, 0, 0, 7);
      c.ellipse(cx - cw * .02 + cw * .16, cy - cw * .12 + cw * .16, cw * .16, cw * .16, 0, 0, 7);
      c.fill();
    });
    [[.12, .15], [.88, .12], [.66, .85], [.3, .8]].forEach(([qx, qy], i) => {
      const a = .35 + .65 * Math.abs(Math.sin(t * 1.6 + i * 1.3)), r = 5, x = qx * w, y = qy * h;
      c.strokeStyle = `rgba(255,211,77,${a})`; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y - r); c.lineTo(x, y + r); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke();
    });
    const f = (t % 7) / 7, at = (u) => [-30 + u * (w + 60), h * .5 + Math.sin(u * Math.PI * 2.2) * h * .22];
    const s0 = Math.max(0, f - .45);
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5; c.setLineDash([2, 9]);
    c.beginPath(); c.moveTo(...at(s0)); for (let k = 1; k <= 40; k++) c.lineTo(...at(s0 + (f - s0) * k / 40)); c.stroke(); c.setLineDash([]);
    const p = at(f), q = at(Math.min(1, f + .01));
    c.save(); c.translate(p[0], p[1] + Math.sin(t * 5) * 1.5); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2);
    c.scale(1.45, 1.45); c.translate(-12, -12); c.shadowColor = 'rgba(13,58,50,.25)'; c.shadowBlur = 3; c.shadowOffsetY = 2; c.fillStyle = '#fff'; c.fill(plane); c.restore();
    if (!still) W.raf = requestAnimationFrame(draw);
  };
  W.raf = requestAnimationFrame(draw);
}
// 사진이 가방으로 쏙 (MagicButton)
function magicLoop(ms) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = still ? 1.4 : ms / 1000;
  $$('.magic').forEach((el) => {
    const w = el.clientWidth, h = el.clientHeight, bag = [w - 48, h - 40];
    let wob = 0;
    $$('.ph', el).forEach((ph) => {
      const i = +ph.dataset.i, x = (t - i * .35) / 3.2, u = x - Math.floor(x);
      const st = [37 + i * 46, 76], mid = [st[0] + (bag[0] - st[0]) * .5, st[1] - 8];
      let pos = st, sc = 1, rot = -4, al = 0;
      if (u >= .1 && u < .55) { const p = (u - .1) / .45, e = p * p * (3 - 2 * p); pos = [st[0] + (mid[0] - st[0]) * e, st[1] + (mid[1] - st[1]) * e]; sc = 1 - .1 * e; rot = -4 + 10 * e; al = Math.min(1, (u - .1) / .08); }
      else if (u >= .55 && u < .75) { const q = (u - .55) / .2, e = q * q; pos = [mid[0] + (bag[0] - mid[0]) * e, mid[1] + (bag[1] - mid[1]) * e]; sc = .9 - .75 * e; rot = 6 + 8 * e; al = 1 - e; }
      if (u > .72 && u < .9) { const k = (u - .72) / .18; wob += Math.sin(k * Math.PI * 3) * 6 * (1 - k); }
      ph.style.transform = `translate(${pos[0] - 19}px,${pos[1] - 19}px) rotate(${rot}deg) scale(${sc})`;
      ph.style.opacity = al;
    });
    $('.bag', el).style.transform = `rotate(${wob}deg)`;
  });
  requestAnimationFrame(magicLoop);
}

// ───────── 여행 탭 (TripListView) ─────────
const TCOL = [C.clay, C.mint, C.pink, C.blue, C.yel, C.olive];
const tcolor = (t) => TCOL[(T.s(t).getMonth()) % TCOL.length];
function ticket(t) {
  const soon = t.start > todayS();
  const ph = T.sorted(t).flatMap((s) => Shots.shown(s, t)).slice(0, 4);
  const meta = [`${D.ymd(T.s(t))} ~ ${D.md(T.e(t))}`, t.country, t.photoCount > 0 ? `사진 ${t.photoCount}장` : ''].filter(Boolean).join(' · ');
  return `<button type="button" class="ticket" data-a="opentrip" data-id="${t.id}">
    <div class="tail" style="--c:${tcolor(t)}">${soon ? `<b class="dd">D-${D.days(new Date(), T.s(t))}</b>` : `<b>${T.s(t).getMonth() + 1}월</b>`}<span>${T.nights(t)}</span></div>
    <div class="body"><div class="nm">${esc(T.title(t))}</div><div class="meta">${esc(meta)}</div>
    ${t.summary ? `<div class="sum"><span class="aib">AI</span><span>${esc(t.summary)}</span></div>` : ''}
    ${ph.length ? `<div class="ph">${ph.map((id) => img(id)).join('')}</div>` : ''}</div></button>`;
}
function vTrips() {
  const past = [...S.trips].filter((t) => t.start <= todayS()).sort((a, b) => a.start < b.start ? 1 : -1);
  const years = [...new Set(past.map((t) => t.start.slice(0, 4)))];
  return `<div class="row" style="padding-top:max(14px,env(safe-area-inset-top));margin-bottom:4px"><h1 class="hand grow" style="${fz(34)};margin:0">내 여행</h1>
    <button type="button" class="paper lbtn" data-a="reco" aria-label="다녀온 곳 추천: 명소 · 식당 · 숙소">${ic('thumbs')} 추천</button></div>
    ${!past.length ? '<p class="sub mute">아직 다녀온 여행이 없어요. 홈의 AI 도우미에게 사진을 맡기면 여행을 찾아 정리해 드려요. 갈 여행은 \'계획\' 탭에 있어요.</p>' : ''}
    ${sharedBlock()}
    ${years.map((y) => `<div class="year">${y}</div><div class="tickets">${past.filter((t) => t.start.startsWith(y)).map(ticket).join('')}</div>`).join('')}`;
}

// ───────── 계획 탭 (PlanTab) ─────────
let newIdea = '';
const ICOL = [C.yel, C.mint2, C.pink, C.paper];
// 계획 탭 vPlan 은 아래 '갈 여행 계획' 묶음에 (2026-12-13 다시 짬)
const wishList = (p) => String(p.wishes || '').split('\n').map((s) => s.trim()).filter(Boolean);

// ───────── 지도 탭 (MapTab · AfterHome) ─────────
function vMap() {
  const past = tripsAsc().filter((t) => t.end < todayS());
  const countries = new Set(past.map((t) => t.country).filter(Boolean)).size;
  let html = `<h1 class="hand title-big" style="margin:0 0 14px">다녀온 곳</h1><div class="stack s14">`;
  if (!past.length) {
    html += `<p class="sub mute" style="margin:0">아직 다녀온 여행이 없어요. 홈의 AI 도우미에게 사진을 맡겨 여행을 정리하면, 다녀온 도시가 지도에 핀으로 모여요.</p><div class="mapbox" data-map="places" style="height:320px"></div>`;
  } else {
    const ag = again(past), last = past[past.length - 1];
    html += `<div class="row" style="align-items:baseline"><span class="hand" style="${fz(34)}">${past.length}번 · ${countries}개국</span><span class="sub mute">${past.length >= 3 ? '여행 좀 다니는 편이시네요' : '다녀온 여행'}</span></div>
      <div class="mapbox" data-map="places" style="height:min(62vh,520px)"></div>
      ${ag ? `<div class="card" style="padding:12px"><div class="hand" style="${fz(21)}">${esc(ag[0])}, ${ag[1].length}번 갔어요</div><div class="cap mute">${ag[1].map((t) => D.f(T.s(t), 'yyyy.M')).join(' ↔ ')}</div></div>` : ''}
      <div class="card stack s10" style="padding:12px">${label2('해마다')}${yearStrip(past)}</div>
      <button type="button" class="fullbtn" data-a="opentrip" data-id="${last.id}"><div class="grow"><div class="t">${esc(last.title)} 여행 다시 보기</div><div class="s">${D.ymd(T.s(last))} · 사진 ${last.photoCount}장</div></div>${ic('chevR')}</button>`;
  }
  return html + '</div>';
}
function again(t) {
  const g = {}; t.filter((x) => x.city).forEach((x) => (g[x.city] = g[x.city] || []).push(x));
  const best = Object.entries(g).filter(([, v]) => v.length >= 2).sort((a, b) => b[1].length - a[1].length)[0];
  return best ? [best[0], best[1].sort((a, b) => a.start < b.start ? -1 : 1)] : null;
}
function yearStrip(t) {
  const years = [...new Set(t.map((x) => T.s(x).getFullYear()))].sort().slice(-6);
  const frac = (d) => (Math.round((d - new Date(d.getFullYear(), 0, 1)) / 86400000) + 1) / 366;
  return `<div class="ystrip">${years.map((y) => `<div class="y"><span>${y}</span><div>${t.filter((x) => T.s(x).getFullYear() === y).map((x) => { const a = frac(T.s(x)), b = frac(T.e(x)); return `<i style="left:${a * 100}%;width:${Math.max(.6, (b - a) * 100)}%" title="${esc(x.title)}"></i>`; }).join('')}</div></div>`).join('')}</div>`;
}
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> 기여자';
function mountMaps(root) {
  if (!window.L) { $$('[data-map]', root).forEach((el) => { el.innerHTML = '<p class="sub mute" style="padding:20px">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>'; }); return; }
  $$('[data-map]', root).forEach((el) => {
    const m = L.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, tap: true });
    m.attributionControl.setPrefix(false);
    L.tileLayer(TILE, { maxZoom: 19, attribution: ATTR }).addTo(m);
    maps.push(m);
    const pts = [];
    if (el.dataset.map === 'places') {
      const g = {};
      for (const t of S.trips.filter((x) => x.end < todayS())) for (const s of t.spots) {
        if (s.lat == null || s.lon == null) continue;
        const k = s.city || `${s.lat.toFixed(1)},${s.lon.toFixed(1)}`;
        const v = g[k] || (g[k] = { lat: 0, lon: 0, n: 0, trips: new Set() }); v.lat += s.lat; v.lon += s.lon; v.n++; v.trips.add(t.id);
      }
      for (const [k, v] of Object.entries(g)) {
        const n = v.trips.size, sz = 18 + n * 4, ll = [v.lat / v.n, v.lon / v.n]; pts.push(ll);
        L.marker(ll, { icon: L.divIcon({ className: '', html: `<div class="pin" style="width:${sz}px;height:${sz}px">${n}</div>`, iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] }), title: k, alt: `${k} ${n}번` }).addTo(m).bindTooltip(esc(k), { direction: 'top', offset: [0, -sz / 2] });
      }
    } else if (el.dataset.map === 'day') {
      const [t] = [getTrip(el.dataset.trip)];
      const list = t ? T.day(t, +el.dataset.day).filter((s) => s.lat != null) : [];
      list.forEach((s, i) => {
        const ll = [s.lat, s.lon]; pts.push(ll);
        L.marker(ll, { icon: L.divIcon({ className: '', html: `<div class="pin n" style="width:22px;height:22px">${i + 1}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }), title: s.name }).addTo(m).bindTooltip(esc(s.name), { direction: 'top', offset: [0, -11] });
      });
      if (pts.length > 1) L.polyline(pts, { color: C.clay, weight: 3 }).addTo(m);
    }
    if (pts.length > 1) m.fitBounds(pts, { padding: [36, 36], maxZoom: 13 });
    else if (pts.length === 1) m.setView(pts[0], el.dataset.map === 'day' ? 14 : 6);
    else m.setView([35.5, 129], 4);
    setTimeout(() => m.invalidateSize(), 60);
  });
}

// ───────── AI 도우미 탭 (ChatTab) ─────────
function vChat() {
  const m = Chat.msgs;
  return `<div class="row" style="align-items:flex-start;padding-top:max(16px,env(safe-area-inset-top))"><div class="grow">${handTitle('AI 도우미', C.mint2, 34)}</div>
    <span class="hand paper" style="${fz(16)};color:${C.sea};padding:4px 10px;border-radius:10px;transform:rotate(3deg)">오늘 ${chatLeft()}번 남았어요</span></div>
  <div class="stack" style="margin-top:22px">
    <div class="note-y">${tape(C.pink, 70, 18, 'top:-9px;left:50%;margin-left:-35px;transform:rotate(-4deg)')}<span style="color:${C.clay};font-size:20px">${ic('sparkles')}</span><span class="hand" style="${fz(21)}">${esc(localLine())}</span></div>
    ${!m.length ? `<p class="cap mute" style="margin-top:10px">여행 이름 · 날짜 · 장소 이름만 보고 답해요. 사진 · 메모는 보내지 않아요.</p>`
      : `${m.map((x, i) => `<div class="nbub ${x.me ? 'me' : 'ai'}">${x.me ? '' : `<span class="av">${ic('sparkles')}</span>`}<div class="tx" style="${x.me ? '' : `transform:rotate(${i % 2 ? .5 : -.6}deg)`}">${x.me ? '' : tape(C.yel, 34, 12, 'left:-8px;top:-4px;transform:rotate(-20deg)')}${esc(x.text)}</div></div>`).join('')}
        ${Chat.busy ? `<div class="nbub ai" style="opacity:.6"><span class="av">${ic('sparkles')}</span><div class="tx">생각하고 있어요…</div></div>` : ''}`}
  </div>
  <div class="chatbar"><div class="cchips">${chips().map(([l, q], i) => `<button type="button" style="background:${FCOL[i % 3]};transform:rotate(${[-1.2, .9, -.6][i % 3]}deg)" data-a="chatq" data-v="${esc(q)}" ${Chat.busy || chatLeft() <= 0 ? 'disabled' : ''}>${esc(l)}</button>`).join('')}</div><textarea rows="1" placeholder="…AI 도우미에게 물어보기" data-in="chattext" data-enter="chatsend" aria-label="AI 도우미에게 물어보기" maxlength="300">${esc(Chat.text)}</textarea><button type="button" class="send" data-a="chatsend" aria-label="보내기" ${canSend() ? '' : 'disabled'}>${ic('send')}</button></div>`;
}
const FCOL = ['#E3F7F0', '#FFE3E7', '#FFF1B8'];
const fchips = () => `<div class="fchips">${suggest().map((q, i) => `<button type="button" style="background:${FCOL[i % 3]};transform:rotate(${[-1, .8, -.5][i % 3]}deg)" data-a="chatq" data-v="${esc(q)}" ${Chat.busy || chatLeft() <= 0 ? 'disabled' : ''}>${esc(q)}</button>`).join('')}</div>`;

// ───────── 여행 하나 (TripDetail · 다꾸 일기장) ─────────
const TD = { id: '', day: 0, map: false };
const DCOL = [C.clay, C.mint, C.pink, C.blue, C.olive];
function openTrip(id, fresh = false) {
  if (TD.id !== id) { TD.id = id; TD.day = 0; TD.map = false; }
  go('#/trip/' + encodeURIComponent(id));
  const t = getTrip(id);
  if (fresh && t && t.fromPhotos && !ls.bool('askedAfter-' + id)) { ls.set('askedAfter-' + id, '1'); setTimeout(() => afterImportSheet(t), 650); }
}
function coverId(t) {
  if (t.coverID && t.spots.some((s) => s.photoIDs.includes(t.coverID))) return t.coverID;
  for (const s of T.sorted(t)) { const l = Shots.shown(s, t); if (l.length) return l[0]; }
  return null;
}
function vTrip(t) {
  if (TD.id !== t.id) { TD.id = t.id; TD.day = 0; TD.map = false; }
  if (t.end >= todayS()) return planTrip(t);   // 갈 여행 = 계획 화면 (2026-12-13)
  const upcoming = t.end >= todayS(), n = T.dayCount(t);
  if (TD.day >= n) TD.day = 0;
  const list = T.day(t, TD.day), cv = coverId(t);
  const sameDay = t.start === t.end, sameMonth = t.start.slice(0, 7) === t.end.slice(0, 7);
  const line = [`${D.ymd(T.s(t))} ~ ${D.md(T.e(t))}`, T.nights(t), t.photoCount > 0 ? `사진 ${t.photoCount}장` : ''].filter(Boolean).join(' · ');
  return `<div class="navbar"><button type="button" class="round" data-a="back" aria-label="뒤로">${ic('chevL')}</button><div class="ttl">${esc(T.title(t))}</div><button type="button" class="round" data-a="tripmenu" data-id="${t.id}" aria-label="여행 메뉴">${ic('dots')}</button></div>
  <div class="stack">
    ${upcoming ? boardingPass(t, false) : `<div class="cover ${t.coverTall ? 'tall' : ''}">
      <div class="ph" data-a="coverpick" data-id="${t.id}" role="button" aria-label="표지 사진 고르기">${cv ? img(cv, '', true).replace('<img ', `<img style="object-position:${t.coverX * 100}% ${t.coverY * 100}%" `) : ''}</div>
      <button type="button" class="plate" data-a="tripedit" data-id="${t.id}"><b>${esc(T.title(t))}</b><span>${esc(line)}</span></button>
      <button type="button" class="pick" data-a="coverpick" data-id="${t.id}">${ic('photos')} 표지 사진 고르기</button>
      <div class="dstamp" aria-hidden="true"><span class="a">TRIP</span><span class="b" style="${sameDay ? fz(20) : ''}">${D.f(T.s(t), 'M.d')}</span>${sameDay ? '' : `<span class="c">~ ${D.f(T.e(t), sameMonth ? 'd' : 'M.d')}</span>`}<span class="a">${D.f(T.s(t), 'yyyy')}</span></div></div>`}
    ${shareTag(t)}
    ${!upcoming ? matesRow(t) : ''}
    ${t.summary ? `<div class="ainote">${tape(C.mint2, 46, 18, 'right:18px;top:-9px;transform:rotate(4deg)')}<div class="k">AI 도우미 한 줄</div><div class="t">${esc(t.summary)}</div></div>` : ''}
    <div>
      <div class="daytabs ${n <= 4 ? 'wide' : ''}" role="tablist">${Array.from({ length: n }, (_, i) => `<button type="button" role="tab" aria-selected="${TD.day === i}" class="${TD.day === i ? 'on' : ''}" style="--c:${DCOL[i % 5]}" data-a="day" data-v="${i}"><b>${i + 1}일</b><span>${D.f(D.add(T.s(t), i), 'M.d E')}</span></button>`).join('')}</div>
      <div class="lined">
        ${TD.map && list.some((s) => s.lat != null) ? `<div class="mapbox" data-map="day" data-trip="${t.id}" data-day="${TD.day}" style="height:200px"></div>` : ''}
        ${!list.length ? '<p class="sub mute" style="margin:6px 0">이 날은 아직 비어 있어요.</p>' : ''}
        ${list.map((s) => journalEntry(t, s)).join('')}
        <button type="button" class="cap b row" style="gap:4px;color:${C.sea};align-self:flex-start" data-a="addspot" data-id="${t.id}">${ic('plus')} 이 날에 한 곳 더하기</button>
      </div>
    </div>
    ${T.loose(t).length ? `<div class="stack s10" style="padding-top:4px">${label2('날짜 없는 곳 (알아본 곳 · 가고 싶은 곳)')}${T.loose(t).map((s) => spotRow(t, s)).join('')}</div>` : ''}
    ${T.outside(t).length ? `<div class="stack s10" style="padding-top:4px">${label2('여행 날짜 밖 일정 (눌러서 날짜를 고쳐요)')}${T.outside(t).map((s) => spotRow(t, s)).join('')}</div>` : ''}
  </div>`;
}
function journalEntry(t, s) {
  const u = s.photoIDs.length ? Shots.shown(s, t) : [];
  const kl = [KINDS[s.kind], s.kind === 'flight' && s.code ? s.code : '', u.length ? `사진 ${u.length}장` : ''].filter(Boolean).join(' · ');
  return `<div class="entry" data-a="editspot" data-id="${s.id}" role="button" tabindex="0" aria-label="${esc(s.name)} 고치기">
    <span class="tm">${s.start ? D.hm(D.parse(s.start)) : ''}</span>
    <div class="bd"><div class="nm"><b>${esc(s.name)}</b><span>${esc(kl)}</span>
      ${s.kind !== 'flight' && s.kind !== 'move' ? `<button type="button" class="heart ${s.again ? 'on' : ''}" data-a="heart" data-id="${s.id}" aria-label="${s.again ? '즐겨보기 빼기' : '즐겨보기: 추천에 먼저 떠요'}">${ic(s.again ? 'heartF' : 'heart')}</button>` : ''}</div>
      ${u.length ? `<button type="button" class="pics" data-a="spotphotos" data-id="${s.id}" aria-label="사진 ${u.length}장 보기">${u.slice(0, 4).map((id) => img(id)).join('')}${u.length > 4 ? `<em>+${u.length - 4}</em>` : ''}</button>` : ''}
      ${s.note ? `<div class="memo">${esc(s.note)}</div>` : ''}</div></div>`;
}
function spotRow(t, s) {
  const u = s.photoIDs.length ? Shots.shown(s, t) : [];
  return `<button type="button" class="spotrow" data-a="editspot" data-id="${s.id}"><span class="tm">${s.start ? D.hm(D.parse(s.start)) : '-'}</span><span class="ki" style="color:${s.kind === 'food' || s.kind === 'cafe' ? C.clay : C.sea}">${ic(KIND_IC[s.kind])}</span>
    <div class="grow"><b>${esc(s.name)}</b><div class="k">${[KINDS[s.kind], s.status === 'visited' ? '' : STATUS[s.status], u.length ? `사진 ${u.length}장` : ''].filter(Boolean).join(' · ')}</div>${s.note ? `<div class="sub">${esc(s.note)}</div>` : ''}</div></button>`;
}
const MATES = ['혼자', '가족', '친구', '연인', '회사'];
function matesRow(t) {
  const list = MATES.concat(MATES.includes(t.mates) || !t.mates ? [] : [t.mates]);
  return `<div class="stack s10">${label2('함께 간 사람', C.pink)}<div class="mates">${list.map((p) => `<button type="button" class="${t.mates === p ? 'on' : ''}" data-a="mate" data-id="${t.id}" data-v="${esc(p)}">${esc(p)}</button>`).join('')}<button type="button" class="dash" data-a="matetype" data-id="${t.id}">${ic('pencil')} 직접 쓰기</button></div></div>`;
}

// ═════════════════════ 창들 ═════════════════════
// 한 곳 고치기 (SpotEdit)
function spotSheet(spotId) {
  const [t0] = findSpot(spotId);
  const o = openSheet({
    title: '일정 고치기', tape: C.yel, showTitle: false,
    left: null, right: { t: '다 했어요', strong: true, fn: () => o.close() },
    model: () => findSpot(spotId)[1],
    render: () => {
      const [t, s] = findSpot(spotId); if (!s) return '';
      const a = D.str(T.s(t)), bEnd = D.str(D.add(T.s(t), T.dayCount(t) - 1));
      const shown = Shots.shown(s, t).length;
      return `<div class="stack">${handTitle('일정 고치기', C.yel, 32)}
        ${pbox('이름', C.yel, `<input class="field" data-k="name" value="${esc(s.name)}" placeholder="이름" maxlength="60">`)}
        ${pbox('종류', C.sea35, `<div class="kinds">${Object.keys(KINDS).map((k) => `<button type="button" class="${s.kind === k ? 'on' : ''}" data-a="spotkind" data-id="${s.id}" data-v="${k}">${ic(KIND_IC[k])}<span>${KINDS[k]}</span></button>`).join('')}</div>`)}
        ${pbox('단계', C.pink, choice(Object.entries(STATUS).map(([v, n]) => [n, v]), s.status, 'spotstatus', 'sm'))}
        ${s.kind === 'flight' ? pbox('항공편', C.sea35, `<input class="field sans" data-k="code" value="${esc(s.code)}" placeholder="편명 (KE723)" style="text-transform:uppercase"><div class="row"><input class="field sans" data-k="from" value="${esc(s.from)}" placeholder="출발 ICN" style="text-transform:uppercase"><input class="field sans" data-k="to" value="${esc(s.to)}" placeholder="도착 KIX" style="text-transform:uppercase"></div>`) : ''}
        ${pbox('날짜 · 시각', C.yel, `<label class="toggle"><input type="checkbox" data-a="spottime" data-id="${s.id}" ${s.start ? 'checked' : ''}><span class="hand" style="${fz(20)}">날짜 · 시각 있음</span></label>
          ${s.start ? `<div class="dtrow"><label class="hand" for="st">시작</label><input id="st" type="datetime-local" data-k="start" value="${s.start}" min="${a}T00:00" max="${bEnd}T23:59"></div><div class="dtrow"><label class="hand" for="en">끝</label><input id="en" type="datetime-local" data-k="end" value="${s.end || s.start}" min="${a}T00:00" max="${bEnd}T23:59"></div>` : ''}`, '여행 기간 안에서만 골라요.')}
        ${t.end >= todayS() ? pbox('메모', C.pink, `<textarea class="field sans" rows="3" data-k="note" placeholder="예약 번호 · 영업시간 · 꼭 먹을 것" maxlength="300">${esc(s.note)}</textarea>`) + (s.kind !== 'flight' ? `<button type="button" class="pl-mustbtn ${s.must ? 'on' : ''}" data-a="spotmust" data-id="${s.id}">${ic(s.must ? 'heartF' : 'heart')}<span>${s.must ? '꼭 갈 곳이에요' : '꼭 갈 곳으로 하트'}</span></button>` : '')
          : pbox('한 줄 느낌', C.pink, `<textarea class="field" rows="2" data-k="note" placeholder="쓰고 싶을 때만" maxlength="300">${esc(s.note)}</textarea>`)}
        ${shown ? pbtn(`사진 보기 · 빼기 (${shown}장)`, 'photos', C.sea, 'spotphotos', `data-id="${s.id}"`) : ''}
        ${pbtn('사진 더하기', 'plus', C.mint, 'spotaddphotos', `data-id="${s.id}"`)}
        <button type="button" class="hand" style="${fz(20)};color:${C.clay};width:100%;height:44px" data-a="spotdel" data-id="${s.id}">이 일정 지우기</button>
        <p class="cap mute" style="text-align:center;margin:0">원본 사진 파일은 지워지지 않아요.</p></div>`;
    },
    onInput: (k) => { if (k === 'start') { const s = findSpot(spotId)[1]; if (s && (!s.end || s.end < s.start)) { s.end = s.start; save(); o.redraw(); } } },
    onClose: () => {},
  });
  void t0;
}
// 사진 모아 보기 (SpotPhotos)
function photosSheet(spotId) {
  const st = { show: 'all', picking: false, picked: new Set() };
  const gs = () => { const [t, s] = findSpot(spotId); if (!s) return []; if (st.show === 'hidden') return Shots.groups(s, t, true); const all = Shots.groups(s, t); if (st.show === 'fav') { const f = new Set(s.favIDs); return all.filter((g) => f.has(g[0])); } return all; };
  const o = openSheet({
    title: () => `${findSpot(spotId)[1]?.name || ''} 사진`, tape: C.mint2, big: true,
    left: () => ({ t: st.picking ? '그만 고르기' : '고르기', fn: () => { st.picking = !st.picking; st.picked.clear(); o.redraw(); } }),
    right: { t: '다 했어요', strong: true, fn: () => o.close() },
    flush: true, foot: () => st.picking && st.picked.size ? `<button type="button" class="pbtn" style="--c:${C.coral}" data-a="ph-drop">${ic('trash')}<span>고른 사진 ${st.picked.size}장 이 일정에서 빼기</span></button>` : '',
    render: () => {
      const [t, s] = findSpot(spotId); if (!s) return '';
      const g = gs(), memo = s.photoMemo || {}, fav = new Set(s.favIDs), nH = Shots.groups(s, t, true).length;
      return `<div style="padding:6px 14px 0" class="stack s10">${choice([['모두', 'all'], [`★ ${s.favIDs.length}`, 'fav'], [`숨김 ${nH}`, 'hidden']], st.show, 'ph-show')}
        <label class="toggle"><input type="checkbox" data-a="ph-one" ${t.oneSimilar && !t.keepSimilar ? 'checked' : ''}><span><span class="hand" style="${fz(20)};display:block">비슷한 사진 한 장만 보기</span><span class="cap mute">같은 자리에서 잇달아 찍은 사진을 한 장으로 묶어요 (이 여행 전체)</span></span></label>
        <p class="foot mute" style="margin:0">${st.picking ? '이 일정에서 뺄 사진을 눌러 골라요. 원본 파일은 그대로예요.' : st.show === 'hidden' ? '숨긴 사진은 일기에 안 보여요. 눈 단추를 누르면 다시 보여요.' : '작은 사진 아래 눈 단추로 바로 숨겨요. 사진을 누르면 크게 넘겨 보며 ★ 즐겨찾기 · 숨기기 · 메모를 해요.'}</p></div>
        ${!g.length ? `<p class="sub mute" style="text-align:center;padding-top:40px">${st.show === 'fav' ? '아직 ★ 즐겨찾기한 사진이 없어요.' : st.show === 'hidden' ? '숨긴 사진이 없어요.' : '사진이 없어요.'}</p>` : ''}
        <div class="pgrid" style="padding:8px 3px 30px">${g.map((x, n) => { const id = x[0], on = st.picked.has(id); return `<div class="pcell ${on ? 'on' : ''}" data-a="ph-cell" data-v="${n}" role="button" tabindex="0" aria-label="${st.picking ? (on ? '고른 사진' : '사진') : '사진 크게 보기'}">${img(id)}
          ${fav.has(id) ? `<span class="fav">${ic('starF')}</span>` : ''}${st.picking ? '<span class="chk"></span>' : ''}
          <span class="tags">${x.length > 1 ? `<span>비슷한 ${x.length}장</span>` : ''}${memo[id] ? `<i>${ic('bubbleText')}</i>` : ''}</span>
          ${st.picking ? '' : `<button type="button" class="eye" data-a="ph-eye" data-v="${n}" aria-label="${st.show === 'hidden' ? '다시 보이기' : '숨기기'}">${ic(st.show === 'hidden' ? 'eye' : 'eyeOff')}</button>`}</div>`; }).join('')}</div>`;
    },
  });
  o.st = st; o.gs = gs; o.spotId = spotId;
  return o;
}
// 사진 크게 넘겨 보기 (PhotoViewer): ★ · 숨기기 · 표지로 · 한 줄 메모
function viewer(spotId, ids, page) {
  const el = document.createElement('div');
  el.className = 'viewer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '사진 크게 보기');
  document.body.appendChild(el);
  let p = page;
  const cur = () => ids[p];
  const saveMemo = () => {
    const [, s] = findSpot(spotId); const ta = $('textarea', el); if (!s || !ta) return;
    const v = ta.value.trim().slice(0, 200), m = { ...(s.photoMemo || {}) };
    if (v) m[cur()] = v; else delete m[cur()];
    s.photoMemo = m; save();
  };
  const draw = () => {
    const [t, s] = findSpot(spotId); if (!s) return close();
    const id = cur(), isFav = s.favIDs.includes(id), isH = s.hiddenIDs.includes(id), isC = t.coverID === id;
    el.innerHTML = `<div class="vtop"><b class="sub grow">${p + 1} / ${ids.length}</b><button type="button" class="xbtn" data-v="x" aria-label="닫기">${ic('x')}</button></div>
      <div class="vimg">${img(id, '', true)}${p > 0 ? `<button type="button" class="nav l" data-v="prev" aria-label="앞 사진">${ic('chevL')}</button>` : ''}${p < ids.length - 1 ? `<button type="button" class="nav r" data-v="next" aria-label="다음 사진">${ic('chevR')}</button>` : ''}</div>
      <div class="vbot">${isH ? '<div class="cap b" style="text-align:center;opacity:.85">숨긴 사진이에요. 일기에 보이지 않아요.</div>' : ''}
        <textarea rows="1" placeholder="이 사진에 한 줄 메모" maxlength="200" aria-label="사진 메모">${esc((s.photoMemo || {})[id] || '')}</textarea>
        <div class="vbtns"><button type="button" data-v="fav" style="color:${isFav ? C.yel : '#fff'}">${ic(isFav ? 'starF' : 'star')}<span>${isFav ? '즐겨찾기 ✓' : '즐겨찾기'}</span></button>
        <button type="button" data-v="hide">${ic(isH ? 'eye' : 'eyeOff')}<span>${isH ? '다시 보이기' : '숨기기'}</span></button>
        <button type="button" data-v="cover" style="color:${isC ? C.mint2 : '#fff'}">${ic('photo')}<span>${isC ? '표지 ✓' : '표지로'}</span></button></div></div>`;
    hydrate(el);
    $('textarea', el).addEventListener('change', saveMemo);
  };
  const move = (d) => { const n = p + d; if (n < 0 || n >= ids.length) return; saveMemo(); p = n; draw(); };
  const close = () => { saveMemo(); el.remove(); removeEventListener('keydown', key); const o = topSheet(); if (o) o.redraw(); render(); };
  const key = (e) => { if (e.target.tagName === 'TEXTAREA') { if (e.key === 'Escape') e.target.blur(); return; } if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'ArrowRight') move(1); else if (e.key === 'Escape') close(); };
  addEventListener('keydown', key);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    const [t, s] = findSpot(spotId), id = cur(), v = b.dataset.v;
    if (v === 'x') return close();
    if (v === 'prev') return move(-1);
    if (v === 'next') return move(1);
    if (v === 'fav') { s.favIDs = s.favIDs.includes(id) ? s.favIDs.filter((x) => x !== id) : [...s.favIDs, id]; }
    if (v === 'hide') { const hiding = !s.hiddenIDs.includes(id); s.hiddenIDs = hiding ? [...s.hiddenIDs, id] : s.hiddenIDs.filter((x) => x !== id); save(); if (hiding && p < ids.length - 1) { saveMemo(); p++; } }
    if (v === 'cover') t.coverID = t.coverID === id ? '' : id;
    save(); draw();
  });
  let sx = null;
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('.vimg')) sx = e.clientX; });
  el.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1); });
  draw();
  $('.xbtn', el)?.focus();
}
// 사진 더하기 (웹에서만): 고른 사진을 이 일정에 붙여요
function addPhotosTo(spotId) {
  pickFiles(async (files) => {
    toast(`사진 ${files.length}장을 담는 중이에요`);
    const shots = await P.scanFiles(files);
    const [t, s] = findSpot(spotId); if (!s) return;
    let n = 0;
    for (const sh of shots) { const id = await P.storePhoto(sh); if (id) { S.meta[id] = [sh.at, sh.lat, sh.lon]; s.photoIDs.push(id); n++; } }
    t.photoCount = new Set(t.spots.flatMap((x) => x.photoIDs)).size;
    save(); toast(n ? `사진 ${n}장을 더했어요` : '이 브라우저에서 열 수 없는 사진이에요');
    const o = topSheet(); if (o) o.redraw(); render();
  });
}
// 이 기기에 담은 사진 중 어디에도 쓰지 않는 것 치우기
async function gcPhotos() {
  const used = new Set(S.trips.flatMap((t) => t.spots.flatMap((s) => s.photoIDs)));
  Object.keys(S.meta).forEach((id) => { if (!used.has(id)) delete S.meta[id]; });
  save();
  try { const all = await P.allPhotoIds(); const gone = all.filter((id) => !used.has(id)); if (gone.length) await P.delPhotos(gone); } catch {}
}
// 여행 이름 · 도시 · 날짜 고치기 (TripEdit)
function tripEditSheet(id) {
  const t0 = getTrip(id); if (!t0) return;
  const f = { title: t0.title, city: t0.city, a: t0.start, b: t0.end };
  const o = openSheet({
    title: '여행 고치기', tape: C.yel, showTitle: false,
    left: { t: '취소', fn: () => o.close() }, right: { t: '저장', strong: true, fn: () => saveT() },
    model: f,
    render: () => `<div class="stack">${handTitle('여행 고치기', C.yel, 32)}
      ${pbox('여행 이름', C.yel, `<input class="field" data-k="title" value="${esc(f.title)}" placeholder="예: 후쿠오카 겨울 여행" maxlength="40">`)}
      ${pbox('도시 · 나라', C.sea35, `<input class="field" data-k="city" value="${esc(f.city)}" placeholder="예: 후쿠오카" maxlength="40">`)}
      ${pbox('날짜', C.pink, `<div class="row">${dateTile('가는 날', f.a, 'te-a')}<span class="mute">${ic('arrowR')}</span>${dateTile('오는 날', f.b, 'te-b', f.a)}</div>`, "날짜를 줄이면 그 밖의 일정은 '여행 날짜 밖 일정'으로 모여요. 지우지 않아요.")}
      ${pbtn('저장하기', 'check', C.clay, 'te-save')}</div>`,
  });
  o.f = f;
  const saveT = () => { const t = getTrip(id); t.title = f.title.trim(); t.city = f.city.trim(); t.start = f.a; t.end = f.b < f.a ? f.a : f.b; save(); o.close(); };
  o.saveT = saveT;
}
// 표지 사진 고르기 · 맞추기 (CoverPicker · CoverAdjust)
function coverSheet(id) {
  const st = { adjust: false };
  const o = openSheet({
    title: () => st.adjust ? '표지 맞추기' : '표지 사진 고르기', tape: C.yel, big: true,
    left: () => st.adjust ? { t: '‹ 사진', fn: () => { st.adjust = false; o.redraw(); } } : (getTrip(id)?.coverID ? { t: '처음대로', fn: () => { getTrip(id).coverID = ''; save(); o.close(); } } : null),
    right: { t: '닫기', fn: () => o.close() },
    render: () => {
      const t = getTrip(id); if (!t) return '';
      if (st.adjust && t.coverID) return `<div class="stack" style="max-width:560px;margin:0 auto">${pbox('표지 모양', C.yel, choice([['세로', 'tall'], ['가로', 'wide']], t.coverTall ? 'tall' : 'wide', 'cv-shape'))}
        ${pbox('보일 자리', C.pink, `<div class="focusbox" data-focus="${t.id}" style="aspect-ratio:${t.coverTall ? '.8' : '1.9'};${t.coverTall ? 'max-width:280px' : 'width:100%'}">${img(t.coverID, '', true)}</div>`, '사진을 끌어서 얼굴이 잘 보이게 옮겨요.')}
        ${pbtn('이대로 할게요', 'check', C.sea, 'cv-done')}</div>`;
      const ids = T.sorted(t).flatMap((s) => Shots.shown(s, t));
      return `${t.coverID ? `<div style="padding:4px 0 12px">${pbtn('지금 표지 모양 · 자리 맞추기', 'crop', C.sea, 'cv-adjust')}</div>` : ''}
        ${ids.length ? `<div class="pgrid" style="grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:4px">${ids.map((x) => `<div class="pcell" data-a="cv-pick" data-v="${x}" role="button" tabindex="0" aria-label="이 사진을 표지로">${img(x)}${t.coverID === x ? `<span class="chk" style="background:${C.sea};border-color:${C.sea};display:grid;place-items:center;color:#fff;font-size:12px">${ic('check')}</span>` : ''}</div>`).join('')}</div>` : '<p class="sub mute" style="text-align:center;padding-top:40px">이 여행에 사진이 없어요</p>'}`;
    },
    mount: (root) => focusDrag(root, id),
  });
  o.st = st; o.tid = id;
}
function focusDrag(root, id) {
  const box = $('[data-focus]', root); if (!box) return;
  const im = $('img', box);
  const place = () => {
    const t = getTrip(id); if (!im.naturalWidth) return;
    const bw = box.clientWidth, bh = box.clientHeight, s = Math.max(bw / im.naturalWidth, bh / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    im.style.width = w + 'px'; im.style.height = h + 'px';
    im.style.left = -(w - bw) * t.coverX + 'px'; im.style.top = -(h - bh) * t.coverY + 'px';
    return [w - bw, h - bh];
  };
  im.addEventListener('load', place);
  if (im.complete) place();
  let start = null;
  box.addEventListener('pointerdown', (e) => { const t = getTrip(id); start = [e.clientX, e.clientY, t.coverX, t.coverY, place()]; box.setPointerCapture(e.pointerId); box.style.cursor = 'grabbing'; });
  box.addEventListener('pointermove', (e) => {
    if (!start || !start[4]) return;
    const t = getTrip(id), [ox, oy] = start[4];
    t.coverX = ox > 1 ? Math.min(1, Math.max(0, start[2] - (e.clientX - start[0]) / ox)) : .5;
    t.coverY = oy > 1 ? Math.min(1, Math.max(0, start[3] - (e.clientY - start[1]) / oy)) : .5;
    place();
  });
  box.addEventListener('pointerup', () => { start = null; box.style.cursor = ''; save(); });
}
// 막연한 계획 고치기 + 날짜 정해서 여행으로 (PlanEdit)
function planSheet(id) {
  const st = { dating: false, a: D.str(D.add(D.today(), 30)), b: D.str(D.add(D.today(), 33)) };
  const o = openSheet({
    title: '가고 싶은 곳', tape: C.sea35, showTitle: false,
    left: { t: '지우기', fn: async () => { const p = S.plans.find((x) => x.id === id); if (await ask({ q: `'${p.title}' 계획을 지울까요?`, ok: '지우기', danger: true })) { S.plans = S.plans.filter((x) => x.id !== id); save(); o.close(); } } },
    right: { t: '다 했어요', strong: true, fn: () => o.close() },
    model: () => S.plans.find((x) => x.id === id),
    render: () => {
      const p = S.plans.find((x) => x.id === id); if (!p) return '';
      return `<div class="stack">${handTitle('가고 싶은 곳', C.sea35, 32)}
        ${pbox('어디', C.yel, `<input class="field" data-k="title" value="${esc(p.title)}" placeholder="예: 아이슬란드 오로라" maxlength="60">`)}
        ${pbox('언제쯤', C.sea35, `<input class="field" data-k="when" value="${esc(p.when)}" placeholder="예: 내년 겨울 · 아이 방학 때" maxlength="40">`)}
        ${pbox('하고 싶은 것', C.pink, `<textarea class="field" rows="4" data-k="wishes" placeholder="예: 블루라군 온천&#10;오로라 투어&#10;렌터카로 링로드">${esc(p.wishes)}</textarea>`, "한 줄에 하나씩. 여행으로 바꾸면 '가고 싶은 곳'으로 들어가요.")}
        ${pbox('메모', C.yel, `<textarea class="field sans" rows="3" data-k="note" placeholder="예산 · 같이 갈 사람 · 알아본 것">${esc(p.note)}</textarea>`)}
        ${pbox('날짜가 정해졌나요?', C.clay30, st.dating ? `<div class="row">${dateTile('가는 날', st.a, 'pe-a', todayS())}<span class="mute">${ic('arrowR')}</span>${dateTile('오는 날', st.b, 'pe-b', st.a)}</div>${pbtn('이 날짜로 여행 만들기', 'plane', C.sea, 'pe-make')}` : pbtn('날짜 정해서 여행으로 만들기', 'calendar', C.sea, 'pe-date'), '여행이 되면 홈에 탑승권과 D-day 가 떠요.')}</div>`;
    },
  });
  o.st = st; o.pid = id;
}
// 다녀온 곳 추천 (RecoView)
function recoSheet() {
  const st = { k: 'sight' };
  const rows = () => {
    const td = todayS();
    const all = S.trips.filter((t) => t.start <= td).sort((a, b) => a.start < b.start ? 1 : -1).flatMap((t) => t.spots.map((s) => [t, s])).filter(([, s]) => {
      if (!s.name || s.name === '메모') return false;
      if (st.k === 'sight') return s.kind === 'sight' || s.kind === 'shop' || (s.kind === 'etc' && s.photoIDs.length);
      if (st.k === 'food') return s.kind === 'food' || s.kind === 'cafe';
      return s.kind === 'stay';
    });
    const times = {}; all.forEach(([, s]) => times[s.name] = (times[s.name] || 0) + 1);
    const seen = new Set();
    return all.map(([t, s]) => ({ t, s, n: times[s.name], sc: (s.again ? 10 : 0) + s.stars * 3 + Math.min(Shots.shown(s, t).length, 30) / 5 + (times[s.name] - 1) * 4 }))
      .sort((a, b) => b.sc - a.sc).filter((x) => !seen.has(x.s.name) && seen.add(x.s.name)).slice(0, 40);
  };
  const K = { sight: '명소', food: '식당', stay: '숙소' };
  const o = openSheet({
    title: '다녀온 곳 추천', tape: C.sea35, showTitle: false, right: { t: '닫기', fn: () => o.close() },
    render: () => {
      const r = rows();
      return `<div class="stack s14">${handTitle('다녀온 곳 추천', C.sea35, 32)}${choice(Object.entries(K).map(([v, n]) => ['추천 ' + n, v]), st.k, 'reco-k')}
        <p class="foot mute" style="margin:4px 0 0">다녀온 곳 중에서 ♡ 즐겨보기 · 별점 · 사진이 많은 곳 · 여러 번 간 곳 순서예요.</p>
        ${!r.length ? `<p class="sub mute" style="padding:30px 8px">아직 다녀온 ${K[st.k]}가 없어요. 홈에서 사진으로 여행을 정리하면 여기에 모여요.</p>` : ''}
        ${r.map((x, i) => { const ph = Shots.shown(x.s, x.t)[0]; return `<button type="button" class="row" style="gap:12px;width:100%;background:#fff;border-radius:12px;padding:10px;text-align:left" data-a="reco-open" data-id="${x.t.id}">
          <span class="hand" style="${fz(24)};color:${C.clay};width:26px">${i + 1}</span>
          <span style="width:58px;height:58px;border-radius:8px;overflow:hidden;background:${C.sand};display:grid;place-items:center;color:${C.mute};flex:none">${ph ? img(ph, '', false).replace('<img ', '<img style="width:58px;height:58px;object-fit:cover" ') : ic(KIND_IC[x.s.kind])}</span>
          <span class="grow"><span class="row" style="gap:5px"><b class="sub bb ell">${esc(x.s.name)}</b>${x.s.again ? `<span style="color:${C.pink}">${ic('heartF')}</span>` : ''}</span>
          <span class="cap mute ell" style="display:block">${esc([x.s.city || x.t.city, x.t.title, D.f(T.s(x.t), 'yyyy.M')].filter(Boolean).join(' · '))}</span>${x.n > 1 ? `<span class="cap2 b" style="color:${C.sea}">${x.n}번 갔어요</span>` : ''}</span>
          <span style="color:${C.rule}">${ic('chevR')}</span></button>`; }).join('')}</div>`;
    },
  });
  o.st = st;
}
// ＋ 여행 넣기 (AddSheet): 다녀온 여행(사진으로) · 갈 여행
function addSheet() {
  const st = { past: true, a: D.str(D.add(D.today(), -7)), b: D.str(D.add(D.today(), -3)), title: '', code: '', from: '', to: '', err: '' };
  const o = openSheet({
    title: '여행 넣기', tape: C.pink, showTitle: false, model: st,
    render: () => `<div class="stack">${handTitle('여행 넣기', C.pink, 32)}
      ${choice([['다녀온 여행', '1'], ['갈 여행', '0']], st.past ? '1' : '0', 'add-past')}
      ${pbox(st.past ? '며칠부터 며칠까지 다녀왔나요' : '언제 가나요', C.yel, `<div class="row">${dateTile('가는 날', st.a, 'add-a', '', st.past ? todayS() : '')}<span class="mute">${ic('arrowR')}</span>${dateTile('오는 날', st.b, 'add-b', st.a, '')}</div>
        <input class="field" data-k="title" value="${esc(st.title)}" placeholder="${st.past ? '여행 이름 (비우면 사진 보고 정해요)' : '여행 이름 (오사카)'}" maxlength="40">`)}
      ${st.past ? pbox('사진으로 정리', C.sea35, '<p class="sub" style="margin:0">그 날짜에 찍은 사진을 고르면 시각 · 위치로 머문 곳을 묶고, 장소 이름과 숙소를 찾아 날짜별 일정을 만들어요. 사진 원본은 내 기기에 그대로, 작게 줄인 사본만 이 브라우저에 담아요.</p>' + (st.err ? `<p class="foot b" style="color:${C.clay};margin:0">${esc(st.err)}</p>` : '') + pbtn('사진 고르고 정리하기', 'photos', C.clay, 'add-go'))
        : pbox('항공편 (모르면 비워요)', C.sea35, `<input class="field sans" data-k="code" value="${esc(st.code)}" placeholder="편명 KE723" style="text-transform:uppercase"><div class="row"><input class="field sans" data-k="from" value="${esc(st.from)}" placeholder="출발 ICN" style="text-transform:uppercase"><input class="field sans" data-k="to" value="${esc(st.to)}" placeholder="도착 KIX" style="text-transform:uppercase"></div>`) + pbtn('만들기', 'check', C.sea, 'add-go')}</div>`,
  });
  o.st = st;
}
// 사진으로 막 정리한 뒤 한 번 묻기 (AfterImportAsk)
function afterImportSheet(t0) {
  const o = openSheet({
    title: '일정을 정리했어요', tape: C.yel, showTitle: false, right: { t: '닫기', fn: () => o.close() },
    render: () => {
      const t = getTrip(t0.id); if (!t) return '';
      const n = t.spots.reduce((a, s) => a + s.photoIDs.length, 0), similar = t.spots.reduce((a, s) => a + s.photoIDs.length - groups(s.photoIDs, false).length, 0);
      return `<div class="stack">${handTitle('일정을 정리했어요', C.yel, 30)}<p class="sub mute" style="margin:6px 0 0">${t.spots.length}곳 · 사진 ${n}장으로 ${T.dayCount(t)}일 일기를 썼어요.</p>
        ${similar > 0 ? pbox('비슷한 사진은 한 장으로 요약할까요?', C.pink, `<p class="foot mute" style="margin:0">몇 초 사이에 거의 같게 찍은 사진이 ${similar}장 있어요. 요약해도 사진은 그대로 남아요.</p>${choice([['한 장으로 요약', '0'], ['다 보기', '1']], t.keepSimilar ? '1' : '0', 'aft-sim')}`) : ''}
        ${pbox('빼고 싶거나 더할 일정이 있나요?', C.sea35, `<div class="row foot mute" style="gap:8px">${ic('trash')} 빼기: 일정을 눌러 [이 일정 지우기]</div><div class="row foot mute" style="gap:8px">${ic('photos')} 사진만 빼기: 사진 줄을 누르고 [고르기]</div>
          <button type="button" class="lbtn" style="background:${C.sand};color:${C.sea};align-self:flex-start" data-a="aft-add">${ic('plus')} 일정 한 곳 더하기</button>`)}
        ${pbtn('다 됐어요', '', C.coral, 'aft-done')}</div>`;
    },
  });
  o.tid = t0.id;
}
// AI 보내기 동의 (AIConsentSheet)
function consentSheet(use, agree, decline) {
  const photos = use === 'photos';
  const sends = photos ? ['머문 곳마다 작게 줄인 대표 사진 한 장 (최대 36장)', '그곳의 도시 · 나라 이름과 OpenStreetMap 이 찾은 근처 장소 이름', '며칠째 · 몇 시부터 몇 시까지 머물렀는지']
    : ['적은 질문과 이어진 대화', '여행 요약: 여행 이름 · 날짜 · 도시 · 나라 · 장소 이름 · 종류 · 시각 · 상태'];
  const promises = (photos ? [['device', '사진 원본 파일은 내 기기에 그대로 있어요'], ['tray', '보낸 사진과 내용은 일정을 쓰는 데만 쓰고 서버에 저장하지 않아요']]
    : [['photo', '사진 · 메모는 보내지 않아요'], ['tray', '보낸 내용은 답을 쓰는 데만 쓰고 서버에 저장하지 않아요'], ['lock', '질문에 이름 · 연락처 같은 개인정보는 적지 말아 주세요']])
    .concat([['num', '하루 쓸 수 있는 횟수를 세려고, 이 브라우저에서 만든 무작위 번호만 함께 보내요']]);
  let decided = false;
  const o = openSheet({
    title: '동의', tape: C.pink, showTitle: false, left: null, right: null, locked: true,
    render: () => `<div class="stack" style="max-width:560px;margin:0 auto">${handTitle(photos ? '사진을 보내도 될까요?' : '질문을 보내도 될까요?', C.pink, 30)}
      <p class="sub" style="margin:8px 0 0">${photos ? 'AI 도우미가 사진을 보고 여행 일정을 대신 써 줘요. 그러려면 아래 내용을 보내야 해요.' : 'AI 도우미가 내 여행을 보고 질문에 답해 줘요. 그러려면 아래 내용을 보내야 해요.'}</p>
      ${pbox('보내는 것', C.yel, sends.map((s, n) => `<div class="row" style="align-items:flex-start;gap:10px"><span class="numdot">${n + 1}</span><span class="sub" style="padding-top:3px">${esc(s)}</span></div>`).join(''))}
      ${pbox('가는 길', C.sea35, `<div class="row" style="gap:4px"><div class="waystop" style="background:${C.paper}">${ic('device')}내 브라우저</div><span style="color:${C.clay}">${ic('chevR')}</span><div class="waystop" style="background:rgba(143,232,208,.35)">${ic('server')}여행한편 서버\n(Cloudflare)</div><span style="color:${C.clay}">${ic('chevR')}</span><div class="waystop" style="background:#FFE9A8">${ic('sparkles')}Anthropic\n(미국)</div></div>`, "AI 도우미는 Anthropic 회사의 AI 'Claude'가 맡아요.")}
      ${pbox('약속해요', C.pink, promises.map(([i, t]) => `<div class="row" style="align-items:flex-start;gap:12px"><span class="icon-tile">${ic(i)}</span><span class="sub">${esc(t)}</span></div>`).join('') + `<a class="foot bb" style="color:${C.sea};text-decoration:none" href="../privacy.html" target="_blank" rel="noopener">개인정보 처리방침 보기 ›</a>`)}
      ${pbtn('동의하고 쓰기', 'check', C.sea, 'cs-yes')}<button type="button" class="ghost" data-a="cs-no">안 쓸래요</button>
      <p class="cap mute" style="text-align:center;margin:4px 0 0">${photos ? '안 써도 사진 정리는 돼요. AI 없이 OpenStreetMap 으로 장소 이름을 찾아요.' : '동의하지 않아도 다른 기능은 모두 쓸 수 있어요.'}<br>동의는 설정 › AI 도우미에서 언제든 끌 수 있어요.</p></div>`,
  });
  o.yes = () => { decided = true; ls.set(photos ? 'aiConsent.photos' : 'aiConsent.chat', '1'); o.close(); setTimeout(agree, 300); };
  o.no = () => { decided = true; o.close(); setTimeout(decline, 300); };
  void decided;
}
// 내 홈 꾸미기 · 설정 (DecoSettings)
function decoSheet(tab = 0) {
  const st = { tab };
  const o = openSheet({
    title: '꾸미기 · 설정', tape: false, showTitle: false,
    left: () => st.tab === 0 ? { t: '처음 모양으로', fn: () => { ['hd.title', 'hd.paper', 'hd.tape', 'hd.sticker', 'hd.stamp', 'hd.ink'].forEach(ls.del); o.redraw(); render(); } } : null,
    right: { t: '다 됐어요', strong: true, fn: () => o.close() },
    model: { set title(v) { ls.set('hd.title', v); render(); }, set daily(v) { ls.set('wg.daily', v); }, set todo(v) { ls.set('wg.todo', v); } },
    render: () => {
      const tabs = `<div class="ptabs" style="--c:${st.tab === 0 ? C.clay : C.sea}">${['내 홈 꾸미기', '설정'].map((n, i) => `<button type="button" class="${st.tab === i ? 'on' : ''}" style="${st.tab === i ? `background:${[C.clay, C.sea][i]}` : ''}" data-a="ds-tab" data-v="${i}">${n}</button>`).join('')}</div>`;
      if (st.tab === 0) {
        const d = deco();
        const picks = (t, names, key, item) => `<section class="card stack s10" style="padding:16px"><div class="hand" style="${fz(22)}">${t}</div><div class="picks">${names.map((n, i) => `<button type="button" class="${d[key] === i ? 'on' : ''}" data-a="ds-pick" data-k2="${key}" data-v="${i}"><span style="height:46px;display:grid;place-items:center">${item(i)}</span>${esc(n)}</button>`).join('')}</div></section>`;
        const no = `<span class="mute" style="font-size:22px">${ic('no')}</span>`;
        return `${tabs}<div class="stack" style="margin-top:16px">
          <div class="head" style="background:${C.bg};border:1.5px solid ${C.rule};border-radius:18px;padding:0 14px 6px;min-height:178px;padding-top:0">${headerArt(ls.get('hd.title') || Deco.defaultTitle, '사진이 여행 일기가 되는 곳', d)}</div>
          ${pbox('이름표 글', C.yel, `<input class="field" data-k="title" value="${esc(ls.get('hd.title'))}" placeholder="${Deco.defaultTitle}" maxlength="12">`)}
          ${picks('이름표 종이', Deco.papers.map((x) => x[0]), 'paper', (i) => `<span class="sw" style="background:${Deco.papers[i][1]}"></span>`)}
          ${picks('마스킹테이프', Deco.tapes.map((x) => x[0]), 'tape', (i) => Deco.tapes[i][1] ? `<span style="position:relative;display:block;width:44px;height:16px;transform:rotate(-12deg)">${tape(Deco.tapes[i][1], 44, 16, 'left:0;top:0')}</span>` : no)}
          ${picks('스티커', Deco.stickers, 'sticker', (i) => i === 4 ? no : sticker(i))}
          ${picks('도장 모양', Deco.stamps, 'stamp', (i) => i === 2 ? no : stamp(i, Deco.pick(Deco.inks, d.ink)[1], .42))}
          ${picks('도장 색', Deco.inks.map((x) => x[0]), 'ink', (i) => `<span style="width:30px;height:30px;border-radius:50%;background:${Deco.inks[i][1]};display:block"></span>`)}</div>`;
      }
      const c1 = ls.bool('aiConsent.photos'), c2 = ls.bool('aiConsent.chat');
      const crow = (n, on, k) => `<div class="crow"><span style="font-size:22px;color:${on ? C.sea : C.rule}">${ic(on ? 'check' : 'no')}</span><div class="grow"><div class="hand" style="${fz(20)}">${n}</div><div class="cap" style="color:${on ? C.sea : C.mute}">${on ? '동의했어요' : '아직 동의 안 했어요 · 쓸 때 물어봐요'}</div></div>${on ? `<button type="button" class="lbtn" style="background:rgba(240,128,90,.1);color:${C.clay};height:34px;${fz(18)}" data-a="ds-off" data-v="${k}">끄기</button>` : ''}</div>`;
      return `${tabs}<div class="stack" style="margin-top:18px">
        ${handTitle('보기', C.yel, 28)}
        ${pbox('정리한 여행 보기', C.yel, choice([['이어쓰기', 'flow'], ['꼬리표', 'tags'], ['한 줄씩', 'rows']], ls.get('doneStyle', 'flow'), 'ds-done'), "홈 AI 도우미 카드 아래 '정리한 여행'을 어떻게 보일지 골라요. 구분(국내/해외 · 연도 · 함께 간 사람)은 홈에서 바꿔요.")}
        ${pbox('AI 도우미', C.pink, crow('사진으로 일정 쓰기', c1, 'aiConsent.photos') + crow('홈 AI 도우미 대화창', c2, 'aiConsent.chat') + `<a class="foot bb" style="color:${C.sea};text-decoration:none" href="../privacy.html" target="_blank" rel="noopener">개인정보 처리방침 보기 ›</a>`, '사진 정리와 대화창은 따로 동의해요. 끄면 다음에 쓸 때 다시 물어봐요. 사진 동의를 끄면 사진 정리는 AI 없이 OpenStreetMap 으로 해요.')}
        ${settingsShareBox()}
        ${handTitle('이 브라우저에 저장', C.sea35, 28)}
        ${pbox('기록 보관', C.sea35, `<div class="row">${pbtn('내보내기', 'down', C.sea, 'ds-export')}${pbtn('불러오기', 'up', C.mint, 'ds-import')}</div><div class="cap mute storage-line">저장 공간 살펴보는 중…</div>`, '여행 · 계획 · 메모는 이 브라우저에만 저장돼요. 다른 기기로 옮기거나 브라우저 기록을 지우기 전에 내보내 두세요 (사진은 빠져요). 사파리는 오래 열지 않은 사이트의 저장을 지울 수 있어요.')}
        ${handTitle('도움말', C.yel, 28)}
        <div class="card" style="padding:4px"><button type="button" class="linkrow" data-a="guide">${ic('book')}<span class="grow">사용 설명서</span>${ic('chevR')}</button><button type="button" class="linkrow" data-a="info" data-v="privacy">${ic('lock')}<span class="grow">사진 · 개인정보 안내</span>${ic('chevR')}</button><a class="linkrow" style="text-decoration:none" href="../privacy.html" target="_blank" rel="noopener">${ic('lock')}<span class="grow">개인정보 처리방침</span>${ic('ext')}</a><a class="linkrow" style="text-decoration:none" href="https://apps.apple.com/kr/app/id6845864228" target="_blank" rel="noopener">${ic('device')}<span class="grow">아이폰 앱 받기</span>${ic('ext')}</a></div>
        <p class="hand mute" style="${fz(18)};text-align:center;margin:6px 0 0">여행한편 웹판</p></div>`;
    },
    mount: (root) => {
      const el = $('.storage-line', root);
      if (el && navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then((e) => { el.textContent = `여행 ${S.trips.length}개 · 계획 ${S.plans.length}개 · 담은 사진 ${Object.keys(S.meta).length}장 (${(e.usage / 1048576).toFixed(1)}MB 씀)`; });
      else if (el) el.textContent = `여행 ${S.trips.length}개 · 계획 ${S.plans.length}개 · 담은 사진 ${Object.keys(S.meta).length}장`;
    },
  });
  o.st = st;
}
// ☰ 안내 두 가지 (InfoSheet)
function infoSheet(kind) {
  const how = kind === 'how';
  const lines = how ? [['photos', '사진 파일을 고르면 사진마다 찍은 시각 · 위치(사진 속 정보)를 읽어요. 그림은 이 브라우저 안에서만 풀어요'], ['home2', '사진을 아주 많이 고르면 여러 달 자주 찍은 곳을 \'사는 곳\'으로 보고, 80km 넘게 떨어진 날만 여행으로 봐요'], ['plane', '찍은 날이 이어지면(2일 넘게 비지 않으면) 한 여행으로 묶어요'], ['hand', '찾은 여행을 눌러 고르고(여러 개도 돼요) [AI 도우미에게 맡기기]를 누르면 그 사진으로 일정을 써요']]
    : [['device', '사진 원본 파일은 내 기기에 그대로 있어요. 작게 줄인 사본만 이 브라우저에 담아요'], ['home2', '여행 간 날 묶기는 이 브라우저 안에서 계산해요'], ['map', '장소 · 도시 이름은 사진 위치(좌표)로 OpenStreetMap(Nominatim)에 물어봐요. 지도 그림도 OpenStreetMap 에서 받아요'], ['sparkles', "AI 도우미는 처음 쓸 때 동의를 받아요. 동의하면 사진 정리 때 머문 곳마다 작게 줄인 사진 한 장 · 근처 장소 이름 · 날짜와 시각을, 대화창에서는 질문과 여행 요약을 여행한편 서버(Cloudflare)를 거쳐 Anthropic 의 AI 'Claude'에 보내요. 일정 · 답을 쓰는 데만 쓰고 서버에 저장하지 않아요"], ['num', '하루 쓸 수 있는 횟수를 세려고 이 브라우저에서 만든 무작위 번호만 함께 보내요'], ['people', '가족 · 친구와 같이 보기를 쓸 때만 구글로 로그인해요. 계정 이메일 · 이름과, 같이 보기로 고른 여행의 일정 · 메모 · 사진(긴 쪽 1600px)만 Firebase 서버에 두고 고른 사람만 봐요. 공유 그만하기 · 계정 지우기를 하면 지워요'], ['help', '☰ › 문의하기에 쓴 글은 만든 선생님이 답하려고 문의함 서버에 남아요. AI 가 먼저 답해요. 이름 · 연락처는 적지 말아 주세요']];
  const o = openSheet({
    title: how ? '여행 찾는 방법' : '사진 · 개인정보', tape: how ? C.yel : C.pink, showTitle: false, right: { t: '닫기', fn: () => o.close() },
    render: () => `<div class="stack">${handTitle(how ? '여행 찾는 방법' : '사진 · 개인정보', how ? C.yel : C.pink, 28)}
      ${pbox(how ? '이렇게 찾아요' : '이렇게 지켜요', how ? C.sea35 : C.yel, lines.map(([i, t]) => `<div class="row" style="align-items:flex-start;gap:12px"><span class="icon-tile">${ic(i)}</span><span class="sub">${esc(t)}</span></div>`).join(''))}
      ${how ? '' : decoConsentBox()}</div>`,
  });
}
function decoConsentBox() {
  const c1 = ls.bool('aiConsent.photos'), c2 = ls.bool('aiConsent.chat');
  const crow = (n, on, k) => `<div class="crow"><span style="font-size:22px;color:${on ? C.sea : C.rule}">${ic(on ? 'check' : 'no')}</span><div class="grow"><div class="hand" style="${fz(20)}">${n}</div><div class="cap" style="color:${on ? C.sea : C.mute}">${on ? '동의했어요' : '아직 동의 안 했어요 · 쓸 때 물어봐요'}</div></div>${on ? `<button type="button" class="lbtn" style="background:rgba(240,128,90,.1);color:${C.clay};height:34px;${fz(18)}" data-a="ds-off" data-v="${k}">끄기</button>` : ''}</div>`;
  return pbox('AI 도우미', C.pink, crow('사진으로 일정 쓰기', c1, 'aiConsent.photos') + crow('홈 AI 도우미 대화창', c2, 'aiConsent.chat'), '끄면 다음에 쓸 때 다시 물어봐요.');
}
// 사용 설명서 (moontr.site/trip/guide/ 를 창 안에)
function guideSheet() {
  openSheet({ title: '사용 설명서', tape: C.yel, big: true, flush: true, left: { t: '새 창', fn: () => open('../guide/', '_blank', 'noopener') }, render: () => '<iframe class="guideframe" src="../guide/" title="여행한편 사용 설명서"></iframe>' });
}
// 문의하기 (HelpChatView, moontr-help 서버, 앱 이름 trip)
const HELP = 'https://moontr-help.bellachord.workers.dev';
function helpUID() { let u = ls.get('helpUID'); if (!/^[a-z0-9]{12,}$/.test(u)) { const c = 'abcdefghijklmnopqrstuvwxyz0123456789'; u = Array.from({ length: 16 }, () => c[Math.floor(Math.random() * 36)]).join(''); ls.set('helpUID', u); } return u; }
function helpSheet() {
  const st = { msgs: [], sending: false, note: '', text: '' };
  const load = async () => { try { const j = await fetch(`${HELP}/list?app=trip&uid=${helpUID()}`).then((r) => r.json()); if (j.msgs && j.msgs.length !== st.msgs.length) { st.msgs = j.msgs; o.redraw(); scrollEnd(); } } catch {} };
  const scrollEnd = () => { const b = $('.sbody', o.el); if (b) b.scrollTop = b.scrollHeight; };
  const timer = setInterval(load, 20000);
  const bub = (t, from) => `<div class="help-b ${from === 'user' ? 'me' : from === 'op' ? 'op' : ''}"><div>${from === 'ai' ? '<small>AI 답변</small>' : from === 'op' ? `<small style="color:${C.olive}">관리자</small>` : ''}${esc(t)}</div></div>`;
  const o = openSheet({
    title: '문의하기', tape: C.mint2, right: { t: '닫기', fn: () => o.close() }, onClose: () => clearInterval(timer),
    render: () => `<div class="stack s10" style="padding-top:6px">${bub('안녕하세요! 여행한편을 쓰다가 궁금한 점이나 고칠 점을 남겨 주세요. AI 가 먼저 답하고, 만든 선생님도 확인해서 답해요.\n이름 · 전화번호 같은 개인 정보는 적지 말아 주세요.', 'hi')}
      ${st.msgs.map((m) => bub(m.text, m.from)).join('')}${st.sending ? '<p class="cap mute">AI 가 답을 쓰고 있어요…</p>' : ''}${st.note ? `<p class="cap" style="color:${C.clay}">${esc(st.note)}</p>` : ''}</div>`,
    foot: () => `<div class="ask"><textarea rows="1" placeholder="궁금한 점을 적어 주세요" maxlength="800" aria-label="문의 글" class="helptext" style="background:#fff">${esc(st.text)}</textarea><button type="button" class="send" data-a="help-send" aria-label="보내기">${ic('arrowUp')}</button></div>`,
    mount: (root) => { const ta = $('.helptext', root); ta.oninput = () => { st.text = ta.value; }; },
  });
  o.send = async () => {
    const t = st.text.trim().slice(0, 800); if (!t || st.sending) return;
    st.sending = true; st.note = ''; st.text = ''; st.msgs.push({ from: 'user', text: t, at: Date.now() }); o.redraw(); scrollEnd();
    try {
      const r = await fetch(`${HELP}/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ app: 'trip', uid: helpUID(), text: t }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { st.note = j.error || '보내지 못했어요. 잠시 뒤에 다시 해 주세요.'; st.text = t; st.msgs.pop(); } else if (j.msgs) st.msgs = j.msgs;
    } catch { st.note = '보내지 못했어요. 인터넷을 확인해 주세요.'; st.text = t; st.msgs.pop(); }
    st.sending = false; o.redraw(); scrollEnd();
  };
  load();
}

// ═════════════════════ 가족 · 친구와 같이 보기 (2026-12-13) ═════════════════════
// 로그인은 여기서만 (덮개 없이): 메뉴 › 로그인 · 내 가족 · 친구, 여행 메뉴 › 같이 볼 사람, 초대 링크(#/friend/코드)를 열 때
// 사람 잇기: 초대 링크 → trip_links. 여행 공유: 고른 사람만 trip_shares/{sid} 의 viewers. 받는 쪽은 보기만 (share.js)
const SHARE_SRC = /[?&]fake=/.test(location.search) ? './share-fake.js' : './share.js?v=20261213p';   // ?fake= 는 화면 점검용 가짜 서버 (저장소에는 없어요)
const SH = { ready: false, user: null, name: '', email: '', links: null, shared: null, err: '', cache: {}, timer: 0, syncing: false };
let SHM = null;
function fb() {
  if (!SHM) SHM = import(SHARE_SRC).then((m) => {
    m.watch((u) => {
      const was = SH.user && SH.user.uid;
      SH.ready = true; SH.user = u || null; SH.name = u ? m.myName() : ''; SH.email = u ? (u.email || '') : '';
      ls.set('trip.fb', u ? '1' : '');
      if (!u) { SH.links = null; SH.shared = null; SH.cache = {}; }
      else if (u.uid !== was) refreshShare();
      render();
    });
    return m;
  }).catch((e) => { SHM = null; throw e; });
  return SHM;
}
const IN_APP = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);
const REL = () => { try { return JSON.parse(ls.get('trip.share.rel', '{}')) || {}; } catch { return {}; } };   // 가족 / 친구 표시 (이 브라우저에만)
const relOf = (uid) => REL()[uid] || 'family';
const AVC = [C.clay, C.sea, C.pink, C.blue, C.olive, C.yel];
const avc = (s) => AVC[[...String(s || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % AVC.length];
const av = (name, uid, size = 38) => `<span class="av" style="background:${avc(uid || name)};width:${size}px;height:${size}px;font-size:${Math.round(size * .5)}px">${esc([...String(name || '?')][0])}</span>`;
const GLOGO = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3Z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z"/></svg>';
const ERR = {
  denied: ['아직 문이 열리지 않았어요', '같이 보기 서버를 준비하고 있어요. 조금 뒤에 다시 해 주세요. 내 여행 기록은 이 브라우저에 그대로 있어요.'],
  network: ['인터넷이 잠깐 끊겼어요', '연결을 확인하고 다시 눌러 주세요. 고친 것은 이 브라우저에 그대로 있어요.'],
  login: ['로그인이 풀렸어요', '메뉴 › 로그인으로 다시 들어와 주세요.'],
  quota: ['오늘은 서버가 바빠요', '잠시 뒤에 다시 해 주세요.'],
  gone: ['이 여행을 더 볼 수 없어요', '보여 주던 분이 공유를 그만했거나, 같이 볼 사람에서 빠졌어요.'],
  etc: ['잠깐 문제가 생겼어요', '잠시 뒤에 다시 해 주세요. 계속 안 되면 메뉴 › 문의하기로 알려 주세요.'],
};
const errBox = (k) => { const [t, m] = ERR[k] || ERR.etc; return `<div class="errbox" role="alert">${tape(C.pink, 70, 18, 'top:-9px;left:22px;transform:rotate(-5deg)')}<span class="eic">${ic(k === 'network' ? 'refresh' : k === 'denied' ? 'lock' : 'help')}</span><div class="grow"><b>${esc(t)}</b><p>${esc(m)}</p></div></div>`; };
const spinBox = (t) => `<div class="loadbox"><span class="spin"></span><span>${esc(t)}</span></div>`;
function loginBox(why) {
  return `<div class="loginbox">${tape(C.yel, 76, 20, 'top:-10px;right:26px;transform:rotate(5deg)')}
    <div class="row" style="gap:12px;align-items:flex-start"><span class="lic">${ic('people')}</span><div class="grow"><div class="hand" style="${fz(25)}">구글로 로그인</div><p class="sub" style="margin:4px 0 0">${esc(why)}</p></div></div>
    ${IN_APP ? `<p class="sub" style="margin:0;color:${C.clay}">카카오톡 · 네이버 같은 앱 안에서는 구글이 로그인을 막아요. 화면 구석 메뉴에서 'Safari로 열기' 또는 '다른 브라우저로 열기'를 눌러 주세요.</p><button type="button" class="ghost" data-a="sh-copyurl">이 주소 복사하기</button>`
      : `<button type="button" class="gbtn" data-a="sh-login">${GLOGO}<span>Google 계정으로 계속</span></button>`}
    <p class="cap mute" style="margin:0">로그인하지 않아도 여행한편은 그대로 다 써요. 로그인하면 계정 이메일 · 이름만 서버에 두고, 내가 같이 보기로 고른 여행만 올라가요.</p></div>`;
}
async function login() {
  if (IN_APP) { toast('Safari 나 크롬에서 열어 주세요'); return null; }
  try { const m = await fb(); const u = await m.signIn(); if (u) toast(`${m.myName()}님, 반가워요`); return u; }
  catch (e) { let k = 'etc'; try { k = (await fb()).why(e); } catch {} toast(ERR[k][0]); return null; }
}
async function logoutAsk() {
  if (!(await ask({ q: '로그아웃할까요?', m: '이 브라우저의 여행 기록은 그대로예요. 같이 보는 여행은 다시 로그인하면 보여요.', ok: '로그아웃' }))) return;
  try { const m = await fb(); await m.logOut(); toast('로그아웃했어요'); } catch {}
}
async function refreshShare() {
  const m = await fb(); if (!m.user()) return;
  try {
    const [l, s] = await Promise.all([m.links(), m.sharedWithMe()]);
    SH.links = l; SH.shared = s; SH.err = ''; s.forEach((d) => { SH.cache[d.sid] = d; });
  } catch (e) { SH.err = m.why(e); SH.links = SH.links || []; SH.shared = SH.shared || []; }
  render();
  syncSoon(500);
}
// 설정 › 가족 · 친구와 같이 보기
function settingsShareBox() {
  const inner = !SH.user
    ? `<div class="crow"><span style="font-size:22px;color:${C.mute}">${ic('user')}</span><div class="grow"><div class="hand" style="${fz(20)}">로그인 안 함</div><div class="cap mute">여행한편은 로그인 없이 다 써요</div></div><button type="button" class="lbtn" style="background:#fff;color:${C.sea};height:34px;${fz(18)}" data-a="sh-login">로그인</button></div>`
    : `<div class="crow">${av(SH.name, SH.user.uid, 34)}<div class="grow"><div class="hand" style="${fz(20)}">${esc(SH.name)}</div><div class="cap mute ell">${esc(SH.email)} · 구글</div></div><button type="button" class="lbtn" style="background:#fff;color:${C.mute};height:34px;${fz(18)}" data-a="sh-logout">로그아웃</button></div>`;
  return pbox('가족 · 친구와 같이 보기', C.mint2, `${inner}<button type="button" class="linkrow" style="height:44px;padding:0 4px" data-a="sh-people">${ic('people')}<span class="grow">내 가족 · 친구</span>${ic('chevR')}</button>`, '여행 일기 메뉴 › 같이 볼 사람에서 여행마다 고른 가족 · 친구만 그 여행을 봐요 (보기만).');
}

// ── 내 가족 · 친구 (초대 링크 · 이어진 사람 · 끊기 · 계정 지우기)
function myInvite() { try { const v = JSON.parse(ls.get('trip.share.inv', 'null')); if (v && SH.user && v.uid === SH.user.uid && Date.now() - v.made < 6 * 86400000) return v; } catch {} return null; }
function peopleSheet() {
  fb().catch(() => {});
  const st = { inv: myInvite(), busy: '', err: '' };
  const o = openSheet({
    title: '내 가족 · 친구', tape: C.mint2, showTitle: false, right: { t: '닫기', fn: () => o.close() }, sync: () => o.redraw(),
    render: () => {
      const head = `${handTitle('내 가족 · 친구', C.mint2, 30)}<p class="sub mute" style="margin:6px 0 0">한 번 이어 두면, 여행마다 같이 볼 사람을 골라요. 고르지 않은 여행은 가족이라도 보이지 않아요.</p>`;
      if (!SH.ready) return `<div class="stack">${head}${spinBox('불러오는 중')}</div>`;
      if (!SH.user) return `<div class="stack">${head}${howCard()}${loginBox('가족 · 친구를 잇고 여행을 같이 보려면 로그인이 필요해요.')}</div>`;
      const L = SH.links, rel = REL();
      const inv = st.inv ? `<div class="linkbox"><div class="cap mute">초대 링크</div><div class="url">${esc(inviteURL(st.inv.code))}</div></div>
          <div class="row">${pbtn('링크 복사', 'link', C.sea, 'sh-invcopy')}${navigator.share ? pbtn('보내기', 'shareUp', C.clay, 'sh-invsend') : ''}</div>
          <p class="cap mute" style="margin:0">${D.f(new Date(st.inv.made + 7 * 86400000), 'M월 d일')}까지 여러 명이 쓸 수 있어요. 받은 사람이 열고 로그인하면 이어져요.</p>`
        : pbtn(st.busy === 'inv' ? '만드는 중…' : '초대 링크 만들기', 'link', C.sea, 'sh-invite');
      return `<div class="stack">${head}
        <div class="acct">${av(SH.name, SH.user.uid, 44)}<div class="grow"><div class="hand" style="${fz(23)}">${esc(SH.name)}</div><div class="cap mute ell">${esc(SH.email)} · 구글로 로그인</div></div><button type="button" class="lbtn" style="background:var(--bg);color:${C.mute};height:36px;${fz(18)}" data-a="sh-logout">${ic('logout')} 로그아웃</button></div>
        ${pbox('가족 · 친구 초대', C.yel, inv, '카톡 · 문자로 링크를 보내요. 링크를 여는 사람은 웹판이나 아이폰 앱에서 구글로 로그인해요.')}
        ${SH.err ? errBox(SH.err) : ''}${st.err ? errBox(st.err) : ''}
        ${pbox(`이어진 사람${L && L.length ? ` ${L.length}명` : ''}`, C.pink, L == null ? spinBox('불러오는 중') : !L.length ? '<p class="sub mute" style="margin:0">아직 이어진 사람이 없어요. 위 초대 링크를 보내 보세요.</p>'
          : L.map((p) => `<div class="person">${av(p.name, p.uid)}<div class="grow"><b class="hand" style="${fz(22)}">${esc(p.name)}</b><div class="cap mute">${p.made ? D.f(new Date(p.made), 'yyyy.M.d') + ' 이어짐' : ''}</div></div>
            <div class="relsw" role="group" aria-label="${esc(p.name)} 표시">${[['family', '가족'], ['friend', '친구']].map(([v, n]) => `<button type="button" class="${(rel[p.uid] || 'family') === v ? 'on' : ''}" data-a="sh-rel" data-id="${esc(p.uid)}" data-v="${v}">${n}</button>`).join('')}</div>
            <button type="button" class="xs" data-a="sh-unlink" data-id="${esc(p.id)}" data-v="${esc(p.name)}">끊기</button></div>`).join(''), "'가족 · 친구' 표시는 이 브라우저에만 저장돼요. 끊으면 서로 같이 보던 여행도 더는 고를 수 없어요.")}
        <button type="button" class="cap" style="color:${C.clay};align-self:center;display:block;margin:10px auto 0;text-decoration:underline" data-a="sh-delacct">계정 지우기 (서버에 둔 것 모두 지우기)</button></div>`;
    },
  });
  o.st = st;
  o.invite = async () => {
    if (st.busy) return; st.busy = 'inv'; st.err = ''; o.redraw();
    try { const m = await fb(); const v = await m.createInvite(); st.inv = v; ls.set('trip.share.inv', JSON.stringify(v)); const all = (() => { try { return JSON.parse(ls.get('trip.share.invs', '[]')); } catch { return []; } })(); all.push(v.code); ls.set('trip.share.invs', JSON.stringify(all.slice(-30))); }
    catch (e) { st.err = (await fb()).why(e); }
    st.busy = ''; o.redraw();
  };
  return o;
}
const inviteURL = (code) => `https://moontr.site/trip/app/#/friend/${code}`;
const howCard = () => `<div class="howcard">${[['link', '초대 링크 보내기', '가족 · 친구에게 한 번만'], ['people', '여행마다 고르기', '이 여행은 엄마 · 아빠만'], ['eye', '보기만 해요', '장소 · 메모 · 사진']].map(([i, t, s], n) => `<div style="transform:rotate(${[-1.5, 1, -.6][n]}deg)"><span class="icon-tile">${ic(i)}</span><b class="hand">${t}</b><span class="cap mute">${s}</span></div>`).join('')}</div>`;
async function copyText(s, msg = '링크를 복사했어요') {
  try { await navigator.clipboard.writeText(s); }
  catch { const i = document.createElement('textarea'); i.value = s; document.body.appendChild(i); i.select(); try { document.execCommand('copy'); } catch {} i.remove(); }
  toast(msg);
}

// ── 초대 받기 (#/friend/코드)
function friendSheet(code) {
  const st = { phase: 'idle', res: null, err: '' };
  fb().catch(() => { st.err = 'network'; });
  const run = async () => {
    if (st.phase === 'busy' || st.res) return;
    st.phase = 'busy'; o.redraw();
    try { const m = await fb(); st.res = await m.acceptInvite(code); if (st.res.status === 'linked' || st.res.status === 'already') refreshShare(); }
    catch (e) { st.err = (await fb().catch(() => ({ why: () => 'network' }))).why(e); }
    st.phase = 'done'; o.redraw();
  };
  const o = openSheet({
    title: '초대', tape: C.yel, showTitle: false, right: { t: '닫기', fn: () => o.close() },
    sync: () => { o.redraw(); if (SH.user && st.phase === 'idle') run(); },
    render: () => {
      const r = st.res, name = r && r.name ? r.name : '';
      const top = `<div class="invitecard">${tape(C.pink, 90, 22, 'top:-11px;left:50%;margin-left:-45px;transform:rotate(-4deg)')}<span class="env">${ic('people')}</span>
        <div class="hand" style="${fz(30)}">${r && (r.status === 'linked' || r.status === 'already') ? `${esc(name)}님과 이어졌어요` : '여행한편 초대장'}</div>
        <p class="sub" style="margin:6px 0 0">${r && r.status === 'linked' ? `이제 ${esc(name)}님이 여행을 골라 같이 보기로 하면 '여행' 탭에 떠요. 나도 내 여행을 골라 보여 줄 수 있어요.` : r && r.status === 'already' ? `이미 이어져 있었어요. ${esc(name)}님이 보여 주는 여행은 '여행' 탭에 있어요.` : '가족 · 친구가 여행한편에서 여행을 같이 보자고 초대했어요. 이어 두면 서로 고른 여행만 보기로 볼 수 있어요.'}</p></div>`;
      let body = '';
      if (st.err) body = errBox(st.err);
      else if (!SH.ready) body = spinBox('불러오는 중');
      else if (!SH.user) body = loginBox('초대를 받으려면 로그인이 필요해요. 로그인하면 바로 이어져요.');
      else if (st.phase !== 'done') body = spinBox('초대를 확인하는 중');
      else if (r.status === 'linked' || r.status === 'already') body = `${pbox('어떤 사이인가요?', C.yel, `<div class="relsw big">${[['family', '가족'], ['friend', '친구']].map(([v, n]) => `<button type="button" class="${relOf(r.other) === v ? 'on' : ''}" data-a="sh-rel" data-id="${esc(r.other)}" data-v="${v}">${n}</button>`).join('')}</div>`, '이 브라우저에만 저장되는 표시예요.')}
          ${pbtn('같이 보는 여행 보러 가기', 'suitcase', C.sea, 'sh-gotrips')}`;
      else body = errBox(r.status === 'mine' ? 'mine' : r.status === 'expired' ? 'expired' : 'nolink');
      return `<div class="stack" style="max-width:520px;margin:0 auto">${top}${body}</div>`;
    },
  });
  if (SH.user) run();
  return o;
}
Object.assign(ERR, {
  mine: ['내가 만든 초대 링크예요', '이 링크를 가족 · 친구에게 보내 주세요. 받은 사람이 열면 이어져요.'],
  expired: ['기한이 지난 초대예요', '초대 링크는 7일 동안만 쓸 수 있어요. 보낸 분께 새 링크를 부탁해 주세요.'],
  nolink: ['없는 초대 링크예요', '링크가 잘렸거나 보낸 분이 지웠어요. 주소를 다시 확인해 주세요.'],
});

// ── 같이 볼 사람 고르기 (여행 하나, 보내는 쪽)
function shareData(t) {
  const bad = new Set((t.share && t.share.bad) || []), all = [];
  const ms = (v) => { const d = D.parse(v); return d ? d.getTime() : null; };
  const spots = T.sorted(t).map((s) => {
    const photos = Shots.shown(s, t).filter((id) => /^[A-Za-z0-9-]+$/.test(id) && !bad.has(id));   // 일기에 보이는 사진만 (숨긴 사진 · 겹친 사진 빼고)
    all.push(...photos);
    const ph = new Set(photos);
    return { id: s.id, name: s.name || '', kind: s.kind, status: s.status, start: ms(s.start), end: ms(s.end), lat: s.lat ?? null, lon: s.lon ?? null, memo: s.note || '',
      photos, favs: (s.favIDs || []).filter((x) => ph.has(x)), photoMemo: Object.fromEntries(Object.entries(s.photoMemo || {}).filter(([k, v]) => ph.has(k) && v)) };
  });
  const cv = coverId(t);
  return { data: { title: T.title(t), country: t.country || '', city: t.city || '', start: t.start, end: t.end, summary: t.summary || '', mates: t.mates || '', cover: cv && all.includes(cv) ? cv : '', spots }, photos: [...new Set(all)] };
}
const fpOf = (data, viewers) => JSON.stringify([data, [...viewers].sort()]);
// uids 가 비면 공유 그만하기. ui = { step(n, total), phase(t) }
async function doShare(t, uids, ui = {}) {
  const m = await fb(), u = m.user(); if (!u) throw Object.assign(new Error('login'), { code: 'need-login' });
  const mine = t.share && t.share.uid === u.uid ? t.share : null;
  if (!uids.length) {
    if (mine) { ui.phase && ui.phase('stop'); await m.stopShare(mine.sid, mine.photos || []); }
    delete t.share; save(); return;
  }
  const L = SH.links || [], names = {};
  uids.forEach((x) => { const p = L.find((l) => l.uid === x); names[x] = p ? p.name : ((mine && mine.names && mine.names[x]) || '가족'); });
  const sid = mine ? mine.sid : m.newSid();
  if (!mine) t.share = { sid, uid: u.uid, viewers: [], names: {}, photos: [], bad: [], fp: '', at: 0 };
  const { data, photos } = shareData(t);
  data.viewers = uids; data.names = names;
  const had = new Set(t.share.photos || []);
  const upload = photos.filter((x) => !had.has(x)), remove = [...had].filter((x) => !photos.includes(x));
  ui.phase && ui.phase(upload.length ? 'up' : 'doc');
  let r;
  try { r = await m.pushShare(sid, data, { upload, remove, blobOf: P.shareJpeg, onStep: ui.step }); }
  catch (e) { if (!mine) delete t.share; save(); throw e; }
  const ok = new Set([...[...had].filter((x) => photos.includes(x)), ...r.done]);
  t.share = { sid, uid: u.uid, viewers: uids, names, photos: [...ok], bad: [...new Set([...(t.share.bad || []), ...r.fail])], at: Date.now(), fp: '' };
  t.share.fp = fpOf(shareData(t).data, uids);
  save();
  return r;
}
// 바뀌면 잠시 뒤 다시 올리기
function syncSoon(ms = 6000) {
  clearTimeout(SH.timer);
  SH.timer = setTimeout(async () => {
    if (SH.syncing || !SH.user) return;
    SH.syncing = true;
    for (const t of S.trips.filter((x) => x.share && x.share.uid === SH.user.uid)) {
      if (fpOf(shareData(t).data, t.share.viewers || []) === t.share.fp) continue;
      try { await doShare(t, t.share.viewers || []); } catch (e) { SH.syncErr = true; }
    }
    SH.syncing = false;
    const o = topSheet(); if (o && o.sync) o.sync();
  }, ms);
}
function shareTag(t) {
  if (!t.share || !(t.share.viewers || []).length) return '';
  const n = Object.values(t.share.names || {});
  return `<button type="button" class="sharetag" data-a="sharepick" data-id="${t.id}"><span class="avs">${(t.share.viewers || []).slice(0, 3).map((x) => av((t.share.names || {})[x], x, 26)).join('')}</span><span class="grow ell"><b class="hand" style="${fz(19)}">${esc(n.slice(0, 2).join(' · '))}${n.length > 2 ? ` 외 ${n.length - 2}명` : ''}</b> 님과 같이 보는 중</span>${ic('chevR')}</button>`;
}
function sharePickSheet(tid) {
  fb().catch(() => {});
  const t0 = getTrip(tid); if (!t0) return;
  const cur = () => { const t = getTrip(tid); return t && t.share && SH.user && t.share.uid === SH.user.uid ? t.share : null; };
  const st = { sel: new Set(cur() ? cur().viewers : []), init: !!cur(), phase: '', n: 0, total: 0, err: '', note: '' };
  const o = openSheet({
    title: '같이 볼 사람', tape: C.pink, showTitle: false, right: { t: '닫기', fn: () => o.close() },
    sync: () => { if (!st.init && cur()) { st.sel = new Set(cur().viewers); st.init = true; } o.redraw(); },
    render: () => {
      const t = getTrip(tid); if (!t) return '';
      const sh = cur();
      const head = `${handTitle('같이 볼 사람', C.pink, 30)}<p class="sub mute" style="margin:6px 0 0">'${esc(T.title(t))}' 여행의 장소 · 메모 · 사진을 고른 가족 · 친구가 <b>보기만</b> 할 수 있어요. 숨긴 사진은 올리지 않아요.</p>`;
      if (!SH.ready) return `<div class="stack">${head}${spinBox('불러오는 중')}</div>`;
      if (!SH.user) return `<div class="stack">${head}${howCard()}${loginBox('여행을 같이 보려면 로그인이 필요해요.')}</div>`;
      const L = SH.links, busy = !!st.phase;
      const list = L == null ? spinBox('가족 · 친구를 불러오는 중') : !L.length
        ? `<div class="emptyppl"><span class="icon-tile" style="width:44px;height:44px;font-size:22px">${ic('people')}</span><div class="grow"><b class="hand" style="${fz(22)}">아직 이어진 사람이 없어요</b><p class="cap mute" style="margin:2px 0 0">초대 링크를 먼저 보내 가족 · 친구를 이어 주세요.</p></div></div>${pbtn('가족 · 친구 초대하기', 'link', C.sea, 'sh-people')}`
        : `${[['family', '가족'], ['friend', '친구']].map(([rv, rn]) => { const g = L.filter((p) => relOf(p.uid) === rv); return g.length ? `<div class="cap b mute" style="margin:2px 2px 0">${rn}</div>${g.map((p) => `<button type="button" class="prow ${st.sel.has(p.uid) ? 'on' : ''}" data-a="sh-pick" data-v="${esc(p.uid)}" ${busy ? 'disabled' : ''} aria-pressed="${st.sel.has(p.uid)}">${av(p.name, p.uid)}<b class="grow hand" style="${fz(22)}">${esc(p.name)}</b><span class="ck">${ic('check')}</span></button>`).join('')}` : ''; }).join('')}
          <button type="button" class="dashbtn" data-a="sh-people">${ic('plus')} 다른 사람 이어 두기</button>`;
      const prog = st.phase === 'up' ? `<div class="progcard">${tape(C.yel, 60, 16, 'top:-8px;right:20px;transform:rotate(4deg)')}<div class="row"><span class="spin" style="color:${C.sea}"></span><b class="hand grow" style="${fz(21)}">사진 올리는 중</b><span class="cap b">${st.n} / ${st.total}</span></div><div class="prog"><i style="width:${st.total ? Math.round(st.n / st.total * 100) : 0}%"></i></div><p class="cap mute" style="margin:0">창을 닫지 말고 잠시 기다려 주세요. 긴 쪽 1600px 로 줄여서 올려요.</p></div>`
        : st.phase === 'doc' ? spinBox('여행을 올리는 중') : st.phase === 'stop' ? spinBox('공유를 거두는 중 (사진도 지워요)') : '';
      const state = sh && !busy ? `<div class="sharestate"><span class="avs">${(sh.viewers || []).slice(0, 4).map((x) => av((sh.names || {})[x], x, 30)).join('')}</span><div class="grow"><b class="hand" style="${fz(21)}">${(sh.viewers || []).length}명이 같이 보고 있어요</b><div class="cap mute">마지막으로 올린 때 ${D.f(new Date(sh.at || Date.now()), 'M.d HH:mm')} · 고치면 잠시 뒤 저절로 다시 올려요${(sh.bad || []).length ? ` · 열 수 없는 사진 ${sh.bad.length}장은 빼고 올렸어요` : ''}</div></div></div>` : '';
      return `<div class="stack">${head}${state}${st.note ? `<div class="okcard">${ic('check')}<span>${esc(st.note)}</span></div>` : ''}${prog}${st.err ? errBox(st.err) : ''}${SH.err && !st.err ? errBox(SH.err) : ''}
        ${pbox('누구와 볼까요?', C.yel, list)}
        ${sh && !busy ? `<button type="button" class="cap" style="color:${C.clay};display:block;margin:4px auto 0;text-decoration:underline" data-a="sh-stop">이 여행 공유 그만하기 (올린 사진도 지워요)</button>` : ''}</div>`;
    },
    foot: () => {
      if (!SH.user || !SH.links || !SH.links.length) return '';
      const sh = cur(), same = sh && sh.viewers.length === st.sel.size && sh.viewers.every((x) => st.sel.has(x));
      const label = st.phase ? '올리는 중…' : st.sel.size ? (sh ? (same ? '지금 그대로 다시 올리기' : `${st.sel.size}명으로 바꾸기`) : `${st.sel.size}명과 같이 보기`) : sh ? '아무도 안 보게 하기 (공유 그만)' : '같이 볼 사람을 골라 주세요';
      return `<button type="button" class="pbtn" style="--c:${st.sel.size ? C.sea : sh ? C.clay : C.rule}" data-a="sh-save" ${st.phase || (!st.sel.size && !sh) ? 'disabled' : ''}>${ic(st.sel.size ? 'people' : 'x')}<span>${esc(label)}</span></button>`;
    },
  });
  o.st = st; o.tid = tid;
  o.go = async (uids) => {
    const t = getTrip(tid); if (!t || st.phase) return;
    if (!uids.length && cur() && !(await ask({ q: '공유를 그만할까요?', m: '같이 보던 가족 · 친구가 더는 이 여행을 볼 수 없고, 서버에 올린 사진도 지워요. 내 여행 기록은 그대로예요.', ok: '공유 그만하기', danger: true }))) return;
    st.err = ''; st.note = ''; st.locked = true; o.locked = true;
    try {
      const r = await doShare(t, uids, { phase: (p) => { st.phase = p; o.redraw(); }, step: (n, total) => { st.n = n; st.total = total; o.redraw(); } });
      st.note = uids.length ? `${uids.length}명이 이 여행을 볼 수 있어요${r && r.fail.length ? ` (열 수 없는 사진 ${r.fail.length}장은 빼고)` : ''}` : '공유를 그만했어요. 올린 사진도 지웠어요';
      st.sel = new Set(uids);
    } catch (e) { st.err = (await fb()).why(e); }
    st.phase = ''; o.locked = false; o.redraw(); render();
  };
  return o;
}

// ── 같이 보는 여행 (받는 쪽, 보기만)
function sharedBlock() {
  if (!SH.user) return `<button type="button" class="sharedhint" data-a="sh-people">${ic('people')}<span class="grow"><b class="hand" style="${fz(20)}">가족 · 친구가 보여 주는 여행</b><span class="cap mute">로그인하면 같이 보는 여행이 여기에 떠요</span></span>${ic('chevR')}</button>`;
  const L = SH.shared;
  return `<div class="stack s10" style="margin-top:14px">${label2('가족 · 친구가 같이 보는 여행', C.mint2)}
    ${SH.err ? errBox(SH.err) : L == null ? spinBox('불러오는 중') : !L.length ? '<p class="foot mute" style="margin:0">아직 없어요. 이어진 가족 · 친구가 여행을 골라 보여 주면 여기에 떠요. 메뉴 › 내 가족 · 친구에서 초대 링크를 보낼 수 있어요.</p>'
      : `<div class="tickets">${L.map(sharedTicket).join('')}</div>`}</div>`;
}
const sdate = (s) => D.parse(s) || D.today();
function sharedTicket(d) {
  const ph = (d.spots || []).flatMap((s) => s.photos || []);
  const first = d.cover ? [d.cover, ...ph.filter((x) => x !== d.cover)] : ph;
  const a = sdate(d.start), b = sdate(d.end);
  return `<button type="button" class="ticket shared" data-a="openshared" data-id="${esc(d.sid)}">
    <div class="tail" style="--c:${C.sea}"><b>${a.getMonth() + 1}월</b><span>${D.nights(a, b)}</span></div>
    <div class="body"><div class="row" style="gap:6px"><span class="nm grow">${esc(d.title || '이름 없는 여행')}</span><span class="from">${av(d.ownerName, d.owner, 20)}${esc(d.ownerName || '')}</span></div>
    <div class="meta">${esc([`${D.ymd(a)} ~ ${D.md(b)}`, d.country, `${(d.spots || []).length}곳`, ph.length ? `사진 ${ph.length}장` : ''].filter(Boolean).join(' · '))}</div>
    ${first.length ? `<div class="ph">${first.slice(0, 4).map((x) => `<img data-sp="${esc(d.sid)}/${esc(x)}" alt="">`).join('')}</div>` : ''}</div></button>`;
}
const SD = { sid: '', day: 0, loading: '', err: '' };
async function loadShared(sid) {
  if (SD.loading === sid) return;
  SD.loading = sid; SD.err = '';
  try { const m = await fb(); await m.ready; if (!m.user()) { SD.loading = ''; render(); return; } const d = await m.getShare(sid); if (d) SH.cache[sid] = d; else SD.err = 'gone'; }
  catch (e) { try { SD.err = (await fb()).why(e); } catch { SD.err = 'network'; } if (SD.err === 'denied') SD.err = 'gone'; }
  SD.loading = ''; render();
}
const spMs = (v) => (v == null ? null : new Date(v));
function vShared(sid) {
  const d = SH.cache[sid];
  const nav = (title) => `<div class="navbar"><button type="button" class="round" data-a="back" aria-label="뒤로">${ic('chevL')}</button><div class="ttl">${esc(title)}</div>${d ? `<button type="button" class="round" data-a="sharedmenu" data-id="${esc(sid)}" aria-label="같이 보는 여행 메뉴">${ic('dots')}</button>` : '<span style="width:40px"></span>'}</div>`;
  if (!d) {
    if (!SD.err && SD.loading !== sid && (!SH.ready || SH.user)) setTimeout(() => loadShared(sid));
    return `${nav('같이 보는 여행')}<div class="stack">${SD.err ? errBox(SD.err) : SH.ready && !SH.user ? loginBox('가족 · 친구가 보여 주는 여행을 보려면 로그인이 필요해요.') : spinBox('여행을 불러오는 중')}</div>`;
  }
  if (SD.sid !== sid) { SD.sid = sid; SD.day = 0; }
  const a = sdate(d.start), b = sdate(d.end), n = Math.max(1, D.days(a, b) + 1);
  if (SD.day >= n) SD.day = 0;
  const spots = [...(d.spots || [])].sort((x, y) => (x.start ?? 9e15) - (y.start ?? 9e15));
  const dayStr = D.str(D.add(a, SD.day));
  const list = spots.filter((s) => s.start != null && D.str(spMs(s.start)) === dayStr);
  const loose = spots.filter((s) => s.start == null);
  const outside = spots.filter((s) => s.start != null && (D.str(spMs(s.start)) < d.start || D.str(spMs(s.start)) > d.end));
  const allPh = spots.flatMap((s) => s.photos || []), cv = d.cover || allPh[0];
  const sameDay = d.start === d.end, sameMonth = String(d.start).slice(0, 7) === String(d.end).slice(0, 7);
  const line = [`${D.ymd(a)} ~ ${D.md(b)}`, D.nights(a, b), allPh.length ? `사진 ${allPh.length}장` : ''].filter(Boolean).join(' · ');
  const entry = (s) => {
    const ph = s.photos || [], st = spMs(s.start), fav = new Set(s.favs || []);
    const kl = [KINDS[s.kind] || '', STATUS[s.status] && s.status !== 'visited' ? STATUS[s.status] : '', ph.length ? `사진 ${ph.length}장` : ''].filter(Boolean).join(' · ');
    return `<div class="entry ro"><span class="tm">${st ? D.hm(st) : ''}</span><div class="bd"><div class="nm"><b>${esc(s.name)}</b><span>${esc(kl)}</span></div>
      ${ph.length ? `<div class="pics">${ph.slice(0, 4).map((x, i) => `<button type="button" class="pbt" data-a="sv-photo" data-id="${esc(s.id)}" data-v="${i}" aria-label="사진 크게 보기">${fav.has(x) ? `<span class="fv">${ic('starF')}</span>` : ''}<img data-sp="${esc(sid)}/${esc(x)}" alt=""></button>`).join('')}${ph.length > 4 ? `<button type="button" class="more" data-a="sv-photo" data-id="${esc(s.id)}" data-v="4">+${ph.length - 4}</button>` : ''}</div>` : ''}
      ${s.memo ? `<div class="memo">${esc(s.memo)}</div>` : ''}</div></div>`;
  };
  const row = (s) => { const st = spMs(s.start); return `<div class="spotrow ro"><span class="tm">${st ? D.hm(st) : '-'}</span><span class="ki" style="color:${s.kind === 'food' || s.kind === 'cafe' ? C.clay : C.sea}">${ic(KIND_IC[s.kind] || 'pin')}</span><div class="grow"><b>${esc(s.name)}</b><div class="k">${esc([KINDS[s.kind], STATUS[s.status]].filter(Boolean).join(' · '))}</div>${s.memo ? `<div class="sub">${esc(s.memo)}</div>` : ''}</div></div>`; };
  return `${nav(d.title || '같이 보는 여행')}
  <div class="stack">
    <div class="rohead">${av(d.ownerName, d.owner, 30)}<span class="grow"><b class="hand" style="${fz(20)}">${esc(d.ownerName || '가족')}</b>님이 같이 보여 주는 여행이에요</span><span class="robadge">${ic('eye')} 보기만</span></div>
    <div class="cover ro">
      <div class="ph">${cv ? `<img data-sp="${esc(sid)}/${esc(cv)}" alt="">` : ''}</div>
      <div class="plate"><b>${esc(d.title || '이름 없는 여행')}</b><span>${esc(line)}</span></div>
      <div class="dstamp" aria-hidden="true"><span class="a">TRIP</span><span class="b" style="${sameDay ? fz(20) : ''}">${D.f(a, 'M.d')}</span>${sameDay ? '' : `<span class="c">~ ${D.f(b, sameMonth ? 'd' : 'M.d')}</span>`}<span class="a">${D.f(a, 'yyyy')}</span></div></div>
    ${d.mates ? `<div class="row" style="gap:8px">${label2('함께 간 사람', C.pink)}<span class="matechip">${esc(d.mates)}</span></div>` : ''}
    ${d.summary ? `<div class="ainote">${tape(C.mint2, 46, 18, 'right:18px;top:-9px;transform:rotate(4deg)')}<div class="k">AI 도우미 한 줄</div><div class="t">${esc(d.summary)}</div></div>` : ''}
    <div>
      <div class="daytabs ${n <= 4 ? 'wide' : ''}" role="tablist">${Array.from({ length: n }, (_, i) => `<button type="button" role="tab" aria-selected="${SD.day === i}" class="${SD.day === i ? 'on' : ''}" style="--c:${DCOL[i % 5]}" data-a="sv-day" data-v="${i}"><b>${i + 1}일</b><span>${D.f(D.add(a, i), 'M.d E')}</span></button>`).join('')}</div>
      <div class="lined">${!list.length ? '<p class="sub mute" style="margin:6px 0">이 날은 비어 있어요.</p>' : ''}${list.map(entry).join('')}</div>
    </div>
    ${loose.length ? `<div class="stack s10" style="padding-top:4px">${label2('날짜 없는 곳')}${loose.map(row).join('')}</div>` : ''}
    ${outside.length ? `<div class="stack s10" style="padding-top:4px">${label2('여행 날짜 밖 일정')}${outside.map(row).join('')}</div>` : ''}
    <p class="cap mute" style="text-align:center;margin-top:18px">${esc(d.ownerName || '보여 주는 분')}님이 고치면 여기에도 바뀌어요${d.updated ? ` · ${D.f(new Date(d.updated), 'M.d HH:mm')} 기준` : ''}</p>
  </div>`;
}
// 같이 보는 여행 사진 크게 보기 (★ · 메모는 보기만)
function sharedViewer(sid, spotId, page) {
  const d = SH.cache[sid]; const s = d && (d.spots || []).find((x) => x.id === spotId); if (!s) return;
  const ids = s.photos || []; let p = Math.min(page, ids.length - 1);
  const el = document.createElement('div');
  el.className = 'viewer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '사진 크게 보기');
  document.body.appendChild(el);
  const draw = () => {
    const id = ids[p], memo = (s.photoMemo || {})[id], fav = (s.favs || []).includes(id);
    el.innerHTML = `<div class="vtop"><b class="sub grow">${esc(s.name)} · ${p + 1} / ${ids.length}</b><button type="button" class="xbtn" data-v="x" aria-label="닫기">${ic('x')}</button></div>
      <div class="vimg"><img data-sp="${esc(sid)}/${esc(id)}" alt="">${p > 0 ? `<button type="button" class="nav l" data-v="prev" aria-label="앞 사진">${ic('chevL')}</button>` : ''}${p < ids.length - 1 ? `<button type="button" class="nav r" data-v="next" aria-label="다음 사진">${ic('chevR')}</button>` : ''}</div>
      ${memo || fav ? `<div class="vbot"><div class="romemo">${fav ? `<span style="color:${C.yel}">${ic('starF')}</span>` : ''}${memo ? `<span>${esc(memo)}</span>` : '<span class="cap">즐겨찾기한 사진</span>'}</div></div>` : ''}`;
    hydrate(el);
  };
  const move = (k) => { const n = p + k; if (n < 0 || n >= ids.length) return; p = n; draw(); };
  const close = () => { el.remove(); removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'ArrowRight') move(1); else if (e.key === 'Escape') close(); };
  addEventListener('keydown', key);
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; if (v === 'x') close(); else if (v === 'prev') move(-1); else if (v === 'next') move(1); });
  let sx = null;
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('.vimg')) sx = e.clientX; });
  el.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1); });
  draw();
  $('.xbtn', el)?.focus();
}
// 계정 지우기
async function deleteAccountFlow() {
  if (!(await ask({ q: '계정을 지울까요?', m: '내가 같이 보기로 올린 여행 · 사진, 이어진 가족 · 친구, 초대 링크를 서버에서 모두 지우고 로그인 계정도 지워요. 이 브라우저의 여행 기록은 그대로예요. 되돌릴 수 없어요.', ok: '계정 지우기', danger: true }))) return;
  try {
    const m = await fb();
    let codes = []; try { codes = JSON.parse(ls.get('trip.share.invs', '[]')); } catch {}
    toast('서버에 둔 것을 지우는 중이에요');
    await m.deleteAccount(codes, (t) => toast(t));
    S.trips.forEach((t) => { delete t.share; }); save();
    ['trip.share.inv', 'trip.share.invs', 'trip.share.rel', 'trip.fb'].forEach(ls.del);
    toast('계정과 서버에 둔 것을 모두 지웠어요');
  } catch (e) { let k = 'etc'; try { k = (await fb()).why(e); } catch {} toast(ERR[k][0]); }
}

// ═════════════════════ 누르기 ═════════════════════
const A = {
  tab: (el) => { const v = el.dataset.v; if (route().p !== v) go('#/' + v); else scrollTo({ top: 0, behavior: 'smooth' }); },
  opentrip: (el) => { const o = topSheet(); if (o && el.closest('.sheet')) closeSheet(o); openTrip(el.dataset.id); },
  back: () => { if (navDepth > 0) { navDepth--; history.back(); } else location.hash = '#/home'; },
  planswitch: () => { const w = when(); planPick = !(planPick ?? (w.k === 'before')); render(); },
  deco: (el) => decoSheet(+el.dataset.v || 0),
  mainmenu: (el) => openMenu(el, [
    { t: '여행 넣기', icon: 'plus', fn: addSheet }, { t: '내 홈 꾸미기', icon: 'brush', fn: () => decoSheet(0) }, { t: '설정', icon: 'gear', fn: () => decoSheet(1) }, '-',
    { t: '사용 설명서', icon: 'book', fn: guideSheet }, { t: '사진에서 여행 찾는 방법', icon: 'photos', fn: () => infoSheet('how') },
    { t: '사진 · 개인정보 안내 · AI 동의', icon: 'lock', fn: () => infoSheet('privacy') }, { t: '문의하기', icon: 'help', fn: helpSheet }, '-',
    { t: '내 가족 · 친구', icon: 'people', fn: peopleSheet },
    SH.user ? { t: `로그아웃 · ${SH.name || '구글 계정'}`, icon: 'logout', small: true, fn: logoutAsk } : { t: '로그인 (같이 보기용)', icon: 'user', small: true, fn: () => login() },
  ]),
  // 대화
  chathide: () => { Chat.hidden = !Chat.hidden; if (Chat.hidden) Chat.open = false; render(); },
  chatopen: () => { Chat.open = !Chat.open; render(); },
  chatq: (el) => chatSend(el.dataset.v),
  chatsend: () => chatSend(),
  // AI 도우미 카드
  aitap: () => {
    AI.note = '';
    if (!AI.guesses.length) return pickFiles((f) => aiFind(f));
    aiGo();
  },
  airefind: () => pickFiles((f) => aiFind(f)),
  aiscope: (el) => { AI.scope = +el.dataset.v; AI.picks = []; render(); },
  aipick: (el) => { const id = el.dataset.v; AI.picks = AI.picks.includes(id) ? AI.picks.filter((x) => x !== id) : [...AI.picks, id]; AI.note = ''; render(); },
  doneall: () => { doneAll = !doneAll; render(); },
  // 한 여행만 · 갈 여행
  otgo: (el) => {
    const mode = el.dataset.v, o = OT[mode];
    if (mode === 'plan') {
      const t = newTrip({ title: o.name.trim(), start: o.a, end: o.b < o.a ? o.a : o.b });
      S.trips.push(t); save(); o.name = ''; openTrip(t.id); return;
    }
    o.err = '';
    pickFiles(async (files) => {
      o.busy = '고른 사진을 살펴보는 중'; render();
      const shots = await P.scanFiles(files);
      const a = D.parse(o.a).getTime(), b = D.add(D.parse(o.b), 1).getTime();
      const inRange = shots.filter((s) => s.at >= a && s.at < b);
      o.busy = '';
      if (!inRange.length) { o.err = `그 날짜(${D.md(D.parse(o.a))}~${D.md(D.parse(o.b))})에 찍은 사진이 없어요. 고른 사진 ${shots.length}장`; render(); return; }
      render();
      withConsent(async (useAI) => { const t = await runImport(inRange, { start: a, end: D.parse(o.b).getTime(), useAI }); if (t) openTrip(t.id, true); else { o.err = AI.note; render(); } });
    });
  },
  // 여행 탭 · 계획 탭
  reco: () => recoSheet(),
  addidea: () => { const t = newIdea.trim(); if (!t) return; S.plans.push({ id: uid(), title: t, when: '', note: '', wishes: '', made: Date.now() }); newIdea = ''; save(); render(); },
  editplan: (el) => planSheet(el.dataset.id),
  // 여행 하나
  tripmenu: (el) => { const t = getTrip(el.dataset.id); openMenu(el, [
    { t: '여행 이름 · 날짜 고치기', icon: 'pencil', fn: () => tripEditSheet(t.id) },
    ...(t.end < todayS() ? [{ t: '표지 사진 고르기', icon: 'photo', fn: () => coverSheet(t.id) }] : []),
    { t: '이 날에 한 곳 더하기', icon: 'plus', fn: () => addSpot(t.id) },
    { t: TD.map ? '지도 숨기기' : '그날 지도 보기', icon: 'map', fn: () => { TD.map = !TD.map; render(); } }, '-',
    { t: t.share ? `같이 볼 사람 (${(t.share.viewers || []).length}명)` : '가족 · 친구와 같이 보기', icon: 'people', fn: () => sharePickSheet(t.id) }, '-',
    { t: '이 여행 지우기', icon: 'trash', fn: async () => { if (await ask({ q: `'${T.title(t)}' 여행을 지울까요?`, m: `이 여행의 일정 · 메모 · ♡ 와 이 브라우저에 담은 사진 사본이 모두 지워지고 되돌릴 수 없어요. 원본 사진 파일은 그대로예요.${t.share ? ' 가족 · 친구와 같이 보던 것도 거둬요.' : ''}`, ok: '여행 지우기', danger: true })) { if (t.share) { try { const m = await fb(); if (m.user() && m.user().uid === t.share.uid) await m.stopShare(t.share.sid, t.share.photos || []); } catch {} } S.trips = S.trips.filter((x) => x.id !== t.id); save(); gcPhotos(); location.hash = '#/trips'; } } },
  ]); },
  day: (el) => { TD.day = +el.dataset.v; render(); },
  addspot: (el) => addSpot(el.dataset.id),
  editspot: (el, e) => { if (e.target.closest('[data-a]') !== el) return; spotSheet(el.dataset.id); },
  heart: (el) => { const [, s] = findSpot(el.dataset.id); s.again = !s.again; save(); render(); },
  spotphotos: (el) => photosSheet(el.dataset.id),
  coverpick: (el) => coverSheet(el.dataset.id),
  tripedit: (el) => tripEditSheet(el.dataset.id),
  mate: (el) => { const t = getTrip(el.dataset.id), v = el.dataset.v; t.mates = t.mates === v ? '' : v; save(); render(); },
  matetype: async (el) => { const t = getTrip(el.dataset.id); const v = await ask({ q: '함께 간 사람', ok: '넣기', input: { ph: '예: 엄마 · 아빠, 대학 친구들', value: MATES.includes(t.mates) ? '' : t.mates, max: 20 } }); if (v != null) { t.mates = v.slice(0, 20); save(); render(); } },
  // 한 곳 고치기
  spotkind: (el) => { const [, s] = findSpot(el.dataset.id); s.kind = el.dataset.v; save(); topSheet().redraw(); },
  spotstatus: (el) => { const o = topSheet(), s = o.model(); s.status = el.dataset.v; save(); o.redraw(); },
  spottime: (el) => { const [t, s] = findSpot(el.dataset.id); if (el.checked) { const d = D.str(D.add(T.s(t), TD.day < T.dayCount(t) ? TD.day : 0)); s.start = `${d}T12:00`; s.end = s.start; } else { s.start = null; s.end = null; } save(); topSheet().redraw(); },
  spotaddphotos: (el) => addPhotosTo(el.dataset.id),
  spotdel: async (el) => { const [t, s] = findSpot(el.dataset.id); if (await ask({ q: `'${s.name}' 일정을 지울까요?`, m: '원본 사진 파일은 그대로예요.', ok: '지우기', danger: true })) { t.spots = t.spots.filter((x) => x.id !== s.id); t.photoCount = new Set(t.spots.flatMap((x) => x.photoIDs)).size; save(); gcPhotos(); closeSheet(topSheet()); } },
  // 사진 모아 보기
  'ph-show': (el) => { const o = topSheet(); o.st.show = el.dataset.v; o.redraw(); },
  'ph-one': (el) => { const o = topSheet(), [t] = findSpot(o.spotId); t.oneSimilar = el.checked; if (el.checked) t.keepSimilar = false; save(); o.redraw(); },
  'ph-cell': (el, e) => { if (e.target.closest('.eye')) return; const o = topSheet(), g = o.gs(), x = g[+el.dataset.v]; if (!x) return; if (o.st.picking) { o.st.picked.has(x[0]) ? o.st.picked.delete(x[0]) : o.st.picked.add(x[0]); o.redraw(); } else viewer(o.spotId, g.map((y) => y[0]), +el.dataset.v); },
  'ph-eye': (el) => { const o = topSheet(), g = o.gs()[+el.dataset.v], [, s] = findSpot(o.spotId); if (o.st.show === 'hidden') s.hiddenIDs = s.hiddenIDs.filter((x) => !g.includes(x)); else s.hiddenIDs = [...s.hiddenIDs, g[0]]; save(); o.redraw(); },
  'ph-drop': () => { const o = topSheet(), [t, s] = findSpot(o.spotId), drop = new Set(o.gs().filter((g) => o.st.picked.has(g[0])).flat()); s.photoIDs = s.photoIDs.filter((x) => !drop.has(x)); s.favIDs = s.favIDs.filter((x) => !drop.has(x)); s.hiddenIDs = s.hiddenIDs.filter((x) => !drop.has(x)); t.photoCount = new Set(t.spots.flatMap((x) => x.photoIDs)).size; o.st.picked.clear(); o.st.picking = false; save(); gcPhotos(); o.redraw(); },
  // 여행 고치기 · 표지
  'te-save': () => topSheet().saveT(),
  'cv-pick': (el) => { const o = topSheet(), t = getTrip(o.tid); t.coverID = el.dataset.v; t.coverX = .5; t.coverY = .4; save(); o.st.adjust = true; o.redraw(); },
  'cv-adjust': () => { const o = topSheet(); o.st.adjust = true; o.redraw(); },
  'cv-shape': (el) => { const o = topSheet(); getTrip(o.tid).coverTall = el.dataset.v === 'tall'; save(); o.redraw(); },
  'cv-done': () => closeSheet(topSheet()),
  // 계획 고치기
  'pe-date': () => { const o = topSheet(); o.st.dating = true; o.redraw(); },
  'pe-make': () => {
    const o = topSheet(), p = S.plans.find((x) => x.id === o.pid);
    const t = newTrip({ title: p.title.trim(), start: o.st.a, end: o.st.b < o.st.a ? o.st.a : o.st.b });
    wishList(p).forEach((w) => t.spots.push(newSpot({ name: w, kind: 'sight', status: 'want' })));
    if (p.note || p.when) t.spots.push(newSpot({ name: '메모', kind: 'etc', status: 'seen', note: [p.when, p.note].filter(Boolean).join('\n') }));
    S.trips.push(t); S.plans = S.plans.filter((x) => x.id !== p.id); save();
    closeSheet(o); openTrip(t.id);
  },
  'reco-k': (el) => { const o = topSheet(); o.st.k = el.dataset.v; o.redraw(); },
  'reco-open': (el) => { closeSheet(topSheet()); openTrip(el.dataset.id); },
  // 여행 넣기
  'add-past': (el) => { const o = topSheet(); o.st.past = el.dataset.v === '1'; if (!o.st.past) { o.st.a = D.str(D.add(D.today(), 30)); o.st.b = D.str(D.add(D.today(), 33)); } else { o.st.a = D.str(D.add(D.today(), -7)); o.st.b = D.str(D.add(D.today(), -3)); } o.redraw(); },
  'add-go': () => {
    const o = topSheet(), st = o.st;
    if (!st.past) {
      if (!st.title.trim()) { toast('여행 이름을 넣어 주세요'); return; }
      const t = newTrip({ title: st.title.trim(), start: st.a, end: st.b < st.a ? st.a : st.b });
      if (st.code || st.from) { const f = newSpot({ name: st.code ? st.code.toUpperCase() : '항공편', kind: 'flight', status: 'fixed', start: `${st.a}T09:00`, end: null, code: st.code.toUpperCase(), from: st.from.toUpperCase(), to: st.to.toUpperCase() }); t.spots.push(f); }
      S.trips.push(t); save(); closeSheet(o); openTrip(t.id); return;
    }
    pickFiles(async (files) => {
      st.err = ''; const shots = await P.scanFiles(files);
      const a = D.parse(st.a).getTime(), b = D.add(D.parse(st.b), 1).getTime(), list = shots.filter((s) => s.at >= a && s.at < b);
      if (!list.length) { st.err = `그 날짜에 찍은 사진이 없어요 (고른 사진 ${shots.length}장)`; o.redraw(); return; }
      closeSheet(o);
      withConsent(async (useAI) => { const t = await runImport(list, { title: st.title.trim(), start: a, end: D.parse(st.b).getTime(), useAI }); if (t) openTrip(t.id, true); });
    });
  },
  'aft-sim': (el) => { const o = topSheet(); getTrip(o.tid).keepSimilar = el.dataset.v === '1'; save(); o.redraw(); },
  'aft-add': () => { const o = topSheet(), id = o.tid; closeSheet(o); setTimeout(() => addSpot(id), 300); },
  'aft-done': () => closeSheet(topSheet()),
  'cs-yes': () => topSheet().yes(), 'cs-no': () => topSheet().no(),
  // 꾸미기 · 설정
  'ds-tab': (el) => { const o = topSheet(); o.st.tab = +el.dataset.v; o.redraw(); },
  'ds-pick': (el) => { ls.set('hd.' + el.dataset.k2, el.dataset.v); topSheet().redraw(); render(); },
  'ds-done': (el) => { ls.set('doneStyle', el.dataset.v); topSheet().redraw(); render(); },
  'ds-off': (el) => { ls.del(el.dataset.v); topSheet().redraw(); },
  'ds-export': () => {
    const blob = new Blob([JSON.stringify({ app: 'trip-web', v: 1, at: new Date().toISOString(), ...S }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `여행한편-기록-${todayS()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  'ds-import': () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = async () => {
      try {
        const j = JSON.parse(await inp.files[0].text());
        if (!Array.isArray(j.trips)) throw 0;
        const have = new Set(S.trips.map((t) => t.id)), haveP = new Set(S.plans.map((p) => p.id));
        const nt = j.trips.filter((t) => !have.has(t.id)), np = (j.plans || []).filter((p) => !haveP.has(p.id));
        if (!(await ask({ q: '기록을 불러올까요?', m: `여행 ${nt.length}개 · 계획 ${np.length}개를 더해요. 이미 있는 것은 그대로 둬요.`, ok: '불러오기' }))) return;
        S.trips.push(...nt.map((t) => ({ ...newTrip(), ...t, spots: (t.spots || []).map((s) => ({ ...newSpot(), ...s })) }))); S.plans.push(...np); Object.assign(S.meta, j.meta || {}); save();
        toast(`여행 ${nt.length}개 · 계획 ${np.length}개를 불러왔어요`); topSheet()?.redraw(); render();
      } catch { toast('여행한편 기록 파일이 아니에요'); }
    };
    inp.click();
  },
  guide: () => guideSheet(),
  info: (el) => infoSheet(el.dataset.v),
  'help-send': () => topSheet().send(),
  // 가족 · 친구와 같이 보기
  'sh-login': () => login(),
  'sh-logout': () => logoutAsk(),
  'sh-people': () => peopleSheet(),
  'sh-invite': () => { const o = topSheet(); o && o.invite && o.invite(); },
  'sh-invcopy': () => { const o = topSheet(); if (o && o.st && o.st.inv) copyText(inviteURL(o.st.inv.code), '초대 링크를 복사했어요. 카톡 · 문자에 붙여 넣어 보내요'); },
  'sh-invsend': async () => { const o = topSheet(); if (!o || !o.st || !o.st.inv) return; const url = inviteURL(o.st.inv.code); try { await navigator.share({ title: '여행한편 초대', text: `${SH.name || '가족'}님이 여행한편에서 여행을 같이 보자고 초대했어요`, url }); } catch (e) { if (!e || e.name !== 'AbortError') copyText(url); } },
  'sh-rel': (el) => { const r = REL(); r[el.dataset.id] = el.dataset.v; ls.set('trip.share.rel', JSON.stringify(r)); topSheet()?.redraw(); },
  'sh-unlink': async (el) => {
    if (!(await ask({ q: `${el.dataset.v}님과 연결을 끊을까요?`, m: '서로 이어진 사람 목록에서 빠져요. 이미 같이 보던 여행은 그 여행의 \'같이 볼 사람\'에서 따로 빼 주세요.', ok: '끊기', danger: true }))) return;
    try { const m = await fb(); await m.unlink(el.dataset.id); SH.links = (SH.links || []).filter((x) => x.id !== el.dataset.id); toast('연결을 끊었어요'); } catch (e) { toast(ERR[(await fb()).why(e)][0]); }
    topSheet()?.redraw();
  },
  'sh-delacct': () => deleteAccountFlow(),
  'sh-copyurl': () => copyText(location.href, '주소를 복사했어요. Safari 나 크롬 주소 칸에 붙여 넣어 주세요'),
  'sh-gotrips': () => { closeSheet(topSheet()); go('#/trips'); },
  sharepick: (el) => sharePickSheet(el.dataset.id),
  'sh-pick': (el) => { const o = topSheet(), v = el.dataset.v; o.st.sel.has(v) ? o.st.sel.delete(v) : o.st.sel.add(v); o.redraw(); },
  'sh-save': () => { const o = topSheet(); o.go([...o.st.sel]); },
  'sh-stop': () => { const o = topSheet(); o.go([]); },
  openshared: (el) => { SD.err = ''; go('#/shared/' + encodeURIComponent(el.dataset.id)); },
  sharedmenu: (el) => { const sid = el.dataset.id, d = SH.cache[sid]; openMenu(el, [
    { t: '새로 고침', icon: 'refresh', fn: async () => { delete SH.cache[sid]; render(); await loadShared(sid); } },
    { t: '이 여행 그만 보기', icon: 'eyeOff', fn: async () => {
      if (!(await ask({ q: '이 여행을 그만 볼까요?', m: `'${d ? d.title : ''}' 여행이 내 목록에서 빠져요. ${d ? d.ownerName : ''}님이 다시 고르면 또 볼 수 있어요.`, ok: '그만 보기', danger: true }))) return;
      try { const m = await fb(); await m.leaveShare(sid); delete SH.cache[sid]; SH.shared = (SH.shared || []).filter((x) => x.sid !== sid); toast('이 여행을 목록에서 뺐어요'); location.hash = '#/trips'; } catch (e) { toast(ERR[(await fb()).why(e)][0]); }
    } },
  ]); },
  'sv-day': (el) => { SD.day = +el.dataset.v; render(); },
  'sv-photo': (el) => sharedViewer(SD.sid, el.dataset.id, +el.dataset.v),
};
// ═════════════════════ 갈 여행 계획 (2026-12-13 문쌤: 후쿠오카 3박 4일 계획, 앱 PlanTrip.swift 와 같이) ═════════════════════
// 탑승권의 '항공편 없음' → 항공편 넣기 · '숙소 아직' → 숙소 넣기(1박 · 2박 … 한 번에)
// [일정 더하기] [가고 싶은 곳] [메모], 일정 · 가고 싶은 곳마다 ♡ 꼭 갈 곳(must), 꾹 눌러 끌어 순서 바꾸기(order), 시각 미정(noTime)
const plOrd = (a, b) => ((a.order || 0) - (b.order || 0)) || ((a.start || '9999') < (b.start || '9999') ? -1 : (a.start || '9999') > (b.start || '9999') ? 1 : 0);
const PL = {
  day: (t, i) => T.day(t, i).filter((s) => s.kind !== 'stay').sort(plOrd),
  undated: (t) => T.loose(t).filter((s) => s.status === 'fixed' || s.status === 'maybe' || s.kind === 'flight' || s.kind === 'stay').sort(plOrd),
  wants: (t) => { const u = new Set(PL.undated(t).map((s) => s.id)); return T.loose(t).filter((s) => !u.has(s.id)).sort(plOrd); },
  stays: (t) => t.spots.filter((s) => s.kind === 'stay' && s.start).sort((a, b) => a.start < b.start ? -1 : 1),
  flights: (t) => T.sorted(t).filter((s) => s.kind === 'flight' && s.start),
  out: (t) => { const f = PL.flights(t); return f.find((s) => s.start.slice(0, 10) === t.start) || f[0] || T.flight(t); },
  back: (t) => { const f = PL.flights(t), o = PL.out(t); return (t.end !== t.start && f.slice().reverse().find((s) => s !== o && s.start.slice(0, 10) === t.end)) || f.find((s) => s !== o) || null; },
  must: (t) => t.spots.filter((s) => s.must).length,
  nights: (s) => Math.max(1, D.days(D.parse(s.start), D.parse(s.end || s.start))),
  // 그날 밤 묵는 숙소 [숙소, 몇 박째, 모두]
  night: (t, i) => { const d = D.str(D.add(T.s(t), i)); return PL.stays(t).filter((s) => { const a = s.start.slice(0, 10), b = (s.end || s.start).slice(0, 10); return d >= a && (d < b || (a === b && d === a)); }).map((s) => [s, D.days(D.parse(s.start), D.parse(d)) + 1, PL.nights(s)]); },
  checkout: (t, i) => { const d = D.str(D.add(T.s(t), i)); return PL.stays(t).filter((s) => s.end && s.end.slice(0, 10) === d && s.start.slice(0, 10) < d); },
  renum: (list) => list.forEach((s, i) => { s.order = i + 1; }),
  place: (s, list) => { const l = list.filter((x) => x !== s); let at = l.length; if (!s.noTime && s.start) { const i = l.findIndex((x) => !x.noTime && x.start && x.start > s.start); if (i >= 0) at = i; } l.splice(at, 0, s); PL.renum(l); },
};
const hm2 = (s) => (s && s.start && !s.noTime ? D.hm(D.parse(s.start)) : '');

function planTrip(t) {
  const n = T.dayCount(t); if (TD.day >= n) TD.day = 0;
  const list = PL.day(t, TD.day), und = PL.undated(t), ws = PL.wants(t);
  const ins = PL.night(t, TD.day), outs = PL.checkout(t, TD.day);
  // 막연한 계획에서 넘어온 '메모' 일정 → 여행 메모로 (예전 방식)
  const old = !t.memo && T.loose(t).find((s) => s.name === '메모' && s.kind === 'etc' && !s.photoIDs.length);
  if (old) { t.memo = old.note; t.spots = t.spots.filter((x) => x !== old); save(); }
  const card = (s, act = 'editspot') => `<div class="pl-card ${s.must ? 'must' : ''}" data-drag="${s.id}" data-a="${act}" data-id="${s.id}" role="button" tabindex="0" aria-label="${esc(s.name)} 고치기">
    <span class="grip" aria-hidden="true"></span><span class="tm">${hm2(s)}</span><span class="ki" style="color:${s.kind === 'food' || s.kind === 'cafe' ? C.clay : C.sea}">${ic(KIND_IC[s.kind] || 'pin')}</span>
    <div class="grow"><b>${esc(s.name)}</b><div class="k">${esc([KINDS[s.kind], s.kind === 'flight' && s.code ? s.code : '', s.must ? '꼭 갈 곳' : ''].filter(Boolean).join(' · '))}</div>${s.note ? `<div class="memo">${esc(s.note)}</div>` : ''}</div>
    ${s.kind !== 'flight' ? `<button type="button" class="heart ${s.must ? 'on' : ''}" data-a="pl-must" data-id="${s.id}" aria-label="${s.must ? '꼭 갈 곳 빼기' : '꼭 갈 곳으로'}">${ic(s.must ? 'heartF' : 'heart')}</button>` : ''}</div>`;
  const want = (s) => `<div class="pl-want ${s.must ? 'must' : ''}" data-drag="${s.id}" data-a="editspot" data-id="${s.id}" role="button" tabindex="0" aria-label="${esc(s.name)} 고치기">
    <span class="grip" aria-hidden="true"></span><span class="ki" style="color:${s.kind === 'food' || s.kind === 'cafe' ? C.clay : C.sea}">${ic(KIND_IC[s.kind] || 'pin')}</span>
    <div class="grow"><b class="hand">${esc(s.name)}</b>${s.note ? `<div class="k">${esc(s.note)}</div>` : ''}</div>
    <button type="button" class="todate" data-a="pl-todate" data-id="${s.id}">${ic('calendar')}<span>일정에</span></button>
    <button type="button" class="heart ${s.must ? 'on' : ''}" data-a="pl-must" data-id="${s.id}" data-top="1" aria-label="${s.must ? '꼭 갈 곳 빼기' : '꼭 갈 곳으로'}">${ic(s.must ? 'heartF' : 'heart')}</button></div>`;
  return `<div class="navbar"><button type="button" class="round" data-a="back" aria-label="뒤로">${ic('chevL')}</button><div class="ttl">${esc(T.title(t))}</div><button type="button" class="round" data-a="tripmenu" data-id="${t.id}" aria-label="여행 메뉴">${ic('dots')}</button></div>
  <div class="stack plan-trip">
    ${boardingPass(t, false)}
    <div class="pl-tools">
      <button type="button" style="--c:${C.clay};--r:-1.2deg" data-a="pl-add" data-id="${t.id}">${ic('calendar')}<span>일정 더하기</span></button>
      <button type="button" style="--c:${C.pink};--r:.8deg" data-a="pl-wishgo">${ic('heart')}<span>가고 싶은 곳</span></button>
      <button type="button" class="ink" style="--c:${C.yel};--r:-.6deg" data-a="pl-memo" data-id="${t.id}">${ic('pencil')}<span>${t.memo ? '메모 고치기' : '메모'}</span></button>
    </div>
    ${shareTag(t)}
    ${t.summary ? `<div class="ainote">${tape(C.mint2, 46, 18, 'right:18px;top:-9px;transform:rotate(4deg)')}<div class="k">AI 도우미 한 줄</div><div class="t">${esc(t.summary)}</div></div>` : ''}
    ${t.memo ? `<button type="button" class="pl-memo" data-a="pl-memo" data-id="${t.id}">${tape(C.pink, 54, 18, 'left:50%;margin-left:-27px;top:-9px;transform:rotate(-5deg)')}<span class="k">여행 메모</span><span class="t">${esc(t.memo)}</span></button>` : ''}
    <div>
      <div class="daytabs ${n <= 4 ? 'wide' : ''}" role="tablist">${Array.from({ length: n }, (_, i) => `<button type="button" role="tab" aria-selected="${TD.day === i}" class="${TD.day === i ? 'on' : ''}" style="--c:${DCOL[i % 5]}" data-a="day" data-v="${i}"><b>${i + 1}일</b><span>${D.f(D.add(T.s(t), i), 'M.d E')}</span></button>`).join('')}</div>
      <div class="pl-day">
        ${outs.map((s) => `<button type="button" class="pl-stay out" data-a="pl-stay" data-id="${t.id}">${ic('bed')}<span>${D.hm(D.parse(s.end))} 체크아웃 · ${esc(s.name)}</span>${ic('chevR')}</button>`).join('')}
        ${ins.map(([s, k, all]) => `<button type="button" class="pl-stay" data-a="pl-stay" data-id="${t.id}">${ic('bed')}<span>오늘 밤 숙소 · ${esc(s.name)}${all > 1 ? `  (${all}박 중 ${k}박째)` : ''}</span>${ic('chevR')}</button>`).join('')}
        ${!list.length && !ins.length && !outs.length ? '<p class="sub mute" style="margin:4px 0">이 날은 아직 비어 있어요.</p>' : ''}
        <div class="pl-list" data-list="day">${list.map(card).join('')}</div>
        <button type="button" class="pl-dash" data-a="pl-add" data-id="${t.id}">${ic('plus')} ${TD.day + 1}일째에 일정 더하기</button>
        ${list.length > 1 ? '<p class="cap2 mute" style="margin:0">꾹 눌러 위아래로 끌면 순서가 바뀌어요.</p>' : ''}
      </div>
    </div>
    ${und.length ? `<div class="stack s10">${label2('날짜 미정 일정 (눌러서 날짜를 정해요)', C.mint2)}<div class="pl-list" data-list="und">${und.map((s) => card(s, 'pl-todate')).join('')}</div></div>` : ''}
    <div class="stack s10" id="pl-wish">${label2('가고 싶은 곳 (♡ 꼭 갈 곳은 위로)', C.pink)}
      <div class="addidea pl-wishin"><input placeholder="가고 싶은 곳 이름 (예: 이치란 본점)" data-in="plwish" data-enter="pl-wishadd" data-id="${t.id}" aria-label="가고 싶은 곳" maxlength="60"><button type="button" data-a="pl-wishadd" data-id="${t.id}" disabled>적기</button></div>
      ${ws.length ? `<div class="pl-list" data-list="want">${ws.map(want).join('')}</div><p class="cap2 mute" style="margin:0">꾹 눌러 끌면 순서 바꾸기 · '일정에'를 누르면 날짜를 정해요.</p>` : '<p class="foot mute" style="margin:0">생각나는 곳을 이름만 빨리 적어 두세요. 엔터를 누르면 이어서 하나 더 적어요.</p>'}
    </div>
    ${T.outside(t).length ? `<div class="stack s10">${label2('여행 날짜 밖 일정 (눌러서 날짜를 고쳐요)')}${T.outside(t).map((s) => spotRow(t, s)).join('')}</div>` : ''}
  </div>`;
}

// 창 위 손글씨 제목
const plHead = (t, color) => `<div style="padding:2px 4px 2px">${handTitle(t, color, 30)}</div>`;
const tm = (s) => (s ? s.slice(11, 16) : '');
const withTime = (day, hhmm) => `${day}T${hhmm || '12:00'}`;

// ✈︎ 항공편 넣기 (가는 편 · 오는 편)
function flightSheet(tid) {
  const t = getTrip(tid); if (!t) return;
  const o0 = PL.out(t), b0 = PL.back(t), two = t.start !== t.end;
  const leg = (s, h) => ({ code: s ? s.code : '', from: s ? s.from : '', to: s ? s.to : '', dep: s && s.start ? tm(s.start) : `${pad(h)}:00`, arr: s && s.end ? tm(s.end) : `${pad(h + 1)}:30`, id: s ? s.id : '', del: false, touched: false });
  const st = { go: leg(o0, 9), bk: leg(b0 && b0 !== o0 ? b0 : null, 18) };
  const m = {};   // data-k 는 평평한 이름: go_code · bk_dep …
  ['go', 'bk'].forEach((k) => ['code', 'from', 'to', 'dep', 'arr'].forEach((f) => Object.defineProperty(m, `${k}_${f}`, { get: () => st[k][f], set: (v) => { st[k][f] = v; if (f === 'dep' || f === 'arr') st[k].touched = true; }, enumerable: true })));
  const box = (k, title, day, color) => {
    const l = st[k], over = l.arr && l.dep && l.arr < l.dep;
    return `<div style="opacity:${l.del ? .45 : 1}">${pbox(`${title} · ${D.f(D.parse(day), 'M.d E')}`, color, `
      <input class="field sans up" data-k="${k}_code" value="${esc(l.code)}" placeholder="편명 (예: KE787)" autocapitalize="characters" maxlength="10">
      <div class="row pl-times"><label class="pl-time"><span>출발 시각</span><input type="time" data-k="${k}_dep" value="${l.dep}"></label><span class="mute">${ic('plane')}</span><label class="pl-time"><span>도착 시각 ${over ? `<b style="color:${C.clay}">+1일</b>` : ''}</span><input type="time" data-k="${k}_arr" value="${l.arr}"></label></div>
      <div class="row"><input class="field sans up" data-k="${k}_from" value="${esc(l.from)}" placeholder="출발 공항 (${k === 'go' ? 'ICN' : st.go.to || 'FUK'})" maxlength="8"><input class="field sans up" data-k="${k}_to" value="${esc(l.to)}" placeholder="도착 공항 (${k === 'go' ? 'FUK' : st.go.from || 'ICN'})" maxlength="8"></div>
      <div class="cap2 mute">공항은 몰라도 괜찮아요.</div>
      ${l.id ? `<button type="button" class="hand" style="${fz(18)};color:${C.clay};align-self:flex-start" data-a="fl-del" data-v="${k}">${l.del ? '지우지 않기' : '이 편 지우기'}</button>` : ''}`)}</div>`;
  };
  const apply = (k, day, name, dfFrom, dfTo) => {
    const l = st[k];
    if (l.del) { if (l.id) t.spots = t.spots.filter((x) => x.id !== l.id); return; }
    if (!(l.touched || l.id || l.code.trim() || l.from.trim() || l.to.trim())) return;
    let s = l.id && t.spots.find((x) => x.id === l.id);
    if (!s) { s = newSpot({ kind: 'flight', status: 'fixed' }); t.spots.push(s); }
    s.code = l.code.trim().toUpperCase(); s.from = (l.from.trim() || dfFrom).toUpperCase(); s.to = (l.to.trim() || dfTo).toUpperCase();
    s.start = withTime(day, l.dep || '09:00');
    s.end = l.arr && l.arr < (l.dep || '') ? withTime(D.str(D.add(D.parse(day), 1)), l.arr) : withTime(day, l.arr || l.dep);
    s.noTime = false;
    s.name = s.from && s.to ? `${name} ${s.from} → ${s.to}` : name;
    PL.place(s, PL.day(t, D.days(T.s(t), D.parse(day))));
  };
  const o = openSheet({
    title: '항공편', tape: C.mint2, showTitle: false, left: null,
    right: { t: '저장', strong: true, fn: () => o.save() },
    model: () => m,
    render: () => `<div class="stack">${plHead('항공편', C.mint2)}
      <p class="foot mute" style="margin:0">편명과 시각만 넣으면 돼요. 날짜는 가는 날 · 오는 날에 맞춰 일정에 들어가요.</p>
      ${box('go', '가는 편', t.start, C.yel)}${two ? box('bk', '오는 편', t.end, C.pink) : ''}
      ${pbtn('저장하기', 'plane', C.sea, 'fl-save')}</div>`,
    onInput: (k) => { if (/_(dep|arr)$/.test(k)) o.redraw(); },
  });
  o.st = st;
  o.save = () => { apply('go', t.start, '가는 편', '', ''); if (two) apply('bk', t.end, '오는 편', st.go.to.trim(), st.go.from.trim()); save(); o.close(); toast('항공편을 넣었어요'); };
}

// 🛏 숙소 넣기 (이름 · 체크인 · 1박 2박 …, 나눠 묵기도)
function staySheet(tid) {
  const t = getTrip(tid); if (!t) return;
  const tripN = Math.max(1, D.days(T.s(t), T.e(t)));
  const st = { edit: '', name: '', ci: t.start, n: 1 };
  const maxN = () => Math.max(1, D.days(D.parse(st.ci), T.e(t)));
  const reset = () => {
    st.edit = ''; st.name = '';
    const free = Array.from({ length: tripN }, (_, i) => i).filter((i) => !PL.night(t, i).length);
    const first = free.length ? free[0] : 0; let n = 1; while (free.includes(first + n)) n++;
    st.ci = D.str(D.add(T.s(t), first)); st.n = Math.min(n, maxN());
  };
  reset();
  const o = openSheet({
    title: '숙소', tape: C.mint2, showTitle: false, left: null,
    right: { t: '다 했어요', strong: true, fn: () => o.close() },
    model: () => st,
    render: () => {
      const stays = PL.stays(t), lastIn = D.str(D.add(T.s(t), Math.max(0, tripN - 1)));
      const free = Array.from({ length: tripN }, (_, i) => i).filter((i) => !PL.night(t, i).some(([s]) => s.id !== st.edit)).length;
      const co = D.add(D.parse(st.ci), st.n);
      return `<div class="stack">${plHead('숙소', C.mint2)}
        ${stays.length ? pbox('넣은 숙소', C.sea35, stays.map((s) => `<div class="pl-stayrow ${st.edit === s.id ? 'on' : ''}"><button type="button" class="grow" data-a="st-edit" data-v="${s.id}">${ic('bed')}<span><b class="hand">${esc(s.name)}</b><small>${D.f(D.parse(s.start), 'M.d E')} ~ ${D.f(D.parse(s.end || s.start), 'M.d E')} · ${PL.nights(s)}박</small></span></button><button type="button" class="del" data-a="st-del" data-v="${s.id}" aria-label="${esc(s.name)} 지우기">${ic('trash')}</button></div>`).join(''), '누르면 고치고, 휴지통으로 지워요.') : ''}
        ${pbox(st.edit ? '숙소 고치기' : stays.length ? '숙소 하나 더' : '어디서 묵어요?', C.yel, `
          <input class="field" data-k="name" value="${esc(st.name)}" placeholder="숙소 이름 (예: 호텔 닛코 후쿠오카)" maxlength="60">
          <div class="row"><label class="datetile"><div class="l">체크인</div><div class="d hand">${D.f(D.parse(st.ci), 'M.d')}</div><div class="cap2 mute">${D.days(T.s(t), D.parse(st.ci)) + 1}일째 · ${D.f(D.parse(st.ci), 'E')}</div><input type="date" value="${st.ci}" min="${t.start}" max="${lastIn}" data-k="ci" aria-label="체크인 날"></label>
          <span class="mute">${ic('arrowR')}</span><div class="datetile" style="cursor:default"><div class="l">체크아웃</div><div class="d hand" style="color:${C.sea}">${D.f(co, 'M.d')}</div><div class="cap2 mute">${D.f(co, 'E')}</div></div></div>
          <div class="hand" style="${fz(18)}">며칠 묵어요?</div>
          <div class="pl-nights">${Array.from({ length: maxN() }, (_, i) => `<button type="button" class="${st.n === i + 1 ? 'on' : ''}" data-a="st-n" data-v="${i + 1}">${i + 1}박</button>`).join('')}</div>
          ${pbtn(st.edit ? '고친 대로 저장' : `${st.n}박 숙소 넣기`, 'bed', C.sea, 'st-save')}
          ${st.edit ? `<button type="button" class="hand" style="${fz(18)};color:${C.sea};align-self:center" data-a="st-new">새 숙소 넣기로</button>` : ''}`, "체크인 날과 몇 박인지만 고르면 그 밤마다 일정에 '숙소'로 보여요. 두 번 넣지 않아도 돼요.")}
        <p class="foot b" style="margin:0;color:${free ? C.mute : C.sea}">${free ? `숙소가 없는 밤이 ${free}박 남았어요. 숙소를 나눠 묵으면 하나 더 넣어요.` : '모든 밤의 숙소가 정해졌어요.'}</p></div>`;
    },
    onInput: (k) => { if (k === 'ci') { st.n = Math.min(st.n, maxN()); o.redraw(); } },
  });
  o.st = st; o.reset = reset; o.trip = t;
}

// 📝 여행 메모
function memoSheet(tid) {
  const t = getTrip(tid); if (!t) return;
  if (t.memo == null) t.memo = '';
  const o = openSheet({
    title: '여행 메모', tape: C.yel, showTitle: false, left: null,
    right: { t: '다 했어요', strong: true, fn: () => o.close() },
    model: () => t,
    render: () => `<div class="stack">${plHead('여행 메모', C.yel)}
      ${pbox('적어 둘 것', C.pink, `<textarea class="field" rows="7" data-k="memo" placeholder="예: 엔화 3만 엔 환전&#10;포켓 와이파이 공항에서 받기&#10;이치란 본점은 줄이 길어요" maxlength="2000">${esc(t.memo)}</textarea>`, '준비물 · 예약 번호 · 환전 · 같이 갈 사람에게 할 말. 일정마다 메모는 그 일정을 눌러 적어요.')}
      ${pbtn('다 적었어요', 'check', C.sea, 'pl-close')}</div>`,
    mount: (el, first) => { if (first && !t.memo) setTimeout(() => { const x = $('textarea', el); if (x) x.focus(); }, 300); },
  });
}

// ＋ 일정 더하기 (날짜 고르기 + 날짜 미정) · 가고 싶은 곳 → 일정으로
const PA_KINDS = ['sight', 'food', 'cafe', 'shop', 'move', 'etc'];
function planAddSheet(tid, day, fromId) {
  const t = getTrip(tid); if (!t) return;
  const from = fromId ? t.spots.find((x) => x.id === fromId) : null;
  const st = { name: '', kind: 'sight', day: Math.min(Math.max(0, day || 0), T.dayCount(t) - 1), hasTime: false, time: '10:00', note: '', must: false, added: 0 };
  if (from) {
    Object.assign(st, { name: from.name, note: from.note || '', must: !!from.must });
    if (from.kind !== 'flight' && from.kind !== 'stay') st.kind = from.kind;
    if (from.start) { st.day = Math.max(0, Math.min(T.dayCount(t) - 1, D.days(T.s(t), D.parse(from.start)))); st.hasTime = !from.noTime; st.time = tm(from.start); }
  }
  const o = openSheet({
    title: from ? '일정에 넣기' : '일정 더하기', tape: C.yel, showTitle: false, left: null,
    right: { t: '넣기', strong: true, fn: () => o.save(true) },
    model: () => st,
    render: () => `<div class="stack">${plHead(from ? '일정에 넣기' : '일정 더하기', C.yel)}
      ${pbox('어디 · 무엇', C.yel, `<input class="field" data-k="name" data-enter="pa-enter" value="${esc(st.name)}" placeholder="예: 다자이후 텐만구" maxlength="60">
        <div class="kinds">${PA_KINDS.map((k) => `<button type="button" class="${st.kind === k ? 'on' : ''}" data-a="pa-kind" data-v="${k}">${ic(KIND_IC[k])}<span>${KINDS[k]}</span></button>`).join('')}</div>`)}
      ${pbox('언제', C.mint2, `<div class="pl-days">${Array.from({ length: T.dayCount(t) }, (_, i) => `<button type="button" class="${st.day === i ? 'on' : ''}" style="--c:${DCOL[i % 5]}" data-a="pa-day" data-v="${i}"><b>${i + 1}일</b><span>${D.f(D.add(T.s(t), i), 'M.d E')}</span></button>`).join('')}<button type="button" class="none ${st.day == null ? 'on' : ''}" data-a="pa-day" data-v="x"><b>날짜</b><span>미정</span></button></div>
        ${st.day != null ? `<label class="toggle"><input type="checkbox" data-a="pa-time" ${st.hasTime ? 'checked' : ''}><span class="hand" style="${fz(19)}">시각 정하기</span></label>${st.hasTime ? `<label class="pl-time" style="max-width:180px"><span>몇 시에</span><input type="time" data-k="time" value="${st.time}"></label>` : ''}` : ''}`, st.day == null ? '날짜 미정 일정으로 모아 두었다가, 정해지면 눌러서 날짜를 넣어요.' : '')}
      ${pbox('메모', C.pink, `<textarea class="field sans" rows="2" data-k="note" placeholder="예약 번호 · 영업시간 · 꼭 먹을 것" maxlength="300">${esc(st.note)}</textarea>`)}
      <button type="button" class="pl-mustbtn ${st.must ? 'on' : ''}" data-a="pa-must">${ic(st.must ? 'heartF' : 'heart')}<span>${st.must ? '꼭 갈 곳이에요' : '꼭 갈 곳으로 하트'}</span></button>
      ${pbtn(from ? '이대로 넣기' : '일정에 넣기', 'check', C.clay, 'pa-save')}
      ${from ? '' : `<button type="button" class="hand" style="${fz(19)};color:${C.sea};height:40px;width:100%" data-a="pa-more">${st.added ? `넣고 하나 더 (지금까지 ${st.added}개)` : '넣고 하나 더'}</button>`}</div>`,
    mount: (el, first) => { if (first && !from) setTimeout(() => { const x = $('input[data-k="name"]', el); if (x) x.focus(); }, 300); },
  });
  o.st = st;
  o.save = (close) => {
    const name = st.name.trim(); if (!name) { toast('어디인지 이름을 적어 주세요'); const x = $('input[data-k="name"]', o.el); if (x) x.focus(); return; }
    let s = from;
    if (!s) { s = newSpot({ kind: st.kind, status: 'fixed' }); t.spots.push(s); }
    s.name = name; if (s.kind !== 'flight' && s.kind !== 'stay') s.kind = st.kind;
    s.note = st.note; s.must = st.must;
    if (['seen', 'want', 'visited'].includes(s.status)) s.status = 'fixed';
    if (st.day != null) {
      const d = D.str(D.add(T.s(t), st.day));
      s.noTime = !st.hasTime; s.start = withTime(d, st.hasTime ? st.time : '12:00');
      if (!from || !s.end || s.end < s.start) s.end = s.start;
      PL.place(s, PL.day(t, st.day));
      TD.day = st.day;
    } else {
      s.start = null; s.end = null; s.noTime = false;
      s.order = Math.max(0, ...PL.undated(t).filter((x) => x !== s).map((x) => x.order || 0)) + 1;
    }
    save();
    if (close) { o.close(); return; }
    st.added++; st.name = ''; st.note = ''; st.must = false; st.kind = 'sight';
    if (st.hasTime) { const [h, mm] = st.time.split(':').map(Number); st.time = `${pad(Math.min(23, h + 2))}:${pad(mm)}`; }
    o.redraw(); render(); setTimeout(() => { const x = $('input[data-k="name"]', o.el); if (x) x.focus(); }, 30);
  };
}

// 꾹 눌러 끌어 순서 바꾸기 (.pl-list 안 [data-drag])
const DRAG = { el: null, list: null, timer: 0, y0: 0, x0: 0, on: false, moved: false };
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest && e.target.closest('.pl-list [data-drag]');
  if (!el || e.target.closest('.heart,.todate') || e.button > 0) return;
  DRAG.el = el; DRAG.list = el.parentElement; DRAG.y0 = e.clientY; DRAG.x0 = e.clientX; DRAG.on = false; DRAG.moved = false;
  clearTimeout(DRAG.timer);
  DRAG.timer = setTimeout(() => { if (!DRAG.el) return; DRAG.on = true; DRAG.el.classList.add('lift'); DRAG.list.classList.add('dragging'); if (navigator.vibrate) navigator.vibrate(10); }, e.pointerType === 'mouse' ? 250 : 380);
});
document.addEventListener('pointermove', (e) => {
  if (!DRAG.el) return;
  if (!DRAG.on) { if (Math.abs(e.clientY - DRAG.y0) > 8 || Math.abs(e.clientX - DRAG.x0) > 8) { clearTimeout(DRAG.timer); DRAG.el = null; } return; }
  e.preventDefault();
  const sibs = [...DRAG.list.querySelectorAll(':scope > [data-drag]')].filter((x) => x !== DRAG.el);
  const after = sibs.find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
  if (after !== DRAG.el.nextElementSibling) { DRAG.list.insertBefore(DRAG.el, after || null); DRAG.moved = true; }
});
document.addEventListener('touchmove', (e) => { if (DRAG.on) e.preventDefault(); }, { passive: false });
const dragEnd = () => {
  clearTimeout(DRAG.timer);
  if (DRAG.el && DRAG.on) {
    const ids = [...DRAG.list.querySelectorAll(':scope > [data-drag]')].map((x) => x.dataset.drag);
    const t = getTrip(route().id);
    if (t && DRAG.moved) { ids.forEach((id, i) => { const s = t.spots.find((x) => x.id === id); if (s) s.order = i + 1; }); save(); }
    DRAG.el.classList.remove('lift'); DRAG.list.classList.remove('dragging');
    DRAG.skip = Date.now();   // 끌고 난 뒤 눌림으로 일정 창이 뜨지 않게
    setTimeout(render, 0);
  }
  DRAG.el = null; DRAG.on = false;
};
document.addEventListener('pointerup', dragEnd);
document.addEventListener('pointercancel', dragEnd);
document.addEventListener('click', (e) => { if (DRAG.skip && Date.now() - DRAG.skip < 400 && e.target.closest && e.target.closest('.pl-list')) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.pl-list [data-drag]')) e.preventDefault(); });
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset && el.dataset.in === 'plwish') { const b = el.parentElement.querySelector('button'); if (b) b.disabled = !el.value.trim(); }
});

// ── 계획 탭 (2026-12-13 문쌤: "계획이 디자인이 별론데" → 탑승권 표 · 빈 표 · 색 메모지)
const NT = { open: false };
const IW = { open: false };
const PCOL = [C.mint, C.clay, C.blue, C.pink, C.olive];
function planPass(t, i) {
  const f = PL.out(t), n = D.days(new Date(), T.s(t)), c = PCOL[i % PCOL.length], mc = PL.must(t), ns = PL.stays(t).length, nf = PL.flights(t).length;
  const chip = (txt, icon, on) => `<span class="ch ${on ? 'on' : ''}">${ic(icon)}${esc(txt)}</span>`;
  return `<button type="button" class="ppass" style="--c:${c};--r:${i % 2 ? .7 : -.8}deg" data-a="opentrip" data-id="${t.id}">
    ${tape(C.yel, 56, 18, 'left:18px;top:-9px;transform:rotate(-8deg)')}
    <span class="stamp" style="color:${c}"><b>${n > 0 ? `D-${n}` : '오늘'}</b><small>${D.f(T.s(t), 'M.d')}</small></span>
    <span class="nm">${esc(T.title(t))}</span><span class="dt">${D.f(T.s(t), 'yyyy.M.d E')} ~ ${D.f(T.e(t), 'M.d E')} · ${T.nights(t)}</span>
    <span class="route"><span><b>${esc(f && f.from ? f.from : '출발')}</b><small>${f && f.start ? `${D.md(D.parse(f.start))} ${D.hm(D.parse(f.start))}` : D.md(T.s(t))}</small></span><span class="dash">${ic('plane')}</span><span style="text-align:right"><b>${esc(f && f.to ? f.to : t.city || '도착')}</b><small>${D.md(T.e(t))}</small></span></span>
    <span class="cut"></span>
    <span class="chips">${chip(mc ? `꼭 갈 곳 ${mc}` : '꼭 갈 곳 아직', mc ? 'heartF' : 'heart', mc)}${chip(ns ? `숙소 ${ns}곳` : '숙소 아직', 'bed', ns)}${chip(nf ? `항공편 ${nf}` : '항공편 아직', 'plane', nf)}</span>
  </button>`;
}
function newTicket(first) {
  const o = OT.plan;
  if (!NT.open) return `<button type="button" class="nticket ${first ? 'first' : ''}" data-a="nt-open"><span class="plus">${ic('plus')}</span><span class="grow"><b class="hand">갈 여행 만들기</b><small>${first ? '아직 정한 여행이 없어요. 이름과 날짜만 넣으면 표가 생겨요.' : '이름과 날짜만 넣으면 표가 한 장 더 생겨요.'}</small></span></button>`;
  return `<section class="nticket open" data-ot="plan">
    <div class="row"><b class="hand grow" style="${fz(24)}">새 여행 표</b><button type="button" class="round sm" data-a="nt-close" aria-label="접기">${ic('x')}</button></div>
    <input class="name" placeholder="어디로 가요? (예: 후쿠오카)" value="${esc(o.name)}" data-in="otname" data-enter="nt-enter" aria-label="여행 이름" maxlength="40">
    <div class="row">${dateTile('가는 날', o.a, 'ot-a-plan', todayS(), '')}<span class="mute">${ic('plane')}</span>${dateTile('오는 날', o.b, 'ot-b-plan', o.a, '')}</div>
    <div class="hand" style="${fz(18)};color:${C.sea};text-align:center">${D.nights(D.parse(o.a), D.parse(o.b))}</div>
    <button type="button" class="pbtn go" style="--c:${C.sea}" data-a="otgo" data-v="plan" ${o.name.trim() ? '' : 'disabled'}>${ic('plane')}<span>여행 표 만들기</span></button>
  </section>`;
}
const NCOL = [C.yel, C.mint2, C.pink, '#CFE3F7', '#FFE0C2'];
const NTAPE = [C.pink, C.yel, C.mint2, 'rgba(240,128,90,.6)'];
function vPlan() {
  const plans = [...S.plans].sort((a, b) => b.made - a.made);
  const up = tripsAsc().filter((t) => t.end >= todayS());
  let sub = plans.length ? `가고 싶은 곳 ${plans.length}곳을 적어 두었어요` : '가고 싶은 곳을 적고, 날짜가 정해지면 여행으로';
  if (up.length) { const t = up[0], n = D.days(new Date(), T.s(t)); sub = n > 0 ? `${t.title || '다음 여행'}까지 D-${n}` : `${t.title || '여행'} 여행 중`; }
  const note = (p, n) => { const w = wishList(p); return `<button type="button" class="pnote" style="background:${NCOL[n % NCOL.length]};--r:${n % 2 ? -1.6 : 1.4}deg" data-a="editplan" data-id="${p.id}">${tape(NTAPE[n % NTAPE.length], 50, 16, `left:50%;margin-left:-25px;top:-8px;transform:rotate(${n % 2 ? -6 : 5}deg)`)}<span class="t">${esc(p.title)}</span>${p.when ? `<span class="w">${esc(p.when)}</span>` : ''}${w.slice(0, 3).map((x) => `<span class="l">· ${esc(x)}</span>`).join('')}${w.length > 3 ? `<span class="cap2 mute">외 ${w.length - 3}개</span>` : ''}</button>`; };
  const add = IW.open
    ? `<div class="pnote add open">${tape(C.mint2, 48, 16, 'left:50%;margin-left:-24px;top:-8px;transform:rotate(-6deg)')}<textarea rows="2" placeholder="어디 가고 싶어요?" data-in="idea" data-enter="addidea" aria-label="가고 싶은 곳" maxlength="60">${esc(newIdea)}</textarea><span class="row"><button type="button" class="hand mute" data-a="iw-close">그만</button><span class="grow"></span><button type="button" class="stick" data-a="addidea" ${newIdea.trim() ? '' : 'disabled'}>붙이기</button></span></div>`
    : `<button type="button" class="pnote add" data-a="iw-open" aria-label="가고 싶은 곳 적기">${tape(C.mint2, 48, 16, 'left:50%;margin-left:-24px;top:-8px;transform:rotate(-6deg)')}${ic('plus')}<b class="hand">적기</b><small>가고 싶은 곳</small></button>`;
  return `<header class="pl-head">${handTitle('계획', C.yel, 34)}<div class="hand mute" style="${fz(18)}">${esc(sub)}</div></header>
  <div class="stack s14">
    ${label2('날짜 정한 여행', C.mint2)}
    <div class="ppasses">${up.map(planPass).join('')}${newTicket(!up.length)}</div>
    <div style="padding-top:14px">${label2('언젠가 가고 싶은 곳 (날짜 없이)')}</div>
    <div class="pnotes">${add}${plans.map((p, n) => note(p, n + 1)).join('')}${!plans.length ? `<div class="pnote ghost" aria-hidden="true"><span class="t">아이슬란드 오로라</span><span class="w">내년 겨울</span><span class="l">· 블루라군 온천</span><span class="l">· 렌터카로 링로드</span><em>예시</em></div>` : ''}</div>
    ${!plans.length ? '<p class="foot mute" style="margin:0">생각나는 대로 적어 두었다가, 언제쯤 · 하고 싶은 것을 더하고, 날짜가 정해지면 여행으로 바꿔요.</p>' : ''}
  </div>`;
}
const focusSoon = (sel) => setTimeout(() => { const x = $(sel); if (x) { x.focus(); if (x.setSelectionRange) x.setSelectionRange(x.value.length, x.value.length); } }, 30);

Object.assign(A, {
  // 계획 탭
  'nt-open': () => { NT.open = true; render(); focusSoon('.nticket input.name'); },
  'nt-close': () => { NT.open = false; render(); },
  'nt-enter': (el) => { el.blur(); },
  'iw-open': () => { IW.open = true; render(); focusSoon('.pnote.add textarea'); },
  'iw-close': () => { IW.open = false; newIdea = ''; render(); },
  addidea: () => { const t = newIdea.trim(); if (!t) return; S.plans.push({ id: uid(), title: t, when: '', note: '', wishes: '', made: Date.now() }); newIdea = ''; save(); render(); if (IW.open) focusSoon('.pnote.add textarea'); },
  // 갈 여행 계획 화면
  'pl-flight': (el) => flightSheet(el.dataset.id),
  'pl-stay': (el) => staySheet(el.dataset.id),
  'pl-memo': (el) => memoSheet(el.dataset.id),
  'pl-add': (el) => planAddSheet(el.dataset.id, TD.day),
  'pl-todate': (el) => { const t = getTrip(route().id); if (t) planAddSheet(t.id, TD.day, el.dataset.id); },
  'pl-wishgo': () => { const w = $('#pl-wish'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => { const x = $('#pl-wish input'); if (x) x.focus({ preventScroll: true }); }, 350); },
  'pl-wishadd': (el) => {
    const t = getTrip(el.dataset.id), inp = $('#pl-wish input'); if (!t || !inp) return;
    const n = inp.value.trim(); if (!n) return;
    t.spots.push(newSpot({ name: n, kind: 'sight', status: 'want', order: Math.max(0, ...PL.wants(t).map((x) => x.order || 0)) + 1 }));
    save(); render(); focusSoon('#pl-wish input');   // 엔터면 이어서 하나 더
  },
  'pl-must': (el) => {
    const [t, s] = findSpot(el.dataset.id); if (!s) return;
    s.must = !s.must;
    if (s.must && el.dataset.top) { const l = PL.wants(t).filter((x) => x !== s); l.unshift(s); PL.renum(l); }   // 하트한 곳은 위로
    save(); render();
  },
  'pl-close': () => closeSheet(topSheet()),
  // 항공편 창
  'fl-save': () => topSheet().save(),
  'fl-del': (el) => { const o = topSheet(); o.st[el.dataset.v].del = !o.st[el.dataset.v].del; o.redraw(); },
  // 숙소 창
  'st-n': (el) => { const o = topSheet(); o.st.n = +el.dataset.v; o.redraw(); },
  'st-edit': (el) => { const o = topSheet(), s = o.trip.spots.find((x) => x.id === el.dataset.v); if (!s) return; Object.assign(o.st, { edit: s.id, name: s.name, ci: s.start.slice(0, 10), n: PL.nights(s) }); o.redraw(); },
  'st-new': () => { const o = topSheet(); o.reset(); o.redraw(); },
  'st-del': async (el) => { const o = topSheet(), s = o.trip.spots.find((x) => x.id === el.dataset.v); if (!s || !(await ask({ q: `'${s.name}' 숙소를 지울까요?`, ok: '지우기', danger: true }))) return; o.trip.spots = o.trip.spots.filter((x) => x !== s); save(); o.reset(); o.redraw(); },
  'st-save': () => {
    const o = topSheet(), st = o.st, t = o.trip, n = st.name.trim(); if (!n) { toast('숙소 이름을 적어 주세요'); return; }
    let s = st.edit && t.spots.find((x) => x.id === st.edit);
    if (!s) { s = newSpot({ kind: 'stay', status: 'fixed' }); t.spots.push(s); }
    s.name = n; s.kind = 'stay'; s.start = `${st.ci}T15:00`; s.end = `${D.str(D.add(D.parse(st.ci), st.n))}T11:00`;
    save(); toast(`${n} · ${st.n}박을 넣었어요`); o.reset(); o.redraw();
  },
  // 일정 더하기 창
  'pa-kind': (el) => { const o = topSheet(); o.st.kind = el.dataset.v; o.redraw(); },
  'pa-day': (el) => { const o = topSheet(); o.st.day = el.dataset.v === 'x' ? null : +el.dataset.v; o.redraw(); },
  'pa-time': (el) => { const o = topSheet(); o.st.hasTime = el.checked; o.redraw(); },
  'pa-must': () => { const o = topSheet(); o.st.must = !o.st.must; o.redraw(); },
  'pa-save': () => topSheet().save(true),
  'pa-more': () => topSheet().save(false),
  'pa-enter': (el) => { el.blur(); },
  spotmust: (el) => { const [, s] = findSpot(el.dataset.id); if (!s) return; s.must = !s.must; save(); topSheet().redraw(); },
});

function addSpot(tid) {
  const t = getTrip(tid); if (!t) return;
  const d = D.str(D.add(T.s(t), TD.id === tid && TD.day < T.dayCount(t) ? TD.day : 0));
  const s = newSpot({ name: '새 장소', kind: 'sight', status: t.end < todayS() ? 'visited' : 'fixed', start: `${d}T12:00`, end: `${d}T12:00` });
  t.spots.push(s); save(); render(); spotSheet(s.id);
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (!fn) return;
  if (el.type === 'checkbox') { fn(el, e); return; }
  e.preventDefault();
  fn(el, e);
});
document.addEventListener('keydown', (e) => {
  const el = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && el.getAttribute && el.getAttribute('role') === 'button' && el.dataset.a) { e.preventDefault(); el.click(); }
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && el.dataset && el.dataset.enter) { e.preventDefault(); A[el.dataset.enter] && A[el.dataset.enter](el, e); }
  if (e.key === 'Escape' && sheets.length && !$('.viewer') && !$('.ask-bg') && !$('.menu-bg') && !topSheet().locked) closeSheet(topSheet());
});
// 글 칸 (다시 그리지 않고 값만)
document.addEventListener('input', (e) => {
  const el = e.target, k = el.dataset && el.dataset.in;
  if (el.tagName === 'TEXTAREA') { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 120) + 'px'; }
  if (!k) return;
  if (k === 'chattext') { Chat.text = el.value; $$('[data-a="chatsend"]').forEach((b) => b.disabled = !canSend()); }
  if (k === 'idea') { newIdea = el.value; const b = $('[data-a="addidea"]'); if (b) b.disabled = !newIdea.trim(); }
  if (k === 'otname') { OT.plan.name = el.value; const b = $('[data-ot="plan"] .go'); if (b) b.disabled = !OT.plan.name.trim(); }
});
document.addEventListener('change', (e) => {
  const el = e.target, k = el.dataset && el.dataset.ch;
  if (!k) return;
  const v = el.value; if (!v && el.type === 'date') return;
  const fix = (o, a, b) => { if (o[b] < o[a]) o[b] = o[a]; };
  let m;
  if ((m = k.match(/^ot-(a|b)-(rec|plan)$/))) { OT[m[2]][m[1]] = v; fix(OT[m[2]], 'a', 'b'); render(); return; }
  if (k === 'donegroup') { ls.set('doneGroup', v); render(); return; }
  const o = topSheet(); if (!o) return;
  if (k === 'te-a' || k === 'te-b') { o.f[k === 'te-a' ? 'a' : 'b'] = v; fix(o.f, 'a', 'b'); o.redraw(); }
  if (k === 'pe-a' || k === 'pe-b') { o.st[k === 'pe-a' ? 'a' : 'b'] = v; fix(o.st, 'a', 'b'); o.redraw(); }
  if (k === 'add-a' || k === 'add-b') { o.st[k === 'add-a' ? 'a' : 'b'] = v; fix(o.st, 'a', 'b'); o.redraw(); }
});
// 넓은 화면: 사진을 AI 도우미 카드에 끌어다 놓기
document.addEventListener('dragover', (e) => { const c = e.target.closest && e.target.closest('[data-drop]'); if (c && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); c.classList.add('drop'); } });
document.addEventListener('dragleave', (e) => { const c = e.target.closest && e.target.closest('[data-drop]'); if (c && !c.contains(e.relatedTarget)) c.classList.remove('drop'); });
document.addEventListener('drop', (e) => { const c = e.target.closest && e.target.closest('[data-drop]'); if (!c) return; e.preventDefault(); c.classList.remove('drop'); const f = [...e.dataTransfer.files].filter((x) => /^image\//.test(x.type) || /\.(heic|heif)$/i.test(x.name)); if (f.length) aiFind(f); });

// 시험용 예시 여행 (주소 끝 ?demo=1, 여행이 하나도 없을 때만 · 앱 Demo.swift 와 같은 것)
function demo() {
  if (!/[?&]demo=1/.test(location.search) || S.trips.length) return;
  const now = D.today(), at = (d, h, m = 0) => `${D.str(d)}T${pad(h)}:${pad(m)}`;
  const past = [['오사카', '일본', -700, 3, [['도톤보리', 'sight', 34.6687, 135.5013], ['구로몬 시장', 'food', 34.6655, 135.5066], ['오사카성', 'sight', 34.6873, 135.5262]]],
    ['후쿠오카', '일본', -400, 2, [['나카스 포장마차', 'food', 33.5925, 130.4044], ['오호리 공원', 'sight', 33.5863, 130.3764]]],
    ['타이베이', '대만', -300, 3, [['시먼딩', 'shop', 25.0422, 121.5079], ['딘타이펑', 'food', 25.0336, 121.5299]]],
    ['오사카', '일본', -60, 4, [['유니버설 스튜디오', 'sight', 34.6654, 135.4323], ['우메다 스카이빌딩', 'sight', 34.7053, 135.4896]]]];
  for (const [city, country, off, nights, spots] of past) {
    const s = D.add(now, off), t = newTrip({ title: city, country, city, start: D.str(s), end: D.str(D.add(s, nights)), fromPhotos: true, photoCount: 60 + nights * 30 });
    spots.forEach((x, i) => t.spots.push(newSpot({ name: x[0], kind: x[1], status: 'visited', start: at(D.add(s, i), 11), end: at(D.add(s, i), 14), lat: x[2], lon: x[3], city, country })));
    S.trips.push(t);
  }
  S.trips[3].summary = '놀이공원과 야경으로 꽉 채운 오사카의 나흘'; S.trips[3].mates = '가족';
  S.trips[3].spots[0].note = '아침 일찍 줄 서서 탄 롤러코스터';
  const s = D.add(now, 12), t = newTrip({ title: '오사카', country: '일본', city: '오사카', start: D.str(s), end: D.str(D.add(s, 4)) });
  t.spots.push(newSpot({ name: 'KE723', kind: 'flight', status: 'fixed', start: at(s, 9, 10), end: at(s, 11), code: 'KE723', from: 'ICN', to: 'KIX' }));
  t.spots.push(newSpot({ name: '호텔 한큐 레스파이어', kind: 'stay', status: 'fixed', start: at(s, 15), end: at(D.add(s, 4), 11) }));
  [['도톤보리 라멘집', 'seen'], ['타코야키 가게', 'want'], ['디저트 카페', 'maybe'], ['유니버설 스튜디오', 'fixed'], ['교토 당일', 'fixed']].forEach(([n, st]) => t.spots.push(newSpot({ name: n, kind: /라멘|타코|카페/.test(n) ? 'food' : 'sight', status: st })));
  S.trips.push(t);
  S.plans.push({ id: uid(), title: '아이슬란드 오로라', when: '내년 겨울', note: '', wishes: '블루라군 온천\n오로라 투어\n렌터카로 링로드', made: Date.now() });
  save();
}

// ───── 시작 ─────
// 초대 링크 (#/friend/코드): 홈 위에 초대 창을 띄워요 (로그인 안 했으면 창 안에서 로그인)
function takeFriend() {
  const r = route(); if (r.p !== 'friend') return false;
  history.replaceState(null, '', location.pathname + location.search + '#/home');
  render();
  if (/^[A-Za-z0-9]{6,40}$/.test(r.id)) friendSheet(r.id); else toast('초대 링크가 잘렸어요. 주소를 다시 확인해 주세요');
  return true;
}
window.addEventListener('hashchange', () => { if (takeFriend()) return; render(); scrollTo(0, 0); });
demo();
// 들어가면 홈부터 (2026-12-13 문쌤): 주소에 다른 화면(#/map 등)이 남아 있어도 처음엔 홈
if (!takeFriend()) {
  if (route().p !== 'home') history.replaceState(null, '', location.pathname + location.search + '#/home');
  render();
}
// 전에 로그인했던 브라우저만 Firebase 를 미리 불러요 (같이 보는 여행 · 다시 올리기). 로그인 안 한 사람은 서버에 닿지 않아요
if (ls.get('trip.fb') === '1' || /[?&]fake=/.test(location.search)) fb().catch(() => {});
// 시험용: 주소 끝 ?open=rec|past|next|deco|settings|consent|chatconsent|add|reco|plan|spot|cover|info|help|guide|writing|people|sharepick|shared|trips|friend (화면 점검 · 앱의 -startTab 처럼)
(() => {
  const k = (location.search.match(/[?&]open=(\w+)/) || [])[1]; if (!k) return;
  const past = tripsAsc().filter((t) => t.end < todayS()).pop();
  const f = {
    rec: () => { planPick = false; render(); }, past: () => past && openTrip(past.id), next: () => { const n = tripsAsc().find((t) => t.start > todayS()); n && openTrip(n.id); }, deco: () => decoSheet(0), settings: () => decoSheet(1), consent: () => consentSheet('photos', () => {}, () => {}),
    chatconsent: () => consentSheet('chat', () => {}, () => {}), add: addSheet, reco: recoSheet, info: () => infoSheet('privacy'), help: helpSheet, guide: guideSheet,
    plan: () => S.plans[0] && planSheet(S.plans[0].id), spot: () => past && spotSheet(past.spots[0].id), cover: () => past && tripEditSheet(past.id),
    people: () => peopleSheet(), sharepick: () => { const p2 = tripsAsc().filter((t) => t.end < todayS()).pop(); p2 && (openTrip(p2.id), setTimeout(() => sharePickSheet(p2.id), 200)); },
    shared: () => go('#/shared/FAKEsid0000000000001'), trips: () => go('#/trips'), friend: () => friendSheet('Ab12Cd34Ef56'),
    writing: () => { showWriting(true, null); ui.stage(3); ui.found(248); ui.progress(.55); W.step = '후쿠오카 · 하카타역 이름을 찾는 중'; wDraw(); },
  }[k];
  if (f) setTimeout(f, 100);
})();
requestAnimationFrame(magicLoop);
window.__trip = { S, render, A };
