"""Neue Klänge für die Hörprobe: python3 neu.py <ordner mit Rohaufnahmen>. Quellen siehe ton/QUELLEN.md (alles CC0).
Maßstab ist der Handylautsprecher: Er gibt unter etwa 300 Hz kaum etwas wieder. Der Knall steckt darum zwischen 300 und 5000 Hz, der Bass kommt nur dazu."""
import subprocess,numpy as np,os,sys,json
from scipy.signal import butter,sosfilt,fftconvolve
RAW=sys.argv[1] if len(sys.argv)>1 else '/tmp/roh';OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ton/');SR=44100;rg=np.random.default_rng(11)
def lade(n):
    f=next(os.path.join(RAW,n+e) for e in('.flac','.mp3') if os.path.exists(os.path.join(RAW,n+e)));return np.frombuffer(subprocess.run(['ffmpeg','-v','quiet','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype(float)
fl=lambda x,t,f,o=2:sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x)
lp=lambda x,f,o=2:fl(x,'low',f,o);hp=lambda x,f,o=2:fl(x,'high',f,o);bp=lambda x,a,b,o=2:fl(x,'band',[a,b],o)
nz=lambda x,p=1.:x*p/(abs(x).max()+1e-9)
def pitch(x,r):n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def an(x,vor=40):e=np.convolve(x**2,np.ones(60)/60,'same');return nz(x[max(0,int(np.argmax(e>e.max()*.25))-vor):])
def ab(x,ms,k=1.):n=len(x);t=np.arange(n)/SR*1000;return x*np.exp(-t/ms*k)
def mix(*L):
    n=max(len(x)+int(o*SR/1000) for x,g,o in L)+8;y=np.zeros(n)
    for x,g,o in L:k=int(o*SR/1000);y[k:k+len(x)]+=x*g
    return y
def knall(ms,lo,hi,klatsch=3,spreiz=2.2): # Klatschen: mehrere winzige Schläge kurz hintereinander, wie flache Haut oder Leder auf Weste
    n=int(ms*6*SR/1000);y=np.zeros(n);t=np.arange(n)/SR*1000
    for i in range(klatsch):o=int(max(0,rg.normal(i*spreiz,.4))*SR/1000);b=rg.normal(size=n-o)*np.exp(-t[:n-o]/(ms*(.25 if i<klatsch-1 else 1)));y[o:]+=b*(.7 if i<klatsch-1 else 1)
    return nz(bp(y,lo,hi))
def koerper(fs,ms,d=1.): # Eigenklang der Weste: ein paar tiefe, schnell gedämpfte Töne, die etwas absacken
    n=int(ms*7*SR/1000);t=np.arange(n)/SR;y=np.zeros(n)
    for i,f in enumerate(fs):y+=np.sin(2*np.pi*f*(t+.0016*(1-np.exp(-t*90)))+i)*np.exp(-t*1000/(ms/(1+.35*i)))/(1+.45*i)
    return nz(y)*np.minimum(1,t*4000)
def raum(x,g=.16,ms=70): # ganz kurze Halle, damit es nicht wie aus der Dose klingt
    n=int(ms*4*SR/1000);h=rg.normal(size=n)*np.exp(-np.arange(n)/SR*1000/ms);h=bp(h,250,5200);h/=np.sqrt((h**2).sum());y=np.zeros(len(x)+n+int(.009*SR));y[:len(x)]=x;w=fftconvolve(x,h);y[int(.009*SR):int(.009*SR)+len(w)]+=w[:len(y)-int(.009*SR)]*g;return y
def fin(x,p=.95,druck=1.5,hoch=55,ende=.05,hell=0):
    x=hp(x,hoch)
    if hell:x=nz(x);h=hp(x,420);l=nz(np.tanh(nz(lp(x,420))*1.6));h=np.tanh(nz(h)*(2.+2.*hell));x=l*TIEF+h*HOCH*(.6+.4*hell) # Knallbereich dichter und lauter, ohne die Spitze zu erhöhen
    x=nz(np.tanh(nz(x)*druck)/np.tanh(druck),p);e=np.convolve(abs(x),np.ones(400)/400,'same');k=len(e)-int(np.argmax(e[::-1]>p*.004));x=x[:max(k,900)];n=min(len(x)//3,int(ende*SR));x[-n:]*=np.linspace(1,0,n)**2;x[:10]*=np.linspace(0,1,10);return x
S={};R={n:an(lade(n)) for n in['slap-1','whip-1','ground_slam-2','ground_slam-3','ground_slam-5','wood_chop-1','wood_chop-4','impact-heavy-hard','impact-heavy-firm','impact-medium-hard','impact-medium-firm','impact-light-hard','impact-deep-hard','foley-fabric-touch','clap-2','wing_flap-2']+[f'impactPunch_{a}_00{i}' for a in('heavy','medium') for i in range(5)]+[f'impactGeneric_light_00{i}' for i in range(5)]+[f'footstep_carpet_00{i}' for i in(0,1,3)]}
H=lambda i:R[f'impactPunch_heavy_00{i%5}'];M=lambda i:R[f'impactPunch_medium_00{i%5}'];G=lambda i:R[f'impactGeneric_light_00{i%5}']
def schreib(n,x,br):
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(1 if x.ndim==1 else 2),'-i','-','-b:a',br,OUT+n],stdin=subprocess.PIPE);p.communicate(np.clip(x,-1,1).astype('f4').tobytes());print(n,round(len(x)/SR,2),'s',os.path.getsize(OUT+n)//1024,'KB')
def baue():
    global rg;rg=np.random.default_rng(11);S.clear()
    # Tritt auf die Weste: lautes Klatschen, hohler Schaumstoff-Körper, kurzer Druck
    for i in range(6):r=[1.,.94,1.07,.9,1.03,.97][i];S[f'weste{i}']=fin(raum(mix((knall(46+5*(i%3),480*r,4400,3,2.+.3*(i%2)),1.2,0),(koerper([235*r,390*r,640*r,980*r],40),.62,1),(pitch(M(i),.95*r),.75,0),(ab(hp(pitch(R['slap-1'],.8*r),500),70),.45,0),(pitch(R['impact-medium-hard'],.8*r),.5,1),(lp(pitch(H(i),.9*r),220),.34,2)),.24),.97,2.2,hell=1.)
    for i in range(4):r=[1.,.92,1.1,1.04][i];S[f'leicht{i}']=fin(raum(mix((knall(28,560*r,3800,2),1.,0),(koerper([260*r,430*r,700*r],26),.65,1),(pitch(M(i+1),1.1*r),.6,0),(pitch(R['impact-light-hard'],.8*r),.3,0)),.18,55),.82,1.8,100,hell=.7)
    # Kopftreffer: heller, härter, mit kurzem Knacken des Helms
    for i in range(5):r=[1.,1.08,.93,1.03,.97][i];S[f'kopf{i}']=fin(raum(mix((knall(38,900*r,7000,3,1.6),1.1,0),(koerper([410*r,690*r,1130*r,1780*r],24),.7,0),(pitch(G(i),.9*r),.7,0),(ab(R['ground_slam-5'],45),.5,0),(ab(hp(pitch(R['whip-1'],1.1),1200),35),.4,0),(pitch(R['impact-heavy-hard'],1.15*r),.55,1),(lp(H(i+2),240),.28,2)),.3,95),.98,2.3,hell=1.)
    # Block: Arm gegen Bein, trocken
    for i in range(4):r=[1.,.9,1.12,1.05][i];S[f'block{i}']=fin(raum(mix((knall(18,640*r,3200,2,1.4),.8,0),(koerper([330*r,520*r,840*r],20),.8,0),(pitch(M(i+2),1.3*r),.5,0),(pitch(R['impact-medium-firm'],1.5*r),.4,0),(R['foley-fabric-touch'],.35,6)),.14,45),.8,1.7,120,hell=.5)
    # Luftzug: Bein und Anzugstoff
    wh=lambda n:nz(lade(n));fl_=lambda r:nz(bp(pitch(R['wing_flap-2'],r),300,4500))
    for i,(n,r) in enumerate([('whoosh-fast-hard',.92),('whoosh-fast-medium',.9),('swish-hard',.72),('whoosh-fast-hard',1.05),('swish-medium',.68)]):S[f'zug{i}']=fin(mix((pitch(lp(wh(n),5200),r),.9,0),(ab(fl_(1.25+.1*i),70),.28,45)),.46,1.15,160)
    for i,(n,r) in enumerate([('whoosh-medium-hard',1.12),('whoosh-medium-hard',.98),('whoosh-medium-medium',1.08)]):S[f'schwer{i}']=fin(mix((pitch(lp(wh(n),4600),r),.95,0),(pitch(lp(wh('whoosh-fast-hard'),3500),.7),.45,55),(ab(fl_(1.05+.1*i),110),.38,120)),.52,1.2,120)
    # Schritte und Sturz auf der Matte
    for i in range(6):r=.86+.06*((i*5)%6);S[f'schritt{i}']=fin(mix((lp(pitch(R[f'footstep_carpet_00{(0,1,3)[i%3]}'],r),2600),.9,0),(koerper([170*r,290*r],15),.35,0),(knall(7,900,3200,1),.10,1)),.6,1.2,90,.02)
    for i in range(3):r=[1.,.93,1.06][i];S[f'sturz{i}']=fin(raum(mix((koerper([120*r,196*r,310*r],70),1.,0),(ab(pitch(R['ground_slam-3'],.8*r),110),.8,0),(knall(34,260,2200,4,5),.55,2),(lp(H(i),300),.6,3),(ab(pitch(M(i),.85),90),.5,125+18*i),(knall(22,300,2400,3,6),.32,132+18*i)),.3,130),.95,1.9,45,hell=.6)
def speicher(n):
    gap=int(.06*SR);pos={};buf=[np.zeros(gap)];o=gap
    for k,x in S.items():pos[k]=[round(o/SR,4),round(len(x)/SR,4)];buf+=[x,np.zeros(gap)];o+=len(x)+gap
    schreib(n+'.mp3',np.concatenate(buf),'128k');json.dump(pos,open(OUT+n+'.json','w'))
# Zwei Mischungen: „knackig“ (heller Knall, gut am Handy) und „wuchtig“ (mehr Körper und Druck, gut mit Lautsprechern)
TIEF,HOCH=.34,1.;baue();speicher('klang_knackig')
TIEF,HOCH=.95,.62;baue();speicher('klang_wuchtig')
# ---------- Vorspann: Zeiten wie in js/vorspann.js
L=int(5.4*SR);Y=np.zeros((L,2))
def setz(x,t,g=1.,p=0.,hall=.0):
    x=x if hall==0 else raum(x,hall,260);k=int(t*SR);x=x[:L-k];Y[k:k+len(x),0]+=x*g*np.sqrt((1-p)/2)*1.41;Y[k:k+len(x),1]+=x*g*np.sqrt((1+p)/2)*1.41
def mitte(n,t,g,p=0,r=1.):x=pitch(nz(lade(n)),r);k=np.argmax(np.convolve(x**2,np.ones(500)/500,'same'))/SR;setz(x,max(0,t-k),g,p,.25)
t=np.arange(int(1.*SR))/SR;setz(np.sin(2*np.pi*(46+40*t)*t)*t**2,.05,.18) # Anlauf
mitte('whoosh-slow-hard',.5,.75,-.3);setz(S['weste0'],.90,.85,-.4,.5);setz(nz(lade('boom-hit-medium')),.90,.55,-.3)
for i,(q,p) in enumerate([(1.18,-.8),(1.30,-.1),(1.42,0.),(1.54,-.8)]):mitte('swish-hard',q-.12,.3,p,.8+.07*i);setz(S[f'block{i}'],q,.42,p*.6,.4)
for i in range(6):mitte('whoosh-fast-soft',.72+i*.11,.32,(-1)**i*.7,.85+.05*i)
for i in range(11):
    if i!=2:setz(pitch(S[f'leicht{i%4}'],1.15+.035*i),1.47+i*.055,.30,-.1+i*.08,.35)
for i in range(5):setz(pitch(S[f'schritt{i}'],1.5+.1*i),2.2+i*.05,.20,(-1)**i*.12*i,.3)
sh=nz(lade('shimmer-medium-bright'));setz(sh,2.70,.28,.3,.3)
for i in range(3):setz(pitch(S[f'leicht{i}'],1.25+.12*i),3.27+i*.09,.26,.45+.1*i,.4)
mitte('whoosh-medium-hard',3.16,.7,-.6);
for i in range(4):setz(pitch(S[f'weste{i}'],1.12-.04*i),3.40+i*.07,[.3,.35,.42,.95][i],.05-.03*i,.5)
setz(S['kopf0'],3.62,.6,.1,.6);setz(nz(lade('cinematic-drum-big')),3.61,.55);setz(nz(lade('shimmer-long-sparkle')),3.75,.20,0,.3)
Y=np.tanh(Y*1.15);n=int(.9*SR);Y[-n:]*=np.linspace(1,0,n)[:,None]**1.5;schreib('vorspann.mp3',nz(Y,.9),'128k')
