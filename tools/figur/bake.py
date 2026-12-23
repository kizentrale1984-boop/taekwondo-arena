"""Netze verkleinern, abwickeln und Feinheiten in Texturen übertragen."""
import numpy as np,numba as nb,xatlas,fast_simplification as fs,cv2
from scipy.spatial import cKDTree
import sdf
def tri(F):return F if F.shape[1]==3 else np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]])
def simplify(P,F,n,agg=3):
    F=tri(F)
    if n>=len(F):return P.copy(),F.copy()
    p,f=fs.simplify(P.astype('f'),F.astype(np.int32),target_count=int(n),agg=agg);p=p.astype(float);f=f.astype(int)
    a=np.linalg.norm(np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]),axis=1);p,f,_=sdf.compact(p,f[a>1e-10]);return p,f
def bary(P,F,Q,k=12,Qn=None):
    """nächster Punkt auf einem Dreiecksnetz: Dreieck und Gewichte"""
    C=P[F].mean(1);_,i=cKDTree(C).query(Q,k);best=np.full(len(Q),1e9);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12;T=np.zeros(len(Q),int);B=np.zeros((len(Q),3))
    for j in range(k):
        f=F[i[:,j]];a,b,c=P[f[:,0]],P[f[:,1]],P[f[:,2]];v0=b-a;v1=c-a;v2=Q-a;d00=(v0*v0).sum(1);d01=(v0*v1).sum(1);d11=(v1*v1).sum(1);d20=(v2*v0).sum(1);d21=(v2*v1).sum(1);D=np.maximum(d00*d11-d01*d01,1e-18);v=(d11*d20-d01*d21)/D;w=(d00*d21-d01*d20)/D;b3=np.clip(np.stack([1-v-w,v,w],1),0,1);b3/=b3.sum(1)[:,None];p=(P[f]*b3[:,:,None]).sum(1);d=((p-Q)**2).sum(1)+(0 if Qn is None else np.where((fn[i[:,j]]*Qn).sum(1)<.1,1.,0));o=d<best;best[o]=d[o];T[o]=i[o,j];B[o]=b3[o]
    return T,B
def smp(A,F,TB):t,b=TB;return (A[F[t]]*(b[:,:,None] if A.ndim>1 else b)).sum(1)
def atlas(meshes,size,pad=3,weights=None):
    """meshes: [(P,F,N)] -> je Netz (vmap,F,uv)"""
    at=xatlas.Atlas()
    for i,(P,F,N) in enumerate(meshes):
        k=1 if weights is None else weights[i];at.add_mesh((P*k).astype('f'),F.astype(np.uint32),N.astype('f'))
    co=xatlas.ChartOptions();co.max_cost=3.;co.max_iterations=2;co.normal_deviation_weight=1.2;po=xatlas.PackOptions();po.padding=pad;po.resolution=size;po.bilinear=True;po.create_image=False
    # Dichte so wählen, dass alles in ein Bild passt
    A=sum(np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1).sum()/2*(1 if weights is None else weights[i])**2 for i,(P,F,N) in enumerate(meshes));t=np.sqrt(size*size*.74/A)
    for _ in range(14):
        po.texels_per_unit=float(t);at.generate(co,po)
        if at.atlas_count==1:break
        t*=.95
    out=[]
    for i in range(len(meshes)):v,f,uv=at[i];out.append((v.astype(int),f.astype(int),uv.astype(float)*np.array([at.width/size,at.height/size]) if True else uv))
    print('  atlas',at.width,at.height,'dichte px/cm',round(t/100,1),'seiten',at.atlas_count);return out
@nb.njit(cache=True)
def _ras(uv,F,size,ids,ba,base,r):
    for t in range(len(F)):
        a,b,c=F[t];ax,ay=uv[a]*size-.5;bx,by=uv[b]*size-.5;cx,cy=uv[c]*size-.5
        d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
        if abs(d)<1e-12:continue
        for y in range(max(0,int(np.floor(min(ay,by,cy)-r))),min(size-1,int(np.ceil(max(ay,by,cy)+r)))+1):
            for x in range(max(0,int(np.floor(min(ax,bx,cx)-r))),min(size-1,int(np.ceil(max(ax,bx,cx)+r)))+1):
                v=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/d;w=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/d;u=1-v-w
                m=min(u,v,w)
                if m>=-1e-4:ids[y,x]=base+t;ba[y,x,0]=u;ba[y,x,1]=v;ba[y,x,2]=w
def raster(uv,F,size,ids=None,ba=None,base=0):
    if ids is None:ids=np.full((size,size),-1,np.int32);ba=np.zeros((size,size,3),np.float32)
    _ras(uv,F,size,ids,ba,base,1.);return ids,ba
def tangent(P,N,uv,F,t):
    """dieselbe Rechnung wie im three.js-Shader (Kotangenten-Rahmen)"""
    f=F[t];e1=P[f[:,1]]-P[f[:,0]];e2=P[f[:,2]]-P[f[:,0]];u1=uv[f[:,1]]-uv[f[:,0]];u2=uv[f[:,2]]-uv[f[:,0]]
    q1p=np.cross(e2,N);q0p=np.cross(N,e1);T=q1p*u1[:,:1]+q0p*u2[:,:1];B=q1p*u1[:,1:]+q0p*u2[:,1:];d=np.maximum((T*T).sum(1),(B*B).sum(1));s=np.sign((np.cross(e1,e2)*N).sum(1));k=s/np.sqrt(np.maximum(d,1e-20));return T*k[:,None],B*k[:,None]
def encode(T,B,N,n):
    M=np.stack([T,B,N],2);x=np.linalg.solve(M+np.eye(3)*1e-9,n[:,:,None])[:,:,0];x[:,2]=np.maximum(x[:,2],.12);x/=np.linalg.norm(x,axis=1)[:,None];return x
def dilate(img,mask,n=12):
    img=img.astype(np.float32);m=mask.astype(np.float32)
    k=np.ones((3,3),np.float32)
    for _ in range(n):
        a=cv2.filter2D(img*m[...,None],-1,k,borderType=cv2.BORDER_CONSTANT);w=cv2.filter2D(m,-1,k,borderType=cv2.BORDER_CONSTANT);o=(m<.5)&(w>.5);img[o]=a[o]/w[o][:,None];m[o]=1
    return img
