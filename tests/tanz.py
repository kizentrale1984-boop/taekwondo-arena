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
PAAR="""ab=>{const [a,b]=G.rigs,D={},Z={},alt={};let h1=0,h2=0,koerper=0,bein=9,kopf=9,tief=9,n=0;const T=['handL','handR','footL','footR'];
 const seg=(p,q,r,s)=>{let m=9;for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)m=Math.min(m,p.clone().lerp(q,i/6).distanceTo(r.clone().lerp(s,j/6)));return m};
 while(G.tanz&&!G.tanz.fertig&&n++<2600){G.frame(1/60);const t=G.tanz?.t??0;for(const[i,r]of G.rigs.entries()){for(const k of[...T,'hips','head']){const p=r.pos(k).clone(),q=alt[k+i];if(q&&t>ab){const d=p.distanceTo(q);if(k==='hips'||k==='head'){if(d>koerper){koerper=d;Z.k=[k+i,t]}}else if(d>(D[k+i]||0)){D[k+i]=+d.toFixed(3);Z[k+i]=+t.toFixed(2)}}alt[k+i]=p}tief=Math.min(tief,r.pos('toeL').y,r.pos('toeR').y)}
  if(t>ab&&G.tanz){const L=window.LAGE(t),x=a.hands.L.distanceTo(b.hands.R),y=a.hands.R.distanceTo(b.hands.L);if(L.h1.w>.99&&x>h1){h1=x;Z.h1=t}if(L.h2.w>.99&&y>h2){h2=y;Z.h2=t}for(const u of'LR')for(const w of'LR'){const d=seg(a.pos('shin'+u),a.pos('foot'+u),b.pos('shin'+w),b.pos('foot'+w));if(d<bein){bein=d;Z.b=[u+w,t]}}kopf=Math.min(kopf,a.pos('head').distanceTo(b.pos('head')))}}return{h1,h2,D,koerper,bein,kopf,tief,Z,ui:!!document.querySelector('.erg')}}"""
