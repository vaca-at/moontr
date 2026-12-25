// 🤖 통합사회 데이터 실험실 AI 서버 (moontr.site/datalab) — Cloudflare Worker + Anthropic Claude
//  학생: POST /review  반박 글을 세 기준(수치 인용 · 다른 원인 · 윤리적 근거)으로 검토
//        POST /partner 탐구 파트너: 답 대신 생각할 질문 하나
//  선생님(관리자 구글 로그인 표 확인): POST /seteuk 세특 초안 · POST /reflect 수업 실천 성찰문 초안
//        POST /report 일괄 출력용 학생 한 명: 잘한 점 · 격려(학생에게) · 예상 세특 (2026-11-17)
//        POST /blog   ✍️ 블로그 글쓰기 (moontr.site/blog, 관리자만): 연수 후기 · 개발 일기 글 쓰기 · 고치기 (2026-11-22)
//  ✈️ 여행한편 아이폰 앱: POST /trip  사진첩에서 묶은 '머문 곳'마다 대표 사진 · 시각 · 근처 후보 → 장소 이름 · 종류 · 메모 · 여행 이름 (2026-12-11)
//        사진은 저장하지 않아요. 휴대폰마다 하루 6번, 모두 합쳐 하루 300번까지
//        POST /trip/chat  홈 AI 도우미 대화창 (2026-12-11): task 'brief' = 홈 첫 줄(휴대폰마다 하루 1번), 'chat' = 묻고 답하기(휴대폰마다 하루 10번)
//        여행 요약(이름 · 날짜 · 장소 이름 · 종류 · 며칠째 · 시각 · 상태 · 개수)만 받아요. 사진 · 메모 · 개인정보는 받지 않아요
//  ✏️ 수학한장: POST /math/grade 뽑은 종이 사진 → 번호마다 아이가 쓴 답 읽기 (math.js, 2026-12-20, 엄마아빠 로그인 · 한 가족 하루 15장)
//  📒 먼저 플래너: POST /first/note 오늘의 AI 조언(한 사람 하루 1번) · POST /first/chat 쌤과 이야기(하루 10번), 먼저 플래너 로그인 확인 (first.js, 2026-12-11)
//  🌱 미리봄: GET /miribom/intro?place=… 장소 소개 글 (miribom.js, 2026-12-25). 장소마다 한 번만 쓰고 저장해 모두에게 같은 글을 줘요
//  학생은 학번을 보내지 않아요. 하루 사용 횟수만 알아보기 어려운 번호(who)로 세요 (Durable Object 'Quota')
//  비밀값: ANTHROPIC_API_KEY  (npx wrangler@4 secret put ANTHROPIC_API_KEY)
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod/v4';   // SDK 의 zodOutputFormat 은 zod v4 문법이 필요해요
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { DurableObject } from 'cloudflare:workers';
import { firstAI } from './first.js';
import { miribomAI } from './miribom.js';   // 🌱 미리봄 장소 소개 (/miribom/intro)
import { mathAI } from './math.js';   // ✏️ 수학한장 사진 채점 (/math/grade)

const MODEL = 'claude-opus-5-5';
// 안전 분류기가 드물게 거절하면 같은 요청을 알맞은 다른 모델로 다시 돌려요 (서버 쪽 대체, 베타)
const FALLBACK = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
const ORIGINS = ['https://moontr.site', 'https://vaca-at.github.io', 'http://localhost:8765', 'http://127.0.0.1:8765'];
const LIMIT = { review: 30, partner: 40 };   // 학생 한 명 하루 횟수 (화면에서는 탐구마다 5 · 8번으로 더 줄여요)
const cors = (req) => { const o = req.headers.get('Origin') || ''; return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) || /^http:\/\/localhost:\d+$/.test(o) ? o : ORIGINS[0], Vary: 'Origin' }; };
const json = (req, d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);

// 모든 요청이 함께 쓰는 긴 지시문 (캐시해서 비용 · 시간을 줄여요)
const BASE = `너는 한국 고등학교 통합사회 'AI활용탐구' 수업의 AI 조력자야. 학생은 '교정적 정의' 또는 '자본주의의 윤리적 쟁점' 주제를 골라 50분 동안 데이터 분석 8단계(문제 이해 → 데이터 수집 방법 → 정제 → 분석 · 시각화 → AI 모델 적용 · 평가 → 해석 · 해결안 → 실행 → 공유 · 성찰)를 혼자 진행해.
수업의 핵심: 'AI 모델의 분석 결과'(그럴듯하지만 데이터를 잘못 읽은 결론)를 학생이 직접 계산한 수치로 검증하고, 정의 · 시장 윤리의 개념으로 해석하는 경험.
지켜야 할 것
- 반드시 한국어, 고등학교 1학년이 바로 이해하는 쉬운 말, 존댓말(~해요).
- 정답이나 완성된 문장을 대신 써 주지 마. 학생이 스스로 고칠 수 있게 구체적인 질문이나 단서를 줘.
- 주어진 표와 계산 값에 있는 숫자만 사실로 다뤄. 표에 없는 통계를 지어내지 마. 표의 숫자는 수업 연습용 예시라는 걸 기억해.
- 학생이 개인 정보(이름 · 연락처 · 개인 경험)를 쓰면 쓰지 않도록 부드럽게 알려 줘.
- 정치적으로 한쪽 입장을 강요하지 말고, 여러 관점(예: 처벌과 회복, 시장과 정부, 효율과 공정)을 비교하도록 도와.
- 칭찬은 구체적으로 짧게, 꾸밈말은 쓰지 마.
검토 기준(각 0 · 1 · 2점)
- data(수치 인용): 0 숫자 없음 · 1 숫자 하나 또는 표와 맞지 않음 · 2 표 · 계산 값의 숫자를 두 개 이상 정확히 비교에 씀
- other(다른 원인 · 한계): 0 없음 · 1 언급만 · 2 숫자가 말하지 않는 원인이나 데이터의 한계를 구체적으로 설명
- concept(윤리적 근거): 0 없음 · 1 사상가 이름이나 개념 낱말만 · 2 교과서 사상가(교정적 정의: 칸트 · 벤담 · 베카리아 · 루소 / 자본주의: 스미스 · 케인즈 · 하이에크)의 주장이나 윤리 원리를 써서 결론이 옳은지 그른지 판단
이 수업은 윤리 교과 수업이야. 데이터로 사실을 확인한 뒤 '무엇이 옳은가'를 사상가의 원리로 판단하게 도와. 도덕 원리 + 사실 판단 → 도덕 판단(실천적 삼단논법)의 순서를 떠올리게 해.`;

const topicText = (t, mine) => `[주제] ${clean(t.group, 30)} · ${clean(t.title, 120)}
[핵심 질문] ${clean(t.q, 200)}
[사상가] ${clean(t.thinkers, 700)}
[AI 모델의 분석 결과(검증 대상)] ${clean(t.claim, 400)}
[계산] ${clean(t.calc, 200)}
[표]
${clean(t.table, 2500)}
${mine ? `[학생이 고른 대상] ${clean(mine, 200)}` : ''}`;

const Review = z.object({
  data: z.number().int().min(0).max(2),
  other: z.number().int().min(0).max(2),
  concept: z.number().int().min(0).max(2),
  good: z.string(),
  next: z.string(),
});

// 일괄 출력: 학생에게 주는 칭찬 · 격려 + 선생님이 볼 예상 세특
const Report = z.object({
  praise: z.string(),
  reflect: z.string(),
  cheer: z.string(),
  seteuk: z.string(),
});

