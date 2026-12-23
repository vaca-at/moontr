// DAKKU 웹 — 속지 구성 바꾸기 (앱 Plan.swift 를 옮김, 2026-12-23 문쌤: 웹에서도 메뉴에서 바로)
//  구성 넷 + 시작 달 ~ 끝 달. 같은 날짜의 쪽은 그대로 다시 쓰고, 글 · 스티커 · 펜 · 사진 · 체크가 있는 쪽은 빼지 않아요. 빈 틀만 더하고 빼요.
//  데일리는 이번 달(시작 달이 뒤면 시작 달)까지만 먼저 만들어요. 다음 달은 앱이 그달이 되면 저절로 더해요.
import * as M from './model.js';

export const ORDER = [1, 3, 2, 4];
export const NAME = ['', '먼슬리 + 위클리', '먼슬리 + 데일리', '먼슬리 + 위클리 + 데일리', '먼슬리 + 위클리 → 데일리'];
export const NOTE = ['', '한 달 한 장, 그달의 주마다 한 장', '한 달 한 장, 그달의 날마다 한 장', '달마다 먼슬리, 그달 위클리, 그다음 데일리', '주마다 위클리 한 장 뒤에 그 주 데일리'];
export const STRIP = ['', 'mwwwwmwwwwmwww', 'mddddddddddddd', 'mwwwwddddddmww', 'mwdddwdddwdddw'];

const pad = n => String(n).padStart(2, '0');
const mk = (y, m) => `${y}-${pad(m)}`;
export const ymOf = s => [parseInt(String(s).slice(0, 4), 10) || 2027, parseInt(String(s).slice(5, 7), 10) || 1];
export const ymText = s => { const [y, m] = ymOf(s); return `${y}년 ${m}월`; };
const isWeekly = p => p.kind === 'weekly' || (p.kind.startsWith('weekly') && p.week != null);
const dated = p => p.kind === 'monthly' || isWeekly(p) || M.isDaily(p.kind);

