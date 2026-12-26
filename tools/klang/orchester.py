"""Kleines Orchester aus echten Einzeltönen: VSCO 2 CE und VCSL von Versilian Studios (beide CC0, siehe ton/QUELLEN.md). Sucht zu jeder Note die nächste Aufnahme, stimmt sie nach und setzt sie auf den Schlag.
Bereitstellung: git clone --filter=blob:none https://github.com/sgossner/VSCO-2-CE und …/VCSL, Ordner als VSCO und VCSL in der Umgebung angeben."""
import os,re,glob,numpy as np,subprocess,tempfile
from werk import *
V=os.environ.get('VSCO','/tmp/snd/VSCO-2-CE')+'/';C=os.environ.get('VCSL','/tmp/snd/VCSL')+'/'
NN={n:i for i,n in enumerate('C C# D D# E F F# G G# A A# B'.split())};g=np.random.default_rng(21);SP={}
def note(s):m=re.match(r'([A-G]#?)(-?\d)',s);return NN[m[1]]+12*(int(m[2])+1) # c' = C4 = 60
def _lies(f):
    if f not in SP:
        x=lade(f);m=abs(x).max(1);p=m.max();a=max(0,int(np.argmax(m>p*.05))-int(.003*SR));SP[f]=x[a:]
    return SP[f]
def _stimm(f,r):
    k=(f,round(r,4))
    if k not in SP:SP[k]=tempo(_lies(f),r) if abs(r-1)>1e-3 else _lies(f)
    return SP[k]
class Inst:
    """Töne eines Instruments. kurz: gestoßene Töne, sonst gehaltene"""
    def __init__(s,muster,kurz=True,pan=0.,nass=.35,eq=(),vor=0.,okt=12,breit=1.):
        s.kurz,s.pan,s.nass,s.eq,s.vor,s.breit=kurz,pan,nass,eq,vor,breit;s.T={};s.w={}
        for f in sorted(glob.glob(muster)):
            m=re.search(r'_([A-G]#?)(-?\d)_',os.path.basename(f))
            if not m:continue
            v=re.search(r'_v(\d)',f);s.T.setdefault(NN[m[1]]+12*(int(m[2])+1)+okt,{}).setdefault(int(v[1]) if v else 1,[]).append(f)
        assert s.T,muster
    def roh(s,n,vel):
        k=min(s.T,key=lambda q:(abs(q-n),q));L=s.T[k];vs=sorted(L);v=vs[min(len(vs)-1,int(vel*len(vs)))];R=L[v];i=s.w[(k,v)]=(s.w.get((k,v),-1)+1)%len(R);x=_stimm(R[i],2**((n-k)/12))
        q=(R[i],n-k,'n')
        if q not in SP:a,b=(0,.3) if s.kurz else (.15,1.2);y=x[int(a*SR):int(b*SR)];SP[q]=.1/max(1e-4,rms(y))
        return x,SP[q]
    def ton(s,n,vel,dur,an=None,aus=None,schwell=None):
        x,z=s.roh(n,vel);aus=aus if aus is not None else (.12 if s.kurz else .28);L=min(len(x),int((dur+aus)*SR));y=x[:L]*z*(.12+.88*vel**1.35);t=np.arange(L)/SR;e=np.ones(L)
        a=an if an is not None else (0 if s.kurz else .03)
        if a:e*=np.clip(t/a,0,1)**.8
        if schwell:e*=np.interp(t,np.linspace(0,dur,len(schwell)),schwell)
        k=min(L,int(aus*SR));h=min(L,int(dur*SR));w=np.clip((t-dur)/aus,0,1);e*=np.cos(w*np.pi/2)**2
        m=y.mean(1,keepdims=True);y=m+(y-m)*s.breit;return y*e[:,None]
class Schlag:
    """Schlagwerk: Aufnahmen nach Stärke geordnet, wechselnde Schläge"""
    def __init__(s,muster,pan=0.,nass=.25,stimm=0.,aus=None,hart=0.,eq=()):
        s.L=[sorted(sum((glob.glob(m,recursive=True) for m in (M if isinstance(M,(list,tuple)) else [M])),[])) for M in muster];s.pan,s.nass,s.st,s.aus,s.hart,s.eq=pan,nass,stimm,aus,hart,eq;s.i=0;s.vor=0
        assert all(s.L),muster
    def ton(s,vel,stimm=0.,dur=None):
        R=s.L[min(len(s.L)-1,int(vel*len(s.L)))];s.i+=1;f=R[s.i%len(R)];x=_stimm(f,2**((s.st+stimm+(g.random()-.5)*.25)/12));q=(f,'p')
        if q not in SP:SP[q]=1/abs(_lies(f)[:int(.5*SR)]).max()
        y=x*SP[q]*(.08+.92*vel**1.5)
        if s.hart:y=np.tanh(y*(1+s.hart))/np.tanh(1+s.hart)
        d=dur or s.aus
        if d and len(y)>int(d*SR):y=y[:int(d*SR)].copy();k=int(min(d*.6,.4)*SR);y[-k:]*=(np.cos(np.linspace(0,np.pi/2,k))**2)[:,None]
        return y
