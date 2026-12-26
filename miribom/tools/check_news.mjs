// 미리봄 소식 검사 (2026-12-25). 예약 작업이 소식을 고친 뒤 꼭 돌려요: node miribom/tools/check_news.mjs [--web]
// 틀린 것이 하나라도 있으면 '멈춤'으로 끝나고, 그때는 올리지 않아요. --web = 주소가 정말 열리는지도 봐요
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const D = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data'), rd = f => fs.readFileSync(path.join(D, f), 'utf8'), bad = [], say = (...a) => bad.push(a.join(' '));
const w = {}; new Function('window', rd('news.js') + '\n' + rd('places.js'))(w);
const G = {}, PIC_BG = {}, DS = 'stroke="#1E1E1E" stroke-linejoin="round" stroke-linecap="round"', DK = '#1E1E1E';
for (const f of ['art.js', 'newsart.js']) try { new Function('G', 'PIC_BG', 'DS', 'DK', rd(f))(G, PIC_BG, DS, DK); } catch (e) { say(f, '문법', e.message); }
const REG = ['서울', '경기', '인천', '강원', '대전', '세종', '충북', '충남', '광주', '전북', '전남', '대구', '경북', '부산', '울산', '경남', '제주'];
const N = w.MIRI_NEWS, now = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), ids = new Set(), titles = new Set(), arts = new Map(), pl = new Set(w.MIRI_PLACES.map(p => p.id));
const CARDS = new Set(); for (let g = 1; g <= 12; g++) for (const m of rd(`g${g}.js`).matchAll(/\bid:\s*["'](g\d+-[a-z]+-\d+)["']/g)) CARDS.add(m[1]);
const day = d => /^\d{4}-\d\d-\d\d$/.test(d || '') && new Date(d + 'T00:00Z').toISOString().slice(0, 10) === d;
if (!day(N.at) || N.at > now) say('찾은 날 at', N.at);
for (const n of N.items) {
  const t = `${n.id} ${n.title}`;
  if (!/^[a-z]+\d+$/.test(n.id || '') || ids.has(n.id)) say(t, '번호가 겹치거나 모양이 달라요'); ids.add(n.id);
  const k = (n.title || '').replace(/\s/g, ''); if (!k || titles.has(k)) say(t, '제목이 겹쳐요'); titles.add(k);
  if (!day(n.start) || !day(n.end) || n.start > n.end) say(t, '날짜', n.start, n.end);
  if (!['전시', '축제', '공연', '체험 프로그램'].includes(n.kind)) say(t, '종류', n.kind);
  if (!REG.includes((n.area || '').split(/\s|·/)[0])) say(t, '지역', n.area);
  if (!n.sido || n.sido !== (n.area || '').split(/\s|·/)[0]) say(t, '시 · 도 sido', n.sido); if (!n.sgg && n.sido !== '세종') say(t, '시 · 군 · 구 sgg 없음');
  if (!(n.see || []).length) say(t, '볼 것 see 없음');
  for (const x of n.cards || []) if (!CARDS.has(x.c) || !x.why) say(t, '단원 연결', x.c);
  if (!['in', 'out', 'both'].includes(n.io)) say(t, '실내 · 실외 io', n.io);
  if (!['free', 'paid', 'part', ''].includes(n.fee)) say(t, '요금', n.fee);
  if (!n.venue) say(t, '장소 이름 없음'); if (n.place && !pl.has(n.place)) say(t, '없는 장소', n.place);
  if (!n.desc || n.desc.length > 160) say(t, '설명 길이', (n.desc || '').length);
  for (const u of [n.url, n.src]) if (!/^https?:\/\/[^\s'"<>\\]+$/.test(u || '')) say(t, '주소', u);
  if (/[<>`\\]/.test([n.title, n.desc, n.venue, n.price, n.area].join(''))) say(t, '쓸 수 없는 글자');
  if (/\p{Extended_Pictographic}/u.test([n.title, n.desc].join(''))) say(t, '이모지');
  const a = 'e_' + n.id; if (!G[a] || !PIC_BG[a]) say(t, '그림 없음 (newsart.js 에', a + ')');
  else { const v = G[a](0, 0, 1); if (!/^<g [\s\S]*<\/g>$/.test(v) || /NaN|undefined|<script|onload|href/i.test(v)) say(t, '그림이 깨졌어요'); if (arts.has(v)) say(t, '그림이', arts.get(v), '와 같아요'); arts.set(v, n.id); }
}
const live = N.items.filter(n => n.end >= now); if (live.length < 15) say('남은 소식이 너무 적어요:', live.length);
if (process.argv.includes('--web')) await Promise.all(live.map(async n => { try { const r = await fetch(n.url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) }); if (r.status === 404 || r.status === 410) say(n.id, n.title, '주소가 없어졌어요', r.status, n.url); } catch (e) { console.log('못 열어 봄(막힌 곳일 수 있어요)', n.id, n.url); } }));
console.log(`소식 ${N.items.length}개 · 지금 볼 수 있는 것 ${live.length}개 · 진행 중 ${live.filter(n => n.start <= now).length}개 · 지역 ${new Set(live.map(n => n.area.split(/\s|·/)[0])).size}곳`);
if (bad.length) { console.log('멈춤:\n' + bad.join('\n')); process.exit(1); } console.log('모두 괜찮아요');
