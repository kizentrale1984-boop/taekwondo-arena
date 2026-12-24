# Gesichtsscan im Browser mit nachgestellter Kamera (Bilder unseres eigenen Modellkopfs, keine echte Person) und den echten Sicherheitsregeln der Seite
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n)
KAMERA="""(()=>{window.kam={bild:'vorn',offen:0,verboten:false,ruf:0};navigator.mediaDevices??={};const B={},c=document.createElement('canvas');c.width=640;c.height=480;const g=c.getContext('2d');for(const n of['vorn','links','rechts']){const i=B[n]=new Image();i.src='tests/bilder/modell_'+n+'.webp'}
 setInterval(()=>{if(!kam.offen)return;const b=B[kam.bild];g.fillStyle='#222';g.fillRect(0,0,640,480);if(b?.complete)g.drawImage(b,0,0);g.fillStyle=`rgb(${kam.offen++%200},0,0)`;g.fillRect(0,0,2,2)},50);
 navigator.mediaDevices.getUserMedia=async o=>{kam.ruf++;if(kam.verboten)throw new DOMException('nein','NotAllowedError');kam.offen=1;const s=c.captureStream(20);const t=s.getTracks()[0],st=t.stop.bind(t);t.stop=()=>{kam.offen=0;st()};return s}})()"""
UIG="async()=>{window.UI=(await import('./js/ui.js')).UI}"
def warte(f,t=60):
    e=time.time()+t
    while time.time()<e:
        try:
            if f():return True
        except Exception:pass
        time.sleep(.1)
    return False
def seite(p,w,h,mob=False):
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);c=b.new_context(viewport={'width':w,'height':h},**({'has_touch':True,'is_mobile':True} if mob else {}));c.add_init_script(KAMERA);pg=c.new_page();pg.errs=[];pg.fremd=[];pg.lib=0
    pg.on('pageerror',lambda e:pg.errs.append(str(e)[:200]));pg.on('dialog',lambda d:(pg.errs.append('Meldung: '+d.message),d.accept()))
    def rq(r):
        if r.url.startswith('http') and '127.0.0.1' not in r.url:pg.fremd.append(r.url)
        if '/lib/gesicht/' in r.url:pg.lib+=1
    pg.on('request',rq);pg.goto(f'http://127.0.0.1:{serve()}/index.html?test=1&q=1');chk('Spiel startet',warte(lambda:pg.evaluate('!!(window.G&&G.ready)'),240));pg.evaluate(UIG);return b,pg
T=lambda pg:pg.evaluate("document.getElementById('sh')?.textContent||''")
N=lambda pg:pg.evaluate("document.querySelectorAll('#sp i.ok').length")
def scanne(pg,i):
    pg.evaluate("kam.bild='vorn'");pg.click(f'[data-a="s{i}"]');a=warte(lambda:N(pg)==1,90);pg.evaluate("kam.bild='links'");b=warte(lambda:N(pg)==2);c=warte(lambda:'anderen' in T(pg));pg.evaluate("kam.bild='rechts'");return a,b,c,warte(lambda:pg.is_visible('#eok'))
