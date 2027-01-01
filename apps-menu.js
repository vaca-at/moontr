/* ============================================================
   🧩 다른 앱 구경하기 메뉴 (앱 사용 설명서들이 같이 씁니다, 2026-12-16)
   쓰는 법: 설명서 </body> 위에 한 줄
     <script src="/apps-menu.js" data-app="trip" defer></script>     (다른 주소면 https://moontr.site/apps-menu.js)
     - data-app = 지금 보는 앱 (아래 APPS 의 k). 메뉴에서 '지금 보는 앱' 으로 표시해요
     - data-dark="1" = 어두운 설명서 (교무실 타이쿤)
   - 설명서 위쪽 띠(header.top)가 있으면 그 오른쪽 끝에, 없으면 화면 오른쪽 위에 떠요
   - 타이쿤 · 먼저 플래너 앱 안에서 설명서를 열면 안 보여요 (웹으로 볼 때만)
   - 새 앱을 내면 APPS 에 한 줄만 더하면 모든 설명서 메뉴에 나와요 (설명서 맨 위는 guide-top.js 의 MORE 에도 한 줄). 스토어에 나온 앱만 넣어요
   ============================================================ */
(function () {
  var M = 'https://moontr.site';
  var APPS = [
    { k:'iinote', n:'아이아이노트', t:'온 가족이 함께 쓰는 일기장', u:'https://iinote.co.kr/guide.html', i:'/admin/iinote-app-icon.png', d:'2026-11-08' },
    { k:'tycoon', n:'교무실 타이쿤', t:'게임처럼 보는 선생님 시간표', u:'/tycoon/guide/', i:'/admin/app-tycoon.jpg', d:'2026-11-15' },
    { k:'first', n:'먼저 플래너', t:'약한 과목부터 작게 하는 공부', u:'/first/guide/', i:'/first/icon-180.png', d:'2026-11-15' },
    { k:'maum', n:'마음한편', t:'하루의 마음을 한 편의 문장으로', u:'/maum/guide/', i:'/admin/app-maum.jpg', d:'2026-11-24' },
    { k:'dice', n:'똑똑한판', t:'똑봇과 하는 두뇌 놀이 20가지', u:'/dice/guide/', i:'/admin/app-dice.jpg', d:'2026-12-07' },
    { k:'guk', n:'1일1국', t:'냉장고 재료로 고르는 오늘의 국', u:'/guk/guide/', i:'/guk/icon-180.png', d:'2026-12-07' },
    { k:'trip', n:'여행한편', t:'사진첩에서 찾는 여행 일기', u:'/trip/guide/', i:'/trip/icon-180.png', d:'2026-12-12' },
    { k:'cat', n:'고양이의 하루', t:'고양이가 반겨 주는 할 일 달력', u:'/cat/guide.html', i:'/cat/icon-180.png', d:'2026-12-14' },
    { k:'wifi', n:'Wifi Analyzer', t:'시험 중 새 와이파이만 찾는 복도 감독 앱', u:'/wifi/guide/', i:'/wifi/icon-512.png', d:'2026-12-18' },
    { k:'math', n:'수학한장', t:'하루 한 장, 아이와 함께하는 수학', u:'/math/guide/', i:'/math/icon-180.png', d:'2026-12-22' },
    { k:'dakku', n:'DAKKU', t:'타이핑으로 쓰고 꾸미는 다이어리', u:'/dakku/guide/', i:'/dakku/icon-512.png', d:'2026-12-22' },
    { k:'miribom', n:'미리봄', t:'새 학년 배울 것을 미리 체험하는 여행', u:'/miribom/guide/', i:'/miribom/icon-180.png', d:'2026-12-27' },
    { k:'dadok', n:'다독다독', t:'초중고 학년별 글 읽기', u:'/dadok/guide/', i:'/dadok/icon-180.png', d:'2026-12-27' },
    // 심사 중인 앱은 soon:1 → 설명서 모음(/guide)에만 나오고 '다른 앱' 메뉴에는 안 나와요. 앱스토어에 나오면 soon 을 지우고 d 를 나온 날로 고쳐요
    { k:'eng', n:'영어한장', t:'하루 한 장, 초등 영어 학습지', u:'/eng/guide/', i:'/eng/icon-180.png', d:'2026-12-27', soon:1, web:'/eng/' },
    { k:'gichul', n:'기출단어장', t:'수능 영어 지문 이야기로 외우는 단어', u:'/gichul/guide/', i:'/gichul/icon/4.png', d:'2027-01-01', soon:1, web:'/gichul/' }
  ];
  window.MOONTR_APPS = APPS;      // guide-top.js 도 같은 목록을 써요
  APPS = APPS.filter(function (a) { return !a.soon; });
  var me = document.currentScript || {}, ds = me.dataset || {}, now = ds.app || '';
  if (document.getElementById('appsMenu') || self !== window.top) return;   // 앱 안 창(iframe)으로 열린 설명서에서는 스토어 단추처럼 숨겨요
  var abs = function (p) { return /^http/.test(p) ? p : M + p; };
  var isNew = function (d) { return (Date.now() - new Date(d + 'T00:00:00+09:00')) / 864e5 < 14; };   // 나온 지 2주 동안 '새 앱'

  var css = document.createElement('style');
  css.textContent = [
    '#appsMenu{--am-bg:#fff;--am-ink:#1E2430;--am-sub:#68707E;--am-hov:#F3F5F8;--am-line:rgba(30,36,48,.1);--am-new:#E4572E;position:relative;flex:none;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;letter-spacing:-.01em;word-break:keep-all}',
    '#appsMenu.dark{--am-bg:#1B1B33;--am-ink:#F2F2FA;--am-sub:#A9A9C4;--am-hov:#292949;--am-line:rgba(255,255,255,.14);--am-new:#FF8A5C}',
    '#appsMenu.float{position:fixed;z-index:60;top:calc(env(safe-area-inset-top,0px) + 12px);right:calc(env(safe-area-inset-right,0px) + 14px)}',
    '#appsMenu *{box-sizing:border-box}',
    '#appsMenu .am-b{display:flex;align-items:center;gap:8px;height:42px;padding:0 14px 0 8px;border:1px solid var(--am-line);border-radius:21px;background:var(--am-bg);color:var(--am-ink);font-family:inherit;font-size:14.5px;font-weight:700;line-height:1;cursor:pointer;white-space:nowrap;box-shadow:0 2px 8px rgba(20,28,45,.08);transition:box-shadow .2s}',
    '#appsMenu .am-b:hover,#appsMenu .am-b[aria-expanded=true]{box-shadow:0 4px 16px rgba(20,28,45,.18)}',
    '#appsMenu .am-b:focus-visible,#appsMenu a:focus-visible,#appsMenu .am-x:focus-visible{outline:3px solid #4C8DFF;outline-offset:2px}',
    '#appsMenu .am-s{display:flex}#appsMenu .am-s img{width:26px;height:26px;border-radius:7px;border:2px solid var(--am-bg);margin-left:-9px;display:block}#appsMenu .am-s img:first-child{margin-left:0}',
    /* 2026-12-18 문쌤: 위에 앱 목록이 있는 줄 모르니 '아래로 펼쳐요'가 보이게 = 글자 '다른 앱 8개' + 동그라미 속 ⌄ (처음 열어 보기 전까지 살짝 아래로 콩콩) */
    '#appsMenu .am-w b{font-weight:800;color:var(--am-new)}',
    '#appsMenu .am-c{display:flex;align-items:center;justify-content:center;width:24px;height:24px;margin-right:-6px;border-radius:50%;background:var(--am-ink);color:var(--am-bg);flex:none}',
    '#appsMenu .am-v{width:11px;height:11px;transition:transform .2s}#appsMenu .am-b[aria-expanded=true] .am-v{transform:rotate(180deg)}',
    '#appsMenu.hint .am-c{animation:amNudge 1.6s ease-in-out .8s 4}',
    '@keyframes amNudge{0%,40%,100%{transform:none}15%{transform:translateY(4px)}28%{transform:translateY(-1px)}}',
    '#appsMenu .am-p{position:absolute;right:0;top:calc(100% + 10px);width:560px;max-width:calc(100vw - 32px);max-height:calc(100vh - 90px);overflow:auto;background:var(--am-bg);color:var(--am-ink);border:1px solid var(--am-line);border-radius:22px;padding:20px 14px 14px;box-shadow:0 22px 60px rgba(20,28,45,.26);transform-origin:calc(100% - 60px) 0;animation:amIn .2s cubic-bezier(.2,.9,.3,1.1)}',
    '#appsMenu .am-p[hidden]{display:none}',
    '@keyframes amIn{from{opacity:0;transform:translateY(-8px) scale(.97)}}',
    '#appsMenu .am-h{display:flex;align-items:center;margin:0 8px 12px;font-size:18px;font-weight:800;line-height:1.3}',
    '#appsMenu .am-x{display:none;margin-left:auto;width:36px;height:36px;border:0;border-radius:50%;background:var(--am-hov);color:var(--am-ink);font:400 18px/1 sans-serif;cursor:pointer}',
    '#appsMenu .am-g{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:0;padding:0;list-style:none}',
    '#appsMenu .am-g li{margin:0;min-width:0}',
    '#appsMenu .am-all{display:block;margin:10px 4px 0;padding:12px;border-radius:14px;background:var(--am-hov);color:var(--am-ink);font-size:14.5px;font-weight:800;text-align:center;text-decoration:none}',   /* 2026-12-19 설명서 모음 /guide 로 가는 길 */
    '#appsMenu .am-g a{display:flex;align-items:center;gap:13px;padding:10px;border-radius:16px;color:inherit;text-decoration:none;transition:background .15s}',
    '#appsMenu .am-g a:hover,#appsMenu .am-g a[aria-current]{background:var(--am-hov)}',
    '#appsMenu .am-g img{width:54px;height:54px;border-radius:13px;flex:none;display:block;box-shadow:0 3px 9px rgba(20,28,45,.16);transition:transform .2s}',
    '#appsMenu .am-g a:hover img{transform:scale(1.06) rotate(-2deg)}',
    '#appsMenu .am-t{min-width:0;display:block}',
    '#appsMenu .am-n{display:flex;align-items:center;gap:6px;font-size:16px;font-weight:800;line-height:1.35}',
    '#appsMenu .am-d{display:block;margin-top:2px;font-size:13px;font-weight:400;line-height:1.4;color:var(--am-sub)}',
    '#appsMenu .am-new{font-size:11.5px;font-weight:800;color:var(--am-new)}',
    '@media (max-width:600px){',
    '#appsMenu .am-b{height:38px;gap:6px;padding:0 10px 0 13px;font-size:13.5px}#appsMenu .am-s{display:none}#appsMenu .am-k{display:none}#appsMenu .am-c{width:22px;height:22px;margin-right:-5px}header.top{gap:7px!important}',
    '#appsMenu .am-p{position:fixed;left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;max-height:82vh;border-radius:24px 24px 0 0;padding:20px 12px calc(env(safe-area-inset-bottom,0px) + 16px);box-shadow:0 0 0 100vmax rgba(10,14,24,.45);animation-name:amUp}',
    '@keyframes amUp{from{transform:translateY(40px);opacity:0}}',
    '#appsMenu .am-x{display:block}#appsMenu .am-g{grid-template-columns:1fr;gap:0}#appsMenu .am-g img{width:48px;height:48px}',
    '}',
    '@media (prefers-reduced-motion:reduce){#appsMenu *{animation:none!important;transition:none!important}}'
  ].join('\n');
  document.head.appendChild(css);

  var box = document.createElement('div'); box.id = 'appsMenu'; if (ds.dark) box.className = 'dark';
  var rest = APPS.filter(function (a) { return a.k !== now; }), face = rest.slice(-3).reverse();   // 단추 그림 = 요즘 나온 앱 셋
  box.innerHTML = '<button type="button" class="am-b" aria-expanded="false" aria-controls="amP" aria-label="다른 앱 ' + rest.length + '개 펼쳐 보기"><span class="am-s">'
    + face.map(function (a) { return '<img src="' + abs(a.i) + '" alt="">'; }).join('') + '</span><span class="am-w">다른 앱 <b>' + rest.length + '</b>개<span class="am-k"> 더 보기</span></span>'
    + '<span class="am-c"><svg class="am-v" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 3.2 5 6.8l3.5-3.6"/></svg></span></button>'
    + '<div class="am-p" id="amP" hidden><div class="am-h">함께 둘러볼 앱<button type="button" class="am-x" aria-label="닫기">✕</button></div><ul class="am-g">'
    + APPS.slice().reverse().map(function (a) {
        var cur = a.k === now;
        return '<li><a href="' + abs(a.u) + '"' + (cur ? ' aria-current="page"' : '') + '><img src="' + abs(a.i) + '" alt="" loading="lazy"><span class="am-t"><span class="am-n">' + a.n + (isNew(a.d) && !cur ? '<span class="am-new">새 앱</span>' : '') + '</span><span class="am-d">' + (cur ? '지금 보는 앱이에요' : a.t) + '</span></span></a></li>';
      }).join('') + '</ul><a class="am-all" href="' + M + '/guide/' + (now ? '#' + now : '') + '">설명서 모음에서 한눈에 보기 ›</a></div>';
  var btn = box.querySelector('.am-b'), pan = box.querySelector('.am-p'), top = document.querySelector('header.top');
  function open(on) {
    pan.hidden = !on; btn.setAttribute('aria-expanded', String(on));
    // 위쪽 띠에 흐림 효과가 있으면 아래에서 올라오는 창이 띠 안에 갇혀서, 휴대폰에서는 잠깐 꺼 둬요
    if (top && innerWidth <= 600) { top.style.backdropFilter = top.style.webkitBackdropFilter = on ? 'none' : ''; }
    if (top) top.style.zIndex = on ? '2147483001' : '';
  }
  // 한 번도 안 열어 봤으면 ⌄ 가 아래로 콩콩 (한 번 열면 이 기기에서는 그만)
  var KEY = 'moontrAppsOpened'; try { if (!localStorage.getItem(KEY)) box.classList.add('hint'); } catch (e) { box.classList.add('hint'); }
  btn.addEventListener('click', function () { open(pan.hidden); box.classList.remove('hint'); try { localStorage.setItem(KEY, '1'); } catch (e) {} });
  box.querySelector('.am-x').addEventListener('click', function () { open(false); btn.focus(); });
  // 바깥(휴대폰에서는 어두운 곳)을 누르거나 Esc 를 누르면 닫혀요
  document.addEventListener('click', function (e) { if (!pan.hidden && !box.contains(e.target)) open(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pan.hidden) { open(false); btn.focus(); } });
  if (top) top.appendChild(box); else { box.classList.add('float'); document.body.appendChild(box); }
})();
