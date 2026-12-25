# moontr.site 작업 규칙

이 저장소를 고치는 에이전트(Claude Code, Antigravity 등)는 아래 규칙을 따릅니다.

## 시작 전
- 작업 전에 반드시 `git pull` 합니다. 여러 도구로 번갈아 고치기 때문에 GitHub에 새 커밋이 있을 수 있습니다.
- 폴더 하나 = 웹앱 하나입니다 (`moontr.site/폴더이름/`). 앱마다 `index.html` 파일 하나로 되어 있습니다.

## 관리자 로그인 (가장 중요) — 2026-10-26 부터 구글 bellachord 하나
- 모든 앱의 관리자·교사 화면은 **Firebase 구글 로그인, 계정 `bellachord@gmail.com`** 으로 들어갑니다.
  - 버튼은 `G 구글 계정으로 로그인` 하나. 여기서 G 는 **구글 공식 그림** `https://moontr.site/google-g.svg` 예요 (글자 G · 🔑 · 비슷한 4색 그림 쓰지 않음, 2026-12-21 모두 바꿈). 아이폰 앱(SwiftUI)은 Assets 의 `GoogleG` 그림. `GoogleAuthProvider` 에는 `setCustomParameters({ prompt:'select_account' })` 만 줍니다.
  - ⚠️ **관리자 계정 주소(이름)를 화면에 절대 쓰지 않습니다**: 버튼 · 안내 글 · 오류 글에 'bellachord' 같은 계정 이름을 넣지 말고 '관리자 구글 계정'이라고만 씁니다. `login_hint` 도 쓰지 않습니다 (누구나 관리자 단추를 누르면 구글 창에 관리자 주소가 미리 채워져 보여요). 계정 주소는 관리자인지 확인하는 코드(`ADMIN_EMAILS`) 안에만 둡니다.
  - **비밀번호 칸 · 센메일 로그인 화면을 새로 만들지 않습니다.** Firebase 콘솔(moon-d528d)에서 이메일/비밀번호 로그인은 꺼 두었어요. 이용약관의 연락처 메일(센메일)은 로그인과 상관없어요.
  - 관리자인지 볼 때는 `ADMIN_EMAILS` · `isAdminEmail(user.email)` 을 씁니다 (보안 규칙 `isTeacher()`와 같게, 예전 센메일도 목록에 남아 있어도 괜찮아요).
  - 구글로 로그인했는데 관리자가 아닌 계정이면 **바로 `signOut`** 합니다. 남겨 두면 moontr.site 공용 로그인에 그 계정이 남아 다른 앱 관리자 화면이 모두 막혀요.
- `1212`, `1234` 같은 앱별 암호나 해시 암호를 **새로 만들지 않습니다.**
- 같은 주소(moontr.site)의 앱끼리는 로그인이 공유됩니다(이름 없는 기본 Firebase 앱). 관리자 허브에서 bellachord 로 한 번 로그인해 두면, 다른 앱은 로그인 창 없이 바로 관리자 화면을 엽니다.
  - **일반 사용자(학생 · 다른 선생님)가 구글 · 카카오로 로그인하는 앱은 반드시 이름 붙은 Firebase 앱**(`initializeApp(config, "앱이름")`)을 씁니다. 기본 앱으로 로그인시키면 관리자 로그인이 그 사람 계정으로 바뀌어 버려요 (2026-10-25 교무실 타이쿤 첫 버전에서 실제로 생긴 일). 그 앱의 `?admin` 화면만 기본 앱을 씁니다 (`/tycoon` 참고).
- 관리자 화면은 주소로 바로 열 수 있게 합니다: `#admin`(또는 `?admin`)으로 들어오면 관리자 화면(로그인 전이면 구글 로그인 단추)을 엽니다.
  - **문쌤이 쓰고 알려 주는 관리자 주소는 `/앱폴더/admin`** 입니다 (문쌤은 `?` · `#` 들어간 주소를 싫어해요, 2026-11-28). 새 앱을 만들면 `앱폴더/admin/index.html` 에 넘겨 주는 짧은 페이지(예: `tycoon/admin/index.html`, 뒤에 붙은 `?tab=` 값도 함께 넘김)를 같이 만들고, 허브 `ADMIN_GROUPS` · `BOOKMARKS` 의 `admin` 도 이 주소로 씁니다. jsun.site · jinseon50th.com 앱도 같아요.

