/* 영어한장 기록 (2026-12-27). 다독다독과 같은 방식: 아이마다 기록을 따로 두고, 로그인하면 login.js 가 한 묶음으로 서버에 올려요
   - 지금 쓰는 아이의 기록 S = eng-v1, 다른 아이 = eng-k-번호, 아이들 이름표 = eng-kids
   - done = { '학년.주제.갈래': [처음 한 날, 한 횟수] }
   - ap = { '날짜': { '학년.주제.갈래@기기': 그날 다시 한 횟수 } }. 마친 학습지를 다시 해도 사과를 받아요 (2027-01-01 문쌤)
   - 사과 = 처음 마친 것 + 다시 한 것. 세는 곳은 apples(기록) · appDay(기록) 둘뿐이에요 */
window.ST=(()=>{
const LS={get:k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},put:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const DEF={g:'34',th:1,t:'otter',auto:1,ko:1,slow:1,snd:1,cap:1,fx:1,ok:0,done:{},star:[],un:{},ap:{}},SET=['g','th','t','auto','ko','slow','snd','cap','fx','ok'];
const fresh=o=>Object.assign(JSON.parse(JSON.stringify(DEF)),o||{}),rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const isO=x=>x&&typeof x==='object'&&!Array.isArray(x);
const tidy=T=>{if(!isO(T.done))T.done={};if(!Array.isArray(T.star))T.star=[];if(!isO(T.un))T.un={};if(!isO(T.ap))T.ap={};if(!['12','34','56'].includes(T.g))T.g='34';if(T.th!==2)T.th=1;if(!ART.N[T.t])T.t='otter';['nw','nt','gl'].forEach(k=>{if(k in T&&!isO(T[k]))delete T[k]});return T};
/* 모은 사과. 2027-01-01 전에 다시 한 것은 날짜가 없어서 횟수(done 의 둘째 수)로만 더해요 */
const num=n=>+n>0?+n:0,again=X=>Object.values(isO(X.ap)?X.ap:{}).reduce((a,d)=>a+Object.values(isO(d)?d:{}).reduce((b,n)=>b+num(n),0),0);
const apples=X=>{const V=Object.values(isO(X.done)?X.done:{});return V.length+Math.max(again(X),V.reduce((a,v)=>a+Math.max(0,num(v&&v[1])-1),0))};
const appDay=X=>{const by={};Object.values(isO(X.done)?X.done:{}).forEach(v=>{if(v&&v[0])by[v[0]]=(by[v[0]]||0)+1});Object.entries(isO(X.ap)?X.ap:{}).forEach(([d,o])=>{const n=Object.values(isO(o)?o:{}).reduce((a,n)=>a+num(n),0);if(n)by[d]=(by[d]||0)+n});return by};
/* 그날 다시 한 학습지 [[열쇠, 횟수]] */
const redo=(X,d)=>{const M={};Object.entries(isO(X.ap)&&isO(X.ap[d])?X.ap[d]:{}).forEach(([k,n])=>{const i=k.split('@')[0];M[i]=(M[i]||0)+num(n)});return Object.entries(M)};
let DEV=LS.get('eng-dev');if(typeof DEV!=='string'){DEV=rid().slice(0,6);LS.put('eng-dev',DEV)}
/* 한 장을 마쳤을 때: 처음이면 done 에, 다시 한 것이면 ap 에도 적어요. 처음이었으면 true */
const mark=(k,d)=>{const v=S.done[k];S.done[k]=v?[v[0],(v[1]||1)+1]:[d,1];if(v){const o=isO(S.ap[d])?S.ap[d]:S.ap[d]={},i=k+'@'+DEV;o[i]=num(o[i])+1}return!v};
const S=tidy(fresh(LS.get('eng-v1')));
const KF=['cat','dog','bird','frog','bee','duck','robot','star','pig','flower','boat','kite'],K0=()=>({L:[{i:'a',n:'',f:'cat',m:0}],del:[]});
let KD=LS.get('eng-kids');if(!isO(KD)||!Array.isArray(KD.L)||!KD.L.length)KD=K0();if(!Array.isArray(KD.del))KD.del=[];
const kidI=()=>S.kid||'a',kidO=i=>KD.L.find(k=>k.i===(i||kidI())),kkey=i=>'eng-k-'+i;
const bare=o=>{const{uid,sv,kid,...r}=o||{};return r},recOf=i=>i===kidI()?S:LS.get(kkey(i))||{};
let LW=null;try{LW=localStorage.getItem('eng-v1')}catch(e){}
let full=0;
/* 다른 탭에서 다른 아이를 고르고 있으면, 이 탭의 기록은 그 아이 자리에 따로 적어요 */
const keep=force=>{const j=JSON.stringify(S);try{const o=force===true?null:LS.get('eng-v1');if(o&&(o.uid||'')===(S.uid||'')&&(o.kid||'a')!==kidI()){localStorage.setItem(kkey(kidI()),JSON.stringify(bare(S)));return true}localStorage.setItem('eng-v1',j);LW=j;full=0;return true}catch(e){if(!full){full=1;window.EN&&EN.toast('이 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요')}return false}};
const save=()=>{S.at=Date.now();window.ENpush&&window.ENpush();window.ENwid&&window.ENwid();return keep()};
/* 합치기: 한 학습지는 모두 모으고(먼저 한 날, 많은 횟수), 별표는 나중에 누른 쪽, 설정은 나중에 고친 쪽 */
const mix=(T,o)=>{tidy(T);if(!isO(o))return;Object.entries(isO(o.done)?o.done:{}).forEach(([k,v])=>{if(!Array.isArray(v))return;const m=T.done[k];T.done[k]=m?[m[0]<v[0]?m[0]:v[0],Math.max(m[1]||1,v[1]||1)]:v});
 Object.entries(isO(o.ap)?o.ap:{}).forEach(([d,m])=>{if(!isO(m))return;const t=isO(T.ap[d])?T.ap[d]:T.ap[d]={};Object.entries(m).forEach(([k,n])=>{t[k]=Math.max(num(t[k]),num(n))})});
 const u=isO(o.un)?o.un:{},all=new Set([...T.star,...(Array.isArray(o.star)?o.star:[])]);T.star=[...all].filter(w=>{const a=T.un[w]||0,b=u[w]||0;return b>a?(o.star||[]).includes(w):a>b?T.star.includes(w):true});Object.entries(u).forEach(([w,t])=>{if(t>(T.un[w]||0))T.un[w]=t});
 if((o.at||0)>(T.at||0)){SET.forEach(k=>{if(k in o)T[k]=o[k]});T.at=o.at}
 /* 저마다 고친 때(t)가 새로운 쪽: 지금 하는 학습지(nw), 엄마 아빠 한마디(nt), 사과 목표(gl) */
 ['nw','nt','gl'].forEach(k=>{if(isO(o[k])&&(o[k].t||0)>(T[k]?.t||0))T[k]=o[k]});tidy(T)};
const load=o=>{Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,fresh(o));tidy(S);return keep(true)};
/* 가족 기록 한 묶음(서버에 올리는 모양): 맨 위는 첫 아이(a), 다른 아이는 K 에, 이름표는 kids 에 */
const pack=()=>{const K={};KD.L.forEach(k=>K[k.i]=bare(recOf(k.i)));const a=K.a||{};delete K.a;return JSON.stringify({...a,kids:{L:KD.L,del:KD.del},K})};
const some=o=>!!(o&&(Object.keys(o.done||{}).length||(o.star||[]).length)),keepK=()=>LS.put('eng-kids',KD);
const mergeAll=o=>{if(!isO(o))return false;const b=pack(),{kids,K,...top}=o,R=kids&&Array.isArray(kids.L)?kids:K0(),del=[...new Set([...(R.del||[]),...KD.del])].slice(-50),M=new Map();
 [...R.L,...KD.L].forEach(k=>{if(!k||!k.i||del.includes(k.i))return;const x=M.get(k.i);if(!x||(k.m||0)>(x.m||0))M.set(k.i,k)});const cur=kidI(),gone=KD.L.filter(k=>del.includes(k.i)).map(k=>k.i);if(!M.size)M.set('a',K0().L[0]);
 KD={L:[...M.values()],del};keepK();gone.forEach(i=>i!==cur&&LS.del(kkey(i)));if(!M.has(cur)){const n=KD.L[0].i,{uid,sv}=S;load({...recOf(n),uid,sv,kid:n});LS.del(kkey(cur))}
 KD.L.forEach(k=>{const x=k.i==='a'?top:(K||{})[k.i];if(!x)return;if(k.i===kidI()){mix(S,x);keep()}else{const T=fresh(LS.get(kkey(k.i)));mix(T,x);LS.put(kkey(k.i),T)}});return pack()!==JSON.stringify(o)||pack()!==b};
/* 이 기기에서 쓰던 첫 아이(a)를 새 아이로 옮겨요: 아이가 여럿인 가족 기록과 합칠 때 남의 기록에 섞이지 않게 */
const apart=(o,n)=>{const R=o&&o.kids&&Array.isArray(o.kids.L)?o.kids.L:K0().L,me=KD.L.find(k=>k.i==='a');if(!me||!R.length)return;const mine=recOf('a'),same=me.n&&R.find(k=>k.n===me.n),i=same?same.i:R.length>1||me.n&&R[0].n?rid():'a';if(i==='a')return;if(!some(mine)&&!me.n){if(kidI()==='a'){const{uid,sv,th}=S;load({th,uid,sv,ok:1})}return}
 const X=bare(mine);if(kidI()==='a'){S.kid=i;keep(true)}else{LS.put(kkey(i),X);LS.del(kkey('a'))}KD.L=KD.L.map(k=>k.i==='a'?{...k,i,n:k.n||n||'',m:Date.now()}:k);keepK()};
const blankAll=()=>{KD.L.forEach(k=>LS.del(kkey(k.i)));KD=K0();keepK();return load({th:S.th,g:S.g,ok:S.ok})};
const toKid=i=>{if(i===kidI()||!KD.L.some(k=>k.i===i))return true;const o=kidI(),{uid,sv}=S,x=LS.get(kkey(i))||{};if(KD.L.some(k=>k.i===o)&&!LS.put(kkey(o),bare(S))){EN.toast('저장 공간이 모자라 바꾸지 못했어요');return false}load({th:S.th,t:S.t,auto:S.auto,ko:S.ko,slow:S.slow,snd:S.snd,cap:S.cap,fx:S.fx,ok:1,...x,uid,sv,...(i==='a'?{}:{kid:i})});LS.del(kkey(i));return true};
const saveKid=k=>{const t=Date.now();if(k.i){KD.L=KD.L.map(x=>x.i===k.i?{i:x.i,n:k.n,f:k.f,m:t}:x);if(k.i===kidI())S.g=k.g;else LS.put(kkey(k.i),{...fresh(recOf(k.i)),g:k.g,at:t})}else{k.i=rid();KD.L.push({i:k.i,n:k.n,f:k.f,m:t});LS.put(kkey(k.i),fresh({g:k.g,th:S.th,t:S.t,ok:1,at:t}))}const r=keepK();save();return r&&k.i};
const delKid=i=>{if(KD.L.length<2)return;if(i===kidI())toKid(KD.L.find(k=>k.i!==i).i);KD.L=KD.L.filter(k=>k.i!==i);KD.del.push(i);KD.del=KD.del.slice(-50);LS.del(kkey(i));keepK();save()};
const sync=()=>{let j,o;try{j=localStorage.getItem('eng-v1');o=JSON.parse(j)}catch(e){return}if(!o||j===LW)return;const kd=LS.get('eng-kids');if(kd&&Array.isArray(kd.L)&&kd.L.length)KD=kd;if((o.uid||'')===(S.uid||'')&&(o.kid||'a')===kidI()){if(o.sv)S.sv=1;mix(S,o);keep()}else load(o);EN.refresh()};
addEventListener('storage',e=>{if(e.key==='eng-v1'||e.key==='eng-kids')sync()});
/* 설정을 고친 때(at)는 그대로 두고 적기: 부모 화면이 쓰는 것 */
const ping=()=>{window.ENpush&&window.ENpush();return keep()},put=(i,k,v)=>{v.t=Date.now();if(i===kidI())S[k]=v;else LS.put(kkey(i),{...fresh(recOf(i)),[k]:v});ping();return v},note=(i,x)=>put(i,'nt',{x});
/* 사과 목표 gl = {p:'d' 하루 | 's' 모아서 | '' 없음, n:개수, f:모으기 시작한 날}. 목표가 없으면 null */
const goal=(X,d)=>{const g=X.gl;if(!isO(g)||!g.p||!(num(g.n)>0))return null;const by=appDay(X),c=g.p==='s'?Object.entries(by).reduce((a,[k,n])=>a+(k>=g.f?n:0),0):by[d]||0;return{p:g.p,c,n:num(g.n)}};
const aim=(i,p,n,d)=>{const X=recOf(i),o=goal(X,d),g=X.gl||{};return put(i,'gl',{p,n:Math.min(999,Math.max(1,Math.round(num(n))||1)),f:p==='s'&&g.p==='s'&&g.f&&o&&o.c<o.n?g.f:d})};
const api={apples,appDay,redo,mark,S,LS,ping,note,goal,aim,KF,kidI,kidO,recOf,save,saveKid,delKid,toKid,get kids(){return KD.L}};
/* login.js 가 쓰는 이음매. 화면 쪽(toast, shut …)은 app.js 가 채워요 */
window.EN={S,merge:mergeAll,keep,load:o=>blankAll()&&(mergeAll(o),!0),sync,raw:pack,mixIn:o=>{if(!o)return;const{kids,K,...x}=o;mix(S,x);keep()},has:()=>KD.L.some(k=>k.n||some(recOf(k.i))),blank:blankAll,apart,toKid,nread:()=>KD.L.reduce((n,k)=>n+Object.keys(recOf(k.i).done||{}).length,0),kids:()=>KD.L,toast(){},shut(){},refresh(){}};
return api})();
