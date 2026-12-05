// 2027ai 2쪽 '강사 소개' 움직이는 사장님 (2026-12-02). 사장님 · 클로드 모형 = 맥 앱 'AI 연구소 책상' ~/Documents/ailab-desk/web/crew.js · acts.js 그대로(import 줄만 뺌).
// 만들기: scratchpad t6/build.py (scenes.js + crew.js + acts.js). three 는 index.html importmap(0.160.0).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const CREW = (() => {
// AI 연구소 책상 · 맥 앱 전용 캐릭터 두 명 (2026-11-18, 문쌤이 보낸 캡처 생김새를 3D 로 다시 만듦)
//  - 사장님: 큰 네모 머리 · 각진 면이 보이는 풍성한 갈색 웨이브 머리(허리까지) · 큰 까만 눈
//            옷 두 벌: work = 베이지 재킷 + 검은 상의 + 통 넓은 검은 바지 + 굽 신발 / pj = 미색 잠옷(작은 무늬)
//  - 클로드: 둥근 모서리 주황 큐브 · 세로로 긴 눈 두 개 · 작은 입 · 짧은 팔 둘 · 다리 넷
// 표정은 얼굴 그림(캔버스)을 바꿔 끼워요: 사장님 open · closed · annoyed · happy / 클로드 normal · happy · sorry
// 모양을 고치려면 이 파일의 숫자(크기 · 색)만 고치면 돼요


const COL = { skin: '#FDF4EE', hair: ['#4b2e20', '#5a3826', '#6a432d', '#3f271b'], jacket: '#d9c7ad', jacketD: '#bfa98b', black: '#1f1d20', pants: '#232126', shoe: '#2c2420',
  pj: '#f1ebdf', pjD: '#ddd2c0', pjDot: '#9fb3c9', claude: '#FF9A62', claudeD: '#FF8448' };
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0, ...o });
const flat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true });
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const rbox = (w, h, d, r, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ───────── 얼굴 그림 ─────────
const bossFace = {};
for (const k of ['open', 'closed', 'annoyed', 'happy']) bossFace[k] = canvasTex(256, 240, (g, W, H) => {
  g.fillStyle = COL.skin; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(242,150,150,.35)'; g.beginPath(); g.ellipse(58, 168, 22, 11, 0, 0, 7); g.ellipse(198, 168, 22, 11, 0, 0, 7); g.fill();
  g.fillStyle = '#141212'; g.strokeStyle = '#141212'; g.lineCap = 'round';
  const eye = (x) => {
    if (k === 'open') { g.beginPath(); g.ellipse(x, 134, 22, 25, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 7, 124, 6, 0, 7); g.fill(); g.fillStyle = '#141212'; }
    if (k === 'closed') { g.lineWidth = 7; g.beginPath(); g.arc(x, 128, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    if (k === 'annoyed') { g.beginPath(); g.ellipse(x, 142, 22, 19, 0, 0, Math.PI); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(x - 28, 140); g.lineTo(x + 28, 140); g.stroke(); }
    if (k === 'happy') { g.lineWidth = 8; g.beginPath(); g.arc(x, 150, 22, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
  };
  eye(78); eye(178);
  g.lineWidth = 4; g.beginPath();
  if (k === 'happy') { g.arc(128, 172, 14, 0.1 * Math.PI, 0.9 * Math.PI); } else { g.moveTo(118, 184); g.lineTo(138, 184); }
  g.strokeStyle = '#8a4a3c'; g.stroke();
});
const claudeFace = {};
for (const k of ['normal', 'happy', 'sorry']) claudeFace[k] = canvasTex(256, 208, (g, W, H) => {
  g.fillStyle = COL.claude; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1b1514'; g.strokeStyle = '#1b1514'; g.lineCap = 'round';
  const rr = (x, y, w, h) => { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, w / 2); g.fill(); };
  if (k === 'normal') { rr(84, 88, 32, 84); rr(172, 88, 32, 84); g.lineWidth = 10; g.beginPath(); g.moveTo(106, 162); g.lineTo(150, 162); g.stroke(); }
  if (k === 'happy') { rr(84, 78, 30, 64); rr(172, 78, 30, 64); g.fillStyle = '#4a1d16'; g.beginPath(); g.moveTo(98, 132); g.quadraticCurveTo(128, 182, 158, 132); g.closePath(); g.fill(); g.fillStyle = '#e8907a'; g.beginPath(); g.ellipse(128, 156, 13, 7, 0, 0, 7); g.fill(); }
  if (k === 'sorry') { g.lineWidth = 12; g.beginPath(); g.moveTo(62, 80); g.lineTo(104, 98); g.moveTo(194, 80); g.lineTo(152, 98); g.stroke(); g.lineWidth = 9; g.beginPath(); g.arc(128, 172, 18, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
});

// 잠옷 천 (미색에 작은 하늘색 무늬)
const pjTex = canvasTex(128, 128, (g, W, H) => { g.fillStyle = COL.pj; g.fillRect(0, 0, W, H); g.fillStyle = COL.pjDot; for (let y = 10; y < H; y += 26) for (let x = (y / 26) % 2 ? 22 : 9; x < W; x += 26) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); } });
pjTex.wrapS = pjTex.wrapT = THREE.RepeatWrapping; pjTex.repeat.set(1.5, 1.5);

// ───────── 사장님 ─────────
// 옷 무늬 (줄무늬 · 체크)
const stripeTex = canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#eef4fb'; g.fillRect(0, 0, W, H); g.fillStyle = '#7fa6d6'; for (let x = 0; x < W; x += 22) g.fillRect(x, 0, 7, H); });
stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping; stripeTex.repeat.set(1.4, 1.4);
const checkTex = canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#f6eeee'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(200,60,70,.55)'; for (let x = 0; x < W; x += 32) { g.fillRect(x, 0, 14, H); g.fillRect(0, x, W, 14); } });
checkTex.wrapS = checkTex.wrapT = THREE.RepeatWrapping; checkTex.repeat.set(1.3, 1.3);

// 한교동 느낌 잠옷 천: 연한 아쿠아에 작은 물고기 무늬 / 아쿠아 · 흰 줄무늬
const fishTex = canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#cfeef3'; g.fillRect(0, 0, W, H); g.fillStyle = '#5fb3c6';
  for (let y = 16; y < H; y += 40) for (let x = (y / 40) % 2 ? 36 : 12; x < W; x += 48) { g.beginPath(); g.ellipse(x, y, 9, 5.5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 7, y); g.lineTo(x + 15, y - 6); g.lineTo(x + 15, y + 6); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 4, y - 1, 1.6, 0, 7); g.fill(); g.fillStyle = '#5fb3c6'; } });
fishTex.wrapS = fishTex.wrapT = THREE.RepeatWrapping; fishTex.repeat.set(1.3, 1.3);
const aquaStripeTex = canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#7cc9d8'; for (let y = 0; y < H; y += 24) g.fillRect(0, y, W, 11); });
aquaStripeTex.wrapS = aquaStripeTex.wrapT = THREE.RepeatWrapping; aquaStripeTex.repeat.set(1, 1.6);

// 🐟 잠옷 무늬: 이 앱만의 물고기 친구 (둥근 몸 · 작은 점 눈 · 웃는 입 · 꼬리) — 기본 그림
//    ~/Pictures/AI 연구소 잠옷 무늬 폴더에 그림(png)을 넣으면 그 그림을 대신 써요 (setPrint)
let PRINT = null;   // 사용자 그림 (Image)
function drawFish(g, cx, cy, r) {
  if (PRINT) { const k = (r * 2.3) / Math.max(PRINT.width, PRINT.height); g.drawImage(PRINT, cx - PRINT.width * k / 2, cy - PRINT.height * k / 2, PRINT.width * k, PRINT.height * k); return; }
  g.save(); g.translate(cx, cy);
  g.fillStyle = '#ffb36b'; g.beginPath(); g.moveTo(r * 0.85, 0); g.lineTo(r * 1.45, -r * 0.55); g.lineTo(r * 1.45, r * 0.55); g.closePath(); g.fill();   // 꼬리
  g.fillStyle = '#ffd08a'; g.beginPath(); g.ellipse(0, 0, r, r * 0.82, 0, 0, 7); g.fill();
  g.fillStyle = '#ffb36b'; g.beginPath(); g.moveTo(-r * 0.2, -r * 0.78); g.quadraticCurveTo(r * 0.15, -r * 1.2, r * 0.45, -r * 0.7); g.closePath(); g.fill();   // 등지느러미
  g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(-r * 0.45, -r * 0.12, r * 0.12, 0, 7); g.fill();
  g.fillStyle = 'rgba(240,120,120,.55)'; g.beginPath(); g.ellipse(-r * 0.4, r * 0.28, r * 0.16, r * 0.09, 0, 0, 7); g.fill();
  g.strokeStyle = '#2a2a2a'; g.lineWidth = r * 0.08; g.lineCap = 'round'; g.beginPath(); g.arc(-r * 0.72, r * 0.08, r * 0.14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  g.restore();
}
const patTex = (bg, accent, bubbles) => canvasTex(160, 160, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H);
  drawFish(g, 40, 44, 17); drawFish(g, 120, 118, 17);
  if (bubbles) { g.strokeStyle = accent; g.lineWidth = 2; [[118, 30, 6], [132, 46, 4], [30, 120, 5], [46, 136, 3.5], [80, 80, 3]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }); }
  else { g.fillStyle = accent; [[118, 36], [36, 118], [80, 80]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }); } });