## 관리자 허브 (`/admin`)
- `admin/index.html`은 모든 웹앱의 관리자 화면을 모아 둔 페이지입니다.
- 허브의 [편집 → 삭제]는 코드를 지우지 않고 Firestore `moontr_config/adminHub` 의 `hidden` 목록에 숨깁니다. 코드에서 완전히 빼려면 목록에서 줄을 지웁니다.
- 허브는 위쪽 ① 관리자 화면(`ADMIN_GROUPS`)과 아래쪽 ② 즐겨찾기(`BOOKMARKS`) 두 목록입니다.
- **관리자 화면이 있는 새 앱을 만들면** `admin/index.html`의 `ADMIN_GROUPS`에 한 줄 추가합니다.
  - 묶음은 기능별 7개예요 (2026-11-22): 스토어 앱 · 학교 · 우리반 · 수업 · 학습 · 연수 · 발표 · 공부방 · 메타버스 · 진선 50주년. 묶음마다 `color` 하나가 탭 밑줄 · 홈 카드 윗줄 · 묶음 제목 색이에요. 새 묶음을 만들기보다 알맞은 묶음에 넣어요.
  - 방문 수를 홈 카드에 보이려면 `STATS`에도 한 줄 (`site:` = visit.js 이름).
  - `login: 'fb'` = moontr.site 안의 앱 (자동 로그인)
  - `login: 'pw'` = 다른 주소의 앱 (jinseon50th.com 등, 같은 비밀번호를 한 번 더)
  - `login: 'gs'` = 구글 앱스 스크립트 교사용 화면
  - `login: 'gg'` = 다른 Firebase 프로젝트를 쓰는 앱, 구글 계정(bellachord) 로그인
    - jsun.site/simin 심인당 공부방 (`moon-15f88`, 저장소 `vaca-at/jsun`). 허브 홈 숫자는 심인당이 `visit.js?app=simin&hide=1` 로 센 것
    - iinote.co.kr/admin.html 아이아이노트 운영 현황 (`iinote`, 저장소 `vaca-at/iinote`). 홈페이지와 앱이 같은 웹앱이라 관리자 화면도 하나
