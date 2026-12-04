// 📝 2027ai 연수 'AI 총평' (2026-12-01) — moontr-auth 서버에 붙은 주소 POST /ai2027
//  moontr.site/2027ai 마지막 쪽 [AI 총평 받기]가 오늘 기록 요약 글 { text } 을 보내면 → 총평 { text } 을 돌려줘요.
//  연수 웹앱은 닉네임만 받고 로그인이 없어서, 하루 횟수를 접속 주소(IP)마다 PER_IP 번, 모두 합쳐 하루 DAILY 번으로 막아요 (Durable Object 'Quota', 방 이름 'ai2027').
//  IP 는 그대로 두지 않고 해시(sha-256 앞 32자)로만 세요. 하루가 지나면 Quota 가 지난 날짜 횟수를 정리해요.
//  ⚠️ 보낸 글은 총평을 만드는 데만 쓰고 이 서버에 저장하지 않아요. 기록(console.log)에도 글을 남기지 않아요.
//  비밀값: ANTHROPIC_API_KEY (maum.js 와 같은 키)
import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-opus-5-5';
const PER_IP = 60;     // 한 접속 주소 하루 횟수 (연수장 와이파이는 모두 한 IP 라 넉넉히, 2026-12-01 3 → 60)
const DAILY = 300;     // 모두 합쳐 하루 횟수
const MAX_IN = 6000;   // 받는 글 길이
// 🔤 워드 클라우드 핵심 낱말 (mode: 'keyword') — 문장을 1~2 낱말로. 작고 빠른 모델, 따로 센 횟수
const KW_MODEL = 'claude-haiku-4-5';
const KW_PER_IP = 150; // 한 접속 주소 하루 횟수
const KW_DAILY = 2000; // 모두 합쳐 하루 횟수
const KW_IN = 80;      // 받는 글 길이
const KW_SYSTEM = `너는 도덕 · 윤리 선생님들이 '수업 · 교실에서 불편한 점'을 적은 글에서 핵심 낱말을 뽑는 도우미야.
글에서 그 불편함을 가장 잘 드러내는 핵심 낱말을 1~2개 뽑아.
- 명사 또는 짧은 명사구만 (예: "출결 확인", "모둠 구성", "발표 쏠림"). 조사 · 어미 · 문장부호 없이.
- 낱말마다 8글자 안 (띄어쓰기 포함).
- 글에 없는 내용을 지어내지 마.
- 오직 JSON 한 줄로만 답해: {"words":["낱말1","낱말2"]}`;
const kwClean = (w) => String(w ?? '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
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

// 📊 54쪽 '오늘의 연수 보고서' (mode: 'report', 2026-12-05) — 내 기록 + 이름 없이 모은 전체 숫자 → JSON 보고서
//  총평과 같은 횟수(review)로 세요. 숫자 · 기록에 없는 것은 지어내지 않게
const REPORT_SYSTEM = `너는 도덕 · 윤리 1급 정교사 자격연수 '디지털 도구로 확장하는 도덕 · 윤리과 수업'(3교시)의 다정한 연수 강사야.
연수생은 도덕 · 윤리 선생님이고, 오늘 생성형 AI(Claude)로 수업용 웹앱을 만들어 깃허브로 올리고, 파이어스토어 · 규칙 · 배포 전 체크 · 개인정보 · 학운위 심의를 다뤘어.
두 가지 자료가 와: [전체 숫자] = 참여 선생님 모두의 기록을 이름 없이 센 숫자, [내 기록] = 이 선생님 한 분의 기록.
'연수 결과 보고서'에 들어갈 글을 JSON 으로 써 줘.
- cohort: 전체 총평. [전체 숫자]만 보고 3~5문장(300자 안팎). 숫자를 한두 개 정확히 짚고, 잘된 흐름과 남은 일(학생 앞에 서기 전 할 일)을 함께.
- good: 잘한 점 2문단(문단마다 2~3문장). [내 기록]에서 구체적으로 짚어서.
- next: 다음 한 걸음 3개. 작고 바로 할 수 있는 일, 한 항목 1~2문장.
- apply: 수업에 이렇게 써 보세요. 도덕 · 윤리 수업 장면으로 3~4문장.
- word: AI 한마디. 따뜻한 한 문장(40자 안팎).
- stars: 영역 여섯 개 별점. area 는 꼭 이 순서와 이름으로: 문제 찾기, 만들기, 올리기, 기록 모으기, 안전 · 윤리, 함께하기. n = 1~5, lv = 완성(4~5) · 성장(2~3) · 도전(1).
지켜야 할 것
- 한국어 존댓말(~해요 · ~습니다), 이모지 · 마크다운 기호 없이. 가운데점은 앞뒤를 띄어 ' · ' 로.
- 기록에 없는 것을 지어내지 마. 빈 칸은 '아직 못 한 것'으로 부드럽게 권하고 꾸짖지 마.
- 개인정보 · 심의는 학생 정보를 받지 않는 쪽으로 권하고, 법률 판단은 단정하지 말고 학교 담당자와 확인을 권해.
- 사람 이름 · 연락처가 보여도 되풀이하지 마.`;
const REPORT_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['cohort', 'good', 'next', 'apply', 'word', 'stars'],
  properties: {
    cohort: { type: 'string' }, apply: { type: 'string' }, word: { type: 'string' },
    good: { type: 'array', items: { type: 'string' } },
    next: { type: 'array', items: { type: 'string' } },
    stars: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['area', 'n', 'lv'], properties: { area: { type: 'string' }, n: { type: 'integer' }, lv: { type: 'string', enum: ['완성', '성장', '도전'] } } } }
  }
};
function tidyReport(o) {
  const t = (x, n) => clean(x, n);
  return {
    cohort: t(o.cohort, 700), apply: t(o.apply, 600), word: t(o.word, 120),
    good: (Array.isArray(o.good) ? o.good : []).map((x) => t(x, 500)).filter(Boolean).slice(0, 3),
    next: (Array.isArray(o.next) ? o.next : []).map((x) => t(x, 300)).filter(Boolean).slice(0, 4),
    stars: (Array.isArray(o.stars) ? o.stars : []).slice(0, 6).map((x) => ({ area: t(x.area, 12), n: Math.max(1, Math.min(5, x.n | 0)), lv: ['완성', '성장', '도전'].includes(x.lv) ? x.lv : '성장' }))
  };
}