const chestTex = () => canvasTex(200, 200, (g, W, H) => { g.clearRect(0, 0, W, H); drawFish(g, 100, 104, 62); });
const PJT = {};
function makePJTextures() {
  for (const k in PJT) PJT[k].dispose?.();
  PJT.mint = patTex('#bfe9df', '#ffffff', false); PJT.navy = patTex('#2c3b63', '#9fc8ea', true); PJT.chest = chestTex();
  for (const k of ['mint', 'navy']) { PJT[k].wrapS = PJT[k].wrapT = THREE.RepeatWrapping; PJT[k].repeat.set(1.1, 1.1); }
}
makePJTextures();
function setPrint(img) { PRINT = img; makePJTextures(); }

// 옷 시안: 재킷 1 오버핏 블레이저 · 2 크롭 재킷 + 하이웨이스트 · 3 롱 트렌치 코트 / 잠옷 1 미색 도트 · 2 하늘 줄무늬 셔츠 · 3 회색 맨투맨 + 체크 바지
const OUTFITS = { work: ['잠근 블레이저', '잠근 크롭 재킷 + 하이웨이스트', '롱 트렌치 코트'], pj: ['민트 셔츠 파자마', '화이트 티 + 민트 하프 팬츠', '네이비 긴팔 파자마'] };

