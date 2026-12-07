// 🛰 연구소 첫 화면 (2026-12-03): '관측실 + 대시보드' 한 장
// 자료는 안티그래비티 · Claude 같은 에이전트가 넣고(tools/lab.mjs), 이 화면은 보기만 해요.
// 숫자는 app.js 가 모아서 D 로 넘겨요 (dashData). 이 파일은 그리기만 해요.
// 📁 연수 자료함(#kit)도 여기서 그려요 (kitView).

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = (d) => (d ? `${+d.slice(5, 7)}/${+d.slice(8, 10)}` : '');
const dd = (n) => (n === 0 ? 'D-DAY' : n > 0 ? `D-${n}` : `D+${-n}`);
const money = (n) => (n == null ? '—' : (+n).toFixed(2));
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

const box = (cls, title, right, body) => `<section class="ob-box ${cls}"><div class="ob-h"><span>${title}</span>${right || ''}</div>${body}</section>`;
// ★ 별표 단추: 누르면 내 공문에 넣고, 한 번 더 누르면 빼요 (r = { k 줄 열쇠, star, title })
export const starBtn = (r) => `<button type="button" class="gstar ${r.star ? 'on' : ''}" data-act="star" data-v="${esc(r.k)}" aria-pressed="${!!r.star}" aria-label="${esc(r.title)} 별표" title="${r.star ? '별표 빼기' : '내 공문으로 별표'}">${r.star ? '★' : '☆'}</button>`;
const EYE = (off) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>${off ? '<path d="M4 4l16 16"/>' : ''}</svg>`;
const hideBtn = (r) => `<button type="button" class="geye" data-act="ghide" data-v="${esc(r.k)}" aria-label="${esc(r.title)} ${r.hid ? '다시 보이기' : '숨기기'}" title="${r.hid ? '다시 보이기' : '숨기기'}">${EYE(!r.hid)}</button>`;
const go = (href, label) => `<a class="ob-more" href="${href}">${label} →</a>`;

// ---------- 첫 화면 ----------
export function dashView(D) {
  const t = D.today, wd = DOW[new Date(`${t}T00:00:00`).getDay()];
  const pills = [
    D.brief ? ['ok', `브리핑 ${esc(md(D.brief.date))} 받음`] : ['', '브리핑 아직 없음'],
    D.intake.review ? ['warn', `확인 기다림 ${D.intake.review}장`] : null,
    D.intake.errors ? ['bad', `읽지 못한 자료 ${D.intake.errors}개`] : null,
    ['', `에이전트가 넣은 카드 7일 ${D.intake.agent7}장`],
  ].filter(Boolean).map(([c, s]) => `<span class="ob-pill ${c}"><i></i>${s}</span>`).join('');
  const quick = [['#kit', '연수 자료함', 'hot'], ['radar/', '공문 레이더'], ['#boss', '사장실'], ['#books', '자료집 · 가이드북'], ['/blog/', '블로그 후기 쓰기'], ['village/', '3D 마을 구경']]
    .map(([h, l, c]) => `<a class="ob-q ${c || ''}" href="${h}">${l}</a>`).join('');
  return `<div class="ob">
    <header class="ob-top">
      <div><b class="ob-title">문쌤의 AI 연구소</b><span class="ob-now">${esc(t)} ${wd}</span></div>
      <div class="ob-pills">${pills}</div>
      <nav class="ob-quick" aria-label="바로 가기">${quick}</nav>
    </header>
    <div class="ob-grid">
      ${urgentBox(D)}
      ${kitBox(D)}
      ${briefBox(D)}
      ${creditBox(D)}
      ${coverBox(D)}
      ${ledgerBox(D)}
      ${gongBox(D)}
      ${timelineBox(D)}
      ${recentBox(D)}
      ${roomsBox(D)}
      ${inputBox(D)}
    </div>
  </div>`;
}

function urgentBox(D) {
  const [first, ...rest] = D.urgent;
  const body = first
    ? `<div class="ob-big"><b class="coral">${first.n != null ? dd(first.n) : '지금'}</b></div>
       <div class="ob-lead">${esc(first.t)}</div>
       <ul class="ob-list">${rest.map((x) => `<li><b class="peach">${x.n != null ? dd(x.n) : '·'}</b><span>${esc(x.t)}</span>${x.room ? `<a href="#${esc(x.room)}">${esc(x.roomName)}</a>` : ''}</li>`).join('')}</ul>
       ${first.room ? `<p class="ob-note"><a href="#${esc(first.room)}">${esc(first.roomName)}</a>에서 열어요</p>` : ''}`
    : '<p class="ob-calm">3일 안에 급한 일이 없어요.</p>';
  return box('s5', '급하게 할 일 · 3일 안', `<span class="mono">n = ${D.urgent.length}</span>`, body
    + (D.hidden ? `<p class="ob-note">내 일 아님으로 뺀 일 ${D.hidden}개 · 사장실 책상에서 다시 보여요</p>` : ''));
}

function kitBox(D) {
  const k = D.kit, max = Math.max(1, ...k.rows.map((r) => r.pads + r.files + r.links));
  const rows = k.rows.slice(0, 6).map((r) => `<a class="ob-kr" href="#kit" data-act="kitGo" data-v="${esc(r.key)}">
      <span class="nm">${esc(r.name)}</span><span class="n">${r.pads}</span><span class="n">${r.files}</span><span class="n">${r.links}</span>
      <span class="bar"><i style="width:${Math.round(((r.pads + r.files + r.links) / max) * 100)}%"></i></span></a>`).join('');
  return box('s7 ob-kit', '연수 자료함 · 패들렛 · 첨부 파일 · 링크를 연수별로', `<span class="mono">폴더 ${k.rows.length} · 패들렛 ${k.pads} · 파일 ${k.files}</span>`,
    `<div class="ob-kt"><span>연수</span><span>패들렛</span><span>파일</span><span>링크</span><span></span></div>${rows || '<p class="ob-calm">연수 자료가 들어오면 여기에 모여요.</p>'}
     <a class="ob-cta" href="#kit">연수 자료함 열기</a>`);
}

function briefBox(D) {
  const b = D.brief;
  const btn = `<button type="button" class="ob-btn" data-act="briefnow" ${D.briefing ? 'disabled' : ''}>${D.briefing ? 'AI가 쓰는 중…' : '지금 받기'}</button>`;
  if (!b) return box('s5', '아침 브리핑', btn, '<p class="ob-calm">매일 아침 6시 30분에 점검원이 써 둬요.</p>');
  const li = (xs, f) => (xs?.length ? `<ul class="ob-list">${xs.slice(0, 4).map(f).join('')}</ul>` : '');
  return box('s5 ob-brief', `아침 브리핑 · ${esc(md(b.date))}`, btn,
    `<p class="ob-head">${esc(b.headline || '')}</p>
     ${li(b.today, (s) => `<li><span>${esc(s)}</span></li>`)}
     ${li(b.soon, (s) => `<li><b class="mono">${esc(md(s.date) || s.date)}</b><span>${esc(s.title)}</span></li>`)}`);
}

function creditBox(D) {
  const c = D.credit, pct = c.left != null ? Math.max(0, Math.min(1, c.left / 100)) : 0;
  const R = 34, L = 2 * Math.PI * R;
  const max = Math.max(0.01, ...c.days.map((x) => x.v));
  const bars = c.days.map((x) => `<i title="${esc(md(x.d))} · $${x.v.toFixed(2)}" style="height:${Math.max(2, Math.round((x.v / max) * 100))}%"></i>`).join('');
  return box('s4', 'AI 크레딧', `<span class="mono">USD</span>`,
    `<div class="ob-credit">
      <svg viewBox="0 0 80 80" class="ob-ring" role="img" aria-label="남은 크레딧 ${money(c.left)}달러"><circle cx="40" cy="40" r="${R}" class="bg"/><circle cx="40" cy="40" r="${R}" class="fg" stroke-dasharray="${(L * pct).toFixed(1)} ${L.toFixed(1)}"/></svg>
      <div><b class="ob-num">${c.left != null ? '$' + money(c.left) : '—'}</b><small>${c.left != null ? '남음 (월 $100 기준 원)' : '콘솔 값을 아직 몰라요'}</small>
        <div class="ob-sub">${c.expDays != null ? `만료 <b class="${c.expDays <= 7 ? 'coral' : ''}">${dd(c.expDays)}</b> · ${esc(md(c.exp))}` : ''}${c.paid != null ? ` · 구매 $${money(c.paid)}` : ''}</div></div>
    </div>
    <div class="ob-spark" aria-label="최근 14일 연구소 AI 쓴 값">${bars}</div>
    <p class="ob-note">14일 연구소 AI 쓴 값 · 7일 $${money(c.week)} · 이번 달 $${money(c.month)}${c.proj != null ? ` · 이 속도면 만료일에 $${money(c.proj)} 남아요` : ''}</p>`);
}

function coverBox(D) {
  const list = D.coverage.map((c) => `<li><b>${esc(c.name)}</b><span class="mono">${c.upto ? esc(c.upto.replace(/년 |월 /g, '.').replace('일', '')) + '까지' : '아직 없음'}</span><small>${esc(c.miss)}</small></li>`).join('');
  return box('s3 ob-cover', '문서대장 어디까지 올렸나', '', list ? `<ul>${list}</ul>${go('#boss', '문서대장')}` : '<p class="ob-calm">문서대장 캡쳐가 아직 없어요.</p>');
}

function ledgerBox(D) {
  const L = D.ledger;
  const sum = L.sum.length || L.neis ? `<div class="ob-chips">${L.neis ? `<span class="neis">나이스 ${L.neis.y}학년도 ${L.neis.n}건 <b class="mono">${L.neis.t}</b></span>` : ''}${L.sum.map(([t, n]) => `<span>${esc(t)} <b class="mono">${n}</b></span>`).join('')}</div>` : '';
  const todo = L.todo.slice(0, 5).map((r) => `<li><span class="ob-st ${esc(r.st[0])}">${esc(r.st[1])}</span><span>${esc(r.title)}</span><small>${esc(r.todo)}</small></li>`).join('');
  return box('s5', '연수 신청 · 이수 기록', `<span class="mono">연수 ${L.n}</span>`,
    `${sum}${todo ? `<ul class="ob-list ob-ledger">${todo}</ul>` : '<p class="ob-calm">남은 일이 있는 연수가 없어요.</p>'}${go('#boss', '연수 대장')}`);
}

// ★ 내 공문 (2026-12-07): 왼쪽 = 별표 단 공문, 오른쪽 = 문서대장의 새 공문. ☆ 를 누르면 왼쪽으로 가요
function gongBox(D) {
  const r = D.radar, g = D.gong;
  const li = (x) => `<li>${starBtn(x)}<span>${esc(x.title)}<small>${esc(md(x.date))} · ${esc(x.dept)}</small></span>${hideBtn(x)}</li>`;
  return box('s7 ob-gong', '★ 내 공문', `<span class="mono">${g.mine.length}</span>`,
    `<div class="ob-g2">
      <div><h3>별표 단 공문</h3>${g.mine.length ? `<ul id="gongMine">${g.mine.map(li).join('')}</ul>` : '<p class="ob-calm">새 공문 앞의 ☆ 를 누르면 여기에 모여요.</p>'}</div>
      <div><h3>새 공문 <small>최근 14일 ${r.n14} · 신청 ${r.apply.length} · 제출 ${r.submit.length}</small></h3>${g.rest.length ? `<ul id="gongNew">${g.rest.map(li).join('')}</ul>` : '<p class="ob-calm">문서대장이 아직 비어 있어요.</p>'}</div>
    </div>
    ${go('radar/', `공문 레이더에서 ${r.total}건 모두 보기`)}`);
}

function inputBox(D) {
  return box('s3 ob-in', '자료 넣는 법', '',
    `<ol><li>공문 PDF · 캡쳐 · 패들렛 주소를 <b>안티그래비티(또는 Claude)</b> 채팅에 넣어요</li><li>"연구소에 넣어줘" 라고 말해요</li><li>여기서 확인해요</li></ol>
     <p class="ob-note">읽는 중 ${D.intake.reading} · 확인 기다림 ${D.intake.review} · <a href="#lobby">웹에서 직접 넣기</a></p>`);
}

function timelineBox(D) {
  const days = 15, t0 = new Date(`${D.today}T00:00:00`);
  const pos = (d) => Math.round((new Date(`${d}T00:00:00`) - t0) / 864e5);
  const ticks = [...Array(days + 1)].map((_, i) => { const x = new Date(t0); x.setDate(x.getDate() + i); return `<span class="tk" style="left:${(i / days) * 100}%"><i></i>${i % 3 ? '' : `${x.getMonth() + 1}/${x.getDate()}`}</span>`; }).join('');
  const marks = D.upcoming.filter((e) => pos(e.date) >= 0 && pos(e.date) <= days).slice(0, 12).map((e, i) => {
    const p = pos(e.date), side = p === 0 ? 'l' : p >= days - 1 ? 'r' : 'c';
    return `<span class="mk ${side} ${p <= 3 ? 'hot' : ''}" style="left:${(p / days) * 100}%;--row:${i % 3}" title="${esc(md(e.date))} · ${esc(e.title)}"><i></i><em>${esc(e.title.slice(0, 18))}</em></span>`;
  }).join('');
  return box('s12', '일정 · 앞으로 15일', go('#boss', '사장실 달력'), `<div class="ob-tl"><div class="axis"></div>${ticks}${marks}</div>`);
}

function recentBox(D) {
  return box('s5', '최근 들어온 자료', `<span class="mono">카드 ${D.cardsN}</span>`,
    D.recent.length ? `<ul class="ob-list ob-recent">${D.recent.map((c) => `<li><b class="mono">${esc(c.at)}</b><a href="#${esc(c.room)}" data-act="edit" data-id="${esc(c.id)}">${esc(c.title)}</a><small>${esc(c.roomName)}${c.agent ? ' · 에이전트' : ''}</small></li>`).join('')}</ul>` : '<p class="ob-calm">아직 없어요.</p>');
}

function roomsBox(D) {
  const max = Math.sqrt(Math.max(1, ...D.rooms.map((r) => r.n)));
  return box('s4', '방별 카드', '<span class="mono">막대 = √n</span>',
    `<ul class="ob-rooms">${D.rooms.map((r) => `<li><a href="#${esc(r.k)}">${esc(r.name)}</a><span class="bar"><i style="width:${Math.round((Math.sqrt(r.n) / max) * 100)}%"></i></span><b class="mono">${r.n}</b></li>`).join('')}</ul>
     <p class="ob-note">방 이름을 누르면 3D 방으로 들어가요 · <a href="village/">3D 마을 구경</a></p>`);
}

// ---------- 📁 연수 자료함 ----------
const EXT = (n) => (String(n || '').match(/\.(\w{2,5})$/)?.[1] || 'PDF').toUpperCase();
const low = (...a) => esc(a.join(' ').toLowerCase());

export function kitView(K) {
  const nav = K.groups.map((g) => `<button type="button" class="kit-nav" data-act="kitGo" data-v="${esc(g.key)}">
      <small>${[g.when && md(g.when), g.host].filter(Boolean).map(esc).join(' · ')}</small><b>${esc(g.name)}</b>
      <span class="kit-tags">${g.club ? `<span class="on">법령 · 지침 ${g.club.laws.length}</span><span>낱말 ${g.club.words.length}</span><span>뉴스 ${g.club.news.length}</span>` : ''}<span class="${g.pads.length ? 'on' : ''}">패들렛 ${g.pads.length}</span><span class="${g.files.length ? 'on dark' : ''}">파일 ${g.files.length}</span><span>링크 ${g.links.length}</span></span></button>`).join('');
  const chips = [['all', '모두'], ['pad', '패들렛만'], ['file', '파일만'], ['link', '링크만'], ['due', '마감 있는 것']]
    .map(([v, l]) => `<button type="button" class="kit-chip ${K.type === v ? 'on' : ''}" data-act="kitType" data-v="${v}">${l}</button>`).join('');
  return `<div class="ob kit" data-type="${esc(K.type)}">
    <header class="kit-head"><a href="#home">← 연구소 첫 화면</a><h1>연수 자료함</h1>
      <p>연수마다 패들렛 · 첨부 파일 · 링크를 모았어요. 연수 기록실 · 마스터교원 연수실 · 링크 서재 · AI 교육 연구실에 흩어진 카드를 연수 이름으로 묶어요.</p></header>
    <div class="kit-kpi"><div><small>연수</small><b>${K.groups.filter((g) => !g.club).length}</b></div><div><small>패들렛</small><b>${K.pads}</b><small>판</small></div><div><small>첨부 파일</small><b>${K.files}</b><small>개</small></div><div><small>링크</small><b>${K.links}</b><small>개</small></div></div>
    <div class="kit-bar"><label><span class="sr">연수 자료 찾기</span><input id="kitQ" type="search" placeholder="연수 이름 · 파일 이름 · 패들렛 칸 제목으로 찾기" value="${esc(K.q)}" autocomplete="off"></label><div class="kit-chips">${chips}</div></div>
    <div class="kit-two">
      <nav class="kit-left" aria-label="연수 목록">${nav}</nav>
      <div class="kit-right">${K.groups.map(groupSec).join('') || '<p class="ob-calm">연수 자료가 아직 없어요.</p>'}</div>
    </div>
    <p class="kit-empty" hidden>찾는 자료가 없어요.</p>
  </div>`;
}

// 📁 교사연구회 폴더: 드라이브 · 근거 법령과 지침 · 관련 낱말 · 관련 뉴스 (clubs.js)
function clubParts(g) {
  const c = g.club; if (!c) return '';
  const row = (t, sub, u) => `<div class="kit-link" data-s="${low(g.name, t, sub)}" data-k="link"><span>${esc(t)}<small>${esc(sub)}</small></span><a href="${esc(u)}" target="_blank" rel="noopener">열기</a></div>`;
  return `<div class="kit-part" data-part="link"><h3>연구회 드라이브</h3><div class="kit-drive" data-s="${low(g.name, '드라이브 drive')}" data-k="link">${c.drive ? `<a class="ob-btn on" href="${esc(c.drive)}" target="_blank" rel="noopener">구글 드라이브 열기</a>` : ''}<button type="button" class="ob-btn" data-act="clubDrive" data-v="${esc(g.key)}">${c.drive ? '주소 바꾸기' : '드라이브 주소 넣기'}</button></div></div>
    <div class="kit-part" data-part="link"><h3>근거 법령 · 지침 <small>${c.laws.length}</small></h3>${c.laws.map(([t, sub, u]) => row(t, sub, u)).join('')}${c.base ? `<details class="kit-law" data-s="${low(g.name, c.base.title, ...c.base.laws.flatMap((l) => [l[0], ...l[2]]))}" data-k="link"><summary>${esc(c.base.title)} · 조문 ${c.base.laws.length}개 펼치기</summary>${c.base.laws.map(([n, u, ps]) => `<h4>${esc(n)} <a href="${esc(u)}" target="_blank" rel="noopener">원문</a></h4>${ps.map((p) => `<p class="${/^[0-9-]/.test(p) ? 'ho' : ''}">${esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</p>`).join('')}`).join('')}<p class="src">${esc(c.base.by)} · <a href="${esc(c.base.url)}" target="_blank" rel="noopener">보도자료</a></p></details>` : ''}</div>
    <div class="kit-part" data-part="word"><h3>관련 낱말 <small>${c.words.length}</small></h3><dl class="kit-words">${c.words.map(([w, d]) => `<div data-s="${low(g.name, w, d)}" data-k="word"><dt>${esc(w)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></div>
    <div class="kit-part" data-part="link"><h3>관련 뉴스 <small>${c.news.length}</small></h3>${c.news.map(([d, t, by, u]) => row(t, `${d.replaceAll('-', '. ')}. · ${by}`, u)).join('')}</div>`;
}
function groupSec(g) {
  const pads = g.pads.map((p) => `<div class="kit-pad" data-s="${low(g.name, p.label, p.url, ...p.cards.map((c) => c.title))}" data-k="pad">
      <div class="r"><b>${esc(p.label)}</b><span class="mono">${p.cards.length}장</span></div>
      <a class="u" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.url.replace(/^https:\/\//, ''))}</a>
      <div class="r btns"><a class="ob-btn on" href="${esc(p.url)}" target="_blank" rel="noopener">열기</a><button type="button" class="ob-btn" data-act="copy" data-v="${esc(p.url)}">주소 복사</button></div>
      <details><summary>카드 ${p.cards.length}장 펼치기</summary><ul>${p.cards.map((c) => `<li><a href="#${esc(c.room)}" data-act="edit" data-id="${esc(c.id)}">${esc(c.title)}</a>${c.posts ? `<small> · 글 ${c.posts}</small>` : ''}</li>`).join('')}</ul></details>
    </div>`).join('');
  const fileRow = (f) => `<div class="kit-file" data-s="${low(g.name, f.name, f.from)}" data-k="file">
      <span class="ext ${EXT(f.name) === 'PDF' ? 'pdf' : EXT(f.name) === 'HWP' ? 'hwp' : ''}">${EXT(f.name)}</span>
      <span class="fn">${esc(f.name)}<small>${esc(f.from)}</small></span>
      ${f.path ? `<a data-path="${esc(f.path)}" target="_blank" rel="noopener">열기</a>` : `<a href="${esc(f.url)}" target="_blank" rel="noopener">열기</a>`}</div>`;
  // 파일이 많으면 6개만 보이고 나머지는 접어 둬요 (찾기를 하면 저절로 펼쳐져요)
  const files = g.files.slice(0, 6).map(fileRow).join('') + (g.files.length > 6 ? `<details class="kit-more"><summary>파일 ${g.files.length - 6}개 더 보기</summary>${g.files.slice(6).map(fileRow).join('')}</details>` : '');
  const links = g.links.map((l) => `<div class="kit-link" data-s="${low(g.name, l.title, l.url)}" data-k="link"><span>${esc(l.title)}</span><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48))}</a></div>`).join('');
  const dues = g.dues.map((d) => `<div class="kit-due" data-s="${low(g.name, d.title)}" data-k="due"><b class="mono ${d.n <= 3 ? 'coral' : ''}">${dd(d.n)}</b><span>${esc(d.title)}</span><small>${esc(md(d.date))}</small></div>`).join('');
  return `<section class="kit-sec" id="kit-${esc(g.key)}">
    <div class="kit-sh"><small>${[g.when && g.when.replaceAll('-', '. ') + '.', g.host].filter(Boolean).map(esc).join(' · ')} · 카드 ${g.cards}</small><h2>${esc(g.name)}</h2></div>
    ${clubParts(g)}
    ${dues ? `<div class="kit-part" data-part="due"><h3>마감 · 할 일</h3>${dues}</div>` : ''}
    ${pads ? `<div class="kit-part" data-part="pad"><h3>패들렛 <small>${g.pads.length}판</small></h3><div class="kit-pads">${pads}</div></div>` : ''}
    ${files ? `<div class="kit-part" data-part="file"><h3>첨부 파일 <small>원본 그대로 보관 중</small></h3>${files}</div>` : ''}
    ${links ? `<div class="kit-part" data-part="link"><h3>링크</h3>${links}</div>` : ''}
  </section>`;
}

// 찾기 · 거르기: 화면을 다시 그리지 않고 숨기기만 해요 (글을 쓰는 동안 칸이 사라지지 않게)
export function kitFilter(root, q, type) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  root.querySelectorAll('.kit-more').forEach((d) => { d.open = words.length > 0 || type === 'file'; });
  root.querySelectorAll('.kit-sec').forEach((sec) => {
    let any = 0;
    sec.querySelectorAll('.kit-part').forEach((part) => {
      let n = 0;
      part.querySelectorAll('[data-s]').forEach((el) => {
        const ok = (type === 'all' || el.dataset.k === type) && words.every((w) => el.dataset.s.includes(w));
        el.hidden = !ok; if (ok) n++;
      });
      part.querySelectorAll('.kit-more').forEach((d) => { d.hidden = !d.querySelector('[data-s]:not([hidden])'); });
      part.hidden = !n; any += n;
    });
    sec.hidden = !any; shown += any;
  });
  const e = root.querySelector('.kit-empty'); if (e) e.hidden = !!shown;
}
