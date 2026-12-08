#!/usr/bin/env node
// 🧪 AI 연구소에 자료 넣기 — 에이전트(안티그래비티 · Claude Code)용 도구 (2026-12-04)
// "입력은 에이전트, 출력은 연구소": 문쌤이 채팅에 공문 PDF · 캡쳐 · 패들렛 주소를 주면,
// 에이전트가 직접 읽고 카드 JSON 을 만들어 이 도구로 Firestore(moon-d528d)에 넣어요. 연구소 화면(moontr.site/ailab)은 보기만 해요.
//
// 처음 한 번:  cd ailab/tools && npm install
// 열쇠: 관리자 서비스 계정 키(JSON)는 저장소 밖에 둬요. 환경 변수 AILAB_KEY 에 경로를 적거나,
//       내려받기 폴더(Downloads)의 moon-d528d-firebase-adminsdk-*.json 을 저절로 찾아요. 키를 저장소에 올리거나 화면에 출력하지 않아요.
//
// 쓰는 법 (자세한 건 AGENTS.md '🧪 AI 연구소에 자료 넣기')
//   node ailab/tools/lab.mjs rooms                         방 · 칸 이름 · 연수 열쇠 보기
//   node ailab/tools/lab.mjs find 낱말 [낱말…]              이미 들어 있는 카드 찾기 (겹치지 않게 먼저 확인)
//   node ailab/tools/lab.mjs put 카드.json [원본 파일…]      카드 넣기 (+ 원본 PDF · 한글 · 사진을 보관실에)
//   node ailab/tools/lab.mjs registry 문서대장.json          문서대장(공문 목록) 줄 넣기
//   node ailab/tools/lab.mjs star [문서번호…]                공문에 별표 달기 (★ 내 공문) · 번호 없이 쓰면 별표 목록
//   node ailab/tools/lab.mjs unstar 문서번호 [문서번호…]      별표 빼기
//   node ailab/tools/lab.mjs credit --left 63.42 [--paid 4.84] [--exp 2026-12-18] [--asof 2026-12-04]
//   node ailab/tools/lab.mjs ledger "연수 이름 일부" apply|pass|fail|done|absent|skip|auto
//   node ailab/tools/lab.mjs todo                           연구소 책상 '아직 안 한 일' 보기
//   node ailab/tools/lab.mjs todo add "할 일" ["할 일"…] [--group "평가 · 업무"]   할 일 옮겨 넣기 (겹치는 일은 안 넣어요)
//   node ailab/tools/lab.mjs todo done "할 일 글 일부"         다 했다고 체크하기
//   node ailab/tools/lab.mjs del 카드번호 [카드번호…]
//   node ailab/tools/lab.mjs set 카드번호 '{"room":"train","training":"keris"}'   카드 몇 칸만 고치기

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import admin from 'firebase-admin';
import { ROOMS } from '../rooms.js';
import { addTodos, doneTodo } from './todos.mjs';
import { TRAININGS, trainingByKey, ledgerKey } from '../trainings.js';

const BUCKET = 'moon-d528d.firebasestorage.app';
const [cmd, ...args] = process.argv.slice(2);
const die = (m) => { console.error(`✗ ${m}`); process.exit(1); };
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const AI_ROOMS = Object.entries(ROOMS).filter(([, r]) => r.ai).map(([k]) => k);

function keyPath() {
  if (process.env.AILAB_KEY) return process.env.AILAB_KEY;
  const dl = path.join(os.homedir(), 'Downloads');
  const f = fs.existsSync(dl) && fs.readdirSync(dl).find((n) => /^moon-d528d-firebase-adminsdk-.*\.json$/.test(n));
  if (!f) die('관리자 키를 찾지 못했어요. AILAB_KEY 환경 변수에 키 파일 경로를 적어 주세요 (키는 저장소 밖에 둬요).');
  return path.join(dl, f);
}
let db, bucket;
function fb() {
  if (db) return;
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(fs.readFileSync(keyPath(), 'utf8'))), storageBucket: BUCKET });
  db = admin.firestore(); bucket = admin.storage().bucket();
}
const TS = () => admin.firestore.FieldValue.serverTimestamp();
const readJSON = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch (e) { die(`${f} 를 읽지 못했어요: ${e.message}`); } };
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };

