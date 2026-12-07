// 🎓 내 연수 (2026-12-07 문쌤, 교동이레일 하치와레 판): 나이스에 등록된 연수(실제로 들은 것)마다 관련 공문을 이어요
//   - 기준은 나이스: 연수 기록실(train)의 종류 '나이스 등록' 카드. 공문에서 '들었겠지' 하고 짐작하지 않아요
//   - 공문은 문서대장(ailab_meta/registry.rows)에서 제목 · 받은 날로 찾아요
//       sure  = 이름이 거의 같고 때도 맞음 → 저절로 붙어요
//       maybe = 비슷함 → '맞아요 · 아니에요'를 물어요
//   - 문쌤이 고른 답이 늘 먼저예요: ailab_meta/traindoc.links[연수 카드 번호][공문 줄 열쇠] = true(맞아요) · false(아니에요)
const bare = (t) => String(t || '').replace(/20\d\d\s*(학년도|년도|년)?|['‘’"“”]/g, ' ')
  .replace(/복무|처리|협조|요청|확정|신청|안내|대상자|명단|선발|모집|추가|재공고|계획|운영|실시|개최|결과|알림|제출|이수|참가|참여|및|직무연수|자율연수|원격연수|연수|교원|교사|중등|초등|과정|신규/g, ' ').replace(/[^가-힣A-Za-z0-9]/g, '').toUpperCase();
const grams = (s) => { const g = new Set(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g; };
const ki = (t) => (String(t).match(/(\d+)\s*기(?![가-힣])/) || [])[1] || '';   // '1기' 와 '2기' 는 다른 연수
const add = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');

// 연수 하나와 공문 하나가 얼마나 맞나: 0 = 아님 ~ 1 (연수 이름이 공문 제목에 들어 있는 만큼)
export function score(t, r) {
  if (!isDate(t.d) || !isDate(r.d) || r.d < add(t.d, -150) || r.d > add(t.e || t.d, 60)) return 0;   // 시작 다섯 달 전 ~ 끝나고 두 달
  const A = bare(t.t), G = grams(A), H = grams(bare(r.t)); if (A.length < 3) return 0;
  let n = 0; G.forEach((x) => H.has(x) && n++);
  const a = ki(t.t), b = ki(r.t), s = n / G.size;
  if (a && b && a !== b) return 0;
  return A.length < 6 ? Math.min(s, .7) : s;   // 이름이 짧으면('AI 교육') 저절로 붙이지 않고 물어만 봐요
}
// trains [{ id, t, d, e }] · rows [{ k, t, d, … }] · links → { 연수 id: { docs: [공문], maybe: [공문] } }
export function matchDocs(trains, rows, links = {}) {
  const out = Object.fromEntries(trains.map((t) => [t.id, { docs: [], maybe: [] }]));
  for (const r of rows) {
    const yes = trains.filter((t) => links[t.id]?.[r.k] === true);
    if (yes.length) { yes.forEach((t) => out[t.id].docs.push(r)); continue; }
    const c = trains.filter((t) => links[t.id]?.[r.k] !== false).map((t) => [score(t, r), t]).filter(([s]) => s >= .5).sort((a, b) => b[0] - a[0]);
    if (!c.length) continue;
    if (c[0][0] >= .8 && (!c[1] || c[0][0] - c[1][0] >= .1)) out[c[0][1].id].docs.push(r);   // 하나로 뚜렷할 때만 저절로
    else c.filter(([s]) => s >= c[0][0] - .1).slice(0, 3).forEach(([s, t]) => out[t.id].maybe.push({ ...r, sc: s }));
  }
  for (const x of Object.values(out)) { x.docs.sort((a, b) => a.d.localeCompare(b.d)); x.maybe = x.maybe.sort((a, b) => b.sc - a.sc).slice(0, 3); }
  return out;
}
export const minutes = (v) => { const m = String(v || '').match(/(\d+)\s*시간(?:\s*(\d+)\s*분)?/); return m ? +m[1] * 60 + +(m[2] || 0) : 0; };
export const schoolYear = (d) => (isDate(d) ? +d.slice(0, 4) - (d.slice(5, 7) < '03' ? 1 : 0) : 0);   // 3월 ~ 다음 해 2월
