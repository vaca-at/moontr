/* 📒 우리반 생기부노트 AI (POST /note10) — 2026-12-15
   선생님 PC 마다 Claude 키를 넣지 않아도 되게, 이 서버에 있는 키(ANTHROPIC_API_KEY, 마음한편과 같은 키)로 Claude 를 불러요.
   note10 은 공부방 파이어베이스(moon-15f88)를 써서, 그 공개 키로 로그인 표를 확인해요. 관리자 구글 계정만 써요.
   받는 것: { idToken, system, text, images: [{ mime, data(base64) }], maxTokens, model }
   돌려주는 것: { text } 또는 { error }
   학생 기록은 이 서버에 남기지 않아요 (Claude 에 보내고 답만 돌려줘요). */
import Anthropic from '@anthropic-ai/sdk';

const N10_KEY = 'AIzaSyBHMmNT-TxBAJqarHqLAYtM3VhaUhynzEw';   // moon-15f88 웹 공개 키 (note10 화면에도 있는 값)
const ADMINS = ['bellachord@gmail.com', 'anstjsdud@sen.go.kr'];
const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'];   // 맨 앞이 기본
const MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

export async function note10(req, env, json) {
  const body = await req.json().catch(() => ({}));
  // 1) 로그인 표 확인 (moon-15f88) → 관리자 계정만
  const t = body.idToken;
  if (!t || typeof t !== 'string' || t.length > 4000) return json(req, { error: '로그인 표가 없어요. 설정에서 구글 로그인을 해 주세요' }, 401);
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${N10_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: t }) });
  const u = ((await r.json().catch(() => ({}))).users || [])[0];
  if (!r.ok || !u) return json(req, { error: '로그인 표를 확인하지 못했어요. 다시 로그인해 주세요' }, 401);
  if (!ADMINS.includes(String(u.email || '').toLowerCase()) || !u.emailVerified) return json(req, { error: '관리자 구글 계정만 쓸 수 있어요' }, 403);
  if (!env.ANTHROPIC_API_KEY) return json(req, { error: 'AI 서버 준비 중이에요' }, 503);

  // 2) 보낼 글 · 그림 정리
  const system = String(body.system || '').slice(0, 60000);
  const text = String(body.text || '').slice(0, 400000);
  if (!text) return json(req, { error: '보낼 글이 없어요' }, 400);
  const images = (Array.isArray(body.images) ? body.images : []).slice(0, 8).filter((m) => m && MIMES.includes(m.mime) && typeof m.data === 'string');
  const content = images.length
    ? [...images.map((m) => ({ type: m.mime === 'application/pdf' ? 'document' : 'image', source: { type: 'base64', media_type: m.mime, data: m.data } })), { type: 'text', text }]
    : text;
  const model = MODELS.includes(body.model) ? body.model : MODELS[0];
  // 생각하는 몫까지 max_tokens 에 들어가서 넉넉히 (스트리밍 없이 부를 수 있는 만큼까지)
  const max_tokens = Math.min(20000, Math.max(16000, +body.maxTokens || 0));

  // 3) Claude 부르기 — 안전 검사로 답을 못 하면 서버가 알맞은 다른 Claude 모델로 이어서 답해요 (fallbacks)
  try {
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 9 * 60e3 });
    const msg = await client.beta.messages.create({
      model, max_tokens, system, messages: [{ role: 'user', content }],
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    });
    if (msg.stop_reason === 'refusal') return json(req, { error: 'AI 가 이 글에는 답하지 않았어요. 글을 조금 바꿔 다시 눌러 주세요' }, 422);
    const out = (msg.content || []).filter((c) => c.type === 'text').map((c) => c.text || '').join('');
    return json(req, { text: out, model: msg.model, cut: msg.stop_reason === 'max_tokens' });
  } catch (e) {
    const s = e && e.status;
    const why = s === 429 ? '요청이 몰렸어요. 잠깐 뒤에 다시 눌러 주세요'
      : s === 400 && /credit|balance/i.test(String(e.message)) ? 'Claude 크레딧이 모자라요 (console.anthropic.com 에서 충전)'
      : s === 529 ? 'Claude 가 바빠요. 잠깐 뒤에 다시 눌러 주세요'
      : 'AI 를 부르지 못했어요 (' + String((e && e.message) || e).slice(0, 120) + ')';
    return json(req, { error: why }, s && s >= 400 && s < 600 ? s : 502);
  }
}
