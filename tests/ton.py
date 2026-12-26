# Ton gemessen statt gehört: Hall, metallische Töne, Schleifen, Lautheit, Handylautsprecher, Musik nach Spannung, Ablauf eines ganzen Kampfes
import sys,os,json,subprocess;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tonlabor import *
from scipy.signal import butter,sosfilt
ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    if b:ok+=1
    else:fehl+=1
    print('ok   ' if b else 'FEHLT',n,x if not b else '',flush=True)
HIER=os.path.dirname(os.path.abspath(__file__));TON=os.path.join(HIER,'../ton/')
def laut(x):
    import re;o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=x.astype('f4').tobytes(),capture_output=True).stderr.decode();return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',o)[-1]),float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',o)[-1])
def lade(n,sr=48000):b=subprocess.run(['ffmpeg','-v','error','-i',TON+n+'.mp3','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(b,'f4').astype(float)
def satz(n):
    x=lade(n);p=json.load(open(TON+n+'.json'));i=np.argmax(abs(x[:9000])>=.12);v=max(0,i/48000-next(iter(p.values()))[0]-.0015);return{k:x[int((a+v)*48000):int((a+v+d+.03)*48000)] for k,(a,d) in p.items()}
def stehton(x):
    """stärkster stehender Ton im Ausklang, in dB über seiner Umgebung"""
    y=np.pad(x[2400:],(0,4096));F=np.mean([abs(np.fft.rfft(y[k:k+4096]*np.hanning(4096)))**2 for k in range(0,max(1,len(x)-3424),480)],0);q=np.fft.rfftfreq(4096,1/48000);b=0
    for i in np.where((q>200)&(q<6000))[0]:w=max(6,int(i*.12));u=np.r_[F[max(0,i-w):i-3],F[i+4:i+w]];b=max(b,10*np.log10(F[max(0,i-1):i+2].mean()/(np.median(u)+1e-15)))
    return b
handy=lambda x:sosfilt(butter(4,380/24000,'high',output='sos'),x,axis=0)
# 1. Kopftreffer ohne metallischen Nachklang
neu,alt=satz('klang_nah'),satz('klang_wuchtig');a=[stehton(v) for k,v in alt.items() if k.startswith('kopf')];b=[stehton(v) for k,v in neu.items() if k.startswith('kopf')];chk('Kopftreffer ohne stehenden Ton',max(b)<11.5<min(a),(a,b))
kl=lambda y:max(10*np.log10((y[k:k+1440]**2).mean()+1e-12) for k in range(0,max(1,len(y)-1440),240));u=[kl(v) for k,v in neu.items() if k.startswith('kopf')];chk('Alle Kopftreffer gleich laut',max(u)-min(u)<1.5,u)
f=satz('klang_frau');chk('Drei Frauenstimmen mit je fünf Rufen, dazu Schmerz und Sieg',all(f'kf{v}_{i}' in f for v in range(3) for i in range(5)) and all(f'sf{v}_{i}' in f for v in range(3) for i in range(4)) and 'jf0_2' in f)
# 2. Hall je Halle
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_context(bypass_csp=True).new_page();pg.goto(f'http://127.0.0.1:{serve()}/README.md')
    H=pg.evaluate("""async()=>{const Q=await import('/js/pult.js'),ac=new OfflineAudioContext(2,48000,48000),o={};for(const n in Q.HALLEN){const t=performance.now(),b=Q.hallIR(ac,Q.HALLEN[n]);o[n]=[performance.now()-t,Q.HALLEN[n][3],Array.from(b.getChannelData(0)),Array.from(b.getChannelData(1))]}return o}""")
    S=pg.evaluate("""async()=>{const T=await import('/js/tonlader.js');T.tonLaden();const o={};for(const[n,l,hz]of[['menge_0',20,24000],['menge_1',20,24000],['menge_2',20,24000],['kampf_puls',29.0909,0],['kampf_druck',29.0909,0],['kampf_finale',29.0909,0]]){const ac=new OfflineAudioContext(2,48000*(l+3)|0,48000),d=await T.packeAus(ac,await T.hole(n+'.mp3'),hz),s=ac.createBufferSource();s.buffer=d;s.loop=true;s.loopStart=.1;s.loopEnd=.1+l;s.connect(ac.destination);s.start(0,.1);const x=(await ac.startRendering()).getChannelData(0),i=Math.round(l*48000);o[n]=[d.sampleRate,Array.from(x.slice(i-24000,i+24000))]}return o}""");b.close()
for n,(ms,rt,l,r) in H.items():
    l,r=np.array(l),np.array(r);c=10*np.log10(np.cumsum(l[::-1]**2)[::-1]/(l**2).sum()+1e-12);t=(np.argmax(c<-25)-np.argmax(c<-5))/48000*3;ko=np.corrcoef(l[1500:],r[1500:])[0,1];s=l[2400:12000];d=np.mean([(abs(w)>w.std()).mean()/.3173 for w in s.reshape(-1,960)]);chk(f'Halle {n}: Nachhall {t:.2f} s, dicht und breit',abs(t-rt)<.25 and abs(ko)<.15 and d>.85 and ms<150,(ms,t,rt,ko,d))
for n,(hz,x) in S.items():x=np.array(x);d=abs(np.diff(x,2));chk(f'Schleife {n} ohne Knacken an der Naht',d[23960:24040].max()<=np.quantile(np.r_[d[2000:23600],d[24400:-2000]],.99999)*1.15 and hz==(24000 if n.startswith('menge') else 48000),(hz,d[23960:24040].max()))
# 3. Lautheit im Kampf, einmal für Boxen und einmal fürs Handy
E={}
for bild in('gross','handy'):
    x,_,err=rendere(40,None,"(A,G)=>A.setPult({bild:'%s'})"%bild);l,tp=laut(x);m=x.mean(1);e=20*np.log10(np.sqrt((m[:len(m)//2400*2400].reshape(-1,2400)**2).mean(1))+1e-7);E[bild]=x;chk(f'Kampf auf {bild}: {l} LUFS, Spitze {tp} dB, Schläge {np.percentile(e,99)-np.median(e):.0f} dB über dem Grund',-18<l<-12.5 and tp<-.8 and np.percentile(e,99)-np.median(e)>8 and not err,(l,tp,err))
# 4. Einzelne Schläge: am Handylautsprecher hörbar, Volltreffer lauter als Block
SZ="(A,G)=>{G.frame=()=>{};const P=[[.4,()=>A.S.body(.8,'dollyo')],[1.6,()=>A.S.head(.9,'dollyo')],[2.8,()=>A.S.body(.52,'jirugi')],[4,()=>A.S.block()],[5.2,()=>A.S.fall()]];A.crowdLevel(0,.01);A.music(false);window.__jeBild=t=>{while(P.length&&P[0][0]<=t)P.shift()[1]()}}"
W={}
for bild in('gross','handy'):
    x,_,_=rendere(7,SZ,"(A,G)=>A.setPult({bild:'%s'})"%bild);h=handy(x.mean(1));f=lambda z,t:max(10*np.log10((z[i:i+1440]**2).mean()+1e-12) for i in range(int(t*48000),int((t+.6)*48000),480));W[bild]={n:(f(x.mean(1),t),f(h,t)) for n,t in(('tritt',.4),('kopf',1.6),('faust',2.8),('block',4),('sturz',5.2))}
g,h=W['gross'],W['handy'];chk('Volltreffer deutlich lauter als ein Block',g['tritt'][0]-g['block'][0]>3.5 and g['kopf'][0]-g['block'][0]>3,g);chk('Handy: Faust, Block und Sturz kommen am kleinen Lautsprecher an',all(h[k][1]>-21 and h[k][1]-g[k][1]>1.5 for k in('faust','block','sturz')),(g,h))
# 5. Ganzer Kampf: Musik und Publikum folgen dem Ablauf
PR="""(A,G)=>{G.start('demo',{seed:9,level:'mittel'});window.__EV=[];let ph='',lz=-1;window.__jeBild=t=>{const m=G.match,s=A.musikStand();if(m&&m.phase!==ph){ph=m.phase;__EV.push([t,'phase',ph])}if(t-lz>=.5){lz=t;__EV.push([t,'musik',s.laeuft,s.schichten,G.span||0])}}}"""
x,ev,err=rendere(172,PR);ph=[(t,e[0]) for t,k,*e in ev if k=='phase'];mu=[(t,*e) for t,k,*e in ev if k=='musik'];bei=lambda a,b:[m for m in mu if a<=m[0]<b];z=lambda n,i=0:[t for t,q in ph if q==n][i]
chk('Einlauf hat eigene Musik',all(m[1]=='einlauf' for m in bei(3.4,5.8)),bei(3.4,5.8)[:3]);chk('Kampfmusik beginnt mit dem Gong',bei(z('fight')+.3,z('fight')+.9)[0][1]=='kampf' and all(m[1]!='kampf' for m in bei(0,z('fight')-.1)))
t0=z('fight');R1=bei(t0+1,z('roundEnd')-.2);chk('Ruhiger Anfang: nur der Puls',R1[2][2][0]>.95 and R1[2][2][1]<.1 and R1[2][2][2]<.01,R1[2]);chk('Trommelgruppe kommt mit der Spannung dazu',R1[-1][2][1]>.8,R1[-1])
hoch=[m for m in mu if m[1]=='kampf' and m[3]>.72];chk('Bläser setzen im Endspurt ein',bool(hoch) and hoch[-1][2][2]>.95,hoch[-2:]);tief=[m for m in mu if m[1]=='kampf' and m[3]<.3 and m[2]];chk('und nur dort',all(m[2][2]<.35 for m in tief),[m for m in tief if m[2][2]>=.35][:3])
chk('In der Pause läuft der Puls leise weiter',bei(z('rest')+3,z('rest')+6)[-1][1]=='kampf' and max(bei(z('rest')+3,z('rest')+6)[-1][2][1:])<.05);chk('Nach dem Kampf Siegesmusik',bei(z('matchEnd')+1,z('matchEnd')+10)[0][1]=='sieg');chk('keine Fehler',not err,err[:3])
sek=lambda a,b:laut(x[int(a*48000):int(b*48000)])[0];chk('Pause deutlich leiser als der Kampf',sek(t0+3,t0+40)-sek(z('rest')+3,z('rest')+7.5)>4)
# 6. Musik aus: keine Musik, aber alles andere
x,ev,err=rendere(12,PR,"(A,G)=>{G.cfg.music=false;A.setMusik(false)}");chk('Musik aus: es bleibt still',all(e[2] is None for e in ev if e[1]=='musik') and laut(x)[0]>-30 and not err,(ev[:4],err))
# 7. Zeitlupe und Entscheidungstreffer: danach laufen die Schichten wieder gleich schnell
x,ev,err=rendere(14,"(A,G)=>{G.start('demo',{seed:4,level:'mittel',quick:true});window.__EV=[];let a=0;window.__jeBild=t=>{if(t>7&&!a){a=1;A.zeitlupe(1.2);A.entscheidung()}if(Math.abs(t-7.6)<.01||Math.abs(t-10)<.01)__EV.push([t,A.__i().Mu.bisSchlag(1),A.musikStand().laeuft])}}",innen=True);chk('Zeitlupe läuft ohne Fehler durch, Musik bleibt im Takt',not err and len(ev)==2 and all(0<=e[1]<1 and e[2]=='kampf' for e in ev),(ev,err))
# 8. Taekwondo-Siegestanz: eigenes Stück, Schläge liegen auf den Bewegungen; ohne Musik trommelt das Spiel selbst
TZ="(A,G)=>{const D=A.S.drum;let n=0;A.S.drum=p=>{n++;D(p)};G.tanzProbe('taekwondo','main');window.__EV=[];let zu=0;window.__jeBild=t=>{const z=G.tanz;if(z&&!z.fertig){const l=A.lied.zeit();__EV.push([t,z.t,l])}else if(!zu++)__EV.push([t,'ende',n])}}"
x,ev,err=rendere(9,TZ);L=[e for e in ev if e[1]!='ende'];ab=[abs(e[1]-e[2]) for e in L if e[2] is not None and e[0]>1];chk('Siegestanz: Tänzer und Musik höchstens 40 ms auseinander',len(ab)>200 and max(ab)<.04,(len(ab),max(ab or [9])));chk('Trommeln stecken im Stück, das Spiel trommelt nicht doppelt',ev[-1][1]=='ende' and ev[-1][2]<=1 and not err,(ev[-1],err))
m=x.mean(1);e=np.array([np.sqrt((m[i:i+960]**2).mean()) for i in range(0,len(m)-960,240)]);t0=[e_[0]-e_[1] for e_ in L][-1];an=lambda s:20*np.log10(e[int((s+t0)*200):int((s+t0+.08)*200)].max()/(e[int((s+t0-.10)*200):int((s+t0-.02)*200)].mean()+1e-9));w={n:round(float(an(s)),1) for n,s in(('Faust',.6),('Aufreißen',2.1),('Landung',5.0),('Schluss',6.1))};chk('Fauststoß, Aufreißen, Landung und Schluss sind klare Schläge',all(v>4 for v in w.values()),w)
x,ev,err=rendere(9,TZ,"(A,G)=>{G.cfg.music=false;A.setMusik(false)}");chk('Ohne Musik trommelt das Spiel selbst',ev[-1][2]>=10 and all(e[2] is None for e in ev[:-1]) and not err,(ev[-1],err))
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
