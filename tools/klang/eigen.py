"""Vom Besitzer des Spiels ausgesuchte Klänge: python3 eigen.py <ordner mit k2.mp3, k4.mp3 …>. Quellen siehe ton/QUELLEN.md (Pixabay Content License).
Schneidet Stille weg, kürzt auf Spiellänge, blendet aus und legt alles in eine Datei. Die Klangfarbe bleibt, wie sie ist. Die Rohdateien gehören nicht ins Repository."""
import subprocess,numpy as np,os,sys,json
RAW=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ton/');SR=44100
def lade(n,ch=1):x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',os.path.join(RAW,n+'.mp3'),'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype(float);return x if ch==1 else x.reshape(-1,ch)
def schnitt(n,dauer,aus,ab=.03):
    """ab: Anfang bei diesem Anteil der Spitze (höher = sitzt genauer auf dem Treffer), dauer höchstens, aus: Ausblenden in Sekunden"""
    x=lade(n);a=max(0,int(np.argmax(abs(x)>abs(x).max()*ab))-int(.004*SR));x=x[a:a+int(dauer*SR)]
    e=np.sqrt(np.convolve(x**2,np.ones(441)/441,'same'));x=x[:len(x)-int(np.argmax(e[::-1]>e.max()*.012))]
    k=min(len(x)//2,int(aus*SR));x=x.copy();x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2;x[:40]*=np.linspace(0,1,40);return x*.95/abs(x).max()
m=np.zeros(1400);m[:60]=.6 # kurzer Knack als Messpunkt für den Vorlauf, wird nie abgespielt
S={'marke':m,'leicht':schnitt('k2',.8,.12,.25),'block':schnitt('k4',.7,.1,.3),'sturz':schnitt('k12',1.7,.3,.3),'schmerz':schnitt('k15',.62,.16),'sieg':schnitt('k17',2.1,.6),'gong':schnitt('k25',5.,2.),'signal':schnitt('k26',3.,1.6)}
gap=int(.07*SR);pos={};buf=[np.zeros(gap)];o=gap
for k,x in S.items():pos[k]=[round(o/SR,4),round(len(x)/SR,4)];buf+=[x,np.zeros(gap)];o+=len(x)+gap
def schreib(n,x,br):
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(1 if x.ndim==1 else 2),'-i','-','-map_metadata','-1','-b:a',br,OUT+n],stdin=subprocess.PIPE);p.communicate(np.clip(x,-1,1).astype('f4').tobytes());print(n,round(len(x)/SR,2),'s',os.path.getsize(OUT+n)>>10,'KB')
schreib('klang_eigen.mp3',np.concatenate(buf),'128k');json.dump(pos,open(OUT+'klang_eigen.json','w'));print(pos)
# Menümusik: ganzes Stück ohne Stille am Rand, damit es als Schleife ohne lange Pause läuft
x=lade('k35',2);e=abs(x).max(1);w=np.where(e>e.max()*.01)[0];x=x[max(0,w[0]-200):w[-1]+1].copy();k=int(.25*SR);x[-k:]*=np.linspace(1,0,k)[:,None];x[:200]*=np.linspace(0,1,200)[:,None];schreib('menue_neu.mp3',x*.89/abs(x).max(),'96k')