// ───────── 사장님 ─────────
function makeBoss(style = { work: 1, pj: 1 }) {
  const root = new THREE.Group(), lift = new THREE.Group(); root.add(lift);
  const rb = (w, h, d, m, r = 0.07) => rbox(w, h, d, Math.min(r, Math.min(w, h, d) / 2 - 0.005), m);   // 클로드처럼 둥근 모서리
  const LEG = 0.62, M = { jacket: std(COL.jacket), jacketD: std(COL.jacketD), black: std(COL.black), pants: std(COL.pants), shoe: std(COL.shoe), skin: std(COL.skin, { emissive: '#FFF1E8', emissiveIntensity: 0.28 }),
    pj: std('#ffffff', { map: pjTex }), pjD: std(COL.pjD), stripe: std('#ffffff', { map: stripeTex }), navy: std('#3b5b8a'), grey: std('#b9bcc2'), greyD: std('#9da1a8'), check: std('#ffffff', { map: checkTex }),
    belt: std('#5a3f2c'), gold: std('#c9a24b'), pinkS: std('#e9b8b5'), whiteS: std('#f4f1ec'),
    fish: std('#ffffff', { map: fishTex }), hgMint: std('#ffffff', { map: PJT.mint }), hgNavy: std('#ffffff', { map: PJT.navy }), mint: std('#9fdccd'), mintD: std('#6cc2ad'), white2: std('#fbfbf8'), navyL: std('#9fc8ea'), aqua: std('#7fc9d9'), aquaL: std('#d6f1f5'), aquaD: std('#4fa6ba'), aquaS: std('#ffffff', { map: aquaStripeTex }), lips: std('#e86a7a') };
  const parts = { work: [], pj: [] };
  const add = (to, mesh, x, y, z, outfit, rz = 0) => { mesh.position.set(x, y, z); mesh.rotation.z = rz; to.add(mesh); if (outfit) parts[outfit].push(mesh); return mesh; };
  const legs = {}, arms = {};
  for (const [k, x] of [['legL', -0.15], ['legR', 0.15]]) { const g = new THREE.Group(); g.position.set(x, LEG, 0); lift.add(g); legs[k] = g; }
  const body = new THREE.Group(); body.position.y = LEG; lift.add(body);
  for (const [k, s] of [['armL', -1], ['armR', 1]]) { const g = new THREE.Group(); g.position.set(s * 0.42, LEG + 0.58, 0); lift.add(g); arms[k] = g; add(g, rb(0.17, 0.15, 0.19, M.skin, 0.06), 0, -0.56, 0); }
  const L = Object.values(legs), A = Object.values(arms);
  // 공통 조각
  const pants = (o, m, w = 0.28, d = 0.33) => L.forEach((g) => add(g, rb(w, LEG - 0.1, d, m), 0, -(LEG - 0.1) / 2, 0, o));
  const shoes = (o, m, h = 0.12, d = 0.42) => L.forEach((g) => add(g, rb(0.3, h, d, m, 0.05), 0, -LEG + h / 2, 0.05, o));
  const sleeves = (o, m, cuff) => A.forEach((g) => { add(g, rb(0.21, 0.52, 0.25, m), 0, -0.26, 0, o); if (cuff) add(g, rb(0.22, 0.07, 0.26, cuff, 0.03), 0, -0.48, 0, o); });
  // 깃: 앞판 안쪽 가장자리에 넓게 눕고, 위로 갈수록 바깥(어깨) 쪽으로 벌어져요 (가운데로 모이지 않게)
  const lapels = (o, m, y = 0.45, x = 0.15) => [-1, 1].forEach((s) => { add(body, rb(0.12, 0.3, 0.035, m, 0.015), s * x, y, 0.218, o, s * -0.28); add(body, rb(0.1, 0.07, 0.035, m, 0.015), s * (x + 0.07), y + 0.11, 0.218, o, s * 0.35); });
  const collarBack = (o, m) => add(body, rb(0.46, 0.08, 0.16, m, 0.03), 0, 0.62, -0.08, o);   // 뒷목 깃
  // 재킷: 뒤판 + 앞판 둘(가운데가 열려 검은 상의가 보여요)
  // 재킷: 뒤판 + 앞판 둘. gap = 가운데 열린 폭 (넓게 열려 안의 검은 상의가 '면'으로 보여요 · 0 이면 여민 코트)
  const jacket = (o, len, gap = 0.3, top = 0.62, mat = M.jacket) => {
    const cy = top - len / 2, w = (0.66 - gap) / 2;
    add(body, rb(0.66, len, 0.2, mat, 0.08), 0, cy, -0.1, o);
    [-1, 1].forEach((s) => add(body, rb(w, len, 0.21, mat, 0.07), s * (gap / 2 + w / 2), cy, 0.1, o));
  };
  // 잠근 재킷 (문쌤 사진처럼): 앞이 닫히고 목 아래 작은 V 로만 검은 상의 · 깃은 V 로 모여 단추에서 만나요 · 단추 둘 · 여밈선
  const closedFront = (o, len, top = 0.62) => {
    add(body, rb(0.24, 0.2, 0.02, M.black, 0.02), 0, top - 0.11, 0.212, o);   // 목 아래 V 안쪽 검은 상의
    [-1, 1].forEach((s) => add(body, rb(0.075, 0.3, 0.035, M.jacketD, 0.015), s * 0.095, top - 0.16, 0.222, o, -s * 0.36));   // V 가장자리를 따라 눕는 깃 (위는 어깨 쪽, 아래는 가운데 단추 쪽)
    [-1, 1].forEach((s) => { const c = add(body, rb(0.24, 0.17, 0.03, M.jacket, 0.02), s * 0.17, top - 0.09, 0.215, o, -s * 0.36); c.renderOrder = 1; });   // V 바깥은 재킷 앞판으로 덮어 V 모양을 또렷하게
    add(body, rb(0.018, len - 0.32, 0.02, M.jacketD, 0.008), 0.02, top - 0.3 - (len - 0.32) / 2, 0.214, o);   // 여밈선
    [0.3, 0.15].filter((y) => y > top - len + 0.06).forEach((y) => add(body, rb(0.05, 0.05, 0.025, M.belt, 0.015), 0.045, y, 0.225, o));   // 단추
  };
  const inner = (o, h = 0.6, y = 0.31) => add(body, rb(0.6, h, 0.36, M.black, 0.07), 0, y, 0, o);   // 안에 입은 검은 상의 (넓게)
  // ── 출근 옷 ──
  if (style.work === 1) {   // 오버핏 블레이저: 엉덩이를 덮는 길이 · 통 넓은 슬랙스 · 로퍼
    // 잠근 블레이저 · 목 부분은 3번 트렌치와 같게: 넓은 깃 사이 검은 상의 + 겹쳐 여민 앞자락
    inner('work', 0.3, 0.47); jacket('work', 0.8, 0.12); lapels('work', M.jacketD, 0.47, 0.12); collarBack('work', M.jacketD); sleeves('work', M.jacket, M.jacketD);
    add(body, rb(0.2, 0.47, 0.02, M.jacket, 0.02), 0.04, 0.115, 0.215, 'work');   // 여민 앞자락 (밑단은 재킷 밑단보다 조금 위에서 끝나 가운데가 튀어나오지 않게)
    add(body, rb(0.66, 0.035, 0.215, M.jacketD, 0.012), 0, -0.165, 0.1, 'work');   // 밑단 한 줄로 나란히
    [0.28, 0.1].forEach((y) => add(body, rb(0.045, 0.045, 0.02, M.belt, 0.012), 0.08, y, 0.228, 'work'));   // 단추
    [-1, 1].forEach((s) => add(body, rb(0.14, 0.035, 0.03, M.jacketD, 0.012), s * 0.2, 0.03, 0.215, 'work'));   // 주머니 덮개
    pants('work', M.pants, 0.29, 0.35); shoes('work', M.shoe, 0.1, 0.42);
  } else if (style.work === 2) {   // 크롭 재킷 + 하이웨이스트 바지 + 벨트 + 앵클부츠
    jacket('work', 0.48, 0); closedFront('work', 0.48); collarBack('work', M.jacketD); sleeves('work', M.jacket);   // 잠근 크롭 재킷
    add(body, rb(0.6, 0.22, 0.36, M.pants, 0.07), 0, 0.07, 0, 'work'); add(body, rb(0.62, 0.05, 0.37, M.belt, 0.02), 0, 0.16, 0, 'work'); add(body, rb(0.07, 0.05, 0.02, M.gold, 0.01), 0, 0.16, 0.19, 'work');
    pants('work', M.pants, 0.29, 0.34); shoes('work', M.black, 0.2, 0.4);
  } else {   // 롱 트렌치 코트: 무릎까지 · 허리띠 · 단추 두 줄 · 슬림 바지 · 앵클부츠
    inner('work', 0.3, 0.47); jacket('work', 1.02, 0.12); lapels('work', M.jacketD, 0.47, 0.12); collarBack('work', M.jacketD); sleeves('work', M.jacket, M.jacketD);
    add(body, rb(0.2, 0.75, 0.02, M.jacket, 0.02), 0.04, 0.0, 0.215, 'work');   // 여민 앞자락 (가운데가 비어 보이지 않게)
    add(body, rb(0.7, 0.07, 0.44, M.jacketD, 0.03), 0, 0.14, 0, 'work');
    [[-0.04, 0.3], [0.12, 0.3], [-0.04, 0.0], [0.12, 0.0]].forEach(([x, y]) => add(body, rb(0.045, 0.045, 0.02, M.belt, 0.012), x, y, 0.228, 'work'));
    pants('work', M.pants, 0.24, 0.3); shoes('work', M.black, 0.18, 0.4);
  }
  // ── 잠옷: 실제 판매 캐릭터 파자마 모양을 바탕으로 (민트 셔츠 · 화이트 티 + 민트 하프 팬츠 · 네이비 긴팔), 무늬 그림은 setPrint 로 바꿀 수 있어요 ──
  const shirtPJ = (mat, pipe, slip) => {   // 깃 · 단추 · 테두리가 있는 긴팔 셔츠 파자마 + 긴바지
    add(body, rb(0.64, 0.62, 0.38, mat, 0.09), 0, 0.31, 0, 'pj');
    [-1, 1].forEach((s) => add(body, rb(0.18, 0.09, 0.03, pipe, 0.025), s * 0.09, 0.575, 0.2, 'pj', s * -0.45));   // 셔츠 깃
    add(body, rb(0.03, 0.56, 0.02, pipe, 0.01), 0.04, 0.29, 0.2, 'pj');   // 앞섶 테두리
    for (let i = 0; i < 3; i++) add(body, rb(0.045, 0.045, 0.02, M.white2, 0.012), -0.03, 0.46 - i * 0.15, 0.21, 'pj');
    add(body, rb(0.14, 0.12, 0.02, pipe, 0.02), -0.17, 0.42, 0.205, 'pj');   // 가슴 주머니 테두리
    add(body, rb(0.12, 0.1, 0.02, mat, 0.02), -0.17, 0.42, 0.212, 'pj');
    sleeves('pj', mat, pipe); pants('pj', mat, 0.28, 0.33); finSlippers(slip, pipe);
  };
  const finSlippers = (m, fin) => L.forEach((g) => { add(g, rb(0.3, 0.12, 0.42, m, 0.05), 0, -LEG + 0.06, 0.05, 'pj'); });
  if (style.pj === 1) shirtPJ(M.hgMint, M.mintD, M.mint);   // 민트 바탕에 작은 무늬 그림 · 진민트 테두리
  else if (style.pj === 2) {   // 화이트 반팔 티(가슴에 큰 그림) + 민트 하프 팬츠 (반팔 · 반바지라 팔다리가 보여요)
    add(body, rb(0.64, 0.62, 0.38, M.white2, 0.09), 0, 0.31, 0, 'pj'); add(body, rb(0.28, 0.05, 0.03, M.mint, 0.02), 0, 0.6, 0.19, 'pj');
    const chest = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshStandardMaterial({ map: PJT.chest, transparent: true, roughness: 0.8 })); add(body, chest, 0, 0.3, 0.192, 'pj');
    A.forEach((g) => { add(g, rb(0.22, 0.2, 0.26, M.white2), 0, -0.1, 0, 'pj'); add(g, rb(0.22, 0.04, 0.27, M.mint, 0.015), 0, -0.2, 0, 'pj'); add(g, rb(0.15, 0.34, 0.17, M.skin, 0.06), 0, -0.36, 0, 'pj'); });
    L.forEach((g) => { add(g, rb(0.29, 0.26, 0.34, M.mint), 0, -0.13, 0, 'pj'); add(g, rb(0.18, LEG - 0.36, 0.2, M.skin, 0.06), 0, -0.26 - (LEG - 0.36) / 2, 0, 'pj'); add(g, rb(0.29, 0.1, 0.4, M.white2, 0.05), 0, -LEG + 0.05, 0.05, 'pj'); });
  } else shirtPJ(M.hgNavy, M.navyL, M.navyL);   // 네이비 바탕에 무늬 그림 · 물방울 · 하늘색 테두리
  // 머리 (목에서 돌아요): 큰 네모 얼굴 + 각진 웨이브 머리
  const head = new THREE.Group(); head.position.y = LEG + 0.62; lift.add(head);
  const faceMat = new THREE.MeshStandardMaterial({ map: bossFace.open, roughness: 0.8, emissive: '#FFFFFF', emissiveMap: bossFace.open, emissiveIntensity: 0.3 });
  const skull = rb(0.86, 0.8, 0.78, M.skin, 0.12); skull.position.y = 0.42; head.add(skull);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.69), faceMat); face.position.set(0, 0.42, 0.391); head.add(face);
  const hair = new THREE.Group(); head.add(hair);
  const lump = (r, x, y, z, i, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), flat(COL.hair[i % COL.hair.length])); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(i * 0.7, i * 1.3, i * 0.4); hair.add(m); };
  // 정수리 · 가르마 앞머리
  [[0, 0.86, -0.02, 0.36, 1.3, 0.55, 1.15], [-0.26, 0.82, 0.18, 0.2, 1, 0.8, 1], [0.27, 0.8, 0.16, 0.2, 1, 0.8, 1], [-0.12, 0.83, 0.32, 0.13, 1.3, 0.6, 0.8], [0.14, 0.82, 0.32, 0.12, 1.2, 0.6, 0.8]]
    .forEach(([x, y, z, r, a, b, c], i) => lump(r, x, y, z, i, a, b, c));
  // 앞머리: 이마 위 머리선 띠 + 가운데 가르마에서 양쪽으로 비스듬히 내려오는 커튼 앞머리 (얼굴 앞 판보다 앞에)
  const HM = flat(COL.hair[1]), HM2 = flat(COL.hair[2]);
  const band = rb(0.9, 0.16, 0.12, HM, 0.05); band.position.set(0, 0.8, 0.36); hair.add(band);
  const cap = rb(0.92, 0.18, 0.84, HM, 0.08); cap.position.set(0, 0.86, -0.02); hair.add(cap);   // 정수리 (파여 보이지 않게)
  for (const s of [-1, 1]) {
    const c1 = rb(0.36, 0.13, 0.1, s < 0 ? HM : HM2, 0.05); c1.position.set(s * 0.2, 0.73, 0.4); c1.rotation.z = s * 0.42; hair.add(c1);   // 가르마에서 내려오는 결
    const c2 = rb(0.2, 0.26, 0.11, s < 0 ? HM2 : HM, 0.05); c2.position.set(s * 0.37, 0.6, 0.38); c2.rotation.z = s * 0.15; hair.add(c2);   // 관자놀이를 덮는 끝
    lump(0.11, s * 0.31, 0.76, 0.38, s > 0 ? 3 : 4, 1.3, 0.8, 0.7);
  }
  // 옆머리 속(빈 곳이 없게): 얼굴 옆 · 귀 높이 · 볼 아래를 두 겹으로 메워요
  for (const s2 of [-1, 1]) for (let i = 0; i < 5; i++) for (const z of [0.16, -0.08, -0.28]) lump(0.17, s2 * 0.46, 0.84 - i * 0.17, z, i * 3 + (z > 0 ? 1 : 2) + (s2 > 0 ? 5 : 0), 1, 1.1, 1);
  for (const s2 of [-1, 1]) { const slab = rb(0.12, 0.72, 0.62, flat(COL.hair[0]), 0.05); slab.position.set(s2 * 0.44, 0.5, -0.05); hair.add(slab); }
  // 옆머리: 얼굴 양옆으로 어깨 아래까지 물결
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) lump(0.2 - i * 0.008, s * (0.48 + (i % 2) * 0.05), 0.68 - i * 0.2, 0.06 - i * 0.02, i + (s > 0 ? 2 : 0), 1, 1.15, 1);
  // 뒷머리: 등을 덮고 허리까지
  for (let row = 0; row < 7; row++) for (let col = -2; col <= 2; col++) lump(0.21, col * 0.19 + (row % 2) * 0.06, 0.8 - row * 0.21, -0.36 - Math.abs(col) * 0.03, row * 5 + col + 7, 1, 1.1, 0.9);
  hair.children.forEach((m) => { m.castShadow = false; });
  function setOutfit(o) { for (const k in parts) parts[k].forEach((m) => (m.visible = k === o)); }
  function setFace(f) { faceMat.map = faceMat.emissiveMap = bossFace[f] || bossFace.open; faceMat.needsUpdate = true; }
  setOutfit('work');
  return { root, lift, body, head, ...legs, ...arms, setOutfit, setFace, height: LEG + 0.62 + 1.05, legLen: LEG };
}

