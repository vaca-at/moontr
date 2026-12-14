// 고양이의 하루 바탕화면 웹 (2026-12-15). 앱 영상을 웹용으로 바꾼 v/*.mp4 (위 = 색, 아래 = 투명도)를 WebGL 로 합쳐 그려요.
// 저장은 이 브라우저 localStorage 'cat-desk' 하나. 아이폰과 이어 보기(로그인)는 앱 1.1 때.
import { LOOPS, NOSE } from './clips.js?v=1';
import { signIn, signOutNow, watch, kindName, kindOf } from './login.js?v=1';

const $ = s => document.querySelector(s);
const KINDS = [
  ['munchkin_cream', '먼치킨 크림'], ['korean_cheese', '코숏 치즈'], ['korean_mackerel', '코숏 고등어'],
  ['korean_black', '코숏 올블랙'], ['british_blue', '브리티시 블루'], ['russian_blue', '러시안블루'],
];
const STAGES = ['baby', 'young'], STAGE_NAME = ['아기 고양이', '어린 고양이'];
const CITIES = [['서울', 37.5665, 126.978], ['인천', 37.4563, 126.7052], ['수원', 37.2636, 127.0286], ['춘천', 37.8813, 127.7298],
  ['강릉', 37.7519, 128.8761], ['청주', 36.6424, 127.489], ['세종', 36.48, 127.289], ['대전', 36.3504, 127.3845],
  ['안동', 36.5684, 128.7294], ['포항', 36.019, 129.3435], ['대구', 35.8714, 128.6014], ['전주', 35.8242, 127.148],
  ['광주', 35.1595, 126.8526], ['울산', 35.5384, 129.3114], ['창원', 35.2281, 128.6811], ['부산', 35.1796, 129.0756],
  ['목포', 34.8118, 126.3922], ['여수', 34.7604, 127.6622], ['제주', 33.4996, 126.5312], ['서귀포', 33.2541, 126.56]];

// ── 저장 ──
const KEY = 'cat-desk';
const S = Object.assign({ kind: 'munchkin_cream', stage: 0, name: '모찌', city: '서울', todos: [], ddays: [], churu: 0, paid: {}, wall: false, size: 1 }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const q = new URLSearchParams(location.search);
if (q.get('cat') && KINDS.some(k => k[0] === q.get('cat'))) S.kind = q.get('cat');
if (q.get('size')) S.size = Math.max(0, ['big', 'mid', 'small'].indexOf(q.get('size')));
if (q.get('stage')) S.stage = q.get('stage') === 'young' || q.get('stage') === '1' ? 1 : 0;
const HOUR = q.has('h') ? +q.get('h') : null;   // 확인용 ?h=14
const hour = () => HOUR ?? new Date().getHours() + new Date().getMinutes() / 60;
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const uid = () => Math.random().toString(36).slice(2, 10);
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b) };

// ── 화면 맞추기: 1920×1080 판을 화면에 들어가게, 바닥은 화면 끝까지 ──
const stage = $('#stage'), floor = $('#floor');
function fit() {
  const W = innerWidth, H = innerHeight, k = Math.min(W / 1920, H / 1080), x = (W - 1920 * k) / 2, y = (H - 1080 * k) / 2;
  stage.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  floor.style.top = (y + 670 * k) + 'px';
  floor.querySelectorAll('i').forEach((el, i) => el.style.top = (130 + i * 120) * k + 'px');
}
addEventListener('resize', fit); fit();

