# Bruchtest im Browser: Menü, Tasten und Touch, Treffpunkt des Fußes, Ergebnis, Rekord, Aufräumen, Kampf danach unverändert
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0;BILD=os.environ.get('BILD')
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
F="n=>{for(let i=0;i<n;i++)G.frame(1/60)}"
# spielt mit: drückt den gefragten Tritt, sobald der Zeiger nah genug an der Mitte ist
SPIEL="""([grenze,max])=>{let n=0,mx=0;while(n++<max&&G.bruch&&G.bruch.z!=='ende'){const b=G.bruch;if(b.z==='ziel'&&Math.abs(b.x)<grenze)G.input.q={tech:b.tech};const z=b.holz.stapel.length&&b.holz.punkt().clone(),v=b.z;G.frame(1/60);if(v==='tritt'&&b.z==='danach'){const r=G.rigs[0],d=Math.min(...['foot','toe'].map(k=>r.pos(k+r.kick).distanceTo(z)));mx=Math.max(mx,d)}}return[G.bruch?.z,G.bruch?.n,G.bruch?.fehler,+mx.toFixed(3),n]}"""
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=1',900,506);pg.wait_for_function('window.G&&G.ready',timeout=240000)
    n0=pg.evaluate("[G.scene.children.length,G.R.info.memory.geometries]")
    pg.click('[data-a="br"]');chk('Drei Stufen zur Wahl',pg.locator('.lv button').count()==3)
    pg.click('[data-a="l"][data-v="brett"]');chk('Bruchtest startet',pg.evaluate("G.mode==='bruch'&&G.bruch.z==='wechsel'"));pg.evaluate(F,70);chk('Zeiger läuft',pg.evaluate("G.bruch.z")=='ziel')
    pg.keyboard.press('KeyP');pg.evaluate(F,3);chk('Falscher Tritt: Hinweis, kein Tritt','Ap Chagi' in pg.inner_text('.toast') and pg.evaluate("G.match.f[0].act")=='idle')
    if BILD:pg.evaluate("G.draw()");pg.screenshot(path=BILD+'/br_pc.png')
    pg.evaluate("G.bruch.x=0");pg.keyboard.press('KeyK');pg.evaluate(F,2);chk('Taste K tritt',pg.evaluate("G.match.f[0].tech")=='ap');pg.keyboard.press('Escape');chk('Pause',pg.evaluate("G.paused"));pg.keyboard.press('Escape')
    r=pg.evaluate(SPIEL,[.12,9000]);chk('Alle sechs Bretter geschafft',r[0]=='ende' and r[1]==6 and r[2]==0,r);chk('Fuß trifft das Brett (höchstens 12 cm neben der Mitte)',r[3]<.12,r)
    pg.evaluate(F,130);chk('Ergebnis mit Goldmedaille','Gold' in pg.inner_text('.erg') and 'Neuer Rekord' in pg.inner_text('.erg'),pg.inner_text('#ui'));chk('Rekord gespeichert',pg.evaluate("JSON.parse(localStorage.getItem('tkd-cfg')).bruch.brett.m")==3)
    if BILD:pg.evaluate("G.draw()");pg.wait_for_timeout(600);pg.screenshot(path=BILD+'/br_erg.png')
    pg.click('[data-a="x"]');chk('Weiter zur nächsten Stufe',pg.evaluate("G.bruch.stufe")=='stapel');r=pg.evaluate(SPIEL,[.05,12000]);chk('Fünf Stapel, 15 Bretter',r[0]=='ende' and r[1]==15,r);pg.evaluate(F,130)
    pg.click('[data-a="n"]');r=pg.evaluate("""()=>{let n=0;while(n++<6000&&G.bruch.z!=='ende'){const b=G.bruch;if(b.z==='ziel'&&Math.abs(b.x)>.9)G.input.q={tech:b.tech};G.frame(1/60)}return[G.bruch.leben,G.bruch.medaille,G.bruch.geschafft]}""");chk('Drei Fehlversuche beenden den Test',r==[0,0,False],r);pg.evaluate(F,130);chk('Ergebnis ohne Medaille','Nicht geschafft' in pg.inner_text('.erg'))
    pg.click('[data-a="w"]');chk('Andere Stufe: Auswahl mit Bestwert','Gold' in pg.inner_text('.lv'));pg.click('[data-a="l"][data-v="serie"]');pg.evaluate(F,60);t=pg.evaluate("G.bruch.rest");r=pg.evaluate(SPIEL,[.1,9000]);chk(f'Serie läuft 45 Sekunden ({r[1]} Bretter)',t==45 and r[0]=='ende' and r[1]>=12,r);pg.evaluate(F,130)
    pg.click('[data-a="q"]');pg.wait_for_timeout(300);n1=pg.evaluate("[G.scene.children.length,G.R.info.memory.geometries]");L="()=>{G.start('bruch',{stufe:'stapel'});let n=0;while(n++<9000&&G.bruch.z!=='ende'){const b=G.bruch;if(b.z==='ziel'&&Math.abs(b.x)<.05)G.input.q={tech:b.tech};G.frame(1/60);if(n%30==0)G.draw()}G.quit();G.draw();return G.R.info.memory.geometries}";g1=pg.evaluate(L);g2=pg.evaluate(L);chk('Danach aufgeräumt, kein Speicher bleibt liegen',n1[0]==n0[0] and g1==g2 and pg.evaluate("!G.bruch&&G.figs[1].group.visible"),[n0,n1,g1,g2])
    pg.evaluate("G.start('fight',{seed:5,quick:true})");pg.evaluate(F,430);chk('Freier Kampf läuft danach normal',pg.evaluate("G.match.phase==='fight'&&!G.match.o.training&&G.ai[1]&&getComputedStyle(document.getElementById('board')).display!=='none'"));pg.evaluate("G.quit()")
    pg.evaluate("G.start('bruch',{stufe:'brett'})");pg.evaluate("G.start('fight',{seed:5,quick:true})");chk('Direkter Wechsel in den Kampf',pg.evaluate("!G.bruch&&G.figs[1].group.visible"))
    e=[x for x in pg.errs if 'script-src' not in x and 'readback' not in x];chk('Keine Konsolenfehler',not e,e[:3]);b.close()
    b,pg=open_page(p,'index.html?test=1&q=0',780,360,has_touch=True,is_mobile=True);pg.wait_for_function('window.G&&G.ready',timeout=240000)
    r=pg.evaluate("(()=>{const n=document.querySelector('nav').getBoundingClientRect(),t=document.querySelector('.tag').getBoundingClientRect();return[n.bottom,t.bottom,innerHeight]})()");chk('Hauptmenü mit Bruchtest passt aufs Handy',r[1]<=r[2]+1,r)
    if BILD:pg.wait_for_timeout(600);pg.evaluate("G.draw()");pg.screenshot(path=BILD+'/br_menu.png')
    pg.tap('[data-a="br"]')
    if BILD:pg.wait_for_timeout(400);pg.screenshot(path=BILD+'/br_wahl.png')
    pg.tap('[data-a="l"][data-v="brett"]');pg.evaluate(F,75);chk('Nur der gefragte Knopf leuchtet',pg.evaluate("[...document.querySelectorAll('#pads .ko')].map(b=>b.dataset.k).join()")=='ap')
    r=pg.evaluate("(()=>{const a=document.querySelector('#br .bw').getBoundingClientRect(),b=document.getElementById('pads').getBoundingClientRect();return[a.right,b.left,a.bottom,innerHeight]})()");chk('Anzeige und Knöpfe überdecken sich nicht',r[0]<=r[1] and r[2]<=r[3],r)
    if BILD:pg.evaluate("G.draw()");pg.screenshot(path=BILD+'/br_handy.png')
    pg.evaluate("G.bruch.x=.1");pg.tap('#pads [data-k=ap]');pg.evaluate(F,50);chk('Tippen bricht das Brett',pg.evaluate("G.bruch.n")==1)
    e=[x for x in pg.errs if 'script-src' not in x and 'readback' not in x];chk('Keine Konsolenfehler am Handy',not e,e[:3]);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