// ───────── 클로드 ─────────
function makeClaude() {
  const root = new THREE.Group(), lift = new THREE.Group(); root.add(lift);
  const M = std(COL.claude, { emissive: '#ff7a3d', emissiveIntensity: 0.12, roughness: 0.55 }), MD = std(COL.claudeD, { emissive: '#ff6a2a', emissiveIntensity: 0.1, roughness: 0.55 });   // 밝고 맑은 주황
  const faceMat = new THREE.MeshStandardMaterial({ map: claudeFace.normal, roughness: 0.55, emissive: '#ff7a3d', emissiveIntensity: 0.12 });
  const BODY = { w: 0.96, h: 0.78, d: 0.74, y: 0.2 + 0.39 };
  const b = rbox(BODY.w, BODY.h, BODY.d, 0.09, M); b.position.y = BODY.y; lift.add(b);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(BODY.w * 0.86, BODY.h * 0.8), faceMat); face.position.set(0, BODY.y, BODY.d / 2 + 0.002); lift.add(face);
  const legs = {};
  [[-0.3, 0.2, 'legL'], [0.3, 0.2, 'legR'], [-0.3, -0.2, 'legL2'], [0.3, -0.2, 'legR2']].forEach(([x, z, k]) => {
    const g = new THREE.Group(); g.position.set(x, 0.22, z); lift.add(g); legs[k] = g;
    const l = rbox(0.16, 0.24, 0.16, 0.04, MD); l.position.y = -0.11; g.add(l);
  });
  const arms = {};
  for (const [k, s] of [['armL', -1], ['armR', 1]]) {
    const g = new THREE.Group(); g.position.set(s * (BODY.w / 2 + 0.02), BODY.y + 0.02, 0); lift.add(g); arms[k] = g;
    const a = rbox(0.14, 0.24, 0.18, 0.05, MD); a.position.set(s * 0.06, -0.08, 0); g.add(a);
  }
  function setFace(f) { faceMat.map = claudeFace[f] || claudeFace.normal; faceMat.needsUpdate = true; }
  return { root, lift, ...legs, ...arms, setFace, setOutfit() {}, height: BODY.y + BODY.h / 2 };
}

return { makeBoss, makeClaude };
})();
const ACT = (() => {
// AI 연구소 책상 · 사장님 출근 시간 활동 (2026-11-18 문쌤이 고른 시안 1~8 · 10, 9번 기지개는 뺐어요)
//  교탁 · 책상 없이 손에 든 물건과 자세만으로 일하는 모습을 보여 줘요
//  ACTS 의 한 칸 = 활동 하나: n 이름 · walk 걸어 다니며 하는지 · near 클로드가 바로 옆에 오는지
//                           items 손에 드는 물건 붙이기 · pose 매 프레임 팔 · 고개 자세 · lines 혼잣말

const pm = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const SILVER = () => pm('#cfd3da', { metalness: 0.3, roughness: 0.4 });

// ── 손에 드는 물건 ──
function mug(col = '#fbfaf6') {
  const g = new THREE.Group(); g.scale.setScalar(1.5);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.15, 16), pm(col)));
  const cof = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.01, 16), pm('#5b3a22')); cof.position.y = 0.07; g.add(cof);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), pm(col)); h.position.x = 0.085; h.rotation.y = Math.PI / 2; g.add(h);
  return g;
}
const screenTex = tex(256, 160, (g, W, H) => { g.fillStyle = '#eef5ff'; g.fillRect(0, 0, W, H); g.fillStyle = '#3d6fd6'; g.fillRect(0, 0, W, 22);
  [40, 70, 55, 95, 80].forEach((v, i) => { g.fillStyle = i === 3 ? '#ff8a4c' : '#8fb2ef'; g.fillRect(28 + i * 42, H - 18 - v, 26, v); }); });
function laptop(open = true) {
  const g = new THREE.Group(); g.scale.setScalar(1.35);
  if (!open) {   // 닫은 노트북: 은색 판 하나 + 위 · 아래 주황 스티커
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.32), SILVER()));
    for (const y of [0.021, -0.021]) { const st = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), pm('#ff8a4c')); st.rotation.x = y > 0 ? -Math.PI / 2 : Math.PI / 2; st.position.set(0.1, y, 0.02); g.add(st); }
    return g;
  }
  const silver = SILVER();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.32), silver));
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.16), pm('#3a3d44')); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.0135, -0.03); g.add(kb);
  const lid = new THREE.Group(); lid.position.set(0, 0.0125, -0.16); g.add(lid);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.018), silver); shell.position.y = 0.15; lid.add(shell);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshBasicMaterial({ map: screenTex })); scr.position.set(0, 0.15, 0.0095); lid.add(scr);
  const st = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), pm('#ff8a4c')); st.position.set(0.1, 0.19, -0.0095); st.rotation.y = Math.PI; lid.add(st);   // 뚜껑 뒤 주황 스티커
  lid.rotation.x = -0.28;
  return g;
}
// 📱 아이폰: 뒷면(카메라 세 개)이 보이게 들어요. 화면은 사장님 쪽
const phoneScr = tex(90, 180, (g, W, H) => { g.fillStyle = '#dff0ff'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff8a4c'; g.fillRect(10, 20, W - 20, 30); g.fillStyle = '#9fb7d6'; for (let y = 64; y < H - 20; y += 22) g.fillRect(10, y, W - 20 - (y % 3) * 10, 12); });
function phone() {
  const g = new THREE.Group(); g.scale.setScalar(2.7);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.158, 0.009), pm('#c9d8ee', { roughness: 0.35 })); g.add(body);   // 연한 파랑
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.081, 0.161, 0.007), pm('#9aa6b8', { metalness: 0.6, roughness: 0.3 })); g.add(rim);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.152), new THREE.MeshBasicMaterial({ map: phoneScr })); s.position.z = -0.0047; s.rotation.y = Math.PI; g.add(s);
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.004), pm('#b3c4de', { roughness: 0.3 })); cam.position.set(-0.019, 0.055, 0.0065); g.add(cam);
  [[-0.027, 0.063], [-0.027, 0.047], [-0.011, 0.055]].forEach(([x, y]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 14), pm('#20242c', { roughness: 0.2 })); l.rotation.x = Math.PI / 2; l.position.set(x, y, 0.0095); g.add(l); });
  return g;
}
function tumbler() {
  const g = new THREE.Group(); g.scale.setScalar(1.35); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.24, 16), pm('#9fdccd')));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 16), pm('#f4f1ec')); cap.position.y = 0.14; g.add(cap); return g;
}
function clipboard() {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.015), pm('#a87a52')));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.34), new THREE.MeshBasicMaterial({ map: tex(128, 168, (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.strokeStyle = '#9aa3b0'; c.lineWidth = 3; for (let y = 34; y < H; y += 22) { c.strokeRect(12, y - 9, 10, 10); c.beginPath(); c.moveTo(30, y - 4); c.lineTo(W - 14, y - 4); c.stroke(); } c.strokeStyle = '#ff8a4c'; c.lineWidth = 4; [34, 56].forEach((y) => { c.beginPath(); c.moveTo(12, y - 5); c.lineTo(17, y); c.lineTo(25, y - 12); c.stroke(); }); }) }));
  p.position.set(0, -0.015, 0.009); g.add(p);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.03), pm('#b9bcc2', { metalness: 0.5 })); clip.position.set(0, 0.19, 0.012); g.add(clip);
  return g;
}
const pen = () => new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.17, 8), pm('#3b5b8a'));
function steam() {
  const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 });
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat.clone()); s.userData.o = i / 4; g.add(s); }
  g.tick = (t) => g.children.forEach((s) => { const k = (t * 0.6 + s.userData.o) % 1; s.position.set(Math.sin(k * 9 + s.userData.o * 6) * 0.03, k * 0.3, 0); s.material.opacity = 0.7 * (1 - k); s.scale.setScalar(0.7 + k); });
  return g;
}

