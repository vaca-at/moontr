// ✏️ 수학한장 사진 채점 (moontr.site/math · 아이폰 앱, 2026-12-20)
//  POST /math/grade  뽑은 종이를 찍은 사진 + 그 종이의 문제 목록 → 아이가 손으로 쓴 답을 번호마다 읽어 줘요
//  맞았는지는 앱이 정답과 견주어 정해요 (서버는 '읽기'만). 사진은 읽기만 하고 남기지 않아요
//  엄마아빠 로그인(파이어베이스 moon-d528d)이 있어야 하고, 한 가족 하루 15장 · 모두 합쳐 하루 3000장까지
//  보내는 것: 사진 · 문제 글 · 종이 번호. 아이 이름은 보내지 않아요
//  POST /math/report  (2026-12-20) 엄마아빠 화면 'AI 총평' — 학년 · 단원별 푼 수 · 맞힌 수 · 공부한 날만 받아 총평을 써요
//  한 가족 하루 1번 · 모두 합쳐 하루 2000번까지. 아이 이름 · 문제 사진은 받지 않아요
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod/v4';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const LIM = { grade: 15, gradeAll: 3000, report: 1, reportAll: 2000 };
const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('math|' + s)); return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join(''); }

const Report = z.object({
  summary: z.string(),            // 두세 문장 총평
  good: z.array(z.string()),      // 잘하고 있는 것
  care: z.array(z.string()),      // 더 봐 주면 좋은 것
  next: z.array(z.string()),      // 다음 한 주 이렇게
  talk: z.string(),               // 아이에게 해 줄 칭찬 한마디
  goodUnit: z.string(),           // 위젯 'AI 한마디': 잘하고 있는 단원 이름 하나 (목록에 있는 이름 그대로)
  nextUnit: z.string(),           // 다음에 공부하면 좋을 단원 이름 하나
});

