/* 똑똑한판 웹판 — 바탕 조각 (아이폰 앱 Design.swift · Theme.swift · Records · Badges · Look · Sound · PlayClock 을 옮김)
   전역: P(색) · U(이 브라우저 저장) · S(소리) · K(화면 조각) · GAMES · Records · Badges · Look · HowTo · Clock · Dice(놀이 등록)
   놀이 파일은 Dice.register('omok', (ctx) => { ... }) 로 붙어요. ctx 는 app.js 의 GameScreen 이 줘요. */
'use strict';
/* 점검용: 주소에 ?debug 를 붙이면 오류를 화면 아래에 적어요 */
if (/[?&]debug/.test(location.search)) { const show = (m) => { const d = document.createElement('pre'); d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;margin:0;max-height:40%;overflow:auto;background:#300;color:#fff;font:11px monospace;padding:6px;white-space:pre-wrap'; d.textContent = m; (document.body || document.documentElement).append(d); }; window.addEventListener('error', (e) => show('오류: ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); window.addEventListener('unhandledrejection', (e) => show('오류(promise): ' + (e.reason && e.reason.stack || e.reason))); const ce = console.error; console.error = (...a) => { show('console.error: ' + a.map((x) => x && x.stack || x).join(' ')); ce(...a); }; }

/* ---------- 색: 진한 장난감 색 (b 면 · e 아래 두께 · l 윗빛) ---------- */
const P = {
  red: { b: '#EE4437', e: '#B72A20', l: '#FF8B7E' },
  yellow: { b: '#FFC21A', e: '#D9940B', l: '#FFE27A' },
  green: { b: '#34B356', e: '#1F8A3C', l: '#86DE97' },
  blue: { b: '#2B86E8', e: '#1A5FB4', l: '#84BDF7' },
  purple: { b: '#8A5CE6', e: '#6339B8', l: '#BFA2F5' },
  orange: { b: '#FF7A1A', e: '#D45700', l: '#FFB27A' },
  pink: { b: '#F0478E', e: '#B82566', l: '#FF9CC4' },
  teal: { b: '#12B3A6', e: '#0B8077', l: '#7CE0D7' },
  grass: { b: '#7CCB5B', e: '#4F9E36', l: '#B5E79A' },
  water: { b: '#3FA9E8', e: '#2479B8', l: '#9AD6F7' },
  chalk: { b: '#FFF1DA', e: '#DCC3A0', l: '#FFF9EE' },   // 따뜻한 크림 칸 (DuelKit.chalk)
  paper: '#FBF6EE', paper2: '#F1E8DA', line: 'rgba(43,38,34,.08)', ink: '#231E1A', ink2: 'rgba(35,30,26,.58)',
  beige: '#EFE4D6', beige2: '#F5DDD0',
};
P.all = [P.red, P.yellow, P.green, P.blue, P.purple, P.orange, P.pink, P.teal];
P.me = P.blue; P.rival = P.red;   // 나 파랑 · AI 똑봇 빨강
/** '#RRGGBB' + 투명도 → rgba() */
P.a = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/* ---------- 저장: 이 브라우저 localStorage (앱의 UserDefaults 자리) ---------- */
const U = (() => {
  const PRE = 'dice.';
  const mem = {};
  const raw = (k) => { try { return localStorage.getItem(PRE + k); } catch { return mem[k] ?? null; } };
  return {
    get(k, d = null) { const v = raw(k); if (v == null) return d; try { return JSON.parse(v); } catch { return d; } },
    set(k, v) { const s = JSON.stringify(v); try { localStorage.setItem(PRE + k, s); } catch { mem[k] = s; } },
    del(k) { try { localStorage.removeItem(PRE + k); } catch { delete mem[k]; } },
    has(k) { return raw(k) != null; },
    int(k) { const v = Number(this.get(k, 0)); return Number.isFinite(v) ? Math.trunc(v) : 0; },
    bool(k, d = false) { const v = this.get(k, null); return v == null ? d : !!v; },
    str(k, d = '') { const v = this.get(k, null); return v == null ? d : String(v); },
    add(k, n = 1) { const v = this.int(k) + n; this.set(k, v); return v; },
    keys() { const o = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PRE)) o.push(k.slice(PRE.length)); } } catch { o.push(...Object.keys(mem)); } return o; },
  };
})();
const Prefs = {
  get sfx() { return U.bool('sfxOn', true); }, get bgm() { return U.bool('bgmOn', true); }, get haptics() { return U.bool('hapticsOn', true); },
  get sfxVol() { return Number(U.get('sfxVol', 0.9)); }, get bgmVol() { return Number(U.get('bgmVol', 0.8)); },
};
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------- 놀이 20가지 (Games.swift 와 같은 차례 · 이름 · 한 줄) ---------- */
const GAMES = [
  ['apple10', '사과밭 10', '합이 10인 사과 따기'], ['chicks', '병아리 떼', '좋은 문 골라 무리 키우기'], ['mine', '꽃밭 찾기', '숨은 두더지 피해 꽃 심기'],
  ['omok', '오목', 'AI 똑봇과 다섯 줄 먼저 놓기'], ['merge', '몽글몽글', '같은 블록끼리 합쳐 키우기'], ['jamo', '낱말 맞히기', '초성 보고 두 글자 맞히기'],
  ['stepping', '징검다리', '톡톡 한 칸씩 건너기'], ['blocks', '블록 정원', '조각 놓고 줄 지우기'], ['boardgame', '주사위 한 바퀴', '주사위 돌려 섬 한 바퀴'],
  ['yut', '윷놀이', '윷 던져 말 둘 먼저 들이기'], ['memory', '짝 맞추기', '같은 카드 두 장 찾기'], ['macaron', '마카롱 탑', '같은 색끼리 쌓아 펑'],
  ['bingo', '빙고', '숫자 판에서 세 줄 먼저'], ['paint', '물감 담기', '병 속 색 정리하기'], ['jelly', '색깔 블록 탈출', '같은 색 문으로 밀기'],
  ['fence', '지켜줘 울타리', '선 그려 10초 버티기'], ['pin', '핀 뽑기', '순서대로 핀 뽑아 꿀 보내기'], ['screw', '나사 풀기', '같은 색 나사 모으기'],
  ['cart', '수레 빼기', '엉킨 수레 빼내기'], ['chess', '체스', '블록 말로 한 판'],
].map(([id, name, line]) => ({ id, name, line }));
GAMES.byId = (id) => GAMES.find((g) => g.id === id);
const GameStore = {
  get recent() { return U.get('recent', ['omok', 'merge', 'boardgame']); },
  set recent(v) { U.set('recent', v.slice(0, 3)); },
  get counts() { return U.get('playCounts', {}); },
  addCount(id) { const c = this.counts; c[id] = (c[id] || 0) + 1; U.set('playCounts', c); },
  get often() { const c = this.counts; return GAMES.map((g, i) => [g, i]).sort((a, b) => ((c[b[0].id] || 0) - (c[a[0].id] || 0)) || a[1] - b[1]).map((x) => x[0]); },
  played(id) {
    this.recent = [id, ...this.recent.filter((x) => x !== id)];
    const s = new Set(U.get('playedSet', [])); s.add(id); U.set('playedSet', [...s]);
  },
};
const IconTheme = {
  names: ['기본', '빨강 · 초록 · 금', '밤 전구', '선물 포장'],
  get current() { return U.int('iconTheme'); },
  icon(id, t = this.current) { return 'img/' + (t === 0 ? 'g_' : ['', 'gc_', 'gd_', 'ge_'][t]) + id + '.png'; },
};

