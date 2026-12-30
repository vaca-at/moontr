// 오답로그 아이폰 홈 화면 위젯 (2×2 한 칸, 2026-12-30 문쌤이 고른 시안 2 · 4 · 5)
// 카드 석 장이 한 시간마다 저절로 넘어가고 ▶ 를 누르면 바로 다음 장: ① 칠판 공식 ② 힌트 메모 ③ 자 위의 한 주(7일 동안 다시 풀 문제)
// 공식과 힌트는 남은 오답의 유형에서 날마다 하나씩 골라요. 남은 오답이 없으면 모든 유형에서 골라요
// 앱을 쓸 때 여기서 앞으로 14일치를 그림으로 그려 앱 부품 Odap 에 넘기고, 위젯은 그 그림을 보여 주기만 해요
// → 카드 모양과 글은 이 파일만 고치면 돼요(앱 심사 필요 없음). 모양을 바꾸면 VER 를 하나 올려요. ▶ 는 앱이 그려요(색 c, 바탕 b, 자리 x · y 는 여기서 정해요)
// 공부를 쉬면 색이 빠져요: 사흘부터 흐리게, 이레부터 회색
window.odapWidget=(()=>{
const VER=1,DAYS=14,PX=510,W=158,K='#1c1c1c',SK=`stroke="${K}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`,{F,H,SN,types}=DB;
const HT=['먼저 볼 것','쓸 방법','조심할 곳'];
/* 힌트에서 형광펜을 칠할 말. 빈 칸은 카드에 다 안 들어가서 쓰지 않는 힌트 */
const MK={poly:['더한 값과 곱한 값','합과 곱','부호'],rem:['무엇으로 나누는지','나누는 식','식을 두 개'],fac:['공통으로','공식 모양','다시 전개'],cx:['실수부분과 허수부분','켤레','네 번마다'],quad:['합과 곱','','합의 부호'],qf:['꼭짓점과 축','두 식을 같게','그 안에 드는지'],eqn:['차수를','','처음 식'],ineq:['양수로','수직선','부등호 방향'],rule:['겹치지 않게','더하고','작은 수로'],perm:['차례가 있는지','순열','한 묶음'],mat:['행과 열의 개수','차례로','다를 수'],pt:['문자로','제곱해 더해요','제곱한 채로'],line:['무엇을 아는지','기울기의 곱','고친 뒤에'],circ:['','거리와 반지름','중심의 부호'],move:['먼저 구별','','적힌 차례대로'],set:['아는 개수부터','한 번 빼요','자기 자신도'],prop:['진리집합','대우','화살표로'],fn:['화살표로','','일대일대응'],rat:['점근선이나 시작점','','루트 안']};
const HAND='UNZ, "IBM Plex Sans KR", sans-serif',SANS='"IBM Plex Sans KR", -apple-system, "Apple SD Gothic Neo", sans-serif',MATH='"STIX Two Text", "Times New Roman", serif';
let g;
/* ── 수식: 상자를 이어 붙인다. a 는 글줄 위, d 는 글줄 아래 높이 */
const grp=(s,i)=>{let n=0,j=i;for(;j<s.length;j++){if(s[j]==='\\'&&'{}'.includes(s[j+1])){j++;continue}if(s[j]==='{')n++;else if(s[j]==='}'&&!--n)break}return[s.slice(i+1,j),j+1]};
const txt=(t,z,f=MATH,w=400)=>{const ft=`${w} ${z}px ${f}`;g.font=ft;const m=g.measureText(t).width;return{w:m,a:z*.72,d:z*.2,p:(x,y)=>{g.font=ft;g.fillText(t,x,y)}}};
const line=(P,w)=>{g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.strokeStyle=g.fillStyle;g.beginPath();P.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
const row=B=>{let w=0;for(const b of B)w+=b.w;return{w,a:Math.max(0,...B.map(b=>b.a+(b.u||0))),d:Math.max(0,...B.map(b=>b.d-(b.u||0))),p:(x,y)=>{for(const b of B){b.p&&b.p(x,y-(b.u||0));x+=b.w}}}};
const gap=w=>({w,a:0,d:0});
function box(s,z,sm){const o=[],ko=/[가-힣]/.test(s),lw=Math.max(.8,z*.055);let p='',i=0;
  while(i<s.length){const c=s[i];
    if(c==='\\'){const k=s[i+1];if('{}'.includes(k)){o.push(txt(k,z));i+=2;p=k;continue}
      const[a,j]=grp(s,i+2);let e=j;
      if(k==='f'){const[b,j2]=grp(s,j);e=j2;const A=box(a,z*.76,1),B=box(b,z*.76,1),w=Math.max(A.w,B.w)+z*.24,ax=z*.27;o.push({w:w+z*.12,a:ax+z*.14+A.d+A.a,d:-ax+z*.16+B.a+B.d,p:(x,y)=>{A.p(x+(w-A.w)/2+z*.06,y-ax-z*.14-A.d);B.p(x+(w-B.w)/2+z*.06,y-ax+z*.16+B.a);line([[x+z*.08,y-ax],[x+w,y-ax]],lw)}})}
      else if(k==='r'){const A=box(a,z,sm),h=A.a+z*.16;o.push({w:A.w+z*.66,a:h+lw,d:A.d,p:(x,y)=>{line([[x+z*.05,y-z*.24],[x+z*.16,y-z*.3],[x+z*.32,y+A.d*.7],[x+z*.52,y-h],[x+z*.6+A.w,y-h]],lw);A.p(x+z*.56,y)}})}
      else if(k==='o'){const A=box(a,z,sm);o.push({w:A.w,a:A.a+z*.16,d:A.d,p:(x,y)=>{A.p(x,y);line([[x+z*.05,y-A.a-z*.1],[x+A.w-z*.05,y-A.a-z*.1]],lw)}})}
      else if(k==='m'){const R=a.split(';').map(r=>r.split(',').map(t=>box(t,z*.86,1))),n=R[0].length,cw=[...Array(n)].map((_,q)=>Math.max(...R.map(r=>r[q].w))),rh=z*1.12,h=rh*R.length,w=cw.reduce((x,y)=>x+y,0)+z*.5*(n-1),ax=z*.27,q=z*.26;
        o.push({w:w+q*2+z*.3,a:h/2+ax,d:h/2-ax,p:(x,y)=>{const t=y-ax-h/2,arc=(X,s)=>{g.lineWidth=lw;g.strokeStyle=g.fillStyle;g.beginPath();g.moveTo(X+s*q*.7,t+z*.06);g.quadraticCurveTo(X-s*q*.35,t+h/2,X+s*q*.7,t+h-z*.06);g.stroke()};arc(x+z*.06,1);arc(x+w+q*2+z*.06,-1);R.forEach((r,ri)=>{let X=x+q+z*.06;r.forEach((b,ci)=>{b.p(X+(cw[ci]-b.w)/2,t+rh*(ri+.5)+z*.26);X+=cw[ci]+z*.5})})}})}
      i=e;p='x';continue}
    if(c==='^'||c==='_'){let a,j;if(s[i+1]==='{')[a,j]=grp(s,i+1);else{a=s[i+1]||'';j=i+2}const A=box(a,z*.64,1);A.u=c==='^'?z*.4:-z*.18;o.push(A);i=j;p='x';continue}
    if(c===' '){if(ko)o.push(gap(z*.24));i++;continue}
    if(/[가-힣…]/.test(c)){const m=s.slice(i).match(/^[가-힣…]+/)[0];o.push(txt(m,z*.98,HAND));i+=m.length;p='x';continue}
    if('+-=≠<>≤≥*∘∪∩⊂'.includes(c)){const un='+-'.includes(c)&&(!p||'+-=<>≤≥*(,|:'.includes(p)),q=sm||un?z*.02:z*.2;o.push(gap(q),txt({'-':'−','*':'×'}[c]||c,z),gap(q));p=c;i++;continue}
    if('→↔⇒'.includes(c)){o.push(gap(z*.24),txt(c,z),gap(z*.24));p='=';i++;continue}
    o.push(txt(c,z));if(c===','||c===':')o.push(gap(z*.2));p=c;i++}
  return row(o)}
/* 한 줄에 맞게 글씨를 줄인다 */
const fit=(f,z,w,min)=>{let b=f(z);while(b.w>w&&z>min)b=f(z-=.5);return b};
const put=(b,x,y,c,al)=>{g.fillStyle=c;b.p(al==='mid'?x-b.w/2:al==='end'?x-b.w:x,y)};
/* ── 힌트: 낱말마다 줄을 바꾼다. $수식$ 과 형광펜 말이 섞여 있다 */
const words=(t,m)=>{if(m&&t.includes(m))t=t.replace(m,'\u0001'+m+'\u0002');const o=[];let w=[],on=0,mt=0,b='';const fl=()=>{if(b)w.push([b,mt,on]);b=''},nw=()=>{fl();if(w.length)o.push(w);w=[]};
  for(const c of t){if(c==='$'){fl();mt=!mt}else if(c==='\u0001'){fl();on=1}else if(c==='\u0002'){fl();on=0}else if(c===' '&&!mt)nw();else b+=c}nw();return o};
const flow=(w0,z,mw)=>{const L=[[]];let x=0;const sp=txt(' ',z,HAND).w;for(const w of w0){const B=w.map(([t,m,on])=>({b:m?box(t,z*1.08):txt(t,z,HAND),on})),ww=B.reduce((s,q)=>s+q.b.w,0);if(x&&x+sp+ww>mw){L.push([]);x=0}if(x)x+=sp;let X=x;for(const q of B){L.at(-1).push({...q,x:X});X+=q.b.w}x=X}return{L,w:Math.max(...L.map(l=>l.at(-1).x+l.at(-1).b.w))}};
const hintFit=(t,m)=>{const W0=words(t,m);for(let z=16.5;z>=13;z-=.5){const f=flow(W0,z,109);if(f.w<=109&&f.L.length<=(z>14.5?3:4))return{...f,z}}return null};
const hs=t=>H[t].map((s,k)=>({k,s:s.split(/(?<=요\.) /)[0].replace(/\.$/,''),m:MK[t]?.[k]})).filter(x=>x.m);
/* ── 바탕 그림 */
const BG={
f:`<rect width="158" height="158" fill="#c98a4b"/><rect x="7" y="7" width="144" height="131" rx="17" fill="#2f5149" ${SK}/><path d="M18 120q40-9 74-4M96 26q22-4 40 1" stroke="#fff" stroke-width="9" opacity=".045" stroke-linecap="round" fill="none"/><path d="M0 138.500h158" ${SK}/><rect x="22" y="133" width="24" height="6" rx="2.500" fill="#fffdf2" ${SK}/><rect x="50" y="133" width="17" height="6" rx="2.500" fill="#f8b8a1" ${SK}/><rect x="104" y="129" width="30" height="10" rx="2.500" fill="#8fcbe4" ${SK}/><path d="M104.800 135.500h28.400v3.500h-28.400z" fill="#fff"/><path d="M104 135.500h30" ${SK}/><path transform="translate(20 38) scale(1.1 1)" d="M1 4q15-3 29-1.500T59 2.500" fill="none" stroke="#ffe08a" stroke-width="1.800" stroke-linecap="round"/>`,
h:`<rect width="158" height="158" fill="#f4f9fb"/><path d="${[...Array(14)].map((_,i)=>`M${i*11+11} 0V158M0 ${i*11+11}H158`).join('')}" stroke="#cfe0ea" stroke-width=".8"/><path d="M17 27H143V128L125 146H17z" fill="#e9c9bd" opacity=".55"/><path d="M14 24H141V126L123 143H14z" fill="#ffd9cc"/><path d="M141 126H127q-4 0-4 4V143z" fill="#f3ae99"/>`,
w:`<rect width="158" height="158" fill="#bfe3cd"/><rect x="8" y="114" width="142" height="32" rx="4" fill="#ffd95e" ${SK}/><path d="${[...Array(7)].map((_,i)=>`M${22+i*19} 114.500v9`+(i<6?[1,2,3,4].map(j=>`M${22+i*19+j*3.8} 114.500v4.500`).join(''):'')).join('')}" stroke="${K}" stroke-width="1.200" stroke-linecap="round"/>`};
const pic=async u=>{const m=new Image;m.src=u;await m.decode();return m},im={};
const bg=k=>im[k]||=pic('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 158 158" width="${PX}" height="${PX}">${BG[k]}</svg>`)).catch(e=>{delete im[k];throw e});
const tape=()=>im.t||=pic('st/tape1.webp').catch(()=>null);
/* ── 카드 셋 */
/* 긴 식은 괄호 밖의 마지막 +, - 앞에서 한 번 끊는다 */
const cut=s=>{let n=0,k=0;for(let i=1;i<s.length;i++){if('({'.includes(s[i]))n++;else if(')}'.includes(s[i]))n--;else if(!n&&'+-'.includes(s[i])&&!'=(<>'.includes(s[i-1]))k=i}return k?[s.slice(0,k),s.slice(k)]:[s]};
const cardF=(t,[l,r,u])=>{put(txt('오늘의 공식',16,HAND),20,33,'#ffe08a');let R=[r];if(box(r,12.5).w>128)R=cut(r);const gp=R.length>1?6:9;let k=1,B,h;
  do{B=[fit(z=>box(l,z),22*k,126,9),...(R.length>1?[fit(z=>{const L=R.map(s=>box(s,z));return{w:Math.max(...L.map(b=>b.w)),L}},19*k,122,9)].flatMap(b=>b.L):[fit(z=>box(r,z),21*k,128,9)])];h=B.reduce((s,b)=>s+b.a+b.d,0)+gp*(B.length-1);k-=.04}while(h>(R.length>1?68:66)&&k>.4);
  let y=78.5-h/2;for(const b of B){put(b,79,y+b.a,'#fffdf2','mid');y+=b.a+b.d+gp}
  put(fit(z=>txt(SN[t]+(u?', '+u:''),z,SANS,600),12,128,9.5),79,124.5,'#cfe3d8','mid')};
const cardH=(t,h,f,tp)=>{if(tp)g.drawImage(tp,47,10,64,64*tp.height/tp.width);put(txt(HT[h.k],15,HAND),26,53.5,'#a4442a');const n=f.L.length,lh=n>3?16.3:21,y0=n>3?71.5:n>2?77:n>1?86:94;
  f.L.forEach((l,i)=>{const y=y0+i*lh;let a=null;const on=l.filter(q=>q.on);if(on.length){a=on[0].x;const z=on.at(-1);g.fillStyle='#ffe27a';g.fillRect(26+a-1,y-f.z*.36,z.x+z.b.w-a+2,f.z*.58)}for(const q of l)put(q.b,26+q.x,y,K)});
  put(txt(SN[t]+' 힌트',11.5,SANS,600),26,137,'#7a4434')};
/* 문제 하나가 네모 하나. 너무 많으면 한 덩어리 막대로 */
const cardW=(d,C)=>{put(txt('7일 동안 풀 것',16,HAND),15,30,K);const sum=C.reduce((a,b)=>a+b,0),u=Math.min(9.3,55/Math.max(...C.slice(0,3),1),27/Math.max(...C.slice(3),1)),B=txt('문제',15,HAND),N=txt(String(sum),36,HAND);put(B,144,72,K,'end');put(N,144-B.w-3,72,K,'end');
  const R=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill();g.lineWidth=1.3;g.strokeStyle=K;g.stroke()};
  C.forEach((n,i)=>{const x=22+i*19,f=i?'#fff':'#f58f73';g.fillStyle=f;if(n){if(u<5.5)R(x-6.5,112.4-n*u,13,n*u,Math.min(1.8,n*u/2));else for(let k=0;k<n;k++){g.fillStyle=f;R(x-6.5,112.4-(k+1)*u,13,u-1.9,1.8)}put(txt(String(n),11.5,SANS,700),x,108.5-n*u,K,'mid')}
    put(txt('일월화수목금토'[new Date((d+i)*864e5).getUTCDay()],12,SANS,700),x,139,i?K:'#c0391f','mid')});
  if(!sum)['다시 풀 문제가','아직 없어요'].forEach((t,i)=>put(txt(t,14,HAND),15,92+i*17-4,'#3c5a4a'))};
/* 색 빼기: 1 흐리게, 2 회색 */
const pale=(cv,f)=>{const c=cv.getContext('2d'),m=c.getImageData(0,0,PX,PX),D=m.data,s=f>1?0:.42,l=f>1?.16:.12;for(let i=0;i<D.length;i+=4){const y=D[i]*.3+D[i+1]*.59+D[i+2]*.11;for(let k=0;k<3;k++){const v=y+(D[i+k]-y)*s;D[i+k]=v+(255-v)*l}}c.putImageData(m,0,0)};
const tint=(h,f)=>{if(!f||!h)return h;const v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),y=v[0]*.3+v[1]*.59+v[2]*.11,s=f>1?0:.42,l=f>1?.16:.12;return v.map(a=>{const b=y+(a-y)*s;return Math.round(b+(255-b)*l).toString(16).padStart(2,'0')}).join('')};
/* ── 그날 보일 것 고르기. x = { L:[[유형, 다시 풀 날]], s: 마지막으로 공부한 날, d: 오늘 } */
const BT={f:{c:'ffe08a',b:'',x:'15',y:'15'},h:{c:'a4442a',b:'',x:'22',y:'31'},w:{c:'1c1c1c',b:'ffffff',x:'10',y:'10'}};
const pick=(x,d)=>{const T=[...new Set(x.L.map(i=>i[0]))].sort((a,b)=>types.indexOf(a)-types.indexOf(b)),A=T.length?T:types,n=A.length,q=Math.floor(d/n),t=A[d%n],t2=A[(d+(n>>1))%n],fi=q%F[t].length,HL=hs(t2),h=HL[q%HL.length],C=Array(7).fill(0);
  for(const[,k]of x.L){const i=Math.max(0,k-d);if(i<7)C[i]++}
  const r=x.s?d-x.s:0;return{f:r>6?2:r>2?1:0,L:[{k:'f',id:'f'+t+fi,u:'type/'+t,t:`오늘의 공식, ${SN[t]}${F[t][fi][2]?', '+F[t][fi][2]:''}`,go:()=>cardF(t,F[t][fi])},{k:'h',id:'h'+t2+h.k,u:'type/'+t2,t:`${SN[t2]} 힌트, ${h.s.replace(/[$\\{}]/g,'')}`,go:tp=>cardH(t2,h,hintFit(h.s,h.m)||flow(words(h.s,h.m),13,109),tp)},{k:'w',id:'w'+d%7+C.join('.'),u:'due',t:`7일 동안 다시 풀 것 ${C.reduce((a,b)=>a+b,0)}문제, 오늘 ${C[0]}문제`,go:()=>cardW(d,C)}]}};
const paint=async(c,f)=>{const cv=document.createElement('canvas');cv.width=cv.height=PX;const b=await bg(c.k),tp=c.k==='h'?await tape():null;g=cv.getContext('2d');g.drawImage(b,0,0,PX,PX);g.scale(PX/W,PX/W);g.textBaseline='alphabetic';c.go(tp);if(f)pale(cv,f);return cv.toDataURL('image/png').split(',')[1]};
const fonts=()=>{const t='가오늘의공식힌트문제먼저볼것쓸방법조심할곳0123456789abxyαβω²=+−×()≤≥√∪∩⊂∘→⇒'+Object.values(SN).join('')+Object.values(H).flat().join('')+Object.values(F).flat(2).join('');return Promise.race([Promise.all([`20px UNZ`,`600 12px "IBM Plex Sans KR"`,`700 12px "IBM Plex Sans KR"`,`400 20px "STIX Two Text"`].map(f=>document.fonts.load(f,t).catch(()=>0))),new Promise(r=>setTimeout(r,6000))])};
async function make(x,days=DAYS){await fonts();const o={},images={},name={};let no=0,last=[];
  for(let i=0;i<days;i++){const p=pick(x,x.d+i),A=[];for(const c of p.L){const k=c.id+'-'+p.f;if(!name[k]){const nm='c'+no++;images[nm]=await paint(c,p.f);name[k]=nm;await new Promise(r=>setTimeout(r))}A.push({i:name[k],u:c.u,t:c.t,...BT[c.k],c:tint(BT[c.k].c,p.f),b:tint(BT[c.k].b,p.f)})}o[new Date((x.d+i)*864e5).toISOString().slice(0,10)]=A;last=A}
  return{json:JSON.stringify({days:o,late:last.slice(0,2)}),images}}
/* ── 앱에 넘기기: 오답이나 날짜가 바뀌었을 때만, 손을 뗀 뒤 천천히 */
let wt,busy=0,again=null;const KEY='odap-widget';
const run=async(N,x)=>{const key=[VER,x.d,x.s,JSON.stringify(x.L)].join('|');try{if(localStorage.getItem(KEY)===key)return}catch(e){}if(busy){again=[N,x];return}busy=1;try{await N.setWidget(await make(x));try{localStorage.setItem(KEY,key)}catch(e){}}catch(e){console.warn('위젯',e)}busy=0;if(again){const a=again;again=null;run(...a)}};
return{send:(N,x)=>{clearTimeout(wt);wt=setTimeout(()=>run(N,x()),2000)},make,hs,hintFit,cardF,cardH,cardW,paint,fonts,BT}})();