async function report(req, env, body, h, who) {
  const { json, MODEL } = h;
  const g = Math.min(6, Math.max(1, parseInt(body.grade, 10) || 0));
  const units = (Array.isArray(body.units) ? body.units : []).slice(0, 40).map((u) => ({ code: clean(u.code, 16), title: clean(u.title, 40), area: clean(u.area, 12), n: Math.max(0, Math.min(9999, u.n | 0)), ok: Math.max(0, Math.min(9999, u.ok | 0)), lv: Math.max(0, Math.min(3, u.lv | 0)), last: clean(u.last, 10) })).filter((u) => u.title && u.n);
  if (!g || !units.length) return json(req, { error: '아직 푼 기록이 적어요. 몇 장 더 풀고 받아 보세요' }, 400);
  const days = Math.max(0, Math.min(60, body.days | 0)), sheets = Math.max(0, Math.min(999, body.sheets | 0)), stamps = Math.max(0, Math.min(9999, body.stamps | 0));
  const nowU = clean(body.now, 60), nextU = (Array.isArray(body.next) ? body.next : []).slice(0, 4).map((x) => clean(x, 50)).filter(Boolean);
  const Q = env.QUOTA.get(env.QUOTA.idFromName('q'));
  const use = (w, k, max) => Q.fetch(`https://q/use?who=${w}&k=${k}&max=${max}`).then((r) => r.json());
  const undo = (w, k) => Q.fetch(`https://q/use?who=${w}&k=${k}&undo=1`).catch(() => {});
  const one = await use(who, 'mreport', LIM.report);
  if (!one.ok) return json(req, { error: `AI 총평은 하루 한 번이에요. 내일 다시 받아 보세요`, used: true }, 429);
  const all = await use('all', 'mreport', LIM.reportAll);
  if (!all.ok) { await undo(who, 'mreport'); return json(req, { error: '오늘은 AI 총평이 쉬어요. 내일 다시 받아 보세요' }, 429); }
  const fail = async (msg) => { await undo(who, 'mreport'); await undo('all', 'mreport'); return json(req, { error: msg }, 502); };
  const LV = ['', '쉬워요', '알맞아요', '도전'];
  const list = units.map((u) => `${u.code} ${u.title} (${u.area}) · ${u.n}문제 중 ${u.ok}개 맞힘 (${Math.round(u.ok / u.n * 100)}%) · 가장 높은 단계 ${LV[u.lv] || '-'} · 마지막 ${u.last}`).join('\n');
  try {
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const res = await client.messages.parse({
      model: MODEL, max_tokens: 3000, output_config: { effort: 'low', format: zodOutputFormat(Report) },
      system: [{ type: 'text', text: '너는 초등 수학을 오래 가르친 선생님이야. 엄마아빠에게 아이의 최근 수학 공부 기록을 보고 총평을 써 줘. 쉬운 말, 따뜻하지만 솔직하게. 숫자는 기록에 있는 것만 쓰고 지어내지 마. 성취기준 번호는 꼭 필요할 때만. 아이를 다른 아이와 견주거나 겁주는 말, 학원 · 사교육 권유는 하지 마. 기록이 적으면 적다고 말해.' }],
      messages: [{ role: 'user', content: `${g}학년 아이의 최근 30일 기록이야.
공부한 날 ${days}일 · 푼 묶음 ${sheets}번 · 받은 스티커(10문제 중 8개 넘게) 모두 ${stamps}장
지금 하는 단원: ${nowU || '모름'} · 다음에 배울 단원: ${nextU.join(', ') || '모름'}
단원별 기록:
${list}

- summary: 두세 문장 총평
- good: 잘하고 있는 것 1~3개 (한 줄씩)
- care: 더 봐 주면 좋은 것 1~3개 (어느 단원인지 · 왜)
- next: 다음 한 주 집에서 이렇게 해 보세요 2~3개 (앱의 '단원 선택 · 문제 풀기 · 출력하기'로 할 수 있는 것 위주, 하루 분량까지)
- talk: 엄마아빠가 아이에게 해 줄 칭찬 한마디 (아이 이름 없이)
- goodUnit: 잘하고 있는 단원 이름 하나 (위 단원별 기록의 이름 그대로, 번호 없이). 잘한 단원이 없으면 ''
- nextUnit: 다음에 공부하면 좋을 단원 이름 하나 (다음에 배울 단원 중에서 또는 다시 볼 단원, 번호 없이)` }],
    });
    if (res.stop_reason === 'refusal' || !res.parsed_output) return fail('총평을 쓰지 못했어요. 조금 뒤에 다시 해 주세요');
    const p = res.parsed_output, L = (a) => (Array.isArray(a) ? a : []).slice(0, 4).map((x) => clean(x, 200)).filter(Boolean);
    return json(req, { summary: clean(p.summary, 500), good: L(p.good), care: L(p.care), next: L(p.next), talk: clean(p.talk, 160), goodUnit: clean(p.goodUnit, 40), nextUnit: clean(p.nextUnit, 40), left: Math.max(0, LIM.report - one.n) });
  } catch (e) {
    console.log('수학 총평 오류', String(e).slice(0, 400));
    return fail('AI 총평 서버가 잠깐 바빠요. 조금 뒤에 다시 해 주세요');
  }
}

const Read = z.object({
  sheet: z.string(),   // 종이 오른쪽 위 '종이 번호' (안 보이면 '')
  answers: z.array(z.object({
    n: z.number().int(),          // 문제 번호
    read: z.string(),             // 아이가 쓴 답 그대로 (비었으면 '')
    sure: z.boolean(),            // 글씨가 또렷해서 확실한가
  })),
});

