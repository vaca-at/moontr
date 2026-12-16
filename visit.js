/* ============================================================
   moontr 방문 수 세기 + 작은 표시 (모든 웹앱이 같이 씁니다)

   쓰는 법: 페이지 </body> 바로 위에 한 줄
     <script type="module" src="/visit.js?app=이름"></script>
     - 이름: 영어·숫자로 된 앱 이름 (폴더 이름과 같게). 관리자 허브 [홈]에서 이 이름으로 모읍니다
     - &pos=br 을 붙이면 오른쪽 아래, 기본은 왼쪽 아래
     - &hide=1 을 붙이면 세기만 하고 화면에는 안 보임
     - &read=1 을 붙이면 '읽은 수 N · 오늘 M' (가이드 · 매뉴얼용)
     - &policy=주소 를 붙이면 숫자 옆에 [이용약관·개인정보] 링크 (푸터를 둘 수 없는 화면용)
       &policy=gas 는 "구글 시트로 만든 수업 웹앱" 안내를 이 화면 안에 작은 창으로 띄웁니다 (이 웹앱에 대한 내용만)

   - 한 번 들어올 때(탭을 닫기 전까지) 한 번 셉니다. 탭을 켜 둔 채 30분 넘게 쉬었다 다시 오면 한 번 더 세요
   - 기기마다 날짜별 횟수(dn)도 남겨서, 관리자 허브에서 같은 기기가 하루 몇 번 들어왔는지 봐요 (공부방 기기별 방문)
   - 관리자 화면(?admin · #admin · #teacher)이나 관리자 허브 안에서 열리면 세지 않습니다
   - 기록: Firestore site_counts 에 "이름__total"(누적), "이름__d2026-09-25"(그날) 숫자 하나씩
   - 기기: site_devices 에 "이름__기기번호" (무작위 번호 · 기기 종류 · 운영체제 · 마지막 접속 시각 · 횟수 · 들어온 날짜). 관리자만 봅니다
   - localStorage 'moontr-nocount' = '1' 인 기기(관리자의 내 기기)는 세지 않아요
   ============================================================ */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, increment, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const q = new URL(import.meta.url).searchParams;
const APP = (q.get('app') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
// 내 맥에서 시험할 때(localhost · 파일 · 헤드리스 화면 찍기)는 세지 않아요 (2026-12-10: 시험 화면이 방문 수를 늘렸어요)
const TEST = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname) || location.protocol === 'file:' || /HeadlessChrome/.test(navigator.userAgent) || navigator.webdriver;
if (APP && !TEST) start().catch(() => {});

