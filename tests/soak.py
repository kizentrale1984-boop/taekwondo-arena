# Dauertest im Browser: viele ganze Kämpfe, zufällige Eingaben, Pausen, Neustarts. python3 tests/soak.py [kämpfe]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
N=int(sys.argv[1]) if len(sys.argv)>1 else 40
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=1',640,360);pg.wait_for_function('window.G&&G.ready',timeout=90000);t0=time.time()
    pg.mouse.click(5,5);m0=None;ph={}
    for i in range(N):
        r=pg.evaluate("""s=>{document.getElementById('ui').innerHTML='';const T=['jirugi','ap','dollyo','dollyoH','yop','naeryo','dwit','huryeo'];let r=s*97+3;const R=()=>(r=(r*16807)%2147483647)/2147483647;G.start(s%3?'fight':'demo',{seed:s,level:['leicht','mittel','schwer'][s%3]});let n=0,mx=0,bad=0;const K=['KeyD','KeyA','KeyW','KeyS','Space'];
          while(G.match&&G.match.phase!=='matchEnd'&&n++<60000){if(s%3&&n%7===0){G.input.k.clear();if(R()<.7)G.input.k.add(K[R()*5|0]);if(R()<.25)G.input.q=R()<.8?{tech:T[R()*8|0]}:R()<.5?{dodge:true}:{feint:true}}
            if(R()<.0004){G.pause(true);G.frame(1/60);G.pause(false)}
            G.frame(R()<.02?.05:R()<.5?1/60:1/144);for(const g of G.rigs)for(const p of g.P)if(!(Math.abs(p.x)<9&&p.y>-.3&&p.y<4))bad++;if(!isFinite(G.cam.position.x))bad+=1000}
          G.input.k.clear();return{n,bad,phase:G.match.phase,round:G.match.round,pop:document.querySelectorAll('.pop').length}}""",i+1)
        ph[r['phase']]=ph.get(r['phase'],0)+1
        if r['bad'] or r['phase']!='matchEnd':print(i+1,r)
        if i==4:pg.evaluate("globalThis.gc?.()");m0=pg.evaluate("performance.memory.usedJSHeapSize")
        pg.wait_for_timeout(1100 if i%8==0 else 20)
    print('Kämpfe',N,ph,'Sekunden',round(time.time()-t0),'Speicher MB',m0/1e6 if m0 else None,'->',pg.evaluate("performance.memory.usedJSHeapSize")/1e6,'Texturen/Geometrien',pg.evaluate("[G.R.info.memory.textures,G.R.info.memory.geometries]"),'Fehler',[e for e in pg.errs if 'script-src' not in e][:3]);b.close()