with sync_playwright() as p:
    for w,h,mob in((960,540,False),(780,360,True)):
        b,pg=seite(p,w,h,mob);n='Handy' if mob else 'PC';chk(f'{n}: Erkennung wird nicht von selbst geladen',pg.lib==0)
        pg.click('[data-a="k"]');chk(f'{n}: Scan-Knöpfe sichtbar',pg.is_visible('[data-a="s0"]') and pg.is_visible('[data-a="s1"]'));r=scanne(pg,0);chk(f'{n}: Scan läuft durch drei Ansichten {r}',all(r));chk(f'{n}: Kamera danach aus, Spielbild läuft wieder',pg.evaluate("kam.offen===0&&!G.still"))
        chk(f'{n}: Form und Seiten benutzt',warte(lambda:pg.evaluate("G.figs[0].fund?.form&&G.figs[0].fund?.seiten"),20))
        P=pg.evaluate("UI._st.pts");chk(f'{n}: Augen richtig {P["eL"]} {P["eR"]}',abs(P['eL'][0]-286)<9 and abs(P['eR'][0]-354)<9)
        chk(f'{n}: Speichern im Bild',pg.evaluate("(()=>{const r=document.getElementById('eok').getBoundingClientRect();return r.bottom<=innerHeight&&r.right<=innerWidth})()"))
        pg.evaluate("kam.vor=JSON.stringify(G.faces[0].scan.q[70])");pg.click('[data-a="ok"]');chk(f'{n}: gespeichert, Erkennung wieder weg',warte(lambda:pg.is_visible('[data-a="s0"]') and pg.evaluate("document.querySelectorAll('iframe').length===0")))
        e=list(pg.errs);pg.reload();warte(lambda:pg.evaluate('!!(window.G&&G.ready)'),240);pg.evaluate(UIG);chk(f'{n}: nach Neustart noch da',pg.evaluate("!!(G.figs[0].fund?.form&&G.figs[0].fund?.seiten&&G.faces[0].scan.seiten.length===2)"));chk(f'{n}: keine Anfrage an fremde Adressen',not pg.fremd);chk(f'{n}: keine Fehler {e+pg.errs}',not e and not pg.errs)
        if not mob:
            # Bearbeiten: verschobener Punkt zieht die Nachbarn mit
            pg.click('[data-a="k"]');pg.click('[data-a="e0"]');v=pg.evaluate("(()=>{const s=UI._st,a=s.crop().scan.q.map(q=>q.slice());s.pts.ch[1]+=12;const b=s.crop().scan.q;return[b[92][1]-a[92][1],b[4][1]-a[4][1]]})()");chk(f'Verschobenes Kinn zieht den Kiefer mit {v}',v[0]-v[1]>5);pg.click('[data-a="b"]')
            # Abbrechen, verbotene Kamera
            pg.click('[data-a="s1"]');warte(lambda:pg.evaluate('kam.offen>0'));pg.click('[data-a="b"]');chk('Abbrechen schaltet die Kamera aus',warte(lambda:pg.evaluate("kam.offen===0&&!G.still&&document.querySelectorAll('iframe').length===0"),15))
            pg.evaluate("kam.bild='vorn'");pg.click('[data-a="s1"]');warte(lambda:N(pg)==1,60);pg.click('[data-a="nv"]');chk('Nur das Bild von vorn reicht auch',warte(lambda:pg.is_visible('#eok')) and warte(lambda:pg.evaluate("G.figs[1].fund?.form&&!G.figs[1].fund?.seiten"),15));pg.click('[data-a="b"]')
            pg.evaluate("kam.verboten=true");pg.click('[data-a="s1"]');chk('Verbotene Kamera wird erklärt',warte(lambda:'nicht erlaubt' in T(pg),15));pg.click('[data-a="b"]')
            # normales Foto
            D=os.path.dirname(os.path.abspath(__file__))+'/bilder/';pg.click('[data-a="e1"]');pg.set_input_files('#ef',D+'modell_vorn.webp');chk('Foto: Punkte automatisch',warte(lambda:'gefunden' in pg.inner_text('#et'),60));P=pg.evaluate("UI._st.pts");chk('Foto: Augen richtig',abs(P['eL'][0]-286)<9 and abs(P['eR'][0]-354)<9);chk('Foto: Form von vorn',warte(lambda:pg.evaluate("G.figs[1].fund?.form&&!G.figs[1].fund?.seiten"),15))
            from PIL import Image;Image.new('RGB',(500,400),(90,120,150)).save('/tmp/leer.png');pg.set_input_files('#ef','/tmp/leer.png');chk('Foto ohne Gesicht: Hinweis',warte(lambda:'Kein Gesicht' in pg.inner_text('#en'),60));pg.click('[data-a="ok"]');chk('Foto ohne Gesicht lässt sich trotzdem speichern',warte(lambda:pg.is_visible('[data-a="s1"]')))
            # ohne Bibliothek
            pg.route('**/lib/gesicht/**',lambda r:r.abort());pg.evaluate("kam.verboten=false");pg.click('[data-a="e1"]');pg.set_input_files('#ef',D+'modell_vorn.webp');chk('Ohne Netz: Punkte von Hand',warte(lambda:'von Hand' in pg.inner_text('#en'),60) and pg.is_visible('#eok'));pg.click('[data-a="b"]');pg.click('[data-a="s1"]');chk('Ohne Netz: Scan erklärt es',warte(lambda:'Internetverbindung' in T(pg),60) and pg.evaluate('kam.offen===0'));pg.click('[data-a="b"]')
            chk(f'Keine Fehler {pg.errs}',not pg.errs)
        b.close()
print(ok,'ok,',fehl,'fehlen');sys.exit(fehl>0)
