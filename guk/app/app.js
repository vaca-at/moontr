/* ============================================================
   1일1국 웹판 — 화면 · 기능 (아이폰 앱 guk-ios/Guk/*.swift 를 옮김, 2026-12-13)
   · 저장: 이 브라우저 localStorage (로그인 없음). 키 이름은 앱과 같게 (guk-store-v1 · guk-style · guk-talks-v1 …)
   · 화면 다섯: 0 홈 · 1 국 찾기 · 2 내 기록 · 3 장보기 · 4 국 도우미 (아래 막대, 앱 GukBar)
   · 창: 레시피 · 날짜 적기 · 날짜 고르기 · 국 도우미 · 문의하기 · 사용 설명서 (layer)
   · 서버: 국 도우미 guk-helper.bellachord.workers.dev (/ask · /sum), 문의하기 moontr-help.bellachord.workers.dev
   · 앱에만 있는 것(위젯 · WeatherKit · 길게 누르기 메뉴)은 웹에 맞게 바꿨어요: 날씨는 설정에서 켜면 Open-Meteo
   ============================================================ */
(function () {
'use strict';

// ── 저장 ──────────────────────────────────────────────
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const h = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 언즈체는 글자가 작게 보여서 앱처럼 크게 (작은 글씨일수록 더): Theme.swift unz()
const px = (s) => (s < 14 ? s * 1.1 + 3.4 : s * 1.34);
const F = (s) => `font-size:${px(s).toFixed(1)}px`;
const T = (s) => F(s * 1.08);

// ── 디자인 스타일 여덟 (Style.swift) ─────────────────────
const STYLES = {
  diary:    { name: '그림일기', icon: 'scribble', bg: 'D9F1F8', ink: '23395B', ink2: '55707F', main: '1F6FA0', soft: 'E2F5FA', recent: '지난 일기' },
  profile:  { name: '국 프로필', icon: 'person', bg: 'EEF5EF', ink: '22372D', ink2: '5C7266', main: '2C6A4C', soft: 'E1F0E4', recent: '요즘 만난 국', round: 1 },
  receipt:  { name: '영수증', icon: 'scroll', bg: 'D3DCE8', ink: '25304A', ink2: '5D6A82', main: '2F5490', soft: 'E6ECF5', recent: '지난 영수증' },
  calendar: { name: '일력', icon: 'calendar', bg: 'CBE6D4', ink: '22372D', ink2: '5C7266', main: '1F523A', soft: 'E1F0E4', recent: '뜯은 날' },
  sticker:  { name: '다꾸', icon: 'stickers', bg: 'F7F6FD', ink: '40366B', ink2: '766D9C', main: '6F5CBD', soft: 'EAE4FA', recent: '붙인 스티커', round: 1, deco: 1 },
  grid:     { name: '모눈 노트', icon: 'grid', bg: 'FFFDF5', ink: '23384A', ink2: '6B7C88', main: '2A72A8', soft: 'E9F6FB', recent: '지난 칸', deco: 1 },
  kraft:    { name: '크라프트', icon: 'clip', bg: 'D8BD97', ink: '3B2A18', ink2: '6E5638', main: '2A72A8', soft: 'F4E3C3', recent: '스크랩한 국', deco: 1 },
  pastel:   { name: '파스텔', icon: 'heartc', bg: 'E6F6FB', ink: '23384A', ink2: '5E7584', main: '2A72A8', soft: 'D5EFF7', recent: '모은 스티커', round: 1, deco: 1 },
};
let styleKey = STYLES[LS.get('guk-style', 'diary')] ? LS.get('guk-style', 'diary') : 'diary';
const ST = () => STYLES[styleKey];
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)},${a})`;
function applyTheme() {
  const s = ST(), r = document.documentElement.style;
  r.setProperty('--ink', '#' + s.ink); r.setProperty('--ink2', '#' + s.ink2);
  r.setProperty('--main', '#' + s.main); r.setProperty('--soft', '#' + s.soft);
  r.setProperty('--line', rgba(s.ink2, 0.15)); r.setProperty('--faint', rgba(s.ink2, 0.45));
  
}

// ── 그림 (SF Symbols 대신 직접 그린 선 그림) ──────────────
const P = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  house: '<path d="M3.5 11 12 4l8.5 7v8.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>',
  houseF: '<path fill="currentColor" d="M3.5 11 12 4l8.5 7v8.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z"/>',
  cart: '<path d="M2.5 4h2.3l2.4 11h11.3l2-8H6"/><circle cx="9.5" cy="19.3" r="1.4"/><circle cx="17" cy="19.3" r="1.4"/>',
  cartF: '<path d="M2.5 4h2.3l2.4 11h11.3l2-8H6" /><path fill="currentColor" d="M6 7h14.5l-2 8H7.2z"/><circle cx="9.5" cy="19.3" r="1.4" fill="currentColor"/><circle cx="17" cy="19.3" r="1.4" fill="currentColor"/>',
  cartPlus: '<path d="M2.5 4h2.3l2.4 11h11.3l2-8H6"/><circle cx="9.5" cy="19.3" r="1.4"/><circle cx="17" cy="19.3" r="1.4"/><path d="M13 8.3v4.4M10.8 10.5h4.4"/>',
  chat: '<path d="M4 4.5h9.5a2 2 0 0 1 2 2V11a2 2 0 0 1-2 2H8.5l-3 2.8V13H4a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/><path d="M18 8.5h2a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-1v2.8L16 17h-3a2 2 0 0 1-2-2v-.5"/><path d="M5.5 8h6M5.5 10.3h3.5"/>',
  chatF: '<path fill="currentColor" d="M4 4.5h9.5a2 2 0 0 1 2 2V11a2 2 0 0 1-2 2H8.5l-3 2.8V13H4a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2z"/><path d="M18 8.5h2a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-1v2.8L16 17h-3a2 2 0 0 1-2-2v-.5"/>',
  brush: '<path d="M20.5 3.5c-3 1.2-7.8 5.6-9.8 8.3l1.6 1.6c2.7-2 7.1-6.8 8.2-9.9z" fill="currentColor"/><path d="M9.6 13c-2.2-.2-3.8 1.3-4 3.4-.1 1.4-.8 2.3-2.1 2.8 3.6 1.5 7.6.2 8-3.1z" fill="currentColor"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/><circle cx="12" cy="12" r="6.4"/>',
  star: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  starF: '<path fill="currentColor" d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  chevL: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', chevR: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>', chevD: '<path d="M6 9.5l6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  checkC: '<circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none"/><path d="M7.6 12.3l3 3 5.8-6.3" stroke="#fff"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  sq: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/>',
  sqC: '<rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" stroke="none"/><path d="M7.5 12.3l3 3 6-6.4" stroke="#fff"/>',
  leaf: '<path fill="currentColor" stroke="none" d="M4.5 19.5C4.2 10.3 10 4.6 20 4.5c.3 9.6-5.6 15.4-14 15.1z"/><path d="M5 19.3 13 11" stroke="#fff" stroke-width="1.6"/>',
  basket: '<path d="M3 10h18l-2.2 9.5H5.2z"/><path d="M7.5 10 11 4.5M16.5 10 13 4.5M9 13.5v3M15 13.5v3M12 13.5v3"/>',
  down: '<path d="M10 14.5H5.2a2 2 0 0 1-2-2.3l1.1-6.1a2 2 0 0 1 2-1.6H14v10l-3.2 5.6a1.8 1.8 0 0 1-2-2.2z"/><path d="M14 4.5h4.5v10H14"/>',
  downF: '<path fill="currentColor" d="M10 14.5H5.2a2 2 0 0 1-2-2.3l1.1-6.1a2 2 0 0 1 2-1.6H14v10l-3.2 5.6a1.8 1.8 0 0 1-2-2.2z"/><path fill="currentColor" d="M14.5 4.5h4v10h-4z"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5"/>',
  pen: '<path d="M11 4H6a2.5 2.5 0 0 0-2.5 2.5v11.5A2.5 2.5 0 0 0 6 20.5h11.5A2.5 2.5 0 0 0 20 18v-5"/><path d="M18.3 3.2l2.5 2.5-9 9-3.4.9.9-3.4z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  up: '<path d="M12 19V5.5M6 11l6-6 6 6"/>',
  ext: '<path d="M7.5 16.5l9-9M9 7.5h7.5V15"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5M8 7h8"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.3 10.5V7.8a3.7 3.7 0 0 1 7.4 0v2.7"/>',
  heart: '<path fill="currentColor" stroke="none" d="M12 20.5s-8-4.8-8-10.4A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8 2.5c0 5.6-8 10.4-8 10.4z"/>',
  cloud: '<path d="M7 18.5h10.2a3.8 3.8 0 0 0 .3-7.6 5.5 5.5 0 0 0-10.5 1.3A3.2 3.2 0 0 0 7 18.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  save: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
  load: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.8"/><path d="M10.5 18.5h3"/>',
  scribble: '<path d="M14.5 4.5l4 4-8 8H6.5v-4z"/><path d="M3 20c2-1.5 3.5.8 5.5-.5"/>',
  person: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3.2"/><path d="M6.3 18.2a6.4 6.4 0 0 1 11.4 0"/>',
  scroll: '<path d="M6.5 3.5h11v17l-1.8-1.3-1.9 1.3-1.8-1.3-1.9 1.3-1.8-1.3-1.8 1.3z"/><path d="M9.5 8h5M9.5 11.5h5M9.5 15h3"/>',
  stickers: '<rect x="3.5" y="3.5" width="12.5" height="12.5" rx="3"/><path d="M8 20.5h9.5a3 3 0 0 0 3-3V8"/><path d="M9.7 6.8l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" fill="currentColor" stroke="none"/>',
  grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>',
  clip: '<path d="M16 7.5v8.5a4 4 0 0 1-8 0V6.3a2.6 2.6 0 0 1 5.2 0v9.2a1.2 1.2 0 0 1-2.4 0V8"/>',
  ramen: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M14.5 3 10 11.5M19 4.5l-6 7M7 9.5c1-1 2 1 3 0"/>',
  delivery: '<circle cx="6" cy="17.5" r="2.4"/><circle cx="18" cy="17.5" r="2.4"/><path d="M8.4 17.5h6.4l3-7.5h-3.3M6 15V11h5.5l2.2 4"/><rect x="3.5" y="5.5" width="6" height="4.5" rx="1"/>',
  eatout: '<circle cx="12.5" cy="12" r="6.3"/><circle cx="12.5" cy="12" r="3.3"/><path d="M3 4v5.5a1.5 1.5 0 0 0 3 0V4M4.5 9.5V20M21.5 4c-2 1-2.4 5-.6 6.4V20"/>',
  mealkit: '<path d="M3.5 8 12 4l8.5 4v9L12 21l-8.5-4z"/><path d="M3.5 8 12 12l8.5-4M12 12v9M7.7 6l8.5 4"/>',
  nosoup: '<path d="M3.5 12.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M6.3 12.5a5.7 4.2 0 0 1 11.4 0"/><path d="M9 3.5l1 4M15 3.5l-1 4"/>',
  away: '<rect x="4" y="8" width="16" height="12" rx="2.5"/><path d="M9 8V5.5h6V8M8.5 8v12M15.5 8v12"/>',
  heartc: '<circle cx="12" cy="12" r="9"/><path fill="currentColor" stroke="none" d="M12 16.3s-4-2.4-4-5.2a2.2 2.2 0 0 1 4-1.3 2.2 2.2 0 0 1 4 1.3c0 2.8-4 5.2-4 5.2z"/>',
};
const ski = (k, s = 22) => `<span style="color:var(--main);display:inline-flex">${I(k, s, 1.9)}</span>`;
const lab = (t, tape = '#FFD34D', size = 17) => `<span class="lab" style="--tape:${tape};${F(size)}">${t}</span>`;
const htitle = (t, tape = '#FFD34D', size = 27) => `<span class="htitle" style="--tape:${tape};${T(size)};line-height:1.25">${t}</span>`;
const TAPE = { yel: '#FFD34D', sky: '#8ED8EC', mint: '#9FDCC0', pink: '#FFB3C1', lilac: '#CDBDF2' };
const I = (n, s = 20, w = 2, st = '') => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${st ? ` style="${st}"` : ''}>${P[n] || ''}</svg>`;

