# Oberfläche: Schrägbuchstaben ganz, Bildraten-Anzeige verdeckt nichts, Ergebnis-Knöpfe in einer Zeile und nichts darunter versteckt
import sys,os,io;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
from PIL import Image,ImageChops
ok=fehl=0;BILD=os.environ.get('BILD')
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x,flush=True)
# Künstlich schräg wie bei Bahnschrift: Die Regel @font-face nennt nur den geraden Schnitt, den schrägen rechnet der Browser
FONT='@font-face{font-family:Probe;src:local("Anton Regular"),local("Anton-Regular"),local("DejaVu Sans Bold"),local("Liberation Sans Bold")}:root{--f:Probe}#fps,.vl,.lb{display:none!important}*{animation:none!important;transition:none!important}'
# Dieselbe Schrift einmal mit Verlauf (kann abschneiden), einmal ohne: Es darf keine Farbe fehlen
VOLL='SEL{background:none!important;color:#fff!important;-webkit-text-fill-color:#fff!important}'
def ganz(pg,sel,feld):
    # Grund schwarz, damit nur die Schrift zählt
    pg.evaluate("s=>{const g=document.createElement('style');g.id='pr0';g.textContent='#gl,#hud,.scr::before{visibility:hidden}.scr,#load{background:#000!important}';document.head.append(g)}",sel)
    def bild():
        r=pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.x,r.y,r.width,r.height]}",feld);x=max(0,r[0]-30);y=max(0,r[1]-8);d=pg.screenshot(clip={'x':x,'y':y,'width':r[2]+90,'height':r[3]+16});return Image.open(io.BytesIO(d)).convert('L').point(lambda v:255 if v>60 else 0)
    a=bild();pg.evaluate("t=>{const g=document.createElement('style');g.id='pr1';g.textContent=t;document.head.append(g)}",VOLL.replace('SEL',sel));b=bild();pg.evaluate("()=>{for(const i of['pr0','pr1'])document.getElementById(i).remove()}")
    if BILD:a.save(f"{BILD}/schrift_{feld.strip('.#').replace(' ','_')}.png")
    # Kantenglättung zählt nicht: fehlende Punkte erst nach dem Abschleifen um einen Punkt
    from PIL import ImageFilter
    f=ImageChops.subtract(b,a).filter(ImageFilter.MinFilter(3));return sum(1 for v in f.tobytes() if v),sum(1 for v in b.tobytes() if v)