- 허브 홈 '스토어 앱'은 표 한 장이에요 (2026-11-28): 앱 한 줄 = 앱스토어 · 플레이스토어(하루 · 7일 · 누적) · 앱 안 이용 세 숫자 · 앱스토어 30일 · 플레이 30일 그래프 · 바로 열기 (2026-12-10 앱스토어 위주라 앞으로). 새 앱은 `IOS_APPS` 에 한 줄(`pkg` = 플레이 패키지 이름). 플레이 숫자는 iinote-pulse 가 `store[날짜].play.apps[패키지] = { installs, totalUsers }` 로 모으면 저절로 나와요 (예전 모양 `store[날짜].play` 는 아이아이노트로 읽어요).
- 허브 홈 '하루 이용자 비교'(2026-12-16)는 앱마다 하루에 쓴 사람(기기) 수를 14일 표로 보여 줘요. 새 앱이 하루 숫자를 세면 `USERS` 에 한 줄.
- **사용 설명서의 '다른 앱 구경' 메뉴 (2026-12-16)**: 모든 앱 설명서 오른쪽 위 드롭다운. 목록은 `/apps-menu.js` 의 `APPS` 한 곳. **스토어에 새 앱을 내면** 여기에 한 줄 더하고, 새 설명서 `</body>` 위에 `<script src="/apps-menu.js" data-app="이름" defer></script>` 를 넣어요. 스토어에 나온 앱만 넣고, 이용약관 · 개인정보 쪽에는 넣지 않아요. 앱 안 창(iframe)에서는 저절로 숨어요.
- **웹 첫 화면의 앱 받기 · 사용 설명서 단추 (2026-12-20)**: `/app-get.js` 하나가 그려요 (`APPS` 에 앱 id · 설명서 주소 · 색). 로그인 칸 옆 '휴대폰은 앱으로' 칸은 `data-side="칸 선택자"`, 단추 두 개 줄은 `data-row="이 뒤에 넣을 선택자"`(+ `data-qr="1"`). 스토어에 새 앱을 내면 `APPS` 에 한 줄 더하고 웹 첫 화면 `</body>` 위에 붙여요. 앱 안(`?app` · Capacitor)에서는 저절로 숨어요.
- 아이아이노트 새 소식(새 가족 · 의견)은 함수 `iinotePulse`(`firebase/iinote-pulse`, iinote 프로젝트, 묶음 `pulse`)가 moontr.site 관리자 로그인을 확인하고 허브 알림 줄 · AI 연구소 📌 판에 숫자로 알려 줍니다. 이름 · 메일 · 일기 내용은 보내지 않습니다.
- **새 웹앱에는 방문 수 세기 한 줄을 꼭 넣습니다**: `</body>` 바로 위에 `<script type="module" src="/visit.js?app=폴더이름"></script>` (다른 주소면 `https://moontr.site/visit.js?app=...`). 왼쪽 아래에 오늘·누적 방문 수가 작게 보이고, 허브 [홈]에 모입니다. 관리자 화면이 없는 앱은 `admin/index.html`의 `SITE_NAMES`에 이름을 추가합니다.
- **새 웹앱에는 맨 아래에 그 웹앱만의 이용약관·개인정보 처리방침을 넣습니다**: 다른 웹앱의 이름·주소는 적지 않습니다(대문에 공개하지 않은 앱이 드러나면 안 됨). `policy/index.html`은 **대문 전용**이라 다른 앱을 추가하지 않습니다. 출석체크(`check04`)의 `<footer class="policy-foot"><details>…` 모양을 따라 앱 안에 펼쳐지게 넣고, 화면 전체가 iframe이면 `visit.js`에 `&policy=gas`(구글 시트 웹앱 안내 작은 창)를 붙입니다.
- **새 웹앱에는 위쪽 새로고침 단추도 넣습니다**: `</body>` 바로 위에 `<script src="/refresh.js" defer></script>` (색은 `data-bg` · `data-fg`, 왼쪽은 `data-side="left"`). 관리자 허브 안에서는 저절로 숨어요. 아래 관리자 단추(`.admin-fab`)와 이용약관 · 개인정보처리방침도 꼭 있는지 확인합니다.
- **💬 문의 채팅 (2026-11-07)**: 스냅주 · 큰법당 · 캠핑장 · 소호랩은 `https://moontr.site/help.js?`(`data-app` = snapzoo · templestay · campingjang · soholab)로 문의 창을 열어요(앱 메뉴에서 `moontrHelp.open()`). AI(Workers AI)가 먼저 답하고, 관리자는 `/help/` 문의함(허브 메타버스 묶음)에서 답해요. 서버는 `help/server`(Cloudflare `moontr-help`, 배포 `npx wrangler@4 deploy`). 새 앱을 붙이면 worker.js 의 `APPS` · `ORIGINS` 에 추가해요.
  - 2026-11-25 더함: 먼저 플래너 `first`(⚙︎ 설정 맨 위 '💬 문의하기', 웹 · 아이폰 앱 같은 화면) · 마음한편 `maum`(아이폰 앱 안 화면이 `/send` · `/list` 를 직접 불러요, help.js 안 씀). `APPS` 의 `note` = 그 앱 AI 가 꼭 지킬 것(마음한편: 진단 · 치료 말 안 함, 힘들면 109 · 1388). '죽고 싶다' 같은 위험한 말은 모든 앱에서 AI 에 보내지 않고 109 · 1388 · 112 안내로 답해요(`RISK`).
  - 교무실 타이쿤(`[💬 관리자에게 묻기]` · `desk_chats` · `?admin` 문의 칸) · 아이아이노트(`AI 챗봇 상담` · `supportSend` · admin.html 문의함 · 푸시)는 자기 문의 채팅이 따로 있어서 help.js 를 붙이지 않았어요. 합치려면 예전 것을 빼는 일이라 문쌤께 먼저 여쭤요.
- 학생용 입구에도 보여야 하면 대문 `index.html`의 `APPS` 목록에도 추가합니다.

