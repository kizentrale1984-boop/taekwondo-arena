"""Eigene Musik für den Kampf, geschrieben für dieses Spiel: python3 musik.py [kampf|stuecke]
Drei Schichten, die gleichzeitig laufen und genau aufeinander passen: „puls“ (ruhig: tiefe Streicher, Trommel, Ticken), „druck“ (Trommelgruppe, hohe Streicher, Bass), „finale“ (Bläser mit dem Thema, Chor, Becken).
js/audio.js blendet sie nach Spannung ein. d-Moll wie die Menümusik, 132 Schläge je Minute, 16 Takte. Instrumente: orchester.py. Die Lautstärken der Stimmen sind nach Messwerten (LUFS) gesetzt."""
import sys,numpy as np
from orchester import *
BPM=132;S16=60/BPM/4;TAKT=16*S16;TAKTE=16;D=TAKTE*TAKT
IR=halle(2.4,((250,2.2),(1000,1.9),(4000,1.4),(16000,.7)),.022,5);IRK=halle(1.5,((250,1.2),(1000,1.1),(4000,.9),(16000,.5)),.012,6)
T=lambda takt,s:takt*TAKT+s*S16
# Akkorde je Takt: Grundton (Oktave 2), Töne
AK=dict(Dm=(38,(0,3,7)),Bb=(34,(0,4,7)),C=(36,(0,4,7)),Gm=(43,(0,3,7)),A=(33,(0,4,7)),F=(41,(0,4,7)),As=(33,(0,5,7)))
FOLGE='Dm Dm Bb C Dm Dm Gm A Bb C Dm F Gm Bb As A'.split()
def lage(ak,ab,n):
    """Akkordtöne ab Tonhöhe ab aufwärts"""
    w,t=AK[ak];L=sorted({w%12+x for x in t});return [p for p in range(ab,ab+40) if (p-w)%12 in t][:n]
ST=lambda:dict(
 cello=Inst(V+'Strings/Cello Section/spic/*',pan=.35,nass=.30,vor=.004),bass=Inst(V+'Strings/Solo Contrabass/Spic/*',pan=.15,nass=.22,vor=.002),
 viola=Inst(V+'Strings/Viola Section/spic/*',pan=.18,nass=.34,vor=.004),geige=Inst(V+'Strings/Violin Section/Spic/*',pan=-.4,nass=.36,vor=.006),
 cellol=Inst(V+'Strings/Cello Section/susvib/*',False,pan=.35,nass=.42,vor=.05),violal=Inst(V+'Strings/Viola Section/susvib/*',False,pan=.18,nass=.42,vor=.06),geigel=Inst(V+'Strings/Violin Section/susVib/*',False,pan=-.4,nass=.45,vor=.07),geiget=Inst(V+'Strings/Violin Section/Trem/*',False,pan=-.4,nass=.42,vor=.05),bassl=Inst(V+'Strings/Solo Contrabass/SusVib/*',False,pan=.15,nass=.3,vor=.04),
 horn=Inst(V+'Brass/F Horn/sus/*',False,pan=-.3,nass=.5,vor=.03),hornk=Inst(V+'Brass/F Horn/stac/*',pan=-.3,nass=.45,vor=.02),pos=Inst(V+'Brass/Tenor Trombone/sus/*',False,pan=.4,nass=.42,vor=.02),posk=Inst(V+'Brass/Tenor Trombone/stac/*',pan=.4,nass=.4,vor=.01),
 trp=Inst(V+'Brass/Trumpet/sus/*',False,pan=.12,nass=.42,vor=.02),trpk=Inst(V+'Brass/Trumpet/stac/*',pan=.12,nass=.4,vor=.01),tuba=Inst(V+'Brass/Tuba/sus/*',False,pan=.3,nass=.35,vor=.02))
m=m0='Membranophones/Struck Membranophones/';i='Idiophones/Struck Idiophones/'
SCH=lambda:dict( # stimm: Halbtöne, damit die Trommeln auf D oder A klingen und nicht gegen die Akkorde
 gross=Schlag([C+m+'Bass Drum 2/bassdrum_hit_mp*',C+m+'Bass Drum 2/bassdrum_hit_mf*',[C+m+'Bass Drum 2/bassdrum_hit_f.wav',C+m+'Bass Drum 2/bassdrum_hit_ff.wav']],nass=.3,stimm=-2.7,hart=.5),
 tief=Schlag([C+m+'Tom 2/Mallet/TomL_HitM_v2*',C+m+'Tom 2/Mallet/TomL_HitM_v3*',C+m+'Tom 2/Mallet/TomL_HitM_v4*'],pan=.25,nass=.3,stimm=-3.6,hart=.8),
 hoch=Schlag([C+m+'Tom 1/Mallet/TomH_HitM_v2*',C+m+'Tom 1/Mallet/TomH_HitM_v3*',C+m+'Tom 1/Mallet/TomH_HitM_v4*'],pan=-.25,nass=.3,stimm=.1,hart=.8),
 stock=Schlag([C+m+'Tom 1/Stick/TomH_HitS_v2*',C+m+'Tom 1/Stick/TomH_HitS_v3*',C+m+'Tom 1/Stick/TomH_HitS_v4*'],pan=-.1,nass=.25,hart=.6),
 rand=Schlag([C+m+'Tom 1/**/TomH_rimS_v2*',C+m+'Tom 1/**/TomH_rimS_v4*'],pan=.45,nass=.25),
 rahmen=Schlag([C+m+'Frame Drum/HDrumL_HitMuted_v2*',C+m+'Frame Drum/HDrumL_Hit_v2*',C+m+'Frame Drum/HDrumL_Hit_v3*'],pan=-.45,nass=.28,stimm=-2.5,hart=.6),
 snare=Schlag([C+m+'Snare Drum, Modern 1/Snare2_HitSN_v3*',C+m+'Snare Drum, Modern 1/Snare2_HitSN_v5*',C+m+'Snare Drum, Modern 1/Snare2_HitSN_v7*',C+m+'Snare Drum, Modern 1/Snare2_HitSN_v9*'],pan=0,nass=.3,stimm=-1.4,hart=.7),
 hut=Schlag([C+i+'Hi-Hat Cymbal/HiHat_HitC_v1*',C+i+'Hi-Hat Cymbal/HiHat_HitC_v2*',C+i+'Hi-Hat Cymbal/HiHat_HitC_v3*'],pan=.35,nass=.12,aus=.16),
 rassel=Schlag([[C+i+'Shaker, Small/Mid_ShakerHighFaster_Down*',C+i+'Shaker, Small/Mid_ShakerHighFaster_Up*']],pan=-.35,nass=.15,aus=.16),
 holz=Schlag([C+i+'Woodblock/wood_click_pp*',C+i+'Woodblock/wood_click_mp.wav'],pan=.3,nass=.4,stimm=-5),
 becken=Schlag([C+i+'Clash Cymbals 1/cymbal_crash1_mp*',C+i+'Clash Cymbals 1/cymbal_crash1_mf*',C+i+'Clash Cymbals 1/cymbal_crash1_ff*'],pan=-.15,nass=.3),
 anlauf=Schlag([C+i+'Suspended Cymbal 1/susCymb1_cresc_2s.wav'],pan=.1,nass=.3))
