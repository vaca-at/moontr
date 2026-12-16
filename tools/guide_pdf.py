# -*- coding: utf-8 -*-
# 앱 사용 설명서 9개를 A4 PDF 로: python3 tools/guide_pdf.py [이름 ...]  → guide-pdf/이름.pdf
# 설명서를 고칠 때마다 다시 만들어 같이 올려요. 모양은 guide-top.js 의 @media print (출력 단추와 같아요)
# 저장소를 통째로 열지 않고, 설명서와 그림만 임시 폴더에 복사해 이 맥 안에서만(127.0.0.1) 띄워 찍어요
import os,sys,shutil,subprocess,tempfile,threading,http.server,functools,re
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); CH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
G={k:f'{k}/guide/index.html' for k in ('tycoon','first','maum','dice','guk','trip','wifi')}; G['cat']='cat/guide.html'; G['iinote']='iinote/guide.html'
def copy(T):
    ok=('.png','.jpg','.jpeg','.webp','.svg','.gif','.css','.woff2')
    for k in [x for x in G if x!='iinote']+['admin']:
        for d,ds,fs in os.walk(f'{R}/{k}'):
            ds[:]=[x for x in ds if x not in ('app','node_modules','.git')]
            for f in fs:
                p=os.path.join(d,f); q=os.path.relpath(p,R)
                if f.lower().endswith(ok) or q==G.get(k) or q=='maum/guide.js': os.makedirs(os.path.dirname(f'{T}/{q}'),exist_ok=True); shutil.copy(p,f'{T}/{q}')
    for f in ('apps-menu.js','guide-top.js','refresh.js'): shutil.copy(f'{R}/{f}',T)
    I=os.path.join(R,'..','iinote-app')
    if os.path.exists(I+'/guide.html'):
        s=open(I+'/guide.html',encoding='utf8').read(); os.makedirs(T+'/iinote',exist_ok=True); open(T+'/iinote/guide.html','w',encoding='utf8').write(s.replace('https://moontr.site/apps-menu.js','/apps-menu.js').replace('https://moontr.site/guide-top.js','/guide-top.js'))
        for m in set(re.findall(r'["\'(]((?!https?:|/|data:|#)[\w./-]+\.(?:png|jpe?g|webp|svg|css|woff2))',s)):
            if os.path.exists(f'{I}/{m}'): os.makedirs(os.path.dirname(f'{T}/iinote/{m}'),exist_ok=True); shutil.copy(f'{I}/{m}',f'{T}/iinote/{m}')
        for d in ('guide','guide-img','img'):
            if os.path.isdir(f'{I}/{d}'): shutil.copytree(f'{I}/{d}',f'{T}/iinote/{d}',dirs_exist_ok=True)
def serve(T):
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=T)); threading.Thread(target=s.serve_forever,daemon=True).start(); return s
if __name__=='__main__':
    T=tempfile.mkdtemp(); copy(T); s=serve(T); O=f'{R}/guide-pdf'; os.makedirs(O,exist_ok=True)
    for k in sys.argv[1:] or G:
        # 늦게 불러오는 그림까지 담으려고 loading=lazy 를 빼고 찍어요
        p=f'{T}/{G[k]}'; h=open(p,encoding='utf8').read().replace('loading="lazy"','').replace("loading='lazy'",''); open(p,'w',encoding='utf8').write(h)
        subprocess.run([CH,'--headless=new','--disable-gpu','--no-pdf-header-footer','--virtual-time-budget=25000','--window-size=1100,1400',f'--print-to-pdf={O}/{k}.pdf',f'http://127.0.0.1:{s.server_port}/{G[k]}'],capture_output=True,timeout=120)
        print(k,round(os.path.getsize(f'{O}/{k}.pdf')/1e6,2),'MB',flush=True)
    shutil.rmtree(T)
