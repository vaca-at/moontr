/* 똑똑한판 웹판 — 오목 · 빙고 · 꽃밭 찾기 (Omok.swift · Bingo.swift · Mine.swift 를 옮김, 규칙 · AI 똑봇 같음) */
'use strict';
(() => {
  const { h } = K;

  /* ===== 오목: 나(흰 돌) vs AI 똑봇(검은 돌). 13줄 판, 다섯 줄 먼저 ===== */
  const N = 13;
  const inB = (x, y) => x >= 0 && x < N && y >= 0 && y < N;
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  function omokLine(c, x, y, who) {
    let best = 0;
    for (const [dx, dy] of DIRS) {
      let n = 1;
      for (const s of [1, -1]) { let i = 1; while (true) { const nx = x + dx * i * s, ny = y + dy * i * s; if (!inB(nx, ny) || c[ny][nx] !== who) break; n++; i++; } }
      best = Math.max(best, n);
    }
    return best;
  }
  function omokScore(c0, x, y, who) {
    const c = c0.map((r) => r.slice()); c[y][x] = who;
    let total = 0;
    for (const [dx, dy] of DIRS) {
      let n = 1, open = 0;
      for (const s of [1, -1]) {
        let i = 1;
        while (true) {
          const nx = x + dx * i * s, ny = y + dy * i * s;
          if (!inB(nx, ny)) break;
          if (c[ny][nx] === who) { n++; i++; } else { if (c[ny][nx] === 0) open++; break; }
        }
      }
      if (n >= 5) total += 100000;
      else if (n === 4 && open === 2) total += 10000;
      else if (n === 4 && open === 1) total += 1000;
      else if (n === 3 && open === 2) total += 800;
      else if (n === 3 && open === 1) total += 100;
      else if (n === 2 && open === 2) total += 60;
      else if (n === 2 && open === 1) total += 10;
      else total += n;
    }
    return total;
  }
  function omokNear(c, x, y) { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (inB(nx, ny) && c[ny][nx] !== 0) return true; } return false; }
  /** AI 똑봇: 칸마다 '내가 놓으면 몇 줄' + '상대를 막으면 몇 줄' 점수로 고르기 (실력 따라 막기 · 흔들림이 달라요) */
  function omokBest(g) {
    if (!g.moves.length) return { x: N >> 1, y: N >> 1 };
    const lv = AILevel.of('omok');
    const atk = [0.7, 1.1, 1.15][lv], def = [0.55, 1.0, 1.3][lv], noise = [6.0, 0.5, 0.05][lv];
    let bestP = { x: N >> 1, y: N >> 1 }, bestS = -1; const cands = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (g.cells[y][x] !== 0 || !omokNear(g.cells, x, y)) continue;
      const s = omokScore(g.cells, x, y, 2) * atk + omokScore(g.cells, x, y, 1) * def + Math.random() * noise;
      cands.push([{ x, y }, s]);
      if (s > bestS) { bestS = s; bestP = { x, y }; }
    }
    if (lv === 0 && Math.random() < 0.3 && cands.length) { const top = cands.sort((a, b) => b[1] - a[1]).slice(0, 6); return K.pick(top)[0]; }
    return bestP;
  }
  const newOmok = () => ({ cells: Array.from({ length: N }, () => Array(N).fill(0)), moves: [], winner: 0, undone: false });
  function omokPlace(g, x, y, who) {
    if (!inB(x, y) || g.cells[y][x] !== 0 || g.winner !== 0) return false;
    g.cells[y][x] = who; g.moves.push({ x, y });
    if (omokLine(g.cells, x, y, who) >= 5) g.winner = who;
    return true;
  }
  /** 바둑돌: 윤기 나는 둥근 면 + 그림자, 마지막 돌엔 빨간 점 */
  function stone(who, last) {
    const white = who === 1;
    const el = h('div', { style: 'position:absolute;border-radius:50%' });
    el.style.background = white ? 'radial-gradient(circle at 36% 30%, #fff 0%, #F1EBE1 45%, #C8BDAD 90%)' : 'radial-gradient(circle at 36% 30%, #6B6772 0%, #29262D 45%, #0D0C0F 90%)';
    el.style.boxShadow = '0.5px 2.2px 2.6px rgba(0,0,0,.38)';
    el.append(h('div', { style: `position:absolute;left:17%;top:17%;width:34%;height:20%;border-radius:50%;background:rgba(255,255,255,${white ? 0.85 : 0.38});transform:rotate(-28deg);filter:blur(1px)` }));
    if (last) el.append(h('div', { class: 'grow-in', style: `position:absolute;left:37%;top:37%;width:26%;height:26%;border-radius:50%;background:${P.red.b};box-shadow:0 0 0 1px rgba(255,255,255,.6)` }));
    return el;
  }
  Dice.register('omok', (ctx) => {
    let g = newOmok(), thinking = false, peek = false;
    const wins = () => U.int('omokWins');
    const sb = K.statBar([]);
    const stoneIcon = (who) => { const s = stone(who); s.style.cssText += ';position:relative;width:24px;height:24px'; return s; };
    const rival = K.seat({ mine: false, extra: stoneIcon(2) });
    const me = K.seat({ mine: true, extra: stoneIcon(1) });
    const boardEl = h('div', { class: 'board', style: 'padding:8px' });
    const wood = h('div', { style: 'position:relative;width:100%;height:100%;border-radius:16px;overflow:hidden;cursor:pointer;touch-action:manipulation' });
    const stones = h('div', { style: 'position:absolute;inset:0' });
    boardEl.append(wood);
    let cell = 20;
    const drawWood = (s) => {
      cell = s / N;
      let lines = '';
      for (let i = 0; i < N; i++) { const v = cell * (i + 0.5); lines += `M${cell / 2} ${v}H${s - cell / 2}M${v} ${cell / 2}V${s - cell / 2}`; }
      let grain = '';
      for (let k = 0; k < 18; k++) { const y = s * k / 18 + ((k * 37) % 11); grain += `<path d="M0 ${y}C${s * 0.3} ${y - 6} ${s * 0.7} ${y + 7} ${s} ${y + (k % 3) * 4 - 4}" stroke="rgba(154,84,24,.09)" stroke-width="${k % 2 ? 1 : 2}" fill="none"/>`; }
      const stars = [[3, 3], [3, 9], [9, 3], [9, 9], [6, 6]].map(([x, y]) => `<circle cx="${cell * (x + 0.5)}" cy="${cell * (y + 0.5)}" r="${cell * 0.1}" fill="rgba(94,50,16,.75)"/>`).join('');
      wood.innerHTML = `<svg width="${s}" height="${s}" style="position:absolute;inset:0"><defs><linearGradient id="wd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2B25C"/><stop offset=".5" stop-color="#E0913C"/><stop offset="1" stop-color="#CC7A2A"/></linearGradient></defs><rect width="${s}" height="${s}" fill="url(#wd)"/>${grain}<path d="${lines}" stroke="rgba(94,50,16,.62)" stroke-width="1"/>${stars}<rect x="1" y="1" width="${s - 2}" height="${s - 2}" rx="15" fill="none" stroke="rgba(154,84,24,.35)" stroke-width="2"/></svg>`;
      wood.append(stones); drawStones(false);
    };
    const drawStones = (animLast = true) => {
      K.clear(stones);
      g.moves.forEach((m, i) => {
        const last = i === g.moves.length - 1, st = stone(g.cells[m.y][m.x], last);
        st.style.width = st.style.height = cell * 0.88 + 'px';
        st.style.left = cell * (m.x + 0.06) + 'px'; st.style.top = cell * (m.y + 0.06) + 'px';
        if (last && animLast) st.classList.add('pop-in');
        stones.append(st);
      });
    };
    const fit = K.fit(1, boardEl, (w) => drawWood(w - 16));
    const undoBtn = K.btn('한 수 무르기 (한 번)', () => { if (!canUndo()) return; g.undone = true; for (let i = 0; i < 2; i++) { const m = g.moves.pop(); if (m) g.cells[m.y][m.x] = 0; } g.winner = 0; peek = false; drawStones(false); sync(); }, { light: true });
    const newBtn = K.btn('새 판', () => newGame(), { color: P.orange });
    ctx.root.append(sb, rival, fit, me, h('div', { class: 'row' }, undoBtn, newBtn), K.hint('흰 돌이 나예요. 가로 · 세로 · 대각선으로 다섯 알을 먼저 이으면 이겨요'));
    const canUndo = () => !thinking && !g.undone && g.winner !== 1 && g.moves.length >= 2;
    const say = () => g.winner === 1 ? '졌어요… 한 판 더!' : g.winner === 2 ? '제가 이겼어요!' : thinking ? '음… 생각 중' : g.moves.length ? '여기 둘게요' : '먼저 두세요';
    const mySay = () => g.winner === 1 ? '다섯 알 완성!' : g.winner === 2 ? '다음엔 꼭 막아요' : thinking ? 'AI 똑봇이 두는 중…' : !g.moves.length ? '내 차례 · 흰 돌을 놓아요' : `내 차례 · ${Math.floor((g.moves.length + 1) / 2) + 1}번째 돌`;
    let res = null;
    const sync = () => {
      sb.set([K.stat('이긴 판', wins()), K.stat('놓은 돌', g.moves.length), K.stat('AI 똑봇 돌', Math.floor(g.moves.length / 2), P.ink2)]);
      rival.set({ turn: thinking, text: say(), thinking });
      me.set({ turn: !thinking && g.winner === 0, text: mySay() });
      undoBtn.setLabel(g.undone ? '무르기 다 썼어요' : '한 수 무르기 (한 번)'); undoBtn.disabled = !canUndo();
      if (g.winner !== 0 && !peek && !res) {
        const mine = Math.floor(g.moves.length / 2) + 1;
        res = ctx.result({
          title: g.winner === 1 ? '다섯 알, 이겼어요!' : 'AI 똑봇이 이겼어요',
          detail: g.winner === 1 ? `${mine}수 만에 다섯 줄을 만들었어요 · 이긴 판 ${wins()}` : (g.undone ? '넷을 잇기 전에 먼저 막아 봐요' : '판 보기에서 한 번은 무를 수 있어요'),
          stars: g.winner === 1 ? (mine <= 12 ? 3 : mine <= 20 ? 2 : 1) : null, win: g.winner === 1,
          onPrimary: () => { res = null; newGame(); }, secondary: '판 보기', onSecondary: () => { res = null; peek = true; sync(); },
        });
      }
    };
    const newGame = () => { g = newOmok(); peek = false; if (res) { res.close(); res = null; } drawStones(false); sync(); };
    wood.addEventListener('click', (e) => {
      const p = K.local(e, wood), x = Math.floor(p.x / cell), y = Math.floor(p.y / cell);
      if (thinking || g.winner !== 0 || !omokPlace(g, x, y, 1)) return;
      S.play('tap'); drawStones(); peek = false;
      if (g.winner === 1) { U.add('omokWins'); ctx.report('omok.wins', wins()); if (AILevel.of('omok') === 2) U.set('hardwin_omok', true); sync(); return; }
      thinking = true; sync();
      ctx.after(450, () => { const mv = omokBest(g); omokPlace(g, mv.x, mv.y, 2); S.play('tap'); thinking = false; drawStones(); sync(); });
    });
    sync();
  });

  /* ===== 빙고: 1~25, 나와 AI 똑봇이 번갈아 숫자를 불러요. 세 줄 먼저 ===== */
  const L = (() => { const l = []; for (let r = 0; r < 5; r++) l.push([0, 1, 2, 3, 4].map((c) => r * 5 + c)); for (let c = 0; c < 5; c++) l.push([0, 1, 2, 3, 4].map((r) => r * 5 + c)); l.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]); return l; })();
  const range25 = () => Array.from({ length: 25 }, (_, i) => i + 1);
  Dice.register('bingo', (ctx) => {
    let g, thinking = false, peek = false, res = null;
    const fresh = () => ({ me: K.shuffle(range25()), ai: K.shuffle(range25()), called: new Set(), byBot: new Set(), last: null, winner: 0 });
    const lines = (b) => L.filter((l) => l.every((i) => g.called.has(b[i]))).length;
    const call = (n, bot = false) => {
      if (g.winner !== 0 || g.called.has(n)) return false;
      g.called.add(n); g.last = n; if (bot) g.byBot.add(n);
      const a = lines(g.me) >= 3, b = lines(g.ai) >= 3;
      g.winner = a && b ? 3 : a ? 1 : b ? 2 : 0;
      return true;
    };
    /** 똑봇: 자기 판에서 줄이 가장 많이 찬 곳을 채우는 숫자 (어려움은 내 줄을 채워 주는 수를 피해요) */
    const aiPick = () => {
      let best = 0, bestS = -1; const lv = AILevel.of('bingo');
      for (let n = 1; n <= 25; n++) {
        if (g.called.has(n)) continue;
        const i = g.ai.indexOf(n); let s = 0;
        for (const line of L) if (line.includes(i)) { const k = line.filter((j) => g.called.has(g.ai[j])).length; s += k * k + 1; }
        if (lv === 2) { const j = g.me.indexOf(n); for (const line of L) if (line.includes(j)) { const k = line.filter((q) => g.called.has(g.me[q])).length; s -= k * k * 0.55; } }
        s += Math.random() * [9.0, 0.8, 0.1][lv];
        if (s > bestS) { bestS = s; best = n; }
      }
      return best;
    };
    const sb = K.statBar([]);
    const rivalCard = h('div', { style: 'display:grid;grid-template-columns:repeat(5,6px);gap:2px;padding:4px;background:var(--paper);border:1px solid var(--line);border-radius:6px' });
    const rival = K.seat({ mine: false, extra: rivalCard });
    const lastBall = h('div', { style: 'width:34px;height:34px' });
    const me = K.seat({ mine: true, extra: lastBall });
    const card = h('div', { class: 'board', style: 'padding:12px;display:flex;flex-direction:column;gap:10px' });
    const letters = h('div', { style: 'display:flex;gap:6px' });
    const tiles = h('div', { style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:8px;flex:1' });
    const legend = h('div', { style: 'display:flex;justify-content:center;gap:14px' }, [[P.me, '내가 부른 수'], [P.rival, 'AI 똑봇이 부른 수']].map(([c, t]) => h('div', { style: 'display:flex;align-items:center;gap:5px;font-size:13.4px;color:var(--ink2)' }, h('i', { style: `width:11px;height:11px;border-radius:3px;background:${c.b}` }), t)));
    card.append(letters, tiles, legend);
    const fit = K.fit(0.9, card, (w) => { tiles.style.fontSize = Math.max(16, w / 15) + 'px'; });
    ctx.root.append(sb, rival, fit, me, h('div', { class: 'row' }, K.btn('새 판', () => newGame(), { light: true })), K.hint('숫자를 부르면 둘 다 그 칸을 지워요. 가로 · 세로 · 대각선 세 줄을 먼저 채우면 빙고!'));
    let lastLines = 0;
    const draw = () => {
      const myLines = lines(g.me);
      sb.set([K.stat('나', `${myLines}/3줄`, P.green.e), K.stat('AI 똑봇', `${lines(g.ai)}/3줄`, P.red.e), K.stat('부른 수', g.called.size), K.stat('이긴 판', U.int('bingoWins'), P.ink2)]);
      K.clear(letters);
      [...'BINGO'].forEach((ch, k) => { const lit = k < Math.floor(myLines * 5 / 3); letters.append(h('div', { class: lit ? 'grow-in' : '', style: `flex:1;height:30px;border-radius:9px;display:grid;place-items:center;font-size:22.4px;background:${lit ? P.all[k].b : P.paper2};color:${lit ? '#fff' : P.ink2};animation-delay:${k * 0.04}s` }, ch)); });
      const done = new Set(L.filter((l) => l.every((i) => g.called.has(g.me[i]))).flat());
      K.clear(tiles);
      g.me.forEach((n, i) => {
        const on = g.called.has(n), isLast = g.last === n;
        const c = on ? (g.byBot.has(n) ? P.rival : P.me) : P.chalk;
        const t = K.toy(c, { r: 12, d: on ? 3 : 4 }, h('span', { text: String(n), style: `font-size:1.4em;color:${on ? '#fff' : P.ink};margin-top:-2px` }));
        t.style.cursor = on ? 'default' : 'pointer';
        if (done.has(i)) t.append(h('div', { style: `position:absolute;inset:-2px;border-radius:13px;border:3.5px solid ${P.green.b};pointer-events:none` }));
        if (isLast) { t.append(h('div', { class: 'grow-in', style: `position:absolute;inset:-3px;border-radius:14px;border:3px solid ${P.yellow.b};pointer-events:none` })); t.style.transform = 'scale(1.05)'; }
        t.onclick = () => tap(n);
        tiles.append(t);
      });
      K.clear(rivalCard);
      const rdone = new Set(L.filter((l) => l.every((i) => g.called.has(g.ai[i]))).flat());
      g.ai.forEach((n, i) => { const on = g.called.has(n); rivalCard.append(h('i', { style: `width:6px;height:6px;border-radius:1.5px;background:${rdone.has(i) ? P.green.b : on ? (g.byBot.has(n) ? P.rival.b : P.me.b) : P.paper2}` })); });
      K.clear(lastBall);
      if (g.last) { const c = g.byBot.has(g.last) ? P.rival : P.me; lastBall.append(h('div', { class: 'grow-in', style: `width:34px;height:34px;border-radius:50%;background:${c.b};box-shadow:0 2.5px 0 ${c.e};color:#fff;display:grid;place-items:center;font-size:20px`, text: String(g.last) })); }
      const say = g.winner === 1 ? '빙고라니! 한 판 더?' : g.winner === 2 ? '빙고! 제가 이겼어요' : g.winner === 3 ? '같이 빙고! 비겼어요' : thinking ? '음… 뭘 부를까' : (g.called.size ? `${g.last} 불렀어요` : '먼저 불러 주세요');
      const left = 3 - myLines;
      const mySay = g.winner === 1 ? '빙고! 세 줄 완성' : g.winner === 2 ? '아깝다, 한 판 더!' : g.winner === 3 ? '같이 빙고!' : thinking ? 'AI 똑봇이 고르는 중…' : (g.called.size ? `내 차례 · ${left}줄 남았어요` : '내 차례 · 숫자를 골라요');
      rival.set({ turn: thinking, text: say, thinking }); me.set({ turn: !thinking && g.winner === 0, text: mySay });
      if (myLines > lastLines) S.play('good');
      lastLines = myLines;
      if (g.winner !== 0 && !peek && !res) {
        const k = g.called.size;
        res = ctx.result({
          title: g.winner === 2 ? 'AI 똑봇 빙고!' : g.winner === 3 ? '둘 다 빙고!' : '빙고!',
          detail: g.winner === 1 ? `숫자 ${k}개 만에 세 줄을 채웠어요 · 이긴 판 ${U.int('bingoWins')}` : g.winner === 3 ? '같은 숫자에서 함께 세 줄이 됐어요' : 'AI 똑봇이 한발 빨랐어요. 다음엔 줄이 겹치는 칸을 노려 봐요',
          stars: g.winner === 1 ? (k <= 13 ? 3 : k <= 17 ? 2 : 1) : null, win: g.winner === 1,
          onPrimary: () => { res = null; newGame(); }, secondary: '판 보기', onSecondary: () => { res = null; peek = true; },
        });
      }
    };
    const tap = (n) => {
      if (thinking || g.winner !== 0 || !call(n)) return;
      S.play('tap');
      if (g.winner === 1) { U.add('bingoWins'); ctx.report('bingo.wins', U.int('bingoWins')); draw(); return; }
      if (g.winner !== 0) { draw(); return; }
      thinking = true; draw();
      ctx.after(700, () => { call(aiPick(), true); S.play('tap'); thinking = false; draw(); });
    };
    const newGame = () => { g = fresh(); peek = false; lastLines = 0; if (res) { res.close(); res = null; } draw(); };
    newGame();
  });

  /* ===== 꽃밭 찾기 (지뢰찾기): 9×9 밭에 두더지 10마리, 첫 칸은 늘 안전 ===== */
  const FN = 9, MOLES = 10;
  const numColor = ['transparent', P.blue.b, P.green.e, P.red.b, P.purple.b, P.orange.e, P.pink.e, P.teal.e, P.ink];
  const moleSVG = `<svg viewBox="0 0 100 100" style="width:100%;height:100%"><defs><radialGradient id="mh" cx=".35" cy=".3" r=".6"><stop offset="0" stop-color="#7A5440"/><stop offset="1" stop-color="#5A3C2C"/></radialGradient></defs><ellipse cx="50" cy="54" rx="43" ry="40" fill="#3E2A1E"/><ellipse cx="50" cy="50" rx="43" ry="40" fill="url(#mh)"/><ellipse cx="50" cy="62" rx="22" ry="15" fill="#C9A58A"/><circle cx="35" cy="42" r="4.5" fill="#1A1210"/><circle cx="65" cy="42" r="4.5" fill="#1A1210"/><ellipse cx="50" cy="55" rx="10" ry="7" fill="#F28AA0"/><ellipse cx="47" cy="52.5" rx="3" ry="1.8" fill="rgba(255,255,255,.6)"/><ellipse cx="29" cy="86" rx="12" ry="8" fill="#F2B8A8"/><ellipse cx="71" cy="86" rx="12" ry="8" fill="#F2B8A8"/></svg>`;
  Dice.register('mine', (ctx) => {
    let f, start = null, peek = false, flagMode = false, res = null;
    const fresh = () => ({ mole: new Set(), open: new Set(), flags: new Set(), state: 0, endedAt: null });
    const nb = (i) => { const r = Math.floor(i / FN), c = i % FN, o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < FN && cc >= 0 && cc < FN) o.push(rr * FN + cc); } return o; };
    const count = (i) => nb(i).filter((k) => f.mole.has(k)).length;
    const reveal = (i) => {
      if (f.state !== 0 || f.flags.has(i) || f.open.has(i)) return;
      if (!f.mole.size) { const safe = new Set([...nb(i), i]); f.mole = new Set(K.shuffle([...Array(FN * FN).keys()].filter((k) => !safe.has(k))).slice(0, MOLES)); }
      if (f.mole.has(i)) { f.mole.forEach((k) => f.open.add(k)); f.open.add(i); f.state = 2; f.endedAt = Date.now(); return; }
      const stack = [i];
      while (stack.length) { const k = stack.pop(); if (f.open.has(k) || f.flags.has(k)) continue; f.open.add(k); if (count(k) === 0) stack.push(...nb(k).filter((q) => !f.open.has(q))); }
      if (f.open.size === FN * FN - MOLES) { f.state = 1; f.endedAt = Date.now(); }
    };
    const toggleFlag = (i) => { if (f.state !== 0 || f.open.has(i)) return; if (f.flags.has(i)) f.flags.delete(i); else if (f.flags.size < MOLES) f.flags.add(i); S.play('tick'); };
    const secs = () => start ? Math.floor(((f.endedAt || Date.now()) - start) / 1000) : 0;
    const best = () => U.int('mineBest');
    const faceIcon = h('div', { style: 'width:30px;height:30px;flex:none;display:grid;place-items:center' });
    const sb = K.statBar([], faceIcon);
    const field = h('div', { style: 'border-radius:18px;background:#C99B66;padding:10px;display:grid;gap:4px;touch-action:manipulation' });
    const boardEl = h('div', { class: 'board', style: 'padding:8px' }, field);
    const holder = h('div', { class: 'play' }, boardEl);
    let cw = 30, ch = 30;
    new ResizeObserver(() => {
      const W = holder.clientWidth, H = holder.clientHeight, gap = 4, pad = 36;
      cw = (Math.min(W, H) - pad - gap * (FN - 1)) / FN;
      ch = Math.max(cw, Math.min(cw * 1.32, (H - pad - gap * (FN - 1)) / FN));
      field.style.gridTemplateColumns = `repeat(${FN}, ${cw}px)`; field.style.gridAutoRows = ch + 'px';
      field.style.fontSize = Math.max(14, cw * 0.55) + 'px';
    }).observe(holder);
    const openBtn = K.btn('흙 열기', () => { flagMode = false; draw(); }, { color: P.green, icon: 'hand' });
    const flagBtn = K.btn('꽃 꽂기', () => { flagMode = true; draw(); }, { color: P.pink, icon: 'tulip' });
    const resetBtn = K.btn('', () => newGame(), { light: true, icon: 'undo', aria: '새 판', style: { flex: '0 0 64px' } });
    const hint = K.hint('');
    const warn = h('div', { style: `display:none;font-size:15.7px;color:${P.pink.e};text-align:center;padding:8px 12px;border-radius:12px;background:${P.a(P.pink.l, 0.35)}`, text: '꽃을 다 꽂았어요. 아직 열 흙이 있으면 잘못 꽂은 꽃이 있어요 · 꽃을 꾹 눌러 뽑아 봐요' });
    ctx.root.append(sb, holder, h('div', { class: 'row' }, openBtn, flagBtn, resetBtn), warn, hint);
    const cells = [];
    for (let i = 0; i < FN * FN; i++) {
      const c = h('div', { style: 'position:relative;cursor:pointer' });
      let lp = null, longed = false;
      c.addEventListener('pointerdown', () => { longed = false; lp = setTimeout(() => { longed = true; toggleFlag(i); draw(); }, 300); });
      const cancel = () => clearTimeout(lp);
      c.addEventListener('pointerup', cancel); c.addEventListener('pointerleave', cancel); c.addEventListener('pointercancel', cancel);
      c.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!longed) { toggleFlag(i); draw(); } longed = true; });
      c.addEventListener('click', () => {
        if (longed) return;
        if (flagMode) { toggleFlag(i); draw(); return; }
        if (f.state !== 0) return;
        if (start == null) start = Date.now();
        const before = f.open.size; reveal(i); if (f.open.size !== before) S.play('tap');
        if (f.state === 1) { const s = secs(); if (best() === 0 || s < best()) U.set('mineBest', s); ctx.report('mine.best', best()); }
        draw();
      });
      cells.push(c); field.append(c);
    }
    const prev = [];
    const draw = () => {
      const s = secs();
      sb.set([K.stat('남은 꽃', `${Math.max(0, MOLES - f.flags.size)} / ${MOLES}`, f.flags.size >= MOLES ? P.pink.e : P.red.e), K.stat('시간', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`), K.stat('최고', best() > 0 ? best() + '초' : '-')]);
      faceIcon.innerHTML = f.state === 2 ? `<svg viewBox="0 0 24 24" style="width:26px;height:26px"><circle cx="12" cy="12" r="10" fill="${P.red.b}"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>` : `<span style="color:${P.green.b}">${K.icon('tulip')}</span>`;
      faceIcon.firstChild.style.width = faceIcon.firstChild.style.height = '26px';
      openBtn.setLight(flagMode); flagBtn.setLight(!flagMode);
      cells.forEach((c, i) => {
        const o = f.open.has(i), fl = f.flags.has(i), r = Math.floor(i / FN), cc = i % FN, boom = o && f.mole.has(i);
        const key = (o ? 'o' : 'c') + (fl ? 'f' : '') + (boom ? 'b' : '');
        if (prev[i] === key) return;
        const wasClosed = prev[i] && prev[i][0] === 'c';
        prev[i] = key; K.clear(c);
        if (o) {
          const bg = h('div', { class: wasClosed ? 'grow-in' : '', style: `position:absolute;left:0;right:0;top:2px;bottom:0;border-radius:7px;background:${boom ? P.red.b : (r + cc) % 2 === 0 ? '#F6E7CF' : '#EFDCBF'};border:1px solid rgba(139,90,43,.18);display:grid;place-items:center` });
          if (boom) bg.innerHTML = `<div class="grow-in" style="width:84%;height:84%">${moleSVG}</div>`;
          else if (count(i) > 0) bg.append(h('span', { text: String(count(i)), style: `color:${numColor[count(i)]};font-size:1.08em` }));
          c.append(bg);
        } else {
          const t = K.toy((r + cc) % 2 === 0 ? P.grass : P.green, { r: 7, d: 3, style: { position: 'absolute', inset: '0' } });
          if (fl) t.faceEl.append(h('span', { class: 'grow-in', text: '🌷', style: 'font-size:.95em;margin-top:-2px' }));
          c.append(t);
        }
      });
      const allFlags = f.state === 0 && f.flags.size >= MOLES;
      warn.style.display = allFlags ? '' : 'none'; hint.style.display = allFlags ? 'none' : '';
      hint.set(flagMode ? '꽃 꽂기 · 두더지가 있을 것 같은 칸에 꽃을 꽂아요' : '누르면 흙이 열리고, 숫자는 둘레 두더지 수예요. 꾹 누르면 꽃을 꽂아요');
      if (f.state !== 0 && !peek && !res) {
        res = ctx.result({
          title: f.state === 1 ? '꽃밭 완성!' : '앗, 두더지!',
          detail: f.state === 1 ? `${s}초 만에 두더지 ${MOLES}마리를 다 피했어요` : '숫자를 보고 두더지 자리를 먼저 짐작해 봐요',
          stars: f.state === 1 ? (s <= 60 ? 3 : s <= 120 ? 2 : 1) : null, win: f.state === 1,
          onPrimary: () => { res = null; newGame(); }, secondary: '밭 보기', onSecondary: () => { res = null; peek = true; },
        });
      }
    };
    const newGame = () => { f = fresh(); start = null; peek = false; flagMode = false; prev.length = 0; if (res) { res.close(); res = null; } draw(); };
    ctx.every(1000, () => { if (start && f.state === 0) draw(); });
    newGame();
  });
})();