PAUKEN={1:41.54,2:46.84,3:49.56,4:52.49,5:54.63} # gemessene Tonhöhe der fünf Pauken, danach werden sie auf den Grundton gestimmt
def pauken():F=lambda m:sorted(glob.glob(C+m0+'Timpani 1/**/'+m,recursive=True));return {k:(p,[F(f'Timpani{k}_Hit_v{v}*') for v in(2,3,4)],F(f'Timpani{k}_Roll_v5*')) for k,p in PAUKEN.items()}
class Pauke:
    pan,nass,eq,vor=-.05,.38,(),.004
    def __init__(s):s.P=pauken();s.i=0
    def ton(s,n,vel,dur=2.2,wirbel=False,schwell=None):
        n=41+(n-41)%12;n+=12 if n<42 and s.i%2 else 0;k=min(s.P,key=lambda q:abs(s.P[q][0]-n));p,H,R=s.P[k];s.i+=1
        L=R if wirbel and R else H[min(2,int(vel*3))];f=L[s.i%len(L)];x=_stimm(f,2**((n-p)/12));x=x/abs(x[:SR]).max()*(.1+.9*vel**1.4);L=min(len(x),int(dur*SR));x=x[:L].copy();k=int(min(.35,dur*.4)*SR);x[-k:]*=(np.cos(np.linspace(0,np.pi/2,k))**2)[:,None]
        if schwell:x*=np.interp(np.arange(L)/SR,np.linspace(0,dur,len(schwell)),schwell)[:,None]
        return x
from orchester import _stimm
def stand(B,ziel):
    """Stimmen auf ihre Ziel-Lautheit bringen und zusammenlegen"""
    y=0
    for k,x in B.items():
        l=lufs(x);y=y+x*db(ziel[k]-l)
    return y
