// 🧑‍🏫 진불동 표지 · 관리자 미리 보기: 블록 캐릭터 선생님들이 차례로 손 흔들고 다 같이 합장 인사 (2026-12-03 문쌤)
// 캐릭터 코드는 큰법당 템플스테이(templestay.site)의 avatar.js · blocky.js · data.js 를 그대로 복사해 썼어요 (저장소 vaca-at/templestay, 2026-12-03)
// 선생님 설정(이름 · 머리 · 옷 · 남녀 · 피부 · 체형)은 관리자 화면에서 고르고, 사진 목록(jinbuldong/album.json)의 team 에 저장해요
import * as THREE from 'three';
import { Avatar } from './avatar.js?v=20261211c';   // 파일 버전: meta 를 고치면 index.html 과 meta/*.js 의 ?v= 를 함께 올려요
import { SKIN_TONES, CHAR_TYPES, OUTFITS, BODIES, hairName } from './data.js?v=20261211c';

/* 관리자 화면에서 고르는 목록 (종교 옷 · 마법사 옷은 빼요) */
/* 진불동에만 더한 머리 (2026-12-06): id 앞 'x:' — 머리 모양만 바꾸고 머리색은 type 을 따라요 */
const XHAIR = { 'x:permbob': { type: 'planner', style: 'permbob', name: '조금 긴 단발 파마 (갈색)' }, 'x:permbobk': { type: 'moral', style: 'permbob', name: '조금 긴 단발 파마 (까만)' },
  'x:halfup': { type: 'moral', style: 'halfup', name: '반묶음 파마 (까만)' }, 'x:sidebob': { type: 'moral', style: 'sidebob', name: '옆 가르마 어깨 단발 (까만)' }, 'x:bobk': { type: 'moral', style: 'bob', name: '턱 길이 단발 (까만)' },
  'x:longk': { type: 'moral', style: 'longstraight', name: '긴 생머리 (까만)' }, 'x:bowlk': { type: 'moral', style: 'bowl', name: '앞머리 있는 짧은 머리 (까만)' }, 'x:wavebob': { type: 'moral', style: 'wavebob', name: '자연스러운 웨이브 단발 (까만)' }, 'x:ponyk': { type: 'moral', style: 'tiedback', name: '뒤로 낮게 묶은 머리 (까만)' }, 'x:softbob': { type: 'moral', style: 'softbob', name: '풍성한 턱선 단발 (까만)' }, 'x:softlob': { type: 'moral', style: 'softlob', name: '풍성한 어깨 단발 (까만)' }, 'x:halfupb': { type: 'planner', style: 'halfup', name: '반묶음 파마 (갈색)' } };
export const HAIRS = CHAR_TYPES.map((t) => ({ id: t.id, f: hairName(t, 'f'), m: hairName(t, 'm') }))
  .concat(Object.entries(XHAIR).map(([id, x]) => ({ id, f: x.name, m: x.name })));
export const ACCS = [{ id: 'none', name: '안경 없음' }, { id: 'hornglasses', name: '뿔테 안경' }, { id: 'blackhorn', name: '검정 얇은 뿔테' }, { id: 'thinglasses', name: '가는 테 안경' }, { id: 'sunglasses', name: '선글라스' }, { id: 'roundglasses', name: '동그란 안경' }];
export const CLOTHES = ['redknit', 'redsoft_1', 'redsoft_2', 'redsoft_3', 'cardired_a', 'cardired_b', 'cardired_c', 'cardired', 'cardigreen', 'leopardcoat', 'blacktee', 'blackcollar', 'trench', 'leatherjacket', 'bluejacket', 'blackdress', 'wear_moral', 'wear_appteacher', 'wear_beige', 'wear_planner', 'wear_knitdev', 'wear_tycoon', 'wear_hoodie', 'wear_trainee', 'hanbok', 'saehanbok', 'durumagi', 'puffer', 'overalls', 'track', 'hiking']
  .map((id) => OUTFITS.find((o) => o.id === id)).filter(Boolean).map((o) => ({ id: o.id, name: o.name }));
export const SKINS = SKIN_TONES;
export const BODY_LIST = ['jb_a', 'jb_b', 'jb_c', 'base', 'veryslim', 'slim', 'tallslim', 'mslim', 'mtall', 'roundface', 'shortish', 'round', 'tall', 'bigtall', 'sturdy', 'petite', 'teen'].map((id) => BODIES.find((b) => b.id === id)).filter(Boolean).map((b) => ({ id: b.id, name: b.label }));
export const MAX = 10;

