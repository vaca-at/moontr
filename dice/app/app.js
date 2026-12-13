/* 똑똑한판 웹판 — 화면: 홈 · 놀이 화면 틀 · 결과 카드 · 설정 · 캐릭터 · 뱃지 · 문의하기 · 사용 설명서
   (HomeView.swift · Design.swift · Settings.swift · Look.swift · Badges.swift · HowTo.swift · HelpChat.swift 를 옮김) */
'use strict';
const { h } = K;
const app = document.getElementById('app');
let current = null;   // 지금 화면 { el, destroy }
let lastCtx = null;   // 점검용 (window.__dice.ctx)

/* ---------- 창 (시트) ---------- */
function sheet({ title, body, tall = false, cls = '', onClose, head = true }) {
  const wrap = h('div', { class: 'sheet-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': title || '' });
  const sh = h('div', { class: 'sheet ' + (tall ? 'tall ' : '') + cls });
  const closeBtn = h('button', { class: 'sqbtn board', type: 'button', 'aria-label': '닫기', html: K.icon('x') });
  sh.append(h('div', { class: 'grab' }));
  if (head) sh.append(h('div', { class: 'sheet-head' }, h('h2', { text: title }), closeBtn));
  if (body) sh.append(body);
  wrap.append(sh);
  document.body.append(wrap);
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('on')));
  let done = false;
  const close = () => {
    if (done) return; done = true;
    wrap.classList.remove('on'); S.play('tap');
    setTimeout(() => wrap.remove(), 340); document.removeEventListener('keydown', onKey);
    onClose && onClose();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  closeBtn.onclick = close;
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  return { wrap, sheet: sh, close };
}
/** 묻는 창 (지우기 같은 것) */
function ask({ title, text, yes, no = '그대로 두기', danger = true, onYes }) {
  const wrap = h('div', { class: 'center-wrap', role: 'alertdialog', 'aria-label': title });
  const close = () => wrap.remove();
  wrap.append(h('div', { class: 'ask board' }, h('b', { text: title }), text ? h('p', { text }) : null,
    K.btn(yes, () => { close(); onYes(); }, { color: danger ? P.red : P.green }), K.btn(no, close, { light: true })));
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  document.body.append(wrap);
}

/* ---------- 뱃지 알림 (위에서 톡) ---------- */
const toast = h('div', { class: 'toast', 'aria-live': 'polite' });
document.body.append(toast);
let toastT = 0;
window.addEventListener('dice:badge', (e) => {
  const b = e.detail[0]; if (!b) return;
  K.clear(toast).append(Badges.medal(b, 40), h('div', null, h('small', { text: '뱃지를 받았어요!' }), h('b', { text: b.name })));
  toast.classList.add('on'); S.play('win');
  clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 2600);
  if (current && current.onBadge) current.onBadge();
});

/* ---------- 오늘은 여기까지 (청소년 하루 한 시간) ---------- */
let restEl = null;
function syncRest() {
  if (Clock.locked && !restEl) {
    const ph = h('div', { class: 'ph' }, K.pic('x_boss')); ph.firstChild.style.cssText = 'position:absolute;inset:6%';
    restEl = h('div', { class: 'rest' }, h('div', { class: 'card glass' }, ph, h('b', { text: '오늘은 여기까지!' }),
      h('p', { html: '하루 한 시간 잘 놀았어요.<br>사장님이랑 AI 똑봇도 이제 쉬어요.<br>내일 또 봐요.' }), h('small', { text: '내일 0시에 다시 열려요' })));
    document.body.append(restEl);
  } else if (!Clock.locked && restEl) { restEl.remove(); restEl = null; }
}
window.addEventListener('dice:lock', syncRest);

/* ---------- 결과 카드 + 색종이 ---------- */
function burst(host) {
  const cv = h('canvas', { class: 'burst' }); host.append(cv);
  const r = host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = host.clientWidth, H = host.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const c = cv.getContext('2d'); c.scale(dpr, dpr);
  const bits = Array.from({ length: 46 }, (_, i) => ({ x: 0.3 + Math.random() * 0.4, vx: -260 + Math.random() * 520, vy: -620 + Math.random() * 300, c: P.all[i % 8].b, r: Math.random() * 6 }));
  const t0 = performance.now();
  const loop = (now) => {
    const t = (now - t0) / 1000; c.clearRect(0, 0, W, H);
    if (t > 2.2 || !cv.isConnected) { cv.remove(); return; }
    for (const b of bits) {
      const x = b.x * W + b.vx * t, y = H * 0.45 + b.vy * t + 620 * t * t;
      c.save(); c.translate(x, y); c.rotate(b.r + t * 7); c.globalAlpha = Math.max(0, 1 - t / 2.2); c.fillStyle = b.c;
      c.beginPath(); c.roundRect ? c.roundRect(-4, -7, 8, 14, 2) : c.rect(-4, -7, 8, 14); c.fill(); c.restore();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop); void r;
}
function resultCard(host, gameId, o) {
  const win = o.win !== false;
  const ov = h('div', { class: 'overlay' });
  const card = h('div', { class: 'result board' });
  if (o.stars != null) card.append(h('div', { class: 'stars', html: [0, 1, 2].map((i) => K.star(i < o.stars, i === 1)).join('') }));
  card.append(h('h2', { text: o.title }), h('div', { class: 'det', text: o.detail || '' }));
  // 끝나자마자 내 최고 · 놀이한 판 (전체 순위는 아이폰 Game Center 에만 있어요)
  if (Records.spec[gameId]) {
    const rec = Records.text(gameId) || '–', n = GameStore.counts[gameId] || 0;
    const pill = (l, v, c, sub) => h('div', { class: 'pill', style: { background: P.a(c.l, 0.22) } }, h('div', { class: 'l', text: l }), h('div', { class: 'v', text: v, style: { color: c.e } }), sub ? h('div', { class: 'l', text: sub }) : null);
    card.append(h('div', { class: 'rec' }, pill('내 최고', rec, P.red), pill('놀이한 판', (n + 1) + '판', P.blue, '이 기기')));
  }
  const close = () => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 200); };
  const btns = h('div', { class: 'btns' }, K.btn(o.primary || '한 판 더', () => { close(); o.onPrimary && o.onPrimary(); }, { color: win ? P.green : P.orange }));
  if (o.secondary) btns.append(K.btn(o.secondary, () => { close(); o.onSecondary && o.onSecondary(); }, { light: true }));
  card.append(btns); ov.append(card); host.append(ov);
  requestAnimationFrame(() => requestAnimationFrame(() => { ov.classList.add('on'); if (win) burst(ov); }));
  S.play(win ? 'win' : 'lose');
  GameStore.addCount(gameId);
  setTimeout(() => Badges.check(), 600);
  return { el: ov, close };
}

