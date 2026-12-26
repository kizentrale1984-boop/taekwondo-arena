"""Neue Stimmen der Frauen: python3 frauen.py <Ordner frau/>. Echte Kampfrufe und Schmerzlaute (CC0, siehe ton/QUELLEN.md), braucht praat-parselmouth.
Die alten Rufe waren kurze, leise „Uh“-Laute um 300 Hz. Hier: offenes „Ha!“ und „Kiya!“ mit scharfem Anfang. Drei Sprecherinnen: das Original, eine tiefere und eine hellere Stimme (Tonhöhe und Mundraum zusammen verändert, sonst klingt es nach Micky Maus)."""
import sys,os,numpy as np,parselmouth
from parselmouth.praat import call
from werk import *
ROH=sys.argv[1];L=lambda n:lade(os.path.join(ROH,n),1)
def stimme(x,halb=0.,mund=1.,dauer=1.):
    """halb: Halbtöne höher oder tiefer, mund: Größe des Mundraums (unter 1 = größer und dunkler), dauer: Dehnung"""
    if not halb and mund==1 and dauer==1:return x
    p=np.concatenate([np.zeros(2400),x,np.zeros(2400)]);s=parselmouth.Sound(p,SR);f=s.to_pitch_ac(pitch_floor=150,pitch_ceiling=1100).selected_array['frequency'];f=f[f>0];m=np.median(f)
    y=call(s,'Change gender',150,1100,mund,m*2**(halb/12),1,dauer).values[0];return y[int(2400*dauer):len(y)-int(2000*dauer)]
def env(x,ms=6):k=int(ms*SR/1000);return np.sqrt(np.convolve(x**2,np.ones(k)/k,'same')+1e-12)
def ruf(x,dauer,ende=.03,biss=1.):
    x=fl(x,'high',170,3);e=env(x);x=x[max(0,int(np.argmax(e>e.max()*.25))-int(.004*SR)):][:int(dauer*SR)];e=env(x,55);x=x*(e.max()/(e+.25*e.max()))**.5
    # die Vorlage endet bei 5 kHz: fehlende Höhen aus den eigenen Obertönen ergänzen, dazu Biss für kleine Lautsprecher
    h=fl(x,'band',[2100,4900],3);h/=abs(h).max()+1e-9;o=fl(np.tanh(h*4)*env(x,8)/env(x,8).max(),'high',5200,4);x=x/abs(x).max()+biss*(.38*fl(x/abs(x).max(),'band',[1900,4300])+.11*o)
    x=x/np.quantile(abs(x),.999);x=np.tanh(x*1.4)/np.tanh(1.4);k=int(.004*SR);x[:k]*=np.linspace(0,1,k);k=min(len(x)//2,int(ende*SR));x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2;return x*.93/abs(x).max()
V=[L(f'volonda_effort{i}.mp3') for i in range(6)];A=L('aura_hurt.ogg');a=lambda t,d:A[int(t*SR):int((t+d)*SR)]
KA=[(V[3],.40),(V[5],.62),(V[2],.33),(V[0],.33),(V[4],.46)];S={}
# Stimme 0, 1, 2: je fünf Rufe, der erste ist jeweils ein anderer
for v,(h,m,R) in enumerate(((0,1.,(0,1,2,3,4)),(-2.6,.93,(1,0,4,3,2)),(1.9,1.065,(2,0,3,1,4)))):
    for i,k in enumerate(R):x,d=KA[k];S[f'kf{v}_{i}']=ruf(stimme(x,h,m),d,biss=1.+.25*(v==1))
for v,(h,m) in enumerate(((0,1.),(-2.2,.94),(1.8,1.06))):
    for i,(t,d) in enumerate(((3.70,.36),(2.09,.44),(5.57,.42),(11.67,.5))):S[f'sf{v}_{i}']=ruf(stimme(a(t,d+.1),h,m),d,.09,.6)
S['jf0_0']=ruf(stimme(V[5],.6,1.,1.75),1.15,.28);S['jf0_1']=ruf(stimme(V[3],1.2,1.,1.9),.75,.2);S['jf0_2']=ruf(stimme(V[4],2.,1.02,1.8),.95,.28)
if __name__=='__main__':print(sammel('klang_frau',S))