/* 처음 모습 7명 (2026-12-06 문쌤, 왼쪽부터 고문 허웅 · 총무 김희선 · 감사 신은혜 · 회장 방유선 · 총무 형소원 · 진행 김진우 · 간사 문선영)
   문쌤 "선생님들이 보면 기분 나쁠 것 같아, 신은혜 선생님만 잘 그림" → 동그란 · 작은 · 듬직한 체형은 쓰지 않고 모두 날씬하게, 사람은 옷 · 머리 · 안경으로 알아보게 */
export const DEFAULT_TEAM = [
  { name: '고문 허웅선생님', hair: 'moral', wear: 'bluejacket', gender: 'm', skin: 1, body: 'mslim', acc: 'blackhorn' },   // 파란 등산 재킷 · 검정 얇은 뿔테
  { name: '총무 김희선선생님', hair: 'x:longk', wear: 'blackcollar', gender: 'f', skin: 0, body: 'veryslim' },   // 까만 긴 생머리 · 검은 니트에 셔츠 깃 · 청바지
  { name: '감사 신은혜선생님', hair: 'beige', wear: 'leatherjacket', gender: 'f', skin: 0, body: 'veryslim', acc: 'sunglasses' },   // 갈색 긴 생머리 · 선글라스 · 가죽 잠바
  { name: '회장 방유선선생님', hair: 'x:softbob', wear: 'redknit', gender: 'f', skin: 0, body: 'jb_c', acc: 'blackhorn' },   // 2026-12-11: 풍성한 턱선 단발 · 검정 얇은 뿔테 · 단추 없는 빨간 니트 · 통 넓은 검은 바지, 비율 3안(얼굴 작게 · 몸통 가늘게 · 다리 길고 굵게) — '병정 같다'는 말에
  { name: '총무 형소원선생님', hair: 'x:longk', wear: 'trench', gender: 'f', skin: 0, body: 'base' },   // 보통 체형 · 까만 긴 생머리 · 바바리코트 (안경 없음)
  { name: '진행 김진우선생님', hair: 'x:bowlk', wear: 'blacktee', gender: 'm', skin: 1, body: 'bigtall' },   // 2026-12-11: 키 크고 듬직한 · 검정 티셔츠 · 베이지 바지 · 앞머리 있는 까만 머리
  { name: '간사 문선영선생님', hair: 'x:sidebob', wear: 'blackdress', gender: 'f', skin: 0, body: 'tallslim' },   // 키 큰 · 검은 원피스 · 옆 가르마 단발 (안경 안 써요)
].map((p) => ({ name: '', ...p }));   // 이름은 2026-12-06 관리자 화면에 적힌 그대로

const lookOf = (p) => { const x = XHAIR[p.hair]; return { body: p.body || 'base', type: x ? x.type : (p.hair || 'moral'), hairStyle: x ? x.style : undefined, gender: p.gender === 'm' ? 'm' : 'f', pet: 'none', skin: SKIN_TONES[p.skin | 0] || SKIN_TONES[0], outfit: p.wear || 'wear_moral', acc: ACCS.some((a) => a.id === p.acc) ? p.acc : 'none' }; };
const DEFS = [{ id: 'wave', dur: 2 }, { id: 'banbae', dur: 2.6 }, { id: 'hapjang', dur: 2.4 }];

/* canvas 에 무대를 띄워요. opts.w · h = 그림 크기, opts.say(text) = 다 같이 인사할 때 부를 함수, opts.view = 'cover' | 'mini'
   돌려주는 것: setTeam(team) · wave(i) · pause(bool) · destroy() */