## 교무실 타이쿤은 `/tycoon` 하나입니다 (2026-10-26 desk 와 합침)
- 예전에는 `tycoon`(문쌤 시간표가 박힌 시안판)과 `desk`(전국 선생님용 완성본) 두 파일이었는데, **desk 완성본을 그대로 `tycoon/index.html` 로 옮기고 주소만 `/tycoon` 으로 바꿨습니다.** 이제 고칠 곳은 `tycoon/index.html` 하나뿐입니다.
- `desk/index.html` 은 예전 주소로 들어온 사람을 `/tycoon/`(뒤쪽 `?admin` · `#admin` 포함)으로 넘겨 주는 짧은 페이지만 남겨 둡니다. 지우지 마세요 (예전 링크 · 홈 화면 아이콘).
- 이름은 예전 그대로 둡니다: Firestore `desk_users` · `desk_chats` 등, 브라우저 저장 `desk-struct` · `desk-pal` 등, 방문 수 `visit.js?app=desk`, 3D 그림판 `window.__desk3d` · `window.__desk3o`. 바꾸면 선생님들의 데스크탑 · 설정 · 방문 수가 끊겨요.
- 문쌤도 로그인해서 자기 시간표를 넣어 씁니다 (코드에 시간표를 박지 않아요). 시안은 `makeStructs()` 안에서 만들어져 설정이 바뀔 때마다 다시 만들어지고, 담임 반 `HR` · 닉네임 `ME` · 영문 `TAG` · 층 배치 `NCLS` · `FLOORS` · `ORDER()` · 시각 `dayEdge()` · `BELL` · `TT` · 할 일 `todoLines()` 를 씁니다.
- 시안은 두 묶음 18개예요 (2026-10-27): TOP 앞 9개 = 🎮 레트로 게임(NEON · COZY 색), 뒤 9개(원래 번호 31~40, 38 스프레드시트는 2026-12-25 에 빼고 40 대시보드를 넣음 · 그림은 `tycoon/meta/dakku/`) = 🖥 무난한 PC(isPC(), 그림마다 자기 색). 새 시안은 늘 TOP 맨 뒤에 붙이고, 순서를 바꾸면 OLD_TOPS 에 예전 순서를 남기고 sv 를 올려요(저장된 고른 화면 · 순서 · 고정이 따라오게).
- 5번 자리는 2026-10-29 부터 **23 도트 교무실**(`pxOffice`)이에요 (예전 21 미드나잇 3D 학교 자리, 코드는 남겨 둠). 책상 8자리 = 나 + 기본 선생님 7명(박쌤 · 이쌤 …). 친구 · 채팅 · 친한 선생님 기능은 2026-11-15에 모두 뺐어요 (앱 심사 · 쓰는 분 없음), 다시 넣지 않아요. 도트 글씨는 갈무리(Galmuri9 · 11) 폰트예요.
- 그림 배율 SC 는 화면 크기 × 기기 화소로 정해요(2~6). 그림 코드에서 2배를 가정하지 말고 SC 를 쓰세요.
- 📝 메모는 모든 시안에서 게임 화면 오른쪽 아래 스티커(`#pins`, 📌 고정 최대 3개)로 띄우고, 메모 쪽지 모양은 시안 번호(`:root[data-s]`)를 따라 바뀝니다. 그림 안에는 메모를 그리지 않아요(`memoTop()` 은 null). 다만 40 대시보드는 대시보드만 보이는 화면이라(2026-12-25 문쌤) 스티커 대신 그림 안 '메모' 칸에 적고, 웹의 위 메뉴 · 오른쪽 칸은 오른쪽 위 [메뉴] 단추(`#dkMenu`)로 열어요.
- 다른 에이전트(세션)가 동시에 고칠 수 있으니, 고치기 전에 `git pull`, 고친 커밋 번호를 알려 줍니다.

### 📱 교무실 타이쿤 안드로이드 앱 (2026-10-26~, 패키지 `site.moontr.tycoon`)
- 앱은 껍데기(Capacitor, 이 저장소 밖 `Downloads/tycoon-app` 폴더)이고, 켤 때마다 **`https://moontr.site/tycoon/?app=1` 을 그대로 불러와요.** 그래서 `tycoon/index.html` 을 고쳐 푸시하면 앱에도 바로(깃허브 페이지 기준 길어야 10분) 반영돼요.
- 앱 모드는 `APP`(앱 안이거나 주소 끝 `?app`) · `NATIVE`(진짜 안드로이드 앱) 로 판단해요. **웹 화면은 앱 모드와 상관없이 예전 그대로**여야 해요 (세로 그림 · 단추 3개 · 단계별 첫 설정 · 로딩 화면은 앱에서만).
- 지우거나 이름을 바꾸면 앱이 깨지는 것:
  - 단추 3개 `#appHud`(☰ `#hudMenu` · ☑👥 `#hudFr` · ◀ ▶ `#hudPick`), ☰ 한 창 `#shApp` · 할 일 창 `#shTodo` · 로그인 뒤 고르기 `#shStart`, 맨 위 로딩 화면 스크립트(`window.bootDone`)
  - 앱 로그인: `appCreds` · `appSignIn` (휴대폰 로그인 창 `Capacitor.Plugins.FirebaseAuthentication` → `signInWithCredential`). 앱 안에서는 팝업 로그인이 안 돼요
  - ⚠️ 아이폰 카카오(oidc.kakao)는 열쇠 넘기기로 안 돼요 (2026-11-16 확인: moon-d528d 는 access token 을 받지 않고, id token 은 휴대폰 안 로그인에 한 번 쓰이면 끝). 먼저 플래너는 로그인 다리 `auth/server`(Cloudflare `moontr-auth`, 비밀값 `FB_SA` = 서비스 계정 키) → `signInWithCustomToken` 으로 바꿨어요 (`kakaoApp()`). 타이쿤도 같은 방식으로 바꿔야 해요
  - 홈 화면 위젯 연결: `Capacitor.Plugins.Tycoon` 의 `setData` · `setShots` · `getLaunch` (`widgetData()` 가 넘기는 글 모양 { days, todos, events, inT, outT } 를 바꾸면 위젯 Java 코드도 같이 바꿔야 해요)
  - 방문 수: 웹 = `visit.js?app=desk`, 앱 = `visit.js?app=deskapp` (관리자 화면 '📊 접속 현황 · 웹과 앱 따로')
