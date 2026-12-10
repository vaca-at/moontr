/* 📮 내 카드 (2026-12-07) — 아이폰 앱 ShareCard.swift · Art.swift 와 같은 그림이에요. 색이나 자리를 고칠 땐 둘 다 고쳐요.
   · MaumCards.can(kind)            카드로 만드는 검사인지 (힘든 마음이 드러나는 검사는 빼요)
   · MaumCards.info(r, T)           결과 하나 → 카드 글
   · MaumCards.summary(list, T)     결과 여러 개(2~6) → 종합 카드 글
   · MaumCards.draw(canvas, 글, 모양, 배율)   모양: scene(마음 풍경) · poster(종이 포스터) · block(3D 길) + cards2.js 의 figure · snack · student · tarot
   카드에는 캐릭터 · 결과만 넣어요. 닉네임은 넣지 않아요 (2026-12-07 문쌤). 일기 · 기록 · 점수는 넣지 않아요. */
(function (root) {
  'use strict';
  const W = 318, H = 566, SITE = 'moontr.site/maum', URL_ = 'https://moontr.site/maum/';
  const STYLES = [['scene', '마음 풍경'], ['poster', '종이 포스터'], ['block', '3D 길'], ...(root.MaumToy ? root.MaumToy.STYLES : [])];
  const HIDE = ['stress', 'energy', 'parentconf', 'parentteen', 'careerblock'];
  // 색 8벌: 하늘 3 · 해 · 해무리 · 언덕 3 · 길 · 글자 | 포스터(바탕 · 언덕 · 길 · 잎 1 · 잎 2 · 글자) | 3D(바탕 · 글자) | 나무 색 · 소품
  const TH = [
    { sky: ['#BFD6E6', '#D8DFE4', '#F6D7C3'], sun: '#EE7B52', halo: '#F29A73', hill: ['#9DB9B0', '#6A9D88', '#3F806B'], road: '#F1D9BE', ink: '#1E3550', po: ['#E8492F', '#2446B8', '#F7F2E8', '#F4A9B6', '#14714F', '#FFFFFF'], bl: ['#9CC5C4', '#1E3550'], tree: '#2F6B58' },
    { sky: ['#CFE3D6', '#E2ECD9', '#F8E6D6'], sun: '#F0886A', halo: '#F5AB92', hill: ['#8FBFA0', '#4F9474', '#2B6A52'], road: '#F3E0C8', ink: '#1C3F33', po: ['#14714F', '#F4A9B6', '#F7F2E8', '#E8492F', '#9CCBE8', '#FFFFFF'], bl: ['#F3C9BC', '#1C3F33'], tree: '#24604A' },
    { sky: ['#C5BCE4', '#E0CCE2', '#F9D2C6'], sun: '#E8697A', halo: '#F192A0', hill: ['#A99BC8', '#7A72AE', '#565292'], road: '#F6DCCB', ink: '#322C5E', po: ['#BFA8E6', '#E8492F', '#F7F2E8', '#2446B8', '#14714F', '#1B1A22'], bl: ['#F0C3B1', '#322C5E'], tree: '#5A568F', prop: 'houses' },
    { sky: ['#A9CCD4', '#CFE2E0', '#F9DFCB'], sun: '#EE7B52', halo: '#F5A484', hill: ['#8FB9C6', '#5C93A8', '#2F6C86'], road: '#F4E1C9', ink: '#163F52', po: ['#2446B8', '#9CCBE8', '#F7F2E8', '#E8492F', '#F4A9B6', '#FFFFFF'], bl: ['#BFD6E6', '#163F52'], tree: '#2F6C86', prop: 'light' },
    { sky: ['#2D3E66', '#47558A', '#8C7FB0'], sun: '#F7F1E3', halo: '#B9B3D2', hill: ['#5A659A', '#3F4C80', '#263560'], road: '#C9C3DE', ink: '#FFFFFF', po: ['#1F2A55', '#BFA8E6', '#F7F2E8', '#F4A9B6', '#9CCBE8', '#FFFFFF'], bl: ['#47558A', '#FFFFFF'], tree: '#263560', night: 1 },
    { sky: ['#F1D3C0', '#F6E0CF', '#FBEDE0'], sun: '#D4543B', halo: '#E58570', hill: ['#DDAE95', '#BE7B62', '#944D40'], road: '#F7E6D2', ink: '#4A211B', po: ['#F4A9B6', '#14714F', '#F7F2E8', '#E8492F', '#2446B8', '#1B1A22'], bl: ['#F6E0CF', '#4A211B'], tree: '#B4423F' },
    { sky: ['#F6CBD3', '#F9DEDD', '#FDEFE4'], sun: '#E8697A', halo: '#F29BA6', hill: ['#B9CFA8', '#8DB48A', '#5A9070'], road: '#FBEBD8', ink: '#5A2438', po: ['#9CCBE8', '#E8492F', '#F7F2E8', '#14714F', '#F4A9B6', '#1B1A22'], bl: ['#F6CBD3', '#5A2438'], tree: '#E58FA0' },
    { sky: ['#BFD3E4', '#DAE5EE', '#F3ECE8'], sun: '#E88A74', halo: '#F0AFA0', hill: ['#A9BFD0', '#CFDCE6', '#F4F8FA'], road: '#C9D8E3', ink: '#21394F', po: ['#14714F', '#F7F2E8', '#E8492F', '#9CCBE8', '#F4A9B6', '#FFFFFF'], bl: ['#BFD3E4', '#21394F'], tree: '#2F6B58', prop: 'snow' },
  ];
  const CORE = { type16: 0, temper: 1, character: 2, nine: 3, mind: 4, disc: 5, all: 6 };

  const can = k => k in CORE ? k !== 'all' : k.startsWith('balance-') ? true : k.startsWith('simple-') && !HIDE.includes(k.slice(7)) && simpleIds().includes(k.slice(7));
  const simpleIds = () => ((root.MaumTests && root.MaumTests.data.simple) || []).map(s => s.id);
  const balIds = () => ((root.MaumTests && root.MaumTests.data.balance) || []).map(s => s.id);
  function theme(k) {
    if (k in CORE) return CORE[k];
    const i = [...balIds().map(x => 'balance-' + x), ...simpleIds().map(x => 'simple-' + x)].indexOf(k);
    return [7, 2, 6, 3, 1, 5, 4, 0][Math.max(0, i) % 8];
  }
  const first = s => { const m = /^[\s\S]*?[.!?](?=\s|$)/.exec(s || ''); return m ? m[0] : (s || ''); };
  function info(r, T) {
    let h; try { h = T.result(r.kind, r.scores, r.code, { set: r.set, at: r.at * 1000 }).hero; } catch { return null; }
    if (!h || !h.big) return null;
    let name = h.big, code = '';
    if (r.kind === 'type16') code = r.code;
    if (r.kind === 'nine') { const m = /^(\dw\d)\s+(.+)$/.exec(name); if (m) { code = m[1]; name = m[2]; } }
    if (r.kind === 'temper' || r.kind === 'character') name = name.replace(/ 가장 커요$/, ' 큰 사람');
    if (r.kind === 'mind') name = '마음에 ' + name;
    const c = { id: r.kind, test: T.title(r.kind), code, name, line: first(h.text), theme: theme(r.kind), chips: [] };
    // 기질(4가지) · 성격(3가지)은 모든 점수를 막대로 한 장에 보여 줘요 (2026-12-10 문쌤). 가장 큰 것은 진하게
    if ((r.kind === 'temper' || r.kind === 'character') && (r.scores || []).length) {
      const N = (T.data && T.data.temperNames) || [], base = r.kind === 'temper' ? 0 : 4, s = r.scores.slice(0, r.kind === 'temper' ? 4 : 3);
      const top = s.reduce((b, v, i) => v > s[b] ? i : b, 0);
      c.bars = s.map((v, i) => ({ n: N[base + i] || '', v: Math.max(0, Math.min(100, Math.round(+v || 0))), top: i === top }));
    }
    return c;
  }
  const short = (r, T) => r.kind === 'type16' ? r.code : r.kind === 'nine' ? T.line(r.kind, r.scores, r.code).split(' ')[0] : T.line(r.kind, r.scores, r.code).replace(/ 높음$/, '');
  function summary(list, T) {
    if (list.length < 2) return null;
    const f = k => list.find(r => r.kind === k), hd = info(f('type16') || f('nine') || f('disc') || list[0], T);
    return hd && { id: 'all', test: '나는 이런 사람', code: '', name: hd.name, line: '', theme: 6, chips: list.slice(0, 6).map(r => [T.title(r.kind), short(r, T)]) };
  }

  /* ── 그리기 ── */
  const cache = {};
  const img = u => cache[u] || (cache[u] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete cache[u]; no(new Error('그림을 불러오지 못했어요')); }; i.src = u; }));
  const fill = (g, d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };
  const line = (g, d, c, w, dash) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(new Path2D(d)); g.setLineDash([]); };
  const oval = (g, x, y, rx, ry, c, rot) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 7); g.fill(); };
  const at = (g, x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const tree = (g, x, y, s, c) => at(g, x, y, s, () => { box(g, -3, -16, 6, 18, '#7A5140'); oval(g, 0, -40, 18, 27, c); g.globalAlpha = .22; fill(g, 'M0 -67Q18 -66 18 -40Q18 -14 0 -13Q12 -37 0 -67Z', '#000'); g.globalAlpha = 1; });
  const flower = (g, x, y, c, stem) => at(g, x, y, 1.1, () => { line(g, 'M0 0V-16', stem, 2.4); for (let i = 0; i < 5; i++) { g.save(); g.translate(0, -20); g.rotate(i * Math.PI * .4); oval(g, 0, -5.5, 3.6, 5, c); g.restore(); } oval(g, 0, -20, 3, 3, '#FFF3DA'); });
  function leaf(g, x, y, h, rot, c, n) {
    g.save(); g.translate(x, y); g.rotate(rot * Math.PI / 180);
    fill(g, `M${-h * .045} 0Q${-h * .02} ${-h * .5} 0 ${-h}Q${h * .05} ${-h * .5} ${h * .045} 0Z`, c); oval(g, 0, -h * .98, h * .085, h * .16, c);
    for (let i = 0; i < n; i++) { const t = -h * (i + .6) / (n + .3), r = h * .19 * (1 - .12 * i); for (const s of [1, -1]) oval(g, s * r * 1.15, t - r * .35, r * 1.35, r * .56, c, -s * 34 * Math.PI / 180); }
    g.restore();
  }
  function scene(g, t, sum) {
    const K = 694; g.save(); g.scale(W / 390, W / 390); g.translate(0, sum ? -70 : 20);
    box(g, 0, -90, 390, 900, t.sky[0]); box(g, 0, K * .22, 390, 800, t.sky[1]); box(g, 0, K * .36, 390, 800, t.sky[2]);
    if (t.night) for (let i = 0; i < 16; i++) oval(g, (i * 97 + 20) % 390, K * .2 + (i * 61 + 12) % 97, i % 4 ? 1.5 : 2.4, i % 4 ? 1.5 : 2.4, '#F7F1E3');
    oval(g, 292, K * .345, 66, 66, t.halo); oval(g, 292, K * .345, 46, 46, t.sun);
    at(g, 206, K * .415, .9, () => fill(g, 'M0 0Q-2 -22 22 -24Q34 -52 66 -40Q88 -56 108 -34Q140 -40 142 -18Q168 -18 168 0Z', '#FFFDF8'));
    fill(g, `M0 ${K * .47}Q70 ${K * .36} 150 ${K * .44}T390 ${K * .41}V900H0Z`, t.hill[0]); fill(g, `M0 ${K * .54}Q110 ${K * .43} 220 ${K * .52}T390 ${K * .48}V900H0Z`, t.hill[1]);
    if (t.prop === 'houses') for (const [x, y, c] of [[22, K * .545, '#F6B7A2'], [54, K * .53, '#FFFDF8'], [330, K * .515, '#F2909A']]) { box(g, x, y - 24, 28, 26, c); fill(g, `M${x - 4} ${y - 23}l18 -16l18 16Z`, '#322C5E'); box(g, x + 10, y - 12, 8, 14, '#766F98'); }
    else if (t.prop === 'light') at(g, 346, K * .525, 1, () => { fill(g, 'M-13 0L-8 -76H8L13 0Z', '#FFFDF8'); fill(g, 'M-11 -26H11L12 -12H-12ZM-9 -58H9L10 -44H-10Z', '#D4543B'); box(g, -9, -90, 18, 14, '#163F52'); fill(g, 'M-12 -90H12L0 -102Z', '#D4543B'); fill(g, 'M-9 -86L-52 -100V-66Z', '#FFF3DA'); });
    else { tree(g, 40, K * .565, .9, t.tree); tree(g, 66, K * .572, .7, t.tree); tree(g, 352, K * .545, 1, t.tree); }
    fill(g, `M0 ${K * .616}Q130 ${K * .521} 390 ${K * .576}V900H0Z`, t.hill[2]);
    fill(g, `M214 ${K * .545}Q120 ${K * .62} 206 ${K * .69}T60 ${K}V900H372V${K}Q330 ${K * .81} 268 ${K * .7}T232 ${K * .543}Z`, t.road);
    [[30, .70], [336, .665], [64, .745], [362, .72], [22, .79], [340, .79], [90, .69], [376, .65]].forEach(([x, y], i) => flower(g, x, K * y, ['#F6B7B2', '#FFFDF8', '#EE7B52'][i % 3], t.prop === 'snow' ? '#6B8A7C' : '#24443A'));
    if (t.prop === 'snow') for (let i = 0; i < 26; i++) oval(g, (i * 83) % 390, (i * 59) % 347, i % 3 ? 2.6 : 4, i % 3 ? 2.6 : 4, '#FFFDF8');
    g.restore();
  }
  function poster(g, t, sum) {
    box(g, 0, 0, W, H, t.po[0]); g.save(); g.translate(0, sum ? -56 : 16);
    fill(g, 'M-10 270Q50 196 130 226Q200 160 270 214Q320 206 330 240V660H-10Z', t.po[1]);
    fill(g, 'M110 590Q70 470 160 420T180 318Q190 280 236 262L262 280Q236 320 250 372T262 470T300 590V660H110Z', t.po[2]);
    line(g, 'M196 566Q170 480 214 430T224 330', t.po[0], 5, [14, 12]); leaf(g, 34, 474, 170, -10, t.po[3], 5); leaf(g, 296, 440, 130, 14, t.po[4], 4); g.restore();
  }
  const SANS = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  /* 글: 폭에 맞춰 줄을 나누고, 넘치면 글씨를 줄여요. 다음 줄 자리를 돌려줘요 */
  function wrap(g, s, w) { const out = []; let cur = ''; for (const word of s.split(' ')) { const n = cur ? cur + ' ' + word : word; if (cur && g.measureText(n).width > w) { out.push(cur); cur = word; } else cur = n; } if (cur) out.push(cur); return out; }
  function text(g, s, x, y, w, size, weight, color, o) {
    o = o || {}; const fam = o.unz ? 'UNZ' : SANS, max = o.max || 1; let z = size, L;
    for (; ; z -= 1) { g.font = `${weight} ${z}px ${fam}`; L = wrap(g, s, w); if ((L.length <= max && L.every(l => g.measureText(l).width <= w)) || z <= size * .5) break; }
    g.fillStyle = color; g.textBaseline = 'top'; g.textAlign = o.right ? 'right' : 'left';
    const lh = z * (o.lh || 1.35); L.slice(0, max).forEach((l, i) => g.fillText(l, x, y + i * lh)); return y + Math.min(L.length, max) * lh;
  }
  /* 점수 막대 판: 이름 · 막대 · 숫자, 가장 큰 것은 진하게. 판의 높이를 돌려줘요 (cards2.js 도 같이 써요) */
  const barsH = c => c.bars ? c.bars.length * 23 + 14 : 0;
  function bars(g, c, x, y, w, o) {
    o = o || {}; const h = barsH(c), acc = o.acc || '#C8553D', ink = o.ink || '#1B1A22';
    g.save(); g.globalAlpha = o.alpha == null ? .94 : o.alpha; g.fillStyle = o.bg || '#FFFDF8'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, o.r == null ? 10 : o.r); else g.rect(x, y, w, h); g.fill(); g.restore();
    const lw = o.lw || 74, nx = x + w - 10, tx = x + 10 + lw, tw = nx - 26 - tx;
    c.bars.forEach((b, i) => {
      const cy = y + 7 + i * 23 + 11.5;
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = b.top ? ink : '#4A4F57'; g.font = `${b.top ? 800 : 600} 12px ${SANS}`;
      let n = b.n; while (n.length > 1 && g.measureText(n).width > lw - 4) n = n.slice(0, -1); g.fillText(n, x + 10, cy);
      g.fillStyle = o.track || '#E6E1D8'; g.beginPath(); if (g.roundRect) g.roundRect(tx, cy - 4, tw, 8, 4); else g.rect(tx, cy - 4, tw, 8); g.fill();
      const bw = Math.max(6, tw * b.v / 100); g.fillStyle = b.top ? acc : '#9AA1AB'; g.beginPath(); if (g.roundRect) g.roundRect(tx, cy - 4, bw, 8, 4); else g.rect(tx, cy - 4, bw, 8); g.fill();
      g.textAlign = 'right'; g.fillStyle = b.top ? acc : '#4A4F57'; g.font = `${b.top ? 800 : 600} 13px ${SANS}`; g.fillText(String(b.v), nx, cy);
    });
    g.textBaseline = 'top'; g.textAlign = 'left';
    return h;
  }
  async function draw(cv, c, style, k) {
    k = k || 4; const t = TH[c.theme], sum = c.chips.length > 0;
    const [me, qr] = await Promise.all([img(style === 'block' ? `/maum/card/b${c.theme}.webp` : '/maum/card/me.webp'), img('/maum/card/qr.png'), document.fonts ? document.fonts.load('40px UNZ', c.name) : 0]);
    cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'round';
    const who = '나는', own = '나의 ';
    const toy = root.MaumToy && root.MaumToy.has(style);
    if (toy) root.MaumToy.draw(g, me, c, style);
    else if (style === 'poster') {
      poster(g, t, sum); const w = sum ? 146 : 178; g.drawImage(me, sum ? 86 : 78, sum ? 166 : 250, w, w * 4 / 3); const I = t.po[5];
      if (c.code) { if ('letterSpacing' in g) g.letterSpacing = '-5px'; text(g, c.code, 18, 10, 282, 98, 900, I, { lh: .95 }); if ('letterSpacing' in g) g.letterSpacing = '0px'; const y = text(g, c.name, 20, 106, 278, 40, 400, I, { unz: 1, lh: 1.15 }); text(g, own + c.test, 21, y + 2, 278, 13.5, 600, I); }
      else { text(g, own + (sum ? '종합 마음 카드' : c.test), 20, 20, 278, 14, 700, I); const y = text(g, c.name, 20, 44, 278, sum ? 46 : c.bars ? 40 : 50, 400, I, { unz: 1, max: sum ? 1 : 2, lh: 1.08 }); if (c.bars) bars(g, c, 16, y + 8, 286, { r: 2, acc: '#E8492F' }); else if (c.line) text(g, c.line, 20, y + 6, 278, 14, 600, I, { max: 3, lh: 1.4 }); }
    } else {
      const I = style === 'block' ? t.bl[1] : t.ink;
      if (style === 'block') { box(g, 0, 0, W, H, t.bl[0]); const s = sum || c.bars ? 300 : 340; g.drawImage(me, sum || c.bars ? 9 : -11, sum ? 82 : c.bars ? 196 : 142, s, s); }
      else { scene(g, t, sum); const w = sum ? 138 : 156; g.drawImage(me, sum ? 88 : 78, sum ? 178 : 268, w, w * 4 / 3); }
      text(g, who, 20, 22, 160, 14, 700, I); text(g, c.code || c.test, 298, c.code ? 17 : 23, 130, c.code ? 22 : 12.5, 700, I, { right: 1 });
      const y = text(g, c.name, 20, 44, 278, c.bars ? 32 : 36, 400, I, { unz: 1, max: 2, lh: 1.1 }); if (c.bars) bars(g, c, 16, y + 6, 286); else if (c.line) text(g, c.line, 20, y + 3, 278, 13, 500, I, { max: 3, lh: 1.4 });
    }
    if (sum && !toy) { const rows = Math.ceil(c.chips.length / 2), y0 = 472 - rows * 44 + 6; c.chips.forEach(([a, b], i) => { const x = 14 + (i % 2) * 148, y = y0 + (i >> 1) * 44; g.fillStyle = '#FFFDF8'; g.beginPath(); if (g.roundRect) g.roundRect(x, y, 142, 38, style === 'poster' ? 2 : 9); else g.rect(x, y, 142, 38); g.fill(); text(g, a, x + 10, y + 5, 122, 10, 500, '#4A4F57'); text(g, b, x + 10, y + 18, 122, 14, 700, '#1B1A22'); }); }
    box(g, 0, H - 84, W, 84, style === 'poster' ? '#F7F2E8' : '#FFFDF8');
    text(g, '너는 어떤 사람이야?', 20, H - 71, 210, 16, 800, '#1B1A22'); text(g, '너도 테스트해 봐', 20, H - 48, 210, 12.5, 400, '#4A4F57'); text(g, '마음한편 ' + SITE, 20, H - 30, 210, 12.5, 700, '#B4432C');
    g.imageSmoothingEnabled = false; g.drawImage(qr, W - 74, H - 73, 62, 62); g.imageSmoothingEnabled = true;
    return cv;
  }
  root.MaumCards = { can, info, short, summary, draw, bars, barsH, theme, STYLES, TH, URL: URL_, W, H };
})(window);
