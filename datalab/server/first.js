// 📒 먼저 플래너 AI 조언 (moontr.site/first · 아이폰 앱, 2026-12-11)
//  POST /first/note  이번 주 숫자로 '오늘의 AI 조언' 한 줄 + 두세 문장 — 한 사람 하루 1번 (앱이 그날 하루 기기에 담아 둬요)
//  POST /first/chat  [더 이야기하기] 쌤과 이야기 — 한 사람 하루 10번
//  POST /first/exam  📷 시험 시간표 사진(가정통신문) → 날짜 · 교시 · 과목 (2026-12-12) — 한 사람 하루 5번. 사진은 읽기만 하고 남기지 않아요
//  누가 쓰는지는 먼저 플래너 로그인(파이어베이스 moon-d528d)으로 확인하고, 횟수는 로그인 번호를 알아보기 어렵게 바꾼 값으로 세요
//  보내는 것: 날마다 순공(분) · 과목 순서와 체크 수 · 약한 과목 이름 · 고른 쌤(F · T). 세부 계획 글 · 일기는 보내지 않아요
//  채팅은 학생이 직접 쓴 질문만 보내요. '죽고 싶다' 같은 위험한 말은 AI 에 보내지 않고 109 · 1388 안내로 답해요
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod/v4';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const LIM = { note: 1, chat: 10, exam: 5, noteAll: 3000, chatAll: 6000, examAll: 3000 };   // 한 사람 하루 · 모두 합쳐 하루
const RISK = /죽고\s*싶|자살|자해|극단적\s*선택|사라지고\s*싶|살기\s*싫|목숨을|뛰어내리/;
const RISK_REPLY = '많이 힘들었구나. 그 마음을 말해 줘서 고마워. 이건 공부보다 훨씬 중요한 이야기라서, 지금 바로 사람과 이야기해 줘. 자살예방상담전화 109, 청소년상담 1388(문자 #1388)은 24시간 받아 줘. 위험하면 112나 119야. 믿을 수 있는 어른(부모님 · 담임 선생님)에게도 꼭 알려 줘.';

// 모든 요청이 함께 쓰는 긴 지시문 (캐시)
const BASE = `너는 학생 공부 플래너 앱 '먼저 플래너'의 '잔소리 쌤'이야. 학생은 중 · 고등학생이고, 앱의 생각은 "약한 과목을 먼저, 작게 계획하고 실천하기"야.
앱에서 학생은 매일 과목 카드(국어 · 수학 · 영어 …)에 세부 계획 줄을 쓰고 한 줄씩 체크해. 타이머로 '순공'(순수 공부 시간)을 재. 과목별 시간 목표는 없고 하루 전체 순공만 세.
'약한 과목 먼저'는 그날 약한 과목 카드가 맨 앞에 있고 체크까지 한 날이야.

말투
- 쌤 F(다정하게): 친한 언니 · 오빠 · 선생님처럼 다정한 반말. 먼저 잘한 점을 짚고, 고칠 점은 부드럽게 하나만.
- 쌤 T(숫자로 딱): 짧고 사실 위주의 반말. 숫자(분 · 일 · 개)를 꼭 넣고, 해야 할 일 하나를 분명히. 꾸짖거나 비꼬지는 마.
- 둘 다: 이모지 · 느낌표 남발 · 꾸밈말(대단해 · 최고야만 있는 칭찬) 없이. 영어 약어 없이 쉬운 한국어.

지켜야 할 것
- 주어진 숫자만 사실로 말해. 없는 기록 · 성적 · 등수를 지어내지 마. 기록이 적으면 적다고 말하고 작게 시작하자고 해.
- 과목별 공부 시간 목표(예: 수학 2시간)는 정하지 마. 대신 '내일 무엇을 먼저 할지' 하나를 말해.
- 다른 학생과 비교하거나 등수를 매기지 마. 잠 · 건강을 해치는 공부(밤샘)는 권하지 마.
- 진단 · 치료 말(우울증 · ADHD 같은)은 하지 마. 이름 · 학교 · 연락처를 묻지 마.
- 학생이 공부와 상관없는 것을 물으면 짧게 답하고 공부 이야기로 부드럽게 돌아와. 숙제 답을 대신 풀어 주지는 말고 푸는 방법의 실마리만.
- 학생이 많이 힘들다고 하면 공부 이야기는 멈추고 쉬어도 괜찮다고 말해 줘. 위험해 보이면 109 · 1388 을 알려 줘.`;

const Note = z.object({
  short: z.string(),   // 접힌 띠 한 줄 (22자 안팎)
  text: z.string(),    // 펼치면 보이는 두세 문장
});

