# Bedienung, Ton und Menüwege prüfen: python3 tests/functional.py
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=bad=0
def chk(n,c):
    global ok,bad;ok+=bool(c);bad+=not c;print(('ok    ' if c else 'FEHLT ')+n)
F="n=>{for(let i=0;i<n;i++)G.frame(1/60)}"
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=0',900,500);pg.wait_for_function('window.G&&G.ready',timeout=90000)
    # Ton mithören
    pg.evaluate("""()=>{const A=AudioContext.prototype.createWaveShaper;AudioContext.prototype.createWaveShaper=function(){const c=A.call(this);window.an=this.createAnalyser();an.fftSize=2048;c.connect(an);window.ac=this;return c};window.peak=()=>{const d=new Float32Array(2048);an.getFloatTimeDomainData(d);return Math.max(...d.map(Math.abs))}}""")
    # Turnier: Sieg bringt den nächsten Kampf, Niederlage nicht; Aufgaben zählen; Gegner wird danach wieder abgelegt
    pg.click('[data-a="tu"]');pg.click('[data-a="go"]');pg.wait_for_function("G.match&&G.opp",timeout=30000);chk('Turnier startet mit eigenem Gegner',pg.evaluate("G.opp.name==='Mila'&&document.getElementById('n1').textContent==='Mila'"));chk('Drei Aufgaben',pg.evaluate("G.tasks.length===3"))
    E="w=>{const m=G.match;m.f[w].rounds=2;m.log=[{round:1,w,score:[5,3],why:'Zeit'}];m.winner=m.roundWinner=w;m.set('matchEnd');for(let i=0;i<3;i++)G.frame(1/60)}"
    pg.evaluate(E,1);chk('Niederlage: gleicher Kampf bleibt',pg.evaluate("G.cfg.tour.stage===0"));pg.click('[data-a="tu"]');pg.evaluate(E,0);chk('Sieg: nächste Stufe',pg.evaluate("G.cfg.tour.stage===1"));chk('Sterne gutgeschrieben',pg.evaluate("G.cfg.tour.stars===G.tasks.filter(t=>t.done).length"));pg.click('[data-a="tu"]');chk('Turnierplan zeigt nächsten Gegner',pg.locator('text=Kampf gegen Jonas').count()==1);pg.click('[data-a="b"]');pg.wait_for_function("!G.opp&&G.figs[1]");pg.wait_for_timeout(300)
    pg.evaluate("G.cfg.tour={belt:5,stage:2,stars:0,best:{}}");pg.click('[data-a="tu"]');pg.click('[data-a="go"]');pg.wait_for_function("G.match&&G.opp",timeout=30000);pg.evaluate(E,0);pg.evaluate(F,600);chk('Turniersieg: schwarzer Gürtel, Turnier beginnt neu',pg.evaluate("G.cfg.tour.black&&G.cfg.tour.belt===0&&G.myBelt()===6"));pg.click('[data-a="q"]');pg.wait_for_function("!G.opp");pg.evaluate("G.cfg.tour={belt:0,stage:0,stars:0,best:{}};G.save()");pg.wait_for_timeout(300)
    # Siegerehrung, Karriere, Lektion, Gamepad
    pg.evaluate("G.cfg.tour={belt:1,stage:2,stars:0,best:{}};G.cfg.kar.punkte=0;G.cfg.mem={}");pg.click('[data-a="tu"]');pg.click('[data-a="go"]');pg.wait_for_function("G.match&&G.opp",timeout=30000);pg.evaluate(F,60);chk('Einlauf läuft',pg.evaluate("G.match.phase==='intro'&&G.arena.dim>.5"));pg.evaluate(E,0);chk('Siegerehrung startet',pg.evaluate("!!G.cere&&!document.querySelector('#ui h1')"));pg.evaluate(F,200);chk('Neuer Gürtel am Kämpfer',pg.evaluate("G.figs[0].mats.gear.userData.belt.value.getHex()===0x1f8a45"));pg.evaluate(F,400);chk('Danach das Ergebnis',pg.evaluate("!G.cere&&!!document.querySelector('#ui h1')"));chk('Finale bringt 2 Punkte',pg.evaluate("G.cfg.kar.punkte===2"));chk('Gegner merkt sich etwas',pg.evaluate("'Zoe' in G.cfg.mem||Object.keys(G.cfg.mem).length===1"))
    pg.click('[data-a="ka"]');pg.wait_for_function("!G.opp");pg.click('[data-a="p"][data-v="tempo"]');chk('Punkt verteilt',pg.evaluate("G.cfg.kar.tempo===1&&G.cfg.kar.punkte===1"));pg.click('[data-a="b"]');pg.click('[data-a="b"]');pg.evaluate("G.cfg.tour={belt:0,stage:0,stars:0,best:{}};G.cfg.kar.tempo=0;G.save()")
    pg.click('[data-a="t"]');pg.click('[data-a="l"][data-v="0"]');chk('Lektion startet',pg.evaluate("G.lesson.L.id==='abstand'"))
    pg.evaluate("()=>{const r=G.input.read;let k=0;G.input.read=()=>{const m=G.match,d=m.dist();return{mx:d>1.35?1:d<1.0?-1:0,mz:0,tech:d<1.4&&m.f[0].act==='idle'&&m.f[0].st>50?(k++%4===3?null:'dollyo'):null}};for(let i=0;i<3000&&!G.lesson.done;i++)G.frame(1/60);G.input.read=r}");chk('Lektion geschafft',pg.evaluate("G.lesson.done===true&&G.cfg.lek.abstand===1"));pg.click('#leN');chk('Nächste Lektion',pg.evaluate("G.lesson.i===1"));pg.keyboard.press('Escape');pg.click('[data-a="q"]')
    P="n=>{window.pb??=[];if(!window.pq){window.pq=1;navigator.getGamepads=()=>window.pb?[{connected:true,axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:window.pb.includes(i),value:0}))}]:[]}window.pb=[];G.padStep(.5);window.pb=n;G.padStep(.016)}"
    pg.evaluate(P,[13]);a1=pg.evaluate("document.activeElement.textContent");pg.evaluate(P,[13]);chk('Gamepad wählt im Menü',a1!=pg.evaluate("document.activeElement.textContent"));pg.evaluate("window.pb=null;G.padStep(.1);G.input.pad.active=false")
    pg.click('[data-a="f"]');pg.click('[data-a="l"][data-v="leicht"]');chk('Stufe gemerkt',pg.evaluate("G.cfg.level==='leicht'"));pg.click('[data-a="go"]');chk('Kampf startet',pg.evaluate("G.match&&G.mode==='fight'"))
    pg.evaluate(F,430);chk('Runde läuft',pg.evaluate("G.match.phase==='fight'"))
    keys={'KeyJ':'jirugi','KeyK':'ap','KeyL':'dollyo','Semicolon':'dollyoH','KeyU':'yop','KeyI':'naeryo','KeyO':'dwit','KeyP':'huryeo'}
    for k,t in keys.items():
        pg.evaluate("()=>{G.match.resetPositions();G.match.phase='fight';G.match.f[0].st=100;G.match.f[0].stale={}}");pg.keyboard.down(k);pg.evaluate(F,3);pg.keyboard.up(k);chk('Taste '+k+' = '+t,pg.evaluate("G.match.f[0].act==='attack'&&G.match.f[0].tech")==t)
    R="()=>{G.match.resetPositions();G.match.phase='fight';G.ai[1]={step:()=>({mx:0,mz:0})}}"
    pg.evaluate(R);x=pg.evaluate("G.match.f[0].x");pg.keyboard.down('KeyD');pg.evaluate(F,20);pg.keyboard.up('KeyD');chk('D geht vor',pg.evaluate("G.match.f[0].x")>x+.2)
    pg.evaluate(R);pg.keyboard.down('ArrowLeft');pg.evaluate(F,20);pg.keyboard.up('ArrowLeft');chk('Pfeil links geht zurück',pg.evaluate("G.match.f[0].x")<x-.2)
    pg.evaluate(R);pg.keyboard.down('KeyW');pg.evaluate(F,20);pg.keyboard.up('KeyW');chk('W geht nach hinten (weg von der Kamera)',pg.evaluate("G.match.f[0].z")<-.1)
    pg.evaluate(R);pg.keyboard.down('Space');pg.evaluate(F,12);chk('Leertaste blockt',pg.evaluate("G.match.f[0].act==='block'"));pg.keyboard.up('Space');pg.evaluate(F,3);chk('Block endet',pg.evaluate("G.match.f[0].act==='idle'"))
    for mod,act in[(None,'lean'),('KeyA','hop'),('KeyS','side')]:
        pg.evaluate(R);
        if mod:pg.keyboard.down(mod)
        pg.keyboard.press('ShiftLeft');pg.evaluate(F,3)
        if mod:pg.keyboard.up(mod)
        chk(f'Shift {mod or ""} = {act}',pg.evaluate("G.match.f[0].act")==act);pg.evaluate(F,40)
    pg.evaluate(R);pg.keyboard.press('KeyF');pg.evaluate(F,3);chk('F = Finte',pg.evaluate("G.match.f[0].act==='feint'"));pg.evaluate(F,8);pg.keyboard.press('KeyK');pg.evaluate(F,4);chk('Finte -> Tritt',pg.evaluate("G.match.f[0].act==='attack'"))
    pg.wait_for_timeout(300);pk=0
    for s in['S.body(.9)','S.body(.9,"ap")','S.body(.9,"dollyo")','S.body(.95,"dwit")','S.body(.4,"jirugi")','S.head(1,"naeryo")','S.head(1,"huryeo")','S.landen()','S.head(.9)','S.block()','S.whoosh(.5)','S.kihap(false,.8)','S.kihap(true,.8)','S.fall()','S.gong()','S.buzzer()','S.step()','S.point(3)','S.ooh(1)']:
        m=pg.evaluate("async s=>{const {S}=await import('/js/audio.js');new Function('S',s)(S);let m=0;for(let i=0;i<9;i++){await new Promise(r=>setTimeout(r,22));m=Math.max(m,peak())}return m}",s);pk=max(pk,m);chk(f'Ton {s} Pegel {m:.2f}',m>.02 and m<1.35)
    for s in['S.stoff(1)','S.schnalzen(1)','S.atem(1)']:
        m=pg.evaluate("async s=>{const {S}=await import('/js/audio.js');new Function('S',s)(S);let m=0;for(let i=0;i<9;i++){await new Promise(r=>setTimeout(r,22));m=Math.max(m,peak())}return m}",s);chk(f'Leiser Ton {s} Pegel {m:.3f}',m<.6)
    pg.keyboard.press('Escape');chk('Esc = Pause',pg.evaluate('G.paused'));t=pg.evaluate('G.match.time');pg.evaluate(F,60);chk('Pause hält die Uhr an',pg.evaluate('G.match.time')==t);pg.keyboard.press('Escape');chk('Esc = weiter',not pg.evaluate('G.paused'))
    pg.keyboard.press('Escape');pg.click('[data-a="n"]');chk('Neu starten',pg.evaluate("G.match.phase==='intro'&&!G.paused"));pg.keyboard.press('Escape');pg.click('[data-a="h"]');pg.click('[data-a="b"]');chk('Hilfe aus der Pause führt zurück',pg.locator('text=Weiter').count()==1);pg.click('[data-a="q"]');chk('Zum Menü',pg.evaluate("G.mode==='menu'"))
    r=pg.evaluate("async()=>{const {treffer,reagiere,leer}=await import('/js/treffer.js'),z={};for(const [n,o] of Object.entries({vorn:{tech:'ap',pow:24},seite:{tech:'dollyo',push:.75,pow:24},kopf:{tech:'dollyoH',head:true,push:.75,pow:34},oben:{tech:'naeryo',head:true,pow:36},block:{tech:'dollyo',block:true,push:.7,pow:24}})){const q=treffer(o),a=leer(),f={L:[0,0],R:[0,0]};let m=0,i=0;while(reagiere(q,1/60,'idle','L',a,f)&&i++<400)m=Math.max(m,...a.map(Math.abs));z[n]=[q.typ===n,m>0,i<200,a.every(x=>x===0)]}return z}");chk('Trefferreaktionen: jede Art eigene Bewegung, klingt aus',all(all(v) for v in r.values()))
    r=pg.evaluate("async()=>{const {mimik,RUHE}=await import('/js/mimik.js');const f={act:'idle',st:20,t:0},m={phase:'fight'},g={act:'idle',t:0},z={};for(const show of[null,'win','lose']){const e=RUHE();for(let i=0;i<120;i++)mimik({},e,f,g,{show,showT:1},m,1/60,{br:1},null);z[show]=e}return z}");chk('Mimik: müde atmet schwer, Sieger freut sich, Verlierer enttäuscht',r['null']['atem']>.5 and r['win']['freude']>.8 and r['lose']['trauer']>.8 and r['lose']['freude']<.05)
    pg.click('[data-a="s"]');chk('Bildrate zuerst aus',pg.evaluate("!G.cfg.fps"));pg.click('[data-a="fp"][data-v="1"]');chk('Bildrate an, gespeichert',pg.evaluate("G.cfg.fps===true&&Object.values(localStorage).some(v=>v.includes('\"fps\":true'))"));pg.click('[data-a="fp"][data-v="0"]');pg.click('[data-a="ab"][data-v="0"]');chk('Abstandshilfe aus',pg.evaluate("G.cfg.aid===false"));e=[x for x in pg.errs if 'script-src' not in x];chk('Keine Konsolenfehler PC '+str(e[:2]),not e);b.close()
    b,pg=open_page(p,'index.html?test=1&q=0',800,360,has_touch=True,is_mobile=True);pg.wait_for_function('window.G&&G.ready',timeout=90000);pg.wait_for_timeout(500);pg.tap('[data-a="f"]');pg.tap('[data-a="go"]');pg.evaluate(F,430);pg.evaluate(R)
    pg.tap('#pads button:has-text("Naeryo")');pg.evaluate(F,3);chk('Touch Naeryo',pg.evaluate("G.match.f[0].tech")=='naeryo');pg.evaluate(R)
    r=pg.evaluate("(()=>{const r=document.getElementById('stick').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.width/2]})()");pg.mouse.move(r[0],r[1]);pg.mouse.down();pg.mouse.move(r[0]+r[2]*.9,r[1]);x=pg.evaluate("G.match.f[0].x");pg.evaluate(F,20);chk('Steuerkreis geht vor',pg.evaluate("G.match.f[0].x")>x+.2);pg.mouse.up();pg.evaluate(F,2);chk('Steuerkreis losgelassen',pg.evaluate("G.match.f[0].moving")==0)
    z=pg.evaluate("[...document.querySelectorAll('#pads button')].map(b=>{const r=b.getBoundingClientRect();return Math.min(r.width,r.height)})");chk(f'Knöpfe groß genug ({min(z):.0f} px)',min(z)>=44);chk('Knöpfe im Bild',pg.evaluate("[...document.querySelectorAll('#pads button')].every(b=>{const r=b.getBoundingClientRect();return r.right<=innerWidth&&r.bottom<=innerHeight})"))
    e=[x for x in pg.errs if 'script-src' not in x];chk('Keine Konsolenfehler Handy '+str(e[:2]),not e);b.close()
    # Feine Bewegung und Stoff: nur „Ultra“ am PC, nie am Handy und nie auf anderen Stufen
    for q,mob,soll in[(3,False,True),(2,False,False),(3,True,False)]:
        k={'has_touch':True,'is_mobile':True} if mob else {}
        b,pg=open_page(p,f'index.html?test=1&q={q}',480,270,**k);pg.wait_for_function('window.G&&G.ready',timeout=240000);r=pg.evaluate("[!!G.fein,G.rigs.every(r=>r.fein===G.fein),G.figs.every(f=>!!f.cloth.kern.fein===G.fein),'jk' in G.figs[0].body.geos.cloth.attributes]");chk(f'Stufe {q} {"Handy" if mob else "PC"}: fein {soll}',r==[soll,True,True,soll])
        if soll:
            r=pg.evaluate("()=>{document.getElementById('ui').innerHTML='';G.start('demo',{seed:4,level:'schwer',quick:true});let bad=0,n=0;while(n++<2400&&G.match.phase!=='matchEnd'){G.frame(1/60);for(const g of G.rigs)for(const p of g.P)if(!(Math.abs(p.x)<9&&p.y>-.3&&p.y<4))bad++;for(const f of G.figs)for(let i=0;i<f.cloth.data.length;i+=61)if(!isFinite(f.cloth.data[i])||Math.abs(f.cloth.data[i])>2.01)bad++}G.draw();return[bad,n]}");chk(f'Ultra: Kampf läuft sauber {r}',r[0]==0)
        e=[x for x in pg.errs if 'script-src' not in x];chk(f'Keine Fehler {e[:2]}',not e);b.close()
print(ok,'ok,',bad,'fehlen')