ERG="""([sieg,b])=>{const m=G.match,w=sieg?0:1;G.cfg.kar.punkte=sieg?2:0;m.f[w].rounds=2;m.f[1-w].rounds=0;m.log=[1,2].map(r=>({round:r,w,score:sieg?[17,1]:[1,17],why:'Punktabstand'}));m.winner=m.roundWinner=w;m.f[0].x=-1;m.f[1].x=1;m.counted=true;m.gain=sieg?{stars:2,unlock:[],punkte:1,champ:true}:{stars:0,unlock:[]};G.tip.weak=9;G.show=sieg?['win','lose']:['lose','win'];G.showT=[1,1];m.set('matchEnd');for(let i=0;i<30;i++)G.frame(1/60);G.draw()}"""
BRUCH="()=>{G.start('bruch',{stufe:'brett'});let n=0;while(n++<9000&&G.bruch.z!=='ende'){const b=G.bruch;if(b.z==='ziel'&&Math.abs(b.x)<.1)G.input.q={tech:b.tech};G.frame(1/60)}for(let i=0;i<130;i++)G.frame(1/60)}"
FPS="""()=>{F.classList.remove('hide');F.innerHTML='<b>100</b> Bilder/s<br><span>min 100 · Niedrig<i><br>Auflösung 100 %<u><br>Grafikkarte 12.5 ms</u></i></span>';const s=document.querySelector('#ui>.scr');if(F.parentNode!==(s||document.body))return['falscher Platz'];const a=F.getBoundingClientRect(),o=[],ov=r=>r.width&&r.height&&r.left<a.right-.5&&r.right>a.left+.5&&r.top<a.bottom-.5&&r.bottom>a.top+.5,W=s||document.getElementById('hud');if(!a.width||a.left<0||a.right>(s?s.clientWidth:innerWidth))o.push('außerhalb');
const t=document.createTreeWalker(W,NodeFilter.SHOW_TEXT);while(t.nextNode()){const n=t.currentNode;if(F.contains(n)||!n.data.trim()||!n.parentElement.checkVisibility({opacityProperty:!s}))continue;const g=document.createRange();g.selectNodeContents(n);if([...g.getClientRects()].some(ov))o.push(n.data.trim().slice(0,24))}for(const b of W.querySelectorAll('button,input,a,img,.card,#board,#st,#tk,#stick'))if(b.checkVisibility({opacityProperty:!s})&&ov(b.getBoundingClientRect()))o.push(b.id||b.className);return o}"""
NAV="""()=>{const s=document.querySelector('.scr'),n=s.querySelector('.res>nav'),B=[...n.querySelectorAll('.b')].map(b=>b.getBoundingClientRect()),v=s.scrollHeight-s.clientHeight;s.scrollTop=0;const o=s.classList.contains('mehr');s.scrollTop=9999;const u=n.querySelector('.b').getBoundingClientRect(),d=n.previousElementSibling.getBoundingClientRect(),h=document.querySelector('.res h1').getBoundingClientRect();return{n:B.length,zeilen:new Set(B.map(r=>Math.round(r.top))).size,hoch:Math.min(...B.map(r=>r.height)),rechts:Math.max(...B.map(r=>r.right))<=s.clientWidth,unten:u.bottom<=innerHeight+.5,frei:u.top-d.bottom,quer:s.scrollWidth-s.clientWidth,roll:v,mehr:o,text:[...n.querySelectorAll('.b')].every(b=>b.scrollWidth<=b.clientWidth+1)}}"""
SEITEN={'Menü':'UI.main()','Turnier':'UI.tour()','Freier Kampf':'UI.level()','Bruchtest':'UI.bruchWahl()','Training':'UI.training()','Karriere':'UI.karriere()','Einstellungen':'UI.settings()','Hilfe':'UI.help()','Kämpfer':'UI.fighters()','Verein':'UI.verein()','Messung':"UI.messung([['Alles an',60,0],['ohne Schatten',61,0]],'780 × 360')",'Pause':'UI.pause()'}
GR=((568,320),(780,360),(915,412),(1280,720))
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);c=b.new_context(viewport={'width':780,'height':360},bypass_csp=True,has_touch=True,is_mobile=True);U=f'http://127.0.0.1:{serve()}/index.html?test=1&q=0'
    pg=c.new_page();pg.route('**/js/main.js',lambda r:r.abort());pg.goto(U);pg.add_style_tag(content=FONT);pg.evaluate("document.fonts.load('italic 800 40px Probe')");pg.wait_for_timeout(300)
    f,n=ganz(pg,'.vt span','.v3');chk('Vorspann: kein Buchstabe abgeschnitten',n>800 and f==0,[f,n]);pg.close()
    pg=c.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)));pg.goto(U);pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.evaluate("async()=>{window.UI=(await import('./js/ui.js')).UI;window.F=document.getElementById('fps');G.cfg.fps=true;G.cfg.tanz=false}")
    warte=lambda:pg.evaluate("G.bilder(performance.now())") # im Test läuft die Bildschleife nicht von selbst
    def groesse(w,h):pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(150)
    pg.wait_for_function("!document.getElementById('load')",timeout=20000);st=pg.add_style_tag(content=FONT);pg.evaluate("document.fonts.load('italic 800 40px Probe')");pg.wait_for_timeout(300);f,n=ganz(pg,'.menu h1.kt,.menu h1.kt em','.menu h1.kt');chk('Menü-Titel ganz',n>800 and f==0,[f,n])
    pg.evaluate("UI.settings()");pg.wait_for_timeout(200);f,n=ganz(pg,'h2','.scr h2');chk('Seiten-Überschrift ganz',n>500 and f==0,[f,n]);st.evaluate("e=>e.remove()")
    for w,h in GR:
        groesse(w,h);s=[]
        for k,v in SEITEN.items():
            pg.evaluate("c=>{(0,eval)(c)}",v);warte();r=pg.evaluate(FPS)
            if r:s.append((k,r))
        chk(f'{w}x{h}: Bildrate verdeckt auf keiner Menüseite etwas',not s,s)
    pg.evaluate("UI.main()")
    for name,sieg in(('Turniersieg',True),('Niederlage',False),('Bruchtest',None)):
        groesse(780,360)
        if sieg is None:pg.evaluate(BRUCH)
        else:
            pg.evaluate("async()=>{await G.startTour();UI.close()}");pg.wait_for_function("G.match&&G.opp",timeout=120000);warte()
            if sieg:
                for w,h in GR:groesse(w,h);r=pg.evaluate(FPS);chk(f'{w}x{h}: Bildrate verdeckt im Kampf nichts',not r,r)
            pg.evaluate(ERG,[sieg,0])
        if sieg:
            st=pg.add_style_tag(content=FONT);pg.wait_for_timeout(300);f,n=ganz(pg,'.erg h1','.erg h1');chk('Ergebnis-Überschrift ganz, auch das g',n>500 and f==0,[f,n]);st.evaluate("e=>e.remove()")
        for w,h in GR:
            groesse(w,h);pg.evaluate("document.querySelector('.scr').scrollTop=0");warte()
            try:pg.wait_for_function("(()=>{const s=document.querySelector('.scr');return s.classList.contains('mehr')===(s.scrollHeight-s.clientHeight>8)})()",timeout=4000)
            except Exception:pass
            r=pg.evaluate(FPS);v=pg.evaluate(NAV);pg.wait_for_timeout(60)
            if BILD:pg.evaluate("document.querySelector('.scr').scrollTop=0");pg.wait_for_timeout(350);pg.screenshot(path=f'{BILD}/{name}_{w}.png');pg.evaluate("document.querySelector('.scr').scrollTop=9999");pg.wait_for_timeout(350);pg.screenshot(path=f'{BILD}/{name}_{w}_unten.png')
            klein=h<=480;gut=(v['zeilen']==1 or not klein) and v['hoch']>=40 and v['rechts'] and v['unten'] and v['text'] and v['frei']>=0 and v['quer']<=0 and v['n']==(4 if sieg else 5 if sieg is None else 2) and v['mehr']==(v['roll']>8)
            chk(f'{name} {w}x{h}: Knöpfe, unten nichts verdeckt, Pfeil nur bei Bedarf, Bildrate frei',gut and not r,[v,r])
        pg.evaluate("G.quit()")
    chk('Keine Fehler',not pg.errs,pg.errs);b.close()
V=None
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=0',780,360,has_touch=True,is_mobile=True);R=[]
    for modus in('browser','fullscreen','standalone'):
        pg.evaluate("m=>{sessionStorage.setItem('modus',m)}",modus);pg.reload();pg.wait_for_function('window.G&&G.ready',timeout=240000);time.sleep(.5)
        pg.evaluate("()=>{const o=matchMedia.bind(window),m=sessionStorage.getItem('modus');window.matchMedia=q=>q.includes('display-mode')?{matches:q.includes(m)}:o(q);window.VOLL=0;document.documentElement.requestFullscreen=()=>{VOLL++;return Promise.resolve()}}");pg.locator('[data-a=we]').click();pg.wait_for_timeout(500);R.append(pg.evaluate("VOLL"))
    chk('Installierte App fordert kein Vollbild an (kein Hinweis), Browser schon',R==[1,0,0],R);b.close()
print(ok,'ok,',fehl,'fehlen');sys.exit(fehl>0)
