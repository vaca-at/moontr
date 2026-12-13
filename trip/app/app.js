// 여행한편 웹판 (2026-12-13) — 아이폰 앱(~/Documents/trip-ios, SwiftUI)의 화면 · 기능을 웹으로
// 탭: 여행 · 계획 · 홈(가운데) · 지도 · AI 도우미. 여행 하나 = 일기장(표지 · 날짜 색인 · 줄 공책)
// 저장: localStorage 'trip.data.v1' (여행 · 계획 · 사진 정보) + IndexedDB(사진 사본, photos.js). 로그인 없음
// 앱과 다른 점: 사진첩 대신 사진 파일을 골라요 · 애플 지도 대신 OpenStreetMap · 위젯 · 알림은 없어요
import * as P from './photos.js?v=20261213e';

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
}
const KINDS = { flight: '항공편', stay: '숙소', food: '식당', cafe: '카페', sight: '볼거리', shop: '가게', move: '이동', etc: '그 밖' };
const KIND_IC = { flight: 'plane', stay: 'bed', food: 'fork', cafe: 'cup', sight: 'camera', shop: 'bag', move: 'tram', etc: 'pin' };
const STATUS = { seen: '알아본 곳', want: '가고 싶은 곳', maybe: '후보', fixed: '확정', visited: '다녀옴' };
function newTrip(o) {
  return { id: uid(), title: '', country: '', city: '', start: D.str(D.today()), end: D.str(D.today()), made: Date.now(), fromPhotos: false, photoCount: 0, summary: '', mates: '', coverTall: false, coverX: 0.5, coverY: 0.4, coverID: '', finished: true, keepSimilar: false, oneSimilar: false, spots: [], ...o };
}
function newSpot(o) {
  return { id: uid(), name: '', kind: 'etc', status: 'seen', start: null, end: null, lat: null, lon: null, city: '', country: '', photoIDs: [], note: '', stars: 0, again: false, favIDs: [], hiddenIDs: [], photoMemo: {}, url: '', code: '', from: '', to: '', ...o };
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
  bg.innerHTML = `<div class="menu" role="menu" style="top:${r.bottom + 8}px;left:${left}px">${tape(C.yel, 58, 18, 'top:-9px;right:22px;transform:rotate(6deg)')}${items.map((it, i) => it === '-' ? '<hr>' : `<button type="button" role="menuitem" data-i="${i}">${ic(it.icon)}<span>${esc(it.t)}</span></button>`).join('')}</div>`;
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
  const cur = p === 'trip' ? '' : p;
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
  const f = T.flight(t), n = D.days(new Date(), T.s(t)), st = T.stay(t);
  const fs = f && f.start ? D.parse(f.start) : null, fe = f && f.end ? D.parse(f.end) : null;
  return `<${link ? `button type="button" data-a="opentrip" data-id="${t.id}"` : 'div'} class="pass">
    <div class="top"><span class="nm">${esc(T.title(t))} ${T.nights(t)}</span><span class="dd">${n > 0 ? `D-${n}` : n === 0 ? '오늘' : `${D.days(T.s(t), new Date()) + 1}일째`}</span></div>
    <div class="route"><div><div class="ap">${esc(f && f.from ? f.from : '출발')}</div><div class="cap" style="opacity:.85">${fs ? `${D.md(fs)} ${D.hm(fs)}` : D.md(T.s(t))}</div></div>
    <div class="dash">${ic('plane')}</div>
    <div style="text-align:right"><div class="ap">${esc(f && f.to ? f.to : '도착')}</div><div class="cap" style="opacity:.85">${fe ? D.hm(fe) : D.md(T.e(t))}</div></div></div>
    <div class="cut"></div>
    <div class="foot"><span>${esc(f && f.code ? f.code : '항공편 없음')}</span><span>${st ? `숙소 ${esc(st.name)}` : '숙소 아직'}</span><span>확정 ${T.count(t, 'fixed')}</span></div>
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
    ${years.map((y) => `<div class="year">${y}</div><div class="tickets">${past.filter((t) => t.start.startsWith(y)).map(ticket).join('')}</div>`).join('')}`;
}

