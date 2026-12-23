"""Stoffsimulation: Kleidung fällt über den Körper, der sich in Kampfhaltung bewegt (Kern in cloth.c)."""
import numpy as np,ctypes,sdf,os,subprocess
from scipy.spatial import cKDTree
_so='/tmp/cloth.so';_c=os.path.join(os.path.dirname(os.path.abspath(__file__)),'cloth.c')
if not os.path.exists(_so) or os.path.getmtime(_so)<os.path.getmtime(_c):subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC',_c,'-o',_so])
L_=ctypes.CDLL(_so);p=lambda a:a.ctypes.data_as(ctypes.c_void_p);F=ctypes.c_float
def bends(Q):
    E={}
    for q in Q:
        k=len(q)
        for i in range(k):
            e=(min(q[i],q[(i+1)%k]),max(q[i],q[(i+1)%k]));E.setdefault(e,[]).append((q[(i-1)%k],q[(i+2)%k],q[i]))
    B=[]
    for e,l in E.items():
        if len(l)==2:
            a,b=l
            if a[2]==b[2]:B+=[(a[0],b[0]),(a[1],b[1])]
            else:B+=[(a[0],b[1]),(a[1],b[0])]
    return np.array([x for x in B if x[0]!=x[1]])
def sim(V,Q,pin,bodyF,anim,frames=30,settle=60,grow=1.03,growY=None,thick=.006,mu=.5,sub=24,g=9.81,cs=2e-7,cb=3e-5,selfr=.0065,damp=1.5,rho=.22,seed=1,rest=None,tether=()):
    """anim(k)->(Stoffbasis, Körper); grow: Stoffzugabe"""
    n=len(V);R0=V if rest is None else rest
    E,_=sdf.edges(Q);D=np.concatenate([Q[:,[0,2]],Q[:,[1,3]]]);B=bends(Q);l=lambda e:np.linalg.norm(R0[e[:,0]]-R0[e[:,1]],axis=1)
    def gr(e):
        if growY is None:return grow
        return grow+(growY(.5*(R0[e[:,0]]+R0[e[:,1]]))-grow)*(abs(R0[e[:,0]]-R0[e[:,1]])[:,1]/np.maximum(l(e),1e-9))**2
    kd=cKDTree(R0);LR=[]
    for off in tether:
        dd,j=kd.query(R0+np.asarray(off,float));o=(dd<.02)&(j!=np.arange(n));LR.append(np.c_[np.arange(n)[o],j[o]])
    LR=np.concatenate(LR) if LR else np.zeros((0,2),int)
    rg=np.random.default_rng(seed)
    al=np.concatenate([E,D,B,LR]).astype(np.int32);ln=np.concatenate([l(E)*gr(E),l(D)*gr(D),l(B)*gr(B),l(LR)*gr(LR)]).astype('f')
    a=l(E).mean()**2*rho
    c=np.concatenate([np.full(len(E),cs/a*a),np.full(len(D),cs*8),np.full(len(B),cb),np.zeros(len(LR))]).astype('f')*1.0
    o=rg.permutation(len(al));al=al[o].copy();ln=ln[o].copy();c=c[o].copy();lim=np.concatenate([np.zeros(len(E)+len(D)+len(B)),-np.ones(len(LR))]).astype('f')[o].copy()
    w=np.where(pin>=.999,0,1/a).astype('f');c=c/ a*a
    # nahe Nachbarn von der Selbstkollision ausnehmen
    nb=48;T=cKDTree(R0);_,I=T.query(R0,nb,distance_upper_bound=selfr*2.6);NB=np.where(I>=n,-1,I).astype(np.int32).copy()
    cv,bv=anim(0);x=cv.astype('f').copy();v=np.zeros_like(x);prev=(cv.astype('f'),bv.astype('f'))
    def tris(bv):return bv
    for k in range(1,frames+settle+1):
        t=min(1,k/frames);t=t*t*(3-2*t);cv,bv=anim(t) if k<=frames+1 else(cv,bv)
        # Körperproben: Punkte und Flächenmitten
        def smp(b):return np.concatenate([b,b[bodyF].mean(1),*[.5*(b[bodyF[:,i]]+b[bodyF[:,(i+1)%4]]) for i in(0,1)]])
        N=sdf.normals(bv,bodyF);sn=np.concatenate([N,N[bodyF].mean(1),*[.5*(N[bodyF[:,i]]+N[bodyF[:,(i+1)%4]]) for i in(0,1)]]);sn/=np.linalg.norm(sn,axis=1)[:,None]
        s0,s1=smp(prev[1]).astype('f'),smp(bv).astype('f');_,I=cKDTree(s1).query(x,3);C=I.astype(np.int32).copy()
        c1=cv.astype('f').copy();sn=sn.astype('f').copy()
        L_.step(n,p(x),p(v),p(w),len(al),p(al),p(ln),p(c),p(lim),3,p(C),p(s0),p(s1),p(sn),F(thick),F(mu),p(prev[0]),p(c1),p(pin.astype('f').copy()),sub,F(1/30),F(g),F(damp if k<frames+settle*.6 else damp*4),F(selfr),nb,p(NB),None)
        prev=(c1,bv.astype('f'))
        if not np.isfinite(x).all():raise SystemExit('instabil bei %d'%k)
    return x.astype(float)
