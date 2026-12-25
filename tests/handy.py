# Handy: Bildtakt auf 120-Hz-Geräten, Vibration, Bildschirm bleibt an, feine Bewegungen
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    def auf(touch):
        c=b.new_context(viewport={'width':640,'height':300},bypass_csp=True,**(dict(has_touch=True,is_mobile=True) if touch else {}));pg=c.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)));c.add_init_script("window.VIB=[];navigator.vibrate=n=>{VIB.push(n);return true};window.WL=[];Object.defineProperty(navigator,'wakeLock',{value:{request:async t=>{WL.push('an');const e=new EventTarget();e.release=async()=>{WL.push('aus');e.dispatchEvent(new Event('release'))};return e}}})");pg.goto(f'http://127.0.0.1:{serve()}/index.html?test=1&q=1');pg.wait_for_function('window.G&&G.ready',timeout=240000);return pg
    pg=auf(True);T="const z=hz=>{const t=G.takt;let n=0;for(let i=0;i<600;i++)t.weg(i*1000/hz+1e6*hz);for(let i=600;i<1200;i++)n+=!t.weg(i*1000/hz+1e6*hz);return Math.round(n*hz/600)};"
    v=pg.evaluate("()=>{"+T+"G.tipp=-9e9;const m=z(60);G.start('fight',{seed:5,quick:true});return[m,z(60),z(90),z(120),z(144)]}");chk('Menü 30, Kampf 60 Bilder, 90 Hz bleibt, 120 und 144 Hz halbiert',v==[30,60,90,60,72],v)
    v=pg.evaluate("()=>{const t=G.takt;let x=9e9,n=0;const lauf=ms=>{let n=0,x0=x;for(let i=0;i<900;i++){const weg=t.weg(x);if(!weg)n++;x+=1000/120*(weg?1:Math.ceil(ms/(1000/120)))}return Math.round(n*1000/(x-x0))};return[lauf(5),lauf(10),lauf(14),lauf(22)]}");chk('120 Hz unter Last: nie über 60, nie unnötig langsamer',v==[60,60,60,40],v)
    v=pg.evaluate("()=>{let i=0;while(i++<900&&G.match.phase!=='fight')G.frame(1/60);i=0;while(i++<4000&&!VIB.length)G.frame(1/60);return VIB}");chk('Treffer vibriert kurz',len(v)>0 and all(5<x<=65 for x in v),v)
    v=pg.evaluate("()=>{G.input.pad.rumbleOn=false;VIB.length=0;for(let i=0;i<900;i++)G.frame(1/60);const n=VIB.length;G.input.pad.rumbleOn=true;return n}");chk('Vibration abschaltbar',v==0,v)
    pg.evaluate("G.start('fight',{seed:5,quick:true})");pg.wait_for_function("WL.join()==='an'",timeout=9000);pg.evaluate("G.quit()");pg.wait_for_function("WL.join()==='an,aus'",timeout=9000);chk('Bildschirm bleibt nur im Kampf an',True)
    v=pg.evaluate("()=>{const a=G.rigs.map(r=>r.fein);G.setWeich(false);const c=G.rigs.map(r=>r.fein);G.setWeich(true);return[a,c,G.rigs.map(r=>r.fein),G.fein]}");chk('Feine Bewegungen am Handy, abschaltbar',v==[[True,True],[False,False],[True,True],False],v)
    v=pg.evaluate("()=>{const f=G.fx,a=[...f.life].filter(x=>x>0).length;const p=G.rigs[1].pos('head');f.life.fill(0);f.burst(p,{x:1,z:0},34,true);f.sweat(p,{x:1,z:0});return[f.N,[...f.life].filter(x=>x>0).length]}");chk('Treffer am Handy: sparsam mit Teilchen',v[0]<=300 and 30<v[1]<110,v)
    chk('Keine Fehler',not pg.errs,pg.errs);pg=auf(False);v=pg.evaluate("()=>{"+T+"return[z(60),z(144)]}");chk('PC: Bildtakt unverändert',v==[60,144],v);b.close()
print(ok,'ok,',fehl,'fehlen');sys.exit(fehl>0)