/* ---------- 놀이 방법 카드 · 똑봇 말풍선 ---------- */
function howToCard(g, onClose) {
  const hw = HowTo.of(g.id);
  const wrap = h('div', { class: 'overlay on', style: 'z-index:45' });
  const card = h('div', { class: 'howto board' });
  card.append(h('div', { class: 'hd' }, h('img', { src: 'img/g_' + g.id + '.png', alt: '' }), h('div', null, h('b', { text: g.name }), hw ? h('small', { text: '키우는 힘 · ' + hw.brain }) : null)));
  if (hw) {
    card.append(h('div', { class: 'goal', text: hw.goal }));
    hw.steps.forEach((s, i) => card.append(h('div', { class: 'step' }, h('i', { text: String(i + 1), style: { background: [P.red, P.green, P.blue][i % 3].b } }), h('span', { text: s }))));
    card.append(h('div', { class: 'tip', html: K.icon('bulb') }, h('span', { text: hw.tip })));
  }
  const close = () => { wrap.remove(); U.set('how_' + g.id, true); S.play('pop'); onClose && onClose(); };
  card.append(K.btn('알겠어요, 시작!', close, { color: P.green }));
  wrap.append(card);
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  return wrap;
}
function tipBubble(g, onDone) {
  const hw = HowTo.of(g.id);
  const lines = hw ? [hw.goal, ...hw.steps] : [g.name + ', 같이 해 봐요!'];
  let i = 0;
  const wrap = h('div', { class: 'tip-wrap' });
  const bot = h('div', { class: 'bot' }, K.pic('x_bot')); bot.firstChild.style.cssText = 'position:absolute;inset:0';
  const cnt = h('span'), line = h('div', { class: 'line' });
  const skip = h('button', { class: 'skip', type: 'button', text: '건너뛰기' });
  const next = h('button', { class: 'cap-btn', type: 'button' });
  const bub = h('div', { class: 'bubble' }, h('div', { class: 'top' }, h('b', { text: 'AI 똑봇' }), cnt), line, h('div', { class: 'acts' }, skip, h('span'), next));
  wrap.append(h('div', { class: 'tip-in' }, bot, bub));
  const draw = () => {
    const last = i >= lines.length - 1;
    cnt.textContent = `${i + 1} / ${lines.length}`; line.textContent = lines[i]; K.restartAnim(line, 'line');
    skip.style.visibility = last ? 'hidden' : 'visible';
    next.textContent = last ? '시작!' : '다음';
    const c = last ? P.green : P.teal; next.style.setProperty('--b', c.b); next.style.setProperty('--e', c.e);
  };
  const done = () => { wrap.remove(); onDone(); };
  const adv = () => { S.play('tap'); if (i < lines.length - 1) { i++; draw(); } else done(); };
  next.onclick = (e) => { e.stopPropagation(); adv(); };
  skip.onclick = (e) => { e.stopPropagation(); done(); };
  bub.onclick = (e) => e.stopPropagation();
  wrap.onclick = adv;
  draw();
  return wrap;
}

