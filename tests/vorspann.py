# Vorspann, Name und Symbole: läuft ab, lässt sich überspringen, kommt nach dem Neuladen nicht noch einmal
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
from PIL import Image
ok=fehl=0
def chk(n,b):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n)
def warte(f,t):
    e=time.time()+t
    while time.time()<e:
        try:
            if f():return True
        except Exception:pass
        time.sleep(.1)
    return False
m=json.load(open(ROOT+'/manifest.webmanifest'));chk('Name im Manifest',m['short_name']=='CHAGI' and 'TG Nettetal' in m['name'])
for i in m['icons']:im=Image.open(ROOT+'/'+i['src']);chk(f"Symbol {i['src']}",im.size==tuple(map(int,i['sizes'].split('x'))));
chk('Maske ohne Durchsicht',Image.open(ROOT+'/icon-verein-maske.png').mode=='RGB')
P="(()=>{const L=document.getElementById('load');return L?L.className:'weg'})()";D="!!(window.G&&G.ready)"
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);U=f'http://127.0.0.1:{serve()}/index.html?q=0'
    for tipp in(False,True):
        c=b.new_context(viewport={'width':480,'height':270});pg=c.new_page();err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda x:err.append(x.text) if x.type=='error' else None);t=time.time();pg.goto(U);chk('Vorspann läuft',warte(lambda:pg.evaluate(P)=='los',5))
        if tipp:time.sleep(.3);pg.mouse.click(200,120);chk('Tippen überspringt',warte(lambda:'fertig' in pg.evaluate(P),3))
        else:chk('Vorlesbar',pg.evaluate("[...document.querySelectorAll('.vt>div')].map(e=>e.getAttribute('aria-label')).join()")=='TG NETTETAL,TAEKWONDO,CHAGI');chk('Vereinsname bleibt stehen',warte(lambda:'fertig' in pg.evaluate(P),60) and time.time()-t>4)
        chk('Menü erscheint',warte(lambda:pg.evaluate(D) and 'CHAGI' in pg.inner_text('h1.kt'),120));chk('Vorspann danach weg',warte(lambda:pg.evaluate(P)=='weg',20));chk(f'keine Fehler {err}',not err)
        if not tipp:pg.reload();chk('Nach Neuladen steht das Bild sofort',warte(lambda:'fertig' in pg.evaluate(P),2) and warte(lambda:pg.evaluate(D),120))
        c.close()
    b2=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"])
    for wahl,soll in(('{}',True),('{"klang":{"vorspann":"aus"}}',False)):
        c=b2.new_context(viewport={'width':480,'height':270});c.add_init_script("window.TON=[];const A0=Audio;window.Audio=function(u){const a=new A0(u);TON.push(a);return a};if(!localStorage.getItem('tkd-cfg'))localStorage.setItem('tkd-cfg','%s')"%wahl);pg=c.new_page();pg.goto(U);an=warte(lambda:pg.evaluate("TON.some(a=>!a.paused&&a.currentTime>.2)"),6);chk(f'Vorspann-Ton {"läuft von selbst mit" if soll else "bleibt aus, wenn abgewählt"}',an==soll)
        if soll:pg.mouse.click(200,120);chk('Ton blendet nach dem Überspringen aus',warte(lambda:pg.evaluate("TON[0].paused"),25))
        c.close()
    c=b2.new_context(viewport={'width':480,'height':270});c.add_init_script("window.TON=[];const A0=Audio;window.Audio=function(u){const a=new A0(u);TON.push(a);return a}");pg=c.new_page();pg.goto(U);warte(lambda:pg.evaluate("!!(window.G&&G.ready)"),120);pg.keyboard.press('Tab');chk('Menümusik läuft wirklich, auch mit den Sicherheitsregeln der Seite',warte(lambda:pg.evaluate("TON.some(a=>a.src.startsWith('blob:')&&a.currentTime>.3)"),40));c.close()
    b2.close()
    c=b.new_context(viewport={'width':480,'height':270});c.add_init_script("window.TON=[];window.NEIN=true;const P=HTMLMediaElement.prototype,o=P.play;P.play=function(){TON.push([this.src.split('/').pop(),NEIN,this.currentTime]);return NEIN?Promise.reject(new DOMException('x','NotAllowedError')):Promise.resolve()}");pg=c.new_page();pg.goto(U);warte(lambda:pg.evaluate("TON.length")==1,8);pg.evaluate("NEIN=false");pg.mouse.click(200,120);time.sleep(.5);pg.mouse.click(200,120);time.sleep(.3);r=pg.evaluate("TON");chk('Ton vor dem Tippen verboten: Trommel kommt beim ersten Tippen, nur einmal '+str(r),len(r)==2 and r[1][0]=='vorspann_neu.mp3');c.close()
    c=b.new_context(viewport={'width':480,'height':270},reduced_motion='reduce');pg=c.new_page();pg.goto(U);chk('Weniger Bewegung gewünscht: steht still',warte(lambda:'fertig' in pg.evaluate(P),3));b.close()
print(ok,'ok,',fehl,'fehlen');sys.exit(fehl>0)