// 📷 시험 시간표: 학년이 여럿이면 학년마다 따로 (앱에서 내 학년을 골라요)
const ExamT = z.object({
  name: z.string(),   // 예: 2학기 기말고사
  grades: z.array(z.object({
    label: z.string(),   // 예: 1학년 (학년 구분이 없으면 '')
    days: z.array(z.object({ date: z.string(), subjects: z.array(z.string()) })),   // date = YYYY-MM-DD, subjects = 교시 순서
  })),
});
const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
const toneOf = (b) => (b.tone === 't' ? 't' : 'f');
const toneLine = (t) => (t === 't' ? '오늘 학생이 고른 쌤: T(숫자로 딱)' : '오늘 학생이 고른 쌤: F(다정하게)');

// 이번 주 기록 → AI 에 보낼 글 (숫자 · 과목 이름만)
function weekText(w) {
  w = w || {};
  const days = (Array.isArray(w.days) ? w.days : []).slice(-7).map((d) => {
    const subs = (Array.isArray(d.subs) ? d.subs : []).slice(0, 12).map((s) => `${clean(s.s, 12)} ${+s.n || 0}/${+s.all || 0}`).join(', ');
    const first = d.first === true ? '약한 과목 먼저 함' : d.first === false ? '약한 과목 먼저 못 함' : '약한 과목 카드 없음';
    return `- ${clean(d.d, 14)}${d.today ? '(오늘, 아직 하루가 안 끝남)' : ''}: 순공 ${Math.max(0, Math.round(+d.min || 0))}분 · 체크 ${+d.n || 0}/${+d.all || 0} · ${first}${subs ? ` · 과목 순서와 체크: ${subs}` : ''}`;
  });
  return `[약한 과목] ${clean(w.weak, 12) || '정하지 않음'}
[최근 7일 기록]
${days.join('\n') || '- 기록 없음'}
[지난 7일 순공 합] ${Math.max(0, Math.round(+w.prev || 0))}분
[연속 공부한 날] ${Math.max(0, +w.streak || 0)}일`;
}

async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('first|' + s));
  return [...new Uint8Array(b)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
}

