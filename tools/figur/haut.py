"""Haut, Gesicht, Augen, Mund und Haare: Netze und selbst gemalte Texturen (relativ zum Hautton, 0.5 = Hautton)."""
import numpy as np,cv2,os,mh,sdf,bake,skin
from sdf import *
G=lambda v,c,w:np.exp(-((v-c)/w)**2)
TX=os.environ.get('MP','/tmp/mh/mpfb2')+'/src/mpfb/data/textures/'
W0,H0=np.pi*1.1,.34;LOW=.22
def mask(n,uv):
    im=cv2.imread(TX+n,cv2.IMREAD_UNCHANGED);im=im if im.ndim==2 else im[...,:3].max(2);h,w=im.shape;n=len(uv);k=-(-n//8000);A=np.zeros((k*8000,2),'f');A[:n]=uv;A=A.reshape(k,8000,2);return cv2.remap(im.astype('f'),(A[...,0]*w-.5).astype('f'),((1-A[...,1])*h-.5).astype('f'),cv2.INTER_LINEAR).ravel()[:n]/255
def noise3(P,f,seed=0):
    p=P*f+seed*17.3;i=np.floor(p).astype(np.int64);t=p-i;t=t*t*(3-2*t);o=0
    for a in range(8):
        d=np.array([a&1,a>>1&1,a>>2&1]);q=i+d;h=(q[:,0]*73856093^q[:,1]*19349663^q[:,2]*83492791)&0xffffffff;h=(h*2654435761&0xffffffff);h^=h>>15;h=(h*2246822519&0xffffffff);h^=h>>13;o=o+(h&0xffff)/65535*np.prod(np.where(d,t,1-t),axis=1)
    return o
def hair(b,GX,J):
    e=GX['e'];H=GX['H'];m=b['sex']=='m';s=b['s'];O=[]
    def streak(P,ax=1):v=P-e;a=np.arctan2(v[:,2],v[:,0]+.085);return noise3(np.c_[a*60,v[:,1]*9,np.zeros(len(P))],1.)*.6+noise3(np.c_[a*150,v[:,1]*16,np.zeros(len(P))],1.,3)*.4
    def f(P):
        v=P-e;x,y,z=v[:,0],v[:,1],abs(v[:,2]);d=H(P)-.0055-.0045*streak(P)
        back=np.maximum(x+.112+np.clip(y+.05,0,1)*-.2,(-.088 if m else -.098)-y+.006*noise3(np.c_[v[:,2]*300,z*0,z*0],1.)+z*.12);side=np.maximum(np.maximum(abs(x+.050)-.013-.004*noise3(P,260),(-.012 if m else -.026)-y),.05-z);top=.045-y
        return smax(np.maximum(d,-(H(P)+.003)),smin(smin(back,side,.01),top,.01),.004)
    hs_=lambda P:(np.ones((len(P),3)),np.zeros(len(P)),np.ones(len(P)))
    O.append(dict(name='hair',mat='hair',f=f,lo=[e[0]-.215,e[1]-.115,-.1],hi=[e[0]-.02,e[1]+.08,.1],h=.0036,bones=('head',),col=hs_))
    if m:
        def k(P): # volles Kurzhaar für den Schiedsrichter
            v=P-e;x,y,z=v[:,0],v[:,1],abs(v[:,2]);d=H(P)-.007-.0065*streak(P)-.006*ss(.05,.10,y);line=.060-ss(-.035,-.075,x)*.075-ss(-.10,-.15,x)*.065-ss(.045,.068,z)*.018*ss(-.06,-.03,x)
            return smax(np.maximum(d,-(H(P)+.003)),line-y+.003*noise3(P,300),.006)
        O.append(dict(name='kappe',mat='hair',f=k,lo=[e[0]-.215,e[1]-.115,-.1],hi=[e[0]+.05,e[1]+.15,.1],h=.0036,bones=('head',),col=hs_))
    pp=[e+np.array(q)*[1,1,1] for q in((-.178,-.045,0),(-.236,-.12,0),(-.272,-.22,0),(-.277,-.35,0))];GX['pony']=[] if m else pp[:3];GX['ponyA']=pp
    if not m:
        def g(P):
            d=None
            for i,(r0,r1) in enumerate(((.017,.030),(.030,.026),(.026,.006))):c=cone(P,pp[i],pp[i+1],r0,r1);d=c if d is None else smin(d,c,.02)
            ax=np.interp(-P[:,1],[-p[1] for p in pp],[p[0] for p in pp]);a=np.arctan2(P[:,2],P[:,0]-ax);y=P[:,1]
            t=noise3(np.c_[np.cos(a)*5,np.sin(a)*5,y*5],1.)*.6+noise3(np.c_[np.cos(a)*14,np.sin(a)*14,y*9],1.,5)*.4;d=d-.0095*t+.003
            band=np.linalg.norm(P-(pp[0]*.72+pp[1]*.28),axis=1);return smin(d,1,.001)
        O.append(dict(name='pony',mat='hair',f=g,lo=[pp[3][0]-.05,pp[3][1]-.02,-.05],hi=[pp[0][0]+.03,pp[0][1]+.03,.05],h=.0040,bones=('pony',),col=hs_))
    # Landmarken
    UVv=np.zeros((len(b['P']),2));UVv[b['F'].ravel()]=b['UV'][b['FT'].ravel()];b['UVv']=UVv;bd=np.unique(b['F'][b['G']=='body']);v=b['P'][bd]-e;lp=mask('mpfb_lips.jpg',UVv[bd])>.5;L=v[lp];c=v[abs(v[:,2])<.004]
    n=c[(c[:,1]<-.02)&(c[:,1]>-.065)];n=n[n[:,0].argmax()];ci=abs(L[:,2]).argmax();ch=c[(c[:,1]<-.085)&(c[:,1]>-.135)&(c[:,0]>-.02)];ch=ch[(ch[:,0]*.8-ch[:,1]).argmax()]
    mid=L[(abs(L[:,2])<.004)];r=np.ptp(b['P'][np.unique(b['F'][b['G']=='helper-l-eye'])][:,1])/2;ec=b['P'][np.unique(b['F'][b['G']=='helper-l-eye'])];ec=(ec.max(0)+ec.min(0))/2
    GX['lm']=dict(e=[round(float(q),5) for q in e],eye=[float(ec[0]-e[0]),float(ec[1]-e[1]),float(-ec[2])],r=float(r),nose=[float(q) for q in n],mouth=[float(mid[:,0].max()),float(np.sort(mid[:,1])[len(mid)//2]),0.],corner=[float(L[ci][0]),float(L[ci][1]),float(abs(L[ci][2]))],chin=[float(q) for q in ch],xc=-.085,low=LOW,h=H0,w=W0,breite=float(v[(v[:,1]>-.05)&(v[:,1]<.02)&(v[:,0]>-.05)][:,2].max()));print('  Landmarken',{k:np.round(q,4).tolist() for k,q in GX['lm'].items()});return O
def pony_w(P,GX):
    p=GX['ponyA'];y=P[:,1];a=ss(p[1][1]+.03,p[1][1]-.03,y);c=ss(p[2][1]+.03,p[2][1]-.03,y);return {'pony1':1-a,'pony2':a-a*c,'pony3':a*c}
def headuv(q):th=np.arctan2(q[:,2],q[:,0]+.085);return np.stack([.5-th/W0,(q[:,1]+LOW)/H0],1)
def skin_parts(b,BP,BF,bu,AO,BI,pack4,GX,size,tex,lod):
    e=GX['e'];P=b['P'];W=b['W'];m=b['sex']=='m';F=b['F'][b['G']=='body'];FT=b['FT'][b['G']=='body'];parts=[];rg=np.random.default_rng(5);ao=np.ones(len(P));ao[bu]=AO;N=np.zeros_like(P);N[bu]=sdf.normals(BP,BF);J=b['J']
    # ---------- Kopf
    hd=W['head']+W['neck'];q=P-e;v=(hd[F].max(1)>.02)|((q[F][:,:,0].min(1)>-.16)&(P[F][:,:,1].min(1)>J['neck'][1]-.27*b['s'])&(abs(P[F][:,:,2]).max(1)<.11));f=F[v];ft=FT[v]
    f=bake.tri(f);ft=bake.tri(ft);uv=headuv(q);cu=uv[f];sp=np.ptp(cu[:,:,0],axis=1)>.9;X=[P];Nn=[N];UV=[uv];sr=[np.arange(len(P))];f=f.copy();n=len(P);mp={}
    for t in np.where(sp)[0]:
        for k in range(3):
            i=f[t,k]
            if uv[i,0]>.5:
                if i not in mp:mp[i]=n+len(mp)
                f[t,k]=mp[i]
    if mp:ix=np.array(list(mp));sr.append(ix);X.append(P[ix]);Nn.append(N[ix]);u2=uv[ix].copy();u2[:,0]=-.4;UV.append(u2)
    X=np.concatenate(X);Nn=np.concatenate(Nn);UV=np.concatenate(UV);sr=np.concatenate(sr);uu=np.clip(UV,.0005,.9995)
    si,sw=pack4({k:x[sr] for k,x in W.items()},len(X));mo=[]
    def nn(D):return sdf.normals(P[bu]+D[bu],BF)
    ex=b['X'];names=['blink','shout','pain','focus','freude','trauer','atem','wach']
    for k in names:nd=np.zeros_like(P);nd[bu]=nn(ex[k])-N[bu];mo.append((ex[k][sr],nd[sr]))
    parts.append(dict(name='kopf',mat='skin',P=X,N=Nn,uv=uu,F=f,si=si,sw=sw,morph=mo,mnames=names))
    # Texturraum füllen: äußerste Fläche gewinnt
    S=[2048,1024,2048][lod];C=q[f%len(P)] if False else (X-e);fn=np.cross(C[f[:,1]]-C[f[:,0]],C[f[:,2]]-C[f[:,0]]);cc=C[f].mean(1);rad=np.c_[cc[:,0]+.085,cc[:,1]*0,cc[:,2]];out=((fn*rad).sum(1)>0)&(~sp)&(np.ptp(UV[f][:,:,0],axis=1)<.5);r=np.hypot(cc[:,0]+.085,cc[:,2]);o=np.where(out)[0];o=o[np.argsort(r[o])]
    ids,ba=bake.raster(UV,f[o],S);y,x=np.where(ids>=0);t=o[ids[y,x]];B=np.clip(ba[y,x].astype(float),0,1);B/=B.sum(1)[:,None];at=lambda A:(A[f[t]]*(B[:,:,None] if A.ndim>1 else B)).sum(1)
    p=at(C);nr=at(Nn);nr/=np.linalg.norm(nr,axis=1)[:,None];a=at(ao[sr]);muv=(b['UV'][ft[t]]*B[:,:,None]).sum(1);lip=mask('mpfb_lips.jpg',muv);lid=mask('mpfb_eyelids.jpg',muv);ear=mask('mpfb_ears.jpg',muv)
    gz=np.zeros((48,48));cn=np.zeros((48,48));gi=(np.clip((y+.5)/S*48,0,47.99).astype(int),np.clip((x+.5)/S*48,0,47.99).astype(int));np.add.at(gz,gi,p[:,2]);np.add.at(cn,gi,1);gg=np.where(cn>0,gz/np.maximum(cn,1),0);gg=bake.dilate(gg[...,None].repeat(3,2),cn>0,48)[...,0]
    col=np.ones((len(p),3));h=np.zeros(len(p));lm=GX['lm'];lm['zg']=[round(float(q_),4) for q_ in gg.ravel()];X_,Y_,Z_=p[:,0],p[:,1],p[:,2];az=abs(Z_);ro=np.full(len(p),.50)
    def tint(w,c):nonlocal col;col=col*(1+w[:,None]*(np.array(c)-1))
    bl=lambda x0,y0,z0,rr,sy=1.:np.exp(-(((X_-x0)*.5)**2+((Y_-y0)*sy)**2+(az-z0)**2)/rr**2)
    n1=noise3(p,55);n2=noise3(p,190,2);n3=noise3(p,700,4);n4=noise3(p,1500,7)
    tint(np.ones(len(p)),(1,1,1));col*=(.965+.07*n1+.05*(n2-.5)+.05*(n3-.5))[:,None];col[:,1:]*=(1+.05*(n2-.5))[:,None]
    ny,my,cy=lm['nose'][1],lm['mouth'][1],lm['chin'][1]
    tint(.55*bl(.0,-.038,.043,.022),(1.03,.89,.87));tint(.6*bl(lm['nose'][0],ny,0,.013),(1.04,.84,.82));tint(.35*bl(.02,cy+.014,0,.014),(1.02,.9,.89));tint(ear*.7,(1.03,.80,.76));tint(.25*bl(.02,.055,0,.03,.8),(1.05,1.05,1.03))
    ez=lm['eye'][2];tint(.5*bl(.02,-.0135,ez,.013,1.6),(.90,.80,.84));tint(.45*bl(.02,.011,ez,.012,1.5),(.88,.79,.79));tint(lid*.8,(.90,.76,.74))
    # Lippen
    lw=ss(.10,.85,lip)*(.80+.35*n2);tint(lw,(.90,.77,.75) if m else (.94,.66,.67));ro-=.16*lip;ln=np.sin(Z_*2600+np.sin(Y_*900)*.8);h+=lip*ln*.00005;tint(lip*.25*ss(.2,1,ln),(.88,.85,.86))
    tint(.55*G(Y_,my,.0011)*(az<lm['corner'][2])*(lip>.2),(.45,.35,.35))
    # Bart
    if m:
        be=ss(ny+.012+.02*(n1-.5),ny-.030,Y_)*ss(-.128,-.100,Y_)*ss(-.085,-.040,X_+(Y_+.05)*-.15)*(1-ss(.1,.5,lip));be*=1-.75*bl(.03,-.045,.045,.017);tint(be*.42,(.84,.87,.90));st=ss(.56,.82,noise3(p,3300,9))*(.55+.45*noise3(p,300,12));tint(be*st*.42,(.46,.43,.44));h+=be*st*.00003
    # Poren, Rauheit, Falten
    # Farbzonen: Stirn gelblicher, Wangen und Nase durchblutet, Kinn kühler; dazu kleine Unregelmäßigkeiten
    tint(.5*bl(.02,-.046,.036,.030)*(.6+.8*n2),(1.02,.88,.86));tint(.35*ss(.55,.75,noise3(p,120,21)),(.97,.90,.88));tint(.16*ss(.83,.90,noise3(p,520,23))*(X_>-.06),(.86,.76,.70))
    # Poren: dicht an Nase, Wangen, Stirn; Zellmuster statt Rauschen, damit jede Pore eine kleine Grube ist
    from scipy.spatial import cKDTree
    pz=np.clip(.35+1.0*bl(lm['nose'][0],ny+.004,0,.020)+.75*bl(.02,-.036,.028,.026)+.45*bl(.02,.045,0,.045,.8)+.5*bl(.02,cy+.012,0,.018),0,1.2)*(1-lip)*(X_>-.075)
    for sp_,am in((.00105,.000055),(.00070,.000030)):
        r2=np.random.default_rng(int(sp_*1e6));lo_,hi_=p.min(0),p.max(0);nn_=((hi_-lo_)/sp_).astype(int)+1;vx=np.unique(np.round((p-lo_)/sp_).astype(np.int64)@np.array([1,4096,4096*4096]));cc_=np.c_[vx%4096,vx//4096%4096,vx//(4096*4096)]*sp_+lo_;cc_=cc_+r2.uniform(-.42,.42,cc_.shape)*sp_;dd,ii=cKDTree(cc_).query(p,1,workers=-1);sz_=r2.uniform(.16,.36,len(cc_))[ii]*sp_;pt=np.exp(-(dd/sz_)**2);h-=am*pz*pt;tint(pz*pt*.18,(.88,.78,.74))
    h+=.00004*(n3-.5)
    # feine Falten: Stirn, Krähenfüße, unter den Augen, Nasen-Lippen-Falte
    fo=ss(.030,.040,Y_)*ss(.075,.055,Y_)*ss(.05,.02,az);h-=.00010*fo*ss(.75,1.,np.sin(Y_*760+n1*3.+az*12))*(1 if m else .45)
    kf=bl(.0,.0,ez+.024,.011,1.);h-=.00009*kf*ss(.6,1.,np.sin(np.arctan2(Y_+.001,az-ez-.008)*22+n2*1.2))*(1 if m else .5)
    ue=bl(.02,-.0165,ez,.012,1.7);h-=.00006*ue*ss(.5,1.,np.sin((Y_+.10*(az-ez)**2/.012)*2300+n2*2))
    T=np.exp(-((az)/.022)**2)*ss(-.07,.0,Y_);ro-=.13*T;ro-=.05*bl(.02,-.03,.03,.02);ro+=.05*(n2-.5)
    col*=(.62+.38*np.clip(a,0,1)**np.array([.55,.95,1.0])[:,None].T) if False else np.stack([.72+.28*np.clip(a,0,1)**.8,.65+.35*np.clip(a,0,1)**.9,.63+.37*np.clip(a,0,1)**.9],1)
    # Lidrand
    ey=np.unique(b['F'][np.isin(b['G'],['helper-l-eye','helper-r-eye'])]);EP=P[ey]-e;c0=np.array(lm['eye']);dc=np.linalg.norm(np.c_[X_-c0[0],Y_-c0[1],az-c0[2]],axis=1)-lm['r'];rim=ss(.0022,.0008,dc)*(X_>0);tint(rim*.85,(.42,.30,.28) if m else (.22,.15,.14))
    img=np.ones((S,S,3),np.float32);hm=np.zeros((S,S),np.float32);om=np.ones((S,S,3),np.float32);om[...,1]=.56;om[...,2]=0;img[y,x]=col;hm[y,x]=h;om[y,x,0]=np.clip(a,0,1);om[y,x,1]=ro;M=np.zeros((S,S),bool);M[y,x]=1;img=bake.dilate(img,M,24);om=bake.dilate(om,M,24)
    # Augenbrauen: einzelne Härchen, der Stirnkante des Netzes folgend
    k=8;bs=cv2.resize(img,None,fx=1,fy=1);br=np.zeros((S,S),np.float32);dep=np.full((S,S),-1.);dep[y,x]=X_
    U=lambda z,yy:(( .5-np.arctan2(z,.106)/W0)*S,(yy+LOW)/H0*S);sc=S/1024
    fx=lm['breite'];
    for sg in(-1,1):
        for i in range(2100 if m else 1500):
            t_=rg.random()**.9;z=.0115+t_*.0405;th=(.0046 if m else .0030)*(1-.75*max(0,t_-.45)/.55)*(.75+.25*min(1,t_*6));yy=.0195+(.0045 if m else .0065)*np.sin(min(1,t_*1.12)*2.15)-(.0012 if m else -.0015)+(rg.random()**.8*rg.choice([-1,1]))*th*(1.12 if i%7==0 else .95)
            an=np.radians(72-t_*70)+rg.normal(0,.16);l=(.0056 if m else .0046)*(.65+.6*rg.random());vo=min(1,t_/.16)
            if rg.random()>.30+.70*vo:continue
            z2=z+np.cos(an)*l;y2=yy+np.sin(an)*l*.55;p0=U(sg*z,yy);p1=U(sg*z2,y2);tmp=np.zeros((S,S),np.float32) if False else None
            cv2.line(br,(int(p0[0]*16),int(p0[1]*16)),(int(p1[0]*16),int(p1[1]*16)),float(rg.uniform(.35,.95)*(.55+.45*vo)),1,cv2.LINE_AA,4)
    br=cv2.GaussianBlur(br,(0,0),.30*sc);br*=.98;soft=cv2.GaussianBlur(br,(0,0),2.4*sc)*.50;w=np.clip(np.maximum(br,soft),0,1)[...,None];img=img*(1-w)+img*w*np.array([.17,.135,.125]);hm+=br*.00010;om[...,1]+=.15*w[...,0]
    hb=hm;gx=cv2.Sobel(hb,cv2.CV_32F,1,0,ksize=3)/8*S/(W0*.095)*1.25;gy=cv2.Sobel(hb,cv2.CV_32F,0,1,ksize=3)/8*S/H0*1.25;nm=np.dstack([-gx,-gy,np.ones_like(gx)]);nm/=np.linalg.norm(nm,axis=2)[...,None];tex['skin']=[nm*.5+.5 if False else nm,img*.5,om,M]
    # ---------- Hände, Füße
    g={}
    for S_ in'LR':
        for k_,c_ in(('hand',('hand','farm')),('foot',('foot','toe','shin'))):
            w=sum(W[i+S_] for i in c_);j=J['hand'+S_] if k_=='hand' else J['foot'+S_];ff=F[(w[F].min(1)>.98)];l=(P[ff].mean(1)-j)@GX['d'][S_] if k_=='hand' else -(P[ff].mean(1)[:,1]-j[1]);ff=ff[l>(-.15*b['s'] if k_=='hand' else -.26*b['s'])];cv=GX['cover'][('glove' if k_=='hand' else 'sock')+S_];u=np.unique(ff);c=np.zeros(len(P));c[u]=cv(P[u]);ff=ff[~(c[ff]<-.0018).all(1)];g[k_+S_]=ff
    ms=[];nmz=list(g)
    ftm={tuple(r):i for i,r in enumerate(map(tuple,F))}
    for k_ in nmz:X2,f2,u=sdf.compact(P,g[k_]);ms.append((X2,bake.tri(f2),N[u],u))
    sz=size//2;at2=bake.atlas([z[:3] for z in ms],sz);AL=np.ones((sz,sz,3),np.float32);OR=np.ones((sz,sz,3),np.float32);OR[...,1]=.55;OR[...,2]=0;MM=np.zeros((sz,sz),bool)
    for k_,(X2,f2,n2_,u),(vm,uf,uv2) in zip(nmz,ms,at2):
        ids,ba=bake.raster(uv2,uf,sz);y,x=np.where(ids>=0);t=ids[y,x];B=np.clip(ba[y,x].astype(float),0,1);B/=B.sum(1)[:,None];I=lambda A:(A[uf[t]]*(B[:,:,None] if A.ndim>1 else B)).sum(1);p=I(X2[vm]);a=np.clip(I(ao[u][vm]),0,1);mu=I(b['UVv'][u][vm]);nail=np.maximum(mask('mpfb_fingernails.jpg',mu),mask('mpfb_toenails.jpg',mu));sss=np.clip((mask('sss.png',mu)-.29)*3.2,0,1)
        c=np.ones((len(p),3));c*=(.96+.09*noise3(p,60)+.05*(noise3(p,220,2)-.5)+.05*(noise3(p,900,3)-.5))[:,None];c*=1+sss[:,None]*(np.array([1.03,.78,.76])-1);c*=1+nail[:,None]*(np.array([1.06,.90,.90])-1);c*=np.stack([.72+.28*a**.8,.62+.38*a**.9,.60+.40*a**.9],1);AL[y,x]=c;OR[y,x,0]=a;OR[y,x,1]=.56-.22*nail;MM[y,x]=1
        si,sw=pack4({q_:z[u][vm] for q_,z in W.items()},len(vm));parts.append(dict(name=k_,mat='limb',P=X2[vm],N=n2_[vm],uv=uv2,F=uf,si=si,sw=sw,morph=[]))
    fl=np.zeros((sz,sz,3),np.float32);fl[...,2]=1;tex['limb']=[fl,bake.dilate(AL,MM)*.5,bake.dilate(OR,MM),MM]
    # ---------- Augen
    r=lm['r'];nu,nv=(28,16) if lod!=1 else (18,10)
    for S_,sg in(('L',-1),('R',1)):
        c=np.array([lm['eye'][0],lm['eye'][1],sg*lm['eye'][2]])+e;V=[];
        for j in range(nv+1):
            th=j/nv*np.pi*.62
            for i in range(nu):ph=i/nu*2*np.pi;d=np.array([np.cos(th),np.sin(th)*np.sin(ph),np.sin(th)*np.cos(ph)]);bul=.045*np.exp(-(th/.42)**4);V.append(np.r_[c+d*r*(1+bul),d])
        V=np.array(V);f3=[]
        for j in range(nv):
            for i in range(nu):a_,b_=j*nu+i,j*nu+(i+1)%nu;f3+=[(a_,b_,b_+nu),(a_,b_+nu,a_+nu)]
        f3=np.array(f3);pp=V[:,:3];nq=V[:,3:];
        if (np.cross(pp[f3[nu*4][1]]-pp[f3[nu*4][0]],pp[f3[nu*4][2]]-pp[f3[nu*4][0]])@nq[f3[nu*4][0]])<0:f3=f3[:,::-1]
        uv3=np.stack([.5-nq[:,2]*.5,.5+nq[:,1]*.5],1);si,sw=pack4({'eye'+S_:np.ones(len(pp))},len(pp));parts.append(dict(name='auge'+S_,mat='eye',P=pp,N=nq,uv=uv3,F=f3,si=si,sw=sw,morph=[]))
    # ---------- Wimpern, Zähne, Zunge
    ex=b['X']
    def helper(gs,mat,name,uvf=None,flip=False):
        ff=b['F'][np.isin(b['G'],gs)];X2,f2,u=sdf.compact(P,ff);n_=sdf.normals(X2,f2);si,sw=pack4({'head':np.ones(len(u))},len(u));mo=[]
        for k in names:mo.append((ex[k][u],sdf.normals(X2+ex[k][u],f2)-n_))
        parts.append(dict(name=name,mat=mat,P=X2,N=n_,uv=(uvf(X2) if uvf else np.zeros((len(u),2))),F=bake.tri(f2),si=si,sw=sw,morph=mo,mnames=names))
    def luv(X2):
        w=X2-e;z=abs(w[:,2]);d=np.linalg.norm(np.c_[w[:,0]-c0[0],w[:,1]-c0[1],z-c0[2]],axis=1)-r;return np.stack([np.clip((z-c0[2])/.04+.5,0,1),np.clip((d-d.min())/(np.ptp(d)+1e-9)*np.where(w[:,1]<c0[1]+.001,1.9,1.),0,1)],1)
    helper(['helper-l-eyelashes-1','helper-l-eyelashes-2','helper-r-eyelashes-1','helper-r-eyelashes-2'],'lash','wimpern',luv)
    helper(['helper-upper-teeth','helper-lower-teeth'],'teeth','zaehne');helper(['helper-tongue'],'tongue','zunge')
    return parts