async function ipKey(req) {
  const ip = req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || 'unknown';
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ai2027|' + ip));
  return [...new Uint8Array(h)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** POST /ai2027 { mode:'keyword', text } → { words:[…] } (1~2 낱말, 아무것도 저장하지 않아요) */
async function keyword(req, env, json, body) {
  const text = clean(body.text, KW_IN).replace(/\s+/g, ' ');
  if (!text) return json(req, { error: '글이 비었어요' }, 400);
  if (!env.ANTHROPIC_API_KEY) return json(req, { error: '준비 중이에요', off: true }, 503);
  const q = env.QUOTA.get(env.QUOTA.idFromName('ai2027kw'));   // 총평과 따로 세요
  const me = await q.fetch(`https://q/use?who=${await ipKey(req)}&k=kw&max=${KW_PER_IP}`).then((r) => r.json());
  if (!me.ok) return json(req, { error: '오늘 낱말 뽑기를 많이 썼어요', limit: true }, 429);
  const all = await q.fetch(`https://q/use?who=all&k=kwdaily&max=${KW_DAILY}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘 낱말 뽑기를 모두 썼어요', limit: true }, 429);
  try {
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const res = await client.messages.create({
      model: KW_MODEL, max_tokens: 60, system: KW_SYSTEM,
      messages: [{ role: 'user', content: `[글]\n${text}` }]
    });
    const raw = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    let arr = [];
    try { arr = JSON.parse((raw.match(/\{[\s\S]*\}/) || ['{}'])[0]).words || []; } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    const words = [...new Set(arr.map(kwClean).filter(Boolean))].slice(0, 2);
    return json(req, { words });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(req, { error: 'AI가 바빠요' }, 429);
    if (e instanceof Anthropic.APIError) { console.log('ai2027 keyword Claude 오류', e.status); return json(req, { error: 'AI 서버 오류' }, 502); }
    console.log('ai2027 keyword 오류', String(e && e.message).slice(0, 120));
    return json(req, { error: '잠시 뒤에 다시 해 주세요' }, 500);
  }
}


// 🏆 AI 수상 후보 뽑기 (mode: 'award', 2026-12-05 문쌤) — 강사(관리자 구글 계정)만. 연수 웹앱 'AI가 고른 오늘의 상' 쪽에서 불러요
//  task 'app'  : { code }            → { score:{use,flow,ui,safe,idea 1~5}, line }  웹앱 한 개 채점
//  task 'cheer': { comments:[글] }   → { specific:[번호] }                          구체적으로 짚은 칭찬 댓글 고르기
//  task 'cert' : { items:[{award,nick,facts}] } → { certs:[{body,review}] }         상장 문구 · AI 심사평
//  ⚠️ 받은 코드 · 댓글은 채점에만 쓰고 저장하지 않아요
const AW_KEY = 'AIzaSyDEZIz_7wQcWQWO6v_1C5vhoYzAryqo59k';   // 연수용 Firebase(sonagi-1cc00) 웹 키 — 로그인 표 확인용 (공개돼도 되는 값)
const AW_ADMINS = ['bellachord@gmail.com', 'anstjsdud@sen.go.kr'];
const AW_DAILY = 400;
const AW_CODE = 60000;
const AW_APP_SYSTEM = `너는 도덕 · 윤리 선생님들의 자격연수에서, 선생님이 생성형 AI로 만든 수업용 웹앱(index.html 한 파일)을 채점하는 공정한 심사위원이야.
코드를 읽고 다섯 영역을 1~5점 정수로 매겨.
- use: 도덕 · 윤리 수업에서 실제로 쓸모가 있는가
- flow: 학생이 처음 열어도 처음부터 끝까지 막힘없이 쓸 수 있는가 (빠진 기능 · 깨진 흐름이 없나)
- ui: 화면이 깔끔하고 휴대폰 · 전자칠판에서 읽기 좋은가
- safe: 학생 개인정보(이름 · 학번)를 받지 않고, 비밀번호 · API 키가 코드에 없는가
- idea: 새로운 생각 · 재미가 있는가
코드가 길다고 높게 주지 마. 비었거나 웹앱이 아니면 모두 1점.
line: 이 웹앱의 가장 좋은 점 한 줄 (존댓말 ~요, 60자 안, 따옴표 없이).`;
const AW_APP_SCHEMA = { type: 'object', additionalProperties: false, required: ['use', 'flow', 'ui', 'safe', 'idea', 'line'], properties: { use: { type: 'integer' }, flow: { type: 'integer' }, ui: { type: 'integer' }, safe: { type: 'integer' }, idea: { type: 'integer' }, line: { type: 'string' } } };
const AW_CHEER_SYSTEM = `연수 갤러리에서 선생님들이 서로의 웹앱에 단 댓글 목록이야. 웹앱의 무엇이 좋은지 구체적으로 짚은 칭찬 · 응원 댓글의 번호만 골라.
'좋아요', '멋져요'처럼 짧은 말만 있는 댓글은 고르지 마.`;
const AW_CHEER_SCHEMA = { type: 'object', additionalProperties: false, required: ['specific'], properties: { specific: { type: 'array', items: { type: 'integer' } } } };
const AW_CERT_SYSTEM = `도덕 · 윤리 선생님 자격연수의 시상 상장 문구를 써. 항목마다 순서대로 하나씩.
- body: '위 선생님은 …하여, …기에 이 상장을 수여합니다.' 한 문장. 90~120자. facts 에 있는 사실 · 숫자만 쓰고 지어내지 마. 과장하지 마.
- review: AI 심사평 한두 문장. 45~70자. 존댓말 ~요체. 따옴표 · 이모지 없이.
닉네임은 문장에 넣지 마 ('위 선생님은'으로).`;
const AW_CERT_SCHEMA = { type: 'object', additionalProperties: false, required: ['certs'], properties: { certs: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['body', 'review'], properties: { body: { type: 'string' }, review: { type: 'string' } } } } } };
const AW_MM_SYSTEM = `도덕 · 윤리 선생님들이 '내 교실 · 학교의 불편한 점'을 낱말로 올렸어. 이 낱말들을 마인드맵으로 묶어 줘.
- center: 가운데 주제 (14자 안, 예: '내 교실의 불편').
- branches: 4~6개의 큰 가지. name 은 6자 안의 주제 이름(예: 수업 준비, 학생 참여, 평가 · 기록, 학급 운영, 소통).
- items: 가지마다 올라온 낱말 2~4개를 그대로 (많이 나온 것 먼저, 10자 안). 낱말을 지어내지 마.
- idea: 그 불편을 풀 수업용 웹앱 아이디어 한 줄 (20자 안, 예: '랜덤 발표 뽑기 웹앱').
학생 이름 같은 개인정보가 보이면 빼.`;
const AW_MM_SCHEMA = { type: 'object', additionalProperties: false, required: ['center', 'branches'], properties: { center: { type: 'string' }, branches: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['name', 'items', 'idea'], properties: { name: { type: 'string' }, items: { type: 'array', items: { type: 'string' } }, idea: { type: 'string' } } } } } };
async function awardMode(req, env, json, body) {
  const tok = String(body.idToken || '');
  if (!tok || tok.length > 4000) return json(req, { error: '강사 로그인이 필요해요' }, 401);
  const lr = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${AW_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: tok }) });
  const lj = await lr.json().catch(() => ({})), u = (lj.users || [])[0];
  if (!lr.ok || !u || !AW_ADMINS.includes(String(u.email || '').toLowerCase())) return json(req, { error: '강사 계정만 쓸 수 있어요' }, 403);
  if (!env.ANTHROPIC_API_KEY) return json(req, { error: '준비 중이에요', off: true }, 503);
  const q = env.QUOTA.get(env.QUOTA.idFromName('ai2027aw'));
  const all = await q.fetch(`https://q/use?who=all&k=awdaily&max=${AW_DAILY}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘 AI 채점을 모두 썼어요', limit: true }, 429);
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const ask = async (system, schema, content, max = 2000) => {
    const res = await client.messages.create({ model: MODEL, max_tokens: max, output_config: { effort: 'low', format: { type: 'json_schema', schema } }, system, messages: [{ role: 'user', content }] });
    if (res.stop_reason === 'refusal') throw new Error('refusal');
    return JSON.parse(res.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
  };
  const n15 = (x) => Math.max(1, Math.min(5, x | 0));
  try {
    if (body.task === 'app') {
      const code = String(body.code || '').slice(0, AW_CODE);
      if (code.replace(/\s/g, '').length < 30) return json(req, { score: { use: 1, flow: 1, ui: 1, safe: 1, idea: 1 }, line: '' });
      const o = await ask(AW_APP_SYSTEM, AW_APP_SCHEMA, `[웹앱 코드 index.html]\n${code}\n\n채점 JSON 을 써 줘.`, 1500);
      return json(req, { score: { use: n15(o.use), flow: n15(o.flow), ui: n15(o.ui), safe: n15(o.safe), idea: n15(o.idea) }, line: clean(o.line, 80) });
    }
    if (body.task === 'cheer') {
      const list = (Array.isArray(body.comments) ? body.comments : []).slice(0, 400).map((t, i) => `${i}. ${clean(t, 120).replace(/\s+/g, ' ')}`);
      if (!list.length) return json(req, { specific: [] });
      const o = await ask(AW_CHEER_SYSTEM, AW_CHEER_SCHEMA, `[댓글]\n${list.join('\n')}\n\n구체적인 칭찬 댓글 번호 JSON 을 써 줘.`, 3000);
      return json(req, { specific: [...new Set((o.specific || []).map((x) => x | 0).filter((x) => x >= 0 && x < list.length))] });
    }
    if (body.task === 'cert') {
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 9).map((x, i) => `${i + 1}. 상: ${clean(x.award, 20)} / 사실: ${clean(x.facts, 300)}`);
      if (!items.length) return json(req, { certs: [] });
      const o = await ask(AW_CERT_SYSTEM, AW_CERT_SCHEMA, `[상장 ${items.length}장]\n${items.join('\n')}\n\n순서대로 ${items.length}개의 상장 문구 JSON 을 써 줘.`, 4000);
      return json(req, { certs: (o.certs || []).slice(0, items.length).map((c) => ({ body: clean(c.body, 200), review: clean(c.review, 120) })) });
    }
    if (body.task === 'mindmap') {   /* 🧠 13쪽 AI 마인드맵 (2026-12-05 문쌤): 선생님들 불편 낱말 → 주제 가지 · 웹앱 아이디어 */
      const words = (Array.isArray(body.words) ? body.words : []).slice(0, 200).map((x) => `${clean(x && x.w, 20)} (${Math.max(1, Math.min(99, (x && x.n) | 0))}명)`).filter((x) => !x.startsWith(' ('));
      if (words.length < 3) return json(req, { error: '낱말이 조금 더 모여야 해요' }, 400);
      const o = await ask(AW_MM_SYSTEM, AW_MM_SCHEMA, `[선생님들이 올린 불편 낱말]\n${words.join('\n')}\n\n마인드맵 JSON 을 써 줘.`, 3000);
      const br = (Array.isArray(o.branches) ? o.branches : []).slice(0, 6).map((b) => ({ name: clean(b.name, 12), items: (Array.isArray(b.items) ? b.items : []).slice(0, 4).map((x) => clean(x, 10)).filter(Boolean), idea: clean(b.idea, 30) })).filter((b) => b.name);
      return json(req, { mindmap: { center: clean(o.center, 14) || '내 교실의 불편', branches: br } });
    }
    return json(req, { error: '없는 일이에요' }, 400);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json(req, { error: 'AI가 바빠요. 잠시 뒤에 다시 해 주세요' }, 429);
    if (e instanceof Anthropic.APIError) { console.log('ai2027 award Claude 오류', e.status); return json(req, { error: 'AI 서버 오류' }, 502); }
    console.log('ai2027 award 오류', String(e && e.message).slice(0, 120));
    return json(req, { error: '채점하지 못했어요. 다시 해 주세요' }, 500);
  }
}

/** POST /ai2027 { text } → { text } (총평) · { mode:'report', text, cohort } → { report } (54쪽 보고서) · { mode:'keyword', text } → { words } */
export async function ai2027(req, env, json) {
  const body = await req.json().catch(() => ({}));
  if (body && body.mode === 'keyword') return keyword(req, env, json, body);
  if (body && body.mode === 'award') return awardMode(req, env, json, body);
  const text = clean(body.text, MAX_IN);
  const isReport = body && body.mode === 'report', cohort = isReport ? clean(body.cohort, 2000) : '';
  if (text.replace(/\s/g, '').length < 40) return json(req, { error: '기록이 조금 더 있어야 총평을 받을 수 있어요' }, 400);
  if (!env.ANTHROPIC_API_KEY) return json(req, { error: 'AI 총평을 준비 중이에요', off: true }, 503);
  const q = env.QUOTA.get(env.QUOTA.idFromName('ai2027'));
  const me = await q.fetch(`https://q/use?who=${await ipKey(req)}&k=review&max=${PER_IP}`).then((r) => r.json());
  if (!me.ok) return json(req, { error: `AI 총평은 하루 ${PER_IP}번까지예요. 내일 다시 받아 주세요`, limit: true }, 429);
  const all = await q.fetch(`https://q/use?who=all&k=daily&max=${DAILY}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘 AI 총평을 모두 썼어요. 내일 다시 받아 주세요', limit: true }, 429);
  try {
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    if (isReport) {
      const res = await client.messages.create({
        model: MODEL, max_tokens: 8000, output_config: { effort: 'low', format: { type: 'json_schema', schema: REPORT_SCHEMA } },
        system: REPORT_SYSTEM,
        messages: [{ role: 'user', content: `[전체 숫자]\n${cohort || '아직 모인 숫자가 없어요'}\n\n[내 기록]\n${text}\n\n보고서 JSON 을 써 줘.` }]
      });
      if (res.stop_reason === 'refusal') return json(req, { error: '보고서를 만들지 못했어요' }, 502);
      let o = null;
      try { o = JSON.parse(res.content.filter((b) => b.type === 'text').map((b) => b.text).join('')); } catch (e) { o = null; }
      return o ? json(req, { report: tidyReport(o) }) : json(req, { error: '보고서를 만들지 못했어요' }, 502);
    }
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
