// 🌱 미리봄 장소 소개 (2026-12-25 문쌤): GET /miribom/intro?place=nie → { intro, first, tip }
//  사람마다 다른 글이 아니라 '장소마다 하나'예요. 처음 한 번만 Claude 가 쓰고 저장해 두면, 그다음부터는 누구에게나 저장한 글을 줘요 (요금은 장소마다 한 번)
//  재료는 moontr.site/miribom/data/info.js 의 확인된 사실뿐이에요. 요청하는 쪽에서 글감을 보낼 수 없어요. info.js 의 사실이 바뀌면 그 장소만 새로 써요
//  하루에 새로 쓰는 것은 60번까지. 새로 쓰지 못하면 예전 글을 그대로 줘요
import { z } from 'zod/v4';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const INFO = 'https://moontr.site/miribom/data/info.js';
const VER = 1;            // 아래 지시문을 크게 고치면 1 올려요 (모든 장소를 새로 써요)
const Intro = z.object({
  intro: z.string(),      // 이곳이 어떤 곳인지 2~3문장
  first: z.string(),      // 먼저 볼 구역과 까닭
  tip: z.string(),        // 알고 가면 좋은 것 하나
});
const RULE = `너는 초등학생부터 고등학생까지의 아이와 부모에게 체험 장소를 소개하는 앱 '미리봄'의 안내 글을 써. 전시 해설을 오래 한 사람이 옆에서 콕 집어 알려 주는 것처럼 써.
주어진 자료에 있는 사실만 써. 자료에 없는 전시물 · 숫자 · 행사 · 요금 · 느낌은 지어내지 마. 자료가 모자라면 짧게 써.
- intro: 2~3문장, 90~160자. 첫 문장에서 다른 곳에는 없는 이곳만의 것을 구체적인 이름이나 숫자로 말해. 그다음 아이가 거기서 무엇을 보게 되는지 말해.
- first: 봐야 할 구역 가운데 하나를 골라 그 이름을 그대로 쓰고, 왜 거기부터인지 한 문장, 30~70자. 자료에 닫았다고 나온 구역은 고르지 마.
- tip: 더 재미있게 보는 방법 한 문장, 30~70자. 무엇과 무엇을 견주어 볼지, 무엇을 찾아볼지처럼 가서 바로 할 수 있는 것으로. 집에서 만들기나 준비물은 권하지 마.
말투는 쉬운 존댓말(~해요). 초등 3학년도 읽을 수 있는 낱말로. 가운뎃점은 앞뒤를 띄워 ' · ' 로 써.
이런 말은 쓰지 마: '특별한 경험', '소중한 추억', '한눈에', '생생한', '다채로운', '떠나 볼까요', '놓치지 마세요', '안성맞춤', 느낌표, 이모지, '~뿐만 아니라'. 여는 시간 · 요금 · 휴관은 화면의 다른 칸에 있으니 쓰지 마.`;

async function sha(t) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 10).map((b) => b.toString(16).padStart(2, '0')).join(''); }

export async function miribomAI(req, env, url, ctx, { json, client, MODEL }) {
  const id = url.searchParams.get('place') || '';
  if (!/^[a-z0-9_]{2,20}$/.test(id)) return json(req, { error: 'bad' }, 400);
  const box = env.QUOTA.get(env.QUOTA.idFromName('miribom')), ask = (op, body) => box.fetch(`https://q/note?op=${op}&id=${id}`, body ? { method: 'POST', body: JSON.stringify(body) } : {}).then((r) => r.json());
  const out = (d) => { const r = json(req, { intro: d.intro, first: d.first, tip: d.tip }); r.headers.set('Cache-Control', 'public, max-age=3600'); return r; };
  const saved = (await ask('get')).v;
  // 재료 읽기 (10분 동안 같은 것을 써요)
  let info = null;
  try { const t = await (await fetch(INFO, { cf: { cacheTtl: 600, cacheEverything: true } })).text(); info = JSON.parse(t.slice(t.indexOf('window.MIRI_INFO = ') + 19, t.lastIndexOf('}') + 1))[id] || null; } catch (e) { console.log('info', e.message); }
  if (!info?.facts?.length) return saved ? out(saved) : json(req, { error: '없는 장소' }, 404);
  const src = `[장소] ${info.name} (${info.area})\n[규모] ${info.size || '모름'}\n[확인된 사실]\n${info.facts.map((x) => '- ' + x).join('\n')}\n[봐야 할 구역]\n${(info.halls || []).map((h) => `- ${h.n}${h.s ? ` (${h.s})` : ''}: ${h.d}`).join('\n')}${info.notice ? `\n[지금 알릴 것] ${info.notice}` : ''}`.slice(0, 6000);
  const h = await sha(VER + src);
  if (saved?.h === h) return out(saved);
  // 여러 사람이 한꺼번에 열어도 한 번만 써요
  if (!(await ask('lock')).ok) return saved ? out(saved) : json(req, { error: '쓰는 중이에요' }, 503);
  const q = await env.QUOTA.get(env.QUOTA.idFromName('q')).fetch('https://q/use?who=all&k=mbintro&max=60').then((r) => r.json());
  if (!q.ok) return saved ? out(saved) : json(req, { error: '오늘은 쉬어요' }, 429);
  const write = async () => {
    const res = await client.messages.parse({ model: MODEL, max_tokens: 6000, output_config: { effort: 'high', format: zodOutputFormat(Intro) }, system: RULE, messages: [{ role: 'user', content: src }] });
    const p = res.stop_reason === 'refusal' ? null : res.parsed_output; if (!p?.intro) return null;
    const v = { h, intro: p.intro.trim().slice(0, 400), first: p.first.trim().slice(0, 200), tip: p.tip.trim().slice(0, 200) };
    await ask('put', v); return v;
  };
  if (saved) { ctx.waitUntil(write().catch((e) => console.log('intro', e.message))); return out(saved); }   // 예전 글을 먼저 주고 뒤에서 새로 써요
  const v = await write();
  return v ? out(v) : json(req, { error: '쓰지 못했어요' }, 502);
}