// ── 붙이는 도우미 ──
const CHEST = 0.98;   // 두 손으로 받친 물건 높이 (사장님 몸 안쪽 좌표)
function onArm(obj, arm, y = -0.64, z = 0.08) { arm.add(obj); obj.position.set(0, y, z); obj.userData.arm = arm; return obj; }
function upright(obj) { const a = obj.userData.arm; obj.rotation.x = -a.rotation.x; obj.rotation.z = -a.rotation.z; }
function at(parent, obj, x, y, z, rx = 0, ry = 0, rz = 0) { parent.add(obj); obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); return obj; }

// ── 활동 9가지 (시안 번호 그대로) ──
// pose(B, C, t, moving, s, st): B 사장님 · C 클로드 모형, t 초, moving 걷는 중, s 걸음 흔들림(-0.6~0.6), st = items 가 돌려준 것
// 돌려주는 값 { boss: 표정, claude: 표정 } (없으면 그대로)
const ACTS = {
  coffee: { no: 1, n: '커피 한 잔 들고 서 있기', lines: ['커피 한 잔 하고 하자 ☕', '아, 커피 맛있다.'],
    items(B, C) { const m = onArm(mug(), B.armR); const cm = mug('#fff4ea'); cm.scale.setScalar(1.05); C.armR.add(cm); cm.position.set(0.1, -0.2, 0.08); return { m, cm }; },
    pose(B, C, t, moving, s, { m, cm }) { const sip = !moving && (t % 4) > 2.9; B.armR.rotation.x = sip ? -2.2 : -0.95; B.armR.rotation.z = sip ? -0.35 : -0.1; B.head.rotation.x = sip ? -0.12 : 0; upright(m); C.armR.rotation.x = -0.9; cm.rotation.x = 0.9; return { boss: sip ? 'closed' : null }; } },
  type: { no: 2, n: '노트북 한 팔에 얹고 타자', lines: ['메일 확인해야지…', '공문 정리 좀 하자.', '수업 자료 만들기!'],
    items(B) { return { l: at(B.lift, laptop(), -0.08, CHEST, 0.48, 0, Math.PI, 0.06) }; },
    pose(B, C, t, moving) { B.armL.rotation.set(-1.25, 0, 0.3); B.armR.rotation.set(moving ? -1.25 : -1.4 + Math.sin(t * 18) * 0.06, 0, moving ? -0.35 : -0.55 + Math.sin(t * 7) * 0.08); B.head.rotation.x = 0.2; } },
  laptopWalk: { no: 3, n: '노트북 두 손으로 보며 걷기', walk: true, speed: 0.55, lines: ['이 자료 좀 다시 봐야겠다.', '음… 여기 고쳐야지.'],
    items(B) { return { l: at(B.lift, laptop(), 0, CHEST, 0.48, 0, Math.PI, 0) }; },
    pose(B) { B.armL.rotation.set(-1.25, 0, 0.35); B.armR.rotation.set(-1.25, 0, -0.35); B.head.rotation.x = 0.22; } },
  carry: { no: 4, n: '노트북 끼고 커피 들고 이동', walk: true, speed: 0.75, lines: ['회의 가야지!', '클로드, 따라와~'],
    // 닫은 노트북을 왼팔에 세워 끼고, 앞쪽 끝이 팔 앞으로 비스듬히 튀어나와요
    items(B) { const w = at(B.lift, new THREE.Group(), -0.5, 0.9, 0.08, 0.18, -0.6, 0); at(w, laptop(false), 0, 0, 0.2, Math.PI / 2, 0, Math.PI / 2); return { l: w, m: onArm(mug(), B.armR) }; },
    pose(B, C, t, moving, s, { m }) { B.armL.rotation.set(-0.42, 0, -0.06); B.armR.rotation.set(-0.95, 0, -0.1); upright(m); } },
  phone: { no: 5, n: '휴대폰 보며 걷기', walk: true, speed: 0.45, lines: ['어, 메시지 왔네.', '알림이 많다…'],
    items(B) { return { p: at(B.lift, phone(), 0.1, 1.2, 0.58, -0.25, 0, -0.06) }; },
    pose(B, C, t, moving, s) { B.armR.rotation.set(-1.5, 0, -0.5); B.armL.rotation.set(-s * 0.6, 0, 0); B.head.rotation.x = 0.26; return { boss: (t % 6) > 4.8 ? 'happy' : null }; } },
  clip: { no: 6, n: '클립보드에 체크하기', lines: ['이건 했고… 이것도 했고.', '오늘 할 일 체크!'],
    items(B) { return { cb: at(B.lift, clipboard(), -0.05, CHEST + 0.05, 0.5, -1.05), pn: onArm(pen(), B.armR, -0.66, 0.12) }; },
    pose(B, C, t, moving, s, { pn }) { B.armL.rotation.set(-1.2, 0, 0.25); B.armR.rotation.set(-1.3 + Math.sin(t * 9) * 0.05, 0, -0.42 + Math.sin(t * 4.5) * 0.06); pn.rotation.set(0.6, 0, 0.3); B.head.rotation.x = 0.2; } },
  wave: { no: 7, n: '텀블러 들고 손 흔들기', near: true, lines: ['클로드, 안녕~', '오늘도 잘 부탁해!'],
    items(B) { return { tm: onArm(tumbler(), B.armL, -0.62, 0.08) }; },
    pose(B, C, t, moving, s, { tm }) { B.armL.rotation.set(-0.8, 0, 0.05); upright(tm); if (!moving) { B.armR.rotation.set(-0.3, 0, 2.55 + Math.sin(t * 8) * 0.28); C.armL.rotation.set(0, 0, -2.2 + Math.sin(t * 8 + 1) * 0.3); } return { boss: 'happy', claude: 'happy' }; } },
  show: { no: 8, n: '클로드에게 화면 보여 주기', near: true, lines: ['클로드, 이것 봐 봐!', '이거 어때?'],
    items(B) { return { l: at(B.lift, laptop(), 0, CHEST + 0.02, 0.5) }; },
    pose(B, C, t, moving) { B.armL.rotation.set(-1.25, 0, 0.35); B.armR.rotation.set(-1.25, 0, -0.35); if (!moving) C.lift.position.y = Math.max(0, Math.sin(t * 6)) * 0.12; return { boss: (t % 3) > 1.5 ? 'happy' : null, claude: 'happy' }; } },
  blow: { no: 10, n: '두 손으로 머그 감싸고 후후', lines: ['앗 뜨거… 후후.', '잠깐 쉬어 가자.'],
    items(B) { const m = at(B.lift, mug('#f6d9c9'), 0, 1.2, 0.52); const sm = at(B.lift, steam(), 0, 1.36, 0.52); return { m, sm }; },
    pose(B, C, t, moving, s, { sm }) { B.armL.rotation.set(-1.45, 0, 0.72); B.armR.rotation.set(-1.45, 0, -0.72); B.head.rotation.x = 0.06; sm.tick(t); return { boss: (t % 5) > 3.2 ? 'closed' : null }; } },
};
// 물건 떼기 + 팔 · 고개 원래대로
function clearAct(B, C, st) {
  if (st) for (const k in st) { const o = st[k]; o.parent && o.parent.remove(o); }
  for (const c of [B, C]) { for (const k of ['armL', 'armR']) if (c[k]) c[k].rotation.set(0, 0, 0); if (c.head) c.head.rotation.x = 0; }
}

