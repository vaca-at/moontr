// ?selftest — 앱(Swift Codable)이 쓰는 모양 그대로 읽고 고쳐 써도 칸이 빠지지 않는지 시험해요
import * as M from './model.js';
import { merge } from './app.js';

// 아이폰 앱 JSONEncoder 가 쓴 쪽 (펜 그림 뺌). 모르는 칸(future)도 그대로 남아야 해요
const SWIFT_PAGE = '{"id":"6F1C2B9A-1D3E-4F5A-8B7C-0D1E2F3A4B5C","kind":"daily_diary","paper":1,"items":[{"id":"A1B2C3D4-E5F6-4711-8899-AABBCCDDEEFF","kind":"sticker","asset":"st_heart_gloss_red","text":"","font":"font_OngleipUnz.ttf","bold":false,"color":"#4a3b36","x":0.75,"y":0.2,"scale":1,"rot":10},{"id":"11111111-2222-4333-8444-555555555555","kind":"text","asset":"","text":"오늘도 맑음","font":"font_Gaegu-Bold.ttf","bold":true,"color":"#5484c4","x":0.45,"y":0.5,"scale":1.3,"rot":0,"style":4,"styleVar":2},{"id":"99999999-8888-4777-8666-555555555555","kind":"photo","asset":"ABC.jpg","text":"","font":"font_OngleipUnz.ttf","bold":false,"color":"#4a3b36","x":0.3,"y":0.7,"scale":0.8,"rot":-3,"frame":2}],"day":"2026-12-22","lines":["숙제","","장보기"],"marks":[0],"score":2,"wide":true,"future":{"keep":1}}';

export async function run() {
  const out = [], ok = (name, cond) => out.push((cond ? '통과 ' : '틀림 ') + name);
  const p = JSON.parse(SWIFT_PAGE);
  ok('읽은 쪽이 앱 모양', M.checkPage(p).length === 0);
  // 고치기: 옮기기 · 돌리기 · 크기 · 글 바꾸기 · 새 스티커 · 새 글 · 지우기
  p.items[0].x = M.r4(0.61234567); p.items[0].rot = M.r4(15.5); p.items[0].scale = M.r4(1.7);
  p.items[1].text = '바뀐 글'; p.items[1].color = '#e5786d';
  p.items.push(M.newItem('sticker', { asset: 'shop_mochi_1', x: 0.5, y: 0.5 }));
  p.items.push(M.newItem('text', { text: '새 글', x: 0.2, y: 0.3, scale: 0.6 }));
  p.items = p.items.filter(i => i.kind !== 'photo' || i.id !== 'nothing');
  const j = JSON.stringify(p), back = JSON.parse(j);
  ok('고친 뒤에도 앱 모양 (모든 칸 · 정수 · 대문자 번호)', M.checkPage(back).length === 0);
  ok('모르는 칸(future)이 남아 있음', back.future && back.future.keep === 1);
  ok('있던 선택 칸이 남아 있음 (day · lines · marks · score · wide)', back.day === '2026-12-22' && back.lines.length === 3 && back.marks[0] === 0 && back.score === 2 && back.wide === true);
  ok('글 꾸밈 style · styleVar 정수', back.items[1].style === 4 && back.items[1].styleVar === 2);
  ok('사진 틀 frame 남아 있음', back.items[2].frame === 2);
  ok('펜 그림(drawing)을 j 에 넣지 않음', !('drawing' in back));
  const ni = back.items[3];
  ok('새 스티커에 앱이 바라는 칸 모두', Object.keys(M.ITEM_KEYS).every(k => k in ni) && typeof ni.bold === 'boolean' && typeof ni.scale === 'number');
  ok('새 번호는 대문자 UUID', /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/.test(ni.id));
  ok('필요 없는 칸(null)을 쓰지 않음', !/null/.test(j));
  // 틀린 모양은 잡아내요
  const bad = JSON.parse(SWIFT_PAGE); delete bad.items[0].bold; bad.items[1].style = 1.5; bad.paper = '1';
  ok('빠진 칸 · 정수 아님 · 글자 종이 번호를 잡아냄', M.checkPage(bad).length >= 3);
  // 세 갈래 합치기: 앱이 그새 다른 스티커를 고쳤고, 나는 하나를 옮기고 하나를 넣고 하나를 지움
  const base = JSON.parse(SWIFT_PAGE);
  const theirs = JSON.parse(SWIFT_PAGE); theirs.items[1].text = '앱에서 고침'; theirs.lines = ['앱 줄']; theirs.items.push(M.newItem('sticker', { asset: 'st_face_smile_yellow' }));
  const mine = JSON.parse(SWIFT_PAGE); mine.items[0].x = 0.1; mine.items = mine.items.filter(i => i.kind !== 'photo'); mine.items.push(M.newItem('text', { text: '웹에서 넣음' }));
  const mg = merge(base, mine, theirs);
  ok('합치기: 앱이 고친 글이 남음', mg.items.find(i => i.id === base.items[1].id).text === '앱에서 고침');
  ok('합치기: 앱이 고친 줄 글이 남음', mg.lines[0] === '앱 줄');
  ok('합치기: 내가 옮긴 자리', mg.items.find(i => i.id === base.items[0].id).x === 0.1);
  ok('합치기: 앱이 넣은 스티커 + 내가 넣은 글', mg.items.some(i => i.asset === 'st_face_smile_yellow') && mg.items.some(i => i.text === '웹에서 넣음'));
  ok('합치기: 내가 지운 사진은 빠짐', !mg.items.some(i => i.kind === 'photo'));
  ok('합치기 결과도 앱 모양', M.checkPage(mg).length === 0 && mg.future.keep === 1);
  // 날짜 셈 (앱 Store 와 같게)
  const meta = { subtitle: '2027' };
  const ps = [{ id: 'a', kind: 'monthly' }, { id: 'b', kind: 'weekly' }, { id: 'c', kind: 'monthly' }, { id: 'd', kind: 'weekly', week: '2027-01-04' }, { id: 'e', kind: 'weekly' }, { id: 'f', kind: 'monthly', month: '2027-05' }, { id: 'g', kind: 'monthly' }];
  ok('달력 달: 첫 달 = 2026년 12월, 다음 = 1월', M.monthOf(ps, meta, 'a').join('-') === '2026-12' && M.monthOf(ps, meta, 'c').join('-') === '2027-1');
  ok('달력 달: 정해 둔 5월 다음은 6월', M.monthOf(ps, meta, 'g').join('-') === '2027-6');
  ok('주간: 첫 주 = 2026-11-30 주, 정한 주 다음 주', M.key(M.weekOf(ps, meta, 'b')) === '2026-11-30' && M.key(M.weekOf(ps, meta, 'e')) === '2027-01-11');
  ok('몇째 주: 2026-12-28 = 2027년 1주', M.weekNo(M.ymd('2026-12-28')).join() === '2027,1');
  ok('디데이', M.dday({ date: M.key(M.addDays(M.today(), 3)) }) === 'D-3');
  if (new URLSearchParams(location.search).get('selftest') === 'cloud') await (await import('./selftest_cloud.js')).run(out);
  const el = document.createElement('div'); el.id = 'selftest'; el.textContent = 'DAKKU 웹 자체 시험\n\n' + out.join('\n') + `\n\n${out.filter(s => s.startsWith('통과')).length} / ${out.length} 통과`;
  el.dataset.pass = out.every(s => s.startsWith('통과')) ? '1' : '0';
  document.body.appendChild(el);
  console.log(el.textContent);
}
