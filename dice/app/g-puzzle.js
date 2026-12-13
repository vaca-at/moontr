/* 똑똑한판 웹판 — 나사 풀기 · 색깔 블록 탈출 · 수레 빼기 (Screw.swift · Jelly.swift · Cart.swift 를 옮김, 규칙 · 단계 같음) */
'use strict';
(() => {
  const { h } = K;
  const M64 = 0xFFFFFFFFFFFFFFFFn;

  /* 놀이 전용 모양 (gp- 접두어) */
  const css = `
.gp-nav{width:30px;height:30px;border-radius:10px;background:var(--paper2);display:grid;place-items:center;color:var(--ink);flex:none}
.gp-nav svg{width:13px;height:13px}.gp-nav:disabled{opacity:.3}.gp-nav:active:not(:disabled){transform:scale(.9)}
.gp-stars{display:flex;gap:2px;justify-content:flex-end}
.gp-abs{position:absolute}

.gp-car{position:absolute;touch-action:none;cursor:grab}
.gp-car.anim{transition:left .22s cubic-bezier(.2,.9,.3,1.15),top .22s cubic-bezier(.2,.9,.3,1.15),transform .22s cubic-bezier(.2,.9,.3,1.15)}
.gp-car.exit{transition:left .45s ease-in,opacity .2s .28s}
.gp-jelly{position:absolute;touch-action:none;cursor:grab;transition:transform .12s cubic-bezier(.3,1.6,.5,1),opacity .26s}
.gp-jelly.leave{transform:scale(.2) rotate(25deg)!important;opacity:0}
.gp-bolt{position:absolute;transition:opacity .3s,filter .3s;pointer-events:none}
.gp-bolt.out{transform:translateY(var(--lift)) rotate(540deg) scale(1.35);opacity:0;transition:transform .45s ease-out,opacity .45s ease-out}
.gp-bolt.shake{animation:gpShake .16s}
@keyframes gpShake{25%{transform:translateX(5px)}75%{transform:translateX(-5px)}}
.gp-plate{position:absolute;pointer-events:none;transition:transform .65s ease-in,opacity .65s ease-in}
.gp-slot-in{animation:gpIn .32s cubic-bezier(.3,1.6,.5,1) both}
@keyframes gpIn{from{transform:scale(1.8);opacity:0}to{transform:scale(1);opacity:1}}
`;
  document.head.append(h('style', { text: css }));

  const navBtn = (dir, fn) => { const b = h('button', { class: 'gp-nav', type: 'button', 'aria-label': dir === 'back' ? '앞 단계' : '다음 단계', html: K.icon(dir) }); b.onclick = () => { if (!b.disabled) { S.play('tap'); fn(); } }; return b; };
  const starRow = (n, size = 12, empty = P.paper2) => h('div', { class: 'gp-stars', html: [0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" style="width:${size}px;height:${size}px;color:${i < n ? P.yellow.b : empty};filter:drop-shadow(0 1px 0 ${i < n ? P.yellow.e : 'rgba(35,30,26,.15)'})"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor"/></svg>`).join('') });
  /** 단계별 별 문자열 (cartStars · jellyStars, 앱과 같은 모양 "3210…") */
  const starStore = (key, count) => ({
    get(l) { const a = [...U.str(key)]; return l < a.length ? (parseInt(a[l], 10) || 0) : 0; },
    set(l, v) { const a = [...U.str(key)]; while (a.length < count) a.push('0'); a[l] = String(v); U.set(key, a.join('')); },
    total() { let t = 0; for (let i = 0; i < count; i++) t += this.get(i); return t; },
  });
  const arrowSvg = (px, sw = 3.2) => `<svg viewBox="0 0 24 24" style="width:${px}px;height:${px}px"><path d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const chevron = (d) => ({ up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6' })[d];

  /* ===================== 수레 빼기 ===================== */
  const CN = 6, EXIT_ROW = 2;
  /** 36글자 = 6×6, '.' 빈칸, 'A' 빨간 수레, 다른 글자 = 수레 하나 */
  const CART_LEVELS = [
    'LE.DD.LEMIIHAAM..HNNFFBJGGG.BJKKCCC.', '.JCC...JK...AAK..GEEIDFG.HIDF..HBB..', '...GGI.BBBKI.AACK.H..C.JHE.FFJ.E.DD.',
    'NNKK..GGGHMLDAAHMLD.IIJJCC.BB.FFFEEE', 'FF...J.EEE.JAA...JHIICCCHGBBD.HG..D.', '..II.HFFF.GHAAK.GDE.KBBDECCC....LLJJ',
    '.FFBE....BEI..AAEIKK..GGJ.D.CCJ.D.HH', 'KDLL..KD.C.HKAAC.HJ.FB.GJ.FB.GIIEEE.', '..B.KF..BDKFAACDG...C.G.HIEE..HIJJ..',
    'DDBBB..CCC.KJ.AAFKJHL.F.JHLGGM.IIEEM', 'FFF.....CEEGAACHDGKKJHDG.IJ.BB.I....', 'EDD.CCELLG...AAGF.JJJKF...BKFH..BIIH',
  ];
  /** 빨간 수레가 늘 0번 */
  const cartParse = (s) => {
    const wh = {};
    [...s].forEach((ch, i) => { if (ch !== '.') (wh[ch] = wh[ch] || []).push(i); });
    const keys = Object.keys(wh).sort((a, b) => a === 'A' ? -1 : b === 'A' ? 1 : (a < b ? -1 : a > b ? 1 : 0));
    return keys.map((k) => { const cs = wh[k]; const horiz = cs.length > 1 && cs[1] === cs[0] + 1; return { r: Math.floor(cs[0] / CN), c: cs[0] % CN, len: cs.length, horiz }; });
  };
  const cartCells = (car) => Array.from({ length: car.len }, (_, k) => car.horiz ? car.r * CN + car.c + k : (car.r + k) * CN + car.c);
  /** 한 번 = 수레 하나를 몇 칸이든 한 방향으로 미는 것 (너비 우선 찾기) */
  function cartMin(cars) {
    const pos = (c) => c.horiz ? c.c : c.r;
    const start = cars.map(pos), goal = CN - cars[0].len;
    const seen = new Map([[start.join(','), 0]]); const queue = [start]; let head = 0;
    while (head < queue.length) {
      const st = queue[head++], d = seen.get(st.join(','));
      if (st[0] === goal) return d;
      const occ = Array(CN * CN).fill(false);
      cars.forEach((car, i) => { for (let k = 0; k < car.len; k++) { const p = st[i] + k; occ[car.horiz ? car.r * CN + p : p * CN + car.c] = true; } });
      cars.forEach((car, i) => {
        const p = st[i];
        for (const sgn of [-1, 1]) {
          let step = 1;
          while (true) {
            const edge = sgn < 0 ? p - step : p + car.len - 1 + step;
            if (edge < 0 || edge >= CN) break;
            if (occ[car.horiz ? car.r * CN + edge : edge * CN + car.c]) break;
            const ns = st.slice(); ns[i] = p + sgn * step; const k = ns.join(',');
            if (!seen.has(k)) { seen.set(k, d + 1); queue.push(ns); }
            step++;
          }
        }
      });
    }
    return null;
  }
  const CART_COLORS = [P.blue, P.green, P.yellow, P.purple, P.teal, P.orange, P.pink];

  Dice.register('cart', (ctx) => {
    const L = CART_LEVELS.length, stars = starStore('cartStars', L);
    let level = Math.min(Math.max(U.int('cartLevel'), 0), L - 1);
    let cars = [], history = [], moves = 0, minMoves = 0, won = false, res = null, s = 40;
    const unlocked = () => U.int('cartUnlocked');
    const prevB = navBtn('back', () => go(level - 1)), nextB = navBtn('right', () => go(level + 1));
    const starBox = h('div');
    const trailing = h('div', { style: 'display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none;padding-right:2px' }, h('div', { style: 'display:flex;gap:6px' }, prevB, nextB), starBox);
    const sb = K.statBar([], trailing); sb.classList.add('gp-sb');
    const strip = K.levelStrip({ count: L, current: level, unlocked: unlocked(), stars: (i) => stars.get(i), onPick: (i) => go(i), tint: P.red });
    const yard = h('div', { style: 'position:relative' });
    const pad = h('div', { style: `position:relative;padding:10px;border-radius:18px;background:${P.yellow.l};box-shadow:0 4px 0 ${P.yellow.e}` }, yard);
    const boardEl = h('div', { class: 'board', style: 'display:flex;align-items:center;justify-content:center;padding:10px 22px 14px 10px' }, pad);
    const fit = K.fit(1, boardEl, (w, hh) => { const S2 = Math.max(60, Math.min(w - 32 - 20, hh - 24 - 20)); s = S2 / CN; yard.style.width = yard.style.height = S2 + 'px'; drawYard(); });
    const undoB = K.btn('되돌리기', () => undo(), { light: true, icon: 'undo' });
    const resetB = K.btn('처음부터', () => load(level), { light: true, icon: 'undo' });
    ctx.root.append(sb, strip, fit, h('div', { class: 'row' }, undoB, resetB), K.hint('수레를 놓인 방향으로 밀어 빨간 수레를 오른쪽 문으로 빼 주세요'));

    let carEls = [];
    /** 수레: 장난감 블록 몸 + 짐칸 + 바퀴. 빨간 수레가 주인공 */
    const carFace = (car, i) => {
      const w = car.horiz ? car.len * s : s, hh = car.horiz ? s : car.len * s, iw = w - 8, ih = hh - 8;
      const pc = i === 0 ? P.red : CART_COLORS[(i - 1 + CART_COLORS.length) % CART_COLORS.length];
      const el = h('div', { class: 'gp-car', style: { width: w + 'px', height: hh + 'px' } });
      const inner = h('div', { style: `position:absolute;left:4px;top:4px;width:${iw}px;height:${ih}px` });
      for (const e of [0, 1]) for (const side of [0, 1]) {
        const along = s * 0.3 + (car.horiz ? iw - s * 0.6 : ih - s * 0.6) * e;
        const ww = car.horiz ? s * 0.24 : s * 0.12, wh = car.horiz ? s * 0.12 : s * 0.24;
        const cx = car.horiz ? along : 1 + (iw - 2) * side, cy = car.horiz ? 1 + (ih - 2) * side : along;
        inner.append(h('div', { style: `position:absolute;left:${cx - ww / 2}px;top:${cy - wh / 2}px;width:${ww}px;height:${wh}px;border-radius:99px;background:${P.ink}` }));
      }
      inner.append(K.toy(pc, { r: s * 0.2, d: 4, style: { position: 'absolute', inset: '0' } }));
      inner.append(h('div', { style: `position:absolute;left:${s * 0.2}px;top:${s * 0.2}px;right:${s * 0.2}px;bottom:${s * 0.2 + 4}px;border-radius:${s * 0.12}px;background:${P.a(pc.e, 0.35)};box-shadow:inset 0 0 0 1.5px ${P.a(pc.l, 0.7)}` }));
      if (i === 0) inner.append(h('div', { style: `position:absolute;inset:0 0 4px;display:grid;place-items:center;color:#fff;filter:drop-shadow(0 1.5px 0 ${pc.e})`, html: arrowSvg(s * 0.36) }));
      el.append(inner);
      return el;
    };
    const place = (i, anim = true) => { const el = carEls[i], car = cars[i]; if (!el) return; el.classList.toggle('anim', anim); el.style.left = car.c * s + 'px'; el.style.top = car.r * s + 'px'; el.style.transform = ''; };
    const drawYard = () => {
      K.clear(yard);
      for (let i = 0; i < CN * CN; i++) yard.append(h('div', { class: 'gp-abs', style: `left:${(i % CN) * s + 1}px;top:${Math.floor(i / CN) * s + 1}px;width:${s - 2}px;height:${s - 2}px;border-radius:6px;background:${(Math.floor(i / CN) + i % CN) % 2 === 0 ? P.paper : P.paper2}` }));
      // 오른쪽 문 (마당 밖으로 길이 나 있어요)
      yard.append(h('div', { class: 'gp-abs', style: `left:${CN * s + 4}px;top:${EXIT_ROW * s + 1}px;width:${Math.min(s * 0.5, 18)}px;height:${s - 2}px;border-radius:0 8px 8px 0;background:${P.paper};display:grid;place-items:center;color:${P.red.b}`, html: arrowSvg(s * 0.26, 3.6) }));
      carEls = cars.map((car, i) => { const el = carFace(car, i); bindDrag(el, i); yard.append(el); return el; });
      cars.forEach((_, i) => place(i, false));
      if (won && carEls[0]) carEls[0].style.opacity = '0';
    };
    /** 수레 i 가 움직일 수 있는 칸 수 (뒤로 lo … 앞으로 hi) */
    const range = (i) => {
      const occ = Array(CN * CN).fill(false);
      cars.forEach((c, j) => { if (j !== i) cartCells(c).forEach((p) => { occ[p] = true; }); });
      const car = cars[i]; let lo = 0, hi = 0;
      if (car.horiz) {
        while (car.c + lo - 1 >= 0 && !occ[car.r * CN + car.c + lo - 1]) lo--;
        while (car.c + car.len + hi < CN && !occ[car.r * CN + car.c + car.len + hi]) hi++;
      } else {
        while (car.r + lo - 1 >= 0 && !occ[(car.r + lo - 1) * CN + car.c]) lo--;
        while (car.r + car.len + hi < CN && !occ[(car.r + car.len + hi) * CN + car.c]) hi++;
      }
      return [lo, hi];
    };
    function bindDrag(el, i) {
      let st = null;
      el.addEventListener('pointerdown', (e) => {
        if (won) return;
        e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {}
        const p = K.local(e, yard);
        st = { x: p.x, y: p.y, rg: range(i), off: 0, t: 0, started: false, samples: [[performance.now(), 0]] };
      });
      el.addEventListener('pointermove', (e) => {
        if (!st) return;
        const p = K.local(e, yard), t = cars[i].horiz ? p.x - st.x : p.y - st.y;
        if (!st.started && Math.abs(t) < 4) return;
        if (!st.started) { st.started = true; el.classList.remove('anim'); el.style.zIndex = 2; }
        st.t = t; st.off = Math.min(Math.max(t, st.rg[0] * s), st.rg[1] * s);
        st.samples.push([performance.now(), t]); if (st.samples.length > 6) st.samples.shift();
        el.style.transform = (cars[i].horiz ? `translateX(${st.off}px)` : `translateY(${st.off}px)`) + ' scale(1.04)';
      });
      const end = () => {
        if (!st) return;
        const d = st; st = null; el.style.zIndex = '';
        if (!d.started) { place(i); return; }
        // 휙 밀면 빈 칸 끝까지 쭉, 천천히 끌면 놓은 칸에 (앱: predictedEndTranslation)
        const a = d.samples[0], b = d.samples[d.samples.length - 1], dt = Math.max(1, b[0] - a[0]);
        const v = (b[1] - a[1]) / dt * 1000, fling = d.t + v * 0.2;
        let step = Math.round(d.off / s);
        if (fling > s * 0.6 && d.off > s * 0.15) step = d.rg[1];
        else if (fling < -s * 0.6 && d.off < -s * 0.15) step = d.rg[0];
        if (step !== 0) {
          history.push(cars.map((c) => ({ ...c })));
          if (cars[i].horiz) cars[i].c += step; else cars[i].r += step;
          moves++; S.play('tap');
          // 끌던 자리에서 칸에 맞게 붙어요
          const rest = d.off - step * s;
          el.classList.remove('anim'); el.style.left = cars[i].c * s + 'px'; el.style.top = cars[i].r * s + 'px';
          el.style.transform = cars[i].horiz ? `translateX(${rest}px)` : `translateY(${rest}px)`;
          void el.offsetWidth;
        }
        place(i, true);
        sync();
        if (cars[0].c === CN - cars[0].len) finish();
      };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    }
    const starsFor = () => moves <= minMoves ? 3 : (moves <= minMoves + Math.max(2, Math.floor(minMoves / 3)) ? 2 : 1);
    const finish = () => {
      won = true;
      const el = carEls[0]; el.classList.remove('anim'); el.classList.add('exit');
      requestAnimationFrame(() => { el.style.left = (cars[0].c + 3) * s + 'px'; el.style.opacity = '0'; });
      const st = starsFor();
      if (st > stars.get(level)) stars.set(level, st);
      if (level === unlocked() && unlocked() < L - 1) U.set('cartUnlocked', unlocked() + 1);
      ctx.report('cart.stars', stars.total());
      S.play('good'); sync();
      ctx.after(450, () => {
        const last = level >= L - 1;
        res = ctx.result({
          title: '빠져나왔어요', detail: `${moves}번 밀었어요 · 최소 ${minMoves}번` + (last ? `\n모든 단계를 풀었어요 · 별 ${stars.total()}개` : ''),
          stars: st, primary: last ? '다시 하기' : '다음 단계', onPrimary: () => { res = null; if (last) load(level); else go(level + 1); },
          secondary: last ? null : '다시 하기', onSecondary: () => { res = null; load(level); },
        });
      });
    };
    const undo = () => { if (won) return; const last = history.pop(); if (!last) return; cars = last; moves = Math.max(0, moves - 1); cars.forEach((_, i) => place(i)); sync(); };
    const go = (l) => { if (l < 0 || l >= L || l > unlocked()) return; level = l; U.set('cartLevel', l); load(l); };
    const load = (l) => {
      if (res) { res.close(); res = null; }
      cars = cartParse(CART_LEVELS[l]); minMoves = cartMin(cars) || 0;
      history = []; moves = 0; won = false;
      drawYard(); sync();
    };
    const sync = () => {
      sb.set([K.stat('단계', `${level + 1} / ${L}`), K.stat('민 횟수', moves, P.red.b), K.stat('최소', minMoves, P.ink2)]);
      prevB.disabled = level <= 0; nextB.disabled = !(level < unlocked() && level < L - 1);
      K.clear(starBox).append(starRow(stars.get(level), 11, 'rgba(35,30,26,.2)'));
      strip.set({ current: level, unlocked: unlocked() });
      undoB.disabled = !history.length || won;
    };
    load(level);
  });

  /* ===================== 색깔 블록 탈출 ===================== */
  /** '#' 벽, 소문자 = 그 색 문, 대문자 = 젤리, 'o' = 돌. 두 번째 값 = 최소 횟수 */
  const JELLY_LEVELS = [
    [['######', '#R...r', '#....#', '#..G.#', '#....#', '###g##'], 2],
    [['######', '#....#', '#...R#', '#oG..#', '#....r', '###g##'], 5],
    [['########', '#o..oo.#', '#G.o..o#', 'r......#', '#......#', '#R..B..b', 'g.....R#', '########'], 7],
    [['#######', 'b.....#', '#o.BG.r', '#o..o.#', '#.....#', '#R....#', '##g####'], 8],
    [['#r######', '#...o.o#', '#.....o#', 'b.BRo..#', '#oYo...#', '#..oG..#', '#o...R.#', '##y#g###'], 9],
    [['###g###', '#.o..o#', '#....R#', '#...G.#', '#...B.#', '#.o.R.#', '###r#b#'], 10],
    [['###g####', '#.....R#', '#.o..oo#', '#....Go#', '#.....R#', '#o..o..#', '#...B..#', '##b###r#'], 12],
    [['#g###r#', '#Bo.o.b', '#..R..#', '#...o.#', '#.Ro..#', '#.G...#', '#######'], 12],
    [['##b##g##', '#...G.o#', '#.o.o..#', '#...o.o#', 'r....o.#', '#.....Y#', '#B.o..R#', '#y######'], 12],
    [['##rg##', '#R...#', '#o..o#', '#.R..#', '#G...#', '######'], 13],
  ];
  const jellyColor = (ch) => ({ R: P.red, G: P.green, B: P.blue, Y: P.yellow })[ch] || P.purple;
  const WALL = { b: '#8A5A34', e: '#5E3B1F', l: '#B98858' }, ROCK = { b: '#7D7268', e: '#51483F', l: '#B0A699' };
  function jellyBoard(rows) {
    const g = rows.map((r) => [...r]), H = g.length - 2, W = g[0].length - 2;
    const rocks = new Set(), doors = new Map(), blocks = [];
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) {
      const ch = g[r][c], k = r * g[0].length + c;
      if (r >= 1 && r <= g.length - 2 && c >= 1 && c <= g[0].length - 2) {
        if (ch === 'o') rocks.add(k); else if (ch >= 'A' && ch <= 'Z') blocks.push({ id: blocks.length, r, c, color: ch });
      } else if (ch >= 'a' && ch <= 'z') doors.set(k, ch.toUpperCase());
    }
    return { H, W, rocks, doors, start: blocks, key: (r, c) => r * (W + 2) + c, inside: (r, c) => r >= 1 && r <= H && c >= 1 && c <= W };
  }
  /** 젤리 하나를 밀었을 때 멈춘 자리. 꼼짝 못 하면 null, 같은 색 문으로 나가면 exits (자리는 문 칸) */
  function jellySlide(b, blocks, i, dr, dc) {
    const occ = new Set([...blocks.map((x) => b.key(x.r, x.c)), ...b.rocks]);
    let r = blocks[i].r, c = blocks[i].c, moved = false;
    while (true) {
      const nr = r + dr, nc = c + dc;
      if (b.inside(nr, nc)) { if (occ.has(b.key(nr, nc))) break; r = nr; c = nc; moved = true; }
      else { if (b.doors.get(b.key(nr, nc)) === blocks[i].color) return { r: nr, c: nc, exits: true }; break; }
    }
    return moved ? { r, c, exits: false } : null;
  }
  /** 말랑한 젤리: 장난감 블록 몸 + 까만 눈 둘(반짝 점) + 볼 */
  const jellyFace = (color, size) => {
    const d = size * 0.08;
    const el = h('div', { style: `position:absolute;inset:${size * 0.07}px` });
    el.append(K.toy(color, { r: size * 0.28, d, style: { position: 'absolute', inset: '0' } }));
    const eye = () => h('div', { style: `position:relative;width:${size * 0.11}px;height:${size * 0.15}px;border-radius:50%;background:#141212` }, h('i', { style: `position:absolute;left:${size * 0.015}px;top:${size * 0.02}px;width:${size * 0.04}px;height:${size * 0.04}px;border-radius:50%;background:#fff` }));
    const row = (dy, gap, ...kids) => h('div', { style: `position:absolute;left:0;right:0;top:0;bottom:${d}px;display:flex;align-items:center;justify-content:center;gap:${gap}px;transform:translateY(${dy}px)` }, ...kids);
    const cheek = () => h('i', { style: `width:${size * 0.1}px;height:${size * 0.05}px;border-radius:99px;background:${P.a(color.l, 0.8)}` });
    el.append(row(size * 0.02, size * 0.16, eye(), eye()), row(size * 0.13, size * 0.34, cheek(), cheek()));
    return el;
  };

  Dice.register('jelly', (ctx) => {
    const L = JELLY_LEVELS.length, stars = starStore('jellyStars', L);
    let level = Math.min(Math.max(U.int('jellyLevel'), 0), L - 1);
    let board = jellyBoard(JELLY_LEVELS[level][0]), blocks = [], history = [], moves = 0, busy = false, won = false, res = null, s = 40;
    const unlocked = () => U.int('jellyUnlocked');
    const minMoves = () => JELLY_LEVELS[level][1];
    const starBox = h('div');
    const prevB = navBtn('back', () => go(level - 1)), nextB = navBtn('right', () => go(level + 1));
    prevB.style.width = prevB.style.height = nextB.style.width = nextB.style.height = '32px';
    const sb = K.statBar([], h('div', { style: 'display:flex;align-items:center;gap:6px;flex:none' }, starBox, prevB, nextB)); sb.classList.add('gp-sb');
    const strip = K.levelStrip({ count: L, current: level, unlocked: unlocked(), stars: (i) => stars.get(i), onPick: (i) => go(i), tint: P.green });
    const field = h('div', { style: `position:relative;border-radius:18px;background:linear-gradient(${WALL.l}, ${WALL.b});box-shadow:0 4px 0 ${WALL.e}` });
    const boardEl = h('div', { class: 'board', style: 'border-radius:26px;padding:10px 10px 14px;display:grid;place-items:center' }, field);
    let lastW = 320, lastH = 320;
    const lay = (w = lastW, hh = lastH) => {
      lastW = w; lastH = hh;
      const cols = board.W + 2, rows = board.H + 2;
      s = Math.max(10, Math.min((w - 20) / cols, (hh - 24) / rows));
      field.style.width = s * cols + 'px'; field.style.height = s * rows + 'px';
      drawField();
    };
    const fit = K.fit(1, boardEl, (w, hh) => lay(w, hh));
    const undoB = K.btn('되돌리기', () => undo(), { light: true });
    ctx.root.append(sb, strip, fit, h('div', { class: 'row' }, undoB, K.btn('처음부터', () => load(level), { light: true })), K.hint('젤리를 밀면 부딪힐 때까지 미끄러져요 · 같은 색 문으로 내보내 주세요'));

    let els = new Map();
    const drawField = () => {
      K.clear(field); els = new Map();
      const cols = board.W + 2, rows = board.H + 2;
      field.append(h('div', { class: 'gp-abs', style: `left:${s - 2}px;top:${s - 2}px;width:${board.W * s + 4}px;height:${board.H * s + 4}px;border-radius:${s * 0.22}px;background:rgba(74,46,23,.55)` }));
      for (let i = 0; i < cols * rows; i++) {
        const r = Math.floor(i / cols), c = i % cols, k = board.key(r, c);
        const cell = h('div', { class: 'gp-abs', style: `left:${c * s}px;top:${r * s}px;width:${s}px;height:${s}px` });
        if (board.inside(r, c)) {
          cell.append(h('div', { class: 'gp-abs', style: `inset:1.5px;border-radius:${s * 0.16}px;background:${(r + c) % 2 === 0 ? P.paper : P.paper2}` }));
          if (board.rocks.has(k)) {
            const rk = K.toy(ROCK, { r: s * 0.24, d: s * 0.07, style: { position: 'absolute', inset: s * 0.1 + 'px' } });
            rk.append(h('i', { style: `position:absolute;left:calc(50% + ${s * 0.07}px);top:calc(50% + ${s * 0.01}px);width:${s * 0.1}px;height:${s * 0.1}px;border-radius:50%;background:${P.a(ROCK.e, 0.5)}` }));
            cell.append(rk);
          }
        } else if (board.doors.has(k)) {
          const col = jellyColor(board.doors.get(k)), hw = r === 0 || r === board.H + 1;
          cell.append(K.toy(col, { r: s * 0.14, d: s * 0.06, style: { position: 'absolute', inset: hw ? `${s * 0.16}px 2px` : `2px ${s * 0.16}px` } }));
          const dir = r === 0 ? 'up' : r === board.H + 1 ? 'down' : c === 0 ? 'left' : 'right';
          cell.append(h('div', { class: 'gp-abs', style: `inset:0;display:grid;place-items:center;color:#fff;filter:drop-shadow(0 1px 0 ${col.e})`, html: `<svg viewBox="0 0 24 24" style="width:${s * 0.34}px;height:${s * 0.34}px"><path d="${chevron(dir)}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>` }));
        }
        field.append(cell);
      }
      blocks.forEach((b) => addBlock(b));
    };
    const addBlock = (b) => {
      const el = h('div', { class: 'gp-jelly', style: { width: s + 'px', height: s + 'px', left: b.c * s + 'px', top: b.r * s + 'px' } }, jellyFace(jellyColor(b.color), s));
      let st = null;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} st = K.local(e, field); });
      el.addEventListener('pointerup', (e) => {
        if (!st) return; const p = K.local(e, field), dx = p.x - st.x, dy = p.y - st.y; st = null;
        if (Math.hypot(dx, dy) >= 10) swipe(b.id, dx, dy);
      });
      el.addEventListener('pointercancel', () => { st = null; });
      els.set(b.id, el); field.append(el);
    };
    const squash = (id, dr, dc) => {
      const el = els.get(id); if (!el) return;
      const horiz = dc !== 0;
      el.style.transformOrigin = `${50 + 50 * dc}% ${50 + 50 * dr}%`;
      el.style.transform = `scale(${horiz ? 0.8 : 1.16}, ${horiz ? 1.14 : 0.8})`;
      ctx.after(110, () => { el.style.transform = ''; });
    };
    const swipe = (id, dx, dy) => {
      const i = blocks.findIndex((b) => b.id === id);
      if (busy || won || i < 0) return;
      const d = Math.abs(dx) > Math.abs(dy) ? [0, dx > 0 ? 1 : -1] : [dy > 0 ? 1 : -1, 0];
      const r = jellySlide(board, blocks, i, d[0], d[1]);
      if (!r) { S.play('place'); squash(id, d[0], d[1]); return; }
      history.push(blocks.map((b) => ({ ...b })));
      moves++; S.play('tap'); busy = true;
      const dist = Math.abs(r.r - blocks[i].r) + Math.abs(r.c - blocks[i].c), dur = 0.1 + 0.03 * dist;
      blocks[i].r = r.r; blocks[i].c = r.c;
      const el = els.get(id);
      el.style.transition = `left ${dur}s cubic-bezier(.2,.9,.3,1), top ${dur}s cubic-bezier(.2,.9,.3,1), transform .12s cubic-bezier(.3,1.6,.5,1), opacity .26s`;
      el.style.left = r.c * s + 'px'; el.style.top = r.r * s + 'px';
      sync();
      ctx.after(dur * 1000, () => {
        if (r.exits) {
          el.classList.add('leave');
          ctx.after(260, () => { blocks = blocks.filter((b) => b.id !== id); el.remove(); els.delete(id); busy = false; if (!blocks.length) finish(); sync(); });
        } else { S.play('place'); squash(id, d[0], d[1]); ctx.after(100, () => { busy = false; sync(); }); }
      });
    };
    const starsFor = (m) => m <= minMoves() ? 3 : (m <= minMoves() + Math.max(2, Math.floor(minMoves() / 3)) ? 2 : 1);
    const finish = () => {
      won = true;
      const st = starsFor(moves);
      if (st > stars.get(level)) stars.set(level, st);
      if (level === unlocked() && unlocked() < L - 1) U.set('jellyUnlocked', unlocked() + 1);
      ctx.report('jelly.stars', stars.total());
      S.play('good');
      const last = level >= L - 1;
      res = ctx.result({
        title: '모두 나갔어요!', detail: `${moves}번 밀었어요 · 최소 ${minMoves()}번` + (last ? `\n모든 단계를 풀었어요 · 별 ${stars.total()}개` : ''),
        stars: st, win: true, primary: last ? '다시 하기' : '다음 단계', onPrimary: () => { res = null; if (last) load(level); else go(level + 1); },
        secondary: last ? null : '다시 하기', onSecondary: () => { res = null; load(level); },
      });
    };
    const undo = () => { if (busy || won) return; const last = history.pop(); if (!last) return; blocks = last; moves = Math.max(0, moves - 1); drawField(); sync(); };
    const go = (l) => { if (l < 0 || l >= L || l > unlocked()) return; level = l; U.set('jellyLevel', l); load(l); };
    const load = (l) => {
      if (res) { res.close(); res = null; }
      board = jellyBoard(JELLY_LEVELS[l][0]);
      blocks = board.start.map((b) => ({ ...b }));
      history = []; moves = 0; won = false; busy = false;
      lay(); sync();
    };
    const sync = () => {
      sb.set([K.stat('단계', `${level + 1} / ${L}`), K.stat('민 횟수', moves, moves > minMoves() ? P.orange.e : P.ink), K.stat('최소', minMoves(), P.green.e)]);
      K.clear(starBox).append(starRow(stars.get(level), 12));
      prevB.disabled = level === 0; nextB.disabled = level >= unlocked() || level >= L - 1;
      strip.set({ current: level, unlocked: unlocked() });
      undoB.disabled = !history.length || won || busy;
    };
    load(level);
  });

  /* ===================== 나사 풀기 ===================== */
  const SC = { cols: 5, rows: 7, boxCount: 2, trayCap: 5 };
  const PALETTE = [P.red, P.blue, P.yellow, P.green, P.purple, P.pink, P.teal];
  const PLATE_PAL = [P.orange, P.blue, P.green, P.pink, P.purple, P.teal];   // 비치는 색 아크릴 판
  /** 같은 단계는 늘 같은 판: ScrewRNG(SplitMix64) + 스위프트의 Int.random(Lemire) · Bool.random · shuffled 와 같은 셈 */
  class ScrewRNG {
    constructor(seed) { this.s = BigInt.asUintN(64, seed); }
    next() { this.s = (this.s + 0x9E3779B97F4A7C15n) & M64; let z = this.s; z = ((z ^ (z >> 30n)) * 0xBF58476D1CE4E5B9n) & M64; z = ((z ^ (z >> 27n)) * 0x94D049BB133111EBn) & M64; return z ^ (z >> 31n); }
    below(ub) {
      const B = BigInt(ub);
      let m = this.next() * B;
      if ((m & M64) < B) { const t = ((1n << 64n) - B) % B; while ((m & M64) < t) m = this.next() * B; }
      return Number(m >> 64n);
    }
    int(lo, hi) { return lo + this.below(hi - lo + 1); }   // lo...hi
    range(n) { return this.below(n); }                       // 0..<n
    bool() { return ((this.next() >> 17n) & 1n) === 0n; }
    shuffled(a) { a = a.slice(); let amount = a.length, cur = 0; while (amount > 1) { const r = this.range(amount); amount--; const j = cur + r; [a[cur], a[j]] = [a[j], a[cur]]; cur++; } return a; }
  }
  const covers = (p, x, y) => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1;
  function screwNew(plates, bolts, queue) {
    const g = { plates, bolts, queue, removed: bolts.map(() => false), plateLeft: plates.map((p) => bolts.filter((b) => b.plate === p.id).length), active: [], next: 0, tray: [], lost: false };
    refill(g); return g;
  }
  const sclone = (g) => ({ ...g, removed: g.removed.slice(), plateLeft: g.plateLeft.slice(), active: g.active.map((a) => ({ ...a })), tray: g.tray.slice() });
  const sleft = (g) => g.removed.filter((x) => !x).length;
  const swon = (g) => g.bolts.length > 0 && sleft(g) === 0;
  const sfree = (g, i) => { const b = g.bolts[i]; if (g.removed[i]) return false; const z = g.plates[b.plate].z; return !g.plates.some((p) => p.z > z && g.plateLeft[p.id] > 0 && covers(p, b.x, b.y)); };
  const fits = (g, c) => g.active.some((a) => a.color === c && a.n < 3);
  function refill(g) { while (g.active.length < SC.boxCount && g.next < g.queue.length) { g.active.push({ color: g.queue[g.next], n: 0 }); g.next++; } }
  /** 찬 상자는 치우고 다음 상자를 꺼내요. 받침에 같은 색이 있으면 새 상자로 옮겨요 */
  function settle(g) {
    while (true) {
      g.active = g.active.filter((a) => a.n !== 3); refill(g);
      let movedAny = false;
      for (const a of g.active) { let t; while (a.n < 3 && (t = g.tray.indexOf(a.color)) >= 0) { g.tray.splice(t, 1); a.n++; movedAny = true; } }
      if (!movedAny && !g.active.some((a) => a.n === 3)) break;
    }
  }
  /** 나사를 풀어요: 같은 색 상자 → 없으면 받침 → 받침이 넘치면 짐 */
  function take(g, i) {
    g.removed[i] = true; g.plateLeft[g.bolts[i].plate]--;
    const c = g.bolts[i].color, k = g.active.findIndex((a) => a.color === c && a.n < 3);
    if (k >= 0) g.active[k].n++; else if (g.tray.length < SC.trayCap) g.tray.push(c); else { g.lost = true; return; }
    settle(g);
    if (!swon(g) && g.tray.length >= SC.trayCap && !g.bolts.some((_, j) => sfree(g, j) && fits(g, g.bolts[j].color))) g.lost = true;
  }
  const skey = (g) => g.removed.map((x) => x ? 1 : 0).join('') + '|' + g.tray.slice().sort((a, b) => a - b).join(',') + '|' + g.active.map((a) => a.color + ':' + a.n).join(',') + '|' + g.next;
  function solvable(g0) {
    const seen = new Set(); let budget = 40000;
    const dfs = (st) => {
      if (swon(st)) return true;
      if (st.lost || budget <= 0) return false;
      budget--;
      const k = skey(st); if (seen.has(k)) return false; seen.add(k);
      const mv = st.bolts.map((_, i) => i).filter((i) => sfree(st, i));
      const order = [...mv.filter((m) => fits(st, st.bolts[m].color)), ...mv.filter((m) => !fits(st, st.bolts[m].color))];   // 상자로 바로 가는 나사부터
      for (const m of order) { const t = sclone(st); take(t, m); if (dfs(t)) return true; }
      return false;
    };
    return dfs(g0);
  }
  function build(level, rng) {
    const { cols, rows } = SC;
    const plateCount = Math.min(4 + level, 15), colorCount = Math.min(3 + Math.floor((level - 1) / 3), PALETTE.length);
    const plates = [], used = new Set(), spots = [];
    for (let z = 0; z < plateCount; z++) {
      for (let attempt = 0; attempt < 80; attempt++) {
        const shape = rng.range(4); let w = 1, hh = 1;
        if (shape === 0) { w = rng.int(3, 4); hh = rng.int(1, 2); }
        else if (shape === 1) { hh = rng.int(3, 4); w = rng.int(1, 2); }
        else if (shape === 2) { w = 2; hh = 2; }
        else { w = rng.int(2, 3); hh = w === 2 ? 3 : 2; }
        const x0 = rng.int(0, cols - w), y0 = rng.int(0, rows - hh), x1 = x0 + w - 1, y1 = y0 + hh - 1;
        let pts;
        if (w === 1 || hh === 1) { pts = [[x0, y0], [x1, y1]]; if (Math.max(w, hh) === 4 && rng.bool()) pts.push(w === 1 ? [x0, y0 + 2] : [x0 + 2, y0]); }
        else { pts = rng.shuffled([[x0, y0], [x1, y0], [x0, y1], [x1, y1]]); pts = pts.slice(0, rng.int(2, 4)); }
        if (!pts.every(([px, py]) => !used.has(py * cols + px))) continue;
        // 겹쳐 쌓기 — 위 판은 아래 판 나사를 꼭 덮어요 (처음 60번은 둘 이상)
        if (z > 0) {
          const covered = spots.filter(([sx, sy]) => sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1).length;
          if (covered < (attempt < 60 && spots.length >= 4 ? 2 : 1)) continue;
        }
        const id = plates.length;
        plates.push({ id, x0, y0, x1, y1, z, tint: rng.range(PLATE_PAL.length) });
        for (const [px, py] of pts) { used.add(py * cols + px); spots.push([px, py, id]); }
        break;
      }
    }
    // 나사 수를 3의 배수로 (판마다 하나는 남겨요)
    while (spots.length % 3 !== 0) {
      const counts = {}; spots.forEach((sp) => { counts[sp[2]] = (counts[sp[2]] || 0) + 1; });
      let k = -1; for (let i = spots.length - 1; i >= 0; i--) if ((counts[spots[i][2]] || 0) > 1) { k = i; break; }
      if (k < 0) { spots.pop(); break; }
      spots.splice(k, 1);
    }
    const groups = Math.floor(spots.length / 3);
    const queue = rng.shuffled(Array.from({ length: groups }, (_, i) => i % colorCount));
    const colors = rng.shuffled(queue.flatMap((c) => [c, c, c]));
    const usedPlates = new Set(spots.map((sp) => sp[2]));
    const remap = {};
    const newPlates = plates.filter((p) => usedPlates.has(p.id)).map((p, i) => { remap[p.id] = i; return { ...p, id: i }; });
    const bolts = spots.map((sp, i) => ({ id: i, x: sp[0], y: sp[1], plate: remap[sp[2]], color: colors.pop() }));
    return screwNew(newPlates, bolts, queue);
  }
  /** 판 만들기 + 풀 수 있는지 미리 풀어 보기 */
  function makeScrew(level) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const seed = (BigInt(level) * 7919n + BigInt(attempt) * 104729n + 17n) & M64;
      const g = build(level, new ScrewRNG(seed));
      const hidden = g.bolts.filter((_, i) => !sfree(g, i)).length;
      if (g.bolts.length >= 6 && (attempt >= 50 || hidden * 3 >= g.bolts.length) && solvable(g)) return g;
    }
    return build(1, new ScrewRNG(99n));
  }
  /** 나사 머리: 진한 둥근 머리 + 아래 두께 + 윗빛 + 십자 홈 */
  const screwHead = (c, size) => {
    const d = Math.max(1.5, size * 0.09), id = 'gpsh' + c.b.slice(1), sw = Math.max(1, size * 0.04), m = size / 2;
    return h('div', { style: `position:relative;width:${size}px;height:${size + d}px;filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.22))`, html:
      `<svg viewBox="0 0 ${size} ${size + d}" width="${size}" height="${size + d}" style="display:block;overflow:visible"><defs><radialGradient id="${id}" cx=".35" cy=".3" r=".55"><stop offset="0" stop-color="${c.l}"/><stop offset="1" stop-color="${c.b}"/></radialGradient></defs>` +
      `<circle cx="${m}" cy="${m + d}" r="${m}" fill="${c.e}"/><circle cx="${m}" cy="${m}" r="${m}" fill="url(#${id})"/>` +
      `<circle cx="${m}" cy="${m}" r="${m - sw / 2}" fill="none" stroke="${P.a(c.e, 0.7)}" stroke-width="${sw}"/>` +
      `<g transform="rotate(12 ${m} ${m})" fill="${c.e}"><rect x="${size * 0.25}" y="${size * 0.445}" width="${size * 0.5}" height="${size * 0.11}" rx="${size * 0.055}"/><rect x="${size * 0.445}" y="${size * 0.25}" width="${size * 0.11}" height="${size * 0.5}" rx="${size * 0.055}"/></g>` +
      `<ellipse cx="${size * 0.36}" cy="${size * 0.25}" rx="${size * 0.15}" ry="${size * 0.07}" fill="rgba(255,255,255,.55)"/></svg>` });
  };

  Dice.register('screw', (ctx) => {
    let level = Math.max(1, Number(U.get('screwLevel', 1)) || 1);
    let game = null, start = null, res = null, sp = 40;
    const best = () => U.int('screwBest');
    const sb = K.statBar([]);
    const boxRow = h('div', { style: 'display:flex;gap:10px' });
    const trayRow = h('div', { style: 'display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:14px;transition:background .28s' });
    const boxesEl = h('div', { class: 'board', style: 'border-radius:20px;padding:12px;display:flex;flex-direction:column;gap:10px;flex:none' }, boxRow, trayRow);
    const area = h('div', { style: 'position:absolute;inset:16px' });
    const boardEl = h('div', { class: 'board', style: 'flex:1 1 0;min-height:0;position:relative;border-radius:26px;background:#EADFCF;overflow:hidden' }, area);
    ctx.root.append(sb, boxesEl, boardEl,
      h('div', { class: 'row' }, K.btn('처음부터', () => restart(), { light: true }), K.btn('새 판', () => make(), { color: P.orange })),
      K.hint('위 판에 가리지 않은 나사만 풀려요 · 같은 색 상자로 쏙'));
    const ro = new ResizeObserver(() => { if (game) drawBoard(); }); ro.observe(area); ctx.onDestroy(() => ro.disconnect());

    let boltEls = [], plateEls = [];
    const drawBoard = () => {
      K.clear(area);
      const W = area.clientWidth, H = area.clientHeight; if (!W || !H) return;
      const ps = game.plates;
      const bx0 = ps.length ? Math.min(...ps.map((p) => p.x0)) : 0, bx1 = ps.length ? Math.max(...ps.map((p) => p.x1)) : SC.cols - 1;
      const by0 = ps.length ? Math.min(...ps.map((p) => p.y0)) : 0, by1 = ps.length ? Math.max(...ps.map((p) => p.y1)) : SC.rows - 1;
      const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
      // 판들이 모인 자리만 받침판 가득 크게, 가운데에
      sp = Math.max(1, Math.min(W / bw, H / bh, Math.min(W, H) / 3));
      const ox = (W - bw * sp) / 2 - bx0 * sp, oy = (H - bh * sp) / 2 - by0 * sp;
      const stage = h('div', { class: 'gp-abs', style: `left:${ox}px;top:${oy}px;width:${SC.cols * sp}px;height:${SC.rows * sp}px` });
      let dots = '';
      for (let y = by0; y <= Math.max(by0, by1); y++) for (let x = bx0; x <= Math.max(bx0, bx1); x++) dots += `<circle cx="${(x + 0.5) * sp}" cy="${(y + 0.5) * sp}" r="3" fill="rgba(139,106,72,.22)"/>`;
      stage.append(h('div', { class: 'gp-abs', style: 'inset:0', html: `<svg width="${SC.cols * sp}" height="${SC.rows * sp}" style="overflow:visible;display:block">${dots}</svg>` }));
      plateEls = []; boltEls = [];
      [...ps].sort((a, b) => a.z - b.z).forEach((p) => {
        const tint = PLATE_PAL[p.tint], w = (p.x1 - p.x0 + 1) * sp, hh = (p.y1 - p.y0 + 1) * sp, rr = sp * 0.36;
        const pe = h('div', { class: 'gp-plate', style: `left:0;top:0;width:100%;height:100%;transform-origin:${p.id % 2 === 0 ? '0 0' : '100% 0'}` });
        const shape = `left:${p.x0 * sp + sp * 0.06}px;top:${p.y0 * sp + sp * 0.06}px;width:${w - sp * 0.12}px;height:${hh - sp * 0.12}px;border-radius:${rr}px`;
        pe.append(h('div', { class: 'gp-abs', style: `${shape};transform:translateY(3px);background:${P.a(tint.e, 0.55)}` }));
        pe.append(h('div', { class: 'gp-abs', style: `${shape};background:linear-gradient(135deg, ${P.a(tint.l, 0.92)}, ${P.a(tint.b, 0.9)});box-shadow:inset 0 0 0 2px ${P.a(tint.e, 0.85)}, 0 3px 4px rgba(90,58,30,.22)` },
          h('div', { class: 'gp-abs', style: `inset:4px;border-radius:${Math.max(0, rr - 4)}px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.45)` })));
        game.bolts.filter((b) => b.plate === p.id).forEach((b) => {
          const x = (b.x + 0.5) * sp, y = (b.y + 0.5) * sp, hs = sp * 0.36;
          pe.append(h('div', { class: 'gp-abs', style: `left:${x - hs / 2}px;top:${y - hs / 2}px;width:${hs}px;height:${hs}px;border-radius:50%;background:${P.a(tint.e, 0.9)}` }, h('div', { class: 'gp-abs', style: `inset:${sp * 0.05}px;border-radius:50%;background:rgba(0,0,0,.35)` })));
          const size = sp * 0.56;
          const be = h('div', { class: 'gp-bolt', style: { left: x - size / 2 + 'px', top: y - size / 2 + 'px', '--lift': -sp * 0.9 + 'px' } }, screwHead(PALETTE[b.color], size));
          if (game.removed[b.id]) be.style.display = 'none';
          boltEls[b.id] = be; pe.append(be);
        });
        plateEls[p.id] = pe; stage.append(pe);
      });
      // 누르기는 칸 단위로 받아요 (맨 위 판에 있는 나사)
      const hit = h('div', { class: 'gp-abs', style: 'inset:0;cursor:pointer' });
      hit.addEventListener('click', (e) => { const q = K.local(e, hit); tap(Math.floor(q.x / sp), Math.floor(q.y / sp)); });
      stage.append(hit);
      area.append(stage);
      paintBoard(false);
    };
    const paintBoard = (anim = true) => {
      game.plates.forEach((p) => {
        const pe = plateEls[p.id]; if (!pe) return;
        const down = game.plateLeft[p.id] === 0;
        if (!anim) pe.style.transition = 'none';
        pe.style.transform = down ? `translateY(${area.clientHeight + sp * 2}px) rotate(${p.id % 2 === 0 ? 24 : -24}deg)` : '';
        pe.style.opacity = down ? '0' : '1';
        if (!anim) { void pe.offsetWidth; pe.style.transition = ''; }
      });
      game.bolts.forEach((b) => {
        const be = boltEls[b.id]; if (!be || game.removed[b.id]) return;
        const f = sfree(game, b.id);   // 위 판에 가린 나사는 흐리게
        be.style.filter = f ? '' : 'saturate(.35)'; be.style.opacity = f ? '1' : '.5';
      });
    };
    const head = (c, size, pop) => { const hd = screwHead(c, size); hd.style.position = 'absolute'; if (pop) hd.classList.add('gp-slot-in'); return hd; };
    const drawBoxes = (pop = null) => {
      K.clear(boxRow);
      for (let b = 0; b < SC.boxCount; b++) {
        const box = b < game.active.length ? game.active[b] : null;
        const cell = h('div', { style: 'flex:1;height:52px;position:relative' });
        if (box) cell.append(K.toy(PALETTE[box.color], { r: 14, d: 5, style: { position: 'absolute', inset: '0' } }));
        else cell.append(h('div', { class: 'gp-abs', style: 'inset:0 0 5px;border-radius:14px;border:1.5px dashed rgba(35,30,26,.15)' }));
        const slots = h('div', { class: 'gp-abs', style: 'inset:0 0 5px;display:flex;align-items:center;justify-content:center;gap:8px' });
        for (let k = 0; k < 3; k++) {
          const sl = h('div', { style: `position:relative;width:26px;height:26px;border-radius:50%;background:${box ? PALETTE[box.color].e : P.paper2};box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)` });
          if (box && k < box.n) {
            const hd = head(PALETTE[box.color], 25, pop === box.color && k === box.n - 1); hd.style.left = '0.5px'; hd.style.top = '0';
            hd.append(h('i', { style: 'position:absolute;left:0;top:0;width:25px;height:25px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.9)' }));
            sl.append(hd);
          }
          slots.append(sl);
        }
        cell.append(slots); boxRow.append(cell);
      }
      K.clear(trayRow);
      trayRow.append(h('span', { text: '받침', style: 'font-size:13.4px;color:var(--ink2);flex:none' }));
      for (let k = 0; k < SC.trayCap; k++) {
        const ring = h('div', { style: `position:relative;width:30px;height:30px;border-radius:50%;background:${P.paper2};box-shadow:inset 0 0 0 1px rgba(35,30,26,.12), 0 -1px 0 rgba(0,0,0,.08)` });
        if (k < game.tray.length) { const hd = head(PALETTE[game.tray[k]], 26, pop === 'tray' && k === game.tray.length - 1); hd.style.left = '2px'; hd.style.top = '1px'; ring.append(hd); }
        trayRow.append(h('div', { style: 'flex:1;display:grid;place-items:center' }, ring));
      }
      trayRow.style.background = game.tray.length >= SC.trayCap - 1 ? P.a(P.red.l, 0.35) : 'transparent';
    };
    const sync = (pop) => {
      sb.set([K.stat('단계', level), K.stat('남은 나사', sleft(game), P.red.e), K.stat('최고', best() > 0 ? best() + '단계' : '–', P.ink2)]);
      drawBoxes(pop);
      if (!res && swon(game)) {
        S.play('good');
        res = ctx.result({ title: '판을 다 치웠어요!', detail: `${level}단계를 깼어요`, win: true, primary: '다음 단계', onPrimary: () => { res = null; level++; U.set('screwLevel', level); make(); } });
      } else if (!res && game.lost) {
        res = ctx.result({ title: '받침이 꽉 찼어요', detail: '어느 나사부터 풀지 다시 생각해 봐요', win: false, primary: '다시 하기',
          onPrimary: () => { res = null; restart(); }, secondary: '새 판', onSecondary: () => { res = null; make(); } });
      }
    };
    const tap = (x, y) => {
      if (swon(game) || game.lost) return;
      const b = game.bolts.find((q) => q.x === x && q.y === y && !game.removed[q.id]); if (!b) return;
      const be = boltEls[b.id];
      if (!sfree(game, b.id)) { S.play('bad'); be.classList.remove('shake'); void be.offsetWidth; be.classList.add('shake'); return; }
      S.play('tap');
      const trayBefore = game.tray.length;
      take(game, b.id);
      be.classList.add('out'); ctx.after(460, () => { be.style.display = 'none'; });
      paintBoard(true);
      if (swon(game)) { if (level > best()) U.set('screwBest', level); ctx.report('screw.best', best()); }
      sync(game.tray.length > trayBefore ? 'tray' : b.color);
    };
    const restart = () => { if (res) { res.close(); res = null; } game = sclone(start); drawBoard(); sync(); };
    const make = () => {
      if (res) { res.close(); res = null; }
      const g = makeScrew(level); start = sclone(g); game = g;
      drawBoard(); sync();
    };
    make();
  });
  Dice._puzzle = { makeScrew, cartMin, cartParse, CART_LEVELS };   // 점검용
})();