- 세로 그림(270×480)은 시안마다 `xxx(true)` 로 만들어 `makeStructs()` 끝의 `PORTS` 에 붙어 있어요. 가로 그림을 고치면 세로 그림도 `?port` 로 열어 같이 확인해 주세요. 🖥 무난한 PC 시안은 웹에서도 휴대폰을 세우면(700px 이하 세로) 세로 그림으로 보여요 (문쌤 요청, 레트로 게임 시안은 예전처럼 앱에서만).
- 위젯 모양 · 앱 아이콘 · 권한 · 플러그인을 바꿀 때만 새 AAB 가 필요해요 (`tycoon-app` 에서 `npm run aab`).
- 2026-11-22: 예전 `tycoon-app`(집 PC)을 잃어 이 노트북에서 다시 만들었어요 (업로드 키 새로 · 플레이 콘솔 업로드 키 재설정 요청, 1.1 = versionCode 10). 위젯은 9가지(오늘 시간표 · 지금 · 다음 · 오늘 할 일 · 다가오는 일정 · 학사 달력 · 점심 · 공강 · 타이쿤 미리보기 · D-day · 📌 고정 메모), 원형 시계 · 위클리 플래너 · 시간표 + 할 일 · 이번 주 일정 · 시안 슬라이드쇼는 뺐어요. 고정 메모 위젯은 `widgetData().memos` 를 읽어요.

### 📊 통합사회 데이터 실험실 `/datalab` (2026-11-16, crime · market 을 합침)
- 학생 화면 `datalab/index.html`, 선생님 화면 `datalab/admin/index.html`(따로 둔 페이지, 관리자 구글 로그인), 주제 20개 내용 `datalab/topics.js`(두 화면이 함께 씀).
- 수업 흐름은 아이에답 '데이터 분석' 유형 8단계(문제 이해 → 수집 방법 · 도구 → 정제 → 분석 · 시각화 → AI 모델 적용 · 평가 → 해석 · 해결안 → 실행 → 공유 · 성찰)를 그대로 따라요. 단계 이름 · 시간은 `DL.STEPS`, 완료 기준은 `DL.stepDone` 한 곳에서만 고쳐요.
- 학생 로그인 = 학번 5자리 + 비밀번호 4자리 → `datalab_members/{sha256("datalab|학번|비밀번호")}` (소나기 프로젝트 `sonagi-1cc00`, 규칙은 `firestore-sonagi.rules`).
- AI 서버 `datalab/server`(Cloudflare `moontr-datalab-ai`, Anthropic Claude, 비밀값 `ANTHROPIC_API_KEY`). 서버가 없으면 학생 화면은 '기본 점검'으로 대신해요.
- 디자인은 '연수 과정형'(흰 바탕 · 각진 단추 · 실제 사진). 그라데이션 · 이모지 · 둥근 알약 단추를 쓰지 않아요 (문쌤: "AI스러운 디자인 싫음").
- 예전 `/crime` 은 새 주소로 넘기는 짧은 페이지만 남아 있어요. `/crime/old.html` 과 `/market` 은 2026-11-25 지웠어요 (관리자 허브에서도 뺌, 소나기 저장소의 예전 기록은 그대로).

