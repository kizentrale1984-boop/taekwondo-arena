# „Zu zweit“ mit gescanntem Gesicht: einmal scannen, einmal zustimmen, danach sieht es der andere bei jeder neuen Verbindung. Gesichter: Bilder der eigenen Modellköpfe
import sys,os,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from zweihilfe import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    ok+=bool(b);fehl+=not b;print('ok   ' if b else 'FEHLT',n,'' if b else str(x)[:900],flush=True)
def warte(pg,js,t=30000):
    try:pg.wait_for_function(js,timeout=t);return True
    except Exception as e:print('      ',str(e)[:160]);return False
# Einmal scannen und wie im Spiel speichern (Kamera: Bilder des Modellkopfs)
SCAN="""async()=>{const B={};for(const n of['vorn','links','rechts']){B[n]=new Image();B[n].src='tests/bilder/modell_'+n+'.webp';await B[n].decode()}const c=document.createElement('canvas');c.width=640;c.height=480;const g=c.getContext('2d');window.kam='vorn';let k=0;const u=setInterval(()=>{g.drawImage(B[kam],0,0);g.fillStyle=`rgb(${k++%200},0,0)`;g.fillRect(0,0,2,2)},50);navigator.mediaDevices.getUserMedia=async()=>c.captureStream(20);UI.scan(0)}"""
N="n=>document.querySelectorAll('#sp i.ok').length>=n"
def scanne(pg):
    pg.evaluate(SCAN);pg.wait_for_function(N,arg=1,timeout=90000);pg.evaluate("kam='links'");pg.wait_for_function("document.getElementById('sh').textContent.includes('anderen')",timeout=60000);pg.evaluate("kam='rechts'");pg.wait_for_selector('#eok:visible',timeout=60000);pg.wait_for_function("G.figs[0].fund?.form",timeout=30000);pg.click('[data-a=ok]');pg.wait_for_selector('[data-a=s0]',timeout=20000)
    # die nachgestellte Scan-Kamera wieder gegen die von „Zu zweit“ tauschen
    pg.evaluate("()=>{delete navigator.mediaDevices.getUserMedia}")
def verbinde(a,b):
    for q in(a,b):q.evaluate("()=>__kam.getContext('2d').fillRect(0,0,1280,720)")
    # Kurz warten: Seite und Code blenden weich ein
    a.evaluate("UI.zweiAuf()");a.wait_for_selector('.qr.gross',timeout=20000);a.wait_for_timeout(700);b.evaluate("UI.zweiScan()");b.wait_for_function("window.__echt",timeout=8000);b.evaluate("u=>__zeig(u)",foto(a));b.wait_for_selector('.qr.gross',timeout=20000);b.wait_for_timeout(700);a.evaluate("u=>__zeig(u)",foto(b))
    try:
        for q in(a,b):q.wait_for_function("G.netz?.p&&document.querySelector('#zb,[data-a=j]')",timeout=30000)
    except Exception:
        for i,q in enumerate((a,b)):print(q.evaluate("[document.querySelector('#ui')?.innerText,G.netz&&{da:G.netz.da,p:!!G.netz.p}]"),q.errs[-5:]);q.screenshot(path=f'/tmp/zg_fehler{i}.png')
        raise
# Fingerabdruck einer Figur: Hautbild (grob) und Kopfform
BILDW="""i=>{const f=G.figs[i],m=f.mats.skin.map.image,c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.drawImage(m,0,0,64,64);return{h:[...g.getImageData(0,0,64,64).data],p:[...f.meshes.skin.geometry.attributes.position.array].filter((_,k)=>k%50===0)}}"""
def abstand(x,y):
    return sum(abs(p-q) for p,q in zip(x['h'],y['h']))/len(x['h']),max(abs(p-q) for p,q in zip(x['p'],y['p']))
