# Bildfolge aus einem Kampf: SEED=.. STEP=.. python3 tests/seq.py out.png [n-ter Treffer]
import sys,os,io;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
from PIL import Image
n=int(sys.argv[2]) if len(sys.argv)>2 else 1;st=int(os.environ.get('STEP','4'));N=int(os.environ.get('N','20'));w,h=480,300
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=1',w,h);pg.wait_for_function('window.G&&G.ready',timeout=90000)
    # erst Treffer zählen, dann kurz davor beginnen
    pg.evaluate("""([s,n,l])=>{document.getElementById('ui').innerHTML='';document.getElementById('hud').style.opacity=.6;const run=(stop)=>{let r=s*7+1;Math.random=()=>{r=(r*16807)%2147483647;return r/2147483647};G.start('demo',{seed:s,level:l});let k=0,c=0,L=0;while(k<30000){if(stop&&k>=stop)return k;G.frame(1/60);k++;const t=G.match.f[0].stats.landed+G.match.f[1].stats.landed;if(t>L){c+=t-L;L=t;if(!stop&&c>=n)return k}if(G.match.phase==='matchEnd')return k}};const k=run(0);run(k-34)}""",[int(os.environ.get('SEED','4')),n,os.environ.get('LEVEL','mittel')])
    W=Image.new('RGB',(w*5,h*((N+4)//5)))
    for i in range(N):
        pg.evaluate("s=>{for(let i=0;i<s;i++)G.frame(1/60);G.draw()}",st);W.paste(Image.open(io.BytesIO(pg.screenshot())),((i%5)*w,(i//5)*h))
    W.save(sys.argv[1]);b.close()