### 🧩 알고리즘 실험실 `/algolab` (2026-11-16, 윤리 × 알고리즘)
- 코딩 없이 기준 · 규칙 카드를 조립해 판단 알고리즘을 만들고(코드는 저절로 보여 줌), 가치 검토 · 공정성 시험까지 하는 7단계 수업. 문쌤이 코딩을 몰라도 운영할 수 있게 문법 오류가 생기지 않는 방식이에요.
- 주제 내용 · 사상가는 `datalab/topics.js`, 주제마다 알고리즘 설정(데이터 · 기준 · 카드 · 테스트 · 코드 글)은 `algolab/algos.js` 의 `A` 에 하나씩. 설정이 있는 주제만 열려요 (2026-11-16 20개 모두 열림). 나눠 주기(배분) 모양 주제는 `allocTopic()` 으로 짧게 써요. 테스트는 앞의 `need` 개가 꼭 통과할 기술 테스트(0으로 나누기 · 빈 기록 · 합 맞추기 등), 뒤는 정답 없는 가치 질문(q)이에요.
- 학생 계정은 데이터 실험실과 같아요: `datalab_members/{해시}.rec["a_주제"]` 에 점 경로로만 저장(규칙 새로 게시 필요 없음). 선생님 화면은 `datalab/admin` 의 '알고리즘 실험실' 탭, 세특 초안에도 들어가요.

### 🎓 도덕·윤리 1정 연수 `/2027ai` (2026-11-22 발표식 웹앱으로 다시 만듦)
- 교안 = 웹앱. 16:9 슬라이드를 [이전] [다음](←/→ 키)으로 넘기며 강의하고, 연수생은 같은 화면에 입력해요. 내용은 `SLIDES` 한 곳에서 고쳐요.
- 줄기는 /vibe(세 갈래 길) · /sonagi(5분 실습 · 고칠 때 쓰는 틀) · /stuvibe(개념) · /vibelab(깃허브 · 기록 남기기 · 세 번 점검). 시간: 소개 · 사례 30 → 깃허브 실습 60 → 기록 저장과 점검 60 → 개인정보 30. PRD는 쓰지 않아요 (문쌤).
- 로그인 = 닉네임 + 모둠 번호 + 모둠 안 번호. 사회자 · 시간지기 · 도움지기 · 발표자는 단원마다 돌아가요 (단원 번호 = 사회자 번호).
- 저장: 이 기기 `ai2027-slides-v1` + 연수용 Firebase(sonagi-1cc00) `ai2027_live/{무작위 32자}` (닉네임 · 모둠 · 지금 쪽 · 내 주소 · 커밋 동의 · 사회자 기록 · 판정 · 한 문장만). 마지막 쪽 [완료하고 로그아웃] = 이 기기 + 서버 기록 모두 지움.
- 강사 화면 `#admin`: 진행 표 · 모둠 기록 · 동의한 분의 깃허브 커밋 모아 보기(Pages 주소 → 저장소를 저절로 찾음) · AI 요약 프롬프트 복사 · 오늘 기록 모두 지우기.
- 예전 단원 · 활동 화면은 `2027ai/old.html` (ai2027_members · ai2027_board).

### 🔭 미리봄 `/miribom` 내용 파일 (2026-12-25)
- **전시 · 축제 소식은 예약 작업이 매주 월 · 목 새벽 5시에 새로 찾아 바로 올려요** (`miribom/tools/소식-업데이트.md` 를 읽고 일해요). 문쌤이 여쭤보지 않고 올려도 된다고 한 파일은 `miribom/data/news.js` · `newsart.js` 둘뿐이에요. 손으로 고칠 때는 먼저 `git pull`, 고친 뒤 `node miribom/tools/check_news.mjs --web` 이 '모두 괜찮아요'여야 해요.
- **그림은 하나도 겹치지 않게** (문쌤): 장소 `b_장소`(art.js, 실제 건물 사진을 보고 단순하게) · 소식 `e_번호`(newsart.js) · 카드 `icons.js`(같은 학년 안에서 큰 그림이 겹치지 않게).
- **'집에서 만들기' 활동은 넣지 않아요** (문쌤이 가장 싫어해요). 대신 '먼저 찾아보기' = 유튜브 검색어 + 공식 누리집 (`look.js`).

