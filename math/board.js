/* 수학한장 — 엄마아빠 [실시간] 게시판 세 장 (2026-12-26, 거실 TV에 띄워 두는 화면)
   ① 두 칸 공책  ② 오늘의 수학 길  ③ 오늘 공부 게시판. 장마다 [접기] 단추가 있어요.
   window.MBOARD.html(c) → 화면 글. c = { kids, live:{아이:{step,n,res,q}}, fold:{a,b,c}, tv, … } */
(function(){
"use strict";
const BG = ["#F6DE8D", "#D3C6EE", "#F5C9B8", "#BFE0D4"], SOFT = ["#FFF6D6", "#F0EBFA", "#FDEFE9", "#E9F5F0"];
const WD = "일월화수목금토";
function html(c){
  const { esc, fx, kface, dkey, weekDays, dayLog, stepById } = c, today = dkey(), d = new Date();
  const hm = t => { const x = new Date(t), h = x.getHours(); return `${h % 12 || 12}:${String(x.getMinutes()).padStart(2, "0")}`; };
  const uname = id => { const s = id && stepById(id); return s ? s.title : "섞은 문제"; };
  const lo = l => l.n && l.ok / l.n < .8;
  const K = c.kids.map((k, i) => {
    const L = dayLog(k, today), n = L.reduce((a, l) => a + l.n, 0), ok = L.reduce((a, l) => a + l.ok, 0), v = c.live[k.id] || null, res = v ? String(v.res || "").split("").map(Number) : [];
    const week = weekDays().map(x => dayLog(k, dkey(x)).reduce((a, l) => a + l.n, 0));
    const by = {}; (k.log || []).slice(-60).forEach(l => { if (l.step){ const b = by[l.step] = by[l.step] || [0, 0]; b[0] += l.ok; b[1] += l.n; } });
    const weak = Object.entries(by).filter(([, b]) => b[1] >= 10 && b[0] / b[1] < .8).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
    return { k, i, L, n:n + res.length, rate:n + res.length ? Math.round((ok + res.filter(Boolean).length) / (n + res.length) * 100) : null, v, res, m:Math.max(1, v ? +v.n || 10 : 10), week, weak:weak ? uname(weak[0]) : "", bg:BG[i % 4], soft:SOFT[i % 4], name:esc(k.name) };
  });
  const last = x => x.L[x.L.length - 1];
  const state = x => x.v ? `<span class="lvl">지금 푸는 중</span>` : `<span class="lvl off">${last(x) ? "쉬는 중" : "아직 시작 전"}</span>`;
  const dot = (x, i) => { const done = i < x.res.length, cur = x.v && i === x.res.length; return `<i class="lvo ${done ? (x.res[i] ? "y" : "n") : cur ? "c" : "e"}">${done ? (x.res[i] ? "○" : "✕") : i + 1}</i>`; };
  const row = (t, n, l) => `<div class="lvr"><span class="lmu">${t}</span><span class="lvn">${n}</span><b class="${lo(l) ? "lo" : ""}">${l.ok} / ${l.n}</b></div>`;
  const list = (x, max) => { const R = x.L.slice(-max).reverse(), more = x.L.length - R.length; return R.length ? R.map(l => row(l.at ? hm(l.at) : "오늘", esc(uname(l.step)) + (l.src === "paper" ? " (종이)" : ""), l)).join("") + (more > 0 ? `<p class="lvnote">이보다 먼저 한 것 ${more}개</p>` : "") : `<p class="lvnote">오늘 끝낸 것이 아직 없어요.</p>`; };

  // ① 두 칸 공책
  const A = K.map(x => `<div class="lva"><div class="t" style="background:${x.bg}">${kface(x.k, 100)}<div class="nm lvn">${x.name}<div style="font:600 .5em/1.3 var(--sans)">${x.k.grade}학년</div></div><div class="sm"><b>${x.n}</b>오늘 푼 문제</div></div>
    <div class="b"><div style="display:flex;justify-content:space-between;align-items:center;gap:.8em">${state(x)}<span class="lvn">${x.v ? esc(uname(x.v.step)) : ""}</span></div>
      ${x.v ? `<div class="lvq"><span>${fx(x.v.q)}</span></div><div class="lvd" style="--m:${x.m}">${[...Array(x.m)].map((_, i) => dot(x, i)).join("")}</div>` : ""}
      <div><b class="unz" style="font-size:1.4em;font-weight:400">오늘 한 것</b>${list(x, 5)}</div>
      <div class="lmu" style="margin-top:auto">이번 주 ${x.week.filter(Boolean).length}일 했어요 · 스티커 ${x.k.stamps || 0}장</div></div></div>`).join("");

  // ② 수학 길: 풀 때마다 얼굴이 한 칸씩 깃발 쪽으로
  const flag = `<svg class="fl" viewBox="0 0 60 70" aria-hidden="true"><path d="M14 66V6l38 14-38 15" fill="#D9463B" stroke="#2B2723" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  const B = K.map(x => { const fin = !x.v && last(x), p = x.v ? Math.min(x.res.length, x.m) : fin ? x.m : 0;
    return `<div class="lvk" style="background:${x.soft}"><div class="t"><span class="nm lvn">${x.name} <span class="lmu" style="font:600 .55em var(--sans)">오늘 ${x.n}문제</span></span>${state(x)}</div>
      <div class="ln2">${x.v ? `<b class="lvn">${esc(uname(x.v.step))}</b><span>${fx(x.v.q)}</span>` : fin ? `<span class="lvn">다 왔어요 <b>${esc(uname(fin.step))}</b></span><span style="white-space:nowrap">${fin.ok} / ${fin.n}</span>` : "문제를 풀기 시작하면 얼굴이 길을 따라가요"}</div>
      <div class="lvw" style="--w:${x.m + 1};--p:${p}"><span class="fc">${kface(x.k, 100)}</span>${[...Array(x.m)].map((_, i) => fin ? `<i class="lvo" style="background:${x.bg}">${i + 1}</i>` : dot(x, i)).join("")}${flag}</div></div>`; }).join("");

  // ③ 게시판: 이번 주 막대 · 맞힌 비율 · 다시 볼 것 · 오늘 끝낸 것 모두
  const C1 = K.map(x => { const mx = Math.max(10, ...x.week), wi = (d.getDay() + 6) % 7; return `<div class="lvg"><div class="f" style="background:${x.bg}">${kface(x.k, 100)}<div class="u1 lvn" style="max-width:100%">${x.name}</div><div class="u2">${x.n}문제</div><div>${x.rate == null ? "아직 시작 전" : `맞힌 비율 ${x.rate}%`}</div></div>
    <div style="display:flex;flex-direction:column;gap:.7em"><div class="lvbar" aria-label="이번 주에 푼 문제 수">${x.week.map((n, i) => `<div>${n || ""}<i class="${n ? "" : "z"}" style="${n ? `height:${Math.max(6, n / mx * 66)}%;background:${i === wi ? x.bg : "#EDE6DA"}` : ""}"></i><span${i === wi ? ` style="font-weight:800"` : ""}>${"월화수목금토일"[i]}</span></div>`).join("")}</div>
      <div style="border-top:2px dashed #DDD3C6;padding-top:.5em"><b>다시 볼 것</b> ${x.weak ? esc(x.weak) : "지금은 없어요"}</div></div></div>`; }).join("");
  const all = K.flatMap(x => x.L.map((l, i) => ({ x, l, i }))).sort((a, b) => (b.l.at || 0) - (a.l.at || 0) || b.i - a.i).slice(0, 8);
  const lives = K.filter(x => x.v);
  const C2 = `<div class="lvg" style="display:block"><b class="unz" style="font-size:1.4em;font-weight:400">지금 푸는 중</b>${lives.length ? lives.map(x => `<div style="padding:.4em 0"><div style="display:flex;justify-content:space-between;gap:.8em;align-items:baseline"><span class="lvn"><b>${x.name}</b> ${esc(uname(x.v.step))}</span><b class="unz" style="font-size:1.4em;font-weight:400;white-space:nowrap">${x.res.length} / ${x.m}</b></div><div class="lvp"><i style="width:${x.res.length / x.m * 100}%;background:${x.bg}"></i></div></div>`).join("") : `<p class="lvnote">지금은 쉬는 중이에요.</p>`}</div>
    <div class="lvg" style="display:block"><b class="unz" style="font-size:1.4em;font-weight:400">오늘 끝낸 것</b>${all.length ? all.map(({ x, l }) => row(l.at ? hm(l.at) : "오늘", `<b style="font:inherit;font-weight:700">${x.name}</b> ${esc(uname(l.step))}`, l)).join("") : `<p class="lvnote">오늘 끝낸 것이 아직 없어요.</p>`}</div>`;

  const box = (id, t, body) => { const f = !!c.fold[id]; if (f && c.tv) return ""; return `<section class="lvb ${f ? "" : "open"}"><div class="lvh"><h2>${t}</h2><button data-fold="${id}" aria-expanded="${!f}">${f ? "펼치기" : "접기"}</button></div>${f ? "" : `<div class="lvc" style="--n:${Math.min(2, Math.max(1, K.length))}">${body}</div>`}</section>`; };
  const h = d.getHours(), when = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일 ${h < 12 ? "오전" : "오후"} ${hm(d)}`;
  if (!K.length) return `<div class="mbs"><p class="lvnote">[가족 · 설정]에서 아이를 먼저 더해 주세요.</p></div>`;
  return `<div class="mbs"><div class="lvtop"><span class="unz">${when}</span>${c.tv ? `<span class="pk">${[["a", "두 칸 공책"], ["b", "수학 길"], ["c", "게시판"]].map(([id, n]) => `<button data-fold="${id}" class="${c.fold[id] ? "" : "on"}" aria-pressed="${!c.fold[id]}">${n}</button>`).join("")}<button data-act="tvOff">끝내기</button></span>` : `<button class="big" data-act="tvOn">TV에 크게 보기</button>`}</div>
    ${c.login ? "" : `<p class="lvnote">다른 기기에서 푸는 모습을 보려면 로그인해 주세요. 지금은 이 기기에서 푼 것만 보여요.</p>`}
    ${box("a", "두 칸 공책", A)}${box("b", "오늘의 수학 길", B)}${box("c", "오늘 공부 게시판", C1 + C2)}</div>`;
}
window.MBOARD = { html };
})();
