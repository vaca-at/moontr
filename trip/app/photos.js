// 여행한편 웹판 · 사진 엔진 (2026-12-13)
// 앱의 PhotoImport.swift · AIHelper.swift 를 웹으로 옮긴 것
//  - 사진첩 대신: 사용자가 고른 사진 파일에서 찍은 시각 · 위치(EXIF)를 읽어요
//  - 사진은 작게 줄인 사본만 이 브라우저 IndexedDB 에 담아요 (원본 파일은 그대로)
//  - 애플 지도 대신: OpenStreetMap Nominatim 으로 장소 · 도시 이름을 찾아요 (1초에 한 번만)
//  - AI 도우미는 앱과 같은 서버 (moontr-datalab-ai /trip · /trip/chat)

export const AI_URL = 'https://moontr-datalab-ai.bellachord.workers.dev/trip';
export const CHAT_URL = 'https://moontr-datalab-ai.bellachord.workers.dev/trip/chat';
export const MAX_AI_PHOTOS = 36;

// ───── IndexedDB: 사진 사본 ─────
let dbp;
function db() {
  if (!dbp) dbp = new Promise((ok, no) => {
    const r = indexedDB.open('trip-web', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((ok, no) => {
    const t = d.transaction('photos', mode), st = t.objectStore('photos');
    const out = fn(st);
    t.oncomplete = () => ok(out && 'result' in out ? out.result : out);
    t.onerror = () => no(t.error);
    t.onabort = () => no(t.error);
  });
}
export const putPhoto = (rec) => tx('readwrite', (st) => { st.put(rec); });
export const getPhoto = (id) => tx('readonly', (st) => st.get(id));
export const delPhotos = (ids) => tx('readwrite', (st) => { ids.forEach((id) => st.delete(id)); });
export const allPhotoIds = () => tx('readonly', (st) => st.getAllKeys());

// 화면에 붙일 주소 (한 번 만든 것은 다시 써요)
const urls = new Map();
export async function photoURL(id, big = false) {
  const k = (big ? 'b:' : 's:') + id;
  if (urls.has(k)) return urls.get(k);
  const p = (async () => {
    const r = await getPhoto(id).catch(() => null);
    if (!r) return '';
    return URL.createObjectURL(big ? r.big : (r.small || r.big));
  })();
  urls.set(k, p);
  const u = await p;
  if (!u) urls.delete(k);
  return u;
}

// ───── EXIF: 찍은 시각 · 위치 (JPEG · HEIC 모두 'Exif\0\0' 뒤 TIFF 를 찾아 읽어요) ─────
function findTiff(b) {
  const n = b.length;
  for (let i = 0; i < n - 10; i++) {
    if (b[i] === 0x45 && b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66 && b[i + 4] === 0 && b[i + 5] === 0) {
      const j = i + 6;
      if ((b[j] === 0x4d && b[j + 1] === 0x4d && b[j + 2] === 0 && b[j + 3] === 0x2a) || (b[j] === 0x49 && b[j + 1] === 0x49 && b[j + 2] === 0x2a && b[j + 3] === 0)) return j;
    }
  }
  return -1;
}
export function readExif(buf) {
  const b = new Uint8Array(buf);
  const t = findTiff(b);
  if (t < 0) return {};
  const v = new DataView(buf);
  const le = b[t] === 0x49;
  const u16 = (o) => v.getUint16(t + o, le), u32 = (o) => v.getUint32(t + o, le);
  const out = {};
  const str = (o, len) => { let s = ''; for (let k = 0; k < len; k++) { const c = b[t + o + k]; if (!c) break; s += String.fromCharCode(c); } return s; };
  const rat = (o) => { const a = u32(o), c = u32(o + 4); return c ? a / c : 0; };
  function ifd(off, fn) {
    if (off <= 0 || t + off + 2 > b.length) return;
    const cnt = u16(off);
    for (let k = 0; k < cnt; k++) {
      const e = off + 2 + k * 12;
      if (t + e + 12 > b.length) return;
      const tag = u16(e), type = u16(e + 2), num = u32(e + 4);
      const size = ({ 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 })[type] || 1;
      const vo = size * num > 4 ? u32(e + 8) : e + 8;
      fn(tag, type, num, vo);
    }
  }
  let exifOff = 0, gpsOff = 0;
  ifd(u32(4), (tag, type, num, vo) => {
    if (tag === 0x8769) exifOff = u32(vo);
    else if (tag === 0x8825) gpsOff = u32(vo);
    else if (tag === 0x0132 && !out.dt) out.dt0 = str(vo, num);
  });
  ifd(exifOff, (tag, type, num, vo) => {
    if (tag === 0x9003) out.dt = str(vo, num);
    else if (tag === 0x9004 && !out.dt) out.dt = str(vo, num);
  });
  const g = {};
  ifd(gpsOff, (tag, type, num, vo) => {
    if (tag === 1) g.latRef = str(vo, 2);
    else if (tag === 2 && num >= 3) g.lat = rat(vo) + rat(vo + 8) / 60 + rat(vo + 16) / 3600;
    else if (tag === 3) g.lonRef = str(vo, 2);
    else if (tag === 4 && num >= 3) g.lon = rat(vo) + rat(vo + 8) / 60 + rat(vo + 16) / 3600;
  });
  if (g.lat != null && g.lon != null && (g.lat || g.lon)) {
    out.lat = g.latRef === 'S' ? -g.lat : g.lat;
    out.lon = g.lonRef === 'W' ? -g.lon : g.lon;
  }
  const dt = out.dt || out.dt0;
  const m = dt && dt.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);
  if (m) out.at = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  return out;
}

/// 고른 파일들에서 시각 · 위치만 읽어요 (그림은 아직 풀지 않아 빨라요)
export async function scanFiles(files, onProgress) {
  const out = [];
  let i = 0;
  for (const f of files) {
    i++;
    if (!/^image\//.test(f.type) && !/\.(jpe?g|heic|heif|png|webp)$/i.test(f.name)) continue;
    let ex = {};
    try { ex = readExif(await f.slice(0, Math.min(f.size, 4 * 1024 * 1024)).arrayBuffer()); } catch {}
    out.push({ file: f, at: ex.at || f.lastModified || Date.now(), lat: ex.lat ?? null, lon: ex.lon ?? null, exif: !!ex.at });
    if (onProgress && i % 10 === 0) { onProgress(i, files.length); await new Promise((r) => setTimeout(r)); }
  }
  out.sort((a, b) => a.at - b.at);
  return out;
}

// ───── 그림 줄이기 ─────
async function bitmap(blob) {
  try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch {}
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(blob), im = new Image();
    im.onload = () => { ok(im); setTimeout(() => URL.revokeObjectURL(u), 1000); };
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('decode')); };
    im.src = u;
  });
}
function shrink(img, max, q = 0.82) {
  const w = img.width, h = img.height, s = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((b) => ok(b), 'image/jpeg', q));
}
/// 사진 한 장 → IndexedDB (긴 변 1600 · 360 두 장). 열 수 없는 사진(크롬의 HEIC 등)은 null
export async function storePhoto(shot) {
  let img;
  try { img = await bitmap(shot.file); } catch { return null; }
  const big = await shrink(img, 1600), small = await shrink(img, 360, 0.78);
  if (img.close) img.close();
  if (!big) return null;
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  await putPhoto({ id, big, small, at: shot.at, lat: shot.lat, lon: shot.lon, w: img.width, h: img.height });
  return id;
}
/// 가족 · 친구와 같이 보기에 올릴 JPEG (2026-12-13): 큰 사본을 긴 변 1600 · 품질 0.8 로 다시 담아요. 2MB 넘으면 더 줄여요
export async function shareJpeg(id) {
  const r = await getPhoto(id).catch(() => null);
  if (!r || !r.big) return null;
  try {
    const img = await bitmap(r.big);
    let b = await shrink(img, 1600, 0.8);
    for (const [m, q] of [[1400, 0.72], [1200, 0.65]]) { if (b && b.size < 2 * 1024 * 1024 - 4096) break; b = await shrink(img, m, q); }
    if (img.close) img.close();
    return b && b.size < 2 * 1024 * 1024 ? b : null;
  } catch { return r.big.type === 'image/jpeg' && r.big.size < 2 * 1024 * 1024 ? r.big : null; }
}
/// AI 에 보낼 작은 JPEG (긴 변 512, base64)
export async function aiThumb(id) {
  const r = await getPhoto(id).catch(() => null);
  if (!r) return null;
  try {
    const img = await bitmap(r.big);
    const b = await shrink(img, 512, 0.6);
    const s = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); });
    return String(s).split(',')[1] || null;
  } catch { return null; }
}