/* ---------- 놀이 화면 틀: 위 막대 + 놀이 ---------- */
function gameScreen(g) {
  const el = h('div', { class: 'screen game' });
  const back = h('button', { class: 'sqbtn board', type: 'button', 'aria-label': '뒤로', html: K.icon('back') });
  const menuBtn = h('button', { class: 'sqbtn board', type: 'button', 'aria-label': '메뉴', html: K.icon('menu'), style: 'position:relative' });
  const teenBadge = h('span', { class: 'menu-badge' });
  const top = h('div', { class: 'game-top' }, back, h('div', { class: 'ttl' }, h('b', { text: g.name }), h('small', { text: g.line })), menuBtn);
  const stage = h('div', { class: 'game-stage' });
  const scaler = h('div', { class: 'game-scale' });
  stage.append(scaler); el.append(top, stage);

  // 아이패드 · 넓은 화면: 휴대폰 크기로 그린 뒤 그대로 키워요 (PadScale)
  const lay = () => {
    const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
    const k = Math.max(1, Math.min(1.7, W / 600, H / 780));
    scaler.style.width = W / k + 'px'; scaler.style.height = H / k + 'px'; scaler.style.transform = `scale(${k})`;
  };
  const ro = new ResizeObserver(lay); ro.observe(stage);
  // 위 막대도 같은 배율로 (아이패드에서 판만 커지고 단추가 작아 보이지 않게)
  const layTop = () => { top.style.zoom = String(Math.max(1, Math.min(1.7, window.innerWidth / 600, window.innerHeight / 860))); };
  layTop(); window.addEventListener('resize', layTop);

  let ctx = null;
  const mount = () => {
    if (ctx) ctx._destroy();
    K.clear(scaler);
    const body = h('div', { class: 'game-body' });
    scaler.append(body);
    const cleanups = [];
    ctx = {
      id: g.id, game: g, root: body, stage: scaler, alive: true,
      onDestroy(fn) { cleanups.push(fn); },
      after(ms, fn) { const t = setTimeout(() => { if (ctx2.alive) fn(); }, ms); cleanups.push(() => clearTimeout(t)); return t; },
      every(ms, fn) { const t = setInterval(() => { if (ctx2.alive) fn(); }, ms); cleanups.push(() => clearInterval(t)); return t; },
      /** 매 장면 fn(dt초, 지금ms). fn 이 false 를 돌려주면 멈춰요. 돌려주는 함수로 멈출 수도 있어요 */
      frame(fn) {
        let last = performance.now(), on = true, id = 0;
        const loop = (now) => { if (!on || !ctx2.alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (fn(dt, now) === false) { on = false; return; } id = requestAnimationFrame(loop); };
        id = requestAnimationFrame(loop);
        const stop = () => { on = false; cancelAnimationFrame(id); }; cleanups.push(stop); return stop;
      },
      listen(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); cleanups.push(() => t.removeEventListener(ev, fn, opt)); },
      sleep(ms) { return new Promise((r) => ctx2.after(ms, r)); },
      result(o) { return resultCard(scaler, g.id, o); },
      restart() { mount(); },
      report() {},   // 아이폰은 Game Center 순위표에 올려요. 웹판은 이 기기 기록만
      _destroy() { ctx2.alive = false; cleanups.splice(0).forEach((f) => { try { f(); } catch (e) { console.error(e); } }); },
    };
    const ctx2 = ctx; lastCtx = ctx;
    try { Dice.games[g.id](ctx); } catch (e) { console.error(e); body.append(h('div', { class: 'hint', text: '이 놀이를 여는 중에 문제가 생겼어요. 새로 고침해 주세요.' })); }
  };

  let howEl = null, tipEl = null;
  const openHow = () => { if (howEl) return; howEl = howToCard(g, () => { howEl = null; }); scaler.append(howEl); };
  back.onclick = () => { S.play('tap'); showHome(); };
  menuBtn.onclick = () => gameMenu(menuBtn, g, openHow);
  const syncTeen = () => { if (Clock.isTeen) { teenBadge.textContent = Clock.minutesLeft; if (!teenBadge.isConnected) menuBtn.append(teenBadge); } else teenBadge.remove(); };
  syncTeen();
  window.addEventListener('dice:clock', syncTeen);
  const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.sheet-wrap,.pop-wrap,.center-wrap')) { if (howEl) { howEl.remove(); howEl = null; } else showHome(); } };
  document.addEventListener('keydown', onKey);

  S.setTheme(g.id); Clock.current = g.id;
  const enteredAt = Date.now(), counts0 = GameStore.counts[g.id] || 0;
  requestAnimationFrame(() => {
    lay(); mount();
    // 처음 여는 놀이는 AI 똑봇이 말풍선으로 한 번 알려 줘요. 닫으면 놀이를 새로 시작해요 (시간 놀이의 시계도 그때부터)
    if (!U.bool('tip_' + g.id) && !/[?&]notip/.test(location.search)) {
      tipEl = tipBubble(g, () => { U.set('tip_' + g.id, true); tipEl = null; S.play('pop'); mount(); });
      scaler.append(tipEl);
    }
  });
  return {
    el, destroy() {
      ro.disconnect(); window.removeEventListener('resize', layTop); if (ctx) ctx._destroy();
      window.removeEventListener('dice:clock', syncTeen); document.removeEventListener('keydown', onKey);
      S.setTheme('home'); Clock.current = null;
      // 결과 카드 없이 나가도 30초 넘게 놀았으면 한 판으로 세요
      if ((GameStore.counts[g.id] || 0) === counts0 && Date.now() - enteredAt > 30000) GameStore.addCount(g.id);
    },
  };
}

/** 놀이 화면 ☰ 메뉴: 놀이 방법 · AI 똑봇 실력 · 효과음 · 배경 음악 · 진동 · 사용 설명서 · 설정 */
function gameMenu(anchor, g, openHow) {
  const wrap = h('div', { class: 'pop-wrap' });
  const m = h('div', { class: 'popmenu', role: 'menu' });
  const close = () => wrap.remove();
  const item = (icon, label, fn, right) => { const b = h('button', { class: 'mi', type: 'button', role: 'menuitem', html: K.icon(icon) }, h('span', { class: 'grow', text: label }), right || null); b.onclick = () => { S.play('tap'); fn(b); }; return b; };
  const toggle = (icon, label, key, after) => {
    const sw = h('span', { class: 'sw mini-sw' + (U.bool(key, true) ? ' on' : '') });
    return item(icon, label, () => { const v = !U.bool(key, true); U.set(key, v); sw.classList.toggle('on', v); after && after(v); }, sw);
  };
  m.append(item('question', '놀이 방법', () => { close(); openHow(); }));
  if (AILevel.games.has(g.id)) {
    const lab = h('span', { class: 'grow', text: 'AI 똑봇 실력' });
    m.append(h('div', { class: 'mi', html: K.icon('cpu') }, lab));
    const lv = h('div', { class: 'lv' });
    const draw = () => { K.clear(lv); AILevel.names.forEach((n, i) => { const b = h('button', { type: 'button', class: AILevel.of(g.id) === i ? 'on' : '', text: n }); b.onclick = () => { U.set('ai_' + g.id, i); S.play('tap'); draw(); }; lv.append(b); }); };
    draw(); m.append(lv);
  }
  m.append(h('hr'));
  m.append(toggle('speaker', '효과음', 'sfxOn', (v) => v && S.play('tick')));
  m.append(toggle('music', '배경 음악', 'bgmOn', () => S.syncMusic()));
  m.append(toggle('vibrate', '진동', 'hapticsOn'));
  m.append(h('hr'));
  m.append(item('book', '사용 설명서', () => { close(); openManual(); }));
  m.append(item('gear', '설정', () => { close(); openSettings(); }));
  if (Clock.isTeen) m.append(h('div', { class: 'note', text: `오늘 ${Clock.minutesLeft}분 남았어요` }));
  wrap.append(m);
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  document.body.append(wrap);
  const r = anchor.getBoundingClientRect();
  m.style.top = r.bottom + 8 + 'px'; m.style.right = Math.max(12, window.innerWidth - r.right) + 'px';
  const onKey = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
  document.addEventListener('keydown', onKey);
}