return { mug };
})();
// ───────── 2027ai 2쪽 '강사 소개' 왼쪽 상자: 움직이는 사장님 네 장면 (2026-12-02 문쌤: 2번 바이브코딩이 메인, ‹ › 로 넘겨 보기) ─────────
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const rb = (w, h, d, r, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
function blob(r = 0.75, op = 0.12) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: 0x23305a, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; return m; }
const FACE = new WeakMap();
function face(B, want, t) { const f = want || ((t % 3.6) > 3.45 ? 'closed' : 'open'); if (FACE.get(B) !== f) { FACE.set(B, f); B.setFace(f); } }
function walkPose(B, ph, k = 1) { const s = Math.sin(ph) * 0.6 * k; B.legL.rotation.x = s; B.legR.rotation.x = -s; B.armL.rotation.set(-s * 0.8, 0, 0); B.armR.rotation.set(s * 0.8, 0, 0); B.lift.position.y = Math.abs(Math.cos(ph)) * 0.05 * k; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function newScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa0a8, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(3, 8, 6); scene.add(sun);
  return scene;
}
const bubble = (html) => { const b = document.createElement('div'); b.className = 'bub'; b.innerHTML = html; return b; };

// 검정 노트북 (문쌤 노트북) + 맥 미니
function blackLaptop() {
  const g = new THREE.Group(); g.scale.setScalar(1.35);
  const body = std('#2a2c31', { roughness: 0.45, metalness: 0.2 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.32), body));
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.16), std('#141519')); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.0135, -0.03); g.add(kb);
  const lid = new THREE.Group(); lid.position.set(0, 0.0125, -0.16); g.add(lid);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.018), body); shell.position.y = 0.15; lid.add(shell);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshBasicMaterial({ map: canvasTex(256, 160, (c, W, H) => {
    c.fillStyle = '#1E2230'; c.fillRect(0, 0, W, H);
    [[16, 90, '#FF8A4C'], [30, 140, '#9DB7E8'], [30, 110, '#9DB7E8'], [16, 70, '#E6E8EC'], [30, 150, '#9DB7E8'], [44, 96, '#9DB7E8'], [16, 60, '#FF8A4C']].forEach(([x, w, col], i) => { c.fillStyle = col; c.fillRect(x, 18 + i * 19, w, 9); });
  }) }));
  scr.position.set(0, 0.15, 0.0095); lid.add(scr);
  lid.rotation.x = -0.28;
  return g;
}
function macMini() {
  const g = new THREE.Group();
  const box = rb(0.5, 0.15, 0.5, 0.06, std('#D9DCE1', { roughness: 0.35, metalness: 0.35 })); box.position.y = 0.075; g.add(box);
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), new THREE.MeshBasicMaterial({ color: '#E8F3FF' })); led.position.set(0.17, 0.07, 0.251); g.add(led);
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.012), new THREE.MeshBasicMaterial({ color: '#9AA0A8' })); slot.position.set(-0.12, 0.07, 0.251); g.add(slot);
  return g;
}