// ── 날짜 (Model.swift Day) ───────────────────────────────
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const Day = {
  key(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
  get today() { return Day.key(new Date()); },
  date(k) { const p = String(k).split('-').map(Number); return p.length === 3 ? new Date(p[0], p[1] - 1, p[2]) : null; },
  add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); },
  label(d) { return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`; },
  diff(a, b) { return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); },
  near(d) { const n = Day.diff(new Date(), d); return n === 0 ? '오늘' : n === 1 ? '내일' : n === 2 ? '모레' : Day.label(d); },
  mood(d) { const m = d.getMonth() + 1; return [12, 1, 2].includes(m) ? '뜨끈한 국물이 생각나는 겨울' : [3, 4, 5].includes(m) ? '봄나물이 향긋한 봄' : [6, 7, 8].includes(m) ? '시원한 국이 좋은 여름' : '무 · 배추가 달아지는 가을'; },
  mon(d) { return (d.getDay() + 6) % 7; },  // 월 = 0
  time(ms) { const d = new Date(ms); return `${d.getHours() < 12 ? '오전' : '오후'} ${(d.getHours() % 12) || 12}:${String(d.getMinutes()).padStart(2, '0')}`; },
};
const josaObj = (s) => { const u = s.charCodeAt(s.length - 1); if (!(u >= 0xAC00 && u <= 0xD7A3)) return '를'; return (u - 0xAC00) % 28 === 0 ? '를' : '을'; };
const josa = (w, a, b) => { const u = w.charCodeAt(w.length - 1); if (!(u >= 0xAC00 && u <= 0xD7A3)) return b; return (u - 0xAC00) % 28 === 0 ? b : a; };

// ── 국 (Soups.json) ─────────────────────────────────────
const SOUPS = (window.SOUPS || []).map((s) => ({
  ...s,
  ing: s.ing.map(([name, amount, kind]) => ({ name, amount, kind, key: kind === 1, opt: kind >= 2, fresh: kind === 1 || kind === 2, base: name.replace(/\s*\(.*\)/, '') })),
}));
SOUPS.forEach((s) => {
  s.keys = s.ing.filter((i) => i.key);
  s.levelText = ['', '쉬움', '보통', '조금 손이 가요'][Math.min(Math.max(s.level, 1), 3)];
  s.timeText = s.min >= 60 ? `${Math.floor(s.min / 60)}시간${s.min % 60 ? ' ' + (s.min % 60) + '분' : ''}` : `${s.min}분`;
});
const byId = (id) => SOUPS.find((s) => s.id === id) || null;
const byName = (n) => SOUPS.find((s) => s.name === n) || null;
const countSort = (pred) => { const c = {}; SOUPS.forEach((s) => s.ing.forEach((i) => { if (pred(i)) c[i.base] = (c[i.base] || 0) + 1; })); return Object.keys(c).sort((a, b) => c[b] !== c[a] ? c[b] - c[a] : (a < b ? -1 : 1)); };
const PANTRY_DEFAULT = ['국간장', '간장', '소금', '설탕', '후추', '참기름', '고춧가루', '식용유', '된장', '고추장', '코인육수', '다시다'];
// 기본 양념(고추장 · 된장 …)을 먼저, 나머지는 많이 쓰는 순 (2026-12-13 앱과 같게)
const PANTRY_ITEMS = (() => { const rest = countSort((i) => !i.fresh && !['물', '생수'].includes(i.base)).filter((x) => !PANTRY_DEFAULT.includes(x)); return PANTRY_DEFAULT.concat(rest, rest.includes('쌀') ? [] : ['쌀']); })();
const FRIDGE_ITEMS = countSort((i) => i.fresh);
const MORNING = ['대파', '계란', '두부', '무', '콩나물', '양파', '감자', '김치', '애호박', '떡국 떡', '마른미역', '황태채', '어묵', '팽이버섯', '순두부', '소고기 국거리'];
const SOON = new Set(['어묵', '콩나물', '순두부', '부추', '시금치', '배추', '아욱', '냉이', '애호박', '팽이버섯', '느타리버섯', '토마토', '유부', '맛살', '오이', '소고기 국거리', '차돌박이', '돼지고기 앞다리', '손질 오징어', '바지락', '홍합', '굴', '매생이', '손질 동태', '청국장', '닭다리살', '불고기용 소고기', '냉동 수제비']);
const PROTEIN = new Set(['계란', '두부', '순두부', '소고기 국거리', '소갈비', '차돌박이', '돼지고기 앞다리', '참치캔', '스팸', '비엔나소시지', '소고기 양지', '맛살', '어묵', '유부', '바지락', '홍합', '굴', '손질 오징어', '손질 동태', '황태채', '냉동 만두', '청국장', '닭다리살', '불고기용 소고기', '명란']);
const NOT_VEG = new Set(['떡국 떡', '사골 국물', '순두부찌개 소스']);
const QUICK = 20;
function life(n) {
  if (['김치', '마른미역', '황태채', '떡국 떡', '냉동 만두', '참치캔', '순두부찌개 소스', '사골 국물', '감자', '양파'].includes(n)) return null;
  if (n === '계란' || n === '명란') return 14;
  if (['무', '양배추', '스팸', '비엔나소시지'].includes(n)) return 10;
  if (n === '두부') return 5;
  return SOON.has(n) ? 3 : 7;
}
function hit(s, q) {
  q = q.replace(/ /g, '').replace(/오뎅/g, '어묵'); if (!q) return true;   // 오뎅이라고 적어도 (2026-12-18)
  const n = s.name.replace(/ /g, ''), cut = q.replace(/(국|탕|찌개)$/, '');
  return n.includes(q) || (cut && n.includes(cut)) || s.ing.some((i) => i.fresh && i.base.replace(/ /g, '').includes(cut || q));
}
// 국 사진 (위키미디어 공용). 사진이 없는 국은 그림 그릇
const PHOTOS = new Set(['auk', 'bean-sprout', 'beef-cabbage', 'beef-radish', 'beef-sprout', 'budae', 'cabbage-doenjang', 'chadol-doenjang', 'cheonggukjang', 'clear-tofu', 'dak-gomtang', 'doenjang', 'dongtae', 'egg', 'egg-radish', 'enoki-doenjang', 'eomuk', 'eomuk-sprout', 'hwangtae', 'hwangtae-egg', 'hwangtae-sprout', 'kimchi-eomuk', 'kimchi-guk', 'kimchi-jjigae', 'mandu', 'mushroom-perilla', 'mussel', 'myeongran-egg', 'myeongran-radish', 'myeongran-tofu', 'naengi', 'perilla-seaweed', 'potato', 'potato-doenjang', 'potato-egg', 'potato-onion', 'potato-sujebi', 'radish-doenjang', 'radish-perilla', 'round-cabbage', 'seaweed', 'seaweed-doenjang', 'siraegi', 'spam-kimchi', 'spinach', 'squid-radish', 'sundubu-clear', 'sundubu-easy', 'sundubu-egg', 'tofu-doenjang', 'tteok-mandu', 'tteokguk', 'ttukbaegi-bulgogi', 'tuna-kimchi', 'tuna-seaweed', 'yubu', 'zucchini-doenjang', 'zucchini-gochujang', 'zucchini-saeu']);   // (2026-12-13) 사진이 없던 36가지는 AI 그림 (출처 author = 'AI 그림')
const SAME = { 'sagol-tteok': 'tteokguk' };
const photoId = (id) => { const x = SAME[id] || id; return PHOTOS.has(x) ? x : null; };
const credit = (id) => (window.CREDITS || {})[SAME[id] || id] || null;

// 제철 (Season)
const SEASON = { '무': [10, 11, 12, 1, 2], '배추': [10, 11, 12, 1], '대파': [11, 12, 1, 2, 3], '삶은 시래기': [11, 12, 1, 2], '양배추': [12, 1, 2, 3, 4, 5], '냉이': [2, 3, 4], '쑥갓': [11, 12, 1, 2, 3, 4], '양파': [4, 5, 6], '감자': [6, 7, 8, 9], '애호박': [6, 7, 8, 9], '아욱': [6, 7, 8, 9], '표고버섯': [3, 4, 5, 9, 10, 11], '느타리버섯': [9, 10, 11], '팽이버섯': [10, 11, 12, 1, 2], '홍합': [11, 12, 1, 2], '손질 동태': [12, 1, 2], '황태채': [12, 1, 2, 3], '손질 오징어': [9, 10, 11, 12], '콩나물': [12, 1, 2] };
const month = () => new Date().getMonth() + 1;
const inSeason = (n) => (SEASON[n] || []).includes(month());

// 날씨 (Weather.swift Sky). 웹은 설정에서 켜면 Open-Meteo 로 받아요
const SKY_PREFER = {
  rain: ['kimchi-jjigae', 'budae', 'dongtae', 'kimchi-guk', 'zucchini-gochujang', 'eomuk', 'squid-radish', 'sundubu-easy', 'tuna-kimchi', 'spam-kimchi', 'kimchi-eomuk', 'beef-sprout'],
  snow: ['beef-radish', 'tteokguk', 'mandu', 'hwangtae', 'eomuk', 'mushroom-perilla', 'siraegi', 'doenjang', 'mussel', 'cheonggukjang', 'sagol-tteok', 'tteok-mandu', 'hwangtae-egg', 'radish-perilla', 'egg-radish', 'sundubu-easy', 'beef-cabbage'],
  hot: ['bean-sprout', 'egg', 'potato', 'zucchini-gochujang', 'seaweed'],
};
SKY_PREFER.cold = SKY_PREFER.snow;
let wx = null;   // { day, sky, temp, word }
function seasonWx(sky) {
  if (sky === 'rain') return ['비 오는 날', ['감자', '애호박', '김치', '냉동 수제비']];
  if (sky === 'snow' || sky === 'cold') return [sky === 'snow' ? '눈 오는 날' : '추운 날', ['무', '대파', '떡국 떡', '소고기 국거리']];
  if (sky === 'hot') return ['더운 날', ['콩나물', '애호박', '두부']];
  return null;
}

// 국 안 먹은 날 (SkipKind)
const SKIP = {
  ramen: { name: '라면', save: '라면으로', next: ['오늘은 맑고 순하게', ['bean-sprout', 'clear-tofu', 'sundubu-egg', 'hwangtae-sprout', 'egg', 'myeongran-tofu']] },
  delivery: { name: '배달', save: '배달로', next: ['오늘은 채소 듬뿍', ['zucchini-saeu', 'radish-doenjang', 'tofu-doenjang', 'cabbage-doenjang', 'round-cabbage', 'enoki-doenjang', 'beef-cabbage']] },
  eatout: { name: '외식', save: '외식으로', next: ['오늘은 채소 듬뿍', ['zucchini-saeu', 'radish-doenjang', 'tofu-doenjang', 'cabbage-doenjang', 'round-cabbage', 'enoki-doenjang', 'beef-cabbage']] },
  mealkit: { name: '밀키트', save: '밀키트로', next: ['남은 재료로 한 그릇', []] },
  nosoup: { name: '국 없이', save: '국 없이 먹은 날로', next: ['10분 국 하나', ['egg', 'myeongran-egg', 'clear-tofu', 'yubu', 'enoki-doenjang', 'sundubu-egg']] },
  away: { name: '집에 없음', save: '집에 없던 날로', next: ['장 안 봐도 되는 국', ['hwangtae-egg', 'hwangtae', 'seaweed-doenjang', 'tuna-seaweed', 'myeongran-egg']] },
};

// ── 내 기록 (Model.swift Store) ──────────────────────────
const KEY = 'guk-store-v1';
const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })).toUpperCase();
const S = { logs: {}, plans: {}, fridge: new Set(), added: {}, shop: [], shuffle: {}, pantry: new Set(), dislikes: new Set(), favs: new Set(), skips: {} };
function loadStore() {
  const s = LS.get(KEY, null);
  if (s && typeof s === 'object') {
    S.logs = s.logs || {}; S.fridge = new Set((s.fridge || []).map((x) => ({ '햄': '스팸', '소시지': '비엔나소시지' })[x] || x).filter((x) => FRIDGE_ITEMS.includes(x)));   // 2026-12-13 햄 → 스팸, 소시지 → 비엔나소시지
    S.shop = Array.isArray(s.shop) ? s.shop : []; S.shuffle = s.shuffle || {};
    S.pantry = new Set((s.pantry || PANTRY_DEFAULT).filter((x) => PANTRY_ITEMS.includes(x)));
    S.dislikes = new Set(s.dislikes || []); S.favs = new Set(s.favs || []);
    S.plans = s.plans || {}; S.added = s.added || {}; S.skips = s.skips || {};
  } else {
    S.fridge = new Set(['대파', '두부', '계란', '양파', '무', '김치']);
    S.pantry = new Set(PANTRY_DEFAULT);
  }
  S.fridge.forEach((n) => { if (!S.added[n]) S.added[n] = Day.today; });
  roll(); save();
}
function save() {
  LS.set(KEY, { logs: S.logs, fridge: [...S.fridge], shop: S.shop, shuffle: S.shuffle, pantry: [...S.pantry], dislikes: [...S.dislikes], plans: S.plans, added: S.added, favs: [...S.favs], skips: S.skips });
}
function roll() { Object.keys(S.plans).filter((k) => k < Day.today).forEach((k) => { if (!S.logs[k]) S.logs[k] = S.plans[k]; delete S.plans[k]; }); }
function setFridge(n, on) {
  if (on) { if (!S.fridge.has(n)) { S.fridge.add(n); S.added[n] = Day.today; S.shuffle[Day.today] = 0; } }
  else S.fridge.delete(n);
  save();
}
function expiring() {
  const now = new Date();
  return [...S.fridge].map((n) => {
    const l = life(n), k = S.added[n], d = k && Day.date(k); if (l == null || !d) return null;
    const end = Day.add(d, l); return { name: n, left: Day.diff(now, end), end };
  }).filter(Boolean).sort((a, b) => a.left !== b.left ? a.left - b.left : (a.name < b.name ? -1 : 1));
}
function daysAgo(id, from = new Date()) { for (let i = 0; i <= 60; i++) if (S.logs[Day.key(Day.add(from, -i))] === id) return i; return null; }
function agoText(id) { const n = daysAgo(id); return n == null ? null : n === 0 ? '오늘 끓였어요' : n === 1 ? '어제 끓였어요' : `${n}일 전에 끓였어요`; }
function match(s) {
  const have = s.keys.filter((i) => S.fridge.has(i.base)), miss = s.keys.filter((i) => !S.fridge.has(i.base));
  return { have, miss, pct: s.keys.length ? Math.round(have.length / s.keys.length * 100) : 0 };
}
const missingPantry = (s) => s.ing.filter((i) => i.kind === 0 && !['물', '생수'].includes(i.base) && !S.pantry.has(i.base));
const hasIng = (i) => i.fresh ? S.fridge.has(i.base) : (['물', '생수'].includes(i.base) || S.pantry.has(i.base));
function isNew(n) { const k = S.added[n], d = k && Day.date(k); return !!d && Day.diff(d, new Date()) < 3; }
function hot(s) { const have = s.keys.map((i) => i.base).filter((b) => S.fridge.has(b)); return have.find(isNew) || have.find((b) => SOON.has(b)) || null; }
function score(s) {
  const miss = match(s).miss.length + missingPantry(s).length, x = hot(s);
  if (!x) return Math.min(miss, 3) * 5;
  return Math.min(miss, 3) * 5 - (isNew(x) ? 3 : 2) - (s.keys[0] && s.keys[0].base === x ? 1 : 0);
}
function skipNote(date = new Date()) {
  const y = Day.key(Day.add(date, -1)), y2 = Day.key(Day.add(date, -2));
  if (!S.logs[y] && !S.logs[y2] && S.skips[y] && S.skips[y2]) return { text: '국 쉬는 날이 이틀 이어졌어요 → 가장 쉬운 국으로 다시 시작', prefer: ['egg', 'myeongran-egg', 'sundubu-egg'] };
  const s = S.skips[y]; if (S.logs[y] || !s || !SKIP[s.kind]) return null;
  const k = SKIP[s.kind];
  return { text: `어제 ${k.name} → ${k.next[0]}`, prefer: s.kind === 'mealkit' ? ready().slice(0, 4).map((x) => x.id) : k.next[1] };
}
function picks(date = new Date()) {
  const m = date.getMonth() + 1;
  const back = (n) => { const o = []; for (let i = 1; i <= n; i++) { const v = S.logs[Day.key(Day.add(date, -i))]; if (v) o.push(v); } return o; };
  const ahead = []; for (let i = 1; i <= 7; i++) { const v = S.plans[Day.key(Day.add(date, i))]; if (v) ahead.push(v); }
  const recent = new Set([...back(7), ...ahead]), kinds = new Set(back(2).map((id) => (byId(id) || {}).kind).filter(Boolean));
  const ok = SOUPS.filter((s) => !S.dislikes.has(s.id));
  const quick = ok.filter((s) => s.months.includes(m) && s.min <= QUICK && !recent.has(s.id));
  let pool = quick.filter((s) => !kinds.has(s.kind) || hot(s) != null);
  if (pool.length < 3) pool = quick;
  if (!pool.length) pool = ok.length ? ok : SOUPS;
  const like = Day.key(date) === Day.today && wx && SKY_PREFER[wx.sky] ? SKY_PREFER[wx.sky] : [];
  const n = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  const mix = (s) => { let x = Math.imul(n, 7919); for (const ch of s.id) x = (Math.imul(x, 31) + ch.charCodeAt(0)) & 0xFFFFFF; return (Math.imul(x, 10369280) >>> 8) & 0xFFFF; };
  const after = new Set((skipNote(date) || {}).prefer || []);
  const rank = (s) => score(s) - (like.includes(s.id) ? 1 : 0) - (after.has(s.id) ? 3 : 0);
  return pool.map((s) => [s, rank(s), mix(s)]).sort((a, b) => a[1] !== b[1] ? a[1] - b[1] : a[2] - b[2]).map((x) => x[0]);
}
function pick(date = new Date()) { const p = picks(date); return p[(S.shuffle[Day.key(date)] || 0) % p.length]; }
function ready() {
  return SOUPS.filter((s) => s.min <= QUICK && !S.dislikes.has(s.id) && !match(s).miss.length).map((s) => [s, score(s)])
    .sort((a, b) => a[1] !== b[1] ? a[1] - b[1] : a[0].min - b[0].min).map((x) => x[0]);
}
function bestBuy() {
  const one = SOUPS.filter((s) => s.min <= QUICK && !S.dislikes.has(s.id) && match(s).miss.length === 1 && s.months.includes(month()));
  const g = {}; one.forEach((s) => { const b = match(s).miss[0].base; (g[b] = g[b] || []).push(s); });
  let best = null; Object.keys(g).forEach((k) => { if (!best || g[k].length > g[best].length || (g[k].length === g[best].length && k < best)) best = k; });
  return best ? { name: best, soups: g[best] } : null;
}
const todaySoup = () => byId(S.logs[Day.today] || S.plans[Day.today]) || pick();
const soupOn = (k) => byId(S.logs[k] || S.plans[k]);
function cooked(s, d = new Date()) { const k = Day.key(d); if (k > Day.today) S.plans[k] = s.id; else { S.logs[k] = s.id; delete S.plans[k]; delete S.skips[k]; } save(); }
function uncook(d = new Date()) { const k = Day.key(d); delete S.logs[k]; delete S.plans[k]; delete S.skips[k]; save(); }
function skipDay(kind, memo, d) { const k = Day.key(d); if (k > Day.today) return; delete S.logs[k]; delete S.plans[k]; S.skips[k] = { kind, memo: String(memo || '').slice(0, 30) }; save(); }
function another() { if (S.plans[Day.today]) delete S.plans[Day.today]; else S.shuffle[Day.today] = (S.shuffle[Day.today] || 0) + 1; save(); }
function streak() {
  let n = 0, d = new Date(); const on = (d) => S.logs[Day.key(d)] || S.skips[Day.key(d)];
  if (!on(d)) d = Day.add(d, -1);
  while (on(d)) { n++; d = Day.add(d, -1); }
  return n;
}
const inCart = (n) => S.shop.some((x) => x.name === n && !x.done);
function toggleShop(n, from) { if (inCart(n)) S.shop = S.shop.filter((x) => !(x.name === n && !x.done)); else S.shop.unshift({ id: uid(), name: n, amount: '', from, done: false }); save(); }
function addToShop(s) {
  const list = [...match(s).miss, ...missingPantry(s)]; let n = 0;
  list.forEach((i) => { if (!inCart(i.base)) { S.shop.push({ id: uid(), name: i.base, amount: i.amount, from: s.name, done: false }); n++; } });
  save(); return n;
}

// 이번 주 (HelperStrip WeekFacts)
function weekFacts() {
  const now = new Date(), mon = Day.add(now, -Day.mon(now));
  const dates = [0, 1, 2, 3, 4, 5, 6].map((i) => Day.add(mon, i));
  const soups = dates.filter((d) => Day.key(d) <= Day.today).map((d) => byId(S.logs[Day.key(d)])).filter(Boolean);
  const days = dates.map((d) => !!(S.logs[Day.key(d)] || S.skips[Day.key(d)]));
  const ing = new Set(); soups.forEach((s) => s.ing.filter((i) => i.fresh).forEach((i) => ing.add(i.base)));
  const protein = [...ing].filter((x) => PROTEIN.has(x)).sort(), veg = [...ing].filter((x) => !PROTEIN.has(x) && !NOT_VEG.has(x)).sort();
  const soon = expiring().find((x) => x.left <= 3) || null;
  const week = new Set(soups.map((s) => s.id)), m = month();
  const ok = SOUPS.filter((s) => !S.dislikes.has(s.id) && !week.has(s.id) && s.months.includes(m));
  let next;
  if (soon) next = ok.filter((s) => s.keys.some((i) => i.base === soon.name)).sort((a, b) => score(a) - score(b));
  else { const t = Day.add(now, 1), x = soupOn(Day.key(t)); next = x ? [x] : picks(t).slice(0, 1); }
  const until = (n) => n <= 0 ? (n === 0 ? '오늘까지' : '날짜 확인') : n === 1 ? '내일까지' : n === 2 ? '모레까지' : `${n}일 남음`;
  const short = (soups.length ? `이번 주 국 ${soups.length}번` : '이번 주 국 기록 없음') + (soon ? ` · ${soon.name} ${until(soon.left)}` : next[0] ? ` · 내일은 ${next[0].name}` : '');
  const out = [];
  if (!soups.length) out.push('이번 주는 아직 적은 국이 없어요.');
  else {
    out.push(`이번 주 국 ${soups.length}번! ${soups.map((s) => s.name).join(' · ')}.`);
    if (!protein.length) out.push('채소 국이 많았고 단백질 재료는 없었어요.');
    else if (veg.length >= protein.length * 2) out.push('채소는 넉넉했는데 단백질이 조금 적었어요.');
    else if (protein.length > veg.length) out.push('단백질은 넉넉했고 채소가 조금 적었어요.');
    else out.push('채소와 단백질이 고르게 들어갔어요.');
  }
  if (soon && soon.left <= 0) out.push(`냉장고 ${soon.name}${josa(soon.name, '은', '는')} 날짜를 한번 확인해 봐요.`);
  if (soon && soon.left > 0 && next[0]) out.push(`냉장고 ${soon.name}${josa(soon.name, '이', '가')} ${soon.left <= 2 ? until(soon.left) + '라' : soon.left + '일 남았으니'}, 내일은 ${next[0].name} 어때요?`);
  else if (next[0]) out.push(`내일은 ${next[0].name} 어때요?`);
  return { soups, days, veg, protein, soon, next, short, local: out.join(' ') };
}

// ── 국 도우미 서버 (HelperView.swift Helper) ─────────────
const HELPER = 'https://guk-helper.bellachord.workers.dev';
const device = () => { let d = LS.get('guk-device', null); if (!d) { d = uid(); LS.set('guk-device', d); } return d; };
function clean(a) {
  const cut = (s, re) => s.replace(re, '');
  const tidy = (s) => cut(s, /<\/?[a-zA-Z_|][a-zA-Z0-9_|:-]*>/g).replace(/\*\*/g, '').trim();
  const out = tidy(cut(a, /<([a-zA-Z_]+)>[\s\S]*?<\/\1>/g));
  return out || tidy(a);
}
async function post(path, body) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch(HELPER + path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-guk-app': '1il1guk' }, body: JSON.stringify(body), signal: ctl.signal });
    let j = {}; try { j = await r.json(); } catch (e) {}
    return { ok: r.ok, j };
  } finally { clearTimeout(t); }
}
async function askHelper(q, soup, history) {
  const body = { device: device(), question: q, history: history.map((l) => ({ role: l.role, text: l.text })),
    dislikes: SOUPS.filter((s) => S.dislikes.has(s.id)).map((s) => s.name), fridge: [...S.fridge].sort(), ready: ready().slice(0, 8).map((s) => s.name) };
  if (soup) body.soup = { name: soup.name, ing: soup.ing.map((i) => `${i.name} ${i.amount}`).join(', '), steps: soup.steps.map((t, i) => `${i + 1}. ${t}`).join(' ') };
  try {
    const { j } = await post('/ask', body);
    const left = typeof j.left === 'number' ? j.left : null;
    if (typeof j.answer === 'string') { const c = clean(j.answer); return { text: c || '다시 한 번 물어봐 주세요.', left, ok: !!c }; }
    return { text: j.message || '도우미가 잠깐 쉬고 있어요. 잠시 뒤 다시 물어봐 주세요.', left, ok: false };
  } catch (e) {
    return { text: navigator.onLine === false ? '인터넷에 연결되어 있는지 확인해 주세요.' : '도우미에 닿지 못했어요. 잠시 뒤 다시 물어봐 주세요.', left: null, ok: false };
  }
}

// 대화 (Chat): 이 브라우저에만 둬요
const Chat = {
  talks: LS.get('guk-talks-v1', []), cur: null, waiting: new Set(), left: null,
  save() { LS.set('guk-talks-v1', this.talks); },
  get now() { return this.talks.find((t) => t.id === this.cur) || null; },
  sorted() { const at = (t) => (t.lines.length ? t.lines[t.lines.length - 1].at : 0); return [...this.talks].sort((a, b) => at(b) - at(a)); },
  open(soup) { const t = this.sorted().find((t) => !soup || t.soup === soup.name); this.cur = t ? t.id : null; },
  remove(id) { this.talks = this.talks.filter((t) => t.id !== id); this.waiting.delete(id); if (this.cur === id) this.cur = null; this.save(); },
  clear() { this.talks = []; this.waiting.clear(); this.cur = null; this.save(); },
  send(q, soup) {
    if (this.cur && this.waiting.has(this.cur)) return;
    let t = this.now || { id: uid(), soup: soup ? soup.name : null, lines: [] };
    const id = t.id, history = t.lines.filter((l) => !l.bad).slice(-8);
    t.lines = [...t.lines.slice(-98), { id: uid(), role: 'user', text: q, at: Date.now(), soup: soup ? soup.name : null }];
    if (!this.talks.some((x) => x.id === id)) this.talks = [...this.sorted().slice(0, 99), t];
    this.cur = id; this.waiting.add(id); this.save(); render();
    askHelper(q, soup, history).then((r) => {
      if (r.left != null) this.left = r.left;
      this.waiting.delete(id);
      const x = this.talks.find((x) => x.id === id);
      if (x) { x.lines.push({ id: uid(), role: 'assistant', text: r.text, at: Date.now(), soup: soup ? soup.name : null, bad: r.ok ? undefined : true }); this.save(); }
      render(); scrollChat();
    });
  },
};
const chatSoup = (from) => { const t = Chat.now; if (t) return byName(t.soup); return from; };

// 이번 주 정리 (SumBox): 하루 한 번만 받아요
const Sum = {
  busy: false,
  get saved() { return LS.get('guk-sum-v1', null); },
  get text() { const s = this.saved; return s && s.day === Day.today ? s.text : null; },
  get at() { const s = this.saved; return s && s.day === Day.today ? s.at : null; },
  load(f) {
    if (this.busy) return;
    const s = this.saved;
    if (s && s.day === Day.today && (s.text || s.at > Date.now() - 3600e3)) return;
    this.busy = true; render();
    const body = { device: device(), week: f.soups.map((s) => s.name), veg: f.veg, protein: f.protein, next: f.next.slice(0, 4).map((s) => s.name), today: Day.today };
    if (f.soon) body.soon = { name: f.soon.name, until: Day.key(f.soon.end) };
    post('/sum', body).then(({ j }) => (typeof j.text === 'string' ? clean(j.text) || null : null)).catch(() => null).then((t) => {
      LS.set('guk-sum-v1', { day: Day.today, text: t, at: Date.now() });
      this.busy = false; render();
    });
  },
};

// ── 화면 상태 ───────────────────────────────────────────
const UI = {
  tab: [0, 1, 2, 3, 4].includes(LS.get('guk-web-tab', 0)) ? LS.get('guk-web-tab', 0) : 0,
  styling: false, setting: false, stripOpen: false,
  findQ: '', findOnly: 0, findAll: false,
  recMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  shopPart: 0, list: false,
  layers: [],   // 창 쌓기: {t:'recipe', id} · {t:'pick', k} · {t:'date', id} · {t:'helper', id} · {t:'help'} · {t:'guide'}
  scroll: {},
};
const agreed = { get chat() { return LS.get('guk-ai-ok2', false); }, get sum() { return LS.get('guk-ai-sum', false); }, get sumOff() { return LS.get('guk-sum-off', false); } };

// ── 작은 조각 ───────────────────────────────────────────
function bowlSVG(s, steam = true) {
  const top = '#' + s.top, broth = '#' + s.broth;
  const st = (x) => `<path class="st" d="M${x + 6} 30 Q${x - 2.4} 24 ${x + 6} 18 Q${x + 14.4} 12 ${x + 6} 6" stroke="#C9B9A8" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return `<svg class="bowl" viewBox="0 0 210 150" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${steam ? `<g>${st(65)}${st(99)}${st(133)}</g>` : ''}
    <ellipse cx="105" cy="128" rx="78" ry="10" fill="#E6D6C4"/>
    <path d="M22 62H188C188 102 156 128 105 128C54 128 22 102 22 62Z" fill="#fff" stroke="#2B2420" stroke-width="4"/>
    <path d="M40 98Q105 112 170 98" stroke="var(--main)" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="105" cy="62" rx="83" ry="16" fill="${broth}" stroke="#2B2420" stroke-width="4"/>
    <ellipse cx="78" cy="60" rx="14" ry="5" fill="#FFF8E8"/><ellipse cx="128" cy="58" rx="11" ry="4" fill="#FFF8E8"/>
    <path d="M95 56L109 60M140 64L150 58" stroke="${top}" stroke-width="4" stroke-linecap="round"/><circle cx="112" cy="66" r="4" fill="${top}"/></svg>`;
}
// 국 사진 (없으면 그림 그릇). 바깥 틀을 꽉 채워요
function soupPic(s, { steam = true, r = 18, caption = false, eager = false } = {}) {
  const p = photoId(s.id);
  if (p) {
    const c = caption && credit(s.id);
    return `<div class="ph" style="border-radius:${r}px"><img src="photos/soup-${p}.jpg" alt=""${eager ? '' : ' loading="lazy"'} decoding="async">${c ? `<span class="cap" style="${F(9.5)}">${c.author === 'AI 그림' ? 'AI 그림' : '사진 · ' + h(c.author)} · ${h(c.license)}</span>` : ''}</div>`;
  }
  return bowlSVG(s, steam);
}
const thumb = (s, w, hh, r) => `<span style="flex:none;display:block;width:${w}px;height:${hh}px;border-radius:${r}px;overflow:hidden;background:var(--soft)">${soupPic(s, { steam: false, r })}</span>`;
const pill = (t, fg = 'var(--ink)', bg = '#fff') => `<span class="pill" style="${F(12.5)};color:${fg};background:${bg}">${h(t)}</span>`;