/* ---------- 홈 ---------- */
function themeTile(src, alt, t = IconTheme.current, cls = 'ic') {
  return h('div', { class: `${cls} th${t}${alt ? ' alt' : ''}` }, h('img', { src, alt: '', draggable: false}));
}
function screenTimeCard() {
  const el = h('div', { class: 'st-card glass' });
  const draw = () => {
    const st = Clock.stats(), total = st.total, goal = 3600;
    const games = Object.entries(st.byGame).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const R = 42.5, Cc = 2 * Math.PI * R, frac = Math.min(1, total / goal);
    K.clear(el);
    el.append(h('div', { class: 'ring', html: `<svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="${R}" fill="none" stroke="#E8DBCF" stroke-width="11"/>${frac > 0 ? `<circle cx="48" cy="48" r="${R}" fill="none" stroke="${total >= goal ? P.red.b : P.green.b}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${Cc * frac} ${Cc}"/>` : ''}</svg>` },
      h('div', { class: 'c' }, h('small', { text: '오늘' }), h('b', { text: hm(total), style: total >= 3600 ? 'font-size:18px' : '' }))));
    const list = h('div', { class: 'st-list' }, h('div', { class: 'cap', text: '오늘 똑똑한판 사용 시간' }));
    if (!games.length) list.append(h('div', { class: 'st-row', style: 'color:rgba(43,38,34,.6)', text: '아직 안 놀았어요' }));
    games.forEach(([id, s], k) => list.append(h('div', { class: 'st-row' }, h('i', { style: { background: [P.red.b, P.blue.b, P.yellow.b][k % 3] } }), h('span', { text: GAMES.byId(id)?.name || id }), h('em', { text: hm(Math.max(60, s)) }))));
    list.append(h('div', { class: 'st-say', text: say(st) }));
    el.append(list);
  };
  const say = (st) => {
    const used = Math.floor(st.total / 60);
    if (Clock.isTeen) return used >= 60 ? '오늘은 다 놀았어요. 내일 또 만나요' : `60분 중 ${60 - used}분 남았어요`;
    if (used >= 60) return '한 시간 채웠어요! 잠깐 쉬어 갈까요?';
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yUsed = Math.floor(U.int('used-' + today(y)) / 60);
    if (used === 0) return '오늘도 머리 쓰는 놀이 한 판 어때요?';
    if (yUsed > 0 && used > yUsed) return `어제보다 ${used - yUsed}분 더 놀았어요`;
    return '하루 한 시간, 머리가 말랑해져요';
  };
  draw(); el.redraw = draw;
  return el;
}
/** 처음: 태어난 해 — 덮개 없이 홈 안 작은 카드로 (고르기 전에도 모든 놀이를 할 수 있어요) */
function ageCard(onDone) {
  const now = new Date().getFullYear();
  const sel = h('select', { class: 'sel', 'aria-label': '태어난 해' });
  sel.append(h('option', { value: '', text: '태어난 해', disabled: true }));
  for (let y = now; y >= 1940; y--) sel.append(h('option', { value: String(y), text: y + '년' }));
  sel.value = String(now - 15);
  const b1 = h('div', null, K.pic('x_boss')), b2 = h('div', { class: 'alt' }, K.pic('x_bot'));
  b1.firstChild.style.cssText = b2.firstChild.style.cssText = 'position:absolute;inset:4%';
  const save = K.btn('시작하기', () => { Clock.birthYear = Number(sel.value); onDone(); }, { color: P.orange, cls: 'slim', style: { flex: '0 0 120px' } });
  return h('div', { class: 'age-card glass' }, h('div', { class: 'pics' }, b1, b2),
    h('div', { class: 'txt' }, h('b', { text: '태어난 해를 알려 주세요' }), h('small', { text: '만 19세 미만은 하루 1시간까지 놀 수 있어요. 이 브라우저에만 적어요.' })),
    h('div', { class: 'act' }, sel, save));
}