// ① 바이브코딩 중 (메인): 책상 · 검정 노트북 · 맥 미니, 말 조각이 톡톡, 옆에 클로드
function vibe(st) {
  const B = CREW.makeBoss({ work: 1, pj: 1 }); st.scene.add(B.root);
  B.lift.position.y = -0.07; B.legL.rotation.x = B.legR.rotation.x = -1.45;
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.48, 24), std('#3A3D44')); stool.position.set(0, 0.24, -0.05); st.scene.add(stool);
  const wood = std('#E9CFA8'), woodD = std('#D7B98E');
  const top = rb(2.5, 0.09, 0.95, 0.035, wood); top.position.set(0, 0.92, 0.62); st.scene.add(top);
  const panel = rb(2.4, 0.88, 0.07, 0.03, std('#FFF7EC')); panel.position.set(0, 0.44, 1.04); st.scene.add(panel);
  const kick = rb(2.4, 0.06, 0.08, 0.02, woodD); kick.position.set(0, 0.84, 1.05); st.scene.add(kick);
  const lt = blackLaptop(); lt.position.set(-0.12, 0.965, 0.66); lt.rotation.y = Math.PI; st.scene.add(lt);
  const mm = macMini(); mm.position.set(0.8, 0.965, 0.6); mm.rotation.y = -0.25; st.scene.add(mm);
  const mug = ACT.mug('#FFFFFF'); mug.position.set(0.8, 1.23, 0.66); st.scene.add(mug);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.2, 18), std('#F4EEE4')); pot.position.set(-0.95, 1.06, 0.55); st.scene.add(pot);
  [[0, 0.3, 0, 0.17], [-0.1, 0.24, 0.05, 0.12], [0.1, 0.25, -0.02, 0.13], [0.02, 0.42, 0.02, 0.11]].forEach(([x, y, z, r]) => { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), new THREE.MeshStandardMaterial({ color: '#5E9C76', flatShading: true, roughness: 0.8 })); l.position.set(-0.95 + x, 0.96 + y, 0.55 + z); st.scene.add(l); });
  const C = CREW.makeClaude(); C.root.scale.setScalar(0.66); C.root.position.set(1.28, 0, 1.2); C.root.rotation.y = -0.45; st.scene.add(C.root);
  const sh = blob(0.5, 0.1); sh.position.set(1.28, 0.004, 1.2); st.scene.add(sh);
  const WORDS = window.BOSS_WORDS || ['&lt;/&gt;', 'index.html', '시안 3개 보여줘', '글자 귀엽게!', '롤스 기출문제', '푸쉬해줘', '배포 완료'];
  let nextChip = 0.4, n = 0, cheer = -9;
  return (t) => {
    const look = (t % 7) > 5.4;
    B.armL.rotation.set(-1.32 + (look ? 0 : Math.sin(t * 17) * 0.07), 0, 0.22);
    B.armR.rotation.set(-1.32 + (look ? 0 : Math.sin(t * 17 + 2.1) * 0.07), 0, -0.22);
    B.head.rotation.x = lerp(B.head.rotation.x, look ? -0.05 : 0.17, 0.12);
    B.head.rotation.z = look ? 0.08 : 0;
    face(B, look ? 'happy' : null, t);
    if (t > nextChip) {
      nextChip = t + 0.95; const w = WORDS[n++ % WORDS.length], last = n % WORDS.length === 0;
      const el = document.createElement('span'); el.className = 'chip' + (last ? ' pt' : ''); el.innerHTML = w; st.ov.append(el);
      const [x, y] = st.xy((n % 2 ? -1.12 : 1.02) + (n % 3) * 0.08, 1.5 + (n % 3) * 0.12, 0.9); el.style.left = x + 'px'; el.style.top = y + 'px';
      setTimeout(() => el.remove(), 2700); if (last) cheer = t;
    }
    const k = t - cheer, hop = k < 1.4 ? Math.abs(Math.sin(k * Math.PI / 0.47)) * 0.22 : 0;
    C.lift.position.y = hop + Math.sin(t * 2.4) * 0.02;
    C.armL.rotation.z = k < 1.4 ? -2.2 + Math.sin(t * 9) * 0.3 : -0.1; C.armR.rotation.z = k < 1.4 ? 2.2 - Math.sin(t * 9) * 0.3 : 0.1;
    C.setFace(k < 1.6 ? 'happy' : 'normal');
  };
}
// ② 인사하는 중: 둥근 받침 위에서 손 흔들기
function hello(st) {
  const B = CREW.makeBoss({ work: 1, pj: 1 }); st.scene.add(B.root);
  const turn = new THREE.Group(); st.scene.add(turn);
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.34, 0.16, 56), std('#ffffff')); disk.position.y = -0.08; turn.add(disk);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.045, 10, 72), std('#FF6B2C')); ring.rotation.x = Math.PI / 2; ring.position.y = -0.02; turn.add(ring);
  turn.add(blob(0.62, 0.1));
  const bub = bubble('안녕하세요<em>!</em>'); st.ov.append(bub);
  return (t) => {
    const c = t % 6.5, waving = c < 3.6;
    turn.rotation.y = B.root.rotation.y = -0.2 + Math.sin(t * 0.45) * 0.45;
    B.armR.rotation.set(waving ? 0.6 : 0, 0, waving ? 2.4 + Math.sin(t * 8) * 0.26 : 0.05 + Math.sin(t * 1.7) * 0.03);
    B.armL.rotation.set(waving ? -0.15 : 0, 0, -0.05 - Math.sin(t * 1.7) * 0.03);
    B.lift.position.y = c < 0.45 ? Math.sin(c / 0.45 * Math.PI) * 0.16 : Math.sin(t * 1.7) * 0.015;
    B.head.rotation.z = waving ? Math.sin(t * 2.2) * 0.07 : Math.sin(t * 0.9) * 0.03;
    face(B, waving ? 'happy' : null, t);
    bub.classList.toggle('on', waving); st.pin(bub, 0.15, 2.62, 0);
  };
}
// ③ 강의하는 중: 발표 화면 앞으로 걸어와 지시봉으로 가리키기
function lecture(st) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), std('#DCE9F8', { roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.z = 0.5; st.scene.add(floor);
  const board = new THREE.Group(); board.position.set(-1.1, 0, -0.7); board.rotation.y = 0.28; st.scene.add(board);
  const fr = rb(2.3, 1.5, 0.1, 0.07, std('#26282D')); fr.position.y = 1.85; board.add(fr);
  const tex = canvasTex(640, 400, (g, W, H) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#D9DCE0'; g.fillRect(0, 0, W, 34);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(22 + i * 22, 17, 7, 0, 7); g.fill(); });
    g.strokeStyle = '#D5D9DF'; g.lineWidth = 6; g.beginPath(); g.roundRect(30, 56, W - 60, 64, 32); g.stroke();
    g.font = '700 36px SBAggro, Pretendard'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#FF6B2C'; g.fillText('바이브코딩', W / 2 - 52, 90); g.fillStyle = '#232A35'; g.fillText('이란?', W / 2 + 92, 90);
    [210, 260, 310].forEach((y, i) => { g.fillStyle = i ? '#232A35' : '#FF6B2C'; g.beginPath(); g.roundRect(56, y - 18, 36, 36, 9); g.fill(); g.fillStyle = '#D5DAE2'; g.beginPath(); g.roundRect(108, y - 9, [300, 240, 270][i], 18, 9); g.fill(); });
    g.strokeStyle = '#232A35'; g.lineWidth = 5; g.beginPath(); g.roundRect(450, 196, 140, 130, 14); g.stroke();
    g.fillStyle = '#232A35'; g.font = '700 26px SBAggro, Pretendard'; g.fillText('웹앱', 520, 262);
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.31), new THREE.MeshBasicMaterial({ map: tex })); scr.position.set(0, 1.85, 0.052); board.add(scr);
  [-0.7, 0.7].forEach((x) => { const leg = rb(0.08, 1.15, 0.08, 0.03, std('#9AA3B0')); leg.position.set(x, 0.55, -0.04); board.add(leg); });
  const spot = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.16, 32), new THREE.MeshBasicMaterial({ color: '#FF6B2C', transparent: true })); spot.position.set(0.82, 1.58, 0.06); board.add(spot);
  const B = CREW.makeBoss({ work: 1, pj: 1 }); st.scene.add(B.root);
  const sh = blob(0.6, 0.12); st.scene.add(sh);
  const stick = new THREE.Group(); B.armL.add(stick); stick.position.set(0, -0.6, 0.04);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.8, 10), std('#3A3D44')); rod.position.y = -0.4; stick.add(rod);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), std('#FF6B2C')); tip.position.y = -0.82; stick.add(tip);
  const bub = bubble('이렇게 <em>만들어요!</em>'); st.ov.append(bub);
  const X0 = 1.7, X1 = 0.55; let yaw = -0.75, ph = 0, last = 0;
  return (t) => {
    if (t < last) last = t; const dt = Math.min(0.05, Math.max(0, t - last)); last = t;
    // 처음 한 번만 걸어 들어오고, 그 뒤로는 화면 앞에 서서 가리키기를 되풀이해요 (밖으로 나가지 않음, 2026-12-04)
    const c = t < 2.4 ? t : 2.4 + ((t - 2.4) % 4.6);
    let x, want, walking = false, point = false;
    if (c < 2.4) { x = lerp(X0, X1, c / 2.4); want = -0.85; walking = true; }
    else { x = X1; want = -0.32; point = c > 2.7 && c < 6.2; }
    yaw = lerp(yaw, want, Math.min(1, dt * 7)); B.root.rotation.y = yaw; B.root.position.x = x; sh.position.x = x;
    if (walking) { ph += dt * 8.5; walkPose(B, ph); } else { walkPose(B, ph, 0); }
    stick.visible = point && c > 2.85; spot.visible = point; spot.material.opacity = 0.55 + Math.sin(t * 8) * 0.4; spot.scale.setScalar(1 + Math.sin(t * 8) * 0.15);
    if (point) { const k = ease((c - 2.7) / 0.4); B.armL.rotation.set(-0.55 * k, 0.1 * k, -2.0 * k + Math.sin(t * 6) * 0.05 * k); B.armR.rotation.set(0, 0, 0.06); B.head.rotation.y = -0.25 * k; }
    else B.head.rotation.y = lerp(B.head.rotation.y, 0, 0.15);
    face(B, point ? 'happy' : null, t);
    bub.classList.toggle('on', point && c > 3.1); st.pin(bub, x + 0.35, 2.68, 0);
  };
}
// ④ 배지 자랑 중: 시상대에서 두 배지를 하나씩 번쩍
function badges(st, opt) {
  const tl = new THREE.TextureLoader();
  const bt = (src) => { const t = tl.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const pod = rb(2.1, 0.34, 1.3, 0.08, std('#FFFFFF')); pod.position.y = 0.17; st.scene.add(pod);
  const podT = rb(2.14, 0.06, 1.34, 0.03, std('#FF6B2C')); podT.position.y = 0.33; st.scene.add(podT);
  const B = CREW.makeBoss({ work: 1, pj: 1 }); B.root.position.y = 0.36; st.scene.add(B.root);
  const mk = (src) => { const g = new THREE.Group(); const back = rb(0.7, 0.66, 0.05, 0.06, std('#ffffff')); g.add(back); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.6), new THREE.MeshBasicMaterial({ map: bt(src), transparent: true })); p.position.z = 0.03; g.add(p); return g; };
  const bl = mk(opt.badgeA), br = mk(opt.badgeB); bl.scale.setScalar(1.2); br.scale.setScalar(1.2);
  B.armL.add(bl); B.armR.add(br); bl.rotation.order = br.rotation.order = 'ZYX'; bl.position.set(0, -0.7, 0.16); br.position.set(0, -0.7, 0.16);
  const COLS = ['#FF6B2C', '#232A35', '#FFFFFF', '#3A86F0'];
  const conf = []; for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.12), new THREE.MeshBasicMaterial({ color: COLS[i % COLS.length], side: THREE.DoubleSide })); m.userData = { x: (Math.random() - 0.5) * 4.6, z: (Math.random() - 0.5) * 1.6, y0: Math.random() * 4.4, v: 0.5 + Math.random() * 0.5, w: 1 + Math.random() * 2, s: Math.random() * 6 }; st.scene.add(m); conf.push(m); }
  const bub = bubble('디지털 배지 <em>2개!</em>'); st.ov.append(bub);
  const cur = { lx: -1.25, lz: 0.3, rx: -1.25, rz: -0.3 }; let last = 0;
  return (t) => {
    const dt = Math.min(0.05, Math.max(0, t - last)); last = t; const c = t % 7;
    let L = [-1.25, 0.3], R = [-1.25, -0.3], hop = 0, f = 'happy', both = false;
    if (c < 1.6) f = null;
    else if (c < 3.0) L = [-2.3, -0.9];
    else if (c < 4.4) R = [-2.3, 0.9];
    else { L = [-2.35, -0.95]; R = [-2.35, 0.95]; both = true; hop = Math.abs(Math.sin((c - 4.4) * Math.PI / 0.62)) * 0.2; }
    const k = Math.min(1, dt * 7);
    cur.lx = lerp(cur.lx, L[0], k); cur.lz = lerp(cur.lz, L[1], k); cur.rx = lerp(cur.rx, R[0], k); cur.rz = lerp(cur.rz, R[1], k);
    B.armL.rotation.set(cur.lx, 0, cur.lz); B.armR.rotation.set(cur.rx, 0, cur.rz);
    for (const [b, a] of [[bl, B.armL], [br, B.armR]]) { b.rotation.x = -a.rotation.x; b.rotation.z = -a.rotation.z; }
    B.lift.position.y = hop + (both ? 0 : Math.sin(t * 1.8) * 0.015);
    B.head.rotation.z = c >= 1.6 && c < 3 ? -0.08 : c >= 3 && c < 4.4 ? 0.08 : 0;
    face(B, f, t);
    for (const m of conf) { const u = m.userData; const y = 4.2 - ((u.y0 + t * u.v) % 4.4); m.position.set(u.x + Math.sin(t * u.w + u.s) * 0.18, y, u.z); m.rotation.set(t * u.w + u.s, t * 1.3 + u.s, u.s); }
    bub.classList.toggle('on', both); st.pin(bub, 0, 3.05, 0);
  };
}