with sync_playwright() as p:
    A,a=auf(p,780,360,has_touch=True,is_mobile=True);B,b=auf(p,740,340,has_touch=True,is_mobile=True)
    a.evaluate("()=>{G.cfg.p[0].name='Lena';G.save()}");b.evaluate("()=>{G.cfg.p[0].name='Tom';G.save()}")
    scanne(a);chk('Gesicht einmal gescannt und gespeichert',a.evaluate("G.faces[0].scan.seiten.length")==2)
    verbinde(a,b);chk('Beim ersten Mal wird gefragt',warte(a,"document.querySelector('#ui h2')?.textContent==='Dein Gesicht zeigen?'"));r=a.evaluate(PLATZ);chk('Frage passt aufs Handy',not r,r);bild(a,'g1_frage')
    b.wait_for_selector('#zb');chk('Wer kein Gesicht hat, wird nicht gefragt',b.locator('[data-a=j],[data-a=zg]').count()==0);b.wait_for_timeout(800);chk('Vor der Antwort geht kein Gesicht raus',b.evaluate("!G.netz.p.gesicht&&!G.figs[1].photo"))
    ohne=b.evaluate(BILDW,1);t=time.time();a.click('[data-a=j]');chk('Nach „Ja“ sieht der andere das Gesicht',warte(b,"G.netz?.p?.gesicht&&G.figs[1].fund?.form&&G.figs[1].fund?.seiten"));print(f'       angekommen nach {time.time()-t:.1f} s')
    e=a.evaluate(BILDW,0);x=b.evaluate(BILDW,1);d=abstand(e,x);v=abstand(e,ohne);chk(f'Es ist dasselbe Gesicht: Haut {d[0]:.2f} (ohne Foto {v[0]:.2f}), Form {d[1]*1000:.2f} mm',d[0]<1 and d[0]<v[0]/3 and d[1]<.001,(d,v))
    a.wait_for_selector('#zb');r=a.evaluate(PLATZ);chk('Treffpunkt mit Gesichts-Schalter passt aufs Handy',not r,r);bild(a,'g2_treff');bild(b,'g3_anderer')
    a.click('[data-a=zg][data-v="0"]');chk('„Nein“ nimmt es wieder weg',warte(b,"!G.netz.p.gesicht&&!G.figs[1].fund?.form"));a.click('[data-a=zg][data-v="1"]')
    # sofort bereit: der Kampf darf erst beginnen, wenn das Gesicht da ist
    b.click('[data-a=go]');a.click('[data-a=go]')
    if BILD:
        b.wait_for_function("G.match",timeout=20000)
        for k in range(6):b.wait_for_timeout(700);bild(b,f'v{k}')
    for q in(a,b):q.wait_for_function("G.match&&G.match.phase==='fight'",timeout=40000)
    chk('Kampf läuft, der Gegner trägt das Gesicht',b.evaluate("!!(G.netz.p.gesicht&&G.figs[1].fund?.form)"));bild(b,'g4_kampf')
    a.evaluate("()=>{const m=G.match;m.f[1].rounds=1;m.time=30;m.f[1].score=9;m.f[0].score=1}");b.wait_for_function("!!G.tanz",timeout=20000);b.evaluate("()=>{G.tanz.t=99}")
    for q in(a,b):q.wait_for_selector('.erg',timeout=15000)
    a.click('[data-a=n]');b.click('[data-a=n]');b.wait_for_function("G.match?.phase==='fight'&&G.netz.nr===2",timeout=30000);chk('Auch in der Revanche',b.evaluate("!!G.figs[1].fund?.form"))
    a.evaluate("G.pause(true)");a.click('[data-a=q]');b.wait_for_function("document.querySelector('#ui h2')?.textContent==='Kampf beendet'",timeout=8000);b.wait_for_timeout(1200)
    LAGER="""async()=>{const d=await new Promise(r=>{const q=indexedDB.open('taekwondo-arena',1);q.onupgradeneeded=()=>q.result.createObjectStore('faces');q.onsuccess=()=>r(q.result)});const n=await new Promise(r=>{const q=d.transaction('faces').objectStore('faces').count();q.onsuccess=()=>r(q.result)});d.close();return n}"""
    chk('Danach ist es beim anderen weg und nirgends gespeichert',b.evaluate("!G.netz&&!G.faces[0]&&!G.faces[1]&&!G.figs[1].fund?.form") and b.evaluate(LAGER)==0)
    # Neustart: ohne neues Scannen und ohne neue Frage
    a.goto(f'http://127.0.0.1:{P}/index.html?test=1&q=0');bereit(a);scanne(b);b.evaluate("UI.main()");verbinde(a,b)
    chk('Nach Neustart: keine Frage, kein neuer Scan',a.locator('#zb').count()==1);chk('Gesicht kommt von selbst an',warte(b,"G.figs[1].fund?.form&&G.netz.p.gesicht"));chk('Der andere wird jetzt selbst gefragt',b.locator('[data-a=j]').count()==1);b.click('[data-a=n]');b.wait_for_selector('#zb');b.wait_for_timeout(800);chk('Sein „Nein“ gilt',a.evaluate("!G.netz.p.gesicht"));b.click('[data-a=zg][data-v="1"]');chk('Beide sehen sich',warte(a,"G.figs[1].fund?.form&&G.netz.p.gesicht"));bild(a,'g5_beide')
    er=[e for e in a.errs+b.errs if 'GPU' not in e];chk('Keine Fehler in der Konsole',not er,er[:4]);A.close();B.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