function homeScreen() {
  const el = h('div', { class: 'screen home' });
  let editing = false;
  const badgeBtn = h('button', { class: 'badge-btn board', type: 'button', 'aria-label': '뱃지', html: K.icon('medal') }, h('span', { text: String(Badges.count) }));
  const gear = h('button', { class: 'sqbtn board', type: 'button', 'aria-label': '설정', html: K.icon('gear') });
  const doneBtn = h('button', { class: 'done', type: 'button', text: '완료', style: 'display:none' });
  el.append(h('div', { class: 'home-top' }, h('h1', { text: '똑똑한판' }), doneBtn, badgeBtn, gear));
  badgeBtn.onclick = () => { S.play('tap'); openBadges(); };
  gear.onclick = () => { S.play('tap'); openSettings(); };

  const scroll = h('div', { class: 'home-scroll' });
  const inner = h('div', { class: 'home-inner' });
  const cols = h('div', { class: 'home-cols' });
  const side = h('div', { class: 'home-side' });
  const st = screenTimeCard();
  side.append(st);
  if (!Clock.birthYear) { const ac = ageCard(() => { ac.remove(); st.redraw(); syncRest(); }); side.append(ac); }

  // 놀이 칸
  const box = h('div', { class: 'games glass' });
  const sortBtn = h('button', { class: 'sort-btn', type: 'button', 'aria-label': '놀이 순서 바꾸기' });
  const grid = h('div', { class: 'grid' });
  box.append(h('div', { class: 'games-head' }, h('span', { text: `놀이 ${GAMES.length}가지` }), sortBtn), grid);
  cols.append(side, box); inner.append(cols); scroll.append(inner); el.append(scroll);

  const ordered = () => {
    if (U.bool('gameSort') && !editing) return GameStore.often;
    const ids = U.str('gameOrder').split(',').filter(Boolean);
    const known = ids.map((id) => GAMES.byId(id)).filter(Boolean);
    return [...known, ...GAMES.filter((g) => !known.includes(g))];
  };
  const tile = (g) => {
    const idx = GAMES.indexOf(g);
    const t = h('div', { class: 'tile', role: 'button', tabindex: '0', 'aria-label': g.name, 'data-id': g.id });
    const rec = Records.text(g.id);
    t.append(themeTile(IconTheme.icon(g.id), idx % 2 === 1), h('div', { class: 'nm', text: g.name }), h('div', { class: 'rc' + (rec ? ' has' : ''), text: rec || '첫 판' }));
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(g); } });
    return t;
  };
  const drawGrid = () => {
    K.clear(grid); ordered().forEach((g) => grid.append(tile(g)));
    sortBtn.innerHTML = K.icon('sort') + `<span>${U.bool('gameSort') ? '많이 한 순서' : '내가 정한 순서'}</span>`;
  };
  drawGrid();

  // 순서: 내가 정한 순서 · 많이 한 순서 · 처음 순서로
  sortBtn.onclick = () => {
    if (editing) return;
    S.play('tap');
    const wrap = h('div', { class: 'pop-wrap' }), m = h('div', { class: 'popmenu', role: 'menu' });
    const close = () => wrap.remove();
    const it = (icon, label, on, fn) => { const b = h('button', { class: 'mi', type: 'button', html: K.icon(icon) }, h('span', { class: 'grow', text: label }), on ? h('span', { class: 'chk', html: K.icon('check') }) : null); b.onclick = () => { S.play('tap'); close(); fn(); }; return b; };
    m.append(it('hand', '내가 정한 순서', !U.bool('gameSort'), () => { U.set('gameSort', false); drawGrid(); }),
      it('flame', '많이 한 순서', U.bool('gameSort'), () => { U.set('gameSort', true); drawGrid(); }), h('hr'),
      it('undo', '처음 순서로', false, () => { U.set('gameOrder', ''); U.set('gameSort', false); drawGrid(); }),
      h('div', { class: 'note', style: 'color:var(--ink2)', text: '놀이 칸을 꾹 눌러 끌면 순서를 옮겨요' }));
    wrap.append(m); wrap.onclick = (e) => { if (e.target === wrap) close(); };
    document.body.append(wrap);
    const r = sortBtn.getBoundingClientRect(); m.style.top = r.bottom + 6 + 'px'; m.style.right = Math.max(12, window.innerWidth - r.right) + 'px';
  };

  // 꾹 눌러 끌면 순서 바꾸기 (아이폰 앱 순서 바꾸기처럼 칸이 살랑살랑)
  const setEditing = (v) => {
    editing = v; box.classList.toggle('editing', v); doneBtn.style.display = v ? '' : 'none';
    if (!v) { U.set('gameOrder', [...grid.children].map((t) => t.dataset.id).join(',')); drawGrid(); }
  };
  doneBtn.onclick = () => { S.play('tap'); setEditing(false); };
  let press = null, drag = null;
  grid.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.tile'); if (!t || e.button > 0) return;
    press = { t, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    press.timer = setTimeout(() => beginDrag(e), editing ? 120 : 450);
  });
  const beginDrag = () => {
    if (!press) return;
    if (U.bool('gameSort')) { U.set('gameOrder', GameStore.often.map((g) => g.id).join(',')); U.set('gameSort', false); drawGrid(); press.t = grid.querySelector(`[data-id="${press.t.dataset.id}"]`); }
    if (!editing) setEditing(true);
    S.play('tick');
    const t = press.t;
    const ghost = h('div', { class: 'drag-ghost' }, t.querySelector('.ic').cloneNode(true));
    ghost.style.left = press.x + 'px'; ghost.style.top = press.y + 'px';
    document.body.append(ghost); t.classList.add('dragging');
    drag = { t, ghost };
  };
  window.addEventListener('pointermove', (e) => {
    if (!press) return;
    if (!drag) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) { clearTimeout(press.timer); press.moved = true; } return; }
    drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tile');
    if (over && over !== drag.t && over.parentNode === grid) {
      const kids = [...grid.children], a = kids.indexOf(drag.t), b = kids.indexOf(over);
      grid.insertBefore(drag.t, a < b ? over.nextSibling : over); S.play('tick');
    }
  });
  const endPress = () => {
    if (!press) return;
    clearTimeout(press.timer);
    if (drag) { drag.ghost.remove(); drag.t.classList.remove('dragging'); U.set('gameOrder', [...grid.children].map((t) => t.dataset.id).join(',')); drag = null; press = null; return; }
    const p = press; press = null;
    if (p.moved) return;
    if (editing) { setEditing(false); return; }
    const g = GAMES.byId(p.t.dataset.id); if (g) start(g);
  };
  window.addEventListener('pointerup', endPress);
  window.addEventListener('pointercancel', () => { if (press) clearTimeout(press.timer); if (drag) { drag.ghost.remove(); drag.t.classList.remove('dragging'); drag = null; } press = null; });
  grid.addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });
  grid.addEventListener('contextmenu', (e) => e.preventDefault());
  scroll.addEventListener('click', (e) => { if (editing && !e.target.closest('.tile')) setEditing(false); });

  // 아래 독: 나 · 똑봇 | 최근 놀이 셋
  const dockWrap = h('div', { class: 'dock-wrap' });
  const drawDock = () => {
    K.clear(dockWrap);
    const dock = h('div', { class: 'dock glass' });
    const cell = (inner, alt, label, dot, tap) => {
      const ic = h('div', { class: 'ic ' + (alt ? 'th0 alt' : 'th0') }, inner);
      const c = h('button', { class: 'dcell', type: 'button', 'aria-label': label }, ic, h('div', { class: 'dot' + (dot ? ' on' : '') }), h('span', { class: 'tag', text: label }));
      c.addEventListener('pointerdown', () => c.classList.add('press'));
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) c.addEventListener(ev, () => c.classList.remove('press'));
      c.onclick = tap; return c;
    };
    const meName = (Look.chars.find((c) => c[0] === Look.me) || [0, '나'])[1];
    dock.append(cell(K.pic('x_boss'), false, meName, false, () => { S.play('pop'); openLook(); }));
    dock.append(cell(K.pic('x_bot'), true, 'AI 똑봇', false, () => { S.play('pop'); openLook(); }));
    dock.append(h('div', { class: 'sep' }));
    GameStore.recent.forEach((id) => {
      const g = GAMES.byId(id); if (!g) return;
      const t = themeTile(IconTheme.icon(id), false, IconTheme.current, 'x'); const img = t.firstChild; img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      const c = cell(img, false, g.name, true, () => start(g));
      c.querySelector('.ic').className = `ic th${IconTheme.current}`;
      dock.append(c);
    });
    dockWrap.append(dock);
  };
  drawDock(); el.append(dockWrap);

  const onClock = () => st.redraw();
  window.addEventListener('dice:clock', onClock);
  Badges.check();
  return {
    el,
    refresh() { drawGrid(); drawDock(); st.redraw(); badgeBtn.querySelector('span').textContent = Badges.count; },
    onBadge() { badgeBtn.querySelector('span').textContent = Badges.count; },
    destroy() { window.removeEventListener('dice:clock', onClock); window.removeEventListener('pointerup', endPress); },
  };
}
let homeScroll = 0;
function start(g) {
  GameStore.played(g.id); S.play('pop');
  showGame(g);
}