export const VERS = [
  { n: '인사하는 중', f: hello, pos: [0, 1.65, 7.0], look: [0, 1.18, 0], bg: 'radial-gradient(120% 90% at 50% 30%,#FFFFFF 0,#EEF4FB 60%,#DFE9F5 100%)' },
  { n: '바이브코딩 중', f: vibe, pos: [0.1, 2.3, 7.4], look: [0.1, 1.24, 0.4], bg: 'linear-gradient(#FBF8F2 0,#FBF8F2 64%,#EFE6D6 64%,#EFE6D6 100%)' },
  { n: '강의하는 중', f: lecture, pos: [-0.2, 1.95, 9.0], look: [-0.2, 1.35, 0], bg: 'linear-gradient(#EEF4FB,#F8FAFD 62%)' },
  { n: '배지 자랑 중', f: badges, pos: [0, 2.0, 8.6], look: [0, 1.65, 0], bg: 'radial-gradient(110% 85% at 50% 35%,#FFFFFF 0,#F6F3EE 70%,#ECE6DC 100%)' },
];
let IDX = 0;
// box 안: canvas · .ov(말풍선) · .bnm(이름) — 하나의 렌더러로 지금 장면만 그려요
export function mount(box, opt = {}) {
  const cv = box.querySelector('canvas'), ov = box.querySelector('.ov'), nm = box.querySelector('.bnm');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const built = [];
  let st = null, upd = null, raf = 0, alive = true, T0 = performance.now();
  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; r.setSize(w, h, false); if (st) { st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); } };
  function show(i) {
    IDX = (i + VERS.length) % VERS.length; const v = VERS[IDX];
    built.forEach((b) => b && (b.layer.style.display = 'none'));
    if (!built[IDX]) {
      const layer = document.createElement('div'); layer.className = 'ovl'; ov.append(layer);
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100); cam.position.set(...v.pos); cam.lookAt(...v.look);
      const s = { scene: newScene(), cam, box, ov: layer, layer };
      s.xy = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(s.cam); return [(p.x + 1) / 2 * box.clientWidth, (1 - p.y) / 2 * box.clientHeight]; };
      s.pin = (el, x, y, z) => { const [a, b] = s.xy(x, y, z); el.style.left = a + 'px'; el.style.top = b + 'px'; };
      s.upd = v.f(s, opt); built[IDX] = s;
    }
    st = built[IDX]; upd = st.upd; st.layer.style.display = '';
    box.style.background = v.bg; if (nm) nm.textContent = v.n;
    box.querySelectorAll('.bdot i').forEach((d, k) => d.classList.toggle('on', k === IDX));
    T0 = performance.now(); size();
  }
  function loop(now) {
    if (!alive) return;
    if (!box.isConnected) { destroy(); return; }
    try { upd((now - T0) / 1000); r.render(st.scene, st.cam); } catch (e) { console.warn(e); }
    raf = requestAnimationFrame(loop);
  }
  const ro = new ResizeObserver(size); ro.observe(box);
  function destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); try { r.dispose(); r.forceContextLoss(); } catch {} }
  show(opt.start ?? IDX); raf = requestAnimationFrame(loop);
  return { step: (d) => show(IDX + d), go: show, destroy, get idx() { return IDX; } };
}

// ───────── 2027ai '깃허브는 내 웹앱 도화지' 쪽 배우 (2026-12-04 문쌤: 사장님은 2쪽과 똑같이 · 왼쪽 보기, 클로드도 매끈한 3D) ─────────
// box 안에 투명 캔버스 하나, 캐릭터 하나. set({ walk, yaw, arms: null|'up'|'give'|'paste', face }) 로 자세만 바꿔요
export function mountActor(box, who) {
  const cv = document.createElement('canvas'); cv.className = 'gp-cv'; box.append(cv);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = newScene(), boss = who === 'boss';
  const A = boss ? CREW.makeBoss({ work: 1, pj: 1 }) : CREW.makeClaude(); scene.add(A.root);
  const sh = blob(boss ? 0.5 : 0.62, 0.1); scene.add(sh);
  const H = A.height * (boss ? 1.22 : 1.7), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const st = { walk: false, yaw: boss ? -0.55 : 0.45, arms: null, face: null };
  let raf = 0, alive = true, last = 0, ph = 0, yaw = st.yaw, aL = [0, 0, 0], aR = [0, 0, 0];
  const size = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; r.setSize(w, h, false);
    cam.aspect = w / h; const d = (H / 2) / Math.tan((26 / 2) * Math.PI / 180);
    const cx = 0; cam.position.set(cx, H * 0.52, d); cam.lookAt(cx, H * 0.46, 0); cam.updateProjectionMatrix();
  };
  const want = () => {
    if (st.arms === 'up') return boss ? [[-3.0, 0, 0.3], [-3.0, 0, -0.3]] : [[0, 0, -2.5], [0, 0, 2.5]];
    if (st.arms === 'give') return boss ? [[-1.35, 0, 0.25], [-1.35, 0, -0.25]] : [[-1.2, 0, 0], [-1.2, 0, 0]];
    if (st.arms === 'paste') return boss ? [[-2.75, 0, 0.15], [-2.75, 0, -0.15]] : [[-1.2, 0, 0], [-1.2, 0, 0]];
    return null;
  };
  function loop(now) {
    if (!alive) return;
    if (!box.isConnected) { destroy(); return; }
    const t = now / 1000, dt = Math.min(0.05, Math.max(0, t - (last || t))); last = t;
    yaw += (st.yaw - yaw) * Math.min(1, dt * 6); A.root.rotation.y = yaw;
    if (st.walk) { ph += dt * (boss ? 9 : 14); walkPose(A, ph); if (!boss) { A.legL2.rotation.x = -A.legL.rotation.x; A.legR2.rotation.x = -A.legR.rotation.x; } }
    else { walkPose(A, ph, 0); if (!boss) { A.legL2.rotation.x = 0; A.legR2.rotation.x = 0; } A.lift.position.y = Math.sin(t * 2) * 0.012; }
    const w = want();
    if (w) { const k = Math.min(1, dt * 9); aL = aL.map((v, i) => lerp(v, w[0][i], k)); aR = aR.map((v, i) => lerp(v, w[1][i], k)); }
    else if (!st.walk) { const k = Math.min(1, dt * 9); aL = aL.map((v) => lerp(v, 0, k)); aR = aR.map((v) => lerp(v, 0, k)); }
    if (w || !st.walk) { A.armL.rotation.set(...aL); A.armR.rotation.set(...aR); }
    else { aL = [A.armL.rotation.x, 0, 0]; aR = [A.armR.rotation.x, 0, 0]; }
    if (st.arms === 'up' && !boss) A.lift.position.y = Math.max(0, Math.sin(t * 9)) * 0.1;
    if (st.arms === 'wave1') { const s = Math.sin(t * 6); A.armR.rotation.set(-0.3, 0, 2.55 + s * 0.28); A.armL.rotation.set(0, 0, 0); }   /* 교안: 한 손만 옆으로 들어 흔들기 */
    if (st.arms === 'wave') { const s = Math.sin(t * 7); if (boss) { A.armR.rotation.set(0, 0, 1.95 + s * 0.45); A.armL.rotation.set(0, 0, -1.95 + s * 0.45); } else { A.armL.rotation.set(0, 0, -1.9 + s * 0.5); A.armR.rotation.set(0, 0, 1.9 + s * 0.5); A.lift.position.y = Math.max(0, Math.sin(t * 7)) * 0.05; } }   /* 손 흔들기 (2026-12-05 59쪽) */
    if (boss) face(A, st.face, t); else { const f = st.face || 'normal'; if (FACE.get(A) !== f) { FACE.set(A, f); A.setFace(f); } }
    try { r.render(scene, cam); } catch (e) { console.warn(e); }
    raf = requestAnimationFrame(loop);
  }
  const ro = new ResizeObserver(size); ro.observe(cv);
  function destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); try { r.dispose(); r.forceContextLoss(); } catch {} cv.remove(); }
  size(); raf = requestAnimationFrame(loop);
  return { set(o) { Object.assign(st, o); }, destroy };
}