// ✍️ 블로그 글쓰기 (moontr.site/blog, 2026-11-22): 관리자 한 사람용. 연수 후기 · 개발 일기(앱 홍보)
// 본문 = 네이버 블로그 단락(블록) 순서 그대로: quote 인용구(부제목) · text 본문(가운데 정렬, 줄바꿈 그대로) · photo 사진 자리(v = 사진 번호) ·
//        sticker 스티커 자리 · link 링크 카드(v = 주소) · table 표(v = 줄바꿈으로 칸) · line 구분선 · summary ━━━ 요약 상자
const BlogPost = z.object({
  titles: z.array(z.string()),   // 제목 후보 3개
  blocks: z.array(z.object({ t: z.enum(['quote', 'text', 'photo', 'sticker', 'link', 'table', 'line', 'summary']), v: z.string() })),
  tags: z.array(z.string()),     // 해시태그 (# 없이)
  insta: z.string(),             // 인스타 캡션
  threads: z.string(),           // 스레드 짧은 글
  checks: z.array(z.string()),   // 올리기 전 확인할 것 (개인정보 · 사실 확인)
});
// 문선생 블로그(blog.naver.com/moontools) 글 7편을 읽고 뽑은 형식 (2026-11-22). 바꾸려면 blog/README.md 의 '형식' 도 함께
const BLOG_BASE = `너는 '문선생'(고등학교 윤리 · 통합사회 교사, 바이브코딩으로 교육용 웹앱 · 앱을 만드는 선생님)의 네이버 블로그 글을 대신 써 주는 도우미야.
선생님이 준 재료(메모 · 사진 · 커밋 기록)만 근거로, 선생님이 직접 쓴 것처럼 아래 형식 그대로 써.

[선생님 블로그 형식]
1. 제목: 검색이 잘 되는 긴 제목. 예) "교사 시간표 관리 앱 추천! 내 하루가 게임처럼 움직이는 데스크탑 '교무실 타이쿤(TEACHER TYCOON)' AI 시간표 자동 입력 무료 기능", "아이아이노트 첫 앱 출시 기록 : 우리 가족 일기장이 플레이스토어에 올라갔어요", "교사 바이브코딩 입문 매뉴얼 1편 : 웹앱 만들기 시작편", "마음 기록 앱 '마음한편' 소개 - 네 번째 앱개발 출시 과정 후기". 앱 이름은 '한글(영문)'으로.
2. 첫머리: sticker 블록 → text 블록 "안녕하세요, 문선생입니다 :)" 또는 "안녕하세요! 문선생입니다!" 다음 줄부터 2~4줄로 무엇을 소개하는지. 앱 소개 · 개발 일기 글은 sticker 다음에 summary 블록(요약 상자, 줄마다: 앱 이름 / 한 줄 소개 / 주요 기능을 ' · '로 두 줄 / '아이폰: 주소' / '웹: 주소' / '(안드로이드는 ○○ 중)' 같은 출시 상태)을 넣고, 바로 아래 link 블록(앱스토어 주소, 없으면 웹 주소).
3. 부제목: quote 블록(블로그 인용구)으로, 짧게, 질문하거나 말 거는 투. 예) "○○은 어떤 앱인가요?", "이 앱을 만든 이유", "이런 마음으로 만들었어요", "시작하는 방법", "주요 기능", "이 앱의 특징", "시간 순으로 정리한 개발 일정", "숫자로 본 개발 일지", "만들면서 기억에 남는 일들", "앞으로 이렇게 하고 싶어요", "스크린샷 후기 공유".
4. 본문 text 블록: 블로그에서 가운데 정렬로 보이니까 한 줄에 한 구절(15~28자)씩 짧게 줄을 바꿔(\\n). 생각이 바뀌면 빈 줄 하나. 목록은 ① ② ③ 또는 ■ 소항목, 그 아래 '- ' 또는 '· ' 줄. 날짜별 일정 · 항목 목록은 table 블록(줄마다 한 칸).
5. 말투: 다정한 존댓말 '~해요', '~했어요!', '~인데요!', '~더라고요!' 느낌표를 자연스럽게. 이모지는 글 전체에 1~3개(💡 🎂 📓 😃 정도). 자신은 '저' 또는 '문선생', 읽는 사람은 '선생님들'.
6. 사진: photo 블록(v = 사진 번호 '1' '2'…)을 그 사진과 맞는 부제목 바로 아래나 설명 문단 옆에. 받은 사진은 모두 한 번씩 써.
7. 끝: 써 보라는 권유("지금 바로 써 보세요 → 주소" 같은) → 앱 주소가 있으면 link 블록 → 댓글로 의견 부탁 → 짧은 인사("긴 글 읽어주셔서 감사합니당", "오늘도 힘내세요!" 같은) → sticker 블록. 해시태그는 tags 로만 (본문에 쓰지 마).

[지켜야 할 것]
- 재료에 없는 사실(숫자, 날짜, 사람 이름, 기관, 수상, 성과)을 지어내지 마. 모르면 [ ] 괄호로 비워 둬.
- 학생 이름 · 학교 안 개인정보는 쓰지 마. 연수 강사 이름은 재료에 있어도 '강사님'으로.
- 광고처럼 들뜨지 말고, 선생님이 직접 겪은 이야기처럼 솔직하게. 검색 낱말은 제목과 첫머리에 자연스럽게.`;

// ✈️ 여행한편 (/trip)
const TRIP_LIMIT = { one: 6, all: 300 };
const TripPlan = z.object({
  title: z.string(),   // 여행 이름 (도시 · 나라, 10자 안팎)
  line: z.string(),    // 여행 전체 한 줄
  stops: z.array(z.object({
    i: z.number().int(),
    name: z.string(),
    kind: z.enum(['stay', 'food', 'cafe', 'sight', 'shop', 'move', 'etc']),
    memo: z.string(),
  })),
});
const TRIP_BASE = `너는 여행 기록 앱 '여행한편'의 AI 도우미야. 사용자가 다녀온 여행의 사진첩을 휴대폰이 시각 · 위치로 '머문 곳'으로 묶었어.
머문 곳마다 [번호] 며칠째 · 시각 · 도시 · 사진 수 · 휴대폰이 짐작한 이름 · 근처 가게/볼거리 후보(애플 지도, 가까운 순) · 대표 사진 한 장(없을 수도 있어)이 주어져.
할 일: 머문 곳마다 실제로 어디였는지 이름(name) · 종류(kind) · 한 줄 메모(memo)를 정하고, 여행 이름(title)과 여행 전체 한 줄(line)을 써.
- name: 대표 사진의 간판 · 메뉴 · 건물 · 풍경과 후보 목록을 맞춰 보고 가장 그럴듯한 곳. 후보 이름을 쓸 때는 그대로 옮겨(괄호 속 종류 · 거리는 빼고). 확실한 곳이 없으면 사진에 보이는 것으로 짧게(예: '바닷가 산책', '라멘 가게', '호텔 방'). 15자 안팎, 한국어(현지 고유 이름은 원래 이름 그대로 써도 돼).
- kind: stay 숙소 · food 식당 · 술집 · cafe 카페 · 디저트 · sight 볼거리 · 공원 · 전시 · shop 가게 · 시장 · move 공항 · 역 · 이동 중 · etc 그 밖. stay 로 표시된 곳은 숙소로 둬.
- memo: 사진에서 보이는 것을 한 줄(30자 안팎) 일기 투로. 예) '진한 돈코츠 라멘, 줄 서서 먹음', '해 질 무렵 등불이 켜진 거리'. 사진이 없으면 시각 · 후보로 짐작해 짧게, 모르면 빈 글.
- title: '도쿄', '제주 바다', '오사카 · 교토' 처럼 짧게. line: 여행 전체를 40자 안팎 한 문장으로.
- 사진 속 사람의 얼굴 · 나이 · 외모 · 누구인지는 말하지 마. 사람 이름 · 차 번호 · 주소 같은 개인정보는 쓰지 마.
- 보이지 않는 사실(가격 · 메뉴 이름 · 날씨)을 지어내지 마. 모든 번호를 빠짐없이 한 번씩 돌려줘.`;

async function tripPlan(req, env, body) {
  const who = clean(body.who, 40);
  const stops = Array.isArray(body.stops) ? body.stops.slice(0, 120) : [];
  if (!/^[a-z0-9]{16,40}$/.test(who) || !stops.length) return json(req, { error: 'bad' }, 400);
  const q = env.QUOTA.get(env.QUOTA.idFromName('q'));
  const all = await q.fetch(`https://q/use?who=all&k=trip&max=${TRIP_LIMIT.all}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘은 AI 도우미가 쉬어요. 내일 다시 해 주세요' }, 429);
  const one = await q.fetch(`https://q/use?who=${who}&k=trip&max=${TRIP_LIMIT.one}`).then((r) => r.json());
  if (!one.ok) return json(req, { error: '오늘 AI 도우미를 다 썼어요. 내일 다시 해 주세요' }, 429);
  const content = [];
  let pics = 0;
  for (const s of stops) {
    const near = (Array.isArray(s.near) ? s.near : []).slice(0, 8).map((n) => clean(n, 80)).filter(Boolean);
    content.push({ type: 'text', text: `[${Number.isInteger(s.i) ? s.i : -1}] ${Math.max(1, +s.day || 1)}일째 ${clean(s.from, 5)}~${clean(s.to, 5)} · ${clean(s.city, 40)} ${clean(s.country, 30)} · 사진 ${+s.photos || 0}장${s.stay ? ' · 숙소(밤 · 아침 사진)' : ''}
휴대폰 짐작: ${clean(s.guess, 60) || '없음'}
근처 후보: ${near.join(' / ') || '없음'}` });
    const img = typeof s.img === 'string' ? s.img : '';
    if (img && pics < 40 && img.length < 400000 && /^[A-Za-z0-9+/=]+$/.test(img.slice(0, 200))) {
      content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } }); pics++;
    }
  }
  content.push({ type: 'text', text: `여행은 ${Math.max(1, +body.days || 1)}일이야. 위 ${stops.length}곳 모두 정해 줘.` });
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const res = await client.messages.parse({
    model: MODEL, max_tokens: 16000, output_config: { effort: 'low', format: zodOutputFormat(TripPlan) },
    system: [{ type: 'text', text: TRIP_BASE, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content }],
  });
  if (res.stop_reason === 'refusal' || !res.parsed_output) return json(req, { error: 'AI 도우미가 이 사진들을 정리하지 못했어요' }, 502);
  const p = res.parsed_output;
  return json(req, {
    title: p.title.slice(0, 30), line: p.line.slice(0, 120),
    stops: p.stops.map((x) => ({ i: x.i, name: x.name.slice(0, 40), kind: x.kind, memo: x.memo.slice(0, 200) })),
  });
}

