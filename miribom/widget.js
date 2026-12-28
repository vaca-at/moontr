// 미리봄 아이폰 홈 화면 위젯 (2×2 한 칸, 2026-12-28 문쌤이 고른 시안 1~4)
// 카드 넉 장이 한 시간마다 저절로 넘어가고, ▶ 를 누르면 바로 다음 장: ① 일력(다음에 갈 곳까지 며칠) ② 역 이름판(이번 주말 갈 곳) ③ 여행 여권(도장) ④ 배움 공책(단원과 장소)
// 앱을 열 때 여기서 앞으로 14일치 카드를 그림으로 그려 앱 부품 MiriWidget 에 넘겨요. 위젯은 그 그림을 보여 주기만 해요
// → 카드 모양 · 글을 바꿀 때는 이 파일만 고치면 돼요 (앱 심사 필요 없음). 모양을 바꾸면 VER 를 하나 올려요
// 웹 브라우저와 앱 1.0 에서는 이 파일을 부르지 않아요
(() => {
  const VER = 2, DAYS = 14, PX = 510, KEYW = 'miribom-widget', K = '#1E1E1E', L = `stroke="${K}" stroke-linejoin="round" stroke-linecap="round"`;
  const MW = () => window.Capacitor?.Plugins?.MiriWidget;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const D0 = s => new Date(s + 'T00:00'), noOf = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const plans = () => typeof trips === 'function' ? trips() : [];      // 가는 날을 정해 둔 곳
  const town = p => (p.area || '').split(' ').pop();      // '경북 경주' → '경주'

  /* ---------- 그날 보일 것 고르기 ---------- */
  // 홈의 '이번 주 체험 여행'과 같은 차례로 골라요. 주말에 쉬는 곳은 건너뛰어요
  const shutWeekend = p => /(주말|토 ?· ?일|토요일|(^|[^월화수목금토])일요일)[^.]{0,40}(쉬|휴)/.test(JSON.stringify([p.off, p.rest, p.closed, p.hours, infoOf(p).off, infoOf(p).rest, infoOf(p).hours, infoOf(p).open]));
  let GP = null, LE = null;
  const list = () => GP ||= gradePlaces().filter(x => !x.p.local && !shutWeekend(x.p)).slice(0, 6);
  // 월요일에 다음 곳으로 바뀌어요 (주말까지 같은 곳. 목 ~ 일요일은 홈과 같아요)
  const at = d => { const n = list().length; return ((Math.floor((noOf(d) + 3) / 7) + ((D.pick[kid().id] || {}).woff || 0)) % n + n) % n; };
  // ① 일력: 정해 둔 가는 날이 있으면 며칠 남았는지, 없으면 주말에 갈 만한 곳 (② 와 다른 곳)
  const AWAY = ['오늘 가요', '내일 가요', '이틀 뒤에 가요', '사흘 뒤에 가요', '나흘 뒤에 가요', '닷새 뒤에 가요', '엿새 뒤에 가요', '이레 뒤에 가요'];
  function calendar(d) {
    const s = iso(d), t = plans().find(x => x.d >= s), n = list().length, p = t ? t.p : n ? list()[(at(d) + (n >> 1)) % n].p : null; if (!p) return null;
    const x = t && Math.round((D0(t.d) - d) / 864e5), w = t ? AWAY[x] || `${x}일 뒤에 가요` : '주말에 가 볼까요?';
    return { u: 'place/' + p.id, t: `${d.getMonth() + 1}월 ${d.getDate()}일, ${p.name}, ${w}`, k: 'd' + s, draw: () => card1(d, p, w) };
  }
  // ② 역 이름판: 이번 주말 갈 곳. 파란 띠의 양쪽은 지난주 · 다음 주에 나오는 고장
  function station(d) {
    const G0 = list(), n = G0.length; if (!n) return null;
    const i = at(d), p = G0[i].p, side = k => { for (let j = 1; j < n; j++) { const t = town(G0[((i + k * j) % n + n) % n].p); if (t !== town(p)) return t; } return ''; };
    const l = side(-1), r = side(1);
    return { u: 'place/' + p.id, t: `이번 주말엔 여기, ${p.name}, ${p.area}`, k: 's' + p.id + l + r, draw: () => card2(p, l, r === l ? '' : r) };
  }
  // ③ 여행 여권: 한 쪽에 도장 여섯 개, 지금 채우고 있는 쪽
  const LEFT = ['', '한', '두', '세', '네', '다섯'];
  function stamps() {
    const V0 = Object.entries(visitOf()).map(([id, v]) => ({ p: placeById(id), at: v.at || '' })).filter(x => x.p).sort((a, b) => a.at.localeCompare(b.at)), n = V0.length;
    const P = V0.slice(n ? Math.floor((n - 1) / 6) * 6 : 0), w = !n ? '첫 도장을 찍으러 가요' : P.length === 6 ? '한 쪽을 다 채웠어요' : `${LEFT[6 - P.length]} 곳 더 가면 한 쪽 끝`;
    return { u: 'diary/stamp', t: `여행 여권, 다녀온 곳 ${n}곳, ${w}`, k: 'v', draw: () => card3(P.map(x => x.p), n, w) };
  }
  // ④ 배움 공책: 이 학년에서 배우는 것과 거기에 맞는 장소, 날마다 하나
  function lesson(d) {
    if (!LE) { const seen = new Set(); LE = gradePlaces().filter(x => !x.p.local).flatMap(x => x.L.map(c => ({ c, p: x.p }))).filter(x => !seen.has(x.c.id) && seen.add(x.c.id)); }
    if (!LE.length) return null; const { c, p } = LE[noOf(d) % LE.length];
    return { u: 'card/' + c.id, t: `${GL(kid().grade)} ${c.sub}, ${c.title}, ${p.name}`, k: 'l' + c.id, draw: () => card4(c, p) };
  }

  /* ---------- 그리기 (170 × 170 칸, 글씨는 캔버스에 바로 써서 언즈체가 그대로 나와요. 오른쪽 아래는 ▶ 자리라 비워요) ---------- */
  const face = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-8" cy="0" r="2.4" fill="${K}"/><circle cx="8" cy="0" r="2.4" fill="${K}"/><path d="M-3.5 3.5 Q0 7.5 3.5 3.5" fill="none" ${L} stroke-width="2.2"/><ellipse cx="-14" cy="5" rx="3.6" ry="2.3" fill="#F49AB4"/><ellipse cx="14" cy="5" rx="3.6" ry="2.3" fill="#F49AB4"/></g>`;
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-32 14 C-46 14 -46 -6 -32 -8 C-32 -26 -10 -32 0 -18 C6 -32 34 -30 34 -10 C48 -10 48 14 34 14 Z" fill="#fff" ${L} stroke-width="${2.6 / s}"/>${face(0, -1, 1.05)}</g>`;
  const art = k => G[k] ? k : 'museum', bg = k => PIC_BG[k] || '#BFE8F3';
  const H = (t, x, y, s, w, o = {}) => ({ t, x, y, s, w, hand: 1, c: K, ...o }), T = (t, x, y, w, o = {}) => ({ t, x, y, s: 11.5, w, c: '#4A453F', ...o });
  // 1 일력
  const card1 = (d, p, w) => ({ svg: `<rect width="170" height="170" fill="#E4573F"/><rect x="12" y="25" width="146" height="137" rx="4" fill="#E9DFCB" ${L} stroke-width="2.4"/><path d="M12 20 H158 V150 Q158 156 152 156 H34 L12 138 Z" fill="#fff" ${L} stroke-width="2.6"/><path d="M12 138 L34 156 L32 137 Z" fill="#F3EBDB" ${L} stroke-width="2.2"/><rect x="8" y="9" width="154" height="16" rx="4" fill="${K}"/><circle cx="45" cy="17" r="3.4" fill="#E4573F"/><circle cx="125" cy="17" r="3.4" fill="#E4573F"/>${G[art(p.pic)](113, 77, .41)}<path d="M24 112 H146" ${L} stroke-width="1.6" stroke-dasharray="1 5"/>`,
    txt: [T(`${d.getMonth() + 1}월`, 24, 44, 40), H(String(d.getDate()), 22, 88, 50, 54), T('일월화수목금토'[d.getDay()] + '요일', 24, 105, 50, { c: '#C93A25' }), H(p.name, 85, 131, 17, 126, { mid: 1 }), T(w, 85, 147, 92, { mid: 1, c: '#C93A25' })] });
  // 2 역 이름판
  const card2 = (p, l, r) => ({ svg: `<rect width="170" height="170" fill="#BFE8F3"/>${cloud(32, 24, .4)}<path d="M-4 128 C40 114 120 116 174 130 V174 H-4Z" fill="#8CC56F" ${L} stroke-width="2.6"/>${G[art(p.pic)](118, 37, .36)}<rect x="-4" y="146" width="178" height="30" fill="#D8D2C6" ${L} stroke-width="2.6"/><path d="M0 153 H170" stroke="#F2C230" stroke-width="4" stroke-dasharray="11 4"/><path d="M36 118 V147 M134 118 V147" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M36 118 V146 M134 118 V146" stroke="#8C949C" stroke-width="4"/><rect x="10" y="57" width="150" height="67" rx="6" fill="#fff" ${L} stroke-width="2.8"/><path d="M11.5 101 H158.5 V117 Q158.5 122.5 153 122.5 H17 Q11.5 122.5 11.5 117Z" fill="#2B6CB0"/><path d="M10 101 H160" ${L} stroke-width="2"/>`,
    txt: [H(town(p), 85, 82, 27, 120, { mid: 1 }), T(p.name, 85, 96, 138, { mid: 1 }), T(l, 19, 116, 34, { c: '#fff' }), T('이번 주말', 85, 116, 60, { mid: 1, c: '#fff' }), T(r, 151, 116, 34, { end: 1, c: '#fff' })] });
  // 3 여행 여권
  const SX = [38, 85, 132], SC = ['#D9452F', '#2B6CB0', '#2F7D32', '#B5651D', '#2E8FA8', '#C2477A'], SR = [-8, 6, -4, 7, -6, 4];
  const seal = (k, i) => { const x = SX[i % 3], y = i < 3 ? 68 : 116, c = SC[i]; return k ? `<g transform="rotate(${SR[i]} ${x} ${y})"><circle cx="${x}" cy="${y}" r="21" fill="#fff" stroke="${c}" stroke-width="2.6"/><clipPath id="s${i}"><circle cx="${x}" cy="${y}" r="16.5"/></clipPath><g clip-path="url(#s${i})"><rect x="${x - 18}" y="${y - 18}" width="36" height="36" fill="${bg(k)}"/>${G[k](x, y + 3, .23)}</g><circle cx="${x}" cy="${y}" r="16.5" fill="none" stroke="${c}" stroke-width="1.6"/></g>` : `<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#B9A988" stroke-width="1.8" stroke-dasharray="4 4"/>`; };
  const card3 = (P, n, w) => ({ svg: `<rect width="170" height="170" fill="#2F6B57"/><rect x="9" y="9" width="152" height="152" rx="9" fill="#FBF1DC" ${L} stroke-width="2.6"/>${[0, 1, 2, 3, 4, 5].map(i => seal(P[i] && art(P[i].pic), i)).join('')}`,
    txt: [H('여행 여권', 20, 34, 19, 90), T(n + '곳', 150, 33, 40, { end: 1, c: '#C93A25' }), T(w, 20, 153, 112)] });
  // 4 배움 공책
  const card4 = (c, p) => { const k = art(p.pic); let ln = ''; for (let y = 40; y < 170; y += 18) ln += `<path d="M0 ${y} H170" stroke="#BBD6EA" stroke-width="1.2"/>`;
    return { svg: `<rect width="170" height="170" fill="#fff"/>${ln}<path d="M26 0 V170" stroke="#F0A0A0" stroke-width="1.4"/>${[24, 62, 108, 146].map(y => `<circle cx="12" cy="${y}" r="4.5" fill="#D9E3EA" ${L} stroke-width="1.8"/>`).join('')}<g transform="rotate(3 98 98)"><clipPath id="np"><rect x="46" y="52" width="106" height="66" rx="2"/></clipPath><g clip-path="url(#np)"><rect x="46" y="52" width="106" height="66" fill="${bg(k)}"/>${G[k](99, 89, .47)}</g><rect x="46" y="52" width="106" height="66" rx="2" fill="none" ${L} stroke-width="2"/></g><path d="M80 45 L112 48 L111 59 L79 56Z" fill="#F9D65C" opacity=".92"/>`,
      txt: [T(`${GL(kid().grade)} ${c.sub}`, 34, 20, 74, { c: '#2B6CB0' }), T(p.area, 160, 20, 50, { end: 1 }), H(c.title, 34, 37, 18, 128), H(p.name, 34, 146, 21, 98)] }; };

  async function paint(c) {
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 170" width="${PX}" height="${PX}">${c.svg}</svg>`); await im.decode();
    const cv = document.createElement('canvas'); cv.width = cv.height = PX; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, PX, PX); g.scale(PX / 170, PX / 170);
    if (c.rot) { g.translate(85, 85); g.rotate(c.rot * Math.PI / 180); g.translate(-85, -85); }
    for (const x of c.txt) {
      const f = s => g.font = x.hand ? `${s}px UNZ, sans-serif` : `600 ${s}px -apple-system, "Apple SD Gothic Neo", sans-serif`; let s = x.s, t = x.t; f(s);
      while (g.measureText(t).width > x.w && s > (x.hand ? 14 : 10)) f(s -= .5);   // 긴 이름은 글씨를 줄이고, 그래도 길면 … 으로
      if (g.measureText(t).width > x.w) { while (t && g.measureText(t + '…').width > x.w) t = t.slice(0, -1); t = t.trim() + '…'; }
      g.fillStyle = x.c; g.textAlign = x.mid ? 'center' : x.end ? 'right' : 'left'; g.fillText(t, x.x, x.y);
    }
    return cv.toDataURL('image/png').split(',')[1];
  }

  /* ---------- 14일치 만들어 넘기기 (하루 한 번, 또는 아이 · 지역 · 가는 날 · 다녀온 곳을 바꿨을 때) ---------- */
  async function make() {
    GP = LE = null; await document.fonts.load('20px UNZ', '가');
    const days = {}, images = {}, name = {}; let no = 0;
    for (let i = 0; i < DAYS; i++) {
      const d = D0(TODAY()); d.setDate(d.getDate() + i);
      days[iso(d)] = [];
      for (const c of [calendar(d), station(d), stamps(), lesson(d)]) {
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
    const key = [VER, TODAY(), kid().id, kid().grade, JSON.stringify(TOWN), (D.pick[kid().id] || {}).woff || 0, JSON.stringify(plans().map(x => x.p.id + x.d)), JSON.stringify(visitOf())].join('|');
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
    if (k === 'place' && placeById(id)) openPlace(id); else if (k === 'news' && newsById(id)) openNews(id); else if (k === 'card') openCard(id); else if (k === 'diary') { V.dtab = id; go('diary'); }
  }
  MW()?.addListener?.('launch', x => { GO = x.go || ''; open(); });
  MW()?.getLaunch?.().then(x => { if (x.go) { GO = x.go; open(); } }).catch(() => {});

  let t = 0;
  window.miriW = () => { open(); clearTimeout(t); t = setTimeout(send, 1500); };   // 화면을 먼저 보여 주고 천천히 그려요
  window.miriW.make = make;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) window.miriW(); });
  window.miriW();
})();
