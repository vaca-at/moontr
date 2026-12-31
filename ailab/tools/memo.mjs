#!/usr/bin/env node
// 📝 연구소 메모장에 메모 넣기 · 보기 · 별표 · 지우기 (2027-01-01 문쌤: 메모는 클로드 대화창에서 쓰고, 연구소는 보기만)
// 관리자 키 없이 이 맥의 firebase-tools 로그인(firebase login)으로 ailab_meta/desk.memos 만 고쳐요.
//   node ailab/tools/memo.mjs list
//   node ailab/tools/memo.mjs add "메모 글" [--star] [--due 2027-12-31]
//   node ailab/tools/memo.mjs star <k>      (켜고 끄기)
//   node ailab/tools/memo.mjs del <k>
import fs from 'fs';

const PROJECT = 'moon-d528d';
const DOC = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/ailab_meta/desk`;
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // 한국 날짜

// firebase-tools 의 OAuth 클라이언트 값은 이 맥에 받아 둔 firebase-tools(npx 캐시)에서 읽어요 (저장소에 적지 않아요)
function oauthClient() {
  const root = `${process.env.HOME}/.npm/_npx`;
  for (const d of fs.existsSync(root) ? fs.readdirSync(root) : []) {
    const p = `${root}/${d}/node_modules/firebase-tools/lib/api.js`;
    if (!fs.existsSync(p)) continue;
    const src = fs.readFileSync(p, 'utf8'), get = (n) => src.match(new RegExp(`envOverride\\("${n}", "([^"]+)"`))?.[1];
    const id = get('FIREBASE_CLIENT_ID'), secret = get('FIREBASE_CLIENT_SECRET');
    if (id && secret) return { id, secret };
  }
  throw new Error('firebase-tools 를 찾지 못했어요 (npx firebase-tools login 을 한 번 해 주세요)');
}
async function token() {
  const cfg = JSON.parse(fs.readFileSync(`${process.env.HOME}/.config/configstore/firebase-tools.json`, 'utf8'));
  const t = cfg.tokens || {};
  if (t.access_token && Date.now() < (t.expires_at || 0) - 60000) return t.access_token;
  if (!t.refresh_token) throw new Error('firebase login 이 필요해요');
  const c = oauthClient();
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh_token, client_id: c.id, client_secret: c.secret }) });
  const j = await r.json(); if (!j.access_token) throw new Error('로그인 토큰을 새로 받지 못했어요');
  return j.access_token;
}
const str = (v) => ({ stringValue: String(v ?? '') });
const toFs = (m) => ({ mapValue: { fields: { k: str(m.k), t: str(m.t), at: str(m.at), due: str(m.due), star: { booleanValue: !!m.star } } } });
const fromFs = (v) => { const f = v.mapValue?.fields || {}; return { k: f.k?.stringValue || '', t: f.t?.stringValue || '', at: f.at?.stringValue || '', due: f.due?.stringValue || '', star: !!f.star?.booleanValue }; };

async function load(tok) {
  const r = await fetch(`${DOC}?mask.fieldPaths=memos`, { headers: { authorization: `Bearer ${tok}` } });
  const j = await r.json(); if (j.error) throw new Error(j.error.message);
  return (j.fields?.memos?.arrayValue?.values || []).map(fromFs);
}
async function save(tok, memos) {
  const r = await fetch(`${DOC}?updateMask.fieldPaths=memos&updateMask.fieldPaths=updatedAt`, { method: 'PATCH', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' },
    body: JSON.stringify({ fields: { memos: { arrayValue: { values: memos.map(toFs) } }, updatedAt: { timestampValue: new Date().toISOString() } } }) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message);
}

const [cmd, ...rest] = process.argv.slice(2);
const flag = (n) => { const i = rest.indexOf(n); if (i < 0) return null; const v = rest[i + 1]; rest.splice(i, n === '--star' ? 1 : 2); return n === '--star' ? true : v; };
const tok = await token();
let memos = await load(tok);
if (cmd === 'add') {
  const star = !!flag('--star'), due = flag('--due') || '';
  const t = rest.join(' ').replace(/\\n/g, '\n').trim();
  if (!t) throw new Error('메모 글이 비었어요');
  if (due && !isDate(due)) throw new Error('--due 는 2027-12-31 모양으로');
  const m = { k: Date.now().toString(36), t: t.slice(0, 4000), at: today(), star, due };
  await save(tok, [m, ...memos]);
  console.log(`넣었어요 ${m.k}${star ? ' ★' : ''}${due ? ` · 다시 볼 날 ${due}` : ''}`);
} else if (cmd === 'star' || cmd === 'del') {
  const k = rest[0]; if (!memos.some((m) => m.k === k)) throw new Error(`없는 메모 ${k}`);
  memos = cmd === 'del' ? memos.filter((m) => m.k !== k) : memos.map((m) => (m.k === k ? { ...m, star: !m.star } : m));
  await save(tok, memos); console.log(cmd === 'del' ? '지웠어요' : '별표를 바꿨어요');
} else {
  if (!memos.length) console.log('메모가 없어요');
  for (const m of memos) console.log(`${m.star ? '★' : '·'} ${m.k}  ${m.at}${m.due ? ` → ${m.due}` : ''}  ${m.t.split('\n')[0].slice(0, 60)}`);
}