// 서버(firebase/functions cleanCard)와 같은 모양으로 다듬어요. 에이전트가 넣은 카드는 확인을 마친 것으로 봐요(status done)
function cleanCard(c, cap) {
  if (!AI_ROOMS.includes(c.room)) die(`방 '${c.room}' 이 없어요. rooms 로 방 열쇠를 확인해 주세요.`);
  if (c.training && !trainingByKey(c.training)) die(`연수 열쇠 '${c.training}' 이 없어요. rooms 로 확인하거나 ailab/trainings.js 에 한 줄 더해 주세요.`);
  const names = ROOMS[c.room].fields || [];
  const fields = (c.fields || []).filter((f) => f && f.value && names.includes(f.label)).sort((a, b) => names.indexOf(a.label) - names.indexOf(b.label)).map((f) => ({ label: f.label, value: String(f.value), unsure: !!f.unsure }));
  const bad = (c.fields || []).filter((f) => f && f.value && !names.includes(f.label)).map((f) => f.label);
  if (bad.length) console.warn(`  ! 이 방에 없는 칸이라 뺐어요: ${bad.join(', ')} (방 칸: ${names.join(', ')})`);
  return {
    room: c.room, kind: c.kind || '', title: c.title || die('title 이 비었어요'),
    date: isDate(c.date) ? c.date : '', end_date: isDate(c.end_date) && c.end_date !== c.date ? c.end_date : '',
    time: c.time || '', place: c.place || '', subject: c.subject || '', url: c.url || '',
    summary: c.summary || '', moral_link: c.moral_link || '', keywords: (c.keywords || []).filter(Boolean).slice(0, 8),
    fields, periods: (c.periods || []).filter((p) => p && p.content), unsure: [],
    ...(c.category ? { category: c.category } : {}), ...(c.training ? { training: c.training } : {}),
    status: 'done', taskRef: false, captureId: cap?.id || '', storagePath: cap?.path || '',
    by: 'agent', createdAt: TS(), confirmedAt: TS(),
  };
}

