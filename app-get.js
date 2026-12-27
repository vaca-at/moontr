/* ============================================================
   📱 앱 받기 + 📖 사용 설명서 (스토어에 나온 앱의 웹 첫 화면이 같이 씁니다, 2026-12-20)
   쓰는 법: </body> 바로 위에 한 줄
     <script src="/app-get.js" data-app="first" data-side="#login" defer></script>
       - data-app  = 아래 APPS 의 이름
       - data-side = 컴퓨터에서 이 칸 오른쪽에 '휴대폰은 앱으로' 칸(QR · 배지 · 설명서)을 붙여요 (아이아이노트 첫 화면처럼 2단).
                     휴대폰에서는 이 칸 아래에 '앱으로 받기' 띠 + 설명서 단추가 붙어요.
       - data-row  = (data-side 대신) 이 칸 바로 아래에 [App Store에서 받기] [📖 사용 설명서] 큰 단추 두 개를 나란히 넣어요.
                     data-qr="1" 을 더하면 컴퓨터에서는 단추 왼쪽에 작은 QR 도 보여요.
     칸이 나중에 그려지는 화면(로그인 창 등)도 저절로 찾아 붙어요.
   - 아이폰 · 안드로이드 앱 안, 관리자 허브 창 안, 주소 끝 ?app 이면 안 보여요 (앱 안에서 또 앱 받기가 나오지 않게)
   - 아이폰이면 App Store, 안드로이드면 Google Play(있을 때만), 컴퓨터면 둘 다 QR 로 보여요
   - 새 앱을 내면 APPS 에 한 줄. 출시 전이면 ios 를 비우면 'App Store · 출시 준비 중' 으로 흐리게 나와요
   ============================================================ */
