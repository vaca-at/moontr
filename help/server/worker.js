// 💬 문의 채팅 서버 (2026-11-07): 스냅주 · 큰법당 템플스테이 · 캠핑장 · 소호랩
//  (2026-12-11) 1일1국(guk) · 여행한편(trip) · 똑똑한판(dice) 아이폰 앱 더함. 교무실 타이쿤 · 아이아이노트는 자기 문의함 그대로, /help/ 화면이 함께 모아 보여 줘요
//  (2026-11-25) 먼저 플래너(first, ⚙︎ 설정 › 💬 문의하기) · 마음한편(maum, 아이폰 앱이 /send · /list 를 직접 불러요) 더함
//  - 사용자: 기기마다 정한 번호(uid)로 대화가 이어져요. 로그인은 필요 없어요. 글을 남기면 AI 가 먼저 답해요(답에는 'AI 답변' 표시)
//  - 관리자: moontr.site/help/ 에서 관리자 구글 계정으로 들어와 모든 앱의 대화를 보고 답해요 (Firebase 로그인 토큰을 확인)
//  - 이름 · 전화번호 같은 개인 정보는 받지 않아요. 글과 앱 이름, 닉네임(있으면)만 남아요
import { DurableObject } from 'cloudflare:workers';

const APPS = {
  snapzoo: { name: '스냅주', url: 'https://snapzoo.site/', guide: 'https://snapzoo.site/',
    about: '3D 섬을 걸어 다니며 동물 사진을 찍어 도감을 채우는 게임. 마을 · 강 · 바다 · 초원 · 사막 · 밀림 · 산꼭대기(케이블카) · 갈라파고스 섬(배)으로 이동. 큰 단추로 사진 찍기, 사진 점수만큼 코인, 코인으로 상점에서 옷 · 모자 · 액세서리 · 머리색 · 사진기 · 가구 · 벽지를 사요. 우리 집(마을 동쪽) 꾸미기 · 액자, 동작(모닥불 곁: 앉기 · 마시멜로 · 불꽃놀이 · 연날리기 / 동물 곁: 쓰다듬기 · 먹이 · 셀카), 메뉴의 도감 · 앨범 · 스크린샷 · 설정(기록 내보내기 · 불러오기). 기록은 이 기기 브라우저에만 저장돼요.' },
  templestay: { name: '큰법당 템플스테이', url: 'https://templestay.site/', guide: 'https://templestay.site/guide.html',
    about: '회원가입 없이 들어가는 3D 절. 마당 · 법당 · 공양간 · 내 방, 합장 · 반배 · 큰절 · 염주 · 108배, 소원 올리기와 연등, 캐릭터 꾸미기, 메뉴(☰)의 사용 설명서 · 개인 설정 · 신고하기.' },
  campingjang: { name: '캠핑장', url: 'https://campingjang.site/', guide: '',
    about: '3D 캠핑장. 디자인 세 가지(텐트 · 산속 / 캠핑카 · 바닷가 / 카바나 · 별밤), 장소 네 곳(캠프 마당 · 내 자리 · 물가 · 취사장), 장소마다 동작 다섯 가지, 표정으로 소통, 불꽃놀이, 낚시 · 곤충 잡기 · 요리 도감(이 기기에 저장), 메뉴의 조용한 서버로 · 사용 안내 · 신고하기.' },
  soholab: { name: '소호랩', url: 'https://soho-lab.site/', guide: '',
    about: '1인 개발자 3D 사무실. 집중 시간 기록, 상점, 내 웹 자랑, 사진 찍기, 내 기록 보기, 개인 및 환경 설정, 소호랩 사용법, 신고하기, 펫과 놀기, 주간 리포트 카드.' },
  // (2026-11-25) 먼저 플래너: 웹(moontr.site/first) · 아이폰 앱이 같은 화면. 문의 창은 ⚙︎ 설정 › 💬 문의하기
  first: { name: '먼저 플래너', url: 'https://moontr.site/first/', guide: '',
    about: '약한 과목을 먼저, 작게 계획하고 실천하는 학생 공부 플래너 (무료, 웹과 아이폰 앱). 아래 탭 = 오늘 · 달력 · 사진 · 성적 · 메모. 오늘 할 일: 약한 과목이 맨 앞, 평일에는 맨 위 학교 칸(준비물 · 수행평가 준비), 과목을 누르면 세부 계획(쪽수 · 문제 수), 한 줄씩 체크, 못 한 건 내일로 넘기기, ⠿ 를 꾹 눌러 순서 바꾸기, 반복 할 일 · 이번 주 목표. 순공 타이머: 시작 · 일시정지 · 끝내기, 끄는 걸 잊으면 3시간 뒤에 물어봄, ✏️ 고치기로 그날 순공 고치기, 🎧 빗소리 · 백색소음 · 파도 소리, 아이폰은 잠금 화면 · 다이내믹 아일랜드에도 보임. 달력: 월 · 주 보기, 순공을 오래 한 날일수록 진한 색, ＋ 일정 · 수행평가 · 시험(수행평가는 하루 전 알림), 저녁 8시부터 하루 마무리 일기(기분 · 일기 · 나에게 응원 · 더 고칠 점 → 내일 할 일로), 몰아보기. 사진: 공지 · 가정통신문 사진에서 할 일 · 시험 날짜 찾기(글자는 기기 안에서 읽고 사진은 이 기기에만). 성적: 넣으면 가장 약한 과목을 저절로 고름. 잔소리 쌤 말투: F쌤(다정하게) · T쌤(숫자로 사실대로), 정해진 규칙으로 나오는 응원이고 AI 가 아님. 친구들(캐릭터): 톡 누르면 응원하거나 비킴, 끌어서 옮기기, 크기 고르기. ☰ 꾸미기 = 친구들 · 배경 · 포인트 색 · 글꼴 · 사진으로 내 캐릭터 만들기(10개까지) · 아이폰 앱 아이콘. ⚙︎ 설정 = 사용 설명서 · 과목(매일 넣기 스위치) · 약한 과목 · 시험 D-day · 하루가 바뀌는 시각 · 달력 색칠 기준 · 쌤 말투 · 알림 · 백업 파일 내보내기 · 가져오기 · 계정(구글 · 카카오 · Apple 연결, 로그아웃, 탈퇴) · 모든 기록 지우기. 기록은 내 계정(구글 Firebase)에 저장돼 휴대폰을 바꾸거나 컴퓨터에서도 이어져요.',
    note: '쓰는 사람은 대부분 중 · 고등학생이야. 진로 · 성적 · 공부 고민 상담은 하지 말고 앱 쓰는 법만 도와줘.' },
  // (2026-11-25) 마음한편: 아이폰 앱(SwiftUI)이 이 서버의 /send · /list 를 직접 불러요 (help.js 는 안 써요)
  maum: { name: '마음한편', url: 'https://moontr.site/maum/', guide: '',
    about: '현직 교사가 만든 아이폰 마음 기록 앱 (만 14세 이상). 마음 날씨 기록(오늘 마음 날씨 · 까닭 · 좋은 점이나 위로 한 줄), 마음근력(3D 캐릭터를 따라 몸으로 하는 활동과 한 줄 기록), 20가지가 넘는 나를 돌아보는 테스트(나 · 가족 · 학생, 사람은 실명 대신 별명으로), 두 사람의 닮은 점 · 다른 점 보기, AI 마음 티쳐(마음 번역 · 물어보기 · 이야기, 하루에 쓸 수 있는 횟수가 있고 처음 보낼 때 한 번 더 물어봄), 숨은 마음 도감, 건강 앱 연결(걸음 수 · 심박수 · 생리 주기를 읽기만 하고 이 iPhone 안에서만 보여 줌), 홈 화면 위젯, 힘들 때 도움 받을 곳 · 나의 안전 계획. 로그인은 Apple · 구글 · 카카오, 기록은 내 계정(구글 Firebase)에만 저장되고 운영자는 내용을 보지 않아요. 홈 오른쪽 위 ☰ 메뉴에 개인정보 처리방침 · 계정 지우기(서버 · 로그인 · 이 iPhone 기록을 모두 지움)가 있어요.',
    note: '마음한편은 진단 · 치료를 하지 않아. 마음 상태를 판단하거나 병 이름 · 진단 · 약 · 치료법을 말하지 말고, 마음 상담 대신 앱 쓰는 법만 도와줘. 힘들다 · 죽고 싶다 같은 말이 보이면 혼자 견디지 말라고 하고 자살 예방 상담 109 · 청소년 상담 1388 · 위급하면 112 · 119 를 알려 줘.' },
  // (2026-12-11) 1일1국 · 여행한편 · 똑똑한판: 아이폰 앱(SwiftUI)이 /send · /list 를 직접 불러요 (마음한편과 같은 방식)
  guk: { name: '1일1국', url: 'https://moontr.site/guk/', guide: '',
    about: '냉장고에 있는 재료로 오늘 끓일 국을 골라 주는 아이폰 앱. 아래 탭 = 홈 · 국 찾기 · 기록 · 장보기 · 국 도우미. 홈: 오늘 날씨에 맞는 국 추천, 이번 주 국 끓인 날, 냉장고 재료 칩(대략의 유통기한 표시), 국 도우미 띠(하루 한 번 AI 한마디, 따로 동의). 국 찾기: 내 냉장고 재료를 고르면 끓일 수 있는 국과 레시피, 제철 표시. 레시피에서 없는 재료를 장보기에 담기. 기록: 달력에 끓인 국 · 끓일 국 계획. 장보기: 체크리스트, 산 것 표시, 홈 화면 \'오늘 국 장보기\' 위젯. 국 도우미: AI 에게 국 · 요리 질문(하루 횟수 제한). 홈 꾸미기(디자인). 기록은 이 iPhone 에만 저장돼요.',
    note: '요리 · 앱 쓰는 법만 도와줘. 알레르기 · 질병 · 다이어트 같은 건강 판단은 하지 말고 전문가와 상의하라고 해.' },
  trip: { name: '여행한편', url: 'https://moontr.site/trip/', guide: '',
    about: '여행 계획과 기록을 한곳에 담는 아이폰 앱. 아래 탭 = 여행 · 넣기 · 홈 · 지도 · 일기. 홈: AI 도우미에게 맡기기(언제 다녀왔는지 고르면 사진첩에서 그 여행 사진을 찾아 일정을 넣어 줌, 사진은 작게 줄여 일정 만들 때만 보냄), 기록 · 계획 바꾸기, 대화창(하루 10번). 넣기: 사진 · 장소로 여행 넣기. 지도: 다녀온 곳. 일기: 사진 1~10장으로 하루 일기. ☰ 메뉴: 여행 넣기 · 내 홈 꾸미기 · 사진첩에서 여행 찾는 방법 · 사진 · 개인정보 안내 · 문의하기. 홈 화면 위젯(오늘 여행 할 일). 기록은 이 iPhone 에만 저장돼요.' },
  dice: { name: '똑똑한판', url: 'https://moontr.site/dice/', guide: '',
    about: '광고 없는 두뇌 놀이 모음 아이폰 앱. 놀이: 사과밭 10 · 병아리 떼 · 꽃밭 찾기 · 오목 · 몽글몽글 · 낱말 맞히기 · 징검다리 · 블록 정원 · 주사위 한 바퀴 · 윷놀이 · 짝 맞추기 · 마카롱 탑 · 빙고 · 물감 담기 · 색깔 블록 탈출 · 지켜줘 울타리 · 핀 뽑기 · 나사 풀기 · 수레 빼기 · 체스. 놀이마다 하는 법 안내, 기록 · 배지, Game Center 순위, 놀이 시간 알림, 캐릭터 · 아이콘 꾸미기, 소리 설정. 설정에서 놀이 기록 지우기(태어난 해 · 캐릭터 · 순서 · 소리 설정은 그대로). 기록은 이 iPhone 에만 저장돼요.',
    note: '쓰는 사람 중에 어린이가 많아. 아주 쉬운 말로 짧게 답해 줘.' },
  // (2026-12-16) Wifi Analyzer: 아이폰 앱(SwiftUI)이 /send · /list 를 직접 불러요
  // (2026-12-20) 수학한장: 웹 · 아이폰 앱 같은 화면, ☰ 메뉴 '💬 문의하기' (help.js)
  math: { name: '수학한장', url: 'https://moontr.site/math/', guide: 'https://moontr.site/math/guide/',
    about: '초등 1~6학년 하루 한 장 수학 앱 (웹 · 아이폰). 아래 메뉴 = 단원 고르기 · 한 장 뽑기 · 홈 · AI 채점 · 엄마아빠. 홈: 오늘 단원 10문제 화면으로 풀기, 단원 진도. 단원 고르기: 학년 단원을 성취기준 순서로 보고 고르기. 한 장 뽑기: 10 · 20 · 30문제 종이 학습지 인쇄(단원 이름 · 답지). AI 채점: 종이로 푼 학습지를 사진 찍으면 AI 가 아이 답을 읽어 채점(엄마아빠 로그인, 하루 15장, 사진은 남기지 않음), 흐린 글씨는 노란 칸으로 확인, 동글이 스티커판. 엄마아빠: 3초 꾹 눌러 들어감, 아이 추가, 성취기준 · 배우는 길 설명, 가족 코드(6자리, 30분)로 엄마 · 아빠 폰을 묶기, 아이 폰에 문자 링크로 연결. ☰ 메뉴: 동글이 표정 · 동전으로 모자 사기 · 소리 고르기 · 사용 설명서 · 문의하기. 화면을 아래로 당기면 새로고침.',
    note: '쓰는 사람은 초등학생과 부모님이야. 아주 쉬운 말로 짧게 답해 줘. 수학 문제 답을 대신 풀어 주지 말고 앱 쓰는 법만 도와줘. 아이 이름 · 학교 같은 개인 정보는 적지 말라고 해.' },
  wifi: { name: 'Wifi Analyzer', url: 'https://moontr.site/wifi/', guide: 'https://moontr.site/wifi/guide/',
    about: '시험 시간에 복도를 도는 감독 선생님을 위한 아이폰 앱. 아래 탭 = 순회 · 신호 · 기록 · 보고서, 오른쪽 위 메뉴 = 앱 설명서 · 학교 코드 · 시험 시간표 · 개발자에게 문의. 저장(학생이 들어오기 전 한 번): 저장 시작 › 방송 시작 › 설정 › Wi-Fi 목록을 열고 걸으면 화면에 보인 와이파이 이름을 읽어 외워요. 순회(시험 중): 똑같이 돌면 저장에 없던 이름만 알려 줘요(핫스팟 같은 이름은 진동). 목록이 길면 손으로 천천히 내려야 해요. 신호는 1~3칸으로만 보이고 정확한 거리는 알 수 없어요. 학교 코드: 숫자 11자리(학교 번호 7 + 비밀번호 4)로 같은 학교 선생님들이 저장한 신호 · 시험 시간표 · 순회 기록을 같이 봐요. 보고서: 하루치를 A4 두 장 PDF 로, 동의하면 AI 가 총평을 써요. 블루투스는 찾지 못해요. 작은 창이 안 뜨면 제어 센터 화면 녹화가 아니라 앱의 시작 단추로 시작했는지 확인.',
    note: '쓰는 사람은 교사야. 와이파이 이름만으로 누구의 기기인지 · 부정행위인지 알 수 없다고 말하고, 학생을 찾아내거나 의심하는 방법은 알려 주지 마. 학교 코드는 여기 적지 말라고 해.' },
  // (2026-12-20) DAKKU: 아이폰 · 아이패드 다이어리 꾸미기 앱(SwiftUI)이 /send · /list 를 직접 불러요. 문의 창은 설정 › 문의하기
  dakku: { name: 'DAKKU', url: 'https://moontr.site/dakku/guide/', guide: 'https://moontr.site/dakku/guide/',
    about: '아이폰 · 아이패드 다이어리 꾸미기 앱 (무료). 처음 화면 새 다이어리: 넣을 속지를 체크 · 꾹 눌러 끌어 순서 · 속지마다 매수를 정하고 시작하기(처음엔 몇 장만). 위쪽 = 쪽 목록(꾹 눌러 끌어 순서 바꾸기, 꾹 누르면 복제 · 지우기) · ‹ 쪽 › · ＋ 속지 넣기(지금 쪽 뒤에, 한 묶음 더 = 처음 정한 순서 그대로 한 번 더) · 설정. 아래 도구 = 스티커(하트 · 표정 · 숫자 · 영어 낱말 · 마스킹테이프 · 형광펜 · 말풍선 · 구분선 · 파스텔, 한 손가락 옮기기 · 두 손가락 크기 · 돌리기, 맨 앞 · 복제 · 지우기) · 글(30가지 글씨체, ★ 즐겨찾기는 글 위 칩으로 탭탭탭 바꾸기, 꾹 누르면 굵게 · 다시 꾹 얇게, 두 손가락으로 크기) · 펜(PencilKit 펜 · 형광펜 · 지우개, 애플 펜슬) · 종이(이 속지 종이 색, 10가지). 속지 종류: 날짜 · 계획 · 기록 · 빈 속지 · 여행(여행 기록, 세계 지도, 우리나라 지도, 17개 시 · 도 지도). 설정 = 계정(Apple · 구글 · 카카오 로그인, 로그아웃, 계정 지우기) · 종이(새 속지는 그때그때 다른 색으로) · 처음 정한 순서 · 문의하기 · 사용 설명서 · 처음부터 다시 만들기(이 기기 다이어리 모두 지움). 로그인 없이 다 쓰고, 기록은 이 기기에 저장, 로그인하면 내 계정(구글 Firebase)에도 저장돼 아이폰 · 아이패드에서 이어 써요.',
    note: '앱 쓰는 법만 도와줘. 운영자는 다이어리 내용을 볼 수 없으니 쓴 내용을 되살려 달라는 말에는 로그인한 같은 계정으로 들어가 보라고 해.' },
  // (2026-12-26) 미리봄 · 다독다독: 웹(미리봄은 아이폰 앱도 같은 화면) 메뉴 › 문의하기
  miribom: { name: '미리봄', url: 'https://moontr.site/miribom/', guide: 'https://moontr.site/miribom/guide/',
    about: '초등학생이 새 학년에서 배울 내용을 가족 체험으로 미리 만나는 무료 앱 (웹 · 아이폰). 아래 메뉴 = 체험 여행 · 과목 · 홈 · 체험 일기 · 엄마아빠. 체험 여행: 박물관 · 과학관 · 전시 · 축제 · 전통 시장 · 오일장 · 특별한 도서관을 지역 · 실내 실외로 골라 보고, 장소마다 관람 코스와 미션이 있어요. 과목: 학년 체험 카드를 배우는 순서대로. 체험 일기: 다녀온 곳과 한 줄 기록, 사진은 찍은 기기에만 남아요. 엄마아빠: 단추를 2초 꾹 눌러 들어가 아이 추가 · 한마디 남기기. 위쪽 설정: 우리 동네 · 미션 수 · 효과음 · 로그아웃 · 계정 지우기. 위쪽 메뉴: 바로 찾기 · 사용 설명서 · 문의하기. 애플 · 구글 · 카카오로 로그인하면 여러 기기에서 같은 기록을 봐요.',
    note: '쓰는 사람은 초등학생과 부모님이야. 아주 쉬운 말로 짧게 답해 줘. 전시 · 축제 · 시장의 날짜와 요금, 여는 시간은 네가 알 수 없으니 지어내지 말고 그 장소의 공식 홈페이지에서 확인하라고 해. 아이 이름 · 학교 같은 개인 정보는 적지 말라고 해.' },
  dadok: { name: '다독다독', url: 'https://moontr.site/dadok/', guide: 'https://moontr.site/dadok/guide/',
    about: '초등 3학년부터 고등학생까지 짧은 글을 읽고 낱말을 모으는 무료 읽기 웹앱. 메뉴에서 학년(초등 3~4 · 초등 5~6 · 중학생 · 고등학생)을 고르면 맞는 글이 홈에 먼저 나와요. 글을 읽으며 답이 되는 낱말 · 문장을 찾고, 모르는 낱말을 눌러 단어장에 담고, 궁금한 문장을 내 질문에 담고, 생각을 써요. 설정에서 홈 디자인(조간신문 · 독서기록장 · 스티커북)과 움직임 줄이기를 골라요. 로그인하지 않아도 모두 읽을 수 있고, 구글 · 카카오 · 애플로 로그인하면 여러 기기에서 기록이 이어져요. 내 계정에서 계정과 서버 기록을 지울 수 있어요.',
    note: '쓰는 사람은 초등학생부터 고등학생까지야. 쉬운 말로 짧게 답해 줘. 글 속 문제의 답이나 논술 답안은 대신 알려 주지 말고 앱 쓰는 법만 도와줘. 글에서 틀린 곳을 알려 주면 고맙다고 하고 관리자에게 전달됐다고 해. 이름 · 학교 같은 개인 정보는 적지 말라고 해.' },
  // (2026-12-27) 영어한장: 웹과 아이폰 앱이 같은 화면. 메뉴 › 문의하기
  eng: { name: '영어한장', url: 'https://moontr.site/eng/', guide: 'https://moontr.site/eng/guide/',
    about: '초등학생이 하루 한 장씩 하는 무료 영어 학습지 앱 (웹 · 아이폰). 학년 묶음 셋(1 · 2학년, 3 · 4학년, 5 · 6학년)마다 주제 10개, 갈래는 낱말 · 파닉스 · 움직임 말 · 문장 · 읽기 · 셈이고 1 · 2학년은 알파벳 따라 쓰기도 있어요. 아래 메뉴 = 학습지 · 낱말장(누르면 소리, 별표) · 홈 · 프린트(A4 학습지, 답지, PDF) · 내 기록(달력). 한 장을 마치면 사과가 하나 모여요. 위쪽 메뉴 = 주제 고르기 · 선생님과 인사하기 · 학년 바꾸기 · 쓰는 아이 바꾸기 · 사용 설명서 · 문의하기 · 새로고침. 설정 = 홈 디자인 두 가지(줄마다 넘기기 · 한 주제 한 장), 한글 뜻, 천천히 읽어 주기, 소리 저절로 나오기, 켤 때 선생님 인사, 선생님 다섯, 아이 추가, 가족 초대, 아이 태블릿 · 휴대폰 연결, 로그인, 회원 탈퇴. 영어 소리는 기기에 들어 있는 목소리로 읽어요. 소리가 안 나면 기기의 소리 크기와 무음 단추를 보라고 해요. 로그인하지 않아도 모두 할 수 있고, 구글 · 카카오 · 애플로 로그인하면 여러 기기에서 기록이 이어져요.',
    note: '쓰는 사람은 초등학생과 부모님이야. 아주 쉬운 말로 짧게 답해 줘. 앱 쓰는 법을 도와주고, 학습지에서 틀린 곳을 알려 주면 고맙다고 하고 관리자에게 전달됐다고 해. 이름 · 학교 같은 개인 정보는 적지 말라고 해.' },
};
// ⚠️ 위험한 말(죽고 싶다 등)이 보이면 AI 에 보내지 않고 정해진 안내로 답해요 (모든 앱 공통, 마음한편 앱과 같게 109 · 1388)
const RISK = /죽고\s*싶|죽을\s*래|죽어\s*버리|자살|자해|목숨을?\s*끊|살기\s*싫|사라지고\s*싶|없어지고\s*싶|손목을?\s*긋|뛰어\s*내리/;
const RISK_ANSWER = '많이 힘든 마음을 적어 주셨네요. 혼자 견디지 않아도 돼요. 지금 바로 이야기를 들어 줄 곳이 있어요: 자살 예방 상담 109 (24시간), 청소년 상담 1388, 위급하면 112 · 119 에 전화해 주세요. 이 글은 AI 에 보내지 않았고, 관리자도 읽고 답을 남길게요.';
const ORIGINS = ['https://moontr.site', 'https://snapzoo.site', 'https://www.snapzoo.site', 'https://templestay.site', 'https://www.templestay.site', 'https://campingjang.site', 'https://www.campingjang.site', 'https://soho-lab.site', 'https://www.soho-lab.site', 'https://vaca-at.github.io', 'http://localhost:8765', 'http://127.0.0.1:8765'];
const cors = (req) => { const o = req.headers.get('Origin') || ''; return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) || /^http:\/\/localhost:\d+$/.test(o) ? o : ORIGINS[0], Vary: 'Origin' }; };
const json = (req, d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
const clean = (s, n) => String(s || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
const okUid = (u) => /^[A-Za-z0-9_-]{12,40}$/.test(String(u || ''));

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors(req), 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' } });
    const desk = env.DESK.get(env.DESK.idFromName('desk'));
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    // (2026-12-20) DAKKU 스티커 인기: 앱이 쓴 스티커 이름만 모아 보내요(누가 · 어디에 붙였는지는 안 보냄). 인기 = 모두가 많이 쓴 순
    if (url.pathname === '/dakku/stickers' && req.method === 'POST') {
      if (!okUid(body.uid) || typeof body.use !== 'object' || !body.use) return json(req, { error: 'bad' }, 400);
      const use = {};
      for (const [k, v] of Object.entries(body.use).slice(0, 40)) if (/^st_[a-z0-9_]{3,48}$/.test(k)) use[k] = Math.max(1, Math.min(5, v | 0));
      return json(req, await desk.fetch('https://desk/stk-add', { method: 'POST', body: JSON.stringify({ uid: body.uid, use }) }).then((x) => x.json()));
    }
    if (url.pathname === '/dakku/stickers/top') return json(req, await desk.fetch('https://desk/stk-top').then((x) => x.json()));
    // 사용자: 글 보내기 → 저장 → AI 답 → 대화 돌려주기
    if (url.pathname === '/send' && req.method === 'POST') {
      const app = APPS[body.app] ? body.app : '', uid = body.uid, text = clean(body.text, 800);
      if (!app || !okUid(uid) || !text) return json(req, { error: 'bad' }, 400);
      const r = await desk.fetch('https://desk/add', { method: 'POST', body: JSON.stringify({ app, uid, from: 'user', text, name: clean(body.name, 20) }) }).then((x) => x.json());
      if (r.error) return json(req, r, 429);
      let ai = '';
      if (RISK.test(text)) ai = RISK_ANSWER;
      else try { ai = await aiAnswer(env, app, text, r.msgs); } catch (e) { console.log('AI 실패', String(e).slice(0, 300)); ai = ''; }
      if (!ai) ai = '글을 잘 받았어요. AI 가 지금 답하기 어려워서, 관리자가 확인하고 이 창에 답을 남길게요.';
      const r2 = await desk.fetch('https://desk/add', { method: 'POST', body: JSON.stringify({ app, uid, from: 'ai', text: ai }) }).then((x) => x.json());
      return json(req, { msgs: r2.msgs });
    }
    // 사용자: 내 대화 보기 (관리자 답을 읽은 걸로)
    if (url.pathname === '/list') {
      const app = url.searchParams.get('app'), uid = url.searchParams.get('uid');
      if (!APPS[app] || !okUid(uid)) return json(req, { error: 'bad' }, 400);
      return json(req, await desk.fetch(`https://desk/list?app=${app}&uid=${uid}&peek=${url.searchParams.get('peek') ? 1 : 0}`).then((x) => x.json()));
    }
    // 관리자
    if (url.pathname.startsWith('/admin/')) {
      const who = await verifyFirebase(String(req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
      const allowed = (env.ADMIN_EMAILS || ADMIN_EMAILS).split(',').map((s) => s.trim().toLowerCase());
      if (!who || !allowed.includes(who.email)) return json(req, { error: 'unauthorized' }, 401);
      if (url.pathname === '/admin/threads') return json(req, { apps: Object.fromEntries(Object.entries(APPS).map(([k, v]) => [k, v.name])), ...(await desk.fetch('https://desk/threads').then((x) => x.json())) });
      if (url.pathname === '/admin/thread') return json(req, await desk.fetch(`https://desk/list?app=${url.searchParams.get('app')}&uid=${url.searchParams.get('uid')}&op=1`).then((x) => x.json()));
      if (url.pathname === '/admin/reply' && req.method === 'POST') {
        const text = clean(body.text, 2000); if (!APPS[body.app] || !okUid(body.uid) || !text) return json(req, { error: 'bad' }, 400);
        return json(req, await desk.fetch('https://desk/add', { method: 'POST', body: JSON.stringify({ app: body.app, uid: body.uid, from: 'op', text }) }).then((x) => x.json()));
      }
      if (url.pathname === '/admin/delete' && req.method === 'POST') return json(req, await desk.fetch('https://desk/delete', { method: 'POST', body: JSON.stringify({ app: body.app, uid: body.uid }) }).then((x) => x.json()));
      // (2026-12-13) AI 답 초안: 관리자가 보낼 답을 AI 가 먼저 써 줘요 (보내기 전에 관리자가 고쳐요). 대화 글은 화면이 넘겨줘요 (읽음 표시는 바꾸지 않아요)
      if (url.pathname === '/admin/draft' && req.method === 'POST') {
        let msgs = Array.isArray(body.msgs) ? body.msgs.slice(-12).map((m) => ({ from: m.from, text: clean(m.text, 800) })) : [];
        return json(req, { text: await draftAnswer(env, body.app, clean(body.appName, 30), msgs) });
      }
      if (url.pathname === '/admin/done' && req.method === 'POST') return json(req, await desk.fetch('https://desk/done', { method: 'POST', body: JSON.stringify({ app: body.app, uid: body.uid }) }).then((x) => x.json()));
    }
    return json(req, { ok: true, service: 'moontr-help' });
  },
};

// ───────── 🤖 AI 먼저 답하기 (Cloudflare Workers AI) ─────────
const guideCache = new Map();
async function guideText(app) {
  const a = APPS[app]; if (!a.guide) return '';
  const c = guideCache.get(app); if (c && Date.now() - c.at < 6 * 3600e3) return c.t;
  let t = '';
  try { const h = await fetch(a.guide, { cf: { cacheTtl: 3600 } }).then((r) => r.text()); t = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').slice(0, 7000); } catch {}
  guideCache.set(app, { at: Date.now(), t }); return t;
}
async function aiAnswer(env, app, text, msgs) {
  const a = APPS[app], guide = await guideText(app);
  const sys = `너는 '${a.name}'(${a.url}) 앱의 상담 도우미 AI 야. 반드시 한국어로, 초등학생도 알아듣게 쉬운 말로 3~5문장 안에 답해.
아래 앱 설명과 안내문에 있는 내용만 근거로 답하고, 모르는 것은 지어내지 말고 "관리자가 확인하고 답해 드릴게요"라고 해.
오류 · 고장 · 요청 · 제안이면 고마움을 전하고 관리자에게 전달됐다고 말해. 개인 정보(전화번호 · 주소 · 비밀번호)는 묻지 마.
${a.note ? `[꼭 지킬 것] ${a.note}\n` : ''}[앱 설명] ${a.about}
[안내문] ${guide}`;
  const hist = (msgs || []).slice(-8).map((m) => ({ role: m.from === 'user' ? 'user' : 'assistant', content: m.text })).filter((m, i, L) => !(i === L.length - 1 && m.role === 'user'));
  const messages = [{ role: 'system', content: sys }, ...hist, { role: 'user', content: text }];
  for (const model of ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/qwen/qwen3-30b-a3b-fp8']) {   // 앞 모델이 안 되면 다음 모델
    try { const r = await env.AI.run(model, { messages, max_tokens: 400 }); const v = r?.response ?? r?.result?.response ?? r?.choices?.[0]?.message?.content ?? ''; const out = (typeof v === 'string' ? v : JSON.stringify(v)).replace(/<think>[\s\S]*?<\/think>/g, '').trim(); if (out) return out.slice(0, 1500); console.log('AI 빈 답', model, JSON.stringify(r).slice(0, 300)); } catch (e) { console.log('AI 오류', model, String(e).slice(0, 300)); }
  }
  return '';
}

// 관리자 답 초안 (문의함 [AI 초안] 단추)
async function draftAnswer(env, app, appName, msgs) {
  const a = APPS[app] || { name: appName || '앱', about: '', note: '' };
  const talk = msgs.map((m) => `${m.from === 'user' ? '사용자' : m.from === 'op' ? '관리자' : 'AI'}: ${m.text}`).join('\n').slice(-5000);
  const sys = `너는 '${a.name}' 앱을 혼자 만든 현직 교사 개발자야. 아래 대화의 마지막 사용자 글에 관리자로서 보낼 답장을 한국어로 써.
따뜻하고 짧게(2~4문장), 쉬운 말로. 고칠 일이면 확인해서 고치겠다고, 제안이면 고맙다고 해. 지킬 수 없는 약속(날짜)은 하지 마.
막말 · 장난 글이면 차분하게 한 줄로 답해. 답장 글만 써 (인사말 머리 · 설명 · 따옴표 없이).
${a.note ? `[꼭 지킬 것] ${a.note}\n` : ''}${a.about ? `[앱 설명] ${a.about}` : ''}`;
  for (const model of ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/qwen/qwen3-30b-a3b-fp8']) {
    try { const r = await env.AI.run(model, { messages: [{ role: 'system', content: sys }, { role: 'user', content: talk || '(글 없음)' }], max_tokens: 300 }); const v = r?.response ?? r?.choices?.[0]?.message?.content ?? ''; const out = String(typeof v === 'string' ? v : JSON.stringify(v)).replace(/<think>[\s\S]*?<\/think>/g, '').trim(); if (out) return out.slice(0, 1200); } catch (e) { console.log('초안 오류', model, String(e).slice(0, 200)); }
  }
  return '';
}

// ───────── 대화 보관함 (Durable Object 하나) ─────────
//  t:<app>:<uid> = { app, uid, name, msgs:[{from,text,at}], updatedAt, last, unreadOp, unreadUser, hour:[보낸 시각들] }
export class Desk extends DurableObject {
  async fetch(req) {
    const url = new URL(req.url), st = this.ctx.storage;
    if (url.pathname === '/add') {
      const b = await req.json(), key = `t:${b.app}:${b.uid}`, t = (await st.get(key)) || { app: b.app, uid: b.uid, name: '', msgs: [], unreadOp: 0, unreadUser: 0, hour: [] }, now = Date.now();
      if (b.from === 'user') { t.hour = (t.hour || []).filter((x) => now - x < 3600e3); if (t.hour.length >= 20) return Response.json({ error: '한 시간에 20번까지 보낼 수 있어요. 잠시 뒤에 다시 보내 주세요' }); t.hour.push(now); t.unreadOp = (t.unreadOp || 0) + 1; if (b.name) t.name = b.name; }
      if (b.from === 'op') { t.unreadUser = (t.unreadUser || 0) + 1; t.unreadOp = 0; }
      t.msgs.push({ from: b.from, text: b.text, at: now }); if (t.msgs.length > 200) t.msgs = t.msgs.slice(-200);
      t.updatedAt = now; if (b.from !== 'ai') t.last = b.text.slice(0, 80);
      await st.put(key, t); return Response.json({ msgs: t.msgs });
    }
    if (url.pathname === '/list') {
      const key = `t:${url.searchParams.get('app')}:${url.searchParams.get('uid')}`, t = await st.get(key);
      if (!t) return Response.json({ msgs: [], unread: 0 });
      const unread = t.unreadUser || 0;
      if (url.searchParams.get('op') === '1') { t.unreadOp = 0; await st.put(key, t); }
      else if (url.searchParams.get('peek') !== '1' && unread) { t.unreadUser = 0; await st.put(key, t); }
      return Response.json({ msgs: url.searchParams.get('peek') === '1' ? [] : t.msgs, unread, name: t.name });
    }
    if (url.pathname === '/threads') {
      const all = await st.list({ prefix: 't:' }), out = [];
      // (2026-12-13) 문의함 현황판용: 처음 글 시각 · 관리자 마지막 답 시각 · 답이 필요한지(사용자 글이 관리자 답 · [처리 끝]보다 뒤) · 사용자 글 수
      for (const t of all.values()) {
        const M = t.msgs || [], lastU = M.findLastIndex((m) => m.from === 'user'), lastO = M.findLastIndex((m) => m.from === 'op');
        out.push({ app: t.app, uid: t.uid, name: t.name, last: t.last, updatedAt: t.updatedAt, unreadOp: t.unreadOp || 0, n: M.length,
          firstAt: M[0]?.at || t.updatedAt, opAt: lastO >= 0 ? M[lastO].at : 0, needs: lastU > lastO && !(t.doneAt >= M[lastU].at) ? 1 : 0, userN: M.filter((m) => m.from === 'user').length });
      }
      out.sort((a, b) => b.updatedAt - a.updatedAt); return Response.json({ threads: out.slice(0, 300), unread: out.reduce((s, t) => s + (t.unreadOp ? 1 : 0), 0) });
    }
    if (url.pathname === '/stk-add') {
      const b = await req.json(), now = Date.now(), rk = `stkr:${b.uid}`, last = (await st.get(rk)) || 0;
      if (now - last < 60e3) return Response.json({ ok: false });           // 한 사람은 1분에 한 번만
      await st.put(rk, now);
      const m = (await st.get('stk')) || {};
      for (const [k, v] of Object.entries(b.use)) m[k] = (m[k] || 0) + v;
      await st.put('stk', m); return Response.json({ ok: true });
    }
    if (url.pathname === '/stk-top') {
      const m = (await st.get('stk')) || {};
      return Response.json({ top: Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 60).map((x) => x[0]) });
    }
    if (url.pathname === '/delete') { const b = await req.json(); await st.delete(`t:${b.app}:${b.uid}`); return Response.json({ ok: true }); }
    if (url.pathname === '/done') { const b = await req.json(), key = `t:${b.app}:${b.uid}`, t = await st.get(key); if (t) { t.unreadOp = 0; t.doneAt = Date.now(); await st.put(key, t); } return Response.json({ ok: true }); }   // doneAt = 문의함 [처리 끝] 누른 때 (그 뒤에 사용자 글이 오면 다시 '답 필요')
    return new Response('?', { status: 404 });
  }
}

// ───────── 관리자 구글(Firebase) 로그인 검사 (templestay 서버와 같은 방식) ─────────
const FIREBASE_PROJECT = 'moon-d528d';
const ADMIN_EMAILS = 'bellachord@gmail.com';
let googleKeys = { at: 0, keys: [] };
async function firebaseKeys() {
  if (Date.now() - googleKeys.at < 3600e3 && googleKeys.keys.length) return googleKeys.keys;
  const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  googleKeys = { at: Date.now(), keys: (await r.json()).keys || [] };
  return googleKeys.keys;
}
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
async function verifyFirebase(token) {
  try {
    const [h, p, sgn] = token.split('.'); if (!sgn) return null;
    const head = JSON.parse(new TextDecoder().decode(b64u(h))), pay = JSON.parse(new TextDecoder().decode(b64u(p)));
    if (head.alg !== 'RS256') return null;
    const jwk = (await firebaseKeys()).find((k) => k.kid === head.kid); if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(sgn), new TextEncoder().encode(`${h}.${p}`));
    const now = Date.now() / 1000;
    if (!ok || pay.aud !== FIREBASE_PROJECT || pay.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT}`) return null;
    if (!(pay.exp > now) || !(pay.iat <= now + 60) || !pay.sub || !pay.email || pay.email_verified !== true) return null;
    return { email: String(pay.email).toLowerCase() };
  } catch { return null; }
}
