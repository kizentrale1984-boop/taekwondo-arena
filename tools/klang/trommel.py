# Trommel aus der Datei des Besitzers: python3 tools/klang/trommel.py <mp3>
# trommel.mp3 = vor jedem Kampf. vorspann_neu.mp3 = Anfang des bisherigen Vorspanns (Rauschen, Anlauf), dann schlägt die Trommel genau dann zu, wenn Logo und CHAGI landen
import sys,subprocess,os,numpy as np
SR=44100;T=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ton/')
lies=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'f4').reshape(-1,2).copy()
def schreib(n,x,k):subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-map_metadata','-1','-b:a',k,T+n],input=x.astype('f4').tobytes(),check=True)
def blende(x,s):n=int(s*SR);x[-n:]*=np.linspace(1,0,n)[:,None]**1.5;return x
t=lies(sys.argv[1]);p=np.abs(t).max(1);i=int(np.argmax(p>.05));t=t[max(0,i-88):];h=np.convolve(np.abs(t).max(1),np.ones(441)/441,'same');z=int(1.5*SR)+int(np.argmax(np.diff(h[int(1.5*SR):int(2.3*SR)][::44])))*44
print('zweiter Schlag bei',round(z/SR,3))
t=blende(np.tanh(t*1.1),.5);t*=.86/np.abs(t).max();schreib('trommel.mp3',t,'128k')
v=lies(T+'vorspann.mp3');s=int(3.36*SR)-z;a=v[:s+int(.35*SR)]*.75;a=blende(a,.5);x=np.zeros((s+len(t),2),'f4');x[:len(a)]+=a;x[s:]+=t;x*=min(1,.88/np.abs(x).max());print('Trommel ab',round(s/SR,3),'Länge',len(x)/SR);schreib('vorspann_neu.mp3',x,'128k')
