"""Zuschauer der vorderen Reihen für „Ultra“: MakeHuman-Körper mit echter Kleidung, Frisuren und Gesichtern (alles CC0),
zwölf Personen in vier Haltungen, Bilder in einem gemeinsamen Atlas.
Quellen: MH=<Kopie von makehumancommunity/makehuman>  ARA=<entpacktes npm-Paket ara3d-data>/assets"""
import sys,os,json,gzip,numpy as np,cv2,numba as nb
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import mh
from body import between,nz
from scipy.spatial.transform import Rotation as Ro
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../data/');ARA=os.environ['ARA']+'/';TX=ARA+'textures/'
KACHEL=1024;SP,ZE=4,3
def pack(n):
    b=gzip.decompress(open(ARA+'proxies/'+n+'.pack','rb').read());l=int.from_bytes(b[4:8],'little');h=json.loads(b[8:8+l]);o=8+l;o+=(-o)%4;T={'Uint32Array':np.uint32,'Float32Array':np.float32,'Uint8Array':np.uint8,'Uint16Array':np.uint16}
    r={a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']};s=r['faceSizes'];F=[];U=[];k=0
    for q in s:
        for j in range(1,q-1):F.append([r['faceVerts'][k],r['faceVerts'][k+j],r['faceVerts'][k+j+1]]);U.append([r['faceUVs'][k],r['faceUVs'][k+j],r['faceUVs'][k+j+1]])
        k+=int(q)
    return dict(meta=h['meta'],ref=r['refs'].reshape(-1,3).astype(int),w=r['weights'].reshape(-1,3).astype(float),off=r['offsets'].reshape(-1,3).astype(float),F=np.array(F,int),FU=np.array(U,int),uv=r['uvs'].reshape(-1,2).astype(float),weg=r['deleteVerts'].astype(int))
def fit(V,p):
    s=np.array([abs(V[int(a)][i]-V[int(b)][i])/d for i,(a,b,d) in enumerate(p['meta']['scale'])]);return (V[p['ref']]*p['w'][:,:,None]).sum(1)+p['off']*s
def gewicht(p):
    w=np.maximum(p['w'],0);w=w/w.sum(1)[:,None];return w
B=mh.SK['bones'];NAM=list(B)
def koerper(sex,alter,rasse,muskel,gewichtig,gesicht):
    V=mh.base()[0].copy();s={'m':'male','f':'female'}[sex];A={'jung':(('young',1),),'mittel':(('young',.45),('old',.55)),'alt':(('old',1),)}[alter]
    M=[('averagemuscle',2-2*muskel),('maxmuscle',2*muskel-1)] if muskel>=.5 else [('minmuscle',1-2*muskel),('averagemuscle',2*muskel)]
    W=[('averageweight',2-2*gewichtig),('maxweight',2*gewichtig-1)] if gewichtig>=.5 else [('minweight',1-2*gewichtig),('averageweight',2*gewichtig)]
    for a,q in A:
        mh.apply(V,f'macrodetails/{rasse}-{s}-{a}',q)
        for m,x in M:
            for w,y in W:
                mh.apply(V,f'macrodetails/universal-{s}-{a}-{m}-{w}',q*x*y)
                if sex=='f':mh.apply(V,f'breast/female-{a}-{m}-{w}-averagecup-averagefirmness',q*x*y)
    for k,w in gesicht.items():
        for x in(('l','r') if '{}' in k else('',)):
            n=k.format(x)
            assert os.path.exists(mh.R+'targets/'+n+'.target'),n
            mh.apply(V,n,w)
    return V
class Skelett:
    def __init__(s,V):
        s.hd={b:V[mh.SK['joints'][B[b]['head']]].mean(0) for b in B};s.tl={b:V[mh.SK['joints'][B[b]['tail']]].mean(0) for b in B};s.M={};s.rot={}
    def mat(s,b):
        if b in s.M:return s.M[b]
        p=B[b]['parent'];A=s.mat(p).copy() if p else np.eye(4)
        if b in s.rot:
            c=A[:3,:3]@s.hd[b]+A[:3,3];r=s.rot[b].as_matrix();X=np.eye(4);X[:3,:3]=r;X[:3,3]=c-r@c;A=X@A
        s.M[b]=A;return A
    def dreh(s,b,r):s.rot[b]=r;s.M.clear()
    def ort(s,b,e='hd'):return (s.mat(b)@np.r_[getattr(s,e)[b],1])[:3]
    def richte(s,b,bis,ziel):s.dreh(b,Ro.identity());s.dreh(b,between(s.ort(bis)-s.ort(b),np.array(ziel,float)))
    def zwei(s,S,ziel,knick,drehung=None):
        """Arm: Handgelenk an einen Ort bringen, Ellbogen zeigt nach knick"""
        u,f,h='upperarm01.'+S,'lowerarm01.'+S,'wrist.'+S
        for b in(u,f,'lowerarm02.'+S,h):s.rot.pop(b,None)
        s.M.clear();a=s.ort(u);l1=np.linalg.norm(s.ort(f)-a);l2=np.linalg.norm(s.ort(h)-s.ort(f));d=np.array(ziel,float)-a;L=min(np.linalg.norm(d),(l1+l2)*.985);d=nz(d);k=np.array(knick,float);k=nz(k-d*(k@d));c=(l1*l1+L*L-l2*l2)/(2*l1*L);e=a+d*l1*c+k*l1*np.sqrt(max(0,1-c*c));s.richte(u,f,e-a);s.richte(f,h,a+d*L-e)
    def hand(s,S,finger,flaeche,beuge=14):
        """Finger- und Handflächenrichtung in der Welt, die Drehung verteilt sich über den Unterarm"""
        h='wrist.'+S;v='lowerarm02.'+S;fi=nz(np.array(finger,float));fl=np.array(flaeche,float);fl=nz(fl-fi*(fl@fi))
        for b in(h,v):s.rot.pop(b,None)
        s.M.clear()
        def rahmen():
            x=nz(s.ort('finger3-1.'+S)-s.ort(h));q=s.ort('finger2-1.'+S)-s.ort('finger5-1.'+S);q=nz(q-x*(q@x));n=np.cross(x,q)*(1 if S=='L' else -1);return np.stack([x,q,n],1)
        ziel=np.stack([fi,np.cross(fl,fi)*(1 if S=='L' else -1),fl],1);ax=nz(s.ort(h)-s.ort('lowerarm01.'+S));R=ziel@rahmen().T;t=Ro.from_matrix(R).as_rotvec()@ax
        t=(t+np.pi)%(2*np.pi)-np.pi;s.dreh(v,Ro.from_rotvec(ax*np.clip(t*.55,-1.3,1.3)));s.dreh(h,Ro.from_matrix(ziel@rahmen().T))
        q=ziel[:,1]*(1 if S=='L' else -1)
        for i in(2,3,4,5):
            for k in(1,2,3):s.rot[f'finger{i}-{k}.{S}']=Ro.from_rotvec(np.cross(fi,fl)*np.radians(beuge*(1+.12*(i-2))))
        s.M.clear()
def haut(P,W,s):
    Q=np.zeros_like(P);H=np.c_[P,np.ones(len(P))]
    for i,b in enumerate(NAM):
        w=W[:,i]
        if w.any():Q+=(H@s.mat(b).T)[:,:3]*w[:,None]
    return Q
# Mimik je Haltung: aufmerksam, lächelnd beim Klatschen, lachend beim Jubeln
def mimik(V,k,z):
    V=V.copy();E=lambda n,w:[mh.apply(V,'expression/units/caucasian/'+n.replace('*',x),w) for x in('left','right')]
    l=(.40+.3*z,.85,.85,1.)[k];E('eyebrows-*-inner-up',1.);E('eyebrows-*-up',.1+(.35 if k==3 else 0));mh.apply(V,'expression/units/caucasian/mouth-corner-puller',l)
    if k:mh.apply(V,'expression/units/caucasian/mouth-open',(0,.10,.10,.55)[k]);E('eye-*-slit',.2)
    return V
X,Y,Z=np.eye(3)
grad=lambda ax,d:Ro.from_rotvec(ax*np.radians(d))
def haltungen(V,ruhe):
    r=[]
    for k in range(4):
        s=Skelett(V);lehn={0:(9,3,13,6)[ruhe],1:5,2:5,3:-3}[k]
        for b,a in(('spine04',.25),('spine03',.3),('spine02',.25),('spine01',.2)):s.dreh(b,grad(Z,-lehn*a))
        s.dreh('neck01',grad(Z,lehn*.4));s.dreh('head',grad(Z,lehn*.5+(8 if k==3 else -3)))
        for S,q in(('L',-1),('R',1)):
            n=lambda b:b+'.'+S;aus=(.12,.22,.16,.07)[ruhe]
            if k<3:s.richte(n('upperleg01'),n('lowerleg01'),(1,-.05,q*aus));s.richte(n('lowerleg01'),n('foot'),((-.05,.16,-.2,.03)[ruhe]*(1 if ruhe!=1 or S=='R' else -.6),-1,q*.02))
            else:s.richte(n('upperleg01'),n('lowerleg01'),(.09,-1,q*.03));s.richte(n('lowerleg01'),n('foot'),(-.13,-1,q*.01))
            m=s.mat(n('lowerleg01'))[:3,:3];s.dreh(n('foot'),Ro.from_rotvec([0,-q*.12,0])*Ro.from_matrix(m).inv())
            h=s.ort('upperleg01.'+S);sch=s.ort(n('upperarm01'));kn=s.ort(n('lowerleg01'));sy=-1 if S=='L' else 1
            if k==0:
                o=h*.32+kn*.68
                if ruhe in(0,3):s.zwei(S,o+[-.05,.128,-q*.012],(-.5,-.4,q*.9));s.hand(S,(.95,-.12,-q*.28),(-.12,-1,0),17)
                elif ruhe==1:s.zwei(S,[kn[0]*.60,h[1]+.125+(.03 if S=='R' else 0),q*.075],(-.4,-.6,q*.9));s.hand(S,(.62,-.12,-q*.78),(-.45,-.55,-q*.2),24)
                else:s.zwei(S,[kn[0]*.80,h[1]+.135,q*.10],(-.3,-.5,q*.9));s.hand(S,(.86,-.12,-q*.5),(-.25,-.5,-q*.75),26)
            elif k<3:s.zwei(S,sch+[.31,-.10,-sch[2]+q*(.17 if k==1 else .034)],(-.3,-1,q*.55));s.hand(S,(.62,.76,q*(.12 if k==1 else -.03)),(0,0,-q),-3)
            else:s.zwei(S,sch+[.10+.05*sy,.47 if S=='R' else .42,q*.10],(.35,-.1,q*1.));s.hand(S,(.10,1,-q*.05),(1,-.1,-q*.2),(7,14,4,18)[ruhe])
        r.append(s)
    return r
@nb.njit(parallel=True,fastmath=True,cache=True)
def _ao(P,N,A,E1,E2,C,Rq,D,dist):
    out=np.zeros(len(P));T=len(A)
    for i in nb.prange(len(P)):
        nx,ny,nz_=N[i,0],N[i,1],N[i,2];px=P[i,0]+nx*.004;py=P[i,1]+ny*.004;pz=P[i,2]+nz_*.004;m=0;ix=np.empty(T,np.int32)
        for t in range(T):
            x=C[t,0]-px;y=C[t,1]-py;z=C[t,2]-pz;q=dist+Rq[t]
            if x*x+y*y+z*z<q*q and x*nx+y*ny+z*nz_>-Rq[t]:ix[m]=t;m+=1
        if abs(nx)<.8:ux,uy,uz=0.,-nz_,ny
        else:ux,uy,uz=nz_,0.,-nx
        l=1/np.sqrt(ux*ux+uy*uy+uz*uz+1e-18);ux*=l;uy*=l;uz*=l;vx=ny*uz-nz_*uy;vy=nz_*ux-nx*uz;vz=nx*uy-ny*ux;k=0.
        for j in range(len(D)):
            dx=ux*D[j,0]+vx*D[j,1]+nx*D[j,2];dy=uy*D[j,0]+vy*D[j,1]+ny*D[j,2];dz=uz*D[j,0]+vz*D[j,1]+nz_*D[j,2];b=dist
            for q in range(m):
                t=ix[q];ax,ay,az=E1[t,0],E1[t,1],E1[t,2];bx,by,bz=E2[t,0],E2[t,1],E2[t,2];hx=dy*bz-dz*by;hy=dz*bx-dx*bz;hz=dx*by-dy*bx;det=ax*hx+ay*hy+az*hz
                if abs(det)<1e-12:continue
                f=1/det;sx=px-A[t,0];sy=py-A[t,1];sz=pz-A[t,2];x=(sx*hx+sy*hy+sz*hz)*f
                if x<0 or x>1:continue
                gx=sy*az-sz*ay;gy=sz*ax-sx*az;gz=sx*ay-sy*ax;y=(dx*gx+dy*gy+dz*gz)*f
                if y<0 or x+y>1:continue
                z=(bx*gx+by*gy+bz*gz)*f
                if z>1e-4 and z<b:b=z
            if b<dist:k+=1-(b/dist)**.8*.85
        out[i]=1-k/len(D)
    return out
def ao(P,N,F,dist=.35,n=32):
    u=np.arange(n)+.5;ph=u*2.399963;c=np.sqrt(1-u/n);s=np.sqrt(u/n);D=np.stack([np.cos(ph)*s,np.sin(ph)*s,c],1);A=P[F[:,0]];E1=P[F[:,1]]-A;E2=P[F[:,2]]-A;C=P[F].mean(1);R=np.linalg.norm(P[F]-C[:,None],axis=2).max(1);return _ao(P,N,A,E1,E2,C,R,D,dist)
def normalen(P,F):
    n=np.zeros_like(P);f=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
    for i in range(3):np.add.at(n,F[:,i],f)
    return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
def inseln(F,n):
    p=np.arange(n)
    for _ in range(400):
        m=p[F].min(1);q=p.copy()
        for i in range(3):np.minimum.at(q,F[:,i],m)
        q=q[q]
        if (q==p).all():break
        p=q
    return p[F[:,0]]
def bild(n,a=False):
    i=cv2.imread(TX+n,cv2.IMREAD_UNCHANGED);assert i is not None,n
    if i.ndim==2:i=cv2.cvtColor(i,cv2.COLOR_GRAY2BGR)
    if i.shape[2]==3:i=np.dstack([i,np.full(i.shape[:2],255,np.uint8)])
    return i
# Aufdrucke der Vorlagen (fremdes Logo) durch Stoff vom Rücken ersetzen: Mitte, Halbmesser, Versatz zur Quelle
LOGOS={'female_casualsuit01':[(.79,.227,.092,-.49)],'female_casualsuit02':[(.79,.227,.092,-.49)],'male_casualsuit02':[(.56,.167,.075,-.39)],'male_casualsuit04':[(.557,.167,.075,-.387)]}
def stoff(n):
    i=bild(f'outfit_{n}_dye.jpg');h=len(i)
    for x,y,r,dx in LOGOS.get(n,[]):
        x0,x1,y0,y1=[int(v*h) for v in(x-r,x+r,y-r,y+r)];d=int(dx*h);z=i[y0:y1,x0:x1,:3].astype(float);q=i[y0:y1,x0+d:x1+d,:3].astype(float);yy,xx=np.mgrid[-1:1:len(z)*1j,-1:1:z.shape[1]*1j];m=np.clip((1-np.hypot(xx,yy))*8,0,1)[...,None];rand=(np.hypot(xx,yy)>.9)&(np.hypot(xx,yy)<1);q+=np.median(z[rand],0)-np.median(q[rand],0);i[y0:y1,x0:x1,:3]=(z*(1-m)+q*m).clip(0,255)
    if n=='male_casualsuit06':
        for x0,y0,x1,y1 in((.16,.09,.34,.19),(.42,.09,.70,.21)):
            a,b,c,d=[int(v*h) for v in(y0,y1,x0,x1)];i[a:b,c:d,:3]=np.median(i[a:b,c:d,:3].reshape(-1,3),0)
    return i
def falten(h,seed):
    """weiche Zugfalten für glatte Oberteile"""
    r=np.random.default_rng(seed);ra=lambda k:cv2.resize(r.standard_normal((k[0],k[1])).astype('f'),(h,h),interpolation=cv2.INTER_CUBIC);yy,xx=np.mgrid[0:h,0:h].astype('f')/h
    w=ra((7,7))*.030+ra((15,13))*.010;a=np.sin((xx+w*1.6+yy*.25)*2*np.pi*13+ra((6,6))*1.2);b=np.sin((xx-w*1.4-yy*.55)*2*np.pi*17+ra((5,5))*1.5);m=np.clip(ra((6,9))*.6+.45,0,1);z=(np.maximum(a,0)**1.6*m+np.maximum(b,0)**1.8*(1-m)*.8)*np.clip(ra((9,7))*.5+.65,.1,1.2)
    return cv2.GaussianBlur(z,(0,0),h*.0025)
def teile(p,V,Wb):
    VK=[mimik(V,k,(p['same']*7%5)/4) for k in range(4)]
    q=pack(p['kleid']);sc=pack(p['schuh']);kb=pack('body_male1591' if p['sex']=='m' else 'body_female1605');weg=np.zeros(len(V),bool);weg[q['weg']]=1;weg[sc['weg']]=1
    T=[]
    def dazu(t,k,farbe,nor=None,dichte=1.,nur=None,falt=None):
        F=t['F'] if nur is None else t['F'][nur];U=t['FU'] if nur is None else t['FU'][nur];T.append(dict(P=fit(V,t),PK=[fit(x,t) for x in VK],W=np.einsum('nk,nkb->nb',gewicht(t),Wb[t['ref']]),F=F,U=U,uv=np.c_[t['uv'][:,0],1-t['uv'][:,1]],k=k,farbe=farbe,nor=nor,dichte=dichte,falt=falt))
    # Kleidung: Oberteil oder Hose je Stoffstück, nach der Höhe in Ruhehaltung
    n=p['kleid'][7:];P=fit(V,q);y=P[:,1];j=lambda b:V[mh.SK['joints'][B[b]['head']]].mean(0)[1];hue=j('upperleg01.L');I=inseln(q['F'],len(P));kk=np.zeros(len(q['F']),int)
    for i in np.unique(I):
        f=q['F'][I==i];lo=y[f].min();kk[I==i]=3 if lo<hue-.55*(hue-j('lowerleg01.L'))*(.3 if p.get('kurz') else 1.35) else 0
    if p.get('schnitt'): # Hose und Hemd hängen zusammen: am Bund trennen
        kk=np.where(y[q['F']].mean(1)<hue+p['schnitt'],3,0)
    nm=q['meta']['material'].get('normal');nm=bild(nm) if nm else None;st=stoff(n)
    for k in(0,3):
        if (kk==k).any():dazu(q,k,st,nm,1.,kk==k,p['same'] if k==0 and not p.get('glatt') else None)
    sb=bild(sc['meta']['material']['diffuse']);sb[...,:3]=(sb[...,:3]*.45+sb[...,:3].mean(2,keepdims=True)*.55*.8).astype(np.uint8)
    dazu(sc,4,sb,None,.55,fit(V,sc)[:,1][sc['F']].max(1)<j('foot.L')+.45) # Socken unter der Hose weglassen
    sicht=~(weg[kb['ref']].sum(1)>=2);hb=bild(f"skin_{p['haut']}.jpg");hh,hw=hb.shape[:2];z=hb[:int(hh*.79),:int(hw*.60),:3];z[:]=cv2.GaussianBlur(z,(0,0),hw*.022) # Rumpf und Beine: nur der Hautton, keine Einzelheiten
    dazu(kb,1,hb,None,1.5,sicht[kb['F']].any(1));t=T[-1];nk=np.zeros(len(V),bool);nk[q['weg']]=1;tief=(nk[kb['ref']].sum(1)>=1)[:,None]*.17 # Haut am Stoffrand etwas nach innen, damit nichts durchsticht
    for v in(t['P'],*t['PK']):v-=normalen(v,kb['F'])*tief
    dazu(pack('eyes_low-poly'),5,bild(p.get('auge','eyes_darkbrown.png')),None,2.2)
    b=pack('eyebrows_'+p['braue']);dazu(b,5,bild(b['meta']['material']['diffuse']),None,1.6)
    h=pack('hair_'+p['haar']);dazu(h,2,bild(h['meta']['material'].get('dye') or h['meta']['material']['diffuse']),None,1.0);return T
def regal(R,g):
    """Rechtecke in Reihen legen; None, wenn es nicht passt"""
    o=sorted(range(len(R)),key=lambda i:-R[i][1]);x=y=h=0;L=[None]*len(R)
    for i in o:
        w,b=R[i]
        if w>g:return None
        if x+w>g:x=0;y+=h;h=0
        if y+b>g:return None
        L[i]=(x,y);x+=w;h=max(h,b)
    return L
def person(p,i):
    np.random.seed(p['same']);V=koerper(p['sex'],p['alter'],p['rasse'],p['muskel'],p['gewicht'],p['gesicht']);Wb=np.stack([mh.weights(b,len(V)) for b in NAM],1);t=Wb.sum(1);Wb[t<1e-6,NAM.index('head')]=1;Wb/=Wb.sum(1)[:,None]
    T=teile(p,V,Wb);b=np.unique(mh.base()[2][mh.base()[4]=='body']);sc=p['H']/(V[b][:,1].max()-V[b][:,1].min());g=lambda v:mh.toGame(v)*sc
    # Bildstücke: zusammenhängende sichtbare Flächen ausschneiden
    S=[]
    for a,t in enumerate(T):
        I=inseln(t['U'],len(t['uv']));w,h=t['farbe'].shape[1],t['farbe'].shape[0]
        A3=np.linalg.norm(np.cross(t['P'][t['F'][:,1]]-t['P'][t['F'][:,0]],t['P'][t['F'][:,2]]-t['P'][t['F'][:,0]]),axis=1)*sc*sc/2;e=t['uv'][t['U']];A2=abs((e[:,1,0]-e[:,0,0])*(e[:,2,1]-e[:,0,1])-(e[:,2,0]-e[:,0,0])*(e[:,1,1]-e[:,0,1]))/2
        K=[]
        for q in np.unique(I):
            m=I==q;u=t['uv'][np.unique(t['U'][m])];K.append([u.min(0),u.max(0),m])
        # überlappende Ausschnitte zusammenlegen (viele kleine Strähnen teilen sich ein Bild)
        weiter=True
        while weiter:
            weiter=False
            for x in range(len(K)):
                for z in range(x+1,len(K)):
                    lo=np.minimum(K[x][0],K[z][0]);hi=np.maximum(K[x][1],K[z][1]);f=lambda k:np.prod(k[1]-k[0]+.004)
                    if np.prod(hi-lo+.004)<(f(K[x])+f(K[z]))*1.12:K[x]=[lo,hi,K[x][2]|K[z][2]];K.pop(z);weiter=True;break
                if weiter:break
        ges=np.sqrt(A3.sum()/max(A2.sum(),1e-9))
        for lo,hi,m in K:
            lo=np.clip(lo-.002,0,1);hi=np.clip(hi+.002,0,1);S.append(dict(t=a,lo=lo,hi=hi,m=m,d=ges*t['dichte']))
    f0,f1=20.,3000.
    for _ in range(26):
        f=(f0*f1)**.5;R=[tuple(int(np.ceil(v))+6 for v in (s['hi']-s['lo'])*s['d']*f) for s in S];L=regal(R,KACHEL)
        if L:f0=f
        else:f1=f
    f=f0;R=[tuple(int(np.ceil(v))+6 for v in (s['hi']-s['lo'])*s['d']*f) for s in S];L=regal(R,KACHEL);print(i,p['kleid'],p['haar'],'Stücke',len(S),'px/m',round(f))
    farb=np.zeros((KACHEL,KACHEL,4),np.uint8);farb[...,3]=255;nor=np.zeros((KACHEL,KACHEL,3),np.uint8);nor[:]=(255,128,128);PP,WW,KK,UU,FF=[],[],[],[],[];o=0
    for s,(w,h),(x,y) in zip(S,R,L):
        t=T[s['t']];B_=t['farbe'];bh,bw=B_.shape[:2];siz=np.maximum(s['hi']-s['lo'],1e-6);iw,ih=w-6,h-6
        M=np.array([[siz[0]*bw/iw,0,s['lo'][0]*bw-.5+(-3+.5)*siz[0]*bw/iw],[0,siz[1]*bh/ih,s['lo'][1]*bh-.5+(-3+.5)*siz[1]*bh/ih]]);Q=B_
        if t['k']==1: # Haut: nur sichtbare Stellen behalten
            mk=np.zeros((bh,bw),np.uint8);cv2.fillPoly(mk,[(e*[bw,bh]).astype(np.int32) for e in t['uv'][t['U'][s['m']]]],255);mk=cv2.dilate(mk,np.ones((3,3),np.uint8),iterations=max(3,bw//170));Q=B_.copy();Q[mk==0,:3]=np.median(B_[mk>0][:,:3],0)
        fk=max(siz[0]*bw/iw,siz[1]*bh/ih)
        def hol(q,M,v):
            z=fk
            while z>1.6:q=cv2.resize(q,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);M=M.copy();M[:,:2]*=.5;M[:,2]=(M[:,2]+.5)*.5-.5;z/=2
            return cv2.warpAffine(q,M,(w,h),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        c=hol(Q,M,0)
        if t['k'] in(0,1,3,4):c[...,3]=255
        ns=None
        if t['nor'] is not None:nh,nw=t['nor'].shape[:2];ns=hol(t['nor'][...,:3],M*np.array([[nw/bw],[nh/bh]]) if nw!=bw else M,0).astype(float)
        if t['falt'] is not None:
            z=falten(1024,t['falt']);z=cv2.warpAffine(z,np.array([[M[0,0]*1024/bw,0,M[0,2]*1024/bw],[0,M[1,1]*1024/bh,M[1,2]*1024/bh]]),(w,h),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE);k=f/420;gx=cv2.Sobel(z,cv2.CV_32F,1,0,ksize=3)*.8*k;gy=cv2.Sobel(z,cv2.CV_32F,0,1,ksize=3)*.8*k;l=1/np.sqrt(gx*gx+gy*gy+1);e=np.dstack([l,gy*l,-gx*l])
            ns=(e*.5+.5)*255 if ns is None else np.clip(ns+e*[0,127,127],0,255);c[...,:3]=np.clip(c[...,:3]*(.90+.16*np.clip(z,0,1))[...,None],0,255)
        farb[y:y+h,x:x+w]=c
        if ns is not None:ns=ns.copy();ns[...,1]=255-ns[...,1] if t['falt'] is None or t['nor'] is not None else ns[...,1];nor[y:y+h,x:x+w]=ns.clip(0,255)
        F=t['F'][s['m']];U=t['U'][s['m']];pr=np.stack([F.ravel(),U.ravel()],1);un,iv=np.unique(pr,axis=0,return_inverse=True);uv=(t['uv'][un[:,1]]-s['lo'])/siz*[iw,ih]+[x+3,y+3]
        PP.append(np.stack([x[un[:,0]] for x in t['PK']]));WW.append(t['W'][un[:,0]]);KK.append(np.full(len(un),t['k']));UU.append(uv);FF.append(iv.reshape(-1,3)+o);t.setdefault('v',[]).append((un[:,0],o));o+=len(un)
    P=np.concatenate(PP,1);W=np.concatenate(WW);W/=W.sum(1)[:,None];K=np.concatenate(KK);U=np.concatenate(UU);F=np.concatenate(FF);GK=[g(x) for x in P];P0=np.unique(np.round(GK[0],5),axis=0,return_inverse=True)[1].ravel();n=P0.max()+1;H=[];N=[]
    for k,s in enumerate(haltungen(g(V),p['ruhe'])):
        v=haut(GK[k],W,s);h=(s.ort('upperleg01.L')+s.ort('upperleg01.R'))/2;boden=v[K==4][:,1].min();v=v-[h[0]-.02,(h[1]-.088) if k<3 else boden,0]
        e=np.zeros((n,3));c=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]])
        for a in range(3):np.add.at(e,P0[F[:,a]],c)
        e=e[P0];e/=np.linalg.norm(e,axis=1)[:,None]+1e-12
        # Haar: weich gerundet statt je Strähne beleuchten
        kopf=(s.ort('head')+s.ort('head','tl'))/2-[h[0]-.02,(h[1]-.088) if k<3 else boden,0];m=K==2;d=v[m]-kopf;d/=np.linalg.norm(d,axis=1)[:,None]+1e-9;e[m]=d*.8+e[m]*np.sign((e[m]*d).sum(1))[:,None]*.35;e/=np.linalg.norm(e,axis=1)[:,None]+1e-12;H.append(v);N.append(e)
    fest=np.isin(K[F[:,0]],(0,1,3,4));a=np.minimum(ao(H[0],N[0],F[fest]),.45+.55*ao(H[3],N[3],F[fest]));a[K==5]=np.maximum(a[K==5],.75)
    a[K==2]=np.clip(.55+.5*N[0][K==2][:,1],.35,1)
    return dict(P=H,N=N,K=K,U=U,F=F,ao=a,farb=farb,nor=nor)
J=lambda **k:k
G1={'nose/nose-scale-horiz-incr':.3,'chin/chin-width-incr':.4,'head/head-square':.4};G2={'head/head-oval':.6,'nose/nose-scale-horiz-decr':.4,'mouth/mouth-scale-horiz-decr':.3};G3={'head/head-round':.6,'cheek/{}-cheek-volume-incr':.5};G4={'head/head-rectangular':.5,'chin/chin-height-incr':.4,'nose/nose-hump-incr':.5};G5={'head/head-invertedtriangular':.5,'chin/chin-width-decr':.4,'nose/nose-point-up':.4};G6={'head/head-diamond':.4,'mouth/mouth-lowerlip-volume-incr':.5}
LEUTE=[
 J(sex='m',alter='jung',rasse='caucasian',haut='young_caucasian_male',muskel=.6,gewicht=.5,gesicht=G4,kleid='outfit_male_casualsuit04',haar='short02',braue='eyebrow002',schuh='shoes_shoes01',H=1.80,ruhe=0,hr=[0,1],auge='eyes_blue.png'),
 J(sex='f',alter='jung',rasse='caucasian',haut='young_caucasian_female',muskel=.5,gewicht=.45,gesicht=G2,kleid='outfit_female_casualsuit01',haar='ponytail01',braue='eyebrow001',schuh='shoes_shoes02',H=1.68,ruhe=3,hr=[.3,1],auge='eyes_green.png'),
 J(sex='m',alter='mittel',rasse='asian',haut='middleage_asian_male',muskel=.5,gewicht=.62,gesicht=G3,kleid='outfit_male_casualsuit03',haar='short04',braue='eyebrow008',schuh='shoes_shoes03',H=1.73,ruhe=1,hr=[0,.4]),
 J(sex='f',alter='jung',rasse='asian',haut='young_asian_female',muskel=.45,gewicht=.42,gesicht=G5,kleid='outfit_female_casualsuit02',kurz=1,haar='toigo_blunt_bob_with_bangs',braue='eyebrow010',schuh='shoes_shoes04',H=1.62,ruhe=1,hr=[0,.4]),
 J(sex='m',alter='jung',rasse='african',haut='young_african_male',muskel=.7,gewicht=.5,gesicht=G6,kleid='outfit_male_casualsuit06',haar='short01',braue='eyebrow004',schuh='shoes_shoes01',H=1.83,ruhe=2,hr=[0,.3],glatt=1),
 J(sex='f',alter='mittel',rasse='caucasian',haut='middleage_caucasian_female',muskel=.45,gewicht=.68,gesicht=G3,kleid='outfit_female_casualsuit01',haar='bob02',braue='eyebrow006',schuh='shoes_shoes02',H=1.66,ruhe=0,hr=[.4,1.15],auge='eyes_grey.png'),
 J(sex='m',alter='alt',rasse='caucasian',haut='old_caucasian_male',muskel=.4,gewicht=.6,gesicht=G1,kleid='outfit_male_casualsuit05',haar='short03',braue='eyebrow009',schuh='shoes_shoes03',H=1.75,ruhe=2,hr=[1.05,1.2],auge='eyes_blue.png'),
 J(sex='f',alter='jung',rasse='african',haut='young_african_female',muskel=.5,gewicht=.5,gesicht=G6,kleid='outfit_female_casualsuit01',haar='afro01',braue='eyebrow012',schuh='shoes_shoes04',H=1.70,ruhe=3,hr=[0,.3]),
 J(sex='m',alter='mittel',rasse='caucasian',haut='middleage_caucasian_male',muskel=.5,gewicht=.8,gesicht=G3,kleid='outfit_male_casualsuit02',haar='short04',braue='eyebrow005',schuh='shoes_shoes01',H=1.79,ruhe=1,hr=[.3,1.1],auge='eyes_brown.png'),
 J(sex='f',alter='jung',rasse='caucasian',haut='young_caucasian_female2',muskel=.45,gewicht=.4,gesicht=G5,kleid='outfit_toigo_female_double-breasted_suit',haar='long01',braue='eyebrow003',schuh='shoes_shoes02',H=1.72,ruhe=1,hr=[.3,1],glatt=1),
 J(sex='m',alter='jung',rasse='asian',haut='young_asian_male',muskel=.5,gewicht=.4,gesicht=G2,kleid='outfit_male_casualsuit04',haar='culturalibre_hair_02',braue='eyebrow004',schuh='shoes_shoes04',H=1.75,ruhe=3,hr=[0,.4]),
 J(sex='f',alter='alt',rasse='asian',haut='old_asian_female',muskel=.4,gewicht=.6,gesicht=G3,kleid='outfit_female_casualsuit01',haar='toigo_curled_under_bob',braue='eyebrow007',schuh='shoes_shoes03',H=1.60,ruhe=0,hr=[1.0,1.2])]
def bilder(z,A,N):
    from PIL import Image
    Image.fromarray(cv2.cvtColor(A,cv2.COLOR_BGRA2RGBA)).save(z+'leute.webp',quality=80,alpha_quality=70,method=6,exact=True);Image.fromarray(cv2.cvtColor(cv2.resize(N,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB)).save(z+'leute_n.webp',quality=84,method=6)
if __name__=='__main__':
    nur=[int(x) for x in os.environ['NUR'].split(',')] if 'NUR' in os.environ else range(len(LEUTE));ziel=os.environ.get('ZIEL',OUT);A=np.zeros((ZE*KACHEL,SP*KACHEL,4),np.uint8);NM=np.zeros((ZE*KACHEL,SP*KACHEL,3),np.uint8);NM[:]=(255,128,128);buf=[];off=0;meta=[]
    def push(x):
        global off
        x=np.ascontiguousarray(x);q=(4-off%4)%4;buf.append(b'\0'*q);off+=q;o=off;r=x.tobytes();buf.append(r);off+=len(r);return o
    for i in nur:
        p=dict(LEUTE[i],same=i+1);r=person(p,i);x,y=i%SP*KACHEL,i//SP*KACHEL;A[y:y+KACHEL,x:x+KACHEL]=r['farb'];NM[y:y+KACHEL,x:x+KACHEL]=r['nor'];n=len(r['K']);m=dict(sex=p['sex'],n=n,ni=len(r['F'])*3,hr=p['hr'],o=[])
        for k in range(4):m['o'].append([push((r['P'][k]*8000).round().clip(-32767,32767).astype(np.int16)),push((r['N'][k]*127).round().astype(np.int8)) if k in(0,3) else 0])
        m['c']=push(np.stack([r['K'],(r['ao']*255).clip(0,255).astype(int)],1).astype(np.uint8));m['u']=push(((r['U']+[x,y])/[SP*KACHEL,ZE*KACHEL]*65535).round().clip(0,65535).astype(np.uint16));m['i']=push(r['F'].astype(np.uint16));meta.append(m);print('  Punkte',n,'Dreiecke',len(r['F']),'max',r['P'][0].max(0).round(2),r['P'][3].max(0).round(2),flush=True);assert n<65536
        if 'NUR' in os.environ:np.savez(ziel+f'p{i}.npz',**{k:np.array(v) for k,v in r.items()})
    open(ziel+'leute.bin','wb').write(b''.join(buf));json.dump(meta,open(ziel+'leute.json','w'));bilder(ziel,A,NM);print(off>>10,'KB')