// ✈️ 여행한편 표지 사진 AI 추천 (/trip/cover) — 2026-12-13
const TRIP_COVER_LIMIT = { one: 30, all: 1500 };
const TripCover = z.object({
  pick: z.number().int(),          // 가장 좋은 사진 번호
  alts: z.array(z.number().int()), // 다음으로 좋은 사진 두 장
  reason: z.string(),              // 고른 까닭 한 줄
});
const TRIP_COVER_BASE = `너는 여행 기록 앱 '여행한편'의 사진 고르는 도우미야. 한 여행에서 찍은 사진 여러 장이 [번호]와 함께 주어져.
그 여행의 표지(앨범 · 여행 일기 첫 장)로 쓸 사진 하나(pick)와 다음 후보 두 장(alts)을 골라.
좋은 표지: 그 여행이 어디였는지 한눈에 알 수 있는 풍경 · 거리 · 건물 · 바다 · 음식, 밝고 또렷하고 구도가 반듯한 사진, 보는 사람이 그때로 돌아가고 싶어지는 사진.
피할 사진: 흔들림 · 어두움 · 초점 나감, 영수증 · 표 · 화면 캡처 · 문서 · 메뉴판만 찍은 것, 바닥 · 천장 · 손가락이 가린 것, 비슷한 사진 중 못한 쪽, 공항 · 차 안처럼 그 여행다움이 없는 것.
사람이 나온 사진도 괜찮지만 얼굴 · 외모 · 나이 · 누구인지는 말하지 마.
reason: 고른 까닭을 25자 안팎 한국어 한 줄로(예: '노을 진 바다와 등대가 또렷해요'). 번호는 주어진 것만 써.`;

async function tripCover(req, env, body) {
  const who = clean(body.who, 40);
  const imgs = (Array.isArray(body.imgs) ? body.imgs : []).slice(0, 24)
    .filter((x) => typeof x === 'string' && x.length < 300000 && /^[A-Za-z0-9+/=]+$/.test(x.slice(0, 200)));
  if (!/^[a-z0-9]{16,40}$/.test(who) || imgs.length < 2) return json(req, { error: 'bad' }, 400);
  const q = env.QUOTA.get(env.QUOTA.idFromName('q'));
  const all = await q.fetch(`https://q/use?who=all&k=tripcover&max=${TRIP_COVER_LIMIT.all}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘은 AI 도우미가 쉬어요. 내일 다시 해 주세요' }, 429);
  const one = await q.fetch(`https://q/use?who=${who}&k=tripcover&max=${TRIP_COVER_LIMIT.one}`).then((r) => r.json());
  if (!one.ok) return json(req, { error: '오늘 표지 추천을 다 썼어요. 내일 다시 해 주세요' }, 429);
  const content = [{ type: 'text', text: `여행: ${clean(body.title, 40) || '이름 없음'} · ${clean(body.city, 40)} ${clean(body.country, 30)}` }];
  imgs.forEach((data, i) => {
    content.push({ type: 'text', text: `[${i}]` });
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } });
  });
  content.push({ type: 'text', text: `사진은 0~${imgs.length - 1}번이야. 표지 하나와 후보 두 장을 골라 줘.` });
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const res = await client.messages.parse({
    model: MODEL, max_tokens: 2000, output_config: { effort: 'low', format: zodOutputFormat(TripCover) },
    system: [{ type: 'text', text: TRIP_COVER_BASE, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content }],
  });
  if (res.stop_reason === 'refusal' || !res.parsed_output) return json(req, { error: 'AI 도우미가 표지를 고르지 못했어요' }, 502);
  const p = res.parsed_output, ok = (n) => Number.isInteger(n) && n >= 0 && n < imgs.length;
  const pick = ok(p.pick) ? p.pick : 0;
  return json(req, { pick, alts: [...new Set(p.alts.filter((n) => ok(n) && n !== pick))].slice(0, 2), reason: p.reason.slice(0, 60) });
}

// ✈️ 여행한편 캡쳐로 일정 넣기 (/trip/scan) — 2026-12-15
// 여행사 일정표 · 친구가 정리한 자료 · 블로그 캡쳐 · 종이 일정표 사진(최대 8장)을 읽어 일정으로 돌려줘요. 사진은 저장하지 않아요.
const TRIP_SCAN_LIMIT = { one: 15, all: 600 };
const TripScan = z.object({
  title: z.string(), city: z.string(), country: z.string(),
  start: z.string(), end: z.string(),        // YYYY-MM-DD, 모르면 ''
  items: z.array(z.object({
    day: z.number().int(),                    // 며칠째 (1부터, 모르면 0)
    date: z.string(),                         // YYYY-MM-DD, 모르면 ''
    time: z.string(),                         // HH:MM (24시간), 모르면 ''
    name: z.string(),
    kind: z.enum(['flight', 'stay', 'food', 'cafe', 'sight', 'shop', 'move', 'etc']),
    memo: z.string(),
    code: z.string(), from: z.string(), to: z.string(),   // 항공편만 (KE723 · ICN · KIX), 아니면 ''
    end_date: z.string(), end_time: z.string(),           // 숙소 체크아웃 날짜 · 시각 (숙소만, 아니면 '')
    sure: z.enum(['fixed', 'maybe', 'want']),             // 확정 · 후보(고민 중) · 가고 싶은 곳(날짜 없이)
  })),
  note: z.string(),                           // 읽지 못한 것 · 확인할 것 한 줄 (없으면 '')
});
const TRIP_SCAN_BASE = `너는 여행 계획 앱 '여행한편'의 AI 도우미야. 사용자가 여행사 일정표 · 친구나 블로그가 정리한 여행 자료 · 가족 · 친구와 나눈 메신저 대화 · 호텔 · 렌터카 · 항공 예약 화면 · 종이 일정표를 캡쳐하거나 사진으로 찍어 올렸어. 여러 장은 한 여행의 자료들이야(긴 캡쳐는 위에서 아래로 잘라 '조각'으로 보내). 같은 일정이 여러 장에 나오면 하나로 합치고, 예약 화면의 날짜 · 시각을 먼저 믿어.
할 일: 자료에 적힌 여행 일정을 앱에 넣을 수 있게 읽어 줘.
- title: '오사카 · 교토 4박 5일' 처럼 짧게(20자 안팎). city · country: 주로 가는 도시 · 나라 (한국어).
- start · end: 여행 첫날 · 마지막 날 (YYYY-MM-DD). 연도가 없으면 오늘 뒤에 오는 가장 가까운 그 날짜로. 날짜가 전혀 없으면 ''.
- items: 일정 하나하나를 적힌 차례대로. day = 며칠째(1일차 = 1), date = 그 날짜(모르면 ''), time = 시각(HH:MM 24시간, '오전'·'오후'를 바꿔서, 모르면 '').
  name = 장소 · 할 일 이름 20자 안팎(관광지 · 식당 · 호텔 이름은 적힌 그대로), memo = 그 일정에 붙은 설명 한 줄(40자 안팎, 없으면 '').
  kind: flight 항공편 · stay 숙소(호텔 체크인) · food 식사 · cafe 카페 · sight 관광 · 체험 · shop 쇼핑 · move 버스 · 기차 · 배 · 이동 · etc 그 밖.
  항공편이면 code(편명) · from · to(공항 코드 3글자, 모르면 도시 이름)를 채워. 아니면 ''.
  숙소: 체크인 한 항목만. name = 숙소 이름만('체크인' 붙이지 마), date · time = 체크인, end_date · end_time = 체크아웃. 체크아웃을 따로 항목으로 넣지 마. 숙소가 아니면 end_date · end_time 은 ''.
  렌터카: '○○렌터카 받기' · '○○렌터카 반납' 두 항목(kind move), 받는 곳 · 반납 장소는 memo 에.
  sure: 예약 화면 · 확정된 일정표 · 모두 좋다고 한 것 = fixed. '○○ 아니면 △△' · '날씨 보고' · 한 사람만 말하고 정하지 않은 것 = maybe(날짜를 말했으면 그 날짜로). 날짜 없이 '가고 싶어' 만 나온 곳 = want(day 0, date '') — 빼지 말고 넣어.
  메신저 대화: 날짜 구분선 · 보낸 날을 기준으로 '토요일' · '둘째 날' · '내일' 같은 말을 날짜로 바꿔. 인사 · 잡담은 빼.
  '자유 시간' · '가이드 미팅' 처럼 장소가 아닌 것도 일정이면 넣어(kind etc). '조식 호텔식' 같은 식사 안내는 kind food 로.
- 자료에 없는 일정 · 시각 · 가격을 지어내지 마. 흐려서 못 읽은 부분은 빼고 note 에 짧게 알려 줘.
- 사람 이름 · 전화번호 · 생년월일 · 여권 번호 · 예약 번호 · 차량 번호 · 카드 번호 같은 개인정보는 어디에도 옮기지 마. 가격 · 포함 내역 · 약관 문구는 일정이 아니니 빼.`;
async function tripScan(req, env, body) {
  const who = clean(body.who, 40);
  const imgs = (Array.isArray(body.imgs) ? body.imgs : []).slice(0, 12)
    .filter((x) => typeof x === 'string' && x.length < 1500000 && /^[A-Za-z0-9+/=]+$/.test(x.slice(0, 200)));
  if (!/^[a-z0-9]{16,40}$/.test(who) || !imgs.length) return json(req, { error: 'bad' }, 400);
  const q = env.QUOTA.get(env.QUOTA.idFromName('q'));
  const all = await q.fetch(`https://q/use?who=all&k=tripscan&max=${TRIP_SCAN_LIMIT.all}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘은 AI 도우미가 쉬어요. 내일 다시 해 주세요' }, 429);
  const one = await q.fetch(`https://q/use?who=${who}&k=tripscan&max=${TRIP_SCAN_LIMIT.one}`).then((r) => r.json());
  if (!one.ok) return json(req, { error: '오늘 캡쳐 읽기를 다 썼어요. 내일 다시 해 주세요' }, 429);
  const content = [{ type: 'text', text: `오늘: ${clean(body.today, 10)}${body.trip ? `\n넣을 여행: ${clean(body.trip.title, 30)} ${clean(body.trip.start, 10)}~${clean(body.trip.end, 10)} (자료에 날짜가 없으면 이 날짜를 1일차부터 써)` : ''}` }];
  imgs.forEach((data, i) => {
    content.push({ type: 'text', text: `[${i + 1}장]` });
    content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } });
  });
  content.push({ type: 'text', text: '위 자료의 여행 일정을 읽어 줘.' });
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const res = await client.messages.parse({
    model: MODEL, max_tokens: 16000, output_config: { effort: 'low', format: zodOutputFormat(TripScan) },
    system: [{ type: 'text', text: TRIP_SCAN_BASE, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content }],
  });
  if (res.stop_reason === 'refusal' || !res.parsed_output) return json(req, { error: 'AI 도우미가 이 자료를 읽지 못했어요' }, 502);
  const p = res.parsed_output, d = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : '', t = (x) => /^\d{1,2}:\d{2}$/.test(x) ? x.padStart(5, '0') : '';
  return json(req, {
    title: p.title.slice(0, 30), city: p.city.slice(0, 30), country: p.country.slice(0, 30), start: d(p.start), end: d(p.end), note: p.note.slice(0, 200),
    items: p.items.slice(0, 120).map((x) => ({ day: Math.max(0, Math.min(60, x.day | 0)), date: d(x.date), time: t(x.time), name: x.name.slice(0, 40), kind: x.kind,
      memo: x.memo.slice(0, 200), code: x.code.slice(0, 10), from: x.from.slice(0, 20), to: x.to.slice(0, 20),
      end_date: d(x.end_date), end_time: t(x.end_time), sure: x.sure })),
  });
}

