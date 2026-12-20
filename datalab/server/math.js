// ✏️ 수학한장 사진 채점 (moontr.site/math · 아이폰 앱, 2026-12-20)
//  POST /math/grade  뽑은 종이를 찍은 사진 + 그 종이의 문제 목록 → 아이가 손으로 쓴 답을 번호마다 읽어 줘요
//  맞았는지는 앱이 정답과 견주어 정해요 (서버는 '읽기'만). 사진은 읽기만 하고 남기지 않아요
//  엄마아빠 로그인(파이어베이스 moon-d528d)이 있어야 하고, 한 가족 하루 15장 · 모두 합쳐 하루 3000장까지
//  보내는 것: 사진 · 문제 글 · 종이 번호. 아이 이름은 보내지 않아요
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod/v4';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const LIM = { grade: 15, gradeAll: 3000 };
const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('math|' + s)); return [...new Uint8Array(b)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join(''); }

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
  if (path !== '/math/grade') return json(req, { error: 'not found' }, 404);
  // 시험용 열쇠(비밀값 MATH_TEST_KEY)가 있을 때만 로그인 없이 시험할 수 있어요. 시험이 끝나면 비밀값을 지워서 막아요
  const tk = req.headers.get('X-Test-Key');
  const who0 = env.MATH_TEST_KEY && tk && tk === env.MATH_TEST_KEY ? { uid: 'test', aud: 'moon-d528d' } : await h.verify(String(req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!who0 || who0.aud !== 'moon-d528d') return json(req, { error: '사진 채점은 엄마아빠가 로그인해야 쓸 수 있어요' }, 401);
  const who = await sha(who0.uid);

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
