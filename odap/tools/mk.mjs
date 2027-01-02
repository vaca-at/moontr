// 올리기 전에 한 번: node odap/tools/mk.mjs → index.html 의 파일 주소에 판 번호(?v=)를 붙이고 sw.js 를 만들어요
import {readdirSync,readFileSync as R,writeFileSync as W} from 'node:fs';import {createHash} from 'node:crypto';
const D=import.meta.dirname+'/../',h=b=>createHash('sha256').update(b).digest('hex').slice(0,8),J=['style.css','math.js','data.js','widget.js','app.js','login.js'];
let t=R(D+'index.html','utf8');for(const f of J)t=t.replace(new RegExp(`((?:src|href)=")${f.replace('.','\\.')}(?:\\?v=\\w+)?"`),`$1${f}?v=${h(R(D+f))}"`);W(D+'index.html',t);
const V=f=>f+'?v='+h(R(D+f)),L=['./',V('app.js'),...J.filter(f=>f!=='app.js').map(V),'favicon.png','icon-180.png','pv/h1.webp','pv/h2.webp','pv/h3.webp','pv/h4.webp','pv/h5.webp',...readdirSync(D+'st').filter(f=>f.endsWith('.webp')).map(f=>'st/'+f),'privacy.html','/help.js','/maum/UNZ.woff2'];
const all=h(L.map(f=>f.startsWith('/')||f==='./'?f:R(D+f.split('?')[0])).reduce((a,b)=>a+h(b),h(t)));
W(D+'sw.js','/* 만들어진 파일이에요. 원본은 tools/sw.src.js, 만드는 법은 node odap/tools/mk.mjs */\n'+R(D+'tools/sw.src.js','utf8').replace('/*V*/',all).replace('/*L*/',()=>JSON.stringify(L)));console.log('판',all,L.length,'개')
