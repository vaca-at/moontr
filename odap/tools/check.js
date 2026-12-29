// 비슷한 문제의 답을 따로 계산한 값과 견주기: node odap/tools/check.js [씨 몇 개]
global.window={};require('../math.js');const{ten,T}=window.MA,G=window.MA.G,N=+process.argv[2]||150;let n=0,bad={},dup=0,same=0;
for(const t in G)for(let s=0;s<N;s++){const X=ten(t,'s'+s);if(new Set(X.map(x=>x.q)).size<10)same++;for(const x of X){n++;const k=x.k(),e=m=>{(bad[t+' '+m]||=[]).push(x.q+' 답 '+x.v+' 계산 '+k)};
 if(!(Math.abs(k-x.v)<2e-3))e('답 다름');if(x.c.length!==5||new Set(x.c).size!==5||x.c[x.a-1]!==x.v)e('보기');const dg=z=>z.replace(/<[^>]*>/g,'').replace(/[^0-9]/g,'');for(const z of[x.q,...x.s])if(dg(T(z))!==z.replace(/[^0-9]/g,''))e('숫자가 사라짐');const h=T(x.q)+x.s.map(T).join('');if(/undefined|NaN|\\|\$|[+−] [+−]|\{|\}/.test(h.replace(/<[^>]*>/g,'').replace(/\{[1-9, …]*\}/g,'')))e('글자 '+h.replace(/<[^>]*>/g,'').slice(0,0))}}
console.log(n+'문제, 열 문제 안에서 겹친 묶음 '+same);for(const k in bad)console.log(k,bad[k].length,bad[k][0]);
if(process.argv[3])for(const t in G)for(const x of ten(t,'보기'))console.log(t,x.no,T(x.q).replace(/<[^>]*>/g,''),'|',x.c.join(' '),'| 답',x.v,'|',x.s.map(s=>T(s).replace(/<[^>]*>/g,'')).join(' / '));
