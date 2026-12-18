/* ============================================================
   📖 앱 사용 설명서 맨 위 (앱 9개가 같이 씁니다, 2026-12-17 문쌤)
   앱스토어에서 앱 받을 때처럼 큰 아이콘 · 이름 · 받기 단추 + 방문 수(오늘 · 누적, 누구나 봄) + 링크 공유 · PDF 공유 · PDF 내려받기 · 출력
   쓰는 법: 설명서 </body> 위에 apps-menu.js 다음 줄
     <script src="/guide-top.js" data-app="trip" defer></script>     (다른 주소면 https://moontr.site/guide-top.js)
   - 앱 이름 · 아이콘은 apps-menu.js 의 APPS 에서 가져와요. 색 · 앱스토어 번호만 아래 MORE 에 한 줄
   - 방문 수는 visit.js 가 세어 알려 줘요 (moontr-visit 신호). 이 파일이 있으면 왼쪽 아래 작은 알약은 숨겨요
   - PDF 는 미리 만든 파일 /guide-pdf/이름.pdf 예요. ⚠️ 설명서를 고치면 python3 tools/guide_pdf.py 로 다시 만들어 같이 올려요
   - 인쇄 모양(A4)도 여기 있어요. 출력 단추와 PDF 가 같은 모양이에요
   ============================================================ */
