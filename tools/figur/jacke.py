import numpy as np,sdf,skin
from sdf import *
from scipy.spatial import cKDTree
from hose import cut
class Torso:
    """Abstand zum geglätteten Rumpf (ohne Arme, Kopf, Beine)"""
    def __init__(s,b,smooth=10):
        F=b['F'][b['G']=='body'];W=b['W'];arm=sum(W[k+S] for k in('uarm','farm','hand','hElbow') for S in'LR')+W['head'];leg=sum(W[k+S] for k in('shin','foot','toe','hKnee') for S in'LR')
        keep=((arm+leg)[F].max(1)<.35);P,F,u=compact(b['P'],F[keep]);L=laplace(F,len(P));P=P.copy()
        for _ in range(smooth):P=P*.5+.5*(L@P)
        N=normals(P,F);C=P[F].mean(1);n=N[F].mean(1);s.P=np.concatenate([P,C]);s.N=np.concatenate([N,n]);s.N/=np.linalg.norm(s.N,axis=1)[:,None];s.T=cKDTree(s.P)
    def __call__(s,P):
        d,i=s.T.query(P,6);w=1/(d+.006)**3;w/=w.sum(1)[:,None];v=P[:,None]-s.P[i];return ((v*s.N[i]).sum(2)*w).sum(1)
def make(b,h=.0085):
    J=b['J'];s=b['s'];m=b['sex']=='m';f=1 if m else .88;T=Torso(b);yb=J['hips'][1]+.02*s;nk=J['neck']
    d={S:nz(J['hand'+S]-J['uarm'+S]) for S in'LR'}
    def sk(P): # Schoß
        t=clamp((yb+.02-P[:,1])/(.24*s),0,1);rx=(.142+t*.06)*f;rz=(.170+t*.062)*(1 if m else 1.02);q=np.hypot((P[:,0]+.015)/rx,P[:,2]/rz);return smax((q-1)*np.minimum(rx,rz),P[:,1]-yb-.004,.012)
    def D(P):
        t=T(P)-.016
        t=smax(t,np.minimum(abs(P[:,2])-J['uarmR'][2]-.008,P[:,1]-J['uarmR'][1]+.2*s),.02)
        t=smax(t,yb-.03-P[:,1],.01);o=smin(t,sk(P),.03)
        for S in'LR':
            a,e,w=J['uarm'+S],J['farm'+S],J['hand'+S];c=smin(cone(P,a-d[S]*.02,e,.086*f,.069*f),cone(P,e,w+d[S]*.03,.069*f,.054*f),.03);o=smin(o,c,.05)
        return o
    zr=abs(J['handR'][2])+.06;P,F=nets(D,[-.3,J['hips'][1]-.32*s,-zr],[.3,nk[1]+.02,zr],h)
    # Halsloch mit V-Ausschnitt, Ärmelende, Saum, Seitenschlitze
    yv=nk[1]-.235*s
    def cf(p):
        o=J['hips'][1]-.255*s-p[:,1]
        for S in'LR':o=np.maximum(o,np.minimum((p-(J['hand'+S]-d[S]*.035))@d[S],abs(p[:,2])-.3))
        vw=.004+clamp((p[:,1]-yv)/(.2*s),0,1)*.062;front=np.minimum(vw-abs(p[:,2]),p[:,0]-.02);front=np.minimum(front,p[:,1]-yv)
        ring=.074*(1 if m else .92)-np.hypot((p[:,0]-(nk[0]-.012)-(nk[1]-p[:,1])*.25)*.95,p[:,2]);ring=np.minimum(ring,p[:,1]-nk[1]+.13)
        slit=np.minimum(np.minimum(.007-abs(p[:,0]+.015),(yb-.07*s-p[:,1])*.5),.3-abs(p[:,2]))
        return np.maximum(np.maximum(o,slit),np.maximum(front,ring))
    P,F=cut(P,F,cf);return P,F,dict(T=T,T2=Torso(b,45),D=D,yb=yb,yv=yv,d=d)
nz=lambda v:v/np.linalg.norm(v)
