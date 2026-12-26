# Gürtelprüfung im Browser: Finale, Zulassung, drei Teile, Wiederholen, Abbrechen, Neuladen, Gürtel mit Siegerehrung und Tanz, Urkunde, schwarzer Gürtel, Platz am Handy
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0;BILD=os.environ.get('BILD')
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x,flush=True)
F="n=>{for(let i=0;i<n;i++)G.frame(1/60)}"
SIEG="""w=>{let n=0;while(G.match.phase!=='fight'&&n++<900)G.frame(1/60);const m=G.match,R=m.f.map(f=>f.rounds);if(!G.pruef)m.f[w].rounds=1;m.f[w].score=16;m.f[1-w].score=0;n=0;while(m.phase!=='matchEnd'&&n++<900)G.frame(1/60);return[m.phase,m.winner,m.log.length,R]}"""
# Pratzen und Bretter spielen: gut = richtig, sonst nichts tun bzw. am Rand treten
SPIEL="""gut=>{const b=G.bruch;let n=0;while(G.bruch&&b.z!=='ende'&&n++<40000){if(b.z==='ziel'){if(b.pads){if(gut&&b.t>.3)G.input.q={tech:Object.keys({dollyo:1,ap:1,dollyoH:1,naeryo:1}).find(t=>b.passt(t))}}else if(gut?Math.abs(b.x)<b.feld*.6:Math.abs(b.x)>.93)G.input.q={tech:b.tech}}G.frame(1/60)}const r=[b.geschafft,b.n,b.pads?b.S.anzahl:b.S.plan.length];n=0;while(!document.querySelector('.prf')&&n++<400)G.frame(1/60);return r}"""
WEG="()=>{let n=0;while(!document.querySelector('.erg,.scr')&&n++<2500)G.frame(1/60)}"
PLATZ="()=>{const s=document.querySelector('.scr'),L=[...s.querySelectorAll('nav .b')].map(e=>e.getBoundingClientRect());return[L.every(r=>r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1),s.scrollWidth<=s.clientWidth+1]}"
def lad(pg):pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.wait_for_function("!document.getElementById('load')",timeout=60000);pg.evaluate("async()=>{G.still=true;window.UI=(await import('./js/ui.js')).UI}")
def foto(pg,n):
    if BILD:pg.evaluate(F,50);pg.wait_for_timeout(600);pg.evaluate("G.draw()");pg.screenshot(path=f'{BILD}/pr_{n}.png')