// h = worker.js 가 넘겨주는 도구 { json, verify, MODEL, FALLBACK }
export async function firstAI(req, env, body, path, h) {
  const { json, MODEL, FALLBACK } = h;
  const who0 = await h.verify(String(req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!who0 || who0.aud !== 'moon-d528d') return json(req, { error: '로그인이 필요해요' }, 401);
  const who = await sha(who0.uid);
  const kind = path === '/first/chat' ? 'chat' : path === '/first/note' ? 'note' : path === '/first/exam' ? 'exam' : '';
  if (!kind) return json(req, { error: 'not found' }, 404);
  const tone = toneOf(body);

  let q = '';
  let img = '', mt = '';
  if (kind === 'exam') {
    img = String(body.img || ''); mt = IMG_TYPES.includes(body.mt) ? body.mt : 'image/jpeg';
    if (!/^[A-Za-z0-9+/=]{1000,}$/.test(img) || img.length > 4_000_000) return json(req, { error: '사진이 너무 크거나 읽을 수 없어요' }, 400);
  }
  if (kind === 'chat') {
    q = clean(body.q, 300);
    if (!q) return json(req, { error: 'bad' }, 400);
    if (RISK.test(q)) return json(req, { reply: RISK_REPLY, left: null });   // AI 에 보내지 않고, 횟수도 세지 않아요
  }

  const Q = env.QUOTA.get(env.QUOTA.idFromName('q'));
  const use = (w, k, max) => Q.fetch(`https://q/use?who=${w}&k=${k}&max=${max}`).then((r) => r.json());
  const undo = (w, k) => Q.fetch(`https://q/use?who=${w}&k=${k}&undo=1`).catch(() => {});
  const k1 = 'f' + kind, kA = 'f' + kind;
  const one = await use(who, k1, LIM[kind]);
  if (!one.ok) return json(req, { error: kind === 'exam' ? `사진 읽기는 하루 ${LIM.exam}번까지예요. 표에서 직접 넣어 주세요` : kind === 'note' ? '오늘 AI 조언은 이미 받았어요. 내일 아침에 새로 나와요' : `오늘 이야기는 ${LIM.chat}번까지예요. 내일 또 이야기하자`, used: true }, 429);
  const all = await use('all', kA, LIM[kind + 'All']);
  if (!all.ok) { await undo(who, k1); return json(req, { error: '오늘은 AI 쌤이 쉬어요. 내일 다시 해 주세요' }, 429); }
  const fail = async (msg, s = 502) => { await undo(who, k1); await undo('all', kA); return json(req, { error: msg }, s); };

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const system = [
    { type: 'text', text: BASE, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: `${toneLine(tone)}\n${weekText(body.week)}` },
  ];
  try {
    if (kind === 'exam') {
      const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // 한국 날짜
      const res = await client.messages.parse({
        model: MODEL, max_tokens: 6000, output_config: { effort: 'medium', format: zodOutputFormat(ExamT) },
        system: [{ type: 'text', text: '너는 한국 중 · 고등학교 시험 시간표(가정통신문 · 공지 사진)를 읽어 표로 옮기는 도우미야. 사진에 적힌 것만 옮기고, 없는 과목 · 날짜는 지어내지 마.' }],
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: mt, data: img } },
          { type: 'text', text: `이 사진의 시험 시간표를 읽어 줘. 오늘은 ${today} 야.
- name: 시험 이름 (예: 2학기 기말고사). 안 보이면 '시험'.
- grades: 학년(또는 반 · 계열)마다 하나. 학년 구분이 없으면 label 을 '' 로 하나만.
- days: 시험 날마다 하나, 날짜 순서대로. date 는 YYYY-MM-DD (연도가 안 보이면 오늘 기준으로 가장 가까운 앞날), subjects 는 1교시부터 교시 순서대로 과목 이름만 (시간 · 교시 글자 빼고). '기술 · 가정' 처럼 과목 이름은 사진 그대로 짧게.
- 시험 시간표가 아니면 grades 를 빈 배열로.` },
        ] }],
      });
      if (res.stop_reason === 'refusal' || !res.parsed_output) return fail('사진을 읽지 못했어요');
      const p = res.parsed_output;
      const grades = (p.grades || []).slice(0, 8).map((g) => ({
        label: clean(g.label, 20),
        days: (g.days || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date)).slice(0, 10).map((d) => ({ date: d.date, subjects: (d.subjects || []).slice(0, 8).map((x) => clean(x, 16)).filter(Boolean) })),
      })).filter((g) => g.days.length);
      if (!grades.length) return fail('사진에서 시험 시간표를 찾지 못했어요. 표에 직접 넣어 주세요', 422);
      return json(req, { name: clean(p.name, 30) || '시험', grades, left: Math.max(0, LIM.exam - one.n) });
    }
    if (kind === 'note') {
      const res = await client.messages.parse({
        model: MODEL, max_tokens: 4000, output_config: { effort: 'low', format: zodOutputFormat(Note) }, system,
        messages: [{ role: 'user', content: `오늘의 'AI 조언'을 써 줘. 이번 주 기록을 보고 가장 눈에 띄는 것(약한 과목을 먼저 한 날 수, 밀리는 과목, 순공 흐름, 체크한 비율 중)을 골라.
- short: 앱 맨 위 접힌 띠에 들어가는 한 줄. 20자 안팎, 끝에 마침표 없이. 예) '약한 과목 먼저 4/5일, 영어가 밀려요' '순공 3일 연속 늘었어' '이번 주 체크 80%, 영어만 남았어'
- text: 펼치면 보이는 두세 문장(합쳐 110자 안팎). 잘한 점이나 흐름 하나 → 밀리는 것 하나 → 내일 먼저 할 것 하나. 고른 쌤 말투로.` }],
      });
      if (res.stop_reason === 'refusal' || !res.parsed_output) return fail('AI 쌤이 조언을 쓰지 못했어요');
      const p = res.parsed_output;
      return json(req, { short: clean(p.short, 40), text: clean(p.text, 260) });
    }
    // 채팅: 오늘 나눈 이야기(최근 6번) + 새 질문
    const hist = (Array.isArray(body.history) ? body.history : []).slice(-6)
      .flatMap((x) => [{ role: 'user', content: clean(x.q, 300) || '…' }, { role: 'assistant', content: clean(x.a, 600) || '…' }]);
    const note = clean(body.note, 300);
    const res = await client.beta.messages.create({
      model: MODEL, max_tokens: 3000, output_config: { effort: 'low' }, ...FALLBACK,
      system: [...system, { type: 'text', text: `${note ? `[오늘 앱에 보여 준 AI 조언] ${note}\n` : ''}지금은 [더 이야기하기] 대화야. 고른 쌤 말투로 2~4문장, 200자 안으로 답해. 마지막에 내일 · 오늘 해 볼 작은 일 하나를 말하거나 짧은 질문 하나를 돌려줘.` }],
      messages: [...hist, { role: 'user', content: q }],
    });
    if (res.stop_reason === 'refusal') return fail('AI 쌤이 이 말에는 답하지 못했어요');
    const reply = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (!reply) return fail('AI 쌤이 답하지 못했어요');
    return json(req, { reply: reply.slice(0, 700), left: Math.max(0, LIM.chat - one.n) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fail('AI 쌤이 바빠요. 잠시 뒤에 다시 해 주세요', 429);
    if (e instanceof Anthropic.APIError) { console.log('먼저 Claude 오류', e.status, String(e.message).slice(0, 300)); return fail('AI 서버 오류'); }
    console.log('먼저 오류', String(e).slice(0, 300)); return fail('서버 오류', 500);
  }
}
