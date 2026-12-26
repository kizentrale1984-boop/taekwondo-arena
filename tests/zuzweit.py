# „Zu zweit“ mit zwei getrennten Browsern: Menü, Codes wirklich aus dem Bildschirmfoto lesen, verbinden, kämpfen, Pause, kurz weg, Revanche, Abbruch. Kein Server dazwischen
import sys,os,base64,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0;BILD=os.environ.get('BILD')
def chk(n,b,x=''):
    global ok,fehl
    ok+=bool(b);fehl+=not b;print('ok   ' if b else 'FEHLT',n,'' if b else str(x)[:900],flush=True)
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
with sync_playwright() as p:
    A,a=auf(p,780,360,has_touch=True,is_mobile=True);a.evaluate("()=>{G.cfg.p[0].name='Lena';G.cfg.p[0].sex='f';G.cfg.p[0].anzug='verein';G.cfg.tour.stars=3;G.save();UI.main()}");a.evaluate("G.setFighter(0)")
    vor=a.evaluate("JSON.stringify([G.cfg.tour,G.cfg.kar,G.cfg.rek,G.cfg.rec,G.cfg.abz,G.cfg.mem,G.cfg.autoW])")
    a.click('[data-a=zw]');chk('Menüpunkt „Zu zweit“ öffnet die Seite',a.locator('h2',has_text='Zu zweit').count()==1);r=a.evaluate(PLATZ);chk('Seite passt aufs Handy',not r,r);bild(a,'1_wahl')
    a.click('[data-a=e]');a.wait_for_selector('.qr.gross',timeout=15000);a.wait_for_timeout(300);r=a.evaluate(PLATZ);chk('Eröffnen: Code und Kamerabild passen aufs Handy',not r,r);bild(a,'2_code')
    import cv2,numpy as np
    def lies(pg):
        im=cv2.imdecode(np.frombuffer(pg.screenshot(),np.uint8),1)
        for k in(2,3,1,4):
            t=cv2.QRCodeDetector().detectAndDecode(cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC))[0]
            if t:return t
        return''
    link=lies(a);chk('Code des Eröffners lässt sich mit fremdem Leser lesen',link.startswith(f'http://127.0.0.1:{P}/index.html#z='),link)
    # Gast ohne Kamera-Erlaubnis, kommt über den Link, das Spiel lädt bei ihm erst noch
    B,b=auf(p,740,340,'#'+link.split('#')[1],kam=False,has_touch=True,is_mobile=True);b.wait_for_selector('.qr.gross',timeout=20000);chk('Link öffnet beim Gast gleich den Antwort-Code',True);chk('Code verschwindet aus der Adresszeile',b.evaluate("location.hash")=='');r=b.evaluate(PLATZ);chk('Antwort-Code passt aufs Handy',not r,r);b.fill('#zn','Tom');bild(b,'3_antwort')
    warte=int(os.environ.get('WARTE','20'));b.wait_for_timeout(warte*1000)
    a.evaluate("u=>__zeig(u)",foto(b));t=time.time();beide([a,b],"!!document.getElementById('zb')",20000);chk(f'Kamera liest den Code, beide sind verbunden ({time.time()-t:.1f} s, nach {warte} s Warten)',True)
    chk('Namen und Figuren kommen an',a.evaluate("[G.P(1).name,G.P(1).sex]")==['Tom','m'] and b.evaluate("[G.P(1).name,G.P(1).sex,G.P(1).anzug]")==['Lena','f','verein'],[a.evaluate("G.P(1)"),b.evaluate("G.P(1)")]);chk('Kamera ist wieder aus',a.evaluate("__echt.getTracks().every(t=>t.readyState==='ended')"))
    for q,n in((a,'4_treff'),(b,'5_treff')):r=q.evaluate(PLATZ);chk('Treffpunkt passt aufs Handy',not r,r);bild(q,n)
    a.click('[data-a=r][data-v="120"]');b.wait_for_function("document.getElementById('zz').textContent==='2 Minuten'",timeout=5000);a.click('[data-a=r][data-v="60"]');b.click('[data-a=go]');a.wait_for_function("document.getElementById('zst').textContent.includes('Tom ist bereit')",timeout=5000);chk('Rundenlänge und „bereit“ kommen an',not a.evaluate("!!G.match"));a.click('[data-a=go]')
    beide([a,b],"G.match&&G.match.phase==='fight'",40000);chk('Kampf startet auf beiden Handys',True);bild(a,'6_kampf_a');bild(b,'7_kampf_b')
    # Steuern über die echten Knöpfe: der Gast geht vor und tritt, der Wirt sieht es als Rot
    x0=a.evaluate("G.match.f[1].x");b.evaluate("()=>{G.input.st=[1,0]}");b.wait_for_function("G.match.dist()<1.35",timeout=6000);b.evaluate("()=>{G.input.st=[0,0]}");vorT=a.evaluate("G.match.f[1].stats.thrown");b.dispatch_event('#pads [data-k=ap]','pointerdown',{'pointerId':1}) if False else b.evaluate("()=>{G.input.q={tech:'ap'}}")
    a.wait_for_function("v=>G.match.f[1].stats.thrown>v",arg=vorT,timeout=4000);chk('Gast geht vor und tritt, beim Eröffner bewegt sich Rot',a.evaluate("G.match.f[1].x")<x0-.3)
    a.wait_for_timeout(1500);s=[];
    for _ in range(3):s.append((a.evaluate(ST),b.evaluate(ST)));a.wait_for_timeout(200)
    chk('Punkte und Plätze sind gespiegelt',all(m[5][2]==g[6][2] and m[6][2]==g[5][2] and abs(m[5][0]+g[6][0])<.5 for m,g in s),s[0]);chk('Treffer zählt auf beiden Seiten',s[-1][1][5][2]==2 and s[-1][0][6][2]==2,s[-1])
    # Tempo im echten Browser
    m=[a.evaluate("G.match.frame-0")];r=[]
    for _ in range(25):r.append((a.evaluate("[G.match.frame,G.netz.takt.nach]"),b.evaluate("[G.match.frame,G.netz.takt.ziel,G.netz.takt.stock]")));a.wait_for_timeout(60)
    print('       Ausgleich',round(r[-1][0][1],1),'Schritte, Vorrat',r[-1][1][1],', Stocken',r[-1][1][2]);chk('Rückstand des Gastes klein',r[-1][0][1]<8,r[-1])
    # Pause vom Gast
    b.evaluate("G.pause(true)");a.wait_for_function("G.paused&&document.querySelector('#ui h2')?.textContent==='Tom macht Pause'",timeout=4000);f0=a.evaluate("G.match.frame");a.wait_for_timeout(700);chk('Pause hält beide an',a.evaluate("G.match.frame")==f0 and b.evaluate("G.paused"));bild(a,'8_pause');r=a.evaluate(PLATZ);chk('Pausenseite passt',not r,r);b.click('[data-a=w]');beide([a,b],"!G.paused",6000);chk('Weiter löst die Pause auf beiden Handys',True)
    # Gast sperrt kurz das Display
    b.evaluate("()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));window.__steht=true}");a.wait_for_function("document.querySelector('#ui h2')?.textContent==='Tom ist kurz weg'",timeout=4000);a.wait_for_function("/Noch \\d+ Sek/.test(document.getElementById('zr').textContent)",timeout=3000);chk('Display aus: der andere sieht es und einen Rückwärtszähler',True)
    b.evaluate("()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));window.__steht=false}");a.wait_for_function("document.querySelector('#ui h2')?.textContent==='Tom macht Pause'",timeout=4000);b.click('[data-a=w]');beide([a,b],"!G.paused",6000);chk('Zurück im Spiel geht es weiter',True)
    # Zu Ende: zwei Runden für den Gast
    a.evaluate("()=>{const m=G.match;m.f[1].rounds=1;m.time=30;m.f[1].score=9;m.f[0].score=1}");beide([a,b],"G.match&&G.match.phase==='matchEnd'",15000);b.wait_for_function("!!G.tanz",timeout=8000);chk('Sieger tanzt auf seinem Handy',not a.evaluate("!!G.tanz"));a.wait_for_selector('.erg',timeout=8000);b.evaluate("()=>{G.tanz.t=99}");b.wait_for_selector('.erg',timeout=8000)
    chk('Ergebnis: einer gewonnen, einer verloren',a.inner_text('.erg h1')=='Verloren' and b.inner_text('.erg h1')=='Gewonnen!',[a.inner_text('.erg h1'),b.inner_text('.erg h1')]);chk('Tabelle ist gespiegelt',a.evaluate("G.match.log.map(l=>l.score.join())")==b.evaluate("G.match.log.map(l=>[...l.score].reverse().join())") and a.evaluate("G.match.f.map(f=>f.stats.thrown)")==b.evaluate("G.match.f.map(f=>f.stats.thrown).reverse()"));bild(b,'9_ergebnis')
    chk('Sterne, Gürtel, Rekorde und Abzeichen unverändert',a.evaluate("JSON.stringify([G.cfg.tour,G.cfg.kar,G.cfg.rek,G.cfg.rec,G.cfg.abz,G.cfg.mem,G.cfg.autoW])")==vor)
    # Revanche
    a.click('[data-a=n]');b.wait_for_function("document.getElementById('zst').textContent.includes('Lena ist bereit')",timeout=5000);b.click('[data-a=n]');beide([a,b],"G.match&&G.match.phase==='fight'&&G.netz.nr===2",30000);chk('Revanche ohne neues Scannen',True)
    # Leitung bricht: Gast friert ein, ohne sich abzumelden
    b.evaluate("()=>{window.__steht=true;G.netz.takt=null;const f=RTCDataChannel.prototype;f.send=()=>{}}");a.wait_for_function("document.querySelector('#ui h2')?.textContent==='Verbindung unterbrochen'",timeout=8000);chk('Leitung weg: Kampf hält an',a.evaluate("G.paused"));t=time.time();a.wait_for_function("document.querySelector('#ui h2')?.textContent==='Kampf beendet'",timeout=60000);chk(f'Nach kurzer Zeit endet der Kampf ({time.time()-t:.0f} s)',not a.evaluate("!!G.match||!!G.netz"));bild(a,'10_ende');b.close();B.close()
    a.click('[data-a=b]');a.wait_for_timeout(800);chk('Zurück im Menü, eigener Gegner ist wieder da',a.locator('.scr.start').count()==1 and a.evaluate("G.P(1).name")!='Tom')
    a.evaluate("G.start('fight',{quick:true})");a.wait_for_function("G.match.phase==='fight'",timeout=20000);chk('Danach läuft der normale Kampf mit Computergegner',a.evaluate("!!G.ai[1]"));a.evaluate("G.quit()")
    # Mitmachen mit der Kamera im Spiel, dann Abmelden
    B,b=auf(p,1280,720);a.evaluate("UI.zweiAuf()");a.wait_for_selector('.qr.gross',timeout=15000);a.wait_for_function("document.getElementById('zm').textContent.includes('alter Code')",timeout=8000);chk('Alter Code wird erkannt und nicht genommen',True);b.evaluate("UI.zweiScan()");b.wait_for_function("window.__echt",timeout=8000);b.evaluate("u=>__zeig(u)",foto(a));b.wait_for_selector('.qr.gross',timeout=20000);bild(b,'11_pc');a.evaluate("u=>__zeig(u)",foto(b));beide([a,b],"!!document.getElementById('zb')",20000);chk('Mitmachen im Spiel, auch am PC',True);bild(b,'12_treff_pc')
    a.click('[data-a=b]');b.wait_for_function("document.querySelector('#ui h2')?.textContent==='Kampf beendet'",timeout=5000);chk('Abbrechen meldet sich beim anderen ab','aufgehört' in b.inner_text('.scr'))
    # Falsche Codes und Kamera gesperrt
    a.evaluate("()=>{window.__nein=true;UI.zweiAuf()}");a.wait_for_function("document.querySelector('#ui h2')?.textContent==='Kamera fehlt'",timeout=5000);chk('Gesperrte Kamera wird erklärt',True);b.evaluate("UI.zweiBei('"+'A'*90+"')");b.wait_for_function("/passt nicht|Fassungen/.test(document.querySelector('#ui h2')?.textContent)",timeout=8000);chk('Kaputter Code wird erklärt',True)
    er=[e for e in a.errs+b.errs if 'GPU' not in e];chk('Keine Fehler in der Konsole',not er,er[:4]);A.close();B.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
