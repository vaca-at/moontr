// 기출단어장 아이폰 홈 화면 위젯 (2×2 한 칸, 2027-01-01 문쌤이 고른 시안 1 · 3 · 4 · 5)
// 카드 넉 장이 한 시간마다 저절로 넘어가고 ▶ 를 누르면 바로 다음 장: ① 책 표지 단어장 ② 빨간 셀로판판(누르면 뜻) ③ 단어 가족 ④ 이번 주 책꽂이
// 단어는 내 단어장에 담고 아직 못 외운 것에서 날마다 골라요. 담은 단어가 적으면 기본 글의 단어에서 골라요
// 앱을 쓸 때 여기서 앞으로 14일치를 그림으로 그려 앱 부품 Gichul 에 넘기고, 위젯은 그 그림을 보여 주기만 해요
// → 카드 모양과 글은 이 파일만 고치면 돼요(앱 심사 필요 없음). 모양을 바꾸면 VER 를 하나 올려요. ▶ 는 앱이 그려요(색 c, 바탕 b, 자리 x · y, k:'tab' 은 동그라미 없이)
// 공부를 쉬면 색이 빠져요: 사흘부터 흐리게, 이레부터 회색
window.gichulWidget=(()=>{
const VER=1,DAYS=14,PX=510,W=158,K='#1c211f',RED='#b92d1c',EN='Charter,Georgia,serif',KO="-apple-system,'Apple SD Gothic Neo',sans-serif";
const MAIN=STORY.filter(s=>s.ex),by=id=>STORY.find(s=>s.id==id),esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
/* ── 글씨: 칸 너비에 맞게 줄이고, 안 되면 줄을 바꿔요 */
const cx=document.createElement('canvas').getContext('2d'),wd=(s,z,en,w)=>{cx.font=`${w} ${z}px ${en?EN:KO}`;return cx.measureText(s).width};
const size=(s,z,mw,min,en,w)=>{while(z>min&&wd(s,z,en,w)>mw)z-=.25;return z};
const tx=(x,y,s,z,o={})=>`<text x="${x}" y="${y}" font-size="${z}" font-family="${o.en?EN:KO}" font-weight="${o.w||600}" fill="${o.c||K}" text-anchor="${o.a||'start'}">${o.raw?s:esc(s)}</text>`;
const st=(w=2.4)=>`stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const wrap=(s,z,mw,en,w)=>{const L=[];for(const q of s.split(' ')){const t=L.length?L.at(-1)+' '+q:q;if(L.length&&wd(t,z,en,w)<=mw)L[L.length-1]=t;else L.push(q)}return L};
const lines=(s,z,mw,n,min,en,w)=>{let L=wrap(s,z,mw,en,w);while(z>min&&(L.length>n||L.some(l=>wd(l,z,en,w)>mw)))L=wrap(s,z-=.25,mw,en,w);return{L,z}};
/* 뜻이 칸보다 길면 괄호 풀이를 빼고, 그래도 길면 앞의 뜻만 */
const mean=(s,z,mw,min)=>{for(const t of[s,s.replace(/\s*\([^)]*\)\s*/g,' ').trim(),s.replace(/\s*\([^)]*\)\s*/g,' ').trim().split(', ')[0]])if(t&&wd(t,min,0,600)<=mw)return{t,z:size(t,z,mw,min,0,600)};const t=s.replace(/\s*\([^)]*\)\s*/g,' ').trim().split(', ')[0];return{t,z:size(t,z,mw,7,0,600)}};
/* ── 카드 넷 */
/* 고른 앱 아이콘과 같은 책: [책, 바탕, 색인표 셋] */
const BOOK={1:['#f4c83f','#8fd9ea','#e0402d','#2d7f70',K],2:['#f4c83f','#fbfbf8','#e0402d','#8fd9ea',K],3:['#ffffff','#8fd9ea','#e0402d','#f4c83f','#2d7f70'],4:['#8fd9ea','#fbfbf8','#e0402d','#f4c83f',K],5:['#ffffff','#e0402d','#f4c83f','#ffffff','#2d7f70'],6:['#ffffff','#b7d3c3',K,'#f4c83f','#e0402d']};
const cardB=(w,ic)=>{const B=BOOK[ic]||BOOK[4],m=mean(w[1],13,94,10),p=lines(w[2].replace(/\*/g,''),13.5,104,2,11,1,400),q=p.L.length>2?lines(w[2].replace(/\*/g,''),12,104,3,9.5,1,400):p,lh=q.L.length>2?14.5:17;
  return`<rect width="158" height="158" fill="${B[1]}"/>${[24,56,88].map((y,i)=>`<rect x="122" y="${y}" width="28" height="25" rx="5" fill="${B[i+2]}" ${st()}/>`).join('')}<path d="M-6 -6H126q7 0 7 7V157q0 7-7 7H-6z" fill="${B[0]}" ${st()}/><path d="M13 0V158" ${st()}/><rect x="22" y="26" width="102" height="66" rx="5" fill="#fff" ${st()}/>`
  +tx(73,57,w[0],size(w[0],20,90,9,1,700),{en:1,w:700,a:'middle'})+tx(73,79,m.t,m.z,{a:'middle'})+q.L.map((l,i)=>tx(24,(q.L.length>2?113:q.L.length>1?118:126)+i*lh,l,q.z,{en:1,w:400})).join('')};
const cardR=(w,on)=>{const z=size(w[0],27,108,13,1,700),p=lines(w[2].replace(/\*/g,''),12,130,2,10.5,1,400),two=p.L.length>1,m=mean(w[1],24,130,14);
  return`<rect width="158" height="158" fill="#fff"/><path d="M0 72H158M0 98H158M0 124H158M0 150H158" stroke="#dfe3dc" stroke-width="1"/>`+tx(15,two?34:42,w[0],z,{en:1,w:700})+p.L.map((l,i)=>tx(15,(two?52:62)+i*14,l,p.z,{en:1,w:400})).join('')
  +(on?tx(15,106,m.t,m.z,{w:700,c:RED}):'')+`<g transform="rotate(-4 79 112)"><rect x="12" y="${on?122:82}" width="156" height="92" rx="6" fill="#e0402d" ${st()}/>${on?'':'<path d="M18 125L32 94M20 143L42 93" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".16"/>'}</g>`+(on?'':tx(88,124,'눌러서 뜻 보기',14,{c:'#fff',w:700,a:'middle'}))};
/* 단어 가족: 'mand 는 맡기다, 명하다' 를 뿌리와 뜻으로 나눠요. 칸에 안 들어가는 가족은 쓰지 않아요 */
const FAM=new Map();
const famOf=(s,f)=>{const key=s.id+f[0];if(FAM.has(key))return FAM.get(key);let r=null;const m=f[1].match(/^([a-z, -]+) [은는] ([^(]+?)(?: \(.*)?$/);
  if(m&&!/[a-z]/i.test(m[2])){const R=m[1].split(', '),hw=s.w.find(w=>w[0]==f[0])[1],rows=[[f[0],hw],...f[2].slice(0,2)].map(([w,k])=>{const z=size(w,14,80,12,1,700),x=111-wd(w,z,1,700)-7,k0=k.replace(/\s*\([^)]*\)\s*/g,' ').trim();for(const t of[k0,k0.split(', ')[0]])if(wd(t,9.5,0,600)<=x)return{w,z,t,kz:size(t,11,x,9.5,0,600)};return null});
    if(rows.every(Boolean)&&wd(m[2],10,0,600)<=130&&wd(m[1],15,1,700)<=108)r={id:s.id,head:f[0],root:m[1],R:[...R].sort((a,b)=>b.length-a.length),m:m[2],rows}}
  FAM.set(key,r);return r};
const hot=(w,R)=>{const r=R.find(r=>w.includes(r));if(!r)return w;const i=w.indexOf(r);return`${w.slice(0,i)}<tspan fill="${RED}">${r}</tspan>${w.slice(i+r.length)}`};
const cardF=f=>`<rect width="158" height="158" fill="#b7d8c6"/>`+tx(15,38,f.root,size(f.root,28,108,15,1,700),{en:1,w:700,c:RED})+tx(15,56,f.m,size(f.m,12.5,130,10,0,600))+`<path d="M20 66V137M20 83H32M20 110H32M20 137H32" fill="none" ${st(2)}/>`
  +f.rows.map((r,i)=>tx(36,87.5+i*27,hot(r.w,f.R),r.z,{en:1,w:700,raw:1})+tx(147,87+i*27,r.t,r.kz,{a:'end'})).join('');
/* 이번 주 책꽂이: 여섯 권까지는 책등에 문제 번호, 많아지면 책이 얇아져요 */
const SP=[['#e0402d','#fff'],['#ffffff',K],['#ffd84a',K],['#2d7f70','#fff'],['#26385f','#fff']],HT=[56,48,60,52,58,50,55];
const num=s=>(s.id.match(/(?:^[a-z]|_)(\d\d)$/)||TYPE.find(t=>t[1]==s.y)[0].match(/(\d\d)/))[1];
const cardS=L=>{const n=L.length,A=L.slice(-14),u=n<7?19.5:130/A.length,lean=n>1&&n<6;
  const bk=(x,i,g)=>{const[f,c]=SP[i%5],h=HT[i%7];return`<g transform="${g||`translate(${x} 134)`}"><rect y="${-h}" width="${u}" height="${h}" rx="2" fill="${f}" ${st(u<13?1.8:2.4)}/><path d="M0 ${9-h}h${u}" stroke="${c==K?K:'#fff'}" stroke-width="1.5"/>${u<13?'':tx(u/2,-8,num(by(A[i])),u<16?9.5:11.5,{a:'middle',w:700,c})}</g>`};
  return`<rect width="158" height="158" fill="#8fd9ea"/>`+tx(15,29,'이번 주에 읽은 글',13.5,{w:700})+tx(15,59,n+'편',27,{w:800})+`<path d="M-3 134H161V146H-3z" fill="#c98a4b" ${st()}/>`
  +A.map((_,i)=>lean&&i==n-1?bk(0,i,`translate(${15+i*u+Math.min(HT[i-1]*.268,HT[i]*.259)+1} 133.500) rotate(-15)`):bk(15+i*u,i)).join('')+(n?'':tx(15,112,'한 편 읽으면',12.5)+tx(15,127,'책이 한 권 꽂혀요',12.5))};
/* ── 색 빼기: 1 흐리게, 2 회색 */
const SL=f=>f>1?[0,.42]:[.42,.3];
const pale=(cv,f)=>{const c=cv.getContext('2d'),m=c.getImageData(0,0,PX,PX),D=m.data,[s,l]=SL(f);for(let i=0;i<D.length;i+=4){const y=D[i]*.3+D[i+1]*.59+D[i+2]*.11;for(let k=0;k<3;k++){const v=y+(D[i+k]-y)*s;D[i+k]=v+(255-v)*l}}c.putImageData(m,0,0)};
const tint=(h,f)=>{if(!f||!h)return h;const[s,l]=SL(f),v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),y=v[0]*.3+v[1]*.59+v[2]*.11;return v.map(a=>{const b=y+(a-y)*s;return Math.round(b+(255-b)*l).toString(16).padStart(2,'0')}).join('')};
/* ── 그날 보일 것. x = { w:[[단어, 이야기]] 못 외운 내 단어, r:{이야기:1} 푼 이야기, L:[[이야기, 푼 날]], s: 마지막으로 공부한 날, d: 오늘, ic: 아이콘 } */
const mix=(n,k)=>{const a=[...Array(n).keys()];let r=k;for(let i=n-1;i>0;i--){r=(r*1103515245+12345)%2147483648;const j=r%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
let AW,AF;const week=d=>Math.floor((d+3)/7);   // 월요일에 새 주
const BTN={c:'1c211f',b:'ffffff',x:'5.5',y:'5.5'},TAB={c:'ffffff',b:'',x:'5',y:'90',k:'tab'};
const words=x=>{const M=x.w.map(([w,id])=>{const s=by(id),v=s&&s.w.find(q=>q[0]==w);return v&&[s.id,v]}).filter(Boolean);if(M.length>3)return M;AW||=(A=>mix(A.length,7).map(i=>A[i]))(MAIN.flatMap(s=>s.w.map(w=>[s.id,w])));return AW};
const fams=x=>{const A=Object.keys(x.r).map(by).filter(Boolean).flatMap(s=>s.f.map(f=>[s,f])).filter(([s,f])=>famOf(s,f));if(A.length>3)return A;AF||=(A=>mix(A.length,11).map(i=>A[i]))(MAIN.flatMap(s=>s.f.map(f=>[s,f])).filter(([s,f])=>famOf(s,f)));return AF};
const pick=(x,d)=>{const A=words(x),n=A.length,[i1,a]=A[d%n],[i2,b]=A[(d+(n>>1))%n],F=fams(x),f=famOf(...F[d%F.length]),L=[...new Set(x.L.filter(([,t])=>week(t)==week(d)).map(q=>q[0]))].filter(by),r=x.s?d-x.s:0,u=(i,w)=>`word/${i}/${w}`;
  return{f:r>6?2:r>2?1:0,L:[{id:`b${x.ic}${i1}-${a[0]}`,u:u(i1,a[0]),t:`오늘의 단어 ${a[0]}, ${a[1]}`,go:()=>cardB(a,x.ic),b:TAB},{id:`r${i2}-${b[0]}`,u:u(i2,b[0]),t:`${b[0]}, 뜻은 가려 있어요`,go:()=>cardR(b,0),on:()=>cardR(b,1),t2:`${b[0]}, ${b[1]}`,b:BTN},{id:`f${f.id}-${f.head}`,u:u(f.id,f.head),t:`${f.root}, ${f.m}. ${f.rows.map(q=>q.w+' '+q.t).join(', ')}`,go:()=>cardF(f),b:BTN},{id:'s'+L.join('.'),u:'re',t:`이번 주에 읽은 글 ${L.length}편`,go:()=>cardS(L),b:BTN}]}};
const svg=s=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${PX}" height="${PX}">${s}</svg>`;
const paint=async(s,f)=>{const m=new Image;m.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(s));await m.decode();const cv=document.createElement('canvas');cv.width=cv.height=PX;cv.getContext('2d').drawImage(m,0,0,PX,PX);if(f)pale(cv,f);return cv.toDataURL('image/png').split(',')[1]};
async function make(x,days=DAYS){const o={},images={},name={};let no=0,last=[];
  const im=async(k,go,f)=>{if(!name[k]){const nm='c'+no++;images[nm]=await paint(go(),f);name[k]=nm;await new Promise(r=>setTimeout(r))}return name[k]};
  for(let i=0;i<days;i++){const p=pick(x,x.d+i),A=[];for(const c of p.L){const q={i:await im(c.id+p.f,c.go,p.f),u:c.u,t:c.t,...c.b,c:tint(c.b.c,p.f),b:tint(c.b.b,p.f)};if(c.on){q.o=await im(c.id+p.f+'on',c.on,p.f);q.t2=c.t2}A.push(q)}o[new Date((x.d+i)*864e5).toISOString().slice(0,10)]=A;last=A}
  return{json:JSON.stringify({days:o,late:last.slice(0,3)}),images}}   // late = 14일 넘게 안 열었을 때. 책꽂이는 주가 바뀌니 빼요
/* ── 앱에 넘기기: 단어나 날짜가 바뀌었을 때만, 손을 뗀 뒤 천천히 */
let wt,busy=0,again=null;const KEY='hieng-widget';
const keyOf=x=>{let h=0;const s=[VER,x.d,...[...Array(DAYS).keys()].map(i=>{const p=pick(x,x.d+i);return p.f+p.L.map(c=>c.id).join()})].join('|');for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return VER+'.'+x.d+'.'+h};
const run=async(N,x)=>{if(busy){again=[N,x];return}busy=1;try{const key=keyOf(x);let old;try{old=localStorage.getItem(KEY)}catch(e){}if(old!==key){await N.setWidget(await make(x));try{localStorage.setItem(KEY,key)}catch(e){}}}catch(e){console.warn('위젯',e)}busy=0;if(again){const a=again;again=null;run(...a)}};
return{send:(N,x)=>{clearTimeout(wt);wt=setTimeout(()=>run(N,x()),2000)},make,pick,cardB,cardR,cardF,cardS,famOf,svg,wd,MAIN}})();