function stock(s) {
  const miss = match(s).miss.map((i) => i.base), x = hot(s);
  const all = miss.length && miss.every(inCart);
  return `<div class="row" style="gap:8px;padding:10px 12px;border-radius:16px;background:${ST().deco ? '#fff' : 'var(--soft)'}">
    <span style="color:${miss.length ? 'var(--main)' : 'var(--green)'}">${I(miss.length ? 'basket' : 'checkC', 20)}</span>
    <span class="sp" style="${F(14)};color:${miss.length ? 'var(--ink)' : 'var(--green)'}">${miss.length ? '없는 재료: ' + h(miss.join(' · ')) : x ? h(x) + ' 있을 때 딱! 재료가 다 있어요' : '재료가 집에 다 있어요'}</span>
    ${miss.length ? `<button data-act="cart-soup" data-id="${s.id}" ${all ? 'disabled' : ''} style="${F(12.5)};color:${all ? 'var(--ink2)' : 'var(--main)'};flex:none">${all ? '담았어요' : '장보기에 담기'}</button>` : ''}
  </div>`;
}

// ── 홈 (TodayView · Style.swift Hero) ────────────────────
function skyText() {
  return wx && wx.day === Day.today ? `${wx.word} ${wx.temp}도` : ['겨울', '봄', '여름', '가을'][Math.floor((month() % 12) / 3)];
}
function hero(soup, done) {
  const st = styleKey, date = Day.label(new Date()), sky = skyText(), miss = match(soup).miss, facts = `${soup.timeText}, ${soup.serves}인분`;
  const isPhoto = !!photoId(soup.id);
  const pic = (r, credit = true, extra = '') => `<button class="pic" data-act="recipe" data-id="${soup.id}" aria-label="${h(soup.name)} 레시피" style="border-radius:${r}px;background:var(--soft);${extra}"><span class="${isPhoto ? 'full' : 'pad'}">${soupPic(soup, { r: isPhoto ? r : 0, caption: credit, eager: true })}</span></button>`;
  const ms = (line, pale, r = 10, bg = 'transparent') => {
    const a = [...'오늘은 '], n = [...soup.name], z = [...(josaObj(soup.name) + (done ? ' 끓였어요.' : ' 끓여요.'))], all = [...a, ...n, ...z];
    const cells = Math.ceil(all.length / 8) * 8; let o = '';
    for (let i = 0; i < cells; i++) o += `<span style="${T(23)};border:.75px solid ${pale};color:${i >= a.length && i < a.length + n.length ? 'var(--main)' : 'var(--ink)'}">${i < all.length && all[i] !== ' ' ? h(all[i]) : ''}</span>`;
    return `<div class="ms" role="img" aria-label="${h(all.join(''))}" style="border:2px solid ${line};border-radius:${r}px;background:${bg}">${o}</div>`;
  };
  const shape = st === 'pastel' ? 'border-radius:999px' : st === 'kraft' ? 'clip-path:polygon(14px 0,100% 0,100% 100%,14px 100%,0 50%);border-radius:0' : `border-radius:${st === 'grid' ? 12 : 20}px`;
  const otherBg = st === 'kraft' ? '#F4E3C3' : st === 'receipt' || ST().deco || st === 'calendar' ? '#fff' : 'var(--soft)';
  const ink2px = (st === 'grid' || st === 'pastel') ? ';box-shadow:inset 0 0 0 2px var(--ink)' : '';
  const mainLabel = done ? '레시피 다시 보기' : '끓이러 가기';
  const buttons = `<div class="row" style="gap:8px">
    ${!done ? `<button data-act="another" style="${F(17)};height:54px;padding:0 20px 0 ${st === 'kraft' ? 28 : 20}px;background:${otherBg};${shape}${ink2px};flex:none">다른 국</button>` : ''}
    ${st === 'grid' || st === 'pastel' || st === 'kraft'
      ? `<span class="sp" style="position:relative;display:block">${st === 'grid' ? `<span style="position:absolute;inset:0;transform:translate(3px,3px);background:var(--ink);${shape}"></span>` : ''}<button data-act="recipe" data-id="${soup.id}" class="big" style="position:relative;${F(18)};${shape}${st !== 'kraft' ? ';box-shadow:inset 0 0 0 2px var(--ink)' : ''}">${mainLabel}</button></span>`
      : `<button data-act="recipe" data-id="${soup.id}" class="big sp" style="${F(18)}">${mainLabel}</button>`}
  </div>`;
  const tag = `<div class="sub" style="${F(15.5)}">${h(facts)}. ${h(soup.tag)}</div>`;
  const stk = !done ? stock(soup) : '';
  const washi = (c, deg, pos, w = 70) => `<span aria-hidden="true" style="position:absolute;${pos};width:${w}px;height:22px;background:${c};opacity:.78;transform:rotate(${deg}deg)"></span>`;
  const dash = `<div style="border-top:1.5px dashed ${rgba(ST().ink2, .6)};margin:2px 0"></div>`;

  if (st === 'diary') {
    return `<div class="stack" style="gap:10px;background:#FFFEF8;border-radius:16px;padding:16px;box-shadow:0 1px 1px rgba(13,58,50,.14),0 5px 14px rgba(13,58,50,.15)">
      <div class="row" style="height:40px;border:2px solid #2E5F78;border-radius:10px;${F(16)}"><span class="sp" style="text-align:center">${h(date)}</span><span style="width:2px;align-self:stretch;background:#2E5F78"></span><span class="sp" style="text-align:center">${h(sky)}</span></div>
      ${pic(10, true, 'height:212px;box-shadow:inset 0 0 0 2px #2E5F78')}
      ${ms('#2E5F78', '#A9D8E6')}${tag}${stk}${buttons}</div>`;
  }
  if (st === 'profile') {
    const stat = (a, b) => `<div class="sp" style="text-align:center"><div style="${T(20)}">${h(a)}</div><div class="sub" style="${F(13)}">${h(b)}</div></div>`;
    return `<div class="stack" style="gap:8px;align-items:center;padding:16px;border-radius:16px;background:linear-gradient(#6DB58A,#6DB58A) top/100% 160px no-repeat,#fff;box-shadow:0 1px 1px rgba(13,58,50,.14),0 5px 14px rgba(13,58,50,.15);text-align:center">
      <div style="${F(16)};color:#fff;padding-top:14px">${h(date)}, ${h(sky)}</div>
      <div style="width:200px;height:200px;border-radius:50%;overflow:hidden;border:8px solid #fff;box-shadow:0 6px 20px rgba(0,0,0,.18);margin-top:4px;flex:none">${pic(100, false, 'height:100%')}</div>
      <div style="${T(36)}">${h(soup.name)}</div>
      <div class="sub" style="${F(16)}">${done ? '오늘 끓였어요' : `“${h(soup.tag)}”`}</div>
      <div class="row" style="width:100%;padding:4px 0">${stat(soup.timeText, '시간')}${stat(soup.serves + '인분', '양')}${stat(miss.length ? miss.length + '개 없음' : '다 있음', '재료')}</div>
      <div style="width:100%;text-align:left" class="stack">${!done && miss.length ? stock(soup) : ''}${buttons}</div></div>`;
  }
  if (st === 'receipt') {
    const row = (a, b, c) => `<div class="row" style="${F(17)}"><span class="sp">${h(a)}</span><span style="color:${c}">${h(b)}</span></div>`;
    const y = byId(S.logs[Day.key(Day.add(new Date(), -1))]);
    const all = miss.length && miss.every((i) => inCart(i.base));
    const bars = [2, 4, 1, 3, 2, 1, 5, 2, 3, 1]; let bc = '', x = 0, i = 0; while (x < 400) { bc += `<rect x="${x}" width="${bars[i % 10]}" height="30"/>`; x += bars[i % 10] + bars[(i + 3) % 10] + 1; i++; }
    return `<div class="stack">
      <div style="filter:drop-shadow(0 5px 8px rgba(0,0,0,.12))"><div class="stack" style="gap:7px;background:#FFFFFB;padding:18px 20px 24px;-webkit-mask:linear-gradient(#000 0 0) top/100% calc(100% - 9px) no-repeat,conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) bottom/18px 9px repeat-x;mask:linear-gradient(#000 0 0) top/100% calc(100% - 9px) no-repeat,conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) bottom/18px 9px repeat-x">
        <div style="text-align:center"><div style="${T(30)}">1일1국</div><div class="sub" style="${F(15)}">${h(date)}, ${h(sky)}</div></div>
        ${dash}${pic(2, true, 'height:150px')}
        <div class="row" style="align-items:baseline"><span class="sp" style="${T(29)}">${h(soup.name)}</span><span style="${F(17)}">${h(facts)}</span></div>
        ${dash}${soup.keys.map((k) => row(k.base, S.fridge.has(k.base) ? '있음' : '없음', S.fridge.has(k.base) ? 'var(--ink)' : 'var(--main)')).join('')}
        ${dash}${y ? row('어제', y.name, 'var(--ink)') : ''}
        <div class="row" style="gap:10px"><span class="sp" style="${T(22)}">살 것</span>${!done && miss.length ? `<button data-act="cart-soup" data-id="${soup.id}" ${all ? 'disabled' : ''} class="${all ? '' : 'u'}" style="${F(15)};color:${all ? 'var(--ink2)' : 'var(--main)'}">${all ? '담았어요' : '장보기에 담기'}</button>` : ''}<span style="${T(22)}">${miss.length}개</span></div>
        <svg width="100%" height="30" aria-hidden="true" style="fill:var(--ink)">${bc}</svg>
      </div></div>${buttons}</div>`;
  }
  if (st === 'calendar') {
    const d = new Date();
    return `<div class="stack" style="gap:26px"><div style="position:relative;filter:drop-shadow(0 8px 10px ${rgba(ST().main, .2)})">
      <div aria-hidden="true" style="position:absolute;inset:0;transform:translateY(12px);background:#DFE3D2;border-radius:12px 12px 24px 24px"></div>
      <div aria-hidden="true" style="position:absolute;inset:0;transform:translateY(6px);background:#EFEFE0;border-radius:12px 12px 24px 24px"></div>
      <div style="position:relative;background:#FFFEF8;border-radius:12px 12px 24px 24px;overflow:hidden">
        <div style="height:28px;background:var(--main);display:flex;justify-content:space-around;align-items:center;padding:0 18%"><i style="width:13px;height:13px;border-radius:50%;background:var(--bg)"></i><i style="width:13px;height:13px;border-radius:50%;background:var(--bg)"></i></div>
        <div class="stack" style="gap:10px;padding:16px">
          <div style="text-align:center;color:var(--main);line-height:1"><div style="${F(20)}">${d.getMonth() + 1}월 ${WD[d.getDay()]}요일</div><div style="${T(112)};line-height:124px;height:124px">${d.getDate()}</div><div class="sub" style="${F(16)}">${h(sky)}</div></div>
          ${dash}
          <div class="row" style="gap:14px"><span style="width:124px;height:112px;flex:none;display:block">${pic(16, false, 'height:100%')}</span>
            <div style="min-width:0"><div style="${T(27)}">${h(soup.name)}</div><div class="sub" style="${F(15)}">${done ? '오늘 끓였어요' : h(soup.tag)}</div><div class="sub" style="${F(15)}">${h(facts)}</div></div></div>
          ${stk}</div></div></div>${buttons}</div>`;
  }
  if (st === 'sticker') {
    const tape = (t, c, s = 16, deg = 0) => `<span style="display:inline-block;${F(s)};padding:4px 12px;background:#${c};border-radius:4px;transform:rotate(${deg}deg);white-space:nowrap">${h(t)}</span>`;
    return `<div class="stack" style="gap:12px">
      <div class="row" style="gap:8px">${tape(date, 'D9CCF5')}${tape(sky, 'BFE9F3')}</div>
      <div style="position:relative;min-height:290px">
        <div style="width:248px;height:248px;max-width:66vw;max-height:66vw;border-radius:50%;overflow:hidden;border:9px solid #fff;box-shadow:0 5px 16px rgba(0,0,0,.18);margin-left:14px">${pic(124, false, 'height:100%')}</div>
        <div style="position:absolute;right:0;top:0;display:flex;flex-direction:column;align-items:flex-end;gap:16px">
          <img src="/guk/bowl.png" alt="" style="width:88px;transform:rotate(12deg)">
          ${tape(soup.timeText + '!', 'FFF2A6', 19, 6)}${tape(miss.length ? miss.length + '개 없음' : '재료 있음', 'CDEBC8', 16, -5)}${tape(soup.serves + '인분', 'E4F0FB', 16, 4)}</div>
        <div style="position:absolute;left:0;top:222px;${T(35)};background:#fff;border-radius:18px;padding:5px 18px;box-shadow:0 4px 12px rgba(0,0,0,.16);transform:rotate(-3deg);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis">${h(soup.name)}</div>
      </div>
      <div class="sub" style="${F(17)}">${done ? '오늘 끓였어요' : h(soup.tag)}</div>
      ${!done && miss.length ? stock(soup) : ''}${buttons}</div>`;
  }
  if (st === 'grid') {
    return `<div class="stack" style="position:relative;gap:10px;padding:16px;background:#fff;border:2px solid var(--ink);border-radius:6px;box-shadow:5px 5px 0 ${rgba(ST().ink, .12)}">
      ${washi('#FFA0B4', -20, 'left:-14px;top:-8px')}${washi('#FFD26E', 18, 'right:-14px;top:-8px')}
      <div class="row"><span class="sp" style="${F(16)}">${h(date)} · ${h(sky)}</span><span style="${F(14)};color:#D9534F;width:50px;height:50px;border:2px solid #D9534F;border-radius:50%;display:flex;align-items:center;justify-content:center;transform:rotate(-12deg);opacity:.9">${done ? '끓임' : '오늘'}</span></div>
      ${pic(4, true, 'height:200px;outline:2px dashed #9CC7D8;outline-offset:-2px')}
      ${ms('var(--main)', '#A9D8E6', 4)}${tag}${stk}${buttons}</div>`;
  }
  if (st === 'kraft') {
    const brown = '#5A3D1E';
    return `<div class="stack" style="position:relative;gap:10px;padding:16px;background:#FBF8F1;box-shadow:0 7px 20px rgba(60,35,10,.28)">
      <span aria-hidden="true" style="position:absolute;inset:7px;border:2px dashed #C9A77C;pointer-events:none"></span>
      ${washi('#F0E4C4', 0, 'left:calc(50% - 45px);top:-11px', 90)}
      <div class="row" style="gap:8px;padding-top:4px;${F(14)}"><span style="color:#fff;background:#1E1E1E;padding:4px 10px;transform:rotate(-1.5deg)">${h(date)}</span><span style="color:#fff;background:#7A9E7E;padding:4px 10px;transform:rotate(1.5deg)">${h(sky)}</span></div>
      <div style="margin:0 6px;padding:9px 9px 11px;background:#fff;box-shadow:0 3px 8px rgba(0,0,0,.18);transform:rotate(-1.5deg);text-align:center">${pic(2, false, 'height:168px')}<div style="${F(15)};color:${brown};margin-top:6px" class="cap1">${done ? `오늘 끓인 ${h(soup.name)} ♨` : `오늘은 ${h(soup.name)} ♨`}</div></div>
      ${ms('#B9875A', '#E3CFB4', 2, '#fff')}
      <div style="${F(15)};color:${brown}">${h(facts)}. ${h(soup.tag)}</div>${stk}${buttons}</div>`;
  }
  // pastel
  return `<div class="stack" style="position:relative;gap:10px;padding:16px;background:#fff;border:2.5px solid var(--ink);border-radius:28px">
    <span aria-hidden="true" style="position:absolute;right:-10px;top:-18px;color:#FFD36E;filter:drop-shadow(2px 2px 0 #fff) drop-shadow(-2px -2px 0 #fff)">${I('starF', 40, 0)}</span>
    <div class="row" style="gap:8px;${F(15)}"><span class="sp" style="text-align:center;padding:6px 0;background:#FFF6CC;border:2px solid var(--ink);border-radius:999px">${h(date)}</span><span style="padding:6px 14px;background:#E2F5EA;border:2px solid var(--ink);border-radius:999px;white-space:nowrap">${h(sky)}</span></div>
    <div style="position:relative">${pic(30, true, 'height:196px')}<span aria-hidden="true" style="position:absolute;left:10px;top:10px;width:38px;height:38px;border-radius:50%;background:#fff;color:#FF9EB5;display:flex;align-items:center;justify-content:center">${I('heart', 28, 0)}</span></div>
    ${ms('#8ED8EC', '#BFE6F1', 12)}${tag}${stk}${buttons}</div>`;
}
function titleMark() {
  if (styleKey === 'grid') return `<span style="${T(20)};padding:0 4px;background:linear-gradient(transparent 52%,#FFE27A 52%,#FFE27A 90%,transparent 90%)">1일1국</span>`;
  if (styleKey === 'kraft') return `<span style="${T(17)};color:#fff;background:#1E1E1E;padding:3px 12px;display:inline-block;transform:rotate(-2deg);box-shadow:0 2px 4px rgba(0,0,0,.25)">1일1국</span>`;
  if (styleKey === 'pastel') return `<span style="${T(21)};color:var(--main)">1일1국 ♡</span>`;
  return htitle('1일1국', TAPE.yel, 20);
}
function stylePicker() {
  return `<div class="card" style="padding:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:10px 6px">${Object.keys(STYLES).map((k) => {
    const s = STYLES[k], on = k === styleKey;
    return `<button data-act="style" data-k="${k}" aria-pressed="${on}" style="text-align:center"><span style="display:flex;align-items:center;justify-content:center;height:46px;border-radius:14px;background:#${s.bg};color:#${s.main};box-shadow:inset 0 0 0 ${on ? 3 : 1}px #${on ? s.main : 'E3E6E4'}">${I(s.icon, 22)}</span><span style="display:block;margin-top:4px;${F(12.5)};color:${on ? 'var(--ink)' : 'var(--ink2)'}" class="cap1">${s.name}</span></button>`;
  }).join('')}</div>`;
}
function settingsPanel() {
  const no = [...S.dislikes].sort().map(byId).filter(Boolean);
  const grp = (t, note, body, tape) => `<div class="stack" style="gap:8px"><div>${lab(t, tape, 16)}</div>${body}<div class="sub" style="${F(12)}">${note}</div></div>`;
  const row = (t, on, act, txt) => `<div class="row" style="gap:10px;padding:10px;border-radius:14px;background:var(--paper)">
    <span style="color:${on ? 'var(--green)' : 'var(--faint)'}">${I(on ? 'checkC' : 'circle', 20)}</span>
    <div class="sp"><div style="${F(15)}">${t}</div><div style="${F(12)};color:${on ? 'var(--green)' : 'var(--ink2)'}">${txt || (on ? '동의했어요' : '아직 동의 안 했어요 · 쓸 때 물어봐요')}</div></div>
    ${act ? `<button data-act="${act}" style="${F(14)};color:var(--main);background:var(--soft);height:32px;padding:0 14px;border-radius:999px;flex:none">${on ? '끄기' : '켜기'}</button>` : ''}</div>`;
  const line = (t, icon, trail, attrs) => `<${attrs.startsWith('href') ? 'a' : 'button'} ${attrs} class="row" style="gap:10px;height:46px;padding:0 12px;text-decoration:none;width:100%"><span style="color:var(--main);width:22px">${I(icon, 18)}</span><span class="sp" style="${F(15)}">${t}</span><span style="color:var(--faint)">${I(trail, 15, 2.4)}</span></${attrs.startsWith('href') ? 'a' : 'button'}>`;
  const div = `<div style="height:1px;background:var(--line);margin:0 12px"></div>`;
  const wxOn = LS.get('guk-wx-on', false);
  return `<div class="card stack" style="gap:14px;padding:14px">
    ${grp('안 먹는 국', no.length ? '누르면 다시 오늘의 국 후보가 돼요.' : '레시피 위쪽 [안 먹어요]를 누르면 오늘의 국에서 빠져요.', no.length ? `<div class="flow">${no.map((s) => `<button data-act="undislike" data-id="${s.id}" class="row" style="gap:4px;${F(13)};height:30px;padding:0 10px;border-radius:999px;background:var(--soft)">${h(s.name)} ${I('x', 11, 2.6)}</button>`).join('')}</div>` : '')}
    ${grp('국 도우미 AI', '끄면 다음에 쓸 때 다시 물어봐요.', row('질문 보내기', agreed.chat, agreed.chat ? 'ai-chat-off' : '') + row('이번 주 요약', agreed.sum, agreed.sum ? 'ai-sum-off' : ''), TAPE.sky)}
    ${grp('오늘 날씨', '켜면 이 브라우저가 위치를 물어요. 대략적인 자리(소수 둘째 자리)만 Open-Meteo 날씨 서버로 보내 오늘 날씨에 맞는 국을 먼저 골라요.', row(wxOn ? (wx && wx.day === Day.today ? `날씨 쓰기 · ${skyText()}` : '날씨 쓰기 · 받는 중') : '날씨 쓰기', wxOn, wxOn ? 'wx-off' : 'wx-on', wxOn ? '오늘 날씨로 골라요' : '지금은 계절로 골라요'), TAPE.mint)}
    <div style="background:var(--paper);border-radius:16px">
      ${line('문의하기', 'chat', 'chevR', 'data-act="help"')}${div}
      ${line('사용 설명서', 'book', 'chevR', 'data-act="guide"')}${div}
      ${line('개인정보 처리방침', 'lock', 'ext', 'href="/guk/privacy.html" target="_blank" rel="noopener"')}${div}
      ${line('기록 내보내기 (파일로 저장)', 'save', 'chevR', 'data-act="export"')}${div}
      ${line('기록 불러오기', 'load', 'chevR', 'data-act="import"')}${div}
      ${line('아이폰 앱 받기', 'phone', 'ext', 'href="https://apps.apple.com/kr/app/id6844034840" target="_blank" rel="noopener"')}
    </div>
    <div class="sub" style="${F(12)};text-align:center">1일1국 웹판 · 기록은 이 브라우저에만 남아요</div></div>`;
}
function helperStrip() {
  const f = weekFacts(), open = UI.stripOpen, ag = agreed.sum, off = agreed.sumOff;
  let body = '';
  if (open) {
    if (!ag && !off) {
      body = `<div class="stack" style="gap:8px;padding-top:7px"><div style="${F(14)};line-height:1.45">${h(f.local)}</div>
        <div class="sub" style="${F(12)}">AI가 하루 한 번 이번 주를 정리해 줄까요? 이번 주 끓인 국 이름, 냉장고 재료 이름과 어림 기한만 1일1국 서버를 거쳐 Anthropic(Claude)으로 보내요.</div>
        <div class="row" style="gap:8px"><button data-act="sum-yes" style="${F(13.5)};color:#fff;background:var(--green);height:36px;padding:0 14px;border-radius:10px">AI 정리 받기</button><button data-act="sum-no" class="sub" style="${F(13.5)};height:36px;padding:0 8px">안 할래요</button><span class="sp"></span><a href="/guk/privacy.html" target="_blank" rel="noopener" class="sub" style="${F(12)}">방침</a></div></div>`;
    } else {
      const t = (ag ? Sum.text : null) || f.local, wait = ag && Sum.busy && !Sum.text;
      body = `<div style="${F(14)};line-height:1.45;padding-top:7px;${wait ? 'opacity:.45' : ''}">${h(t)}</div>`;
    }
    const bars = f.days.map((on, i) => `<div class="sp" style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px"><span style="width:100%;height:${on ? 20 : 5}px;border-radius:2px;background:${on ? 'var(--green)' : 'var(--line)'}"></span><span class="sub" style="${F(10)}">${'월화수목금토일'[i]}</span></div>`).join('');
    const stamp = ag && Sum.text && Sum.at ? `오늘 ${Day.time(Sum.at)} 정리` : '이 브라우저 기록으로 셈';
    body += `<div class="row" role="img" aria-label="이번 주 국 끓인 날 ${f.days.filter(Boolean).length}일" style="gap:4px;height:38px;align-items:flex-end;padding-top:9px">${bars}</div>
      <div class="row" style="gap:8px;padding-top:4px"><span class="sub" style="${F(11.5)}">${stamp}</span>
      ${ag ? `<button data-act="sum-off" class="sub u" style="${F(11.5)}">AI 끄기</button>` : off ? `<button data-act="sum-yes" class="u" style="${F(11.5)};color:var(--green)">AI 정리 받기</button>` : ''}
      <span class="sp"></span><button data-act="tab" data-t="4" class="row" style="gap:3px;${F(13.5)};color:var(--green);min-height:32px">더 이야기하기 ${I('chevR', 13, 2.6)}</button></div>`;
  }
  return `<div class="paper" style="position:relative;padding:11px 13px 9px;margin-top:6px"><span class="tape" aria-hidden="true" style="--tape:${TAPE.mint};position:absolute;left:18px;top:-8px;width:62px;height:16px;transform:rotate(-4deg)"></span>
    <button data-act="strip" class="row" style="gap:7px;width:100%;min-height:26px" aria-expanded="${open}" aria-label="국 도우미, ${h(f.short)}">
      <span style="${F(14)};color:var(--green);flex:none">국 도우미</span>
      <span class="sp cap1" style="${F(13)};color:${open ? 'var(--ink2)' : 'var(--ink)'}">${open ? '이번 주' : h(f.short)}</span>
      <span class="row" style="gap:3px;flex:none;${F(12.5)};height:26px;padding:0 10px;border-radius:999px;color:${open ? 'var(--green)' : '#fff'};background:${open ? 'var(--greenS)' : 'var(--green)'}">${open ? '접기' : '펼치기'}<span style="display:inline-flex;transform:rotate(${open ? 180 : 0}deg)">${I('chevD', 12, 3)}</span></span>
    </button>${body}</div>`;
}
function recentSoups() {
  const days = [-4, -3, -2, -1, 0, 1, 2].map((n) => Day.add(new Date(), n)), r = ST().round ? 21 : 11;
  const ids = days.map((d) => soupOn(Day.key(d))).filter(Boolean).map((s) => s.id), dup = new Set(ids).size !== ids.length;
  const tmr = Day.key(Day.add(new Date(), 1));
  return `<div class="card stack" style="gap:10px">
    <div class="row"><span class="sp">${lab(ST().recent, TAPE.yel, 17)}</span><span style="${F(13)};color:${dup ? 'var(--main)' : 'var(--ink2)'}">${!ids.length ? '날짜를 눌러 적어 봐요' : dup ? '겹친 국이 있어요' : '안 겹쳤어요'}</span></div>
    <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;align-items:start">${days.map((d) => {
      const k = Day.key(d), s = soupOn(k), isT = k === Day.today, plan = s && !S.logs[k], sk = !s && S.skips[k];
      const inner = sk ? `<span style="position:absolute;inset:0;background:#fff;border:1.5px dashed var(--faint);border-radius:${r}px;display:flex;align-items:center;justify-content:center;>${SKIP[sk.kind] ? ski(sk.kind, 22) : ''}</span>`
        : s ? `<span style="position:absolute;inset:0;opacity:${plan ? .5 : 1}">${soupPic(s, { steam: false, r })}</span>${plan ? `<span style="position:absolute;inset:0;border:1.5px dashed var(--main);border-radius:${r}px"></span>` : ''}`
        : `<span style="color:var(--faint)">${I('plus', 13, 2.6)}</span>`;
      return `<button data-act="pickday" data-k="${k}" style="display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0" aria-label="${Day.label(d)} ${s ? h(s.name) + (plan ? ' 끓일 국' : '') : '비어 있음'}">
        <span style="${F(11)};color:${isT ? 'var(--ink)' : 'var(--ink2)'}">${isT ? '오늘' : k === tmr ? '내일' : WD[d.getDay()]}</span>
        <span style="position:relative;display:flex;align-items:center;justify-content:center;width:${ST().round ? '42px' : '100%'};height:42px;border-radius:${r}px;background:var(--soft);overflow:hidden">${inner}</span>
        <span style="${F(11)};height:32px;text-align:center;line-height:1.15;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${h(s ? s.name : sk && SKIP[sk.kind] ? SKIP[sk.kind].name : '')}</span></button>`;
    }).join('')}</div></div>`;
}
function fridgeChip(n) {
  const on = S.fridge.has(n), sea = inSeason(n);
  return `<button data-act="fridge" data-n="${h(n)}" aria-pressed="${on}" aria-label="${h(n)}${sea ? ', 제철' : ''}" class="row" style="gap:3px;${F(13.5)};padding:7px 12px;border-radius:999px;color:${on ? '#fff' : 'var(--ink2)'};background:${on ? 'var(--green)' : 'var(--bg)'}">${sea ? `<span style="color:${on ? 'rgba(255,255,255,.9)' : 'var(--green)'}">${I('leaf', 11)}</span>` : ''}${h(n)}</button>`;
}
function morningCheck() {
  const have = MORNING.filter((n) => S.fridge.has(n)).length, rd = ready(), b = bestBuy();
  return `<div class="card stack" style="gap:11px">
    <div class="row" style="gap:8px;align-items:baseline">${lab('아침 국 재료 체크', TAPE.sky, 15)}<span class="sub" style="${F(12)}">있는 것을 눌러요</span><span class="sp"></span><span style="${F(13)};color:var(--green)">${have} / ${MORNING.length}</span></div>
    <div class="flow">${MORNING.map(fridgeChip).join('')}</div>
    ${rd.slice(0, 3).map((s) => `<button data-act="recipe" data-id="${s.id}" class="row" style="gap:10px">${thumb(s, 48, 36, 9)}<span class="sp"><span style="display:block;${F(15)}">${h(s.name)}</span><span class="sub" style="display:block;${F(12.5)}">${h([hot(s) && hot(s) + ' 먼저 써요', s.timeText].filter(Boolean).join(' · '))}</span></span><span style="color:var(--faint)">${I('chevR', 14, 2.6)}</span></button>`).join('')}
    <button data-act="tab" data-t="1" class="row" style="gap:8px;padding:12px 14px;border-radius:12px;color:var(--green);background:var(--greenS);${F(15)}"><span class="sp">${rd.length ? `지금 끓일 수 있는 국 ${rd.length}가지` : '재료를 누르면 끓일 수 있는 국이 나와요'}</span>${I('chevR', 15, 2.6)}</button>
    ${b ? `<div class="row" style="gap:8px;padding:0 4px"><div class="sp"><div style="${F(14)}">${h(b.name)}만 사면</div><div class="sub" style="${F(12.5)}">${h(b.soups.slice(0, 3).map((s) => s.name).join(' · ') + (b.soups.length > 3 ? ` 외 ${b.soups.length - 3}가지` : ''))}도 돼요</div></div><button data-act="toggle-shop" data-n="${h(b.name)}" data-from="아침 국 재료" style="${F(12.5)};color:${inCart(b.name) ? 'var(--ink2)' : 'var(--main)'};flex:none">${inCart(b.name) ? '담았어요' : '장보기에 담기'}</button></div>` : ''}
  </div>`;
}
function pageHome() {
  const soup = todaySoup(), done = !!S.logs[Day.today], n = skipNote();
  const top = `<div class="row" style="padding-top:4px;gap:6px">${titleMark()}<span class="sp"></span>
    <button data-act="styling" class="chip ${UI.styling ? 'on' : ''}" aria-expanded="${UI.styling}" style="${F(15)}">${I('brush', 17)}디자인</button>
    <button data-act="setting" class="chip ${UI.setting ? 'on' : ''}" aria-expanded="${UI.setting}" style="${F(15)}">${I('gear', 17)}설정</button></div>`;
  const note = !done && !S.plans[Day.today] && !S.skips[Day.today] && n ? `<div class="paper" style="align-self:flex-start;${F(14)};color:var(--main);padding:8px 14px;border-radius:12px">${h(n.text)}</div>` : '';
  const askCard = `<button data-act="tab" data-t="4" class="row paper" style="position:relative;gap:10px;padding:16px;transform:rotate(-.6deg)"><span class="star" style="right:-8px;top:-14px">${I('starF', 34, 0)}</span><span class="sp"><span style="display:block;${F(16)}">국 도우미에게 물어보기</span><span class="sub" style="display:block;${F(13)}">뭘 끓일지, 간이 안 맞을 때, 재료가 없을 때</span></span><span style="color:var(--main)">${I('chatF', 24, 1.6)}</span></button>`;
  const foot = `<div class="row sub" style="gap:14px;flex-wrap:wrap;justify-content:center;${F(12)};padding:4px 0 6px"><button data-act="help">문의하기</button><a href="/guk/privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a>${wx && wx.day === Day.today ? `<a href="https://open-meteo.com/" target="_blank" rel="noopener">날씨 Open-Meteo</a>` : ''}<a href="/guk/">1일1국 소개</a></div>`;
  return `<div class="page wide stack">${top}${UI.styling ? stylePicker() : ''}${UI.setting ? settingsPanel() : ''}
    <div class="duo"><div class="stack">${helperStrip()}${note}${hero(soup, done)}</div><div class="stack">${recentSoups()}${morningCheck()}${askCard}</div></div>${foot}</div>`;
}

