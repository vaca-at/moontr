/* 📮 내 카드 새 모양 네 가지 (2026-12-08 문쌤이 시안 10개에서 고름: 3 피규어 상자 · 8 과자 봉지 · 9 학생증 · 10 타로 카드)
   아이폰 앱 ToyCards.swift 와 같은 그림이에요. 색 · 자리 · 글을 고칠 땐 둘 다 고쳐요.
   카드 크기 318 × 566, 아래 84 는 cards.js 가 그리는 흰 띠예요. 글자의 y 는 글자 밑줄 자리예요. */
(function (root) {
  'use strict';
  const W = 318, SANS = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  // 검사마다 다른 색 8벌 (차례는 cards.js 의 TH 와 같아요)
  const FIG = [['#F3C5B0', '#1F5FA8', '#E9502F', '#FFFFFF'], ['#CFE3D6', '#14714F', '#F3A8B4', '#3A1622'], ['#DCD2EE', '#5B4A9C', '#F08A6C', '#2A1B3A'], ['#F7D9C8', '#2F6C86', '#163F52', '#FFFFFF'],
    ['#8C93C4', '#1F2A55', '#BFA8E6', '#1F2A55'], ['#F8DFD0', '#B4423F', '#F4A9B6', '#4A211B'], ['#FBDDE0', '#C4476A', '#9CCBE8', '#1C3550'], ['#D5E5EE', '#2C6E9B', '#FFFDF7', '#1E3F55']];   // 벽 · 상자 · 위쪽 · 위쪽 글자
  const BAG = [['#BFE0D2', '#16705A', '#F2613F'], ['#F6D7C3', '#2B6A52', '#EFA9B4'], ['#CFE0C8', '#6A4FA3', '#F0A07E'], ['#F9DFCB', '#1F5F8A', '#F2B4A0'],
    ['#C9C3DE', '#263560', '#8C7FB0'], ['#DDE6D0', '#A83A34', '#F6B7A2'], ['#BFE0EA', '#C4476A', '#F9C9CF'], ['#F3D9D4', '#2C6E9B', '#CFE3EE']];   // 벽 · 봉지 · 아래 물결
  const SID = [['#C7D2E4', '#D4DDEB', '#2E5AA0', '#E2573B'], ['#CFE3D0', '#DCEBDB', '#2B6A52', '#E58A74'], ['#D9D0EC', '#E5DEF3', '#5B4A9C', '#E8697A'], ['#F3D5C5', '#F8E2D6', '#1F5F7A', '#D4543B'],
    ['#B9BEDB', '#C8CCE5', '#263560', '#8C7FB0'], ['#F3CFC0', '#F8DDD2', '#A83A34', '#2F6B58'], ['#F8D0D8', '#FBDFE4', '#C4476A', '#4B8FB5'], ['#CFE0EA', '#DDEAF1', '#2C6E9B', '#E88A74']];   // 벽 · 빗금 · 위 띠 · 목줄
  const TAR = [['#37274F', '#544079', '#E8694A', '#EFA98F', '#F7C6B4', '#7C6AA6', '#2E6B62'], ['#1D4438', '#2F6B55', '#F0886A', '#F5B7A0', '#FBDDC9', '#6FA58A', '#24543F'], ['#4A2140', '#7A3A63', '#F0A07E', '#F6C4AE', '#FBE0D2', '#A8688F', '#3E4F7E'], ['#173A50', '#28607C', '#EE7B52', '#F5B79C', '#FBE0CC', '#6FA3B8', '#1F5560'],
    ['#1B2347', '#34407A', '#BFA8E6', '#DCCFF2', '#F7F1E3', '#6A74AE', '#3B4A85'], ['#5A1F22', '#8E3A36', '#F3A98C', '#F8CDB8', '#FDE9DA', '#C47A62', '#3F6B55'], ['#6A2142', '#A04468', '#F5A3B0', '#FACBD1', '#FFF0E6', '#D987A0', '#3F7A68'], ['#1E3F55', '#3A6F8E', '#E88A74', '#F3BFB0', '#FBEFE8', '#9DBFD2', '#6E97AE']];   // 테두리 · 하늘 · 햇살 1 · 2 · 해 · 언덕 1 · 2
  const LETTER = { E: '밖에서 충전', I: '혼자서 충전', S: '보이는 것부터', N: '가능성부터', T: '이치를 따져서', F: '마음을 살펴서', J: '미리 정해 두고', P: '그때그때 맞춰서' };
  const PART = { list: '할 일 목록', mega: '확성기', sign: '길 표지판', cup: '따뜻한 차', star: '반짝 별', bag: '여행 가방', heart: '마음 하나', sprout: '새싹 화분' };
  const SETS = [['heart', 'star', 'sprout'], ['sprout', 'cup', 'heart'], ['list', 'sprout', 'star'], ['sign', 'heart', 'cup'], ['star', 'cup', 'heart'], ['mega', 'sign', 'star'], ['heart', 'star', 'sprout'], ['bag', 'star', 'cup']];

  /* ── 붓 (앱 ToyPen 과 같은 이름) ── */
  function pen(g, me) {
    const q = { g };
    const al = (o, f) => { const was = g.globalAlpha; g.globalAlpha = was * (o == null ? 1 : o); f(); g.globalAlpha = was; };
    q.P = (d, c, o) => al(o, () => { g.fillStyle = c; g.fill(new Path2D(d)); });
    q.L = (d, c, w, o, dash) => al(o, () => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.setLineDash(dash || []); g.stroke(new Path2D(d)); g.setLineDash([]); });
    const rr = (x, y, w, h, r) => { g.beginPath(); if (r && g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
    q.R = (x, y, w, h, c, r, o) => al(o, () => { rr(x, y, w, h, r); g.fillStyle = c; g.fill(); });
    q.RS = (x, y, w, h, c, lw, r) => { rr(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
    q.E = (x, y, rx, ry, c, o) => al(o, () => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); });
    q.C = (x, y, r, c, o) => q.E(x, y, r, r, c, o);
    q.G = (x, y, rot, s, f) => { g.save(); g.translate(x, y); g.rotate(rot * Math.PI / 180); g.scale(s, s); f(); g.restore(); };
    q.clip = (d, f) => { g.save(); g.clip(new Path2D(d)); f(); g.restore(); };
    q.me = (x, y, w) => g.drawImage(me, x, y, w, w * 4 / 3);
    const font = (z, f) => { g.font = f === 'u' ? `400 ${z}px UNZ` : `${f === 'k' ? 900 : f === 'b' ? 800 : f === 'm' ? 700 : 500} ${z}px ${SANS}`; };
    /* 폭 w · 줄 수 max 에 맞을 때까지 글씨를 줄여요 → { L: 줄들, z: 글씨 크기 } */
    q.fit = (s, z, f, w, max) => {
      for (let k = z; ; k -= 1) {
        font(k, f); const L = []; let cur = '';
        for (const word of s.split(' ')) { const n = cur ? cur + ' ' + word : word; if (cur && g.measureText(n).width > w) { L.push(cur); cur = word; } else cur = n; }
        if (cur) L.push(cur);
        if ((L.length <= max && L.every(l => g.measureText(l).width <= w)) || k <= z * .4) return { L: L.slice(0, max), z: k };
      }
    };
    q.T = (s, x, y, z, c, f, a) => { font(z, f); g.fillStyle = c; g.textBaseline = 'alphabetic'; g.textAlign = a === 'm' ? 'center' : a === 'r' ? 'right' : 'left'; g.fillText(s, x, y); };
    q.TW = (s, x, y, z, c, f, a, w) => { const t = q.fit(s, z, f, w, 1); q.T(t.L[0] || '', x, y, t.z, c, f, a); };
    return q;
  }

  /* 부품 그림 (가운데 0,0) */
  function part(q, k, x, y) {
    q.G(x, y, 0, 1, () => {
      if (k === 'list') { q.R(-19, -28, 38, 50, '#FFFDF7', 4); q.R(-9, -33, 18, 9, '#E9502F', 3); q.L('M-12 -13l3 3l5 -6M-12 -1l3 3l5 -6M-12 11l3 3l5 -6', '#1F5FA8', 2.6); q.L('M1 -13h11M1 -1h11M1 11h11', '#8A9AA8', 2.6); }
      if (k === 'mega') { q.P('M-24 -8L14 -24V20L-24 6Z', '#E9502F'); q.R(12, -27, 7, 50, '#FFFDF7', 3); q.P('M-14 8L-8 24H2L-3 11Z', '#1B2C40'); }
      if (k === 'sign') { q.R(-3, -10, 6, 34, '#7A5140'); q.P('M-25 -28H14L26 -17L14 -6H-25Z', '#2F7D5C'); q.L('M-16 -17H10M4 -22l6 5l-6 5', '#FFFFFF', 3); }
      if (k === 'cup') { q.L('M14 -6Q28 -6 26 4Q24 12 12 11', '#E8694A', 5); q.P('M-22 -12H16V4Q16 22 -3 22Q-22 22 -22 4Z', '#E8694A'); q.E(-3, -12, 19, 4.5, '#7A3F2C'); q.L('M-10 -20q-4 -5 0 -10M2 -20q-4 -5 0 -10', '#FFFFFF', 3); }
      if (k === 'star') { q.P('M0 -28L8 -10L27 -8L13 5L17 24L0 14L-17 24L-13 5L-27 -8L-8 -10Z', '#F0886A'); q.C(-6, -1, 2.2, '#4A211B'); q.C(6, -1, 2.2, '#4A211B'); q.L('M-4 6Q0 10 4 6', '#4A211B', 2); }
      if (k === 'bag') { q.L('M-9 -18V-27H9V-18', '#4A2B22', 4); q.R(-25, -18, 50, 40, '#B4623F', 6); q.R(-15, -18, 5, 40, '#F3DFC4'); q.R(10, -18, 5, 40, '#F3DFC4'); }
      if (k === 'heart') { q.P('M0 22Q-30 2 -26 -13Q-20 -29 -6 -22Q-2 -20 0 -14Q2 -20 6 -22Q20 -29 26 -13Q30 2 0 22Z', '#E2506A'); q.L('M-18 -10Q-17 -17 -10 -17', '#FFFFFF', 3.4, .8); }
      if (k === 'sprout') { q.L('M0 4V-12', '#2F7D5C', 4); q.P('M0 -10Q-6 -28 -24 -24Q-20 -6 0 -10Z', '#4FA07A'); q.P('M0 -12Q4 -32 24 -28Q22 -10 0 -12Z', '#2F7D5C'); q.P('M-18 2H18L13 24H-13Z', '#D9714F'); q.R(-21, 0, 42, 7, '#E8896A', 2); }
    });
  }
  const parts = c => c.id === 'type16' ? [/E/.test(c.code) ? 'mega' : 'cup', /S/.test(c.code) ? 'sign' : 'star', /J/.test(c.code) ? 'list' : 'bag'] : SETS[c.theme];
  const letters = c => c.id === 'type16' && c.code.length === 4 ? [...c.code].map(x => [x, LETTER[x] || '']) : null;

  /* ① 피규어 상자 */
  function figure(q, c, sum) {
    const [bg, back, top, ink] = FIG[c.theme];
    q.R(0, 0, W, 566, bg); q.P('M14 20Q14 10 24 10H294Q304 10 304 20V482H14Z', back); q.P('M14 136Q110 118 190 130T304 124V20Q304 10 294 10H24Q14 10 14 20Z', top); q.R(132, 20, 54, 13, bg, 6.5);
    if (c.code) { q.TW(c.code, 30, 86, 50, ink, 'k', 'l', 250); q.TW(c.name, 30, 115, 26, ink, 'u', 'l', 258); }
    else { q.TW(sum ? '나의 종합 카드' : '나의 ' + c.test, 30, 60, 14, ink, 'b', 'l', 250); q.TW(c.name, 30, 103, 42, ink, 'u', 'l', 258); }
    const lo = sum || c.bars, bot = lo ? low(c) - 10 : 464, w = lo ? 254 : 174, h = bot - 142, aw = lo ? Math.min(190, (h - 4) * .75) : 190, cx = 32 + w / 2;
    q.R(32, 142, w, h, '#DCEBF3', 20); q.E(cx, bot - 22, aw * .33, 10, '#A9C4D4'); q.me(cx - aw / 2, bot - 8 - aw * 4 / 3, aw); q.RS(32, 142, w, h, '#FFFFFF', 4, 20);
    q.P('M48 170Q48 158 60 158H78L48 222Z', '#FFFFFF', .75); q.P('M48 238L90 158H100L48 258Z', '#FFFFFF', .55);
    if (lo) return;
    parts(c).forEach((k, i) => { const y = 142 + i * 104; q.R(218, y, 74, 94, '#DCEBF3', 12); q.RS(218, y, 74, 94, '#FFFFFF', 3, 12); part(q, k, 255, y + 42); q.T(PART[k], 255, y + 84, 11.5, '#1B2C40', 'b', 'm'); });
    q.T('부품 3개와 나 하나', 255, 461, 8.5, '#FFFFFF', 'm', 'm');
  }
  /* ② 과자 봉지 */
  function snack(q, c, sum) {
    const [bg, bag, wave] = BAG[c.theme]; let t = 'M18 24', v = '';
    for (let i = 0; i < 24; i++) t += `L${18 + (i + .5) * 11.75} 16L${18 + (i + 1) * 11.75} 24`; t += 'L296 60Q304 250 298 440L300 474';
    for (let i = 0; i < 24; i++) t += `L${300 - (i + .5) * 11.75} 482L${300 - (i + 1) * 11.75} 474`; t += 'L20 440Q14 250 22 60Z';
    for (let i = 0; i < 30; i++) v += `M${24 + i * 9.3} 26V46M${24 + i * 9.3} 454V472`;
    q.R(0, 0, W, 566, bg); q.P(t, bag); q.L(v, '#000000', 2, .2); q.P('M19 250Q100 196 170 230T300 206Q302 330 298 440L299 450H20Q16 350 19 250Z', wave);
    q.TW(sum ? '나의 종합 카드' : c.code && c.id !== 'type16' ? '나는 ' + c.code : c.code ? '나는' : '나의 ' + c.test, 159, 72, 14, '#FFFFFF', 'b', 'm', 220);
    const lo = sum || c.bars, n = q.fit(c.name + '\u00a0맛', 46, 'u', lo ? 240 : 206, lo ? 1 : 2), one = n.L.length === 1;
    n.L.forEach((l, i) => q.T(l, 159, (lo ? 112 : one ? 136 : 116) + i * n.z * .98, n.z, '#FFFFFF', 'u', 'm'));
    if (lo) { const y = low(c), r = Math.min(122, (y - 128) / 2); q.C(159, y - 6 - r, r, '#FFF1DE'); const w = r * 1.5; q.me(159 - w / 2, y - 4 - w * 4 / 3, w); return; }
    q.C(159, 310, 108, '#FFF1DE'); q.me(76, 190, 166);
    const L = letters(c), S = ['heart', 'star', 'sprout', 'cup'];
    [[50, 238, -10], [268, 238, 9], [50, 350, 7], [268, 350, -8]].forEach(([x, y, r], i) => q.G(x, y, r, 1, () => {
      q.P('M-31 -20Q0 -34 31 -20Q37 0 31 20Q0 33 -31 20Q-37 0 -31 -20Z', '#F6C892'); q.P('M-31 -20Q0 -34 31 -20Q36 -8 34 2Q0 -12 -34 2Q-36 -8 -31 -20Z', '#FBDDB4');
      if (L) q.T(L[i][0], 0, 12, 33, '#7A3414', 'k', 'm'); else q.G(0, 1, 0, .72, () => part(q, S[(i + c.theme) % 4], 0, 0));
    }));
    q.R(38, 402, 242, 44, '#FFFDF7', 4);
    if (L) { q.T(L[0][1] + ', ' + L[1][1], 159, 420, 12, '#1A2B33', 'm', 'm'); q.T(L[2][1] + ', ' + L[3][1], 159, 437, 12, '#1A2B33', 'm', 'm'); }
    else { const b = q.fit(c.line || c.test, 12, 'm', 226, 2); b.L.forEach((l, i) => q.T(l, 159, (b.L.length > 1 ? 420 : 428) + i * 17, b.z, '#1A2B33', 'm', 'm')); }
    q.L('M40 80Q32 230 38 396', '#FFFFFF', 5, .28);
  }
  /* ③ 학생증 */
  function student(q, c, sum) {
    const [bg, st, head, strap] = SID[c.theme], K = '#22304A';
    q.R(0, 0, W, 566, bg); for (let i = -2; i < 18; i++) q.P(`M${i * 36} 0h18L${i * 36 - 282} 500h-18Z`, st);
    q.P('M128 0H146L166 56H150ZM190 0H172L152 56H168Z', strap); q.R(146, 48, 26, 26, '#8593A8', 5); q.R(26, 66, 266, 408, '#1B2C40', 20, .16); q.R(26, 62, 266, 408, '#FFFDF9', 20);
    q.P('M26 82Q26 62 46 62H272Q292 62 292 82V126H26Z', head); q.R(138, 72, 42, 9, bg, 4.5); q.T('마음한편 학교', 44, 112, 20, '#FFFFFF', 'b', 'l'); if (c.code) q.T(c.code, 274, 113, 24, '#FFFFFF', 'k', 'r');
    q.clip('M50 142H156Q162 142 162 148V288Q162 294 156 294H50Q44 294 44 288V148Q44 142 50 142Z', () => { q.R(44, 142, 118, 152, '#BFE0E4'); q.me(44 - 170 * .4214, 150 - 70 * .4214, 600 * .4214); });
    q.T('나는', 176, 162, 12, '#5B6880', 'm', 'l'); const n = q.fit(c.name, 30, 'u', 104, 2); n.L.forEach((l, i) => q.T(l, 176, 168 + n.z * .9 + i * n.z * 1.06, n.z, K, 'u', 'l'));
    q.T(sum ? '모은 결과' : '해 본 검사', 176, 266, 12, '#5B6880', 'm', 'l'); q.TW(sum ? c.chips.length + '가지' : c.test, 176, 286, 14.5, K, 'b', 'l', 104);
    if (sum && c.chips.length > 4) return;
    const L = letters(c);
    if (sum) { /* 결과 칸은 chips 가 그려요 */ }
    else if (c.bars) { /* 점수 막대는 아래 barsAt 이 그려요 */ }
    else if (L) L.forEach(([a, b], i) => { const x = 44 + i % 2 * 118, y = 308 + (i >> 1) * 54; q.R(x, y, 112, 48, ['#F7D3C8', '#D3E6D6', '#D6E1F3', '#F5D9E3'][i], 6); q.T(a, x + 8, y + 34, 27, K, 'k', 'l'); q.TW(b, x + 35, y + 30, 10.8, K, 'm', 'l', 73); });
    else { q.R(44, 308, 230, 102, ['#F7D3C8', '#D3E6D6', '#E5DEF3', '#D6E9F0', '#DDE0F0', '#F9DDD0', '#FADDE4', '#DDEAF1'][c.theme], 8); const b = q.fit(c.line || c.name, 14.5, 'm', 206, 4), lh = b.z * 1.45; b.L.forEach((l, i) => q.T(l, 56, 359 - b.L.length * lh / 2 + b.z * 1.05 + i * lh, b.z, K, 'm', 'l')); }
    let x = 0; [2, 1, 3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 1, 2, 2, 1, 3, 1, 2, 1, 4, 2, 1, 3, 1, 2].forEach((w, i) => { if (i % 2 === 0) q.R(44 + x * 2.1, 426, w * 2.1, 26, K); x += w; });
    q.G(246, 434, -12, 1, () => { q.C(0, 0, 27, '#FFFDF9'); q.L('M26 0Q26 10.8 18.4 18.4Q10.8 26 0 26Q-10.8 26 -18.4 18.4Q-26 10.8 -26 0Q-26 -10.8 -18.4 -18.4Q-10.8 -26 0 -26Q10.8 -26 18.4 -18.4Q26 -10.8 26 0Z', '#D4432F', 2.6); q.T('참 잘', 0, -2, 12, '#D4432F', 'b', 'm'); q.T('했어요', 0, 12, 12, '#D4432F', 'b', 'm'); });
  }
  /* ④ 타로 카드 */
  function tarot(q, c, sum) {
    const [fr, sky, r1, r2, sun, h1, h2] = TAR[c.theme], PA = '#F6EBDD', b = sum || c.bars ? low(c) - 48 : 404, d = b - 404, sy = sum ? 60 + (b - 60) * .42 : 214, aw = sum ? Math.min(172, (b - 92) * .75) : 172;
    q.R(0, 0, W, 566, PA); q.R(10, 10, 298, 466, fr, 12); q.RS(18, 18, 282, 450, PA, 1.6, 8);
    const arch = `M34 ${b}V168Q34 116 70.6 79.6Q107 43 159 43Q211 43 247.4 79.6Q284 116 284 168V${b}Z`;
    q.clip(arch, () => {
      q.R(30, 30, 260, 390, sky);
      for (let i = 0; i < 24; i++) q.G(159, sy, i * 15, 1, () => q.P(i % 2 ? 'M-5 -74L0 -118L5 -74Z' : 'M-8 -74Q8 -96 0 -136Q-12 -100 -8 -74Z', i % 2 ? r2 : r1));
      q.C(159, sy, 70, sun);
      q.G(0, d, 0, 1, () => { q.P('M30 330Q90 280 150 318T290 300V420H30Z', h1); q.P('M30 366Q150 318 290 358V420H30Z', h2); q.P('M134 342Q110 366 134 380T106 420H214Q196 384 172 366T168 341Z', PA); });
      q.me(159 - aw / 2 + 1, b + 3 - aw * 4 / 3, aw);
      q.G(0, d, 0, 1, () => { q.L('M56 404V356M262 404V352', '#1D4A43', 4); for (const x of [56, 262]) { for (let i = 0; i < 5; i++) q.G(x, 352, i * 72, 1, () => q.E(0, -9, 6.5, 9, '#EFA9B8')); q.C(x, 352, 5, '#FFF6EA'); } });
    });
    q.L(arch, PA, 2.4);
    for (const [x, y, s] of [[42, 44, 11], [276, 44, 11], [64, 66, 5], [254, 66, 5]]) q.P(`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`, PA);
    if (sum || c.bars) { q.TW(c.name, 159, b + 33, 32, PA, 'u', 'm', 250); return; }
    q.TW(c.name, 159, 452, 36, PA, 'u', 'm', 256);
    if (c.code) { q.R(112, 390, 94, 28, PA, 3); q.TW(c.code, 159, 413, 25, fr, 'k', 'm', 84); } else { q.R(84, 391, 150, 26, PA, 3); q.TW(c.test, 159, 409, 14, fr, 'b', 'm', 138); }
  }
  /* 종합 카드의 결과 칸: 카드 모양 안쪽에 맞춰 두 줄로 여섯 개까지 */
  const chipTop = c => 464 - Math.ceil(c.chips.length / 2) * 42;
  function chips(q, c, style) {
    const x0 = style === 'student' ? 40 : 30, w = (W - x0 * 2 - 6) / 2, y0 = style === 'student' ? 308 : chipTop(c), bg = style === 'student' ? SID[c.theme][1] : '#FFFDF8';
    c.chips.forEach(([a, b], i) => { const x = x0 + i % 2 * (w + 6), y = y0 + (i >> 1) * 42; q.R(x, y, w, 37, bg, style === 'tarot' ? 3 : 8); q.TW(a, x + 9, y + 14, 10, '#4A4F57', 'n', 'l', w - 18); q.TW(b, x + 9, y + 30, 14, '#1B1A22', 'b', 'l', w - 18); });
  }
  /* 기질 · 성격 카드의 점수 막대: 종합 카드 결과 칸과 같은 자리 (학생증은 설명 칸 자리) */
  const MC = () => root.MaumCards;
  const low = c => c.chips.length ? chipTop(c) : 464 - MC().barsH(c);
  function barsAt(q, c, style) {
    if (style === 'student') return MC().bars(q.g, c, 44, 306, 230, { bg: SID[c.theme][1], alpha: 1, r: 8 });
    if (style === 'tarot') return MC().bars(q.g, c, 30, low(c), 258, { r: 3, alpha: 1 });
    if (style === 'figure') return MC().bars(q.g, c, 32, low(c), 254, { r: 14, alpha: 1 });
    return MC().bars(q.g, c, 30, low(c) - 4, 258, { r: 6, alpha: 1 });
  }
  const DRAW = { figure, snack, student, tarot };
  root.MaumToy = { STYLES: [['figure', '피규어 상자'], ['snack', '과자 봉지'], ['student', '학생증'], ['tarot', '타로 카드']], has: s => s in DRAW,
    draw(g, me, c, style) { const q = pen(g, me), sum = c.chips.length > 0; g.save(); DRAW[style](q, c, sum); if (sum) chips(q, c, style); else if (c.bars && MC()) barsAt(q, c, style); g.restore(); } };
})(window);
