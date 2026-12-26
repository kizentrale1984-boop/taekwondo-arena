# QR-Code: Im Menü (PC), auf der eigenen Seite und bei der Siegerehrung wird er aus dem Bildschirmfoto wirklich gelesen. Dazu Platz, Knöpfe, Zurück-Weg. Braucht OpenCV
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
import cv2,numpy as np
ok=fehl=0;BILD=os.environ.get('BILD');ADR='https://kizentrale1984-boop.github.io/taekwondo-arena/'
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x,flush=True)
def lies(pg,name):
    d=pg.screenshot()
    if BILD:open(f'{BILD}/qr_{name}.png','wb').write(d)
    im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
    for k in(1,2,3):
        t=cv2.QRCodeDetector().detectAndDecode(cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC))[0]
        if t:return t
    return''
KREUZ="""()=>{const S='.eck .ver,.menu nav .b,.menu .abk,.menu .tag,.menu h1,.sqr,.qr.gross,.mt li,.menu nav',L=[...document.querySelectorAll('#ui .eck .ver,#ui .sqr,#ui .qr.gross')],A=[...document.querySelectorAll('#ui .menu nav .b,#ui .menu .abk,#ui .menu .tag,#ui .eck .ver,#ui .mt li,#ui .qk nav .b,#ui .qk p,#ui .qk h2')],o=[];for(const e of L){const a=e.getBoundingClientRect();if(a.left<0||a.top<0||a.right>innerWidth+.5||a.bottom>innerHeight+.5)o.push('draußen: '+e.className);for(const f of A){if(f===e||f.contains(e)||e.contains(f))continue;const b=f.getBoundingClientRect();if(b.width&&a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5)o.push(e.className+' auf '+(f.dataset.a||f.className||f.tagName))}}return o}"""
RUHE='*{animation:none!important;transition:none!important}'
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=0',1280,720);pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.wait_for_function("!document.getElementById('load')",timeout=30000);pg.add_style_tag(content=RUHE);pg.evaluate("async()=>{window.UI=(await import('./js/ui.js')).UI}")
    def bild():pg.evaluate("G.frame(1/60);G.draw()");pg.wait_for_timeout(200)
    for w,h in((1280,720),(1920,1080),(1366,768)):
        pg.set_viewport_size({'width':w,'height':h});pg.evaluate("UI.main()");bild();t=lies(pg,f'menue_{w}');chk(f'PC {w}x{h}: Code im Menü lesbar',t==ADR,t);r=pg.evaluate(KREUZ);chk(f'PC {w}x{h}: Menü ohne Überlappung',not r,r)
    pg.click('[data-a=qr]');bild();t=lies(pg,'seite_pc');chk('PC: Code auf eigener Seite lesbar',t==ADR,t);chk('PC: Zurück führt ins Menü',(pg.click('[data-a=b]'),pg.locator('.scr.start').count())[1]==1)
    pg.click('[data-a=qr]');pg.keyboard.press('Escape');chk('PC: Esc führt ins Menü',pg.locator('.scr.start').count()==1)
    pg.context.grant_permissions(['clipboard-read','clipboard-write']);pg.evaluate("Object.defineProperty(navigator,'share',{value:undefined,configurable:true})");pg.click('[data-a=qr]');pg.click('[data-a=t]');pg.wait_for_timeout(200);chk('Link kopieren',pg.inner_text('[data-a=t]')=='Link kopiert' and pg.evaluate("navigator.clipboard.readText()")==ADR,pg.inner_text('[data-a=t]'))
    chk('Keine Fehler (PC)',not pg.errs,pg.errs);b.close()
    b,pg=open_page(p,'index.html?test=1&q=0',780,360,has_touch=True,is_mobile=True,device_scale_factor=2);pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.wait_for_function("!document.getElementById('load')",timeout=30000);pg.add_style_tag(content=RUHE);pg.evaluate("async()=>{window.UI=(await import('./js/ui.js')).UI}")
    for w,h in((568,320),(780,360),(915,412)):
        pg.set_viewport_size({'width':w,'height':h});pg.evaluate("UI.main()");bild();r=pg.evaluate(KREUZ);chk(f'Handy {w}x{h}: Menü ohne Überlappung',not r,r);lies(pg,f'menue_h{w}')
        pg.evaluate("UI.qr()");bild();t=lies(pg,f'seite_h{w}');chk(f'Handy {w}x{h}: Code auf eigener Seite lesbar',t==ADR,t);r=pg.evaluate(KREUZ);chk(f'Handy {w}x{h}: Seite ohne Überlappung, alles ohne Rollen sichtbar',not r and pg.evaluate("(s=>s.scrollHeight<=s.clientHeight+1)(document.querySelector('.scr'))"),r)
    pg.evaluate("window.GETEILT=null;Object.defineProperty(navigator,'share',{value:async d=>{window.GETEILT=d.url},configurable:true});UI.qr()");pg.click('[data-a=t]');chk('Link verschicken gibt nur die Adresse weiter',pg.evaluate('GETEILT')==ADR)
    # Siegerehrung mit 3 und 8 Leuten
    for n,(w,h) in((3,(780,360)),(8,(780,360)),(8,(568,320)),(8,(1280,720))):
        pg.set_viewport_size({'width':w,'height':h});pg.evaluate("""async n=>{const M=await import('./js/meister.js');const m=M.neu({modus:'bruch',level:'leicht',spieler:Array.from({length:n},(_,i)=>({n:'Spieler '+(i+1),sex:i%2?'f':'m'})),seed:5});let k=0;while(!m.ende&&k++<40)M.trage(m,M.ausBruch({n:20-k,perfekt:3,fehler:1}));G.cfg.mst=m;await UI.mstEnde.call(null,1)}""",n)
        pg.wait_for_timeout(300);bild();t=lies(pg,f'ehrung{n}_{w}');chk(f'Siegerehrung, {n} Leute, {w}x{h}: Code lesbar',t==ADR,t);r=pg.evaluate(KREUZ);chk(f'Siegerehrung, {n} Leute, {w}x{h}: ohne Überlappung',not r,r)
    pg.click('.sqr');chk('Antippen zeigt ihn groß',pg.locator('.qr.gross').count()==1);pg.click('[data-a=b]');pg.wait_for_timeout(400);chk('Zurück zur Siegerehrung, Platz 1 bleibt sichtbar',pg.locator('.mste li[data-p="1"]:not(.zu)').count()==1)
    chk('Keine Fehler (Handy)',not pg.errs,pg.errs);b.close()
print(f'ENDE {ok}/{ok+fehl}');sys.exit(fehl>0)
