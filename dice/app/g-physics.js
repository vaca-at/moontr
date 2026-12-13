/* 똑똑한판 웹판 — 지켜줘 울타리 · 핀 뽑기 (Fence.swift · Pin.swift 를 옮김, 규칙 · 물리 · 단계 같음) */
'use strict';
(() => {
  const { h } = K;
  const hyp = Math.hypot;

  /** 판 크기에 맞춘 캔버스: 보이는 크기(넓은 화면 확대 포함) × 화면 밀도로 또렷하게 */
  function sharpCanvas(cv, w, hgt) {
    cv.style.width = w + 'px'; cv.style.height = hgt + 'px';
    const k = cv.isConnected && cv.offsetWidth ? cv.getBoundingClientRect().width / cv.offsetWidth : 1;
    const dpr = Math.min(3, (window.devicePixelRatio || 1) * (k || 1));
    cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(hgt * dpr));
    return dpr;
  }
  const ellipse = (c, x, y, w, hh) => { c.beginPath(); c.ellipse(x + w / 2, y + hh / 2, Math.abs(w / 2), Math.abs(hh / 2), 0, 0, Math.PI * 2); };
  const rrect = (c, x, y, w, hh, r) => { c.beginPath(); r = Math.max(0, Math.min(r, w / 2, hh / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  /* ===================== 지켜줘 울타리 ===================== */
  const FW = 300, FH = 380, LIMIT = 10;
  const CHICK = { x: 150, y: 195 }, CHICK_R = 16, HAZ_R = 9, FENCE_R = 3.5;
  const closest = (p, a, b) => {
    const ax = b.x - a.x, ay = b.y - a.y, l2 = ax * ax + ay * ay;
    if (l2 <= 0.0001) return a;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * ax + (p.y - a.y) * ay) / l2));
    return { x: a.x + ax * t, y: a.y + ay * t };
  };
  const strokeLen = (st) => { let t = 0; for (let k = 1; k < st.length; k++) t += hyp(st[k].x - st[k - 1].x, st[k].y - st[k - 1].y); return t; };

  Dice.register('fence', (ctx) => {
    let level = U.get('fenceLevel', 1) || 1;
    let strokes = [], cur = null, hazards = [], startHazards = [], segs = [], phase = 'draw', elapsed = 0, res = null;
    const budget = () => Math.max(360, 900 - (level - 1) * 45);
    const used = () => strokes.reduce((s, st) => s + strokeLen(st), 0);
    const inkLeft = () => Math.max(0, budget() - used());
    const count = () => Math.min(10, 2 + Math.floor(level / 2));
    const speed = () => Math.min(175, 70 + level * 9);
    const left = () => Math.max(0, Math.ceil(LIMIT - elapsed - 1e-9));
    const best = () => U.int('fenceBest');

    // 나무 막대 (울타리 나무가 얼마나 남았는지)
    const gaugeLab = h('div', { style: 'font-size:13.4px;color:var(--ink2);white-space:nowrap' });
    const gaugeFill = h('div', { style: 'position:absolute;left:0;top:0;bottom:0;border-radius:99px;box-shadow:0 2px 0 #6B3A16;transition:width .2s' }, h('div', { style: 'position:absolute;left:4px;right:4px;top:2px;height:3px;border-radius:99px;background:rgba(255,255,255,.35)' }));
    const gauge = h('div', { style: 'flex:0 1 130px;min-width:90px;display:flex;flex-direction:column;gap:4px;padding:0 6px 0 2px' }, gaugeLab,
      h('div', { style: 'position:relative;height:12px;border-radius:99px;background:var(--paper2);border:1px solid var(--line)' }, gaugeFill));
    const sb = K.statBar([], gauge);

    const cv = h('canvas', { style: 'display:block;touch-action:none;cursor:crosshair' });
    const frameBox = h('div', { style: 'position:relative;border-radius:18px;overflow:hidden' }, cv,
      h('div', { style: `position:absolute;inset:0;border-radius:18px;box-shadow:inset 0 0 0 2px ${P.a(P.grass.e, 0.6)};pointer-events:none` }));
    const boardEl = h('div', { class: 'board', style: 'padding:10px;border-radius:26px;display:flex;align-items:center;justify-content:center' }, frameBox);
    let s = 1, dpr = 1, dirty = true;
    const fit = K.fit((FW + 20) / (FH + 20), boardEl, (w, hh) => {
      s = Math.min((w - 20) / FW, (hh - 20) / FH);
      frameBox.style.width = FW * s + 'px'; frameBox.style.height = FH * s + 'px';
      dpr = sharpCanvas(cv, FW * s, FH * s); dirty = true;
    });
    const controls = h('div', { style: 'display:flex;flex-direction:column;gap:12px;flex:none;min-height:50px' });
    ctx.root.append(sb, fit, controls);

    const drawRow = h('div', { class: 'row' }, K.btn('지우기', () => { strokes = []; cur = null; dirty = true; sync(); }, { light: true }), K.btn('시작!', () => start(), { color: P.green }));
    const hintDraw = K.hint('손가락으로 울타리를 그려 병아리를 지켜요', false);
    const hintRun = K.hint('벌은 지그재그로, 얼음 우박은 곧장 와요 · 울타리에 닿으면 튕겨요', false);
    hintRun.style.cssText += ';min-height:50px;display:flex;align-items:center;justify-content:center';

    let lastPhase = '';
    const sync = () => {
      const f = budget() > 0 ? inkLeft() / budget() : 0;
      sb.set([K.stat('단계', level),
        phase === 'run' ? K.stat('버티기', left() + '초', left() <= 3 ? P.red.b : P.green.e) : K.stat('벌 · 우박', count(), P.orange.e),
        K.stat('최고', best() > 0 ? best() + '단계' : '–', P.ink2)]);
      gauge.style.display = phase === 'draw' ? '' : 'none';
      gaugeLab.textContent = `나무 ${Math.floor(f * 100)}%`;
      gaugeFill.style.width = `max(12px, ${f * 100}%)`;
      gaugeFill.style.background = f < 0.25 ? `linear-gradient(${P.red.l}, ${P.red.b})` : 'linear-gradient(#D98A45, #9A5524)';
      if (phase !== lastPhase) {
        lastPhase = phase; K.clear(controls);
        if (phase === 'draw') controls.append(drawRow, hintDraw);
        else if (phase === 'run') controls.append(hintRun);
        else controls.append(h('div', { style: 'height:50px' }));
      }
    };

    const clone = (hs) => hs.map((z) => ({ ...z, p: { ...z.p }, v: { ...z.v } }));
    const setup = () => {
      const hs = [];
      for (let k = 0; k < count(); k++) {
        let p, tries = 0;
        do {
          tries++;
          const side = Math.floor(Math.random() * 4), t = 0.08 + Math.random() * 0.84;
          p = side === 0 ? { x: t * FW, y: 14 } : side === 1 ? { x: FW - 14, y: t * FH } : side === 2 ? { x: t * FW, y: FH - 14 } : { x: 14, y: t * FH };
        } while (hs.some((q) => hyp(q.p.x - p.x, q.p.y - p.y) < 40) && tries < 30);
        const a = Math.atan2(CHICK.y - p.y, CHICK.x - p.x) + (Math.random() - 0.5);
        const sp = speed() * 0.6;
        hs.push({ id: k, p, v: { x: Math.cos(a) * sp, y: Math.sin(a) * sp }, bee: level < 3 ? k % 2 === 0 : Math.random() < 0.5, wobble: Math.random() * 6.28 });
      }
      startHazards = hs; hazards = clone(hs);
      phase = 'draw'; elapsed = 0; cur = null; dirty = true; sync();
    };
    const start = () => {
      const sg = [];
      for (const st of strokes) {
        if (st.length === 1) sg.push([st[0], st[0]]);
        for (let k = 1; k < st.length; k++) sg.push([st[k - 1], st[k]]);
      }
      segs = sg; hazards = clone(startHazards); elapsed = 0; cur = null; phase = 'run'; sync();
    };

    // 그리기: 잉크(나무)는 막대만큼, 병아리 둘레에는 못 그려요
    const addPoint = (raw) => {
      if (phase !== 'draw') return;
      const p = { x: Math.min(FW - 2, Math.max(2, raw.x)), y: Math.min(FH - 2, Math.max(2, raw.y)) };
      if (hyp(p.x - CHICK.x, p.y - CHICK.y) < CHICK_R + 8) { cur = null; return; }
      const lp = cur != null ? strokes[cur][strokes[cur].length - 1] : null;
      if (!lp) { if (inkLeft() <= 4) return; strokes.push([p]); cur = strokes.length - 1; dirty = true; sync(); return; }
      const d = hyp(p.x - lp.x, p.y - lp.y);
      if (d < 5) return;
      const ink = inkLeft(); if (ink <= 1) return;
      strokes[cur].push(d > ink ? { x: lp.x + (p.x - lp.x) / d * ink, y: lp.y + (p.y - lp.y) / d * ink } : p);
      dirty = true; sync();
    };
    let down = false;
    cv.addEventListener('pointerdown', (e) => { down = true; try { cv.setPointerCapture(e.pointerId); } catch {} const q = K.local(e, cv); addPoint({ x: q.x / s, y: q.y / s }); });
    cv.addEventListener('pointermove', (e) => { if (!down) return; const q = K.local(e, cv); addPoint({ x: q.x / s, y: q.y / s }); });
    const up = () => { down = false; cur = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    // 움직임: 병아리 쪽으로 끌리고, 벌은 지그재그, 울타리에 닿으면 튕겨요
    const step = (z, dt, out) => {
      const sp0 = speed(), tx = CHICK.x - z.p.x, ty = CHICK.y - z.p.y, tl = Math.max(1, hyp(tx, ty));
      const accel = sp0 * 0.9;
      z.v.x += tx / tl * accel * dt; z.v.y += ty / tl * accel * dt;
      if (z.bee) { const w = Math.sin(elapsed * 5 + z.wobble) * sp0 * 1.6; z.v.x += -ty / tl * w * dt; z.v.y += tx / tl * w * dt; }
      const sp = hyp(z.v.x, z.v.y);
      if (sp > sp0) { z.v.x *= sp0 / sp; z.v.y *= sp0 / sp; }
      z.p.x += z.v.x * dt; z.p.y += z.v.y * dt;
      const r = HAZ_R;
      if (z.p.x < r) { z.p.x = r; z.v.x = Math.abs(z.v.x); }
      if (z.p.x > FW - r) { z.p.x = FW - r; z.v.x = -Math.abs(z.v.x); }
      if (z.p.y < r) { z.p.y = r; z.v.y = Math.abs(z.v.y); }
      if (z.p.y > FH - r) { z.p.y = FH - r; z.v.y = -Math.abs(z.v.y); }
      const reach = r + FENCE_R;
      for (const [a, b] of segs) {
        const q = closest(z.p, a, b), dx = z.p.x - q.x, dy = z.p.y - q.y, dd = hyp(dx, dy);
        if (dd >= reach) continue;
        let nx, ny;
        if (dd > 0.001) { nx = dx / dd; ny = dy / dd; } else { const vl = Math.max(0.001, hyp(z.v.x, z.v.y)); nx = -z.v.x / vl; ny = -z.v.y / vl; }
        z.p = { x: q.x + nx * reach, y: q.y + ny * reach };
        const vn = z.v.x * nx + z.v.y * ny;
        if (vn < 0) { z.v.x -= 1.85 * vn * nx; z.v.y -= 1.85 * vn * ny; if (vn < -20) out.bumped = true; }
      }
    };
    const tick = (dt0) => {
      const dt = Math.min(1 / 30, dt0);
      elapsed += dt;
      let hit = false; const out = { bumped: false };
      const sub = 4, hh = dt / sub;
      for (let k = 0; k < sub; k++) for (const z of hazards) { step(z, hh, out); if (hyp(z.p.x - CHICK.x, z.p.y - CHICK.y) < CHICK_R + HAZ_R - 2) hit = true; }
      if (out.bumped) S.play('tap');
      if (hit) { phase = 'lost'; showResult(); }
      else if (elapsed >= LIMIT) {
        phase = 'won';
        if (level > best()) U.set('fenceBest', level);
        ctx.report('fence.level', best());
        S.play('good'); showResult();
      }
      sync();
    };
    /** 나무를 아껴 쓸수록 별이 많아요 */
    const inkStars = () => { const f = budget() > 0 ? used() / budget() : 1; return f <= 0.45 ? 3 : f <= 0.75 ? 2 : 1; };
    const showResult = () => {
      if (res) return;
      if (phase === 'won') {
        res = ctx.result({ title: '지켜 냈어요!', detail: `${level}단계 성공 · 10초 버텼어요`, stars: inkStars(), win: true, primary: '다음 단계',
          onPrimary: () => { res = null; level += 1; U.set('fenceLevel', level); strokes = []; setup(); } });
      } else {
        res = ctx.result({ title: '앗, 닿았어요', detail: '울타리를 고쳐 다시 해 봐요', win: false, primary: '울타리 고치기',
          onPrimary: () => { res = null; hazards = clone(startHazards); elapsed = 0; phase = 'draw'; dirty = true; sync(); },
          secondary: '처음부터 그리기', onSecondary: () => { res = null; strokes = []; setup(); } });
      }
    };

    // 그림
    const render = () => {
      const c = cv.getContext('2d');
      c.setTransform(dpr * s, 0, 0, dpr * s, 0, 0);
      let g = c.createLinearGradient(0, 0, 0, FH); g.addColorStop(0, P.grass.l); g.addColorStop(1, P.grass.b);
      c.fillStyle = g; c.fillRect(0, 0, FW, FH);
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = P.a(P.grass.e, 0.55); c.lineWidth = 1.3; c.beginPath();
      for (let k = 0; k < 46; k++) {
        const x = ((k * 53 + 11) % 296) + 2, y = ((k * 89 + 23) % 376) + 2;
        c.moveTo(x - 3, y + 3); c.lineTo(x - 1, y - 3); c.moveTo(x, y + 3); c.lineTo(x + 1, y - 5); c.moveTo(x + 3, y + 3); c.lineTo(x + 4, y - 2);
      }
      c.stroke();
      for (let k = 0; k < 18; k++) {
        const x = ((k * 97 + 31) % 286) + 7, y = ((k * 61 + 17) % 366) + 7;
        c.fillStyle = k % 3 === 0 ? '#fff' : k % 3 === 1 ? P.yellow.b : P.pink.b;
        for (let q = 0; q < 5; q++) { const a = q / 5 * Math.PI * 2; ellipse(c, x + Math.cos(a) * 2.6 - 2, y + Math.sin(a) * 2.6 - 2, 4, 4); c.fill(); }
        c.fillStyle = k % 3 === 1 ? P.orange.b : P.yellow.b; ellipse(c, x - 1.5, y - 1.5, 3, 3); c.fill();
      }
      const C = CHICK, r = CHICK_R;
      c.setLineDash([3, 4]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; ellipse(c, C.x - r - 8, C.y - r - 8, (r + 8) * 2, (r + 8) * 2); c.stroke(); c.setLineDash([]);
      // 울타리: 그림자 · 굵은 나무 · 윗빛 · 기둥
      for (const st of strokes) {
        const path = (dy) => { c.beginPath(); c.moveTo(st[0].x, st[0].y + dy); for (let k = 1; k < st.length; k++) c.lineTo(st[k].x, st[k].y + dy); if (st.length === 1) c.lineTo(st[0].x + 0.1, st[0].y + dy); };
        path(2.5); c.strokeStyle = 'rgba(47,90,30,.35)'; c.lineWidth = FENCE_R * 2 + 3; c.stroke();
        path(0); c.strokeStyle = '#6B3A16'; c.lineWidth = FENCE_R * 2 + 2; c.stroke();
        c.strokeStyle = '#A65F2A'; c.lineWidth = FENCE_R * 2 - 1; c.stroke();
        path(-1); c.strokeStyle = '#E3A266'; c.lineWidth = 1.6; c.stroke();
        let acc = 0;
        st.forEach((q, k) => {
          if (k > 0) acc += hyp(q.x - st[k - 1].x, q.y - st[k - 1].y);
          if (k === 0 || acc >= 22) { acc = 0; c.fillStyle = '#5A2F10'; ellipse(c, q.x - 4.5, q.y - 4.5, 9, 9); c.fill(); c.fillStyle = '#C27A3E'; ellipse(c, q.x - 3, q.y - 3.5, 6, 6); c.fill(); }
        });
      }
      // 병아리
      const fe = (x, y, w, hh, col) => { c.fillStyle = col; ellipse(c, x, y, w, hh); c.fill(); };
      fe(C.x - r - 2, C.y + r - 4, r * 2 + 4, 8, 'rgba(47,90,30,.3)');
      fe(C.x - r, C.y - r + 1.5, r * 2, r * 2, P.yellow.e);
      fe(C.x - r, C.y - r, r * 2, r * 2, P.yellow.b);
      fe(C.x - r * 0.55, C.y - r * 0.85, r * 0.8, r * 0.4, P.yellow.l);
      fe(C.x - r * 0.95, C.y - 1, r * 0.8, r * 0.6, P.yellow.e);
      fe(C.x + r * 0.15, C.y - 1, r * 0.8, r * 0.6, P.yellow.e);
      c.beginPath(); c.moveTo(C.x - 2, C.y - r + 1); c.quadraticCurveTo(C.x - 4, C.y - r - 4, C.x + 1, C.y - r - 6); c.strokeStyle = P.yellow.e; c.lineWidth = 2; c.stroke();
      fe(C.x - 6, C.y - 6, 3.5, 4, P.ink); fe(C.x + 3, C.y - 6, 3.5, 4, P.ink);
      c.beginPath(); c.moveTo(C.x - 3.5, C.y - 1); c.lineTo(C.x + 3.5, C.y - 1); c.lineTo(C.x, C.y + 4.5); c.closePath(); c.fillStyle = P.orange.b; c.fill();
      fe(C.x - 11, C.y - 1, 5, 3, P.pink.l); fe(C.x + 6, C.y - 1, 5, 3, P.pink.l);
      // 벌 · 얼음 우박
      for (const z of hazards) {
        const hr = HAZ_R, p = z.p;
        if (phase === 'draw') {
          const dx = C.x - p.x, dy = C.y - p.y, d = Math.max(1, hyp(dx, dy));
          c.setLineDash([3, 4]); c.strokeStyle = P.a(P.red.b, 0.75); c.lineWidth = 2.2;
          c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + dx / d * 28, p.y + dy / d * 28); c.stroke(); c.setLineDash([]);
        }
        fe(p.x - hr, p.y + hr * 0.5, hr * 2, 5, 'rgba(47,90,30,.25)');
        if (z.bee) {
          const flap = Math.abs(Math.sin(elapsed * 30 + z.wobble)) * 3;
          fe(p.x - 7, p.y - hr - 3 - flap, 7, 8 + flap, 'rgba(255,255,255,.92)');
          fe(p.x, p.y - hr - 3 - flap, 7, 8 + flap, 'rgba(255,255,255,.92)');
          fe(p.x - hr, p.y - hr * 0.8, hr * 2, hr * 1.6, P.yellow.b);
          c.fillStyle = P.ink; c.fillRect(p.x - 2, p.y - hr * 0.75, 3, hr * 1.5); c.fillRect(p.x + 3.5, p.y - hr * 0.6, 2.5, hr * 1.2);
          ellipse(c, p.x - hr, p.y - hr * 0.8, hr * 2, hr * 1.6); c.strokeStyle = P.yellow.e; c.lineWidth = 1.2; c.stroke();
          fe(p.x - hr + 1.5, p.y - 3, 3, 3, P.ink);
        } else {
          const rot = elapsed * 2 + z.wobble;
          c.beginPath();
          for (let k = 0; k < 6; k++) { const a = rot + k * Math.PI / 3, rr = hr * (k % 2 === 0 ? 1.08 : 0.82), x = p.x + Math.cos(a) * rr, y = p.y + Math.sin(a) * rr; if (k) c.lineTo(x, y); else c.moveTo(x, y); }
          c.closePath();
          g = c.createLinearGradient(p.x - hr, p.y - hr, p.x + hr, p.y + hr); g.addColorStop(0, '#E8F7FF'); g.addColorStop(0.5, '#9FD8F5'); g.addColorStop(1, '#5BB2E0');
          c.fillStyle = g; c.fill(); c.strokeStyle = '#3A8FC0'; c.lineWidth = 1.3; c.stroke();
          c.beginPath(); c.moveTo(p.x - hr * 0.5, p.y - hr * 0.1); c.lineTo(p.x + hr * 0.1, p.y - hr * 0.55); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke();
        }
      }
    };
    ctx.frame((dt) => {
      if (phase === 'run') tick(dt);
      if (phase === 'run' || dirty) { dirty = false; render(); }
    });
    setup();
  });

  /* ===================== 핀 뽑기 ===================== */
  // # 유리 벽 · < > 비탈 · x 구멍 · U 그릇 입구 · h 꿀 · r 돌 · 숫자 = 핀 (slant: 기운 쪽 -1 왼쪽 · 1 오른쪽)
  const PIN_LEVELS = [
    { rows: ['#.......#', '#.hhhhh.#', '#.hhhhh.#', '#1111111#', '#.......#', '#.......#', '#>>UUU<<#'] },
    { rows: ['#rrr#hhh#', '#rrr#hhh#', '#111#222#', '#...#...#', '#...#...#', '#x<<#>UU#'] },
    { rows: ['#..hhh..#', '#..hhh..#', '#..111..#', '#..rrr..#', '#..222..#', '#.......#', '#x333333#', '#.......#', '##>UUU<##'], slant: { 3: -1 } },
    { rows: ['#hhh....#', '#hhh....#', '#111....#', '#....rr3x', '#4444444#', '#.......#', '#>>UUU<<#'], slant: { 4: 1 } },
    { rows: ['#.....hh#', '#...3hhh#', '#...3<<<#', '#.rrr...#', '#22222..#', 'x.......#', '#4444444#', '#.......#', '##>UUU<##'], slant: { 4: -1 } },
    { rows: ['#hhh.hhh#', '#111.222#', '#rrr.rrr#', '#333.444#', 'x.......#', '#5555555#', '#.......#', '#>>UUU<<#'], slant: { 5: -1 } },
    { rows: ['#hhh.rrr#', '#hhh3rrr#', '#>>>3222#', '#....rr5x', '#4444444#', '#.......#', '##>UUU<##'], slant: { 4: 1 } },
    { rows: ['#hhh#hhh#', '#111#222#', '#rrr#rrr#', '#333#444#', 'x.......#', '#555....#', '#.......x', '#...6666#', '#.......#', '#>>UUU<<#'], slant: { 5: -1, 6: 1 } },
  ];
  const isNum = (ch) => ch >= '0' && ch <= '9';
  const SLATE = { b: '#5B6370', e: '#343A44', l: '#9AA3AF' };
  const bearImgs = {};
  const bearImg = (n) => { if (!bearImgs[n]) { const im = new Image(); im.src = 'img/' + n + '.png'; bearImgs[n] = im; } return bearImgs[n]; };

  Dice.register('pin', (ctx) => {
    let level = U.int('pinLevel'), grid = [], items = [], pins = new Set(), pulling = new Map(), bowl = 0, honeyTotal = 0, busy = false, outcome = 'play', res = null;
    let dragPin = null, dragAmt = 0, springFrom = null, yumUntil = 0, heartsAt = -1e9, bowlShown = 0;
    const disp = new Map();   // 꿀 · 돌이 보이는 자리 (한 칸씩 부드럽게 따라가요)
    let animUntil = 0;
    const wake = (ms = 1500) => { animUntil = Math.max(animUntil, performance.now() + ms); };
    const cleared = () => U.int('pinCleared');
    const lv = () => PIN_LEVELS[Math.min(level, PIN_LEVELS.length - 1)];
    const rows = () => grid.length, cols = () => (grid[0] ? grid[0].length : 9);
    bearImg('x_pinbear_want').onload = () => wake(100); bearImg('x_pinbear_happy');

    const sb = K.statBar([]);
    const picker = h('div', { style: 'display:flex;justify-content:center;gap:6px;flex:none' });
    const cv = h('canvas', { style: 'position:absolute;left:12px;top:12px;touch-action:none' });
    const water = h('div', { style: `position:absolute;inset:10px;border-radius:20px;background:${P.a(P.water.l, 0.22)};box-shadow:inset 0 0 0 1.5px ${P.a(P.water.b, 0.35)}` }, cv);
    const boardEl = h('div', { class: 'board', style: 'flex:1 1 0;min-height:0;position:relative' }, water);
    const again = K.btn('처음부터', () => { if (!busy) load(); }, { light: true, icon: 'undo' });
    ctx.root.append(sb, picker, boardEl, h('div', { class: 'row' }, again), K.hint('핀을 눌러 뽑아요 · 돌은 구멍으로, 꿀은 그릇으로'));

    let W = 100, H = 100, dpr = 1;
    const ro = new ResizeObserver(() => { W = Math.max(10, water.clientWidth - 24); H = Math.max(10, water.clientHeight - 24); dpr = sharpCanvas(cv, W, H); wake(80); });
    ro.observe(water); ctx.onDestroy(() => ro.disconnect());

    const drawPicker = () => {
      K.clear(picker);
      PIN_LEVELS.forEach((_, i) => {
        const open = i <= cleared(), now = i === level, done = i < cleared();
        const b = h('button', { type: 'button', 'aria-label': `${i + 1}단계`, style: 'width:32px;height:35px;position:relative;transition:transform .15s' });
        const txt = h('span', { text: String(i + 1), style: `font-size:15.7px;color:${now || done ? '#fff' : open ? 'rgba(35,30,26,.8)' : 'rgba(35,30,26,.3)'}` });
        if (now || done) b.append(K.toy(now ? P.orange : P.yellow, { r: 16, d: 3, style: { position: 'absolute', inset: '0' } }, txt));
        else b.append(h('div', { style: 'position:absolute;left:0;right:0;top:0;bottom:3px;border-radius:50%;background:var(--paper2);display:grid;place-items:center' }, txt));
        if (!open) b.append(h('span', { style: 'position:absolute;right:-2px;top:-3px;color:rgba(35,30,26,.4);display:flex', html: K.icon('lock') }));
        b.onclick = () => { if (open && !busy) { S.play('tap'); level = i; U.set('pinLevel', i); load(); } };
        b.addEventListener('pointerdown', () => { b.style.transform = 'scale(.9)'; });
        for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { b.style.transform = ''; });
        picker.append(b);
      });
    };
    const sync = () => {
      sb.set([K.stat('단계', level + 1), K.stat('꿀', `${bowl} / ${honeyTotal}`, P.yellow.e), K.stat('깬 단계', `${cleared()} / ${PIN_LEVELS.length}`, P.ink2)]);
      again.disabled = busy;
    };

    const load = () => {
      const g = lv().rows.map((r) => [...r]); const list = []; let n = 0;
      g.forEach((row, r) => row.forEach((ch, c) => { if (ch === 'h' || ch === 'r') { list.push({ id: n++, honey: ch === 'h', r, c, gone: false }); g[r][c] = '.'; } }));
      grid = g; items = list;
      pins = new Set(g.flat().filter(isNum)); pulling = new Map(); bowl = 0; bowlShown = 0; honeyTotal = list.filter((i) => i.honey).length;
      outcome = 'play'; busy = false; dragPin = null; dragAmt = 0; springFrom = null; yumUntil = 0;
      disp.clear(); list.forEach((it) => disp.set(it.id, { fx: it.c, fy: it.r, tx: it.c, ty: it.r, t0: 0, honey: it.honey, gone: false }));
      if (res) { res.close(); res = null; }
      drawPicker(); sync(); wake();
    };
    /** 한 칸 옮김은 0.09초 동안 부드럽게 (그린 장면이 띄엄띄엄이어도 자리는 시간으로 정해요) */
    const dispPos = (d, now) => { const t = Math.max(0, Math.min(1, (now - d.t0) / 90)), e = 1 - (1 - t) * (1 - t); return { x: d.fx + (d.tx - d.fx) * e, y: d.fy + (d.ty - d.fy) * e }; };
    const slope = (ch) => ch === '<' ? -1 : ch === '>' ? 1 : (isNum(ch) && lv().slant && lv().slant[ch]) ? lv().slant[ch] : null;

    const pull = async (p) => {
      if (busy || outcome !== 'play' || !pins.has(p)) return;
      busy = true; sync();
      S.play('place'); S.play('whoosh');
      pulling.set(p, performance.now()); wake();
      await ctx.sleep(320);
      pins.delete(p); pulling.delete(p); dragPin = null; dragAmt = 0; springFrom = null;
      grid.forEach((row) => row.forEach((ch, c) => { if (ch === p) row[c] = '.'; }));
      await fall();
    };
    /** 한 칸씩 떨어뜨려요: 아래가 비면 아래로, 아래가 비탈 · 기운 핀이면 그쪽 옆으로 */
    const fall = async () => {
      const R = rows(), Cn = cols();
      while (ctx.alive) {
        items = items.filter((i) => !i.gone);
        const occ = new Map(); items.forEach((it, i) => occ.set(it.r * Cn + it.c, i));
        const next = items.map((i) => ({ ...i }));
        let moved = false, lose = null, got = 0; const done = new Set();
        for (let r = R - 1; r >= 0; r--) for (let c = 0; c < Cn; c++) {
          const i = occ.get(r * Cn + c); if (i == null || done.has(r * Cn + c)) continue;
          let target = null;
          if (r + 1 < R) {
            const below = grid[r + 1][c], free = !occ.has((r + 1) * Cn + c), d = slope(below);
            if (free && '.Ux'.includes(below)) target = [r + 1, c];
            else if (free && d != null && c + d >= 0 && c + d < Cn) { const side = grid[r][c + d]; if (!occ.has(r * Cn + c + d) && '.Ux'.includes(side)) target = [r, c + d]; }
          }
          if (!target) continue;
          moved = true; occ.delete(r * Cn + c);
          next[i].r = target[0]; next[i].c = target[1];
          const ch = grid[target[0]][target[1]];
          if (ch === 'U' || ch === 'x') {
            next[i].gone = true;
            if (ch === 'U') { if (next[i].honey) got++; else lose = 'rock'; } else if (next[i].honey) lose = 'lost';
          } else { occ.set(target[0] * Cn + target[1], i); done.add(target[0] * Cn + target[1]); }
        }
        if (!moved) break;
        items = next; bowl += got;
        const now = performance.now();
        items.forEach((it) => {
          const d = disp.get(it.id); if (!d) return;
          if (d.tx !== it.c || d.ty !== it.r) { const cur = dispPos(d, now); d.fx = cur.x; d.fy = cur.y; d.tx = it.c; d.ty = it.r; d.t0 = now; }
          if (it.gone && !d.gone) { d.gone = true; d.goneAt = now + 70; }
        });
        if (got > 0) { S.play('tap'); S.play('coin'); yumUntil = now + 1100; heartsAt = now; }
        sync(); wake();
        if (lose) { await ctx.sleep(250); outcome = lose; busy = false; sync(); showResult(); return; }
        await ctx.sleep(70);
      }
      if (!ctx.alive) return;
      if (bowl === honeyTotal) {
        outcome = 'won';
        if (level + 1 > cleared()) U.set('pinCleared', level + 1);
        ctx.report('pin.best', cleared());
        S.play('good');
        drawPicker();
      } else if (!pins.size) outcome = 'stuck';
      busy = false; sync();
      if (outcome !== 'play') showResult();
    };
    const showResult = () => {
      if (res) return;
      if (outcome === 'won') {
        const last = level + 1 >= PIN_LEVELS.length;
        res = ctx.result({ title: '꿀 배달 성공', detail: last ? '아기곰이 냠냠 먹어요 · 모든 단계를 깼어요' : '아기곰이 냠냠 먹어요', primary: last ? '다시 하기' : '다음 단계',
          onPrimary: () => { res = null; if (!last) { level += 1; U.set('pinLevel', level); } load(); } });
      } else {
        res = ctx.result({ title: outcome === 'rock' ? '앗, 돌이 들어갔어요' : outcome === 'lost' ? '꿀이 구멍에 빠졌어요' : '꿀이 갇혔어요',
          detail: '뽑는 순서를 바꿔 봐요', win: false, primary: '다시 하기', onPrimary: () => { res = null; load(); } });
      }
    };

    // 판 크기 · 핀 자리: 병은 꽉 차는 쪽에 맞추고, 남는 키는 병 아래 유리 깔때기(그릇까지)로
    const layout = () => {
      const R = rows(), Cn = cols();
      const s = Math.max(1, Math.min(W / Math.max(Cn, 1), H / (R + 2)));
      const jarW = s * Cn, jarH = s * (R + 2), extra = Math.max(0, H - jarH), chute = Math.min(extra, s * 1.8);
      return { s, chute, ox: (W - jarW) / 2, oy: (extra - chute) / 2, R, Cn };
    };
    const pinGeom = (p, L) => {
      const cells = [];
      grid.forEach((row, r) => row.forEach((ch, c) => { if (ch === p) cells.push([r, c]); }));
      if (!cells.length) return null;
      const r0 = Math.min(...cells.map((x) => x[0])), r1 = Math.max(...cells.map((x) => x[0])), c0 = Math.min(...cells.map((x) => x[1])), c1 = Math.max(...cells.map((x) => x[1]));
      const vertical = r1 > r0, s = L.s;
      const len = vertical ? (r1 - r0 + 1) * s : (c1 - c0 + 1) * s;
      const toRight = (c1 + c0) / 2 >= (L.Cn - 1) / 2;
      const dir = vertical ? { x: 0, y: -1 } : { x: toRight ? 1 : -1, y: 0 };   // 뽑히는 쪽 (손잡이 쪽)
      return { cx: ((c0 + c1) / 2 + 0.5) * s, cy: ((r0 + r1) / 2 + 0.5) * s, vertical, len, toRight, dir, tilt: ((lv().slant && lv().slant[p]) || 0) * 9 };
    };
    // 눌러도 뽑히고, 손잡이 쪽으로 끌어서 빼도 돼요
    let press = null;
    cv.addEventListener('pointerdown', (e) => {
      if (busy || outcome !== 'play') return;
      const L = layout(), q = K.local(e, cv), x = q.x - L.ox, y = q.y - L.oy;
      let hit = null;
      for (const p of [...pins].sort()) {
        const gm = pinGeom(p, L); if (!gm) continue;
        const hw = (gm.vertical ? L.s : gm.len) / 2 + L.s * 0.15, hh = (gm.vertical ? gm.len : L.s) / 2 + L.s * 0.15;
        if (Math.abs(x - gm.cx) <= hw && Math.abs(y - gm.cy) <= hh) { hit = [p, gm]; break; }
      }
      if (!hit) return;
      try { cv.setPointerCapture(e.pointerId); } catch {}
      const now = performance.now();
      press = { p: hit[0], gm: hit[1], x0: q.x, y0: q.y, moved: false, lastAlong: 0, lastT: now, vel: 0 };
    });
    cv.addEventListener('pointermove', (e) => {
      if (!press || busy) return;
      const q = K.local(e, cv), tx = q.x - press.x0, ty = q.y - press.y0;
      if (!press.moved && hyp(tx, ty) < 4) return;
      press.moved = true;
      const along = tx * press.gm.dir.x + ty * press.gm.dir.y, now = performance.now();
      press.vel = (along - press.lastAlong) / Math.max(1, now - press.lastT) * 1000; press.lastAlong = along; press.lastT = now;
      dragPin = press.p; dragAmt = Math.max(0, Math.min(press.gm.len * 0.9, along)); springFrom = null; wake();
    });
    const endPress = () => {
      if (!press) return;
      const pr = press; press = null;
      if (!pr.moved) { pull(pr.p); return; }
      const predicted = pr.lastAlong + pr.vel * 0.25;
      if (dragAmt > pr.gm.len * 0.3 || predicted > pr.gm.len * 0.6) pull(pr.p);
      else { springFrom = { amt: dragAmt, t: performance.now(), p: pr.p }; wake(); }
    };
    cv.addEventListener('pointerup', endPress); cv.addEventListener('pointercancel', endPress);

    // 그림: 꿀(위로 뾰족한 호박색 방울) · 돌(울퉁불퉁 자갈)
    const honeyPath = (c, x, y, w, hh) => {
      const mx = x + w / 2;
      c.beginPath(); c.moveTo(mx, y);
      c.bezierCurveTo(mx + w * 0.1, y + hh * 0.18, x + w, y + hh * 0.38, x + w, y + hh * 0.66);
      c.bezierCurveTo(x + w, y + hh * 0.88, mx + w * 0.28, y + hh, mx, y + hh);
      c.bezierCurveTo(mx - w * 0.28, y + hh, x, y + hh * 0.88, x, y + hh * 0.66);
      c.bezierCurveTo(x, y + hh * 0.38, mx - w * 0.1, y + hh * 0.18, mx, y);
    };
    const pebblePath = (c, x, y, w, hh) => {
      const pts = [[0.5, 0.02], [0.82, 0.12], [0.98, 0.45], [0.9, 0.82], [0.55, 0.98], [0.18, 0.9], [0.02, 0.58], [0.12, 0.2]].map(([a, b]) => [x + a * w, y + b * hh]);
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      c.beginPath(); const m0 = mid(pts[pts.length - 1], pts[0]); c.moveTo(m0[0], m0[1]);
      pts.forEach((p, i) => { const m = mid(p, pts[(i + 1) % pts.length]); c.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
      c.closePath();
    };
    const drawDrop = (c, cx, cy, size, honey, alpha, scale) => {
      c.save(); c.globalAlpha = alpha; c.translate(cx, cy); c.scale(scale, scale);
      if (honey) {
        const w = size * 0.86, hh = size, x = -w / 2, y = -hh / 2;
        honeyPath(c, x, y + size * 0.06, w, hh); c.fillStyle = '#C97A00'; c.fill();
        const g = c.createRadialGradient(x + w * 0.4, y + hh * 0.62, 0, x + w * 0.4, y + hh * 0.62, size * 0.6);
        g.addColorStop(0, '#FFE27A'); g.addColorStop(0.5, '#FFB300'); g.addColorStop(1, '#E88A00');
        honeyPath(c, x, y, w, hh); c.fillStyle = g; c.fill();
        const pd = size * 0.05; honeyPath(c, x + pd, y + pd, w - pd * 2, hh - pd * 2); c.strokeStyle = 'rgba(255,243,196,.7)'; c.lineWidth = 1; c.stroke();
        c.save(); c.translate(-size * 0.15, size * 0.06); c.rotate(-20 * Math.PI / 180); c.fillStyle = 'rgba(255,255,255,.9)'; ellipse(c, -size * 0.08, -size * 0.12, size * 0.16, size * 0.24); c.fill(); c.restore();
        c.fillStyle = 'rgba(255,255,255,.75)'; ellipse(c, -size * 0.085, size * 0.245, size * 0.07, size * 0.07); c.fill();
      } else {
        const w = size * 0.92, hh = size * 0.84, x = -w / 2, y = -hh / 2;
        pebblePath(c, x, y + size * 0.07, w, hh); c.fillStyle = SLATE.e; c.fill();
        const g = c.createRadialGradient(x + w * 0.34, y + hh * 0.3, 0, x + w * 0.34, y + hh * 0.3, size * 0.75);
        g.addColorStop(0, SLATE.l); g.addColorStop(0.5, SLATE.b); g.addColorStop(1, SLATE.e);
        pebblePath(c, x, y, w, hh); c.fillStyle = g; c.fill();
        c.fillStyle = 'rgba(0,0,0,.22)';
        [[0.07, 0.14, 0.12], [0.05, -0.18, 0.16], [0.06, 0.05, -0.06], [0.04, 0.22, -0.12]].forEach(([d, ox, oy]) => { ellipse(c, size * ox - size * d / 2, size * oy - size * d / 2, size * d, size * d); c.fill(); });
        c.save(); c.translate(-size * 0.12, -size * 0.22); c.rotate(-18 * Math.PI / 180); rrect(c, -size * 0.14, -size * 0.045, size * 0.28, size * 0.09, size * 0.045); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); c.restore();
      }
      c.restore();
    };
    const heartPath = (c, x, y, sz) => {
      c.beginPath(); c.moveTo(x, y + sz * 0.35);
      c.bezierCurveTo(x - sz * 0.55, y, x - sz * 0.5, y - sz * 0.45, x, y - sz * 0.18);
      c.bezierCurveTo(x + sz * 0.5, y - sz * 0.45, x + sz * 0.55, y, x, y + sz * 0.35);
    };
    const render = (now, dt) => {
      if (!grid.length) return;
      const c = cv.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const L = layout(), s = L.s, R = L.R, Cn = L.Cn;
      c.translate(L.ox, L.oy);
      const us = [...Array(Cn).keys()].filter((k) => grid[R - 1][k] === 'U');
      const a = us.length ? us[0] : 3, b = (us.length ? us[us.length - 1] : 5) + 1;
      // 병 바닥 그릇 입구에서 그릇까지 내려가는 유리 깔때기
      if (L.chute > 1) {
        const w = (b - a) * s - s * 0.2, hh = L.chute + s * 0.4, x = (a + b) / 2 * s - w / 2, y = R * s + L.chute / 2 - s * 0.1 - hh / 2;
        const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, P.a(P.water.l, 0.45));
        rrect(c, x, y, w, hh, s * 0.18); c.fillStyle = g; c.fill(); c.strokeStyle = P.a(P.water.e, 0.45); c.lineWidth = 1.5; c.stroke();
        rrect(c, x + s * 0.14, y + s * 0.2, s * 0.1, Math.max(0, hh - s * 0.4), s * 0.05); c.fillStyle = '#fff'; c.fill();
      }
      // 벽 · 비탈 · 구멍
      for (let r = 0; r < R; r++) for (let cc = 0; cc < Cn; cc++) {
        const ch = grid[r][cc], x = cc * s, y = r * s;
        if (ch === '#') {
          const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, '#fff'); g.addColorStop(1, P.a(P.water.l, 0.55));
          rrect(c, x + 1, y + 1, s - 2, s - 2, s * 0.2); c.fillStyle = g; c.fill(); c.strokeStyle = P.a(P.water.e, 0.45); c.lineWidth = 1.5; c.stroke();
          rrect(c, x + 1 + s * 0.14, y + 1 + s * 0.14, s * 0.1, s * 0.4, s * 0.05); c.fillStyle = '#fff'; c.fill();
        } else if (ch === '<' || ch === '>') {
          c.beginPath();
          if (ch === '>') { c.moveTo(x, y + s * 0.2); c.lineTo(x + s, y + s - s * 0.15); c.lineTo(x + s, y + s); c.lineTo(x, y + s); }
          else { c.moveTo(x + s, y + s * 0.2); c.lineTo(x, y + s - s * 0.15); c.lineTo(x, y + s); c.lineTo(x + s, y + s); }
          c.closePath();
          const g = c.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, '#fff'); g.addColorStop(1, P.a(P.water.l, 0.6));
          c.fillStyle = g; c.fill(); c.strokeStyle = P.a(P.water.e, 0.5); c.lineWidth = 1.5; c.stroke();
        } else if (ch === 'x') {
          rrect(c, x + 1, y + 1, s - 2, s - 2, s * 0.2); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
          c.fillStyle = P.ink; ellipse(c, x + s * 0.1, y + s * 0.1, s * 0.8, s * 0.8); c.fill();
          const gy = y + s * 0.16 + s * 0.68 * 0.35;
          const g = c.createRadialGradient(x + s / 2, gy, 1, x + s / 2, gy, s * 0.36); g.addColorStop(0, '#000'); g.addColorStop(1, '#3A332E');
          c.fillStyle = g; ellipse(c, x + s * 0.16, y + s * 0.16, s * 0.68, s * 0.68); c.fill();
        }
      }
      // 아기곰: 그릇 뒤에서 기다리다 꿀이 오면 냠!
      const bw = (b - a) * s + s * 0.6, bh = s * 1.25, bcx = (a + b) / 2 * s, btop = R * s + s * 0.1 + L.chute, bcy = btop + bh / 2;
      const yum = now < yumUntil;
      const im = bearImg(yum ? 'x_pinbear_happy' : 'x_pinbear_want');
      if (im.complete && im.naturalWidth) {
        const iw = s * 2.0, ih = iw * im.naturalHeight / im.naturalWidth;
        c.save(); c.translate(bcx, bcy); c.rotate(yum ? -4 * Math.PI / 180 : 0);
        c.drawImage(im, bw / 2 + s * 0.55 - iw / 2, -bh * 0.2 + (yum ? -s * 0.15 : 0) - ih / 2, iw, ih); c.restore();
      }
      for (let k = 0; k < 3; k++) {
        const t = (now - heartsAt - k * 80) / 900; if (t <= 0 || t >= 1) continue;
        const sz = s * (0.32 + k * 0.06) * 1.2 * (0.6 + t * 0.6);
        c.globalAlpha = 1 - t * 0.8; c.fillStyle = P.pink.b;
        heartPath(c, bcx + bw / 2 + s * 0.55 + (k - 1) * s * 0.6, bcy - bh * 0.9 - t * s * 1.4, sz); c.fill(); c.globalAlpha = 1;
      }
      // 그릇: 아래만 둥근 모양, 꿀이 찰수록 노랗게
      bowlShown += (bowl - bowlShown) * Math.min(1, Math.max(dt * 12, 0.25));
      const fillF = honeyTotal > 0 ? bowlShown / honeyTotal : 0;
      const bL = bcx - bw / 2, rr = bh * 0.6;
      const bowlPath = (x, y, w, hh, r) => { r = Math.max(0, Math.min(r, w / 2, hh)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + hh - r); c.arcTo(x + w, y + hh, x + w - r, y + hh, r); c.lineTo(x + r, y + hh); c.arcTo(x, y + hh, x, y + hh - r, r); c.closePath(); };
      c.save(); bowlPath(bL, btop, bw, bh, rr); c.clip();
      c.fillStyle = P.blue.e; c.fillRect(bL, btop, bw, bh);
      bowlPath(bL + 4, btop, bw - 8, bh - 4, rr); c.fillStyle = P.a(P.blue.l, 0.35); c.fill();
      if (fillF > 0.001) {
        const fh = bh * fillF; c.save(); c.beginPath(); c.rect(bL, btop + bh - 4 - fh, bw, fh); c.clip();
        const g = c.createLinearGradient(0, btop + bh - 4 - fh, 0, btop + bh - 4); g.addColorStop(0, P.yellow.l); g.addColorStop(1, P.yellow.b);
        bowlPath(bL + 4, btop, bw - 8, bh - 4, rr); c.fillStyle = g; c.fill(); c.restore();
      }
      c.fillStyle = P.blue.b; c.fillRect(bL, btop, bw, bh * 0.22);
      c.restore();
      if (yum) {
        const fs = s * 0.55 * 1.12; c.font = `${fs}px UNZ, sans-serif`; const tw = c.measureText('냠!').width;
        const tx = bcx + bw / 2 + s * 1.3, ty = bcy - bh * 1.05;
        rrect(c, tx - tw / 2 - s * 0.2, ty - fs * 0.62, tw + s * 0.4, fs * 1.24, fs * 0.62); c.fillStyle = '#fff'; c.fill();
        c.fillStyle = P.orange.e; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('냠!', tx, ty + fs * 0.04);
      }
      // 꿀 · 돌
      for (const [id, d] of disp) {
        const pos = dispPos(d, now);
        let alpha = 1, scale = 1;
        if (d.gone) { const t = Math.max(0, Math.min(1, (now - d.goneAt) / 220)); alpha = 1 - t; scale = 1 - 0.7 * t; if (t >= 1) { disp.delete(id); continue; } }
        drawDrop(c, (pos.x + 0.5) * s, (pos.y + 0.5) * s, s * 0.84, d.honey, alpha, scale);
      }
      // 핀 (끌다 놓으면 용수철처럼 돌아가요)
      if (springFrom) {
        const t = (now - springFrom.t) / 300;
        if (t >= 1) { springFrom = null; dragAmt = 0; dragPin = null; }
        else { dragPin = springFrom.p; dragAmt = Math.max(0, springFrom.amt * Math.exp(-t * 5) * Math.cos(t * 9)); }
      }
      for (const p of [...pins].sort()) {
        const gm = pinGeom(p, L); if (!gm) continue;
        const pt = pulling.has(p) ? Math.min(1, (now - pulling.get(p)) / 320) : 0, out = pt * pt;
        const slide = pulling.has(p) ? (gm.len + s * 1.4) * out : (dragPin === p ? dragAmt : 0);
        const thick = s * 0.34, len = gm.len, v = gm.vertical;
        c.save();
        c.globalAlpha = 1 - out;
        c.translate(gm.cx + gm.dir.x * slide, gm.cy + gm.dir.y * slide);
        c.rotate(((v ? 0 : gm.tilt) + out * (v ? 8 : gm.toRight ? -14 : 14)) * Math.PI / 180);
        const bw2 = v ? thick : len, bh2 = v ? len : thick;
        rrect(c, -bw2 / 2, -bh2 / 2 + 2.5, bw2, bh2, thick / 2); c.fillStyle = P.orange.e; c.fill();
        const g = v ? c.createLinearGradient(-bw2 / 2, 0, bw2 / 2, 0) : c.createLinearGradient(0, -bh2 / 2, 0, bh2 / 2);
        g.addColorStop(0, P.orange.l); g.addColorStop(0.5, P.orange.b); g.addColorStop(1, P.orange.b);
        rrect(c, -bw2 / 2, -bh2 / 2, bw2, bh2, thick / 2); c.fillStyle = g; c.fill();
        const hx = v ? 0 : (gm.toRight ? 1 : -1) * len / 2, hy = v ? -len / 2 : 0;
        c.fillStyle = P.red.e; ellipse(c, hx - s * 0.28, hy - s * 0.28 + 2.5, s * 0.56, s * 0.56); c.fill();
        const sc = dragPin === p || pulling.has(p) ? 1.25 : 1;
        c.beginPath(); c.arc(hx, hy, s * 0.25 * sc, 0, Math.PI * 2); c.fillStyle = P.paper; c.fill(); c.strokeStyle = P.red.b; c.lineWidth = s * 0.13 * sc; c.stroke();
        c.restore();
      }
    };
    ctx.frame((dt, now) => { if (now < animUntil || press || springFrom || pulling.size) render(now, dt); });
    load();
  });
})();
