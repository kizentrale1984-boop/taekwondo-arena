"""Neues Publikum aus echten Aufnahmen (alle CC0, siehe ton/QUELLEN.md): python3 publikum.py <Ordner mit menge/ und klatsch/>
Drei Schleifen für drei Stimmungen (ruhig, gespannt, tobend), dazu Jubel, Beifall, Raunen, Aufschreie und eine Welle vor dem Start. js/audio.js blendet zwischen den Schleifen, je nach Spannung."""
import sys,os,numpy as np
from werk import *
ROH=sys.argv[1];g=np.random.default_rng(11);M=lambda n,ch=2:lade(os.path.join(ROH,'menge',n),ch);K=lambda n,ch=2:lade(os.path.join(ROH,'klatsch',n),ch)
H=halle();s=lambda x,a,b:x[int(a*SR):int(b*SR)]
def norm(x,z=.1):return x*z/rms(x)
def breit(x,w=1.):
    """Mono-Aufnahmen auf die Tribünen verteilen: links und rechts verschiedene Laufzeiten je Tonlage"""
    m=x.mean(1) if x.ndim>1 else x;a=np.stack([fftconvolve(m,h)[:len(m)] for h in STREU.T],1);return m[:,None]*(1-w*.6)+a*w
n=int(.045*SR);STREU=g.normal(size=(n,2))*np.exp(-np.arange(n)/SR/.013)[:,None];STREU/=np.sqrt((STREU**2).sum(0))
D=20.;N=int((D+2)*SR)
def faden(L,naht=1.2,ab=0):
    """Stücke mit weichen Übergängen hintereinander, bis N Werte voll sind"""
    y=np.zeros((N+4*SR,2));t=0;k=ab
    while t<N/SR+.5:
        x=L[k%len(L)];x=blende(x,naht,naht);leg(y,x,t-(naht if t==0 else 0));t+=len(x)/SR-naht-(naht if t==0 else 0);k+=1
    return y[:N]
# Grundgemurmel: dieselbe Hallenaufnahme dreimal, versetzt und leicht verstimmt, damit aus einer Gruppe eine volle Tribüne wird und kein einzelner Ruf wiederzuerkennen ist
r=fl(M('oga9_crowd_shouting_0.ogg'),'high',110)
def murmeln(ab,R=((1.,0.),(.93,-.75),(1.06,.75))):
    y=np.zeros((N,2))
    for i,(v,p) in enumerate(R):x=tempo(r,v);x=np.concatenate([x[int((ab+i*7.3)%20*SR):],x]);leg(y,stereo(blende(x[:N],0,0),p),0,.6)
    return y
toben=[s(M('gc_goal_1.ogg'),1.7,8.1),s(M('gc_goal_2.ogg'),.3,7.9),s(M('gc_goal_3.ogg'),.3,8.0),s(M('gc_goal_4.ogg'),2.0,6.1)];spann=M('gc_cheer_loop.ogg')
woo=breit(M('soundsexciting_cheer.mp3',1),.9);kl1=breit(K('5-221567-A-22.wav',1),.9);kl2=breit(K('5-221568-A-22.wav',1),.9);kl3=breit(K('3-138114-A-22.wav',1),.9);saal=M('oga10_applause-clapping-church-crowd-immersive.wav');ovat=breit(M('ka_applause.mp3',1),.8);roar=breit(M('ka_cheer.mp3',1),.8);yahoo=breit(M('ka_woo.mp3',1),.8)
def fest(x,dauer=None):x=fl(raum(x,H,.55,.9),'high',90);return x
# 1 ruhig: Gemurmel, entfernt, ohne Spitzen
a=fl(murmeln(0),'low',3600);a=fest(a);menge0=schleife(a[int(.4*SR):],D)
# 2 gespannt: Anfeuern, dazu wenig Klatschen
b=norm(murmeln(9,((1.02,.2),(.95,-.8),(1.08,.8))),.07)+norm(faden([spann,tempo(spann,.965)],1.4),.085)+norm(faden([s(kl3,0,5),s(kl1,0,3)],1.),.022);b=fest(b);menge1=schleife(b[int(.4*SR):],D)
# 3 tobend: zwei verschiedene Fäden aus dem Stadion, darüber Rufe aus der Nähe und Klatschen
c=norm(faden(toben,1.3),.1)+norm(faden([tempo(x,.95)[:,::-1] for x in toben],1.3,2),.075)+norm(faden([s(woo,0,2.4),s(roar,.5,3.6)],.7),.035)+norm(faden([s(kl3,0,5),s(saal,3,9)],1.),.03);c=fest(c);menge2=schleife(c[int(.4*SR):],D)
for i,x in enumerate((menge0,menge1,menge2)):mp3(f'menge_{i}',mitrand(auf(x,-20)),'80k',32000)
# Reaktionen: sofort da, dann natürlich ausklingend. Jede mischt Stadion (weit weg) mit Rufen und Klatschen aus der Nähe
def reaktion(teile,dauer,an=.09,aus=2.2,ziel=-15):
    y=np.zeros((int((dauer+.2)*SR),2))
    for x,t,l in teile:leg(y,blende(norm(x),.06,min(1.2,len(x)/SR*.4)),t,l)
    y=fest(y)[:int((dauer+1)*SR)];y=y[int(.02*SR):];return auf(blende(y,an,aus),ziel)