export async function mathAI(req, env, body, path, h) {
  const { json, MODEL, FALLBACK } = h;
  if (path !== '/math/grade' && path !== '/math/report') return json(req, { error: 'not found' }, 404);
  // 시험용 열쇠(비밀값 MATH_TEST_KEY)가 있을 때만 로그인 없이 시험할 수 있어요. 시험이 끝나면 비밀값을 지워서 막아요
  const tk = req.headers.get('X-Test-Key');
  const who0 = env.MATH_TEST_KEY && tk && tk === env.MATH_TEST_KEY ? { uid: 'test', aud: 'moon-d528d' } : await h.verify(String(req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!who0 || who0.aud !== 'moon-d528d') return json(req, { error: (path === '/math/report' ? 'AI 총평' : '사진 채점') + '은 엄마아빠가 로그인해야 쓸 수 있어요' }, 401);
  const who = await sha(who0.uid);
  if (path === '/math/report') return report(req, env, body, h, who);

  const img = String(body.img || ''), mt = IMG_TYPES.includes(body.mt) ? body.mt : 'image/jpeg';
  if (!/^[A-Za-z0-9+/=]{1000,}$/.test(img) || img.length > 4_000_000) return json(req, { error: '사진이 너무 크거나 읽을 수 없어요' }, 400);
  const items = (Array.isArray(body.items) ? body.items : []).slice(0, 40).map((x, i) => ({ n: i + 1, q: clean(x.q, 80), choices: Array.isArray(x.choices) ? x.choices.slice(0, 6).map((c) => clean(c, 20)) : null })).filter((x) => x.q);
  if (!items.length) return json(req, { error: '문제 목록이 없어요' }, 400);
  const code = clean(body.sheet, 8);

  const Q = env.QUOTA.get(env.QUOTA.idFromName('q'));
  const use = (w, k, max) => Q.fetch(`https://q/use?who=${w}&k=${k}&max=${max}`).then((r) => r.json());
  const undo = (w, k) => Q.fetch(`https://q/use?who=${w}&k=${k}&undo=1`).catch(() => {});
  const one = await use(who, 'mgrade', LIM.grade);
  if (!one.ok) return json(req, { error: `사진 채점은 하루 ${LIM.grade}장까지예요. 오늘은 틀린 문제를 직접 눌러 채점해 주세요`, used: true }, 429);
  const all = await use('all', 'mgrade', LIM.gradeAll);
  if (!all.ok) { await undo(who, 'mgrade'); return json(req, { error: '오늘은 사진 채점이 쉬어요. 틀린 문제를 직접 눌러 채점해 주세요' }, 429); }
  const fail = async (msg, s = 502) => { await undo(who, 'mgrade'); await undo('all', 'mgrade'); return json(req, { error: msg }, s); };

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const list = items.map((x) => `${x.n}. ${x.q}${x.choices ? `  (보기: ${x.choices.join(' , ')})` : ''}`).join('\n');
  try {
    const res = await client.messages.parse({
      model: MODEL, max_tokens: 4000, output_config: { effort: 'medium', format: zodOutputFormat(Read) },
      system: [{ type: 'text', text: '너는 초등학생이 연필로 푼 수학 학습지 사진에서 아이가 쓴 답을 읽어 옮기는 도우미야. 채점은 하지 않고, 아이가 답 칸(문제 오른쪽 네모 칸)에 쓴 것을 보이는 그대로 옮겨. 네가 계산한 정답을 대신 쓰지 마. 지운 자국 · 낙서는 빼고 마지막에 쓴 답만.' }],
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: mt, data: img } },
        { type: 'text', text: `이 학습지의 문제 목록이야 (종이 번호 ${code || '모름'}). 번호마다 아이가 답 칸에 쓴 답을 읽어 줘.
${list}
- sheet: 종이 오른쪽 위 네모 칸의 '종이 번호' (영어 · 숫자 4~5자). 안 보이면 ''.
- answers: 위 번호 모두, 번호 순서대로. read 는 숫자 · 분수(3/4) · 소수 · 단위 · 보기 글자를 보이는 그대로. 비어 있으면 ''. 대분수는 '1 3/4' 처럼 띄어 써.
- 고르기 문제는 아이가 동그라미 친 보기를 read 에 써.
- sure: 글씨가 흐리거나 두 가지로 읽히면 false.
- 이 사진이 수학 학습지가 아니면 answers 를 빈 배열로.` },
      ] }],
    });
    if (res.stop_reason === 'refusal' || !res.parsed_output) return fail('사진을 읽지 못했어요. 밝은 곳에서 종이 전체가 나오게 다시 찍어 주세요');
    const p = res.parsed_output;
    const answers = (p.answers || []).filter((a) => a.n >= 1 && a.n <= items.length).map((a) => ({ n: a.n, read: clean(a.read, 24), sure: !!a.sure }));
    if (!answers.length) return fail('사진에서 학습지를 찾지 못했어요. 종이 전체가 나오게 다시 찍어 주세요', 422);
    return json(req, { sheet: clean(p.sheet, 8).toUpperCase(), answers, left: Math.max(0, LIM.grade - one.n) });
  } catch (e) {
    console.log('수학 채점 오류', String(e).slice(0, 400));
    return fail('사진 채점 서버가 잠깐 바빠요. 조금 뒤에 다시 해 주세요');
  }
}
