# art.js 만들기: 시안에서 그린 그림 + 새 그림 (한 번만 돌려요. 그림을 더하려면 NEW 에 적고 다시)
import re,os
S=os.path.expanduser('~/Documents/영어앱_시안/만드는파일/')
L=open(S+'홈시안5/index.html').read().split('\n')
a=next(i for i,l in enumerate(L) if l.startswith('const HU={'));b=next(i for i,l in enumerate(L) if l.startswith('/* 학습지 36장'))
art=['};' if l.startswith('fox:') else l for l in L[a:b] if not re.match(r"^(hog|seal):",l) and not l.startswith(('const $=','let T0','const pic='))]
p=open(S+'프린트학습지/index.html').read()
has=set(re.findall(r"^'?([a-z\-]+)'?:'",'\n'.join(art),re.M))
D=lambda x,y,r=1.8:f'<circle cx="{x}" cy="{y}" r="{r}" fill="#222" stroke="none"/>'
C=lambda x,y,r,e='':f'<circle cx="{x}" cy="{y}" r="{r}"{e}/>'
P=lambda d,e='':f'<path d="{d}"{e}/>'
NF=' fill="none"'
CLOUD='M12 36q-8 0-8-8t8-8q3-10 13-10t12 9q8 0 8 8.500t-8 8.500z'
NEW={
'star':('#ffd23f',P('M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z')),
'book':('#e5483a',P('M5 9q10-3 19 3 9-6 19-3v29q-10-3-19 3-9-6-19-3z')+P('M9 14q8-1 15 4 7-5 15-4v20q-8-1-15 4-7-5-15-4z',' fill="#fff"')+P('M24 18v20M13 21l7 2M13 27l7 2M35 21l-7 2M35 27l-7 2',NF)),
'house':('#ffd9a0',P('M9 22h30v21H9z')+P('M3 25L24 6l21 19z',' fill="#e2572b"')+P('M19 43V31h10v12z',' fill="#8d5c3c"')),
'hand':('#fbd0aa',P('M13 27V13q0-3 3-3t3 3V9q0-3 3-3t3 3v3q0-3 3-3t3 3v5q0-3 3-3t3 3v13q0 14-12 14-9 0-13-8l-6-9q-2-4 1-5 3-1 6 4z')+P('M19 13v10M25 12v11M31 17v6',NF)),
'eye':('#fff',P('M3 24q21-25 42 0-21 25-42 0z')+C(24,24,8,' fill="#8d5c3c"')+D(24,24,3.6)),
'ear':('#fbd0aa',P('M13 21q0-15 12-15t12 15q0 8-6 12-3 3-3 6 0 4-5 4-6 0-7-7-3-7-3-15z')+P('M20 21q0-8 6-8t5 7q-1 4-5 6 3 3 0 6',NF)),
'nose':('#fbd0aa',P('M22 5q1 14-8 24-5 7 3 11 4 4 8 1 5 2 8-2 6-4 1-11-5-10-3-23z')+D(20,38,1.7)+D(29,38,1.7)),
'mouth':('#e5483a',P('M3 22q9-10 16-9 5 3 10 0 7-1 16 9-9 16-21 16T3 22z')+P('M8 22q16 5 32 0-6 5-16 5T8 22z',' fill="#fff"')),
'car':('#e5483a',P('M3 34V25l8-3 6-10h15l7 10 6 3v9z')+P('M16 22l4-7h4v7zM28 15h3l4 7h-7z',' fill="#dff1fa"')+C(13,35,5,' fill="#fff"')+C(35,35,5,' fill="#fff"')),
'duck':('#ffd23f',P('M29 7q9 0 9 9 0 4-3 6 9 6 7 14-4 8-18 8Q8 44 4 27q9 4 17 0 4-2 1-8-1-12 7-12z')+P('M37 14l8 3-8 3z',' fill="#f0803c"')+D(31,14)),
'hen':('#fff',P('M29 10q1-6 4-3 3-4 6 2z',' fill="#e5483a"')+P('M10 22q-2-7-6-12 10 2 14 10 8 3 10-5 1-8 8-8 7 1 6 11 1 17-14 21-16 1-18-17z')+P('M41 14l6 3-6 2z',' fill="#ffc93c"')+P('M20 38v7M29 38v7M16 26q6 8 13 0',NF)+D(36,14)),
'frog':('#8fcf6a',C(15,12,7)+C(33,12,7)+P('M6 26q0-13 18-13t18 13q2 16-18 16T6 26z')+P('M13 28q11 8 22 0',NF)+D(15,12,2.4)+D(33,12,2.4)),
'bird':('#6db8e8',P('M5 26q4-14 18-14 4-6 11-4 7 2 7 9 0 21-18 21Q9 38 5 26z')+P('M40 14l6 3-6 3z',' fill="#ffc93c"')+P('M14 25q8 10 17-2',NF)+P('M21 38v6M27 38v6',NF)+D(34,15)),
'milk':('#fff',P('M13 18l5-9h12l5 9v26H13z')+P('M18 4h12v5H18z')+P('M13 27h22v10H13z',' fill="#6db8e8"')+P('M13 18h22',NF)),
'cake':('#ffd9c7',P('M5 26q19-9 38 0v17H5z')+P('M5 26q19-9 38 0v5q-4 6-9 0-5 6-10 0-5 6-10 0-5 6-9 0z',' fill="#e5483a"')+P('M22 21v-9h4v9z',' fill="#fff"')+P('M24 3q5 5 0 8-5-3 0-8z',' fill="#ffc93c"')),
'bread':('#e2a85c',P('M10 42V22q-7-3-5-9 3-6 19-6t19 6q2 6-5 9v20z')+P('M18 16l4 5M27 15l4 5',NF)),
'flower':('#f7a7b5',P('M24 27v18',NF)+P('M24 43q-10 0-12-9 10 0 12 9z',' fill="#5fae5c"')+''.join(C(*xy,6) for xy in((24,8),(33,14),(30,24),(18,24),(15,14)))+C(24,16,5.5,' fill="#ffd23f"')),
'train':('#4f9bd0',P('M9 4h30q4 0 4 5v27H5V9q0-5 4-5z')+P('M10 11h12v11H10zM26 11h12v11H26z',' fill="#fff"')+C(13,29,2.5,' fill="#ffd23f"')+C(35,29,2.5,' fill="#ffd23f"')+P('M12 36l-5 8M36 36l5 8M10 41h28',NF)),
'boat':('#e2572b',P('M23 4l16 22H23zM20 9v17H8z',' fill="#fff"')+P('M4 30h40l-7 13H11z')+P('M21.500 4v26',NF)),
'bike':('#fff',C(11,32,9)+C(37,32,9)+P('M11 32l8-15h13l5 15M19 17l6 15H11M25 32l7-15M15 14h7M32 17l-2-7h7',' fill="none" stroke-width="2.6"')),
'key':('#ffc93c',P('M20 21h25v7h-4v5h-6v-5H20z')+C(13,24.5,10)+C(11,24.5,3.2,' fill="#fff"')),
'snowman':('#fff',C(24,32,13)+C(24,15,9.5)+P('M15 9h18M18 9V2h12v7',' fill="#2f5d8c"')+D(20.5,14,1.5)+D(27.5,14,1.5)+P('M24 17l7 2-7 1z',' fill="#f0803c"')+D(24,28,1.5)+D(24,34,1.5)),
'sock':('#8fd3c5',P('M16 4h16v20q0 6 8 9 6 4 2 8-3 3-12 3-14-1-14-15z')+P('M16 4h16v8H16z',' fill="#e5483a"')),
'banana':('#ffd23f',P('M8 5l5-1q1 24 27 28 5 1 4 5-5 6-16 4Q6 37 6 10z')+P('M10 9q2 25 30 28',NF)),
'chair':('#d9a066',P('M12 4h20v20H12z')+P('M9 24h27v6H9zM11 30h4v14h-4zM30 30h4v14h-4z')+P('M18 9v11M26 9v11',NF)),
'desk':('#d9a066',P('M7 22h5v22H7zM36 22h5v22h-5z')+P('M3 15h42v7H3z')+P('M23 22h13v11H23z',' fill="#ffe08a"')+P('M28 27h3',NF)),
'cloud':('#dcebf5',P(CLOUD)),
'drop':('#6db8e8',P('M24 4q14 17 14 26a14 14 0 0 1-28 0q0-9 14-26z')+P('M17 31q1 6 7 7',NF)),
'bee':('#ffd23f',P('M18 19Q8 8 15 4q8-1 8 14zM27 18Q31 4 38 7q5 6-8 13z',' fill="#dff1fa"')+'<ellipse cx="24" cy="29" rx="16" ry="11"/>'+P('M19 19v20M26 18v22M33 21v16',' fill="none" stroke-width="3.4"')+D(12,27,1.6)),
'coin':('#ffc93c',C(24,24,19)+C(24,24,13)+P('M20 19l4-3v16M19 32h10',NF)),
'bowl':('#6db8e8',P('M7 22q17-15 34 0z',' fill="#fff"')+P('M4 22h40q0 17-14 20H18Q4 39 4 22z')+P('M19 9q-3-3 0-6M28 9q-3-3 0-6',NF)),
'paper':('#fff',P('M10 4h20l9 9v31H10z')+P('M30 4v9h9M16 22h16M16 29h16M16 36h10',NF)),
'school':('#ffd9a0',P('M24 12V3h8v5h-8',' fill="#e5483a"')+P('M4 24h40v20H4z')+P('M14 24l10-12 10 12z',' fill="#e2572b"')+P('M20 44V33h8v11z',' fill="#8d5c3c"')+P('M9 30h6v6H9zM33 30h6v6h-6z',' fill="#dff1fa"')),
'snow':('#fff',P('M24 4v40M7 14l34 20M41 14L7 34M19 7l5 5 5-5M19 41l5-5 5 5M7 21l6-3-1-7M41 27l-6 3 1 7M41 21l-6-3 1-7M7 27l6 3-1 7',NF)),
'ten':('#fff','<text x="24" y="35" text-anchor="middle" font-size="31" font-weight="700" font-family="Andika" fill="#e2572b" stroke="none">10</text>'),
'six':('#fff','<text x="24" y="36" text-anchor="middle" font-size="36" font-weight="700" font-family="Andika" fill="#2f5d8c" stroke="none">6</text>'),
}
j='\n'.join(art)
add='Object.assign(I,{'+',\n'.join(f"'{k}':'{v[1]}'" for k,v in NEW.items())+'});\nObject.assign(CL,{'+','.join(f"'{k}':'{v[0]}'" for k,v in NEW.items())+'});\n'
cl='\n'.join(l for l in L if l.startswith(('const CL=','Object.assign(CL')))
cl+="\nObject.assign(CL,{pig:'#f7b3bd',pear:'#cfe08a'});"  # 흰색이던 두 그림
# 스티커 한 장: 흰 테두리 + 그림
sk="""const sk=w=>'<svg class="sk0" viewBox="-4 -4 56 56" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g fill="#fff" stroke="#fff" stroke-width="7">'+I[w].replace(/fill="[^"]*"/g,'').replace(/stroke(-width)?="[^"]*"/g,'')+'</g><g fill="'+(CL[w]||'#fff')+'" stroke="#3b2417" stroke-width="2">'+I[w]+'</g></svg>';"""
open('art.js','w').write('/* 영어한장 그림 (tools/art.py 가 만든 파일): I = 낱말 그림, pose = 인사하는 선생님. 모두 새로 그린 그림이에요 */\nwindow.ART=(()=>{\n'+j+'\n'+cl+'\n'+add+sk+'\nreturn{I,CL,sk,pose,VB,big,face,N,BG,PI,HU}})();\n')
print(len(has),'+',len(NEW),'겹침',has&set(NEW))