// ── 국 찾기 (FindView) ──────────────────────────────────
function findRanked() {
  return SOUPS.filter((s) => !S.dislikes.has(s.id) && hit(s, UI.findQ)).filter((s) => {
    if (UI.findOnly === 1) return s.min <= 15;
    if (UI.findOnly === 2) return !match(s).miss.length;
    if (UI.findOnly === 3) { const d = daysAgo(s.id); return (d == null ? 99 : d) > 7; }
    return true;
  }).map((s) => [s, match(s)]).sort((a, b) => {
    const fa = S.favs.has(a[0].id), fb = S.favs.has(b[0].id); if (fa !== fb) return fa ? -1 : 1;
    const x = score(a[0]), y = score(b[0]);
    return a[1].pct !== b[1].pct ? b[1].pct - a[1].pct : x !== y ? x - y : a[0].min - b[0].min;
  });
}
function soupRow(s, m, fav) {
  const miss = m.miss.map((i) => i.base), ago = agoText(s.id);
  return `<div class="row paper" style="gap:12px;padding:12px">
    <button data-act="recipe" data-id="${s.id}" class="row sp" style="gap:12px;min-width:0">${thumb(s, 64, 48, 14)}
      <span class="sp" style="min-width:0"><span style="display:block;${F(16.5)}">${h(s.name)}</span>
      <span class="cap1" style="${F(12.5)};color:${miss.length ? 'var(--ink2)' : 'var(--green)'}">${miss.length ? '없는 재료: ' + h(miss.slice(0, 3).join(' · ')) + (miss.length > 3 ? ` 외 ${miss.length - 3}` : '') : '재료가 다 있어요'}</span>
      <span class="cap1" style="${F(12)}"><span class="sub">${s.timeText} · ${s.levelText}</span>${ago ? `<span style="color:var(--soy)"> · ${ago}</span>` : ''}</span></span></button>
    ${fav != null ? `<button data-act="fav" data-id="${s.id}" aria-label="${fav ? '즐겨찾기 빼기' : '즐겨찾기'}" style="width:40px;height:44px;display:flex;align-items:center;justify-content:center;color:${fav ? '#E0AE2C' : 'var(--faint)'};flex:none">${I(fav ? 'starF' : 'star', 22, 2)}</button>` : ''}
    <button data-act="recipe" data-id="${s.id}" style="text-align:right;flex:none"><span style="display:block;${T(16)};color:${m.pct >= 80 ? 'var(--green)' : m.pct >= 50 ? 'var(--soy)' : 'var(--ink2)'}">${m.pct}%</span><span class="sub" style="display:block;${F(11)}">재료 맞음</span></button></div>`;
}
function findList() {
  const r = findRanked();
  return (r.length ? '' : `<div class="sub" style="${F(14)};padding:20px 0">맞는 국이 없어요. 냉장고 재료를 더 누르거나 '전체'로 봐요.</div>`) + `<div class="list2">${r.map(([s, m]) => soupRow(s, m, S.favs.has(s.id))).join('')}</div>`;
}
function pageFind() {
  const all = [...FRIDGE_ITEMS.filter(inSeason), ...FRIDGE_ITEMS.filter((n) => !inSeason(n))], items = UI.findAll ? all : all.slice(0, 18);
  const now = FRIDGE_ITEMS.filter(inSeason), w = wx && wx.day === Day.today ? seasonWx(wx.sky) : null;
  const no = SOUPS.filter((s) => S.dislikes.has(s.id)), r = findRanked();
  return `<div class="page wide stack">
    <div style="padding-top:8px">${htitle('냉장고에 있는 걸로<br>오늘 국 끓여요', TAPE.yel, 26)}</div>
    <div class="card stack" style="gap:10px">
      <div class="row" style="gap:8px;align-items:baseline">${lab('내 냉장고', TAPE.mint, 15)}<span class="sub" style="${F(12)}">누르면 있음 · 없음</span><span class="sp"></span><span style="${F(12.5)};color:var(--green)">${S.fridge.size}가지</span></div>
      ${now.length ? `<div style="${F(13)}"><span style="color:var(--green)">${I('leaf', 13)} ${month()}월 제철</span>&nbsp; ${h(now.join(' · '))}</div>` : ''}
      ${w ? `<div style="${F(13)}"><span class="sub">${I('cloud', 14)} ${w[0]}</span>&nbsp; ${h(w[1].join(' · '))}</div>` : ''}
      <div class="flow">${items.map(fridgeChip).join('')}<button data-act="find-all" class="sub" style="${F(13.5)};padding:6px 12px;border-radius:999px;border:1.5px dashed var(--faint)">${UI.findAll ? '접기' : '＋ 재료 더 보기'}</button></div>
    </div>
    <div class="row" style="align-items:baseline;padding:4px 2px 0;gap:8px"><span class="lab" style="--tape:${TAPE.sky};${T(18)}"><span id="findCount">국 ${r.length}가지</span></span><span class="sp"></span><span class="sub" style="${F(12.5)}">${S.favs.size ? '★ 즐겨찾기 먼저 · 재료 맞는 순' : '재료가 많이 맞는 순 · ☆ 즐겨찾기'}</span></div>
    <input id="findQ" class="field pfield" type="search" enterkeyhint="search" placeholder="국 이름이나 재료로 찾기 (예: 무)" value="${h(UI.findQ)}" style="${F(16)};padding:12px 16px;border-radius:18px" autocomplete="off">
    <div class="flow">${['전체', '15분 안에', '재료 다 있음', '7일 안에 안 먹은 것'].map((t, n) => `<button data-act="find-only" data-n="${n}" aria-pressed="${UI.findOnly === n}" style="${F(13.5)};padding:8px 12px;border-radius:12px;color:${UI.findOnly === n ? '#fff' : 'var(--ink2)'};background:${UI.findOnly === n ? 'var(--main)' : '#fff'};border:1px solid ${UI.findOnly === n ? 'var(--main)' : 'var(--rule)'}">${t}</button>`).join('')}</div>
    <div id="findList">${findList()}</div>
    ${no.length ? `<div class="stack" style="gap:8px;padding-top:8px"><div class="sub" style="${F(14)}">안 먹는 국 ${no.length}</div><div class="sub" style="${F(12)}">오늘의 국으로 추천하지 않아요. 누르면 다시 넣어요.</div><div class="flow">${no.map((s) => `<button data-act="undislike" data-id="${s.id}" class="row sub paper" style="gap:4px;${F(13)};padding:7px 12px;border-radius:12px">${I('x', 12, 2.6)} ${h(s.name)}</button>`).join('')}</div></div>` : ''}
  </div>`;
}

