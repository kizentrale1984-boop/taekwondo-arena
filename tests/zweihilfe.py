# Gemeinsames für tests/zuzweit.py und tests/zweigesicht.py: zwei Browser mit nachgestellter Kamera
import sys,os,base64;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
BILD=os.environ.get('BILD')
P=serve();ARG=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]
# Kamera: echte Freigabe, das Bild kommt aber von einer Leinwand, auf der das Foto des anderen Bildschirms liegt
KAM="""()=>{const c=window.__kam=document.createElement('canvas');c.width=1280;c.height=720;const g=c.getContext('2d');g.fillStyle='#444';g.fillRect(0,0,1280,720);const M=MediaDevices.prototype,o=M.getUserMedia;M.getUserMedia=async function(q){if(window.__nein)throw new DOMException('x','NotAllowedError');const s=await o.call(this,q);window.__echt=s;setInterval(()=>{g.fillRect(0,0,1,1)},60);const t=c.captureStream(15);const k=t.getTracks()[0],h=k.stop.bind(k);k.stop=()=>{h();s.getTracks().forEach(t=>t.stop())};return t};window.__zeig=u=>new Promise(r=>{const i=new Image();i.onload=()=>{g.fillStyle='#444';g.fillRect(0,0,1280,720);g.save();g.translate(640,360);g.rotate(.09);g.filter='blur(1px)';const k=Math.min(1200/i.width,680/i.height);g.drawImage(i,-i.width*k/2,-i.height*k/2,i.width*k,i.height*k);g.restore();r()};i.src=u})}"""
def auf(p,w,h,pfad='',kam=True,**k):
    b=p.chromium.launch(args=ARG);c=b.new_context(viewport={'width':w,'height':h},bypass_csp=True,**k)
    if kam:c.grant_permissions(['camera'],origin=f'http://127.0.0.1:{P}')
    pg=c.new_page();pg.errs=[];pg.on('console',lambda m:pg.errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e:pg.errs.append('SEITE '+str(e)));pg.add_init_script('('+KAM+')()');pg.goto(f'http://127.0.0.1:{P}/index.html?test=1&q=0'+pfad);bereit(pg);return b,pg
def bereit(pg):
    pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.wait_for_function("!document.getElementById('load')",timeout=60000)
    # Spieluhr in echter Zeit, ohne zu zeichnen: Software-Grafik wäre zu langsam
    pg.evaluate("async()=>{window.UI=(await import('./js/ui.js')).UI;let t=performance.now();window.__tempo=1;const l=()=>{const n=performance.now(),d=Math.min(.05,(n-t)/1000);t=n;if(!window.__steht)G.frame(d);setTimeout(l,14)};l()}")
foto=lambda pg:'data:image/png;base64,'+base64.b64encode(pg.screenshot()).decode()
def bild(pg,n):
    if BILD:pg.evaluate("G.draw()");pg.wait_for_timeout(150);pg.screenshot(path=f'{BILD}/zw_{n}.png')
ST="()=>{const m=G.match;return m&&[m.phase,m.frame,m.round,m.time,G.paused,...m.f.map(f=>[+f.x.toFixed(2),+f.z.toFixed(2),f.score,f.act,f.rounds])]}"
PLATZ="""()=>{const o=[],V=[...document.querySelectorAll('#ui button,#ui .qr.gross,#ui input,#ui video')].map(e=>[e,e.getBoundingClientRect()]).filter(a=>a[1].width);const s=document.querySelector('.scr');if(s&&s.scrollHeight>s.clientHeight+1)o.push('rollt '+(s.scrollHeight-s.clientHeight));for(const[e,a]of V){if(a.left<0||a.right>innerWidth+.5||a.top<0||a.bottom>innerHeight+.5)o.push('draußen '+(e.dataset.a||e.className||e.tagName));for(const[f,b]of V)if(f!==e&&!e.contains(f)&&!f.contains(e)&&a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5)o.push((e.dataset.a||e.tagName)+' auf '+(f.dataset.a||f.tagName))}return o}"""
def beide(L,js,t=20000):
    for q in L:q.wait_for_function(js,timeout=t)
