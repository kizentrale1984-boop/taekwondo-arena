# Siegestanz: startet nur nach eigenen Siegen, läuft ohne Sprünge und ohne Füße im Boden, Überspringen, Ausschalten, Niederschlag, Siegerehrung, Meisterschaft, alle Grafikstufen
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0;BILD=os.environ.get('BILD')
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x,flush=True)
F="n=>{for(let i=0;i<n;i++)G.frame(1/60)}"
# Kampf bis zum Sieg (w=0) oder zur Niederlage (w=1) bringen, wahlweise liegt der Gegner am Boden
SIEG="""([w,ko])=>{let n=0;while(G.match.phase!=='fight'&&n++<900)G.frame(1/60);const m=G.match;m.f[w].rounds=1;m.f[w].score=16;m.f[1-w].score=0;if(ko){m.f[1-w].act='down';m.f[1-w].t=0;m.f[1-w].dur=400;m.f[1-w].x=m.f[w].x+.7}n=0;const M=G.match;while(M.phase!=='matchEnd'&&n++<900)G.frame(1/60);return[M.phase,M.winner,!!G.tanz]}"""
LAUF="""()=>{const r=G.rigs[0],T=['handL','handR','footL','footR','hips','head'],alt={},D={},Z={};let tief=9,h=0,n=0,g=9,rein=0;const fuss=[];while(G.tanz&&!G.tanz.fertig&&n++<900){G.frame(1/60);const t=G.tanz?.t??0;for(const k of T){const p=r.pos(k).clone();if(alt[k]&&t>.05){const d=p.distanceTo(alt[k]);if(d>(D[k]||0)){D[k]=+d.toFixed(3);Z[k]=+t.toFixed(2)}}alt[k]=p}tief=Math.min(tief,r.pos('toeL').y,r.pos('toeR').y);h=Math.max(h,Math.min(r.pos('footL').y,r.pos('footR').y));g=Math.min(g,r.pos('hips').distanceTo(G.rigs[1].pos('hips')))}return{D,Z,tief,h,g,n,ui:!!document.querySelector('.erg')}}"""
with sync_playwright() as p:
    for q,w,h,m in((1,900,506,False),(-1,780,360,True),(3,900,506,False)):
        b,pg=open_page(p,f'index.html?test=1&q={q}',w,h,**({'has_touch':True,'is_mobile':True} if m else {}));pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.wait_for_function("!document.getElementById('load')",timeout=60000);pg.evaluate("G.still=true");pg.evaluate("async()=>{window.UI=(await import('./js/ui.js')).UI}")
        neu=lambda o='{}':pg.evaluate("o=>{UI.close();G.start('fight',{seed:5,quick:true,...o})}",__import__('json').loads(o))
        neu();r=pg.evaluate(SIEG,[0,False]);chk(f'Stufe {q}: Sieg startet den Tanz, Ergebnis wartet',r==['matchEnd',0,True] and pg.locator('.erg').count()==0,r);chk('Hinweis zum Überspringen',('Tippen' if m else 'Taste') in pg.inner_text('#sub'))
        if BILD:pg.evaluate("()=>{while(G.tanz.t<3.8)G.frame(1/60);G.draw()}");pg.screenshot(path=f'{BILD}/tanz_{q}.png')
        r=pg.evaluate(LAUF);D=r['D'];chk('Keine Sprünge in der Bewegung',max(D['hips'],D['head'])<.11 and max(D['handL'],D['handR'])<.24 and max(D['footL'],D['footR'])<.24,[D,r['Z']]);chk('Füße nie im Boden, Sprung hebt beide Füße ab',r['tief']>-.02 and r['h']>.28,r);chk('Abstand zum Gegner',r['g']>.75,r['g']);chk('Danach das Ergebnis',r['ui'] and pg.evaluate("G.tanz.fertig"))
        if BILD:pg.evaluate(F,60);pg.wait_for_timeout(500);pg.evaluate("G.draw()");pg.screenshot(path=f'{BILD}/tanz_{q}_erg.png')
        neu();r=pg.evaluate(SIEG,[1,False]);chk('Niederlage: kein Tanz, sofort Ergebnis',r==['matchEnd',1,False] and pg.locator('.erg').count()==1,r)
        if q==1:
            neu();pg.evaluate(SIEG,[0,True]);r=pg.evaluate(LAUF);chk('Gegner liegt am Boden: Tanz hält Abstand',r['g']>.75 and r['ui'],r['g'])
            neu();pg.evaluate(SIEG,[0,False]);pg.evaluate(F,20);pg.mouse.click(700,120);chk('Sofort nach dem Kampf überspringt Tippen noch nicht',pg.evaluate("!G.tanz.fertig"));pg.evaluate(F,40);pg.mouse.click(700,120);chk('Tippen überspringt',pg.evaluate("G.tanz.fertig") and pg.locator('.erg').count()==1)
            neu();pg.evaluate(SIEG,[0,False]);pg.evaluate(F,60);pg.keyboard.press('Space');chk('Taste überspringt',pg.locator('.erg').count()==1);pg.click('[data-a="n"]');pg.evaluate(F,5);chk('Revanche: Tanz ist weg, Kampf läuft normal',pg.evaluate("!G.tanz&&G.match.phase==='intro'"))
            pg.evaluate("G.quit()");pg.evaluate(F,3);pg.click('[data-a="s"]');pg.click('[data-a="ta2"][data-v="0"]');chk('Einstellung wird gespeichert',pg.evaluate("JSON.parse(localStorage.getItem('tkd-cfg')).tanz")==False);neu();r=pg.evaluate(SIEG,[0,False]);chk('Ausgeschaltet: sofort Ergebnis wie früher',not r[2] and pg.locator('.erg').count()==1,r)
            pg.evaluate("G.cfg.tanz=true;G.cfg.tour={belt:1,stage:2,stars:0,best:{},black:true,champ:1};G.quit()");pg.evaluate("async()=>{await G.startTour();UI.close()}");pg.evaluate(SIEG,[0,False]);chk('Titelverteidigung: erst Siegerehrung',pg.evaluate("!!G.cere&&!G.tanz"));pg.evaluate("()=>{let n=0;while(G.cere&&n++<900)G.frame(1/60)}");chk('Danach der Tanz',pg.evaluate("!!G.tanz&&!G.tanz.fertig") and pg.locator('.erg').count()==0);pg.evaluate(LAUF);chk('Dann das Ergebnis',pg.locator('.erg').count()==1);pg.click('[data-a="te"]');pg.wait_for_selector('.tl2 img,[data-a="o"]',timeout=60000);chk('Ergebnis teilen geht auch nach dem Tanz',True);pg.evaluate("G.quit()")
            pg.evaluate("async()=>{const M=await import('./js/meister.js');G.cfg.mst=M.neu({modus:'kampf',level:'leicht',spieler:[{n:'Lena',sex:'f'},{n:'Tom',sex:'m'}],seed:5});await G.mstFigur(0);UI.close();G.mstStart()}");r=pg.evaluate(SIEG,[0,False]);chk('Meisterschaft: Sieger tanzt',r[2],r);pg.evaluate(LAUF.replace("ui:","x:"));chk('Danach der Zwischenstand',pg.locator('.held.erg').count()==1 and pg.evaluate("!G.tanz&&!G.match"));pg.evaluate("G.quit()")
            pg.evaluate("G.start('bruch',{stufe:'brett'})");pg.evaluate(F,200);chk('Bruchtest ohne Tanz',pg.evaluate("!G.tanz"))
        e=[x for x in pg.errs if 'readback' not in x and 'script-src' not in x];chk(f'Stufe {q}: keine Konsolenfehler',not e,e[:3]);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
