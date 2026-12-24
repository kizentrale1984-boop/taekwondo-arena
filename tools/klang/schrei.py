"""Kampfschreie der Männer neu: python3 schrei.py <ordner mit „Male Grunt/Yelling sounds“>. Quelle siehe ton/QUELLEN.md (CC0).
Die alten Schreie waren meist kurze „Uh“-Laute von 0,1 bis 0,2 s und stark zusammengedrückt. Hier: offenes „Ha“/„Ya“, scharfer Anfang, natürliche Lautstärke.
„kurz“ endet hart wie ein Kihap (Hap!), „lang“ klingt aus (Yaaa!)."""
import subprocess,numpy as np,os,sys,json
from scipy.signal import butter,sosfilt,fftconvolve
RAW=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ton/');SR=44100;rg=np.random.default_rng(5)
def lade(n):return np.frombuffer(subprocess.run(['ffmpeg','-v','quiet','-i',os.path.join(RAW,n+'.wav'),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype(float)
fl=lambda x,t,f,o=2:sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x)
env=lambda x,ms=6:np.sqrt(np.convolve(x**2,np.ones(int(ms*SR/1000))/int(ms*SR/1000),'same'))
def pitch(x,r):n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def schrei(n,ab,dauer,r=1.,ende=.035):
    """n Aufnahme, ab Sekunde in der Datei, dauer Sekunden, r Tonlage, ende Ausklang"""
    x=fl(lade(n),'high',120,4);x=x[int(ab*SR):int((ab+dauer*r+.06)*SR)];e=env(x)
    s=max(0,int(np.argmax(e>e.max()*.22))-int(.004*SR));x=pitch(x[s:],r)[:int(dauer*SR)]
    # langsame Lautstärkeschwankungen halb ausgleichen, Druck am Anfang behalten
    e=env(x,60);x=x*(e.max()/(e+.25*e.max()))**.5
    x=x+.55*fl(x,'band',[1800,4200])+.25*fl(x,'band',[700,1400]) # Biss und offener Mund, damit es am Handy durchkommt
    x=x/np.quantile(abs(x),.999);x=np.tanh(x*1.5)/np.tanh(1.5)
    k=int(.005*SR);x[:k]*=np.linspace(0,1,k);k=int(ende*SR);x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2
    return x*.93/abs(x).max()
# Stimme 0 (deine Figur), 1 und 2 sind drei verschiedene Sprecher
KURZ={'km0_':[('yell12',.24,.40),('yell4',.48,.36,1.05),('yell1',1.49,.33,1.04),('yell13',.42,.27,1.03),('yell4',.84,.30,.97),('yell12',.27,.31,1.08)],
 'km1_':[('3yell4',.23,.32),('3yell2',.27,.38),('3yell11',.58,.34),('3yell3',.26,.24,.96),('3yell12',.13,.34)],
 'km2_':[('1yell13',.09,.22,.90),('1yell4',.13,.38,.84),('1yell3',.77,.27,.96),('1yell7',.53,.24,.96),('2yell2',.42,.26,.97)]}
LANG={'km0_':[('yell4',.48,.82,1.03),('yell1',1.49,.74),('yell12',.24,.45,.94),('yell1',1.84,.60,.97)],
 'km1_':[('3yell14',.25,.80,.88),('3yell11',.54,.72),('3yell2',.27,.55),('3yell12',.13,.58)],
 'km2_':[('1yell4',.13,.60,.84),('1yell5',.37,.62,.82),('1yell3',.77,.62,.96)]}
def bau(name,plan,ende):
    m=np.zeros(1400);m[:60]=.6;S={'marke':m} # kurzer Knack als Messpunkt für den Vorlauf, wird nie abgespielt
    for g,L in plan.items():
        for i,(n,a,d,*r) in enumerate(L):S[f'{g}{i}']=schrei(n,a,d,r[0] if r else 1.,ende)
    gap=int(.07*SR);pos={};buf=[np.zeros(gap)];o=gap
    for k,x in S.items():pos[k]=[round(o/SR,4),round(len(x)/SR,4)];buf+=[x,np.zeros(gap)];o+=len(x)+gap
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','128k',OUT+f'klang_{name}.mp3'],stdin=subprocess.PIPE);p.communicate(np.concatenate(buf).astype('f4').tobytes());json.dump(pos,open(OUT+f'klang_{name}.json','w'));print(name,round(o/SR,1),'s',os.path.getsize(OUT+f'klang_{name}.mp3')>>10,'KB');return S
if __name__=='__main__':bau('kurz',KURZ,.03);bau('lang',LANG,.16)