def kampf():
    I=ST();S=SCH();P=Pauke();neu=lambda ir=IR:Satz(D);akz=(0,3,6,8,11,14)
    # Schicht 1: puls
    tief,trom,tick,strich=neu(),neu(),neu(),neu();saw=neu()
    for b in range(TAKTE):
        w,_=AK[FOLGE[b]];w1=w if w<=38 else w-12;c=w1+12;L=lage(FOLGE[b],c,4)
        for j,s in enumerate(akz):
            n=(L[0],L[0],L[1] if j==2 else L[0],L[0],L[2],L[1])[j];v=.66 if s in(0,8) else .52
            tief.spiel(I['cello'],T(b,s),I['cello'].ton(n,v,.20));tief.spiel(I['bass'],T(b,s),I['bass'].ton(w1,v*.95,.22),.9)
        for s in range(16):
            if s not in akz and (b%8>=4 or s%2):tief.spiel(I['cello'],T(b,s),I['cello'].ton(c,.30,.10),.55)
        for s,v in (((0,.62),(6,.38),(10,.30)) if b%2==0 else ((0,.55),(3,.32),(10,.42),(12,.30))):trom.spiel(S['gross'],T(b,s),S['gross'].ton(v));trom.spiel(S['tief'],T(b,s),S['tief'].ton(v*.8),.55)
        if b%4==3:
            for s,v in((12,.34),(13,.38),(14,.46),(15,.52)):trom.spiel(S['rahmen'],T(b,s),S['rahmen'].ton(v),.8)
        for s in range(0,16,2):tick.spiel(S['holz'],T(b,s),S['holz'].ton(.62 if s%8==0 else .30),.8 if s%4==0 else .5)
        for s in range(16):tick.spiel(S['rassel'],T(b,s),S['rassel'].ton(.55 if s%4==2 else .26),.7)
        for s in akz:saw.spiel(S['snare'],T(b,s),saege(w1,.17,.75 if s%8==0 else .55,620,.16),pan=0,nass=.08)
        if b>=8:
            for n in lage(FOLGE[b],69,2):strich.spiel(I['geiget'],T(b,0),I['geiget'].ton(n,.35,TAKT*.98,.5,.6,(.5,1,.7)))
        elif b%2==0:strich.spiel(I['violal'],T(b,0),I['violal'].ton(lage(FOLGE[b],60,1)[0],.34,TAKT*1.9,.7,.8,(.4,1,.5)))
    puls=stand({'tief':tief.fertig(IRK),'trom':trom.fertig(IR),'tick':tick.fertig(IRK),'saw':saw.fertig(IRK),'strich':strich.fertig(IR)},{'tief':-23.5,'trom':-26,'tick':-33,'saw':-28.5,'strich':-32})
    # Schicht 2: druck
    taiko,schlag,hohe,biss,blech=neu(),neu(),neu(),neu(),neu()
    M1=((0,1.),(3,.55),(6,.82),(8,.48),(10,.76),(12,.95),(14,.52),(15,.42));M2=((0,1.),(2,.42),(3,.6),(6,.84),(8,.5),(9,.42),(11,.72),(12,.92),(14,.62));F1=((0,1.),(4,.8),(6,.7),(8,.9),(10,.7),(11,.6),(12,1.),(13,.72),(14,.86),(15,.78))
    for b in range(TAKTE):
        w,_=AK[FOLGE[b]];w1=w if w<=38 else w-12;L=lage(FOLGE[b],57,5);H=lage(FOLGE[b],69,5);fuell=b%4==3
        for j,(s,v) in enumerate(F1 if fuell else (M1,M2)[b%2]):
            q=S['hoch'] if fuell and 8<=s<12 else S['tief'];taiko.spiel(q,T(b,s),q.ton(v));taiko.spiel(S['stock'],T(b,s),S['stock'].ton(v*.8,-6.9),.34)
            if v>.75:taiko.spiel(S['gross'],T(b,s),S['gross'].ton(v),.95)
            if v>.9:taiko.spiel(S['rahmen'],T(b,s),S['rahmen'].ton(v),.6)
        for s,v in((4,.82),(12,.86)):schlag.spiel(S['snare'],T(b,s),S['snare'].ton(v))
        for s,v in((7,.18),(9,.16),(15,.22)) if not fuell else ():schlag.spiel(S['snare'],T(b,s),S['snare'].ton(v),.6)
        if b in(7,15):
            for k in range(8):schlag.spiel(S['snare'],T(b,12+k*.5),S['snare'].ton(.30+.07*k),.8)
        for s in range(0,16,2):schlag.spiel(S['hut'],T(b,s),S['hut'].ton(.8 if s%4==2 else .45),.5)
        for s in range(16):
            k=(0,1,2,0,1,2,3,2,0,1,2,0,1,2,4,2)[s];v=.72 if s in akz else .42;hohe.spiel(I['viola'],T(b,s),I['viola'].ton(L[min(k,4)],v,.09))
            if b>=4:hohe.spiel(I['geige'],T(b,s),I['geige'].ton(H[min(k,4)],v*(.8 if b<8 else 1.),.09),.8)
        for s in range(0,16,2):biss.spiel(S['snare'],T(b,s),saege(w1,.16,.95 if s in(0,6,8,14) else .7,1500,.10,sub=.35),pan=0,nass=.05)
        if b%8==0:blech.spiel(S['becken'],T(b,0),S['becken'].ton(.62))
    druck=stand({'taiko':taiko.fertig(IR),'schlag':schlag.fertig(IRK),'hohe':hohe.fertig(IRK),'biss':biss.fertig(IRK),'blech':blech.fertig(IR)},{'taiko':-19.5,'schlag':-22.5,'hohe':-22.5,'biss':-25,'blech':-34})
    # Schicht 3: finale. Thema in zwei Hälften zu acht Takten (Takt, Schlag, Note, Dauer in Schlägen)
    TH=[(0,0,'D4',2),(0,2,'A4',2),(1,0,'G4',1),(1,1,'F4',1),(1,2,'E4',1),(1,3,'F4',1),(2,0,'D4',3),(2,3,'F4',1),(3,0,'E4',2),(3,2,'G4',2),(4,0,'A4',3),(4,3,'D5',1),(5,0,'C5',1),(5,1,'A#4',1),(5,2,'A4',2),(6,0,'A#4',2),(6,2,'G4',1),(6,3,'A#4',1),(7,0,'A4',2),(7,2,'C#5',2),
     (8,0,'D5',2),(8,2,'A#4',1),(8,3,'D5',1),(9,0,'E5',2),(9,2,'C5',2),(10,0,'F5',3),(10,3,'E5',1),(11,0,'C5',2),(11,2,'A4',2),(12,0,'D5',2),(12,2,'A#4',2),(13,0,'F5',2),(13,2,'D5',2),(14,0,'E5',2),(14,2,'D5',2),(15,0,'C#5',3),(15,3,'E5',1)]
    ho,fund,hoch,pk,marsch,bk=neu(),neu(),neu(),neu(),neu(),neu();q=60/BPM
    for b,s,n,d in TH:
        n=note(n);t=b*TAKT+s*q;l=d*q;v=.86 if s==0 else .74;sw=(.85,1,.92,.78) if d>1 else None
        ho.spiel(I['horn'],t,I['horn'].ton(n,v,l*.97,.02,.22,sw));ho.spiel(I['pos'],t,I['pos'].ton(n-12,v,l*.97,.015,.2,sw),.9)
        if b>=8:ho.spiel(I['trp'],t,I['trp'].ton(n,v*.85,l*.95,.012,.2,sw),.62)
        else:ho.spiel(I['hornk'],t,I['hornk'].ton(n,v,.3),.5)
        ho.spiel(I['posk'],t,I['posk'].ton(n-12,v,.3),.45);hoch.spiel(I['geigel'],t,I['geigel'].ton(n+12 if n<74 else n,v*.8,l,.04,.25),.9)
    for b in range(TAKTE):
        w,_=AK[FOLGE[b]];w1=w if w<=38 else w-12
        fund.spiel(I['tuba'],T(b,0),I['tuba'].ton(w1 if w1>=29 else w1+12,.8,TAKT*.9,.02,.2,(1,.85,.7)));fund.spiel(I['pos'],T(b,0),I['pos'].ton(lage(FOLGE[b],45,2)[1],.62,TAKT*.9,.03,.2,(1,.8,.7)),.6);fund.spiel(I['cellol'],T(b,0),I['cellol'].ton(w1+12,.8,TAKT*.97,.03,.25),.8)
        for n in lage(FOLGE[b],62,2):hoch.spiel(I['violal'],T(b,0),I['violal'].ton(n,.62,TAKT*.97,.05,.3),.6)
        pk.spiel(P,T(b,0),P.ton(w,.9,1.6));pk.spiel(P,T(b,12),P.ton(w,.6,.9),.8);pk.spiel(P,T(b,14),P.ton(w,.7,.6),.8)
        if b in(7,15):pk.spiel(P,T(b,4),P.ton(w,.8,TAKT*.75,True,(.25,.5,1)),1.)
        for s,v in((0,.55),(2,.3),(3,.35),(4,.6),(6,.32),(7,.36),(8,.5),(10,.32),(11,.36),(12,.62),(14,.4),(15,.46)):marsch.spiel(S['snare'],T(b,s),S['snare'].ton(v*(1.15 if b%4==3 else 1)),.8)
        if b%4==0:bk.spiel(S['becken'],T(b,0),S['becken'].ton(.95 if b%8==0 else .7))
        if b%8==7:bk.spiel(S['anlauf'],T(b,15.9)-2.05,S['anlauf'].ton(1.),.8)
    E=[(b*TAKT+.02,n,.75,TAKT*.98) for b in range(TAKTE) for n in lage(FOLGE[b],57,4)];ch=chor(E,D+3.2);ch[:int(3.2*SR)]+=ch[int(D*SR):int(D*SR)+int(3.2*SR)];ch=ch[:int(round(D*SR))];w=np.stack([fftconvolve(np.tile(ch[:,c],2),IR[:,c])[len(ch):2*len(ch)] for c in(0,1)],1);ch=ch*.7+w*.4
    finale=stand({'ho':ho.fertig(IR),'fund':fund.fertig(IR),'hoch':hoch.fertig(IR),'pk':pk.fertig(IR),'marsch':marsch.fertig(IRK),'bk':bk.fertig(IR),'chor':ch},{'ho':-18.5,'fund':-23,'hoch':-23.5,'pk':-25.5,'marsch':-28,'bk':-29,'chor':-24.5})
    return puls,druck,finale
