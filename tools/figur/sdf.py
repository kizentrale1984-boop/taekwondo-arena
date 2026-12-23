"""Formen aus Abstandsfunktionen und ihre Umwandlung in Netze."""
import numpy as np,numba as nb
clamp=np.clip
def ss(a,b,x):x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)
def smin(a,b,k):h=np.maximum(k-abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k):return -smin(-a,-b,k)
def cone(P,a,b,ra,rb):
    a=np.asarray(a,float);b=np.asarray(b,float);ba=b-a;v=P-a;h=clamp(v@ba/(ba@ba),0,1);return np.linalg.norm(v-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def ell(P,c,r):
    r=np.asarray(r,float);v=P-np.asarray(c,float);k0=np.linalg.norm(v/r,axis=-1);k1=np.linalg.norm(v/r**2,axis=-1);return np.where(k1<1e-6,-r.min(),k0*(k0-1)/np.maximum(k1,1e-9))
def box(P,c,r,R=None,rd=.004):
    v=P-np.asarray(c,float)
    if R is not None:v=v@R
    q=abs(v)-np.asarray(r,float);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-rd
@nb.njit(cache=True)
def _nets(g,lo,h):
    nx,ny,nz=g.shape;vid=-np.ones((nx,ny,nz),np.int32);P=[];I=[]
    for i in range(nx-1):
        for j in range(ny-1):
            for k in range(nz-1):
                x=y=z=0.;c=0
                for a in range(8):
                    for b in range(3):
                        e=a|(1<<b)
                        if e==a:continue
                        va=g[i+(a&1),j+(a>>1&1),k+(a>>2&1)];ve=g[i+(e&1),j+(e>>1&1),k+(e>>2&1)]
                        if (va<0)!=(ve<0):
                            t=va/(va-ve);p=[float(a&1),float(a>>1&1),float(a>>2&1)];p[b]+=t;x+=p[0];y+=p[1];z+=p[2];c+=1
                if c:
                    vid[i,j,k]=len(P);P.append((lo[0]+(i+x/c)*h,lo[1]+(j+y/c)*h,lo[2]+(k+z/c)*h))
    for i in range(1,nx-1):
        for j in range(1,ny-1):
            for k in range(1,nz-1):
                s=g[i,j,k]<0
                for ax in range(3):
                    if ax==0:q=g[i+1,j,k]<0;a,b,c,d=vid[i,j-1,k-1],vid[i,j,k-1],vid[i,j,k],vid[i,j-1,k]
                    elif ax==1:q=g[i,j+1,k]<0;a,b,c,d=vid[i-1,j,k-1],vid[i-1,j,k],vid[i,j,k],vid[i,j,k-1]
                    else:q=g[i,j,k+1]<0;a,b,c,d=vid[i-1,j-1,k],vid[i,j-1,k],vid[i,j,k],vid[i-1,j,k]
                    if s!=q and min(a,b,c,d)>=0:
                        if s:I.append((a,b,c,d))
                        else:I.append((a,d,c,b))
    return P,I
def grid(lo,hi,h):
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];return np.stack(np.meshgrid(*ax,indexing='ij'),-1)
def nets(f,lo,hi,h,project=2):
    """f: Funktion Nx3 -> Abstand"""
    n=[int(np.ceil((u-l)/h))+1 for l,u in zip(lo,hi)];st=4;lo=np.array(lo,float)
    def ev(P):return np.concatenate([f(P[i:i+200000]) for i in range(0,len(P),200000)]) if len(P) else np.zeros(0)
    cn=[(k+st-1)//st for k in n];ci=np.stack(np.meshgrid(*[np.arange(k) for k in cn],indexing='ij'),-1).reshape(-1,3);cd=ev(lo+(ci*st+(st-1)/2)*h);g=np.repeat(np.repeat(np.repeat(cd.reshape(cn),st,0),st,1),st,2)[:n[0],:n[1],:n[2]].astype(np.float32)
    near=ci[abs(cd)<h*st*1.6+.022];of=np.stack(np.meshgrid(*[np.arange(st)]*3,indexing='ij'),-1).reshape(-1,3);J=(near[:,None]*st+of).reshape(-1,3);J=J[(J<n).all(1)];v=np.empty(len(J),np.float32)
    for i in range(0,len(J),200000):v[i:i+200000]=f(lo+J[i:i+200000]*h)
    g[J[:,0],J[:,1],J[:,2]]=v;P,I=_nets(g,np.array(lo,float),h);P=np.array(P);I=np.array(I)
    for _ in range(project):
        e=h*.3;gr=np.stack([f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e) for i in range(3)],1);l=np.linalg.norm(gr,axis=1);d=f(P);P=P-gr/np.maximum(l,1e-9)[:,None]*clamp(d/np.maximum(l/(2*e),.5),-h*.5,h*.5)[:,None]
    return P,I
def grad(f,P,e=1e-3):
    g=np.stack([f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e) for i in range(3)],1);return g/np.maximum(np.linalg.norm(g,axis=1),1e-9)[:,None]
def compact(P,F,*a):
    u,inv=np.unique(F,return_inverse=True);return (P[u],inv.reshape(F.shape),u)
def edges(F):
    n=F.shape[1];E=np.concatenate([F[:,[i,(i+1)%n]] for i in range(n)]);E.sort(1);return np.unique(E,axis=0,return_counts=True)
def laplace(F,n):
    import scipy.sparse as sp
    E,_=edges(F);A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n));A=(A+A.T).tocsr();d=np.asarray(A.sum(1)).ravel();return sp.diags(1/np.maximum(d,1))@A
def normals(P,F):
    N=np.zeros_like(P);n=np.cross(P[F[:,2]]-P[F[:,0]],P[F[:,-1]]-P[F[:,1]])
    for i in range(F.shape[1]):np.add.at(N,F[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
