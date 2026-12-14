// 고양이의 하루 웹 로그인 (2026-12-15): 카카오 · Apple · Google. 아이폰 앱 · 교무실 타이쿤과 같은 Firebase(moon-d528d),
// 다른 moontr 앱 로그인과 섞이지 않게 이름 붙은 앱 "cat". 할 일 맞추기(아이폰과 이어 보기)는 앱 1.1 때 여기에 더해요.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence, GoogleAuthProvider, OAuthProvider } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const app = initializeApp({
  apiKey: 'AIzaSyA3CxawUPIfGeBWyffsNbCSM3ymjKHLH6o', authDomain: 'moon-d528d.firebaseapp.com', projectId: 'moon-d528d',
  storageBucket: 'moon-d528d.firebasestorage.app', messagingSenderId: '126636401536', appId: '1:126636401536:web:25b8a8296ec42b86f99765',
}, 'cat');
export const auth = getAuth(app);
const KAKAO = 'oidc.kakao';
const prov = k => {
  if (k === 'kakao') return new OAuthProvider(KAKAO);
  if (k === 'apple') { const p = new OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); p.setCustomParameters({ locale: 'ko' }); return p }
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p;
};
export const kindName = k => k === 'kakao' ? '카카오' : k === 'apple' ? 'Apple' : 'Google';
export const kindOf = u => { const p = u?.providerData?.[0]?.providerId || ''; return p === KAKAO ? 'kakao' : p === 'apple.com' ? 'apple' : p === 'google.com' ? 'google' : '' };

// 카카오톡 · 인스타 같은 앱 안 브라우저는 팝업 로그인이 막혀요
const INAPP = /KAKAOTALK/i.test(navigator.userAgent) ? 'kakao' : /Instagram|FBAN|FBAV|NAVER|Line\//i.test(navigator.userAgent) ? 'other' : '';

function errText(e, k) {
  const c = (e && e.code) || '';
  if (/popup-closed|cancelled-popup/.test(c)) return '';
  if (/popup-blocked/.test(c)) return '팝업이 막혔어요. 브라우저 주소창 오른쪽에서 이 사이트의 팝업을 허용해 주세요.';
  if (/operation-not-allowed|configuration-not-found|invalid-provider-id|admin-restricted|invalid-oauth|unauthorized-domain/.test(c))
    return `${kindName(k)} 로그인은 웹에서 준비 중이에요. 다른 방법으로 들어와 주세요.`;
  if (/account-exists-with-different-credential/.test(c)) return '같은 이메일로 다른 방법으로 가입되어 있어요. 처음 가입한 방법으로 들어와 주세요.';
  if (/network/.test(c)) return '인터넷 연결을 확인해 주세요.';
  return `로그인하지 못했어요 (${c || '알 수 없는 문제'})`;
}

export async function signIn(k, keep) {
  if (INAPP === 'kakao') { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); return '' }
  if (INAPP) return '이 앱 안의 브라우저에서는 로그인이 막혀요. 메뉴에서 \'다른 브라우저로 열기\'를 눌러 주세요.';
  try { await setPersistence(auth, keep ? browserLocalPersistence : browserSessionPersistence); await signInWithPopup(auth, prov(k)); return '' }
  catch (e) { return errText(e, k) }
}
export const signOutNow = () => signOut(auth);
export const watch = f => onAuthStateChanged(auth, f);