// ── 내 기록 (RecordView) ────────────────────────────────
function pageRecord() {
  const mo = UI.recMonth, y = mo.getFullYear(), m = mo.getMonth() + 1, pre = `${y}-${String(m).padStart(2, '0')}`;
  const inMonth = Object.keys(S.logs).filter((k) => k.startsWith(pre)).sort().reverse();
  const skipMonth = Object.keys(S.skips).filter((k) => k.startsWith(pre)).sort().reverse();
  const yearKinds = new Set(Object.keys(S.logs).filter((k) => k.startsWith(String(y))).map((k) => S.logs[k]));
  const counts = {}; Object.values(S.logs).forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  const most = Math.max(0, ...Object.values(counts)), tops = Object.keys(counts).filter((k) => counts[k] === most);
  const top = most >= 2 && tops.length === 1 ? tops[0] : null, even = Object.keys(counts).length > 0 && !top;
  const days = new Date(y, m, 0).getDate(), lead = Day.mon(mo); const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let i = 0; i < days; i++) cells.push(new Date(y, m - 1, i + 1));
  while (cells.length % 7) cells.push(null);
  const cell = (d) => {
    if (!d) return '<span></span>';
    const k = Day.key(d), s = soupOn(k), isT = k === Day.today, plan = s && !S.logs[k], sk = !s && S.skips[k];
    const bg = s ? 'var(--soft)' : isT || sk ? '#fff' : rgba(ST().soft, .5);
    const bd = isT ? '2px solid var(--ink)' : plan ? '2px dashed var(--main)' : sk ? '1.5px dashed var(--faint)' : '0';
    const inner = sk ? (SKIP[sk.kind] ? ski(sk.kind, 21) : '') : s ? `<span style="position:absolute;inset:0;opacity:${plan ? .45 : 1}">${soupPic(s, { steam: false, r: 12 })}</span>` : `<span style="${F(11)};color:${isT ? 'var(--ink)' : 'var(--faint)'}">${d.getDate()}</span>`;
    return `<button data-act="pickday" data-k="${k}" class="cell" style="background:${bg}" aria-label="${Day.label(d)} ${s ? h(s.name) + (plan ? ' 끓일 국' : '') : sk && SKIP[sk.kind] ? '국 없이 · ' + SKIP[sk.kind].name : '비어 있음'}">${inner}<span style="position:absolute;inset:0;border:${bd};border-radius:12px;pointer-events:none"></span></button>`;
  };
  const ahead = Object.keys(S.plans).filter((k) => k >= Day.today).sort();
  const t = todaySoup(), sn = skipNote();
  const stat = (v, l) => `<div class="sp paper" style="text-align:center;padding:12px 4px;min-width:0"><div class="cap1" style="${T(21)}">${h(v)}</div><div class="sub" style="${F(11.5)}">${l}</div></div>`;
  const left = `<div class="stack">
    <div class="card stack" style="gap:8px">
      <div class="row"><button data-act="month" data-n="-1" aria-label="지난달" style="padding:8px">${I('chevL', 20, 2.4)}</button><span class="sp" style="text-align:center;${F(15)}">${y}년 ${m}월 <span class="sub" style="${F(13)}">· ${inMonth.length}그릇${skipMonth.length ? ` · 쉬어 간 날 ${skipMonth.length}` : ''}</span></span><button data-act="month" data-n="1" aria-label="다음 달" style="padding:8px">${I('chevR', 20, 2.4)}</button></div>
      <div class="cal">${['월', '화', '수', '목', '금', '토', '일'].map((x) => `<span class="sub" style="text-align:center;${F(11)}">${x}</span>`).join('')}</div>
      <div class="cal">${cells.map(cell).join('')}</div>
      <div class="sub" style="${F(12)}">날짜를 누르면 국을 적어요 · 라면 · 배달처럼 국 없이 먹은 날도</div>
    </div>
    ${ahead.length ? `<div class="card stack" style="gap:10px"><div>${lab('끓일 국', TAPE.pink, 15)}</div>${ahead.map((k) => { const s = byId(S.plans[k]), d = Day.date(k); return s ? `<div class="row" style="gap:10px"><button data-act="recipe" data-id="${s.id}" class="row sp" style="gap:10px">${thumb(s, 44, 33, 9)}<span class="sp" style="${F(15)}">${h(s.name)}</span><span class="sub" style="${F(12.5)}">${Day.near(d)}</span></button><button data-act="unplan" data-k="${k}" aria-label="${h(s.name)} 빼기" class="sub" style="width:30px;height:33px;display:flex;align-items:center;justify-content:center">${I('x', 13, 2.6)}</button></div>` : ''; }).join('')}</div>` : ''}
  </div>`;
  const right = `<div class="stack">
    <button data-act="recipe" data-id="${t.id}" class="row paper" style="position:relative;gap:10px;padding:16px;background:var(--main);color:#fff;transform:rotate(-.8deg);margin-top:6px"><span class="tape" aria-hidden="true" style="--tape:${TAPE.yel};position:absolute;right:26px;top:-9px;width:70px;height:18px;transform:rotate(5deg)"></span>
      <span class="sp" style="min-width:0"><span style="display:block;${F(12.5)};opacity:.8">${S.logs[Day.today] ? '오늘 끓인 국' : S.plans[Day.today] ? '오늘 끓일 국' : h(sn ? sn.text : '오늘 추천 · ' + Day.mood(new Date()))}</span><span style="display:block;${T(23)}">${h(t.name)}</span><span style="display:block;${F(12.5)};opacity:.85">${t.timeText} · ${t.levelText} · 재료 ${t.ing.length}가지</span></span>
      <span style="width:92px;height:70px;flex:none;border-radius:16px;overflow:hidden;display:block;background:var(--soft)">${soupPic(t, { r: 16 })}</span></button>
    <div class="row" style="gap:8px">${stat(String(yearKinds.size), '올해 국 종류')}${stat(String(inMonth.length), '이번 달')}${stat(top ? (byId(top) || { name: '-' }).name.replace('찌개', '') : even ? '고루고루' : '-', '가장 많이')}</div>
    ${inMonth.length ? `<div class="card stack" style="gap:10px"><div>${lab(m + '월에 끓인 국', TAPE.sky, 15)}</div>${inMonth.map((k) => { const s = byId(S.logs[k]); return s ? `<button data-act="recipe" data-id="${s.id}" class="row" style="gap:10px">${thumb(s, 44, 33, 9)}<span class="sp" style="${F(15)}">${h(s.name)}</span><span class="sub" style="${F(12.5)}">${Day.label(Day.date(k))}</span></button>` : ''; }).join('')}</div>` : ''}
    ${skipMonth.length ? `<div class="card stack" style="gap:10px"><div>${lab('국 쉬어 간 날', TAPE.lilac, 15)}</div>${skipMonth.map((k) => { const sk = S.skips[k], c = SKIP[sk.kind]; return c ? `<button data-act="pickday" data-k="${k}" class="row" style="gap:10px"><span style="width:44px;height:33px;border-radius:9px;background:${rgba(ST().soft, .5)};display:flex;align-items:center;justify-content:center;flex:none">${ski(sk.kind, 22)}</span><span style="${F(15)}">${c.name}</span>${sk.memo ? `<span class="cap1" style="${F(12)};color:var(--main);background:var(--soft);padding:3px 8px;border-radius:999px;max-width:40%">${h(sk.memo)}</span>` : ''}<span class="sp"></span><span class="sub" style="${F(12.5)}">${Day.label(Day.date(k))}</span></button>` : ''; }).join('')}</div>` : ''}
  </div>`;
  const sk = streak();
  return `<div class="page wide stack"><div class="row" style="align-items:flex-end;padding-top:6px"><span class="sp" style="padding-top:2px">${htitle(m + '월의<br>국 달력', TAPE.sky, 27)}</span>${sk ? pill(`연속 ${sk}일`, '#fff', 'var(--main)') : ''}</div><div class="duo">${left}${right}</div></div>`;
}

