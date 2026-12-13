/* 똑똑한판 웹판 — 사과밭 10 · 병아리 떼 · 징검다리 · 짝 맞추기 · 낱말 맞히기
   (Apple10.swift · Chicks.swift · Stepping.swift · Memory.swift · Jamo.swift 를 옮김, 규칙 · 기록 키 · 문구 같음) */
'use strict';
(() => {
  const { h } = K;
  const st = document.createElement('style');
  st.textContent = `
.gq-apple{position:absolute;display:grid;place-items:center;transition:transform .2s cubic-bezier(.3,1.6,.5,1),opacity .25s;pointer-events:none}
.gq-apple.in{transform:scale(1.12)}
.gq-apple.gone{transform:scale(1.5);opacity:0}
.gq-card{position:relative;perspective:600px;cursor:pointer;transition:transform .3s}
.gq-card .in{position:absolute;inset:0;transition:transform .42s cubic-bezier(.3,1.35,.5,1);transform-style:preserve-3d}
.gq-card.up .in{transform:rotateY(180deg)}
.gq-card .bk,.gq-card .fc{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.gq-card .fc{transform:rotateY(180deg)}
.gq-card.done{transform:scale(.94)}
.gq-stone{position:absolute;cursor:pointer;transition:transform .25s cubic-bezier(.3,1.6,.5,1),filter .2s}
.gq-frog{position:absolute;width:44px;height:44px;pointer-events:none;transition:left .27s ease-in-out,top .27s ease-in-out}
.gq-frog .b{width:100%;height:100%;transition:transform .13s ease-out}
.gq-frog.air .b{transform:translateY(-14px) scale(.92,1.12)}
.gq-rip{position:absolute;pointer-events:none;border-radius:50%;border:3px solid #fff;animation:gqrip .7s ease-out forwards}
@keyframes gqrip{from{transform:scale(.55);opacity:.9}to{transform:scale(1.15);opacity:0;border-width:.5px}}
.gq-heart{width:20px;height:20px;transition:transform .3s cubic-bezier(.3,1.6,.5,1)}
.gq-jcell{display:grid;place-items:center;border-radius:14px;background:var(--paper2);border:1px solid rgba(35,30,26,.07);transition:transform .15s}
.gq-jinput{flex:1;min-width:0;height:54px;border-radius:16px;border:1px solid var(--line);background:var(--paper);text-align:center;font-size:24.6px;outline:none;-webkit-user-select:text;user-select:text}
.gq-jinput:focus{border:2px solid var(--green)}
.gq-gate{position:relative;flex:1;cursor:pointer;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}
.gq-gate:active{transform:scale(.92)}
`;
  document.head.append(st);
  const DBG = /[?&]gqdebug/.test(location.search);   // 점검용: 앞면 · 문 · 결과를 바로 보여 줘요
  const svgEl = (html, style = '') => h('div', { html, style });
  const heart = (on) => `<svg class="gq-heart" viewBox="0 0 24 24" style="transform:scale(${on ? 1 : 0.8});filter:drop-shadow(0 1.5px 0 ${on ? P.red.e : 'rgba(35,30,26,.15)'})"><path fill="${on ? P.red.b : P.paper2}" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.2 0 3.6 1.2 5.4 3.2 1.8-2 3.2-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg>`;

  /* ===== 사과밭 10: 숫자 사과(1~9)를 네모로 묶어 합이 10이면 따요. 2분 ===== */
  Dice.register('apple10', (ctx) => {
    const COLS = 8, ROWS = 11, LIMIT = 120;
    let g = [], from = null, to = null, score = 0, startAt = Date.now(), over = false, res = null;
    const best = () => U.int('apple10Best');
    const sb = K.statBar([]);
    const roomy = !matchMedia('(max-height: 700px)').matches;
    const aspect = COLS / ROWS / (roomy ? 1.12 : 1);
    const field = h('div', { style: 'position:absolute;left:8px;right:8px;top:8px;bottom:8px;touch-action:none;cursor:crosshair' });
    const grass = h('div', { style: `position:absolute;left:10px;right:10px;top:10px;bottom:14px;border-radius:18px;background:${P.grass.b};box-shadow:0 4px 0 ${P.grass.e}` }, field);
    const boardEl = h('div', { class: 'board' }, grass);
    const boxEl = h('div', { style: 'position:absolute;border-radius:12px;pointer-events:none;display:none;z-index:2' });
    let cw = 30, ch = 30, apples = [];
    const fit = K.fit(aspect, boardEl, () => layout());
    ctx.root.append(sb, fit, K.hint('네모 안 사과의 합이 10이 되게 끌어서 묶어요', false));
    const appleSVG = (n, s) => `<svg viewBox="0 0 100 100" width="${s * 0.92}" height="${s * 0.92}" style="overflow:visible"><defs><radialGradient id="gqap" cx=".32" cy=".28" r=".6"><stop offset="0" stop-color="${P.red.l}"/><stop offset="1" stop-color="${P.red.b}"/></radialGradient></defs><circle cx="50" cy="56" r="50" fill="${P.red.e}"/><circle cx="50" cy="50" r="50" fill="url(#gqap)"/><ellipse cx="30" cy="28" rx="12" ry="7" fill="rgba(255,255,255,.55)" transform="rotate(-30 30 28)"/><rect x="47" y="-6" width="6" height="16" rx="3" fill="#5A3A1E"/><ellipse cx="66" cy="4" rx="16" ry="8" fill="${P.green.b}" stroke="${P.green.e}" stroke-width="1" transform="rotate(-28 66 4)"/><text x="50" y="68.5" text-anchor="middle" font-size="50" font-family="UNZ,sans-serif" fill="${P.red.e}">${n}</text><text x="50" y="67" text-anchor="middle" font-size="50" font-family="UNZ,sans-serif" fill="#fff">${n}</text></svg>`;
    const layout = () => {
      const W = field.clientWidth, H = field.clientHeight; if (!W) return;
      cw = W / COLS; ch = H / ROWS;
      let bg = '';
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if ((r + c) % 2 === 0) bg += `<rect x="${c * cw}" y="${r * ch}" width="${cw}" height="${ch}" fill="${P.a(P.grass.l, 0.28)}"/>`;
      K.clear(field);
      field.append(svgEl(`<svg width="${W}" height="${H}" style="position:absolute;inset:0">${bg}</svg>`));
      apples = g.map((n, i) => {
        const a = h('div', { class: 'gq-apple', style: `left:${(i % COLS) * cw}px;top:${Math.floor(i / COLS) * ch}px;width:${cw}px;height:${ch}px` });
        if (n > 0) a.innerHTML = appleSVG(n, Math.min(cw, ch) - 4);
        field.append(a); return a;
      });
      field.append(boxEl);
      drawBox();
    };
    const box = () => { if (from == null || to == null) return null; return { r0: Math.min(from / COLS | 0, to / COLS | 0), r1: Math.max(from / COLS | 0, to / COLS | 0), c0: Math.min(from % COLS, to % COLS), c1: Math.max(from % COLS, to % COLS) }; };
    const inBox = (i) => { const b = box(); if (!b) return false; const r = i / COLS | 0, c = i % COLS; return r >= b.r0 && r <= b.r1 && c >= b.c0 && c <= b.c1; };
    const sum = () => box() ? g.reduce((s, n, i) => s + (inBox(i) ? n : 0), 0) : null;
    const left = () => Math.max(0, LIMIT - Math.floor((Date.now() - startAt) / 1000));
    const stats = () => {
      const s = sum(), l = left();
      const list = [K.stat('딴 사과', score, P.red.b), K.stat('합', s == null ? '–' : s, s === 10 ? P.green.e : (s || 0) > 10 ? P.red.e : P.ink), K.stat('남은 시간', l + '초', l <= 10 ? P.red.b : P.ink)];
      if (best() > 0) list.push(K.stat('최고', best(), P.ink2));
      sb.set(list);
    };
    const drawBox = () => {
      const b = box(), s = sum(), ok = s === 10;
      apples.forEach((a, i) => {
        const inn = inBox(i) && g[i] > 0;
        a.classList.toggle('in', inn);
        const svg = a.firstChild; if (svg) svg.style.filter = inn && ok ? `drop-shadow(0 0 2px ${P.yellow.b}) drop-shadow(0 0 2px ${P.yellow.b})` : '';
      });
      if (!b) boxEl.style.display = 'none';
      else Object.assign(boxEl.style, { display: '', left: b.c0 * cw + 'px', top: b.r0 * ch + 'px', width: (b.c1 - b.c0 + 1) * cw + 'px', height: (b.r1 - b.r0 + 1) * ch + 'px',
        background: ok ? P.a(P.yellow.b, 0.28) : 'rgba(255,255,255,.18)', border: `3px ${ok ? 'solid' : 'dashed'} ${ok ? P.yellow.b : '#fff'}` });
      stats();
    };
    const at = (p) => { const c = Math.min(COLS - 1, Math.max(0, Math.floor(p.x / cw))), r = Math.min(ROWS - 1, Math.max(0, Math.floor(p.y / ch))); return r * COLS + c; };
    let dragging = false;
    field.addEventListener('pointerdown', (e) => { if (over) return; dragging = true; try { field.setPointerCapture(e.pointerId); } catch {} from = at(K.local(e, field)); to = from; drawBox(); });
    field.addEventListener('pointermove', (e) => { if (!dragging || over) return; const t = at(K.local(e, field)); if (t !== to) { to = t; drawBox(); } });
    const end = () => {
      if (!dragging) return; dragging = false;
      if (sum() === 10) {
        const take = g.map((n, i) => i).filter((i) => inBox(i) && g[i] > 0);
        take.forEach((i) => { g[i] = 0; const a = apples[i]; a.classList.add('gone'); ctx.after(260, () => { K.clear(a); a.classList.remove('gone', 'in'); }); });
        score += take.length; S.play('good');
      }
      from = null; to = null; drawBox();
    };
    field.addEventListener('pointerup', end); field.addEventListener('pointercancel', end);
    const reset = () => {
      g = Array.from({ length: COLS * ROWS }, () => K.rint(1, 9));
      score = 0; over = false; startAt = Date.now(); from = null; to = null; if (res) { res.close(); res = null; }
      layout(); stats();
    };
    const finish = () => {
      over = true; from = null; to = null; dragging = false;
      if (score > best()) U.set('apple10Best', score);
      ctx.report('apple10.best', best());
      res = ctx.result({ title: '수확 끝', detail: `사과 ${score}개를 땄어요` + (score >= best() && score > 0 ? ' · 새 최고 기록' : ` · 최고 ${best()}개`), stars: score >= 70 ? 3 : score >= 40 ? 2 : 1, onPrimary: () => { res = null; reset(); } });
      drawBox();
    };
    ctx.every(500, () => { if (!over) { stats(); if (left() === 0) finish(); } });
    reset();
  });

  /* ===== 병아리 떼: 문 다섯 개, 셈대로 무리 수가 바뀌어요. 여우보다 많으면 이겨요 ===== */
  const M64 = 0xFFFFFFFFFFFFFFFFn;
  class CRng {
    constructor(s) { this.s = BigInt.asUintN(64, s); }
    next() { this.s = (this.s + 0x9E3779B97F4A7C15n) & M64; let z = this.s; z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & M64; z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & M64; return z ^ (z >> 31n); }
    int(lo, hi) { return lo + Number(this.next() % BigInt(hi - lo + 1)); }
    bool() { return (this.next() & 1n) === 1n; }
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  }
  const op = (kind, a) => ({ kind, a });   // 0 더하기 · 1 빼기 · 2 곱하기 · 3 나누기
  const apply = (o, n) => [n + o.a, Math.max(1, n - o.a), n * o.a, Math.max(1, Math.floor(n / o.a))][o.kind];
  const opLabel = (o) => ['+', '−', '×', '÷'][o.kind] + o.a;
  const grows = (o) => o.kind === 0 || o.kind === 2;
  const GATES = 5;
  /** 같은 판 · 같은 문 · 같은 무리 수면 늘 같은 문 (여우 수를 미리 셈하려고) */
  const chGate = (level, index, n, seed) => {
    const r = new CRng(seed + BigInt(index + 1) * 0x632BE59BD9B4E019n + BigInt(n) * 0x2545F4914F6CDD1Dn);
    const addMax = 4 + level * 3;
    const c = [op(0, r.int(2, addMax)), op(0, r.int(2, addMax))];
    if (n > 3) c.push(op(1, r.int(1, Math.min(n - 1, 3 + level * 2))));
    c.push(op(2, level >= 4 && r.bool() ? 3 : 2));
    if (n < 12) c.push(op(2, 2));
    for (const d of [2, 3]) if (n % d === 0 && n >= d * 2) c.push(op(3, d));
    r.shuffle(c);
    const a = c[0], rest = c.slice(1);
    const b = rest.find((o) => o.kind !== a.kind && apply(o, n) !== apply(a, n)) || rest.find((o) => apply(o, n) !== apply(a, n)) || op(0, apply(a, n) === n + 3 ? 4 : 3);
    return r.bool() ? { left: a, right: b } : { left: b, right: a };
  };
  const chStart = (level, seed) => 3 + level + new CRng(seed).int(0, 3);
  const outcomes = (level, seed, n, index) => {
    if (index >= GATES) return [n];
    const gt = chGate(level, index, n, seed);
    return [...outcomes(level, seed, apply(gt.left, n), index + 1), ...outcomes(level, seed, apply(gt.right, n), index + 1)];
  };
  const chFox = (level, seed) => {
    const all = outcomes(level, seed, chStart(level, seed), 0).sort((a, b) => a - b);
    const pct = Math.min(0.9, 0.45 + 0.06 * level), top = all[all.length - 1] ?? 10;
    const f = all[Math.min(all.length - 1, Math.floor((all.length - 1) * pct))];
    return Math.max(1, Math.min(f, top - 1));
  };
  const foxSVG = (() => {
    const o = P.orange, tri = (x, y, w, hh, rot, fill) => `<path d="M${x} ${y - hh / 2}L${x + w / 2} ${y + hh / 2}L${x - w / 2} ${y + hh / 2}Z" fill="${fill}" transform="rotate(${rot} ${x} ${y})"/>`;
    return `<svg viewBox="-40 -40 80 72" width="80" height="72" style="filter:drop-shadow(0 2px 2px rgba(0,0,0,.18))"><defs><linearGradient id="gqfx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.l}"/><stop offset="1" stop-color="${o.b}"/></linearGradient></defs>${tri(-16, -21, 20, 24, -18, o.e)}${tri(16, -21, 20, 24, 18, o.e)}${tri(-18, -29, 8, 9, -18, P.ink)}${tri(18, -29, 8, 9, 18, P.ink)}<ellipse cx="0" cy="3" rx="28" ry="25" fill="${o.e}"/><ellipse cx="0" cy="0" rx="28" ry="25" fill="url(#gqfx)"/><ellipse cx="0" cy="12" rx="18" ry="11" fill="#FFF6EA"/><rect x="-14.5" y="-9" width="7" height="8" rx="3.5" fill="${P.ink}"/><rect x="7.5" y="-9" width="7" height="8" rx="3.5" fill="${P.ink}"/><ellipse cx="0" cy="5" rx="4.5" ry="3" fill="${P.ink}"/></svg>`;
  })();
  Dice.register('chicks', (ctx) => {
    let seed = 1n, n = 0, fox = 0, index = 0, gate = null, gateStart = 0, phase = 'ready', chosen = null, msg = '', won = false, round = 0, res = null;
    const level = () => Math.max(1, U.int('chicksLevel') || 1);
    const gateTime = () => Math.max(2.2, 4.6 - level() * 0.25);
    const sb = K.statBar([]);
    const fieldWrap = h('div', { class: 'board', style: 'flex:1;min-height:380px;padding:8px;border-radius:26px' });
    const field = h('div', { style: 'position:relative;width:100%;height:100%;border-radius:20px;overflow:hidden' });
    fieldWrap.append(field);
    const bg = h('div', { style: 'position:absolute;inset:0' });
    const lane = h('div', { style: 'position:absolute;left:50%;top:0;width:6px;margin-left:-3px;height:calc(100% + 88px);background:repeating-linear-gradient(to bottom,rgba(255,255,255,.85) 0 18px,transparent 18px 44px);border-radius:3px' });
    const gatesEl = h('div', { style: 'position:absolute;display:flex;gap:10px;height:76px' });
    const foxEl = h('div', { style: 'position:absolute;left:50%;top:84px;transform:translate(-50%,-50%);display:none;flex-direction:column;align-items:center;gap:6px' });
    const flockNum = h('div', { style: `font-size:24.6px;padding:2px 14px;border-radius:99px;background:${P.paper};box-shadow:0 3px 0 ${P.yellow.e}` });
    const flockCv = h('canvas', { width: 300, height: 152, style: 'width:150px;height:76px' });
    const flock = h('div', { style: 'position:absolute;width:150px;height:112px;display:flex;flex-direction:column;align-items:center;gap:4px;transition:left .32s cubic-bezier(.3,1.5,.5,1);transform:translate(-50%,-50%)' }, flockNum, flockCv);
    const timeBar = h('div', { style: `position:absolute;top:13px;left:20%;width:60%;height:10px;border-radius:99px;background:${P.a(P.paper, 0.9)};box-shadow:inset 0 0 0 1px rgba(35,30,26,.15);display:none` });
    const timeFill = h('div', { style: 'height:100%;border-radius:99px' });
    timeBar.append(timeFill);
    field.append(bg, lane, gatesEl, foxEl, flock, timeBar);
    const bottom = h('div', { style: 'min-height:76px;flex:none;display:flex;flex-direction:column;align-items:stretch;gap:8px' });
    ctx.root.append(sb, fieldWrap, bottom);
    let W = 300, H = 400, roadW = 234;
    const drawBg = () => {
      W = field.clientWidth; H = field.clientHeight; roadW = W * 0.78; if (!W) return;
      let s = `<svg width="${W}" height="${H}"><defs><linearGradient id="gqcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.grass.l}"/><stop offset="1" stop-color="${P.grass.b}"/></linearGradient><linearGradient id="gqcr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7D29A"/><stop offset="1" stop-color="#EFBE78"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#gqcg)"/>`;
      for (let k = 0; k < 40; k++) {
        const side = k % 2 === 0, x = side ? ((k * 37) % 100) / 100 * (W - roadW) / 2 : W - ((k * 53) % 100) / 100 * (W - roadW) / 2, y = ((k * 71 + 13) % 100) / 100 * H;
        s += `<path d="M${x - 3} ${y + 3}L${x - 1} ${y - 3}M${x + 2} ${y + 3}L${x + 3} ${y - 4}" stroke="${P.grass.e}" stroke-width="1.4" stroke-linecap="round"/>`;
        if (k % 5 === 0) s += `<circle cx="${x + 6.5}" cy="${y + 0.5}" r="2.5" fill="${k % 10 === 0 ? P.yellow.b : '#fff'}"/>`;
      }
      const rx = (W - roadW) / 2;
      s += `<rect x="${rx - 5}" y="-20" width="${roadW + 10}" height="${H + 40}" rx="30" fill="#C98B45"/><rect x="${rx}" y="-20" width="${roadW}" height="${H + 40}" rx="28" fill="url(#gqcr)"/>`;
      for (let k = 0; k < 16; k++) s += `<ellipse cx="${rx + ((k * 61 + 7) % 100) / 100 * roadW + 2}" cy="${((k * 43 + 29) % 100) / 100 * H + 1.5}" rx="2" ry="1.5" fill="rgba(201,139,69,.5)"/>`;
      bg.innerHTML = s + '</svg>';
      gatesEl.style.width = roadW - 12 + 'px'; gatesEl.style.left = (W - roadW + 12) / 2 + 'px';
      flock.style.top = H - 70 + 'px';
      draw(phase === 'passing' ? 1 : 0);
    };
    new ResizeObserver(drawBg).observe(field);
    const drawFlock = () => {
      flockNum.textContent = n;
      const c = flockCv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 150, 76);
      const cx = 75, cy = 38, shown = Math.min(n, 40);
      const ell = (x, y, w, hh, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + w / 2, y + hh / 2, w / 2, hh / 2, 0, 0, 7); c.fill(); };
      for (let k = 0; k < shown; k++) {
        const rr = 6.2 * Math.sqrt(k), a = k * 2.39996, x = cx + Math.cos(a) * rr * 1.25, y = cy + Math.sin(a) * rr * 0.85;
        ell(x - 6, y - 5, 12, 12, P.yellow.e); ell(x - 6, y - 6, 12, 12, P.yellow.b); ell(x - 3.5, y - 5, 5, 3, P.yellow.l);
        c.fillStyle = P.orange.b; c.beginPath(); c.moveTo(x - 1.8, y - 0.5); c.lineTo(x + 1.8, y - 0.5); c.lineTo(x, y + 2.2); c.fill();
        ell(x - 3.2, y - 3.4, 1.9, 2.1, P.ink); ell(x + 1.3, y - 3.4, 1.9, 2.1, P.ink);
      }
    };
    const gateBtn = (o, side) => {
      const c = grows(o) ? P.green : P.red;
      const t = K.toy(c, { r: 16, d: 5, cls: 'gq-gate' });
      t.faceEl.append(h('div', { style: 'position:absolute;inset:5px;border-radius:12px;border:2px solid rgba(255,255,255,.55)' }), h('span', { text: opLabel(o), style: `font-size:35.8px;color:#fff;text-shadow:0 2px 0 ${c.e}` }));
      if (chosen === side) t.style.transform = 'scale(1.08)';
      t.onclick = () => choose(side);
      return t;
    };
    let lastGateKey = '';
    const draw = (prog) => {
      const lv = level();
      sb.set([K.stat('단계', lv), K.stat('문', `${Math.min(index + 1, GATES)} / ${GATES}`), K.stat('여우', fox, P.orange.e), K.stat('최고', U.int('chicksBest') > 0 ? U.int('chicksBest') : '–', P.ink2)]);
      const gy = 50 + prog * (H - 210);
      lane.style.transform = `translateY(${((prog * 220) % 44) - 66}px)`;
      const showFox = phase === 'boss' || phase === 'done';
      foxEl.style.display = showFox ? 'flex' : 'none';
      if (showFox && !foxEl.firstChild) { foxEl.innerHTML = foxSVG; foxEl.append(h('div', { style: `font-size:24.6px;color:#fff;padding:3px 14px;border-radius:99px;background:${P.orange.b};box-shadow:0 3px 0 ${P.orange.e}`, text: String(fox) })); }
      if (!showFox) K.clear(foxEl);
      const showGate = !showFox && gate && phase !== 'ready';
      gatesEl.style.display = showGate ? 'flex' : 'none';
      if (showGate) {
        const key = `${index}-${chosen}-${phase}`;
        if (key !== lastGateKey) { lastGateKey = key; K.clear(gatesEl); gatesEl.append(gateBtn(gate.left, 0), gateBtn(gate.right, 1)); }
        gatesEl.style.top = gy - 38 + 'px'; gatesEl.style.opacity = phase === 'passing' ? 0.55 : 1;
      }
      flock.style.left = W / 2 + (chosen == null ? 0 : chosen === 0 ? -roadW * 0.25 : roadW * 0.25) + 'px';
      timeBar.style.display = phase === 'gate' ? '' : 'none';
      timeFill.style.width = Math.max(10, W * 0.6 * (1 - prog)) + 'px'; timeFill.style.background = prog > 0.7 ? P.red.b : P.green.b;
    };
    const drawBottom = () => {
      K.clear(bottom);
      if (phase === 'ready') bottom.append(h('div', { class: 'row' }, K.btn('출발!', go, { color: P.green })), K.hint('여우보다 많은 병아리로 도착해요', false));
      else bottom.append(h('div', { class: 'fade-in', style: `height:50px;display:grid;place-items:center;font-size:20px;color:${msg.startsWith('늦었어요') ? P.red.b : P.ink}`, text: msg || '문을 눌러 골라요' }));
    };
    const newRound = () => {
      round++;
      seed = BigInt(1 + Math.floor(Math.random() * 2 ** 31)) * BigInt(1 + Math.floor(Math.random() * 2 ** 31));
      n = chStart(level(), seed); fox = chFox(level(), seed);
      index = 0; gate = null; chosen = null; msg = ''; won = false; phase = 'ready'; lastGateKey = '';
      if (res) { res.close(); res = null; }
      drawFlock(); draw(0); drawBottom();
    };
    const showGate = () => { gate = chGate(level(), index, n, seed); chosen = null; gateStart = performance.now(); phase = 'gate'; S.play('tap'); draw(0); drawBottom(); };
    const go = () => { index = 0; showGate(); };
    const choose = (side) => { if (phase !== 'gate' || !gate) return; pass(side === 0 ? gate.left : gate.right, side, false); };
    const timeout = () => { if (phase !== 'gate' || !gate) return; const worse = apply(gate.left, n) <= apply(gate.right, n) ? 0 : 1; pass(worse === 0 ? gate.left : gate.right, worse, true); };
    const pass = async (o, side, late) => {
      const before = n; n = apply(o, n);
      msg = (late ? '늦었어요! ' : '') + `${before} ${opLabel(o)} = ${n}`;
      chosen = side; phase = 'passing';
      drawFlock(); draw(1); drawBottom();
      const r = round;
      await ctx.sleep(650); if (r !== round) return;
      if (index + 1 < GATES) { index++; showGate(); return; }
      phase = 'boss'; chosen = null; msg = `여우 ${fox} 앞에 병아리 ${n}마리`; draw(0); drawBottom();
      await ctx.sleep(900); if (r !== round) return;
      won = n > fox;
      if (won) { S.play('good'); if (n > U.int('chicksBest')) { U.set('chicksBest', n); ctx.report('chicks.best', n); } }
      phase = 'done'; draw(0);
      res = ctx.result({ title: won ? '여우를 이겼어요!' : '여우가 더 많아요', detail: `병아리 ${n} · 여우 ${fox}`, stars: won ? (n >= fox * 2 ? 3 : n >= fox * 1.4 ? 2 : 1) : null, win: won, primary: won ? '다음 단계' : '다시 하기',
        onPrimary: () => { res = null; if (won) U.set('chicksLevel', level() + 1); newRound(); } });
    };
    ctx.frame((dt, now) => {
      if (phase === 'gate') { const p = Math.min(1, (now - gateStart) / 1000 / gateTime()); draw(p); if (p >= 1) timeout(); }
    });
    newRound();
    if (DBG) ctx.after(300, go);
  });

  /* ===== 징검다리: 개구리가 밟은 돌을 같은 순서로. 하트 셋 ===== */
  Dice.register('stepping', (ctx) => {
    const COLS = 4, ROWS = 6, STONE = { b: '#C99A66', e: '#8A6238', l: '#EBCB9F' };
    const nbs = (i) => { const r = i / COLS | 0, c = i % COLS, o = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) o.push(rr * COLS + cc); } return o; };
    const extend = (seq) => {
      if (!seq.length) return [(ROWS - 1) * COLS + K.rint(0, COLS - 1)];
      const nb = nbs(seq[seq.length - 1]), fresh = nb.filter((x) => !seq.includes(x)), recent = nb.filter((x) => !seq.slice(-3).includes(x));
      return [...seq, fresh.length ? K.pick(fresh) : recent.length ? K.pick(recent) : K.pick(nb)];
    };
    let seq = [], lit = null, wrong = null, frog = null, phase = 'ready', step = 0, lives = 3, startBest = 0, token = 0, res = null;
    const best = () => U.int('steppingBest');
    const hearts = h('div', { style: 'display:flex;gap:4px;padding:0 6px;flex:none' });
    const sb = K.statBar([], hearts);
    const wrap = h('div', { class: 'board', style: 'flex:1;min-height:360px;padding:10px;border-radius:26px' });
    const area = h('div', { style: 'position:relative;width:100%;height:100%;border-radius:20px;overflow:hidden' });
    wrap.append(area);
    const frogSVG = () => {
      const g = P.green;
      return `<svg viewBox="-22 -22 44 44" width="44" height="44" style="overflow:visible;filter:drop-shadow(0 2px 0 rgba(0,0,0,.2))"><defs><linearGradient id="gqfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g.l}"/><stop offset="1" stop-color="${g.b}"/></linearGradient></defs><ellipse cx="-15" cy="9" rx="7" ry="4.5" fill="${g.e}"/><ellipse cx="15" cy="9" rx="7" ry="4.5" fill="${g.e}"/><ellipse cx="0" cy="2.5" rx="18" ry="15" fill="${g.e}"/><ellipse cx="0" cy="0" rx="18" ry="15" fill="url(#gqfg)"/><ellipse cx="0" cy="7" rx="10" ry="6" fill="#E9F7C8"/>${[-1, 1].map((s) => `<circle cx="${9 * s}" cy="-13" r="7.5" fill="${g.b}"/><circle cx="${9 * s}" cy="-13" r="5" fill="#fff"/><circle cx="${9 * s}" cy="-12.5" r="2.5" fill="${P.ink}"/><circle cx="${9 * s - 1}" cy="-14" r="1" fill="#fff"/><ellipse cx="${11 * s}" cy="0" rx="2.5" ry="1.5" fill="${P.a(P.pink.l, 0.8)}"/>`).join('')}<rect x="-5.5" y="0" width="11" height="2" rx="1" fill="${g.e}"/></svg>`;
    };
    const water = h('canvas', { style: 'position:absolute;inset:0;width:100%;height:100%' });
    const banks = h('div', { style: 'position:absolute;inset:0;pointer-events:none' });
    const stonesEl = h('div', { style: 'position:absolute;inset:0' });
    const frogEl = h('div', { class: 'gq-frog' }, h('div', { class: 'b', html: frogSVG() }));
    area.append(water, banks, stonesEl, frogEl);
    const bottom = h('div', { style: 'height:58px;flex:none;display:flex;align-items:center;justify-content:center;gap:6px;font-size:19px' });
    ctx.root.append(sb, wrap, bottom);
    let W = 0, H = 400, bank = 50, cw = 75, chh = 50, size = 50;
    const center = (i) => ({ x: ((i % COLS) + 0.5) * cw, y: bank + ((i / COLS | 0) + 0.5) * chh });
    const stones = [];
    const bankSVG = (top, w, hh) => {
      const id = top ? 'gqbt' : 'gqbb';
      let s = `<svg width="${w}" height="${hh}" style="position:absolute;left:0;${top ? 'top' : 'bottom'}:0"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top ? P.grass.b : P.grass.l}"/><stop offset="1" stop-color="${top ? P.grass.l : P.grass.b}"/></linearGradient></defs><rect width="${w}" height="${hh}" fill="url(#${id})"/><rect y="${top ? hh - 4 : 0}" width="${w}" height="4" fill="${P.grass.e}"/>`;
      for (let k = 0; k < 14; k++) {
        const x = ((k * 59 + 9) % 100) / 100 * w, y = ((k * 37 + 21) % 70) / 100 * hh + hh * 0.15;
        s += `<path d="M${x - 3} ${y + 3}L${x - 1} ${y - 3}M${x + 2} ${y + 3}L${x + 3} ${y - 4}" stroke="${P.grass.e}" stroke-width="1.4" stroke-linecap="round"/>`;
        if (k % 4 === 0) s += `<circle cx="${x + 7.5}" cy="${y + 0.5}" r="2.5" fill="${k % 8 === 0 ? P.yellow.b : P.pink.b}"/>`;
      }
      return s + `<text x="8" y="${top ? 20 : hh - 8}" font-size="13.4" font-family="UNZ,sans-serif" fill="${P.grass.e}">${top ? '건너편' : '출발'}</text></svg>`;
    };
    const stoneHTML = (c, on, bad) => {
      const d = size * 0.1, w = size, hh = size * 0.68, id = 'gqsg' + c.b.slice(1);
      return `<svg width="${w}" height="${hh}" viewBox="${-w / 2} ${-hh / 2} ${w} ${hh}" style="overflow:visible;display:block"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.l}"/><stop offset="1" stop-color="${c.b}"/></linearGradient></defs><ellipse cx="0" cy="${size * 0.2 + d}" rx="${w * 0.53}" ry="${size * 0.25}" fill="${P.a(P.water.e, 0.45)}"/><ellipse cx="0" cy="${d}" rx="${w / 2}" ry="${hh / 2}" fill="${c.e}"/><ellipse cx="0" cy="0" rx="${w / 2}" ry="${hh / 2}" fill="url(#${id})"/><ellipse cx="${-size * 0.12}" cy="${-size * 0.17}" rx="${size * 0.2}" ry="${size * 0.065}" fill="rgba(255,255,255,${on ? 0.6 : 0.35})"/>${!on && !bad ? `<circle cx="${size * 0.18}" cy="${size * 0.05}" r="${size * 0.035}" fill="${P.a(c.e, 0.35)}"/><circle cx="${-size * 0.05}" cy="${size * 0.12}" r="${size * 0.025}" fill="${P.a(c.e, 0.3)}"/>` : ''}</svg>`;
    };
    const layout = () => {
      W = area.clientWidth; H = area.clientHeight; if (!W) return;
      bank = Math.min(64, H * 0.7 / (ROWS + 1.4)); cw = W / COLS; chh = (H - bank * 2) / ROWS; size = Math.min(cw * 0.8, chh * 1.05);
      const dpr = Math.min(2, devicePixelRatio || 1); water.width = W * dpr; water.height = H * dpr;
      banks.innerHTML = bankSVG(true, W, bank) + bankSVG(false, W, bank);
      K.clear(stonesEl); stones.length = 0;
      for (let i = 0; i < COLS * ROWS; i++) {
        const p = center(i), s = h('div', { class: 'gq-stone', style: `left:${p.x - size / 2}px;top:${p.y - size * 0.34}px;width:${size}px;height:${size * 0.68}px` });
        s.onclick = () => tap(i);
        stones.push(s); stonesEl.append(s);
      }
      drawStones(); placeFrog();
    };
    new ResizeObserver(layout).observe(area);
    const drawStones = () => stones.forEach((s, i) => {
      const on = lit === i, bad = wrong === i, c = on ? P.yellow : bad ? P.red : STONE, key = on ? 'on' : bad ? 'bad' : 'n';
      if (s.dataset.k !== key) { s.dataset.k = key; s.innerHTML = stoneHTML(c, on, bad); }
      s.style.transform = on ? 'translateY(-2px) scale(1.1)' : bad ? 'scale(.94)' : '';
      s.style.filter = on ? `drop-shadow(0 0 10px ${P.a(P.yellow.b, 0.95)})` : '';
      s.style.cursor = phase === 'input' ? 'pointer' : 'default';
    });
    const ripple = (i, bad) => {
      const p = center(i), r = h('div', { class: 'gq-rip', style: `left:${p.x - size * 0.8}px;top:${p.y - size * 0.55}px;width:${size * 1.6}px;height:${size * 1.1}px;border-color:${bad ? P.red.l : '#fff'}` });
      area.insertBefore(r, stonesEl); ctx.after(720, () => r.remove());
    };
    const placeFrog = () => { const p = frog != null ? center(frog) : { x: W / 2, y: H - bank / 2 }; frogEl.style.left = p.x - 22 + 'px'; frogEl.style.top = p.y - 22 + 'px'; };
    const moveFrog = (i) => { frog = i; placeFrog(); frogEl.classList.add('air'); ctx.after(130, () => frogEl.classList.remove('air')); };
    ctx.frame((dt, now) => {
      if (!W || phase === 'over') return;
      const t = now / 1000, c = water.getContext('2d'), dpr = water.width / W;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, P.water.l); gr.addColorStop(0.5, P.water.b); gr.addColorStop(1, P.a(P.water.e, 0.9));
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2.2; c.lineCap = 'round';
      for (let k = 0; k < 16; k++) {
        const y = bank + k / 16 * (H - bank * 2) + 6, len = 26 + (k * 17) % 34;
        const x = ((((k * 73) % 100) / 100 * (W + 80) + t * (14 + (k % 4) * 5)) % (W + 80)) - 40, wob = Math.sin(t * 1.6 + k) * 2;
        c.beginPath(); c.moveTo(x, y + wob); c.quadraticCurveTo(x + len / 2, y + wob - 4, x + len, y + wob); c.stroke();
      }
    });
    const drawStats = () => {
      sb.set([K.stat('길이', seq.length), K.stat('최고', best() > 0 ? best() + '칸' : '–', P.ink2)]);
      hearts.innerHTML = [0, 1, 2].map((k) => heart(k < lives)).join('');
      K.clear(bottom);
      if (phase === 'ready') bottom.append(K.btn('시작', begin, { color: P.green }));
      else if (phase === 'show') bottom.append(h('span', { text: '개구리가 밟는 돌을 잘 봐요' }));
      else if (phase === 'input') bottom.append(h('span', { text: '같은 순서로 톡톡' }), h('span', { text: `${step} / ${seq.length}`, style: `color:${P.green.e};font-size:20px` }));
    };
    const play = async () => {
      const my = ++token;
      phase = 'show'; step = 0; frog = null; lit = null; wrong = null; placeFrog(); drawStones(); drawStats();
      const s = seq.slice(), beat = Math.max(0.3, 0.62 - s.length * 0.02);
      await ctx.sleep(600);
      for (let k = 0; k < s.length; k++) {
        if (my !== token) return;
        moveFrog(s[k]); lit = s[k]; drawStones(); ripple(s[k]); S.step(k);
        await ctx.sleep(beat * 1000); if (my !== token) return;
        lit = null; drawStones();
        await ctx.sleep(beat * 350);
      }
      if (my !== token) return;
      await ctx.sleep(250); if (my !== token) return;
      frog = null; placeFrog(); phase = 'input'; drawStones(); drawStats();
    };
    const begin = () => { startBest = best(); lives = 3; if (res) { res.close(); res = null; } seq = extend(extend(extend([]))); play(); };
    const tap = (i) => {
      if (phase !== 'input' || step >= seq.length) return;
      if (navigator.vibrate && Prefs.haptics) { try { navigator.vibrate(8); } catch {} }
      if (i === seq[step]) {
        moveFrog(i); lit = i; ripple(i); S.step(step); step++;
        const k = step; ctx.after(220, () => { if (lit === i && step === k) { lit = null; drawStones(); } });
        drawStones(); drawStats();
        if (step === seq.length) {
          S.play('good');
          if (seq.length > best()) U.set('steppingBest', seq.length);
          ctx.report('stepping.best', best());
          phase = 'show'; drawStats();
          const my = ++token;
          ctx.after(700, () => { if (my !== token) return; seq = extend(seq); play(); });
        }
      } else {
        S.play('bad'); wrong = i; ripple(i, true); lives--; phase = 'show'; drawStones(); drawStats();
        const my = ++token;
        ctx.after(700, () => {
          if (my !== token) return; wrong = null; drawStones();
          if (lives <= 0) {
            phase = 'over'; drawStats();
            const done = Math.max(0, seq.length - 1);
            res = ctx.result({ title: '퐁당! 끝났어요', detail: `${done}칸까지 건넜어요` + (done > startBest && done > 0 ? ' · 새 기록!' : best() > 0 ? ` · 최고 ${best()}칸` : ''), win: done > startBest && done > 0, primary: '다시 건너기', onPrimary: () => { res = null; begin(); } });
          } else play();
        });
      }
    };
    drawStats();
    if (DBG) ctx.after(300, begin);
  });

  /* ===== 짝 맞추기: 4×4, 놀이 카드 여덟 쌍 ===== */
  Dice.register('memory', (ctx) => {
    let cards = [], open = [], done = new Set(), tries = 0, res = null;
    const best = () => U.int('memoryBest');
    const sb = K.statBar([]);
    const grid = h('div', { class: 'board', style: 'position:absolute;display:grid;grid-template-columns:repeat(4,auto);padding:14px;gap:12px 10px' });
    const holder = h('div', { class: 'play' }, grid);
    ctx.root.append(sb, holder, h('div', { class: 'row' }, K.btn('새 판', () => deal(), { light: true, icon: 'undo' })), K.hint('두 장씩 뒤집어 같은 놀이 카드를 찾아요 · 적게 뒤집을수록 좋아요'));
    let cw = 60;
    const els = [];
    const lay = () => {
      const W = holder.clientWidth, H = holder.clientHeight, gx = 10, gy = 12, pad = 14; if (!W) return;
      cw = Math.max(20, Math.min((W - pad * 2 - gx * 3) / 4, (H - pad * 2 - gy * 3) / 4 * 0.75));
      els.forEach((e) => { e.style.width = cw + 'px'; e.style.height = cw / 0.75 + 'px'; });
      grid.style.left = (W - (cw * 4 + gx * 3 + pad * 2)) / 2 + 'px'; grid.style.top = (H - (cw / 0.75 * 4 + gy * 3 + pad * 2)) / 2 + 'px';
      grid.style.fontSize = Math.max(10, cw / 6.4) + 'px';
    };
    new ResizeObserver(lay).observe(holder);
    const dieSVG = `<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#fff" fill-rule="evenodd" d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm2 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4-4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4-4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-8 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>`;
    const makeCard = (id, i) => {
      const g = GAMES.byId(id), idx = GAMES.indexOf(g), th = IconTheme.current;
      const c = h('div', { class: 'gq-card', role: 'button', 'aria-label': '카드' });
      const back = K.toy(P.orange, { r: 16, d: 4, cls: 'bk' });
      back.faceEl.append(h('div', { style: 'position:absolute;inset:9px;border-radius:10px;border:1.5px dashed rgba(255,255,255,.5);display:grid;place-items:center', html: dieSVG }));
      const front = h('div', { class: 'fc' });
      const fb = h('div', { style: 'position:absolute;left:0;right:0;top:4px;bottom:0;border-radius:16px;background:#D9CBB6' });
      const ff = h('div', { style: 'position:absolute;left:0;right:0;top:0;bottom:4px;border-radius:16px;background:#fff;border:1px solid var(--line);display:flex;flex-direction:column;padding:5px 5px 2px' });
      const tile = h('div', { class: `th${th}${idx % 2 === 1 ? ' alt' : ''}`, style: 'width:100%;aspect-ratio:1;border-radius:22%;overflow:hidden;position:relative;flex:none' }, h('img', { src: IconTheme.icon(id), alt: '', draggable: false, style: 'width:100%;height:100%;display:block;position:relative' }));
      ff.append(tile, h('div', { style: 'flex:1;display:grid;place-items:center;white-space:nowrap;overflow:hidden;font-size:1.12em', text: g.name }));
      const chk = h('div', { style: `position:absolute;right:-5px;top:-5px;width:20px;height:20px;border-radius:50%;background:${P.green.b};display:none;place-items:center`, html: '<svg viewBox="0 0 24 24" width="11" height="11"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' });
      front.append(fb, ff, chk);
      c.append(h('div', { class: 'in' }, back, front));
      c.style.width = cw + 'px'; c.style.height = cw / 0.75 + 'px';
      c.onclick = () => flip(i);
      c.setDone = () => { c.classList.add('done'); fb.style.background = P.green.e; ff.style.border = `3px solid ${P.green.b}`; chk.style.display = 'grid'; chk.classList.add('grow-in'); };
      return c;
    };
    const stats = () => { const l = [K.stat('뒤집은 횟수', tries), K.stat('찾은 짝', `${done.size / 2} / 8`, P.green.e)]; if (best() > 0) l.push(K.stat('최고', best() + '번', P.ink2)); sb.set(l); };
    const deal = () => {
      const pick = K.shuffle(GAMES.map((g) => g.id)).slice(0, 8);   // 판마다 스무 놀이에서 여덟
      cards = K.shuffle([...pick, ...pick]); open = []; done = new Set(); tries = 0;
      if (res) { res.close(); res = null; }
      K.clear(grid); els.length = 0;
      cards.forEach((id, i) => { const c = makeCard(id, i); els.push(c); grid.append(c); });
      lay(); stats();
      if (DBG) { els.slice(2, 14).forEach((e) => e.classList.add('up')); [0, 1].forEach((k) => els[k].classList.add('up')); }
    };
    const flip = (i) => {
      if (done.has(i) || open.includes(i) || open.length >= 2) return;
      open.push(i); els[i].classList.add('up');
      if (open.length !== 2) return;
      tries++; S.play('tap'); stats();
      const [a, b] = open;
      if (cards[a] === cards[b]) {
        done.add(a); done.add(b); open = []; S.play('good');
        ctx.after(300, () => { els[a].setDone(); els[b].setDone(); });
        stats();
        if (done.size === 16) {
          if (best() === 0 || tries < best()) U.set('memoryBest', tries);
          ctx.report('memory.best', best());
          ctx.after(500, () => { res = ctx.result({ title: '모두 찾았어요', detail: `${tries}번 만에 여덟 짝을 찾았어요`, stars: tries <= 10 ? 3 : tries <= 15 ? 2 : 1, onPrimary: () => { res = null; deal(); } }); });
        }
      } else ctx.after(800, () => { els[a].classList.remove('up'); els[b].classList.remove('up'); open = []; });
    };
    deal();
  });

  /* ===== 낱말 맞히기: 초성 보고 두 글자 낱말을 여섯 번 안에 ===== */
  const GREY = { b: '#9A938B', e: '#746E67', l: '#C2BCB4' };
  const WORDS = [
    ['바다', '짠물이 넓게 고인 곳'], ['하늘', '머리 위 넓은 곳'], ['구름', '하늘에 뜬 물방울 덩이'], ['나무', '줄기와 가지가 있는 식물'],
    ['사과', '빨갛고 동그란 과일'], ['우산', '비 올 때 펴는 것'], ['기차', '레일 위를 달려요'], ['연필', '깎아서 쓰는 필기구'],
    ['의자', '앉는 가구'], ['시계', '시간을 알려 줘요'], ['편지', '마음을 적어 보내요'], ['노을', '해 질 무렵 붉은 하늘'],
    ['바람', '공기가 움직여요'], ['단풍', '가을에 물드는 잎'], ['눈사람', ''], ['호수', '땅에 고인 넓은 물'],
    ['모자', '머리에 써요'], ['거울', '나를 비춰요'], ['가방', '물건을 넣어 들고 다녀요'], ['양말', '발에 신어요'],
    ['우유', '소에서 얻는 하얀 마실 것'], ['포도', '송이로 열리는 보라 과일'], ['수박', '여름 큰 줄무늬 과일'], ['감자', '땅속에서 캐는 둥근 것'],
    ['고래', '바다에 사는 큰 짐승'], ['여우', '꼬리가 탐스러운 짐승'], ['사슴', '뿔이 멋진 짐승'], ['토끼', '귀가 긴 짐승'],
    ['새벽', '해 뜨기 전'], ['저녁', '해 지고 난 때'], ['주말', '토요일과 일요일'], ['방학', '학교를 쉬는 긴 날들'],
    ['친구', '가깝게 지내는 사람'], ['가족', '한집에 사는 사람들'], ['미소', '소리 없이 웃음'], ['행복', '마음이 기쁘고 넉넉함'],
    ['용기', '겁내지 않는 마음'], ['약속', '꼭 하기로 한 것'], ['선물', '마음을 담아 주는 것'], ['노래', '가락에 맞춰 부르는 것'],
    ['그림', '선과 색으로 그린 것'], ['사진', '찍어서 남긴 모습'], ['책상', '공부하는 상'], ['공책', '글을 쓰는 책'],
    ['지도', '땅 모양을 줄여 그린 것'], ['별빛', '별에서 오는 빛'], ['달빛', '밤하늘 달의 빛'], ['햇살', '해에서 쏟아지는 빛'],
    ['꽃잎', '꽃을 이루는 잎'], ['열쇠', '자물쇠를 여는 것'], ['바퀴', '굴러가는 둥근 것'], ['다리', '물 위를 건너는 길'],
    ['시장', '물건을 사고파는 곳'], ['극장', '영화를 보는 곳'], ['공원', '쉬고 노는 넓은 곳'], ['도서', '책'],
    ['생각', '머리로 헤아림'], ['기억', '잊지 않고 떠올림'], ['마음', '느끼고 생각하는 곳'], ['주사', ''],
  ].filter(([w, m]) => [...w].length === 2 && m);
  const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
  const isHangul = (ch) => { const v = ch.codePointAt(0); return v >= 0xAC00 && v <= 0xD7A3; };
  const initials = (w) => [...w].map((ch) => isHangul(ch) ? CHO[Math.floor((ch.codePointAt(0) - 0xAC00) / 588)] : '');
  const hintOf = (w) => (WORDS.find((x) => x[0] === w) || [0, ''])[1];
  /** 2 = 자리까지 맞음 · 1 = 다른 자리에 있음 · -1 = 없음 */
  const mark = (g, ans) => { const a = [...g], t = [...ans]; return [0, 1].map((i) => a[i] === t[i] ? 2 : t.includes(a[i]) ? 1 : -1); };
  Dice.register('jamo', (ctx) => {
    const TRIES = 6;
    let guesses = [], warn = '', animRow = -1;
    const word = () => U.str('jamoWord');
    const solved = () => !!word() && guesses[guesses.length - 1] === word();
    const sb = K.statBar([]);
    const chosung = h('div', { style: 'display:flex;align-items:center;justify-content:center;gap:10px;flex:none;min-height:50px' });
    const rows = h('div', { style: 'flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;justify-content:center;align-items:center' });
    const legend = h('div', { style: 'display:flex;justify-content:center;gap:12px;flex:none' }, [[P.green, '자리까지 맞음'], [P.yellow, '다른 자리에 있음'], [GREY, '없음']].map(([c, t]) => h('div', { style: 'display:flex;align-items:center;gap:4px;font-size:13.4px;color:var(--ink2)' }, h('i', { style: `width:10px;height:10px;border-radius:3px;background:${c.b}` }), t)));
    const boardEl = h('div', { class: 'board', style: 'flex:1;min-height:0;padding:14px;display:flex;flex-direction:column;gap:10px' }, rows, legend);
    const bottom = h('div', { style: 'flex:none;display:flex;flex-direction:column;gap:8px' });
    const input = h('input', { class: 'gq-jinput', type: 'text', placeholder: '두 글자 낱말', autocomplete: 'off', autocorrect: 'off', spellcheck: false, enterkeyhint: 'done', lang: 'ko', maxlength: '6', 'aria-label': '두 글자 낱말' });
    const send = K.btn('넣기', () => submit(), { color: P.green, style: { flex: '0 0 92px' } });
    const note = h('div', { style: 'font-size:15.7px;text-align:center' });
    const inRow = h('div', { class: 'row' }, input, send);
    ctx.root.append(sb, chosung, boardEl, bottom);
    input.addEventListener('input', () => drawRows());
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); submit(); } });
    let cellW = 100, cellH = 60;
    new ResizeObserver(() => {
      const W = rows.clientWidth, H = rows.clientHeight, gap = 8; if (!W) return;
      cellH = Math.max(28, Math.min((H - gap * (TRIES - 1)) / TRIES, 96)); cellW = Math.min((W - 12) / 2, cellH * 1.9);
      drawRows();
    }).observe(rows);
    const drawRows = () => {
      K.clear(rows);
      const text = input.value.trim();
      for (let r = 0; r < TRIES; r++) {
        const row = h('div', { style: 'display:flex;gap:12px' });
        const isDone = r < guesses.length, pending = r === guesses.length && !solved();
        const g = isDone ? [...guesses[r]] : pending ? [...text].slice(0, 2) : [];
        const size = cellH - 4, fs = Math.min(44, size * 0.52);
        for (let c = 0; c < 2; c++) {
          const ch = g[c] || '';
          if (isDone) {
            const s = mark(guesses[r], word())[c], color = [GREY, P.blue, P.yellow, P.green][s + 1];
            const t = K.toy(color, { r: 14, d: 4, style: { width: cellW + 'px', height: size + 4 + 'px' } }, h('span', { text: ch, style: `font-size:${fs}px;color:#fff;text-shadow:0 1.5px 0 ${color.e}` }));
            if (r === animRow) { t.classList.add('grow-in'); t.style.animationDelay = c * 0.12 + 's'; }
            row.append(t);
          } else {
            const on = pending && ch;
            row.append(h('div', { class: 'gq-jcell', text: ch, style: `width:${cellW}px;height:${size}px;margin-bottom:4px;font-size:${fs}px;${on ? 'border:2px solid rgba(35,30,26,.45);transform:scale(1.04)' : ''}` }));
          }
        }
        rows.append(row);
      }
    };
    const draw = () => {
      sb.set([K.stat('남은 기회', Math.max(0, TRIES - guesses.length)), K.stat('맞힌 낱말', U.int('jamoWins'), P.green.e), K.stat('연속', U.int('jamoStreak'), P.orange.e)]);
      K.clear(chosung).append(h('span', { text: '초성', style: 'font-size:15.7px;color:var(--ink2)' }));
      initials(word()).forEach((c) => chosung.append(h('div', { text: c, style: `width:46px;height:46px;border-radius:12px;display:grid;place-items:center;color:#fff;font-size:29px;background:${P.purple.b};box-shadow:0 3px 0 ${P.purple.e}` })));
      if (guesses.length >= 2 && !solved()) chosung.append(h('span', { class: 'fade-in', text: '뜻 · ' + hintOf(word()), style: 'font-size:15.7px;max-width:45%' }));
      drawRows(); animRow = -1;
      K.clear(bottom);
      if (solved() || guesses.length >= TRIES) {
        const ok = solved();
        bottom.append(h('div', { class: 'board grow-in', style: 'padding:16px;border-radius:20px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center' },
          h('div', { text: ok ? '맞혔어요!' : `정답은 '${word()}'`, style: `font-size:24.6px;color:${ok ? P.green.e : P.ink}` }),
          h('div', { text: '뜻 · ' + hintOf(word()), style: 'font-size:15.7px;color:var(--ink2)' }),
          h('div', { class: 'row', style: 'width:100%;margin-top:4px' }, K.btn('다음 낱말', next, { color: P.green }))));
      } else {
        note.textContent = warn || (guesses.length >= 2 ? '초록 = 자리까지 맞음 · 노랑 = 다른 자리에 있음' : '두 번 틀리면 뜻 힌트가 나와요');
        note.style.color = warn ? P.red.b : P.ink2;
        bottom.append(inRow, note);
      }
    };
    const submit = () => {
      const w = input.value.trim();
      if ([...w].length !== 2 || ![...w].every(isHangul)) { warn = '한글 두 글자로 써 주세요'; draw(); return; }
      warn = ''; input.value = '';
      guesses.push(w); animRow = guesses.length - 1;
      U.set('jamoGuesses', guesses.join(','));
      S.play('tap');
      if (solved() || guesses.length >= TRIES) GameStore.addCount('jamo');   // 낱말 하나 = 한 판
      if (solved()) { U.add('jamoWins'); U.add('jamoStreak'); ctx.report('jamo.wins', U.int('jamoWins')); S.play('good'); input.blur(); setTimeout(() => Badges.check(), 600); }
      else if (guesses.length >= TRIES) { U.set('jamoStreak', 0); input.blur(); }
      draw();
    };
    /** 새 낱말 (바로 전 낱말은 빼고 아무거나) */
    const next = () => {
      const list = WORDS.map((x) => x[0]).filter((x) => x !== word());
      U.set('jamoWord', list.length ? K.pick(list) : '바다'); guesses = []; U.set('jamoGuesses', ''); input.value = ''; warn = ''; draw();
    };
    if (!word() || !hintOf(word())) next();
    else { const s = U.str('jamoGuesses'); guesses = s ? s.split(',') : []; draw(); }
  });
})();
