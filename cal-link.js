/* ============================================================
   내 달력 연결 (아이폰 앱 안의 웹 화면이 함께 씁니다, 2026-12-26)
   쓰는 법: </body> 위에 한 줄
     <script src="/cal-link.js" data-app="앱폴더이름" data-name="화면에 보일 이름" defer></script>
     - data-mode="put"  : 보기 없이 넣기만 하는 앱
     - data-example="생기부 마감" data-example-color="#F6CDB9" : 설명 화면 보기 칸에 나올 우리 앱 일정
   - 아이폰 앱에 'CalLink' 부품이 있을 때만 움직여요. 웹 · 안드로이드 · 예전 앱에서는 아무것도 그리지 않아요
   - 앱을 켤 때 저절로 묻지 않아요. calLink.openAsk() 를 부른 때(사용자가 [달력 연결]을 누른 때)만 설명 화면이 나와요
   - 가져온 일정은 메모리에만 있어요. 저장 · 서버 · 위젯 · AI · 기록(로그)에 넣지 마세요 (일정마다 cal:true 표시가 있어요)
   - 색 · 글씨는 앱 CSS 에서 바꿔요. :root{ --cl-bg --cl-card --cl-ink --cl-sub --cl-line --cl-edge --cl-soft --cl-btn --cl-btn-ink --cl-on --cl-knob
       --cl-font --cl-head-font --cl-radius --cl-bw --cl-z --cl-phone --cl-google }
   - 이 파일 하나만 있으면 돌아가요. 다른 저장소에는 그대로 복사해서 써요
   ============================================================ */