// ── 장보기 (ShopView) ───────────────────────────────────
function checkList(title, note, items, set, tint, from) {
  return `<div class="stack" style="gap:8px"><div class="sub" style="${F(13)};padding:0 2px">${note}</div><div class="card" style="padding:8px 16px">${items.map((n, i) => {
    const have = set.has(n), c = inCart(n);
    return `<div class="row" style="gap:12px;padding:7px 0;${i < items.length - 1 ? 'border-bottom:1px solid var(--line)' : ''}">
      <button data-act="check" data-set="${from}" data-n="${h(n)}" aria-pressed="${have}" class="row sp" style="gap:12px"><span style="color:${have ? tint : 'var(--faint)'}">${I(have ? 'sqC' : 'sq', 24)}</span><span style="${F(16)};color:${have ? 'var(--ink)' : 'var(--ink2)'}">${h(n)}</span>${inSeason(n) ? `<span class="row" style="gap:3px;${F(11.5)};color:var(--green);background:var(--greenS);padding:2px 7px;border-radius:999px">${I('leaf', 11)}제철</span>` : ''}</button>
      <button data-act="toggle-shop" data-n="${h(n)}" data-from="${from === 'fridge' ? '냉장고' : '부엌 필수품'}" aria-label="${h(n)} ${c ? '장보기에서 빼기' : '장보기에 담기'}" style="width:36px;height:32px;display:flex;align-items:center;justify-content:center;color:${c ? 'var(--main)' : 'var(--faint)'}">${I(c ? 'cartF' : 'cartPlus', 21)}</button></div>`;
  }).join('')}</div></div>`;
}
function pageShop() {
  const left = S.shop.filter((x) => !x.done), got = S.shop.filter((x) => x.done), p = UI.shopPart;
  const row = (i) => `<div class="row" style="gap:12px;padding:8px 0">
    <button data-act="shop-done" data-id="${i.id}" aria-label="${h(i.name)} ${i.done ? '안 산 것으로' : '샀어요'}" style="color:${i.done ? 'var(--green)' : 'var(--faint)'}">${I(i.done ? 'checkC' : 'circle', 24)}</button>
    <div class="sp"><div style="${F(16)};color:${i.done ? 'var(--ink2)' : 'var(--ink)'};${i.done ? 'text-decoration:line-through' : ''}">${h(i.name)}</div>${i.from || i.amount ? `<div class="sub" style="${F(12.5)}">${h([i.from, i.amount].filter(Boolean).join(' · '))}</div>` : ''}</div>
    <button data-act="shop-del" data-id="${i.id}" aria-label="${h(i.name)} 지우기" style="color:var(--faint);padding:6px">${I('x', 14, 2.6)}</button></div>`;
  let body;
  if (p === 1) body = checkList('냉장고에 있는 재료', "있는 것에 체크하면 '국 찾기'에서 끓일 수 있는 국이 나와요", FRIDGE_ITEMS, S.fridge, 'var(--green)', 'fridge');
  else if (p === 2) body = checkList('부엌 필수품 · 양념', '있는 것에 체크해요. 떨어진 건 오른쪽 장바구니로 장보기에 담아요', PANTRY_ITEMS, S.pantry, 'var(--soy)', 'pantry');
  else body = `<div class="sub" style="${F(13.5)};line-height:1.45;padding:0 4px;margin-top:-4px">냉장고 · 부엌 필수품 체크리스트에서 필요한 재료의 장바구니 ${I('cart', 16)} 를 누르면 여기 목록으로 들어와요</div>
    <div class="row" style="gap:8px"><input id="shopNew" class="field pfield" enterkeyhint="done" placeholder="살 것 적기 (예: 두부)" style="${F(16)};padding:13px 16px;border-radius:18px" autocomplete="off"><button data-act="shop-add" aria-label="담기" style="width:48px;height:48px;border-radius:12px;box-shadow:0 1px 1px rgba(13,58,50,.14),0 4px 10px rgba(13,58,50,.16);background:var(--main);color:#fff;display:flex;align-items:center;justify-content:center;flex:none">${I('plus', 20, 2.6)}</button></div>
    ${!S.shop.length ? `<div style="text-align:center;padding:40px 0" class="sub"><div style="color:var(--faint)">${I('cart', 40, 1.6)}</div><div style="${F(14)};margin-top:8px">레시피에서 '없는 재료 장보기에 담기'를 누르면<br>여기에 모여요</div></div>` : ''}
    ${left.length ? `<div class="card" style="padding:8px 16px">${left.map(row).join('')}</div>` : ''}
    ${got.length ? `<div class="row" style="padding:0 4px"><span class="sp sub" style="${F(14)}">산 것 ${got.length}</span><button data-act="shop-home" style="${F(13)};color:var(--green)">집에 넣고 지우기</button></div><div class="card" style="padding:8px 16px">${got.map(row).join('')}</div>` : ''}`;
  return `<div class="page stack" style="max-width:720px">
    <div style="padding-top:8px">${htitle(['장보기', '우리 집 냉장고', '부엌 필수품'][p], [TAPE.yel, TAPE.mint, TAPE.lilac][p], 28)}</div>
    <div class="row" style="gap:6px;align-items:flex-end;border-bottom:3px solid ${['var(--main)', 'var(--green)', 'var(--soy)'][p]}">${['장보기', '냉장고', '부엌 필수품'].map((t, n) => `<button data-act="shop-part" data-n="${n}" aria-pressed="${p === n}" class="sp" style="text-align:center;${F(15)};height:44px;border-radius:12px 12px 0 0;color:${p === n ? '#fff' : 'var(--ink2)'};background:${p === n ? ['var(--main)', 'var(--green)', 'var(--soy)'][n] : 'var(--sand)'}">${t}${n === 0 && left.length ? ' ' + left.length : n === 1 ? ' ' + S.fridge.size : n === 2 ? ' ' + S.pantry.size : ''}</button>`).join('')}</div>
    ${body}</div>`;
}

