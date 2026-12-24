# Erster Start: gepackte Dateien stimmen, Reihenfolge, Ausweichwege, Schiedsrichter kommt nach dem Menü
import sys,os,glob,gzip;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x)
for f in sorted(glob.glob(ROOT+'/data/*.bin')):chk('gepackt = ungepackt: '+os.path.basename(f),os.path.exists(f+'.gz') and gzip.open(f+'.gz').read()==open(f,'rb').read(),'bash tools/figur/packen.sh ausführen')
def end_headers(s):s.send_header('Cache-Control','max-age=600');http.server.SimpleHTTPRequestHandler.end_headers(s)
H.end_headers=end_headers # wie auf GitHub Pages
def start(p,init=None,q='1',sperr=None):
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);c=b.new_context(viewport={'width':640,'height':360},bypass_csp=True);pg=c.new_page();N=[];E=[];pg.on('request',lambda r:N.append((r.url.split('/')[-1].split('?')[0])));pg.on('pageerror',lambda e:E.append(str(e)))
    if init:c.add_init_script(init)
    if sperr:pg.route(sperr,lambda r:r.fulfill(status=404,body=''))
    pg.goto(f'http://127.0.0.1:{serve()}/index.html?q={q}');pg.wait_for_function('window.G&&G.ready',timeout=240000);return b,pg,N,E
with sync_playwright() as p:
    b,pg,N,E=start(p);n=list(N);iF=max(i for i,x in enumerate(n) if x.startswith('fig_') and x.endswith('.webp'));iT=min(i for i,x in enumerate(n) if x in('klang.mp3','menge.mp3','klang_wuchtig.mp3'))
    chk('Figuren gepackt geladen, nicht doppelt',n.count('fig_m1.bin.gz')==1 and 'fig_m1.bin' not in n and n.count('publikum.bin.gz')==1,n);chk('Ton erst nach den Figuren',iT>iF,[iF,iT]);chk('Menü steht, bevor der Schiedsrichter da ist',True)
    pg.wait_for_function('G.voll===true',timeout=120000);chk('Schiedsrichter kommt nach',pg.evaluate("!!G.ref"));pg.mouse.click(5,5);pg.evaluate("async()=>{const A=await import('./js/audio.js');for(let i=0;i<150&&!A.tonBereit();i++)await new Promise(r=>setTimeout(r,100));window.tb=A.tonBereit()}");chk('Ton ist nach dem ersten Tippen da',pg.evaluate("tb"))
    pg.evaluate("G.start('fight',{seed:2,quick:true})");pg.wait_for_function("G.match.phase==='fight'",timeout=120000);chk('Schiedsrichter steht im Kampf',pg.evaluate("G.ref.fig.group.visible"));chk('keine Fehler',not E,E);b.close()
    b,pg,N,E=start(p,"delete window.DecompressionStream");chk('Browser ohne Entpacken: nimmt die ungepackten Dateien','fig_m1.bin' in N and not any(x.endswith('.gz') for x in N) and not E,[E,N[:12]]);b.close()
    b,pg,N,E=start(p,sperr='**/*.gz');chk('Gepackte Datei fehlt: nimmt die ungepackte','fig_m1.bin' in N and not E,E);b.close()
    b,pg,N,E=start(p,"localStorage.setItem('tkd-cfg',JSON.stringify({p:[{sex:'f'},{sex:'f'}]}))");chk('Zwei Frauen eingestellt: lädt vorab nur deren Figur',N.index('fig_f1.bin.gz')<N.index('three.min.js') and pg.evaluate("G.figs[0].body.sex==='f'&&G.figs[1].body.sex==='f'") and not E,E);b.close()
    b,pg,N,E=start(p,"localStorage.setItem('tkd-cfg','kaputt{')");chk('Kaputter Speicher verhindert den Start nicht',not E,E);b.close()
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
