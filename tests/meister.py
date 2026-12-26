# Vereinsmeisterschaft im Browser: Eintragen, Durchgänge, Pause, Neuladen, Stechen, Siegerehrung, Kampf. Der eigene Spielstand muss unberührt bleiben
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
F="n=>{for(let i=0;i<n;i++)G.frame(1/60)}"
# tritt mit; hoert nach max Brettern auf zu treten, damit das Ergebnis feststeht
SPIEL="""max=>{let n=0;const L=[];while(n++<9000&&G.bruch){const b=G.bruch;if(b.z==='ziel'&&Math.abs(b.x)<.05&&b.n<max){G.input.q={tech:b.tech};L.push(b.tech)}else if(!b.uhr&&!max&&b.z==='ziel'){b.x=1;G.input.q={tech:b.tech}}G.frame(1/60)}return[!!G.bruch,L.join()]}"""
EIGEN="JSON.stringify([G.cfg.tour,G.cfg.rek,G.cfg.rec,G.cfg.kar,G.cfg.mem,G.cfg.tag,G.cfg.bruch,G.cfg.autoW,G.cfg.level,G.cfg.p,G.cfg.lek])"
def lad(pg):pg.wait_for_function('window.G&&G.ready',timeout=240000)
def knopf(pg,a,n=0):pg.locator(f'#ui [data-a="{a}"]').nth(n).click()
def los(pg):
    knopf(pg,'go');pg.wait_for_function('G.match',timeout=60000)
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=0',780,360,has_touch=True,is_mobile=True);lad(pg)
    pg.evaluate("()=>{const c=document.createElement('canvas');c.width=200;c.height=220;c.getContext('2d').fillRect(0,0,200,220);G.faces[0]={canvas:c,pts:{eL:[70,80],eR:[130,80],no:[100,115],mL:[80,150],mR:[120,150],ch:[100,195]}};G.cfg.p[0].name='Geheim'}")
    pg.evaluate("G.tag()");alt=pg.evaluate(EIGEN)
    r=pg.evaluate("(()=>{const n=document.querySelector('nav').getBoundingClientRect(),t=document.querySelector('.tag').getBoundingClientRect(),v=document.querySelector('[data-a=vm]');return[t.bottom<=innerHeight+1,v.scrollWidth<=v.clientWidth+1]})()");chk('Hauptmenü mit neuem Knopf passt aufs Handy',all(r),r)
    knopf(pg,'vm');chk('Zwei Spieler zu Beginn, nicht weniger',pg.locator('.ms input').count()==2 and pg.locator('.ab').first.is_disabled())
    for _ in range(6):knopf(pg,'p')
    chk('Höchstens acht',pg.locator('.ms input').count()==8 and pg.locator('[data-a=p]').is_disabled());
    for _ in range(5):knopf(pg,'r')
    for i,n in enumerate(['Lena','<b>Tom</b>','lena']):pg.locator('.ms input').nth(i).fill(n)
    pg.locator('[data-a="x1"][data-v="m"]').click();chk('Namen bleiben beim Umschalten stehen',pg.locator('.ms input').nth(0).input_value()=='Lena')
    r=pg.evaluate("[...document.querySelectorAll('.ms>div')].every(d=>d.scrollWidth<=d.clientWidth+1)");chk('Zeilen passen aufs Handy',r)
    knopf(pg,'go');chk('Erster Spieler ist dran',pg.inner_text('.mstd h1')=='Lena' and pg.evaluate("G.cfg.mst.spieler.map(s=>s.n).join()")=='Lena,<b>Tom</b>,lena 2',pg.evaluate("JSON.stringify(G.cfg.mst)"))
    los(pg);chk('Gast auf der Matte, eigenes Gesicht und eigener Name bleiben weg',pg.evaluate("G.P(0).name=='Lena'&&!G.figs[0].photo&&G.mode=='bruch'&&G.bruch.stufe=='serie'") and 'Lena' in pg.inner_text('#br') and 'Geheim' not in pg.inner_text('body'))
    r1=pg.evaluate(SPIEL,3);chk('Durchgang endet, Ergebnis stimmt',not r1[0] and '3 Bretter' in pg.inner_text('.erg h1'),pg.inner_text('#ui'))
    knopf(pg,'w');chk('Namen werden nicht als Code gelesen',pg.inner_text('.mstd h1')=='<b>Tom</b>');los(pg);pg.evaluate(F,30);pg.evaluate("G.pause(true)")
    chk('Pause ohne Neustart',pg.locator('[data-a=n]').count()==0 and 'Abbrechen' in pg.inner_text('#ui'));knopf(pg,'q');pg.wait_for_timeout(600)
    chk('Abgebrochen: Hauptmenü zeigt, wer dran ist',pg.evaluate("!G.gast&&!G.match&&G.P(0).name=='Geheim'") and '<b>Tom</b> ist dran' in pg.inner_text('[data-a=vm]'),pg.inner_text('nav'))
    pg.evaluate("G.save()");pg.reload();lad(pg);knopf(pg,'vm');chk('Nach dem Neuladen geht es weiter','Weiterspielen' in pg.inner_text('#ui') and 'Lena' in pg.inner_text('.mt'));knopf(pg,'w')
    los(pg);r2=pg.evaluate(SPIEL,3);chk('Gleiche Tritte für alle',r1[1]==r2[1] and r1[1],[r1,r2]);knopf(pg,'w');knopf(pg,'f');chk('Nicht da: weiter, dann Stechen bei Gleichstand','Stechen' in pg.inner_text('.erg') and 'nicht angetreten' in pg.inner_text('.mt'),pg.inner_text('#ui'))
    knopf(pg,'w');chk('Stechen angekündigt','Stechen, 1 von 2' in pg.inner_text('.mstd'));los(pg);r3=pg.evaluate(SPIEL,2);chk('Stechen mit anderen Tritten',r3[1] and not r1[1].startswith(r3[1]),r3);knopf(pg,'w');los(pg);pg.evaluate(SPIEL,4)
    knopf(pg,'e');pg.wait_for_timeout(5200);chk('Siegerehrung vollständig',pg.locator('.zu').count()==0 and pg.inner_text('.gr li[data-p="1"] b')=='<b>Tom</b>' and pg.evaluate("G.jubel>0"),pg.inner_text('#ui'))
    r=pg.evaluate("(()=>{const n=document.querySelector('.mste nav').getBoundingClientRect();return[n.bottom,innerHeight]})()");chk('Siegerehrung passt aufs Handy',r[0]<=r[1]+1,r)
    knopf(pg,'t');chk('Name kommt nur nach Rückfrage aufs Bild','Tom' in pg.inner_text('#ui') and pg.locator('[data-a=o]').count()==1,pg.inner_text('#ui'));knopf(pg,'o');pg.wait_for_selector('.tl2 img',timeout=60000);knopf(pg,'b');pg.wait_for_timeout(800);chk('Zurück zur Siegerehrung ohne Wartezeit',pg.locator('.gr .zu').count()==0 and pg.locator('.mste').count()==1)
    knopf(pg,'n');chk('Neue Meisterschaft übernimmt die Namen',pg.locator('.ms input').nth(0).input_value()=='Lena');knopf(pg,'d');chk('Namen löschen',pg.locator('.ms input').nth(0).input_value()=='' and pg.evaluate("!G.cfg.mst&&!localStorage.getItem('tkd-cfg').includes('Lena')"))
    # Kampf
    pg.locator('[data-a="m"][data-v="kampf"]').click();pg.locator('[data-a="l"][data-v="mittel"]').click();knopf(pg,'go');los(pg);r=pg.evaluate("[G.mode,G.P(1).name,G.match.o.roundTime,G.tasks.length,G.ai[1].st.name,G.istAuto(),G.ai[1].L.react]");chk('Kampf: fester Gegner, feste Stärke, keine Aufgaben',r==['fight','Kofi',60,0,'Allrounder',False,28],r)
    K="s=>{G.cfg.replay=false;let n=0;while(n++<40000&&G.match&&!document.querySelector('.erg')){const m=G.match;if(m.phase==='fight'){m.f[0].score=s;m.f[1].score=2;m.time=Math.min(m.time,2)}G.frame(1/60)}}"
    pg.evaluate(K,8);chk('Kampf gewonnen','Sieg 2:0' in pg.inner_text('.erg h1'),pg.inner_text('#ui'));knopf(pg,'w');los(pg);pg.evaluate(K,0);chk('Kampf verloren, Rangliste stimmt','Niederlage 0:2' in pg.inner_text('.erg h1') and pg.evaluate("G.cfg.mst.ende"),pg.inner_text('#ui'))
    knopf(pg,'b');pg.wait_for_timeout(600);pg.evaluate("delete G.cfg.replay");x=pg.evaluate(EIGEN).replace('"name":"Geheim"','"name":"Geheim"');chk('Eigene Gürtel, Sterne, Rekorde und Einstellungen unverändert',x==alt,[alt,x])
    pg.evaluate("G.start('fight',{seed:5,quick:true})");pg.evaluate(F,60);chk('Freier Kampf danach wie immer',pg.evaluate("G.P(0).name=='Geheim'&&G.tasks.length==3&&G.figs[1].group.visible&&!G.gast"));pg.evaluate("G.quit()")
    pg.evaluate("()=>{const c=JSON.parse(localStorage.getItem('tkd-cfg'));c.mst={v:1,modus:'bruch',spieler:'kaputt'};localStorage.setItem('tkd-cfg',JSON.stringify(c))}");pg.reload();lad(pg);chk('Kaputter Stand stört den Start nicht',pg.evaluate("!G.cfg.mst"))
    e=[x for x in pg.errs if 'script-src' not in x and 'readback' not in x];chk('Keine Konsolenfehler',not e,e[:3]);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