// ── 국 도우미 (HelperView) ──────────────────────────────
function helperView(from, modal) {
  const soup = chatSoup(from), t = Chat.now, lines = t ? t.lines : [], busy = !!(Chat.cur && Chat.waiting.has(Chat.cur)), ok = agreed.chat;
  const chips = soup ? ['싱겁게 됐어요', `${soup.name} 재료 대신 쓸 것`, '덜 맵게 · 아이도 먹게', '남은 국 보관은?']
    : (() => { const r = ready()[0], x = r && hot(r); return ['집에 있는 걸로 뭐 끓일까요?', x ? `${x} 있는데 어떻게 끓여요?` : '제일 간단한 국 알려 주세요', '국이 짜게 됐어요', '남은 국 보관은?']; })();
  const last = lines[lines.length - 1];
  const showChips = ok && !busy && (!last || Day.key(new Date(last.at)) !== Day.today || last.soup !== (soup ? soup.name : null));
  let msgs = '';
  lines.forEach((l, n) => {
    const p = lines[n - 1];
    if (!p || Day.key(new Date(p.at)) !== Day.key(new Date(l.at)) || p.soup !== l.soup) {
      const k = Day.key(new Date(l.at));
      msgs += `<div class="sub" style="${F(12)};text-align:center;padding-top:6px">${h([k === Day.today ? '오늘' : Day.label(new Date(l.at)), l.soup].filter(Boolean).join(' · '))}</div>`;
    }
    msgs += `<div class="bub ${l.role === 'user' ? 'me' : 'ai'}" style="${F(15.5)}">${h(l.text)}</div>`;
  });
  const consent = `<div class="card stack" style="gap:12px;margin-top:6px">
    <div>${lab('질문을 AI에게 보내도 될까요?', TAPE.yel, 20)}</div>
    <div style="${F(15)};line-height:1.45">국 도우미는 Anthropic 회사의 AI 'Claude'가 답해요. 물어볼 때 아래 내용이 1일1국 서버를 거쳐 Anthropic(미국)으로 가요.</div>
    <div style="${F(15)};line-height:1.5">· 적은 질문과 이어진 대화<br>· 보고 있는 국의 이름과 레시피<br>· '안 먹어요'로 고른 국 이름<br>· 냉장고에 체크한 재료와 그걸로 되는 국 이름</div>
    <div class="sub" style="${F(14)};line-height:1.45">이름 · 위치 · 사진 · 국 기록은 보내지 않아요. 나눈 대화는 이 브라우저에만 남아요. 질문에 개인정보는 적지 말아 주세요. 하루 질문 수를 세려고 무작위 번호만 서버에 이틀 안쪽으로 둬요.</div>
    <a href="/guk/privacy.html" target="_blank" rel="noopener" style="${F(14)};color:var(--main)">개인정보 처리방침 보기</a>
    <button data-act="chat-yes" class="big" style="${F(18)}">동의하고 물어보기</button>
    <button data-act="chat-no" class="sub" style="${F(16)};height:40px;text-align:center">안 할래요</button>
    <div class="sub" style="${F(13)};text-align:center">동의하지 않아도 다른 기능은 모두 쓸 수 있어요.</div></div>`;
  const head = `<div class="row" style="gap:8px;padding:${modal ? '18px 18px 10px 10px' : '18px 0 10px'}">
    <button data-act="chat-list" aria-label="지난 대화" style="width:40px;height:44px;display:flex;align-items:center;justify-content:center">${I('menu', 21, 2.2)}</button>
    <div class="sp"><div>${htitle('국 도우미', TAPE.mint, 22)}</div><div class="sub" style="${F(13)}">${soup ? h(soup.name) + ' 끓이며 궁금한 걸 물어봐요' : '국 끓이며 궁금한 걸 물어봐요'}</div></div>
    <button data-act="chat-new" aria-label="새 대화" style="width:44px;height:44px;display:flex;align-items:center;justify-content:center">${I('pen', 21, 2.1)}</button>
    ${modal ? `<button data-act="close" class="x" aria-label="닫기">${I('x', 16, 2.6)}</button>` : ''}</div>`;
  const body = `<div class="stack chatbox" style="gap:10px;padding:0 ${modal ? 18 : 0}px 12px;${modal ? 'flex:1 0 auto' : ''}">
    ${!ok ? consent : ''}${msgs}
    ${showChips ? `<div class="sub" style="${F(13)};padding-top:6px">이렇게 물어볼 수 있어요</div><div class="flow">${chips.map((c) => `<button data-act="chat-chip" data-q="${h(c)}" class="paper" style="${F(14)};padding:9px 13px;border-radius:12px">${h(c)}</button>`).join('')}</div>` : ''}
    ${busy ? `<div class="row sub" style="gap:8px;${F(13)}"><span class="dots"><i></i><i></i><i></i></span>국 도우미가 생각하고 있어요</div>` : ''}</div>`;
  const input = ok ? `<div class="stack" style="gap:6px;padding:10px ${modal ? 14 : 0}px ${modal ? 14 : 4}px;background:var(--bg);position:sticky;bottom:${modal ? 0 : 'calc(var(--dock) + 8px + env(safe-area-inset-bottom))'};text-align:center">
    ${Chat.left != null ? `<div class="sub" style="${F(11.5)}">오늘 남은 질문 ${Chat.left}번</div>` : ''}
    <div class="inbar"><textarea class="chatin" rows="1" placeholder="예) 국이 너무 짜요" maxlength="300" style="${F(16)}" aria-label="질문"></textarea><button data-act="chat-send" class="send" aria-label="보내기" disabled>${I('up', 20, 2.6)}</button></div>
    <div class="sub" style="${F(11)}">AI 답이라 틀릴 수 있어요. 상한 음식 · 알레르기는 꼭 직접 확인해요.</div>
    <button data-act="chat-cancel" class="sub u" style="${F(11)};align-self:center">AI 보내기 동의 취소</button></div>` : '';
  return head + body + input;
}
function drawer() {
  if (!UI.list) return '';
  const all = Chat.sorted();
  const group = (ms) => { const n = Day.diff(new Date(ms), new Date()); return n === 0 ? '오늘' : n === 1 ? '어제' : n < 7 ? '지난 7일' : '더 예전'; };
  const when = (ms) => { const n = Day.diff(new Date(ms), new Date()); const d = new Date(ms); return n <= 1 ? Day.time(ms) : `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  const at = (t) => (t.lines.length ? t.lines[t.lines.length - 1].at : 0), title = (t) => (t.lines.find((l) => l.role === 'user') || { text: '새 대화' }).text;
  let list = '';
  all.forEach((t, n) => {
    if (!n || group(at(all[n - 1])) !== group(at(t))) list += `<div class="sub" style="${F(13)};padding:10px 10px 0">${group(at(t))}</div>`;
    list += `<div class="row" style="gap:4px;border-radius:14px;background:${t.id === Chat.cur ? 'var(--paper)' : 'transparent'}">
      <button data-act="chat-open" data-id="${t.id}" class="sp" style="padding:8px 0 8px 10px;min-width:0"><span class="cap1" style="${F(15.5)}">${h(title(t))}</span><span class="cap1 sub" style="${F(12)}">${h([t.soup, when(at(t))].filter(Boolean).join(' · '))}</span></button>
      <button data-act="chat-del" data-id="${t.id}" aria-label="${h(title(t))} 지우기" class="sub" style="width:44px;height:44px;display:flex;align-items:center;justify-content:center">${I('trash', 17)}</button></div>`;
  });
  return `<div class="drawer" role="dialog" aria-modal="true" aria-label="지난 대화"><div class="pane">
    <div style="padding:0 10px">${htitle('지난 대화', TAPE.yel, 20)}</div>
    <button data-act="chat-new" class="row" style="gap:8px;justify-content:center;height:48px;border-radius:12px;background:var(--main);color:#fff;${F(16)}">${I('pen', 19, 2.2)}새 대화</button>
    <div style="flex:1;overflow:auto">${all.length ? list : `<div class="sub" style="${F(14)};padding:10px">아직 나눈 대화가 없어요</div>`}</div>
    <div style="padding:0 10px"><div class="sub" style="${F(12.5)}">대화는 이 브라우저에만 남아요</div>${all.length ? `<button data-act="chat-wipe" class="u" style="${F(13.5)};height:44px">대화 모두 지우기</button>` : ''}</div>
  </div><button class="dim" data-act="chat-list-close" aria-label="목록 닫기"></button></div>`;
}
function pageHelper() { return `<div class="page stack" style="max-width:760px;gap:0;min-height:100vh;min-height:100dvh">${helperView(null, false)}</div>`; }

// ── 창들 ───────────────────────────────────────────────
function recipeSheet(L) {
  const s = byId(L.id); if (!s) return '';
  const today = S.logs[Day.today] === s.id, no = S.dislikes.has(s.id), c = credit(s.id), miss = [...match(s).miss, ...missingPantry(s)];
  L.done = L.done || new Set();
  return `<div class="sheet tall" role="dialog" aria-modal="true" aria-label="${h(s.name)} 레시피"><div class="stack" style="padding:18px 18px 0">
    <div class="row"><button data-act="dislike" data-id="${s.id}" class="row" class="row paper" style="gap:6px;${F(13)};height:36px;padding:0 12px;border-radius:12px;color:${no ? '#fff' : 'var(--ink2)'};background:${no ? 'var(--ink2)' : '#fff'}">${I(no ? 'downF' : 'down', 17)}${no ? '안 먹는 국' : '안 먹어요'}</button><span class="sp"></span><button data-act="close" class="x" aria-label="닫기">${I('x', 16, 2.6)}</button></div>
    <div class="stack" style="gap:6px;align-items:center;text-align:center">
      <div style="position:relative;width:100%;margin-top:8px"><div class="paper" style="height:220px;overflow:hidden;padding:${photoId(s.id) ? 0 : 14}px;border-radius:14px">${soupPic(s, { r: photoId(s.id) ? 14 : 0, eager: true })}</div><span class="tape" aria-hidden="true" style="--tape:${TAPE.sky};position:absolute;left:calc(50% - 40px);top:-9px;width:80px;height:18px;transform:rotate(-2deg)"></span></div>
      ${c && photoId(s.id) ? `<a href="${h(c.url)}" target="_blank" rel="noopener" class="sub cap1" style="${F(10.5)};text-decoration:none">${c.author === 'AI 그림' ? 'AI로 만든 그림 · ' + h(c.note || c.license) : '사진 · ' + h(c.author) + ' · ' + h(c.license) + ' · 위키미디어 공용'}</a>` : ''}
      <div style="${T(30)}">${h(s.name)}</div><div class="sub" style="${F(14.5)}">${h(s.tag)}</div>
      <div class="row" style="gap:6px;padding-top:2px">${pill(s.timeText)}${pill(s.levelText)}${pill(s.serves + '인분')}</div>
      ${!today && agoText(s.id) ? `<div style="${F(13)};color:var(--soy)">${agoText(s.id)}</div>` : ''}
    </div>
    <div class="card stack" style="gap:10px">
      <div class="row"><span class="sp">${lab('재료', TAPE.mint, 19)}</span>${miss.length ? `<button data-act="cart-soup" data-id="${s.id}" data-toast="1" style="${F(12.5)};color:var(--main)">없는 재료 장보기에 담기</button>` : ''}</div>
      ${s.ing.map((i) => { const have = hasIng(i); return `<div class="row" style="gap:8px;padding:2px 0"><span style="color:${have ? (i.fresh ? 'var(--green)' : 'var(--soy)') : 'var(--faint)'}">${I(have ? 'checkC' : 'circle', 21)}</span><span style="${F(15.5)};color:${i.key ? 'var(--ink)' : 'var(--ink2)'}">${h(i.name)}</span>${i.opt ? `<span class="sub" style="${F(12)}">있으면</span>` : ''}<span class="sp"></span><span class="sub" style="${F(14)};text-align:right">${h(i.amount)}</span></div>`; }).join('')}
      <div class="sub" style="${F(12)}">초록은 냉장고에, 갈색은 부엌 필수품에 있는 거예요 · 장보기 탭에서 바꿔요</div>
      ${s.ing.some((i) => i.base === '코인육수') ? `<div class="sub" style="${F(12)}">코인육수는 제품마다 진하기가 달라요. 다시다 1/2큰술로 바꿔도 돼요. 간은 마지막에 봐요.</div>` : ''}
    </div>
    <button data-act="ask-recipe" data-id="${s.id}" class="row paper" style="gap:12px;padding:16px"><span style="color:var(--main)">${I('chatF', 24, 1.6)}</span><span class="sp"><span style="display:block;${F(15.5)}">국 도우미에게 물어보기</span><span class="sub" style="display:block;${F(12.5)}">싱거워요 · 재료가 없어요 · 덜 맵게 …</span></span><span class="sub">${I('chevR', 16, 2.4)}</span></button>
    <div class="card stack" style="gap:12px"><div>${lab('끓이는 순서', TAPE.yel, 19)}</div>
      ${s.steps.map((t, n) => { const d = L.done.has(n); return `<button data-act="step" data-n="${n}" class="row" style="gap:12px;align-items:flex-start"><span style="flex:none;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;${F(15)};color:${d ? '#fff' : 'var(--ink)'};background:${d ? 'var(--green)' : 'var(--soft)'}">${n + 1}</span><span class="sp" style="${F(16)};line-height:1.55;color:${d ? 'var(--ink2)' : 'var(--ink)'};${d ? 'text-decoration:line-through' : ''}">${h(t)}</span></button>`; }).join('')}
      <div class="sub" style="${F(12)}">다 한 순서는 눌러서 지워요</div></div>
    <div style="height:8px"></div></div>
    <div style="position:sticky;bottom:0;padding:24px 18px 10px;background:linear-gradient(rgba(251,241,223,0),var(--bg) 40%)">
      <button data-act="cook" data-id="${s.id}" class="big" style="${F(18)};background:${today ? 'var(--ink2)' : 'var(--main)'}">${today ? '오늘 도장 찍었어요 · 취소하기' : '다 끓였어요 · 오늘 도장 찍기'}</button>
      <div style="position:relative">${L.menu ? `<div class="card stack" style="position:absolute;bottom:42px;left:50%;transform:translateX(-50%);width:220px;padding:6px;gap:0;box-shadow:0 10px 30px rgba(0,0,0,.18);border-radius:18px">${[['내일', 1], ['모레', 2]].map(([t, n]) => `<button data-act="plan" data-id="${s.id}" data-n="${n}" style="${F(16)};height:44px;padding:0 14px;border-radius:12px;text-align:left">${t}</button>`).join('<div style="height:1px;background:var(--line);margin:0 10px"></div>')}<div style="height:1px;background:var(--line);margin:0 10px"></div><button data-act="plan-date" data-id="${s.id}" style="${F(16)};height:44px;padding:0 14px;border-radius:12px;text-align:left">날짜 고르기</button></div>` : ''}
      <button data-act="plan-menu" class="sub" aria-expanded="${!!L.menu}" style="${F(14)};width:100%;height:36px;text-align:center">다른 날 끓일래요</button></div>
    </div></div>`;
}
function pickSkipHTML(L) {
  const k = L.k, ahead = k > Day.today, sk = S.skips[k];
  if (ahead || L.q) return '';
  const cur = L.kind || (sk && sk.kind);
  return `<div class="card stack" style="gap:10px"><div>${lab('오늘은 국 말고', TAPE.lilac, 15)}</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${Object.keys(SKIP).map((c) => `<button data-act="skip-kind" data-k="${c}" aria-pressed="${cur === c}" style="text-align:center;padding:9px 0;border-radius:14px;background:${cur === c ? 'var(--soft)' : 'var(--paper)'};box-shadow:inset 0 0 0 ${cur === c ? 2 : 1}px ${cur === c ? 'var(--main)' : 'var(--rule)'}"><span style="display:block;line-height:1">${ski(c, 26)}</span><span style="${F(14)}">${SKIP[c].name}</span></button>`).join('')}</div>
    <input id="skipMemo" class="field" maxlength="30" placeholder="한 줄 메모 (예: 남편이 시켜 줌)" value="${h(L.memo != null ? L.memo : sk ? sk.memo : '')}" style="${F(15)};background:var(--paper);border-radius:12px;padding:11px 14px" autocomplete="off">
    ${cur ? `<button data-act="skip-save" class="big" style="${F(17)};height:48px">${SKIP[cur].save} 남기기</button>` : ''}</div>`;
}
function pickListHTML(L) {
  const k = L.k, now = soupOn(k);
  const list = SOUPS.filter((s) => hit(s, L.q || '')).map((s) => [s, score(s)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  return `<div class="card" style="padding:6px 16px">${list.map((s, i) => `<button data-act="pick-soup" data-id="${s.id}" class="row" style="gap:12px;width:100%;padding:9px 0;${i < list.length - 1 ? 'border-bottom:1px solid var(--line)' : ''}">${thumb(s, 48, 36, 9)}<span class="sp"><span style="display:block;${F(16)}">${h(s.name)}</span>${agoText(s.id) ? `<span style="display:block;${F(12)};color:var(--soy)">${agoText(s.id)}</span>` : ''}</span>${now && now.id === s.id ? `<span style="color:var(--green)">${I('checkC', 22)}</span>` : ''}</button>`).join('') || `<div class="sub" style="${F(14)};padding:14px 0">맞는 국이 없어요</div>`}</div>`;
}
function pickSheet(L) {
  const k = L.k, d = Day.date(k), ahead = k > Day.today, has = soupOn(k) || S.skips[k];
  return `<div class="sheet tall" role="dialog" aria-modal="true" aria-label="${Day.label(d)}">
    <div class="shead"><div class="sp">${htitle(Day.label(d), TAPE.yel, 18)}<span class="sub" style="${F(14)}"> ${ahead ? '끓일 국' : '무엇을 먹었나요'}</span></div><button data-act="close" class="x" aria-label="닫기">${I('x', 16, 2.6)}</button></div>
    <div class="stack" style="padding:0 18px 22px">
      <input id="pickQ" class="field pfield" type="search" placeholder="국 이름이나 재료 (예: 어묵)" value="${h(L.q || '')}" style="${F(16)}" autocomplete="off">
      ${has ? `<button data-act="pick-clear" class="paper" style="${F(16)};color:var(--main);height:48px;text-align:center">${ahead ? '끓일 국에서 빼기' : '이날 기록 지우기'}</button>` : ''}
      <div id="pickSkip">${pickSkipHTML(L)}</div>
      <div id="pickList">${pickListHTML(L)}</div>
    </div></div>`;
}
function dateSheet(L) {
  const s = byId(L.id), first = Day.add(new Date(), 1);
  const mo = L.mo || new Date(first.getFullYear(), first.getMonth(), 1); L.mo = mo;
  const sel = L.sel || first; L.sel = sel;
  const y = mo.getFullYear(), m = mo.getMonth(), days = new Date(y, m + 1, 0).getDate(), lead = Day.mon(mo);
  let cells = ''; for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let i = 1; i <= days; i++) {
    const d = new Date(y, m, i), ok = Day.key(d) >= Day.key(first), on = Day.key(d) === Day.key(sel);
    cells += `<button ${ok ? `data-act="date-sel" data-k="${Day.key(d)}"` : 'disabled'} style="aspect-ratio:1;border-radius:50%;${F(16)};text-align:center;color:${on ? '#fff' : ok ? 'var(--ink)' : 'var(--faint)'};background:${on ? 'var(--main)' : 'transparent'}">${i}</button>`;
  }
  const canPrev = new Date(y, m, 1) > new Date(first.getFullYear(), first.getMonth(), 1);
  return `<div class="sheet" role="dialog" aria-modal="true" aria-label="끓일 날 고르기" style="max-width:460px">
    <div class="shead"><div class="sp">${htitle(h(s.name) + ', 언제 끓일까요?', TAPE.mint, 20)}</div><button data-act="close" class="x" aria-label="닫기">${I('x', 16, 2.6)}</button></div>
    <div class="stack" style="padding:0 18px 20px"><div class="card stack" style="gap:8px">
      <div class="row"><button data-act="date-mo" data-n="-1" ${canPrev ? '' : 'disabled style="opacity:.3"'} aria-label="지난달" style="padding:8px;color:var(--main)">${I('chevL', 20, 2.4)}</button><span class="sp" style="text-align:center;${F(16)}">${y}년 ${m + 1}월</span><button data-act="date-mo" data-n="1" aria-label="다음 달" style="padding:8px;color:var(--main)">${I('chevR', 20, 2.4)}</button></div>
      <div class="cal">${['월', '화', '수', '목', '금', '토', '일'].map((x) => `<span class="sub" style="text-align:center;${F(11)}">${x}</span>`).join('')}${cells}</div></div>
      <button data-act="date-save" class="big" style="${F(18)}">${Day.label(sel)}에 적기</button></div></div>`;
}
function helpSheet(L) {
  const msgs = L.msgs || [];
  const bub = (t, from) => {
    const me = from === 'user';
    return `<div class="bub ${me ? 'me' : 'ai'}" style="${F(14.5)};${me ? 'background:var(--main)' : from === 'op' ? 'background:#F2F7ED' : ''}">${from === 'ai' ? `<div class="sub" style="${F(11)}">AI 답변</div>` : from === 'op' ? `<div style="${F(11)};color:#4F7A3B">관리자</div>` : ''}${h(t)}</div>`;
  };
  return `<div class="sheet tall" role="dialog" aria-modal="true" aria-label="문의하기" style="display:flex;flex-direction:column">
    <div class="shead"><div class="sp">${htitle('문의하기', TAPE.sky, 20)}</div><button data-act="close" class="x" aria-label="닫기">${I('x', 16, 2.6)}</button></div>
    <div class="stack helpbox" style="gap:10px;padding:0 16px 12px;flex:1">
      ${bub('안녕하세요! 1일1국을 쓰다가 궁금한 점이나 고칠 점, 바라는 국을 남겨 주세요. AI 가 먼저 답하고, 만든 선생님도 확인해서 답해요.\n이름 · 전화번호 같은 개인 정보는 적지 말아 주세요.', 'hi')}
      ${msgs.map((m) => bub(m.text, m.from)).join('')}
      ${L.sending ? `<div class="row sub" style="gap:8px;${F(13)}"><span class="dots"><i></i><i></i><i></i></span>AI 가 답을 쓰고 있어요…</div>` : ''}
      ${L.note ? `<div style="${F(13)};color:#C0392B">${h(L.note)}</div>` : ''}
    </div>
    <div class="inbar" style="position:sticky;bottom:0;padding:10px 12px 12px;background:var(--bg)"><textarea id="helpIn" rows="1" maxlength="800" placeholder="궁금한 점을 적어 주세요" style="${F(16)}" aria-label="문의 글"></textarea><button data-act="help-send" class="send" aria-label="보내기" disabled>${I('up', 20, 2.6)}</button></div></div>`;
}
function guideSheet() {
  return `<div class="sheet tall" role="dialog" aria-modal="true" aria-label="사용 설명서" style="display:flex;flex-direction:column;overflow:hidden;max-width:900px">
    <div class="shead" style="position:static"><span style="color:var(--main)">${I('book', 22)}</span><div class="sp">${htitle('사용 설명서', TAPE.yel, 20)}</div><a href="/guk/guide/" target="_blank" rel="noopener" class="row sub" style="gap:4px;${F(13)};text-decoration:none;padding:0 6px">새 창${I('ext', 14, 2.4)}</a><button data-act="close" class="x" aria-label="닫기">${I('x', 16, 2.6)}</button></div>
    <div class="paper" style="flex:1;margin:0 12px 12px;overflow:hidden"><iframe src="/guk/guide/" title="1일1국 사용 설명서" style="width:100%;height:100%;border:0;display:block"></iframe></div></div>`;
}

// ── 그리기 ──────────────────────────────────────────────
const app = document.getElementById('app'), dock = document.getElementById('dock'), layer = document.getElementById('layer');
let askBox = null;  // 묻는 창 { title, msg, ok, warn, run }
function renderDock() {
  const it = (t, icon, label) => `<button class="it ${UI.tab === t ? 'on' : ''}" data-act="tab" data-t="${t}" aria-label="${label}" ${UI.tab === t ? 'aria-current="page"' : ''}>${I(icon, 22, UI.tab === t ? 2.3 : 1.9)}<span style="${F(13)}">${label}</span></button>`;
  dock.innerHTML = it(1, 'search', '국 찾기') + it(2, 'calendar', '내 기록') +
    `<button class="home ${UI.tab === 0 ? 'on' : ''}" data-act="tab" data-t="0" aria-label="홈" ${UI.tab === 0 ? 'aria-current="page"' : ''}>${I(UI.tab === 0 ? 'houseF' : 'house', 22, 2.2)}<span style="${F(13)}">홈</span></button>` +
    it(3, 'cart', '장보기') + it(4, 'chat', '국 도우미');
}
function renderLayer() {
  let o = '';
  UI.layers.forEach((L, i) => {
    let inner = '';
    if (L.t === 'recipe') inner = recipeSheet(L);
    else if (L.t === 'pick') inner = pickSheet(L);
    else if (L.t === 'date') inner = dateSheet(L);
    else if (L.t === 'helper') inner = `<div class="sheet tall" role="dialog" aria-modal="true" aria-label="국 도우미" style="display:flex;flex-direction:column">${helperView(byId(L.id), true)}</div>`;
    else if (L.t === 'help') inner = helpSheet(L);
    else if (L.t === 'guide') inner = guideSheet();
    o += `<div class="ov${L.shown ? ' still' : ''}" data-layer="${i}" style="${i < UI.layers.length - 1 ? 'background:transparent;' : ''}">${inner}</div>`;
  });
  if (UI.list) { o += drawer(); if (UI.listShown) o = o.replace('class="drawer"', 'class="drawer still"'); }
  if (askBox) o += `<div class="ask" role="alertdialog" aria-modal="true"><div class="box"><div>${lab(h(askBox.title), TAPE.yel, 18)}</div>${askBox.msg ? `<div class="sub cap1" style="${F(14)};margin-top:6px">${h(askBox.msg)}</div>` : ''}<div class="bt"><button data-act="ask-no" style="${F(16)}">그만두기</button><button data-act="ask-ok" class="warn" style="${F(16)}">${h(askBox.ok)}</button></div></div></div>`;
  // 열려 있던 창의 스크롤 · 열린 글자칸을 그대로
  const keep = [...layer.querySelectorAll('.sheet')].map((e) => e.scrollTop);
  layer.innerHTML = o;
  [...layer.querySelectorAll('.sheet')].forEach((e, i) => { if (keep[i] != null) e.scrollTop = keep[i]; });
  UI.layers.forEach((L) => { L.shown = true; }); UI.listShown = UI.list;
  document.documentElement.style.overflow = UI.layers.length || UI.list ? 'hidden' : '';
}
function render() {
  const a = document.activeElement, fid = a && a.id && /INPUT|TEXTAREA/.test(a.tagName) ? a.id : null, sel = fid ? [a.selectionStart, a.selectionEnd] : null;
  const chatDraft = [...document.querySelectorAll('.chatin')].map((t) => t.value).find(Boolean) || '';
  const helpDraft = (document.getElementById('helpIn') || {}).value || '';
  applyTheme();
  document.body.className = UI.tab === 0 && ['grid', 'sticker', 'kraft', 'pastel'].includes(styleKey) ? 'pat-' + styleKey : '';
  const y = window.scrollY;
  app.innerHTML = [pageHome, pageFind, pageRecord, pageShop, pageHelper][UI.tab]();
  window.scrollTo(0, y);
  renderDock(); renderLayer();
  document.querySelectorAll('.chatin').forEach((t) => { t.value = chatDraft; fit(t); syncSend(t); });
  const hi = document.getElementById('helpIn'); if (hi) { hi.value = helpDraft; fit(hi); syncSend(hi); }
  if (fid) { const e = document.getElementById(fid); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(sel[0], sel[1]); } catch (x) {} } }
}
function fit(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; }
function syncSend(t) {
  const b = t.parentElement.querySelector('.send'); if (!b) return;
  const busy = t.classList.contains('chatin') && Chat.cur && Chat.waiting.has(Chat.cur);
  const L = UI.layers.find((x) => x.t === 'help');
  b.disabled = !t.value.trim() || busy || (t.id === 'helpIn' && L && L.sending);
}
function scrollChat() {
  requestAnimationFrame(() => {
    const top = UI.layers[UI.layers.length - 1];
    if (top && top.t === 'helper') { const s = layer.querySelector('.ov:last-of-type .sheet'); if (s) s.scrollTop = s.scrollHeight; }
    else if (UI.tab === 4 && !UI.layers.length) window.scrollTo(0, document.body.scrollHeight);
    if (top && top.t === 'help') { const s = layer.querySelector('.ov:last-of-type .sheet'); if (s) s.scrollTop = s.scrollHeight; }
  });
}
let toastT = null;
function toast(t) {
  let e = document.getElementById('toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.className = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); }
  e.textContent = t; e.style.display = ''; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
  e.style.fontSize = px(14).toFixed(1) + 'px';
  clearTimeout(toastT); toastT = setTimeout(() => { e.style.display = 'none'; }, 1700);
}
function goTab(t) {
  UI.scroll[UI.tab] = window.scrollY;
  UI.tab = t; LS.set('guk-web-tab', t); UI.list = false;
  if (t === 4) Chat.open(null);
  render();
  window.scrollTo(0, t === 4 && Chat.now ? document.body.scrollHeight : UI.scroll[t] || 0);
}
function openLayer(L) { UI.layers.push(L); render(); if (L.t === 'helper') scrollChat(); }
function closeLayer() {
  const L = UI.layers.pop(); if (L && L.timer) clearInterval(L.timer);
  if (L && L.t === 'helper') Chat.open(null);
  UI.list = false; render();
}
function confirmBox(title, msg, ok, run) { askBox = { title, msg, ok, run }; render(); }
const topLayer = () => UI.layers[UI.layers.length - 1];

// 문의하기 (HelpChat.swift)
const HELP = 'https://moontr-help.bellachord.workers.dev';
const helpUID = () => { let u = LS.get('helpUID', null); if (!u || u.length < 12) { u = Array.from({ length: 16 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join(''); LS.set('helpUID', u); } return u; };
async function helpLoad(L) {
  try {
    const r = await fetch(`${HELP}/list?app=guk&uid=${helpUID()}`); const j = await r.json();
    if (Array.isArray(j.msgs)) { const grew = !L.msgs || j.msgs.length !== L.msgs.length; L.msgs = j.msgs; if (UI.layers.includes(L)) { render(); if (grew) scrollChat(); } }
  } catch (e) {}
}
async function helpSend(L, t) {
  L.sending = true; L.note = null; render(); scrollChat();
  try {
    const r = await fetch(`${HELP}/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ app: 'guk', uid: helpUID(), text: t }) });
    let j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { L.note = j.error || '보내지 못했어요. 잠시 뒤에 다시 해 주세요.'; L.draft = t; }
    else if (Array.isArray(j.msgs)) L.msgs = j.msgs;
  } catch (e) { L.note = '보내지 못했어요. 인터넷을 확인해 주세요.'; L.draft = t; }
  L.sending = false; render();
  if (L.draft) { const hi = document.getElementById('helpIn'); if (hi) { hi.value = L.draft; fit(hi); syncSend(hi); } L.draft = null; }
  scrollChat();
}