### 📖 다독다독 `/dadok` (초중고 읽기, 2026-12-26)
- `dadok/index.html` · `data.js` · `guide/index.html` 은 **만들어진 파일**이에요. 직접 고치지 말고 맥의 문서 폴더 `다독다독_원본` 에서 고친 뒤 `build.py` → `mkguide.py` → `web.py` 로 다시 만들어 옮겨요 (원본의 `읽어보기.md`).
- 관리자 `/dadok/admin`: 모든 글을 학년 · 주제로 골라 A4 로 보고 PDF · 인쇄. 글은 홈 디자인 세 가지(조간신문 · 독서기록장 · 스티커북)가 같은 자료를 써요.
- 로그인은 이름 붙은 앱 `dadok`. 기록 `dadok_users`(본인만) · 숫자 `dadok_stat`. 처음 쓸 때 `firestore.rules` 를 콘솔에 게시해야 저장돼요.

## 🧪 AI 연구소에 자료 넣기 — 입력은 에이전트, 출력은 연구소 (2026-12-04)
- 문쌤은 연구소 웹(`moontr.site/ailab`)에 자료를 직접 넣지 않아요. 채팅에 공문 PDF · 한글 · 캡쳐 · 패들렛 주소 · 문서대장 캡쳐 · 콘솔 결제 화면을 주며 "연구소에 넣어줘" 하면 **에이전트가 읽고 넣어요.** 연구소 화면은 보기만 해요.
- 도구: `ailab/tools/lab.mjs` (처음 한 번 `cd ailab/tools && npm install`). 관리자 키는 저장소 밖(내려받기 폴더 `moon-d528d-firebase-adminsdk-*.json`, 또는 환경 변수 `AILAB_KEY`)에서 저절로 찾아요. **키를 저장소에 올리거나 내용을 출력하지 않아요.**
- 순서
  1. `node ailab/tools/lab.mjs rooms` → 방 열쇠 · 방마다 칸 이름 · 연수 열쇠(training) 보기
  2. 파일을 직접 읽어요 (PDF · 사진은 보고, 한글은 열어서). 공문 본문과 첨부는 한 자료예요
  3. `node ailab/tools/lab.mjs find 낱말` → 이미 들어 있으면 넣지 않거나 `set` 으로 고쳐요
  4. 카드 JSON 을 스크래치 폴더에 써요 (저장소 안에 만들지 않아요). 한 파일에 카드 한 장 또는 여러 장(배열)
     ```json
     { "room": "train", "kind": "연수 안내", "title": "2026 ○○ 직무연수", "date": "2026-12-20", "end_date": "", "time": "14:00~16:30",
       "place": "○○", "url": "", "summary": "한 줄 요약", "keywords": ["AI", "윤리"], "training": "aiedap",
       "fields": [{ "label": "연수명", "value": "…" }, { "label": "이수 시간", "value": "15시간" }], "periods": [{ "label": "1교시", "content": "…" }] }
     ```
     - `fields` 의 label 은 그 방의 칸 이름 그대로 (`rooms` 에 나와요). 없는 칸은 도구가 빼요
     - `training` = 연수 자료함에서 묶일 연수 열쇠. 새 연수면 `ailab/trainings.js` 의 `TRAININGS` 맨 위에 한 줄 더하고 커밋해요
     - 패들렛 주소는 `url` 에 넣으면 연수 자료함의 '패들렛'에 모여요 (방은 보통 `master` 나 `links`)
  5. `node ailab/tools/lab.mjs put 카드.json 원본1.pdf 원본2.hwp` → 카드가 방에 들어가고 원본은 원본 보관실에 (연수 자료함 '첨부 파일')
  6. 문쌤께 "어느 방에 무엇을 넣었는지"와 https://moontr.site/ailab/ 을 알려 드려요