/* ---------- 기록 (Records.swift): 놀이마다 내 최고 · 붙는 말 ---------- */
const Records = {
  spec: {
    omok: ['omokWins', '승'], bingo: ['bingoWins', '승'], chess: ['chessWins', '승'], mine: ['mineBest', '초', 'low'], boardgame: ['boardWins', '승'],
    yut: ['yutWins', '승'], merge: ['mergeBest', '점'], pin: ['pinCleared', '단계'], blocks: ['blocksBest', '점'], paint: ['paintBest', '단계'],
    screw: ['screwBest', '단계'], fence: ['fenceBest', '단계'], cart: ['cartStars', '별', 'stars'], jelly: ['jellyStars', '별', 'stars'],
    macaron: ['macaronBest', '단계'], apple10: ['apple10Best', '개'], chicks: ['chicksBest', '마리'], stepping: ['steppingBest', '칸'],
    memory: ['memoryBest', '번', 'low'], jamo: ['jamoWins', '개'],
  },
  starSum(k) { return [...U.str(k)].map(Number).filter((n) => !isNaN(n)).reduce((a, b) => a + b, 0); },
  mine(id) { const s = this.spec[id]; if (!s) return null; const v = s[2] === 'stars' ? this.starSum(s[0]) : U.int(s[0]); return v > 0 ? v : null; },
  text(id) { const v = this.mine(id); return v == null ? null : v + this.spec[id][1]; },
};
const AILevel = { games: new Set(['omok', 'chess', 'bingo']), names: ['쉬움', '보통', '어려움'], of(id) { const v = U.get('ai_' + id, null); return v == null ? 1 : v; } };

/* ---------- 캐릭터 (Look.swift) ---------- */
const Look = {
  chars: [['boss', '사장님'], ['bob', '단발'], ['glasses', '안경'], ['pony', '포니테일'], ['curly', '곱슬'], ['shaggy', '더벅머리'], ['beanie', '비니'], ['cat', '고양이'], ['bear', '곰'], ['dog', '강아지']],
  bots: [['민트', 0, '#4FE0C4'], ['하늘', 38, '#5BB8F2'], ['보라', 100, '#9B7BE0'], ['분홍', 160, '#FF8FB3'], ['주황', -140, '#FF9A62'], ['노랑', -112, '#FFD24A']],
  outfits: ['평소 옷', '산타 옷', '엘프 옷', '루돌프 니트', '눈꽃 스웨터'],
  hats: ['없음', '산타 모자', '루돌프 뿔', '엘프 모자', '털모자', '눈사람 모자'],
  get me() { return U.str('meChar', 'boss'); }, get bot() { return U.int('botColor'); },
  get outfit() { return U.int('meOutfit'); }, get hat() { return U.int('meHat'); },
  body(id, o) { return `img/c_${id}_${Math.min(Math.max(o, 0), this.outfits.length - 1)}.png`; },
  hatImg(id, h) { return h > 0 && h < this.hats.length ? `img/h_${id}_${h}.png` : null; },
  botHue(i = this.bot) { return Look.bots[Math.min(i, Look.bots.length - 1)][1]; },
};

/* ---------- 놀이 방법 (HowTo.swift 와 같은 글) ---------- */
const HowTo = {
  omok: ['가로 · 세로 · 대각선으로 내 돌 다섯 개를 먼저 이으면 이겨요.', ['빈 칸을 누르면 흰 돌을 놓아요.', 'AI 똑봇이 검은 돌로 바로 받아쳐요.', '한 수 무르기는 한 판에 한 번만 쓸 수 있어요.'], '상대가 넷을 이으려 하면 먼저 막고, 내 셋은 양쪽이 열리게 놓아요.', '수 읽기'],
  bingo: ['가로 · 세로 · 대각선 세 줄을 먼저 지우면 이겨요.', ['내 차례에 숫자 하나를 골라 불러요.', '부른 숫자는 내 판과 AI 똑봇 판에서 함께 지워져요.', 'AI 똑봇도 번갈아 숫자를 불러요.'], '여러 줄이 겹치는 칸(가운데 · 모서리)을 먼저 부르면 빨라요.', '전략'],
  chess: ['AI 똑봇의 왕을 잡을 수 없게 몰면(체크메이트) 이겨요.', ['내 말을 누르면 갈 수 있는 칸에 점이 보여요.', '점을 누르면 말이 옮겨 가요. 빨간 고리는 잡을 수 있는 말이에요.', '졸이 끝 줄에 닿으면 퀸이 돼요.'], "말을 옮기기 전에 '상대가 다음에 무엇을 잡을까'를 한 번 생각해요.", '계획'],
  mine: ['두더지가 숨지 않은 흙을 모두 열면 이겨요.', ['흙을 누르면 열려요. 숫자는 둘레 여덟 칸에 숨은 두더지 수예요.', "두더지 자리라고 생각되면 꾹 누르거나 '꽃 꽂기'로 꽃을 꽂아요.", '두더지 칸을 열면 끝나요.'], '숫자 둘을 함께 보면 확실한 칸이 보여요.', '논리'],
  boardgame: ['섬을 돌며 밭을 사고, 하트와 밭값을 더 많이 모으면 이겨요.', ['주사위 돌리기를 누르면 나온 수만큼 가요.', '빈 밭에 서면 사고, 상대 밭에 서면 하트를 내요.', '열두 바퀴 뒤 점수를 겨뤄요.'], '하트가 넉넉할 때 밭을 모아 두면 뒤에 크게 앞서요.', '셈 · 판단'],
  yut: ['내 말 둘을 AI 똑봇보다 먼저 한 바퀴 돌려 들여보내면 이겨요.', ['윷 던지기를 누르면 도 · 개 · 걸 · 윷 · 모가 나와요.', '윷 · 모가 나오면 먼저 더 던지고, 나온 윷을 어느 말에 쓸지 골라요.', '노란 모서리나 한가운데에 딱 서면 다음엔 지름길로 가요. 상대 말을 잡으면 한 번 더!'], '말을 업어서 함께 가면 빠르지만, 잡히면 둘 다 돌아가요.', '확률 · 판단'],
  merge: ['같은 블록 둘을 맞붙여 더 큰 블록으로 키우고 점수를 모아요.', ['손가락으로 떨어질 자리를 고르고 놓아요.', '같은 색 블록끼리 닿으면 한 단계 큰 블록이 돼요.', '빨간 줄 위로 넘치면 끝나요.'], '큰 블록은 한쪽 구석에 모으고, 작은 블록을 그 옆으로 차례로 붙여요.', '공간 · 계획'],
  pin: ['꿀을 아기곰 그릇에 모두 보내면 단계를 깨요.', ['핀을 누르면 쏙 뽑혀요.', '핀이 빠지면 위에 있던 꿀과 돌이 떨어져요.', '돌이 그릇에 들어가거나 꿀이 구멍에 빠지면 다시 해요.'], '어느 핀을 먼저 뽑아야 돌이 구멍으로 갈지 순서를 먼저 그려 봐요.', '순서 · 예측'],
  blocks: ['조각을 꽃밭에 놓고, 가득 찬 줄을 지우며 점수를 모아요.', ['아래 조각 셋 중 하나를 끌어다 꽃밭에 놓아요.', '가로나 세로 한 줄이 가득 차면 꽃이 피며 지워져요.', '남은 조각이 어디에도 안 들어가면 끝나요.'], '큰 조각 자리를 늘 비워 두고, 여러 줄을 한 번에 지우면 콤보 점수예요.', '공간'],
  paint: ['병마다 한 가지 색만 남게 정리하면 단계를 깨요.', ['병을 눌러 들고, 부을 병을 눌러요.', '맨 위 색이 같거나 빈 병에만 부을 수 있어요.', '되돌리기는 단계마다 세 번이에요.'], '빈 병은 아껴 두고, 한 색을 모을 병을 먼저 정해요.', '계획'],
  screw: ['나사를 모두 풀어 판을 다 떨어뜨리면 단계를 깨요.', ['위 판에 가리지 않은 나사만 풀 수 있어요.', '푼 나사는 같은 색 상자로, 맞는 상자가 없으면 받침으로 가요.', '받침 다섯 칸이 넘치면 다시 해요.'], '열린 상자 색의 나사부터 풀고, 받침은 마지막까지 비워 둬요.', '순서 · 주의'],
  fence: ['병아리를 벌과 우박에서 10초 동안 지키면 단계를 깨요.', ['손가락으로 풀밭에 울타리 선을 그려요. 나무는 막대만큼만 있어요.', '시작!을 누르면 벌과 우박이 병아리에게 와요.', '울타리에 닿으면 튕겨 나가요.'], '병아리를 빙 두르기보다, 날아오는 쪽을 비스듬히 막으면 나무가 덜 들어요.', '예측 · 공간'],
  cart: ['빨간 수레를 오른쪽 문으로 빼내면 단계를 깨요.', ['수레를 놓인 방향(가로 · 세로)으로만 밀 수 있어요.', '앞을 막는 수레를 먼저 비켜 줘요.', '최소 횟수로 깨면 별 셋!'], '빨간 수레 앞을 막는 수레가 어디로 비켜야 하는지 거꾸로 생각해요.', '논리'],
  jelly: ['젤리를 모두 같은 색 문으로 내보내면 단계를 깨요.', ['젤리를 밀면 부딪힐 때까지 쭉 미끄러져요.', '같은 색 문에 닿으면 나가요. 다른 색 문은 벽이에요.', '최소 횟수로 깨면 별 셋!'], "다른 젤리를 '멈춤 벽'으로 쓰면 원하는 칸에 세울 수 있어요.", '공간 · 논리'],
  macaron: ['탑마다 한 색 마카롱 넷을 모아 모두 펑 터뜨리면 단계를 깨요.', ['탑을 눌러 맨 위 같은 색을 들어요.', '같은 색 위나 빈 접시에 놓아요.', '한 탑이 한 색 넷이 되면 펑!'], '빈 접시는 잠깐 쉬는 자리예요. 오래 막아 두지 않아요.', '계획'],
  apple10: ['2분 동안 합이 10이 되는 사과를 묶어 되도록 많이 따요.', ['손가락으로 네모를 그려 사과를 묶어요.', '묶은 사과의 합이 딱 10이면 쏙 따져요.', '시간이 끝나면 딴 사과 수가 점수예요.'], '9와 1, 8과 2처럼 짝을 먼저 찾고, 큰 네모는 나중에 노려요.', '암산'],
  chicks: ['문 다섯 개를 지나 여우보다 병아리를 더 많이 모으면 이겨요.', ['문 두 개가 다가오면 왼쪽 · 오른쪽 중 하나를 눌러요.', '문에 적힌 셈(+ · − · × · ÷)대로 병아리 수가 바뀌어요.', '늦으면 나쁜 쪽 문으로 지나가요.'], '× 와 ÷ 는 지금 수가 클수록 차이가 커요. 순서를 생각해요.', '암산 · 판단'],
  stepping: ['개구리가 밟은 돌을 같은 순서로 눌러 강을 건너요.', ['개구리가 돌을 하나씩 밝혀요. 잘 봐요.', '같은 순서로 돌을 눌러요.', '맞히면 길이 한 칸 늘어나요. 하트 셋이 다 없어지면 끝나요.'], '길을 모양(ㄱ · ㄴ · 지그재그)으로 묶어 기억하면 길어도 쉬워요.', '기억력'],
  memory: ['같은 놀이 카드 여덟 쌍을 모두 찾아요.', ['카드를 두 장씩 뒤집어요.', '같은 놀이면 남고, 다르면 다시 엎어져요.', '적게 뒤집을수록 좋은 기록이에요.'], "본 카드의 자리를 '윗줄 둘째'처럼 말로 붙여 기억해요.", '기억력'],
  jamo: ['초성을 보고 두 글자 낱말을 여섯 번 안에 맞혀요.', ['위에 정답의 초성이 나와요. 예) ㅂ ㄷ → 바다?', '두 글자를 적고 넣기를 누르면 칸 색이 바뀌어요. 초록은 자리까지 맞음, 노랑은 다른 자리에 있음이에요.', '두 번 틀리면 뜻 힌트가 나와요. 맞히면 다음 낱말로!'], '초성에 맞는 낱말을 여러 개 떠올리고, 색을 보고 좁혀 가요.', '어휘 · 추론'],
};
HowTo.of = (id) => { const h = HowTo[id]; return h ? { goal: h[0], steps: h[1], tip: h[2], brain: h[3] } : null; };

