/* 똑똑한판 웹판 — 체스 · 윷놀이 · 주사위 한 바퀴 (Chess.swift · Yut.swift · BoardGame.swift 를 옮김, 규칙 · AI 똑봇 같음) */
'use strict';
(() => {
  const { h } = K;
  const css = `
.cb-sq{position:absolute}
.cb-pc{position:absolute;display:grid;place-items:center;font-family:"Apple Symbols","Segoe UI Symbol","DejaVu Sans","Noto Sans Symbols 2",serif;line-height:1;pointer-events:none;transition:transform .32s cubic-bezier(.3,1.6,.5,1)}
.cb-dot{position:absolute;display:grid;place-items:center;pointer-events:none}
.cb-log{display:flex;align-items:flex-end;gap:5px;animation:cbLog .32s cubic-bezier(.3,1.5,.5,1) both;transform-origin:0 100%}
@keyframes cbLog{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
.cb-log .t{position:relative;background:#fff;border-radius:14px;padding:7px 10px;font-size:15.7px;line-height:1.25;color:var(--ink);box-shadow:0 2px 5px rgba(0,0,0,.14);flex:1;min-width:0}
.cb-log .t::before{content:"";position:absolute;left:-9px;bottom:6px;border-style:solid;border-width:6px 12px 6px 0;border-color:transparent #fff transparent transparent;transform:rotate(-20deg)}
.cb-tok{position:absolute;border-radius:50%;filter:drop-shadow(0 2px 2px rgba(0,0,0,.22))}
.cb-tok .e{position:absolute;inset:0;border-radius:50%;transform:translateY(3px)}
.cb-tok .b{position:absolute;inset:0;border-radius:50%;border:2px solid #fff;overflow:hidden}
.cb-tok .b .pic{position:absolute;inset:10%}
.cb-tok .n{position:absolute;border-radius:50%;background:#fff;display:grid;place-items:center;font-family:-apple-system,system-ui,sans-serif;font-weight:900}
.cb-tok .ok{position:absolute;right:-3px;bottom:-3px;width:14px;height:14px;border-radius:50%;background:${P.green.b};border:1.5px solid #fff;display:grid;place-items:center}
.cb-stick{position:absolute;width:20px;height:74px;transform-origin:50% 50%}
.cb-stick .e,.cb-stick .f{position:absolute;inset:0;border-radius:8px}
.cb-stick .e{transform:translateY(3px)}
.cb-stick .f{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;overflow:hidden}
.cb-chip{width:44px;height:50px;border-radius:14px;background:var(--paper);border:1px solid var(--line);font-size:19px;flex:none}
.cb-chip.on{background:${P.green.b};border:2px solid ${P.green.e};color:#fff}
.cb-chip:disabled{opacity:.6}
.cb-target{position:absolute;border-radius:50%;background:rgba(255,255,255,.85);border:3px dashed ${P.me.b};color:${P.me.e};display:grid;place-items:center;font-family:-apple-system,system-ui,sans-serif;font-weight:900;z-index:6;transform:translate(-50%,-50%);animation:cbBlink 1s ease-in-out infinite alternate}
@keyframes cbBlink{from{transform:translate(-50%,-50%) scale(.92)}to{transform:translate(-50%,-50%) scale(1.06)}}
.cb-score{display:flex;gap:8px;padding:7px;background:var(--paper);border:1px solid var(--line);border-radius:20px;box-shadow:0 4px 10px rgba(90,58,30,.10);position:relative;flex:none;margin-bottom:6px}
.cb-side{flex:1;min-width:0;display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:14px;position:relative;border:2px solid transparent}
.cb-side .v{font-size:33px;line-height:1.05;font-variant-numeric:tabular-nums}
.cb-side .l{font-size:13.4px}
.cb-side small{font-family:-apple-system,system-ui,sans-serif;font-size:9px;color:var(--ink2)}
.cb-side .turn{position:absolute;top:-8px;font-family:-apple-system,system-ui,sans-serif;font-size:10px;font-weight:700;color:#fff;padding:2px 6px;border-radius:99px}
.cb-round{width:58px;flex:none;text-align:center;padding:6px 0;border-radius:14px;background:${P.a(P.yellow.l, 0.35)};display:flex;flex-direction:column;justify-content:center}
.cb-round .v{font-size:29px;line-height:1.05}
.cb-wins{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);background:var(--paper);border-radius:99px;padding:2px 8px;font-size:13.4px;color:var(--ink2);white-space:nowrap}
.cb-tile{position:absolute}
.cb-tile .face{flex-direction:column;gap:0;line-height:1.05;text-align:center;padding-bottom:4px;display:flex;align-items:center;justify-content:center}
`;
  document.head.append(h('style', { text: css }));

  /** 판 가운데 소식: 말한 쪽 얼굴 + 흰 말풍선 */
  function logBubble(text, mine) {
    const f = K.face(mine ? 'x_boss' : 'x_bot', mine ? P.me : P.rival, 30);
    return h('div', { class: 'cb-log' }, f, h('div', { class: 't', text }));
  }
  /** 누구 차례인지: 얼굴 하나 + 아래 글 */
  function duelTurn(mine) {
    const c = mine ? P.me : P.rival;
    return h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:3px;flex:none' }, K.face(mine ? 'x_boss' : 'x_bot', c, 34), h('div', { text: mine ? '내 차례' : 'AI 똑봇', style: `font-size:13.4px;color:${c.e}` }));
  }

  /* ================= 체스: 나(흰 말, 아래) vs AI 똑봇(검은 말). 캐슬링 · 앙파상 없음, 폰은 끝에서 퀸 ================= */
  const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
  const VAL = { K: 0, Q: 9, R: 5, B: 3, N: 3, P: 1 };
  function newChess() {
    const sq = Array(64).fill(null), back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    for (let c = 0; c < 8; c++) { sq[c] = { k: back[c], white: false }; sq[8 + c] = { k: 'P', white: false }; sq[48 + c] = { k: 'P', white: true }; sq[56 + c] = { k: back[c], white: true }; }
    return { sq, whiteTurn: true, moveCount: 0, last: [], result: 0 };
  }
  const cloneB = (b) => ({ ...b, sq: b.sq.slice(), last: b.last.slice() });
  function pseudo(b, i) {
    const p = b.sq[i]; if (!p) return [];
    const r = i >> 3, c = i & 7, out = [];
    const at = (rr, cc) => (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 ? rr * 8 + cc : null);
    const slide = (ds) => { for (const [dr, dc] of ds) { let k = 1, t; while ((t = at(r + dr * k, c + dc * k)) != null) { const q = b.sq[t]; if (q) { if (q.white !== p.white) out.push(t); break; } out.push(t); k++; } } };
    const free = (t) => t != null && (!b.sq[t] || b.sq[t].white !== p.white);
    switch (p.k) {
      case 'P': {
        const d = p.white ? -1 : 1, t = at(r + d, c);
        if (t != null && !b.sq[t]) { out.push(t); const t2 = at(r + 2 * d, c); if ((p.white ? r === 6 : r === 1) && t2 != null && !b.sq[t2]) out.push(t2); }
        for (const dc of [-1, 1]) { const tt = at(r + d, c + dc); if (tt != null && b.sq[tt] && b.sq[tt].white !== p.white) out.push(tt); }
        break;
      }
      case 'N': for (const [dr, dc] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { const t = at(r + dr, c + dc); if (free(t)) out.push(t); } break;
      case 'B': slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]); break;
      case 'R': slide([[1, 0], [-1, 0], [0, 1], [0, -1]]); break;
      case 'Q': slide([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]); break;
      default: for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const t = at(r + dr, c + dc); if (free(t)) out.push(t); }
    }
    return out;
  }
  function inCheck(b, white) {
    const k = b.sq.findIndex((p) => p && p.k === 'K' && p.white === white);
    if (k < 0) return true;
    for (let i = 0; i < 64; i++) { const p = b.sq[i]; if (p && p.white !== white && pseudo(b, i).includes(k)) return true; }
    return false;
  }
  function raw(b, f, t) { const p = { ...b.sq[f] }; if (p.k === 'P' && ((t >> 3) === 0 || (t >> 3) === 7)) p.k = 'Q'; b.sq[t] = p; b.sq[f] = null; }
  function legal(b, i) { const p = b.sq[i]; if (!p) return []; return pseudo(b, i).filter((t) => { const n = cloneB(b); raw(n, i, t); return !inCheck(n, p.white); }); }
  function allLegal(b, white) { const o = []; for (let i = 0; i < 64; i++) { const p = b.sq[i]; if (p && p.white === white) for (const t of legal(b, i)) o.push([i, t]); } return o; }
  function moveB(b, f, t) {
    raw(b, f, t); b.last = [f, t]; b.moveCount++; b.whiteTurn = !b.whiteTurn;
    if (!allLegal(b, b.whiteTurn).length) b.result = inCheck(b, b.whiteTurn) ? (b.whiteTurn ? 2 : 1) : 3;
  }
  const material = (b) => b.sq.reduce((s, p) => (p ? s + (p.white ? -VAL[p.k] : VAL[p.k]) : s), 0);   // 똑봇(검은 말) 쪽이 +
  /** 똑봇: 두 수 앞까지 보고 말 값이 가장 좋은 수 */
  function chessBest(b) {
    const mine = allLegal(b, false); if (!mine.length) return null;
    const lv = AILevel.of('chess');
    if (lv === 0) {
      if (Math.random() < 0.35) return K.pick(mine);
      let best = null, bs = -Infinity;
      for (const m of mine) { const x = cloneB(b); raw(x, m[0], m[1]); const s = material(x) + Math.random() * 1.5; if (s > bs) { bs = s; best = m; } }
      return best;
    }
    let best = null, bestS = -10000;
    for (const m of mine) {
      const n = cloneB(b); raw(n, m[0], m[1]);
      const replies = allLegal(n, true);
      let worst = 10000;
      if (!replies.length) worst = inCheck(n, true) ? 1000 : 0;
      for (const r of replies) { const k = cloneB(n); raw(k, r[0], r[1]); worst = Math.min(worst, material(k)); }
      const tr = m[1] >> 3, tc = m[1] & 7;
      const center = tc >= 2 && tc <= 5 && tr >= 2 && tr <= 5 ? 0.15 : 0;
      const s = lv === 2 ? worst + center + allLegal(n, false).length * 0.01 + Math.random() * 0.05 : worst + Math.random() * 0.4 + (tr >= 2 && tr <= 5 ? 0.1 : 0);
      if (s > bestS) { bestS = s; best = m; }
    }
    return best;
  }
  /** 체스 말: 또렷한 테두리 + 아래 그림자 */
  function pieceEl(p, size) {
    const fill = p.white ? '#fff' : P.ink, rim = p.white ? P.ink : 'rgba(255,255,255,.92)';
    const sh = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; sh.push(`${(Math.cos(a) * 1.3).toFixed(2)}px ${(Math.sin(a) * 1.3).toFixed(2)}px 0 ${rim}`); }
    sh.push(`0 ${size * 0.05}px 1px rgba(0,0,0,.3)`);
    return h('div', { class: 'cb-pc', text: GLYPH[p.k] + '︎', style: `width:${size}px;height:${size}px;font-size:${size * 0.82}px;color:${fill};text-shadow:${sh.join(',')}` });
  }

  Dice.register('chess', (ctx) => {
    let b = newChess(), sel = null, thinking = false, peek = false, res = null, cell = 40;
    const wins = () => U.int('chessWins');
    const sb = K.statBar([]);
    const rival = K.seat({ mine: false });
    const me = K.seat({ mine: true });
    const boardEl = h('div', { class: 'board', style: 'padding:8px' });
    const grid = h('div', { style: `position:relative;width:100%;height:100%;border-radius:14px;overflow:hidden;box-shadow:0 0 0 3px ${P.green.e};cursor:pointer;touch-action:manipulation` });
    boardEl.append(grid);
    const fit = K.fit(1, boardEl, (w) => { cell = (w - 16) / 8; draw(false); });
    ctx.root.append(sb, rival, fit, me, h('div', { class: 'row' }, K.btn('새 판', () => newGame(), { light: true })), K.hint('내 말을 누르면 갈 수 있는 칸에 점이 생겨요. 폰이 끝까지 가면 퀸이 돼요'));
    const taken = (white) => {
      const wrap = h('div', { style: 'display:flex;gap:2px;align-items:center' });
      for (const [k, n] of [['Q', 1], ['R', 2], ['B', 2], ['N', 2], ['P', 8]]) {
        const now = b.sq.filter((p) => p && p.k === k && p.white === white).length;
        if (now < n) {
          const pe = pieceEl({ k, white }, 22); pe.style.position = 'relative';
          const box = h('div', { style: 'display:flex;align-items:center' }, h('div', { style: 'width:18px;height:24px;display:grid;place-items:center' }, pe));
          if (n - now > 1) box.append(h('span', { text: String(n - now), style: 'font-size:12.3px;color:var(--ink2)' }));
          wrap.append(box);
        }
      }
      return wrap;
    };
    const say = () => b.result === 1 ? '체크메이트! 졌어요' : b.result === 2 ? '체크메이트! 제가 이겼어요' : b.result === 3 ? '둘 곳이 없네요, 비겼어요' : thinking ? '음… 생각 중' : inCheck(b, true) ? '체크예요!' : b.moveCount === 0 ? '흰 말 먼저' : '다음 수!';
    const mySay = () => b.result === 1 ? '체크메이트, 이겼어요!' : b.result === 2 ? '다음엔 왕을 지켜요' : b.result === 3 ? '비긴 판이에요' : (thinking || !b.whiteTurn) ? 'AI 똑봇이 생각하는 중…' : inCheck(b, true) ? '체크! 왕을 피해요' : sel == null ? '내 차례 · 흰 말을 골라요' : '갈 칸을 눌러요';
    const draw = (slide = true) => {
      const m = material(b);
      sb.set([K.stat('이긴 판', wins()), K.stat('말 차이', m === 0 ? '0' : m < 0 ? '+' + -m : '-' + m, m < 0 ? P.green.e : m > 0 ? P.red.e : P.ink), K.stat('수', b.moveCount)]);
      rival.set({ turn: thinking || (!b.whiteTurn && b.result === 0), text: say(), thinking, extra: taken(true) });
      me.set({ turn: b.whiteTurn && b.result === 0 && !thinking, text: mySay(), extra: taken(false) });
      const moves = sel != null ? legal(b, sel) : [];
      const checkK = b.result === 0 && inCheck(b, b.whiteTurn) ? b.sq.findIndex((p) => p && p.k === 'K' && p.white === b.whiteTurn) : -1;
      K.clear(grid);
      for (let i = 0; i < 64; i++) {
        const r = i >> 3, c = i & 7;
        const s = h('div', { class: 'cb-sq', style: `left:${c * cell}px;top:${r * cell}px;width:${cell + 0.5}px;height:${cell + 0.5}px;background:${(r + c) % 2 === 0 ? '#FBF3E4' : '#2E9E4F'}` });
        const over = sel === i ? P.a(P.yellow.b, 0.9) : checkK === i ? P.a(P.red.b, 0.75) : b.last.includes(i) ? P.a(P.yellow.b, 0.5) : null;
        if (over) s.append(h('div', { style: `position:absolute;inset:0;background:${over}` }));
        grid.append(s);
      }
      for (let i = 0; i < 64; i++) {
        const p = b.sq[i]; if (!p) continue;
        const pe = pieceEl(p, cell);
        pe.style.left = (i & 7) * cell + 'px'; pe.style.top = (i >> 3) * cell + 'px';
        if (sel === i) { pe.style.transform = 'translateY(-3px) scale(1.12)'; pe.style.zIndex = 2; }
        if (slide && b.last.length === 2 && b.last[1] === i) {
          const f = b.last[0], dx = ((f & 7) - (i & 7)) * cell, dy = ((f >> 3) - (i >> 3)) * cell;
          pe.style.zIndex = 2; pe.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
        }
        grid.append(pe);
      }
      for (const i of moves) {
        const d = h('div', { class: 'cb-dot grow-in', style: `left:${(i & 7) * cell}px;top:${(i >> 3) * cell}px;width:${cell}px;height:${cell}px;z-index:3` });
        if (!b.sq[i]) d.append(h('div', { style: `width:${cell * 0.36}px;height:${cell * 0.36}px;border-radius:50%;background:${P.a(P.green.b, 0.75)};box-shadow:0 0 0 2px rgba(255,255,255,.8)` }));
        else d.append(h('div', { style: `width:${cell * 0.92}px;height:${cell * 0.92}px;border-radius:50%;border:4.5px solid ${P.red.b};background:${P.a(P.red.b, 0.18)};box-sizing:border-box` }));
        grid.append(d);
      }
      if (b.result !== 0 && !peek && !res) {
        res = ctx.result({
          title: b.result === 1 ? '체크메이트!' : b.result === 2 ? 'AI 똑봇의 체크메이트' : '비겼어요',
          detail: b.result === 1 ? `${b.moveCount}수 만에 AI 똑봇 왕을 잡았어요 · 이긴 판 ${wins()}` : b.result === 2 ? '왕 둘레를 비워 두지 않게 조심해요' : '둘 곳이 없어 비긴 판이에요',
          stars: b.result === 1 ? (b.moveCount <= 40 ? 3 : b.moveCount <= 70 ? 2 : 1) : null, win: b.result === 1,
          onPrimary: () => { res = null; newGame(); }, secondary: '판 보기', onSecondary: () => { res = null; peek = true; },
        });
      }
    };
    const newGame = () => { b = newChess(); sel = null; peek = false; thinking = false; if (res) { res.close(); res = null; } draw(false); };
    grid.addEventListener('click', (e) => {
      const p = K.local(e, grid), c = Math.floor(p.x / cell), r = Math.floor(p.y / cell);
      if (c < 0 || c > 7 || r < 0 || r > 7 || thinking || b.result !== 0 || !b.whiteTurn) return;
      const i = r * 8 + c, moves = sel != null ? legal(b, sel) : [];
      if (sel != null && moves.includes(i)) {
        moveB(b, sel, i); sel = null; S.play('tap');
        if (b.result === 1) { U.add('chessWins'); ctx.report('chess.wins', wins()); if (AILevel.of('chess') === 2) U.set('hardwin_chess', true); draw(); return; }
        if (b.result !== 0) { draw(); return; }
        thinking = true; draw();
        ctx.after(400, () => { const m = chessBest(b); thinking = false; if (m) { moveB(b, m[0], m[1]); S.play('tap'); } draw(); });
      } else if (b.sq[i] && b.sq[i].white) { sel = sel === i ? null : i; S.play('tick'); draw(false); }
      else if (sel != null) { sel = null; S.play('tick'); draw(false); }
    });
    draw(false);
  });

  /* ================= 윷놀이: 말 둘씩, 도 · 개 · 걸 · 윷 · 모, 지름길 ================= */
  const HOME = 100, SHORT = new Set([5, 10, 23]);
  const SPOTS = [...Array(20).keys(), 21, 22, 23, 24, 25, 26, 27, 28, 29];
  const onBoard = (s) => s >= 0 && s !== HOME;
  function ycell(i) {
    const d = (k) => 5 * k / 6;
    if (i >= 0 && i <= 5) return [5, 5 - i];
    if (i >= 6 && i <= 10) return [10 - i, 0];
    if (i >= 11 && i <= 15) return [0, i - 10];
    if (i >= 16 && i <= 19) return [i - 15, 5];
    if (i >= 21 && i <= 25) return [5 - d(i - 20), d(i - 20)];
    if (i === 26 || i === 27) return [d(i - 25), d(i - 25)];
    if (i === 28 || i === 29) return [d(i - 24), d(i - 24)];
    return [5, 5];
  }
  function ygo(s, n) {
    let cur = Math.max(0, s), prev = -1;
    for (let step = 0; step < n; step++) {
      let next;
      if (cur === 5 && step === 0) next = 21;
      else if (cur === 10 && step === 0) next = 26;
      else if (cur === 23) next = prev === 22 ? 24 : 28;
      else if (cur === 25) next = 15;
      else if (cur === 27) next = 23;
      else if (cur === 19 || cur === 29) return HOME;
      else next = cur + 1;
      prev = cur; cur = next;
    }
    return cur;
  }
  const yleft = (s) => { if (s === HOME) return 0; for (let k = 1; k <= 20; k++) if (ygo(s, k) === HOME) return k; return 20; };
  const YNAMES = { 0: '모', 1: '도', 2: '개', 3: '걸', 4: '윷' };
  const ylabel = (n) => (n === 5 ? '모' : YNAMES[n] || '');
  const newYut = () => ({ pos: [[-1, -1], [-1, -1]], turn: 0, pending: [], canThrow: true, again: false, lastName: '', log: '윷을 던져 출발!', over: false, winner: -1 });
  const yhome = (g, p) => g.pos[p].filter((s) => s === HOME).length;
  function ythrown(g, p, flats) {
    if (g.turn !== p || !g.canThrow) return;
    g.lastName = YNAMES[flats]; g.pending.push(flats === 0 ? 5 : flats);
    g.canThrow = flats === 4 || flats === 0; g.again = g.canThrow;
    g.log = `${g.lastName}!${g.canThrow ? ' 한 번 더' : ''}`;
  }
  function ymovable(g, p) {
    const m = [0, 1].filter((k) => onBoard(g.pos[p][k]));
    const k0 = [0, 1].find((k) => g.pos[p][k] < 0); if (k0 !== undefined) m.push(k0);
    const seen = new Set(), out = [];
    for (const k of m) { const s = g.pos[p][k]; if (s < 0 || !seen.has(s)) { out.push(k); if (s >= 0) seen.add(s); } }
    return out;
  }
  function yapply(g, p, k, at) {
    if (g.turn !== p || g.canThrow || at < 0 || at >= g.pending.length) return;
    const n = g.pending.splice(at, 1)[0];
    const from = g.pos[p][k], to = ygo(from, n);
    const group = from >= 0 ? [0, 1].filter((q) => g.pos[p][q] === from) : [k];
    for (const q of group) g.pos[p][q] = to;
    let caught = false;
    if (to !== HOME) for (let e = 0; e < 2; e++) if (g.pos[1 - p][e] === to) { g.pos[1 - p][e] = -1; caught = true; }
    if (caught) g.log = '잡았다! 한 번 더';
    else if (to === HOME) g.log = '말이 들어왔어요';
    else if (SHORT.has(to)) g.log = '다음엔 지름길!';
    if (yhome(g, p) === 2) { g.over = true; g.winner = p; g.pending = []; g.log = p === 0 ? '내가 이겼어요!' : 'AI 똑봇이 이겼어요'; return; }
    if (caught) { g.canThrow = true; g.again = true; }
    else if (!g.pending.length) { g.turn = 1 - g.turn; g.canThrow = true; g.again = false; }
  }
  /** 똑봇: 잡기 > 들어오기 > 지름길 자리 > 많이 가기, 잡힐 자리는 조금 피해요 */
  function yutPick(g) {
    let best = null, top = -Infinity;
    g.pending.forEach((n, at) => {
      for (const k of ymovable(g, 1)) {
        const from = g.pos[1][k], to = ygo(from, n);
        const load = from >= 0 ? g.pos[1].filter((s) => s === from).length : 1;
        let s = (yleft(from) - yleft(to)) * load;
        if (to === HOME) s += 12 * load;
        else {
          if (g.pos[0].includes(to)) s += 40;
          if (SHORT.has(to)) s += 8;
          if (g.pos[1].includes(to)) s += 3;
          if (g.pos[0].some((e) => onBoard(e) && [1, 2, 3, 4, 5].some((q) => ygo(e, q) === to))) s -= 4 * load;
        }
        if (s > top) { top = s; best = { k, at }; }
      }
    });
    return best;
  }
  /** 윷 말: 편 색 받침 위 얼굴 + 번호 */
  function token(pl, size, num, home) {
    const c = pl === 0 ? P.me : P.rival;
    const t = h('div', { class: 'cb-tok', style: `width:${size}px;height:${size}px` }, h('div', { class: 'e', style: `background:${c.e}` }), h('div', { class: 'b', style: `background:${c.b}` }, K.pic(pl === 0 ? 'x_boss' : 'x_bot')));
    if (num) { const bs = Math.max(14, size * 0.46); t.append(h('div', { class: 'n', text: String(num), style: `width:${bs}px;height:${bs}px;left:${-bs * 0.28}px;top:${-bs * 0.28}px;font-size:${bs * 0.68}px;color:${c.e};border:1.5px solid ${c.e}` })); }
    if (home) t.append(h('div', { class: 'ok', html: '<svg viewBox="0 0 24 24" width="9" height="9"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>' }));
    return t;
  }
  function stick(flat) {
    const el = h('div', { class: 'cb-stick' }, h('div', { class: 'e' }), h('div', { class: 'f' }));
    el.setFlat = (f) => {
      el.children[0].style.background = f ? '#D9A15A' : '#7A3F12';
      const face = el.children[1];
      face.style.background = f ? 'linear-gradient(#FFF3DC,#F6DDB2)' : 'linear-gradient(90deg,#D4823A,#A65A1E)';
      face.innerHTML = f ? `<svg viewBox="0 0 10 10" width="9" height="9"><path d="M2 2l6 6M8 2L2 8" stroke="${P.red.b}" stroke-width="2.6" stroke-linecap="round"/></svg>`.repeat(3) : '<div style="position:absolute;left:4px;top:8px;bottom:8px;width:4px;border-radius:2px;background:rgba(255,255,255,.3)"></div>';
    };
    el.setFlat(flat); return el;
  }

  Dice.register('yut', (ctx) => {
    let g = newYut(), throwing = false, peek = false, sel = 0, actor = 0, res = null, c = 50;
    let flats = [true, false, true, false], tilt = [-9, -3, 3, 9];
    const wins = () => U.int('yutWins');
    const sb = K.statBar([]);
    const rival = K.seat({ mine: false });
    const boardEl = h('div', { class: 'board', style: 'padding:10px' });
    const area = h('div', { style: 'position:relative;width:100%;height:100%' });
    const bg = h('div', { style: 'position:absolute;inset:0' });
    const sticksEl = h('div', { style: 'position:absolute;inset:0;pointer-events:none;z-index:4' });
    const nameEl = h('div', { style: 'position:absolute;transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;z-index:4' });
    const logEl = h('div', { style: 'position:absolute;transform:translate(-50%,-50%);z-index:4;pointer-events:none' });
    const layer = h('div', { style: 'position:absolute;inset:0;z-index:5' });
    area.append(bg, sticksEl, nameEl, logEl, layer); boardEl.append(area);
    const sticks = [0, 1, 2, 3].map((i) => stick(flats[i]));
    sticks.forEach((s) => sticksEl.append(s));
    const fit = K.fit(1, boardEl, (w) => { c = (w - 20) / 6; drawBg(); placeSticks(); draw(); });
    const panel = h('div', { class: 'board', style: 'border-radius:20px;padding:10px 14px;display:flex;align-items:center;gap:10px;flex:none' });
    const controls = h('div', { class: 'row' });
    ctx.root.append(sb, rival, fit, panel, controls);

    const drawBg = () => {
      const W = c * 6;
      let spots = '';
      for (const i of SPOTS) {
        const [x, y] = ycell(i), corner = i === 0 || SHORT.has(i), d = corner ? c * 0.66 : c * 0.44, cx = c * (x + 0.5), cy = c * (y + 0.5);
        const base = corner ? (i === 0 ? P.red.b : P.yellow.b) : '#fff', edge = corner ? (i === 0 ? P.red.e : P.yellow.e) : P.chalk.e;
        spots += `<circle cx="${cx}" cy="${cy + 3}" r="${d / 2}" fill="${edge}"/><circle cx="${cx}" cy="${cy}" r="${d / 2}" fill="${base}"/><ellipse cx="${cx}" cy="${cy - d * 0.24}" rx="${d * 0.2}" ry="${d * 0.1}" fill="rgba(255,255,255,.45)"/>`;
      }
      bg.innerHTML = `<svg width="${W}" height="${W}" style="position:absolute;inset:0"><defs><linearGradient id="yb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE6B8"/><stop offset="1" stop-color="#F7CF8C"/></linearGradient></defs>
<rect width="${W}" height="${W}" rx="18" fill="url(#yb)"/><rect x="${c / 2}" y="${c / 2}" width="${c * 5}" height="${c * 5}" rx="8" fill="none" stroke="rgba(154,84,24,.55)" stroke-width="3"/>
<path d="M${c / 2} ${c / 2}L${c * 5.5} ${c * 5.5}M${c * 5.5} ${c / 2}L${c / 2} ${c * 5.5}" stroke="rgba(154,84,24,.45)" stroke-width="2.5" stroke-dasharray="5 5"/>${spots}
<text x="${c * 5.5}" y="${c * 5.5 + 5}" text-anchor="middle" font-family="UNZ, sans-serif" font-size="13.4" fill="#fff">출발</text></svg>`;
    };
    const placeSticks = () => {
      const k = c * 0.9 / 74, w = c * 0.36, gap = c * 0.02, total = w * 4 + gap * 3;
      sticks.forEach((s, i) => {
        s.style.left = c * 3 - total / 2 + i * (w + gap) + w / 2 - 10 + 'px'; s.style.top = c * 1.45 - 37 + 'px';
        s.style.transform = `rotate(${tilt[i]}deg) scale(${k})`;
        s.setFlat(flats[i]);
      });
    };
    const flyAnim = () => {
      const dir = actor === 0 ? 1 : -1, k = c * 0.9 / 74;
      sticks.forEach((s, i) => {
        const sg = i % 2 === 0 ? 1 : -1, tl = tilt[i], sx = (1.5 - i) * 0.5 * c, mx = (i - 1.5) * 0.25 * c;
        const T = (x, y, spin, ry, sc) => `translate(${x}px,${y}px) rotate(${spin + tl}deg) rotateY(${ry}deg) scale(${sc * k})`;
        s.animate([
          { transform: T(sx, 2.6 * dir * c, 0, 0, 0.6), offset: 0 },
          { transform: T(mx * 0.7, -0.7 * c, sg * 250, 400, 1.25), offset: 0.4 },
          { transform: T(mx * 0.3, 0, sg * 320, 600, 1.05), offset: 0.65 },
          { transform: T(mx * 0.1, -0.18 * c, sg * 350, 690, 1), offset: 0.82 },
          { transform: T(0, 0, sg * 360, 720, 1), offset: 1 },
        ], { duration: 820, delay: i * 40, easing: 'ease-out', fill: 'backwards' });
      });
    };
    const pickAt = () => Math.min(sel, Math.max(0, g.pending.length - 1));
    const pickN = () => (g.pending.length ? g.pending[pickAt()] : null);
    const rivalSay = () => {
      if (g.over) return g.winner === 1 ? '제가 먼저 들어왔어요!' : '졌어요… 한 판 더!';
      const short = g.pos[1].some((s) => SHORT.has(s));
      if (g.turn === 1) return throwing ? '윷 던져요!' : short ? '지름길로 질러갈게요!' : '어느 말을 갈까…';
      return short ? '다음엔 지름길로 가요!' : '노란 모서리에 서면 지름길!';
    };
    const tokensRow = (pl, size) => h('div', { style: 'display:flex;gap:5px' }, [0, 1].map((k) => { const s = g.pos[pl][k]; const t = token(pl, size, k + 1, s === HOME); t.style.position = 'relative'; t.style.opacity = onBoard(s) ? (size > 30 ? 0.3 : 0.35) : 1; return t; }));
    const chips = () => {
      const kinds = [];
      g.pending.forEach((n, at) => { const e = kinds.find((x) => x.n === n); if (e) e.c++; else kinds.push({ n, at, c: 1 }); });
      const row = h('div', { style: 'display:flex;gap:5px;flex:none' });
      for (const e of kinds) {
        const on = !g.canThrow && pickN() === e.n;
        const b = h('button', { type: 'button', class: 'cb-chip' + (on ? ' on' : ''), text: ylabel(e.n) + (e.c > 1 ? '×' + e.c : ''), disabled: g.canThrow || throwing, 'aria-label': `${ylabel(e.n)} ${e.n}칸` });
        b.onclick = () => { sel = e.at; S.play('tick'); draw(); };
        row.append(b);
      }
      return row;
    };
    let lastPosKey = '';
    const draw = () => {
      sb.set([K.stat('나 · 들어온 말', `${yhome(g, 0)}/2`, P.me.e), K.stat('AI 똑봇', `${yhome(g, 1)}/2`, P.rival.e), K.stat('이긴 판', wins())]);
      rival.set({ turn: g.turn === 1 && !g.over, text: rivalSay(), thinking: g.turn === 1 && !g.over, extra: tokensRow(1, 26) });
      // 이름 · 소식
      nameEl.style.left = c * 3 + 'px'; nameEl.style.top = c * 3.95 + 'px';
      const nm = g.lastName || ' ';
      if (nameEl.dataset.k !== nm + throwing) {
        nameEl.dataset.k = nm + throwing;
        K.clear(nameEl).append(h('div', { class: throwing ? '' : 'pop-in', text: nm, style: `font-size:${c * 0.56 * 1.12}px;color:${g.lastName === '윷' || g.lastName === '모' ? P.red.b : P.ink};opacity:${throwing ? 0 : 1}` }));
      }
      logEl.style.left = c * 3 + 'px'; logEl.style.top = c * 4.72 + 'px'; logEl.style.width = c * 3.4 + 'px';
      if (logEl.dataset.k !== g.log + actor) { logEl.dataset.k = g.log + actor; K.clear(logEl).append(logBubble(g.log, actor === 0)); }
      // 말 · 갈 자리
      K.clear(layer);
      const n = pickN();
      if (g.turn === 0 && !g.over && !throwing && !g.canThrow && n != null) {
        const mv = ymovable(g, 0);
        for (const k of mv) {
          const to = ygo(g.pos[0][k], n), [x, y] = ycell(to === HOME ? 0 : to);
          const same = mv.filter((q) => ygo(g.pos[0][q], n) === to);
          const off = same.length > 1 ? (k === same[0] ? -c * 0.28 : c * 0.28) : 0;
          const b = h('button', { type: 'button', class: 'cb-target', 'aria-label': `${k + 1}번 말 여기로`, text: to === HOME ? `${k + 1} 골인` : String(k + 1), style: `left:${c * (x + 0.5) + off}px;top:${c * (y + 0.5)}px;width:${c * 0.7}px;height:${c * 0.7}px;font-size:${c * (to === HOME ? 0.2 : 0.3)}px` });
          b.onclick = () => move(k);
          layer.append(b);
        }
      }
      for (let pl = 0; pl < 2; pl++) for (let k = 0; k < 2; k++) {
        const s = g.pos[pl][k]; if (!onBoard(s)) continue;
        const [x, y] = ycell(s), size = c * 0.62;
        const t = token(pl, size, k + 1);
        t.style.left = c * (x + 0.5) + (pl === 0 ? -6 : 6) + k * 4 - size / 2 + 'px'; t.style.top = c * (y + 0.32) - size / 2 + 'px'; t.style.zIndex = 2 + pl; t.style.pointerEvents = 'none';
        layer.append(t);
      }
      const pk = JSON.stringify(g.pos); if (lastPosKey && pk !== lastPosKey) S.play('tap'); lastPosKey = pk;
      // 아래 상자: 나 · 똑봇의 말
      K.clear(panel);
      const side = (pl) => {
        const col = pl === 0 ? P.me : P.rival, waiting = g.pos[pl].filter((s) => s < 0).length, home = yhome(g, pl);
        const box = h('div', { style: 'flex:1;min-width:0;display:flex;align-items:center;gap:8px' });
        if (pl === 0) box.append(duelTurn(g.turn === 0));
        box.append(h('div', { style: 'display:flex;flex-direction:column;gap:2px;min-width:0' }, h('div', { text: pl === 0 ? '나' : 'AI 똑봇', style: `font-size:13.4px;color:${col.e}` }), tokensRow(pl, 32),
          h('div', { text: home === 2 ? '다 들어왔어요' : `남은 말 ${waiting} · 들어온 말 ${home}`, style: 'font-family:-apple-system,system-ui,sans-serif;font-size:10px;color:var(--ink2);white-space:nowrap' })));
        return box;
      };
      panel.append(side(0), h('div', { style: 'width:1px;height:44px;background:var(--line);flex:none' }), side(1));
      // 단추
      K.clear(controls);
      if (g.over) controls.append(K.btn('한 판 더', () => newGame(), { color: P.green }));
      else if (g.turn === 0 && !throwing && !g.canThrow) {
        if (g.pending.length > 1) controls.append(chips());
        for (const k of ymovable(g, 0)) controls.append(K.btn(g.pos[0][k] < 0 ? `${k + 1}번 말 내기` : `${k + 1}번 말 가기`, () => move(k), { color: P.me }));
      } else {
        if (g.turn === 0 && g.pending.length) controls.append(chips());
        const b = K.btn(g.turn === 0 ? (g.again ? '한 번 더 던지기' : '윷 던지기') : 'AI 똑봇 차례…', async () => { await toss(0); autoMove(); }, { color: g.turn === 0 ? P.orange : P.red });
        b.disabled = g.turn !== 0 || throwing; if (g.turn !== 0) b.style.opacity = 0.7;
        controls.append(b);
      }
      if (g.over && !peek && !res) {
        res = ctx.result({
          title: g.winner === 0 ? '말 둘 다 들어왔어요!' : 'AI 똑봇이 먼저 들어왔어요',
          detail: g.winner === 0 ? `AI 똑봇을 이겼어요 · 이긴 판 ${wins()}` : '윷 · 모가 나오면 한 번 더, 잡으면 또 한 번!',
          stars: g.winner === 0 ? (yhome(g, 1) === 0 ? 3 : 2) : null, win: g.winner === 0,
          onPrimary: () => { res = null; newGame(); }, secondary: '판 보기', onSecondary: () => { res = null; peek = true; },
        });
      }
    };
    const toss = async (p) => {
      if (throwing) return;
      throwing = true; actor = p; S.play('whoosh'); draw(); flyAnim();
      for (let k = 0; k < 9; k++) { flats = flats.map(() => Math.random() < 0.5); tilt = tilt.map(() => -40 + Math.random() * 80); placeSticks(); S.play('place'); await ctx.sleep(80); }
      flats = [0, 1, 2, 3].map(() => Math.random() < 0.5);
      tilt = [0, 1, 2, 3].map((i) => (i - 2) * 6 + 3 + (-3 + Math.random() * 6));
      placeSticks(); S.play('place');
      throwing = false;
      ythrown(g, p, flats.filter(Boolean).length);
      draw();
    };
    const move = (k) => {
      if (g.turn !== 0 || g.canThrow || throwing || !g.pending.length || !ymovable(g, 0).includes(k)) return;
      actor = 0; yapply(g, 0, k, pickAt()); sel = 0; draw();
      afterMove(); autoMove();
    };
    /** 고를 것이 하나뿐이면 저절로 가요 */
    const autoMove = async () => {
      const ok = () => g.turn === 0 && !g.over && !g.canThrow && g.pending.length === 1 && ymovable(g, 0).length === 1;
      if (!ok()) return;
      await ctx.sleep(350);
      if (ok()) move(ymovable(g, 0)[0]);
    };
    const afterMove = () => {
      if (g.over) { if (g.winner === 0) { U.add('yutWins'); ctx.report('yut.wins', wins()); } draw(); return; }
      if (g.turn === 1) ctx.after(700, rivalTurn);
    };
    /** 똑봇 차례: 윷 · 모면 먼저 더 던지고, 다 모이면 가장 좋은 윷 · 말 짝부터 하나씩 */
    const rivalTurn = async () => {
      while (g.turn === 1 && !g.over) {
        if (g.canThrow) await toss(1);
        else { const m = yutPick(g); if (!m) break; actor = 1; yapply(g, 1, m.k, m.at); draw(); }
        if (g.turn === 1) await ctx.sleep(750);
      }
      afterMove();
    };
    const newGame = () => { g = newYut(); peek = false; sel = 0; actor = 0; if (res) { res.close(); res = null; } lastPosKey = ''; draw(); };
    draw();
  });

  /* ================= 주사위 한 바퀴: 열여섯 칸을 돌며 빈 밭을 하트로 사요, 열두 바퀴 ================= */
  const TILES = [
    ['출발', '🏁', 0, 'start'], ['당근밭', '🥕', 2], ['딸기밭', '🍓', 3], ['선물', '🎁', 0, 'gift'],
    ['포도밭', '🍇', 3], ['쉼터', '🪑', 0, 'rest'], ['사과밭', '🍎', 4], ['찻집', '🍵', 0, 'tea'],
    ['수박밭', '🍉', 5], ['여행', '🎈', 0, 'trip'], ['배밭', '🍐', 4], ['귤밭', '🍊', 5],
    ['선물', '🎁', 0, 'gift'], ['꽃밭', '🌷', 6], ['축제', '🎉', 0, 'fest'], ['옥수수밭', '🌽', 6],
  ].map(([name, icon, cost, kind = 'field']) => ({ name, icon, cost, kind }));
  const ROUNDS = 12;
  const bcell = (i) => (i <= 4 ? [i, 0] : i <= 8 ? [4, i - 4] : i <= 12 ? [4 - (i - 8), 4] : [0, 4 - (i - 12)]);
  const newBG = () => ({ pos: [0, 0], hearts: [15, 15], owner: Array(16).fill(null), turn: 0, turnsTaken: [0, 0], log: '주사위를 돌려 출발해요!', over: false, winner: -1 });
  const round = (g) => Math.min(ROUNDS, g.turnsTaken[0] + 1);
  const owned = (g, p) => g.owner.filter((o) => o === p).length;
  const bscore = (g, p) => g.hearts[p] + g.owner.reduce((s, o, i) => (o === p ? s + TILES[i].cost : s), 0);
  const who = (p) => (p === 0 ? '나' : 'AI 똑봇');
  function bstep(g, p) { g.pos[p] = (g.pos[p] + 1) % 16; if (g.pos[p] === 0) { g.hearts[p] += 3; g.log = `${who(p)} 한 바퀴! ♥3 받았어요`; } }
  function bbuy(g, p, i) { g.hearts[p] -= TILES[i].cost; g.owner[i] = p; g.log = `${who(p)}${p === 0 ? '는' : '가'} ${TILES[i].name}을 샀어요`; }
  function bland(g, p) {
    const i = g.pos[p], t = TILES[i];
    switch (t.kind) {
      case 'gift': { const n = K.rint(1, 3); g.hearts[p] += n; g.log = `선물 상자! ${who(p)} ♥${n}`; break; }
      case 'fest': g.hearts[p] += 2; g.hearts[1 - p] += 1; g.log = '축제! 모두 하트를 받았어요'; break;
      case 'trip': { const to = K.pick([1, 2, 4, 6, 8, 10, 11, 13, 15]); g.pos[p] = to; g.log = `${who(p)} ${TILES[to].name}으로 여행!`; break; }
      case 'tea': g.hearts[p] = Math.max(0, g.hearts[p] - 1); g.log = '찻집에서 차 한 잔 ♥1'; break;
      case 'rest': g.log = '쉼터에서 잠깐 쉬어요'; break;
      case 'start': g.log = '출발 칸!'; break;
      default: {
        const o = g.owner[i];
        if (o != null && o !== p) { const fee = t.cost; g.hearts[p] -= fee; g.hearts[o] += fee; g.log = `${who(o)}의 ${t.name}! 구경값 ♥${fee}`; }
        else if (o === p) g.log = '내 밭이에요';
        else g.log = `${t.name} · 하트가 모자라요`;
      }
    }
  }
  function bnext(g) {
    g.turnsTaken[g.turn]++;
    if (g.hearts[0] < 0 || g.hearts[1] < 0 || (g.turnsTaken[0] >= ROUNDS && g.turnsTaken[1] >= ROUNDS)) {
      g.over = true;
      const a = g.hearts[0] < 0 ? -1 : bscore(g, 0), b = g.hearts[1] < 0 ? -1 : bscore(g, 1);
      g.winner = a === b ? 2 : a > b ? 0 : 1;
      g.log = g.winner === 2 ? `비겼어요! (${a} : ${b})` : g.winner === 0 ? `내가 이겼어요! (${a} : ${b})` : `AI 똑봇이 이겼어요 (${a} : ${b})`;
      return;
    }
    g.turn = 1 - g.turn;
  }
  const PIPS = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]] };
  const dieFace = (n) => `<svg viewBox="0 0 100 100" style="width:72%;height:72%"><rect x="6" y="6" width="88" height="88" rx="20" fill="#fff"/>${PIPS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${P.red.b}"/>`).join('')}</svg>`;

  Dice.register('boardgame', (ctx) => {
    let g = newBG(), face = 1, rolling = false, offer = null, peek = false, fromMe = true, actor = 0, res = null, c = 60;
    const wins = () => U.int('boardWins');
    const score = h('div', { class: 'cb-score' });
    const purse = (p) => {
      const col = p === 0 ? P.me : P.rival;
      return h('div', { style: 'display:flex;gap:8px' },
        h('div', { style: 'text-align:right' }, h('div', { text: '밭', style: 'font-size:13.4px;color:var(--ink2)' }), h('div', { text: String(owned(g, p)), style: `font-size:19px;color:${col.e}` })),
        h('div', { style: 'text-align:right' }, h('div', { text: '하트', style: 'font-size:13.4px;color:var(--ink2)' }), h('div', { text: '♥' + g.hearts[p], style: `font-size:21px;color:${P.red.b}` })));
    };
    const rival = K.seat({ mine: false });
    const me = K.seat({ mine: true });
    const boardEl = h('div', { class: 'board', style: 'padding:10px' });
    const area = h('div', { style: 'position:relative;width:100%;height:100%' });
    const center = h('div', { style: 'position:absolute;background:var(--paper2)' });
    const mid = h('div', { style: 'position:absolute;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);z-index:2' });
    const die = K.toy(P.red, { r: 14, d: 4 });
    const logBox = h('div');
    mid.append(die, logBox);
    const tilesEl = h('div', { style: 'position:absolute;inset:0' });
    const tokEl = h('div', { style: 'position:absolute;inset:0;pointer-events:none;z-index:3' });
    area.append(center, tilesEl, mid, tokEl); boardEl.append(area);
    const fit = K.fit(1, boardEl, (w) => { c = (w - 20) / 5; layout(); draw(); });
    const controls = h('div', { class: 'row' });
    ctx.root.append(score, rival, fit, me, controls, K.hint('빈 밭에 서면 하트로 살 수 있어요. 남의 밭에 서면 구경값을 내요'));
    const layout = () => {
      Object.assign(center.style, { left: c + 4 + 'px', top: c + 4 + 'px', width: c * 3 - 8 + 'px', height: c * 3 - 8 + 'px', borderRadius: c * 0.3 + 'px' });
      mid.style.left = c * 2.5 + 'px'; mid.style.top = c * 2.5 + 'px'; mid.style.gap = c * 0.12 + 'px';
      die.style.width = c + 'px'; die.style.height = c + 4 + 'px'; die.style.setProperty('--r', c * 0.24 + 'px');
      logBox.style.width = c * 2.8 + 'px';
      die.faceEl.innerHTML = dieFace(face);
    };
    const rivalSay = () => g.over ? (g.winner === 1 ? '제가 이겼어요!' : g.winner === 0 ? '졌어요… 한 판 더!' : '비겼네요') : g.turn === 1 ? (rolling ? '주사위 굴려요!' : '어디 설까…') : `${TILES[g.pos[1]].name}에 있어요`;
    const mySay = () => g.over ? (g.winner === 0 ? '내가 이겼어요!' : '다음 판엔 밭을 더 사요') : offer != null ? `${TILES[offer].name} 살까요?` : g.turn === 0 ? (rolling ? '데굴데굴…' : '내 차례 · 주사위를 돌려요') : `${TILES[g.pos[0]].name}에 있어요`;
    const tileColor = (i) => { const o = g.owner[i]; if (o != null) return o === 0 ? P.me : P.rival; return TILES[i].cost > 0 ? P.chalk : P.yellow; };
    let lastOwned = 0, lastPos = '0,0';
    const draw = () => {
      // 위 점수판
      const a = bscore(g, 0), b = bscore(g, 1);
      K.clear(score);
      const side = (p, sc, lead) => {
        const col = p === 0 ? P.me : P.rival;
        const el = h('div', { class: 'cb-side', style: `background:${P.a(col.l, lead ? 0.38 : 0.16)};border-color:${lead ? col.b : 'transparent'};justify-content:${p === 0 ? 'flex-start' : 'flex-end'}` });
        const txt = h('div', { style: `display:flex;flex-direction:column;align-items:${p === 0 ? 'flex-start' : 'flex-end'}` }, h('div', { class: 'l', text: p === 0 ? '나' : 'AI 똑봇', style: `color:${col.e}` }), h('div', { class: 'v', text: String(sc), style: `color:${col.e}` }), h('small', { text: '하트 + 밭값' }));
        const f = K.face(p === 0 ? 'x_boss' : 'x_bot', col, 42);
        if (p === 0) el.append(f, txt); else el.append(txt, f);
        if (g.turn === p && !g.over) el.append(h('div', { class: 'turn', text: '차례', style: `background:${col.b};${p === 0 ? 'right:4px' : 'left:4px'}` }));
        return el;
      };
      score.append(side(0, a, a > b), h('div', { class: 'cb-round' }, h('div', { text: '바퀴', style: 'font-size:13.4px;color:var(--ink2)' }), h('div', { class: 'v', text: String(round(g)) }), h('div', { text: '/ ' + ROUNDS, style: 'font-size:13.4px;color:var(--ink2)' })), side(1, b, b > a), h('div', { class: 'cb-wins', text: '이긴 판 ' + wins() }));
      rival.set({ turn: g.turn === 1 && !g.over, text: rivalSay(), thinking: g.turn === 1 && !g.over, extra: purse(1) });
      me.set({ turn: g.turn === 0 && !g.over, text: mySay(), extra: purse(0) });
      if (logBox.dataset.k !== g.log + actor) { logBox.dataset.k = g.log + actor; K.clear(logBox).append(logBubble(g.log, actor === 0)); }
      // 칸
      K.clear(tilesEl);
      for (let i = 0; i < 16; i++) {
        const [x, y] = bcell(i), t = TILES[i], own = g.owner[i];
        const tile = K.toy(tileColor(i), { r: c * 0.2, d: 4, cls: 'cb-tile' }, h('div', { text: t.icon, style: `font-size:${c * 0.28}px` }), h('div', { text: t.name, style: `font-size:${Math.min(c * 0.15 * 1.12, (c - 12) / t.name.length)}px;color:${own == null ? P.ink : '#fff'};white-space:nowrap` }), t.cost > 0 ? h('div', { text: '♥' + t.cost, style: `font-size:${c * 0.14 * 1.12}px;color:${own == null ? P.red.b : 'rgba(255,255,255,.9)'}` }) : null);
        Object.assign(tile.style, { left: x * c + 3 + 'px', top: y * c + 3 + 'px', width: c - 6 + 'px', height: c - 6 + 'px' });
        if (own != null) { const pc = K.pic(own === 0 ? 'x_boss' : 'x_bot', 'grow-in'); pc.style.cssText = `position:absolute;right:3px;top:3px;width:${c * 0.3}px;height:${c * 0.3}px`; tile.append(pc); }
        tilesEl.append(tile);
      }
      // 말
      K.clear(tokEl);
      for (const p of [0, 1]) {
        const [x, y] = bcell(g.pos[p]), col = p === 0 ? P.me : P.rival, sc = g.turn === p && !g.over ? 1.08 : 0.94;
        const t = h('div', { style: `position:absolute;width:${c * 0.5}px;height:${c * 0.5}px;left:${c * (x + (p === 0 ? 0.32 : 0.68)) - c * 0.25}px;top:${c * (y + 0.58) - c * 0.25}px;transform:scale(${sc});z-index:${g.turn === p ? 3 : 2};transition:left .25s cubic-bezier(.3,1.5,.5,1),top .25s cubic-bezier(.3,1.5,.5,1)` },
          h('div', { style: `position:absolute;left:0;right:0;bottom:${-c * 0.1}px;height:${c * 0.14}px;border-radius:50%;background:rgba(0,0,0,.22);filter:blur(1px)` }),
          h('div', { style: `position:absolute;inset:0;border-radius:50%;background:${col.b};border:2px solid #fff` }));
        const pc = K.pic(p === 0 ? 'x_boss' : 'x_bot'); pc.style.cssText = `position:absolute;left:${c * 0.04}px;top:${c * 0.04}px;width:${c * 0.42}px;height:${c * 0.42}px`;
        t.append(pc); tokEl.append(t);
      }
      const pk = g.pos.join(','); if (pk !== lastPos) S.play('tap'); lastPos = pk;
      if (owned(g, 0) > lastOwned) S.play('good'); lastOwned = owned(g, 0);
      // 단추
      K.clear(controls);
      if (g.over) controls.append(K.btn('한 판 더', () => newGame(), { color: P.green }));
      else if (offer != null) {
        const i = offer;
        controls.append(K.btn('지나가기', () => { offer = null; endMyTurn(); }, { light: true }), K.btn(`${TILES[i].name} 사기 ♥${TILES[i].cost}`, () => { bbuy(g, 0, i); offer = null; endMyTurn(); }, { color: P.green }));
      } else {
        const b = K.btn(g.turn === 0 ? '주사위 돌리기' : 'AI 똑봇 차례…', () => roll(), { color: g.turn === 0 ? P.orange : P.red });
        b.disabled = g.turn !== 0 || rolling; if (g.turn !== 0) b.style.opacity = 0.7;
        controls.append(b);
      }
      if (g.over && !peek && !res) {
        res = ctx.result({
          title: g.winner === 0 ? '내가 이겼어요!' : g.winner === 1 ? 'AI 똑봇이 이겼어요' : '비겼어요',
          detail: `하트 + 밭값  나 ${a} : AI 똑봇 ${b}`,
          stars: g.winner === 0 ? (a - b >= 15 ? 3 : a - b >= 6 ? 2 : 1) : null, win: g.winner === 0,
          onPrimary: () => { res = null; newGame(); }, secondary: '판 보기', onSecondary: () => { res = null; peek = true; },
        });
      }
    };
    /** 던진 쪽(나 = 아래, 똑봇 = 위)에서 날아와 데굴데굴 구르다 통통 멈춰요 */
    const fly = () => {
      const d = fromMe ? 1 : -1;
      const T = (x, y, spin, tl, s) => `translate(${x * c}px,${y * c}px) rotate(${spin}deg) rotate3d(1,.55,0,${tl}deg) scale(${s})`;
      die.animate([
        { transform: T(-0.9 * d, 1.9 * d, 0, 0, 0.55), offset: 0 },
        { transform: T(-0.1 * d, -0.45, 300 * d, 330, 1.3), offset: 0.36 },
        { transform: T(0.2 * d, 0, 480 * d, 560, 0.95), offset: 0.56 },
        { transform: T(0.12 * d, -0.16, 600 * d, 660, 1), offset: 0.7 },
        { transform: T(0.04 * d, 0, 680 * d, 700, 1), offset: 0.82 },
        { transform: T(0, -0.04, 710 * d, 715, 1), offset: 0.9 },
        { transform: T(0, 0, 720 * d, 720, 1), offset: 1 },
      ], { duration: 920, easing: 'ease-out' });
    };
    const roll = () => { if (!rolling && g.turn === 0 && !g.over) play(0); };
    const play = async (p) => {
      rolling = true; actor = p; fromMe = p === 0; S.play('whoosh'); draw(); fly();
      for (let k = 0; k < 11; k++) { face = K.rint(1, 6); die.faceEl.innerHTML = dieFace(face); await ctx.sleep(70); }
      const d = K.rint(1, 6); face = d; die.faceEl.innerHTML = dieFace(face);
      rolling = false; draw();
      for (let k = 0; k < d; k++) { bstep(g, p); draw(); await ctx.sleep(180); }
      const i = g.pos[p], t = TILES[i];
      if (t.cost > 0 && g.owner[i] == null && g.hearts[p] >= t.cost) {
        if (p === 0) { offer = i; g.log = `${t.name}에 섰어요. 살까요?`; draw(); return; }
        if (g.hearts[1] - t.cost >= 3 || Math.random() < 0.35) bbuy(g, 1, i); else g.log = `AI 똑봇이 ${t.name}은 지나갔어요.`;
      } else bland(g, p);
      if (p === 0) endMyTurn();
      else { bnext(g); if (g.over) finish(); draw(); }
    };
    const endMyTurn = () => {
      bnext(g);
      if (g.over) { finish(); draw(); return; }
      draw();
      ctx.after(800, () => play(1));
    };
    const finish = () => { if (g.winner === 0) { U.add('boardWins'); ctx.report('board.wins', wins()); } };
    const newGame = () => { g = newBG(); offer = null; peek = false; rolling = false; if (res) { res.close(); res = null; } lastOwned = 0; draw(); };
    draw();
  });
})();