class Satz:
    """Notenblatt: Spuren sammeln, am Ende Hall dazu und bei Schleifen den Nachklang vorn wieder einmischen"""
    def __init__(s,dauer,schleife=True,nach=3.2):s.n=int(round(dauer*SR));s.k=int(nach*SR);s.d=np.zeros((s.n+s.k,2));s.h=np.zeros((s.n+s.k,2));s.s=schleife
    def spiel(s,i,t,x,lau=1.,wackel=.004,pan=None,nass=None):
        t=t-getattr(i,'vor',0)+(g.random()-.5)*2*wackel;p=i.pan if pan is None else pan;y=x
        for f,d,q in i.eq:y=glocke(y,f,d,q)
        y=y*np.array([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)])*2**.5*lau
        if s.s and t<0:t+=s.n/SR
        leg(s.d,y,t);leg(s.h,y,t,i.nass if nass is None else nass)
    def fertig(s,ir,hoch=28):
        w=np.stack([fftconvolve(s.h[:,c],ir[:,c]) for c in(0,1)],1)[:len(s.d)];y=fl(s.d+w,'high',hoch,2)
        if not s.s:return y
        z=y[:s.n].copy();r=y[s.n:]
        while len(r):q=r[:s.n];z[:len(q)]+=q;r=r[s.n:]
        return z
def saege(n,dur,vel,auf=700,ton=.35,bis=None,stimmen=(-.08,.07),sub=.6,an=.004,aus=.05):
    """gerechneter Bass: verstimmte Sägezähne, der Filter (auf Hz) schließt sich schnell. Gibt dem Rhythmus Biss, den auch kleine Lautsprecher zeigen"""
    k=('s',n,round(dur,3),round(vel,2),auf,ton,stimmen,sub,an,aus)
    if k in SP:return SP[k]
    L=int((dur+aus)*SR);t=np.arange(L)/SR;f=440*2**((n-69)/12);y=np.zeros((L,2));c=auf*(.35+.65*np.exp(-t/ton))*(.55+.45*vel)
    for j,d in enumerate(stimmen):
        q=f*2**(d/12);ph=g.random()*6.28
        for h in range(1,int(min(64,6000/q))+1):y[:,j%2]+=np.sin(2*np.pi*q*h*t+ph*h)/h/np.sqrt(1+(q*h/c)**4)
    y=y*.75+y[:,::-1]*.25+sub*np.sin(2*np.pi*f*t)[:,None];e=np.clip(t/an,0,1)*np.where(t>dur,np.cos(np.clip((t-dur)/aus,0,1)*np.pi/2)**2,1);y=np.tanh(y*e[:,None]*1.3)*vel*.35;SP[k]=y;return y
def chor(noten,dauer,prog=52,lau=100):
    """Chor aus FluidR3 GM (Frank Wen, MIT-Lizenz): noten = [(t,note,vel 0..1,dauer)]"""
    import mido
    m=mido.MidiFile(ticks_per_beat=480);tr=mido.MidiTrack();m.tracks.append(tr);tr.append(mido.MetaMessage('set_tempo',tempo=500000));tr.append(mido.Message('program_change',program=prog));tr.append(mido.Message('control_change',control=91,value=0));tr.append(mido.Message('control_change',control=93,value=0));E=[]
    for t,n,v,d in noten:E+=[(t,1,n,int(v*lau)+20),(t+d,0,n,0)]
    p=0
    for t,o,n,v in sorted(E):k=int(round(t*960));tr.append(mido.Message('note_on' if o else 'note_off',note=n,velocity=min(127,v),time=k-p));p=k
    with tempfile.TemporaryDirectory() as d:
        m.save(d+'/a.mid');subprocess.run(['fluidsynth','-ni','-g','.6','-r',str(SR),'-F',d+'/a.wav',os.environ.get('GM','/usr/share/sounds/sf2/FluidR3_GM.sf2'),d+'/a.mid'],capture_output=True);x=lade(d+'/a.wav')
    y=np.zeros((int(dauer*SR),2));leg(y,x,0);return y
