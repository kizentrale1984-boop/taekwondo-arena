# Hörprobe, neue Klänge, Hauptmenü, Anzeigen im Kampf und Ergebnis mit Trainer-Tipp
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
UI="async()=>{window.UI=(await import('./js/ui.js')).UI;window.A=await import('./js/audio.js')}"
STEP="n=>{for(let i=0;i<n;i++)G.frame(1/60);G.draw()}"
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=0',780,360,has_touch=True,is_mobile=True);err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
    lad=lambda:(pg.wait_for_function('window.G&&G.ready',timeout=240000),pg.evaluate(UI))
    lad();netz=[];pg.on('response',lambda r:netz.append((r.url.split('/')[-1].split('?')[0],r.status)) if '/ton/' in r.url else None)
    for n in('klang_knackig','klang_wuchtig','vorspann'):
        d=pg.evaluate("async n=>{const a=new OfflineAudioContext(1,44100,44100),r=await fetch('ton/'+n+'.mp3'),q=await a.decodeAudioData(await r.arrayBuffer()),c=q.getChannelData(0);let m=0;for(const v of c)m=Math.max(m,Math.abs(v));return[q.duration,m]}",n);chk(f'{n} lässt sich abspielen',d[0]>1 and .2<d[1]<=1.05,d)
    for n in('klang_knackig','klang_wuchtig'):
        r=pg.evaluate("async n=>{const a=new OfflineAudioContext(1,44100,44100),j=await(await fetch('ton/'+n+'.json')).json(),q=await a.decodeAudioData(await(await fetch('ton/'+n+'.mp3')).arrayBuffer());return[JSON.stringify(j).slice(0,300),q.duration]}",n);chk(f'{n}: Verzeichnis lesbar',len(r[0])>50,r)
    chk('Voreinstellung bleibt der alte Klang',pg.evaluate("(G.cfg.klang?.treffer||'alt')")=='alt',pg.evaluate("JSON.stringify(G.cfg.klang)"))
    pg.evaluate("UI.settings()");chk('Hörprobe steht in den Einstellungen',pg.locator('[data-a=hp]').count()==1);pg.locator('[data-a=hp]').click();time.sleep(.5);chk('Hörprobe öffnet sich','Treffer und Blocks' in pg.inner_text('#ui'))
    netz.clear();pg.get_by_text('Knackig',exact=True).first.click();time.sleep(2.5);chk('Auswahl gemerkt',pg.evaluate("G.cfg.klang.treffer")=='knackig',pg.evaluate("JSON.stringify(G.cfg.klang)"));chk('Nur die gewählte Datei wird geladen',any('knackig' in u for u,_ in netz) and not any('wuchtig' in u for u,_ in netz),netz)
    pg.reload();lad();chk('Auswahl bleibt nach dem Neuladen',pg.evaluate("G.cfg.klang.treffer")=='knackig')
    pg.evaluate("UI.main()");time.sleep(.6);r=pg.evaluate("(()=>{const v=document.querySelector('.ver').getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect();return[v.bottom<=innerHeight,v.left>=n.right||v.top>=n.bottom,n.bottom<=innerHeight]})()");chk('Hauptmenü passt aufs Handy',all(r),r)
    pg.locator('[data-a=we]').click();pg.wait_for_function("G.match&&!document.querySelector('.scr')",timeout=120000);chk('Losspielen startet das Turnier',pg.evaluate("G.op?.name||G.P(1).name")=='Mila',pg.evaluate("G.P(1).name"))
    pg.evaluate("G.start('fight',{seed:4,quick:true})");pg.evaluate("()=>{let n=0;while(n++<900&&G.match.phase!=='fight')G.frame(1/60)}")
    setz="d=>{const m=G.match,[a,b]=m.f;for(const f of m.f){m.begin(f,'idle',0);f.vx=f.vz=0;f.st=100;f.counter=0}a.z=b.z=0;a.x=-d/2;b.x=d/2;a.st=d<0?0:100;UI.live()}"
    kl="[...document.querySelectorAll('#pads [data-k]')].map(b=>b.dataset.k+':'+b.className).join(' ')"
    pg.evaluate(setz,1.4);x=pg.evaluate(kl);chk('Handyknopf leuchtet, wenn der Tritt reicht','dollyo:r' in x,x)
    pg.evaluate("G.match.f[0].counter=20;UI.live()");x=pg.evaluate(kl);chk('Nach dem Block golden','r ko' in x,x)
    pg.evaluate("G.match.f[0].counter=0;G.match.f[0].st=0;UI.live()");x=pg.evaluate(kl);chk('Zu müde: Knopf blass','dollyo:w' in x,x)
    pg.evaluate(setz,4);x=pg.evaluate(kl);chk('Zu weit weg: nichts leuchtet',':r' not in x,x)
    pg.evaluate("UI.serie(2)");a=pg.evaluate("document.getElementById('se').className");pg.evaluate("UI.serie(3)");chk('Serie ab drei Treffern',a=='' and pg.evaluate("document.getElementById('se').className")=='on')
    pg.evaluate("G.match.time=60*9");pg.evaluate(STEP,3);chk('Endspurt am Rand',pg.evaluate("document.getElementById('eng').className")=='on')
    pg.evaluate("()=>{G.tipS={weak:0,graze:9,blk:0,head:0};G.match.f[1].rounds=G.match.f[1].rounds||1;G.match.f[1].score=9;G.match.f[0].score=0;G.match.time=1;let n=0;while(n++<9000&&!document.querySelector('.erg'))G.frame(1/60)}");time.sleep(1);chk('Endspurt danach aus',pg.evaluate("document.getElementById('eng').className")=='')
    chk('Tipp nach der Niederlage','Abstand' in (pg.evaluate("document.querySelector('.rat')?.innerText")or''));r=pg.evaluate("(()=>{const q=document.querySelector('.erg nav').getBoundingClientRect();return[q.top,q.bottom,innerHeight]})()");chk('Revanche ohne Wischen erreichbar',r[1]<=r[2]+1,r)
    pg.locator('[data-a=lu]').click();time.sleep(.5);chk('Knopf startet die passende Lektion',pg.evaluate("G.lesson?.L.id")=='abstand');chk(f'keine Fehler',not err,err);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
