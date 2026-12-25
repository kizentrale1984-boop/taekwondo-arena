# Automatische Grafikstufe und „Sehr niedrig“: schätzen, messen, merken, im Kampf nachregeln; gleiche Regeln auf allen Stufen
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
AUTO="JSON.parse(localStorage.getItem('tkd-auto'))"
bereit=lambda pg:pg.wait_for_function('window.G&&G.ready',timeout=240000)
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1',780,360,has_touch=True,is_mobile=True);err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
    s=lambda **k:pg.evaluate("k=>STUFE.schaetze(k)",k)
    r=[s(kerne=8,ram=4,gpu='ANGLE (ARM, Mali-G52 MC2, OpenGL ES 3.2)'),s(kerne=8,ram=4,gpu='Mali-G68'),s(kerne=8,ram=8,gpu='Adreno (TM) 660'),s(kerne=6,gpu='Apple GPU'),s(kerne=8,ram=2),s(kerne=8,ram=8,gpu='Mali-G510'),s(kerne=8,ram=4,gpu='Adreno (TM) 610')];chk('Schätzung: A14, Mittelklasse, gutes Handy, iPhone, wenig Speicher',r==[-1,0,1,1,-1,1,-1],r)
    r=pg.evaluate("[[1,40],[1,25],[1,12],[1,4],[0,25],[0,12],[0,5],[-1,9],[-1,3],[2,15],[2,9]].map(a=>STUFE.urteil(...a))");chk('Messung ergibt die passende Stufe',r==[-1,0,1,2,-1,0,1,-1,0,1,2],r)
    r=pg.evaluate("""()=>{const L=[];localStorage.removeItem('tkd-auto');STUFE.merke({v:1,s:1,max:2,test:0,res:1});L.push(STUFE.gemessen(1,3),STUFE.offen(),STUFE.gemessen(2,30),STUFE.offen(),STUFE.gemessen(1,3),STUFE.lies().max);STUFE.tiefer(1);L.push(STUFE.lies().s,STUFE.lies().max);STUFE.tiefer(-1);L.push(STUFE.lies().s);localStorage.setItem('tkd-auto','kaputt');L.push(STUFE.lies());return L}""");chk('Kein Hin und Her: nach unten ist endgültig, kaputter Eintrag schadet nicht',r==[2,True,1,False,1,1,0,0,-1,None],r)
    # Nachregeln im Kampf, ohne echte Bildzeiten: r = Auflösung, t = Bildzeit
    REG="""([q,t])=>{G.cfg.quality=q;localStorage.setItem('tkd-auto',JSON.stringify({v:1,s:G.stufe,max:2,test:3,res:1}));G.tiefer=false;G.halb=false;let r=1,n=0;const setz=o=>{const a=t>o.ab&&r>o.min?Math.max(o.min,r*o.faktor):r,w=a!==r;r=a;G.res=r;return w};while(n++<20&&!G.tiefer&&!G.halb)G.handy(r,t,setz);return[+r.toFixed(2),n,G.tiefer,!!G.halb]}"""
    for q in(-1,0,1):
        pg.goto(pg.url.split('?')[0]+'?test=1&q=%d'%q);bereit(pg);
        x=pg.evaluate(REG,[q,60]);chk(f'Stufe {q} von Hand: regelt schnell herunter und bietet Hilfe an',x[0]==.55 and x[1]<=21 and (x[2]=='hand' if q>=0 else not x[2] and not x[3]),x)
        if q<0:
            chk('Sehr niedrig: Name',pg.evaluate("G.stufeName+G.q")=='Sehr niedrig0');x=pg.evaluate(REG,[q,30]);chk('Sehr niedrig: schwankt es, gleichmäßig 30',x[3] and x[0]==.55,x)
            z=pg.evaluate("()=>{G.start('fight',{seed:5,quick:true});let i=0;while(i++<900&&G.match.phase!=='fight')G.frame(1/60);G.R.info.autoReset=false;G.R.info.reset();G.draw();const r=G.R.info.render;return[r.calls,r.triangles]}");chk('Sehr niedrig: höchstens 60 Aufträge und 130.000 Dreiecke',z[0]<=60 and z[1]<=130000,z)
            if len(sys.argv)>1:pg.screenshot(path=sys.argv[1]+'/leicht.png',timeout=90000)
        x=pg.evaluate("()=>{const m=(G.start('demo',{seed:77}),G.match);let h=0;for(let i=0;i<3600;i++){G.frame(1/60);if(G.match===m)for(const f of m.f)h=(h*31+Math.round((f.x*7+f.z*13+f.st)*1e4)+f.score)|0}return[h,m.f.map(f=>f.score),m.round]}")
        if q<0:logik=x
        else:chk(f'Kampflogik auf Stufe {q} genau wie auf „Sehr niedrig“',x==logik,[x,logik])
        pg.evaluate("G.quit()")
    # Knopf auf der Ergebnis-Seite und Rückkehr ins Menü
    pg.evaluate("()=>{G.cfg.quality='1';G.neuLaden=()=>{window.LADEN=(window.LADEN||0)+1};G.tiefer='hand';G.start('fight',{seed:4,quick:true});let n=0;while(n++<900&&G.match.phase!=='fight')G.frame(1/60);G.match.f[1].rounds=1;G.match.f[1].score=9;G.match.time=1;n=0;while(n++<9000&&!document.querySelector('.erg'))G.frame(1/60)}")
    pg.locator('[data-a=fl]').click();r=pg.evaluate(f"[window.LADEN,G.cfg.quality,{AUTO}.s]");chk('Knopf „Flüssiger spielen“ stellt eine Stufe leichter',r==[1,'auto',0],r)
    pg.evaluate("()=>{G.tiefer='auto';G.quit()}");time.sleep(1.3);chk('Auto stellt im Menü selbst um',pg.evaluate("LADEN")==2 and 'angepasst' in pg.inner_text('#ui'))
    pg.evaluate("async()=>{G.tiefer=false;(await import('./js/ui.js')).UI.settings()}");chk('Einstellungen: alle sechs Stufen',pg.locator('[data-a=q]').count()==6);r=pg.evaluate("[...document.querySelectorAll('[data-a=q]')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&b.scrollWidth<=b.clientWidth+1})");chk('Einstellungen: Knöpfe passen aufs Handy',r)
    pg.set_viewport_size({'width':568,'height':320});time.sleep(1);chk('Auch auf 568 Punkten Breite',pg.evaluate("[...document.querySelectorAll('[data-a=q]')].every(b=>b.getBoundingClientRect().right<=innerWidth)&&document.querySelector('.gfx>div').offsetWidth>300"))
    if len(sys.argv)>1:pg.screenshot(path=sys.argv[1]+'/einst.png',timeout=90000)
    chk('Keine Fehler',not err,err)
    # Echter erster Start ohne Prüfmodus: dieser Rechner ist sehr langsam, also muss Auto ganz unten landen und danach stehen bleiben
    pg.goto('about:blank');u=[];c=b.new_context(viewport={'width':480,'height':270},has_touch=True,is_mobile=True);p2=c.new_page();p2.on('load',lambda:u.append(1));e2=[];p2.on('pageerror',lambda e:e2.append(str(e)))
    def warte(f):
        for _ in range(300):
            try:
                if p2.evaluate(f):return
            except Exception:pass # lädt gerade neu
            time.sleep(1)
    p2.goto(f'http://127.0.0.1:{serve()}/index.html');warte("!!(window.G&&G.ready&&STUFE.lies().test>=3)");time.sleep(2);r=p2.evaluate(f"[{AUTO},G.stufeName,G.eichMs]");chk('Erster Start: gemessen und gemerkt',r[0]['s']==-1 and r[1]=='Sehr niedrig',r);n=len(u);p2.reload();warte("!!(window.G&&G.ready)");time.sleep(3);chk('Danach kein neues Messen, keine Ladeschleife',n<=3 and len(u)==n+1 and p2.evaluate("G.eichMs===undefined"),[n,len(u)]);chk('Keine Fehler beim ersten Start',not e2,e2);b.close()
print(ok,'ok,',fehl,'fehlen');sys.exit(fehl>0)
