# Abzeichen im Browser: alter Spielstand zählt still mit, Meldung im Kampf, Ergebnis-Seite, Übersicht, Vereinsmeisterschaft zählt nicht
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=0',780,360,has_touch=True,is_mobile=True);lad=lambda:(pg.wait_for_function('window.G&&G.ready',timeout=240000),pg.evaluate("G.still=true"));lad()
    chk('Neues Spiel: 0 von 20','0 von 20' in pg.inner_text('.abk'));r=pg.evaluate("(()=>{const a=document.querySelector('.abk').getBoundingClientRect(),h=document.querySelector('h1').getBoundingClientRect(),n=document.querySelector('.we').getBoundingClientRect(),t=document.querySelector('.tag').getBoundingClientRect();return[a.bottom<=n.top+1,a.right<=innerWidth,t.bottom<=innerHeight+1]})()");chk('Knopf stört das Handymenü nicht',all(r),r)
    pg.evaluate("()=>{const c=JSON.parse(localStorage.getItem('tkd-cfg')||'{}');delete c.abz;c.kar={siege:11,niederlagen:2,tritte:{dollyoH:24}};c.tour={belt:1,stage:0,stars:3,best:{}};localStorage.setItem('tkd-cfg',JSON.stringify(c))}");pg.reload();lad()
    chk('Alter Spielstand zählt still mit','3 von 20' in pg.inner_text('.abk') and pg.locator('.abm').count()==0,pg.inner_text('.abk'))
    pg.locator('[data-a=az]').click();t=pg.inner_text('.abg');chk('Übersicht mit 20 Einträgen und Fortschritt',pg.locator('.abg>div').count()==20 and pg.locator('.abg>.da').count()==3 and '24/25' in t and '13/25' in t,t[:300]);chk('Seite lässt sich ganz lesen',pg.evaluate("(()=>{const s=document.querySelector('.scr');s.scrollTop=9999;return document.querySelector('.abg+.b').getBoundingClientRect().bottom<=innerHeight})()"));pg.locator('.scr [data-a=b]').click()
    r=pg.evaluate("""()=>{G.start('fight',{seed:4,quick:true});G.cfg.replay=false;let n=0;while(n++<900&&G.match.phase!=='fight')G.frame(1/60);G.cfg.abz.z.perfekt=9;G.match.emit('block',{who:0,by:1,tech:'ap',perfect:true});G.frame(1/60);return[G.abzNeu.map(a=>a.id).join(),document.querySelector('.abm b')?.textContent,!!JSON.parse(localStorage.getItem('tkd-cfg')).abz.da.block]}""");chk('Meldung im Kampf, sofort gespeichert',r==['block','Eiserne Deckung',True],r)
    r=pg.evaluate("""()=>{const s0=G.cfg.abz.z.konter||0;G.match.emit('block',{who:1,by:0,tech:'ap',perfect:true});let n=0,r1=0;while(n++<40000&&!document.querySelector('.erg')){const m=G.match;if(m.phase==='fight'){const w=m.round===1;m.f[0].score=w?0:9;m.f[1].score=w?3:0;m.time=Math.min(m.time,2)}G.frame(1/60)}return[G.cfg.abz.z.perfekt,G.abzNeu.map(a=>a.id).join()]}""");chk('Blocks des Gegners zählen nicht, Wende und weiße Weste schon',r[0]==10 and 'wende' in r[1] and 'weste' in r[1],r);chk('Ergebnis-Seite nennt sie','Nie aufgeben' in pg.inner_text('.abn'));r=pg.evaluate("(()=>{const q=document.querySelector('.erg nav').getBoundingClientRect();return q.bottom<=innerHeight+1})()");chk('Knöpfe bleiben erreichbar',r)
    pg.evaluate("G.quit()");r=pg.evaluate("()=>{G.cfg.abz.z.brett=99;G.start('bruch',{stufe:'brett'});let n=0;while(n++<9000&&G.bruch.z!=='ende'){const b=G.bruch;if(b.z==='ziel'&&Math.abs(b.x)<.1)G.input.q={tech:b.tech};G.frame(1/60)}return[G.cfg.abz.z.brett,G.abzNeu.map(a=>a.id).join()]}");chk('Bruchtest zählt Bretter',r[0]==105 and r[1]=='brett',r);pg.evaluate("G.quit()")
    r=pg.evaluate("""async()=>{const M=await import('./js/meister.js'),vor=JSON.stringify(G.cfg.abz);G.cfg.mst=M.neu({spieler:[{n:'A',sex:'m'},{n:'B',sex:'f'}],seed:3});await G.mstFigur(0);G.mstStart();let n=0;while(n++<9000&&G.bruch){const b=G.bruch;if(b.z==='ziel'&&Math.abs(b.x)<.1)G.input.q={tech:b.tech};G.frame(1/60)}return[G.cfg.mst.spieler[0].erg.n>5,JSON.stringify(G.cfg.abz)===vor]}""");chk('Vereinsmeisterschaft zählt nicht für die eigenen Abzeichen',r==[True,True],r)
    e=[x for x in pg.errs if 'script-src' not in x and 'readback' not in x];chk('Keine Konsolenfehler',not e,e[:3]);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
