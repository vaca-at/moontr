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

// 두 연수 이름이 같은 연수인가: 짧은 이름의 낱말이 긴 이름에 거의 다 있고 기수가 다르지 않을 때 (2026-12-07: 'AIEDAP 인공지능 융합수업 기초'와 'AIEDAP 마스터교원 신규연수'는 다른 연수)
export function sameName(a, b) {
  const A = grams(bare(a)), B = grams(bare(b)), [S, L] = A.size <= B.size ? [A, B] : [B, A]; if (S.size < 3 || (ki(a) && ki(b) && ki(a) !== ki(b))) return false;
  let n = 0; S.forEach((x) => L.has(x) && n++); return n / S.size >= .8;
}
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

// 연수 목록 만들기 (2026-12-07 문쌤 '하치와레에서 이수 미이수로 체크'): 연수 기록실 카드 → 연수 하나에 한 줄
//   - 나이스 등록 카드는 한 장이 한 줄, 무조건 '이수'예요 (문쌤: '나이스 복무 연수 이수한 거는 최종적으로 무조건 들은 거'). 대장에 불참이라고 적혀 있어도 나이스가 먼저예요. 나머지 카드는 같은 연수끼리(trainings.js 의 연수 · 없으면 연수 대장 열쇠) 묶고, 나이스 줄이 있으면 그 줄의 '자료'가 돼요
//   - 이수 · 미이수: 연구소 연수 대장과 같은 ailab_meta/ledger.marks[열쇠].st (done · absent). 나이스에 없는 연수만 골라요
//   st: 'done' 이수 · 'absent' 미이수(미선정 · 신청 안 함 포함) · '' 아직 안 정함
const NEIS = '나이스 등록', OUT = { absent: '미이수', fail: '미선정', skip: '신청 안 함' };
export function trainList(cards, marks, { ledgerKey, trainingOf, trainingByKey }) {
  const field = (c, re) => (c.fields || []).find((f) => re.test(f.label) && f.value)?.value || '', gkOf = (c) => ledgerKey(c.title) || String(c.title || c.id).slice(0, 20);
  const tc = cards.filter((c) => c.room === 'train'), nc = tc.filter((c) => c.kind === NEIS), groups = new Map(), out = [];
  for (const c of nc) { const d = isDate(c.date) ? c.date : isDate(c.end_date) ? c.end_date : '', gk = gkOf(c);
    out.push({ id: c.id, neis: true, t: String(c.title || '(이름 없음)').slice(0, 90), d, e: isDate(c.end_date) ? c.end_date : d, min: minutes(field(c, /이수 시간/)), host: String(field(c, /주관 기관/)).slice(0, 30), st: 'done', lab: '', gks: [], gk, tk: trainingOf(c), cs: [] }); }
  for (const c of tc) { if (c.kind === NEIS) continue;
    const gk = gkOf(c), tk = trainingOf(c), to = out.filter((x) => x.neis && x.gk === gk), tt = to.length ? to : tk ? out.filter((x) => x.neis && x.tk === tk && sameName(x.t, trainingByKey(tk)?.name)) : [];
    if (tt.length) { tt.forEach((x) => x.cs.push(c)); continue; }
    const k = tk ? `t:${tk}` : `g:${gk}`; if (!groups.has(k)) groups.set(k, { tk, cs: [] }); groups.get(k).cs.push(c); }
  for (const [id, { tk, cs }] of groups) {
    const gks = [...new Set(cs.map(gkOf))], m = gks.map((g) => marks[g]).filter((x) => x?.st).sort((a, b) => (b.at || 0) - (a.at || 0))[0]?.st || '', ds = cs.flatMap((c) => [c.date, c.end_date]).filter(isDate).sort(), tr = tk ? trainingByKey(tk) : null;
    const st = m === 'done' ? 'done' : OUT[m] ? 'absent' : cs.some((c) => c.kind === '이수증') ? 'done' : '';
    out.push({ id, neis: false, t: String(tr?.name || cs.map((c) => String(c.title || '')).sort((a, b) => a.length - b.length)[0] || '(이름 없음)').slice(0, 90), d: ds[0] || tr?.when || '', e: ds[ds.length - 1] || tr?.when || '', min: 0, host: String(tr?.host || field(cs[0], /주관 기관/)).slice(0, 30), st, lab: OUT[m] || { apply: '신청함', pass: '선정됨' }[m] || '', gks, cs });
  }
  return out;
}