export function months(plan) {
  let [y, m] = ymOf(plan.from); const [ty, tm] = ymOf(plan.to), end = ty * 12 + tm, out = [];
  while (y * 12 + m <= end && out.length < 60) { out.push([y, m]); m += 1; if (m > 12) { m = 1; y += 1; } }
  return out;
}
/** 처음 고를 때: 이번 달부터 1년 (12월이면 다음 해 1월 ~ 12월) */
export function fresh(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth() + 1, [sy, sm] = m === 12 ? [y + 1, 1] : [y, m], e = sy * 12 + sm - 1 + 11;
  return { combo: 1, from: mk(sy, sm), to: mk(Math.floor(e / 12), e % 12 + 1) };
}
/** 쓴 것이 있는 쪽 (빼지 않아요) */
export function written(p, hasInk) {
  return (p.items || []).length > 0 || hasInk(p) || (p.lines || []).some(l => String(l).trim()) || (p.marks || []).length > 0
    || p.score != null || (p.places || []).length > 0 || p.label != null;
}
/** 데일리를 만드는 마지막 달: 이번 달 (시작 달이 더 뒤면 시작 달) */
function dailyUntil(plan, now) { const [y, m] = ymOf(plan.from); return Math.max(now.getFullYear() * 12 + now.getMonth() + 1, y * 12 + m); }
/** 그달 달력이 품는 주: 1일이 든 주의 월요일부터 말일까지 */
function weeksOf(y, m) {
  const last = M.D(y, m, M.daysIn(y, m)), out = [];
  for (let w = M.monday(M.D(y, m, 1)); w <= last; w = M.addDays(w, 7)) out.push(M.key(w));
  return out;
}
/** 구성대로 있어야 할 쪽 (달마다 이름표 목록: m2027-01 · w2027-01-04 · d2027-01-05) */
export function frames(plan, now = new Date()) {
  const owned = new Set(), out = [], lim = dailyUntil(plan, now), daily = plan.combo !== 1;
  for (const [y, m] of months(plan)) {
    const labs = ['m' + mk(y, m)], ws = weeksOf(y, m).filter(w => !owned.has(w)); ws.forEach(w => owned.add(w));
    const days = y * 12 + m <= lim && daily ? Array.from({ length: M.daysIn(y, m) }, (_, i) => `${mk(y, m)}-${pad(i + 1)}`) : [];
    if (plan.combo === 1) labs.push(...ws.map(w => 'w' + w));
    else if (plan.combo === 2) labs.push(...days.map(d => 'd' + d));
    else if (plan.combo === 3) labs.push(...ws.map(w => 'w' + w), ...days.map(d => 'd' + d));
    else {      // 주마다 위클리 → 그 주 데일리. 앞 달 묶음에 든 주의 날은 먼슬리 바로 뒤에
      const wset = new Set(ws), byWeek = {}, loose = [];
      for (const d of days) { const w = M.key(M.monday(M.ymd(d))); if (wset.has(w)) (byWeek[w] ||= []).push(d); else loose.push(d); }
      labs.push(...loose.map(d => 'd' + d));
      for (const w of ws) { labs.push('w' + w, ...(byWeek[w] || []).map(d => 'd' + d)); }
    }
    out.push([mk(y, m), labs]);
  }
  return out;
}
function label(pages, meta, p) {
  if (p.kind === 'monthly') return 'm' + (p.month || mk(...M.monthOf(pages, meta, p.id)));
  if (isWeekly(p)) return 'w' + (p.week || M.key(M.weekOf(pages, meta, p.id)));
  if (M.isDaily(p.kind)) return 'd' + (p.day || M.key(M.dayOf(pages, p.id)));
  return null;
}
/** 이름표가 든 달 (위클리는 그 주 목요일의 달) */
function monthKey(lab) {
  const s = lab.slice(1);
  if (lab[0] === 'w') { const d = M.ymd(s); if (d) return M.key(M.addDays(d, 3)).slice(0, 7); }
  return s.slice(0, 7);
}
/** 두 기기가 같은 날 쪽을 따로 만들어도 한 장 (앱 Store.fixedID 와 같은 셈: SHA-256 앞 16바이트, 버전 5) */
async function fixedID(s) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).slice(0, 16);
  b[6] = (b[6] & 0x0F) | 0x50; b[8] = (b[8] & 0x3F) | 0x80;
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
/** 지금 쪽을 보고 가장 가까운 구성 (구성을 고르기 전 다이어리) */
export function guess(pages, meta) {
  if (meta.plan && meta.plan.combo) return { combo: meta.plan.combo, from: meta.plan.from, to: meta.plan.to };
  const w = pages.some(p => p.kind.startsWith('weekly')), dd = pages.some(p => M.isDaily(p.kind));
  const ms = pages.filter(p => p.kind === 'monthly').map(p => { const [y, m] = p.month ? ymOf(p.month) : M.monthOf(pages, meta, p.id); return y * 12 + m; });
  const p = fresh(); p.combo = w && dd ? 3 : dd ? 2 : 1;
  if (ms.length) { const a = Math.min(...ms), b = Math.max(...ms); p.from = mk(Math.floor((a - 1) / 12), (a - 1) % 12 + 1); p.to = mk(Math.floor((b - 1) / 12), (b - 1) % 12 + 1); }
  return p;
}
/** 구성대로 다시 놓은 쪽 목록 (페이지는 고치지 않아요) → { add, drop, keep, total, out, added, removed, stamp } */
export async function apply(pages, meta, book, plan, hasInk, { ids = true, now = new Date() } = {}) {
  const labs = new Map(pages.map(p => [p.id, dated(p) ? label(pages, meta, p) : null]));
  const front = [], tail = {}, pool = {}; let cur = null;
  for (const p of pages) {
    const l = labs.get(p.id);
    if (l) { if (p.kind === 'monthly' || cur == null) cur = monthKey(l); (pool[l] ||= []).push(p); }
    else if (cur) (tail[cur] ||= []).push(p); else front.push(p);
  }
  const blocks = {}, used = new Set(), added = [], paper = Number.isInteger(meta.fixedPaper) ? meta.fixedPaper : 1;
  for (const [k, ls] of frames(plan, now)) {
    const b = [];
    for (const l of ls) {
      const have = (pool[l] || []).find(p => !used.has(p.id));
      if (have) { b.push(have); used.add(have.id); continue; }
      const s = l.slice(1), p = l[0] === 'm' ? { kind: 'monthly', month: s } : l[0] === 'w' ? { kind: M.WEEKLY[0], week: s } : { kind: M.DAILY[0], day: s };
      const np = Object.assign({ id: ids ? await fixedID(`${book || 'main'}-${l}`) : 'new-' + l, paper, items: [] }, p);
      b.push(np); added.push(np);
    }
    blocks[k] = b;
  }
  // 구성에 없는 쪽: 쓴 것이 있으면 그 달 자리에 날짜순으로 남기고, 빈 틀은 빼요
  const extra = {}, removed = []; let keep = 0;
  for (const [l, ps] of Object.entries(pool)) for (const p of ps) if (!used.has(p.id)) {
    if (written(p, hasInk)) { (extra[monthKey(l)] ||= []).push([l, p]); keep += 1; } else removed.push(p.id);
  }
  // 2026-12-23 문쌤: 먼슬리 · 위클리 · 데일리는 날짜 묶음 안에서만 이어지게 — 노트 · 여행 같은 날짜 없는 쪽은 날짜 묶음이 다 끝난 뒤에
  let out = front.slice();
  for (const k of [...new Set([...Object.keys(blocks), ...Object.keys(extra)])].sort()) {
    out = out.concat(blocks[k] || [], (extra[k] || []).sort((a, b) => a[0].slice(1) < b[0].slice(1) ? -1 : a[0].slice(1) > b[0].slice(1) ? 1 : a[0] < b[0] ? -1 : 1).map(x => x[1]));
  }
  for (const k of Object.keys(tail).sort()) out = out.concat(tail[k]);
  // 날짜 이름표를 박아 둘 쪽 (순서가 바뀌어도 날짜가 안 바뀌게)
  const stamp = [];
  for (const p of pages) {
    const l = labs.get(p.id); if (!l) continue;
    const f = p.kind === 'monthly' ? 'month' : isWeekly(p) ? 'week' : 'day';
    if (p[f] !== l.slice(1)) stamp.push([p, f, l.slice(1)]);
  }
  return { add: added.length, drop: removed.length, keep, total: out.length, out, added, removed, stamp };
}