class Stueck:
    """freies Stück mit Zeiten in Sekunden, für Einlauf, Rundenende, Sieg, Niederlage und Gürtel"""
    def __init__(s,dauer,nach=2.6):s.B={};s.dauer,s.nach=dauer,nach;s.C=[]
    def b(s,n):return s.B.setdefault(n,Satz(s.dauer,False,s.nach))
    def ton(s,bus,i,t,n,vel,dur,lau=1.,an=None,aus=None,schwell=None):
        for k in(n if isinstance(n,(list,tuple)) else [n]):k=note(k) if isinstance(k,str) else k;s.b(bus).spiel(I[i],t,I[i].ton(k,vel,dur,an,aus,schwell),lau)
    def schlag(s,t,w,v=1.,lau=1.,stimm=0.):s.b('trom').spiel(S[w],t,S[w].ton(v,stimm),lau)
    def pauke(s,t,n,v=.9,dur=1.8,wirbel=False,schwell=None):n=note(n) if isinstance(n,str) else n;s.b('trom').spiel(P,t,P.ton(n,v,dur,wirbel,schwell),.8)
    def becken(s,t,v=.95,lau=1.):s.b('bk').spiel(S['becken'],t,S['becken'].ton(v),lau)
    def anlauf(s,t,lau=1.):s.b('bk').spiel(S['anlauf'],t-2.05,S['anlauf'].ton(1.),lau)
    def wirbel(s,t,dur,v0=.2,v1=.8,schritt=.052):
        k=int(dur/schritt)
        for j in range(k):s.b('trom').spiel(S['snare'],t+j*schritt,S['snare'].ton(v0+(v1-v0)*(j/k)**1.4),.55)
    def tutti(s,t,bass,tief,mitte,hoch,vel=.95,dur=.32):
        """ein gemeinsamer Akzent des ganzen Orchesters"""
        for w,l in(('gross',1.),('tief',.8),('rahmen',.6)):s.schlag(t,w,vel,l)
        s.pauke(t,bass,vel);s.ton('blech','tuba',t,bass,vel,dur,1.,.01,.18);s.ton('blech','pos',t,tief,vel,dur,.8,.008,.18);s.ton('blech','posk',t,tief,vel,.3,.7);s.ton('blech','horn',t,mitte,vel,dur,.7,.01,.2);s.ton('blech','trp',t,hoch,vel*.9,dur,.55,.008,.18);s.ton('streich','cello',t,tief,vel,.25,1.);s.ton('streich','geige',t,hoch,vel,.2,.9);s.ton('streich','viola',t,mitte,vel,.2,.8)
    def melodie(s,L,t0,q,stimmen,vel=.82,bus='thema'):
        """L: (Schlag, Note, Dauer in Schlägen); stimmen: (Instrument, Halbtöne, Lautstärke)"""
        for b,n,d in L:
            for i,h,l in stimmen:v=vel*(1.05 if b%4==0 else .94);s.ton(bus,i,t0+b*q,note(n)+h,min(1,v),d*q*.96,l,.018 if d<1 else .025,.2,(.86,1,.94,.8) if d>1.4 else None)
    def chor(s,E):s.C+=E
    def fertig(s,ziel,laut=-16):
        y=0
        for k,x in s.B.items():
            z=x.fertig(IR);l=lufs(z)
            if l>-60:y=y+z*db(ziel.get(k,-24)-l)
        if s.C:
            c=chor(s.C,s.dauer+s.nach);w=np.stack([fftconvolve(c[:,j],IR[:,j])[:len(c)] for j in(0,1)],1);c=c*.7+w*.4;y=y+c*db(ziel.get('chor',-25)-lufs(c))
        r=angleich(y,grenze=4.5,staerke=.8);y=r(y);n=int((s.dauer+s.nach)*SR);y=blende(y[:n],0,min(1.6,s.nach*.7));return auf(y,laut,.95)
