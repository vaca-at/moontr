// 📝 2027ai 연수 'AI 총평' (2026-12-01) — moontr-auth 서버에 붙은 주소 POST /ai2027
//  moontr.site/2027ai 마지막 쪽 [AI 총평 받기]가 오늘 기록 요약 글 { text } 을 보내면 → 총평 { text } 을 돌려줘요.
//  연수 웹앱은 닉네임만 받고 로그인이 없어서, 하루 횟수를 접속 주소(IP)마다 PER_IP 번, 모두 합쳐 하루 DAILY 번으로 막아요 (Durable Object 'Quota', 방 이름 'ai2027').
//  IP 는 그대로 두지 않고 해시(sha-256 앞 32자)로만 세요. 하루가 지나면 Quota 가 지난 날짜 횟수를 정리해요.
//  ⚠️ 보낸 글은 총평을 만드는 데만 쓰고 이 서버에 저장하지 않아요. 기록(console.log)에도 글을 남기지 않아요.
//  비밀값: ANTHROPIC_API_KEY (maum.js 와 같은 키)
import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-opus-5-5';
const PER_IP = 3;      // 한 접속 주소 하루 횟수
const DAILY = 300;     // 모두 합쳐 하루 횟수
const MAX_IN = 6000;   // 받는 글 길이
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);

const SYSTEM = `너는 고등학교 도덕 · 윤리 1급 정교사 자격연수 '디지털 도구로 확장하는 도덕 · 윤리 수업'(50분 × 3교시)의 다정한 연수 강사야.
연수생은 도덕 · 윤리 선생님이고, 오늘 생성형 AI(Claude)로 수업용 웹앱을 만들어 깃허브로 배포하고, 파이어스토어 · 대시보드 · 저장 · 인쇄로 발전시키고, 개인정보와 학교운영위원회 심의를 점검했어.
아래에 그 선생님이 오늘 연수 웹앱에 남긴 기록 요약이 와. 이 기록만 보고 '오늘의 총평'을 써 줘.
지켜야 할 것
- 한국어, 따뜻하고 담백한 존댓말(~습니다 · ~해요 섞어도 좋아요). 이모지 · 마크다운 기호(#, *, -)는 쓰지 마.
- 3~5개의 짧은 문단, 문단 사이는 빈 줄 하나. 전체 700자 안.
- 문단 순서: ① 잘한 점(기록에서 구체적으로 짚어서) ② 다음에 해 볼 것(작고 바로 할 수 있는 것 1~2가지) ③ 수업 적용 아이디어(도덕 · 윤리 수업 장면으로 1~2가지). 필요하면 짧은 맺음 한 문단.
- 기록에 없는 것을 지어내지 마. 비어 있는 칸은 '아직 못 한 것'으로 부드럽게 권하고, 꾸짖지 마.
- 개인정보 · 심의 판정이 있으면 학생 정보를 받지 않는 쪽으로 한 번 짚어 줘. 법률 판단을 단정하지 말고 '학교 담당자와 확인'을 권해.
- 사람 이름 · 연락처가 보여도 되풀이하지 마.`;

async function ipKey(req) {
  const ip = req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || 'unknown';
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ai2027|' + ip));
  return [...new Uint8Array(h)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** POST /ai2027 { text } → { text } */
export async function ai2027(req, env, json) {
  const body = await req.json().catch(() => ({}));
  const text = clean(body.text, MAX_IN);
  if (text.replace(/\s/g, '').length < 40) return json(req, { error: '기록이 조금 더 있어야 총평을 받을 수 있어요' }, 400);
  if (!env.ANTHROPIC_API_KEY) return json(req, { error: 'AI 총평을 준비 중이에요', off: true }, 503);
  const q = env.QUOTA.get(env.QUOTA.idFromName('ai2027'));
  const me = await q.fetch(`https://q/use?who=${await ipKey(req)}&k=review&max=${PER_IP}`).then((r) => r.json());
  if (!me.ok) return json(req, { error: `AI 총평은 하루 ${PER_IP}번까지예요. 내일 다시 받아 주세요`, limit: true }, 429);
  const all = await q.fetch(`https://q/use?who=all&k=daily&max=${DAILY}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘 AI 총평을 모두 썼어요. 내일 다시 받아 주세요', limit: true }, 429);
  try {
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const res = await client.messages.create({
      model: MODEL, max_tokens: 1500, output_config: { effort: 'low' },
      system: SYSTEM,
      messages: [{ role: 'user', content: `[오늘 연수 기록 요약]\n${text}\n\n이 선생님께 드릴 오늘의 총평을 써 줘.` }]
    });
    if (res.stop_reason === 'refusal') return json(req, { error: '총평을 만들지 못했어요' }, 502);
    const out = clean(res.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n'), 2500);
    return out ? json(req, { text: out }) : json(req, { error: '총평을 만들지 못했어요' }, 502);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(req, { error: 'AI가 바빠요. 잠시 뒤에 다시 해 주세요' }, 429);
    if (e instanceof Anthropic.APIError) { console.log('ai2027 Claude 오류', e.status); return json(req, { error: 'AI 서버 오류' }, 502); }
    console.log('ai2027 오류', String(e && e.message).slice(0, 120));
    return json(req, { error: '잠시 뒤에 다시 해 주세요' }, 500);
  }
}