// ───── 거리 · 나라 ─────
export function km(a, b, c, d) {
  const r = 6371, dLa = (c - a) * Math.PI / 180, dLo = (d - b) * Math.PI / 180;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(dLo / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(x)));
}
const meters = (p, q) => km(p.lat, p.lon, q.lat, q.lon) * 1000;
export function inKorea(lat, lon) {
  if (lat < 32.9 || lat > 38.9 || lon < 124.3) return false;
  if (lon > (lat > 37 ? 132 : 131)) return false;
  if (lat < 34.9 && lon > 128.9) return false;
  if (lat < 34.4 && lon > 128.0) return false;
  return true;
}

const dayKey = (ms) => { const d = new Date(ms); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const dayStart = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const dayDiff = (a, b) => Math.round((dayStart(b) - dayStart(a)) / 86400000);

// ───── 사진에서 여행 찾기 (앱 TripFinder 를 웹에 맞게) ─────
// 사는 곳 = 3달 넘게 걸쳐 15일 넘게 사진을 찍은 0.2도 칸 (사진을 많이 골랐을 때만 잡혀요)
// 사는 곳이 있으면 80km 넘게 떨어진 사진만, 없으면 고른 사진 모두를 날짜로 묶어요 (2일 넘게 비면 다른 여행)
export function homesOf(shots) {
  const cell = new Map();
  for (const s of shots) {
    if (s.lat == null) continue;
    const k = Math.round(s.lat * 5) + ',' + Math.round(s.lon * 5);
    const v = cell.get(k) || { n: 0, lat: 0, lon: 0, days: new Set(), months: new Set() };
    v.n++; v.lat += s.lat; v.lon += s.lon; v.days.add(dayKey(s.at));
    const d = new Date(s.at); v.months.add(d.getFullYear() * 100 + d.getMonth());
    cell.set(k, v);
  }
  return [...cell.values()].filter((v) => v.days.size >= 15 && v.months.size >= 3).map((v) => ({ lat: v.lat / v.n, lon: v.lon / v.n }));
}
export function findTrips(shots) {
  const homes = homesOf(shots);
  const far = (s) => s.lat == null ? !homes.length : homes.every((h) => km(h.lat, h.lon, s.lat, s.lon) > 80);
  const pool = shots.filter(far);
  const groups = [];
  for (const s of pool) {
    const g = groups[groups.length - 1];
    if (g && dayDiff(g.last, s.at) <= 2) { g.shots.push(s); g.last = s.at; } else groups.push({ shots: [s], first: s.at, last: s.at });
  }
  const homeKR = homes.length ? inKorea(homes[0].lat, homes[0].lon) : true;
  return groups.filter((g) => g.shots.length >= (homes.length ? 10 : 2)).map((g) => {
    const loc = g.shots.find((s) => s.lat != null);
    return {
      id: 'g' + g.first, start: dayStart(g.first), end: dayStart(g.last), photos: g.shots.length, shots: g.shots, place: '',
      lat: loc ? loc.lat : null, lon: loc ? loc.lon : null,
      abroad: loc && homeKR ? !inKorea(loc.lat, loc.lon) : null,
    };
  }).reverse();
}

// ───── 이름 찾기: OpenStreetMap Nominatim (1초에 한 번, 같은 자리는 다시 묻지 않아요) ─────
let lastAsk = 0;
const geoCache = (() => { try { return JSON.parse(localStorage.getItem('trip.geo') || '{}'); } catch { return {}; } })();
function saveGeo() {
  const ks = Object.keys(geoCache);
  if (ks.length > 600) ks.slice(0, ks.length - 600).forEach((k) => delete geoCache[k]);
  try { localStorage.setItem('trip.geo', JSON.stringify(geoCache)); } catch {}
}
async function nominatim(lat, lon, zoom) {
  const key = `${zoom}:${lat.toFixed(zoom >= 16 ? 4 : 2)},${lon.toFixed(zoom >= 16 ? 4 : 2)}`;
  if (geoCache[key]) return geoCache[key];
  const wait = lastAsk + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastAsk = Date.now();
  const u = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=${zoom}&addressdetails=1&accept-language=ko`;
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 12000);
  try {
    const j = await fetch(u, { signal: ctl.signal }).then((r) => r.ok ? r.json() : null);
    if (!j || j.error) return null;
    const a = j.address || {};
    const v = {
      name: j.name || '', cat: j.category || '', type: j.type || '',
      city: a.city || a.town || a.village || a.county || a.state || a.province || '',
      country: a.country || '', cc: a.country_code || '',
    };
    geoCache[key] = v; saveGeo();
    return v;
  } catch { return null; } finally { clearTimeout(to); }
}
const POI_CATS = ['amenity', 'tourism', 'shop', 'leisure', 'historic', 'railway', 'aeroway', 'natural', 'building', 'public_transport', 'office', 'man_made', 'craft', 'club'];
export function kindOf(cat, type) {
  if (cat === 'amenity') {
    if (['restaurant', 'fast_food', 'food_court', 'bar', 'pub', 'biergarten'].includes(type)) return 'food';
    if (['cafe', 'ice_cream'].includes(type)) return 'cafe';
    if (['marketplace'].includes(type)) return 'shop';
    if (['bus_station', 'ferry_terminal', 'taxi'].includes(type)) return 'move';
    return 'sight';
  }
  if (cat === 'tourism') return ['hotel', 'hostel', 'guest_house', 'motel', 'apartment', 'chalet', 'camp_site'].includes(type) ? 'stay' : 'sight';
  if (cat === 'shop') return type === 'bakery' || type === 'pastry' ? 'cafe' : 'shop';
  if (['railway', 'aeroway', 'public_transport'].includes(cat)) return 'move';
  if (['leisure', 'historic', 'natural', 'man_made'].includes(cat)) return 'sight';
  return 'etc';
}
/// 머문 곳 이름 · 종류 · 도시 · 나라
export async function lookPlace(lat, lon, stay) {
  const h = { name: '', kind: 'etc', city: '', country: '', near: [] };
  const area = await nominatim(lat, lon, 10);
  if (area) { h.city = area.city; h.country = area.country; }
  const p = await nominatim(lat, lon, 18);
  if (p) {
    if (!h.city) h.city = p.city;
    if (!h.country) h.country = p.country;
    if (p.name && POI_CATS.includes(p.cat)) {
      const k = kindOf(p.cat, p.type);
      if (!stay || k === 'stay') { h.name = p.name; h.kind = stay ? 'stay' : k; }
      h.near = [`${p.name} (${({ food: '식당', cafe: '카페', stay: '숙소', sight: '볼거리', shop: '가게', move: '이동', etc: '그 밖' })[k]}, 근처)`];
    }
  }
  return h;
}
/// 찾은 여행 칩 이름 (도시)
export async function cityName(lat, lon) {
  const a = await nominatim(lat, lon, 10);
  return a ? (a.city || a.country || '') : '';
}

// ───── 일정 쓰기 (앱 PhotoImporter.run) ─────
const GAP_MIN = 45, MOVE_M = 400, SAME_M = 150, STAY_M = 300;
function center(st) {
  const ls = st.shots.filter((s) => s.lat != null);
  if (!ls.length) return null;
  return { lat: ls.reduce((a, s) => a + s.lat, 0) / ls.length, lon: ls.reduce((a, s) => a + s.lon, 0) / ls.length };
}
export function fillLocations(shots) {
  for (const s of shots) {
    if (s.lat != null) continue;
    let best = null;
    for (const o of shots) {
      if (o.lat == null || o.borrowed) continue;
      const g = Math.abs(o.at - s.at); if (g > 7200000) continue;
      if (!best || g < best[0]) best = [g, o];
    }
    if (best) { s.lat = best[1].lat; s.lon = best[1].lon; s.borrowed = true; }
  }
}
export function cluster(shots) {
  const out = [];
  for (const x of shots) {
    const cur = out[out.length - 1];
    if (cur) {
      const last = cur.shots[cur.shots.length - 1].at;
      const gap = (x.at - last) / 60000;
      const c = center(cur);
      const far = c && x.lat != null ? meters(c, x) > MOVE_M : false;
      if (gap <= GAP_MIN && !far && dayKey(x.at) === dayKey(last)) { cur.shots.push(x); continue; }
    }
    out.push({ shots: [x] });
  }
  return out;
}
export function mergeSame(stops) {
  const out = [];
  for (const x of stops) {
    const p = out[out.length - 1];
    const a = p && center(p), b = center(x);
    if (p && a && b && meters(a, b) < SAME_M && dayKey(p.shots[p.shots.length - 1].at) === dayKey(x.shots[0].at)) p.shots.push(...x.shots);
    else out.push(x);
  }
  return out;
}
export function findStays(stops, start, end) {
  const out = [], n = dayDiff(start, end);
  for (let d = 0; d < n; d++) {
    const day = dayKey(start + d * 86400000 + 3600000 * 3), next = dayKey(start + (d + 1) * 86400000 + 3600000 * 3);
    const night = [...stops].reverse().find((s) => { const l = s.shots[s.shots.length - 1].at; return dayKey(l) === day && new Date(l).getHours() >= 18; });
    const morning = stops.find((s) => dayKey(s.shots[0].at) === next && new Date(s.shots[0].at).getHours() < 11);
    const a = night && center(night), b = morning && center(morning);
    if (!a || !b || meters(a, b) >= STAY_M) continue;
    const mid = { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 };
    if (!out.some((o) => meters(o, mid) < STAY_M)) out.push(mid);
  }
  return out;
}

const pad = (n) => String(n).padStart(2, '0');
export const ymd = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const ymdhm = (ms) => { const d = new Date(ms); return `${ymd(ms)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const hm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(36).slice(2) + Date.now().toString(36));

export function who() {
  let v = localStorage.getItem('aiWho');
  if (!v || !/^[a-z0-9]{16,40}$/.test(v)) {
    v = (uid() + uid()).replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 32);
    localStorage.setItem('aiWho', v);
  }
  return v;
}

/// 고른 사진(shots) → 여행 하나. ui = { stage(n), step(text), progress(0~1), found(n) }
/// 돌려주는 것: { trip, meta: {사진 번호: [시각, 위도, 경도]}, aiNote, skipped }
export async function writeTrip(shotsIn, { title = '', useAI = false, start, end, ui }) {
  const shots = shotsIn.map((s) => ({ ...s })).sort((a, b) => a.at - b.at);
  if (!shots.length) throw new Error('그 날짜에 찍은 사진이 없어요');
  const s0 = start ?? dayStart(shots[0].at), e0 = Math.max(s0, end ?? dayStart(shots[shots.length - 1].at));
  ui.stage(1); ui.found(shots.length); ui.step(`사진 ${shots.length}장을 작게 줄여 담는 중`); ui.progress(0);
  // 1) 사진 사본 담기
  const meta = {}, kept = [];
  let skipped = 0;
  for (let i = 0; i < shots.length; i++) {
    const id = await storePhoto(shots[i]);
    if (id) { shots[i].id = id; meta[id] = [shots[i].at, shots[i].lat, shots[i].lon]; kept.push(shots[i]); } else skipped++;
    if (i % 3 === 0) { ui.step(`사진을 작게 줄여 담는 중 ${i + 1} / ${shots.length}`); ui.progress(0.15 * (i + 1) / shots.length); }
  }
  if (!kept.length) throw new Error('이 브라우저에서 열 수 없는 사진이에요. HEIC 사진은 사파리에서 고르거나 JPEG 로 바꿔 주세요');
  fillLocations(kept);
  // 2) 머문 곳
  ui.stage(2); ui.step('시각 · 위치로 머문 곳을 묶는 중'); ui.progress(0.15);
  let stops = mergeSame(cluster(kept));
  const stays = findStays(stops, s0, e0);
  // 3) 이름 찾기
  ui.stage(3);
  const trip = {
    id: uid(), title, country: '', city: '', start: ymd(s0), end: ymd(e0), made: Date.now(), fromPhotos: true,
    photoCount: kept.length, summary: '', mates: '', coverTall: false, coverX: 0.5, coverY: 0.4, coverID: '',
    finished: false, keepSimilar: false, oneSimilar: false, spots: [],
  };
  const ai = [], cities = {}, countries = {}, stayDone = {};
  for (let i = 0; i < stops.length; i++) {
    const st = stops[i], c = center(st);
    ui.step(`어디였는지 찾는 중 ${i + 1} / ${stops.length}`); ui.progress(0.15 + 0.5 * i / Math.max(1, stops.length));
    const ids = st.shots.map((s) => s.id).slice(0, 60);
    const first = st.shots[0].at, last = st.shots[st.shots.length - 1].at;
    const k = c ? stays.findIndex((h) => meters(h, c) < STAY_M) : -1;
    if (k >= 0) {
      if (stayDone[k]) { const sp = stayDone[k]; sp.photoIDs.push(...ids); if (ymdhm(last) > (sp.end || '')) sp.end = ymdhm(last); continue; }
      const p = await lookPlace(stays[k].lat, stays[k].lon, true);
      const sp = spotOf(p.name || '숙소', 'stay', first, last, stays[k], p, ids);
      trip.spots.push(sp); stayDone[k] = sp;
      ai.push({ sp, item: item(ai.length, st, s0, p, true), photo: st.shots[st.shots.length - 1].id });
      continue;
    }
    let p = { name: '', kind: 'etc', city: '', country: '', near: [] };
    if (c) {
      p = await lookPlace(c.lat, c.lon, false);
      if (p.city) cities[p.city] = (cities[p.city] || 0) + st.shots.length;
      if (p.country) countries[p.country] = (countries[p.country] || 0) + st.shots.length;
    }
    const name = p.name || (!c ? '위치 없는 사진' : (p.city || '이름 모를 곳'));
    const sp = spotOf(name, p.kind, first, last, c, p, ids);
    trip.spots.push(sp);
    ai.push({ sp, item: item(ai.length, st, s0, p, false), photo: st.shots[Math.floor(st.shots.length / 2)].id });
  }
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  trip.country = top(countries); trip.city = top(cities);
  // 4) AI 도우미
  ui.stage(4); ui.progress(0.7);
  let aiNote = null;
  if (useAI && ai.length) {
    const pick = new Set(ai.map((_, i) => i).sort((a, b) => ai[b].item.photos - ai[a].item.photos).slice(0, MAX_AI_PHOTOS));
    const items = [];
    for (let n = 0; n < ai.length; n++) {
      const it = { ...ai[n].item };
      if (pick.has(n)) { ui.step(`AI 도우미가 사진을 보는 중 ${n + 1} / ${ai.length}`); const im = await aiThumb(ai[n].photo); if (im) it.img = im; }
      items.push(it);
      ui.progress(0.7 + 0.15 * (n + 1) / ai.length);
    }
    ui.step('AI 도우미가 일정을 쓰는 중');
    try {
      const days = Math.max(1, dayDiff(s0, e0) + 1);
      const r = await fetch(AI_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ who: who(), days, stops: items }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'AI 도우미와 연결하지 못했어요');
      for (const s of j.stops || []) {
        if (!(s.i >= 0 && s.i < ai.length)) continue;
        const sp = ai[s.i].sp, nm = String(s.name || '').trim();
        if (nm) sp.name = nm.slice(0, 40);
        if (sp.kind !== 'stay' && ['stay', 'food', 'cafe', 'sight', 'shop', 'move', 'etc'].includes(s.kind)) sp.kind = s.kind;
        if (s.memo) sp.note = String(s.memo).slice(0, 200);
      }
      if (!title && j.title) trip.title = String(j.title).slice(0, 30);
      trip.summary = String(j.line || '').slice(0, 120);
    } catch (e) {
      aiNote = (e && e.message && e.message !== 'Failed to fetch' ? e.message : 'AI 도우미와 연결하지 못했어요') + ' · 지도에서 찾은 이름으로 넣었어요';
    }
    ui.progress(0.95);
  } else if (!useAI) { aiNote = 'AI 도우미 없이 지도에서 찾은 이름으로 넣었어요'; ui.step('AI 없이 일정을 쓰는 중'); }
  if (!trip.title) trip.title = trip.city || trip.country || '지난 여행';
  ui.stage(5); trip.finished = true; ui.progress(1); ui.step('다 됐어요');
  return { trip, meta, aiNote, skipped };
}
function spotOf(name, kind, first, last, c, p, ids) {
  return {
    id: uid(), name, kind, status: 'visited', start: ymdhm(first), end: ymdhm(last),
    lat: c ? c.lat : null, lon: c ? c.lon : null, city: p.city || '', country: p.country || '',
    photoIDs: ids, note: '', stars: 0, again: false, favIDs: [], hiddenIDs: [], photoMemo: {}, url: '', code: '', from: '', to: '',
  };
}
function item(i, st, s0, p, stay) {
  const first = st.shots[0].at, last = st.shots[st.shots.length - 1].at;
  return { i, day: dayDiff(s0, first) + 1, from: hm(first), to: hm(last), city: p.city || '', country: p.country || '', photos: st.shots.length, guess: p.name || '', near: p.near || [], stay };
}