g1,g2,g3,g4=(M(f'gc_goal_{i}.ogg') for i in(1,2,3,4));r1,r2,r3,r4=(M(f'gc_roar_{i}.ogg') for i in(1,2,3,4))
R={'jubel0':reaktion([(s(g2,.05,8),0,1.),(s(kl2,0,2.6),.05,.35),(woo,.35,.45),(s(saal,4,10),.8,.4)],6.4),
 'jubel1':reaktion([(s(g3,.08,8),0,1.),(s(roar,.35,4.4),.0,.5),(s(ovat,0,5.4),.3,.55)],6.6),
 'jubel2':reaktion([(s(g1,.75,8.4),0,1.),(yahoo,.12,.5),(s(kl1,0,4.4),.2,.5),(s(saal,14,19),1.2,.35)],6.2),
 'beifall0':reaktion([(s(ovat,0,5.4),0,1.),(s(saal,6,10.5),0,.6)],3.9,.07,1.9,-17),
 'beifall1':reaktion([(s(kl2,0,3.6),0,.8),(s(saal,11,16),0,.8),(s(r4,.2,3.6),0,.5)],3.6,.07,1.8,-17),
 'beifall2':reaktion([(s(kl3,0,4.4),0,.8),(s(saal,20,24.5),0,.7),(s(r3,.2,3.4),.05,.55)],3.8,.07,1.9,-17),
 'auf0':reaktion([(s(r1,.85,5.4),0,1.),(s(yahoo,.15,1.6),.02,.25)],3.6,.05,2.0),
 'auf1':reaktion([(s(r2,.2,4.4),0,1.),(s(roar,.45,2.4),0,.3)],3.2,.05,1.8),
 'auf2':reaktion([(s(r3,.2,4.2),0,1.),(s(woo,1.6,3.3),.05,.3)],3.2,.05,1.8),
 'auf3':reaktion([(s(r4,.25,4.6),0,1.),(s(kl1,.1,2.4),0,.3)],3.3,.05,1.8),
 'ooh0':reaktion([(s(M('gc_ooh_1.ogg'),1.05,4.3),0,1.)],2.9,.12,1.3,-17),
 'ooh1':reaktion([(breit(s(M('ka194_ooh.mp3',1),.2,3.2),.8),0,1.),(s(M('gc_ooh_1.ogg'),1.2,3.6),.1,.35)],2.8,.12,1.3,-17),
 'ooh2':reaktion([(tempo(breit(s(M('ka194_ooh.mp3',1),.2,3.2),.8),.93),0,.8),(tempo(s(M('gc_ooh_1.ogg'),1.1,4.0),1.05),.03,.8)],3.0,.12,1.4,-17),
 'welle':auf(blende(fest(s(M('gc_surge.ogg'),1.4,8.6)),.4,1.6)[:int(7.6*SR)],-19)}
print(sammelstereo('rufe',R,'88k',32000))