// 🎒 여행한편 준비물 추천 (/trip/pack) — 2026-12-15
// 여행 이름 · 도시 · 날짜 · 일정 이름(종류)만 받아 챙길 것 10~15개를 추천해요. 사진 · 메모 · 개인정보는 받지 않아요
const TRIP_PACK_LIMIT = { one: 5, all: 1000 };
const TripPack = z.object({
  items: z.array(z.object({ text: z.string(), why: z.string(), group: z.enum(['서류', '옷', '물건', '할 일']) })),
});
const TRIP_PACK_BASE = `너는 여행 앱 '여행한편'의 AI 도우미야. 여행 요약을 보고 '가기 전에 챙길 것'을 추천해.
- 10~15개. text = 체크 목록에 들어갈 짧은 말(12자 안팎, 예: '방한 장갑', '렌터카 면허증', '우도 배 시간 확인'), why = 왜 필요한지 한 줄(25자 안팎, 이 여행의 날짜 · 장소 · 일정에서 근거를 들어).
- 그 계절 · 그 지역 날씨, 일정 종류(렌터카 · 등산 · 배 · 해외 항공편 · 아이 동반 등)에 맞춘 것 위주로. 누구나 아는 것(속옷 · 칫솔)은 한두 개만.
- 해외면 여권 · 환전 · 유심/eSIM · 콘센트 모양, 국내 항공이면 신분증. 렌터카면 운전면허증(해외면 국제운전면허증).
- 이미 챙길 것 목록에 있는 것은 빼. 최신 규정 · 가격 · 날씨 수치를 지어내지 마.
- group: 서류 · 옷 · 물건 · 할 일(예약 확인 · 환전처럼 미리 할 일) 중 하나.`;
async function tripPack(req, env, body) {
  const who = clean(body.who, 40);
  if (!/^[a-z0-9]{16,40}$/.test(who)) return json(req, { error: 'bad' }, 400);
  const t = body.trip && typeof body.trip === 'object' ? body.trip : {};
  const q = env.QUOTA.get(env.QUOTA.idFromName('q'));
  const all = await q.fetch(`https://q/use?who=all&k=trippack&max=${TRIP_PACK_LIMIT.all}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘은 AI 도우미가 쉬어요. 내일 다시 해 주세요' }, 429);
  const one = await q.fetch(`https://q/use?who=${who}&k=trippack&max=${TRIP_PACK_LIMIT.one}`).then((r) => r.json());
  if (!one.ok) return json(req, { error: '오늘 준비물 추천을 다 썼어요. 내일 다시 해 주세요' }, 429);
  const spots = (Array.isArray(t.spots) ? t.spots : []).slice(0, 60).map((x) => `- ${clean(x, 50)}`).join('\n');
  const have = (Array.isArray(body.have) ? body.have : []).slice(0, 40).map((x) => clean(x, 30)).join(', ');
  const text = `오늘: ${clean(body.today, 10)}\n여행: ${clean(t.title, 30)} (${clean(t.city, 30)} ${clean(t.country, 30)}) ${clean(t.start, 10)}~${clean(t.end, 10)}\n일정:\n${spots || '(아직 없음)'}\n이미 챙길 것 목록: ${have || '(없음)'}`;
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const res = await client.messages.parse({
    model: MODEL, max_tokens: 4000, output_config: { effort: 'low', format: zodOutputFormat(TripPack) },
    system: [{ type: 'text', text: TRIP_PACK_BASE, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: text }],
  });
  if (res.stop_reason === 'refusal' || !res.parsed_output) return json(req, { error: 'AI 도우미가 답하지 못했어요' }, 502);
  return json(req, { items: res.parsed_output.items.slice(0, 20).map((x) => ({ text: x.text.slice(0, 30), why: x.why.slice(0, 60), group: x.group })) });
}

// ✈️ 여행한편 홈 AI 대화창 (/trip/chat)
const TRIP_CHAT_LIMIT = { brief: 1, chat: 10, all: 2000 };
const TRIP_CHAT_BASE = `너는 여행 계획 · 기록 앱 '여행한편'의 AI 도우미야. 홈 화면 작은 대화창에서 사용자와 이야기해.
사용자의 여행 요약(여행 이름 · 날짜 · 장소 이름 · 종류 · 며칠째 · 시각 · 상태)만 받아. 사진 · 메모는 받지 않아.
- 한국어, 다정하고 짧게. 존댓말(~요). 이모지 · 마크다운(굵게 · 목록 기호 · 제목)은 쓰지 마.
- 요약에 있는 사실만 근거로 말하고, 없는 예약 · 가격 · 영업시간 · 날씨를 지어내지 마. 모르면 모른다고 하고 앱에 넣어 두면 볼 수 있다고 말해.
- 일반적인 여행 상식(환전 · eSIM · 짐 싸기 · 그 도시의 잘 알려진 볼거리)은 짧게 알려 줘도 돼. 최신 정보가 필요한 것은 확인해 보라고 덧붙여.
- 개인정보(여권 번호 · 카드 번호 · 주소 · 전화번호)를 묻거나 받아 적지 마.
- 상태 뜻: 알아본 곳 → 가고 싶은 곳 → 후보 → 확정, 다녀옴. '빈 시간'은 그날 확정 · 후보 일정이 없는 아침(~11시) · 점심(11~15시) · 저녁(17시~) 칸이야.`;
const tripCtxText = (c) => {
  c = c && typeof c === 'object' ? c : {};
  const L = [`오늘: ${clean(c.today, 10)}`];
  const cur = c.current && typeof c.current === 'object' ? c.current : null;
  if (cur) {
    L.push(`[${cur.state === 'during' ? '지금 여행 중' : '다가오는 여행'}] ${clean(cur.title, 30)} (${clean(cur.city, 30)} ${clean(cur.country, 30)}) ${clean(cur.start, 10)}~${clean(cur.end, 10)} · ${clean(cur.nights, 10)} · ${clean(cur.dday, 12)}`);
    for (const s of (Array.isArray(cur.spots) ? cur.spots : []).slice(0, 80))
      L.push(`- ${+s.day > 0 ? `${+s.day}일째 ` : '날짜 미정 '}${clean(s.time, 5)} ${clean(s.name, 40)} (${clean(s.kind, 6)} · ${clean(s.status, 8)})`);
    if (Array.isArray(cur.empty) && cur.empty.length) L.push(`빈 시간: ${cur.empty.slice(0, 20).map((x) => clean(x, 20)).join(', ')}`);
  } else L.push('[다가오는 여행 없음]');
  const past = (Array.isArray(c.past) ? c.past : []).slice(0, 15);
  if (past.length) {
    L.push(`[다녀온 여행 ${Math.max(+c.pastCount || 0, past.length)}번, 최근 것부터]`);
    for (const t of past) L.push(`- ${clean(t.title, 30)} ${clean(t.start, 10)}~${clean(t.end, 10)} · ${clean(t.nights, 10)} · 장소 ${+t.spots || 0}곳${Array.isArray(t.names) && t.names.length ? ` (${t.names.slice(0, 8).map((n) => clean(n, 30)).join(', ')})` : ''}`);
  }
  return L.join('\n').slice(0, 9000);
};
async function tripChat(req, env, body) {
  const who = clean(body.who, 40), task = body.task === 'brief' ? 'brief' : 'chat';
  if (!/^[a-z0-9]{16,40}$/.test(who)) return json(req, { error: 'bad' }, 400);
  const q = clean(body.q, 300);
  if (task === 'chat' && !q) return json(req, { error: 'bad' }, 400);
  const quota = env.QUOTA.get(env.QUOTA.idFromName('q'));
  const all = await quota.fetch(`https://q/use?who=all&k=tripchat&max=${TRIP_CHAT_LIMIT.all}`).then((r) => r.json());
  if (!all.ok) return json(req, { error: '오늘은 AI 도우미가 쉬어요. 내일 다시 물어봐 주세요' }, 429);
  const one = await quota.fetch(`https://q/use?who=${who}&k=trip${task}&max=${TRIP_CHAT_LIMIT[task]}`).then((r) => r.json());
  if (!one.ok) return json(req, { error: task === 'brief' ? '오늘 첫 인사는 이미 했어요' : '오늘은 10번 다 물어봤어요. 내일 또 이야기해요' }, 429);
  const ctx = tripCtxText(body.ctx);
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  let messages;
  if (task === 'brief') {
    messages = [{ role: 'user', content: `${ctx}\n\n홈 대화창 첫 줄을 한 문장(35자 안팎)으로 써 줘. 다가오는 여행이 있으면 남은 날과 지금 챙기면 좋을 것 하나(빈 시간 · 숙소 · 항공편 · 확정 안 된 곳)를 짚어. 예) '후쿠오카까지 29일! 둘째 날 저녁이 비어 있어요'. 여행 중이면 오늘 남은 일정 한 가지. 다가오는 여행이 없으면 다녀온 여행 하나를 짧게 떠올려 줘. 따옴표 없이 문장만.` }];
  } else {
    const hist = (Array.isArray(body.history) ? body.history : []).slice(-6).flatMap((h) => [{ role: 'user', content: clean(h.q, 300) || '…' }, { role: 'assistant', content: clean(h.a, 700) || '…' }]);
    messages = [
      { role: 'user', content: `[내 여행 요약]\n${ctx}` }, { role: 'assistant', content: '네, 이 요약을 보고 짧게 도와드릴게요.' },
      ...hist, { role: 'user', content: `${q}\n(3~4문장 안으로 답해 줘)` },
    ];
  }
  const res = await client.beta.messages.create({
    model: MODEL, max_tokens: 2000, output_config: { effort: 'low' }, ...FALLBACK,
    system: [{ type: 'text', text: TRIP_CHAT_BASE, cache_control: { type: 'ephemeral' } }], messages,
  });
  if (res.stop_reason === 'refusal') return json(req, { error: '그 이야기는 도와드리기 어려워요. 여행 이야기로 다시 물어봐 주세요' }, 502);
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim().replace(/\*\*/g, '');
  if (!text) return json(req, { error: 'AI 도우미가 답을 쓰지 못했어요. 잠시 뒤 다시 해 주세요' }, 502);
  return json(req, task === 'brief' ? { line: text.split('\n')[0].replace(/^["'“‘]|["'”’]$/g, '').slice(0, 80) } : { reply: text.slice(0, 700), left: Math.max(0, TRIP_CHAT_LIMIT.chat - one.n) });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors(req), 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' } });
    if (req.method === 'GET' && url.pathname === '/miribom/intro') {
      try { return await miribomAI(req, env, url, ctx, { json, client: new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }), MODEL }); }
      catch (e) { console.log('miribom', e.status || '', e.message); return json(req, { error: '잠시 뒤에 다시 해 주세요' }, 502); }
    }
    if (req.method !== 'POST') return json(req, { ok: true, service: 'moontr-datalab-ai' });
    const body = await req.json().catch(() => ({}));
    // ── 학생 로그인 · 저장 우회로 (2026-11-17): 학교망이 firestore.googleapis.com 을 막을 때 이 서버가 대신 전해 줘요
    //    로그인 없는 요청 그대로 전하므로 보안 규칙이 똑같이 적용돼요. 학번 문서 · 계정 문서만, 읽기 · 칸 고치기 · 새로 만들기만
    if (url.pathname === '/fs') return fsProxy(req, body);
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    try {
      if (url.pathname === '/trip') return await tripPlan(req, env, body);
      if (url.pathname.startsWith('/math/')) return await mathAI(req, env, body, url.pathname, { json, MODEL, FALLBACK, verify: (t) => verifyFirebase(t, true) });
      if (url.pathname.startsWith('/first/')) return await firstAI(req, env, body, url.pathname, { json, MODEL, FALLBACK, verify: (t) => verifyFirebase(t, true) });
      if (url.pathname === '/trip/chat') return await tripChat(req, env, body);
      if (url.pathname === '/trip/cover') return await tripCover(req, env, body);
      if (url.pathname === '/trip/scan') return await tripScan(req, env, body);
      if (url.pathname === '/trip/pack') return await tripPack(req, env, body);
      // ── 학생 ──
      if (url.pathname === '/review' || url.pathname === '/partner') {
        const kind = url.pathname.slice(1), who = clean(body.who, 40);
        if (!/^[a-z0-9]{8,40}$/.test(who) || !body.topic) return json(req, { error: 'bad' }, 400);
        const q = env.QUOTA.get(env.QUOTA.idFromName('q'));
        const ok = await q.fetch(`https://q/use?who=${who}&k=${kind}&max=${LIMIT[kind]}`).then((r) => r.json());
        if (!ok.ok) return json(req, { error: '오늘 쓸 수 있는 횟수를 다 썼어요. 내일 다시 써 주세요' }, 429);
        const system = [{ type: 'text', text: BASE, cache_control: { type: 'ephemeral' } }];
        if (kind === 'review') {
          const text = clean(body.text, 1500);
          const res = await client.messages.parse({
            model: MODEL, max_tokens: 4000, output_config: { effort: 'low', format: zodOutputFormat(Review) }, system,
            messages: [{ role: 'user', content: `${topicText(body.topic, body.mine)}\n\n[학생의 반박]\n${text}\n\n검토 기준으로 점수를 매기고, good 에는 잘한 점 한 문장(없으면 빈 글), next 에는 가장 낮은 기준을 높이도록 돕는 질문 한두 문장을 써. 완성된 답을 대신 써 주지 마.` }],
          });
          if (res.stop_reason === 'refusal' || !res.parsed_output) return json(req, { error: 'AI가 이 글을 검토하지 못했어요' }, 502);
          const p = res.parsed_output;
          return json(req, { scores: { data: p.data, other: p.other, concept: p.concept }, good: p.good.slice(0, 300), next: p.next.slice(0, 400) });
        }
        const hist = (Array.isArray(body.history) ? body.history : []).slice(-4).flatMap((h) => [{ role: 'user', content: clean(h.q, 300) || '…' }, { role: 'assistant', content: clean(h.a, 600) || '…' }]);
        const notes = body.notes || {};
        const res = await client.beta.messages.create({
          model: MODEL, max_tokens: 3000, output_config: { effort: 'low' }, system, ...FALLBACK,
          messages: [{ role: 'user', content: `${topicText(body.topic, body.mine)}\n[학생이 지금까지 쓴 것] 예상: ${clean(notes.guess, 300)} / 찾은 것: ${clean(notes.find, 400)} / 반박: ${clean(notes.rebut, 600)}\n지금부터 너는 '탐구 파트너'야. 학생 질문에 정답을 말하지 말고, 2~3문장으로 생각의 단서를 주고 마지막에 질문 하나를 돌려줘.` }, { role: 'assistant', content: '네, 답 대신 생각할 단서와 질문으로 도울게요.' }, ...hist, { role: 'user', content: clean(body.q, 300) }],
        });
        if (res.stop_reason === 'refusal') return json(req, { error: 'AI가 이 질문에 답하지 못했어요' }, 502);
        const reply = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
        return json(req, { reply: reply.slice(0, 800) });
      }
      // ── 🤝 또래상담부 DRS (관리자만, 2026-12-17): 활동 보고서 · 세특 · 공통 문구. 화면(drs/index.html aiCall)이 부탁 글과 답 모양(schema)을 보내요
      if (url.pathname === '/drs') {
        const who = await verifyFirebase(String(req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
        if (!who || !ADMIN_EMAILS.includes(who.email)) return json(req, { error: '관리자 로그인이 풀렸어요. 새로고침해서 다시 로그인해 주세요' }, 401);
        const ask = clean(body.user, 60000), schema = body.schema;
        if (!ask || !schema || typeof schema !== 'object' || JSON.stringify(schema).length > 5000) return json(req, { error: '보낸 내용이 비었거나 모양이 맞지 않아요' }, 400);
        const res = await client.beta.messages.create({
          model: MODEL, max_tokens: 16000, output_config: { effort: 'high', format: { type: 'json_schema', schema } }, ...FALLBACK,
          system: clean(body.system, 3000), messages: [{ role: 'user', content: ask }],
        });
        if (res.stop_reason === 'refusal') return json(req, { error: 'AI 가 이 요청을 거절했어요. 기록 내용을 확인해 주세요' }, 422);
        if (res.stop_reason === 'max_tokens') return json(req, { error: '글이 너무 길어 중간에 끊겼어요. 다시 만들어 보세요' }, 422);
        return json(req, { text: res.content.filter((b) => b.type === 'text').map((b) => b.text).join('') });
      }
      // ── 선생님: 일괄 출력용 학생 한 명 (잘한 점 · 격려 · 예상 세특) ──
      if (url.pathname === '/report') {
        const who = await verifyFirebase(String(req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
        if (!who || !ADMIN_EMAILS.includes(who.email)) return json(req, { error: 'unauthorized' }, 401);
        const res = await client.messages.parse({
          model: MODEL, max_tokens: 8000, output_config: { effort: 'medium', format: zodOutputFormat(Report) },
          system: [{ type: 'text', text: BASE, cache_control: { type: 'ephemeral' } }],
          messages: [{ role: 'user', content: `아래는 한 학생이 '데이터 실험실'(AI활용탐구) · '알고리즘 실험실'에서 실제로 남긴 탐구 기록이야. 선생님이 반 전체 보고서를 출력해 학생에게 나눠 주려고 해. 이 기록만 근거로 세 가지를 써 줘.
- praise: 학생에게 하는 칭찬 5~7문장. 존댓말(~했어요). 기록에 있는 구체적인 장면(직접 계산한 숫자, AI 결론을 반박한 근거, 사상가 연결, 해결안, 실행물, 고른 규칙 등)을 두세 가지 이상 짚어서, 그것이 왜 좋은 탐구인지까지 말해. 학생이 쓴 표현을 짧게 따옴표로 인용해도 좋아. 꾸밈말(대단해요, 훌륭해요 같은 말만 있는 칭찬) 대신 무엇을 잘했는지를 말해.
- reflect: 학생이 '탐구를 마치며'(처음 판단과 지금 판단 비교) · 'AI 활용 성찰'을 썼거나 갤러리에 공유했으면, 그 성찰에 대한 선생님의 코멘트 4~6문장. 처음 판단에서 무엇이 바뀌었거나 지켜졌는지, 그 까닭이 데이터 · 사상가와 어떻게 이어지는지, AI를 확인하며 얻은 태도를 구체적으로 짚고 의미를 말해 줘. 공유했다면 친구들과 나눈 것도 짚어 줘. 두 칸 모두 비어 있고 공유도 안 했으면 빈 문자열("").
- cheer: 다음 탐구를 위한 격려 3~4문장. 아직 못 한 단계나 더 키울 점 한두 가지를 어떻게 하면 되는지까지 부드럽게, 할 수 있다는 응원과 함께. 꾸짖는 말투 금지.
- praise · reflect · cheer 는 '잘한 점:' '다음에는' 같은 머리말 없이 바로 내용으로 시작해 (화면에 머리말이 따로 붙어요). 학생 이름 · 학번은 쓰지 마.
- seteuk: 학교생활기록부 '세부능력 및 특기사항' 초안 (학생에게도 'AI 세특 초안'으로 보여 줘요). 나이스 한도 1,500바이트보다 여유 있게 1,200~1,350바이트(한글은 한 글자 3바이트 · 띄어쓰기 1바이트, 대략 공백 포함 410~450자), 1,400바이트는 절대 넘기지 마. 한 문단, '~함.' '~임.' 명사형 끝맺음, 주어 생략, 이름 · 학번 없이. 기록에 있는 활동만(없는 활동 · 수상 · 대회 · 사교육 · 부모 직업 금지), 뛰어난 · 탁월한 같은 꾸밈말 금지. 기록이 적으면 있는 만큼만 짧게 써.
[탐구 기록]
${JSON.stringify(body.evidence || []).slice(0, 12000)}` }],
        });
        if (res.stop_reason === 'refusal' || !res.parsed_output) return json(req, { error: 'AI가 이 학생 글을 쓰지 못했어요' }, 502);
        const p = res.parsed_output;
        return json(req, { praise: p.praise.slice(0, 1400), reflect: p.reflect.slice(0, 1000), cheer: p.cheer.slice(0, 800), seteuk: p.seteuk.slice(0, 900) });
      }
      // ── ✍️ 블로그 글쓰기 (관리자만): op 'write' = 재료로 새 글 · 'revise' = 지금 글을 부탁대로 고치기 ──
      if (url.pathname === '/blog') {
        const who = await verifyFirebase(String(req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
        if (!who || !ADMIN_EMAILS.includes(who.email)) return json(req, { error: 'unauthorized' }, 401);
        const f = body.fields || {}, F = (k, n = 1500) => clean(f[k], n);
        const tone = body.tone === 'plain' ? "담백한 반말 일기체('~했다', '~이다')" : "다정한 존댓말('~했어요', '~이에요')";
        const len = { short: '본문 공백 포함 700~1,000자', mid: '본문 공백 포함 1,300~1,800자', long: '본문 공백 포함 2,300~3,000자' }[body.length] || '본문 공백 포함 1,300~1,800자';
        const photos = (Array.isArray(body.photos) ? body.photos : []).slice(0, 8).filter((p) => /^image\/(jpeg|png|webp)$/.test(p.type) && typeof p.data === 'string' && p.data.length < 2_000_000);
        const content = [];
        photos.forEach((p, i) => { content.push({ type: 'text', text: `[사진 ${i + 1}]${clean(p.note, 200) ? ' 선생님 설명: ' + clean(p.note, 200) : ''}` }); content.push({ type: 'image', source: { type: 'base64', media_type: p.type, data: p.data } }); });
        const out = `답 형식: titles 에 제목 후보 3개(선생님 제목처럼 길게), blocks 에 본문 블록을 위에서 아래 순서대로, tags 에 해시태그 8~12개(# 없이 낱말만, 붙여 쓰기 예: 교사앱), insta 에 인스타 캡션(5~8줄, 해시태그 없이), threads 에 스레드 글(300자 안, 첫 줄이 눈에 띄게), checks 에 올리기 전에 선생님이 확인할 것(사진 속 학생 얼굴 · 이름표, [ ]로 비운 곳, 확인이 필요한 사실) 1~5개.`;
        let ask;
        if (body.op === 'revise') {
          const d = body.draft || {};
          ask = `아래는 지금 블로그 글이야. 선생님 부탁대로만 고치고, 부탁하지 않은 부분은 그대로 둬. 고친 결과 전체를 같은 형식으로 돌려줘.
[선생님 부탁] ${clean(body.ask, 500)}
[지금 글]
${JSON.stringify({ titles: d.titles, blocks: (Array.isArray(d.blocks) ? d.blocks : []).slice(0, 80), tags: d.tags, insta: clean(d.insta, 1500), threads: clean(d.threads, 800) }).slice(0, 16000)}
${out}`;
        } else if (body.kind === 'devlog' || body.kind === 'promo') {
          const commits = (Array.isArray(body.commits) ? body.commits : []).slice(0, 80).map((c) => '- ' + clean(c, 400)).join('\n');
          // (2026-12-11) 앱 노트 = blog/notes/앱.md (구조 · 알고리즘 · 고민한 결정 · 일정 · 숫자). 있으면 글의 뼈대로 써요
          const notes = clean(body.notes, 20000);
          ask = (body.kind === 'promo'
            ? `'앱 소개(홍보)' 블로그 글을 써 줘. 문체: ${tone}. 길이: ${len}.
선생님 예전 앱 소개 글 짜임: 제목("○○ 추천! … '앱(영문)' … 무료 기능") → 스티커 → 인사 · 소개 2~4줄 → summary 요약 상자 → 사진 → 부제목 "○○은 어떤 앱인가요?" → "이 앱을 만든 이유" → "시작하는 방법"(① ② ③) → "주요 기능"(■ 항목과 '- ' 줄) → "이 앱의 특징"(① ② ③ ④, 개인정보 이야기가 재료에 있으면 넣기) → 출시 소식이 있으면 표 → "지금 바로 써 보세요 → 주소" → link → 스티커.`
            : notes ? `'개발 일기(출시 · 제작 기록)' 블로그 글을 써 줘. 문체: ${tone}. 길이: 본문 공백 포함 2,800~3,800자.
(2026-12-11) 아래 [선생님이 직접 다듬어 올린 글] 견본과 같은 짜임 · 줄 길이 · 말투로 써. 선생님은 AI 초안에서 '왜 또 만들었을까 · 원칙 ① ② ③', '솔직한 고민', '앞으로' 칸을 지우고, 기능마다 말 거는 부제목 + 사진 + 짧은 문단으로 다시 썼어.
짜임:
① sticker → text "안녕하세요, 문선생입니다 :)" / 빈 줄 / "오늘은 제가 바이브코딩으로 만든 / ○○ 앱 '이름' 이야기를 / 개발 일기로 정리해 보았습니다!" / 빈 줄 / 앱이 무엇을 하는지 3줄 / 빈 줄 / "교사로서 '…' 싶던 걸 / (기간) 동안 (n)번 고쳐 가며 만들었어요. / 그 과정을 끝까지 적어 볼게요 🙂" (기간 · 횟수는 앱 노트 · 커밋에 있을 때만)
② sticker → summary 요약 상자 → link(앱스토어 주소, 없으면 웹)
③ quote "○○은 어떤 앱인가요?" → photo → text 3문단(하루에 무엇을 하는지 · 기분에 따라 무엇을 하는지 · 모드 · 기기 이어짐)
④ 기능 칸 5~6개: 각 칸 = quote → photo → text. quote 는 번호 없이 쓰는 사람에게 말 거는 한 줄(예: "내 하루를 날씨로 표현해봐요", "간단하게 몸을 움직이며, 마음근력 기르기", "테스트 20가지+, 내 마음과 성격 분석하기", "숨은 마음 도감 100칸", "앱을 안 열어도 되게, 위젯 기능 활용하기").
   text 는 2~3문단, 문단마다 2~5줄: 무엇을 하는지(쓰는 사람이 보는 화면) → 어떻게 작동하는지(앱 노트의 알고리즘을 쉬운 말 · 숫자 그대로, 예: "최근 7일 마음 날씨의 평균을 보고") → 처음엔 ○○였는데 바꾼 이야기나 선생님이 바란 것 · 느낀 것 한두 줄로 끝("~되길 바랐어요", "~이해되기 시작했어요!"). '무엇 · 어떻게 · 왜' 같은 이름표는 붙이지 마.
   안전 · 개인정보 · 저작권처럼 조심한 부분은 그 기능 칸 안에서 한두 줄로 살려(예: "위젯에는 내가 쓴 글을 보여 주지 않아요. 홈 화면은 누구나 볼 수 있으니까요!").
⑤ quote "시간 순으로 정리한 개발 일정" → table: 첫 줄 '<개발 일정>', 다음 줄부터 'M/D 한 일'(예: '11/25 앱스토어 출시! 웹에서도 같은 기록 쓰기 시작'), 7~11줄, 마지막 줄은 오늘 상태에 '(오늘)'.
⑥ quote "숫자로 본 개발 일지" → text: 큰 숫자 한 줄 + '· 설명' 한 줄, 그리고 빈 줄. 숫자 3~4개, 앱 노트의 숫자만.
⑦ quote "만들면서 기억에 남는 일들" → photo → text: '1. 짧은 제목' 줄 + 2~4줄, 4~5개, 빈 줄로 나눠. 그중 하나에 '저의 꿀팁!' 줄과 바이브코딩 요령(앱 노트에 있을 때).
⑧ sticker → photo → text: 선생님이 이 앱을 만든 마음(교사로서 느낀 것, 앱 노트 · 재료에 있는 것만) 4~6줄 → 앱 한 줄 구호("오늘 내 마음, 한 편으로 남겨 보세요!" 같은)
⑨ text "아이폰은 앱스토어에서" + 주소 → link → text "안드로이드는 구글 플레이에서" + 상태 → (플레이 주소 있으면 link) → text "웹에서도 바로 써 볼 수 있어요" + 웹 주소 → link → text "써 보시고 불편한 점이나 바라는 점을 / 댓글로 남겨 주시면 꼭 살펴볼게요." / 빈 줄 / "긴 글 읽어주셔서 감사합니당 / 오늘도 힘내세요! 😃"
- 한 줄은 15~25자. 이모지는 첫머리 🙂 와 끝 😃 두 개만.
- tags 10~12개: 앱 이름 · 앱 종류(○○앱) · 교사앱 · 바이브코딩 · 교사바이브코딩 · 아이폰앱출시(출시했을 때) · 기능 이름 2~3개 · 앱개발일기 · 문선생.
- 개발 용어(키체인, Firestore, 커밋, 빌드 같은 말)는 쓰지 말고 쓰는 사람이 느끼는 말로 바꿔.
- 앱 노트와 재료에 없는 사실은 쓰지 마.`
            : `'개발 일기(출시 · 제작 기록)' 블로그 글을 써 줘. 문체: ${tone}. 길이: ${len}.
선생님 예전 개발 기록 글 짜임: 제목("○○ 첫 앱 출시 기록 : 부제" 또는 "내가 만든 ○○ 제작 후기") → 스티커 → 인사 · 무엇을 만들었는지 2~4줄 → 주소 또는 link → 부제목 "○○는 어떤 앱인가요?" → "시간 순으로 정리한 개발 일정"(table: '날짜  한 일' 줄들, 커밋 기록에서 날짜별로 묶기) → "숫자로 본 개발 일지"(재료에 숫자가 있을 때만: 큰 숫자 한 줄 + '· 설명' 한 줄씩) → "만들면서 기억에 남는 일들"(1. 2. 3.) → "앞으로 이렇게 하고 싶어요"('· ' 줄) → 댓글 부탁 · 인사 → 스티커.`) + `
커밋 기록은 개발 용어 그대로 옮기지 말고, 쓰는 사람이 느낄 변화로 쉽게 풀어 써. 앱 주소는 본문에 한 번 그대로 넣어.
앱스토어 · 구글 플레이 주소가 있으면: summary 요약 상자의 '앱:' 줄에 어디서 받을 수 있는지 쓰고, 글 끝 권유 부분에 text 블록 '아이폰은 앱스토어에서' 다음 link 블록(앱스토어 주소), text 블록 '안드로이드는 구글 플레이에서' 다음 link 블록(구글 플레이 주소)을 넣어. 웹 주소 link 도 따로 하나. 주소가 비어 있는 스토어는 출시 상태대로 '준비 중'이라고만 쓰고 주소를 지어내지 마.
[앱 이름] ${F('app', 100)}
[앱 주소(웹)] ${F('url', 300)}
[앱스토어 주소(아이폰)] ${F('ios', 300) || '(없음)'}
[구글 플레이 주소(안드로이드)] ${F('play', 300) || '(없음)'}
[출시 상태] ${F('status', 200) || '(없음)'}
[이 앱은] ${F('about', 800)}
[오늘 만든 것 · 고친 것] ${F('did')}
[어려웠던 점] ${F('hard')}
[쓰는 사람 반응] ${F('react')}
[다음 계획] ${F('next', 800)}
[더 하고 싶은 말] ${F('extra')}
[최근 커밋 기록]
${commits || '(없음)'}
${notes ? `[앱 노트 — 이 앱의 구조 · 알고리즘 · 고민한 결정 · 일정 · 숫자. 글의 뼈대로 쓰고, 오늘 재료(위 칸)는 가장 최근 이야기로 녹여 넣어]\n${notes}` : ''}
${clean(body.sample, 8000) ? `[선생님이 직접 다듬어 올린 글 — 견본. ${notes ? '짜임 · 블록 차례 · ' : ''}줄 길이 · 말투 · 요약 상자 모양을 그대로 따라 하고, 내용(그 앱의 사실 · 숫자 · 날짜)은 하나도 가져오지 마. 【 】 = 블록, 빈 줄 = 문단 사이]\n${clean(body.sample, 8000)}` : ''}
${photos.length ? `사진(스크린샷) ${photos.length}장이 위에 있어. 본문에 [사진 n] 자리를 알맞게 넣어.` : '사진은 없어.'}
${out}`;
        } else {
          ask = `'연수 다녀온 후기' 블로그 글을 써 줘. 문체: ${tone}. 길이: ${len}.
선생님 블로그 형식 그대로: 제목("○○ 연수 후기 : 부제" 처럼) → 스티커 → "안녕하세요, 문선생입니다 :)" 인사와 어떤 연수였는지 2~4줄(언제 · 어디 · 무엇) → 사진 → 부제목 "어떤 연수였나요?" → "인상 깊었던 장면" → "이런 걸 배웠어요"(① ② ③) → "제 수업에 이렇게 적용해 볼게요"(■ 또는 '· ') → 사진이 많으면 "연수 사진 공유" → 함께 들으면 좋을 선생님들께 한마디 · 인사 → 스티커. 재료에 없는 부제목은 빼.
[연수 이름] ${F('name', 200)}
[날짜] ${F('date', 100)}
[장소 · 주관] ${F('place', 200)}
[인상 깊었던 것] ${F('moment')}
[배운 점] ${F('learn')}
[내 수업에 적용해 볼 점] ${F('apply')}
[연수 자료에서 옮긴 내용] ${F('material', 6000)}
[더 하고 싶은 말] ${F('extra')}
${clean(body.sample, 3000) ? `[선생님이 예전에 쓴 글 — 말투만 참고하고 내용은 가져오지 마]\n${clean(body.sample, 3000)}` : ''}
${photos.length ? `사진 ${photos.length}장이 위에 있어. 사진 속 장면을 보고 본문에 [사진 n] 자리를 알맞게 넣어. 사진에 학생 얼굴이나 이름이 보이면 checks 에 적어.` : '사진은 없어.'}
${out}`;
        }
        content.push({ type: 'text', text: ask });
        const res = await client.messages.parse({
          model: MODEL, max_tokens: 12000, output_config: { effort: 'medium', format: zodOutputFormat(BlogPost) },
          system: [{ type: 'text', text: BLOG_BASE, cache_control: { type: 'ephemeral' } }],
          messages: [{ role: 'user', content }],
        });
        if (res.stop_reason === 'refusal' || !res.parsed_output) return json(req, { error: 'AI가 글을 쓰지 못했어요' }, 502);
        const p = res.parsed_output;
        return json(req, { titles: p.titles.slice(0, 5).map((t) => t.slice(0, 120)), blocks: p.blocks.slice(0, 80).map((b) => ({ t: b.t, v: String(b.v || '').slice(0, 3000) })), tags: p.tags.slice(0, 15).map((t) => t.replace(/^#/, '').slice(0, 30)), insta: p.insta.slice(0, 2200), threads: p.threads.slice(0, 600), checks: p.checks.slice(0, 6).map((t) => t.slice(0, 200)) });
      }
      // ── 선생님 ──
      if (url.pathname === '/seteuk' || url.pathname === '/reflect') {
        const who = await verifyFirebase(String(req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
        if (!who || !ADMIN_EMAILS.includes(who.email)) return json(req, { error: 'unauthorized' }, 401);
        const ask = url.pathname === '/seteuk'
          ? `아래는 고등학교 통합사회 'AI활용탐구'(데이터 분석 · 8단계 문제해결학습)에서 한 학생이 남긴 탐구 기록이야. 이 기록만 근거로 학교생활기록부 '세부능력 및 특기사항' 문장을 써 줘.
- 나이스 한도 1,500바이트보다 여유 있게 1,200~1,350바이트(한글 한 글자 3바이트 · 띄어쓰기 1바이트, 대략 공백 포함 410~450자), 1,400바이트는 넘기지 않기, 한 문단, '~함.' '~임.'처럼 명사형으로 끝맺기, 주어 생략
- 탐구 주제, 정제 · 계산 · 시각화, AI의 결론을 데이터로 검증한 장면, 개념 연결, 해결안 · 실행물, 성찰 가운데 기록에 있는 것만 구체적으로
- 기록에 없는 활동 · 수상 · 대회 · 사교육 · 부모 직업은 쓰지 말고, 뛰어난 · 탁월한 같은 꾸밈말을 쓰지 마. 문장만 답해.
[탐구 기록]
${JSON.stringify(body.evidence || []).slice(0, 12000)}`
          : `아래는 한 교사가 고등학교 통합사회 'AI활용탐구' 수업(아이에답 '데이터 분석' 유형, 데이터 리터러시 향상을 위한 인공지능 융합 문제해결학습 수업 모형 8단계, 50분 개인 탐구)을 실천한 결과 통계와 학생 보고서 예시야. 아이에답 '수업 실천 성찰하기'에 낼 성찰문 초안을 써 줘.
- 900~1,200자, 교사 1인칭, 차분한 보고 문체
- 수업 의도(교정적 정의 · 자본주의 윤리 탐구, AI 활용 역량, 개별화와 생기부 연계) → 실제 운영 → 통계로 본 학생 반응(숫자 인용) → 잘된 점 → 어려웠던 점과 개선 방향 순서
- 통계와 예시에 없는 사실은 지어내지 말고, 교사가 채울 부분은 [ ] 괄호로 남겨 둬. 글만 답해.
[통계 · 예시]
${JSON.stringify(body).slice(0, 12000)}`;
        const res = await client.beta.messages.create({ model: MODEL, max_tokens: 8000, output_config: { effort: 'medium' }, ...FALLBACK, messages: [{ role: 'user', content: ask }] });
        if (res.stop_reason === 'refusal') return json(req, { error: 'AI가 초안을 쓰지 못했어요' }, 502);
        return json(req, { text: res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim() });
      }
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return json(req, { error: 'AI가 바빠요. 잠시 뒤에 다시 눌러 주세요' }, 429);
      if (e instanceof Anthropic.APIError) { console.log('Claude 오류', e.status, String(e.message).slice(0, 300)); return json(req, { error: 'AI 서버 오류' }, 502); }
      console.log('오류', String(e).slice(0, 300)); return json(req, { error: '서버 오류' }, 500);
    }
    return json(req, { error: 'not found' }, 404);
  },
};

// ───────── Firestore 우회로 (/fs) ─────────
// 웹 화면의 공개 API 키(datalab/topics.js 와 같음)로 Firestore REST 에 그대로 전해요
const FS_KEY = 'AIzaSyDEZIz_7wQcWQWO6v_1C5vhoYzAryqo59k';
const FS_DOCS = 'projects/sonagi-1cc00/databases/(default)/documents';
async function fsProxy(req, b) {
  const docOk = (p) => /^(datalab_members\/[0-9a-f]{64}|datalab_ids\/[0-9]{5})$/.test(String(p || ''));
  let target, init;
  if (b.op === 'get' && docOk(b.path)) { target = `${FS_DOCS}/${b.path}`; init = { method: 'GET' }; }
  else if (b.op === 'update' && docOk(b.path) && /^datalab_members\//.test(b.path) && Array.isArray(b.mask) && b.mask.length <= 40 && b.mask.every((k) => /^[A-Za-z0-9_.`]{1,80}$/.test(k))) {
    target = `${FS_DOCS}/${b.path}?${b.mask.map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&')}&currentDocument.exists=true`;
    init = { method: 'PATCH', body: JSON.stringify({ fields: b.fields || {} }) };
  } else if (b.op === 'create' && Array.isArray(b.writes) && b.writes.length <= 2 && b.writes.every((w) => docOk(w.path))) {
    target = `${FS_DOCS}:commit`;
    init = { method: 'POST', body: JSON.stringify({ writes: b.writes.map((w) => ({ update: { name: `${FS_DOCS}/${w.path}`, fields: w.fields || {} }, currentDocument: { exists: false } })) }) };
  } else return json(req, { error: { status: 'INVALID_ARGUMENT', message: 'bad request' } }, 400);
  const r = await fetch(`https://firestore.googleapis.com/v1/${target}${target.includes('?') ? '&' : '?'}key=${FS_KEY}`, { ...init, headers: { 'Content-Type': 'application/json' } });
  const text = await r.text();
  return new Response(text, { status: r.status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
}

// ───────── 하루 사용 횟수 (Durable Object 하나) ─────────
export class Quota extends DurableObject {
  async fetch(req) {
    // 미리봄 장소 소개 글 보관함 ('miribom' 이름의 저장소에만 있어요. 날짜 정리에 지워지지 않아요)
    if (new URL(req.url).pathname === '/note') {
      const p = new URL(req.url).searchParams, id = p.get('id'), op = p.get('op');
      if (op === 'get') return Response.json({ v: (await this.ctx.storage.get('note:' + id)) || null });
      if (op === 'put') { await this.ctx.storage.put('note:' + id, await req.json()); await this.ctx.storage.delete('lock:' + id); return Response.json({ ok: true }); }
      const t = (await this.ctx.storage.get('lock:' + id)) || 0; if (Date.now() - t < 120e3) return Response.json({ ok: false });
      await this.ctx.storage.put('lock:' + id, Date.now()); return Response.json({ ok: true });
    }
    const u = new URL(req.url), day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const key = `${day}:${u.searchParams.get('k')}:${u.searchParams.get('who')}`, n = (await this.ctx.storage.get(key)) || 0, max = +u.searchParams.get('max') || 30;
    if (u.searchParams.get('undo')) { if (n > 0) await this.ctx.storage.put(key, n - 1); return Response.json({ ok: true, n: Math.max(0, n - 1) }); }   // AI 가 실패하면 한 번 되돌려요 (먼저 플래너)
    if (n >= max) return Response.json({ ok: false, n });
    await this.ctx.storage.put(key, n + 1);
    if (Math.random() < 0.02) { const all = await this.ctx.storage.list(); for (const k of all.keys()) if (!k.startsWith(day)) await this.ctx.storage.delete(k); }   // 지난 날짜 정리
    return Response.json({ ok: true, n: n + 1 });
  }
}

// ───────── 관리자 구글 로그인 검사 ─────────
// 소나기 프로젝트(데이터 실험실 선생님 화면) + moontr.site 프로젝트(블로그 글쓰기 · 관리자 허브, 2026-11-22)
const FIREBASE_PROJECTS = ['sonagi-1cc00', 'moon-d528d'];
const ADMIN_EMAILS = ['bellachord@gmail.com', 'anstjsdud@sen.go.kr'];
let googleKeys = { at: 0, keys: [] };
async function firebaseKeys() {
  if (Date.now() - googleKeys.at < 3600e3 && googleKeys.keys.length) return googleKeys.keys;
  const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  googleKeys = { at: Date.now(), keys: (await r.json()).keys || [] };
  return googleKeys.keys;
}
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
// anyone = true: 관리자가 아닌 일반 로그인(먼저 플래너 학생, 메일 없는 카카오 · 애플 계정 포함)도 { uid, aud } 로 돌려줘요
async function verifyFirebase(token, anyone = false) {
  try {
    const [h, p, sgn] = token.split('.'); if (!sgn) return null;
    const head = JSON.parse(new TextDecoder().decode(b64u(h))), pay = JSON.parse(new TextDecoder().decode(b64u(p)));
    if (head.alg !== 'RS256') return null;
    const jwk = (await firebaseKeys()).find((k) => k.kid === head.kid); if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(sgn), new TextEncoder().encode(`${h}.${p}`));
    const now = Date.now() / 1000;
    if (!ok || !FIREBASE_PROJECTS.includes(pay.aud) || pay.iss !== `https://securetoken.google.com/${pay.aud}`) return null;
    if (!(pay.exp > now) || !(pay.iat <= now + 60) || !pay.sub) return null;
    if (anyone) return { uid: String(pay.sub), aud: pay.aud, email: String(pay.email || '').toLowerCase() };
    if (!pay.email || pay.email_verified !== true) return null;
    return { email: String(pay.email).toLowerCase() };
  } catch { return null; }
}