/* ---------- 소리 (Sound.swift): 파일 없이 코드로 만든 짧은 소리 + 놀이마다 다른 캐롤 ---------- */
const S = (() => {
  let ctx = null, sfxGain = null, musGain = null, musSrc = null, theme = 'home', want = false;
  const bufs = {}, steps = {}, music = {};
  const SR = 44100;
  function ac() {
    if (ctx) return ctx;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ctx = new C(); sfxGain = ctx.createGain(); musGain = ctx.createGain(); sfxGain.connect(ctx.destination); musGain.connect(ctx.destination);
    applyVolumes(); return ctx;
  }
  function applyVolumes() { if (!ctx) return; sfxGain.gain.value = Prefs.sfxVol; musGain.gain.value = 0.28 * Prefs.bgmVol; }
  function buffer(sec, f) {
    const n = Math.floor(sec * SR), b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = f(i / SR);
    return b;
  }
  const note = (t, hz, at, len, amp, bright = 0.35) => {
    const x = t - at; if (x < 0 || x >= len) return 0;
    const env = Math.min(1, x / 0.006) * Math.exp(-x * 5.5 / len);
    const w = Math.sin(2 * Math.PI * hz * x) + bright * Math.sin(4 * Math.PI * hz * x) * Math.exp(-x * 9) + 0.12 * Math.sin(6 * Math.PI * hz * x) * Math.exp(-x * 14);
    return amp * env * w;
  };
  const rnd = () => Math.random() * 2 - 1;
  const make = {
    tap: () => buffer(0.07, (t) => note(t, 1320, 0, 0.07, 0.18, 0.1)),
    tick: () => buffer(0.05, (t) => note(t, 1760, 0, 0.05, 0.14, 0)),
    place: () => buffer(0.16, (t) => note(t, 420, 0, 0.16, 0.32, 0.6) + 0.10 * Math.exp(-t * 90) * rnd()),
    pop: () => buffer(0.18, (t) => { const hz = 520 + 900 * Math.min(1, t / 0.06); return 0.28 * Math.min(1, t / 0.004) * Math.exp(-t * 22) * Math.sin(2 * Math.PI * hz * t); }),
    good: () => buffer(0.42, (t) => note(t, 523.25, 0, 0.3, 0.2) + note(t, 659.25, 0.07, 0.3, 0.2) + note(t, 783.99, 0.14, 0.28, 0.22)),
    bad: () => buffer(0.3, (t) => note(t, 233.08, 0, 0.3, 0.26, 0.2) + note(t, 220, 0.09, 0.2, 0.2, 0.2)),
    win: () => buffer(1.1, (t) => [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.38]].reduce((s, [h, a]) => s + note(t, h, a, 0.7, 0.2), 0) + note(t, 783.99, 0.38, 0.7, 0.1) + note(t, 659.25, 0.38, 0.7, 0.08)),
    lose: () => buffer(0.9, (t) => note(t, 392, 0, 0.4, 0.2) + note(t, 329.63, 0.18, 0.4, 0.2) + note(t, 261.63, 0.36, 0.5, 0.2)),
    whoosh: () => buffer(0.28, (t) => 0.16 * Math.sin(Math.PI * t / 0.28) * rnd() * (0.5 + 0.5 * Math.sin(2 * Math.PI * 40 * t))),
    coin: () => buffer(0.35, (t) => note(t, 987.77, 0, 0.12, 0.18) + note(t, 1318.5, 0.08, 0.27, 0.2)),
  };
  function fire(b) { const s = ctx.createBufferSource(); s.buffer = b; s.connect(sfxGain); s.start(); }
  function play(name) {
    if (Prefs.haptics && navigator.vibrate && (name === 'tap' || name === 'place' || name === 'bad')) { try { navigator.vibrate(name === 'bad' ? 30 : 8); } catch {} }
    if (!Prefs.sfx || !ac() || ctx.state !== 'running') return;
    if (!bufs[name]) { if (!make[name]) return; bufs[name] = make[name](); }
    fire(bufs[name]);
  }
  /** 징검다리 한 칸 소리: 도 레 미 파 솔 라 시 도 … */
  function step(k) {
    if (!Prefs.sfx || !ac() || ctx.state !== 'running') return;
    const major = [0, 2, 4, 5, 7, 9, 11], semi = major[k % 7] + 12 * Math.min(2, Math.floor(k / 7));
    if (!steps[semi]) { const hz = 523.25 * Math.pow(2, semi / 12); steps[semi] = buffer(0.45, (t) => note(t, hz, 0, 0.45, 0.24, 0.45) + note(t, hz * 2, 0, 0.2, 0.04, 0)); }
    fire(steps[semi]);
  }

  /* 캐롤: 저작권이 끝난 다섯 곡 (가운데 도 = 0, 반음 · 박) */
  const C = [0, 4, 7], F = [5, 9, 12], G = [7, 11, 14], G7 = [7, 11, 14, 17], D = [2, 6, 9], D7 = [2, 6, 9, 12], Dm = [2, 5, 9], E7 = [4, 8, 11, 14], Em = [4, 7, 11];
  const bars = (s) => s.split(/[\s|]+/).filter(Boolean).map((t) => t.split(',').map(Number)).filter((p) => p.length === 2 && !isNaN(p[0]) && !isNaN(p[1]));
  const SONGS = [
    { meter: 4, pickup: 0, notes: bars(`4,1 4,1 4,2 | 4,1 4,1 4,2 | 4,1 7,1 0,1.5 2,.5 | 4,4 | 5,1 5,1 5,1.5 5,.5 | 5,1 4,1 4,1 4,.5 4,.5 | 4,1 2,1 2,1 4,1 | 2,2 7,2 |
      4,1 4,1 4,2 | 4,1 4,1 4,2 | 4,1 7,1 0,1.5 2,.5 | 4,4 | 5,1 5,1 5,1 5,1 | 5,1 4,1 4,1 4,.5 4,.5 | 7,1 7,1 5,1 2,1 | 0,4`), chords: [[C], [C], [C], [C], [F], [C], [D7], [G7], [C], [C], [C], [C], [F], [C], [G7], [C]] },
    { meter: 3, pickup: 1, notes: bars(`-5,1 | 0,1 0,.5 2,.5 0,.5 -1,.5 | -3,1 -3,1 -3,1 | 2,1 2,.5 4,.5 2,.5 0,.5 | -1,1 -5,1 -5,1 |
      4,1 4,.5 5,.5 4,.5 2,.5 | 0,1 -3,1 -5,.5 -5,.5 | -3,1 2,1 -1,1 | 0,2`), chords: [[C], [F], [D7], [G], [E7], [F], [Dm, Dm, G7], [C]] },
    { meter: 4, pickup: 0, notes: bars(`7,1.5 5,.5 4,1 2,1 | 0,1 2,1 4,1 0,1 | 2,.5 4,.5 5,.5 2,.5 4,1.5 2,.5 | 0,1 -1,1 0,2 |
      7,1.5 5,.5 4,1 2,1 | 0,1 2,1 4,1 0,1 | 2,.5 4,.5 5,.5 2,.5 4,1.5 2,.5 | 0,1 -1,1 0,2 |
      2,1.5 4,.5 6,1 2,1 | 4,1.5 6,.5 7,1 2,1 | 4,.5 6,.5 7,1 9,.5 11,.5 12,1 | 11,1 9,1 7,2 |
      7,1.5 5,.5 4,1 2,1 | 0,1 2,1 4,1 0,1 | 9,.5 9,.5 9,.5 9,.5 7,1.5 5,.5 | 4,1 2,1 0,2`),
      chords: [[C, C, C, G7], [C], [G7, C], [C, G7, C, C], [C, C, C, G7], [C], [G7, C], [C, G7, C, C], [D], [Em, G], [Em, D7], [G], [C, C, C, G7], [C], [F, G7], [C, G7, C, C]] },
    { meter: 3, pickup: 0.5, notes: bars(`-5,.5 | 0,.75 0,.25 0,1 2,1 | 4,.75 4,.25 4,1.5 4,.5 | 2,.5 4,.5 5,1 -1,1 | 2,1 0,1 99,.5 -5,.5 |
      0,.75 0,.25 0,1 2,1 | 4,.75 4,.25 4,1.5 4,.5 | 2,.5 4,.5 5,1 -1,1 | 2,1 0,1 99,.5 7,.5 |
      7,.5 4,.5 9,1.5 7,.5 | 7,.5 5,.5 5,1.5 5,.5 | 5,.5 2,.5 7,1.5 5,.5 | 5,.5 4,.5 4,1 99,.5 -5,.5 |
      0,.75 0,.25 0,1 2,1 | 4,.75 4,.25 4,1.5 4,.5 | 2,.5 4,.5 5,1 -1,1 | 2,1 0,1 99,.5`),
      chords: [[C], [C], [G7], [G7, C, C], [C], [C], [G7], [G7, C, C], [C, F, F], [G7], [G7], [C], [C], [C], [G7], [G7, C, C]] },
    { meter: 3, pickup: 0, notes: bars(`7,1.5 9,.5 7,1 | 4,3 | 7,1.5 9,.5 7,1 | 4,3 | 14,2 14,1 | 11,3 | 12,2 12,1 | 7,3 |
      9,2 9,1 | 12,1.5 11,.5 9,1 | 7,1.5 9,.5 7,1 | 4,3 | 9,2 9,1 | 12,1.5 11,.5 9,1 | 7,1.5 9,.5 7,1 | 4,3 |
      14,2 14,1 | 17,1.5 14,.5 11,1 | 12,3 | 16,3 | 12,1.5 7,.5 4,1 | 7,1.5 5,.5 2,1 | 0,3 | 99,3`),
      chords: [[C], [C], [C], [C], [G], [G], [C], [C], [F], [F], [C], [C], [F], [F], [C], [C], [G], [G7], [C], [C], [C], [G7], [C], [C]] },
  ];
  const t = (song, bpm, key, lead, sleigh = false) => ({ song, bpm, key, lead, sleigh });
  const TUNES = {
    home: t(1, 112, 0, 0, true), omok: t(4, 66, 0, 2), chess: t(4, 62, -3, 1), jamo: t(4, 64, 2, 0),
    bingo: t(3, 92, 2, 0), mine: t(3, 84, -2, 1), memory: t(3, 88, 4, 2), boardgame: t(0, 150, 0, 0, true), yut: t(1, 120, 2, 0, true),
    merge: t(2, 116, 0, 0), pin: t(2, 108, 5, 1), blocks: t(1, 104, -3, 2), paint: t(3, 80, 5, 1), screw: t(2, 112, -2, 2), cart: t(0, 132, -3, 2, true),
    jelly: t(1, 108, 4, 1), macaron: t(2, 104, 3, 0), apple10: t(0, 160, 2, 0, true), chicks: t(0, 150, 5, 1, true), fence: t(2, 124, -5, 0, true), stepping: t(3, 96, 0, 0),
  };
  function makeMusic(tune) {
    const song = SONGS[tune.song], beat = 60 / tune.bpm, beats = song.notes.reduce((s, n) => s + n[1], 0);
    const sr = 22050, n = Math.floor(beats * beat * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    const put = (at, len, f) => { const s0 = Math.floor(at * sr), m = Math.floor(len * sr); for (let k = 0; k < m; k++) d[(s0 + k) % n] += f(k / sr); };
    const hz = (semi) => 261.63 * Math.pow(2, (semi + tune.key) / 12);
    const hold = (t, len) => t < len ? 1 : Math.max(0, 1 - (t - len) / 0.12);
    const TAU = 2 * Math.PI, sin = Math.sin, exp = Math.exp;
    const bell = (f, at, len, amp) => put(at, Math.min(1.6, len + 0.12), (t) => amp * hold(t, len) * Math.min(1, t / 0.003) * exp(-t * 2.4) * (sin(TAU * f * t) + 0.28 * sin(2 * TAU * f * t) * exp(-t * 6) + 0.12 * sin(TAU * f * 3.01 * t) * exp(-t * 10)));
    const musicBox = (f, at, len, amp) => put(at, Math.min(1.0, len + 0.12), (t) => amp * hold(t, len) * Math.min(1, t / 0.002) * exp(-t * 3.6) * (sin(TAU * f * t) + 0.5 * sin(TAU * f * 1.003 * t) + 0.18 * sin(TAU * f * 4.2 * t) * exp(-t * 14)));
    const piano = (f, at, len, amp) => put(at, len + 0.12, (t) => amp * Math.min(1, t / 0.004) * exp(-t * 1.7) * hold(t, len) * (sin(TAU * f * t) + 0.45 * sin(2 * TAU * f * t) * exp(-t * 3) + 0.2 * sin(3 * TAU * f * t) * exp(-t * 5)));
    const sleigh = (at, amp) => put(at, 0.12, (t) => amp * exp(-t * 38) * rnd() * (0.6 + 0.4 * sin(TAU * 5200 * t)));
    let tt = 0;
    for (const [semi, len] of song.notes) {
      if (semi !== 99) {
        const at = tt * beat, pos = ((tt - song.pickup + song.meter) % song.meter + song.meter) % song.meter;
        const w = pos === 0 ? 1.15 : pos === Math.round(pos) ? 1.0 : 0.8;
        if (tune.lead === 1) musicBox(hz(semi + 24), at, len * beat, 0.06 * w);
        else if (tune.lead === 2) piano(hz(semi + 12), at, len * beat, 0.07 * w);
        else bell(hz(semi + 12), at, len * beat, 0.075 * w);
      }
      tt += len;
    }
    const nbars = Math.floor((beats - song.pickup) / song.meter + 0.5);
    for (let bar = 0; bar < nbars; bar++) {
      const sub = song.chords[bar % song.chords.length], t0 = (song.pickup + bar * song.meter) * beat;
      const chord = (k) => sub[Math.min(sub.length - 1, Math.floor(k * sub.length / song.meter))];
      for (let k = 0; k < song.meter; k++) {
        const ch = chord(k), at = t0 + k * beat, changed = k > 0 && ch !== chord(k - 1);
        if (k === 0 || (changed && song.meter === 4)) piano(hz(ch[0] - 12), at, beat * 0.9, k === 0 ? 0.08 : 0.06);
        else if (song.meter === 4 && k === 2) piano(hz(ch[0] - 5), at, beat * 0.9, 0.05);
        if (k > 0) ch.forEach((c, j) => piano(hz(c), at + j * 0.008, beat * 0.5, 0.022));
      }
      if (tune.sleigh) for (let k = 0; k < song.meter; k++) { sleigh(t0 + k * beat, k === 0 ? 0.07 : 0.045); sleigh(t0 + (k + 0.5) * beat, 0.025); }
    }
    return b;
  }
  function stopMusic() { if (musSrc) { try { musSrc.stop(); } catch {} musSrc = null; } }
  function syncMusic() {
    if (!Prefs.bgm || document.hidden) { stopMusic(); return; }
    if (!ac() || ctx.state !== 'running' || musSrc) return;
    const id = theme;
    if (!music[id]) { music[id] = makeMusic(TUNES[id] || TUNES.home); for (const k in music) if (k !== 'home' && k !== id) delete music[k]; }
    const s = ctx.createBufferSource(); s.buffer = music[id]; s.loop = true; s.connect(musGain); s.start(); musSrc = s;
  }
  function setTheme(id) { if (id === theme) return; theme = id; stopMusic(); setTimeout(syncMusic, 30); }
  /* 브라우저는 처음 누를 때 소리를 켜 줘요 */
  function unlock() {
    want = true; if (!ac()) return;
    if (ctx.state !== 'running') ctx.resume().then(syncMusic).catch(() => {}); else syncMusic();
  }
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(); else if (want) syncMusic(); });
  return { play, step, syncMusic, setTheme, applyVolumes, stopMusic };
})();

