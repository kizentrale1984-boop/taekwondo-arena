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
    for n in('klang_eigen','menue_neu','klang_knackig','klang_wuchtig','klang_kurz','klang_lang','klang_echt','klang_nah','klang_frau','menge_0','menge_1','menge_2','rufe','kampf_puls','kampf_druck','kampf_finale','akzente','einlauf','sieg','niederlage','guertel','vorspann','vorspann_neu','trommel'):
        d=pg.evaluate("async n=>{const a=new OfflineAudioContext(1,44100,44100),r=await fetch('ton/'+n+'.mp3'),q=await a.decodeAudioData(await r.arrayBuffer()),c=q.getChannelData(0);let m=0;for(const v of c)m=Math.max(m,Math.abs(v));return[q.duration,m]}",n);chk(f'{n} lässt sich abspielen',d[0]>1 and .2<d[1]<=1.05,d)
    for n in('klang_knackig','klang_wuchtig','klang_kurz','klang_lang','klang_echt','klang_nah','klang_frau','rufe','akzente'):
        r=pg.evaluate("async n=>{const a=new OfflineAudioContext(1,44100,44100),j=await(await fetch('ton/'+n+'.json')).json(),q=await a.decodeAudioData(await(await fetch('ton/'+n+'.mp3')).arrayBuffer());return[JSON.stringify(j).slice(0,300),q.duration]}",n);chk(f'{n}: Verzeichnis lesbar',len(r[0])>50,r)
    netz.clear();pg.reload();lad();n=0
    while n<60 and not any(u=='akzente.mp3' for u,_ in netz):pg.wait_for_timeout(250);n+=1
    x=' '.join(u for u,_ in netz);chk('Voreinstellung lädt nur die gewählten Klänge',not pg.evaluate("G.cfg.klang") and 'klang_wuchtig.mp3' in x and 'klang_kurz.mp3' in x and 'klang_frau.mp3' in x and 'menge_2.mp3' in x and 'kampf_puls.mp3' in x and not any(q in x.split() for q in('klang_knackig.mp3','klang_lang.mp3','menge.mp3','jubel.mp3','kampf.mp3','sieg.mp3')),netz)
    r=pg.evaluate('''async()=>{const P=AudioBufferSourceNode.prototype,o=P.start,L=[];P.start=function(...a){L.push([+this.buffer.duration.toFixed(1),+(a[1]||0).toFixed(3),+(a[2]||0).toFixed(3)]);return o.apply(this,a)};A.initAudio();for(let i=0;i<80&&!A.tonBereit();i++)await new Promise(r=>setTimeout(r,100));await new Promise(r=>setTimeout(r,1500));const H=await import('./js/hoerprobe.js'),R={},spiel=(k,f)=>{L.length=0;f();R[k]=L.map(x=>x.slice())};
      spiel('mann',()=>{for(let v=0;v<3;v++)for(let i=0;i<70;i++)A.S.kihap(false,.8,v)});spiel('frau',()=>A.S.kihap(true,.8,0));await A.setKlang('frau','alt');spiel('frauAlt',()=>A.S.kihap(true,.8,0));await A.setKlang('frau','neu');spiel('frauLeer',()=>{for(let v=0;v<3;v++){A.S.kihap(true,.8,v);A.S.hurt(true,.8,v)}A.S.victory(true)});spiel('treffer',()=>A.S.head(.8,'dollyo'));spiel('schritt',()=>A.S.step());await A.setKlang('schrei','lang');spiel('lang',()=>A.S.kihap(false,.8,1));await A.setKlang('schrei','alt');spiel('alt',()=>A.S.kihap(false,.8,1));P.start=o;R.p=await(await fetch('ton/klang_kurz.json')).json();R.text=H.text({});return R}''')
    d=lambda k:{q[0] for q in r[k]};alt=d('alt');chk('Mann und Frau rufen neu, Schritte wie bisher',d('mann')!=alt and d('frau')!=alt and d('frau')!=d('mann') and d('frauAlt')==alt and len(r['frauLeer'])==7 and d('frauLeer')==d('frau') and d('schritt')==alt and d('treffer')!=alt and d('lang')!=alt and d('lang')!=d('mann') and len(r['mann'])==210,{k:r[k][:2] for k in r if k not in('p','text')})
    st=[a for k,(a,_) in r['p'].items() if k.startswith('km')];chk('Schreie sitzen auf dem richtigen Schnitt',len({q[1] for q in r['mann']})==len(st) and max(min(abs(q[1]-a) for a in st) for q in r['mann'])<.06,sorted({q[1] for q in r['mann']}))
    q=pg.evaluate('''async()=>{const P=AudioBufferSourceNode.prototype,o=P.start,L=[],R={};P.start=function(...a){L.push([+this.buffer.duration.toFixed(1),+(a[1]||0).toFixed(3)]);return o.apply(this,a)};for(const[k,f]of Object.entries({faust:()=>A.S.body(.52,'jirugi'),block:()=>A.S.block(),sturz:()=>A.S.fall(),schmerz:()=>A.S.hurt(false,.7,1),sieg:()=>A.S.victory(false),gong:()=>A.S.gong(),signal:()=>A.S.buzzer(),frau:()=>A.S.hurt(true,.7,0),schritt:()=>A.S.step()})){L.length=0;f();R[k]=L.map(x=>x.slice())}P.start=o;return[R,await(await fetch('ton/klang_eigen.json')).json()]}''')
    w=pg.evaluate('''async()=>{const P=AudioBufferSourceNode.prototype,o=P.start,L=[];P.start=function(...a){L.push([+this.buffer.duration.toFixed(1),+(a[1]||0).toFixed(3)]);return o.apply(this,a)};const f=async k=>{await A.setKlang('treffer',k);L.length=0;for(let i=0;i<12;i++)A.S.body(.8,'dollyo');return L.map(x=>x.slice())},R=[await f('neu'),await f('wuchtig')];await A.setKlang('treffer','neu');P.start=o;return[R,await(await fetch('ton/klang_echt.json')).json()]}''');st=[v[0] for k,v in w[1].items() if k.startswith('weste')]
    chk('Tritt auf die Weste: echte Aufnahme, alte bleibt wählbar',len(w[0][0])==12 and all(min(abs(x[1]-s) for s in st)<.06 for x in w[0][0]) and w[0][0][0][0]!=w[0][1][0][0],w)
    n={'faust':'leicht','block':'block','sturz':'sturz','schmerz':'schmerz','sieg':'sieg','gong':'gong','signal':'signal'};e=q[0]['gong'][0][0];chk('Ausgetauschte Klänge kommen im Spiel an',all(len(q[0][k])==1 and q[0][k][0][0]==e and abs(q[0][k][0][1]-q[1][v][0])<.06 for k,v in n.items()) and q[0]['frau'][0][0]!=e and q[0]['schritt'][0][0]!=e,q)
    pg.evaluate("A.music('menue')");pg.wait_for_timeout(2500);chk('Neue Menümusik geladen, alte nicht',any(u=='menue_neu.mp3' for u,_ in netz) and not any(u=='menue.mp3' for u,_ in netz),netz)
    chk('Alte Auswahl wird einmal zurückgesetzt',pg.evaluate("(async()=>{const H=await import('./js/hoerprobe.js'),c={klang:{treffer:'wuchtig',matte:'alt',luft:'alt'}};H.ladeWahl(c);const a=JSON.stringify(c.klang);c.klang.treffer='alt';H.ladeWahl(c);H.ladeWahl(G.cfg);return a=='{\"luft\":\"alt\"}'&&c.klang.treffer=='alt'})()"))
    chk('Ergebnistext nennt die Voreinstellung','Kampfschrei Mann: Kurz (Voreinstellung)' in r['text'] and 'Ton zum Vorspann: Neu' in r['text'],r['text'])
    t=pg.evaluate("""()=>{const P=AudioBufferSourceNode.prototype,o=P.start;let n=0;P.start=function(...a){if(Math.abs(this.buffer.duration-4)<.12&&!this.loop)n++;return o.apply(this,a)};const L=f=>{n=0;f();return n},R=[L(()=>G.start('fight',{seed:4,quick:true})),L(()=>G.start('training')),L(()=>{G.cfg.klang={auftakt:'aus'};G.start('fight',{seed:4,quick:true});delete G.cfg.klang})];P.start=o;G.quit();return R}""");chk('Trommel vor jedem Kampf, nicht im Training, abschaltbar',t==[1,0,0],t)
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