ZIEL=dict(trom=-21,bk=-28,blech=-20,streich=-23,thema=-18,flaeche=-25,glocke=-30,chor=-26)
def stuecke():
    global I,S,P
    I=ST();S=SCH();P=Pauke();S['roehre']=Schlag([C+i+'Tubular Bells 1/chimes_D4_ff_rr2.wav'],pan=.3,nass=.5);S['glock']=Schlag([C+i+'Glockenspiel/glock_medium_C6_01.wav'],pan=-.3,nass=.5);R={}
    # Einlauf: Namenskarte 1 bei 0 s, Karte 2 bei 1,417 s, Verbeugung bei 2,833 s, danach ruhig bis „Joon-bi“
    e=Stueck(6.2,1.2);z=17/12/12;K=17/12
    e.tutti(0,'D2',['D3','A3'],['D4','F4','A4'],['A4','D5']);e.becken(0,.9)
    e.tutti(K,'A#1',['A#2','F3'],['D4','F4','A#4'],['A#4','D5'],.9);e.tutti(2*K,'A1',['A2','E3'],['C#4','E4','A4'],['A4','C#5'],1.,.5);e.becken(2*K,.8,.8)
    for k,(w,L) in enumerate((('D2',('D3','A3','D4','F4')),('A#1',('A#2','F3','A#3','D4')))):
        for j in range(1,12):
            n=note(L[(0,1,2,0,1,2,3,2,0,1,2,3)[j]]);v=.72 if j in(3,6,9) else .46;e.ton('streich','cello',k*K+j*z,n,v,.1,.8);e.ton('streich','viola',k*K+j*z,n+12,v,.09,.8);e.ton('streich','geige',k*K+j*z,n+24 if n+24<87 else n+12,v*.9,.09,.6)
        for j,v in((3,.45),(6,.6),(9,.5),(10,.55),(11,.65)):e.schlag(k*K+j*z,'tief',v,.7);e.schlag(k*K+j*z,'snare',v*.6,.4)
    e.melodie([(0,'D4',1.5),(1.5,'A4',1.5),(3,'D5',1.5),(4.5,'C5',.75),(5.25,'A#4',.75)],0,K/3,(('horn',0,1.),('pos',-12,.7),('trp',0,.45)),.86)
    t=2*K;e.ton('flaeche','cellol',t+.1,['A2','E3'],.55,3.1,1.,.3,.7,(1,.55,.45,.5,.6));e.ton('flaeche','bassl',t+.1,'A1',.6,3.1,1.,.2,.7,(1,.55,.45,.5,.6));e.ton('flaeche','geiget',t+.9,['A4','E5'],.42,2.4,.7,.7,.7,(.15,.35,.5,.6));e.ton('flaeche','violal',t+.5,['C#4','G4'],.45,2.8,.6,.7,.7,(.2,.35,.5,.6))
    for x,v in((.95,.4),(1.22,.28),(1.9,.45),(2.17,.32),(2.85,.5),(3.12,.36)):e.schlag(t+x,'gross',v,.9)
    R['einlauf']=e.fertig({**ZIEL,'thema':-20,'flaeche':-24},-15.5)
    # Bereit: Anlauf von 0,92 s (so lange dauert „Joon-bi“), Los: gemeinsamer Akzent mit dem Gong, Wucht: tiefer Schlag beim entscheidenden Treffer
    e=Stueck(1.02,.25);u=(.18,.4,.7,1.);e.ton('flaeche','bassl',0,'A1',.7,1.0,1.,.05,.1,u);e.ton('flaeche','cellol',0,['A2','E3'],.7,1.0,1.,.05,.1,u);e.ton('flaeche','geiget',0,['A4','C#5','G5'],.7,1.0,.9,.05,.1,u);e.ton('flaeche','violal',0,['E4','G4'],.7,1.0,.8,.05,.1,u);e.pauke(0,'A1',.9,1.05,True,(.12,.3,.65,1.));e.wirbel(0,1.0,.15,.95,.048);e.anlauf(.98,1.);R['bereit']=blende(e.fertig({**ZIEL,'trom':-20,'bk':-25},-16),.03,.16)
    e=Stueck(1.0,2.0);e.tutti(0,'D2',['D3','A3'],['D4','F4','A4'],['D5'],1.,.3);e.becken(0,1.);R['los']=e.fertig(ZIEL,-14.5)
    e=Stueck(.6,2.4);x=saege(26,.5,1.,240,.3,sub=1.4,aus=.9);e.b('trom').spiel(S['gross'],0,S['gross'].ton(1.),1.2);e.b('trom').spiel(S['tief'],0,S['tief'].ton(1.,-5),1.);e.b('trom').spiel(S['rahmen'],.004,S['rahmen'].ton(1.,-3),.8);e.b('tiefe').spiel(S['gross'],0,x,1.,pan=0,nass=.2);e.pauke(0,'D2',1.,2.2);R['wucht']=e.fertig({'trom':-18,'tiefe':-23},-14.5)
    # Runde gewonnen: kurze Fanfare in Dur
    e=Stueck(3.0,1.9);D1=(('D2',['D3','A3'],['D4','F#4','A4'],['A4']),('G2',['D3','G3'],['D4','G4'],['B4']),('A1',['A2','E3'],['E4','A4'],['C#5']),('D2',['D3','A3'],['F#4','A4'],['D5']))
    for t,k,v,d in((0,0,.85,.2),(.25,0,.6,.1),(.375,0,.66,.1),(.5,1,.85,.42),(1.,2,.9,.42),(1.5,3,1.,1.5)):e.tutti(t,*D1[k],v,d) if v>.7 else (e.ton('blech','trp',t,'A4',v,d,.5),e.ton('blech','horn',t,['D4','F#4'],v,d,.6),e.ton('blech','posk',t,'D3',v,d,.6),e.schlag(t,'snare',v,.5))
    for j,n in enumerate('A4 B4 C#5 D5 E5 F#5 G5 A5'.split()):e.ton('streich','geige',1.+j*.0625,n,.5+.05*j,.07,.9);e.ton('streich','viola',1.+j*.0625,note(n)-12,.5+.05*j,.07,.7)
    e.ton('flaeche','geigel',1.5,['D5','F#5'],.8,1.5,.8,.03,.5);e.ton('flaeche','violal',1.5,['A4'],.75,1.5,.8,.03,.5);e.ton('flaeche','cellol',1.5,['D3','A3'],.8,1.5,.9,.03,.5);e.pauke(1.5,'D2',.8,1.4,True,(1,.6,.5,.7));e.becken(0,.6,.6);e.becken(1.5,1.);e.wirbel(1.02,.46,.3,.8,.06);R['runde_gut']=e.fertig(ZIEL,-16)
    # Runde verloren: tiefer Abstieg, der offen bleibt
    e=Stueck(3.0,2.0)
    for t,b,L,v,d in((0,'D2',['D3','F3','A3'],.72,.42),(.5,'C2',['C3','E3','G3'],.64,.42),(1.,'A#1',['A#2','D3','F3'],.62,.42),(1.5,'A1',['A2','E3','A3'],.72,1.4)):
        sw=(1,.7,.35) if d>1 else None;e.ton('blech','pos',t,L[:2],v,d,.8,.02,.3,sw);e.ton('blech','horn',t,note(L[2]),v*.9,d,.7,.02,.3,sw);e.ton('blech','tuba',t,b,v,d,.8,.02,.3,sw);e.ton('streich','cellol',t,L[0],v,d,1.,.03,.3,sw);e.ton('streich','violal',t,note(L[2])+12,v*.8,d,.7,.04,.3,sw);e.ton('streich','bassl',t,b,v,d,.9,.02,.3,sw);e.pauke(t,b,.5 if t else .62,1.);e.schlag(t,'gross',.45 if t else .6,.8)
    R['runde_schlecht']=e.fertig(ZIEL,-18)
    # Sieg: das Kampfthema in Dur, 8 Takte zu 120
    q=.5;e=Stueck(17.0,3.2);F='D G D A Bm G A D'.split();W=dict(D=('D2',('D3','F#3','A3')),G=('G2',('D3','G3','B3')),A=('A1',('C#3','E3','A3')),Bm=('B1',('D3','F#3','B3')))
    TS=[(0,'D4',1.5),(1.5,'F#4',.5),(2,'A4',2),(4,'B4',1.5),(5.5,'A4',.5),(6,'G4',1),(7,'B4',1),(8,'A4',1.5),(9.5,'F#4',.5),(10,'D5',2),(12,'C#5',1),(13,'B4',1),(14,'A4',2),(16,'D5',1.5),(17.5,'C#5',.5),(18,'B4',2),(20,'D5',1),(21,'E5',1),(22,'D5',1),(23,'B4',1),(24,'C#5',1.5),(25.5,'D5',.5),(26,'E5',2),(28,'F#5',5)]
    e.melodie(TS,0,q,(('trp',0,.8),('horn',0,.9),('pos',-12,.6),('geigel',12 if False else 0,.7)),.84)
    for b,a in enumerate(F):
        t=b*4*q;w,L=W[a];l=(5.2 if b==7 else 3.9)*q;e.ton('blech','tuba',t,w,.8,l,1.,.02,.3,(1,.8,.75));e.ton('blech','pos',t,list(L[1:]),.66,l,.7,.02,.3,(1,.8,.75));e.ton('flaeche','cellol',t,L[0],.75,l,1.,.03,.3);e.ton('flaeche','violal',t,[note(x)+12 for x in L[:2]],.65,l,.8,.04,.3);e.chor([(t+.02,note(x)+12,.72,l) for x in L]);e.pauke(t,w,.9,1.2)
        if b<7:
            e.pauke(t+3*q,w,.55,.5);e.pauke(t+3.5*q,w,.66,.5)
            for s in range(16):
                n=note(L[(0,1,2,1)[s%4]])+(24 if s%8<4 else 12);e.ton('streich','geige',t+s*q/4,n if n>=55 else n+12,.62 if s%4==0 else .4,.1,.7);e.ton('streich','viola',t+s*q/4,n-12 if n-12>=48 else n,.6 if s%4==0 else .38,.1,.7)
            for s,v in((0,.6),(.5,.3),(.75,.35),(1,.55),(1.5,.35),(2,.6),(2.5,.3),(2.75,.38),(3,.6),(3.25,.36),(3.5,.45),(3.75,.5)):e.schlag(t+s*q,'snare',v,.45)
            for s,v in((0,.9),(2,.75),(3,.55)):e.schlag(t+s*q,'gross',v,.9);e.schlag(t+s*q,'tief',v*.8,.5)
        else:e.pauke(t,'D2',.9,2.4,True,(1,.5,.5,.9));e.wirbel(t+1.2,1.2,.2,.8)
        if b in(0,4,7):e.becken(t,1. if b!=4 else .8);e.schlag(t,'roehre',.8,.5)
        if b in(3,6):e.anlauf(t+4*q,.8)
    e.tutti(16.5,'D2',['D3','A3'],['D4','F#4','A4'],['D5'],1.,.5);e.becken(16.5,1.);R['sieg']=e.fertig(ZIEL,-16)
    # Niederlage: Streicher allein, endet in Dur und damit nicht hoffnungslos
    q=.70;e=Stueck(12.6,2.8);sw=(.4,1,.8,.5)
    e.melodie([(0,'A3',1.5),(1.5,'G3',.5),(2,'F3',2),(4,'D3',1),(5,'E3',1),(6,'F3',2),(8,'G3',1.5),(9.5,'F3',.5),(10,'E3',2),(12,'D3',2),(14,'F#3',4)],0,q,(('cellol',0,1.),('violal',0,.45)),.62)
    for b,w,L,l in((0,'D2',('D3','A3','F4'),4),(4,'A#1',('D3','A#3','F4'),4),(8,'G1',('D3','A#3','D4'),2),(10,'A1',('C#3','A3','E4'),2),(12,'D2',('D3','A3','D4'),6)):
        t=b*q;d=l*q*.98;e.ton('flaeche','bassl',t,w,.5,d,.9,.15,.5,(.6,1,.7));e.ton('flaeche','geigel',t,[note(x)+12 for x in L[1:]],.42,d,.8,.35,.6,sw if b<12 else (.3,.9,1,.5));e.pauke(t,w,.28,1.6)
    e.ton('thema','horn',12*q,'A3',.42,1.9*q,.5,.08,.3);e.ton('thema','horn',14*q,'D4',.46,3.8*q,.55,.08,.6,(.6,1,.5));R['niederlage']=e.fertig({**ZIEL,'thema':-19,'flaeche':-21,'trom':-31},-19)
    # Gürtel: Spannung bis 2,5 s, dann ist der neue Gürtel da
    e=Stueck(8.4,3.0);cr=(.25,.4,.65,1.);e.ton('flaeche','bassl',0,'A1',.6,2.45,1.,.2,.1,cr);e.ton('flaeche','cellol',0,['A2','E3'],.6,2.45,1.,.2,.1,cr);e.ton('flaeche','violal',0,['D4'],.55,1.2,.8,.2,.15);e.ton('flaeche','violal',1.25,['C#4','G4'],.65,1.22,.9,.1,.08,(.6,1));e.ton('flaeche','geiget',.2,['A4'],.5,2.27,.8,.4,.08,cr);e.ton('flaeche','geiget',1.25,['E5'],.55,1.22,.8,.3,.08,(.5,1));e.pauke(.1,'A1',.8,2.4,True,(.06,.15,.4,1.));e.wirbel(1.3,1.17,.1,.8);e.anlauf(2.5,1.)
    for t,v in((0,.4),(.62,.3),(1.25,.45),(1.87,.36)):e.schlag(t,'gross',v,.8)
    q=.5;t=2.5;e.tutti(t,'D2',['D3','A3'],['D4','F#4','A4'],['D5'],1.,.4);e.becken(t,1.);e.schlag(t,'roehre',1.,.7);e.schlag(t+4*q,'roehre',.7,.45)
    e.melodie([(0,'D5',1.5),(1.5,'A4',.5),(2,'F#4',1),(3,'A4',1),(4,'B4',1.5),(5.5,'C#5',.5),(6,'D5',1),(7,'E5',1),(8,'F#5',3.8)],t,q,(('trp',0,.85),('horn',0,.8),('pos',-12,.6),('geigel',0,.7)),.86)
    for b,a,l in((0,'D',4),(4,'G',2),(6,'A',2),(8,'D',3.8)):
        w,L=W[a];u=t+b*q;d=l*q*.98;e.ton('blech','tuba',u,w,.8,d,1.,.02,.3);e.ton('blech','pos',u,list(L[1:]),.66,d,.7,.02,.3);e.ton('flaeche','cellol',u,L[0],.75,d,1.,.03,.3);e.ton('flaeche','violal',u,[note(x)+12 for x in L[:2]],.65,d,.8,.04,.3);e.chor([(u+.02,note(x)+12,.78,d) for x in L]);e.pauke(u,w,.85,1.2)
        for s in range(int(l*4) if b<8 else 0):n=note(L[(0,1,2,1)[s%4]])+24;e.ton('streich','geige',u+s*q/4,n,.6 if s%4==0 else .4,.1,.7);e.ton('streich','viola',u+s*q/4,n-12,.6 if s%4==0 else .4,.1,.7)
    for j,n in enumerate((74,78,81,86,90)):e.b('glocke').spiel(S['glock'],t+.06*j,S['glock'].ton(.6,n-84),.8);e.b('glocke').spiel(S['glock'],t+8*q+.06*j,S['glock'].ton(.6,n-84),.8)
    e.becken(t+8*q,.9);e.pauke(t+8*q,'D2',.85,1.9,True,(1,.5,.6,.9));R['guertel']=e.fertig(ZIEL,-15.5)
    # Siegestanz: Zeiten wie in js/tanz.js, dort VOR .6 s, ein Schlag .5 s. Schlag 1 und 2 Fauststöße, 3 Arme kreuzen, 4 aufreißen, 5 und 6 Knie, 7 Seittritt, 8 in die Knie, Absprung 4,4 s, Landung 5,0 s, Faust nach oben 6,1 s
    B=lambda n:.6+(n-1)*.5;auf_,land,faust=4.4,5.0,B(12);e=Stueck(7.6,2.2)
    e.wirbel(.10,.48,.10,.62,.055);e.anlauf(B(1),.7)
    e.tutti(B(1),'D2',['D3','A3'],['D4','F#4','A4'],['A4'],.92,.17);e.tutti(B(2),'D2',['D3','A3'],['F#4','A4'],['D5'],.95,.17)
    e.tutti(B(3),'G1',['D3','G3'],['A#3','D4','G4'],['D5'],.74,.40);e.tutti(B(4),'A1',['A2','E3'],['C#4','E4','A4'],['A4','E5'],1.,.42);e.becken(B(4),.8,.8)
    for k,(w,L,h) in ((5,('B1',('B2','F#3','B3'),'F#5')),(6,('A1',('A2','E3','C#4'),'A5'))):e.pauke(B(k),w,.85,.6);e.ton('blech','posk',B(k),list(L[:2]),.85,.3,.9);e.ton('blech','horn',B(k),L[2],.8,.2,.8,.01,.15);e.ton('blech','trp',B(k),h,.8,.17,.6,.008,.15);e.ton('streich','cello',B(k),L[0],.8,.2,1.);e.ton('streich','geige',B(k),h,.8,.2,.8)
    e.ton('blech','tuba',B(7),'G1',.85,.62,1.,.01,.2);e.ton('blech','pos',B(7),['G2','D3'],.9,.62,.8,.008,.2,(1,.75,.9));e.ton('blech','horn',B(7),['B3','D4'],.9,.62,.8,.01,.2,(1,.75,.9));e.ton('blech','trp',B(7),['G4','D5'],.95,.62,.7,.008,.2,(1,.75,.95));e.pauke(B(7),'G2',.95,.8);e.becken(B(7),.85,.8)
    # Anlauf zum Sprung: ein Lauf nach oben, in der Luft Stille, dann der Einschlag
    for j,x in enumerate((57,59,61,62,64,66,67,69)):t=B(8)+j*(auf_-B(8)+.08)/8;e.ton('streich','geige',t,x+12,.5+.055*j,.06,.9);e.ton('streich','viola',t,x,.5+.055*j,.06,.8)
    e.pauke(B(8),'A1',.75,auf_-B(8)+.12,True,(.3,.6,1.));e.schlag(B(8),'gross',.8,.8);e.anlauf(land-.03,1.);e.ton('flaeche','geiget',auf_+.05,['A5','C#6' if note('C#6')<=88 else 'E5'],.55,.46,.5,.05,.06,(.4,.8,1.))
    e.tutti(land,'D2',['D3','A3'],['D4','A4'],['D5'],1.,.3);e.schlag(land,'gross',1.,1.);e.pauke(land,'D2',1.,1.0);e.becken(land,1.)
    # Wirbel und Steigerung bis zur Faust
    u=(.2,.4,.7,1.);e.wirbel(5.35,.72,.15,.95,.05);e.ton('flaeche','cellol',5.3,['A2','E3'],.75,.78,1.,.1,.06,u);e.ton('flaeche','violal',5.3,['G4','C#4'],.75,.78,.9,.1,.06,u);e.ton('blech','horn',5.45,['A3','C#4','E4'],.75,.62,.7,.08,.06,u);e.pauke(5.3,'A1',.8,.78,True,(.15,.5,1.))
    for t,v in((faust-.375,.6),(faust-.25,.72),(faust-.125,.85)):e.schlag(t,'tief',v,.8);e.schlag(t,'gross',v,.7)
    d=1.5;e.tutti(faust,'D2',['D3','A3'],['D4','F#4','A4'],['F#5'],1.,.5);e.becken(faust,1.);e.schlag(faust,'roehre',1.,.7);e.pauke(faust,'D2',.9,1.5,True,(1,.5,.5,.8))
    e.ton('blech','tuba',faust,'D2',.85,d,1.,.02,.4,(1,.8,.7));e.ton('blech','pos',faust,['A2','D3'],.8,d,.7,.02,.4,(1,.8,.7));e.ton('thema','trp',faust,['A4','D5'],.85,d,.7,.01,.4,(1,.85,.8));e.ton('thema','horn',faust,['F#4','A4'],.85,d,.8,.02,.4,(1,.85,.8));e.ton('flaeche','geigel',faust,['F#5','A5'],.8,d,.8,.03,.4);e.ton('flaeche','violal',faust,['D4','A4'],.75,d,.8,.03,.4);e.ton('flaeche','cellol',faust,['D3'],.8,d,.9,.03,.4)
    e.chor([(faust+.01,note(x),.8,d) for x in('D4','F#4','A4','D5')])
    for j,x in enumerate((74,78,81,86)):e.b('glocke').spiel(S['glock'],faust+.05*j,S['glock'].ton(.6,x-84),.8)
    # Trommeln auf jedem Schlag, dazwischen leise Achtel: Das trägt die Bewegungen
    for k in range(1,8):
        e.schlag(B(k),'gross',.95 if k%4==1 else .8,.9);e.schlag(B(k),'tief',.75,.6)
        if k<7:e.schlag(B(k)+.25,'tief',.5,.7);e.schlag(B(k)+.375,'snare',.4,.45)
    R['siegtanz']=e.fertig(ZIEL,-15.);return R