(function () {
  var me = document.currentScript || {}, ds = me.dataset || {}, k = ds.app || '', M = 'https://moontr.site';
  var MORE = {
    iinote: { c:'#1F2A44', id:'6831842667', g:'온 가족 일기장', play:'https://play.google.com/store/apps/details?id=kr.co.iinote.app' },
    tycoon: { c:'#FFD400', on:'#07070C', id:'6834141029', g:'교육', play:'https://play.google.com/store/apps/details?id=site.moontr.tycoon', dark:1 },
    first:  { c:'#D9436B', id:'6835064683', g:'교육' },
    maum:   { c:'#D9534A', id:'6838529122', g:'라이프스타일' },
    dice:   { c:'#D93A2E', id:'6840938826', g:'게임' },
    guk:    { c:'#2C6A4C', id:'6844034840', g:'음식 및 음료' },
    trip:   { c:'#1B7F69', id:'6845864228', g:'여행' },
    cat:    { c:'#2E7F96', id:'6846738340', g:'생산성' },
    wifi:   { c:'#1C7896', id:'6847946077', g:'유틸리티' }      // 2026-12-18 출시 (soon:1 = 아직 심사 중인 앱, 앱스토어에 나오면 저절로 '받기' 로 바뀌어요)
  };
  var app = (window.MOONTR_APPS || []).filter(function (a) { return a.k === k; })[0], more = MORE[k];
  if (!app || !more || document.getElementById('gTop')) return;
  var abs = function (p) { return /^http/.test(p) ? p : M + p; }, inApp = self !== window.top;
  var BIG = { iinote:'/admin/iinote-app-icon.png', first:'/first/icon-512.png', guk:'/admin/app-guk.jpg', trip:'/trip/icon-512.png', cat:'/cat/icon-512.png', wifi:'/wifi/icon-512.png' };
  var icon = abs(BIG[k] || app.i), url = abs(app.u), pdf = M + '/guide-pdf/' + k + '.pdf', file = app.n + ' 사용 설명서.pdf', store = 'https://apps.apple.com/kr/app/id' + more.id;

  var css = document.createElement('style');
  css.textContent = [
    '#gTop{--g:' + more.c + ';--gon:' + (more.on || '#fff') + ';--gb:#fff;--gi:#1E2430;--gs:#5F6876;--gl:rgba(30,36,48,.12);--gh:#F4F6F8;background:var(--gb);color:var(--gi);border-radius:28px;padding:28px;margin:22px 0 6px;box-shadow:0 1px 2px rgba(20,28,45,.06),0 14px 34px rgba(20,28,45,.08);font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;font-size:16px;line-height:1.5;letter-spacing:-.01em;word-break:keep-all;text-align:left}',
    '#gTop.dark{--gb:#15152A;--gi:#F2F2FA;--gs:#A9A9C4;--gl:rgba(255,255,255,.18);--gh:#232341;box-shadow:0 0 0 2px #2E2E48}',
    '#gTop *{box-sizing:border-box}#gTop .gt-a{display:flex;align-items:center;gap:28px}',
    '#gTop .gt-i{width:148px;height:148px;border-radius:33px;flex:none;display:block;border:0;box-shadow:0 0 0 1px rgba(20,28,45,.07),0 10px 24px rgba(20,28,45,.18);margin:0;transform:none;animation:none}',
    '#gTop .gt-n{flex:1;min-width:0}#gTop h1{font-size:52px;line-height:1.12;margin:0;color:var(--gi);letter-spacing:-.02em}',
    '#gTop .gt-t{font-size:19px;color:var(--gs);margin:6px 0 0}#gTop .gt-m{font-size:15px;color:var(--gs);margin:4px 0 0}',
    '#gTop .gt-g{display:flex;flex-wrap:wrap;gap:9px;margin-top:16px}',
    '#gTop .gt-get{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 26px;border-radius:22px;background:var(--g);color:var(--gon);font-size:16px;font-weight:800;text-decoration:none}',
    '#gTop .gt-get.s{background:var(--gh);color:var(--gi)}#gTop .gt-get[aria-disabled=true]{background:var(--gh);color:var(--gs);cursor:default}',
    '#gTop .gt-v{flex:none;display:flex;gap:26px;text-align:center;align-self:flex-start}#gTop .gt-v b{display:block;font-size:28px;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums}#gTop .gt-v span{font-size:14px;color:var(--gs)}',
    '#gTop .gt-b{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:24px}',
    '#gTop .gt-b button{display:flex;align-items:center;justify-content:center;gap:9px;height:54px;border:0;border-radius:16px;background:var(--gh);color:var(--gi);font:700 16px/1.2 inherit;font-family:inherit;font-weight:700;font-size:16px;cursor:pointer;transition:background .15s}',
    '#gTop .gt-b button:hover{background:var(--gl)}#gTop .gt-b button[disabled]{opacity:.55;cursor:wait}#gTop .gt-b svg{width:21px;height:21px;flex:none;color:var(--g)}',
    '#gTop a:focus-visible,#gTop button:focus-visible{outline:3px solid #4C8DFF;outline-offset:2px}',
    '#gTop .gt-s{min-height:0;margin:0;font-size:15px;color:var(--gs)}#gTop .gt-s:not(:empty){margin-top:12px}#gTop .gt-p{display:none}',
    '.gt-old{display:none!important}',
    '@media (max-width:760px){#gTop{padding:20px 18px;border-radius:24px;margin-top:16px}#gTop .gt-a{flex-wrap:wrap;gap:16px}#gTop .gt-i{width:104px;height:104px;border-radius:23px}#gTop .gt-n{flex:1 1 170px}#gTop h1{font-size:34px}#gTop .gt-t{font-size:16px}#gTop .gt-m{font-size:14px}#gTop .gt-g{margin-top:12px}#gTop .gt-get{height:40px;padding:0 20px;font-size:15px}',
    '#gTop .gt-v{flex:1 1 100%;justify-content:space-around;border-top:1px solid var(--gl);padding-top:14px}#gTop .gt-v b{font-size:24px}#gTop .gt-b{grid-template-columns:1fr 1fr;gap:8px;margin-top:16px}#gTop .gt-b button{height:50px;font-size:15px}}',
    /* ---------- 인쇄 · PDF: A4 세로, 글 왼쪽 + 화면 오른쪽 ---------- */
    '@page{size:A4 portrait;margin:12mm 11mm}',
    '@media print{',
    'html,body{background:#fff!important;background-image:none!important;width:auto!important;min-width:0!important;overflow:visible!important}body{-webkit-print-color-adjust:exact;print-color-adjust:exact;font-size:14px}',
    'header.top,.band,.px,.aw,#appsMenu,.moontr-visit,.cta,.foot,footer,#gTop .gt-b,#gTop .gt-v,#gTop .gt-g,#gTop .gt-s,#refreshBtn,.moontr-refresh,[data-refresh],body>button{display:none!important}',
    'main,.in,.hero-wrap{max-width:none!important;width:auto!important;margin:0!important;padding:0!important;background:none!important;border:0!important}',
    '#gTop,#gTop.dark{--gb:#fff;--gi:#1E2430;--gs:#5F6876;box-shadow:none;padding:0 0 14px;margin:0 0 10px;border-radius:0;border-bottom:1.5px solid #1E2430}#gTop .gt-a{flex-wrap:nowrap;gap:18px}#gTop .gt-i{width:84px;height:84px;border-radius:19px;box-shadow:0 0 0 1px rgba(20,28,45,.12)}#gTop .gt-n{flex:1}#gTop h1{font-size:32px}#gTop .gt-t{font-size:15px;margin-top:2px}#gTop .gt-m{font-size:12.5px}#gTop .gt-p{display:block;font-size:12.5px;color:#5F6876;margin:2px 0 0}',
    '.hero{padding:0!important;margin:0!important}.hero p,.lead,.first{font-size:13.5px!important;line-height:1.6!important;margin:6px 0 0!important}.hero p br{display:none}',
    '.toc{grid-template-columns:repeat(4,1fr)!important;gap:5px!important;margin:12px 0 6px!important}.toc a{font-size:11.5px!important;padding:5px 8px!important;box-shadow:none!important}.toc a span{font-size:12px!important}',
    '.sec,main>section,.qa{box-shadow:none!important;border:1px solid #D9DDE3!important;border-radius:14px!important;padding:14px 16px!important;margin:10px 0 0!important;background:#fff!important;break-inside:avoid;gap:18px!important}',
    '.sec:not(.np){grid-template-columns:minmax(0,1fr) auto!important}',
    '.sec h2,main>section h2{font-size:21px!important;margin:0 0 6px!important;break-after:avoid}.sec h2 i{width:28px!important;height:28px!important;min-width:28px!important;font-size:14px!important;border-radius:8px!important}',
    '.sec li,main>section li,main>section p,.qa p,.qa li{font-size:13px!important;line-height:1.55!important;padding-top:3px!important;padding-bottom:3px!important}.sec li::before{top:11px!important}',
    '.shots{justify-content:flex-end!important;gap:8px!important}.shots img{width:126px!important;border-radius:12px!important;box-shadow:none!important}.shots.two img{width:108px!important}.shots.wide img{width:250px!important}',
    // 교무실 타이쿤: 어두운 화면이라 종이에서는 밝게
    'html.gt-tycoon{color-scheme:light;--bg:#fff;--panel:#fff;--ink:#1E2430;--sub:#4B5563;--line:#C9CED6;--yel:#8A6500}html.gt-tycoon .toc a{background:#F4F6F8!important;border-color:#D9DDE3!important}html.gt-tycoon .sec h2 i{font-size:10px!important}html.gt-tycoon .hero .en{display:none}',
    // 고양이의 하루: 손글씨(언즈체)라 다른 설명서보다 크게, 글 왼쪽 + 화면 오른쪽
    'html.gt-cat .lead{font-size:19px!important}html.gt-cat main>section li,html.gt-cat main>section p,html.gt-cat .qa p,html.gt-cat .qa li{font-size:18.5px!important;line-height:1.42!important}html.gt-cat main>section h2{font-size:29px!important}html.gt-cat .qa h3{font-size:22px!important;margin-top:10px!important}',
    'html.gt-cat .toc{display:flex!important;flex-wrap:wrap!important}html.gt-cat .toc a{font-size:16px!important;padding:3px 11px!important}html.gt-cat .k{font-size:18px!important;padding:0 6px!important}html.gt-cat .note{font-size:17px!important;margin-top:6px!important}',
    'html.gt-cat main>section:not(.wide){display:grid!important;grid-template-columns:150px minmax(0,1fr)!important}html.gt-cat main>section.wide{display:block!important;break-inside:auto}html.gt-cat main>section:not(.wide) img{width:100%!important;max-width:150px!important;border-radius:14px!important;box-shadow:none!important}',
    'html.gt-cat .grid2{grid-template-columns:1fr 1fr!important}html.gt-cat .cats{grid-template-columns:1fr 1fr!important;gap:9px!important;margin-top:8px!important}html.gt-cat .cat{padding:9px 12px!important;border-radius:14px!important;break-inside:avoid}html.gt-cat .cat figure img{max-width:92px!important;border-radius:0!important;box-shadow:none!important}html.gt-cat .cat h3{font-size:22px!important;margin:3px 0 0!important}html.gt-cat .cat .tag,html.gt-cat .cat p{font-size:16px!important;margin:0!important}html.gt-cat .cat figcaption{font-size:14px!important}',
    // Wifi Analyzer
    'html.gt-wifi main>section{break-inside:avoid;margin-top:8px!important;padding:12px 16px!important}html.gt-wifi main>section li{margin:1px 0!important}html.gt-wifi .sub{font-size:12px!important}html.gt-wifi .step,html.gt-wifi .two>div,html.gt-wifi li,html.gt-wifi .figs,html.gt-wifi .side,html.gt-wifi .memo{break-inside:avoid}html.gt-wifi #again,html.gt-wifi #mode,html.gt-wifi #code{break-before:page}html.gt-wifi .two>div{padding:12px 14px!important}html.gt-wifi .two p{margin-top:4px!important}html.gt-wifi .step{margin-top:13px!important}html.gt-wifi .step b{font-size:15px!important}html.gt-wifi .step .row{padding:8px 12px!important;margin-top:5px!important;font-size:13px!important}html.gt-wifi .btn{display:none!important}html.gt-wifi .two{grid-template-columns:1fr 1fr!important}html.gt-wifi .two strong{font-size:21px!important}',
    'html.gt-wifi .figs{grid-template-columns:repeat(4,1fr)!important;gap:14px!important;margin:8px 0 4px!important;max-width:620px!important}html.gt-wifi .figs img{border-radius:12px!important}html.gt-wifi .figs figcaption{font-size:11.5px!important;line-height:1.45!important;margin-top:6px!important}html.gt-wifi .side{grid-template-columns:minmax(0,1fr) 138px!important;gap:18px!important}html.gt-wifi .side .figs{grid-template-columns:1fr!important;margin:0!important}html.gt-wifi .toc a{height:auto!important;border:1px solid #D9DDE3}html.gt-wifi .memo{grid-template-columns:auto 1fr auto 1fr!important}',
    'img{max-width:100%}a{text-decoration:none!important}}'
  ].join('\n');
  document.head.appendChild(css); document.documentElement.classList.add('gt-' + k);
  // 📚 설명서 모음(/guide, 2026-12-19) 안에서 열릴 때 (?hub=1): 위 띠 · 큰 소개 칸 · 머리말을 숨기고, 차례는 작은 칩 한 줄(옆으로 밀기)로 위에 붙여 본문이 바로 보이게
  if (/[?&]hub=1/.test(location.search)) {
    var hc = document.createElement('style');
    hc.textContent = 'header.top,.band,.px,.aw,.hero,#gTop,.first,#appsMenu,.cta,.foot,main>h1,main>.lead{display:none!important}'
      + 'main,.in{padding-top:6px!important;margin-top:0!important}'
      + '.toc{display:flex!important;flex-wrap:nowrap!important;gap:6px!important;overflow-x:auto;scrollbar-width:none;position:sticky;top:0;z-index:20;margin:0 0 6px!important;padding:10px 2px!important;grid-template-columns:none!important;list-style:none!important}'
      + '.toc::-webkit-scrollbar{display:none}.toc li{flex:none;margin:0!important;list-style:none}'
      + '.toc a{flex:none;display:flex!important;align-items:center;gap:5px;white-space:nowrap;height:auto!important;min-height:0!important;font-family:-apple-system,"Apple SD Gothic Neo",sans-serif!important;font-size:13.5px!important;font-weight:700!important;line-height:1.2!important;padding:7px 12px!important;border-radius:999px!important;border-width:1px!important}'
      + '.toc a span,.toc a i{font-size:12px!important;min-width:0!important;width:auto!important;height:auto!important}'
      + 'main>section:first-of-type,.sec:first-of-type,#secs>:first-child{margin-top:4px!important}';
    document.head.appendChild(hc); document.documentElement.classList.add('gt-hub');
    var tocBg = function () { var t = document.querySelector('.toc'); if (t) t.style.background = getComputedStyle(document.body).backgroundColor; };
    tocBg(); setTimeout(tocBg, 300);
  }

  var S = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var I = { link:S('<path d="M10 14a4 4 0 0 0 5.700.300l3-3a4 4 0 0 0-5.700-5.700l-1.200 1.200"/><path d="M14 10a4 4 0 0 0-5.700-.300l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200"/>'), share:S('<path d="M12 15V3.500M8 7l4-4 4 4"/><path d="M7 11H5.500v9.500h13V11H17"/>'), down:S('<path d="M12 3.500V15M8 11.500l4 4 4-4"/><path d="M4.500 20.500h15"/>'), print:S('<path d="M7 8.500V3.500h10v5"/><path d="M7 17.500H4.500v-9h15v9H17"/><path d="M7 14h10v6.500H7z"/>') };
  var old = document.querySelector('.hero h1, main h1'), hero = old && old.closest('.hero'); if (!old) return;
  var box = document.createElement('div'); box.id = 'gTop'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', app.n + ' 소개'); if (more.dark) box.className = 'dark';
  box.innerHTML = '<div class="gt-a"><img class="gt-i" src="' + icon + '" alt="' + app.n + ' 아이콘"><div class="gt-n"><h1></h1><p class="gt-t"></p><p class="gt-m">아이폰 앱 · ' + more.g + ' · 무료</p><p class="gt-p"></p>'
    + (inApp ? '' : '<div class="gt-g"><a class="gt-get" target="_blank" rel="noopener" href="' + store + '">App Store에서 받기</a>' + (more.play ? '<a class="gt-get s" target="_blank" rel="noopener" href="' + more.play + '">Google Play</a>' : '') + '</div>') + '</div>'
    + (inApp ? '' : '<div class="gt-v"><div><b data-t>–</b><span>오늘 방문</span></div><div><b data-n>–</b><span>누적 방문</span></div></div>') + '</div>'
    + (inApp ? '' : '<div class="gt-b"><button type="button" data-do="link">' + I.link + '링크 공유</button><button type="button" data-do="pdf">' + I.share + 'PDF 공유</button><button type="button" data-do="down">' + I.down + 'PDF 내려받기</button><button type="button" data-do="print">' + I.print + '출력하기</button></div><p class="gt-s" role="status"></p>');
  var h1 = box.querySelector('h1'); h1.textContent = app.n; h1.style.fontFamily = getComputedStyle(old).fontFamily; h1.style.fontWeight = getComputedStyle(old).fontWeight;
  box.querySelector('.gt-t').textContent = app.t; box.querySelector('.gt-p').textContent = '사용 설명서 · ' + decodeURI(url).replace('https://', '').replace(/\/$/, '');
  old.classList.add('gt-old'); if (hero) hero.querySelectorAll('img').forEach(function (i) { i.classList.add('gt-old'); });
  if (hero && !hero.classList.contains('in')) hero.parentNode.insertBefore(box, hero); else old.parentNode.insertBefore(box, old);
  if (inApp) return;

  // 방문 수: visit.js 가 다 세고 알려 줘요 (먼저 끝났으면 window.moontrVisit)
  function seen(v) { if (!v) return; box.querySelector('[data-t]').textContent = v.today.toLocaleString(); box.querySelector('[data-n]').textContent = v.total.toLocaleString(); document.querySelectorAll('.moontr-visit').forEach(function (e) { e.style.display = 'none'; }); }
  seen(window.moontrVisit); addEventListener('moontr-visit', function (e) { seen(e.detail); });

  // 아직 심사 중인 앱: 앱스토어에 나왔는지 애플에 물어보고, 나왔으면 받기 단추로
  if (more.soon) {
    var get = box.querySelector('.gt-get'); get.textContent = '앱스토어 심사 중이에요'; get.setAttribute('aria-disabled', 'true'); get.removeAttribute('href');
    window.gtStore = function (d) { if (d && d.resultCount) { get.textContent = 'App Store에서 받기'; get.href = store; get.removeAttribute('aria-disabled'); } };
    var j = document.createElement('script'); j.src = 'https://itunes.apple.com/lookup?id=' + more.id + '&country=kr&callback=gtStore'; j.async = true; document.head.appendChild(j);
  }

  var st = box.querySelector('.gt-s'), tm; function say(t) { st.textContent = t; clearTimeout(tm); tm = setTimeout(function () { st.textContent = ''; }, 5000); }
  function copy(t, m) { return (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { say(m); }, function () { prompt('이 주소를 복사해 주세요', t); }); }
  var got; function load() { return got || (got = fetch(pdf, { cache:'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).catch(function (e) { got = null; throw e; })); }
  function save(b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 6e4); }
  // 사진이 아직 안 불러와졌으면 다 불러온 뒤에 인쇄해요
  function ready() { var l = [].slice.call(document.images); l.forEach(function (i) { i.loading = 'eager'; }); return Promise.race([Promise.all(l.map(function (i) { return i.complete ? 0 : new Promise(function (r) { i.onload = i.onerror = r; }); })), new Promise(function (r) { setTimeout(r, 8000); })]); }
  var act = {
    link: function () { return navigator.share ? navigator.share({ title: app.n + ' 사용 설명서', text: app.n + ' · ' + app.t, url: url }) : copy(url, '주소를 복사했어요. 원하는 곳에 붙여 넣으세요.'); },
    pdf: function () { return load().then(function (b) { var f = new File([b], file, { type:'application/pdf' }); if (navigator.canShare && navigator.canShare({ files:[f] })) return navigator.share({ files:[f], title: app.n + ' 사용 설명서' }); return copy(pdf, '이 기기에서는 파일을 바로 공유할 수 없어서, PDF 주소를 복사했어요.'); }); },
    down: function () { return load().then(function (b) { save(b); say('PDF를 내려받았어요.'); }); },
    print: function () { return ready().then(function () { print(); }); }
  };
  box.querySelector('.gt-b').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; b.disabled = true;
    Promise.resolve().then(act[b.dataset.do]).catch(function (x) {
      if (x && x.name === 'AbortError') return;                                            // 공유 창을 그냥 닫음
      say(x && x.name === 'NotAllowedError' ? '준비됐어요. 한 번 더 눌러 주세요.' : '지금은 할 수 없어요. 잠시 뒤에 다시 눌러 주세요.');   // 파일을 받느라 늦어지면 아이폰이 막아서 한 번 더
    }).then(function () { b.disabled = false; });
  });
  // PDF 단추에 손이 닿는 순간 미리 받아 둬서 공유 창이 바로 떠요
  box.querySelectorAll('[data-do=pdf],[data-do=down]').forEach(function (b) { ['pointerenter', 'pointerdown', 'focus'].forEach(function (n) { b.addEventListener(n, function () { load().catch(function () {}); }, { once:true }); }); });
})();
