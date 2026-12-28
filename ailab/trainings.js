// 📁 연수 자료함 (2026-12-03): 연수마다 패들렛 · 첨부 파일 · 링크를 한곳에 묶는 기준
//
// 카드가 어느 연수 것인지는 이렇게 정해요
//   1) 카드에 training 칸이 있으면 그대로 (에이전트가 넣을 때 적어요: "training": "aiedap")
//   2) 없으면 카드의 연수 이름 · 제목 · 주소 · 요약에 아래 낱말(re)이 있는지 봐요 (위에서부터 먼저 맞는 것)
// 새 연수가 생기면 맨 위에 한 줄 더해요. key 는 영어 소문자, 바꾸지 않아요 (카드에 적혀 있어서).
// 이 파일은 연구소 화면(app.js)과 에이전트 도구(tools/lab.mjs)가 함께 써요.

export const TRAININGS = [
  { key: 'snucreat', name: '2027 제1기 창의성 교육을 위한 교원 직무연수 (서울대 교육연수원)', when: '2027-01-14', host: '서울대학교 사범대학 교육연수원',
    re: /창의성\s*교육을\s*위한|창의성\s*(교육\s*)?직무연수|창의성직무연수|한국창의성학회/ },
  { key: 'aischool26', name: '2026 AI · 디지털 활용 연구학교 성과공유회', when: '2026-12-16', host: '서울특별시교육청',
    re: /연구학교\s*성과\s*공유회|교실을\s*바꾸는\s*선택들/ },
  { key: 'devday', name: '교사 개발자의 날', when: '2026-12-15', host: '',
    re: /교사\s*개발자의\s*날|ada3verse|AI\s*신호등/i },
  { key: 'aiedap', name: '2026 AIEDAP 마스터교원 신규연수', when: '2026-11-21', host: '아이에답',
    re: /AIEDAP|아이에답|마스터교원|신규연수|aiedap|4-ai-re-design|모듈\s*[1-6]\b|강의\s*[1-9]\s*(교안|·)/i },
  { key: 'keris', name: '2026 인공지능 활용 선도교사 연수 (KERIS) 사회과', when: '2026-10-01', host: 'KERIS',
    re: /KERIS|선도교사|keris|집합\s*[⑧⑨⑩⑪⑫⑬]/i },
  { key: 'hackathon', name: 'AI · 데이터 활용 교사 개발자 해커톤 (성장형 2기)', when: '2026-09-04', host: '',
    re: /해커톤|hackathon/i },
  { key: 'citizen', name: 'AI윤리 · 디지털 시민성 수업 전문가 양성 직무연수', when: '', host: '',
    re: /디지털\s*시민성/ },
  { key: 'ethics', name: '중등 1기 「AI 윤리, 수업이 되다」 직무연수', when: '', host: '서울특별시교육청',
    re: /AI\s*윤리,?\s*수업이\s*되다|padlet\.com\/(tobedu1|paulapretty22)\//i },
  { key: 'edtech', name: '에듀테크 코리아 페어 연계 교원 직무연수', when: '', host: '',
    re: /에듀테크\s*코리아|edtech\s*korea/i },
  { key: 'week', name: '「AI · 디지털 역량 교육주간」 자료집 활용 자율연수', when: '', host: '',
    re: /역량\s*교육주간/ },
];

export const trainingByKey = (k) => TRAININGS.find((t) => t.key === k) || null;

// 연수 자료함에서 살펴볼 방 (연수와 관계없는 수업 공개 · 정보 보안 방은 빼요)
export const KIT_ROOMS = ['train', 'master', 'links', 'aiedu', 'jeong1', 'task', 'plans'];
// 이 방의 카드는 연수를 못 찾아도 '그 밖의 연수 자료'로 모아요 (나머지 방은 연수를 찾은 것만)
export const KIT_ALWAYS = ['train', 'master', 'links'];

const fieldOf = (c, label) => (c.fields || []).find((f) => f.label === label)?.value || '';

// 카드 → 연수 key ('' = 모름)
export function trainingOf(c) {
  if (c.training && trainingByKey(c.training)) return c.training;
  const text = [c.category, fieldOf(c, '어느 연수에서'), fieldOf(c, '연수명'), fieldOf(c, '연수·강의명'), c.title, c.url, c.summary].filter(Boolean).join(' ');
  return TRAININGS.find((t) => t.re.test(text))?.key || '';
}

// 연수 대장 한 줄의 열쇠 (같은 연수의 안내 · 대상자 · 이수증 카드를 한 줄로). ailab_meta/ledger.marks 의 열쇠라 바꾸지 않아요
export const ledgerKey = (t) => String(t || '').replace(/20\d\d년?|[「」『』()[\]〔〕'"]/g, '').replace(/(복무 처리 협조 요청|확정|신청|안내|대상자|선발|계획|및|직무연수|연수|중등|과정|신규|\s|·|‧|,|\.|-|–)/g, '').slice(0, 12);

// 패들렛 주소를 같은 판끼리 묶을 수 있게 (뒤쪽 ?…, #…, / 를 떼요)
export const padletBoard = (u) => {
  const m = String(u || '').match(/padlet\.com\/[\w.-]+\/[\w.-]+/i);
  return m ? `https://${m[0].toLowerCase()}` : '';
};