with sync_playwright() as p:
    for q,w,h,m in((1,900,506,False),(-1,780,360,True),(3,900,506,False)):
        b,pg=open_page(p,f'index.html?test=1&q={q}',w,h,**({'has_touch':True,'is_mobile':True} if m else {}));pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.wait_for_function("!document.getElementById('load')",timeout=60000);pg.evaluate("G.still=true");pg.evaluate("async()=>{window.UI=(await import('./js/ui.js')).UI;window.LAGE=(await import('./js/paar.js')).lage}")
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
            pg.evaluate("G.quit()");pg.evaluate(F,3);pg.click('[data-a="s"]');pg.click('[data-a="ta2"]');chk('Auswahl mit vier Möglichkeiten',pg.locator('.lv button').count()==4 and 'Taekwondo' in pg.inner_text('.lv button.on'));pg.click('[data-v="aus"]');chk('Auswahl wird gespeichert, ohne Tanz kein Ansehen',pg.evaluate("JSON.parse(localStorage.getItem('tkd-cfg')).tanz")=='aus' and pg.locator('[data-a="an"]').count()==0);neu();r=pg.evaluate(SIEG,[0,False]);chk('Ausgeschaltet: sofort Ergebnis wie früher',not r[2] and pg.locator('.erg').count()==1,r)
            pg.evaluate("G.cfg.tanz='taekwondo';G.cfg.tour={belt:1,stage:2,stars:0,best:{},black:true,champ:1};G.quit()");pg.evaluate("async()=>{await G.startTour();UI.close()}");pg.evaluate(SIEG,[0,False]);chk('Titelverteidigung: erst Siegerehrung',pg.evaluate("!!G.cere&&!G.tanz"));pg.evaluate("()=>{let n=0;while(G.cere&&n++<900)G.frame(1/60)}");chk('Danach der Tanz',pg.evaluate("!!G.tanz&&!G.tanz.fertig") and pg.locator('.erg').count()==0);pg.evaluate(LAUF);chk('Dann das Ergebnis',pg.locator('.erg').count()==1);pg.click('[data-a="te"]');pg.wait_for_selector('.tl2 img,[data-a="o"]',timeout=60000);chk('Ergebnis teilen geht auch nach dem Tanz',True);pg.evaluate("G.quit()")
            pg.evaluate("async()=>{const M=await import('./js/meister.js');G.cfg.mst=M.neu({modus:'kampf',level:'leicht',spieler:[{n:'Lena',sex:'f'},{n:'Tom',sex:'m'}],seed:5});await G.mstFigur(0);UI.close();G.mstStart()}");r=pg.evaluate(SIEG,[0,False]);chk('Meisterschaft: Sieger tanzt',r[2],r);pg.evaluate(LAUF.replace("ui:","x:"));chk('Danach der Zwischenstand',pg.locator('.held.erg').count()==1 and pg.evaluate("!G.tanz&&!G.match"));pg.evaluate("G.quit()")
            pg.evaluate("G.start('bruch',{stufe:'brett'})");pg.evaluate(F,200);chk('Bruchtest ohne Tanz',pg.evaluate("!G.tanz"))
        # Paartanz: beide tanzen, Hände treffen sich, keine Sprünge, Beine und Körper stecken nicht ineinander
        pg.evaluate("G.cfg.tanz='rock'");neu();r=pg.evaluate(SIEG,[0,False]);chk('Rock ’n’ Roll startet mit beiden',r[2] and pg.evaluate("G.tanz.art==='rock'"),r)
        def paar(n,ab=.75):
            r=pg.evaluate(PAAR,ab);chk(f'{n}: Hände fassen sich an',r['h1']<.2 and r['h2']<.2,[r['h1'],r['h2'],r['Z']]);chk(f'{n}: keine Sprünge',max(r['D'].values())<.25 and r['koerper']<.12,[r['D'],r['koerper'],r['Z']]);chk(f'{n}: nichts steckt ineinander',r['bein']>.10 and r['kopf']>.36,[r['bein'],r['kopf'],r['Z']]);chk(f'{n}: Füße nie im Boden, danach das Ergebnis',r['tief']>-.02 and r['ui'],r['tief'])
        paar(f'Stufe {q}')
        if BILD:pg.evaluate(F,60);pg.wait_for_timeout(500);pg.evaluate("G.draw()");pg.screenshot(path=f'{BILD}/paar_{q}_erg.png')
        if q==1:
            neu();pg.evaluate(SIEG,[0,True]);chk('Gegner liegt: er steht erst auf',pg.evaluate("G.tanz.t<0"));pg.evaluate("()=>{while(G.tanz.t<0)G.frame(1/60)}");paar('Nach Niederschlag',1.0)
            pg.evaluate("G.quit();G.cfg.tanz='zufall'");r=pg.evaluate("async()=>{const m=await import('./js/tanzwahl.js');const s=new Set();for(let i=0;i<60;i++)s.add(m.ziehe({tanz:'zufall'}));return[[...s].sort().join(),m.wahl({}),m.wahl({tanz:true}),m.wahl({tanz:false}),m.wahl({tanz:'gibtsnicht'}),m.ziehe({tanz:false})]}");chk('Zufall nimmt beide, alte Spielstände passen',r==['rock,taekwondo','taekwondo','taekwondo','aus','taekwondo',None],r)
            pg.evaluate("UI.main()");st="JSON.stringify([G.cfg.tour,G.cfg.kar,G.cfg.rek,G.cfg.rec,G.cfg.abz])";v=pg.evaluate(st);pg.click('[data-a="k"]');pg.click('[data-a="tz"]');pg.click('[data-v="rock"]')
            if BILD:pg.wait_for_timeout(400);pg.screenshot(path=f'{BILD}/tanzwahl.png')
            for d in('rock','taekwondo'):
                pg.click(f'[data-v="{d}"]');pg.click('[data-a="an"]');chk(f'Ansehen: {d}',pg.evaluate("d=>G.tanz?.art===d&&!document.querySelector('.scr')",d));pg.evaluate("()=>{let n=0;while(G.match&&n++<900)G.frame(1/60)}");chk('Danach zurück zur Auswahl, nichts gezählt',pg.locator('.lv.v4').count()==1 and pg.evaluate(st)==v and pg.evaluate("!G.tanz&&!G.match"))
            pg.click('[data-a="b"]');chk('Fertig führt zurück zu den Kämpfern',pg.locator('.two').count()==1)
            r=pg.evaluate("async()=>{const a=await import('./js/audio.js');a.initAudio();a.lied.start(0);for(let i=0;i<60&&a.lied.zeit()===null;i++)await new Promise(r=>setTimeout(r,100));const z=a.lied.zeit();a.lied.stopp();return[z,a.lied.zeit()]}");chk('Musik lädt, läuft und hört auf',r[0] is not None and r[0]>0 and r[1] is None,r)
        else:
            pg.evaluate("G.quit();UI.tanzWahl()");pg.wait_for_timeout(300);r=pg.evaluate("(()=>{const s=document.querySelector('.scr'),b=[...s.querySelectorAll('.row .b')].map(e=>e.getBoundingClientRect().bottom);return[Math.max(...b),innerHeight]})()");chk('Auswahl passt auf den Bildschirm',r[0]<=r[1],r)
            if BILD:pg.screenshot(path=f'{BILD}/tanzwahl_{q}.png')
        e=[x for x in pg.errs if 'readback' not in x and 'script-src' not in x];chk(f'Stufe {q}: keine Konsolenfehler',not e,e[:3]);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