// 날씨 (설정에서 켰을 때만, 하루 한 번)
function wxWord(c) { if ([71, 73, 75, 77, 85, 86, 66, 67, 56, 57].includes(c)) return '눈'; if (c >= 51 && c <= 99 && c !== 71) return '비'; if (c === 45 || c === 48) return '안개'; if (c === 1 || c === 2) return '구름 조금'; if (c === 0) return '맑음'; return '흐림'; }
function loadWx(ask) {
  const c = LS.get('guk-wx', null);
  if (c && c.day === Day.today) { wx = c; return; }
  if (!LS.get('guk-wx-on', false) || !navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition((p) => {
    const la = p.coords.latitude.toFixed(2), lo = p.coords.longitude.toFixed(2);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code&timezone=auto`).then((r) => r.json()).then((j) => {
      const t = Math.round(j.current.temperature_2m), code = j.current.weather_code, w = wxWord(code);
      const sky = w === '비' ? 'rain' : w === '눈' ? 'snow' : t <= 3 ? 'cold' : t >= 27 ? 'hot' : 'mild';
      wx = { day: Day.today, sky, temp: t, word: w }; LS.set('guk-wx', wx); render();
    }).catch(() => { if (ask) toast('날씨를 받지 못했어요. 계절로 골라요'); });
  }, () => { if (ask) { LS.set('guk-wx-on', false); toast('위치를 쓸 수 없어서 계절로 골라요'); render(); } }, { maximumAge: 3 * 3600e3, timeout: 15000, enableHighAccuracy: false });
}

// 기록 내보내기 · 불러오기
function exportData() {
  const data = { app: '1il1guk-web', v: 1, at: new Date().toISOString(), store: LS.get(KEY, {}), style: styleKey, talks: Chat.talks };
  const b = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = `1일1국-기록-${Day.today}.json`; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast('기록 파일을 저장했어요');
}
function importData() {
  const f = document.createElement('input'); f.type = 'file'; f.accept = 'application/json,.json';
  f.onchange = () => {
    const file = f.files[0]; if (!file) return;
    file.text().then((t) => {
      let d; try { d = JSON.parse(t); } catch (e) { toast('1일1국 기록 파일이 아니에요'); return; }
      if (!d || d.app !== '1il1guk-web' || !d.store) { toast('1일1국 기록 파일이 아니에요'); return; }
      confirmBox('기록을 불러올까요?', '지금 이 브라우저의 기록은 파일 내용으로 바뀌어요', '불러오기', () => {
        LS.set(KEY, d.store); if (d.style && STYLES[d.style]) { styleKey = d.style; LS.set('guk-style', d.style); }
        if (Array.isArray(d.talks)) { Chat.talks = d.talks; Chat.save(); }
        loadStore(); toast('기록을 불러왔어요'); render();
      });
    });
  };
  f.click();
}

// ── 누르기 ──────────────────────────────────────────────
const ACT = {
  tab: (e) => { if (UI.layers.length) UI.layers.forEach((L) => L.timer && clearInterval(L.timer)), UI.layers = []; goTab(+e.dataset.t); },
  styling: () => { UI.styling = !UI.styling; if (UI.styling) UI.setting = false; render(); },
  setting: () => { UI.setting = !UI.setting; if (UI.setting) UI.styling = false; render(); },
  style: (e) => { styleKey = e.dataset.k; LS.set('guk-style', styleKey); render(); },
  strip: () => { UI.stripOpen = !UI.stripOpen; if (UI.stripOpen && agreed.sum) Sum.load(weekFacts()); render(); },
  'sum-yes': () => { LS.set('guk-ai-sum', true); LS.set('guk-sum-off', false); Sum.load(weekFacts()); render(); },
  'sum-no': () => { LS.set('guk-sum-off', true); render(); },
  'sum-off': () => { LS.set('guk-ai-sum', false); LS.set('guk-sum-off', true); render(); },
  'ai-chat-off': () => { LS.set('guk-ai-ok2', false); render(); },
  'ai-sum-off': () => { LS.set('guk-ai-sum', false); LS.set('guk-sum-off', false); render(); },
  'wx-on': () => { LS.set('guk-wx-on', true); LS.del('guk-wx'); loadWx(true); render(); },
  'wx-off': () => { LS.set('guk-wx-on', false); LS.del('guk-wx'); wx = null; render(); },
  undislike: (e) => { S.dislikes.delete(e.dataset.id); save(); render(); },
  help: () => { const L = { t: 'help', msgs: [] }; openLayer(L); helpLoad(L); L.timer = setInterval(() => helpLoad(L), 20000); },
  guide: () => openLayer({ t: 'guide' }),
  export: exportData, import: importData,
  recipe: (e) => openLayer({ t: 'recipe', id: e.dataset.id }),
  another: () => { another(); render(); },
  'cart-soup': (e) => { const n = addToShop(byId(e.dataset.id)); if (e.dataset.toast || true) toast(n > 0 ? `장보기에 ${n}가지 담았어요` : '이미 장보기에 있어요'); render(); },
  'toggle-shop': (e) => { toggleShop(e.dataset.n, e.dataset.from); render(); },
  fridge: (e) => { setFridge(e.dataset.n, !S.fridge.has(e.dataset.n)); render(); },
  pickday: (e) => openLayer({ t: 'pick', k: e.dataset.k, q: '' }),
  'find-all': () => { UI.findAll = !UI.findAll; render(); },
  'find-only': (e) => { UI.findOnly = +e.dataset.n; render(); },
  fav: (e) => { const id = e.dataset.id; if (S.favs.has(id)) S.favs.delete(id); else S.favs.add(id); save(); render(); },
  month: (e) => { UI.recMonth = new Date(UI.recMonth.getFullYear(), UI.recMonth.getMonth() + +e.dataset.n, 1); render(); },
  unplan: (e) => { delete S.plans[e.dataset.k]; save(); render(); },
  'shop-part': (e) => { UI.shopPart = +e.dataset.n; render(); },
  check: (e) => { const n = e.dataset.n; if (e.dataset.set === 'fridge') setFridge(n, !S.fridge.has(n)); else { if (S.pantry.has(n)) S.pantry.delete(n); else S.pantry.add(n); save(); } render(); },
  'shop-add': () => { const i = document.getElementById('shopNew'), t = i.value.trim(); if (!t) { i.focus(); return; } S.shop.unshift({ id: uid(), name: t, amount: '', from: '', done: false }); save(); render(); const n = document.getElementById('shopNew'); if (n) n.focus(); },
  'shop-done': (e) => { const x = S.shop.find((i) => i.id === e.dataset.id); if (x) { x.done = !x.done; save(); render(); } },
  'shop-del': (e) => { S.shop = S.shop.filter((i) => i.id !== e.dataset.id); save(); render(); },
  'shop-home': () => { S.shop.filter((i) => i.done).forEach((i) => { if (PANTRY_ITEMS.includes(i.name)) S.pantry.add(i.name); else if (FRIDGE_ITEMS.includes(i.name)) setFridge(i.name, true); }); S.shop = S.shop.filter((i) => !i.done); save(); toast('집에 넣었어요'); render(); },
  close: closeLayer,
  dislike: (e) => { const s = byId(e.dataset.id); if (S.dislikes.has(s.id)) { S.dislikes.delete(s.id); toast('다시 추천에 넣었어요'); } else { S.dislikes.add(s.id); toast(`${s.name}${josa(s.name, '은', '는')} 추천하지 않을게요`); } save(); render(); },
  step: (e) => { const L = topLayer(), n = +e.dataset.n; if (L.done.has(n)) L.done.delete(n); else L.done.add(n); render(); },
  cook: (e) => { const s = byId(e.dataset.id); if (S.logs[Day.today] === s.id) { uncook(); toast('오늘 도장을 지웠어요'); } else { cooked(s); toast('맛있게 드세요! 오늘 도장 쾅'); } render(); },
  'plan-menu': () => { const L = topLayer(); L.menu = !L.menu; render(); },
  plan: (e) => { const d = Day.add(new Date(), +e.dataset.n); cooked(byId(e.dataset.id), d); topLayer().menu = false; toast(`${Day.near(d)} 끓일 국으로 적었어요`); render(); },
  'plan-date': (e) => { topLayer().menu = false; openLayer({ t: 'date', id: e.dataset.id }); },
  'date-mo': (e) => { const L = topLayer(); L.mo = new Date(L.mo.getFullYear(), L.mo.getMonth() + +e.dataset.n, 1); render(); },
  'date-sel': (e) => { topLayer().sel = Day.date(e.dataset.k); render(); },
  'date-save': () => { const L = topLayer(); cooked(byId(L.id), L.sel); UI.layers.pop(); toast(`${Day.near(L.sel)} 끓일 국으로 적었어요`); render(); },
  'ask-recipe': (e) => { Chat.open(byId(e.dataset.id)); openLayer({ t: 'helper', id: e.dataset.id }); },
  'pick-clear': () => { const L = topLayer(); uncook(Day.date(L.k)); closeLayer(); },
  'skip-kind': (e) => { const L = topLayer(), m = document.getElementById('skipMemo'); if (m) L.memo = m.value; L.kind = e.dataset.k; render(); },
  'skip-save': () => { const L = topLayer(), m = document.getElementById('skipMemo'), sk = S.skips[L.k]; const kind = L.kind || (sk && sk.kind); if (!kind) return; skipDay(kind, m ? m.value : L.memo || '', Day.date(L.k)); toast(`${SKIP[kind].save} 남겼어요`); closeLayer(); },
  'pick-soup': (e) => { const L = topLayer(); cooked(byId(e.dataset.id), Day.date(L.k)); closeLayer(); },
  'chat-yes': () => { LS.set('guk-ai-ok2', true); render(); },
  'chat-no': () => { const L = topLayer(); if (L && L.t === 'helper') closeLayer(); else goTab(0); },
  'chat-cancel': () => { LS.set('guk-ai-ok2', false); Chat.clear(); render(); },
  'chat-list': () => { UI.list = true; render(); },
  'chat-list-close': () => { UI.list = false; render(); },
  'chat-new': () => { Chat.cur = null; UI.list = false; render(); },
  'chat-open': (e) => { Chat.cur = e.dataset.id; UI.list = false; render(); scrollChat(); },
  'chat-del': (e) => { const t = Chat.talks.find((x) => x.id === e.dataset.id); confirmBox('이 대화를 지울까요?', t ? (t.lines.find((l) => l.role === 'user') || { text: '' }).text : '', '지우기', () => { Chat.remove(e.dataset.id); render(); }); },
  'chat-wipe': () => confirmBox('나눈 대화를 모두 지울까요?', '', '모두 지우기', () => { Chat.clear(); render(); }),
  'chat-chip': (e) => sendChat(e.dataset.q),
  'chat-send': (e) => { const t = e.closest('.inbar').querySelector('textarea'); sendChat(t.value); },
  'help-send': () => { const L = topLayer(), t = document.getElementById('helpIn'), v = t.value.trim().slice(0, 800); if (!v || L.sending) return; t.value = ''; helpSend(L, v); },
  'ask-no': () => { askBox = null; render(); },
  'ask-ok': () => { const r = askBox.run; askBox = null; r(); render(); },
};
function sendChat(q) {
  q = String(q || '').trim(); const busy = Chat.cur && Chat.waiting.has(Chat.cur);
  if (!agreed.chat || !q || busy) return;
  document.querySelectorAll('.chatin').forEach((t) => { t.value = ''; });
  const L = topLayer(), from = L && L.t === 'helper' ? byId(L.id) : null;
  Chat.send(q, chatSoup(from)); scrollChat();
}
document.addEventListener('click', (ev) => {
  const e = ev.target.closest('[data-act]');
  if (!e) {
    // 창 바깥(어두운 곳)을 누르면 닫혀요
    if (ev.target.classList && ev.target.classList.contains('ov') && !askBox) closeLayer();
    else { const L = topLayer(); if (L && L.menu && !ev.target.closest('.sheet .card')) { L.menu = false; render(); } }
    return;
  }
  if (e.disabled) return;
  const f = ACT[e.dataset.act]; if (f) { ev.preventDefault(); f(e); }
});
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'findQ') {
    UI.findQ = t.value;
    document.getElementById('findList').innerHTML = findList();
    document.getElementById('findCount').textContent = `국 ${findRanked().length}가지`;
  } else if (t.id === 'pickQ') {
    const L = topLayer(); const m = document.getElementById('skipMemo'); if (m) L.memo = m.value;
    L.q = t.value; document.getElementById('pickList').innerHTML = pickListHTML(L); document.getElementById('pickSkip').innerHTML = pickSkipHTML(L);
  } else if (t.id === 'skipMemo') { const L = topLayer(); L.memo = t.value; }
  else if (t.tagName === 'TEXTAREA') { fit(t); syncSend(t); }
});
document.addEventListener('keydown', (ev) => {
  const t = ev.target;
  if (ev.key === 'Enter' && !ev.isComposing && ev.keyCode !== 229) {
    if (t.id === 'shopNew') { ev.preventDefault(); ACT['shop-add'](); }
    else if (t.classList && t.classList.contains('chatin') && !ev.shiftKey && matchMedia('(pointer:fine)').matches) { ev.preventDefault(); sendChat(t.value); }
    else if (t.id === 'helpIn' && !ev.shiftKey && matchMedia('(pointer:fine)').matches) { ev.preventDefault(); ACT['help-send'](); }
  }
  if (ev.key === 'Escape') { if (askBox) { askBox = null; render(); } else if (UI.list) { UI.list = false; render(); } else if (UI.layers.length) closeLayer(); }
});
// 오른쪽 클릭(길게 누르기)으로 '안 먹는 국' (앱 contextMenu)
document.addEventListener('contextmenu', (ev) => {
  const e = ev.target.closest('#findList [data-act="recipe"]'); if (!e) return;
  ev.preventDefault(); const s = byId(e.dataset.id);
  confirmBox(`${s.name}${josa(s.name, '을', '를')} 안 먹는 국으로 둘까요?`, '오늘의 국으로 추천하지 않아요', '안 먹는 국으로', () => { S.dislikes.add(s.id); save(); });
});
// 휴대폰에서 글자판이 뜨면 아래 막대를 숨겨요 (국 도우미 입력칸이 가리지 않게)
const coarse = matchMedia('(pointer:coarse)');
document.addEventListener('focusin', (ev) => { if (coarse.matches && /INPUT|TEXTAREA/.test(ev.target.tagName)) document.body.classList.add('typing'); });
document.addEventListener('focusout', () => { setTimeout(() => { const a = document.activeElement; if (!a || !/INPUT|TEXTAREA/.test(a.tagName)) document.body.classList.remove('typing'); }, 50); });
// 켜 둔 채 다음 날이 되면 새로
let lastDay = Day.today;
document.addEventListener('visibilitychange', () => { if (!document.hidden && Day.today !== lastDay) { lastDay = Day.today; roll(); save(); wx = null; loadWx(false); render(); } });
// 다른 탭에서 바꾸면 이 탭도 따라가요
window.addEventListener('storage', (ev) => { if (ev.key === KEY) { loadStore(); render(); } if (ev.key === 'guk-style') { styleKey = STYLES[LS.get('guk-style')] ? LS.get('guk-style') : styleKey; render(); } });

// ── 시작 (덮개 없이 바로 오늘 화면) ──────────────────────
// 화면 점검용: ?tab=1 · ?style=receipt · ?demo=1 (견본 기록) · ?open=recipe:egg | pick | helper | help | guide | setting | styling | strip
const q = new URLSearchParams(location.search);
loadStore(); loadWx(false);
if (q.get('style') && STYLES[q.get('style')]) styleKey = q.get('style');
if (q.has('tab')) UI.tab = +q.get('tab') || 0;
if (q.get('demo') === '1' && !Object.keys(S.logs).length) {
  ['kimchi-jjigae', 'egg-radish', 'beef-radish', 'tofu-doenjang', 'sundubu-easy', 'mandu', 'bean-sprout', 'eomuk'].forEach((id, i) => { if (i) S.logs[Day.key(Day.add(new Date(), -i))] = id; });
  S.skips[Day.key(Day.add(new Date(), -8))] = { kind: 'delivery', memo: '남편이 시켜 줌' };
  S.shop = [{ id: uid(), name: '무', amount: '1/4개', from: '소고기무국', done: false }, { id: uid(), name: '소고기 국거리', amount: '200g', from: '소고기무국', done: false }, { id: uid(), name: '콩나물', amount: '', from: '', done: true }];
  Chat.talks = [{ id: uid(), soup: '미역국', lines: [{ id: uid(), role: 'user', text: '국이 너무 짜요', at: Date.now() - 6e4, soup: '미역국' }, { id: uid(), role: 'assistant', text: '물을 반 컵 더 넣고 한 번만 끓여요. 두부나 무를 조금 넣으면 짠맛이 덜해요.', at: Date.now(), soup: '미역국' }] }];
  LS.set('guk-ai-ok2', true);
}
const op = q.get('open') || '';
if (op === 'setting') UI.setting = true;
if (op === 'styling') UI.styling = true;
if (op === 'strip') UI.stripOpen = true;
if (UI.tab === 4) Chat.open(null);
render();
if (op.startsWith('recipe:')) openLayer({ t: 'recipe', id: op.slice(7) });
else if (op === 'pick') openLayer({ t: 'pick', k: Day.today, q: '' });
else if (op === 'helper') { Chat.open(byId('seaweed')); openLayer({ t: 'helper', id: 'seaweed' }); }
else if (op === 'help') ACT.help();
else if (op === 'guide') ACT.guide();
else if (op === 'list') { UI.list = true; render(); }
window.__guk = { S, UI, Chat, render };
})();
