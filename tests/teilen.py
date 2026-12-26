# Ergebnis teilen: Bild, Rückfrage bei eigenem Gesicht oder Namen, nichts geht ungefragt ins Netz
import sys,os,base64;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0;BILD=os.environ.get('BILD');Q=os.environ.get('Q','1')
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
SIEG="()=>{G.cfg.tanz=false;const m=G.match;m.f[0].rounds=2;m.log=[{round:1,w:0,score:[9,4],why:'Nach Punkten'},{round:2,w:0,score:[17,2],why:'Punktabstand'}];m.winner=m.roundWinner=0;m.f[0].x=-1;m.f[1].x=1;G.show=['win','lose'];G.showT=[1,1];m.set('matchEnd');for(let i=0;i<30;i++)G.frame(1/60);G.draw()}"
HOL="async()=>{const r=await fetch(document.querySelector('.tl2 img').src).catch(()=>null);const i=document.querySelector('.tl2 img');await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height).data;let s=0;for(let k=0;k<d.length;k+=4000)s+=d[k]+d[k+1]+d[k+2];return[c.width,c.height,s/(d.length/4000)/3,c.toDataURL('image/jpeg',.9)]}"
def bild(pg,n):
    pg.wait_for_selector('.tl2 img',timeout=120000);r=pg.evaluate(HOL)
    if BILD:open(f'{BILD}/{n}.jpg','wb').write(base64.b64decode(r[3].split(',')[1]))
    return r
with sync_playwright() as p:
    b,pg=open_page(p,f'index.html?test=1&q={Q}',900,506);netz=[];pg.on('request',lambda r:netz.append(r.url));pg.wait_for_function('window.G&&G.ready',timeout=240000)
    pg.evaluate("()=>{G.cfg.tanz=false;window.geteilt=[];navigator.canShare=o=>!!o.files;navigator.share=async o=>{geteilt.push([o.files[0].name,o.files[0].size,o.text])}}")
    pg.click('[data-a="we"]');pg.wait_for_function("G.match&&G.opp",timeout=120000);pg.evaluate(SIEG);chk('Knopf nach dem Sieg',pg.locator('[data-a="te"]').count()==1);vor=pg.evaluate("[innerWidth,G.R.domElement.width,G.cam.fov,G.cam.aspect,G.figs[1].group.visible,JSON.stringify(G.cfg.tour)]")
    netz.clear();pg.click('[data-a="te"]');r=bild(pg,'sieg');chk('Bild 1080 × 1350, nicht leer',r[:2]==[1080,1350] and 15<r[2]<200,r[:3]);chk('Ohne eigenes Gesicht keine Rückfrage',True)
    chk('Spielbild danach wie vorher',pg.evaluate("[innerWidth,G.R.domElement.width,G.cam.fov,G.cam.aspect,G.figs[1].group.visible,JSON.stringify(G.cfg.tour)]")==vor);chk('Nichts geht ins Netz',all(u.startswith(('blob:','data:','http://127.0.0.1')) for u in netz) and pg.evaluate("geteilt.length")==0,netz)
    pg.click('[data-a="t"]');pg.wait_for_timeout(200);g=pg.evaluate("geteilt");chk('Teilen übergibt eine Bilddatei',len(g)==1 and g[0][0]=='chagi.jpg' and 40000<g[0][1]<900000,g);chk('Speichern möglich',pg.locator('a[download="chagi.jpg"]').count()==1)
    pg.click('[data-a="b"]');chk('Zurück zum Ergebnis, ohne doppelte Wertung','Gewonnen' in pg.inner_text('.erg') and pg.evaluate("JSON.stringify(G.cfg.tour)")==vor[5]);pg.click('.erg [data-a="q"]');pg.wait_for_function("!G.opp")
    # eigenes Gesicht (hier ein gemaltes) und Name
    pg.evaluate("()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#19d04a';g.fillRect(0,0,512,512);const d=g.getImageData(0,0,512,512);G.faces[0]={w:512,h:512,data:d.data.buffer,pts:{eL:[190,210],eR:[322,210],no:[256,290],mL:[205,355],mR:[307,355],ch:[256,450]},brille:'keine'};G.applyFace(0);G.cfg.p[0].name='Testname';G.start('fight',{seed:3,quick:true})}")
    pg.evaluate(SIEG);pg.click('[data-a="te"]');t=pg.inner_text('#ui');chk('Rückfrage nennt Gesicht und Namen','eigenes Gesicht' in t and 'Testname' in t,t);chk('Bis dahin kein Bild',pg.locator('.tl2 img').count()==0)
    GRUEN="async()=>{const i=document.querySelector('.tl2 img');await i.decode();const c=document.createElement('canvas');c.width=540;c.height=675;const g=c.getContext('2d');g.drawImage(i,0,0,540,675);const d=g.getImageData(0,0,540,675).data;let n=0;for(let k=0;k<d.length;k+=4)if(d[k+1]>70&&d[k+1]>d[k]*1.5&&d[k+1]>d[k+2]*1.4)n++;return n}"
    pg.click('[data-a="o"]');bild(pg,'ohne');n0=pg.evaluate(GRUEN);chk('„Nein“: eigenes Gesicht nicht im Bild',n0<30,n0);chk('Eigenes Gesicht im Spiel bleibt',pg.evaluate("!!G.faces[0]&&G.figs[0].fund!==null"))
    pg.click('[data-a="w"]');pg.wait_for_function("document.querySelector('[data-a=w]')?.textContent.includes('Ohne')",timeout=120000);bild(pg,'mit');n1=pg.evaluate(GRUEN);chk('„Ja“: Gesicht ist im Bild',n1>n0+80,[n0,n1])
    pg.click('[data-a="b"]');pg.click('.erg [data-a="q"]');pg.evaluate("()=>{G.faces[0]=null;G.applyFace(0);G.cfg.p[0].name='Du'}")
    pg.evaluate("()=>{G.start('bruch',{stufe:'brett'});let n=0;while(n++<9000&&G.bruch.z!=='ende'){const b=G.bruch;if(b.z==='ziel'&&Math.abs(b.x)<.1)G.input.q={tech:b.tech};G.frame(1/60)}for(let i=0;i<130;i++)G.frame(1/60)}");pg.click('[data-a="te"]');r=bild(pg,'bruch');chk('Bild vom Bruchtest',r[0]==1080);
    if BILD:pg.screenshot(path=BILD+'/teilen_pc.png')
    pg.click('[data-a="b"]');chk('Zurück zum Bruchtest-Ergebnis','Geschafft' in pg.inner_text('.erg'))
    e=[x for x in pg.errs if 'script-src' not in x and 'readback' not in x];chk('Keine Konsolenfehler',not e,e[:3]);b.close()
    b,pg=open_page(p,'index.html?test=1&q=0',780,360,has_touch=True,is_mobile=True);pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.evaluate("G.start('fight',{seed:3,quick:true})");pg.evaluate(SIEG);pg.locator('[data-a="te"]').tap();pg.wait_for_selector('.tl2 img',timeout=120000);pg.wait_for_timeout(500);r=pg.evaluate("[...document.querySelectorAll('.tl2 nav .b')].map(b=>b.getBoundingClientRect()).every(r=>r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=40)");chk('Am Handy alles im Bild',r)
    if BILD:pg.screenshot(path=BILD+'/teilen_handy.png')
    chk('Ohne Teilen-Funktion bleibt Speichern',pg.locator('a[download]').count()==1);e=[x for x in pg.errs if 'script-src' not in x and 'readback' not in x];chk('Keine Konsolenfehler am Handy',not e,e[:3]);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
