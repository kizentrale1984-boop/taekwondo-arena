"""Tonlabor: rechnet den Ton des Spiels schneller als in Echtzeit und gibt ihn als Zahlen zurück, damit man messen kann, was man sonst nur hört.
Der Browser bekommt statt der Lautsprecher einen Offline-Kontext; das Spiel läuft Bild für Bild mit, auch alles, was der Ton über Zeitgeber plant."""
import sys,os,base64;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from shot import *
SR=48000
INIT="""()=>{let s=+(window.__SAAT||12345);window.__echt=Math.random;window.__saeen=q=>{s=q>>>0||1;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647}};
 const SR=@SR@;window.__T=@T@;const AC=function(){const o=new OfflineAudioContext(2,Math.round(SR*window.__T),SR);window.__OFF=o;const r=o.resume.bind(o);o.resume=()=>r().catch(()=>{});Object.defineProperty(o,'state',{get:()=>'running'});return o};window.AudioContext=window.webkitAudioContext=AC;window.__offen=0;{const P=BaseAudioContext.prototype,d=P.decodeAudioData;P.decodeAudioData=function(b,o,n){__offen++;const q=d.call(this,b,o,n);q.then(()=>ST2(()=>__offen--),()=>ST2(()=>__offen--));return q};const f=window.fetch;window.fetch=(...a)=>{__offen++;const q=f(...a);q.then(r=>{const z=()=>{__offen--};const ab=r.arrayBuffer.bind(r),js=r.json.bind(r),bl=r.blob.bind(r);r.arrayBuffer=()=>ab().finally(()=>ST2(z));r.json=()=>js().finally(()=>ST2(z));r.blob=()=>bl().finally(()=>ST2(z))},()=>__offen--);return q};var ST2=f=>Promise.resolve().then(()=>Promise.resolve()).then(f)}
 // virtuelle Uhr für alles, was der Ton über setTimeout und setInterval plant
 const ST=window.setTimeout.bind(window),SI=window.setInterval.bind(window),CT=window.clearTimeout.bind(window),CI=window.clearInterval.bind(window);window.__vt=null;let id=1e6;const Q=new Map();
 window.setTimeout=(f,ms=0,...a)=>{if(window.__vt===null)return ST(f,ms,...a);Q.set(++id,{t:window.__vt+ms/1000,f:()=>f(...a)});return id};window.setInterval=(f,ms=0,...a)=>{if(ms===500||window.__vt!==null){Q.set(++id,{t:(window.__vt||0)+ms/1000,f:()=>f(...a),ms:ms/1000});return id}return SI(f,ms,...a)};
 window.clearTimeout=i=>{Q.delete(i)||CT(i)};window.clearInterval=i=>{Q.delete(i)||CI(i)};
 window.__uhr=t=>{window.__vt=t;for(const[i,q]of[...Q].sort((a,b)=>a[1].t-b[1].t))if(q.t<=t){if(q.ms)q.t+=q.ms;else Q.delete(i);try{q.f()}catch(e){console.error('Uhr',e)}}}}"""
def rendere(T=60,szene=None,vorher='',saat=7,q=0,innen=False):
    """T Sekunden. szene: JS-Funktion (A = Ton, G = Spiel), startet das Spiel; vorher: JS-Funktion nach dem Laden, zum Beispiel für Regler. innen: Mischpult für die Messung einzelner Gruppen freigeben. Gibt (Ton, Mitschrift, Fehler) zurück"""
    with sync_playwright() as p:
        b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]);c=b.new_context(viewport={'width':480,'height':270},bypass_csp=True);pg=c.new_page();err=[]
        pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
        if innen:src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../js/audio.js')).read()+'\nexport const __i=()=>({ac,P,Pu,Mu});';pg.route('**/js/audio.js',lambda r:r.fulfill(body=src,content_type='text/javascript'))
        pg.add_init_script('('+INIT.replace('@SR@',str(SR)).replace('@T@',str(T))+')()')
        pg.goto(f'http://127.0.0.1:{serve()}/index.html?test=1&q={q}');pg.wait_for_function('window.G&&G.ready',timeout=240000);pg.wait_for_function("!document.getElementById('load')",timeout=60000)
        r=pg.evaluate("""async([T,szene,stumm,saat])=>{G.still=true;window.UI=(await import('./js/ui.js')).UI;const A=window.A=await import('./js/audio.js');document.getElementById('ui').innerHTML='';
          A.initAudio();A.setVolume(G.cfg.vol);for(let i=0;i<200&&!A.tonBereit();i++)await new Promise(r=>requestAnimationFrame(r));for(let i=0;i<60||(__offen>0&&i<900);i++)await new Promise(r=>requestAnimationFrame(r));
          window.__saeen(saat);if(stumm)(0,eval)(stumm)(A,G);window.__vt=0;const off=__OFF,E=[];
          await (0,eval)(szene)(A,G);const n=Math.floor(T*60)-2;let k=0;for(let i=1;i<n;i++)off.suspend(i/60).then(async()=>{try{window.__uhr(i/60);G.frame(1/60);if(window.__jeBild)window.__jeBild(i/60)}catch(e){if(!k++)console.error('Bild',e?.stack||e)}for(let q=0;q<6;q++)await null;let w=0;while(__offen>0&&w++<4000)await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});for(let q=0;q<6;q++)await null;off.resume()});
          const buf=await off.startRendering(),L0=buf.getChannelData(0),R0=buf.getChannelData(1),f=new Float32Array(L0.length*2);for(let i=0;i<L0.length;i++){f[2*i]=L0[i];f[2*i+1]=R0[i]}window.__F=new Uint8Array(f.buffer);return{n:window.__F.length,ev:window.__EV||null}}""",[T,szene or "(A,G)=>G.start('demo',{seed:4,level:'mittel',quick:true})",vorher,saat])
        B=[];st=3*2**20
        for i in range(0,r['n'],st):B.append(base64.b64decode(pg.evaluate("([a,b])=>{const u=__F.subarray(a,b);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}",[i,i+st])))
        b.close()
    return np.frombuffer(b''.join(B),'f4').reshape(-1,2).astype(float),r['ev'],err
