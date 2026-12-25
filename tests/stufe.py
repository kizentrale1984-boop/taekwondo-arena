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
    r=pg.evaluate("[[true,8,4],[true,8,8],[true,4,8],[true,8],[false,4,4]].map(a=>STUFE.auto_(...a))");chk('Auto: nur nach Kernen und Speicher',r==[0,1,0,0,2],r)
    # Nachregeln im Kampf, ohne echte Bildzeiten: r = Auflösung, t = Bildzeit
    REG="""([q,t])=>{G.cfg.quality=q;G.tiefer=false;G.halb=false;let r=1,n=0;const setz=o=>{const a=t>o.ab&&r>o.min?Math.max(o.min,r*o.faktor):r,w=a!==r;r=a;G.res=r;return w};while(n++<20&&!G.tiefer&&!G.halb)G.handy(r,t,setz);return[+r.toFixed(2),n,G.tiefer,!!G.halb]}"""
    for q in(-1,0,1):
        pg.goto(pg.url.split('?')[0]+'?test=1&q=%d'%q);bereit(pg);
        x=pg.evaluate(REG,[q,60]);chk(f'Stufe {q} von Hand: regelt schnell herunter und bietet Hilfe an',x[0]==.55 and x[1]<=21 and (x[2] if q>=0 else not x[2] and not x[3]),x)
        if q<0:
            chk('Sehr niedrig: Name',pg.evaluate("G.stufeName+G.q")=='Sehr niedrig0');x=pg.evaluate(REG,[q,30]);chk('Sehr niedrig: schwankt es, gleichmäßig 30',x[3] and x[0]==.55,x)
            z=pg.evaluate("()=>{G.start('fight',{seed:5,quick:true});let i=0;while(i++<900&&G.match.phase!=='fight')G.frame(1/60);G.R.info.autoReset=false;G.R.info.reset();G.draw();const r=G.R.info.render;return[r.calls,r.triangles]}");chk('Sehr niedrig: höchstens 60 Aufträge und 130.000 Dreiecke',z[0]<=60 and z[1]<=130000,z)
            if len(sys.argv)>1:pg.screenshot(path=sys.argv[1]+'/leicht.png',timeout=90000)
        x=pg.evaluate("()=>{const m=(G.start('demo',{seed:77}),G.match);let h=0;for(let i=0;i<3600;i++){G.frame(1/60);if(G.match===m)for(const f of m.f)h=(h*31+Math.round((f.x*7+f.z*13+f.st)*1e4)+f.score)|0}return[h,m.f.map(f=>f.score),m.round]}")
        if q<0:logik=x
        else:chk(f'Kampflogik auf Stufe {q} genau wie auf „Sehr niedrig“',x==logik,[x,logik])
        pg.evaluate("G.quit()")
    # Knopf auf der Ergebnis-Seite und Rückkehr ins Menü
    pg.evaluate("()=>{G.cfg.quality='1';G.neuLaden=()=>{window.LADEN=(window.LADEN||0)+1};G.tiefer=true;G.start('fight',{seed:4,quick:true});let n=0;while(n++<900&&G.match.phase!=='fight')G.frame(1/60);G.match.f[1].rounds=1;G.match.f[1].score=9;G.match.time=1;n=0;while(n++<9000&&!document.querySelector('.erg'))G.frame(1/60)}")
    pg.locator('[data-a=fl]').click();r=pg.evaluate("[window.LADEN,G.cfg.quality]");chk('Knopf „Flüssiger spielen“ stellt eine Stufe leichter',r==[1,'0'],r)
    pg.evaluate("()=>{G.tiefer=true;G.quit()}");time.sleep(1.5);chk('Im Menü stellt sich nichts von selbst um',pg.evaluate("LADEN")==1 and 'Einstellungen' in pg.inner_text('#ui'))
    pg.evaluate("async()=>{G.tiefer=false;(await import('./js/ui.js')).UI.settings()}");chk('Einstellungen: alle sechs Stufen',pg.locator('[data-a=q]').count()==6);r=pg.evaluate("[...document.querySelectorAll('[data-a=q]')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&b.scrollWidth<=b.clientWidth+1})");chk('Einstellungen: Knöpfe passen aufs Handy',r)
    pg.set_viewport_size({'width':568,'height':320});time.sleep(1);chk('Auch auf 568 Punkten Breite',pg.evaluate("[...document.querySelectorAll('[data-a=q]')].every(b=>b.getBoundingClientRect().right<=innerWidth)&&document.querySelector('.gfx>div').offsetWidth>300"))
    if len(sys.argv)>1:pg.screenshot(path=sys.argv[1]+'/einst.png',timeout=90000)
    chk('Keine Fehler',not err,err)
    # Echter Start ohne Prüfmodus: ein gutes Handy (8 Kerne, 8 GB) bekommt „Mittel“, auch mit altem, falschem Eintrag, und lädt genau einmal
    c=b.new_context(viewport={'width':480,'height':270},has_touch=True,is_mobile=True);c.add_init_script("Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});if(!localStorage.getItem('da')){localStorage.setItem('da','1');localStorage.setItem('tkd-auto','{\"v\":1,\"s\":-1,\"max\":-1,\"test\":3,\"res\":1}')}")
    p2=c.new_page();u=[];p2.on('load',lambda:u.append(1));e2=[];p2.on('pageerror',lambda e:e2.append(str(e)))
    def warte():
        for _ in range(200):
            if p2.evaluate("!!(window.G&&G.ready)"):return True
            time.sleep(1)
    B=f'http://127.0.0.1:{serve()}/index.html';p2.goto(B);w=warte();time.sleep(3);r=p2.evaluate("[G.stufeName,localStorage.getItem('tkd-auto')]");chk('Gutes Handy: Mittel, falscher Eintrag gelöscht, lädt nur einmal',w and r==['Mittel',None] and len(u)==1,[r,len(u)])
    # Notausgang: „Sehr niedrig“ kam zweimal nicht bis ins Menü
    p2.evaluate("()=>{G.cfg.quality='-1';G.save();localStorage.setItem('tkd-versuch','2')}");p2.reload();warte();r=p2.evaluate("[G.stufeName,G.cfg.quality,localStorage.getItem('tkd-versuch')]");chk('Hängt „Sehr niedrig“ beim Laden, startet „Niedrig“',r==['Niedrig','0',None],r)
    p2.evaluate("()=>{G.cfg.quality='-1';G.save()}");p2.reload();warte();r=p2.evaluate("[G.stufeName,localStorage.getItem('tkd-versuch')]");chk('„Sehr niedrig“ von Hand bleibt',r==['Sehr niedrig',None],r);chk('Keine Fehler beim echten Start',not e2,e2);b.close()
print(ok,'ok,',fehl,'fehlen');sys.exit(fehl>0)
