/* 🎨 그림 디자인 (2026-12-07) — 아이폰 앱 Art.swift · ArtHome.swift 와 같은 그림이에요. 색이나 자리를 고칠 땐 둘 다 고쳐요.
   · MaumArt.home('scene' | 'poster', 마음 1~5, 꽃 수)   홈 위쪽 그림 (가운데 폭 390, 넓은 화면은 양옆까지)
   · MaumArt.island() · MaumArt.mosaic()                테스트 탭 위 그림 (섬 지도 · 색 조각)
   · MaumArt.wx(마음 0~5)                               작은 날씨 그림 (0 = 기록 없음)
   사진 파일 없이 모두 SVG 글자라서 어떤 크기에서도 또렷해요. */
(function (root) {
  'use strict';
  const P = (d, c, o) => `<path d="${d}" fill="${c}"${o ? ` opacity="${o}"` : ''}/>`;
  const L = (d, c, w, x) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${x ? ' ' + x : ''}/>`;
  const R = (x, y, w, h, c, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${o ? ` opacity="${o}"` : ''}/>`;
  const C = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const E = (x, y, a, b, c, rot) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
  const G = (x, y, s, inner, rot) => `<g transform="translate(${x} ${y})${rot ? ` rotate(${rot})` : ''} scale(${s})">${inner}</g>`;
  const W = '#FFFDF8';
  const CLOUD = 'M0 0Q-2 -22 22 -24Q34 -52 66 -40Q88 -56 108 -34Q140 -40 142 -18Q168 -18 168 0Z';
  const cloud = (x, y, s, c, rain) => G(x, y, s, (rain ? [24, 58, 92, 126].map((dx, i) => L(`M${dx} ${i % 2 * 6 + 8}l-8 22`, rain, 4.5)).join('') : '') + P(CLOUD, c));
  const tree = (x, y, s) => G(x, y, s, R(-3, -16, 6, 18, '#7A5140') + E(0, -40, 18, 27, '#2F6B58') + P('M0 -67Q18 -66 18 -40Q18 -14 0 -13Q12 -37 0 -67Z', '#255647'));
  const flower = (x, y, c) => G(x, y, 1.1, L('M0 0V-16', '#295346', 2.4) + [0, 72, 144, 216, 288].map(a => `<g transform="translate(0 -20) rotate(${a})">${E(0, -5.5, 3.6, 5, c)}</g>`).join('') + C(0, -20, 3, '#FFF3DA'));
  function leaf(x, y, h, rot, c, n) {   // 색종이로 오린 잎 (x · y = 밑, h = 키)
    let s = P(`M${-h * .045} 0Q${-h * .02} ${-h * .5} 0 ${-h}Q${h * .05} ${-h * .5} ${h * .045} 0Z`, c) + E(0, -h * .98, h * .085, h * .16, c);
    for (let i = 0; i < n; i++) { const t = -h * (i + .6) / (n + .3), r = h * .19 * (1 - .12 * i); for (const k of [1, -1]) s += E(k * r * 1.15, t - r * .35, r * 1.35, r * .56, c, -k * 34); }
    return G(x, y, 1, s, rot);
  }

  /* A 마음 풍경: 오늘 마음이 날씨, 이어서 남긴 날만큼 꽃 (14송이까지) */
  function landscape(mood, flowers) {
    const H = 844, sky = mood === 1 ? ['#7F93AC', '#9AA9BC', '#BFC4CC'] : mood === 2 ? ['#A4B8CC', '#BCC9D6', '#DAD5D2'] : ['#BFD6E6', '#D8DFE4', '#F6D7C3'], rain = mood === 1 ? '#3C5878' : '#5C7FA6';
    let s = R(-800, -400, 2000, 1400, sky[0]) + R(-800, H * .22, 2000, 900, sky[1]) + R(-800, H * .36, 2000, 900, sky[2]);
    if (mood >= 3) { const y = H * (mood === 5 ? .30 : .345); s += C(292, y, 66, '#F29A73') + C(292, y, 46, '#EE7B52'); }
    s += mood === 5 ? cloud(14, H * .36, .5, W) : mood === 4 ? cloud(206, H * .415, .9, W) : mood === 3 ? cloud(200, H * .40, 1.05, W) + cloud(20, H * .43, .6, '#8FA9C4')
      : mood === 2 ? cloud(216, H * .37, 1.05, '#8398B0', rain) + cloud(20, H * .425, .62, '#97ABC1', rain)
      : cloud(206, H * .37, 1.15, '#54677F', rain) + cloud(16, H * .425, .68, '#687C95', rain) + G(296, H * .375, 1, P('M12 0L-10 34H4L-6 62L26 22H10L22 0Z', '#F7C9B0'));
    // 넓은 화면의 양옆 (-800 ~ 1200)
    s += cloud(520, H * .31, .62, mood <= 2 ? '#8398B0' : W);
    s += P(`M-800 ${H * .46}Q-380 ${H * .39} 0 ${H * .47}Q70 ${H * .36} 150 ${H * .44}T390 ${H * .41}Q520 ${H * .37} 660 ${H * .44}T1200 ${H * .42}V1400H-800Z`, '#9DB9B0');
    s += P(`M-800 ${H * .52}Q-380 ${H * .47} 0 ${H * .54}Q110 ${H * .43} 220 ${H * .52}T390 ${H * .48}Q560 ${H * .45} 720 ${H * .52}T1200 ${H * .5}V1400H-800Z`, '#6A9D88');
    s += [[40, .565, .9], [66, .572, .7], [352, .545, 1], [-150, .575, 1], [-182, .58, .75], [-330, .57, .85], [530, .57, .9], [560, .575, .7], [690, .575, 1]].map(([x, y, k]) => tree(x, H * y, k)).join('');
    s += P(`M-800 ${H * .6}Q-400 ${H * .57} 0 ${H * .616}Q130 ${H * .521} 390 ${H * .576}Q760 ${H * .63} 1200 ${H * .58}V1400H-800Z`, '#3F806B');
    s += P(`M196 ${H * .562}Q150 ${H * .616} 208 ${H * .659}T150 ${H * .9}H286Q300 ${H * .71} 262 ${H * .664}T222 ${H * .56}Z`, '#F1D9BE');
    const cols = ['#F6B7B2', W, '#EE7B52'], spots = [[26, .664], [346, .64], [90, .659], [318, .664], [54, .69], [366, .692], [120, .699], [302, .706], [14, .712], [336, .71], [74, .716], [380, .655], [108, .646], [290, .65]];
    return s + spots.slice(0, Math.max(0, flowers)).map(([x, y], i) => flower(x, H * y, cols[i % 3])).join('');
  }
  /* B 종이 포스터: 색종이로 오린 해 · 구름 · 잎 */
  const co = '#2446B8', to = '#E8492F', pk = '#F4A9B6', li = '#BFA8E6', gr = '#14714F', bo = '#F7F2E8', sk = '#9CCBE8';
  const POSTER_BG = ['#2B3350', '#3A5C86', co, co, gr];
  function poster(mood) {
    const bg = POSTER_BG[mood - 1], lf = bg === gr ? co : gr; let s = R(-800, -900, 2000, 1500, bg);
    if (mood >= 3) s += G(0, mood === 5 ? -70 : mood === 4 ? -34 : 0, 1, P('M236 226Q310 206 346 256Q384 320 340 380Q300 430 236 410Q170 396 172 326Q176 246 236 226Z', to));
    s += P('M-800 350Q-640 270 -520 318Q-420 250 -300 310Q-160 262 -20 350Q10 280 84 300Q120 236 196 270Q250 226 300 282Q372 262 410 330Q520 262 610 306Q720 240 820 310Q980 270 1200 340V600H-800Z', mood === 1 ? '#8C93AE' : mood === 2 ? '#C6D2E0' : bo);
    if (mood <= 2) for (let i = 0; i < 9; i++) s += P(`M${i < 4 ? 262 + i * 34 : 30 + (i - 4) * 74} ${i < 4 ? i % 2 * 26 + 196 : i % 2 * 18 + 318}q-12 26 0 34q12 -8 0 -34Z`, i % 3 ? sk : pk);
    s += P('M-800 400Q-400 440 -20 410Q60 372 140 400T300 392T410 400Q800 440 1200 390V640H-800Z', sk);
    return s + leaf(336, 520, 200, 14, pk, 5) + leaf(36, 470, 120, -16, lf, 4) + leaf(276, 500, 100, -8, lf, 3)
      + leaf(-190, 510, 170, 8, to, 5) + leaf(-310, 500, 120, -14, lf, 4) + leaf(560, 500, 130, -12, lf, 4) + leaf(690, 515, 180, 10, li, 5);
  }
  const svg = (vb, inner, cls) => `<svg class="${cls || 'art'}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
  const m1 = m => Math.max(1, Math.min(5, m || 4));
  const home = (tone, mood, n) => tone === 'poster' ? svg('0 -10 390 500', poster(m1(mood))) : svg('0 100 390 500', landscape(m1(mood), n));

  /* 작은 날씨 */
  function wx(m) {
    const o = '#EE7B52';
    const b = m === 5 ? C(19, 19, 10, o) + L('M19 3V5M19 33V35M3 19H5M33 19H35M8 8L9.5 9.5M28.5 28.5L30 30M30 8L28.5 9.5M9.5 28.5L8 30', o, 2.6)
      : m === 4 ? C(25, 14, 8.5, o) + cloud(4, 32, .17, '#A9BFD6') : m === 3 ? cloud(4, 29, .18, '#8CA3BC') : m === 2 ? cloud(4, 23, .18, '#6E8DB0', '#4678A8')
      : m === 1 ? cloud(4, 23, .18, '#4F6380', '#34506F') + P('M22 20L16 29H20L17 36L26 26H21L24 20Z', o) : '<circle cx="19" cy="19" r="11" fill="none" stroke="#B9B2A4" stroke-width="2" stroke-dasharray="4 4"/>';
    return `<svg viewBox="0 0 38 38" aria-hidden="true">${b}</svg>`;
  }

  /* 테스트 탭: 섬 지도 (폭 390 · 높이 512) */
  function island() {
    let s = R(0, 0, 390, 520, '#A9CCD4'); for (let i = 0; i < 20; i++) s += L(`M${(i * 97) % 380} ${20 + (i * 53) % 480}q6 -5 12 0t12 0`, '#FFFFFF', 2.4, 'opacity=".7"');
    let g = P('M40 330Q20 270 110 258Q180 238 262 252Q362 250 358 330Q384 400 346 470Q372 560 296 610Q240 690 150 660Q50 662 48 560Q8 470 44 420Q30 370 40 330Z', '#F1D9BE')
      + P('M56 334Q40 282 118 271Q184 254 258 266Q344 266 342 332Q366 400 330 468Q354 552 286 596Q234 670 154 644Q66 644 64 556Q28 470 60 420Q46 372 56 334Z', '#7DB097')
      + L('M96 570Q130 520 200 530T290 440T200 370T120 310', '#F1D9BE', 10, 'stroke-dasharray=".1 17"') + tree(88, 322, .75) + tree(112, 316, .85) + tree(138, 324, .7)
      + P('M222 328L262 264L302 328Z', '#5C7C93') + P('M262 264L247 288L255 293L262 288L270 294L277 288Z', W)
      + G(300, 452, 1, P('M-10 0L-6 -48H6L10 0Z', W) + P('M-8 -18H8L9 -8H-9ZM-6 -38H6L7 -28H-7Z', '#D4543B') + R(-8, -60, 16, 12, '#1E3550') + P('M-10 -60H10L0 -70Z', '#D4543B') + P('M8 -57L42 -69V-43Z', '#FFF3DA', '.85'))
      + E(226, 579, 52, 23, '#5FA3B8') + L('M196 576q8 -5 16 0t16 0M220 586q8 -5 16 0t16 0', '#D5ECF0', 2.4);
    for (const [x, y, c] of [[70, 470, '#E89A80'], [102, 464, W]]) g += R(x, y - 22, 26, 22, c) + P(`M${x - 4} ${y - 21}L${x + 13} ${y - 36}L${x + 30} ${y - 21}Z`, '#1E3550') + R(x + 9, y - 12, 8, 12, '#1E3550', '.6');
    g += G(100, 570, 1, C(0, 0, 19, W) + '<circle r="14" fill="none" stroke="#1E3550" stroke-width="2"/>' + P('M0 -12L4 0H-4Z', '#D4543B') + P('M0 12L4 0H-4Z', '#1E3550'));
    return svg('0 0 390 512', s + `<g transform="translate(0 -170)">${g}</g>`, 'fill');
  }
  // 이름표 자리 (가운데 x · y)
  const PLACES = [['temper', '타고난 기질 숲', 112, 170], ['type16', '16유형 산', 262, 174], ['character', '성격 마을', 98, 326], ['nine', '9유형 등대', 294, 300], ['mind', '마음 결 호수', 226, 450], ['disc', '행동 나침반', 100, 444]];

  /* 테스트 탭: 색 조각 (폭 390 · 높이 502). 조각 = 검사 · 이름 · x · y · 폭 · 높이 · 글자색 · 글자 크기 */
  const K = '#1B1A22';
  const TILES = [['type16', '16가지 유형', 0, 260, 195, 130, '#FFFFFF', 40], ['temper', '타고난 기질', 195, 260, 195, 92, K, 25], ['mind', '마음 결', 195, 352, 98, 150, K, 25],
    ['disc', '행동 스타일', 293, 352, 97, 150, K, 25], ['nine', '9가지 유형', 0, 390, 98, 112, '#FFFFFF', 27], ['character', '성격', 98, 390, 97, 112, K, 25]];
  function mosaic() {
    const t = (x, y, w, h, bg, inner) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${R(0, 0, w, h, bg)}${inner}</svg>`;
    return svg('0 0 390 502', `<svg width="390" height="260" viewBox="0 0 390 260">${R(0, 0, 390, 260, gr)}${P('M214 34Q330 4 372 76Q412 180 330 260H180Q130 120 214 34Z', pk)}${leaf(364, 264, 150, 12, to, 4)}</svg>`
      + t(0, 260, 195, 130, to, P('M70 130Q100 86 134 92T195 64V130Z', bo)) + t(195, 260, 195, 92, sk, leaf(168, 96, 70, 10, co, 3)) + t(195, 352, 98, 150, li, C(61, 115, 25, to))
      + t(293, 352, 97, 150, pk, P('M20 150L50 88L82 150Z', co)) + t(0, 390, 98, 112, co, leaf(56, 116, 48, 0, sk, 3)) + t(98, 390, 97, 112, bo, C(37, 91, 15, gr) + `<circle cx="57" cy="91" r="15" fill="${to}" opacity=".92"/>`), 'fill');
  }
  root.MaumArt = { home, wx, island, mosaic, PLACES, TILES, BAR: ['', co, sk, li, pk, to] };
})(window);