def schreib_kampf():
    A=kampf();r=angleich(sum(A));A=[r(x,True) for x in A];p=angleich(A[0],grenze=5,staerke=.7);A[0]=p(A[0],True);v=db(-14.5-lufs(sum(A)));A=[x*v for x in A];s=sum(A);m=weich(s,.93);f=(abs(m).max(1)+1e-9)/(abs(s).max(1)+1e-9);f=np.minimum(f,1)[:,None];A=[x*f for x in A]
    for n,x,b in zip(('puls','druck','finale'),A,('88k','104k','104k')):mp3('kampf_'+n,mitrand(x),b)
    print('Kampf',round(len(s)/SR,4),'s; Lautheit einzeln',[round(lufs(x),1) for x in A],'zusammen',round(lufs(sum(A)),1),'Spitze',round(20*np.log10(abs(sum(A)).max()),1));return A
if __name__=='__main__':
    w=sys.argv[1] if len(sys.argv)>1 else ''
    if w!='stuecke':schreib_kampf()
    if w!='kampf':
        R=stuecke();kurz=('bereit','los','wucht','runde_gut','runde_schlecht');print(sammelstereo('akzente',{k:R[k] for k in kurz},'104k'))
        for n,x in R.items():
            if n not in kurz:mp3(n,x,'104k')