/* ---------- 화면 바꾸기 (주소 #omok 처럼, 뒤로 가기도 돼요) ---------- */
function swap(next) {
  if (current) { const s = current.el.querySelector('.home-scroll'); if (s) homeScroll = s.scrollTop; current.destroy && current.destroy(); current.el.remove(); }
  current = next; app.append(next.el);
  const s = next.el.querySelector('.home-scroll'); if (s) s.scrollTop = homeScroll;
}
function showHome(push = true) {
  if (push && location.hash) history.pushState(null, '', location.pathname + location.search);
  document.title = '똑똑한판';
  swap(homeScreen());
}
function showGame(g, push = true) {
  if (!Dice.games[g.id]) return;
  if (push) history.pushState(null, '', '#' + g.id);
  document.title = g.name + ' · 똑똑한판';
  swap(gameScreen(g));
}
window.addEventListener('popstate', () => { const g = GAMES.byId(location.hash.slice(1)); if (g && Dice.games[g.id]) showGame(g, false); else showHome(false); });

/* ---------- 설정 ---------- */
function openSettings() {
  const body = h('div', { class: 'sheet-body' });
  const group = (title, ...rows) => h('div', { class: 'group' }, h('div', { class: 'cap', text: title }), h('div', { class: 'box board', style: 'border-radius:20px' }, ...rows));
  const row = (icon, c, title, sub, trailing, tag = 'div', props = {}) => {
    const r = h(tag, { class: 'srow', ...props }, h('div', { class: 'si', style: { background: c.b }, html: K.icon(icon) }), h('div', { class: 'tx' }, h('b', { text: title }), sub ? h('small', { text: sub }) : null));
    if (trailing) r.append(trailing); return r;
  };
  const sw = (key, after) => {
    const s = h('button', { class: 'sw' + (U.bool(key, true) ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': String(U.bool(key, true)) });
    s.onclick = () => { const v = !U.bool(key, true); U.set(key, v); s.classList.toggle('on', v); s.setAttribute('aria-checked', String(v)); S.play('tap'); after && after(v); };
    return s;
  };
  const vol = (icon, label, key, d) => {
    const r = h('input', { type: 'range', min: '0', max: '1', step: '0.05', 'aria-label': label }); r.value = String(U.get(key, d));
    r.oninput = () => { U.set(key, Number(r.value)); S.applyVolumes(); };
    r.onchange = () => S.play('tap');
    return h('div', { class: 'vrow', html: K.icon(icon) }, h('span', { text: label }), r);
  };
  const go = (name = 'right') => h('span', { html: K.icon(name, 'go') });
  body.append(group('소리 · 진동',
    row('speaker', P.orange, '효과음', '누르기 · 놓기 · 이겼을 때 소리', sw('sfxOn', (v) => v && S.play('tick'))),
    row('music', P.purple, '배경 음악', '놀이마다 다른 캐롤', sw('bgmOn', () => S.syncMusic())),
    vol('speaker', '효과음 크기', 'sfxVol', 0.9), vol('music', '배경 음악 크기', 'bgmVol', 0.8),
    row('vibrate', P.blue, '진동', '누를 때 톡 하는 느낌 (진동이 되는 휴대폰만)', sw('hapticsOn'))));

  // 놀이 아이콘 꾸미기
  const themes = h('div', { style: 'display:flex;gap:10px;padding:4px 14px 12px' });
  const drawThemes = () => {
    K.clear(themes);
    IconTheme.names.forEach((n, t) => {
      const on = IconTheme.current === t;
      const tile = themeTile(IconTheme.icon('omok', t), false, t, 'ic'); tile.style.cssText = `width:58px;height:58px;border-radius:14px;overflow:hidden;position:relative;outline:3px solid ${on ? P.green.b : 'transparent'};outline-offset:3px`; tile.firstChild.style.cssText = 'width:100%;height:100%;display:block;position:relative';
      const b = h('button', { type: 'button', style: 'flex:1;display:flex;flex-direction:column;align-items:center;gap:6px', 'aria-label': n }, tile, h('span', { text: n, style: `font-size:11.5px;color:${on ? P.green.e : P.ink2};white-space:nowrap` }));
      b.onclick = () => { U.set('iconTheme', t); S.play('tap'); drawThemes(); current && current.refresh && current.refresh(); };
      themes.append(b);
    });
  };
  drawThemes();
  body.append(group('놀이 아이콘 꾸미기', h('div', { style: 'padding:12px 14px 2px;font-size:15.7px;color:var(--ink2)', text: '홈 화면 놀이 칸 그림을 바꿔요' }), themes));

  // 하루 놀이 시간 (태어난 해는 여기서 바꿔요)
  const now = new Date().getFullYear();
  const sel = h('select', { class: 'sel', 'aria-label': '태어난 해', style: 'flex:0 0 120px;height:40px;font-size:16px' });
  sel.append(h('option', { value: '', text: '고르기' }));
  for (let y = now; y >= 1940; y--) sel.append(h('option', { value: String(y), text: y + '년' }));
  sel.value = Clock.birthYear ? String(Clock.birthYear) : '';
  const timeRow = row('clock', P.teal, ' ', ' ');
  const drawTime = () => {
    timeRow.querySelector('b').textContent = !Clock.birthYear ? '태어난 해를 골라 주세요' : Clock.isTeen ? `오늘 ${Clock.minutesUsed}분 놀았어요` : '시간 제한 없음';
    timeRow.querySelector('small').textContent = !Clock.birthYear ? '만 19세 미만은 하루 60분까지예요.' : Clock.isTeen ? '만 19세 미만은 하루 60분까지예요. 내일 0시에 다시 열려요.' : '만 19세 이상이에요.';
  };
  sel.onchange = () => { if (sel.value) { Clock.birthYear = Number(sel.value); drawTime(); syncRest(); current && current.refresh && current.refresh(); } };
  drawTime();
  body.append(group('하루 놀이 시간', timeRow, row('person', P.orange, '태어난 해', '이 브라우저에만 적어요', sel)));

  const resetRow = row('undo', P.red, '놀이 기록 지우기', '이긴 판 · 최고 점수 · 깬 단계를 처음으로', go(), 'button', { type: 'button' });
  resetRow.onclick = () => ask({ title: '놀이 기록을 모두 지울까요?', text: '태어난 해 · 캐릭터 · 놀이 순서 · 아이콘 꾸밈 · 소리 설정은 그대로예요.', yes: '지우기', onYes: () => { resetRecords(); current && current.refresh && current.refresh(); } });
  body.append(group('기록', resetRow));

  const manualRow = row('book', P.blue, '사용 설명서', '놀이 20가지 방법 · 똑똑한판 쓰는 법', go(), 'button', { type: 'button' });
  manualRow.onclick = () => { S.play('tap'); openManual(); };
  const helpRow = row('chat', P.yellow, '문의하기', '고칠 점 · 바라는 놀이를 남겨 주세요', go(), 'button', { type: 'button' });
  helpRow.onclick = () => { S.play('tap'); openHelp(); };
  body.append(group('정보', manualRow,
    row('shield', P.green, '개인정보 처리방침', '받는 정보가 없어요', go('ext'), 'a', { href: '../privacy.html', target: '_blank', rel: 'noopener' }),
    helpRow,
    row('apple', { b: '#2B2622' }, '아이폰 앱 받기', '위젯 · 순위표 · 뱃지(Game Center)까지 있어요', go('ext'), 'a', { href: 'https://apps.apple.com/kr/app/id6840938826', target: '_blank', rel: 'noopener' }),
    row('info', P.pink, '똑똑한판 웹판', '광고 · 로그인 없이 이 브라우저에 기록해요', null)));
  sheet({ title: '설정', body, tall: true, cls: 'sand' });
}
function resetRecords() {
  const keep = new Set(['birthYear', 'sfxOn', 'bgmOn', 'hapticsOn', 'meChar', 'botColor', 'meOutfit', 'meHat', 'gameOrder', 'gameSort', 'iconTheme', 'sfxVol', 'bgmVol', 'ai_omok', 'ai_chess', 'ai_bingo', 'stats']);
  for (const k of U.keys()) if (!keep.has(k) && !k.startsWith('how_') && !k.startsWith('tip_') && !k.startsWith('used-')) U.del(k);
  S.play('whoosh');
}

/* ---------- 사용 설명서: /dice/guide/ 를 화면 위 창으로 ---------- */
function openManual() {
  const body = h('div', { style: 'flex:1;display:flex;flex-direction:column;min-height:0;border-top:1px solid var(--line)' });
  const fr = h('iframe', { src: '../guide/', title: '똑똑한판 사용 설명서', loading: 'lazy' });
  body.append(fr);
  const ext = h('a', { class: 'sqbtn board', href: '../guide/', target: '_blank', rel: 'noopener', 'aria-label': '새 창에서 열기', html: K.icon('ext') });
  const s = sheet({ title: '사용 설명서', body, tall: true, cls: 'frame-sheet' });
  s.sheet.querySelector('.sheet-head').insertBefore(ext, s.sheet.querySelector('.sheet-head .sqbtn'));
}

/* ---------- 뱃지 모음판 ---------- */
function openBadges() {
  const body = h('div', { class: 'sheet-body' });
  body.append(h('div', { style: 'text-align:center;margin:-4px 0 16px;font-size:15.7px;color:var(--ink2)', text: `${Badges.count} / ${Badges.all.length} 받았어요 · 이 브라우저에 적어요` }));
  const grid = h('div', { class: 'badge-grid' });
  Badges.all.forEach((b) => grid.append(h('div', { class: 'badge-cell' }, Badges.medal(b), h('b', { class: Badges.has(b.id) ? '' : 'off', text: b.name }), h('small', { text: b.desc }))));
  body.append(grid);
  const s = sheet({ title: '뱃지', body, tall: true });
  body.append(h('div', { style: 'margin-top:18px;display:flex' }, K.btn('닫기', () => s.close(), { light: true })));
}

/* ---------- 캐릭터 고르기 ---------- */
function openLook() {
  const body = h('div', { class: 'sheet-body' });
  const draw = () => {
    const keep = body.scrollTop;
    K.clear(body);
    const hero = h('div', { class: 'look-hero' });
    const me = K.pic('x_boss'); me.style.cssText = 'width:138px;height:170px';
    const bot = K.pic('x_bot'); bot.style.cssText = 'width:92px;height:92px';
    hero.append(me, bot); body.append(hero);
    const sec = (title, el) => h('div', { class: 'look-sec' }, h('h3', { text: title }), el);
    const grid = h('div', { class: 'look-grid' });
    Look.chars.forEach(([id, name], i) => {
      const bx = h('div', { class: 'bx', style: { background: i % 2 ? P.beige2 : P.beige, aspectRatio: '0.82' } }, K.dressed(id, Look.outfit, Look.hat));
      const b = h('button', { type: 'button', class: 'look-it' + (Look.me === id ? ' on' : '') }, bx, h('span', { text: name }));
      b.onclick = () => { U.set('meChar', id); S.play('tap'); draw(); };
      grid.append(b);
    });
    body.append(sec('나', grid));
    const wardrobe = (title, names, key, picFn) => {
      const r = h('div', { class: 'look-row' });
      names.forEach((n, i) => {
        const bx = h('div', { class: 'bx', style: { background: i % 2 ? P.beige2 : P.beige } }, picFn(i));
        const b = h('button', { type: 'button', class: 'look-it' + (U.int(key) === i ? ' on' : '') }, bx, h('span', { text: n }));
        b.onclick = () => { U.set(key, i); S.play('tap'); draw(); };
        r.append(b);
      });
      return sec(title, r);
    };
    body.append(wardrobe('옷 · 크리스마스', Look.outfits, 'meOutfit', (i) => K.dressed(Look.me, i, Look.hat)));
    body.append(wardrobe('모자', Look.hats, 'meHat', (i) => K.dressed(Look.me, Look.outfit, i)));
    const bots = h('div', { class: 'look-bots' });
    Look.bots.forEach(([name, hue, sw], i) => {
      const bx = h('div', { class: 'bx', style: { background: P.a(sw, 0.18), borderColor: Look.bot === i ? sw : 'transparent' } }, h('img', { src: 'img/x_bot.png', alt: '', style: `filter:hue-rotate(${hue}deg)` }));
      const b = h('button', { type: 'button', class: 'look-it' }, bx, h('span', { text: name }));
      b.onclick = () => { U.set('botColor', i); S.play('tap'); draw(); };
      bots.append(b);
    });
    body.append(sec('AI 똑봇 색', bots));
    body.append(h('div', { style: 'display:flex;margin-top:4px' }, K.btn('다 됐어요', () => s.close(), { color: P.green })));
    body.scrollTop = keep;
  };
  const s = sheet({ title: '캐릭터', body, tall: true, onClose: () => current && current.refresh && current.refresh() });
  draw();
}

/* ---------- 문의하기 (moontr-help, 앱 이름 dice — 아이폰 앱과 같은 서버 · 같은 관리 화면 moontr.site/help/) ---------- */
function openHelp() {
  const API = 'https://moontr-help.bellachord.workers.dev', APP = 'dice', KEY = 'moontr-help-uid';
  let uid = ''; try { uid = localStorage.getItem(KEY) || ''; } catch {}
  if (!/^[A-Za-z0-9_-]{12,40}$/.test(uid)) { uid = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''); try { localStorage.setItem(KEY, uid); } catch {} }
  const list = h('div', { class: 'chat' });
  const body = h('div', { class: 'sheet-body', style: 'padding-bottom:14px' }, list);
  const ta = h('textarea', { rows: '1', maxlength: '800', placeholder: '궁금한 점을 적어 주세요', 'aria-label': '문의 내용' });
  const send = h('button', { type: 'submit', 'aria-label': '보내기', html: K.icon('up'), disabled: true });
  const form = h('form', { class: 'chat-form' }, ta, send);
  const wrapBody = h('div', { style: 'flex:1;display:flex;flex-direction:column;min-height:0' }, body, form);
  let msgs = [], busy = false, note = '';
  const esc = (t) => t;
  const draw = () => {
    K.clear(list);
    const bub = (t, from) => { const m = h('div', { class: 'msg ' + from }); if (from === 'ai') m.append(h('em', { text: 'AI 답변' })); if (from === 'op') m.append(h('em', { text: '관리자' })); m.append(esc(t)); return m; };
    list.append(bub('안녕하세요! 똑똑한판을 하다가 궁금한 점, 고칠 점, 바라는 놀이를 남겨 주세요. AI 가 먼저 답하고, 만든 선생님도 확인해서 답해요.\n이름 · 전화번호 같은 개인 정보는 적지 말아 주세요.', 'hi'));
    msgs.forEach((m) => list.append(bub(m.text, m.from)));
    if (busy) list.append(h('div', { class: 'chat-note', text: 'AI 가 답을 쓰고 있어요…' }));
    if (note) list.append(h('div', { class: 'chat-err', text: note }));
    body.scrollTop = body.scrollHeight;
  };
  const load = async () => { try { const r = await fetch(`${API}/list?app=${APP}&uid=${uid}`, { cache: 'no-store' }).then((x) => x.json()); if (r.msgs) { msgs = r.msgs; draw(); } } catch {} };
  ta.oninput = () => { send.disabled = !ta.value.trim() || busy; ta.style.height = 'auto'; ta.style.height = Math.min(110, ta.scrollHeight) + 'px'; };
  ta.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };
  form.onsubmit = async (e) => {
    e.preventDefault(); const t = ta.value.trim().slice(0, 800); if (!t || busy) return;
    busy = true; note = ''; ta.value = ''; ta.oninput(); msgs = [...msgs, { from: 'user', text: t }]; draw();
    try {
      const res = await fetch(`${API}/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ app: APP, uid, text: t }) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) { note = r.error || '보내지 못했어요. 잠시 뒤에 다시 해 주세요.'; msgs = msgs.slice(0, -1); ta.value = t; } else if (r.msgs) msgs = r.msgs;
    } catch { note = '보내지 못했어요. 인터넷을 확인해 주세요.'; msgs = msgs.slice(0, -1); ta.value = t; }
    busy = false; ta.oninput(); draw();
  };
  const timer = setInterval(load, 20000);   // 창이 열려 있으면 20초마다 관리자 답 확인
  sheet({ title: '문의하기', body: wrapBody, tall: true, onClose: () => clearInterval(timer) });
  draw(); load();
}

/* ---------- 시작 ---------- */
Clock.start();
syncRest();
{
  const g = GAMES.byId(location.hash.slice(1));
  if (g && Dice.games[g.id]) { history.replaceState(null, '', location.pathname + location.search); swap(homeScreen()); showGame(g); }
  else swap(homeScreen());
}
window.__dice = { ctx: () => lastCtx, showGame: (id) => showGame(GAMES.byId(id)), showHome, openSettings, openLook, openBadges, openHelp, openManual };
