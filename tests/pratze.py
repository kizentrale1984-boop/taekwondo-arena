# Pratzentraining im Browser: Menü, Trainer ohne Weste, Fuß trifft die Pratze, Hand am Griff, falscher Tritt, Zeit, Ergebnis, Rekord, Aufräumen
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0;BILD=os.environ.get('BILD')
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
F="n=>{for(let i=0;i<n;i++)G.frame(1/60)}"
# spielt mit; misst je Tritt, wie nah der Fuß der Pratze kommt und wie weit die Hand vom Griff weg ist
SPIEL="""([max,rt])=>{const D={},H={};let n=0,k=0,v;while(n++<max&&G.bruch&&G.bruch.z!=='ende'){const b=G.bruch;if(b.z==='ziel'&&b.t>rt){const L=['dollyo','ap','yop','dwit','dollyoH','huryeo','naeryo'].filter(t=>b.passt(t));G.input.q={tech:L[k++%L.length]}}const P=b.holz.punkt().clone();v=b.z;G.frame(1/60);
 if(b.z==='ziel'&&b.t>.5){const S=b.holz.halte.S;H[b.lage]=Math.max(H[b.lage]||0,G.rigs[1].pos('hand'+S).distanceTo(b.holz.halte.p))}
 if(v==='tritt'&&b.z==='danach'){const r=G.rigs[0],d=Math.min(...['foot','toe'].map(q=>r.pos(q+r.kick).distanceTo(P)));D[b.tech]=+Math.max(D[b.tech]||0,d).toFixed(3)}}return[G.bruch?.z,G.bruch?.n,G.bruch?.fehler,D,H]}"""
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=1',900,506);pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.evaluate("G.still=true")
    n0=pg.evaluate("G.scene.children.length")
    pg.click('[data-a="t"]');pg.click('[data-a="pr"]');chk('Zwei Stufen zur Wahl',pg.locator('.lv button').count()==2);pg.click('[data-v="lernen"]');pg.wait_for_function('G.bruch?.pads',timeout=60000)
    chk('Trainer ohne Weste und Helm steht auf der Matte',pg.evaluate("G.P(1).name==='Trainer'&&G.figs[1].group.visible&&G.trainer&&G.mode==='bruch'"))
    pg.evaluate(F,90);chk('Pratze kommt, Hilfe zeigt die Tritte',pg.evaluate("G.bruch.z")=='ziel' and 'Chagi' in pg.inner_text('#br small'),pg.inner_text('#br'))
    r=pg.evaluate(SPIEL,[20000,.9]);chk('20 von 20',r[0]=='ende' and r[1]==20 and r[2]==0,r);chk('Fuß trifft die Pratze bei jedem Tritt (höchstens 16 cm neben der Mitte)',len(r[3])>=6 and max(r[3].values())<.16,r[3]);chk('Hand des Trainers bleibt am Griff',len(r[4])==4 and max(r[4].values())<.07,r[4])
    pg.evaluate(F,130);chk('Ergebnis mit Gold und Rekord','Gold' in pg.inner_text('.erg') and 'Neuer Rekord' in pg.inner_text('.erg') and pg.evaluate("JSON.parse(localStorage.getItem('tkd-cfg')).pratze.lernen.m")==3,pg.inner_text('#ui'))
    pg.click('[data-a="x"]');pg.wait_for_function("G.bruch?.stufe==='tempo'&&!document.querySelector('.scr')",timeout=60000);pg.evaluate(F,80);chk('Auf Tempo ohne Hilfe',pg.locator('#br small').count()==0 and pg.evaluate("![...document.querySelectorAll('#kh div')].some(e=>e.className==='r ko')"))
    r=pg.evaluate("()=>{const b=G.bruch;while(b.z!=='ziel')G.frame(1/60);G.input.q={tech:'jirugi'};for(let i=0;i<3;i++)G.frame(1/60);return[b.leben,b.z,G.match.f[0].act,[...document.querySelectorAll('.toast')].at(-1)?.textContent]}");chk('Falscher Tritt: Versuch weg, richtige Antwort genannt',r[0]==2 and r[1]=='danach' and r[2]=='idle' and 'Gefragt' in r[3],r)
    pg.keyboard.press('Escape');chk('Pause',pg.evaluate("G.paused"));pg.click('[data-a="n"]');pg.evaluate(F,3);chk('Neustart bleibt im Pratzentraining',pg.evaluate("G.bruch.pads&&G.bruch.stufe==='tempo'&&G.bruch.leben===3"))
    r=pg.evaluate("()=>{let n=0;while(n++<3000&&G.bruch.z!=='ende')G.frame(1/60);return[G.bruch.fehler,G.bruch.medaille]}");chk('Drei verpasste Pratzen beenden es',r==[3,0],r);pg.evaluate(F,130);chk('Ergebnis ohne Medaille nennt die Ziele','Bronze' in pg.inner_text('.erg'))
    pg.click('[data-a="q"]');pg.wait_for_function("!G.trainer&&G.P(1).name!=='Trainer'");pg.wait_for_timeout(800);pg.evaluate(F,3);chk('Danach aufgeräumt',pg.evaluate("G.scene.children.length")==n0 and pg.evaluate("!G.bruch"),[n0,pg.evaluate("G.scene.children.length")])
    pg.evaluate("G.start('bruch',{stufe:'brett'})");pg.evaluate(F,5);chk('Bruchtest danach wie immer',pg.evaluate("!G.bruch.pads&&!G.figs[1].group.visible&&G.bruch.stufe==='brett'"));pg.evaluate("G.quit()");pg.evaluate("G.start('fight',{seed:5,quick:true})");pg.evaluate(F,430);chk('Freier Kampf danach wie immer',pg.evaluate("G.match.phase==='fight'&&G.figs[1].group.visible"))
    e=[x for x in pg.errs if 'script-src' not in x and 'readback' not in x];chk('Keine Konsolenfehler',not e,e[:3]);b.close()
    for q in(-1,0):
        b,pg=open_page(p,f'index.html?test=1&q={q}',780,360,has_touch=True,is_mobile=True);pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.evaluate("G.still=true");pg.tap('[data-a="t"]');r=pg.evaluate("(()=>{const e=document.querySelector('[data-a=pr]').getBoundingClientRect();return[e.bottom,innerHeight]})()");chk(f'Handy Stufe {q}: Knopf im Training sichtbar',r[0]<=r[1],r)
        pg.tap('[data-a="pr"]');pg.tap('[data-v="lernen"]');pg.wait_for_function("G.bruch?.pads&&!document.querySelector('.scr')",timeout=60000);pg.evaluate(F,90);t=pg.evaluate("[...document.querySelectorAll('#pads .ko')].map(b=>b.dataset.k)");chk('Passende Knöpfe leuchten',t and pg.evaluate("t=>t.every(k=>G.bruch.passt(k))",t),t)
        r=pg.evaluate("(()=>{const a=document.querySelector('#br .bw').getBoundingClientRect(),b=document.getElementById('pads').getBoundingClientRect();return[a.right,b.left,a.bottom,innerHeight]})()");chk('Anzeige und Knöpfe überdecken sich nicht',r[0]<=r[1] and r[2]<=r[3],r)
        pg.tap(f'#pads [data-k={t[0]}]');pg.evaluate(F,60);chk('Tippen trifft',pg.evaluate("G.bruch.n")==1);e=[x for x in pg.errs if 'script-src' not in x and 'readback' not in x];chk('Keine Konsolenfehler am Handy',not e,e[:3]);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
