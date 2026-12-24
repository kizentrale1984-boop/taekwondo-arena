"""Bretter im Bruchtest: python3 holz.py <ordner „public/sounds“ aus dem Paket game-sound-effects>. Quellen siehe ton/QUELLEN.md (CC0)."""
import subprocess,numpy as np,os,sys,json,glob
from scipy.signal import butter,sosfilt
RAW=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ton/');SR=44100;rg=np.random.default_rng(3)
def lade(n):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','quiet','-i',glob.glob(f'{RAW}/*/{n}.mp3')[0],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype(float);e=np.convolve(x**2,np.ones(60)/60,'same');x=x[max(0,int(np.argmax(e>e.max()*.2))-40):];return x/abs(x).max()
fl=lambda x,t,f:sosfilt(butter(2,np.array(f)/(SR/2),t,output='sos'),x)
def pitch(x,r):n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def mix(*L):
    y=np.zeros(max(len(x)+int(o*SR/1000) for x,g,o in L)+8)
    for x,g,o in L:k=int(o*SR/1000);y[k:k+len(x)]+=x*g
    return y
def fin(x,p,mx):x=fl(x,'high',70)[:int(mx*SR)];x=np.tanh(x/abs(x).max()*2.1);x*=p/abs(x).max();n=int(.06*SR);x[-n:]*=np.linspace(1,0,n)**2;x[:8]*=np.linspace(0,1,8);return x
m=np.zeros(1400);m[:60]=.6;S={'marke':m}
# Bruch: harter Schlag, Knacken der Fasern, dann fallen Splitter
for i in range(5):r=[1,.92,1.08,.96,1.04][i];S[f'holz{i}']=fin(mix((pitch(lade(f'impactPlank_medium_00{i}'),.9*r),1,0),(pitch(lade(f'twig_snap-{i%2+1}'),.62*r),.95,1),(pitch(lade(f'wood_chop-{i+1}'),1.1*r),.55,2),(pitch(lade(f'impactWood_heavy_00{i}'),.8*r),.7,0),(pitch(lade(f'twig_snap-{(i+1)%2+1}'),1.0*r),.4,26+9*i),(pitch(lade(f'impactWood_light_00{i}'),1.2*r),.18,240+30*i),(pitch(lade(f'impactWood_light_00{(i+2)%5}'),1.35),.12,330+25*i)),.95,.62)
# hält stand: dumpfes Klopfen
for i in range(3):S[f'klopf{i}']=fin(mix((pitch(lade(f'impactWood_medium_00{i}'),.72),1,0),(pitch(lade(f'impactWood_heavy_00{i}'),.6),.7,1)),.7,.3)
gap=int(.07*SR);pos={};buf=[np.zeros(gap)];o=gap
for k,x in S.items():pos[k]=[round(o/SR,4),round(len(x)/SR,4)];buf+=[x,np.zeros(gap)];o+=len(x)+gap
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','112k',OUT+'klang_bruch.mp3'],stdin=subprocess.PIPE);p.communicate(np.concatenate(buf).astype('f4').tobytes());json.dump(pos,open(OUT+'klang_bruch.json','w'));print(round(o/SR,1),'s',os.path.getsize(OUT+'klang_bruch.mp3')>>10,'KB')