const TYPES = { odt: 'application/vnd.oasis.opendocument.text', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', zip: 'application/zip', pdf: 'application/pdf', hwp: 'application/x-hwp', hwpx: 'application/haansofthwpx', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
// 문서대장 줄 열쇠: 보통 문서번호. 문서번호는 해마다 1번부터 다시 시작하니, 다른 해 공문이 그 번호를 쓰고 있으면 '2026-9162' 처럼 해를 붙여요 (2026-12-07, 예전 공문을 덮지 않게)
const yearOf = (r) => String(r?.date || '').slice(0, 4);
const rowKey = (rows, r) => { const y = yearOf(r), o = rows[r.no]; return !o || !y || !yearOf(o) || yearOf(o) === y ? r.no : `${y}-${r.no}`; };
// 번호가 잘려 안 보이는 목록: 제목과 해가 같고 날짜가 3일 안쪽인 줄이 이미 있으면 같은 공문으로 봐요
const bare = (t) => String(t || '').replace(/[^가-힣A-Za-z0-9]/g, '');
const sameDoc = (a, b) => bare(a.title) === bare(b.title) && Math.abs(new Date(a.date) - new Date(b.date)) <= 3 * 864e5;
// 사람이 말한 문서번호 → 줄 열쇠 (같은 번호가 여러 해면 가장 새 공문, 해를 붙여 '2025-9162' 로 고를 수도 있어요)
const findKey = (rows, q) => { const [, y, no] = String(q).match(/^(?:(\d{4})-)?(\d+)$/) || []; return Object.keys(rows).filter((k) => rows[k].no === no && (!y || yearOf(rows[k]) === y)).sort((a, b) => String(rows[b].date).localeCompare(String(rows[a].date)))[0] || (rows[q] ? q : ''); };
// 원본 파일을 B1 원본 보관실(ailab/bundles/{번호}/n.확장자)에 올리고 기록(ailab_captures)을 남겨요
async function keepFiles(files, label) {
  if (!files.length) return null;
  const ref = db.collection('ailab_captures').doc(), meta = [];
  for (const [i, f] of files.entries()) {
    if (!fs.existsSync(f)) die(`파일이 없어요: ${f}`);
    const ext = path.extname(f).slice(1).toLowerCase(), dest = `ailab/bundles/${ref.id}/${i + 1}.${ext}`;
    await bucket.upload(f, { destination: dest, metadata: { contentType: TYPES[ext] || 'application/octet-stream', metadata: { firebaseStorageDownloadTokens: randomUUID() } } });
    meta.push({ path: dest, name: path.basename(f), type: TYPES[ext] || '' });
    console.log(`  ↑ ${path.basename(f)}`);
  }
  await ref.set({ status: 'done', bundle: true, by: 'agent', name: label || meta[0].name, files: meta, sources: meta.map((m) => m.name), storagePath: meta[0].path, createdAt: TS(), readAt: TS() });
  return { id: ref.id, path: meta[0].path, n: meta.length };
}

const cmds = {
  async rooms() {
    console.log('방 (room 에 적는 열쇠 · 이름 · 칸 이름)');
    for (const k of AI_ROOMS) console.log(`- ${k} · ${ROOMS[k].name}\n    ${ROOMS[k].desc}\n    칸: ${(ROOMS[k].fields || []).join(', ')}`);
    console.log('\n연수 (training 에 적는 열쇠 · 연수 자료함에서 이 이름으로 묶여요)');
    for (const t of TRAININGS) console.log(`- ${t.key} · ${t.name}`);
  },
  async find() {
    if (!args.length) die('찾을 낱말을 적어 주세요');
    fb();
    const words = args.map((w) => w.toLowerCase());
    const snap = await db.collection('ailab_cards').get();
    const hits = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((c) => words.every((w) => `${c.title} ${c.summary} ${c.url} ${c.category || ''} ${(c.fields || []).map((f) => f.value).join(' ')}`.toLowerCase().includes(w)));
    hits.slice(0, 40).forEach((c) => console.log(`${c.id}  [${c.room}] ${c.date || '          '}  ${c.title}${c.training ? `  (${c.training})` : ''}`));
    console.log(`${hits.length}장${hits.length > 40 ? ' (앞 40장만)' : ''}`);
  },
  async put() {
    const [json, ...files] = args;
    if (!json) die('카드 JSON 파일을 적어 주세요');
    fb();
    const list = [readJSON(json)].flat();
    const cap = await keepFiles(files, list[0]?.title);
    const batch = db.batch(), ids = [];
    for (const c of list) { const ref = db.collection('ailab_cards').doc(); batch.set(ref, cleanCard(c, cap)); ids.push([ref.id, c]); }
    if (cap) batch.update(db.doc(`ailab_captures/${cap.id}`), { cardCount: ids.length });
    await batch.commit();
    ids.forEach(([id, c]) => console.log(`✓ ${ROOMS[c.room].name} · ${c.title}  (${id})`));
    if (cap) console.log(`✓ 원본 ${cap.n}개를 원본 보관실에 (${cap.id})`);
    console.log('확인: https://moontr.site/ailab/');
  },
  // 문서대장 JSON: { "search": { title, sender, from, to, total, page }, "rows": [{ no, title, dept, date, kind }] }
  // 내가 기안한 목록처럼 '어디까지 올렸나'에 셀 검색이 아니면 search 에 "tag": "etc", "label": "내가 기안한 공문"
  // 내 업무 공문이면 search 에 "work": "접수"(담당으로 받음) · "기안"(내가 씀) · "교데통"(교데통에 제출) → 공문 레이더 '내 업무' 탭에 모여요. 이미 있는 줄에도 붙어요
  async registry() {
    if (!args[0]) die('문서대장 JSON 파일을 적어 주세요');
    fb();
    const j = readJSON(args[0]), s = j.search || {};
    const rows = (j.rows || []).filter((r) => r.title).map((r) => ({ no: String(r.no || '').replace(/\D/g, ''), title: r.title, dept: r.dept || '', date: isDate(r.date) ? r.date : '', kind: r.kind || '', ...(['접수', '기안', '교데통'].includes(s.work) ? { work: s.work } : {}) }));
    if (!rows.length) die('rows 가 비었어요');
    const cap = db.collection('ailab_captures').doc();
    const regSearch = { title: String(s.title || ''), sender: String(s.sender || ''), from: isDate(s.from) ? s.from : '', to: isDate(s.to) ? s.to : '', total: parseInt(s.total, 10) || 0, page: parseInt(s.page, 10) || 0 };
    const old = (await db.doc('ailab_meta/registry').get()).data()?.rows || {};
    // 번호 없는 줄: 이미 있는 공문이면 새로 만들지 않아요. 번호 있는 줄: 예전에 번호 없이 넣은 같은 공문(x…)은 지우고 별표를 옮겨요
    const known = rows.filter((r) => !r.no && Object.values(old).some((o) => sameDoc(o, r)));
    const add = rows.filter((r) => !known.includes(r));
    const map = Object.fromEntries(add.map((r, i) => [r.no ? rowKey(old, r) : `x${cap.id.slice(0, 6)}${i}`, { ...r, capId: cap.id, at: Date.now() }]));
    for (const r of known) if (r.work) map[Object.keys(old).find((k) => sameDoc(old[k], r))] = { work: r.work };   // 이미 있는 줄에는 '내 업무' 표시만
    const stars = (await db.doc('ailab_meta/gongstar').get()).data()?.stars || {}, move = {};
    for (const [k, r] of Object.entries(map)) {
      const x = r.no && Object.keys(old).find((o) => o.startsWith('x') && sameDoc(old[o], r));
      if (!x) continue;
      map[x] = admin.firestore.FieldValue.delete();
      if (old[x].work && !r.work) r.work = old[x].work;
      if (stars[x]) { move[k] = stars[x]; move[x] = admin.firestore.FieldValue.delete(); }
    }
    const batch = db.batch();
    if (Object.keys(move).length) batch.set(db.doc('ailab_meta/gongstar'), { stars: move, updatedAt: TS() }, { merge: true });
    batch.set(cap, { status: 'done', by: 'agent', name: `문서대장 ${s.label || regSearch.title || regSearch.sender || ''} ${rows.length}줄`.trim(), registryRows: rows.length, regSearch, ...(s.tag ? { regTag: String(s.tag) } : {}), cardCount: 0, createdAt: TS(), readAt: TS(), note: `문서대장 ${rows.length}줄을 넣었어요` });
    batch.set(db.doc('ailab_meta/registry'), { rows: map, updatedAt: TS() }, { merge: true });
    await batch.commit();
    if (known.length) console.log(`  · 번호가 없고 이미 있는 공문 ${known.length}줄은 그대로 뒀어요`);
    add.filter((r) => !r.no).forEach((r) => console.log(`  + ${Object.keys(map).find((k) => map[k].title === r.title)}  ${r.date}  ${r.title}`));
    console.log(`✓ 문서대장 ${rows.length}줄 (${rows.map((r) => r.date).filter(Boolean).sort()[0] || '?'} ~ ${rows.map((r) => r.date).filter(Boolean).sort().pop() || '?'})`);
  },
  // ★ 내 공문: ailab_meta/gongstar.stars[문서번호]. 문서대장에 있는 공문에만 달아요
  async star(off = false) {
    fb();
    const rows = (await db.doc('ailab_meta/registry').get()).data()?.rows || {}, ref = db.doc('ailab_meta/gongstar');
    if (!args.length) {
      if (off) die('별표를 뺄 문서번호를 적어 주세요');
      const ks = Object.keys((await ref.get()).data()?.stars || {}).sort((a, b) => String(rows[b]?.date).localeCompare(String(rows[a]?.date)));
      ks.forEach((k) => console.log(`★ ${k}  ${rows[k]?.date || ''}  ${rows[k]?.title || '(문서대장에 없음)'}`));
      return console.log(`${ks.length}건`);
    }
    const miss = args.filter((q) => !findKey(rows, q));
    if (miss.length) die(`문서대장에 없는 번호예요: ${miss.join(', ')}`);
    const keys = args.map((q) => findKey(rows, q));
    await ref.set({ stars: Object.fromEntries(keys.map((k) => [k, off ? admin.firestore.FieldValue.delete() : Date.now()])), updatedAt: TS() }, { merge: true });
    keys.forEach((k) => console.log(`${off ? '☆' : '★'} ${k}  ${rows[k]?.date || ''}  ${rows[k]?.title || ''}`));
  },
  unstar() { return cmds.star(true); },
  async credit() {
    const n = (k) => (opt(k) != null ? Number(opt(k)) : undefined), left = n('left'), paid = n('paid'), exp = opt('exp'), asof = opt('asof') || today();
    if (left == null && paid == null) die('--left (프로모션 남은 값) 또는 --paid (구매 크레딧) 를 적어 주세요');
    fb();
    await db.doc('ailab_meta/desk').set({ ...(left != null ? { creditLeft: left, creditAsOf: asof } : {}), ...(paid != null ? { creditPaid: paid } : {}), ...(isDate(exp) ? { creditExpires: exp } : {}), creditFrom: '에이전트', updatedAt: TS() }, { merge: true });
    console.log(`✓ 크레딧 ${left != null ? `$${left}` : ''}${paid != null ? ` · 구매 $${paid}` : ''}${exp ? ` · 만료 ${exp}` : ''} (${asof} 기준)`);
  },
  // 할 일: 연구소 책상과 교동이레일이 같은 곳(ailab_meta/desk.todos)을 읽어요. 그사이 화면에서 체크한 것을 덮지 않게 한 번에 읽고 써요
  async todo() {
    const [op, ...rest] = args, gi = rest.indexOf('--group'), g = gi >= 0 ? rest[gi + 1] : '', texts = gi >= 0 ? rest.filter((_, i) => i !== gi && i !== gi + 1) : rest;
    if (op && !['add', 'done'].includes(op)) die('todo 다음에는 add 또는 done 을 적어 주세요');
    if (op && !texts.length) die('할 일을 따옴표 안에 적어 주세요');
    if (op === 'done' && texts.length > 1) die('todo done 은 한 번에 하나만 적어 주세요');
    if (gi >= 0 && !g) die('--group 다음에 묶음 이름을 적어 주세요');
    fb();
    const ref = db.doc('ailab_meta/desk');
    if (!op) {
      const left = ((await ref.get()).data()?.todos || []).filter((x) => !x.done);
      left.forEach((x) => console.log(`□ ${x.g ? `[${x.g}] ` : ''}${x.t}`));
      return console.log(`남은 할 일 ${left.length}개`);
    }
    const r = await db.runTransaction(async (tx) => {
      const old = (await tx.get(ref)).data()?.todos || [], r = op === 'add' ? addTodos(old, texts, g, today()) : doneTodo(old, texts[0]);
      if (r.todos) tx.set(ref, { todos: r.todos, updatedAt: TS() }, { merge: true });
      return r;
    });
    if (op === 'done') { if (!r.todos) die(r.many.length ? `여러 일이 맞아요: ${r.many.join(' / ')} — 더 길게 적어 주세요` : '남은 할 일에서 찾지 못했어요'); return console.log(`✓ 다 했어요 · ${r.t}`); }
    r.added.forEach((t) => console.log(`✓ ${g ? `[${g}] ` : ''}${t}`));
    if (r.kept.length) console.log(`  · 이미 있어서 그대로 둔 일 ${r.kept.length}개`);
    console.log('확인: https://moontr.site/ailab/');
  },
  async ledger() {
    const [q, st] = args, ok = ['apply', 'pass', 'fail', 'done', 'absent', 'skip', 'auto'];
    if (!q || !ok.includes(st)) die(`ledger "연수 이름 일부" ${ok.join('|')}`);
    fb();
    const cards = (await db.collection('ailab_cards').where('room', '==', 'train').get()).docs.map((d) => d.data()).filter((c) => (c.title || '').includes(q));
    const same = cards.filter((c) => c.title === q), keys = [...new Set((same.length ? same : cards).map((c) => ledgerKey(c.title)).filter(Boolean))];   // 이름이 똑같은 연수가 있으면 그것
    if (keys.length !== 1) die(keys.length ? `여러 연수가 맞아요: ${cards.map((c) => c.title).join(' / ')} — 더 길게 적어 주세요` : '연수 기록실에서 그 이름을 찾지 못했어요');
    await db.doc('ailab_meta/ledger').set({ marks: { [keys[0]]: { st: st === 'auto' ? '' : st, at: Date.now() } }, updatedAt: TS() }, { merge: true });
    console.log(`✓ ${cards[0].title} → ${st}`);
  },
  async del() {
    if (!args.length) die('지울 카드 번호를 적어 주세요');
    fb();
    for (const id of args) { await db.doc(`ailab_cards/${id}`).delete(); console.log(`✓ 지웠어요 ${id}`); }
  },
  async set() {
    const [id, json] = args;
    if (!id || !json) die(`set 카드번호 '{"room":"train"}'`);
    fb();
    const patch = JSON.parse(json);
    if (patch.room && !AI_ROOMS.includes(patch.room)) die(`방 '${patch.room}' 이 없어요`);
    if (patch.training && !trainingByKey(patch.training)) die(`연수 열쇠 '${patch.training}' 이 없어요`);
    await db.doc(`ailab_cards/${id}`).update({ ...patch, updatedAt: TS() });
    console.log(`✓ 고쳤어요 ${id}`);
  },
};

if (!cmds[cmd]) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//   node')).map((l) => l.slice(5)).join('\n')); process.exit(cmd ? 1 : 0); }
cmds[cmd]().then(() => process.exit(0)).catch((e) => die(e.message));
