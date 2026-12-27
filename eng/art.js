/* 영어한장 그림 (tools/art.py 가 만든 파일): I = 낱말 그림, pose = 인사하는 선생님. 모두 새로 그린 그림이에요 */
window.ART=(()=>{
const HU={girl:1,boy:1};
const K='#3b2417';
const hand=(c,d)=>`<g fill="${c}" stroke="${d}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M-30 6q-34-12-42-34-2-16 12-14 14 6 32 18z"/><path d="M-33-10l-10-58q-1-15 12-16 12 0 14 14l7 40 1-56q1-16 14-16t14 16l1 56 11-50q4-14 16-11 12 4 9 18l-13 60 14-22q8-11 17-4 8 7 2 18l-24 48q-12 26-42 26-34 0-40-32z"/></g>`;
const mouth=(x,y,o,w,s)=>{const W=(o>.05?26+18*w+6*o:34)*s,H=(o*46)*s;return o<.06?`<path d="M${x-W} ${y-4}Q${x} ${y+30*s} ${x+W} ${y-4}" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/>`:`<clipPath id="mc"><path d="M${x-W} ${y-6}Q${x} ${y+2} ${x+W} ${y-6}Q${x+W*.86} ${y+H+14} ${x} ${y+H+16}T${x-W} ${y-6}z"/></clipPath><g clip-path="url(#mc)"><rect x="${x-80}" y="${y-20}" width="160" height="120" fill="#8f2323"/><ellipse cx="${x}" cy="${y+H+16}" rx="${W*.7}" ry="${12+H*.3}" fill="#f0757a"/><rect x="${x-W*.8}" y="${y-12}" width="${W*1.6}" height="${12+H*.12}" rx="5" fill="#fff"/></g><path d="M${x-W} ${y-6}Q${x} ${y+2} ${x+W} ${y-6}Q${x+W*.86} ${y+H+14} ${x} ${y+H+16}T${x-W} ${y-6}z" fill="none" stroke="${K}" stroke-width="7" stroke-linejoin="round"/>`};
const eye=(x,y,b)=>b<.25?`<path d="M${x-20} ${y}q20 14 40 0" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/>`:`<g transform="translate(${x} ${y}) scale(1 ${b})"><ellipse rx="19" ry="25" fill="${K}"/><circle cx="-6" cy="-9" r="8" fill="#fff"/><circle cx="7" cy="9" r="4" fill="#fff"/></g>`;
const set=(l,r,top,y)=>`<path d="M${l} ${y}Q${l-6} ${top} 640 ${top}T${r} ${y}" fill="none" stroke="${K}" stroke-width="25"/><path d="M${l} ${y}Q${l-6} ${top} 640 ${top}T${r} ${y}" fill="none" stroke="#fff" stroke-width="13"/>`;
const cups=(l,r,y)=>`<g stroke="${K}" stroke-width="7"><rect x="${l-24}" y="${y-40}" width="44" height="82" rx="20" fill="#ffc93c"/><rect x="${r-20}" y="${y-40}" width="44" height="82" rx="20" fill="#ffc93c"/></g>`,mic=(l,y,x2,y2)=>`<path d="M${l} ${y+38}Q${l+4} ${y2+14} ${x2} ${y2}" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/><ellipse cx="${x2+6}" cy="${y2}" rx="17" ry="12" fill="${K}"/>`;
const body=(c,d)=>`<path d="M392 760q4-168 150-196h196q146 28 150 196z" fill="${c}" stroke="${K}" stroke-width="8"/><path d="M566 562q74 84 148 0l22 6-46 192H590l-46-192z" fill="#fff" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M640 640v90" stroke="#d9dfe0" stroke-width="5"/><circle cx="640" cy="664" r="6" fill="#b9c4c4"/><circle cx="640" cy="704" r="6" fill="#b9c4c4"/><path d="M430 760q8-80 44-120M850 760q-8-80-44-120" stroke="${d}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
const arm=(a,h,c,d,hc,hd)=>`<g transform="translate(46 0) rotate(${h} 850 690)"><path d="M826 742q-14-70 22-150l62-116" fill="none" stroke="${K}" stroke-width="86" stroke-linecap="round" stroke-linejoin="round"/><path d="M826 742q-14-70 22-150l62-116" fill="none" stroke="${c}" stroke-width="70" stroke-linecap="round" stroke-linejoin="round"/><path d="M876 498l62 34" stroke="${d}" stroke-width="9" stroke-linecap="round"/><g transform="translate(922 442) rotate(${a+14}) scale(1.12)">${hand(hc,hd)}</g></g>`;
const who={
girl:(b,m,look,br)=>`<path d="M640 128c-150 0-204 100-198 236 4 96-26 142-46 170 60 34 150 30 244 30s184 4 244-30c-20-28-50-74-46-170 6-136-48-236-198-236z" fill="#6b3f28" stroke="${K}" stroke-width="8"/><path d="M596 470h88v92l22 6q-22 58-66 66-44-8-66-66l22-6z" fill="#efb68c" stroke="${K}" stroke-width="7"/><path d="M640 176c-112 0-148 72-148 158 0 104 66 170 148 170s148-66 148-170c0-86-36-158-148-158z" fill="#fbd0aa" stroke="${K}" stroke-width="8"/><path d="M484 344c0-104 40-182 156-182s156 78 156 182c-40-18-74-50-96-92-34 54-112 88-216 92z" fill="#7a4a30" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M560 210q50-26 110-12" stroke="#a06a48" stroke-width="10" fill="none" stroke-linecap="round"/><ellipse cx="540" cy="412" rx="27" ry="16" fill="#f79a86" opacity=".75"/><ellipse cx="740" cy="412" rx="27" ry="16" fill="#f79a86" opacity=".75"/>${eye(580+look,364,b)}${eye(700+look,364,b)}<path d="M556 ${318-br}q22-14 46-4M678 ${314-br}q24-10 46 4" stroke="${K}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M634 396q8 8 15 0" stroke="#c9825b" stroke-width="7" fill="none" stroke-linecap="round"/>${m(640,430,1)}${set(478,802,122,330)}${cups(478,802,352)}${mic(478,352,560,462)}`,
};
/* 스티커: 같은 그림을 흰색으로 굵게 한 번 깔고 그 위에 그려요 */
const wh=s=>s.replace(/fill="(?!none)[^"]*"/g,'fill="#fff"').replace(/stroke="[^"]*"/g,'stroke="#fff"').replace(/stroke-width="([\d.]+)"/g,(m,n)=>`stroke-width="${+n+22}"`).replace(/opacity="[^"]*"/g,'').replace(/<g clip-path[\s\S]*?<\/g>/g,'').replace(/<clipPath[\s\S]*?<\/clipPath>/g,'');

const st=(w=8)=>'stroke="'+K+'" stroke-width="'+w+'" stroke-linejoin="round"';
const both=(b,l,r,y)=>eye(l,y,b)+eye(r,y,b),blush=(l,r,y)=>'<ellipse cx="'+l+'" cy="'+y+'" rx="24" ry="14" fill="#f79a86" opacity=".7"/><ellipse cx="'+r+'" cy="'+y+'" rx="24" ry="14" fill="#f79a86" opacity=".7"/>';
const brow=(l,r,y)=>'<path d="M'+(l-22)+' '+(y+4)+'q22-14 44 0M'+(r-22)+' '+(y+4)+'q22-14 44 0" fill="none" stroke="'+K+'" stroke-width="8" stroke-linecap="round"/>';
const gear=(l,r,top,y,mx,my)=>set(l,r,top,y-22)+cups(l,r,y)+mic(l,y,mx,my);
const neck=c=>'<path d="M566 470h148l14 96q-34 66-88 74-54-8-88-74z" fill="'+c+'" '+st(7)+'/>';
const wsk='<path d="M536 430l-66-12M536 454l-66 8M744 430l66-12M744 454l66 8" fill="none" stroke="'+K+'" stroke-width="6" stroke-linecap="round"/>';
Object.assign(who,{
boy:(b,m)=>'<circle cx="490" cy="368" r="30" fill="#e9b088" '+st()+'/><circle cx="790" cy="368" r="30" fill="#e9b088" '+st()+'/><path d="M596 470h88v92l22 6q-22 58-66 66-44-8-66-66l22-6z" fill="#dca377" '+st(7)+'/><path d="M640 180c-112 0-150 70-150 156 0 112 64 180 150 180s150-68 150-180c0-86-38-156-150-156z" fill="#f3c199" '+st()+'/><path d="M482 336c-24-92 18-186 110-206 34-26 92-22 122 2 74 14 108 104 84 204-14-24-24-50-28-78-46 6-86-2-118-22-26 26-72 40-128 36-18 20-32 40-42 64z" fill="#2d2a2e" '+st(7)+'/><path d="M560 172q40-26 88-16" stroke="#5d5862" stroke-width="10" fill="none" stroke-linecap="round"/>'+blush(536,744,424)+both(b,580,700,366)+'<g fill="none" stroke="'+K+'" stroke-width="8"><circle cx="580" cy="366" r="43"/><circle cx="700" cy="366" r="43"/><path d="M623 360q17-10 34 0"/></g><path d="M632 408q8 9 17 0" stroke="#b9764c" stroke-width="7" fill="none" stroke-linecap="round"/>'+m(640,444,1)+gear(478,802,118,356,556,474),
otter:(b,m)=>neck('#f3dcc0')+'<g fill="#8d5c3c" '+st()+'><circle cx="482" cy="214" r="38"/><circle cx="798" cy="214" r="38"/></g><circle cx="482" cy="216" r="17" fill="#5b3a26"/><circle cx="798" cy="216" r="17" fill="#5b3a26"/><path d="M640 158c-132 0-204 72-206 180-2 74 26 132 72 166 36 28 84 38 134 38s98-10 134-38c46-34 74-92 72-166-2-108-74-180-206-180z" fill="#8d5c3c" '+st()+'/><path d="M640 366c-34-26-98-20-122 22-26 48 2 106 48 130 22 10 48 14 74 14s52-4 74-14c46-24 74-82 48-130-24-42-88-48-122-22z" fill="#f3dcc0"/><path d="M584 186q56-18 112 0" stroke="#b98058" stroke-width="12" fill="none" stroke-linecap="round"/>'+brow(552,728,274)+both(b,552,728,326)+blush(494,786,384)+'<path d="M598 376q42-20 84 0 2 30-42 44-44-14-42-44z" fill="'+K+'"/><ellipse cx="622" cy="381" rx="10" ry="5" fill="#fff" opacity=".8"/>'+wsk+m(640,456,.82)+gear(438,842,142,346,540,488),
rac:(b,m)=>neck('#efe2d0')+'<g fill="#a58a70" '+st()+'><path d="M462 262q-42-128 14-136 56 0 112 70zM818 262q42-128-14-136-56 0-112 70z"/></g><path d="M480 226q-18-64 6-68 28 4 56 40zM800 226q18-64-6-68-28 4-56 40z" fill="#4a3a32"/><path d="M640 158c-112 0-184 62-198 152-8 40-34 58-54 88 32 2 50 10 58 24 28 72 98 120 194 120s166-48 194-120c8-14 26-22 58-24-20-30-46-48-54-88-14-90-86-152-198-152z" fill="#a58a70" '+st()+'/><path d="M640 262c-40-16-128-20-176 34-10 34-30 58-46 86 26 6 40 14 48 30 32 70 96 114 174 114s142-44 174-114c8-16 22-24 48-30-16-28-36-52-46-86-48-54-136-50-176-34z" fill="#efe2d0"/><path d="M604 306c-50-26-116 0-132 58-6 34 24 58 64 46 44-14 78-52 68-104zM676 306c50-26 116 0 132 58 6 34-24 58-64 46-44-14-78-52-68-104z" fill="#4a3a32"/><ellipse cx="552" cy="350" rx="29" ry="35" fill="#fff"/><ellipse cx="728" cy="350" rx="29" ry="35" fill="#fff"/><path d="M590 186q50-16 100 0" stroke="#c9ae92" stroke-width="12" fill="none" stroke-linecap="round"/>'+both(b,552,728,350)+blush(498,782,438)+'<path d="M612 402q28-16 56 0 2 24-28 34-30-10-28-34z" fill="'+K+'"/><ellipse cx="628" cy="406" rx="8" ry="4" fill="#fff" opacity=".8"/>'+m(640,462,.8)+gear(436,844,142,344,546,492),
lamb:(b,m)=>{const C=[];for(let i=0;i<11;i++){const t=(160+i*22)*Math.PI/180;C.push([640+166*Math.cos(t),316+160*Math.sin(t)])}const c=(w,x)=>'<g fill="#fff8ea" '+x+'>'+C.map(q=>'<circle cx="'+q[0].toFixed(0)+'" cy="'+q[1].toFixed(0)+'" r="'+w+'"/>').join('')+'</g>';return neck('#f8dfc8')+c(54,st(16))+c(54,'')+'<circle cx="640" cy="320" r="170" fill="#fff8ea"/><path d="M498 356q-88-36-118 22 34 56 124 28zM782 356q88-36 118 22-34 56-124 28z" fill="#f8dfc8" '+st()+'/><path d="M640 236c-98 0-148 62-148 152 0 98 62 154 148 154s148-56 148-154c0-90-50-152-148-152z" fill="#f8dfc8" '+st()+'/><path d="M500 312c-22-60 40-94 78-70 18-40 90-44 114-4 46-22 104 16 86 70-26 24-56 18-72-2-22 26-58 24-74 2-20 22-58 22-72-2-18 20-42 20-60 6z" fill="#fff8ea" '+st(7)+'/><path d="M560 262q12-14 30-8M690 256q16-6 28 6" stroke="#e2d3b8" stroke-width="8" fill="none" stroke-linecap="round"/>'+both(b,578,702,374)+blush(534,746,428)+'<path d="M616 416q24 18 48 0M640 426v16" stroke="'+K+'" stroke-width="8" fill="none" stroke-linecap="round"/>'+m(640,466,.75)+gear(466,814,120,350,548,488)}
});
const T={girl:['#e2572b','#b53f1b','#fbd0aa',K],boy:['#2f5d8c','#20446a','#f3c199',K],otter:['#f0b429','#b98213','#8d5c3c',K],rac:['#4c8a57','#33663d','#4a3a32',K],hog:['#d6503d','#a43526','#f0c9a0',K],seal:['#1f7f8c','#155f69','#cfd9df',K],lamb:['#b13e63','#852a47','#f8dfc8',K]};
const pose=(k,t,o,wv,id)=>{const c=T[k],a=Math.sin(t*12.5)*20*wv,h=Math.sin(t*12.5-.6)*4*wv,b=(t%3.4)<.13?0:1,m=(X,Y,s)=>mouth(X,Y,o,.45,s).replaceAll('mc','mc'+id),s=body(c[0],c[1])+(HU[k]?'<g transform="translate(46 0)">'+arm(a,h,...c)+'</g>':'')+'<g transform="rotate('+(Math.sin(t*1.3)*2.5+(HU[k]?0:Math.sin(t*7)*5*wv))+' 640 540) translate(0 '+(k=='girl'||k=='boy'?0:26)+')">'+who[k](b,m,0,o*5)+'</g>';return '<g transform="translate(0 '+(Math.sin(t*2.2)*4+12)+')">'+wh(s)+s+'</g>'};

const dot=(x,y,r=1.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#222" stroke="none"/>`;
const num=t=>`<text x="24" y="37" text-anchor="middle" font-size="36" font-family="Andika" fill="#fff" stroke-width="1.6">${t}</text>`;
const I={
hat:'<path d="M12 33l3-17q9-6 18 0l3 17"/><path d="M4 32q20 11 40 0-3-3-8-3M4 32q3-3 8-3M13 27q11 5 22 0"/>',
bag:'<path d="M18 14v-4q0-4 6-4t6 4v4"/><rect x="11" y="14" width="26" height="28" rx="7"/><rect x="16" y="27" width="16" height="10" rx="2"/><path d="M16 31h16M20 20h8"/>',
map:'<path d="M5 12l12-4 14 4 12-4v28l-12 4-14-4-12 4zM17 8v28M31 12v28"/><path d="M9 29q6-8 12-4t13-5" stroke-dasharray="2 3.4"/><path d="M34 14l5 5m0-5l-5 5"/>',
sun:'<circle cx="24" cy="24" r="9"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4"/>',
cup:'<path d="M34 19h4q5 0 5 5t-10 8"/><path d="M9 14h26v18q0 8-8 8H17q-8 0-8-8z"/><path d="M17 4q-3 3 0 6M26 4q-3 3 0 6"/>',
ball:'<circle cx="24" cy="24" r="18"/><path d="M24 6v36M6 24h36M11 11q12 13 0 26M37 11q-12 13 0 26"/>',
apple:'<path d="M24 15q-5-5-11-2-8 5-5 16 4 13 11 13 3 0 5-2 2 2 5 2 7 0 11-13 3-11-5-16-6-3-11 2z"/><path d="M24 15q0-6 3-9M28 8q5-5 9-1-4 5-9 1z"/>',
egg:'<path d="M24 5c9 0 15 14 15 22s-6 15-15 15S9 35 9 27 15 5 24 5z"/><path d="M15 27q1-8 5-13"/>',
cat:'<path d="M9 20V7l9 6h12l9-6v13q3 20-15 21Q6 40 9 20z"/>'+dot(18,23)+dot(30,23)+'<path d="M22 29h4l-2 2zM24 31q-3 4-6 1M24 31q3 4 6 1M3 27l8 1M3 33l8-2M45 27l-8 1M45 33l-8-2"/>',
dog:'<path d="M13 12q11-6 22 0 4 8 2 18-3 11-13 11T11 30Q9 20 13 12z"/><path d="M13 12q-9 0-9 14 5 4 8-3M35 12q9 0 9 14-5 4-8-3"/>'+dot(19,21)+dot(29,21)+'<ellipse cx="24" cy="28" rx="3.6" ry="2.6" fill="#222"/><path d="M24 31v2q-4 4-7 0M24 33q4 4 7 0"/>',
fish:'<path d="M5 24q14-18 29 0 4-6 9-9-2 9 0 18-5-3-9-9-15 18-29 0z"/>'+dot(13,21)+'<path d="M20 17q5 7 0 14"/>',
gift:'<rect x="8" y="20" width="32" height="22"/><rect x="5" y="13" width="38" height="8"/><path d="M24 13v29M24 13Q11 13 14 6t10 7Q32 0 34 6t-10 7"/>',
igloo:'<path d="M4 38q0-26 20-26t20 26z"/><path d="M8 26h9M31 26h9M14 18h20M24 12v12"/><path d="M17 38v-6q0-7 7-7t7 7v6z"/>',
jar:'<path d="M16 11q-6 4-6 10v16q0 6 6 6h16q6 0 6-6V21q0-6-6-10z"/><rect x="14" y="5" width="20" height="6" rx="2"/><path d="M10 26h28M10 35h28"/>',
kite:'<path d="M24 3l13 15-13 18L11 18zM24 3v33M11 18h26M24 36q-6 4 0 6t-3 4"/>',
leaf:'<path d="M12 36Q2 12 41 7q2 36-29 29z"/><path d="M6 43L31 17M18 31v-9M18 31h9"/>',
moon:'<path d="M30 5A19.500 19.500 0 1 0 43 30 16 16 0 0 1 30 5z"/><path d="M39 8v6M36 11h6"/>',
net:'<path d="M5 15q3 20 13 20t13-20"/><ellipse cx="18" cy="14" rx="13" ry="8"/><path d="M28 23l15 21M10 21l12 12M26 21L14 33M16 22l9 8M21 22l-10 7"/>',
orange:'<circle cx="24" cy="27" r="16"/><path d="M24 11q0-4 2-6M27 9q6-5 11 0-6 5-11 0z"/>'+dot(18,25,.9)+dot(24,32,.9)+dot(31,27,.9)+dot(26,22,.9),
pear:'<path d="M24 12q5 0 6 7 1 4 5 8 4 6 0 11-4 5-11 5t-11-5q-4-5 0-11 4-4 5-8 1-7 6-7z"/><path d="M24 12q0-5 3-8"/>',
queen:'<path d="M13 18q-6 8-6 25M35 18q6 8 6 25"/><path d="M13 18v9q0 12 11 12t11-12v-9z"/><path d="M13 18L10 5l8 6 6-8 6 8 8-6-3 13z"/>'+dot(19,25)+dot(29,25)+'<path d="M20 32q4 3 8 0"/>',
robot:'<path d="M24 4v5"/><rect x="12" y="9" width="24" height="16" rx="3"/><rect x="14" y="28" width="20" height="13" rx="2"/><path d="M14 31H7v7M34 31h7v7M19 41v4M29 41v4M20 21h8M24 25v3"/>'+dot(19,15,2)+dot(29,15,2)+dot(24,4,2),
tree:'<path d="M21 44V30h6v14z"/><path d="M24 4q9 0 10 8 8 2 6 10-2 9-16 9T8 22q-2-8 6-10 1-8 10-8z"/>',
umbrella:'<path d="M4 26q2-19 20-19t20 19q-5-4-10 0-5-4-10 0-5-4-10 0-5-4-10 0zM24 3v4M24 26v13q0 5-5 5t-5-4"/>',
van:'<path d="M4 35V13h24l8 10 8 3v9zM28 13v10h8M9 17h7v6H9zM19 17h6v6h-6z"/><circle cx="13" cy="36" r="4.500"/><circle cx="34" cy="36" r="4.500"/>',
wind:'<path fill="none" d="M4 18h24q7 0 7-6t-6-5-4 5M4 26h33q7 0 7 6t-6 5-4-5M4 34h18q5 0 5 5t-5 4"/>',
box:'<path d="M6 16l18-8 18 8v20l-18 8-18-8zM6 16l18 8 18-8M24 24v20M15 12l18 8"/>',
'yo-yo':'<path fill="none" d="M34 30V9q0-5 4-5t4 4-5 3"/><circle cx="20" cy="30" r="14"/><circle cx="20" cy="30" r="5"/>',
zigzag:'<path fill="none" d="M4 33l8-18 8 18 8-18 8 18 8-18" stroke-width="3"/>',
rock:'<path d="M5 38l5-16 12-10 13 6 8 20zM22 12l-3 12 10 14M19 24l-9-2M35 18l-10 14"/>',
ground:'<path d="M3 27h42v15H3z"/><path d="M24 27v-9M24 19q-9 1-10-8 9 0 10 8zM24 17q0-9 10-9 0 9-10 9z"/><path d="M10 33h4M22 32h3M33 34h4M15 38h3M28 38h3"/>',
footprint:'<path id="f" d="M9 5q8-3 10 6 0 6-2 11h-8Q3 9 9 5zM9 26h8q2 8-3 9t-5-9z"/><path d="M29 14q8-3 10 6 0 6-2 11h-8q-6-13 0-17zM29 35h8q2 8-3 9t-5-9z"/>',
rain:'<path d="M12 27q-8 0-8-7t8-7q3-8 12-8t11 8q9 0 9 7t-8 7z"/><path d="M13 33l-3 7M22 33l-3 7M31 33l-3 7M40 33l-3 7"/>',
spaceship:'<path d="M14 25l-7 8v9l8-6M34 25l7 8v9l-8-6M19 36l5 9 5-9"/><path d="M24 3q10 8 10 22v11H14V25Q14 11 24 3z"/><circle cx="24" cy="20" r="4.500"/>',
earth:'<circle cx="24" cy="24" r="18"/><path d="M9 14q8 1 9 6t6 5-1 7-4 9M29 7q-4 6 2 8t9 1M33 25q5 0 8 4-3 6-7 8-3-6-1-12z"/>',
pen:'<path d="M7 41l3-11L32 8l8 8-22 22zM10 30l8 8M28 12l8 8"/>',
bed:'<path d="M5 26h13v8H5zM18 34V22h20q5 0 5 5v7z"/><path d="M5 11v29M43 34v6"/><rect x="7" y="19" width="10" height="7" rx="3"/>',
pin:'<path d="M24 26v18"/><path d="M16 6h16l-3 12q7 3 7 8H12q0-5 7-8z"/>',
pig:'<path d="M9 14L8 5l9 4M39 14l1-9-9 4"/><circle cx="24" cy="25" r="17"/><ellipse cx="24" cy="30" rx="8" ry="6"/>'+dot(21,30,1.4)+dot(27,30,1.4)+dot(16,21)+dot(32,21),
pot:'<path d="M8 24H3v5h5M40 24h5v5h-5"/><path d="M8 19h32v15q0 7-8 7H16q-8 0-8-7z"/><path d="M8 19q3-7 16-7t16 7z"/><circle cx="24" cy="9.500" r="2.500"/>',
bug:'<path d="M18 9l-4-5M30 9l4-5M10 23l-6-3M9 30H3M12 37l-6 4M38 23l6-3M39 30h6M36 37l6 4"/><path d="M16 17q0-10 8-10t8 10z"/><circle cx="24" cy="29" r="14"/><path d="M24 15v28"/>'+dot(17,25,2)+dot(31,25,2)+dot(17,34,2)+dot(31,34,2),
bus:'<rect x="4" y="9" width="40" height="27" rx="4"/><path d="M4 26h40M8 14h7v7H8zM19 14h7v7h-7zM31 14h9v12h-9z"/><circle cx="14" cy="37" r="4.500"/><circle cx="34" cy="37" r="4.500"/>',
jump:'<path fill="none" d="M24 15v14M24 19L12 10M24 19l12-9M24 29l-10 4 4 9M24 29l10 4-4 9"/><circle cx="24" cy="9" r="6"/><path fill="none" d="M8 46h8M32 46h8"/>',
run:'<path fill="none" d="M29 15l-6 14M28 19l8 6 6-5M28 19l-10 1-5 8M23 29l9 5-2 11M23 29l-6 8H7M3 20h7M2 27h6"/><circle cx="31" cy="9" r="6"/>',
kick:'<path fill="none" d="M17 15v15M17 19L7 26M17 19l11 4M17 30l-3 15M17 30l15 4"/><circle cx="17" cy="9" r="6"/><circle cx="40" cy="30" r="5.500"/><path fill="none" d="M37 40l5 3M44 38l3 2"/>',
throw:'<path fill="none" d="M17 18v14M17 22l12-10M17 22L8 30M17 32l-7 13M17 32l8 13M27 4l3 2M25 9l3 1"/><circle cx="17" cy="12" r="6"/><circle cx="38" cy="9" r="5.500"/>',
sing:'<circle cx="19" cy="27" r="16"/>'+dot(13,23)+dot(25,23)+'<ellipse cx="19" cy="34" rx="4.500" ry="5.500"/><path fill="none" d="M37 20V7l8-3v12"/><circle cx="35" cy="20" r="2.500" fill="#222"/><circle cx="43" cy="16" r="2.500" fill="#222"/>',
read:'<circle cx="24" cy="13" r="9"/><path fill="none" d="M20 14h1M27 14h1M22 18h4"/><path d="M5 25l19 5 19-5v15l-19 5-19-5zM24 30v15"/><path fill="none" d="M10 31l9 2.500M10 35l9 2.500M38 31l-9 2.500M38 35l-9 2.500"/>',
spoon:'<ellipse cx="24" cy="13" rx="8" ry="10"/><path d="M22 23h4l1 20q-3 4-6 0z"/><path fill="none" d="M20 9q-2 4 0 7"/>',
boot:'<path d="M14 5h16v22q12 1 13 9v5H14z"/><path d="M14 36h29M14 11h16"/>',
clock:'<circle cx="24" cy="24" r="18"/><path d="M24 13v11l8 5"/>'
};
const N={girl:'Sunny',boy:'Danny',otter:'Ollie',rac:'Ricky',lamb:'Lulu'},BG={girl:'#ffd9c7',boy:'#cfe1f3',otter:'#fff0bf',rac:'#d6ead4',lamb:'#f7d3df'},PI={girl:1.05,boy:.75,otter:1.3,rac:1.1,lamb:1.35};
const VB=k=>HU[k]?'366 60 800 690':'360 60 560 690';
const big=(k,id)=>'<svg class="tv" data-k="'+k+'" data-n="'+id+'" viewBox="'+VB(k)+'" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+pose(k,1,.3,0,id)+'</svg>';
const face=(k,id)=>'<svg viewBox="380 84 520 520" style="background:'+BG[k]+'" aria-hidden="true"><g transform="translate(0 '+(HU[k]?26:0)+')">'+pose(k,1,.3,0,id)+'</g></svg>';
const CL={hat:'#f0a23c',map:'#fff0bf',cup:'#8cc9e8',ball:'#f0803c',bag:'#e2572b',cat:'#f5b95f',sun:'#ffd23f',moon:'#ffe07a',wind:'#fff',pen:'#ffc93c',footprint:'#b9c6d6',spaceship:'#ff8a6b',earth:'#6db8e8',rock:'#aeb6c4',ground:'#b98a5a',apple:'#e5483a',egg:'#ffe3bd',orange:'#ff9f3a',bed:'#8cc9e8',kite:'#e2572b',box:'#d9a066',gift:'#f59b7c',rain:'#cfe1f3'};
Object.assign(CL,{dog:'#d9a066',bug:'#e5483a',bus:'#ffc93c',umbrella:'#e2572b',tree:'#5fae5c',pot:'#8cc9e8',igloo:'#e6f3fb',leaf:'#f0803c',van:'#8fd3c5','yo-yo':'#e5483a',net:'#cfe08a'});
Object.assign(CL,{boot:'#e2b13c',spoon:'#cfd8de',clock:'#fff',read:'#fbd0aa',sing:'#fbd0aa',jump:'#f3a76b',igloo:'#dff1fa',robot:'#b9c6d6',gift:'#e5483a',box:'#d9a066',pot:'#8cc9e8',bed:'#8cc9e8',pin:'#e5483a',net:'#cfe08a',egg:'#ffe9cf'});
Object.assign(CL,{pig:'#f7b3bd',pear:'#cfe08a'});
Object.assign(I,{'star':'<path d="M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z"/>',
'book':'<path d="M5 9q10-3 19 3 9-6 19-3v29q-10-3-19 3-9-6-19-3z"/><path d="M9 14q8-1 15 4 7-5 15-4v20q-8-1-15 4-7-5-15-4z" fill="#fff"/><path d="M24 18v20M13 21l7 2M13 27l7 2M35 21l-7 2M35 27l-7 2" fill="none"/>',
'house':'<path d="M9 22h30v21H9z"/><path d="M3 25L24 6l21 19z" fill="#e2572b"/><path d="M19 43V31h10v12z" fill="#8d5c3c"/>',
'hand':'<path d="M13 27V13q0-3 3-3t3 3V9q0-3 3-3t3 3v3q0-3 3-3t3 3v5q0-3 3-3t3 3v13q0 14-12 14-9 0-13-8l-6-9q-2-4 1-5 3-1 6 4z"/><path d="M19 13v10M25 12v11M31 17v6" fill="none"/>',
'eye':'<path d="M3 24q21-25 42 0-21 25-42 0z"/><circle cx="24" cy="24" r="8" fill="#8d5c3c"/><circle cx="24" cy="24" r="3.6" fill="#222" stroke="none"/>',
'ear':'<path d="M13 21q0-15 12-15t12 15q0 8-6 12-3 3-3 6 0 4-5 4-6 0-7-7-3-7-3-15z"/><path d="M20 21q0-8 6-8t5 7q-1 4-5 6 3 3 0 6" fill="none"/>',
'nose':'<path d="M22 5q1 14-8 24-5 7 3 11 4 4 8 1 5 2 8-2 6-4 1-11-5-10-3-23z"/><circle cx="20" cy="38" r="1.7" fill="#222" stroke="none"/><circle cx="29" cy="38" r="1.7" fill="#222" stroke="none"/>',
'mouth':'<path d="M3 22q9-10 16-9 5 3 10 0 7-1 16 9-9 16-21 16T3 22z"/><path d="M8 22q16 5 32 0-6 5-16 5T8 22z" fill="#fff"/>',
'car':'<path d="M3 34V25l8-3 6-10h15l7 10 6 3v9z"/><path d="M16 22l4-7h4v7zM28 15h3l4 7h-7z" fill="#dff1fa"/><circle cx="13" cy="35" r="5" fill="#fff"/><circle cx="35" cy="35" r="5" fill="#fff"/>',
'duck':'<path d="M29 7q9 0 9 9 0 4-3 6 9 6 7 14-4 8-18 8Q8 44 4 27q9 4 17 0 4-2 1-8-1-12 7-12z"/><path d="M37 14l8 3-8 3z" fill="#f0803c"/><circle cx="31" cy="14" r="1.8" fill="#222" stroke="none"/>',
'hen':'<path d="M29 10q1-6 4-3 3-4 6 2z" fill="#e5483a"/><path d="M10 22q-2-7-6-12 10 2 14 10 8 3 10-5 1-8 8-8 7 1 6 11 1 17-14 21-16 1-18-17z"/><path d="M41 14l6 3-6 2z" fill="#ffc93c"/><path d="M20 38v7M29 38v7M16 26q6 8 13 0" fill="none"/><circle cx="36" cy="14" r="1.8" fill="#222" stroke="none"/>',
'frog':'<circle cx="15" cy="12" r="7"/><circle cx="33" cy="12" r="7"/><path d="M6 26q0-13 18-13t18 13q2 16-18 16T6 26z"/><path d="M13 28q11 8 22 0" fill="none"/><circle cx="15" cy="12" r="2.4" fill="#222" stroke="none"/><circle cx="33" cy="12" r="2.4" fill="#222" stroke="none"/>',
'bird':'<path d="M5 26q4-14 18-14 4-6 11-4 7 2 7 9 0 21-18 21Q9 38 5 26z"/><path d="M40 14l6 3-6 3z" fill="#ffc93c"/><path d="M14 25q8 10 17-2" fill="none"/><path d="M21 38v6M27 38v6" fill="none"/><circle cx="34" cy="15" r="1.8" fill="#222" stroke="none"/>',
'milk':'<path d="M13 18l5-9h12l5 9v26H13z"/><path d="M18 4h12v5H18z"/><path d="M13 27h22v10H13z" fill="#6db8e8"/><path d="M13 18h22" fill="none"/>',
'cake':'<path d="M5 26q19-9 38 0v17H5z"/><path d="M5 26q19-9 38 0v5q-4 6-9 0-5 6-10 0-5 6-10 0-5 6-9 0z" fill="#e5483a"/><path d="M22 21v-9h4v9z" fill="#fff"/><path d="M24 3q5 5 0 8-5-3 0-8z" fill="#ffc93c"/>',
'bread':'<path d="M10 42V22q-7-3-5-9 3-6 19-6t19 6q2 6-5 9v20z"/><path d="M18 16l4 5M27 15l4 5" fill="none"/>',
'flower':'<path d="M24 27v18" fill="none"/><path d="M24 43q-10 0-12-9 10 0 12 9z" fill="#5fae5c"/><circle cx="24" cy="8" r="6"/><circle cx="33" cy="14" r="6"/><circle cx="30" cy="24" r="6"/><circle cx="18" cy="24" r="6"/><circle cx="15" cy="14" r="6"/><circle cx="24" cy="16" r="5.5" fill="#ffd23f"/>',
'train':'<path d="M9 4h30q4 0 4 5v27H5V9q0-5 4-5z"/><path d="M10 11h12v11H10zM26 11h12v11H26z" fill="#fff"/><circle cx="13" cy="29" r="2.5" fill="#ffd23f"/><circle cx="35" cy="29" r="2.5" fill="#ffd23f"/><path d="M12 36l-5 8M36 36l5 8M10 41h28" fill="none"/>',
'boat':'<path d="M23 4l16 22H23zM20 9v17H8z" fill="#fff"/><path d="M4 30h40l-7 13H11z"/><path d="M21.500 4v26" fill="none"/>',
'bike':'<circle cx="11" cy="32" r="9"/><circle cx="37" cy="32" r="9"/><path d="M11 32l8-15h13l5 15M19 17l6 15H11M25 32l7-15M15 14h7M32 17l-2-7h7" fill="none" stroke-width="2.6"/>',
'key':'<path d="M20 21h25v7h-4v5h-6v-5H20z"/><circle cx="13" cy="24.5" r="10"/><circle cx="11" cy="24.5" r="3.2" fill="#fff"/>',
'snowman':'<circle cx="24" cy="32" r="13"/><circle cx="24" cy="15" r="9.5"/><path d="M15 9h18M18 9V2h12v7" fill="#2f5d8c"/><circle cx="20.5" cy="14" r="1.5" fill="#222" stroke="none"/><circle cx="27.5" cy="14" r="1.5" fill="#222" stroke="none"/><path d="M24 17l7 2-7 1z" fill="#f0803c"/><circle cx="24" cy="28" r="1.5" fill="#222" stroke="none"/><circle cx="24" cy="34" r="1.5" fill="#222" stroke="none"/>',
'sock':'<path d="M16 4h16v20q0 6 8 9 6 4 2 8-3 3-12 3-14-1-14-15z"/><path d="M16 4h16v8H16z" fill="#e5483a"/>',
'banana':'<path d="M8 5l5-1q1 24 27 28 5 1 4 5-5 6-16 4Q6 37 6 10z"/><path d="M10 9q2 25 30 28" fill="none"/>',
'chair':'<path d="M12 4h20v20H12z"/><path d="M9 24h27v6H9zM11 30h4v14h-4zM30 30h4v14h-4z"/><path d="M18 9v11M26 9v11" fill="none"/>',
'desk':'<path d="M7 22h5v22H7zM36 22h5v22h-5z"/><path d="M3 15h42v7H3z"/><path d="M23 22h13v11H23z" fill="#ffe08a"/><path d="M28 27h3" fill="none"/>',
'cloud':'<path d="M12 36q-8 0-8-8t8-8q3-10 13-10t12 9q8 0 8 8.500t-8 8.500z"/>',
'drop':'<path d="M24 4q14 17 14 26a14 14 0 0 1-28 0q0-9 14-26z"/><path d="M17 31q1 6 7 7" fill="none"/>',
'bee':'<path d="M18 19Q8 8 15 4q8-1 8 14zM27 18Q31 4 38 7q5 6-8 13z" fill="#dff1fa"/><ellipse cx="24" cy="29" rx="16" ry="11"/><path d="M19 19v20M26 18v22M33 21v16" fill="none" stroke-width="3.4"/><circle cx="12" cy="27" r="1.6" fill="#222" stroke="none"/>',
'coin':'<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="13"/><path d="M20 19l4-3v16M19 32h10" fill="none"/>',
'bowl':'<path d="M7 22q17-15 34 0z" fill="#fff"/><path d="M4 22h40q0 17-14 20H18Q4 39 4 22z"/><path d="M19 9q-3-3 0-6M28 9q-3-3 0-6" fill="none"/>',
'paper':'<path d="M10 4h20l9 9v31H10z"/><path d="M30 4v9h9M16 22h16M16 29h16M16 36h10" fill="none"/>',
'school':'<path d="M24 12V3h8v5h-8" fill="#e5483a"/><path d="M4 24h40v20H4z"/><path d="M14 24l10-12 10 12z" fill="#e2572b"/><path d="M20 44V33h8v11z" fill="#8d5c3c"/><path d="M9 30h6v6H9zM33 30h6v6h-6z" fill="#dff1fa"/>',
'snow':'<path d="M24 4v40M7 14l34 20M41 14L7 34M19 7l5 5 5-5M19 41l5-5 5 5M7 21l6-3-1-7M41 27l-6 3 1 7M41 21l-6-3 1-7M7 27l6 3-1 7" fill="none"/>',
'ten':'<text x="24" y="35" text-anchor="middle" font-size="31" font-weight="700" font-family="Andika" fill="#e2572b" stroke="none">10</text>',
'six':'<text x="24" y="36" text-anchor="middle" font-size="36" font-weight="700" font-family="Andika" fill="#2f5d8c" stroke="none">6</text>'});
Object.assign(CL,{'star':'#ffd23f','book':'#e5483a','house':'#ffd9a0','hand':'#fbd0aa','eye':'#fff','ear':'#fbd0aa','nose':'#fbd0aa','mouth':'#e5483a','car':'#e5483a','duck':'#ffd23f','hen':'#fff','frog':'#8fcf6a','bird':'#6db8e8','milk':'#fff','cake':'#ffd9c7','bread':'#e2a85c','flower':'#f7a7b5','train':'#4f9bd0','boat':'#e2572b','bike':'#fff','key':'#ffc93c','snowman':'#fff','sock':'#8fd3c5','banana':'#ffd23f','chair':'#d9a066','desk':'#d9a066','cloud':'#dcebf5','drop':'#6db8e8','bee':'#ffd23f','coin':'#ffc93c','bowl':'#6db8e8','paper':'#fff','school':'#ffd9a0','snow':'#fff','ten':'#fff','six':'#fff'});
const sk=w=>'<svg class="sk0" viewBox="-4 -4 56 56" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g fill="#fff" stroke="#fff" stroke-width="7">'+I[w].replace(/fill="[^"]*"/g,'').replace(/stroke(-width)?="[^"]*"/g,'')+'</g><g fill="'+(CL[w]||'#fff')+'" stroke="#3b2417" stroke-width="2">'+I[w]+'</g></svg>';
return{I,CL,sk,pose,VB,big,face,N,BG,PI,HU}})();
