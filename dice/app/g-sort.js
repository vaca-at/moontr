/* 똑똑한판 웹판 — 몽글몽글 · 블록 정원 · 마카롱 탑 · 물감 담기
   (Merge.swift · Blocks.swift · Macaron.swift · Paint.swift 를 옮김: 규칙 · 점수 · 단계 · 기록 키 같음) */
'use strict';
(() => {
  const { h } = K;
  if (!document.getElementById('gs-style')) {
    document.head.append(h('style', { id: 'gs-style', text: `
.gs-dot { position: relative; flex: none; border-radius: 50%; }
.gs-dot i { position: absolute; border-radius: 50%; }
.gs-ladder { display: flex; align-items: center; justify-content: center; gap: 4px; padding: 10px 0; border-radius: 18px; flex: none; margin-bottom: 6px; }
.gs-ladder svg { width: 7px; height: 10px; color: var(--ink2); }
.gs-merge { flex: 1 1 0; min-height: 0; padding: 8px; position: relative; }
.gs-merge .in { position: relative; width: 100%; height: 100%; border-radius: 18px; overflow: hidden; background: linear-gradient(#FFF4DF, #FCE3BC); touch-action: none; cursor: pointer; }
.gs-merge canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.gs-combo { color: #fff; font-size: 16.8px; padding: 6px 12px; border-radius: 99px; background: var(--orange); box-shadow: 0 3px 0 var(--orange-e); white-space: nowrap; flex: none; }
.gs-cell { position: absolute; }
.gs-empty { position: absolute; inset: 0; border-radius: 7px; background: linear-gradient(rgba(35,30,26,.08), transparent 50%), var(--paper2); box-shadow: inset 0 0 0 1px rgba(35,30,26,.06); }
.gs-ghost { position: absolute; inset: 0; border-radius: 7px; border: 2px dashed; }
.gs-glow { position: absolute; left: 0; right: 0; top: 0; bottom: 3px; border-radius: 7px; background: rgba(255,255,255,.45); box-shadow: inset 0 0 0 2.5px #fff; pointer-events: none; }
.gs-place { animation: gsPlace .42s cubic-bezier(.3,1.7,.5,1) both; }
@keyframes gsPlace { from { transform: scale(1.35); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.gs-gain { position: absolute; left: 0; right: 0; top: 34px; text-align: center; font-size: 33.6px; color: var(--orange); text-shadow: 0 2px 0 #fff, 0 3px 6px rgba(212,87,0,.35); pointer-events: none; z-index: 3; animation: popIn .32s cubic-bezier(.3,1.6,.5,1) both; }
.gs-tray { display: flex; gap: 8px; padding: 8px; border-radius: 20px; flex: none; }
.gs-slot { flex: 1; display: grid; place-items: center; touch-action: none; cursor: grab; }
.gs-drag { position: absolute; z-index: 25; pointer-events: none; filter: drop-shadow(0 8px 10px rgba(90,58,30,.28)); transform: scale(1.04); }
.gs-shelf { position: relative; width: 100%; height: 100%; }
.gs-bottle { position: absolute; transition: left .38s cubic-bezier(.3,1.25,.5,1), top .38s cubic-bezier(.3,1.25,.5,1), transform .38s cubic-bezier(.3,1.25,.5,1); cursor: pointer; }
.gs-layer { position: absolute; left: 0; right: 0; transition: height .5s ease-in-out, bottom .5s ease-in-out; }
.gs-stream { position: absolute; border-radius: 99px; transform-origin: 50% 0; transition: transform .14s ease-in, opacity .14s; z-index: 0; }
.gs-tower { display: flex; flex-direction: column; align-items: center; cursor: pointer; position: relative; }
.gs-disc { position: relative; transition: transform .3s cubic-bezier(.3,1.6,.5,1); }
.gs-drop { animation: gsDrop .32s cubic-bezier(.3,1.6,.5,1) both; }
@keyframes gsDrop { from { transform: translateY(-22px); } to { transform: none; } }
` }));
  }
  /** 판 안 좌표 상자 (넓은 화면에서 판이 커져도 같은 단위) */
  const rel = (el, root) => {
    const rr = root.getBoundingClientRect(), k = root.offsetWidth ? root.offsetWidth / rr.width : 1, r = el.getBoundingClientRect();
    return { x: (r.left - rr.left) * k, y: (r.top - rr.top) * k, w: r.width * k, h: r.height * k };
  };
  /** Swift 의 shuffled(using:) 와 똑같이 (같은 씨앗이면 같은 판) */
  const M64 = 0xFFFFFFFFFFFFFFFFn;
  const nextBelow = (rng, n) => {
    const U = BigInt(n);
    let m = rng.raw() * U;
    if ((m & M64) < U) { const t = ((1n << 64n) - U) % U; while ((m & M64) < t) m = rng.raw() * U; }
    return Number(m >> 64n);
  };
  const swiftShuffle = (arr, rng) => {
    const a = arr.slice(); let amount = a.length, cur = 0;
    while (amount > 1) { const r = nextBelow(rng, amount); amount--; const j = cur + r; [a[cur], a[j]] = [a[j], a[cur]]; cur++; }
    return a;
  };
  const topRun = (t) => { if (!t.length) return 0; const top = t[t.length - 1]; let n = 0; for (let i = t.length - 1; i >= 0 && t[i] === top; i--) n++; return n; };

  /* ===================== 몽글몽글: 떨어뜨려 같은 크기끼리 부딪히면 하나로 ===================== */
  const MLV = [P.yellow, P.orange, P.red, P.pink, P.purple, P.blue, P.teal, P.green];
  const RATIO = [0.055, 0.075, 0.095, 0.12, 0.145, 0.175, 0.21, 0.25];
  const mergeDot = (l, size) => {
    const c = MLV[l];
    const el = h('div', { class: 'gs-dot', style: { width: size + 'px', height: size + 'px', background: c.e } });
    el.append(h('i', { style: { left: 0, right: 0, top: 0, bottom: size * 0.08 + 'px', background: c.b } }),
      h('i', { style: { width: size * 0.36 + 'px', height: size * 0.2 + 'px', left: size * (0.5 - 0.18 - 0.14) + 'px', top: size * (0.5 - 0.1 - 0.22) + 'px', background: P.a(c.l, 0.8), filter: 'blur(.6px)' } }));
    return el;
  };
  Dice.register('merge', (ctx) => {
    const best = () => U.int('mergeBest');
    let score = 0, record = false, nextL = 0, res = null;
    const nextBox = h('div', { style: 'display:flex;align-items:center;gap:8px;padding:0 4px;flex:none' }, h('span', { text: '다음', style: 'font-size:13.4px;color:var(--ink2)' }));
    const nextHold = h('div', { style: 'width:30px;height:30px' }); nextBox.append(nextHold);
    const sb = K.statBar([], nextBox);
    const wrap = h('div', { class: 'gs-merge board' });
    const inner = h('div', { class: 'in' });
    const cv = h('canvas');
    inner.append(cv); wrap.append(inner);
    const ladder = h('div', { class: 'gs-ladder board' });
    MLV.forEach((_, i) => { ladder.append(mergeDot(i, 12 + i * 3)); if (i < MLV.length - 1) ladder.append(h('span', { html: '<svg viewBox="0 0 7 10"><path d="M1.5 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>', style: 'display:flex' })); });
    ctx.root.append(sb, wrap, ladder);
    const drawStats = () => sb.set([K.stat('점수', score), K.stat('최고', best(), P.orange.e)]);
    const setNext = (l) => { nextL = l; K.clear(nextHold); const d = mergeDot(l, 30); d.classList.add('grow-in'); nextHold.append(d); };

    // 장면 (SpriteKit 장면을 옮김: 위쪽 y 가 작아요)
    let W = 0, H = 0, bodies = [], rings = [], dropX = 0, canDrop = true, ended = false, overSince = null, uid = 0;
    const G = 1050;   // 중력 7 m/s² × 150 pt/m
    const lineY = 70;
    const r = (l) => W * RATIO[l];
    const now = () => performance.now() / 1000;
    const spawn = (l, x, y, merged) => {
      const b = { id: ++uid, l, x, y, vx: 0, vy: 0, t: now(), at: now(), merged };
      if (merged) b.vy = -160;
      bodies.push(b);
    };
    const restart = () => {
      if (res) { res.close(); res = null; }
      W = inner.clientWidth; H = inner.clientHeight; bodies = []; rings = []; dropX = W / 2; canDrop = true; ended = false; overSince = null;
      score = 0; record = false;
      setNext(K.rint(0, 2)); drawStats(); size();
    };
    let dpr = 1, k = 1, oy = 0;
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(inner.clientWidth * dpr); cv.height = Math.round(inner.clientHeight * dpr);
      if (!W && inner.clientWidth) { restart(); return; }
      k = W ? inner.clientWidth / W : 1; oy = inner.clientHeight - H * k;
    };
    const ro = new ResizeObserver(size); ro.observe(inner); ctx.onDestroy(() => ro.disconnect());
    const toScene = (e) => { const p = K.local(e, inner); return { x: p.x / k, y: (p.y - oy) / k }; };
    const move = (e) => { if (!W) return; const p = toScene(e), rad = r(nextL); dropX = Math.min(Math.max(p.x, rad + 4), W - rad - 4); };
    let down = false;
    inner.addEventListener('pointerdown', (e) => { down = true; try { inner.setPointerCapture(e.pointerId); } catch {} move(e); });
    inner.addEventListener('pointermove', (e) => { if (down || e.pointerType === 'mouse') move(e); });
    inner.addEventListener('pointerup', (e) => {
      if (!down) return; down = false; move(e);
      if (!canDrop || ended || !W) return;
      canDrop = false;
      spawn(nextL, dropX, 32, false);
      setNext(K.rint(0, 2));
      ctx.after(500, () => { canDrop = true; });
    });
    inner.addEventListener('pointercancel', () => { down = false; });

    const step = (dt, pending) => {
      for (const b of bodies) {
        b.vy += G * dt;
        const damp = Math.max(0, 1 - 0.2 * dt); b.vx *= damp; b.vy *= damp;
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i], ra = r(a.l);
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j], rb = r(b.l);
            let dx = b.x - a.x, dy = b.y - a.y; const R = ra + rb, d2 = dx * dx + dy * dy;
            if (d2 >= (R + 0.6) * (R + 0.6)) continue;
            if (a.l === b.l) pending.push([a, b]);
            if (d2 >= R * R) continue;
            let d = Math.sqrt(d2); if (d < 0.001) { dx = 0.01; dy = 0; d = 0.01; }
            const nx = dx / d, ny = dy / d, ov = R - d, ma = ra * ra, mb = rb * rb, sm = ma + mb;
            a.x -= nx * ov * mb / sm; a.y -= ny * ov * mb / sm; b.x += nx * ov * ma / sm; b.y += ny * ov * ma / sm;
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const jn = -(1 + 0.15) * vn / (1 / ma + 1 / mb);
              a.vx -= jn / ma * nx; a.vy -= jn / ma * ny; b.vx += jn / mb * nx; b.vy += jn / mb * ny;
              const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;
              let jt = -vt / (1 / ma + 1 / mb); const lim = 0.35 * jn; jt = Math.max(-lim, Math.min(lim, jt));
              a.vx -= jt / ma * tx; a.vy -= jt / ma * ty; b.vx += jt / mb * tx; b.vy += jt / mb * ty;
            }
          }
        }
        for (const b of bodies) {
          const rb = r(b.l);
          if (b.x - rb < 0) { b.x = rb; if (b.vx < 0) b.vx = -b.vx * 0.15; }
          if (b.x + rb > W) { b.x = W - rb; if (b.vx > 0) b.vx = -b.vx * 0.15; }
          if (b.y + rb > H) { b.y = H - rb; if (b.vy > 0) b.vy = -b.vy * 0.15; b.vx *= 0.985; }
          if (b.y - rb < -600) { b.y = rb - 600; if (b.vy < 0) b.vy = 0; }
        }
      }
    };
    ctx.frame((dt) => {
      if (!W) return;
      const pending = [], n = 4;
      for (let s = 0; s < n; s++) step(dt / n, pending);
      // 합치기 (한 장면에 한 번씩)
      const used = new Set();
      for (const [a, b] of pending) {
        if (used.has(a.id) || used.has(b.id) || !bodies.includes(a) || !bodies.includes(b)) continue;
        used.add(a.id); used.add(b.id);
        const l = a.l, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        bodies = bodies.filter((q) => q !== a && q !== b);
        score += (l + 1) * 10; S.play('tap');
        if (score > best()) { U.set('mergeBest', score); record = true; }
        drawStats();
        if (l + 1 < RATIO.length) { spawn(l + 1, mx, my, true); rings.push({ l: l + 1, x: mx, y: my, t: now() }); } else rings.push({ l, x: mx, y: my, t: now() });
      }
      // 선 위로 2초 넘게 넘치면 끝
      if (!ended) {
        const t = now();
        const high = bodies.some((b) => t - b.t > 1.2 && b.y - r(b.l) < lineY);
        if (high) { if (overSince == null) overSince = t; else if (t - overSince > 2) { ended = true; finish(); } } else overSince = null;
      }
      draw();
    });
    const finish = () => {
      ctx.report('merge.best', best());
      res = ctx.result({ title: '가득 찼어요!', detail: record ? `${score}점 · 새 최고 기록이에요!` : `${score}점 · 최고 ${best()}점`, win: record, onPrimary: () => { res = null; restart(); } });
    };
    const scaleOf = (b) => {
      const t = now() - b.at;
      const seq = b.merged ? [[0.1, 1.28, 0.86], [0.1, 0.9, 1.18], [0.08, 1.05, 0.96], [0.08, 1, 1]] : [[0.12, 1.12, 1.12], [0.1, 1, 1]];
      let sx = b.merged ? 0.5 : 0.6, sy = sx, acc = 0;
      for (const [d, x, y] of seq) {
        if (t < acc + d) { const f = (t - acc) / d, e = b.merged ? f : 1 - (1 - f) * (1 - f); return [sx + (x - sx) * e, sy + (y - sy) * e]; }
        acc += d; sx = x; sy = y;
      }
      return [1, 1];
    };
    const blob = (c, l, x, y, sx, sy, alpha) => {
      const rad = r(l), col = MLV[l];
      c.save(); c.translate(x, y); c.scale(sx, sy); c.globalAlpha = alpha;
      c.fillStyle = col.e; c.beginPath(); c.arc(0, 0, rad, 0, 7); c.fill();
      c.fillStyle = col.b; c.beginPath(); c.arc(0, -rad * 0.07, rad * 0.92, 0, 7); c.fill();
      c.fillStyle = P.a(col.l, 0.85); c.beginPath(); c.ellipse(-rad * 0.3, -rad * 0.52, rad * 0.31, rad * 0.17, -0.45, 0, 7); c.fill();
      for (const s of [-1, 1]) {
        const ex = rad * 0.28 * s, ey = -rad * 0.1;
        c.fillStyle = '#141212'; c.beginPath(); c.ellipse(ex, ey, rad * 0.085, rad * 0.12, 0, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + rad * 0.03, ey - rad * 0.05, rad * 0.035, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.32)'; c.beginPath(); c.ellipse(rad * 0.5 * s, rad * 0.12, rad * 0.1, rad * 0.05, 0, 0, 7); c.fill();
      }
      c.restore();
    };
    const draw = () => {
      const c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      c.translate(0, oy); c.scale(k, k);
      c.fillStyle = P.a(P.red.b, 0.55); c.fillRect(8, lineY, W - 16, 1.5);
      if (canDrop && !ended) blob(c, nextL, dropX, 32, 1, 1, 0.85);
      for (const b of bodies) { const [sx, sy] = scaleOf(b); blob(c, b.l, b.x, b.y, sx, sy, 1); }
      const t = now();
      rings = rings.filter((g) => t - g.t < 0.32);
      for (const g of rings) { const f = (t - g.t) / 0.32; c.save(); c.globalAlpha = 1 - f; c.strokeStyle = MLV[g.l].l; c.lineWidth = 3; c.beginPath(); c.arc(g.x, g.y, r(g.l) * (1 + 0.45 * f), 0, 7); c.stroke(); c.restore(); }
    };
    drawStats();
  });

  /* ===================== 블록 정원: 8×8 꽃밭에 조각 셋 끌어 놓기 ===================== */
  const BPOPS = [P.red, P.yellow, P.green, P.blue, P.purple, P.orange];
  const SHAPES = [
    [[0, 0]],
    [[0, 0], [0, 1]], [[0, 0], [1, 0]],
    [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
    [[0, 0], [0, 1], [0, 2], [1, 1]], [[1, 0], [1, 1], [1, 2], [0, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 1], [1, 1], [2, 1], [1, 0]],
    [[0, 1], [0, 2], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 1], [1, 1], [1, 0], [2, 0]],
    [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 1], [1, 1], [2, 1], [2, 0]], [[0, 0], [0, 1], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
    [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [[0, 2], [1, 2], [2, 2], [2, 1], [2, 0]],
  ];
  const randomPiece = () => { const cells = K.pick(SHAPES).map(([r, c]) => ({ r, c })); return { cells, color: K.rint(0, BPOPS.length - 1), w: Math.max(...cells.map((q) => q.c)) + 1, h: Math.max(...cells.map((q) => q.r)) + 1 }; };
  const pieceEl = (p, cell) => {
    const el = h('div', { style: { position: 'relative', width: p.w * cell + 'px', height: p.h * cell + 'px' } });
    for (const q of p.cells) el.append(K.toy(BPOPS[p.color], { r: 7, d: 3, style: { position: 'absolute', left: q.c * cell + 1 + 'px', top: q.r * cell + 1 + 'px', width: cell - 2 + 'px', height: cell - 2 + 'px' } }));
    return el;
  };
  Dice.register('blocks', (ctx) => {
    let grid, tray, score, combo, over, res = null, dragIdx = null, dragLoc = { x: 0, y: 0 }, gainT = 0;
    const best = () => U.int('blocksBest');
    const comboEl = h('div', { class: 'gs-combo grow-in' });
    const sb = K.statBar([]);
    const area = h('div', { style: 'position:relative;width:100%;height:100%' });
    const inner = h('div', { style: 'padding:8px;background:#DCCDB7;border-radius:18px;width:100%;height:100%' }, area);
    const boardEl = h('div', { class: 'board', style: 'padding:10px;position:relative' }, inner);
    const gainHold = h('div', { style: 'position:absolute;left:0;right:0;top:0' });
    boardEl.append(gainHold);
    let cell = 40;
    const cellEls = [], keys = [];
    for (let i = 0; i < 64; i++) { const c = h('div', { class: 'gs-cell' }); cellEls.push(c); area.append(c); }
    const layout = () => {
      const S = area.clientWidth; if (!S) return; cell = S / 8;
      cellEls.forEach((c, i) => { c.style.left = (i % 8) * cell + 1.5 + 'px'; c.style.top = Math.floor(i / 8) * cell + 1.5 + 'px'; c.style.width = c.style.height = cell - 3 + 'px'; });
      if (grid) { drawTray(); drawGrid(); }
    };
    const fit = K.fit(1, boardEl, () => requestAnimationFrame(layout));
    const trayEl = h('div', { class: 'gs-tray board' });
    const slots = [0, 1, 2].map(() => { const s = h('div', { class: 'gs-slot' }); trayEl.append(s); return s; });
    ctx.root.append(sb, fit, trayEl, h('div', { class: 'row' }, K.btn('새 판', () => newGame(), { light: true, icon: 'undo' })), K.hint('조각을 끌어 판에 놓아요 · 가로 · 세로 한 줄을 채우면 꽃이 피며 지워져요'));
    const dragEl = h('div', { class: 'gs-drag', style: 'display:none' });
    ctx.root.append(dragEl);

    const fits = (p, r, c) => p.cells.every((q) => { const rr = r + q.r, cc = c + q.c; return rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && grid[rr * 8 + cc] < 0; });
    const fitsAnywhere = (p) => { for (let r = 0; r <= 8 - p.h; r++) for (let c = 0; c <= 8 - p.w; c++) if (fits(p, r, c)) return true; return false; };
    const fullLines = (g) => {
      const out = [];
      for (let r = 0; r < 8; r++) { const row = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => r * 8 + c); if (row.every((i) => g[i] >= 0)) out.push(row); }
      for (let c = 0; c < 8; c++) { const col = [0, 1, 2, 3, 4, 5, 6, 7].map((r) => r * 8 + c); if (col.every((i) => g[i] >= 0)) out.push(col); }
      return out;
    };
    const lift = () => cell * 2.2;
    const anchor = () => {
      if (dragIdx == null || !tray[dragIdx]) return null;
      const p = tray[dragIdx], bf = rel(area, ctx.root);
      const x = dragLoc.x - p.w * cell / 2 - bf.x, y = dragLoc.y - lift() - p.h * cell / 2 - bf.y;
      const c = Math.round(x / cell), r = Math.round(y / cell);
      return fits(p, r, c) ? { r, c } : null;
    };
    const ghost = () => {
      const a = anchor(); if (!a) return null;
      const p = tray[dragIdx], cells = new Set(p.cells.map((q) => (a.r + q.r) * 8 + a.c + q.c));
      const g = grid.slice(); cells.forEach((i) => { g[i] = p.color; });
      return { cells, clears: new Set(fullLines(g).flat()), color: p.color };
    };
    const drawGrid = (placed) => {
      const gh = ghost();
      cellEls.forEach((el, i) => {
        let key;
        if (grid[i] >= 0) key = 'f' + grid[i] + (gh && gh.clears.has(i) ? 'g' : '');
        else if (gh && gh.cells.has(i)) key = 'h' + gh.color;
        else key = 'e';
        if (keys[i] === key) return;
        const was = keys[i]; keys[i] = key; K.clear(el);
        if (key[0] === 'f') {
          const t = K.toy(BPOPS[grid[i]], { r: 7, d: 3, style: { position: 'absolute', inset: '0' } });
          if (key.endsWith('g')) { t.append(h('div', { class: 'gs-glow' })); t.style.transform = 'scale(1.06)'; }
          if (placed && placed.has(i) && (!was || was[0] !== 'f')) t.classList.add('gs-place');
          el.append(t);
        } else if (key[0] === 'h') {
          const c = BPOPS[gh.color]; el.append(h('div', { class: 'gs-ghost', style: { background: P.a(c.b, 0.35), borderColor: c.b } }));
        } else el.append(h('div', { class: 'gs-empty' }));
      });
    };
    const drawTray = () => {
      slots.forEach((s, i) => {
        K.clear(s); s.style.height = cell * 0.5 * 5 + 16 + 'px';
        const p = tray && tray[i]; if (!p) return;
        const el = pieceEl(p, cell * 0.5);
        el.style.opacity = dragIdx === i ? 0 : fitsAnywhere(p) ? 1 : 0.35;
        if (p.fresh) el.classList.add('grow-in');
        s.append(el);
      });
      if (tray) tray.forEach((p) => { if (p) p.fresh = false; });
    };
    const drawStats = () => {
      sb.set([K.stat('점수', score, P.ink), K.stat('최고', best(), P.ink2)]);
      if (combo >= 2) { comboEl.textContent = `콤보 ${combo}`; if (!comboEl.isConnected) { sb.append(comboEl); K.restartAnim(comboEl, 'grow-in'); } } else comboEl.remove();
    };
    const drawDrag = () => {
      if (dragIdx == null || !tray[dragIdx]) { dragEl.style.display = 'none'; dragEl.dataset.k = ''; return; }
      const p = tray[dragIdx];
      if (dragEl.dataset.k !== String(dragIdx)) { K.clear(dragEl).append(pieceEl(p, cell)); dragEl.dataset.k = String(dragIdx); }
      dragEl.style.display = ''; dragEl.style.left = dragLoc.x - p.w * cell / 2 + 'px'; dragEl.style.top = dragLoc.y - lift() - p.h * cell / 2 + 'px';
    };
    const showGain = (t) => {
      K.clear(gainHold).append(h('div', { class: 'gs-gain', text: t }));
      clearTimeout(gainT); gainT = setTimeout(() => { const g = gainHold.firstChild; if (g) { g.style.transition = 'opacity .3s'; g.style.opacity = 0; } }, 900);
    };
    const popAt = (i, color) => {
      const s = cell, el = h('div', { style: { position: 'absolute', left: (i % 8) * s + 'px', top: Math.floor(i / 8) * s + 'px', width: s + 'px', height: s + 'px', pointerEvents: 'none', zIndex: 2 } });
      const t = K.toy(BPOPS[color], { r: 7, d: 3, style: { position: 'absolute', inset: '2px' } });
      const fl = h('div', { style: 'position:absolute;inset:2px;border-radius:7px;background:#fff;opacity:.9' });
      el.append(t, fl); area.append(el);
      const spin = -30 + Math.random() * 60;
      t.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(-14px) scale(1.45) rotate(${spin}deg)`, opacity: 0 }], { duration: 550, easing: 'ease-out', fill: 'forwards' });
      fl.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 550, easing: 'ease-out', fill: 'forwards' });
      ctx.after(700, () => el.remove());
    };
    const deal = () => { tray = [0, 1, 2].map(() => ({ ...randomPiece(), fresh: true })); };
    const drop = () => {
      const d = dragIdx, p = d != null ? tray[d] : null, a = anchor();
      dragIdx = null; drawDrag();
      if (!p || !a) { drawTray(); drawGrid(); return; }
      const placed = new Set();
      for (const q of p.cells) { const i = (a.r + q.r) * 8 + a.c + q.c; grid[i] = p.color; placed.add(i); }
      tray[d] = null;
      S.play('tap');
      let gain = p.cells.length;
      const lines = fullLines(grid);
      if (!lines.length) combo = 0;
      else {
        combo += 1;
        const n = lines.length;
        gain += n * 10 + (n - 1) * n * 10 + (combo >= 2 ? (combo - 1) * 10 : 0);
        const cleared = new Set(lines.flat());
        cleared.forEach((i) => { popAt(i, grid[i]); grid[i] = -1; });
        S.play('good');
        showGain(combo >= 2 ? `+${gain}  콤보!` : `+${gain}`);
      }
      score += gain;
      if (score > best()) U.set('blocksBest', score);
      if (tray.every((x) => !x)) deal();
      drawGrid(placed); drawTray(); drawStats();
      if (!tray.some((x) => x && fitsAnywhere(x))) {
        over = true;
        ctx.after(500, () => {
          ctx.report('blocks.best', best());
          res = ctx.result({ title: '더 놓을 곳이 없어요', detail: score >= best() && score > 0 ? `${score}점 · 새 최고 점수` : `${score}점 · 최고 ${best()}점`, onPrimary: () => { res = null; newGame(); } });
        });
      }
    };
    slots.forEach((s, i) => {
      s.addEventListener('pointerdown', (e) => {
        if (over || !tray[i]) return;
        e.preventDefault();
        try { s.setPointerCapture(e.pointerId); } catch {}
        dragIdx = i; dragLoc = K.local(e, ctx.root);
        drawTray(); drawDrag(); drawGrid();
      });
      s.addEventListener('pointermove', (e) => { if (dragIdx !== i) return; dragLoc = K.local(e, ctx.root); drawDrag(); drawGrid(); });
      s.addEventListener('pointerup', (e) => { if (dragIdx !== i) return; dragLoc = K.local(e, ctx.root); drop(); });
      s.addEventListener('pointercancel', () => { if (dragIdx !== i) return; dragIdx = null; drawDrag(); drawTray(); drawGrid(); });
    });
    const newGame = () => {
      if (res) { res.close(); res = null; }
      grid = Array(64).fill(-1); score = 0; combo = 0; over = false; dragIdx = null; K.clear(gainHold);
      deal(); drawDrag(); drawGrid(); drawTray(); drawStats();
    };
    ctx.onDestroy(() => clearTimeout(gainT));
    newGame();
  });

  /* ===================== 마카롱 탑: 같은 색 넷이 모이면 펑 ===================== */
  const CAP = 4;
  const Mac = {
    isDone: (t) => t.length === CAP && new Set(t).size === 1,
    canMove(s, a, b) {
      if (a === b || !s[a].length || s[b].length >= CAP) return false;
      const top = s[a][s[a].length - 1];
      if (s[b].length) return s[b][s[b].length - 1] === top;
      return topRun(s[a]) < s[a].length;   // 한 색뿐인 탑을 빈 접시로 옮기는 건 헛수고
    },
    move(s, a, b) { const t = s.map((x) => x.slice()); const k = Math.min(topRun(t[a]), CAP - t[b].length); for (let i = 0; i < k; i++) t[b].push(t[a].pop()); return t; },
    popped: (s) => s.map((t) => (Mac.isDone(t) ? [] : t)),
    key: (s) => s.map((t) => t.join(',')).sort().join('|'),
    solvable(start) {
      const seen = new Set([Mac.key(start)]), stack = [start]; let n = 0;
      while (stack.length) {
        const s = stack.pop(); n++;
        if (n > 60000) return false;
        if (s.every((t) => !t.length)) return true;
        for (let a = 0; a < s.length; a++) for (let b = 0; b < s.length; b++) {
          if (!Mac.canMove(s, a, b)) continue;
          const t = Mac.popped(Mac.move(s, a, b)), k = Mac.key(t);
          if (!seen.has(k)) { seen.add(k); stack.push(t); }
        }
      }
      return false;
    },
    make(colors) {
      let last = [];
      for (let i = 0; i < 300; i++) {
        const all = K.shuffle([...Array(colors).keys()].flatMap((c) => Array(CAP).fill(c)));
        const t = [...Array(colors).keys()].map((k) => all.slice(k * CAP, k * CAP + CAP));
        t.push([], []);
        last = t;
        if (t.some(Mac.isDone)) continue;
        if (t.some((x) => topRun(x) >= 3) && colors > 3) continue;
        if (Mac.solvable(t)) return K.shuffle(t);
      }
      return last;
    },
  };
  /** 마카롱 한 개: 아래 두께 · 위 껍질 · 크림 줄 · 아래 껍질 · 윗빛 */
  const disc = (c, w, ht) => {
    const el = h('div', { class: 'gs-disc', style: { width: w + 'px', height: ht + 'px', filter: `drop-shadow(0 2px 2px ${P.a(c.e, 0.35)})` } });
    const shell = ht * 0.42;
    el.append(h('div', { style: { position: 'absolute', left: 0, right: 0, top: '2.5px', bottom: '-2.5px', borderRadius: '99px', background: c.e } }));
    const col = h('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column' });
    col.append(h('div', { style: { height: shell + 'px', borderRadius: '99px', background: `linear-gradient(${c.l}, ${c.b})` } }));
    const mid = h('div', { style: { height: ht * 0.16 + 'px', position: 'relative', display: 'grid', placeItems: 'center' } });
    mid.append(h('div', { style: { position: 'absolute', left: '2%', right: '2%', top: 0, bottom: 0, borderRadius: '99px', background: c.e } }), h('div', { style: { position: 'relative', width: '90%', height: ht * 0.14 + 'px', borderRadius: '99px', background: '#FFF6E6' } }));
    col.append(mid, h('div', { style: { height: shell + 'px', borderRadius: '99px', background: `linear-gradient(${c.b}, ${c.e})` } }));
    el.append(col, h('div', { style: { position: 'absolute', width: w * 0.42 + 'px', height: ht * 0.12 + 'px', left: w * (0.5 - 0.21 - 0.14) + 'px', top: ht * (0.5 - 0.06 - 0.3) + 'px', borderRadius: '99px', background: 'rgba(255,255,255,.5)', filter: 'blur(.5px)' } }));
    return el;
  };
  /** 펑: 색 조각 · 크림 조각이 퍼지고 둥근 물결 + 글씨 */
  const macBurst = (host, c) => {
    const b = h('div', { style: 'position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:4' });
    const ring = h('div', { style: `position:absolute;left:-10px;top:-10px;width:20px;height:20px;border-radius:50%;border:8px solid ${c.b};box-sizing:border-box` });
    b.append(ring);
    ring.animate([{ transform: 'scale(1)', opacity: 0.9, borderWidth: '8px' }, { transform: 'scale(5.5)', opacity: 0, borderWidth: '1px' }], { duration: 600, easing: 'ease-out', fill: 'forwards' });
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * 2 * Math.PI, far = k % 2 === 0 ? 58 : 40, s = k % 2 === 0 ? 10 : 7;
      const bit = h('div', { style: { position: 'absolute', left: -s / 2 + 'px', top: -s / 2 + 'px', width: s + 'px', height: s + 'px', borderRadius: '2px', background: k % 3 === 0 ? '#FFF6E6' : k % 3 === 1 ? c.b : c.l } });
      b.append(bit);
      bit.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * far}px, ${Math.sin(a) * far}px) rotate(${k * 40}deg)`, opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'forwards' });
    }
    const tx = h('div', { text: '펑!', style: `position:absolute;left:-40px;width:80px;top:-20px;text-align:center;font-size:31px;color:${c.b};text-shadow:0 2px 0 ${c.e}` });
    b.append(tx);
    tx.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'forwards' });
    host.append(b); setTimeout(() => b.remove(), 700);
  };
  Dice.register('macaron', (ctx) => {
    const level = () => U.get('macaronLevel', 1);
    const best = () => U.int('macaronBest');
    const colors = () => Math.min(8, 3 + Math.floor((level() - 1) / 2));
    let towers = [], history = [], selected = null, moves = 0, pops = 0, popping = {}, cleared = false, res = null, landed = null;
    const sb = K.statBar([]);
    const area = h('div', { style: 'position:absolute;inset:18px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center' });
    const boardEl = h('div', { class: 'play board', style: 'border-radius:26px' }, area);
    const hint = K.hint('같은 색 위나 빈 접시에 놓아요 · 4개가 한 색이면 펑', false);
    const stuckEl = h('div', { class: 'hint', style: `color:${P.red.b};display:none`, text: '더 옮길 곳이 없어요. 되돌려 봐요' });
    const undoBtn = K.btn('되돌리기', () => { const hs = history.pop(); if (hs) { towers = hs; selected = null; draw(); } }, { light: true });
    const newBtn = K.btn('새 판', () => { deal(); draw(); }, { color: P.pink });
    ctx.root.append(sb, boardEl, stuckEl, hint, h('div', { class: 'row' }, undoBtn, newBtn));
    const scale = (W, H, rows) => {
      const tower = (24 + 4.5) * CAP + 22 + 16;
      const n = Math.max(1, ...rows.map((r) => r.length)), r = rows.length;
      const kw = W / (n * 76 + 4), kh = H / (r * tower + (r - 1) * 22);
      return Math.max(0.6, Math.min(kw, kh, 1.9));
    };
    const rowsFor = (W, H) => {
      const n = towers.length, idx = [...Array(n).keys()], one = [idx], first = Math.floor((n + 1) / 2);
      const two = [idx.slice(0, first), idx.slice(first)];
      if (n <= 5) return n >= 3 && scale(W, H, two) > scale(W, H, one) * 1.12 ? two : one;
      return two;
    };
    const stuck = () => {
      if (cleared || Object.keys(popping).length || !towers.length) return false;
      for (let a = 0; a < towers.length; a++) for (let b = 0; b < towers.length; b++) if (Mac.canMove(towers, a, b)) return false;
      return !towers.every((t) => !t.length);
    };
    const towerEl = (i, k) => {
      const w = 58 * k, ht = 24 * k, t = towers[i], sel = selected === i, run = sel ? topRun(t) : 0;
      const st = selected != null ? towers[selected] : null;
      const target = st && !sel && t.length < CAP && (!t.length || t[t.length - 1] === st[st.length - 1]);
      const el = h('div', { class: 'gs-tower', role: 'button', 'aria-label': `${i + 1}번 탑` });
      const stack = h('div', { style: { width: w + 'px', height: (ht + 4.5 * k) * CAP + 22 * k + 'px', display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', gap: 2 * k + 'px', paddingBottom: '3px' } });
      t.forEach((c, j) => {
        const d = disc(P.all[c % 8], w * 0.9, ht);
        if (j >= t.length - run) d.style.transform = `translateY(${-18 * k}px) scale(1.06)`;
        if (landed && landed.tower === i && j >= t.length - landed.n) d.classList.add('gs-drop');
        stack.append(d);
      });
      const pw = w + 8 * k, plate = h('div', { style: { position: 'relative', width: pw + 'px', height: 14 * k + 'px' } });
      plate.append(h('div', { style: { position: 'absolute', left: -k + 'px', right: -k + 'px', top: 5 * k + 'px', height: 14 * k + 'px', borderRadius: '50%', background: 'rgba(90,58,30,.16)' } }),
        h('div', { style: { position: 'absolute', inset: 0, transform: `translateY(${2 * k}px)`, borderRadius: '50%', background: '#D8CBB8' } }),
        h('div', { style: { position: 'absolute', inset: 0, borderRadius: '50%', background: 'linear-gradient(#fff, #F2EADF)' } }),
        h('div', { style: { position: 'absolute', left: 8 * k + 'px', right: 8 * k + 'px', top: 3.5 * k + 'px', height: 7 * k + 'px', borderRadius: '50%', border: '1px solid #E2D6C4', boxSizing: 'border-box' } }));
      if (sel || target) plate.append(h('div', { class: 'grow-in', style: { position: 'absolute', left: -2 * k + 'px', right: -2 * k + 'px', top: -2 * k + 'px', height: 18 * k + 'px', borderRadius: '50%', border: `3px solid ${sel ? P.orange.b : P.green.b}`, boxSizing: 'border-box' } }));
      el.append(stack, plate);
      el.onclick = () => tap(i);
      return el;
    };
    const draw = () => {
      const lv = level();
      sb.set([K.stat('단계', lv), K.stat('옮김', moves), K.stat('펑', `${pops} / ${colors()}`, P.pink.e), K.stat('최고', best() > 0 ? best() + '단계' : '–', P.ink2)]);
      const W = area.clientWidth, H = area.clientHeight;
      K.clear(area);
      if (W && H && towers.length) {
        const rs = rowsFor(W, H), k = scale(W, H, rs);
        area.style.gap = 22 * k + 'px';
        for (const row of rs) { const r = h('div', { style: { display: 'flex', alignItems: 'flex-end', gap: 8 * k + 'px' } }); row.forEach((i) => r.append(towerEl(i, k))); area.append(r); }
      }
      landed = null;
      const sk = stuck(); stuckEl.style.display = sk ? '' : 'none'; hint.style.display = sk ? 'none' : '';
      undoBtn.disabled = !history.length || Object.keys(popping).length > 0;
    };
    const ro = new ResizeObserver(() => draw()); ro.observe(area); ctx.onDestroy(() => ro.disconnect());
    const tap = (i) => {
      if (cleared || popping[i] != null) return;
      if (selected == null) { if (towers[i].length) { selected = i; S.play('tick'); draw(); } return; }
      const a = selected;
      if (a === i) { selected = null; S.play('tick'); draw(); return; }
      const ta = towers[a], ti = towers[i];
      const movable = ti.length < CAP && (!ti.length || ti[ti.length - 1] === ta[ta.length - 1]);
      if (!movable) { selected = ti.length ? i : null; S.play('tick'); draw(); return; }
      history.push(towers);
      const before = towers[i].length;
      towers = Mac.move(towers, a, i);
      landed = { tower: i, n: towers[i].length - before };
      selected = null; moves++; S.play('tap');
      if (Mac.isDone(towers[i])) {
        const c = towers[i][0];
        popping[i] = c;
        draw();
        ctx.after(380, () => {
          if (popping[i] == null) return;
          const tw = area.querySelectorAll('.gs-tower')[i];
          if (tw) macBurst(tw, P.all[c % 8]);
          towers[i] = []; delete popping[i]; pops++; S.play('good');
          history = [];   // 펑 한 뒤엔 되돌리지 않아요
          if (towers.every((t) => !t.length)) win();
          draw();
        });
        return;
      }
      draw();
    };
    const win = () => {
      cleared = true;
      if (level() > best()) U.set('macaronBest', level());
      ctx.report('macaron.level', best());
      res = ctx.result({ title: '모두 펑!', detail: `${level()}단계를 ${moves}번 만에 비웠어요`, win: true, primary: '다음 단계', onPrimary: () => { res = null; U.set('macaronLevel', level() + 1); deal(); draw(); } });
    };
    const deal = () => {
      if (res) { res.close(); res = null; }
      towers = Mac.make(colors()); history = []; selected = null; moves = 0; pops = 0; popping = {}; cleared = false;
    };
    deal(); draw();
  });

  /* ===================== 물감 담기: 병마다 한 색씩 ===================== */
  const PPOPS = [P.red, P.yellow, P.green, P.blue, P.purple, P.pink, P.teal];
  const Paint = {
    colors: (level) => Math.min(3 + Math.floor((level - 1) / 2), PPOPS.length),
    canPour(s, a, b) { if (a === b || !s[a].length || s[b].length >= CAP) return false; return !s[b].length || s[b][s[b].length - 1] === s[a][s[a].length - 1]; },
    pour(s, a, b) { const t = s.map((x) => x.slice()); const n = Math.min(topRun(t[a]), CAP - t[b].length); for (let i = 0; i < n; i++) t[b].push(t[a].pop()); return t; },
    solved: (s) => s.every((t) => !t.length || (t.length === CAP && new Set(t).size === 1)),
    /** 같은 단계는 늘 같은 판 (앱과 같은 씨앗 · 같은 섞기) */
    make(level) {
      const n = Paint.colors(level);
      for (let attempt = 0; attempt < 80; attempt++) {
        const seed = BigInt.asUintN(64, BigInt(level) * 6151n + BigInt(attempt) * 92821n + 3n);
        const rng = new K.SeededRNG(seed);
        const all = swiftShuffle([...Array(n).keys()].flatMap((c) => Array(CAP).fill(c)), rng);
        const s = [...Array(n).keys()].map((k) => all.slice(k * CAP, (k + 1) * CAP));
        s.push([], []);
        if (s.some((t) => t.length === CAP && new Set(t).size === 1)) continue;
        if (s.some((t) => topRun(t) >= 3)) continue;
        if (Paint.solvable(s)) return s;
      }
      return [...[...Array(n).keys()].map((c) => Array(CAP).fill(c)), [], []];
    },
    /** 깊이 우선으로 미리 풀어 봐요 (같은 모양은 한 번만) — 재귀 대신 쌓기로, 차례는 앱과 같게 */
    solvable(start) {
      const seen = new Set(); let budget = 60000;
      const enter = (s) => {
        if (Paint.solved(s)) return true;
        if (budget <= 0) return false;
        budget--;
        const key = s.map((t) => t.join(',')).sort().join('|');
        if (seen.has(key)) return false;
        seen.add(key);
        const kids = [];
        for (let a = 0; a < s.length; a++) {
          if (!s[a].length) continue;
          const uniform = new Set(s[a]).size === 1;
          for (let b = 0; b < s.length; b++) { if (!Paint.canPour(s, a, b)) continue; if (uniform && !s[b].length) continue; kids.push([a, b]); }
        }
        return { s, kids, i: 0 };
      };
      const r0 = enter(start); if (r0 === true) return true; if (r0 === false) return false;
      const stack = [r0];
      while (stack.length) {
        const top = stack[stack.length - 1];
        if (top.i >= top.kids.length) { stack.pop(); continue; }
        const [a, b] = top.kids[top.i++];
        const e = enter(Paint.pour(top.s, a, b));
        if (e === true) return true;
        if (e !== false) stack.push(e);
      }
      return false;
    },
  };
  Dice.register('paint', (ctx) => {
    const level = () => U.get('paintLevel', 1);
    const best = () => U.int('paintBest');
    let bottles = [], start = [], history = [], undoLeft = 3, moves = 0, picked = null, pouring = null, stream = false, busy = false, res = null, slots = [];
    const dots = h('div', { style: 'display:flex;gap:4px;padding:0 6px;flex:none' });
    const sb = K.statBar([], dots);
    const shelf = h('div', { class: 'gs-shelf' });
    const boardEl = h('div', { class: 'board', style: 'flex:1 1 0;min-height:0;padding:12px 10px' }, shelf);
    const undoBtn = K.btn('되돌리기 3', () => undo(), { light: true, icon: 'undo' });
    const againBtn = K.btn('처음부터', () => restart(), { light: true, icon: 'undo' });
    ctx.root.append(sb, boardEl, h('div', { class: 'row' }, undoBtn, againBtn), K.hint('병을 눌러 들고, 부을 병을 눌러요', false));
    const done = () => bottles.length > 0 && Paint.solved(bottles);
    // 병 선반: 남은 높이를 다 써서 병을 길쭉하게 (한 줄 · 두 줄 중 병이 더 크게 보이는 쪽)
    const layout = (W, H) => {
      const n = bottles.length; if (!n || !W || !H) return [];
      const headroom = 30, ledge = 14, rowGap = 6;
      const fit = (rows) => {
        const perRow = Math.ceil(n / rows), gap = perRow >= 5 ? 10 : 16;
        const rowH = (H - rowGap * (rows - 1)) / rows, maxH = Math.max(60, rowH - headroom - ledge);
        const wByWidth = Math.min(80, (W - 8 - gap * (perRow - 1)) / perRow);
        const hh = Math.min(maxH, wByWidth * 7.5), w = Math.min(wByWidth, hh / 3.2);
        return { w, h: hh, perRow, gap };
      };
      const opts = [1, 2].filter((r) => r === 1 || n >= 4).map((r) => [r, fit(r)]);
      let [rows, f] = opts[0]; for (const o of opts) if (o[1].w * o[1].h > f.w * f.h) [rows, f] = o;
      const rowH = headroom + f.h + ledge, top = Math.max(0, (H - rowH * rows - rowGap * (rows - 1)) / 2);
      const out = [];
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / f.perRow), c = i % f.perRow, inRow = Math.min(f.perRow, n - r * f.perRow);
        const rowW = inRow * f.w + (inRow - 1) * f.gap, x0 = (W - rowW) / 2;
        out.push({ x: x0 + c * (f.w + f.gap) + f.w / 2, bottom: top + r * (rowH + rowGap) + rowH - ledge, w: f.w, h: f.h, row: r });
      }
      return out;
    };
    const els = [];
    let streamEl = null;
    /** 유리 시험관 하나: 물감 칸 + 윗빛 + 유리 테두리 + 입구 테, 한 색으로 꽉 차면 마개 */
    const bottleInner = (s) => {
      const w = s.w, hh = s.h, rim = Math.max(6, w * 0.13), inset = Math.max(3, w * 0.08);
      const cell = (hh - rim - inset * 1.4 - w * 0.06) / CAP;
      const bodyH = hh - rim * 0.5, rad = `${w * 0.1}px ${w * 0.1}px ${w / 2}px ${w / 2}px`;
      const root = h('div', { style: { position: 'absolute', inset: 0 } });
      root.append(h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: bodyH + 'px', borderRadius: rad, background: 'linear-gradient(90deg, rgba(35,30,26,.06), transparent 50%, rgba(35,30,26,.08)), rgba(255,255,255,.55)' } }));
      const pw = w - inset * 2;
      const paint = h('div', { style: { position: 'absolute', left: inset + 'px', width: pw + 'px', bottom: inset + 'px', height: cell * CAP + 'px', overflow: 'hidden', borderRadius: `0 0 ${pw / 2}px ${pw / 2}px` } });
      const layers = [];
      for (let k = 0; k < CAP; k++) { const l = h('div', { class: 'gs-layer' }); layers.push(l); paint.append(l); }
      root.append(paint);
      const hw1 = Math.max(3, w * 0.12), hw2 = Math.max(2, w * 0.05);
      root.append(h('div', { style: { position: 'absolute', width: hw1 + 'px', height: hh * 0.56 + 'px', left: w * 0.26 - hw1 / 2 + 'px', top: hh * 0.02 + 'px', borderRadius: '99px', background: 'rgba(255,255,255,.75)' } }),
        h('div', { style: { position: 'absolute', width: hw2 + 'px', height: hh * 0.2 + 'px', left: w * 0.26 - hw2 / 2 + 'px', top: hh * 0.34 + 'px', borderRadius: '99px', background: 'rgba(255,255,255,.45)' } }),
        h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: bodyH + 'px', borderRadius: rad, boxShadow: 'inset 0 0 0 1.5px rgba(35,30,26,.22), inset 0 0 0 3px rgba(255,255,255,.9)', pointerEvents: 'none' } }),
        h('div', { style: { position: 'absolute', left: -w * 0.07 + 'px', width: w * 1.14 + 'px', top: 0, height: rim + 'px', borderRadius: '99px', background: '#fff', boxShadow: 'inset 0 0 0 1.5px rgba(35,30,26,.22)' } }));
      const seal = h('div', { style: { position: 'absolute', left: w * 0.11 + 'px', width: w * 0.78 + 'px', top: -rim * 0.9 + 'px', height: rim * 1.9 + 'px' } });
      root.append(seal);
      root.setLayers = (lay, ghostC) => {
        for (let k = 0; k < CAP; k++) {
          const on = k < lay.length, c = on ? lay[k] : (ghostC ?? 0), pc = PPOPS[c], l = layers[k];
          l.style.bottom = k * cell + 'px'; l.style.height = (on ? cell : 0) + 'px';
          l.style.opacity = on || ghostC != null ? 1 : 0;
          l.style.background = `linear-gradient(90deg, ${pc.e} 0%, ${pc.b} 22%, ${pc.b} 70%, ${pc.e} 100%)`;
          const topLine = on && (k === lay.length - 1 || lay[k + 1] !== lay[k]);
          l.style.boxShadow = topLine ? `inset 0 ${Math.max(2, cell * 0.08)}px 0 ${pc.l}` : 'none';
        }
        const sealed = lay.length === CAP && new Set(lay).size === 1;
        if (sealed && !seal.firstChild) { const t = K.toy(PPOPS[lay[0]], { r: w * 0.16, d: 3, style: { position: 'absolute', inset: 0 } }); t.classList.add('grow-in'); seal.append(t); }
        if (!sealed) K.clear(seal);
      };
      return root;
    };
    const build = () => {
      const W = shelf.clientWidth, H = shelf.clientHeight;
      slots = layout(W, H);
      K.clear(shelf); els.length = 0;
      const rows = slots.length ? Math.max(...slots.map((s) => s.row)) + 1 : 0;
      for (let r = 0; r < rows; r++) {
        const ys = slots.filter((s) => s.row === r); if (!ys.length) continue;
        const minX = Math.min(...ys.map((s) => s.x - s.w / 2)) - 14, maxX = Math.max(...ys.map((s) => s.x + s.w / 2)) + 14;
        shelf.append(h('div', { style: { position: 'absolute', left: minX + 'px', width: maxX - minX + 'px', top: ys[0].bottom + 'px', height: '10px' } },
          h('div', { style: 'position:absolute;inset:0;transform:translateY(4px);border-radius:6px;background:#D9CBB6' }), h('div', { style: 'position:absolute;inset:0;border-radius:6px;background:var(--paper2)' })));
      }
      streamEl = h('div', { class: 'gs-stream', style: 'opacity:0;transform:scaleY(.001)' });
      shelf.append(streamEl);
      bottles.forEach((b, i) => {
        const s = slots[i]; if (!s) return;
        const outer = h('div', { class: 'gs-bottle', style: { width: s.w + 'px', height: s.h + 'px' } });
        const shaker = h('div', { style: 'position:absolute;inset:0' });
        const inner = bottleInner(s);
        shaker.append(inner); outer.append(shaker); outer.inner = inner; outer.shaker = shaker;
        outer.onclick = () => tap(i);
        shelf.append(outer); els.push(outer);
      });
      place(true);
    };
    const place = (instant) => {
      els.forEach((el, i) => {
        const s = slots[i]; if (!s) return;
        let cx = s.x, cy = s.bottom - s.h / 2, ang = 0;
        if (picked === i) cy -= 24;
        if (pouring && pouring.from === i) {
          // 받는 병 옆 위로 날아가 기울여요: 입구가 받는 병 입구 바로 위
          const t = slots[pouring.to], th = 68 * pouring.side, rad = th * Math.PI / 180;
          const mx = t.x - pouring.side * t.w * 0.12, my = t.bottom - t.h - t.h * 0.12;
          cx = mx - Math.sin(rad) * s.h / 2; cy = my + Math.cos(rad) * s.h / 2; ang = th;
        }
        if (instant) el.style.transition = 'none';
        el.style.left = cx - s.w / 2 + 'px'; el.style.top = cy - s.h / 2 + 'px'; el.style.transform = `rotate(${ang}deg)`;
        el.style.zIndex = pouring && pouring.from === i ? 10 : picked === i ? 5 : 1;
        el.style.filter = `drop-shadow(0 ${picked === i ? 10 : 3}px ${picked === i ? 10 : 3}px rgba(90,58,30,${picked === i ? 0.22 : 0.12}))`;
        if (instant) { void el.offsetWidth; el.style.transition = ''; }
        const ghostC = pouring && (pouring.from === i || pouring.to === i) ? pouring.color : null;
        el.inner.setLayers(bottles[i], ghostC);
      });
      if (streamEl && pouring) {
        const t = slots[pouring.to], c = PPOPS[pouring.color];
        const mouthY = t.bottom - t.h - t.h * 0.12, endY = t.bottom - t.w * 0.18, sw = Math.max(5, t.w * 0.16);
        Object.assign(streamEl.style, { left: t.x - pouring.side * t.w * 0.12 - sw / 2 + 'px', top: mouthY + 'px', width: sw + 'px', height: endY - mouthY + 'px', background: `linear-gradient(90deg, ${c.l}, ${c.b})`, opacity: stream ? 1 : 0, transform: `scaleY(${stream ? 1 : 0.001})` });
      } else if (streamEl) { streamEl.style.opacity = 0; streamEl.style.transform = 'scaleY(.001)'; }
    };
    const ro = new ResizeObserver(() => build()); ro.observe(shelf); ctx.onDestroy(() => ro.disconnect());
    const drawStats = () => {
      sb.set([K.stat('단계', level()), K.stat('부은 횟수', moves), K.stat('최고', best() > 0 ? best() + '단계' : '–', P.ink2)]);
      K.clear(dots); for (let c = 0; c < Paint.colors(level()); c++) dots.append(h('i', { style: `width:9px;height:9px;border-radius:50%;background:${PPOPS[c].b}` }));
      undoBtn.setLabel(`되돌리기 ${undoLeft}`);
      undoBtn.disabled = undoLeft === 0 || !history.length || busy;
      againBtn.disabled = busy;
    };
    const checkDone = () => {
      if (done() && !busy && !res) {
        S.play('good');
        res = ctx.result({ title: '색을 다 정리했어요', detail: `${moves}번 부어서 ${level()}단계를 끝냈어요`, primary: '다음 단계', onPrimary: () => { res = null; U.set('paintLevel', level() + 1); make(); }, secondary: '다시 하기', onSecondary: () => { res = null; restart(); } });
      }
    };
    const make = () => {
      if (res) { res.close(); res = null; }
      const b = Paint.make(level());
      start = b; bottles = b.map((x) => x.slice()); history = []; undoLeft = 3; moves = 0; picked = null; pouring = null; stream = false; busy = false;
      build(); drawStats();
    };
    const restart = () => {
      if (res) { res.close(); res = null; }
      bottles = start.map((x) => x.slice()); history = []; moves = 0; picked = null; place(false); drawStats();
    };
    const undo = () => {
      if (undoLeft <= 0 || !history.length || busy) return;
      undoLeft--; bottles = history.pop(); picked = null; place(false); drawStats();
    };
    const tap = async (i) => {
      if (busy || done()) return;
      if (picked == null) { if (bottles[i].length) { picked = i; S.play('tap'); place(false); } return; }
      const from = picked;
      if (from === i) { picked = null; place(false); return; }
      if (!Paint.canPour(bottles, from, i)) {
        S.play('bad');
        if (els[i]) els[i].shaker.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 240 });
        picked = bottles[i].length ? i : null; place(false);
        return;
      }
      busy = true; drawStats();
      const color = bottles[from][bottles[from].length - 1];
      picked = null; pouring = { from, to: i, color, side: i > from ? 1 : -1 }; place(false);
      await ctx.sleep(330); stream = true; place(false);
      await ctx.sleep(120);
      history.push(bottles); bottles = Paint.pour(bottles, from, i); moves++; S.play('tap'); place(false); drawStats();
      await ctx.sleep(500); stream = false; place(false);
      await ctx.sleep(110); pouring = null; place(false);
      await ctx.sleep(260);
      busy = false;
      if (Paint.solved(bottles)) { if (level() > best()) U.set('paintBest', level()); ctx.report('paint.best', best()); }
      drawStats(); checkDone();
    };
    make();
  });
})();
