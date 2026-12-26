"""Geräusche aus der Nähe, nur echte Aufnahmen (CC0 und freie Lizenzen, siehe ton/QUELLEN.md): python3 nah.py <Ordner schlag/> <Ordner klatsch/>
kopf: Kopftreffer. Die alten enthielten einen berechneten Ton zwischen 400 und 740 Hz, der stehen blieb und metallisch klang. Hier: Handtuch auf Körper (Klatschen), echte Schläge (Fülle, Druck), kein berechneter Ton.
knall: der Anzug schnalzt bei gestrecktem Bein, stoff: Rascheln beim Ansatz, atem: hörbares Atmen, klatsch: eine Gruppe klatscht einmal gemeinsam (für Anfeuern im Takt)."""
import sys,os,numpy as np
from werk import *
ROH,KL=sys.argv[1:3];g=np.random.default_rng(8);L=lambda n:lade(os.path.join(ROH,n),1);nz=lambda x,p=1.:x*p/abs(x).max();S={}
def an(x,v=.25):e=np.convolve(x**2,np.ones(66)/66,'same');k=int(np.argmax(e>e.max()*v));return nz(x[max(0,k-55):])
def ab(x,halt,ms):t=np.arange(len(x))/SR*1000;return x*np.exp(-np.maximum(0,t-halt)/ms)
def mix(*M):
    y=np.zeros(max(len(x) for x,_ in M))
    for x,v in M:y[:len(x)]+=x*v
    return y
def schluss(x,leise=.004):e=np.convolve(abs(x),np.ones(440)/440,'same');x=x[:len(e)-int(np.argmax(e[::-1]>leise*e.max()))].copy();n=len(x)//3;x[-n:]*=np.linspace(1,0,n)**2;x[:12]*=np.linspace(0,1,12);return x
def glatt(x):
    """nimmt stehende Töne heraus: sucht im Ausklang schmale Spitzen und senkt sie ab"""
    for _ in range(5):
        y=np.pad(x[int(.045*SR):],(0,4096));n=4096;F=np.mean([abs(np.fft.rfft(y[k:k+n]*np.hanning(n)))**2 for k in range(0,max(1,len(x)-int(.045*SR)-1024),480)],0);q=np.fft.rfftfreq(n,1/SR);b=(0,0)
        for i in np.where((q>190)&(q<6000))[0]:
            w=max(6,int(i*.12));u=np.r_[F[max(0,i-w):i-3],F[i+4:i+w]];r=10*np.log10(F[max(0,i-1):i+2].mean()/(np.median(u)+1e-15))
            if r>b[1]:b=(q[i],r)
        if b[1]<7:break
        x=glocke(x,b[0],-min(9,b[1]-3),7)
    return x
P=[(21,16,34,.95),(31,14,21,.88),(13,18,36,1.0),(37,12,22,1.02),(14,16,27,.92),(29,37,34,1.06)]
for i,(k,m,t,r) in enumerate(P):
    a=ab(fl(tempo(an(L(f'wet_towel_on_body-{k:02d}.flac')),r),'high',330),26,46);b=ab(fl(tempo(an(L(f'hit{m:02d}.mp3.flac')),1.05),'band',[170,3000]),24,44);c=ab(fl(tempo(an(L(f'hit{t:02d}.mp3.flac')),.92),'low',170),46,52)
    kraft=lambda y:y/np.sqrt((y[:int(.07*SR)]**2).mean()) # gleiche Anteile, egal wie laut die Vorlage ist: Klatschen vorn, Fülle dahinter, wenig Druck
    x=mix((kraft(a),1.),(kraft(b),.62),(kraft(c),.50));x=x+.30*fl(x,'band',[1400,4200]);x=glatt(fl(x,'high',45));S[f'kopf{i}']=schluss(gleichlaut(nz(np.tanh(nz(x)*1.6)),-8.))
for i,(k,r) in enumerate(((18,1.32),(31,1.42),(15,1.25),(23,1.36),(8,1.3),(17,1.38))):
    x=ab(fl(tempo(an(L(f'wet_towel_on_body-{k:02d}.flac'),.3),r),'high',1100,3),7,17);S[f'knall{i}']=schluss(gleichlaut(nz(glatt(x)),-15.,.9),.01)
r=fl(L('rustling.ogg'),'high',750,4);e=np.convolve(r**2,np.ones(4800)/4800,'same');K=[]
while len(K)<6: # die sechs lautesten, voneinander entfernten Stellen
    p=int(np.argmax(e));K.append(p);e[max(0,p-int(.9*SR)):p+int(.9*SR)]=0
for i,p in enumerate(sorted(K)):x=r[max(0,p-int(.09*SR)):p+int(.2*SR)];x=fl(x,'low',7000);S[f'stoff{i}']=gleichlaut(blende(x,.05,.11),-14.,.8)
for s,f in(('m','breath-male.wav'),('f','breath-female.wav')):
    x=fl(L(f),'high',220,3);h=int(.02*SR);e=np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1));e=np.convolve(e,np.ones(6)/6,'same');M=[]
    while len(M)<4:p=int(np.argmax(e));M.append(p);e[max(0,p-45):p+45]=0
    for i,p in enumerate(sorted(M)):y=x[max(0,p*h-int(.16*SR)):p*h+int(.3*SR)];S[f'atem{s}{i}']=nz(blende(y,.10,.2),.8)
# 26 Leute klatschen fast gleichzeitig: jeder etwas früher oder später, heller oder dumpfer, näher oder weiter weg
kn=sum([[an(lade(os.path.join(KL,f),1),.3)[:int(.22*SR)]] for f in ('vcsl_SoloClap_vl2.wav','vcsl_SoloClap_vl3.wav','vcsl_SoloClap_vl4.wav','hand_02.wav','vcsl_Clap_rr1.wav','vcsl_Clap_rr2.wav','vcsl_Clap_rr3.wav','vcsl_Clap_rr4.wav','vcsl_Clap_rr5.wav')],[])
sk=lade(os.path.join(KL,'owl_solo.wav'),1);e=np.convolve(sk**2,np.ones(480)/480,'same')
while e.max()>.02*(e.max()+1e-9) and len(kn)<13:p=int(np.argmax(e));kn.append(an(sk[max(0,p-900):p+int(.18*SR)],.3));e[max(0,p-9000):p+9000]=0
for i in range(6):
    y=np.zeros(int(.34*SR))
    for _ in range(26):
        x=tempo(kn[g.integers(len(kn))],float(np.round(g.uniform(.82,1.2),2)));x=fl(x,'low',float(g.uniform(2500,9000)),1);t=abs(g.normal(0,.013))+.004;leg(y,nz(x),t,g.uniform(.25,1.)**1.5)
    S[f'klatsch{i}']=nz(np.tanh(nz(blende(ab(fl(y,'high',250),70,60),.001,.1))*1.3),.93)
if __name__=='__main__':print(sammel('klang_nah',S))
