# Genaue Zuschauer: nur „Ultra“ am PC lädt sie, erst nach dem Menü; ohne die Dateien läuft das Spiel mit den einfachen weiter
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
def start(p,q,sperr=None,**k):
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);c=b.new_context(viewport={'width':480,'height':270},bypass_csp=True,**k);pg=c.new_page();N=[];E=[];pg.on('request',lambda r:N.append(r.url.split('/')[-1].split('?')[0]));pg.on('pageerror',lambda e:E.append(str(e)))
    if sperr:pg.route(sperr,lambda r:r.fulfill(status=404,body=''))
    pg.goto(f'http://127.0.0.1:{serve()}/index.html?q={q}');pg.wait_for_function('window.G&&G.ready',timeout=280000);n0=len(N);pg.evaluate('G.still=true');pg.wait_for_function('G.voll',timeout=280000);return b,pg,N,E,n0
D=ROOT+'/data/';m=json.load(open(D+'leute.json'));B=open(D+'leute.bin','rb').read()
chk('zwölf Personen, Daten vollständig',len(m)==12 and all(p['i']+p['ni']*2<=len(B) and p['n']<65536 for p in m))
with sync_playwright() as p:
    for q,k,n in((1,{},'Mittel'),(2,dict(has_touch=True,is_mobile=True),'Handy „Hoch“'),(3,dict(has_touch=True,is_mobile=True),'Handy „Ultra“')):
        b,pg,N,E,n0=start(p,q,**k);pg.wait_for_timeout(1500);chk(n+': lädt keine genauen Zuschauer',not any(x.startswith('leute') for x in N) and not E,E);b.close()
    b,pg,N,E,n0=start(p,3);pg.wait_for_function("G.arena.crowd.some(c=>c.material.map&&c.geometry.attributes.uv&&c.geometry.attributes.p1)",timeout=200000)
    L=[i for i,x in enumerate(N) if x.startswith('leute')];chk('Ultra am PC: alle Dateien, erst nach dem Menü',len(L)==4 and min(L)>=n0,[N[i] for i in L]);Z="G.arena.crowd.filter(c=>c.geometry.attributes.p1).reduce((s,c)=>s+c.count,0)"
    a=pg.evaluate(Z);pg.evaluate('G.arena.vorn(false)');c=pg.evaluate(Z);al=pg.evaluate("G.arena.crowd.some(c=>c.geometry.attributes.uv&&c.geometry.attributes.p1)");pg.evaluate('G.arena.vorn(true)');chk('Rückfall auf einfache Zuschauer: niemand fehlt, niemand doppelt',a==c==pg.evaluate(Z) and not al,[a,c]);chk('Ultra ohne Fehler',not E,E);b.close()
    b,pg,N,E,n0=start(p,3,'**/leute*');pg.wait_for_timeout(1500);chk('Dateien fehlen: Spiel läuft mit einfachen Zuschauern',not E and pg.evaluate("G.start('fight',{seed:1});G.frame(1/60);!!G.match"),E);b.close()
print(ok,'ok,',fehl,'Fehler');sys.exit(fehl>0)
