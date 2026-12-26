"""Tritt auf die Weste, nur aus echten Aufnahmen (CC0): python3 weste.py <Ordner der Sammlung zuujis-cc0/opengameart-sound-effect-12>. Quellen siehe ton/QUELLEN.md.
Anders als in neu.py kommen keine berechneten Töne dazu: Der Klang ist kürzer, weniger hell und hat keinen berechneten Nachklang."""
import subprocess,numpy as np,os,sys,json,glob
from scipy.signal import butter,sosfilt,fftconvolve
RAW=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ton/');SR=44100;rg=np.random.default_rng(5)
def lade(m):f=glob.glob(os.path.join(RAW,'**',m),recursive=True)[0];return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype(float)
fl=lambda x,t,f,o=2:sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x)
nz=lambda x,p=1.:x*p/abs(x).max()
def pitch(x,r):n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def an(x):e=np.convolve(x**2,np.ones(60)/60,'same');k=int(np.argmax(e>e.max()*.25));return nz(x[max(0,k-50):]) # Anfang sitzt auf dem Schlag
def ab(x,halt,ms):t=np.arange(len(x))/SR*1000;return x*np.exp(-np.maximum(0,t-halt)/ms)
def mix(*L):
    y=np.zeros(max(len(x) for x,_ in L))
    for x,g in L:y[:len(x)]+=x*g
    return y
def raum(x,g):n=int(.2*SR);h=fl(rg.normal(size=n)*np.exp(-np.arange(n)/SR/.05),'band',[250,3800]);h/=np.sqrt((h**2).sum());w=fftconvolve(x,h);o=int(.009*SR);y=np.zeros(len(w)+o);y[:len(x)]=x;y[o:]+=w*g;return y
# Handtuch auf Körper = Klatschen und Fülle, tiefer Schlag = Druck
P=[(16,23,.90),(19,13,.84),(3,12,.88),(20,15,.82),(32,16,.90),(1,18,.86)];S={}
for i,(k,h,r) in enumerate(P):
    a=ab(fl(pitch(an(lade(f'wet_towel_on_body-{k:02d}.flac')),r),'low',6500),35,55);b=an(lade(f'hit{h:02d}.mp3.flac'))
    x=mix((nz(a),1.),(nz(ab(fl(b,'low',260),60,60)),.36),(nz(ab(fl(b,'band',[260,2400]),25,40)),.50));x=raum(fl(x,'high',50),.16);g=np.sqrt((fl(x,'band',[300,6000])[:int(.12*SR)]**2).mean());x=x/abs(x).max()*max(1.,min(1.9,.27*abs(x).max()/g))
    x=nz(np.tanh(x*2.4),.96);e=np.convolve(abs(x),np.ones(400)/400,'same');x=x[:len(e)-int(np.argmax(e[::-1]>.005))];n=len(x)//3;x[-n:]*=np.linspace(1,0,n)**2;x[:10]*=np.linspace(0,1,10);S[f'weste{i}']=x
m=np.zeros(1400);m[:60]=.6;S={'marke':m,**S} # kurzer Knack als Messpunkt für den Vorlauf, wird nie abgespielt
gap=int(.07*SR);pos={};buf=[np.zeros(gap)];o=gap
for k,x in S.items():pos[k]=[round(o/SR,4),round(len(x)/SR,4)];buf+=[x,np.zeros(gap)];o+=len(x)+gap
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-map_metadata','-1','-b:a','128k',OUT+'klang_echt.mp3'],stdin=subprocess.PIPE);p.communicate(np.clip(np.concatenate(buf),-1,1).astype('f4').tobytes())
json.dump(pos,open(OUT+'klang_echt.json','w'));print(pos,os.path.getsize(OUT+'klang_echt.mp3')>>10,'KB')
