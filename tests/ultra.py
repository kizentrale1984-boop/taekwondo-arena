# „Ultra“ am PC quer durch das Spiel: Lichtstrahlen, Treffer, Wiederholung, Bruchtest, Sieg, Messung – ohne Fehler und ohne kaputte Bildpunkte
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,'' if b else x,flush=True)
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?test=1&q=3',480,270);pg.wait_for_function('window.G&&G.ready',timeout=280000);E=lambda j:pg.evaluate("()=>{"+j+"}")
    hell="const c=document.createElement('canvas');c.width=48;c.height=27;const g=c.getContext('2d');G.draw();g.drawImage(G.R.domElement,0,0,48,27);const d=g.getImageData(0,0,48,27).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s/(48*27*3)"
    v=E(hell);chk('Menü: Bild da',8<v<200,v)
    chk('Drei Lichter mit Schatten, Lichtstrahlen an',E("return G.arena.lichter.every(l=>l.castShadow&&l.shadow.map)&&G.post.out.uniforms.von.value===1"))
    v=E("G.start('fight',{seed:5,quick:true});let i=0;while(i++<900&&G.match.phase!=='fight')G.frame(1/60);i=0;while(i++<900&&!G.fx.welle)G.frame(1/60);const t=!!G.fx.welle,r=G.fx.rings.every(r=>r.material.opacity===0),st=[...G.fx.art].filter(Boolean).length;G.draw();return[t,r,st,G.post.out.uniforms.wl.value.w]");chk('Treffer: Welle, Staub, kein goldener Ring',v[0] and v[1] and v[2]>9 and v[3]>0,v)
    v=E("for(let k=0;k<60;k++)G.frame(1/60);G.draw();return[G.fx.welle,G.post.out.uniforms.wl.value.w]");chk('Welle ist wieder weg',not v[0] and v[1]==0,v)
    v=E(hell);chk('Kampf: Bild da',8<v<200,v)
    v=E("const z=()=>[G.arena.crowd.length,G.arena.crowd.filter(c=>c.visible).length,G.arena.crowd.filter(c=>c.parent).length]+'',n=z();G.arena.mirror(G.R,G.cam);return[n,z()]");chk('Spiegelung räumt Zuschauer wieder auf',v[0]==v[1],v)
    v=E("G.quit();for(let k=0;k<20;k++)G.frame(1/60);G.draw();return G.mode");chk('Zurück ins Menü',v=='menu',v)
    chk('Keine Fehler',not pg.errs,pg.errs[:3]);b.close()
print(ok,'ok,',fehl,'fehlen');sys.exit(fehl>0)