def tour(pg):return pg.evaluate("G.cfg.tour")
def teil(pg,gut):pg.click('[data-a="go"]');pg.wait_for_function("G.match&&!document.querySelector('.scr')",timeout=60000);return pg.evaluate(SPIEL,gut)
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=1',900,506);lad(pg);pg.evaluate("G.cfg.tour={belt:0,stage:2,stars:0,best:{}};G.cfg.p[0].sex='f';G.save();G.quit()")
    pg.click('[data-a="tu"]');chk('Turnierplan nennt die Prüfung',pg.inner_text('.tp').count('Prüfung')==6 and 'Gürtelprüfung' in pg.inner_text('.scr'));foto(pg,'plan0');pg.click('[data-a="go"]');pg.wait_for_function("G.match&&G.opp&&!document.querySelector('.scr')",timeout=60000);r=pg.evaluate(SIEG,0);chk('Finale gewonnen: keine Siegerehrung, aber Tanz',r[1]==0 and pg.evaluate("!G.cere&&!!G.tanz"),r);pg.evaluate(WEG)
    chk('Ergebnis: zugelassen, noch kein Gürtel','Zugelassen' in pg.inner_text('.erg') and tour(pg)['belt']==0 and tour(pg)['pruef']=={'teil':0,'v':0,'pech':0},tour(pg));foto(pg,'finale')
    pg.click('[data-a="tu"]');chk('Prüfungsseite mit drei Teilen',pg.locator('.prl li').count()==3 and pg.locator('.prl li.on').inner_text().find('Pratzen')>=0);foto(pg,'start')
    R0=pg.evaluate("JSON.stringify([G.cfg.pratze||0,G.cfg.bruch||0,G.cfg.rek])")
    r=teil(pg,False);chk('Teil 1 verpasst: noch einmal',r[0]==False and 'Noch nicht' in pg.inner_text('.erg') and tour(pg)['pruef']['teil']==0,[r,tour(pg)]);foto(pg,'verpasst')
    pg.click('[data-a="go"]');pg.wait_for_function("G.bruch?.pads",timeout=60000);pg.evaluate(F,90);t=pg.inner_text('#br');chk('Anzeige: Treffer und nötige Zahl, Hilfe beim ersten Gürtel','nötig 6' in t and 'Chagi' in t,t);chk('Trainer hält die Pratze',pg.evaluate("G.P(1).name==='Trainer'"));foto(pg,'pratze')
    pg.keyboard.press('Escape');chk('Pause ohne „Neu starten“','Neu starten' not in pg.inner_text('.scr') and 'Abbrechen' in pg.inner_text('.scr'));pg.click('[data-a="q"]');pg.wait_for_function("!G.trainer");chk('Abgebrochen: Prüfung bleibt offen',tour(pg)['pruef']['teil']==0 and pg.evaluate("!G.pruef&&!G.bruch"));chk('Hauptmenü zeigt die Prüfung','Zur Gürtelprüfung' in pg.inner_text('[data-a=we]'),pg.inner_text('[data-a=we]'))
    pg.evaluate("G.start('bruch',{stufe:'brett'})");pg.evaluate(F,60);chk('Bruchtest zwischendurch zählt nicht zur Prüfung',pg.evaluate("!G.pruef&&G.bruch.stufe==='brett'"));pg.evaluate("G.quit()")
    pg.click('[data-a="we"]');r=teil(pg,True);chk('Teil 1 geschafft',r==[True,10,10] and tour(pg)['pruef']['teil']==1 and 'Bestanden' in pg.inner_text('.erg'),[r,tour(pg)]);foto(pg,'teil1')
    pg.reload();lad(pg);chk('Nach dem Neuladen geht es bei Teil 2 weiter',tour(pg)['pruef']['teil']==1);pg.click('[data-a="tu"]');chk('Turnierplan: Knopf zur Prüfung',pg.locator('text=Zur Prüfung').count()==1 and pg.locator('.tp span.n').inner_text().find('Prüfung')>=0);foto(pg,'plan1');pg.click('[data-a="go"]')
    r=teil(pg,False);chk('Teil 2 daneben: nur Teil 2 noch einmal',r[0]==False and tour(pg)['pruef']['teil']==1,r);r=teil(pg,True);chk('Teil 2 geschafft',r[0] and tour(pg)['pruef']['teil']==2,[r,tour(pg)])
    chk('Rekorde und Medaillen bleiben unberührt',pg.evaluate("JSON.stringify([G.cfg.pratze||0,G.cfg.bruch||0,G.cfg.rek])")==R0)
    def kampf():pg.click('[data-a="go"]');pg.wait_for_function("G.match&&G.mode==='fight'&&!document.querySelector('.scr')",timeout=60000)
    kampf();chk('Prüfungskampf: 45 Sekunden gegen den Halbfinal-Gegner',pg.evaluate("G.match.o.roundTime===45&&G.opp.name==='Jonas'&&!G.trainer&&!G.tasks.length&&document.getElementById('rnd').textContent==='Prüfung'"));pg.evaluate(F,430);foto(pg,'kampf')
    r=pg.evaluate(SIEG,1);pg.evaluate(WEG);chk('Verloren nach einer Runde: noch einmal, Partner wird nachsichtiger',r[1]==1 and r[2]==1 and tour(pg)['pruef']['teil']==2 and tour(pg)['pruef']['pech']==1 and 'nachsichtiger' in pg.inner_text('.erg'),[r,tour(pg)]);foto(pg,'kampf_verloren')
    st0=tour(pg)['stars'];kampf();r=pg.evaluate(SIEG,0);chk('Gewonnen: Siegerehrung mit neuem Gürtel',r[1]==0 and r[2]==1 and pg.evaluate("!!G.cere&&G.cere.belt.name==='Gelb'"),r);pg.evaluate("()=>{let n=0;while(G.cere&&n++<900)G.frame(1/60)}");chk('Dann der Tanz',pg.evaluate("!!G.tanz"));pg.evaluate(WEG)
    t=tour(pg);chk('Gelber Gürtel, neues Turnier, keine Auszeichnung nach Wiederholung',t['belt']==1 and t['stage']==0 and 'pruef' not in t and t['stars']==st0 and 'Auszeichnung' not in pg.inner_text('.erg'),t);chk('Abzeichen „Gelber Gürtel“',pg.evaluate("!!G.cfg.abz.da.gelb"));pg.wait_for_function("!G.opp");pg.wait_for_timeout(500);chk('Figur trägt Gelb',pg.evaluate("G.figs[0].mats.gear.userData.belt.value.getHex()===0xf0c419"));foto(pg,'bestanden')
    pg.click('[data-a="te"]');pg.wait_for_selector('.tl2 img,[data-a="o"]',timeout=60000);chk('Urkunde teilen',True)
    if pg.locator('[data-a="o"]').count():pg.click('[data-a="o"]');pg.wait_for_selector('.tl2 img',timeout=60000)
    if BILD:pg.wait_for_timeout(400);pg.screenshot(path=f'{BILD}/pr_urkunde.png')
    pg.click('[data-a="b"]');chk('Zurück zum Ergebnis der Prüfung','Prüfung bestanden' in pg.inner_text('.erg'));pg.click('[data-a="tu"]');chk('Weiter im Turnier',pg.locator('text=Kampf gegen Tarek').count()==1)
    # Schwarzer Gürtel, alles im ersten Anlauf
    pg.evaluate("G.cfg.tour={belt:5,stage:2,stars:3,best:{},pruef:{teil:0,v:0,pech:0}};G.save();G.quit();UI.pruef()");teil(pg,True);teil(pg,True);kampf();chk('Letzte Prüfung gegen Yuna',pg.evaluate("G.opp.name==='Yuna'"));pg.evaluate(SIEG,0);pg.evaluate("()=>{let n=0;while(G.cere&&n++<900)G.frame(1/60)}");pg.evaluate(WEG);t=tour(pg)
    chk('Schwarzer Gürtel mit Auszeichnung und Meisteranzug',t.get('black') and t['champ']==1 and t['belt']==0 and t['stars']==5 and all(w in pg.inner_text('.erg') for w in('Auszeichnung','Meister','Schwarz')),[t,pg.inner_text('.erg')]);pg.click('[data-a="tu"]');chk('Titelverteidigung ohne Prüfung','Prüfung' not in pg.inner_text('.tp') and 'nächste Turnier' in pg.inner_text('.scr'))
    e=[x for x in pg.errs if 'readback' not in x and 'script-src' not in x];chk('Keine Konsolenfehler',not e,e[:3]);b.close()
    b,pg=open_page(p,'index.html?test=1&q=0',780,360,has_touch=True,is_mobile=True);lad(pg)
    for w,h in((780,360),(568,320),(915,412)):
        pg.set_viewport_size({'width':w,'height':h})
        for belt in(0,4):
            pg.evaluate("b=>{G.cfg.tour={belt:b,stage:2,stars:3,best:{},pruef:{teil:1,v:2,pech:0}};G.quit()}",belt);UNT="Math.max(...[...document.querySelectorAll('nav .b')].map(e=>Math.round(e.getBoundingClientRect().bottom)))";r=pg.evaluate(UNT);pg.evaluate("()=>{const p=G.cfg.tour.pruef;delete G.cfg.tour.pruef;UI.main();G.cfg.tour.pruef=p}");r0=pg.evaluate(UNT);chk(f'{w}x{h} Hauptmenü nicht höher als ohne Prüfung',r<=r0,[r,r0])
            pg.evaluate("UI.pruef({ok:false,teil:1,n:2})");pg.wait_for_timeout(200);r=pg.evaluate(PLATZ);chk(f'{w}x{h} Prüfungsseite: Knöpfe sichtbar',all(r),r);foto(pg,f'h{w}_{belt}');pg.evaluate("b=>UI.pruefErg({belt:b+1,sterne:2,anzug:['Schwarz'],unlock:['Tigerhalle'],gezeigt:true})",belt);r=pg.evaluate(PLATZ);chk(f'{w}x{h} Prüfung bestanden: Knöpfe sichtbar',all(r),r);foto(pg,f'h{w}_{belt}e')
        pg.evaluate("G.cfg.tour={belt:2,stage:2,stars:3,best:{},pruef:{teil:1,v:2,pech:0}};G.quit();UI.tour()");foto(pg,f'h{w}_plan')
    e=[x for x in pg.errs if 'readback' not in x and 'script-src' not in x];chk('Keine Konsolenfehler am Handy',not e,e[:3]);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