// ── 고양이: WebGL 로 위(색) · 아래(투명도) 합치기 ──
const cv = $('#cat'), gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true });
const prog = (() => {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;uniform float m;void main(){v=vec2(m>0.5?1.0-(p.x+1.0)/2.0:(p.x+1.0)/2.0,(1.0-p.y)/2.0);gl_Position=vec4(p,0,1);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform float dim;void main(){vec3 c=texture2D(t,vec2(v.x,v.y*0.5)).rgb;float a=texture2D(t,vec2(v.x,0.5+v.y*0.5)).r;a=smoothstep(0.62,0.98,a);gl_FragColor=vec4(c*a*dim,a);}'));
  gl.linkProgram(p); gl.useProgram(p); return p;
})();
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
[gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(w => gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE));
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
const uM = gl.getUniformLocation(prog, 'm'), uDim = gl.getUniformLocation(prog, 'dim');

// 고양이 크기 (설정): 크게 · 보통 · 작게. 발이 양탄자 가운데(960, 915)에 오게
const SIZES = [['크게', 500], ['보통', 400], ['작게', 310]];
let CW = 400, CL = 760, CT = 547;
function sizeCat() {
  CW = (SIZES[S.size] || SIZES[1])[1]; CL = 960 - CW / 2; CT = 915 - CW * 0.92;
  Object.assign(cv.style, { left: CL + 'px', top: CT + 'px', width: CW + 'px', height: CW + 'px' });
  bub.style.right = (1920 - (CL + CW * 0.2)) + 'px'; bub.style.left = 'auto'; bub.style.top = (CT + CW * 0.08 - 20) + 'px';
  showProps();
}
const clipName = a => `cat_${S.kind}_${STAGES[S.stage]}_${a}`;
const vids = {};
function vid(a) {
  const n = clipName(a);
  if (!vids[n]) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = `v/${n}.mp4`; vids[n] = v }
  return vids[n];
}
let cur = null, act = 'idle', onEnd = null, dim = 1;
// 동작 틀기: idle(반기기 되풀이 구간) · sleep(처음부터 → 되풀이) · greet · bowl · churu · walk · jump(한 번 → 평소로)
function play(a, then) {
  const file = a === 'idle' ? 'greet' : a, v = vid(file), loop = LOOPS[clipName(file)];
  act = a; onEnd = then || null;
  const start = a === 'idle' && loop ? loop[0] : 0;
  const go = () => { v.currentTime = start; v.play().catch(() => {}); const sw = () => { cur = v; showProps() }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(sw) : v.addEventListener('playing', sw, { once: true }) };
  if (cur && cur !== v) cur.pause();
  v.readyState >= 1 ? go() : v.addEventListener('loadedmetadata', go, { once: true });
}
function tick() {
  if (cur && cur.readyState >= 2) {
    const loop = LOOPS[clipName(act === 'idle' ? 'greet' : act)];
    if ((act === 'idle' || act === 'sleep') && loop && cur.currentTime >= loop[1]) cur.currentTime = loop[0];
    else if (cur.ended || cur.currentTime >= cur.duration - 0.05) {
      if (act === 'idle' || act === 'sleep') cur.currentTime = 0;
      else { const f = onEnd; act = 'done'; f ? f() : rest() }
    }
    gl.viewport(0, 0, cv.width, cv.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cur);
    gl.uniform1f(uM, 0); gl.uniform1f(uDim, dim);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
const isNight = () => { const h = hour(); return h >= 23 || h < 6 };
const rest = () => play(isNight() || napUntil > Date.now() ? 'sleep' : 'idle');
let napUntil = 0;

// 밥그릇 · 츄르 그림 (영상 속 코 자리에 맞춰)
function showProps() {
  const bowl = $('#bowl'), ch = $('#churu'), n = NOSE[clipName(act)];
  const L = CL, T = CT, W = CW;
  bowl.style.display = act === 'bowl' ? 'block' : 'none';
  ch.style.display = act === 'churu' ? 'block' : 'none';
  if (act === 'bowl') { const x = n ? n[0] : .5, y = n ? n[1] : .85, bw = W * 0.42; bowl.style.width = bw + 'px'; bowl.style.left = (L + x * W - bw / 2) + 'px'; bowl.style.top = (T + y * W - bw * 0.2) + 'px' }
  if (act === 'churu' && n) { const cw = W * 0.14; ch.style.width = cw + 'px'; ch.style.left = (L + n[0] * W - cw * 0.3) + 'px'; ch.style.top = (T + n[1] * W - cw * 2.15) + 'px'; ch.style.transform = 'rotate(-160deg)' }
}

// 하트
function hearts(n = 4) {
  for (let i = 0; i < n; i++) setTimeout(() => {
    const h = document.createElement('div'); h.className = 'heart';
    h.innerHTML = '<svg width="44" height="44" viewBox="0 0 24 24" fill="#FF8FA3"><path d="M12 21s-7-4.4-9.3-8.6C1 9 3 5 6.6 5c2 0 3.4 1.2 5.4 3 2-1.8 3.4-3 5.4-3C21 5 23 9 21.3 12.4 19 16.6 12 21 12 21z"/></svg>';
    h.style.left = (CL + CW * (0.32 + Math.random() * 0.32)) + 'px'; h.style.top = (CT + CW * 0.12 + Math.random() * 50) + 'px';
    stage.appendChild(h); setTimeout(() => h.remove(), 1700);
  }, i * 180);
}
cv.addEventListener('click', () => { if (act === 'idle' || act === 'sleep') { napUntil = 0; play('greet'); hearts(3); say(pick([`${josa(S.name, '이에요', '예요')}! 반가워요`, '불렀어요?', '쓰다듬어 줘서 좋아요'])) } });

// ── 말풍선 ──
const bub = $('#bub'); let bubT;
const pick = a => a[Math.floor(Math.random() * a.length)];
function say(t, ms = 9000) {
  bub.textContent = t; bub.classList.add('show');
  
  clearTimeout(bubT); bubT = setTimeout(() => bub.classList.remove('show'), ms);
}
function chatter() {
  const h = hour(), list = today(), left = list.filter(t => !isDone(t));
  let lines;
  if (h >= 23 || h < 6) lines = ['오늘도 수고했어요', '편안한 밤 되세요', '쿨쿨…'];
  else if (!list.length) lines = ['오늘 할 일을 적어 볼까요?', '오른쪽에 할 일을 적어 주세요'];
  else if (!left.length) lines = ['오늘 할 일 다 했어요! 고마워요', '다 했어요? 최고예요', '오늘은 푹 쉬어요'];
  else lines = [`할 일 ${left.length}개 남았어요`, `${left[0].t}부터 해 볼까요?`, h < 11 ? '좋은 아침이에요' : h < 18 ? '천천히 해도 돼요' : '조금만 더 힘내요'];
  say(pick(lines));
}
setInterval(chatter, 45000); setTimeout(chatter, 2500);

// ── 할 일 ──
// {id, t, daily, day(한 번짜리: 적은 날), done: {날짜:1}}  한 번짜리는 다 할 때까지 다음 날로 넘어와요
const today = () => { const k = dkey(); return S.todos.filter(t => t.daily || t.day <= k && (!t.doneDay || t.doneDay === k)) };
const isDone = t => t.daily ? !!(t.done || {})[dkey()] : !!t.doneDay;
function renderTodo() {
  const list = today(), done = list.filter(isDone).length, el = $('#list');
  $('#cnt').textContent = `${done} / ${list.length}`;
  el.innerHTML = list.length ? '' : '<div class="empty">아래에 오늘 할 일을 적어요</div>';
  list.sort((a, b) => isDone(a) - isDone(b)).forEach(t => {
    const d = document.createElement('div'); d.className = 'td' + (isDone(t) ? ' done' : '');
    d.innerHTML = `<button class="ck${isDone(t) ? ' on' : ''}" aria-label="체크"></button><span class="t"></span>${t.daily ? '<span class="rep">매일</span>' : ''}<button class="x" aria-label="지우기">×</button>`;
    d.querySelector('.t').textContent = t.t;
    d.querySelector('.ck').onclick = () => toggle(t);
    d.querySelector('.x').onclick = () => { S.todos = S.todos.filter(x => x !== t); save(); renderTodo() };
    el.appendChild(d);
  });
}
function toggle(t) {
  const k = dkey(), was = isDone(t);
  if (t.daily) { t.done = t.done || {}; was ? delete t.done[k] : t.done[k] = 1 } else t.doneDay = was ? null : k;
  if (!was) {
    S.paid[k] = S.paid[k] || [];
    if (!S.paid[k].includes(t.id) && S.paid[k].length < 10) { S.paid[k].push(t.id); S.churu++ }
    const left = today().filter(x => !isDone(x)).length;
    napUntil = 0; play('greet'); hearts();
    if (!left) { if (!S.paid[k].includes('all')) { S.paid[k].push('all'); S.churu += 3 } say('오늘 할 일 다 했어요! 츄르 3개 더 받았어요'); }
    else say(pick(['잘했어요!', '하나 끝! 반가워요', `츄르 하나 받았어요. ${left}개 남았어요`]));
  }
  for (const d in S.paid) if (d < dkey(new Date(Date.now() - 7 * 864e5))) delete S.paid[d];
  save(); renderTodo(); renderCard();
}
$('#add').onsubmit = e => {
  e.preventDefault(); const t = $('#addT').value.trim(); if (!t) return;
  S.todos.push({ id: uid(), t, daily: $('#addD').checked, day: dkey() }); $('#addT').value = ''; save(); renderTodo();
};

// ── 날짜 카드 ──
const W_KO = ['일', '월', '화', '수', '목', '금', '토'];
function nearestDday() {
  const now = new Date(dkey() + 'T00:00:00'); let best = null;
  for (const d of S.ddays) {
    let t = new Date(d.date + 'T00:00:00');
    if (d.yearly) { t.setFullYear(now.getFullYear()); if (t < now) t.setFullYear(now.getFullYear() + 1) }
    const n = Math.round((t - now) / 864e5); if (n < 0) continue;
    if (!best || n < best.n) best = { n, t: d.t };
  }
  return best;
}
const ICON = {
  sun: '<svg width="30" height="30" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#FFC93C"/><g stroke="#FFC93C" stroke-width="2" stroke-linecap="round"><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g></svg>',
  cloud: '<svg width="32" height="30" viewBox="0 0 26 24"><path d="M7 19h12a4.5 4.5 0 0 0 .4-9A6 6 0 0 0 8 9.5 4.8 4.8 0 0 0 7 19z" fill="#B9C7D2"/></svg>',
  part: '<svg width="32" height="30" viewBox="0 0 26 24"><circle cx="9" cy="8" r="4.5" fill="#FFC93C"/><path d="M9 20h11a4 4 0 0 0 .3-8A5.5 5.5 0 0 0 10 11.5 4.3 4.3 0 0 0 9 20z" fill="#C9D5DE"/></svg>',
  rain: '<svg width="32" height="30" viewBox="0 0 26 24"><path d="M7 15h12a4.5 4.5 0 0 0 .4-9A6 6 0 0 0 8 5.5 4.8 4.8 0 0 0 7 15z" fill="#9FB1C0"/><path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3" stroke="#5AA9D6" stroke-width="2" stroke-linecap="round"/></svg>',
  snow: '<svg width="32" height="30" viewBox="0 0 26 24"><path d="M7 15h12a4.5 4.5 0 0 0 .4-9A6 6 0 0 0 8 5.5 4.8 4.8 0 0 0 7 15z" fill="#B9C7D2"/><g fill="#8ED8EC"><circle cx="9" cy="19" r="1.5"/><circle cx="13" cy="21" r="1.5"/><circle cx="17" cy="19" r="1.5"/></g></svg>',
  fog: '<svg width="32" height="30" viewBox="0 0 26 24" stroke="#B9C7D2" stroke-width="2.4" stroke-linecap="round"><path d="M4 9h18M6 13h14M4 17h18"/></svg>',
  churu: '<svg width="20" height="34" viewBox="0 0 12 24" style="transform:rotate(-20deg)"><rect x="1" y="1" width="10" height="22" rx="5" fill="#fff" stroke="#E0A06A" stroke-width="1.5"/><rect x="1" y="12" width="10" height="11" rx="5" fill="#F0A04B"/></svg>',
};
let wx = null;
function wxText(c) {
  if (c === 0) return ['맑음', 'sun']; if (c <= 2) return ['구름 조금', 'part']; if (c === 3) return ['흐림', 'cloud'];
  if (c === 45 || c === 48) return ['안개', 'fog']; if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['눈', 'snow'];
  if (c >= 95) return ['뇌우', 'rain']; return ['비', 'rain'];
}
async function loadWx() {
  const c = CITIES.find(x => x[0] === S.city) || CITIES[0];
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c[1]}&longitude=${c[2]}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FSeoul&forecast_days=1`);
    const j = await r.json(); wx = { t: Math.round(j.current.temperature_2m), c: j.current.weather_code, lo: Math.round(j.daily.temperature_2m_min[0]), hi: Math.round(j.daily.temperature_2m_max[0]) };
  } catch { wx = null }
  renderCard();
}
function renderCard() {
  const d = new Date();
  $('#dNum').textContent = d.getDate(); $('#dSub').textContent = `${d.getMonth() + 1}월 · ${W_KO[d.getDay()]}`;
  if (wx) { const [t, i] = wxText(wx.c); $('#wx').innerHTML = `${ICON[i]} ${wx.t}° ${t} <small>${wx.lo}° / ${wx.hi}° · ${S.city}</small>` }
  else $('#wx').innerHTML = `<small>${S.city} 날씨를 받지 못했어요</small>`;
  const dd = nearestDday();
  $('#dd').style.display = dd ? '' : 'none';
  if (dd) $('#dd').textContent = `${dd.t} ${dd.n ? 'D-' + dd.n : 'D-day'}`;
  $('#ch').innerHTML = `${ICON.churu} ${S.churu} 츄르 <small style="margin-left:auto">${S.name} · ${STAGE_NAME[S.stage].split(' ')[0]}</small>`;
  $('#cChuru').disabled = S.churu < 1;
}

// ── 아래 단추 ──
$('#cBowl').onclick = () => { napUntil = 0; play('bowl'); say(pick(['냠냠, 맛있어요', '밥 고마워요!'])) };
$('#cChuru').onclick = () => { if (S.churu < 1) return; S.churu--; save(); renderCard(); napUntil = 0; play('churu'); hearts(2); say('츄르다! 최고예요') };
$('#cSleep').onclick = () => { napUntil = Date.now() + 20 * 60e3; play('sleep'); say('조금만 잘게요', 5000) };
$('#cGreet').onclick = () => { napUntil = 0; play('greet'); hearts(3); say(pick(['반가워요!', '오늘도 같이 있어요'])) };
$('#cWalk').onclick = () => { napUntil = 0; play('walk'); say('방을 한 바퀴 돌아요', 5000) };

// ── 낮 · 저녁 · 밤 ──
function sky() {
  const h = hour(), win = $('#win'), night = h >= 19.5 || h < 6;
  const col = h < 6 ? '#22345A' : h < 8 ? '#F6D2B5' : h < 17 ? '#BFE6F3' : h < 19.5 ? '#F2B996' : '#22345A';
  win.style.background = col;
  win.querySelector('.moon').style.opacity = night ? 1 : 0;
  win.querySelectorAll('.star').forEach(s => s.style.opacity = night ? .9 : 0);
  document.body.style.setProperty('--wall', night ? '#8FA3B6' : h >= 17 ? '#E9E3DA' : '#DCEFF6');
  document.body.style.setProperty('--floor', night ? '#9A8063' : '#DDB98C');
  stage.querySelectorAll('img').forEach(i => i.style.filter = night ? 'brightness(.78)' : '');
  dim = night ? 0.82 : 1;
  if (dkey() !== lastDay) { lastDay = dkey(); renderTodo(); renderCard(); loadWx() }
  if (isNight() && act === 'idle') play('sleep');
  if (!isNight() && act === 'sleep' && napUntil < Date.now()) play('idle');
}
let lastDay = dkey();
for (let i = 0; i < 14; i++) { const s = document.createElement('i'); s.className = 'star'; s.style.left = Math.random() * 340 + 'px'; s.style.top = Math.random() * 200 + 'px'; $('#win').appendChild(s) }
setInterval(sky, 60e3);

// ── 설정 ──
function renderSet() {
  $('#pKind').innerHTML = ''; KINDS.forEach(([id, n]) => { const b = document.createElement('button'); b.textContent = n; b.className = id === S.kind ? 'on' : ''; b.onclick = () => { S.kind = id; save(); renderSet(); renderCard(); rest() }; $('#pKind').appendChild(b) });
  $('#pStage').innerHTML = ''; STAGE_NAME.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.className = i === S.stage ? 'on' : ''; b.onclick = () => { S.stage = i; save(); renderSet(); renderCard(); rest() }; $('#pStage').appendChild(b) });
  $('#pSize').innerHTML = ''; SIZES.forEach(([n], i) => { const b = document.createElement('button'); b.textContent = n; b.className = i === S.size ? 'on' : ''; b.onclick = () => { S.size = i; save(); renderSet(); sizeCat() }; $('#pSize').appendChild(b) });
  $('#pName').value = S.name;
  $('#pCity').innerHTML = CITIES.map(c => `<option${c[0] === S.city ? ' selected' : ''}>${c[0]}</option>`).join('');
  $('#pWall').checked = S.wall; document.body.classList.toggle('wall', S.wall);
  $('#ddList').innerHTML = S.ddays.length ? '' : '<p>아직 없어요</p>';
  S.ddays.forEach(d => { const r = document.createElement('div'); r.className = 'dd'; r.innerHTML = `<span></span><small style="color:#6B7480">${d.date}${d.yearly ? ' · 해마다' : ''}</small><button aria-label="지우기">×</button>`; r.querySelector('span').textContent = d.t; r.querySelector('button').onclick = () => { S.ddays = S.ddays.filter(x => x !== d); save(); renderSet(); renderCard() }; $('#ddList').appendChild(r) });
}
$('#pName').onchange = e => { S.name = e.target.value.trim() || '모찌'; save(); renderCard() };
$('#pCity').onchange = e => { S.city = e.target.value; save(); loadWx() };
$('#pWall').onchange = e => { S.wall = e.target.checked; save(); renderSet() };
$('#ddAdd').onsubmit = e => { e.preventDefault(); const t = $('#ddT').value.trim(), d = $('#ddD').value; if (!t || !d) return; S.ddays.push({ t, date: d, yearly: $('#ddY').checked }); $('#ddT').value = ''; save(); renderSet(); renderCard() };
$('#gear').onclick = () => { renderSet(); $('#set').classList.add('open') };
$('#setX').onclick = () => $('#set').classList.remove('open');
addEventListener('keydown', e => { if (e.key === 'Escape') $('#set').classList.remove('open') });

// 보기용 ?demo (저장하지 않아요)
if (q.has('demo')) {
  const k = dkey(); S.todos = [{ id: 'a', t: '물 마시기', daily: true, day: k, done: { [k]: 1 } }, { id: 'b', t: '수업 자료 보내기', day: k, doneDay: k }, { id: 'c', t: '책 20쪽 읽기', day: k }, { id: 'd', t: '분리수거', day: k }];
  S.ddays = [{ t: '엄마 생일', date: dkey(new Date(Date.now() + 2 * 864e5)), yearly: true }]; S.churu = 24;
  localStorage.setItem = () => {};
}
// ── 로그인 · 처음 화면 ──
// 처음 들어온 날만 반반 카드(왼쪽 설명 · 오른쪽 로그인). '로그인 없이 쓰기'나 로그인하면 다시 안 떠요. 로그인은 설정 맨 위에서도
let me = null, firstAuth = true;
const gate = $('#gate');
function fitGate() { const k = Math.min(1, innerWidth / 1340, innerHeight / 800); gate.querySelector('.gc').style.transform = `scale(${k})` }
addEventListener('resize', fitGate);
function renderAcct() {
  $('#acctIn').style.display = me ? 'none' : '';
  $('#acct').innerHTML = me ? `<div class="acct"><span>${kindName(kindOf(me))} 로그인${me.displayName ? ' · ' : ''}<b style="font-weight:400"></b></span><button id="out">로그아웃</button></div><p style="margin-top:6px">아이폰 앱과 할 일 이어 보기는 앱 업데이트(1.1) 뒤에 열려요.</p>` : '';
  if (me) { $('#acct b').textContent = me.displayName || ''; $('#out').onclick = () => signOutNow() }
}
document.querySelectorAll('[data-login]').forEach(b => b.onclick = async () => {
  const inGate = !!b.closest('#gate'), err = inGate ? $('#gErr') : $('#sErr');
  document.querySelectorAll('[data-login]').forEach(x => x.disabled = true); err.textContent = '';
  err.textContent = await signIn(b.dataset.login, inGate ? $('#keep').checked : true);
  document.querySelectorAll('[data-login]').forEach(x => x.disabled = false);
});
$('#skip').onclick = () => { S.intro = 1; save(); gate.classList.remove('open'); setTimeout(() => { play('greet'); hearts(3); say('반가워요! 오른쪽에 오늘 할 일을 적어 봐요') }, 300) };
watch(u => {
  const was = me; me = u; renderAcct();
  if (u) {
    if (gate.classList.contains('open') || (!was && !firstAuth)) { gate.classList.remove('open'); S.intro = 1; save(); play('greet'); hearts(4); say(`${u.displayName ? u.displayName.split(' ')[0] + '님 ' : ''}반가워요! 아이폰과 이어 보기는 곧 열려요`) }
  } else if (firstAuth && !S.intro && !q.has('demo') && !q.has('nogate')) { fitGate(); gate.classList.add('open') }
  firstAuth = false;
});
// ── 시작 ──
sizeCat(); renderTodo(); renderCard(); renderSet(); sky(); loadWx(); setInterval(loadWx, 30 * 60e3);
rest();
document.addEventListener('visibilitychange', () => { if (!document.hidden && cur) cur.play().catch(() => {}) });
window.__desk = { S, play };