/* ---------- 화면 조각 ---------- */
const ICONS = {
  back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  right: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  down: '<path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  up: '<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  ext: '<path d="M7 17L17 7M8.5 7H17v8.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  undo: '<path d="M4 4.5V10h5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.6 10A8 8 0 1 1 6.3 17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  sort: '<path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
  lock: '<path fill="currentColor" fill-rule="evenodd" d="M7 10V7.5a5 5 0 0 1 10 0V10h.8A1.7 1.7 0 0 1 19.5 11.7v7.6a1.7 1.7 0 0 1-1.7 1.7H6.2a1.7 1.7 0 0 1-1.7-1.7v-7.6A1.7 1.7 0 0 1 6.2 10zm2.6 0h4.8V7.5a2.4 2.4 0 0 0-4.8 0z"/>',
  gear: '<path fill="currentColor" d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/>',
  medal: '<path fill="currentColor" d="M6.5 2h4l1.5 4.2L13.5 2h4l-3.2 7.1A6.6 6.6 0 1 1 9.7 9.1z"/><circle cx="12" cy="15.2" r="3.1" fill="#fff" opacity=".45"/>',
  speaker: '<path fill="currentColor" d="M3.5 9h3.8L12 5v14l-4.7-4H3.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  music: '<path fill="currentColor" d="M19.5 3v12.4a3.1 3.1 0 1 1-2-2.9V7.4l-7.5 1.5v8.5a3.1 3.1 0 1 1-2-2.9V5.4z"/>',
  vibrate: '<rect x="7.5" y="3.5" width="9" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4 8v8M20 8v8M1.5 10v4M22.5 10v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  question: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8v.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.3" fill="currentColor"/>',
  cpu: '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M10 3v3M14 3v3M10 18v3M14 18v3M3 10h3M3 14h3M18 10h3M18 14h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  brush: '<path fill="currentColor" d="M20.7 3.3a1.1 1.1 0 0 0-1.5 0l-9.4 9.4 1.5 1.5 9.4-9.4a1.1 1.1 0 0 0 0-1.5zM8.6 13.6c-2 0-3.6 1.6-3.6 3.6 0 1.2-.9 1.9-2 1.9 1 1.3 2.7 2 4.6 2a4.1 4.1 0 0 0 4.1-4.1c0-.4-.1-.9-.2-1.3z"/>',
  trophy: '<path fill="currentColor" d="M7 3h10v2h3v2.2a4 4 0 0 1-3.7 4A5 5 0 0 1 13.2 15v3H16v3H8v-3h2.8v-3a5 5 0 0 1-3.1-3.8A4 4 0 0 1 4 7.2V5h3zm0 4H6.1a2 2 0 0 0 .9 1.6zm10 0v1.6a2 2 0 0 0 .9-1.6z"/>',
  flame: '<path fill="currentColor" d="M12 2c1 3.6 5.5 5.6 5.5 11.2a5.5 5.5 0 0 1-11 0c0-2.6 1.3-4.2 2.5-5.3.1 1.7.9 2.9 2 3.4C10.8 8.6 10.9 5 12 2z"/>',
  sparkles: '<path fill="currentColor" d="M11 2l1.9 5.4L18 9.3l-5.1 1.9L11 16.6l-1.9-5.4L4 9.3l5.1-1.9zM18.5 13.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9zM6 16l.7 1.7 1.7.7-1.7.7L6 20.8l-.7-1.7-1.7-.7 1.7-.7z"/>',
  clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M12 7v5.3l3.4 2.1" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  info: '<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="M12 11v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.5" fill="#fff"/>',
  chat: '<path fill="currentColor" d="M3.8 3.5h10.7a2 2 0 0 1 2 2v6.3a2 2 0 0 1-2 2H9l-4.2 3.2v-3.2h-1a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2zM18.5 8h1.7a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1v3l-4-3h-3.7a2 2 0 0 1-1.8-1.2h4.8a4 4 0 0 0 4-4z"/>',
  bulb: '<path fill="currentColor" d="M12 2a7 7 0 0 0-4.2 12.6V17h8.4v-2.4A7 7 0 0 0 12 2zM8.8 18.6h6.4v1.6a1.8 1.8 0 0 1-1.8 1.8h-2.8a1.8 1.8 0 0 1-1.8-1.8z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.5 7.5h7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  shield: '<path fill="currentColor" d="M12 2l8 3.2v6.2c0 5-3.4 9.2-8 10.6-4.6-1.4-8-5.6-8-10.6V5.2z"/>',
  hand: '<path d="M9 12V5.5a1.6 1.6 0 0 1 3.2 0V11M12.2 10.5V9a1.6 1.6 0 0 1 3.2 0v2.5M15.4 11a1.6 1.6 0 0 1 3.2 0v4a6 6 0 0 1-6 6h-.8a6 6 0 0 1-4.9-2.5L4.3 15.6a1.6 1.6 0 0 1 2.5-2L9 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  tulip: '<path fill="currentColor" d="M12 2.5c-1.2 1.4-2.2 2-3.6 1.3C7 7 7.2 11 12 12.3c4.8-1.3 5-5.3 3.6-8.5-1.4.7-2.4.1-3.6-1.3z"/><path d="M12 12v9.5M12 18c-2.4 0-4.4-1.3-5.4-3.6M12 19.4c2.4 0 4.4-1.3 5.4-3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  person: '<circle cx="12" cy="7.5" r="4" fill="currentColor"/><path fill="currentColor" d="M4 21a8 8 0 0 1 16 0z"/>',
  apple: '<path fill="currentColor" d="M12 7.5c-1.6-1-5.5-1.3-6.8 2.4-1.2 3.5 1 9.6 3.6 10.6 1.3.5 2.2-.4 3.2-.4s1.9.9 3.2.4c2.6-1 4.8-7.1 3.6-10.6C17.5 6.2 13.6 6.5 12 7.5z"/><path d="M12 7.5c0-2 .8-3.6 2.6-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  // 뱃지 그림
  b_omok: '<circle cx="8" cy="8" r="3.4" fill="currentColor"/><circle cx="16" cy="8" r="3.4" fill="currentColor" opacity=".6"/><circle cx="8" cy="16" r="3.4" fill="currentColor" opacity=".6"/><circle cx="16" cy="16" r="3.4" fill="currentColor"/>',
  b_crown: '<path fill="currentColor" d="M3 7.5l4.6 4.2L12 4.5l4.4 7.2L21 7.5 19 19H5z"/>',
  b_grid: '<path fill="currentColor" d="M3 3h5v5H3zM9.5 3h5v5h-5zM16 3h5v5h-5zM3 9.5h5v5H3zM9.5 9.5h5v5h-5zM16 9.5h5v5h-5zM3 16h5v5H3zM9.5 16h5v5h-5zM16 16h5v5h-5z"/>',
  b_run: '<circle cx="14.5" cy="4.5" r="2.3" fill="currentColor"/><path d="M6 11l3.5-3.5 4 1.5 2 3.5 3 1M13.5 9l-2.5 5 3 3-1 4.5M11 14l-3.5 1.5L5 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  b_dice: '<path fill="currentColor" fill-rule="evenodd" d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm2 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4-4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4-4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-8 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>',
  b_basket: '<path fill="currentColor" d="M2.5 10h19l-2 10H4.5z"/><path d="M7 10l3-6M17 10l-3-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  b_hex: '<circle cx="12" cy="6" r="3" fill="currentColor"/><circle cx="6.5" cy="12" r="3" fill="currentColor"/><circle cx="17.5" cy="12" r="3" fill="currentColor"/><circle cx="12" cy="18" r="3" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  b_leaf: '<path fill="currentColor" d="M20.5 3.5C10.5 3.5 4 8.5 4 15.5c0 1.4.3 2.6.8 3.7L3 21l1.4 1.4 1.8-1.8a8 8 0 0 0 3 .7c7 0 11.3-6 11.3-17.8z"/>',
  b_walk: '<circle cx="13" cy="4.3" r="2.3" fill="currentColor"/><path d="M13 8.5l-1.5 6 3 3 .5 4.5M11.5 14.5l-3 6.5M12.5 9l-4 2.5-1 3.5M13 9.5l3 3.5 2.5 .5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  b_brain: '<path fill="currentColor" d="M9 3a3.5 3.5 0 0 0-3.4 2.7A3.6 3.6 0 0 0 3 9.2c0 1 .4 1.9 1 2.6a3.6 3.6 0 0 0 1.8 5.4A3.4 3.4 0 0 0 9 21a3 3 0 0 0 2.2-1V4A3 3 0 0 0 9 3zm6 0a3 3 0 0 0-2.2 1v16a3 3 0 0 0 2.2 1 3.4 3.4 0 0 0 3.2-3.8 3.6 3.6 0 0 0 1.8-5.4c.6-.7 1-1.6 1-2.6a3.6 3.6 0 0 0-2.6-3.5A3.5 3.5 0 0 0 15 3z"/>',
  b_abc: '<text x="12" y="17.5" text-anchor="middle" font-size="15" font-family="UNZ, sans-serif" fill="currentColor">가</text>',
  b_bird: '<path fill="currentColor" d="M15.5 4.5a4 4 0 0 1 4 4l2.5 1-2.6 1.1A8.5 8.5 0 0 1 11 19H4l3-3.2A7 7 0 0 1 3 9.5l5 2c1.2-4.5 3.8-7 7.5-7z"/>',
  b_seal: '<path fill="currentColor" d="M12 1.8l2.5 1.9 3.1-.3 1.1 2.9 2.7 1.6-.6 3.1 1.4 2.8-2.3 2.1-.4 3.1-3.1.6L14.7 22 12 20.5 9.3 22l-1.7-2.6-3.1-.6-.4-3.1-2.3-2.1 1.4-2.8-.6-3.1 2.7-1.6 1.1-2.9 3.1.3z"/><path d="M8 12.2l2.8 2.8L16.2 9.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>',
};
const K = {
  /** 요소 만들기: h('div', { class: 'x', style: {...}, onclick }, 아이들…) */
  h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) for (const k in props) {
      const v = props[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else for (const s in v) { if (s.startsWith('--')) el.style.setProperty(s, v[s]); else el.style[s] = v[s]; } }
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    K.append(el, kids);
    return el;
  },
  append(el, kids) { for (const c of kids.flat(9)) { if (c == null || c === false) continue; el.append(c instanceof Node ? c : document.createTextNode(String(c))); } return el; },
  /** SVG 요소 */
  s(tag, attrs, ...kids) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v); else if (k === 'html') el.innerHTML = v; else el.setAttribute(k, v); }
    K.append(el, kids); return el;
  },
  icon(name, cls = 'ico') { return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`; },
  ico(name, style) { const w = K.h('span', { html: K.icon(name), style: 'display:inline-flex' }); const s = w.firstChild; if (style) s.style.cssText = style; return s; },
  clear(el) { while (el.firstChild) el.firstChild.remove(); return el; },
  /** 화면에 보이는 크기와 그린 크기가 달라도(아이패드 · 넓은 화면은 놀이 판을 키워요) 판 안 좌표를 돌려줘요 */
  local(e, el) {
    const r = el.getBoundingClientRect(), p = e.touches ? e.touches[0] || e.changedTouches[0] : e;
    const sx = el.offsetWidth ? el.offsetWidth / r.width : 1, sy = el.offsetHeight ? el.offsetHeight / r.height : 1;
    return { x: (p.clientX - r.left) * sx, y: (p.clientY - r.top) * sy };
  },
  /** 장난감 블록 한 칸: K.toy(P.red, { r: 12, d: 4 }, 안에 넣을 것) */
  toy(c, o = {}, ...kids) {
    const el = K.h('div', { class: 'toy ' + (o.cls || ''), style: { '--b': c.b, '--e': c.e, '--l': c.l, '--r': (o.r ?? 10) + 'px', '--d': (o.d ?? 4) + 'px', ...(o.style || {}) } });
    el.append(K.h('div', { class: 'face' }, ...kids));
    el.setColor = (n) => { el.style.setProperty('--b', n.b); el.style.setProperty('--e', n.e); el.style.setProperty('--l', n.l); };
    el.faceEl = el.firstChild;
    return el;
  },
  /** 진한 색 단추 */
  btn(label, onClick, o = {}) {
    const c = o.color || P.orange;
    const b = K.h('button', { class: 'btn' + (o.light ? ' light' : '') + (o.cls ? ' ' + o.cls : ''), type: 'button', style: { '--b': c.b, '--e': c.e, ...(o.style || {}) }, 'aria-label': o.aria || null });
    b.innerHTML = (o.icon ? K.icon(o.icon) : '') + (label ? `<span>${label}</span>` : '');
    b.addEventListener('click', (e) => { if (b.disabled) return; S.play('tap'); onClick && onClick(e); });
    b.setLabel = (t) => { const sp = b.querySelector('span'); if (sp) sp.textContent = t; };
    b.setLight = (on) => b.classList.toggle('light', !!on);
    return b;
  },
  /** 위 숫자 막대: stats = [{ l: '이긴 판', v: '3', tint }] */
  statBar(stats, trailing) {
    const bar = K.h('div', { class: 'statbar' });
    const cells = [];
    const draw = (list) => {
      list.forEach((st, i) => {
        let c = cells[i];
        if (!c) { c = K.h('div', { class: 'stat' }, K.h('div', { class: 'l' }), K.h('div', { class: 'v' })); cells[i] = c; bar.insertBefore(c, trailingEl); }
        const tint = st.tint && st.tint !== P.ink2 && st.tint !== P.ink ? st.tint : null;
        c.style.background = tint ? P.a(tint, 0.13) : '';
        c.children[0].textContent = st.l;
        const v = c.children[1], nv = String(st.v);
        v.style.color = tint || P.ink;
        if (v.textContent !== nv) { const had = v.textContent !== ''; v.textContent = nv; if (had) { v.classList.remove('bump'); void v.offsetWidth; v.classList.add('bump'); } }
        c.style.display = '';
      });
      for (let i = list.length; i < cells.length; i++) cells[i].style.display = 'none';
      shrink();
    };
    // 칸보다 길면 글씨를 줄여요 (앱의 minimumScaleFactor)
    const shrink = () => { for (const c of cells) { const v = c.children[1]; v.style.fontSize = ''; if (v.isConnected && v.scrollWidth > v.clientWidth + 1) v.style.fontSize = Math.max(16, parseFloat(getComputedStyle(v).fontSize) * v.clientWidth / v.scrollWidth) + 'px'; } };
    requestAnimationFrame(() => requestAnimationFrame(shrink));
    if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(shrink));
    const trailingEl = trailing || null;
    if (trailingEl) bar.append(trailingEl);
    draw(stats);
    bar.set = draw;
    return bar;
  },
  stat(l, v, tint) { return { l, v, tint }; },
  /** 나 · 똑봇 그림 (그 밖의 그림은 img/ 그대로) */
  pic(name, cls = '') {
    if (name === 'x_boss') return K.dressed(Look.me, Look.outfit, Look.hat, cls);
    const el = K.h('div', { class: 'pic ' + cls });
    const img = K.h('img', { src: 'img/' + name + '.png', alt: '', draggable: false });
    if (name === 'x_bot') img.style.filter = `hue-rotate(${Look.botHue()}deg)`;
    el.append(img); return el;
  },
  dressed(id, outfit, hat, cls = '') {
    const el = K.h('div', { class: 'pic ' + cls }, K.h('img', { src: Look.body(id, outfit), alt: '', draggable: false }));
    const hh = Look.hatImg(id, hat); if (hh) el.append(K.h('img', { src: hh, alt: '', draggable: false }));
    return el;
  },
  /** 장난감 블록 위 얼굴 (DuelFace) */
  face(img, color = P.orange, size = 40) {
    const el = K.toy(color, { r: size * 0.3, d: 3, cls: 'dface', style: { width: size + 'px', height: size + 3 + 'px' } });
    el.style.flex = 'none';
    const p = K.pic(img); p.style.cssText = 'position:absolute;inset:10% 10% 12%;width:auto;height:auto';
    el.faceEl.append(p); el.faceEl.style.overflow = 'visible';
    return el;
  },
  /** 마주 두는 놀이의 자리 줄: 판 위엔 똑봇, 판 아래엔 나 */
  seat(o) {
    const col = o.mine ? P.me : P.rival;
    const el = K.h('div', { class: 'seat ' + (o.mine ? 'mine' : 'rival'), style: { '--c': col.b, '--ce': col.e } });
    const face = K.face(o.mine ? 'x_boss' : 'x_bot', col, 42);
    const who = K.h('div', { class: 'who' }, o.mine ? '나' : 'AI 똑봇', K.h('i'));
    const say = K.h('div', { class: 'say' });
    const extra = K.h('div', { class: 'extra' });
    el.append(face, K.h('div', { class: 'mid' }, who, say), extra);
    el.set = (n) => {
      if ('turn' in n) { el.classList.toggle('turn', !!n.turn); face.style.transform = n.turn ? 'scale(1.06)' : 'scale(.94)'; }
      if ('text' in n && say.textContent !== n.text) { say.textContent = n.text || ''; say.style.display = n.text ? '' : 'none'; say.classList.remove('fade-in'); void say.offsetWidth; say.classList.add('fade-in'); }
      if ('thinking' in n) face.classList.toggle('thinking', !!n.thinking);
      if ('extra' in n) { K.clear(extra); if (n.extra) extra.append(n.extra); }
    };
    el.extraEl = extra;
    el.set({ turn: !!o.turn, text: o.text || '', thinking: !!o.thinking, extra: o.extra || null });
    return el;
  },
  hint(text, roomy = true) { const el = K.h('div', { class: 'hint' + (roomy ? ' roomy-only' : '') }); el.textContent = text; el.set = (t) => { el.textContent = t; }; return el; },
  /** 남은 자리 안에서 비율을 지키며 가장 크게, 가운데에: onSize(w, h) 로 알려 줘요 */
  fit(aspect, inner, onSize, maxW = Infinity) {
    const wrap = K.h('div', { class: 'fit' });
    inner.classList.add('fit-in'); wrap.append(inner);
    const lay = () => {
      const W = wrap.clientWidth, H = wrap.clientHeight; if (!W || !H) return;
      const w = Math.max(1, Math.min(W, H * aspect, maxW)), h = w / aspect;
      inner.style.width = w + 'px'; inner.style.height = h + 'px'; inner.style.left = (W - w) / 2 + 'px'; inner.style.top = (H - h) / 2 + 'px';
      onSize && onSize(w, h);
    };
    const ro = new ResizeObserver(lay); ro.observe(wrap);
    wrap.relayout = lay;
    return wrap;
  },
  /** 단계 띠: 단계 번호 동그라미 + 아래 별 점 세 개 */
  levelStrip(o) {
    const el = K.h('div', { class: 'levels' });
    const draw = (n) => {
      Object.assign(o, n || {});
      K.clear(el);
      const tint = o.tint || P.orange;
      for (let i = 0; i < o.count; i++) {
        const open = i <= o.unlocked, now = i === o.current, st = o.stars(i);
        const b = K.h('button', { type: 'button', disabled: !open, 'aria-label': `${i + 1}단계` });
        let top;
        if (now || st > 0) top = K.toy(now ? tint : P.yellow, { r: 13, d: 3, cls: 'num' }, K.h('span', { style: 'color:#fff' }, String(i + 1)));
        else top = K.h('div', { class: 'circ' }, open ? String(i + 1) : K.ico('lock', 'width:9px;height:9px;color:rgba(35,30,26,.3)'));
        const dots = K.h('div', { class: 'dots' }, [0, 1, 2].map((k) => K.h('i', { class: k < st ? 'on' : '' })));
        b.append(top, dots);
        b.onclick = () => { if (open && !now) { S.play('tap'); o.onPick(i); } };
        el.append(b);
      }
    };
    draw(); el.set = draw; return el;
  },
  /** 별 SVG */
  star(on, mid) { return `<svg class="${mid ? 'mid' : ''}" viewBox="0 0 24 24" style="color:${on ? P.yellow.b : P.paper2};filter:${on ? `drop-shadow(0 2px 0 ${P.yellow.e})` : 'none'}">${ICONS.star}</svg>`; },
  /** 씨앗이 같으면 늘 같은 수 (SplitMix64, Sound.swift SeededRNG) */
  SeededRNG: class {
    constructor(seed) { this.s = BigInt.asUintN(64, BigInt(seed)); }
    raw() { const M = 0xFFFFFFFFFFFFFFFFn; this.s = (this.s + 0x9E3779B97F4A7C15n) & M; let z = this.s; z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & M; z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & M; return z ^ (z >> 31n); }
    next(n) { return Number(this.raw() % BigInt(n)); }
    chance(p) { return Number(this.raw() % 10000n) / 10000 < p; }
  },
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  rint(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); },   // lo...hi (둘 다 들어가요)
  pick(a) { return a[Math.floor(Math.random() * a.length)]; },
  sleep(ms) { return new Promise((r) => setTimeout(r, ms)); },
  /** 다시 그리기 쉬운 자리: 바뀔 때마다 restart */
  restartAnim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); },
};

/* ---------- 뱃지 (Badges.swift) ---------- */
const Badges = {
  all: [
    ['omok1', '첫 오목', 'AI 똑봇을 오목으로 처음 이겼어요', 'b_omok', P.orange, () => U.int('omokWins') >= 1],
    ['omok10', '오목 고수', '오목 10판을 이겼어요', 'b_crown', P.orange, () => U.int('omokWins') >= 10],
    ['omokHard', '오목 어려움', '어려움 똑봇을 오목으로 이겼어요', 'flame', P.red, () => U.bool('hardwin_omok')],
    ['chess1', '첫 체크메이트', '체스로 처음 이겼어요', 'b_crown', P.purple, () => U.int('chessWins') >= 1],
    ['chessHard', '체스 어려움', '어려움 똑봇을 체스로 이겼어요', 'flame', P.purple, () => U.bool('hardwin_chess')],
    ['bingo1', '첫 빙고', '빙고로 처음 이겼어요', 'b_grid', P.red, () => U.int('bingoWins') >= 1],
    ['yut1', '윷 한 판', '윷놀이로 처음 이겼어요', 'b_run', P.yellow, () => U.int('yutWins') >= 1],
    ['board1', '섬 한 바퀴', '주사위 한 바퀴로 처음 이겼어요', 'b_dice', P.green, () => U.int('boardWins') >= 1],
    ['apple50', '사과 50개', '사과밭 10에서 50개를 땄어요', 'b_basket', P.red, () => U.int('apple10Best') >= 50],
    ['merge1000', '몽글 1000', '몽글몽글 1000점을 넘었어요', 'b_hex', P.pink, () => U.int('mergeBest') >= 1000],
    ['blocks500', '정원사', '블록 정원 500점을 넘었어요', 'b_leaf', P.green, () => U.int('blocksBest') >= 500],
    ['step10', '징검다리 10칸', '징검다리를 10칸까지 건넜어요', 'b_walk', P.blue, () => U.int('steppingBest') >= 11],
    ['memory20', '기억왕', '짝 맞추기를 20번 안에 다 찾았어요', 'b_brain', P.purple, () => { const b = U.int('memoryBest'); return b > 0 && b <= 20; }],
    ['mine60', '꽃밭 1분', '꽃밭 찾기를 60초 안에 끝냈어요', 'tulip', P.pink, () => { const b = U.int('mineBest'); return b > 0 && b <= 60; }],
    ['jamo10', '낱말 열 개', '낱말 맞히기를 10개 맞혔어요', 'b_abc', P.teal, () => U.int('jamoWins') >= 10],
    ['puzzle10', '정리 달인', '물감 담기 · 나사 풀기 · 마카롱 탑 중 하나를 10단계 깼어요', 'sparkles', P.teal, () => Math.max(U.int('paintBest'), U.int('screwBest'), U.int('macaronBest')) >= 10],
    ['stars30', '별 서른', '수레 빼기 · 색깔 블록 탈출에서 별 30개', 'star', P.yellow, () => Records.starSum('cartStars') + Records.starSum('jellyStars') >= 30],
    ['fence10', '병아리 지킴이', '지켜줘 울타리 10단계를 버텼어요', 'shield', P.green, () => U.int('fenceBest') >= 10],
    ['chicks100', '병아리 100', '병아리 떼를 100마리까지 키웠어요', 'b_bird', P.yellow, () => U.int('chicksBest') >= 100],
    ['all20', '다 해 봤어요', '놀이 20가지를 모두 해 봤어요', 'b_seal', P.blue, () => new Set(U.get('playedSet', [])).size >= 20],
    ['day30', '오늘 30분', '하루에 30분을 놀았어요', 'clock', P.orange, () => U.bool('badge_day30')],
  ].map(([id, name, desc, icon, color, ok]) => ({ id, name, desc, icon, color, ok })),
  has(id) { return U.bool('badge_' + id); },
  get count() { return this.all.filter((b) => this.has(b.id)).length; },
  check() {
    const fresh = this.all.filter((b) => !this.has(b.id) && b.ok());
    fresh.forEach((b) => U.set('badge_' + b.id, true));
    if (fresh.length) { window.dispatchEvent(new CustomEvent('dice:badge', { detail: fresh })); }
    return fresh;
  },
  medal(b, size = 64) {
    const on = this.has(b.id);
    const el = K.h('div', { class: 'medal' + (on ? '' : ' off'), style: { width: size + 'px', height: size + 'px', ...(on ? { '--b': b.color.b, '--e': b.color.e } : {}), '--rw': size * 0.05 + 'px' } });
    el.append(K.h('div', { class: 'm', html: `<svg viewBox="0 0 24 24">${ICONS[on ? b.icon : 'lock']}</svg>` }));
    return el;
  },
};

/* ---------- 하루 놀이 시간 (PlayClock.swift): 만 19세 미만은 하루 60분, 이 창이 보이는 동안만 세요 ---------- */
const Clock = {
  teenLimit: 3600, current: null,
  get birthYear() { const y = U.int('birthYear'); return y || null; },
  set birthYear(y) { U.set('birthYear', y); this.check(); },
  get isTeen() { const y = this.birthYear; return y ? new Date().getFullYear() - y < 19 : false; },
  get dayKey() { return 'used-' + today(); },
  get used() { return U.int(this.dayKey); },
  get minutesUsed() { return Math.floor(this.used / 60); },
  get minutesLeft() { return Math.max(0, Math.floor((this.teenLimit - this.used + 59) / 60)); },
  get locked() { return this.isTeen && this.used >= this.teenLimit; },
  stats() {
    const s = U.get('stats', null);
    if (s && s.day === today()) return s;
    return { day: today(), total: 0, teen: this.isTeen, byGame: {} };
  },
  tick() {
    if (document.hidden) return;
    const used = this.used + 5; U.set(this.dayKey, used);
    const s = this.stats(); s.total = used; s.teen = this.isTeen; if (this.current) s.byGame[this.current] = (s.byGame[this.current] || 0) + 5; U.set('stats', s);
    if (used >= 1800 && !U.bool('badge_day30')) { U.set('badge_day30', true); Badges.check(); }
    this.check();
    window.dispatchEvent(new Event('dice:clock'));
  },
  check() { const l = this.locked; if (l !== this._locked) { this._locked = l; window.dispatchEvent(new Event('dice:lock')); } },
  start() { this._locked = this.locked; setInterval(() => this.tick(), 5000); },
};
const hm = (s) => { const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; };

/* ---------- 놀이 등록 ---------- */
const Dice = { games: {}, register(id, fn) { this.games[id] = fn; } };