export function mount(canvas, opts = {}) {
  const W = opts.w || 1600, H = opts.h || 900;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(W, H, false);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 100);
  scene.add(new THREE.HemisphereLight('#fffaf0', '#d8cbb6', 1.5));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.2); sun.position.set(-4, 9, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 1024); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 5, bottom: -3 }); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.ShadowMaterial({ opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  let team = [], cycleT = 0, fired = new Set(), paused = false, dead = false, n = 0, lastList = null;
  const gap = () => (n > 8 ? 1.1 : 1.2);   // 2026-12-06: 사이좋게 좁게
  function place() {
    // 사람 수에 맞춰 카메라를 물려서 모두 화면에 들어오게
    const span = Math.max(1, n - 1) * gap() + 1.6;
    const mini = opts.view === 'mini';
    const dist = Math.max(mini ? 9 : 12.5, span / (2 * Math.tan((24 / 2) * Math.PI / 180) * (W / H)) * (mini ? 1.08 : 1.1));   // 2026-12-06: 캐릭터 크게
    cam.position.set(0, mini ? 1.6 : 1.3, dist); cam.lookAt(0, mini ? 1.05 : 2.05 * dist / 17 + 0.35, 0);   // 2026-12-06: 이름 말풍선이 위 제목과 겹치지 않게 조금 아래로
  }
  function setTeam(list) {
    lastList = list;
    team.forEach((a) => scene.remove(a.group));
    const L = (list && list.length ? list : DEFAULT_TEAM).slice(0, MAX); n = L.length;
    team = L.map((p, i) => {
      let av; try { av = new Avatar(lookOf(p), p.name || '', {}); } catch (e) { av = new Avatar({ ...lookOf(p), outfit: 'wear_moral' }, p.name || '', {}); }
      if (av.tag) av.tag.visible = !!(p.name && p.name.trim());
      av.group.position.set((i - (n - 1) / 2) * gap(), 0, 0);
      av.group.rotation.y = (i - (n - 1) / 2) * -0.035;
      av.group.traverse((o) => { if (o.isMesh && o.material && o.material.transparent) o.castShadow = false; });
      scene.add(av.group); return av;
    });
    place(); fired = new Set(); cycleT = 0;
  }
  /* 차례: 0.5초 간격으로 한 명씩 손 흔들기 → 다 같이 합장하고 고개 숙여 인사 → 쉬고 되풀이 */
  const cycle = () => 0.4 + n * 0.5 + 2.2 + 3 + 5;
  function cue(t) {
    const c = Math.floor(t / cycle()), u = t % cycle();
    team.forEach((av, i) => { const k = `${c}w${i}`; if (u >= 0.4 + i * 0.5 && !fired.has(k)) { fired.add(k); av.action = null; av.play('wave'); } });
    const k = `${c}b`; if (u >= 0.4 + n * 0.5 + 2.2 && !fired.has(k)) { fired.add(k); team.forEach((av) => { av.action = null; av.play('banbae'); }); opts.say && opts.say(opts.sayText || '반갑습니다'); }
  }
  function wave(i) { const av = team[i]; if (av) { av.action = null; av.play(Math.random() < 0.5 ? 'wave' : 'hapjang'); } }
  /* 누르면 그 선생님만 인사 */
  const ray = new THREE.Raycaster();
  function pick(e) {
    const r = canvas.getBoundingClientRect(), p = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p, cam);
    const hit = ray.intersectObjects(team.map((a) => a.group), true)[0]; if (!hit) return -1;
    return team.findIndex((a) => { let o = hit.object; while (o) { if (o === a.group) return true; o = o.parent; } return false; });
  }
  canvas.addEventListener('pointerdown', (e) => { const i = pick(e); if (i >= 0) { e.stopPropagation(); wave(i); } });
  let last = performance.now();
  function loop(now) {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused) { cycleT += dt; cue(cycleT); team.forEach((av) => av.update(dt, DEFS)); R.render(scene, cam); }
    requestAnimationFrame(loop);
  }
  setTeam(opts.team);
  // 이름표 글씨(IBM Plex Sans KR)가 늦게 받아지면 다시 그려요
  if (document.fonts && document.fonts.load) document.fonts.load('600 40px "IBM Plex Sans KR"', '가').then(() => { if (!dead) setTeam(lastList); }).catch(() => {});
  if (opts.at != null) { let t = 0; while (t < opts.at) { cue(t); team.forEach((av) => av.update(1 / 30, DEFS)); t += 1 / 30; } cycleT = t; }
  R.render(scene, cam);
  requestAnimationFrame(loop);
  return { setTeam, wave, pause: (v) => { paused = !!v; if (!v) last = performance.now(); }, destroy() { dead = true; R.dispose(); R.forceContextLoss(); }, restart() { cycleT = 0; fired = new Set(); } };
}
