"""Gemeinsames Werkzeug der neueren Klangprogramme (publikum.py, frauen.py, kopf.py, musik.py): laden, filtern, stimmen, Hallenklang, Schleifen, MP3 und Sammeldateien schreiben."""
import subprocess,numpy as np,os,json
from scipy.signal import butter,sosfilt,sosfiltfilt,fftconvolve,resample_poly
from fractions import Fraction
SR=48000;OUT=os.environ.get('TON_ZIEL') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ton/')
db=lambda g:10**(g/20)
def lade(f,ch=2):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    if not b:raise SystemExit(f'nicht lesbar: {f}')
    x=np.frombuffer(b,'f4').astype(float);return x if ch==1 else x.reshape(-1,ch)
def fl(x,t,f,o=2,hin=False):
    s=butter(o,np.array(f)/(SR/2),t,output='sos');return (sosfiltfilt if hin else sosfilt)(s,x,axis=0)
def glocke(x,f,g,q=1.):
    """Klangregler: g dB bei f Hertz, Breite q"""
    from scipy.signal import lfilter
    A=10**(g/40);w=2*np.pi*f/SR;a=np.sin(w)/(2*q);b=np.array([1+a*A,-2*np.cos(w),1-a*A]);c=np.array([1+a/A,-2*np.cos(w),1-a/A]);return lfilter(b/c[0],c/c[0],x,axis=0)
def tempo(x,r):
    """schneller und höher (r>1) oder langsamer und tiefer, sauber umgerechnet"""
    q=Fraction(1/r).limit_denominator(200);return resample_poly(x,q.numerator,q.denominator,axis=0)
rms=lambda x:float(np.sqrt((x**2).mean()))
def blende(x,ein=.01,aus=.05):
    x=x.copy();a,b=int(ein*SR),int(aus*SR);s=(lambda v:v[:,None]) if x.ndim>1 else (lambda v:v)
    if a:x[:a]*=s(np.sin(np.linspace(0,np.pi/2,a))**2)
    if b:x[-b:]*=s(np.cos(np.linspace(0,np.pi/2,b))**2)
    return x
def stereo(x,pan=0.):
    x=x if x.ndim>1 else np.stack([x,x],1);w=(pan+1)*np.pi/4;return x*np.array([np.cos(w),np.sin(w)])*2**.5
def leg(y,x,t,g=1.):
    """x ab Sekunde t mit Lautstärke g in y mischen"""
    i=int(round(t*SR));a=max(0,-i);n=min(len(x)-a,len(y)-max(0,i))
    if n>0:y[max(0,i):max(0,i)+n]+=x[a:a+n]*g
def halle(dauer=1.9,rt=((250,1.9),(1000,1.6),(4000,1.15),(16000,.6)),vor=.018,saat=3):
    """dichter, natürlicher Nachhall: Rauschen in Tonlagen zerlegt, hohe Töne verklingen schneller, links und rechts verschieden"""
    r=np.random.default_rng(saat);n=int(dauer*SR);t=np.arange(n)/SR;y=np.zeros((n,2));u=30
    for o,z in rt:
        b=fl(r.normal(size=(n,2)),'band',[u,min(o,SR*.49)],2);y+=b*np.exp(-6.91*t/z)[:,None]*(1000/(o-u))**.5*(o/1000)**.32;u=o
    a=int(.03*SR);y[:a]*=np.linspace(0,1,a)[:,None]**1.5;y/=np.sqrt((y**2).sum()/2);return np.concatenate([np.zeros((int(vor*SR),2)),y])
def raum(x,ir,nass=.5,trocken=1.):
    x=x if x.ndim>1 else np.stack([x,x],1);w=np.stack([fftconvolve(x[:,c],ir[:,c]) for c in(0,1)],1);y=w*nass;y[:len(x)]+=x*trocken;return y
def schleife(x,dauer,naht=1.5):
    """macht aus x (mindestens dauer+naht lang) eine nahtlose Schleife"""
    n,k=int(round(dauer*SR)),int(naht*SR);y=x[:n].copy();w=np.linspace(0,np.pi/2,k)[:,None];y[:k]=x[:k]*np.sin(w)+x[n:n+k]*np.cos(w);return y
RAND=.1 # so viel läuft vor und hinter jeder Schleife weiter, damit die Naht mitten im Klang liegt und nicht am Dateirand
def mitrand(x):k=int(RAND*SR);return np.concatenate([x[-k:],x,x[:k]])
def lufs(x):
    p=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128','-f','null','-'],input=stereo(x).astype('f4').tobytes() if x.ndim<2 else x.astype('f4').tobytes(),capture_output=True).stderr.decode();import re;return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',p)[-1])
def auf(x,ziel,spitze=.97):
    """auf Lautheit ziel bringen; einzelne Spitzen werden weich begrenzt"""
    x=x*db(ziel-lufs(x));return weich(x,spitze)
