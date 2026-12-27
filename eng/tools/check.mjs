// 학습지 내용 검사: node eng/tools/check.mjs
import {readFileSync} from 'node:fs';import vm from 'node:vm';
const c={window:{},matchMedia:()=>({matches:false}),console};vm.createContext(c);for(const f of['art.js','data.js'])vm.runInContext(readFileSync(new URL('../'+f,import.meta.url),'utf8'),c);
const{I}=c.window.ART,{TP,KO}=c.window.ENG,bad=[],pic=(p,w)=>I[p]||bad.push(w+' 그림 없음 '+p);let n=0,letters='';
const calc=t=>{t=t.replace(/−/g,'-').replace(/×/g,'*').replace(/÷/g,'/');if(!/^[-\d+*/ ()]+$/.test(t))return NaN;return vm.runInNewContext(t)};
for(const g in TP){const ids=new Set;if(TP[g].length!=10)bad.push(g+' 주제 수');for(const x of TP[g]){const k=g+'.'+x.id;if(ids.has(x.id))bad.push(k+' 겹침');ids.add(x.id);n+=g=='12'?7:6;pic(x.p,k);letters+=x.a||'';
x.h[1].forEach(w=>{if(!/\[[a-z]+\]/.test(w))bad.push(k+' '+w);const p=w.replace(/[\[\]]/g,'');if(!KO[p])bad.push(k+' 뜻 없음 '+p)});pic(x.h[2],k);pic(x.v[2],k);
const[,en,,t,o,p]=x.s;if(!new RegExp('\\b'+t+'\\b').test(en)||!o.includes(t))bad.push(k+' 문장 '+t);pic(p,k);
x.r[3].forEach(i=>x.r[1][i]||bad.push(k+' 읽기 답'));pic(x.r[4],k);if(!x.r[5])bad.push(k+' 읽기 뜻');
const e=calc(x.m[1]);if(e!==x.m[3])bad.push(k+' 셈 '+x.m[1]+' ≠ '+x.m[3]);pic(x.m[5],k)}}
if([...letters].sort().join('')!='ABCDEFGHIJKLMNOPQRSTUVWXYZ')bad.push('알파벳 '+letters);
console.log('학습지',n,'장, 그림',Object.keys(I).length,'가지, 고칠 것',bad.length,'\n'+bad.join('\n'));process.exit(bad.length?1:0)
