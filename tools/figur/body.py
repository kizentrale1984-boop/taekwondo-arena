"""Grundkörper in Spielhaltung: Skelett, Gewichte, Fäuste, Gesichtsausdrücke."""
import numpy as np,mh
from scipy.spatial.transform import Rotation as Ro
nz=lambda v:v/np.linalg.norm(v)
def between(a,b):
    a=nz(a);b=nz(b);c=np.cross(a,b);s=np.linalg.norm(c);return Ro.from_rotvec(c/s*np.arctan2(s,a@b) if s>1e-9 else np.zeros(3))
SHAPE={'m':dict(muscle=.86,weight=.5,asian=.45,H=1.80),'f':dict(muscle=.66,weight=.44,asian=.45,H=1.70)}
FACE={'m':{'head/head-square':.25,'chin/chin-prominent-incr':.25,'chin/chin-bones-incr':.3,'eyes/{}-eye-scale-incr':.12,'eyebrows/eyebrows-trans-down':.2,'neck/neck-scale-horiz-incr':.35,'mouth/mouth-scale-horiz-incr':.15,'nose/nose-hump-incr':.15,'cheek/{}-cheek-bones-incr':.3,'head/head-fat-decr':.25,'head/head-age-decr':.1},
 'f':{'head/head-oval':.3,'eyes/{}-eye-scale-incr':.3,'mouth/mouth-lowerlip-volume-incr':.3,'mouth/mouth-upperlip-volume-incr':.2,'cheek/{}-cheek-bones-incr':.3,'chin/chin-width-decr':.25,'nose/nose-volume-decr':.2,'nose/nose-point-up':.15}}