def weich(x,spitze=.97):
    m=abs(x).max(1) if x.ndim>1 else abs(x)
    if m.max()<=spitze:return x
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    k=int(.006*SR);g=np.minimum(1,spitze/np.maximum(maximum_filter1d(m,2*k+1),1e-9));g=uniform_filter1d(g,2*k+1);g=np.minimum(g,spitze/np.maximum(m,1e-9));return x*(g[:,None] if x.ndim>1 else g)
def kurzlaut(x):
    """Lautheit der lautesten 30 Tausendstelsekunden: so laut wirkt ein kurzer Schlag"""
    return max(10*np.log10((x[k:k+1440]**2).mean()+1e-12) for k in range(0,max(1,len(x)-1440),240))
def gleichlaut(x,ziel,spitze=.96):
    """bringt kurze Schläge auf dieselbe Lautheit. Die Spitze allein sagt darüber wenig: gleich hohe Spitzen klangen vorher bis zu 8 dB verschieden laut. Was über die Grenze ragt, wird erst zurückgenommen, dann weich gerundet"""
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    g=db(ziel-kurzlaut(x))
    for _ in range(25):
        y=x*g;m=maximum_filter1d(abs(y),97);y=y*uniform_filter1d(np.minimum(1,(1.6*spitze/np.maximum(m,1e-9))**.7),97);y=spitze*np.tanh(y/spitze);d=ziel-kurzlaut(y)
        if abs(d)<.05:break
        g*=db(min(3,d*1.3))
    return y
def mp3(name,x,rate='96k',sr=None):
    """schreibt ton/<name>.mp3. Vorn ein stiller Rand wie bei allen Dateien des Kodierers, den rechnet js/audio.js heraus"""
    ch=1 if x.ndim==1 else 2;a=['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-map_metadata','-1']+(['-ar',str(sr)] if sr else [])+(['-joint_stereo','1'] if ch==2 else [])+['-b:a',rate,os.path.join(OUT,name+'.mp3')]
    subprocess.run(a,input=np.clip(x,-1,1).astype('f4').tobytes(),check=True);print(f'{name}.mp3 {len(x)/SR:.2f} s {os.path.getsize(os.path.join(OUT,name+".mp3"))>>10} KB',flush=True)
def sammel(name,S,rate='128k',sr=44100):
    """viele kurze Klänge in eine Datei, dazu eine Tabelle mit den Stellen. Der Knack am Anfang ist der Messpunkt für den Vorlauf und wird nie abgespielt"""
    m=np.zeros(int(.032*SR));m[:66]=.6;S={'marke':m,**S};L=int(.07*SR);pos={};B=[np.zeros(L)];o=L
    for k,x in S.items():
        assert x.ndim==1,k;pos[k]=[round(o/SR,4),round(len(x)/SR,4)];B+=[x,np.zeros(L)];o+=len(x)+L
    mp3(name,np.concatenate(B),rate,sr);json.dump(pos,open(os.path.join(OUT,name+'.json'),'w'));return pos
def sammelstereo(name,S,rate='96k',sr=None,luecke=.12):
    """wie sammel, aber in Stereo und ohne Messpunkt: für Stücke, bei denen es auf ein paar Millisekunden nicht ankommt"""
    L=int(luecke*SR);o=L;pos={};B=[np.zeros((L,2))]
    for k,x in S.items():pos[k]=[round(o/SR,4),round(len(x)/SR,4)];B+=[x,np.zeros((L,2))];o+=len(x)+L
    mp3(name,np.concatenate(B),rate,sr);json.dump(pos,open(os.path.join(OUT,name+'.json'),'w'));return pos
OKT=np.array([31.5,63,125,250,500,1000,2000,4000,8000,16000]);LTAS=np.array([-9,0,0,-3,-5,-8,-11,-14.5,-19.5,-31.]) # übliches Klangbild veröffentlichter Musik, je Oktave, gemittelt (nach Pestana u. a. 2013)
def oktaven(x):
    m=x.mean(1) if x.ndim>1 else x;n=1<<int(np.ceil(np.log2(len(m))));F=abs(np.fft.rfft(m,n))**2;q=np.fft.rfftfreq(n,1/SR);return np.array([10*np.log10(F[(q>=f/2**.5)&(q<f*2**.5)].sum()+1e-12) for f in OKT])
def angleich(x,ziel=LTAS,grenze=6.,staerke=1.,unten=45):
    """Klangregler, der das Klangbild Oktave für Oktave an ziel annähert, höchstens um grenze dB. Gibt den Regler als Funktion zurück, damit mehrere Schichten denselben bekommen"""
    d=ziel-oktaven(x);d-=np.average(d[2:8]);d=np.clip(d*staerke,-grenze,grenze);n=8192;q=np.fft.rfftfreq(n,1/SR);G=np.interp(np.log2(np.maximum(q,20)),np.log2(OKT),d);G=10**(G/20)*(1/np.sqrt(1+(unten/np.maximum(q,1))**6));h=np.fft.irfft(G);h=np.roll(h,n//2)*np.hanning(n)
    def regler(y,kreis=False):
        z=np.concatenate([y[-n:],y,y[:n]]) if kreis else np.concatenate([np.zeros((n,2)),y,np.zeros((n,2))]);w=np.stack([fftconvolve(z[:,c],h) for c in(0,1)],1);return w[n+n//2:n+n//2+len(y)]
    regler.d=d;return regler