(function () {
  var APPS = {
    tycoon: { n:'교무실 타이쿤', ios:'6834141029', play:'site.moontr.tycoon', guide:'/tycoon/guide/', bg:'#FFD84A', fg:'#14142B' },
    first:  { n:'먼저 플래너', ios:'6835064683', guide:'/first/guide/', bg:'#FF8FB8', fg:'#3A1F33' },
    cat:    { n:'고양이의 하루', ios:'6846738340', guide:'/cat/guide.html', bg:'#1E2430', fg:'#FFFFFF' },
    wifi:   { n:'Wifi Analyzer', ios:'6847946077', guide:'/wifi/guide/', bg:'#1C7A8C', fg:'#FFFFFF' },
    math:   { n:'수학한장', ios:'6849831361', guide:'/math/guide/', bg:'#A9D8C8', fg:'#2B3050' },
    maum:   { n:'마음한편', ios:'6838529122', guide:'/maum/guide/', bg:'#E85A7A', fg:'#FFFFFF' },
    guk:    { n:'1일1국', ios:'6844034840', guide:'/guk/guide/', bg:'#2E7D4F', fg:'#FFFFFF' },
    trip:   { n:'여행한편', ios:'6845864228', guide:'/trip/guide/', bg:'#2A9D8F', fg:'#FFFFFF' },
    dice:   { n:'똑똑한판', ios:'6840938826', guide:'/dice/guide/', bg:'#3D6BE0', fg:'#FFFFFF' },
    dakku:  { n:'DAKKU', ios:'6849829081', guide:'/dakku/guide/', bg:'#1E686E', fg:'#FFFFFF' },
    miribom:{ n:'미리봄', ios:'6851901109', guide:'/miribom/guide/', bg:'#BFE8F3', fg:'#1E1E1E' },   // 2026-12-27 출시
    dadok:  { n:'다독다독', ios:'6852293296', guide:'/dadok/guide/', bg:'#86C5E2', fg:'#1E1E1E' }   // 2026-12-27 출시
  };
  var me = document.currentScript || {}, ds = me.dataset || {}, A = APPS[ds.app];
  if (!A) return;
  var inFrame = false; try { inFrame = window.top !== window; } catch (e) { inFrame = true; }
  var cap = window.Capacitor, native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  if (inFrame || native || /[?&]app(=|&|$)/.test(location.search)) return;

  var ua = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), AND = /Android/.test(ua);
  var IOS_URL = A.ios ? 'https://apps.apple.com/kr/app/id' + A.ios : '', PLAY_URL = A.play ? 'https://play.google.com/store/apps/details?id=' + A.play : '';
  var ROOT = /moontr\.site$/.test(location.hostname) || /^(localhost|127\.)/.test(location.hostname) ? '' : 'https://moontr.site';

  var css = document.createElement('style');
  css.textContent = [
    '.ag-w{display:flex;align-items:stretch;justify-content:center;max-width:100%;margin-left:auto;margin-right:auto}',
    '.ag-w>.ag-main{min-width:0}',
    '.ag-side{flex:none;width:300px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:28px 24px;box-sizing:border-box;text-align:center;border-radius:0 22px 22px 0;background:' + A.bg + ';color:' + A.fg + ';font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;line-height:1.4}',
    '.ag-side h2{margin:0;font-size:22px;font-weight:900;letter-spacing:-.02em;color:inherit}',
    '.ag-side p{margin:0;font-size:13.5px;opacity:.85}',
    '.ag-qrs{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:4px 0}',
    '.ag-qrs figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:7px;position:relative}',
    '.ag-qr{width:118px;height:118px;background:#fff;border-radius:12px;padding:8px;box-sizing:border-box}.ag-qr svg{display:block;width:100%;height:100%}',
    '.ag-qrs img{height:36px;display:block}',
    '.ag-qrs figcaption{font-size:12px;opacity:.85}',
    '.ag-soon .ag-qr{filter:blur(3px);opacity:.5}.ag-soon img{opacity:.45}',
    '.ag-soon b{position:absolute;top:44px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#2B3050;color:#fff;font-size:12.5px;padding:5px 9px;border-radius:8px}',
    '.ag-g{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;max-width:300px;min-height:50px;padding:0 14px;box-sizing:border-box;border-radius:12px;background:#fff;color:#1E2430!important;border:2px solid #1E2430;font:900 16px/1.2 -apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;text-decoration:none!important;letter-spacing:-.01em}',
    '.ag-g:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(0,0,0,.15)}',
    '.ag-side small{font-size:11.5px;opacity:.75}',
    /* 휴대폰 · 좁은 화면: 칸 아래 띠 */
    '.ag-strip{display:none;flex-direction:column;gap:8px;width:100%;max-width:420px;margin:14px auto 0;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}',
    '.ag-get{display:flex;align-items:center;gap:11px;padding:11px 14px;border-radius:14px;background:' + A.bg + ';color:' + A.fg + '!important;text-decoration:none!important;text-align:left}',
    '.ag-get i{font-style:normal;width:36px;height:36px;border-radius:10px;background:#fff;color:#1E2430;display:flex;align-items:center;justify-content:center;flex:none;font-size:19px;font-weight:900}',
    '.ag-get span{display:flex;flex-direction:column;font-size:12px;line-height:1.35}.ag-get strong{font-size:15px}',
    '.ag-get.off{opacity:.8;pointer-events:none}',
    '.ag-strip .ag-g{max-width:none;min-height:46px;font-size:15px}',
    '@media (min-width:900px){.ag-flat{border-top-right-radius:0!important;border-bottom-right-radius:0!important}}',
    '@media (max-width:899px){.ag-w{display:block}.ag-side{display:none}.ag-strip{display:flex}}',
    /* 나란히 두 단추 (data-row) */
    '.ag-row{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}',
    '.ag-row>a{flex:1 1 auto;max-width:280px;min-height:54px;margin:0;white-space:nowrap}',
    '.ag-as{display:flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;background:' + A.bg + ';color:' + A.fg + '!important;font:900 16px/1.2 -apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;text-decoration:none!important;padding:0 14px}',
    '.ag-as.off{opacity:.6;pointer-events:none}',
    '.ag-as.play{background:#fff;color:#1E2430!important;border:1px solid rgba(0,0,0,.18)}',
    '.ag-rq{display:flex;align-items:center;gap:12px;margin:14px 0 0}.ag-rq .ag-row{margin:0;flex:1;min-width:0}.ag-rq .ag-qr{width:96px;height:96px;flex:none;padding:6px;border:1px solid rgba(0,0,0,.12)}',
    '@media (max-width:899px){.ag-rq .ag-qr{display:none}}'
  ].join('\n');
  document.head.appendChild(css);

  var guideA = '<a class="ag-g" href="' + ROOT + A.guide + '"><span aria-hidden="true">📖</span>사용 설명서 보기</a>';
  var APPLE = '<svg width="16" height="19" viewBox="0 0 17 20" aria-hidden="true" fill="currentColor"><path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 1.9 5.8 1 7.4c-1.9 3.3-.5 8.2 1.3 10.9.9 1.3 2 2.8 3.4 2.7 1.4-.1 1.9-.9 3.5-.9s2.1.9 3.5.9c1.5 0 2.4-1.3 3.3-2.6 1-1.5 1.4-3 1.5-3-.1-.1-2.9-1.1-2.9-4.3zM11.5 3c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.2.1 2.3-.6 3-1.5z"/></svg>';

  function sidePanel() {
    var f = [];
    if (PLAY_URL) f.push('<figure><a href="' + PLAY_URL + '" target="_blank" rel="noopener" class="ag-qr" data-qr="' + PLAY_URL + '" aria-label="Google Play QR"></a><a href="' + PLAY_URL + '" target="_blank" rel="noopener"><img src="' + ROOT + '/app-get/badge-play.png" alt="Google Play에서 다운로드"></a><figcaption>안드로이드</figcaption></figure>');
    if (IOS_URL) f.push('<figure><a href="' + IOS_URL + '" target="_blank" rel="noopener" class="ag-qr" data-qr="' + IOS_URL + '" aria-label="App Store QR"></a><a href="' + IOS_URL + '" target="_blank" rel="noopener"><img src="' + ROOT + '/app-get/badge-appstore.svg" alt="App Store에서 다운로드"></a><figcaption>아이폰 · 아이패드</figcaption></figure>');
    else f.push('<figure class="ag-soon"><span class="ag-qr" data-qr="' + location.origin + A.guide + '"></span><b>App Store · 출시 준비 중</b><img src="' + ROOT + '/app-get/badge-appstore.svg" alt=""><figcaption>아이폰 · 아이패드</figcaption></figure>');
    return '<h2>휴대폰은 앱으로</h2><p>' + (IOS_URL ? '휴대폰 카메라로 찍으면 앱 받는 곳으로 바로 가요' : '곧 아이폰 앱으로 나와요') + '</p><div class="ag-qrs">' + f.join('') + '</div>' + guideA + '<small>컴퓨터는 이 웹으로 써요</small>';
  }
  function strip() {
    var get = '';
    if (AND && PLAY_URL) get = '<a class="ag-get" href="' + PLAY_URL + '" target="_blank" rel="noopener"><i>▶</i><span><strong>앱으로 받기</strong>Google Play에서 무료로 받아요</span></a>';
    else if (!AND && IOS_URL) get = '<a class="ag-get" href="' + IOS_URL + '" target="_blank" rel="noopener"><i>' + APPLE + '</i><span><strong>앱으로 받기</strong>App Store에서 무료로 받아요</span></a>';
    else if (!AND && !IOS_URL) get = '<span class="ag-get off"><i>' + APPLE + '</i><span><strong>App Store · 출시 준비 중</strong>곧 아이폰 앱으로 나와요</span></span>';
    return get + guideA;
  }
  function row() {
    var h = '';
    if (IOS_URL && !(AND && PLAY_URL)) h += '<a class="ag-as" href="' + IOS_URL + '" target="_blank" rel="noopener">' + APPLE + 'App Store에서 받기</a>';
    else if (!IOS_URL) h += '<a class="ag-as off">' + APPLE + 'App Store · 출시 준비 중</a>';
    if (PLAY_URL && !IOS) h += '<a class="ag-as play" href="' + PLAY_URL + '" target="_blank" rel="noopener">▶ Google Play에서 받기</a>';
    return h + '<a class="ag-g" href="' + ROOT + A.guide + '"><span aria-hidden="true">📖</span>사용 설명서</a>';
  }
  // QR 은 컴퓨터에서 처음 보일 때만 그려요 (작은 그림 도구를 그때 받아요)
  var qrLib = null;
  function drawQR(root) {
    var els = root.querySelectorAll('[data-qr]'); if (!els.length || window.innerWidth < 900) return;
    if (!qrLib) qrLib = new Promise(function (ok, no) { if (window.qrcode) return ok(); var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    qrLib.then(function () { Array.prototype.forEach.call(els, function (el) { if (el.firstChild) return; var q = window.qrcode(0, 'M'); q.addData(el.getAttribute('data-qr')); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }); })['catch'](function () {});
  }

  function mount() {
    if (ds.side) {
      var t = document.querySelector(ds.side); if (!t || t.closest('.ag-w') || t.getAttribute('data-ag')) return;
      t.setAttribute('data-ag', '1');
      var w = document.createElement('div'); w.className = 'ag-w';
      var cs = getComputedStyle(t);
      t.parentNode.insertBefore(w, t); w.appendChild(t); t.classList.add('ag-main');
      // 원래 칸의 너비 · 바깥 여백을 감싼 칸이 이어받아요 (가운데 정렬이 깨지지 않게)
      if (cs.marginTop !== '0px') { w.style.marginTop = cs.marginTop; t.style.marginTop = '0'; }
      if (cs.marginBottom !== '0px') { w.style.marginBottom = cs.marginBottom; t.style.marginBottom = '0'; }
      var side = document.createElement('aside'); side.className = 'ag-side'; side.setAttribute('aria-label', '휴대폰 앱 받기 · 사용 설명서'); side.innerHTML = sidePanel();
      var br = cs.borderTopRightRadius; if (br && br !== '0px') { side.style.borderRadius = '0 ' + br + ' ' + br + ' 0'; t.classList.add('ag-flat'); }
      w.appendChild(side);
      var st = document.createElement('div'); st.className = 'ag-strip'; st.innerHTML = strip(); t.appendChild(st);
      drawQR(side);
    } else if (ds.row) {
      var r = document.querySelector(ds.row); if (!r || r.getAttribute('data-ag')) return;
      r.setAttribute('data-ag', '1');
      var d = document.createElement('div'); d.className = 'ag-row'; d.innerHTML = row();
      if (ds.qr && IOS_URL) { var q = document.createElement('div'); q.className = 'ag-rq'; q.innerHTML = '<a class="ag-qr" href="' + IOS_URL + '" target="_blank" rel="noopener" data-qr="' + IOS_URL + '" aria-label="App Store QR · 휴대폰 카메라로 찍어요"></a>'; q.appendChild(d); d = q; }
      r.parentNode.insertBefore(d, r.nextSibling); drawQR(d);
    }
  }
  function start() {
    mount();
    var busy = false;
    new MutationObserver(function () { if (busy) return; busy = true; requestAnimationFrame(function () { busy = false; mount(); }); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', function () { var s = document.querySelector('.ag-side'); if (s) drawQR(s); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