- **📝 할 일 옮기기 (2026-12-09)**: 문쌤은 할 일을 제미나이(안티그래비티) 채팅에 많이 적어요. 문쌤이 할 일을 말하거나 '오늘의 브리핑'을 만들면 **채팅에 정리해 보여 주고, 같은 할 일을 연구소에도 넣어요** (연구소 사장실 책상 '아직 안 한 일' + 맥 교동이레일 '오늘 할 일'에 함께 떠요).
  - 넣기: 묶음마다 한 번씩 `node ailab/tools/lab.mjs todo add "수행평가 채점 후 입력하기" "백지 제출자 처리" --group "평가 · 업무"`. 같은 일은 두 번 들어가지 않으니 브리핑을 다시 만들어도 괜찮아요
  - 문쌤이 "○○ 했어" 하면 `todo done "○○"`, 남은 일을 물으면 `todo`(목록)를 보고 답해요. 브리핑을 만들 때도 먼저 `todo` 로 남은 일을 봐요
  - 조회 · 2교시 같은 수업 시간표는 넣지 않아요 (교무실 타이쿤에서 저절로 나와요). 학생 이름 · 상담 내용도 넣지 않고 '추천서 쓰기'처럼 할 일만 적어요
  - 다른 폴더에서 일할 때: `node /Users/moon/Documents/moontr/ailab/tools/lab.mjs todo …`. 문쌤 맥에서 `node` 를 못 찾으면 `/Users/moon/.local/node-v26.13.1-darwin-arm64/bin/node` 로 실행해요
- 그 밖에: 문서대장 캡쳐 → 줄을 옮겨 `registry 문서대장.json` (`{ "search": { "title", "sender", "from", "to", "total", "page" }, "rows": [{ "no", "title", "dept", "date", "kind" }] }`, 사람 이름은 옮기지 않아요) · '○○ 공문 별표해 줘'(★ 내 공문, 문쌤이 참여 · 신청 · 관련된 공문) → `star 문서번호…`(같은 번호가 여러 해면 새 공문, 예전 해는 `star 2025-9162`) · 빼기 `unstar 문서번호…` · 목록 `star` (문쌤이 말한 것만 달아요, 저장은 `ailab_meta/gongstar.stars`) · 문쌤 업무 공문 목록(담당으로 받은 것 · 기안한 것 · 교데통 제출) → `registry` 의 `search` 에 `"tag": "etc", "work": "접수"`(또는 `"기안"` · `"교데통"`) → 공문 레이더 '내 업무' 탭에 업무별로 모여요(묶음 낱말 `ailab/works.js`, 결재만 한 공문은 넣지 않아요) · 콘솔 결제 화면 → `credit --left 프로모션남은값 --paid 구매크레딧 --exp 만료일` · 나이스 연수 이수 목록 캡쳐 → `put` 으로 방 `train` · `kind` "나이스 등록" 카드(연수 하나에 한 장, `이수 시간` 은 "15시간 0분" 모양)를 넣고 `ledger "연수 이름" done` · 연수 결과 → `ledger "연수 이름 일부" apply|pass|fail|done|absent|skip` · 잘못 넣은 카드 → `del 카드번호` · 고치기 → `set 카드번호 '{"room":"train"}'`
- **📥 레일 채팅으로 넣기 (2026-12-12)**: 키가 없는 맥(맥미니)에서는 교동이레일 1번 채팅 칸에 문자 · 안내 글을 붙여 넣고 "연구소에 넣어줘" 하면 서버 `railChat` 이 그 글을 `processCapture`(붙여 넣은 글 `cap.text`)로 읽어 카드로 넣어요 (확인 마친 카드, 원본은 `ailab_captures` 에 글로).
- 지킬 것: 대상자 명단 같은 **다른 사람 이름 목록은 카드에 옮기지 않고**, 명단만 있는 첨부 파일은 올리지 않아요. '외부 전파 금지' 보안 공문은 해야 할 일 · 기한만. 확실하지 않은 값은 비워 두고 문쌤께 여쭤요. 학생 개인정보는 넣지 않아요.

## Firebase
- 프로젝트: `moon-d528d` (moontr.site와 jinseon50th.com이 함께 씁니다).
- 보안 규칙은 이 저장소의 `firestore.rules` 하나에 모두 들어 있습니다. 새 컬렉션을 쓰면 여기에 규칙을 추가하고, 관리자만 써야 하는 곳은 `isTeacher()`를 씁니다.
- `firestore.rules`는 저장소에 올리는 것만으로는 적용되지 않습니다. Firebase 콘솔에 붙여 넣어 게시해야 한다고 사용자에게 알려 줍니다.

## 다른 저장소
- `jinseon50th.com` (진선 50주년, 해외연수 `/gt`) → 저장소 `vaca-at/jinseon50th`. 해외연수 앱은 moontr가 아니라 거기서 고칩니다.

## 마무리
- 코드 안 주석과 화면 문구는 한국어, 선생님이 메모장으로도 고칠 수 있게 쉬운 말로 씁니다.
- 고친 뒤 커밋·푸시하고, 실제 사이트에서 확인할 주소를 알려 줍니다.