// ───────── 계획 탭 (PlanTab) ─────────
let newIdea = '';
const ICOL = [C.yel, C.mint2, C.pink, C.paper];
function vPlan() {
  const plans = [...S.plans].sort((a, b) => b.made - a.made);
  const up = tripsAsc().filter((t) => t.end >= todayS());
  return `<h1 class="hand title-big" style="margin:0 0 14px">계획</h1>
  <div class="stack s14">
    ${label2('언젠가 가고 싶은 곳 · 날짜 없이')}
    <div class="addidea"><input placeholder="어디 가고 싶어요? (예: 아이슬란드 오로라)" value="${esc(newIdea)}" data-in="idea" data-enter="addidea" aria-label="가고 싶은 곳" maxlength="60"><button type="button" data-a="addidea" ${newIdea.trim() ? '' : 'disabled'}>적기</button></div>
    ${!plans.length ? '<p class="foot mute" style="margin:6px 0 0">가고 싶은 곳을 생각나는 대로 적어 두세요. 언제쯤 · 하고 싶은 것을 더해 두었다가, 날짜가 정해지면 여행으로 바꿔요.</p>' : ''}
    ${plans.length ? `<div class="ideas">${plans.map((p, n) => { const w = wishList(p); return `<button type="button" class="idea" style="background:${ICOL[n % 4]};transform:rotate(${n % 2 ? 1.2 : -1.5}deg)" data-a="editplan" data-id="${p.id}"><span class="t">${esc(p.title)}</span>${p.when ? `<span class="w">${esc(p.when)}</span>` : ''}${w.slice(0, 3).map((x) => `<span class="l">· ${esc(x)}</span>`).join('')}${w.length > 3 ? `<span class="cap2 mute">외 ${w.length - 3}개</span>` : ''}</button>`; }).join('')}</div>` : ''}
    <div style="padding-top:14px">${label2('날짜 정한 여행')}</div>
    ${up.length ? `<div class="tickets">${up.map(ticket).join('')}</div>` : ''}
    ${oneTrip('plan')}
  </div>`;
}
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
        ${pbox('한 줄 느낌', C.pink, `<textarea class="field" rows="2" data-k="note" placeholder="쓰고 싶을 때만" maxlength="300">${esc(s.note)}</textarea>`)}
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
    : [['device', '사진 원본 파일은 내 기기에 그대로 있어요. 작게 줄인 사본만 이 브라우저에 담아요'], ['home2', '여행 간 날 묶기는 이 브라우저 안에서 계산해요'], ['map', '장소 · 도시 이름은 사진 위치(좌표)로 OpenStreetMap(Nominatim)에 물어봐요. 지도 그림도 OpenStreetMap 에서 받아요'], ['sparkles', "AI 도우미는 처음 쓸 때 동의를 받아요. 동의하면 사진 정리 때 머문 곳마다 작게 줄인 사진 한 장 · 근처 장소 이름 · 날짜와 시각을, 대화창에서는 질문과 여행 요약을 여행한편 서버(Cloudflare)를 거쳐 Anthropic 의 AI 'Claude'에 보내요. 일정 · 답을 쓰는 데만 쓰고 서버에 저장하지 않아요"], ['num', '하루 쓸 수 있는 횟수를 세려고 이 브라우저에서 만든 무작위 번호만 함께 보내요'], ['help', '☰ › 문의하기에 쓴 글은 만든 선생님이 답하려고 문의함 서버에 남아요. AI 가 먼저 답해요. 이름 · 연락처는 적지 말아 주세요']];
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
    { t: '사진 · 개인정보 안내 · AI 동의', icon: 'lock', fn: () => infoSheet('privacy') }, { t: '문의하기', icon: 'help', fn: helpSheet },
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
    { t: '이 여행 지우기', icon: 'trash', fn: async () => { if (await ask({ q: `'${T.title(t)}' 여행을 지울까요?`, m: '이 여행의 일정 · 메모 · ♡ 와 이 브라우저에 담은 사진 사본이 모두 지워지고 되돌릴 수 없어요. 원본 사진 파일은 그대로예요.', ok: '여행 지우기', danger: true })) { S.trips = S.trips.filter((x) => x.id !== t.id); save(); gcPhotos(); location.hash = '#/trips'; } } },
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
};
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
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
demo();
// 들어가면 홈부터 (2026-12-13 문쌤): 주소에 다른 화면(#/map 등)이 남아 있어도 처음엔 홈
if (route().p !== 'home') history.replaceState(null, '', location.pathname + location.search + '#/home');
render();
// 시험용: 주소 끝 ?open=rec|past|next|deco|settings|consent|chatconsent|add|reco|plan|spot|cover|info|help|guide|writing (화면 점검 · 앱의 -startTab 처럼)
(() => {
  const k = (location.search.match(/[?&]open=(\w+)/) || [])[1]; if (!k) return;
  const past = tripsAsc().filter((t) => t.end < todayS()).pop();
  const f = {
    rec: () => { planPick = false; render(); }, past: () => past && openTrip(past.id), next: () => { const n = tripsAsc().find((t) => t.start > todayS()); n && openTrip(n.id); }, deco: () => decoSheet(0), settings: () => decoSheet(1), consent: () => consentSheet('photos', () => {}, () => {}),
    chatconsent: () => consentSheet('chat', () => {}, () => {}), add: addSheet, reco: recoSheet, info: () => infoSheet('privacy'), help: helpSheet, guide: guideSheet,
    plan: () => S.plans[0] && planSheet(S.plans[0].id), spot: () => past && spotSheet(past.spots[0].id), cover: () => past && tripEditSheet(past.id),
    writing: () => { showWriting(true, null); ui.stage(3); ui.found(248); ui.progress(.55); W.step = '후쿠오카 · 하카타역 이름을 찾는 중'; wDraw(); },
  }[k];
  if (f) setTimeout(f, 100);
})();
requestAnimationFrame(magicLoop);
window.__trip = { S, render, A };
