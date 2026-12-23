"""Mischt aus freien Aufnahmen (CC0, siehe ton/QUELLEN.md) die Spielklänge: python3 mischen.py <ordner mit Aufnahmen>"""
import subprocess,numpy as np,glob,os,sys,json
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
RAW=sys.argv[1] if len(sys.argv)>1 else '/tmp/snd/raw';OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ton/');SR=44100;rg=np.random.default_rng(7)
def load(p,ch=1):
    f=sorted(glob.glob(os.path.join(RAW,p)))[0];r=subprocess.run(['ffmpeg','-v','quiet','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;x=np.frombuffer(r,'f4').astype(float);return x if ch==1 else x.reshape(-1,ch)
def flt(x,t,f,o=2):return sosfilt(butter(o,np.array(f)/(SR/2),t,output='sos'),x,axis=0)
lp=lambda x,f:flt(x,'low',f);hp=lambda x,f:flt(x,'high',f)
def env(x):return np.sqrt(np.convolve(x**2,np.ones(220)/220,'same'))
def trim(x,a=.08,b=.02,pre=.004,fade=.03):
    e=env(x);p=e.max();s=max(0,np.argmax(e>p*a)-int(pre*SR));t=len(e)-np.argmax(e[::-1]>p*b);x=x[s:t].copy();n=min(len(x)//3,int(fade*SR));x[-n:]*=np.linspace(1,0,n)**1.5;k=min(60,len(x)//4);x[:k]*=np.linspace(0,1,k);return x
def onset(x):e=env(x);return max(0,np.argmax(e>e.max()*.45)-40)
def nz(x,p=1.):return x*p/(abs(x).max()+1e-9)
def pitch(x,r): # r>1 = höher
    n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def mix(*L):
    """[(Signal,Pegel,Versatz ms)]: Einsätze liegen genau übereinander"""
    n=max(len(x)+int(o*SR/1000) for x,g,o in L)+10;y=np.zeros(n)
    for x,g,o in L:k=int(o*SR/1000);y[k:k+len(x)]+=x*g
    return y
def al(x):return x[onset(x):]
def sat(x,d=1.6):return np.tanh(x*d)/np.tanh(d)
def fin(x,p=.95,fade=.05):
    x=hp(x,28);x=nz(sat(nz(x)),p);n=min(len(x)//3,int(fade*SR));x[-n:]*=np.linspace(1,0,n)**2;x[:12]*=np.linspace(0,1,12);return x
S={}
T=[al(nz(trim(load(f'12-wet*')))) for _ in range(1)]
tow=[al(nz(trim(x))) for x in(lambda F:[np.frombuffer(subprocess.run(['ffmpeg','-v','quiet','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype(float) for f in F])(sorted(glob.glob(RAW+'/12-wet*')))]
hit=[al(nz(trim(x))) for x in(lambda F:[np.frombuffer(subprocess.run(['ffmpeg','-v','quiet','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4').astype(float) for f in F])(sorted(glob.glob(RAW+'/37-hits*')))]
def cen(x):X=abs(np.fft.rfft(x[:int(.2*SR)]))**2;return (X*np.linspace(0,SR/2,len(X))).sum()/X.sum()
bright=sorted(hit,key=cen)[::-1];dark=sorted(hit,key=cen)
soft=[al(nz(trim(load(f'kenney_impactSoft_heavy_00{i}.ogg')))) for i in range(5)];ph=[al(nz(trim(load(f'kenney_impactPunch_heavy_00{i}.ogg')))) for i in range(5)];pm=[al(nz(trim(load(f'kenney_impactPunch_medium_00{i}.ogg')))) for i in range(5)];qp=[al(nz(trim(load(f'punch_qubodup*Punch0{i}.flac')))) for i in range(1,5)];car=[nz(trim(load(f'kenney_footstep_carpet_00{i}.ogg'))) for i in(0,1,3)]
# Tritt auf die Weste: nasses Klatschen + Körper + Tiefbass
for i in range(6):S[f'weste{i}']=fin(mix((tow[(i*5+1)%12],.95,0),(dark[4+i*2],.75,1),(pitch(soft[i%5],.86),1.1,2),(hp(bright[i*2],1500),.5,0),(qp[i%4],.5,0)),.97)
for i in range(4):S[f'leicht{i}']=fin(mix((lp(tow[(i*3+2)%12],3200),.8,0),(pm[i],.7,0),(soft[i],.4,2)),.8)
# Kopftreffer: härter und heller, mit Schaumstoff-Nachklang
for i in range(5):S[f'kopf{i}']=fin(mix((bright[i*2+1],1.,0),(ph[i],.9,1),(hp(tow[(i*2)%12],700),.8,0),(pitch(soft[(i+2)%5],1.12),.8,3),(pitch(qp[(i+1)%4],1.2),.6,0)),.98)
for i in range(4):S[f'block{i}']=fin(mix((hp(tow[(i*4+3)%12],350),.9,0),(pitch(pm[(i+1)%5],1.25),.8,0)),.8)
# Luftzug: Stoff und Bein
sw=[f'swishes*swish-{i}.wav' for i in(3,4,6,7,9)]
for i,n in enumerate(sw):x=nz(trim(load(n)));S[f'zug{i}']=fin(mix((pitch(x,.62),.9,0),(pitch(hp(x,300),.8),.5,22)),.75)
for i,k in enumerate((7,15,17)):S[f'schwer{i}']=fin(pitch(hp(nz(trim(load(f'swish-bamboo*-{k:02d}.flac'))),110),.72),.8)
for i in range(6):S[f'schritt{i}']=fin(mix((lp(pitch(car[i%3],.8+.07*(i%4)),1500),.9,0),(lp(pitch(soft[i%5],1.5),260),.35,0)),.6,.02)
for i in range(3):S[f'sturz{i}']=fin(mix((pitch(soft[i],.7),1.2,0),(dark[i],.9,0),(lp(tow[i+4],1800),.9,8),(pitch(soft[i+1],.8),.7,150+20*i),(lp(tow[i+7],1400),.45,170)),.95)
S['gong']=fin(mix((pitch(trim(load('lib_gong_01.ogg'),b=.004),.62),.8,0),(pitch(trim(load('lib_gong_01.ogg'),b=.004),.93),.35,0)),.85,.4)
# Stimmen: je Geschlecht drei Sprecher, Kampfschrei (k) und Schmerz (s)
def v(x,p=.9,r=1.,mx=.75):
    x=trim(x,.06,.03,.012,.06);x=hp(x,110);x=pitch(x,r) if r!=1 else x;x=x[:int(mx*SR)];e=env(x);x=x/(e+.18*e.max()+1e-9)*np.minimum(1,e/e.max()*4);x=flt(x,'low',9500);return fin(x,p,.07)
MA='voice-clip-pack-male-adv*Adventurer_';MG='male-grunt*sounds_';FR='female-rpg*Type_'
def put(n,L,**k):
    for i,f in enumerate(L):
        r=1.
        if isinstance(f,tuple):f,r=f
        S[f'{n}{i}']=v(load(f),r=r,**k)
put('km0_',[MA+f'attack{i}.wav' for i in(0,2,3,5)]+[MA+f'attackbig{i}.wav' for i in(1,2,3,4)]);put('sm0_',[MA+f'hurt{i}.wav' for i in(0,2,3,4,6,9)])
put('km1_',[MG+n for n in('3grunt1.wav','3grunt4.wav','3grunt5.wav','3yell3.wav','3yell4.wav','3yell8.wav')]);put('sm1_',[MG+n for n in('3grunt3.wav','3grunt2.wav','3yell12.wav','3grunt6.wav')])
put('km2_',[MG+n for n in('1yell9.wav','1yell15.wav','1yell1.wav','1yell8.wav','1yell4.wav','1yell10.wav')]);put('sm2_',[MG+n for n in('1yell13.wav','1yell14.wav','1yell16.wav','1yell2.wav')])
for t,q in((0,2),(1,3),(2,1)):
    put(f'kf{t}_',[(FR+f'{q}_{n}.wav',r) for n,r in(('attack1',.97),('attack2',.97),('attack3',.97),('jump2',.94),('jump3',.97),('attack2',1.05))]);put(f'sf{t}_',[(FR+f'{q}_damaged{i}.wav',.97) for i in(1,2,3)])
put('jm0_',[MG+'yell5.wav',MG+'3yell9.wav',MG+'1yell3.wav'],mx=1.3)
wc=load('female-warrior-cheer*');fe=env(wc);seg=[];i=0
while i<len(wc):
    if fe[i]>fe.max()*.12:
        j=i
        while j<len(wc) and fe[j:j+3000].max()>fe.max()*.08:j+=1500
        if j-i>.25*SR:seg.append((i,j))
        i=j
    i+=400
print('Jubel Frau',[(round(a/SR,2),round((b-a)/SR,2)) for a,b in seg])
for i,(a,b) in enumerate(sorted(seg,key=lambda q:-(q[1]-q[0]))[:3]):S[f'jf0_{i}']=v(wc[max(0,a-300):b],mx=1.4)
# Klangsprite
gap=int(.06*SR);pos={};buf=[np.zeros(gap)];o=gap
for n,x in S.items():pos[n]=[round(o/SR,4),round(len(x)/SR,4)];buf+=[x,np.zeros(gap)];o+=len(x)+gap
def write(n,x,br):
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(1 if x.ndim==1 else x.shape[1]),'-i','-','-b:a',br,OUT+n],stdin=subprocess.PIPE);p.communicate(np.clip(x,-1,1).astype('f4').tobytes());print(n,round(len(x)/SR,1),'s',os.path.getsize(OUT+n)>>10,'KB')
write('klang.mp3',np.concatenate(buf),'112k');json.dump(pos,open(OUT+'klang.json','w'))
# ---------- Publikum (Stereo)
def st(x,d=.013,r=1.004):a=x;b=pitch(np.roll(x,int(d*SR)),r);n=min(len(a),len(b));return np.stack([a[:n],b[:n]],1)
def loop(x,sec,cf):
    n=int(sec*SR);c=int(cf*SR);y=x[:n+c].copy();w=np.linspace(0,1,c)
    if y.ndim>1:w=w[:,None]
    y[:c]=y[:c]*np.sqrt(w)+y[n:n+c]*np.sqrt(1-w);return y[:n]
def lev(x,win=2.):
    m=x if x.ndim==1 else x.mean(1);k=int(win*SR);e=np.sqrt(np.convolve(m**2,np.ones(k)/k,'same'))+1e-3;g=e.mean()/e;return x*(g if x.ndim==1 else g[:,None])
am=load('crowd-shouting*');am=lev(hp(lp(am,5200),130));n=int(24*SR);A=st(am);B=st(np.roll(pitch(am,.93),int(9*SR)),.019,.997);m=min(len(A),len(B));bed=A[:m]*.7+B[:m,::-1]*.6;m=min(m,int(25.9*SR))
write('menge.mp3',nz(loop(bed,22,2.5),.8),'96k')
ap=load('applause-in-a*');ap=lev(hp(ap,160))[int(3*SR):];A=st(ap);B=st(np.roll(pitch(ap,1.06),int(11*SR)),.021);m=min(len(A),len(B));cl=(A[:m]+B[:m,::-1]*.8)
ch=nz(load('kar_cheer.mp3'));k2=nz(load('kar_applause.mp3'))
def big(sec,dens,seed):
    r=np.random.default_rng(seed);y=np.zeros((int(sec*SR),2))
    for i in range(dens):
        x=trim(pitch(ch,r.uniform(.84,1.18)),.05,.05,.01,.4);o=int(r.uniform(0,max(.05,sec-2.9))*SR*(i>1));p=r.uniform(.2,.8);x=x[:len(y)-o];y[o:o+len(x),0]+=x*(1-p);y[o:o+len(x),1]+=np.roll(x,int(r.uniform(0,.02)*SR))*p
    return y
j=big(6.5,16,1);c=cl[int(4*SR):int(10.5*SR)];c=c/abs(c).max();j=j/abs(j).max();n=len(j);t=np.linspace(0,1,n)[:,None];J=(j*.8+c[:n]*.75)*np.minimum(1,t*14)*(1-t)**.8;write('jubel.mp3',nz(sat(nz(J),1.4),.95),'112k')
j=big(3.4,6,4);c=cl[int(12*SR):int(15.4*SR)];c=c/abs(c).max();j=j/abs(j).max();n=len(j);t=np.linspace(0,1,n)[:,None];write('beifall.mp3',nz((j*.7+c[:n]*.7)*np.minimum(1,t*12)*(1-t)**1.,.9),'96k')
oo=nz(load('kar_ooh.mp3'));y=np.zeros((int(2.9*SR),2))
for i in range(9):r=rg.uniform(.86,1.14);x=trim(pitch(oo,r),.06,.05,.01,.3)[:int(2.4*SR)];o=int(rg.uniform(0,.16)*SR);p=rg.uniform(.15,.85);x=x[:len(y)-o];y[o:o+len(x),0]+=x*(1-p);y[o:o+len(x),1]+=x*p
write('raunen.mp3',nz(y,.9),'96k')
# ---------- Trommelmusik aus echten Trommeln
ir=np.zeros((int(2.2*SR),2));tt=np.arange(len(ir))/SR
for q in(0,1):
    ir[:,q]=rg.normal(size=len(ir))*np.exp(-tt*3.1);ir[:,q]=lp(ir[:,q],3800)
    for d in(.017,.029,.041,.058,.077):ir[int((d+q*.004)*SR),q]+=9*np.exp(-d*9)
ir/=np.sqrt((ir**2).sum(0))
bd=[nz(trim(load(f'V_BDrumNew_hit_v{a}_rr{b_}_Sum.wav'),b=.01,fade=.2)) for a in(3,5,7) for b_ in(1,2)];tu=[nz(trim(load(f'V_Tumba_HitN_v{a}_rr{b_}_Sum.wav'),b=.01)) for a in(2,3,4) for b_ in(1,2)];cg=[nz(trim(load(f'V_Conga_HitN_v{a}_rr{b_}_Sum.wav'),b=.01)) for a in(2,3) for b_ in(1,2)];da=[nz(trim(load(f'V_Darbuka_{a}_hit_vl2_rr{b_}.wav'),b=.01)) for a in(1,2,3) for b_ in(1,2)]
def song(bpm,bars,P,pads=None,tail=2.4):
    st_=60/bpm/4;L=int(bars*16*st_*SR);y=np.zeros((L+int(tail*SR),2));
    for bar in range(bars):
        for name,(pat,ins,g,pan,rate) in P.items():
            p=pat[bar%len(pat)]
            for i,ch_ in enumerate(p):
                if ch_=='.':continue
                a={'X':1.,'x':.55,'o':.3}[ch_]*g*rg.uniform(.9,1.05);lv=int({'X':.99,'x':.6,'o':.2}[ch_]*len(ins));x=pitch(ins[min(len(ins)-1,max(0,lv-rg.integers(0,2)))],rate*rg.uniform(.99,1.01));o=int(((bar*16+i)*st_+rg.uniform(0,.006))*SR);x=x[:len(y)-o];y[o:o+len(x),0]+=x*a*(1-pan);y[o:o+len(x),1]+=x*a*pan
    if pads:
        for bar in range(0,bars,2):
            fs=pads[bar//2%len(pads)];n=int(2*16*st_*SR+.9*SR);t=np.arange(n)/SR;e=np.minimum(1,t/1.1)*np.minimum(1,(n/SR-t)/.9);o=int(bar*16*st_*SR)
            for q,f in enumerate(fs):
                x=sum(np.sin(2*np.pi*f*h*t*(1+.0012*(q-1))+rg.uniform(0,6))/h**1.7*(1+.25*np.sin(2*np.pi*.11*h*t+h)) for h in range(1,9))*e;p=.3+.4*(q%2);x=x[:len(y)-o];y[o:o+len(x),0]+=x*.05*(1-p);y[o:o+len(x),1]+=x*.05*p
    w=np.stack([fftconvolve(y[:,q],ir[:,q])[:len(y)] for q in(0,1)],1);y=y*.8+w*.30
    y=hp(y,32);b=y[L:].copy();y=y[:L];y[:len(b)]+=b;return nz(sat(nz(y),1.7),.88) # Nachhall läuft in den Anfang: nahtlos
K=dict(gr=(['X.....X...x.X...','X.....X...x.X.x.','X..x..X...x.X...','X.....X.X.X.xxXX'],bd,1.1,.5,.92),mi=(['....x.......x..o','....x..o....x.o.'],tu,.75,.35,.82),ho=(['..o.o.x...o.o.x.','..o.oox...o.x.oo'],cg,.5,.68,.95),ti=(['x.o.x.o.x.o.x.oo'],da,.16,.62,1.05))
write('menue.mp3',song(92,8,K,[(73.4,110,146.8,220),(65.4,98,130.8,196),(58.3,87.3,116.5,174.6),(65.4,98,164.8,196)]),'112k')
K2=dict(gr=(['X...x...X..x..x.','X...x...X.x.x.X.'],bd,1.,.5,1.0),mi=(['x.ox..x.x.ox..x.','x.ox..x.x.oxx.xx'],tu,.7,.3,.95),ho=(['o.x.o.xoo.x.o.xo'],cg,.5,.7,1.05),ti=(['x.x.x.x.x.x.x.xx'],da,.18,.6,1.1))
write('kampf.mp3',song(126,8,K2),'96k')
json.dump(dict(menue=8*16*60/92/4,kampf=8*16*60/126/4,menge=22),open(OUT+'laenge.json','w'))
