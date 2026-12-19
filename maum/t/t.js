/* 마음한편 공유 테스트 화면 (2026-12-19) — 로그인 · 저장 없이, 결과는 링크(?r=) 안에만 */
(function () {
  'use strict';
  var T = window.MaumTests, MR = window.MaumRead, $v = document.getElementById('v');
  var ICON = '/admin/app-maum.jpg', STORE = 'https://apps.apple.com/kr/app/id6838529122';
  var TESTS = {
    mbti:      { kind: 'type16',        n: '16가지 성격 유형', s: '익숙한 네 글자 유형 틀', c: '#4E7FB8', tag: 'M' },
    temper:    { kind: 'temper',        n: '타고난 기질',     s: '태어날 때부터 가진 마음 바탕', c: '#C9765E', tag: '기' },
    character: { kind: 'character',     n: '살면서 다듬은 성격', s: '겪으며 자라는 마음 습관', c: '#3E9B63', tag: '성' },
    attach:    { kind: 'simple-attach', n: '가까운 사이 마음 스타일', s: '성인 애착을 두 축으로', c: '#D9A441', tag: '애' }
  };
  var ALL = ['mbti', 'temper', 'character', 'attach'];
  // 앱 포스터(shop/*.webp)와 같은 색: 16유형 = 빨강 봉지 · 기질 = 초록 들판 · 성격 = 주황 · 보라 · 가까운 사이 = 남색 밤
  TESTS.mbti.bg = '#E4573A'; TESTS.mbti.fg = '#fff'; TESTS.temper.bg = '#CFE5C9'; TESTS.temper.fg = '#1F4A2E';
  TESTS.character.bg = '#F2A07B'; TESTS.character.fg = '#3A1E12'; TESTS.attach.bg = '#25305E'; TESTS.attach.fg = '#fff';
  // 공유 모양 (네모 위로 화살표, 아이폰 공유 그림과 같은 꼴)
  var SHARE = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14.5V3.5M8 7.5l4-4 4 4"/><path d="M8.5 10.5H6.5v10h11v-10h-2"/></svg>';
  var PIC = Math.floor(Math.random() * 8);   // 섬 그림 여덟 장 중 하나
  function msgOf(title) { return '제 마음한편 검사 결과를 공유합니다! 저는 \'' + title + '\'래요.\n너도 해 보고 알려 줄래? 로그인 없이 9분이면 돼.\n'; }
  var qs = new URLSearchParams(location.search), one = qs.get('t'), keys = TESTS[one] ? [one] : ALL;
  var st = null, res = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(t) { var e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 2200); }
  function top(back) { return '<div class="top"><img src="' + ICON + '" alt=""><b>마음한편</b> 테스트' + (back ? '<button class="back" data-a="back">‹ 이전</button>' : '') + '</div>'; }
  function meta(k) { var s = T.start(TESTS[k].kind, { set: 0 }); return s.count; }

  // ── 문항: 대문 없이 바로, 한 단계 문항을 위에서 아래로 쭉 (2026-12-19 문쌤)
  function begin(i) { var k = keys[i], s = T.start(TESTS[k].kind, { set: 0 }); st = { i: i, k: k, s: s, a: [] }; list(); scrollTo(0, 0); }
  function tabs() {
    return '<div class="tabs">' + keys.map(function (k, j) { var x = TESTS[k], on = j === st.i, done = j < st.i;
      return '<span class="' + (on ? 'on' : done ? 'done' : '') + '"><i style="background:' + x.c + '">' + (keys.length > 1 ? j + 1 : x.tag) + '</i>' + esc(x.n.replace('가까운 사이 마음 스타일', '가까운 사이')) + '</span>'; }).join('') + '</div>';
  }
  function list() {
    var s = st.s, x = TESTS[st.k], many = keys.length > 1, prev = st.i > 0 ? view(keys[st.i - 1], res) : null;
    var h = '<div class="head">' + top() + tabs() + '<div class="prog"><s><u id="pu" style="width:0"></u></s><em id="pn">0 / ' + s.items.length + '</em></div></div>';
    if (prev) h += '<div class="done">' + st.i + '단계 ' + esc(TESTS[keys[st.i - 1]].n) + ' · <b>' + esc(prev.big) + '</b> ' + esc(prev.small) + '</div>';
    h += '<h1 class="sh">' + esc(x.n) + '</h1><p class="ss">' + esc(x.s) + ' · ' + esc(s.count) + (s.type === 'pick' ? ' · 둘 중 나와 더 가까운 쪽을 골라요' : ' · ' + esc(s.footer || '')) + '</p>';
    h += s.items.map(function (it, n) {
      var body;
      if (it.type === 'pick') body = '<div class="opts">' + it.options.map(function (o) { return '<button class="opt" data-q="' + n + '" data-v="' + o.value + '">' + esc(o.label) + '</button>'; }).join('') + '</div>';
      else { var o = it.options.slice().sort(function (a, b) { return b.value - a.value; });
        body = '<div class="lik">' + o.map(function (op) { return '<button data-q="' + n + '" data-v="' + op.value + '" aria-label="' + esc(op.label) + '"><i></i></button>'; }).join('') + '</div><div class="ends"><span>매우 그렇다</span><span>전혀 아니다</span></div>'; }
      return '<div class="qc" id="q' + n + '"><p class="qt"><em>' + (n + 1) + '</em>' + (it.type === 'pick' ? '' : esc(it.text)) + '</p>' + body + '</div>';
    }).join('');
    h += '<button class="go" data-a="done">' + (st.i < keys.length - 1 ? '다음: ' + esc(TESTS[keys[st.i + 1]].n) : '결과 보기') + '</button>'
      + '<p class="fine">로그인 없이 · 답과 결과는 어디에도 저장하지 않아요</p>'
      + (many ? '<div class="one">' + ALL.map(function (k) { return '<a href="?t=' + k + '">' + esc(TESTS[k].n) + '만</a>'; }).join('') + '</div>' : '<div class="one"><a href="./">네 가지 한 번에 하기</a></div>');
    $v.innerHTML = h;
  }
  function pick(b) {
    var n = Number(b.dataset.q); st.a[n] = Number(b.dataset.v);
    b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
    document.getElementById('q' + n).classList.add('ok');
    var got = st.a.filter(function (v) { return v != null; }).length, all = st.s.items.length;
    document.getElementById('pu').style.width = Math.round(got / all * 100) + '%'; document.getElementById('pn').textContent = got + ' / ' + all;
    var nx = miss(n + 1); if (nx >= 0) setTimeout(function () { go(nx); }, 180);
  }
  function miss(from) { var all = st.s.items.length; for (var j = 0; j < all; j++) { var q = (from + j) % all; if (st.a[q] == null) return q; } return -1; }
  function go(n) { var e = document.getElementById('q' + n), hd = document.querySelector('.head'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - hd.offsetHeight - 12, behavior: 'smooth' }); }
  function finish() {
    var m = miss(0); if (m >= 0) { toast('아직 답하지 않은 문항이 있어요'); go(m); document.getElementById('q' + m).classList.add('need'); return; }
    var sc = T.score(TESTS[st.k].kind, st.a, st.s.set); res[st.k] = { scores: sc.scores, code: sc.code };
    sheet(st.k);
  }
  // 검사 하나 끝 → 그 결과 팝업 + 공유하기 + 이어서 할까요 (2026-12-19 문쌤)
  function sheet(k) {
    KEEP = { r: res, mine: true };
    var w = view(k, res), f = w.f, x = TESTS[k], last = st.i >= keys.length - 1, nx = last ? null : TESTS[keys[st.i + 1]], bars = '';
    if (k === 'mbti') f.sections.forEach(function (s) { if (s.h === '네 가지 고르기') s.items.forEach(function (a) { bars += '<div class="axis"><div class="ab"><' + (a.leftOn ? 'b' : 'span') + '>' + esc(a.left) + '</' + (a.leftOn ? 'b' : 'span') + '><' + (a.leftOn ? 'span' : 'b') + '>' + esc(a.right) + '</' + (a.leftOn ? 'span' : 'b') + '></div><div class="bar"><div class="tr"><u style="width:' + Math.max(3, a.value) + '%"></u></div></div></div>'; }); });
    else if (k === 'attach') bars = bar('관계 불안', res.attach.scores[0], MR.bandName(res.attach.scores[0])) + bar('거리 두기', res.attach.scores[1], MR.bandName(res.attach.scores[1]));
    else { var names = Object.keys(MR.R), base = k === 'temper' ? 0 : 4; res[k].scores.forEach(function (v, j) { bars += bar(names[base + j], v, MR.bandName(v)); }); }
    var h = '<div class="sheet" id="sheet"><div class="sbox"><p class="k">' + (keys.length > 1 ? (st.i + 1) + '단계 결과 · ' : '') + esc(x.n) + '</p>'
      + '<h2>' + esc(k === 'mbti' ? res.mbti.code + ' · ' + f.nickname : f.nickname) + '</h2><p class="st">' + esc(f.hero.text) + '</p>' + bars
      + (f.profile && k === 'character' ? '<div class="nick">기질 + 성격 별명 · <b>' + esc(f.profile.name) + '</b></div>' : '')
      + (nx ? '<p class="ask">이어서 할까요?</p>' : '')
      + '<div class="duo"><button class="s" data-a="share">' + SHARE + '공유하기</button>'
      + (nx ? '<button class="p" data-a="next">다음: ' + esc(nx.n) + '</button></div><p class="fine">' + esc(meta(keys[st.i + 1])) + (keys.length - st.i - 1 > 1 ? ' · 남은 검사 ' + (keys.length - st.i - 1) + '개' : ' · 마지막 검사예요') + '</p>'
            : '<button class="p" data-a="all">' + (keys.length > 1 ? '네 가지 결과 보기' : '자세한 풀이 보기') + '</button></div>')
      + '</div></div>';
    $v.insertAdjacentHTML('beforeend', h); document.body.style.overflow = 'hidden';
  }
  function unsheet() { var e = document.getElementById('sheet'); if (e) e.remove(); document.body.style.overflow = ''; }

  // ── 결과 한 줄 요약
  function full(k, r) {
    var x = r[k]; if (!x) return null; var o = { at: new Date() };
    if (k === 'temper') o.other = r.character ? { scores: r.character.scores } : null;
    if (k === 'character') o.other = r.temper ? { scores: r.temper.scores } : null;
    return T.result(TESTS[k].kind, x.scores, x.code, o);
  }
  function view(k, r) {
    var f = full(k, r), x = r[k];
    if (k === 'mbti') return { big: x.code, small: f.nickname, f: f };
    if (k === 'attach') return { big: f.nickname, small: f.hero.text.split('.')[0], f: f };
    var names = (MR && Object.keys(MR.R)) || [], base = k === 'temper' ? 0 : 4, t = 0;
    x.scores.forEach(function (v, j) { if (v > x.scores[t]) t = j; });
    return { big: names[base + t], small: (k === 'temper' ? '가장 큰 기질' : '가장 큰 성격') + ' · ' + x.scores[t], f: f };
  }

  // ── 결과 링크 (서버 없이 주소 안에)
  function enc(r) { return Object.keys(r).map(function (k) { return k[0] + '.' + (r[k].code ? r[k].code + '.' : '') + r[k].scores.join('-'); }).join('_'); }
  function dec(s) {
    var r = {}, by = { m: 'mbti', t: 'temper', c: 'character', a: 'attach' };
    String(s || '').split('_').forEach(function (p) { var a = p.split('.'), k = by[a[0]]; if (!k) return;
      var code = a.length > 2 ? a[1] : '', sc = a[a.length - 1].split('-').map(Number);
      if (sc.every(function (n) { return n >= 0 && n <= 100; })) r[k] = { scores: sc, code: code }; });
    return r;
  }

  // ── 결과 화면
  var KEEP = null;
  function result(r, mine) {
    KEEP = { r: r, mine: mine };
    var ks = ALL.filter(function (k) { return r[k]; }), V = {}; ks.forEach(function (k) { V[k] = view(k, r); });
    var prof = V.temper && V.temper.f.profile, title = prof ? prof.name : V[ks[0]].f.nickname;
    var sum = prof ? prof.text.split('.')[0] + '.' : V[ks[0]].f.hero.text.split('.')[0] + '.';
    // 알록달록 결과 카드 (2026-12-19): 앱 그림 그대로 = 손 흔드는 캐릭터(card/me) · 섬 그림(card/b0), 검사마다 앱 포스터 색
    var h = top() + '<div class="pop"><img class="isl" src="../card/b' + PIC + '.webp" alt=""><img class="me" src="../card/me.webp" alt="">'
      + '<div class="pt"><small>' + (mine ? '나의 마음한편 결과' : '친구가 보낸 마음한편 결과') + '</small><h1>' + esc(title) + '</h1><p>' + esc(sum) + '</p></div></div>'
      + '<div class="ptiles">' + ks.map(function (k) { return '<div class="pti" style="background:' + TESTS[k].bg + ';color:' + TESTS[k].fg + '"><small>' + esc(TESTS[k].n) + '</small><b>' + esc(V[k].big) + '</b><span>' + esc(V[k].small) + '</span></div>'; }).join('') + '</div>';
    if (mine) h += '<div class="send"><h3>친구에게 보내기</h3><p class="k">글은 그대로 보내도 되고, 고쳐서 보내도 돼요. 결과 사진과 함께 가요.</p>'
      + '<textarea id="msg" rows="4">' + esc(msgOf(title)) + '</textarea>'
      + '<div class="duo"><button class="s" data-a="img">사진 저장</button><button class="p" data-a="sendimg">' + SHARE + '사진이랑 같이 보내기</button></div>'
      + '<button class="txt" data-a="sendtxt">글과 링크만 보내기</button></div>';
    else h += '<button class="go" data-a="me" style="margin-top:14px">나도 해 보기</button>';
    ks.forEach(function (k) { h += detail(k, V[k], r, mine); });
    h += '<a class="app" href="' + STORE + '" target="_blank" rel="noopener"><img src="' + ICON + '" alt=""><div><b>마음한편 앱에서 더 보기</b><span>친구 · 가족과 결과를 맞춰 닮은 점 · 다른 점, 9가지 마음 유형 · 행동 스타일까지</span></div></a>'
      + '<p class="fine">활동용 테스트예요. 표준화된 심리검사나 진단이 아니에요.<br>마음은 요즘의 상황과 경험에 따라 얼마든지 달라져요.</p>'
      + (mine ? '<div class="one"><a href="./">처음부터 다시</a></div>' : '');
    $v.innerHTML = h; scrollTo(0, 0);
  }
  function bar(label, v, sub) {
    return '<div class="bar"><div class="bt">' + esc(label) + '<span>' + esc(sub) + ' · ' + v + '</span></div><div class="tr"><i class="z"></i><u style="width:' + Math.max(3, v) + '%;"></u></div></div>';
  }
  function detail(k, vw, r, mine) {
    var f = vw.f, x = TESTS[k], h = '<div class="sec"><p class="k">' + esc(x.n) + '</p><h3>' + esc(k === 'mbti' ? r.mbti.code + ' · ' + f.nickname : f.nickname) + '</h3>';
    if (k === 'mbti') {
      h += '<p>' + esc(f.hero.text) + '</p>';
      f.sections.forEach(function (s) { if (s.type !== 'box') return;
        if (s.h === '네 가지 고르기') s.items.forEach(function (a) { h += '<div class="axis"><small>' + esc(a.title) + '</small><div class="ab"><' + (a.leftOn ? 'b' : 'span') + '>' + esc(a.left) + '</' + (a.leftOn ? 'b' : 'span') + '><' + (a.leftOn ? 'span' : 'b') + '>' + esc(a.right) + '</' + (a.leftOn ? 'span' : 'b') + '></div><div class="bar"><div class="tr"><u style="width:' + Math.max(3, a.value) + '%"></u></div></div></div>'; });
        else if (s.h === '이럴 때 빛나요' || s.h === '이것만 살펴 줘요') h += '<div class="vt"><b>' + esc(s.h) + '</b><br>' + esc(s.items.map(function (i) { return i.text; }).join(' ')) + '</div>'; });
    } else if (k === 'attach') {
      h += '<p>' + esc(f.hero.text) + '</p>' + bar('관계 불안', r.attach.scores[0], MR.bandName(r.attach.scores[0])) + bar('거리 두기', r.attach.scores[1], MR.bandName(r.attach.scores[1]));
      f.sections.forEach(function (s) { if (s.h === '해 볼 것') h += '<div class="vt"><b>해 볼 것</b><br>' + esc(s.items[0].text) + '</div>'; });
    } else {
      var base = k === 'temper' ? 0 : 4, names = Object.keys(MR.R);
      if (f.profile && k === 'temper') h += '<div class="nick">' + (mine ? '그래서 나는 · ' : '기질 + 성격 별명 · ') + '<b>' + esc(f.profile.name) + '</b><p>' + esc(f.profile.text) + '</p></div>';
      r[k].scores.forEach(function (v, j) {
        var nm = names[base + j], rd = MR.of(nm, v), id = k + j;
        h += bar(nm, v, MR.bandName(v)) + '<div class="view" data-g="' + id + '">' + Object.keys(MR.LABEL).map(function (L, n) { return '<button data-v="' + L + '"' + (n ? '' : ' class="on"') + '>' + MR.LABEL[L] + '</button>'; }).join('') + '</div>'
          + '<div class="vt" id="vt' + id + '" data-n="' + esc(nm) + '" data-s="' + v + '">' + esc(rd.g) + '</div>';
      });
    }
    return h + '</div>';
  }

  // ── 공유
  function msgText() { var m = document.getElementById('msg'); return (m ? m.value.trim() : '') + '\n' + link(false); }
  function link(withR) { return location.origin + location.pathname + (withR ? '?r=' + enc(KEEP.r) : (one ? '?t=' + one : '')); }
  function send(url, text) {
    if (navigator.share) return navigator.share({ title: '마음한편 테스트', text: text, url: url }).catch(function () {});
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('링크를 복사했어요'); }, function () { prompt('이 주소를 복사해 주세요', url); });
  }
  function load(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function image(text) {
    var r = KEEP.r, ks = ALL.filter(function (k) { return r[k]; }), V = {}; ks.forEach(function (k) { V[k] = view(k, r); });
    var prof = V.temper && V.temper.f.profile, title = prof ? prof.name : V[ks[0]].f.nickname;
    var sum = prof ? prof.text.split('.')[0] + '.' : V[ks[0]].f.hero.text.split('.')[0] + '.';
    var c = document.createElement('canvas'), W = 1080, H = 1350, g = c.getContext('2d'); c.width = W; c.height = H;
    var U = '"UNZ", "Apple SD Gothic Neo", sans-serif', S = '-apple-system, "Apple SD Gothic Neo", sans-serif';
    function rr(x, y, w, h, rad, col) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); }
    function wrap(t, x, y, maxW, lh) { var line = ''; t.split(' ').forEach(function (w) { if (line && g.measureText(line + w).width > maxW) { g.fillText(line, x, y); y += lh; line = ''; } line += w + ' '; }); g.fillText(line, x, y); return y; }
    return Promise.all([document.fonts.load('80px UNZ'), load('../card/b' + PIC + '.webp'), load('../card/me.webp')]).then(function (L) {
      var isl = L[1], me = L[2];
      g.fillStyle = '#FBEBDD'; g.fillRect(0, 0, W, H);
      rr(40, 40, W - 80, 560, 48, '#FFF7EE');
      if (isl) g.drawImage(isl, 560, 70, 480, 480);
      if (me) g.drawImage(me, 690, 150, 255, 340);
      g.fillStyle = '#C9765E'; g.font = '700 32px ' + S; g.fillText('나의 마음한편 결과', 90, 130);
      g.fillStyle = '#1F2328'; g.font = '84px ' + U; wrap(title, 90, 240, 520, 96);
      g.fillStyle = '#4A5058'; g.font = '500 32px ' + S; wrap(sum, 90, 470, 480, 46);
      var tw = (W - 80 - 20) / 2, th = 300;
      ks.forEach(function (k, i) { var x = 40 + (i % 2) * (tw + 20), y = 630 + Math.floor(i / 2) * (th + 20), t = TESTS[k];
        rr(x, y, tw, th, 40, t.bg); g.fillStyle = t.fg;
        g.globalAlpha = .8; g.font = '700 28px ' + S; g.fillText(t.n, x + 40, y + 66); g.globalAlpha = 1;
        g.font = (V[k].big.length > 7 ? 50 : 70) + 'px ' + U; g.fillText(V[k].big, x + 40, y + 170);
        g.globalAlpha = .85; g.font = '600 27px ' + S; g.fillText(V[k].small.length > 17 ? V[k].small.slice(0, 16) + '…' : V[k].small, x + 40, y + 240); g.globalAlpha = 1; });
      g.fillStyle = '#8A6F5E'; g.font = '700 30px ' + S; g.textAlign = 'center'; g.fillText('moontr.site/maum/t  ·  로그인 없이 9분', W / 2, H - 50); g.textAlign = 'left';
      return new Promise(function (ok) { c.toBlob(ok, 'image/png'); });
    }).then(function (b) {
      var f = new File([b], '마음한편 결과.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share(text ? { files: [f], text: text } : { files: [f] }).catch(function () {});
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click();
      if (text && navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('사진을 저장하고 글을 복사했어요'); }); else toast('사진을 저장했어요');
    });
  }

  // ── 누르기
  $v.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var vw = b.parentNode && b.parentNode.dataset && b.parentNode.dataset.g;
    if (vw) { b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var t = document.getElementById('vt' + vw); t.textContent = MR.of(t.dataset.n, Number(t.dataset.s))[b.dataset.v]; return; }
    if (b.dataset.q != null) return pick(b);
    switch (b.dataset.a) {
      case 'done': return finish();
      case 'share': return send(link(true), '마음한편 테스트 결과예요. 로그인 없이 너도 해 봐');
      case 'next': unsheet(); return begin(st.i + 1);
      case 'all': unsheet(); history.replaceState(null, '', '?' + (one ? 't=' + one + '&' : '') + 'r=' + enc(res)); return result(res, true);
      case 'img': return image();
      case 'sendimg': return image(msgText());
      case 'sendtxt': return send(link(false), msgText());
      case 'link': return send(link(true), '나의 마음한편 테스트 결과예요');
      case 'friend': return send(link(false), '로그인 없이 9분, 나는 어떤 사람일까? 해 보고 결과 보내 줘');
      case 'me': location.href = location.pathname; return;
    }
  });

  var got = dec(qs.get('r'));
  if (Object.keys(got).length) { res = got; result(got, false); } else begin(0);
})();
