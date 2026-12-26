// 미리봄 아이폰 홈 화면 위젯 (2×2 한 칸, 2026-12-26 문쌤)
// 카드 석 장: ① 이번 주말 갈 곳 ② 가장 먼저 끝나는 전시 · 축제 ③ 오늘 서는 장
// 앱을 열 때 여기서 앞으로 14일치 카드를 그림으로 그려 앱 부품 MiriWidget 에 넘겨요. 위젯은 그 그림을 보여 주기만 해요
// → 카드 모양 · 글을 바꿀 때는 이 파일만 고치면 돼요 (앱 심사 필요 없음). 모양을 바꾸면 VER 를 하나 올려요
// 웹 브라우저와 앱 1.0 에서는 이 파일을 부르지 않아요
(() => {
  const VER = 1, DAYS = 14, PX = 510, KEYW = 'miribom-widget', K = '#1E1E1E', L = `stroke="${K}" stroke-linejoin="round" stroke-linecap="round"`;
  const MW = () => window.Capacitor?.Plugins?.MiriWidget;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const D0 = s => new Date(s + 'T00:00'), noOf = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

  /* ---------- 그날 보일 것 고르기 ---------- */
  // ① 홈의 '이번 주 체험 여행'과 같은 차례로 골라요. 주말에 쉬는 곳은 건너뛰어요
  const shutWeekend = p => /(주말|토 ?· ?일|토요일|(^|[^월화수목금토])일요일)[^.]{0,40}(쉬|휴)/.test(JSON.stringify([p.off, p.rest, p.closed, p.hours, infoOf(p).off, infoOf(p).rest, infoOf(p).hours, infoOf(p).open]));
  let GP = null;
  function weekend(d) {
    GP ||= gradePlaces().filter(x => !x.p.local && !shutWeekend(x.p)).slice(0, 6); if (!GP.length) return null;
    const p = GP[(Math.floor(noOf(d) / 7) + ((D.pick[kid().id] || {}).woff || 0)) % GP.length].p;
    return { u: 'place/' + p.id, t: `이번 주말엔 여기, ${p.name}, ${p.area}`, k: 'p' + p.id, draw: () => card1(p) };
  }
  // ② 갈 시간이 있는 것(이틀 넘게 남은 것) 중에서 가장 먼저 끝나는 것
  function ending(d) {
    const s = iso(d), A = ((window.MIRI_NEWS || {}).items || []).filter(n => n.end && n.end >= s && (!n.start || n.start <= s)), B = A.filter(n => okReg(nRegion(n)));
    const left = n => Math.round((D0(n.end) - d) / 864e5), L0 = (B.length ? B : A).sort((a, b) => a.end.localeCompare(b.end) || nearN(a) - nearN(b)), n = (TOWN.sido && L0.find(x => nearN(x) < 2 && left(x) >= 2 && left(x) <= 30)) || L0.find(x => left(x) >= 2) || L0[0]; if (!n) return null;   // 동네를 골랐으면 같은 시 · 도에서 한 달 안에 끝나는 것 먼저
    const x = left(n), w = x === 0 ? '오늘까지예요' : x === 1 ? '내일까지예요' : x > 30 ? `${+n.end.slice(5, 7)}월 ${+n.end.slice(8)}일까지` : `${x}일 남았어요`, name = n.title.replace(/^(제\s*\d+\s*회|\d{4})\s*/, '');
    return { u: 'news/' + n.id, t: `${name}, ${w}`, k: 'n' + n.id + x, draw: () => card2(n, name, w) };
  }
  // ③ 고른 지역에서 그날 서는 장 → 없으면 다음 장날 → 장날이 없는 지역은 유명한 시장
  function market(d) {
    const all = [...MK().markets, ...(window.MIRI_FAIRS || []).map(m => ({ ...m, name: m.n }))], R = TOWN.sido ? [TOWN.sido] : TOWN.regs, M = all.filter(m => !R.length || R.includes(m.sido)), A = M.length ? M : all;
    const pick = L0 => { const near = Math.min(...L0.map(m => nearA(m.sido, m.sgg))), C = L0.filter(m => nearA(m.sido, m.sgg) === near); return C[noOf(d) * 7 % C.length]; };
    for (let i = 0; i < 6; i++) {
      const e = new Date(d); e.setDate(e.getDate() + i); const T = A.filter(m => mkDays(m).includes(e.getDate() % 10)); if (!T.length) continue;
      const m = pick(T), w = i === 0 ? '오늘은 장날' : i === 1 ? '내일은 장날' : `${e.getMonth() + 1}월 ${e.getDate()}일은 장날`; return out(m, w);
    }
    return A.length ? out(pick(A), '우리 지역 시장') : null;
    function out(m, w) { const a = m.sido === '세종' ? '세종' : `${m.sido} ${m.sgg}`, name = m.name.replace(/\(.*?\)/g, ''); return { u: 'place/market', t: `${w}, ${name}, ${a}`, k: 'm' + m.name + a + w, draw: () => card3(name, w, a) }; }
  }

  /* ---------- 그리기 (170 × 170 칸, 글씨는 캔버스에 바로 써서 언즈체가 그대로 나와요) ---------- */
  const face = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-8" cy="0" r="2.4" fill="${K}"/><circle cx="8" cy="0" r="2.4" fill="${K}"/><path d="M-3.5 3.5 Q0 7.5 3.5 3.5" fill="none" ${L} stroke-width="2.2"/><ellipse cx="-14" cy="5" rx="3.6" ry="2.3" fill="#F49AB4"/><ellipse cx="14" cy="5" rx="3.6" ry="2.3" fill="#F49AB4"/></g>`;
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-32 14 C-46 14 -46 -6 -32 -8 C-32 -26 -10 -32 0 -18 C6 -32 34 -30 34 -10 C48 -10 48 14 34 14 Z" fill="#fff" ${L} stroke-width="${2.6 / s}"/>${face(0, -1, 1.05)}</g>`;
  const apple = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -14 C-8 -21 -25 -17 -24 2 C-23 19 -9 25 0 20 C9 25 23 19 24 2 C25 -17 8 -21 0 -14 Z" fill="#E4573F" ${L} stroke-width="${2.6 / s}"/><path d="M0 -14 V-24" ${L} stroke-width="${2.6 / s}"/><path d="M1 -21 C6 -31 17 -29 19 -26 C15 -18 6 -17 1 -21Z" fill="#5DB24E" ${L} stroke-width="${2.2 / s}"/>${face(0, 2, .9)}</g>`;
  const LEAF = 'M-4 -20 C-16 -40 -22 -30 -14 -20 M4 -20 C16 -40 22 -30 14 -20 M0 -20 V-38';
  const radish = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${LEAF}" fill="none" stroke="${K}" stroke-width="${6.6 / s}" stroke-linecap="round"/><path d="${LEAF}" fill="none" stroke="#5DB24E" stroke-width="${2.6 / s}" stroke-linecap="round"/><path d="M-18 -18 Q0 -26 18 -18 C24 0 14 24 0 32 C-14 24 -24 0 -18 -18Z" fill="#fff" ${L} stroke-width="${2.6 / s}"/>${face(0, -2, .85)}</g>`;
  const fish = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M18 0 L36 -13 V13 Z" fill="#7CC3D9" ${L} stroke-width="${2.6 / s}"/><path d="M-28 0 C-18 -20 10 -20 22 0 C10 20 -18 20 -28 0Z" fill="#7CC3D9" ${L} stroke-width="${2.6 / s}"/><circle cx="-14" cy="-3" r="2.6" fill="${K}"/><path d="M-20 5 Q-16 8 -13 5" fill="none" ${L} stroke-width="2.2"/><path d="M0 -8 Q6 0 0 8" fill="none" ${L} stroke-width="2.2"/></g>`;
  const art = k => G[k] ? k : 'museum';
  // 글 한 줄: [글, x, y, 크기, 가장 넓은 너비, { hand 언즈체, mid 가운데, c 색 }]
  const H = (t, x, y, s, w, o = {}) => ({ t, x, y, s, w, hand: 1, c: K, ...o }), T = (t, x, y, w, o = {}) => ({ t, x, y, s: 11.5, w, c: '#4A453F', ...o });

  // 긴 제목은 띄어쓰기에서 두 줄로 (한 줄에 들어가면 null)
  const mg = document.createElement('canvas').getContext('2d'), wide = t => { mg.font = '14px UNZ, sans-serif'; return mg.measureText(t).width; };
  const two = t => { if (wide(t) <= 102) return null; const a = t.split(' '); let l = a.shift(); while (a.length && wide(l + ' ' + a[0]) <= 112) l += ' ' + a.shift(); return a.length ? [l, a.join(' ')] : null; };
  const card1 = p => ({ svg: `<rect width="170" height="170" fill="#BFE8F3"/>${cloud(141, 21, .46)}<path d="M-4 136 C40 120 120 122 174 138 V174 H-4 Z" fill="#8CC56F" ${L} stroke-width="2.8"/>${G[art(p.pic)](85, 122, .74)}`,
    txt: [T('이번 주말엔 여기', 15, 25, 96), H(p.name, 14, 49, 22, 142), T(p.area, 15, 65, 140)] });
  const card2 = (n, name, w) => ({ rot: -3, svg: `<rect width="170" height="170" fill="#F9C3D1"/><g transform="rotate(-3 85 85)"><path d="M22 14 H148 Q155 14 155 21 V88 A8 8 0 0 0 155 104 V149 Q155 156 148 156 H22 Q15 156 15 149 V104 A8 8 0 0 0 15 88 V21 Q15 14 22 14 Z" fill="#fff" ${L} stroke-width="2.8"/><path d="M22 21 H148 V84 H22 Z" fill="${PIC_BG[nPic(n)] || '#BFE8F3'}"/>${G[nPic(n)](85, 57, .48)}<path d="M29 96 H141" ${L} stroke-width="2.2" stroke-dasharray="1 6.5"/></g>`,
    txt: two(name) ? [H(w, 27, 120, 23, 116, { c: '#C93A25' }), H(two(name)[0], 27, 135, 14, 112), H(two(name)[1], 27, 149, 14, 100)] : [H(w, 27, 126, 25, 116, { c: '#C93A25' }), H(name, 27, 146, 15, 102)] });
  const card3 = (name, w, a) => { const b = 170 / 6; let aw = ''; for (let i = 0; i < 6; i++) aw += `<path d="M${i * b} 0 H${(i + 1) * b} V30 A${b / 2} ${b / 2} 0 0 1 ${i * b} 30 Z" fill="${i % 2 ? '#fff' : '#E4573F'}" ${L} stroke-width="2.6"/>`;
    return { svg: `<rect width="170" height="170" fill="#FFF3C4"/>${aw}${radish(36, 134, .72)}${apple(84, 136, .8)}${fish(130, 137, .72)}<rect x="-4" y="150" width="178" height="26" fill="#D9A066" ${L} stroke-width="2.8"/><path d="M42 151 V170 M85 151 V170 M128 151 V170" ${L} stroke-width="2"/>`,
      txt: [T(w, 85, 66, 140, { mid: 1 }), H(name, 85, 91, 25, 146, { mid: 1 }), T(a, 85, 107, 140, { mid: 1 })] }; };

  async function paint(c) {
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 170" width="${PX}" height="${PX}">${c.svg}</svg>`); await im.decode();
    const cv = document.createElement('canvas'); cv.width = cv.height = PX; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, PX, PX); g.scale(PX / 170, PX / 170);
    if (c.rot) { g.translate(85, 85); g.rotate(c.rot * Math.PI / 180); g.translate(-85, -85); }
    for (const x of c.txt) {
      const f = s => g.font = x.hand ? `${s}px UNZ, sans-serif` : `600 ${s}px -apple-system, "Apple SD Gothic Neo", sans-serif`; let s = x.s, t = x.t; f(s);
      while (g.measureText(t).width > x.w && s > (x.hand ? 14 : 10)) f(s -= .5);   // 긴 이름은 글씨를 줄이고, 그래도 길면 … 으로
      if (g.measureText(t).width > x.w) { while (t && g.measureText(t + '…').width > x.w) t = t.slice(0, -1); t = t.trim() + '…'; }
      g.fillStyle = x.c; g.textAlign = x.mid ? 'center' : 'left'; g.fillText(t, x.x, x.y);
    }
    return cv.toDataURL('image/png').split(',')[1];
  }

  /* ---------- 14일치 만들어 넘기기 (하루 한 번, 또는 아이 · 지역을 바꿨을 때) ---------- */
  async function make() {
    GP = null; await document.fonts.load('20px UNZ', '가');
    const days = {}, images = {}, name = {}; let no = 0;
    for (let i = 0; i < DAYS; i++) {
      const d = D0(TODAY()); d.setDate(d.getDate() + i);
      days[iso(d)] = [];
      for (const c of [weekend(d), ending(d), market(d)]) {
        if (!c) continue;
        if (!name[c.k]) { const nm = 'c' + no++; images[nm] = await paint(c.draw()); name[c.k] = nm; }
        days[iso(d)].push({ i: name[c.k], u: c.u, t: c.t });
      }
    }
    return { json: JSON.stringify({ days }), images };
  }
  let busy = false;
  async function send() {
    if (busy || !MW() || !window.MIRI_PLACES || !window.MIRI_NEWS || !kid() || !MIRI[kid().grade]) return;
    const key = [VER, TODAY(), kid().id, kid().grade, JSON.stringify(TOWN), (D.pick[kid().id] || {}).woff || 0].join('|');
    try { if (localStorage.getItem(KEYW) === key) return; } catch (e) {}
    busy = true;
    try { await MW().setWidget(await make()); try { localStorage.setItem(KEYW, key); } catch (e) {} } catch (e) { console.warn('위젯', e); }
    busy = false;
  }

  /* ---------- 위젯을 눌러 들어오면 그 화면 열기 ---------- */
  let GO = '';
  function open() {
    if (!GO || !window.MIRI_PLACES || !window.MIRI_NEWS || !kid() || !MIRI[kid().grade] || (!isLocal() && AUTH.state !== 'in')) return;   // 아직 준비 중이면 다음 번에
    const [k, id] = GO.split('/'); GO = '';
    if (k === 'place' && placeById(id)) openPlace(id); else if (k === 'news' && newsById(id)) openNews(id);
  }
  MW()?.addListener?.('launch', x => { GO = x.go || ''; open(); });
  MW()?.getLaunch?.().then(x => { if (x.go) { GO = x.go; open(); } }).catch(() => {});

  let t = 0;
  window.miriW = () => { open(); clearTimeout(t); t = setTimeout(send, 1500); };   // 화면을 먼저 보여 주고 천천히 그려요
  window.miriW.make = make;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) window.miriW(); });
  window.miriW();
})();