(function () {
  if (window.calLink) return;
  var ds = (document.currentScript || {}).dataset || {};
  var C = { app: ds.app || '', name: ds.name || '이 앱', mode: ds.mode === 'put' ? 'put' : 'view', example: ds.example || '우리 앱에 적은 일정', exampleColor: ds.exampleColor || '#F6CDB9' };
  var COLOR = { phone: '#BFE0C6', google: '#D9CBEE' };
  var KIND = { phone: '아이폰 달력', google: '구글 달력' };

  var P = null;            // 아이폰 부품
  var state = 'none';      // none 안 물어봄 · ok 허락 · write 넣기만 · denied 거절
  var prefs = {};          // { on, view:{달력번호:true/false}, put, putCal } — 이 기기에만 (부품이 백업에서 빠지는 곳에 적어요)
  var cals = [], saved = {}, cbs = [];
  var cache = {}, loading = {}, gen = 0;   // cache['2026-12'] = 그 달 일정. gen 은 끊거나 바꿨을 때 늦게 온 답을 버리는 번호
  var writing = Promise.resolve();

  // ---------- 부품 찾기 ----------
  function findPart() {
    var h = location.hostname;
    if (window.__calFake && (h === 'localhost' || h === '127.0.0.1')) return window.__calFake;   // 시험용 가짜 부품은 내 컴퓨터에서만
    var c = window.Capacitor;
    try {
      if (!c || !c.getPlatform || c.getPlatform() !== 'ios') return null;
      if (c.isPluginAvailable && !c.isPluginAvailable('CalLink')) return null;
      var p = c.Plugins && c.Plugins.CalLink;
      return p && typeof p.status === 'function' ? p : null;
    } catch (e) { return null; }
  }
  function ask(name, o) {
    var a = { app: C.app }; for (var k in o) a[k] = o[k];
    return Promise.resolve().then(function () { return P[name](a); }).then(function (r) { return r || {}; });
  }
  function why(e) { return (e && (e.code || e.message)) || 'save'; }

  var readyP = null;
  function ready() {
    if (readyP) return readyP;
    readyP = Promise.resolve().then(function () {
      P = findPart();
      if (!P || !/^[a-z0-9-]{1,30}$/.test(C.app)) { P = null; return false; }
      return Promise.all([ask('status'), ask('getPrefs')]).then(function (r) {
        try { prefs = JSON.parse(r[1].json || '{}') || {}; } catch (e) { prefs = {}; }
        takeStatus(r[0]);
        if (P.addListener) P.addListener('calChanged', refresh);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });   // 아이폰 설정에 다녀왔을 때
        return on() ? loadCals().then(function () { return true; }) : true;
      });
    })['catch'](function () { P = null; return false; }).then(function (ok) { if (ok) draw(); return ok; });
    return readyP;
  }
  function takeStatus(s) { state = s.state || 'none'; saved = {}; (s.saved || []).forEach(function (i) { saved[i] = 1; }); }
  function on() { return !!P && state === 'ok' && !!prefs.on; }
  function keep() { return ask('setPrefs', { json: JSON.stringify(prefs) })['catch'](function () {}); }
  function loadCals() { return ask('calendars').then(function (r) { cals = r.calendars || []; })['catch'](function () { cals = []; }); }

  // ---------- 보기 ----------
  function shown(c) { var v = (prefs.view || {})[c.id]; return v == null ? !c.extra : !!v; }   // 생일 · 구독 달력은 처음에 숨겨 둬요
  function clear() { gen++; cache = {}; loading = {}; }
  function months(from, to) {
    var a = [], y = +from.slice(0, 4), m = +from.slice(5, 7), end = to.slice(0, 7);
    for (var i = 0; i < 48; i++) { var k = y + '-' + (m < 10 ? '0' : '') + m; if (k > end) break; a.push(k); if (++m > 12) { m = 1; y++; } }
    return a;
  }
  function getMonth(k, again) {
    if (loading[k] && !again) return loading[k];
    var g = gen, ids = cals.filter(shown).map(function (c) { return c.id; });
    var last = new Date(+k.slice(0, 4), +k.slice(5), 0).getDate();
    var p = (ids.length ? ask('events', { from: k + '-01', to: k + '-' + last, ids: ids }) : Promise.resolve({ events: [] })).then(function (r) {
      return (r.events || []).map(function (e) {
        return { cal: true, id: e.id, title: e.title || '제목 없음', date: e.date, endDate: e.endDate || e.date, time: e.time || '', endTime: e.endTime || '', allDay: !!e.allDay,
          kind: e.kind === 'google' ? 'google' : 'phone', color: COLOR[e.kind] || COLOR.phone, calendarId: e.calendarId };
      });
    })['catch'](function () { return cache[k] || []; }).then(function (list) {
      if (loading[k] === p) delete loading[k];
      if (g !== gen) return false;
      var diff = !same(cache[k], list); cache[k] = list; return diff;
    });
    loading[k] = p;
    return p;
  }
  function same(a, b) { return (!a && !b.length) || (!!a && JSON.stringify(a) === JSON.stringify(b)); }
  function pick(ks, from, to) {
    var seen = {}, out = [];
    ks.forEach(function (k) { (cache[k] || []).forEach(function (e) { if (!seen[e.id] && e.date <= to && e.endDate >= from) { seen[e.id] = 1; out.push(e); } }); });
    return out.sort(function (a, b) { var x = a.date + (a.time || '') + a.title, y = b.date + (b.time || '') + b.title; return x < y ? -1 : x > y ? 1 : 0; });
  }
  // 바로 돌려줘요. 아직 안 읽은 달이면 있는 것만 주고, 다 읽으면 onChange 로 알려요
  function events(from, to) {
    to = to || from;
    if (!on() || C.mode === 'put' || !from) return [];
    var ks = months(from, to), need = ks.filter(function (k) { return !cache[k] && !loading[k]; });
    if (need.length) Promise.all(need.map(function (k) { return getMonth(k); })).then(function (d) { if (d.some(Boolean)) tell(); });
    return pick(ks, from, to);
  }
  // 다 읽을 때까지 기다렸다가 받고 싶을 때
  function load(from, to) {
    to = to || from;
    return ready().then(function () {
      if (!on() || C.mode === 'put' || !from) return [];
      var ks = months(from, to);
      return Promise.all(ks.map(function (k) { return cache[k] ? null : getMonth(k); })).then(function () { return on() ? pick(ks, from, to) : []; });
    });
  }
  // 달력이 바뀌었거나 앱으로 돌아왔을 때 다시 읽어요. 달라진 것이 있을 때만 알려요
  function refresh() {
    if (!P) return Promise.resolve();
    var was = on(), before = state;
    return ask('status').then(function (s) {
      takeStatus(s);
      if (!on()) { if (was) { clear(); cals = []; tell(); } if (was || before !== state) draw(); return; }
      var old = JSON.stringify(cals);
      return loadCals().then(function () {
        var moved = old !== JSON.stringify(cals);
        if (moved) draw();
        return Promise.all(Object.keys(cache).map(function (k) { return getMonth(k, true); })).then(function (d) { if (!was || moved || d.some(Boolean)) tell(); });
      });
    })['catch'](function () {});
  }
  function onChange(cb) { cbs.push(cb); return function () { cbs = cbs.filter(function (f) { return f !== cb; }); }; }
  function tell() { cbs.slice().forEach(function (f) { try { f(); } catch (e) { setTimeout(function () { throw e; }); } }); }

  // ---------- 넣기 · 고치기 · 지우기 ----------
  // 모두 { ok:true } 또는 { ok:false, reason } 로 답하고 오류를 던지지 않아요. 부른 차례대로 하나씩 해요
  function line(job) { var p = writing.then(ready).then(function (ok) { return ok ? job() : { ok: false, reason: 'nopart' }; })['catch'](function (e) { return { ok: false, reason: why(e) }; }); writing = p; return p; }
  function item(e) {
    return { id: String(e.id), title: String(e.title || ''), date: e.date || '', endDate: e.endDate || '', time: e.allDay ? '' : (e.time || ''), endTime: e.allDay ? '' : (e.endTime || ''), allDay: !!e.allDay || !e.time };
  }
  function putCal() {
    var w = cals.filter(function (c) { return c.writable; });
    return w.filter(function (c) { return c.id === prefs.putCal; })[0] || w.filter(function (c) { return c.isDefault; })[0] || w[0] || null;
  }
  // '내 달력에도 넣기'가 켜져 있을 때만 넣어요. 사용자가 그 일정에서 직접 [내 달력에 넣기]를 눌렀다면 { force:true }
  function add(e, o) {
    return line(function () {
      if (!on()) return { ok: false, reason: 'off' };
      if (!prefs.put && !(o && o.force)) return { ok: false, reason: 'off' };
      var c = putCal(); if (!c) return { ok: false, reason: 'nocalendar' };
      var a = item(e); a.calendarId = c.id;
      return ask('add', a).then(function () { saved[a.id] = 1; return { ok: true }; });
    });
  }
  // 고치기 · 지우기는 이미 넣은 것만 따라 바꿔요. 연결을 꺼도 넣어 둔 것은 따라가요. 넣은 적이 없으면 reason:'gone'
  function update(e) { return line(function () { var a = item(e); return state !== 'ok' ? { ok: false, reason: 'access' } : ask('update', a).then(function () { saved[a.id] = 1; return { ok: true }; }); }); }
  function remove(id) {
    id = String(id && id.id != null ? id.id : id);
    return line(function () { return state !== 'ok' ? { ok: false, reason: 'access' } : ask('remove', { id: id }).then(function () { delete saved[id]; return { ok: true }; }, function (e) { if (why(e) === 'gone') delete saved[id]; throw e; }); });
  }

  // ---------- 화면 ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var CSS = '.cl{--b:var(--cl-bw,2px) solid var(--cl-line,#1E1E1C);--r:var(--cl-radius,14px);color:var(--cl-ink,#1E1E1C);font-size:15px;line-height:1.6;font-weight:400;font-family:var(--cl-font,inherit);text-align:left;word-break:keep-all;overflow-wrap:anywhere;-webkit-text-size-adjust:100%}'
    + '.cl *{box-sizing:border-box}'
    + '.cl.cl h2,.cl.cl h3,.cl.cl p,.cl.cl ul,.cl.cl li{margin:0;padding:0;border:0;background:none;color:inherit;text-align:left;letter-spacing:0;list-style:none}'
    + '.cl.cl h2,.cl.cl h3,.cl.cl b,.cl.cl button{font-family:var(--cl-head-font,var(--cl-font,inherit))}'
    + '.cl.cl p,.cl.cl li{font-size:15px;line-height:1.6;font-weight:400}.cl.cl button{all:unset;box-sizing:border-box;font-size:14.5px;line-height:1.2;font-weight:600;font-family:var(--cl-head-font,var(--cl-font,inherit));cursor:pointer;-webkit-tap-highlight-color:transparent;flex:none}'
    + '.cl.cl button:focus-visible{outline:3px solid var(--cl-ink,#1E1E1C);outline-offset:2px}'
    + '.cl-over{position:fixed;inset:0;z-index:var(--cl-z,2147483100);background:var(--cl-bg,#FBFAF6);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}'
    + '.cl-page{min-height:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top,0px) + 14px) 18px calc(env(safe-area-inset-bottom,0px) + 18px)}'
    + '.cl-top{display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;border-bottom:var(--b);margin-bottom:22px}'
    + '.cl.cl .cl-top h2{font-size:19px;line-height:1.3;font-weight:700}'
    + '.cl.cl .cl-b{min-height:44px;min-width:52px;padding:0 14px;display:flex;align-items:center;justify-content:center;border:var(--b);border-radius:calc(var(--r) - 4px);background:var(--cl-card,#fff);color:var(--cl-ink,#1E1E1C)}'
    + '.cl.cl .cl-b.off{border-color:var(--cl-edge,#D9D6CB);color:var(--cl-sub,#66655C)}'
    + '.cl.cl .cl-go{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;padding:8px 16px;border-radius:var(--r);background:var(--cl-btn,#1E1E1C);color:var(--cl-btn-ink,#fff);font-size:17px;text-align:center}'
    + '.cl.cl button[disabled]{opacity:.5;pointer-events:none}'
    + '.cl.cl .cl-big{font-size:25px;line-height:1.45;font-weight:700;margin-bottom:12px}'
    + '.cl.cl .cl-card{border:var(--b);border-radius:var(--r);background:var(--cl-card,#fff);padding:13px 14px}'
    + '.cl.cl .cl-ex{margin:20px 0}.cl.cl .cl-ex b{font-size:15px}'
    + '.cl-exr{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--cl-edge,#E3E0D6)}.cl-exr:first-of-type{margin-top:8px}.cl-exr:last-child{padding-bottom:0}.cl-exr b{flex:1;min-width:0}'
    + '.cl.cl small{font-size:13.5px;line-height:1.45;color:var(--cl-sub,#66655C)}'
    + '.cl-dot{flex:none;width:18px;height:18px;border-radius:5px;border:var(--b)}'
    + '.cl.cl li{position:relative;padding:0 0 9px 16px}.cl.cl li:before{content:"";position:absolute;left:3px;top:.68em;width:4px;height:4px;border-radius:50%;background:currentColor}'
    + '.cl-foot{margin-top:auto;padding-top:26px}.cl.cl .cl-note{margin-top:12px;text-align:center;font-size:13.5px;color:var(--cl-sub,#66655C)}'
    + '.cl.cl h3{font-size:15px;line-height:1.4;font-weight:700;margin:24px 0 8px}.cl.cl .cl-body>h3:first-child{margin-top:0}'
    + '.cl.cl .cl-row{display:flex;align-items:center;gap:12px;margin-bottom:9px;min-height:66px}.cl-row>span:not(.cl-dot){flex:1;min-width:0}.cl-row b,.cl-row small{display:block}.cl.cl .cl-row b{font-size:15.5px;line-height:1.4;font-weight:600}'
    + '.cl.cl .cl-sw{position:relative;width:54px;height:32px;border:var(--b);border-radius:16px;background:var(--cl-soft,#EBE8DE)}.cl.cl .cl-sw:before{content:"";position:absolute;inset:-8px -4px}'
    + '.cl.cl .cl-sw i{position:absolute;top:50%;left:5px;width:18px;height:18px;margin-top:-9px;border-radius:50%;background:var(--cl-knob,var(--cl-line,#1E1E1C));transition:left .15s}'
    + '.cl.cl .cl-sw[aria-checked=true]{background:var(--cl-on,#BFE0C6)}.cl.cl .cl-sw[aria-checked=true] i{left:calc(100% - 23px)}'
    + '.cl.cl .cl-pick{padding-left:12px;border-left:var(--b);margin:0 0 9px 8px}.cl.cl .cl-pick .cl-row:last-child{margin-bottom:0}'
    + '@media (prefers-reduced-motion:reduce){.cl.cl .cl-sw i{transition:none}}';
  function style() { if (document.getElementById('cl-css')) return; var s = document.createElement('style'); s.id = 'cl-css'; s.textContent = CSS; document.head.appendChild(s); }

  var over = null, screen = '', closed = null, backTo = null, picking = false, busy = false, msg = '', lock = '';

  function dot(kind) { return '<span class="cl-dot" style="background:' + (kind === 'google' ? 'var(--cl-google,' + COLOR.google + ')' : 'var(--cl-phone,' + COLOR.phone + ')') + '"></span>'; }
  function sw(act, v, label) { return '<button type="button" class="cl-sw" role="switch" aria-checked="' + !!v + '" aria-label="' + esc(label) + '" data-cl="' + act + '"' + (busy ? ' disabled' : '') + '><i></i></button>'; }
  function row(left, t, sub, right) { return '<div class="cl-card cl-row">' + left + '<span><b>' + esc(t) + '</b><small>' + esc(sub) + '</small></span>' + right + '</div>'; }

  function askBody() {
    var put = C.mode === 'put', d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));   // 보기 칸 날짜 = 다음 월요일
    var ex = '<div class="cl-card cl-ex"><b>' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 월요일</b>'
      + '<div class="cl-exr"><span class="cl-dot" style="background:' + esc(C.exampleColor) + '"></span><b>' + esc(C.example) + '</b><small>' + esc(C.name) + '</small></div>'
      + '<div class="cl-exr">' + dot('google') + '<b>모임</b><small>오후 3:00 · 구글</small></div>'
      + '<div class="cl-exr">' + dot('phone') + '<b>병원</b><small>오후 5:30 · 아이폰</small></div></div>';
    var li = put
      ? ['넣는 일정만 내 달력에 적고, 원래 있던 약속은 건드리지 않아요.', '나중에 고치거나 지우려고 달력 보기 허락도 함께 물어봐요. 다른 일정은 우리 서버로 보내지 않아요.', '허락하지 않아도 앱은 그대로 쓸 수 있어요.']
      : ['내 달력은 이 아이폰에서만 보여 주고, 우리 서버로 보내지 않아요.', '허락하지 않아도 앱은 그대로 쓸 수 있어요.', '설정에서 언제든 끊을 수 있어요.'];
    return '<h2 class="cl-big">' + (put ? esc(C.name) + '에서 고른 날을<br>내 달력에 넣을까요?' : '내 달력을<br>' + esc(C.name) + '에서 같이 볼까요?') + '</h2>'
      + '<p>' + (put ? '연결하면 고른 날이 아이폰 달력에 적혀요. 구글 달력도 아이폰에 넣어 두었다면 고를 수 있어요.' : '연결하면 아이폰 달력에 적어 둔 약속이 함께 보여요. 구글 달력도 아이폰에 넣어 두었다면 같이 보여요.') + '</p>' + ex
      + '<ul>' + li.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'
      + '<div class="cl-foot"><button type="button" class="cl-go" data-cl="go"' + (busy ? ' disabled' : '') + '>계속</button><p class="cl-note" role="status">' + (msg ? esc(msg) : state === 'ok' ? '누르면 바로 연결돼요' : '누르면 아이폰이 허락할지 한 번 물어봐요') + '</p></div>';
  }
  function deniedBody() {
    return '<h2 class="cl-big">아이폰 설정에서<br>달력을 켜 주세요</h2><p>지금은 달력 보기가 꺼져 있어요. 켜지 않아도 앱은 그대로 쓸 수 있어요.</p>'
      + '<div class="cl-card cl-ex"><b>켜는 길</b><div class="cl-exr"><b>1. 아래 단추로 아이폰 설정 열기</b></div><div class="cl-exr"><b>2. \'캘린더\' 누르기</b></div><div class="cl-exr"><b>3. \'전체 접근\' 고르기</b></div></div>'
      + '<p><small>3번이 켜고 끄는 단추로 보이면 켜 주세요.</small></p>'
      + '<div class="cl-foot"><button type="button" class="cl-go" data-cl="phone">아이폰 설정 열기</button><p class="cl-note">켜고 돌아오면 이어서 할 수 있어요</p></div>';
  }
  function setBody() {
    var live = on(), put = C.mode === 'put';
    var h = '<h3>달력 연결</h3>' + row('', '아이폰 · 구글 달력 연결', live ? '지금 연결되어 있어요' : prefs.on && state !== 'ok' ? '아이폰 설정에서 달력이 꺼져 있어요' : '연결하지 않았어요', sw('link', live, '아이폰 · 구글 달력 연결'));
    if (!live) return h;
    if (!put) {
      h += '<h3>이 앱에서 볼 달력</h3>' + (cals.length ? cals.map(function (c, i) {
        var v = shown(c);
        return row(dot(c.kind), c.title, KIND[c.kind] || KIND.phone, '<button type="button" class="cl-b' + (v ? '' : ' off') + '" data-cl="view" data-i="' + i + '" aria-pressed="' + v + '" aria-label="' + esc(c.title) + (v ? ' 보는 중' : ' 숨기는 중') + '">' + (v ? '보기' : '숨김') + '</button>');
      }).join('') : '<p><small>아이폰에 달력이 없어요.</small></p>');
    }
    var c = putCal();
    h += '<h3>이 앱에서 적은 일정</h3>';
    if (!put) h += row('', '내 달력에도 넣기', prefs.put ? '지금부터 적는 일정을 넣어요' : '이 앱에만 적어 둬요', sw('put', prefs.put, '내 달력에도 넣기'));
    if (put || prefs.put) {
      h += row(c ? dot(c.kind) : '', '넣을 달력', c ? c.title + ' · ' + KIND[c.kind] : '넣을 수 있는 달력이 없어요', c ? '<button type="button" class="cl-b" data-cl="pick" aria-expanded="' + picking + '">' + (picking ? '접기' : '바꾸기') + '</button>' : '');
      if (picking) h += '<div class="cl-pick">' + cals.map(function (x, i) {
        if (!x.writable) return '';
        var me = c && x.id === c.id;
        return row(dot(x.kind), x.title, KIND[x.kind], '<button type="button" class="cl-b' + (me ? '' : ' off') + '" data-cl="to" data-i="' + i + '" aria-pressed="' + !!me + '" aria-label="' + esc(x.title) + '">' + (me ? '고름' : '고르기') + '</button>');
      }).join('') + '</div>';
    }
    return h + '<p><small>연결을 끄면 가져온 일정은 화면에서 사라져요. 이미 넣은 일정은 내 달력에 남아요.</small></p>';
  }

  function html() {
    var ask = screen === 'ask', no = ask && state === 'denied';
    return '<div class="cl-page"><div class="cl-top"><h2 id="cl-t">' + (ask ? '달력 연결' : '달력 설정') + '</h2><button type="button" class="cl-b" data-cl="close">닫기</button></div>'
      + (ask ? (no ? deniedBody() : askBody()) : '<div class="cl-body">' + setBody() + '</div><div class="cl-foot"><p class="cl-note">다른 앱의 설정은 바뀌지 않아요. 앱마다 따로 골라요.</p></div>') + '</div>';
  }
  // 열린 창과, 앱 설정 안에 끼워 넣은 칸(settingsHtml)을 지금 상태로 다시 그려요
  function draw() {
    if (over) { paint(over, html()); }
    [].forEach.call(document.querySelectorAll('.cl-embed'), function (n) { paint(n, setBody()); });
  }
  function paint(n, h) {
    var a = document.activeElement, k = a && n.contains(a) && a.getAttribute('data-cl'), i = k && a.getAttribute('data-i');
    n.innerHTML = h;
    if (k) { var t = n.querySelector('[data-cl="' + k + '"]' + (i != null ? '[data-i="' + i + '"]' : '')) || n.querySelector('[data-cl]'); if (t) t.focus({ preventScroll: true }); }
  }
  function open(s) {
    style(); screen = s; msg = ''; picking = false;
    if (over) { draw(); over.scrollTop = 0; return; }
    backTo = document.activeElement;
    over = document.createElement('div'); over.className = 'cl cl-over'; over.setAttribute('role', 'dialog'); over.setAttribute('aria-modal', 'true'); over.setAttribute('aria-labelledby', 'cl-t');
    document.body.appendChild(over); lock = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    draw(); var b = over.querySelector('[data-cl=close]'); if (b) b.focus({ preventScroll: true });
  }
  function close() {
    if (!over) return;
    over.remove(); over = null; screen = ''; document.documentElement.style.overflow = lock;
    if (backTo && backTo.focus && document.contains(backTo)) backTo.focus({ preventScroll: true });
    var f = closed; closed = null; if (f) f(on());
  }
  function show(s) {
    return ready().then(function (ok) {
      if (!ok) return false;
      return ask('status').then(takeStatus, function () {}).then(function () { return on() && !cals.length ? loadCals() : null; }).then(function () {
        return new Promise(function (r) { var before = closed; closed = function (v) { if (before) before(v); r(v); }; open(s === 'ask' && on() ? 'set' : s); });
      });
    });
  }
  // 답(Promise): 창을 닫았을 때 연결되어 있으면 true
  function openAsk() { return show('ask'); }
  function openSettings() { return show('set'); }
  // 앱의 설정 화면 안에 끼워 넣을 글. 단추는 저절로 움직이고 바뀌면 저절로 다시 그려요. 부품이 없으면 빈 글
  function settingsHtml() { if (!P) return ''; style(); return '<div class="cl cl-embed cl-body">' + setBody() + '</div>'; }

  function connect() {
    if (busy) return; busy = true; msg = ''; draw();
    var p = state === 'ok' ? Promise.resolve({ state: 'ok' }) : ask('request');
    p.then(function (r) {
      state = r.state || state;
      if (state === 'write') state = 'denied';   // '이벤트만 추가'로는 볼 수 없어서 켜는 길을 알려 줘요
      if (state !== 'ok') return;
      prefs.on = true; clear();
      return Promise.all([keep(), loadCals()]).then(function () { if (over) { screen = 'set'; over.scrollTop = 0; } tell(); });
    })['catch'](function () { msg = '지금은 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.'; }).then(function () { busy = false; draw(); });
  }
  function act(k, i) {
    if (k === 'close') close();
    else if (k === 'go') connect();
    else if (k === 'phone') ask('openSettings')['catch'](function () {});
    else if (k === 'link') {
      if (on()) { prefs.on = false; picking = false; clear(); cals = []; keep(); draw(); tell(); }
      else if (over) open('ask'); else openAsk();
    }
    else if (k === 'view') { var c = cals[i]; if (!c) return; prefs.view = prefs.view || {}; prefs.view[c.id] = !shown(c); clear(); keep(); draw(); tell(); }
    else if (k === 'put') { prefs.put = !prefs.put; if (!prefs.put) picking = false; keep(); draw(); tell(); }
    else if (k === 'pick') { picking = !picking; draw(); }
    else if (k === 'to') { if (cals[i]) { prefs.putCal = cals[i].id; picking = false; keep(); draw(); } }
  }
  // 앱 화면의 다른 누르기 코드가 끼어들지 않게 우리 단추는 여기서 먼저 받아요
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.cl [data-cl]'); if (!b || b.disabled) return;
    e.preventDefault(); e.stopPropagation(); act(b.getAttribute('data-cl'), +b.getAttribute('data-i'));
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!over) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = over.querySelectorAll('button:not([disabled])'); if (!f.length) return;
    var a = document.activeElement, x = f[0], z = f[f.length - 1];
    if (!over.contains(a)) { e.preventDefault(); x.focus(); } else if (e.shiftKey && a === x) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && a === z) { e.preventDefault(); x.focus(); }
  }, true);

  window.calLink = {
    ready: ready, on: on, openAsk: openAsk, openSettings: openSettings, settingsHtml: settingsHtml,
    events: events, load: load, refresh: refresh, onChange: onChange, add: add, update: update, remove: remove,
    has: function (id) { return !!saved[String(id)]; },          // 이 기기에서 내 달력에 넣은 일정인지
    putOn: function () { return on() && (C.mode === 'put' || !!prefs.put); },
    setup: function (o) { for (var k in o) if (k in C && k !== 'app') C[k] = o[k]; draw(); },   // name · mode · example · exampleColor
    close: close, colors: COLOR
  };
})();