async function start(){
  const app = initializeApp({
    apiKey: "AIzaSyA3CxawUPIfGeBWyffsNbCSM3ymjKHLH6o",
    authDomain: "moon-d528d.firebaseapp.com",
    projectId: "moon-d528d",
    storageBucket: "moon-d528d.firebasestorage.app",
    messagingSenderId: "126636401536",
    appId: "1:126636401536:web:25b8a8296ec42b86f99765"
  }, 'moontr-visit');
  const db = getFirestore(app);
  const now = new Date();
  const day = `d${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const totalRef = doc(db, 'site_counts', `${APP}__total`);
  const todayRef = doc(db, 'site_counts', `${APP}__${day}`);

  let inHub = false;
  try { inHub = window.top !== window; } catch { inHub = true; }
  const isAdmin = /[?&]admin/.test(location.search) || /^#(admin|teacher)/.test(location.hash) || inHub;
  /* 한 번 들어오면(탭을 닫기 전까지) 한 번 세요. 단, 탭을 켜 둔 채 30분 넘게 쉬었다가 다시 오면 한 번 더 세요
     (공부방처럼 태블릿에 켜 두고 하루에 여러 번 쓰는 경우, 같은 기기가 하루 몇 번 들어왔는지 알 수 있게 · 2026-11-25) */
  const SK = 'moontr-visit-' + APP, GAP = 30 * 60 * 1000;
  let last = 0;
  try { const v = sessionStorage.getItem(SK); last = v === '1' ? Date.now() : +v || 0; } catch {}
  /* 관리자가 '내 기기'로 빼 둔 기기 (교무실 타이쿤 관리자 화면에서 켜요): 이 기기 방문은 어느 앱에서도 세지 않아요 */
  let noCount = isAdmin;
  try { if (localStorage.getItem('moontr-nocount') === '1') noCount = true; } catch {}

  /* 숫자 하나를 1 올리기 (없으면 1로 만들기) */
  const bump = ref => runTransaction(db, async tx => {
    const s = await tx.get(ref);
    tx.set(ref, { n: s.exists() ? (s.data().n || 0) + 1 : 1 });
  });
  const countNow = async () => {
    const t = new Date(), dk = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    try { sessionStorage.setItem(SK, String(Date.now())); } catch {}
    await Promise.all([bump(totalRef), bump(doc(db, 'site_counts', `${APP}__d${dk}`)), device(db, dk)]).catch(() => {});
    /* 🕘 몇 시에 왔는지: "이름__h2026-11-10" 문서의 h00~h23 칸 하나를 1 올려요 (관리자 허브의 '어제 이 시각까지' 비교용).
       따로 써서, 이게 실패해도 위의 하루 숫자는 그대로 세요 */
    const hk = 'h' + String(t.getHours()).padStart(2, '0');
    await setDoc(doc(db, 'site_counts', `${APP}__h${dk}`), { [hk]: increment(1) }, { merge: true }).catch(() => {});
  };
  if (!noCount && Date.now() - last > GAP) await countNow();
  if (!noCount){
    /* 화면을 가렸다가(다른 앱 · 잠금) 30분 넘게 지나 다시 보면 새 방문으로 */
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden){ hiddenAt = Date.now(); try { sessionStorage.setItem(SK, String(Date.now())); } catch {} }
      else if (hiddenAt && Date.now() - hiddenAt > GAP) countNow();
    });
  }
  /* 설명서 맨 위(guide-top.js)처럼 화면이 직접 숫자를 보여 줄 때: 다 세고 나서 알려 줘요 (2026-12-17) */
  const tell = v => { window.moontrVisit = v; window.dispatchEvent(new CustomEvent('moontr-visit', { detail: v })); };
  if (q.get('hide') === '1') return;

  /* 작은 알약: [오늘 · 누적] (+ 이용약관 링크) */
  const el = document.createElement('div');
  el.className = 'moontr-visit';
  const right = q.get('pos') === 'br';
  el.style.cssText = `position:fixed;${right ? 'right' : 'left'}:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:9;`
    + 'display:flex;gap:6px;align-items:center;font:11px/1.4 system-ui,-apple-system,sans-serif;color:inherit;opacity:.45;'
    + 'padding:3px 9px;border-radius:999px;background:rgba(128,128,128,.14);pointer-events:none;user-select:none;white-space:nowrap;';
  const num = document.createElement('span');
  el.appendChild(num);
  const policy = q.get('policy');
  if (policy){
    const a = document.createElement('a');
    a.textContent = '이용약관·개인정보';
    a.style.cssText = 'color:inherit;pointer-events:auto;text-decoration:underline;text-underline-offset:2px;cursor:pointer';
    if (policy === 'gas'){ a.href = '#'; a.addEventListener('click', e => { e.preventDefault(); openGasPolicy(right); }); }
    else { a.href = policy; a.target = '_blank'; a.rel = 'noopener'; }
    el.appendChild(a);
  }
  document.body.appendChild(el);

  /* 숫자는 나중에 채움 (못 읽으면 이용약관 링크만 남음) */
  const [t, n] = await Promise.all([getDoc(todayRef), getDoc(totalRef)]);
  const today = t.exists() ? t.data().n || 0 : 0, total = n.exists() ? n.data().n || 0 : 0;
  tell({ today, total });
  el.setAttribute('aria-label', `오늘 방문 ${today}회, 누적 방문 ${total}회`);
  num.textContent = q.get('read') === '1' ? `읽은 수 ${total.toLocaleString()} · 오늘 ${today.toLocaleString()}` : `오늘 ${today.toLocaleString()} · 누적 ${total.toLocaleString()}`;   // &read=1: 가이드 · 매뉴얼은 '읽은 수' (2026-12-12)
}

/* 이 기기 기록 (같은 기기인지 알아보는 무작위 번호만, 이름 · 연락처는 없음) */
function device(db, dayKey){
  let id = '';
  try { id = localStorage.getItem('moontr-dev') || ''; } catch {}
  if (!/^[a-z0-9]{16}$/.test(id)){
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
    try { localStorage.setItem('moontr-dev', id); } catch {}
  }
  const ua = navigator.userAgent || '';
  const kind = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'tablet'
    : /Mobi|iPhone|Android/i.test(ua) ? 'phone' : 'pc';
  /* os: 아이폰 · 안드로이드 · 윈도 · 맥 (2026-11-17). 보안 규칙이 아직 os 를 모르면 한 번 더 os 없이 적어요 */
  const os = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/i.test(ua) ? 'android' : /Windows/i.test(ua) ? 'win' : /Macintosh/.test(ua) ? 'mac' : 'other';
  /* dn: 날짜별로 이 기기가 몇 번 들어왔는지 { "2026-11-25": 3 } (2026-11-25). 보안 규칙이 아직 dn 을 모르면 dn 없이, 그다음 os 없이 다시 적어요 */
  const ref = doc(db, 'site_devices', `${APP}__${id}`), base = { app: APP, kind, last: Date.now(), n: increment(1), days: { [dayKey]: true } };
  return setDoc(ref, { ...base, os, dn: { [dayKey]: increment(1) } }, { merge: true })
    .catch(() => setDoc(ref, { ...base, os }, { merge: true }))
    .catch(() => setDoc(ref, base, { merge: true })).catch(() => {});
}

/* 구글 앱스 스크립트로 만든 수업 웹앱: 이 웹앱에 대한 이용약관·개인정보 처리방침 (작은 창) */
function openGasPolicy(right){
  let box = document.getElementById('moontr-policy');
  if (box){ box.remove(); return; }
  box = document.createElement('div');
  box.id = 'moontr-policy';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', '이용약관 · 개인정보 처리방침');
  box.style.cssText = `position:fixed;${right ? 'right' : 'left'}:12px;bottom:calc(44px + env(safe-area-inset-bottom,0px));z-index:10;`
    + 'width:min(380px,calc(100vw - 24px));max-height:70vh;overflow:auto;padding:16px 18px;border-radius:14px;'
    + 'background:#fff;color:#1F2A37;border:1px solid #E3DFD4;box-shadow:0 18px 40px -16px rgba(0,0,0,.4);'
    + 'font:13px/1.7 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all;';
  box.innerHTML = `
    <button type="button" aria-label="닫기" style="float:right;border:0;background:#F1F1EE;border-radius:999px;width:28px;height:28px;cursor:pointer">✕</button>
    <b style="font-size:15px">이용약관 · 개인정보 처리방침</b>
    <p style="margin:8px 0">이 웹앱은 진선여자고등학교 교사가 수업 활동을 위해 구글 앱스 스크립트로 만들어 운영합니다.</p>
    <b>이용약관</b>
    <ul style="margin:4px 0 8px;padding-left:1.2em">
      <li>수업 활동을 위한 목적으로만 이용해 주세요.</li>
      <li>다른 사람의 학번·이름으로 입력하거나, 다른 사람의 개인정보·비방을 적지 마세요.</li>
    </ul>
    <b>개인정보 처리방침</b>
    <ul style="margin:4px 0 8px;padding-left:1.2em">
      <li><b>받는 정보</b>: 이 활동에서 직접 입력한 내용 (예: 학번·이름·답변)</li>
      <li><b>저장 위치</b>: 교사 구글 계정의 구글 시트 · 교사만 봅니다</li>
      <li><b>쓰임</b>: 수업 진행과 피드백</li>
      <li><b>보관</b>: 활동이 끝나면 교사가 지웁니다</li>
      <li>화면은 Google(script.google.com)에서 불러오며, 구글 계정에 로그인한 상태라면 Google 의 정책이 함께 적용됩니다.</li>
      <li>왼쪽 아래 방문 수는 횟수를 세고, 같은 기기인지 알아보는 무작위 번호 · 기기 종류(휴대폰 · 태블릿 · 컴퓨터와 아이폰 · 안드로이드 같은 운영체제) · 마지막 접속 시각만 남깁니다. 이름처럼 누가 들어왔는지는 남기지 않고, 교사만 봅니다.</li>
    </ul>
    <p style="margin:6px 0 0;color:#5F6B7A">입력한 기록을 보거나 지우고 싶으면: anstjsdud@sen.go.kr</p>`;
  box.querySelector('button').addEventListener('click', () => box.remove());
  document.body.appendChild(box);
}