MAP={'root':'hips','pelvis':'hips','spine05':'hips','spine04':'spine','spine03':'spine','spine02':'chest','spine01':'chest','breast':'chest','neck01':'neck','neck02':'neck','neck03':'neck','clavicle':'clav','shoulder01':'clav','upperarm01':'uarm','upperarm02':'uarm','lowerarm01':'farm','lowerarm02':'farm','wrist':'hand','metacarpal':'hand','finger':'hand','upperleg01':'thigh','upperleg02':'thigh','lowerleg01':'shin','lowerleg02':'shin','foot':'foot','toe':'toe'}
def build(sex):
    V,UV,F,FT,G=mh.base();V=V.copy();sp=SHAPE[sex]
    mh.macro(V,sex,sp['muscle'],sp['weight'],sp['asian'])
    for k,w in FACE[sex].items():
        for s in(('l','r') if '{}' in k else('',)):mh.apply(V,k.format(s),w)
    body=np.unique(F[G=='body'])
    ex={}
    def expr(n,d):
        X=np.zeros_like(V)
        for k,w in d.items():mh.apply(X,'expression/units/caucasian/'+k,w)
        ex[n]=X
    E=lambda s,w:{s.replace('*','left'):w,s.replace('*','right'):w}
    expr('blink',E('eye-*-closure',1))
    expr('shout',{'mouth-open':1.,'mouth-depression-retraction':.35,'mouth-upward-retraction':.3,**E('eyebrows-*-down',.9),**E('nose-*-elevation',.5),**E('eye-*-slit',.25)})
    expr('pain',{'mouth-retraction':.8,'mouth-open':.22,'mouth-part-later':.3,**E('eye-*-closure',.75),**E('eyebrows-*-down',1.),**E('nose-*-elevation',.6)})
    expr('focus',{**E('eyebrows-*-down',.8),**E('eye-*-slit',.35),'mouth-compression':.35})
    # Gefühle für Einlauf, Pause, Sieg und Niederlage, dazu Atmen mit offenem Mund und wache Augen
    expr('freude',{'mouth-corner-puller':1.,'mouth-part-later':.35,**E('eye-*-slit',.30),**E('nose-*-elevation',.12),**E('eyebrows-*-extern-up',.25)})
    expr('trauer',{'mouth-depression':.75,'mouth-compression':.2,**E('eyebrows-*-inner-up',.9),**E('eye-*-slit',.3)})
    expr('atem',{'mouth-open':.20,'mouth-protusion':.35,**E('nose-*-dilatation',1.),**E('eyebrows-*-inner-up',.2)})
    expr('wach',{**E('eyebrows-*-up',.45),**E('eye-*-opened-up',.55)})
    sc=sp['H']/(V[body][:,1].max()-V[body][:,1].min())
    # Pose: Drehungen je Knochen, vom Rumpf nach außen
    P=mh.toGame(V)*sc;ex={k:mh.toGame(x)*sc for k,x in ex.items()}
    B=mh.SK['bones'];hd={b:P[mh.SK['joints'][B[b]['head']]].mean(0) for b in B};tl={b:P[mh.SK['joints'][B[b]['tail']]].mean(0) for b in B}
    rot={}
    for S,q in(('L',-1),('R',1)):
        n=lambda b:b+'.'+S
        hip,kn,an=hd[n('upperleg01')],hd[n('lowerleg01')],hd[n('foot')];l1=np.linalg.norm(kn-hip);l2=np.linalg.norm(an-kn)
        dz=.018*sc*10/1.06;t1=nz(np.array([.012,-l1,q*.012]));t2=nz(np.array([-.028,-l2,q*.016]))
        r1=between(kn-hip,t1);rot[n('upperleg01')]=r1
        r2=between(r1.apply(an-kn),t2);rot[n('lowerleg01')]=r2
        f=(r2*r1).apply(hd[n('toe2-1')]-an);y=np.arctan2(f[2],f[0]);ry=Ro.from_rotvec([0,y,0])
        rot[n('foot')]=ry
        sh,el,wr=hd[n('upperarm01')],hd[n('lowerarm01')],hd[n('wrist')];d=np.array([0,-np.cos(.72),q*np.sin(.72)])
        a1=between(el-sh,d);a2=between(a1.apply(wr-el),d);rot[n('upperarm01')]=a1;rot[n('lowerarm01')]=a2
        ar=a2*a1;hdir=ar.apply(hd[n('finger3-1')]-wr);a3=between(hdir,d);rot[n('wrist')]=a3;hr=a3*ar
        # Handrücken-Ausrichtung: Daumen nach vorn
        side=hr.apply(hd[n('finger2-1')]-hd[n('finger5-1')]);side-=d*(side@d);side=nz(side);w=np.array([1.,0,0]);tw=np.arctan2(np.cross(side,w)@d,side@w)
        rot[n('wrist')]=Ro.from_rotvec(d*tw*.5)*a3;rot[n('lowerarm02')]=Ro.from_rotvec(d*tw*.5);hr=Ro.from_rotvec(d*tw)*hr
        # Faust: Finger zur Handfläche rollen, Daumen quer davor
        pn=-np.array([0,np.sin(.72),q*np.cos(.72)]);x=np.array([1.,0,0])
        for i,ag in{2:(62,76,38),3:(66,76,38),4:(68,76,38),5:(70,74,38)}.items():
            fd=hr.apply(nz(hd[n(f'finger{i}-2')]-hd[n(f'finger{i}-1')]));ax=nz(np.cross(d,pn));fx=between(fd,nz(fd-x*fd[0]+x*{2:-.12,3:-.03,4:.05,5:.13}[i]))
            for k,g in enumerate(ag):rot[n(f'finger{i}-{k+1}')]=Ro.from_rotvec(ax*np.radians(g))*(fx if k==0 else Ro.identity())
        cur=hr
        for k,t in((1,d*.72+x*.42+pn*.5),(2,d*.5-x*.35+pn*.7),(3,d*.2-x*.95+pn*.22)):
            sg=(hd[n(f'finger1-{k+1}')] if k<3 else tl[n('finger1-3')])-hd[n(f'finger1-{k}')];r=between(cur.apply(sg),t);rot[n(f'finger1-{k}')]=r;cur=r*cur
    M={}
    def mat(b):
        if b in M:return M[b]
        p=B[b]['parent'];A=mat(p) if p else np.eye(4);A=A.copy()
        if b in rot:
            c=A[:3,:3]@hd[b]+A[:3,3];r=rot[b].as_matrix();X=np.eye(4);X[:3,:3]=r;X[:3,3]=c-r@c;A=X@A
        M[b]=A;return A
    W={b:mh.weights(b,len(P)) for b in B};tot=sum(W.values());nw=tot<1e-6
    Q=np.zeros_like(P);H=np.c_[P,np.ones(len(P))];X={k:np.zeros_like(x) for k,x in ex.items()}
    for b in B:
        w=W[b]/np.maximum(tot,1e-6)
        if b=='head':w=w+nw
        if not w.any():continue
        m=mat(b);Q+=(H@m.T)[:,:3]*w[:,None]
        for k in ex:X[k]+=(ex[k]@m[:3,:3].T)*w[:,None]
    J0={b:(mat(b)@np.r_[hd[b],1])[:3] for b in B};T0={b:(mat(b)@np.r_[tl[b],1])[:3] for b in B}
    f=Q[body][:,1].min();mv=np.array([-J0['spine03'][0]-.012,-f,0]);Q+=mv
    for d in(J0,T0):
        for b in d:d[b]=d[b]+mv
    # Skelett des Spiels
    J={'hips':[-.004,J0['upperleg01.L'][1]+.04,0],'spine':J0['spine04'],'chest':J0['spine02'],'neck':J0['neck01'],'head':J0['head']}
    for S,q in(('L',-1),('R',1)):
        g=lambda b:J0[b+'.'+S]
        J['clav'+S]=g('clavicle');J['uarm'+S]=g('upperarm01');J['farm'+S]=g('lowerarm01');J['hand'+S]=g('wrist');J['handEnd'+S]=J0['finger3-1.'+S];J['thigh'+S]=g('upperleg01');J['shin'+S]=g('lowerleg01');J['foot'+S]=g('foot');J['toe'+S]=np.array([J0['toe2-1.'+S][0],max(.016,J0['toe2-1.'+S][1]),J0['toe2-1.'+S][2]])
    J={k:np.array(v,float) for k,v in J.items()}
    w={}
    for b in B:
        k,_,S=b.partition('.')
        t=next((v for a,v in MAP.items() if k.startswith(a)),'head');t=t+(S if t in('clav','uarm','farm','hand','thigh','shin','foot','toe') else '')
        w[t]=w.get(t,0)+W[b]/np.maximum(tot,1e-6)
    w['head']=w['head']+nw
    for S in'LR':
        for a,b,h in(('hips','thigh'+S,'hHip'+S),('thigh'+S,'shin'+S,'hKnee'+S),('clav'+S,'uarm'+S,'hShoulder'+S),('uarm'+S,'farm'+S,'hElbow'+S)):
            m=np.minimum(w[a],w[b]);w[a]=w[a]-m;w[b]=w[b]-m;w[h]=2*m
    eye={S:Q[mh.SK['joints'][B['eye.'+S]['head']]].mean(0) for S in'LR'}
    return dict(sex=sex,P=Q,F=F,FT=FT,UV=UV,G=G,J=J,W=w,X=X,eye=eye,s=sp['H']/1.8,mhJ=J0,mhT=T0,mhW={b:W[b]/np.maximum(tot,1e-6) for b in B})
