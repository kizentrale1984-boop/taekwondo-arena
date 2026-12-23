"""Skelett bewegen: Vorwärts- und Rückwärtsrechnung der Haut (LBS), Gewichte übertragen."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
import sdf
PAR={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
for S in'LR':PAR|={'clav'+S:'chest','uarm'+S:'clav'+S,'farm'+S:'uarm'+S,'hand'+S:'farm'+S,'thigh'+S:'hips','shin'+S:'thigh'+S,'foot'+S:'shin'+S,'toe'+S:'foot'+S}
HELP={}
for S in'LR':HELP|={'hShoulder'+S:('clav'+S,'uarm'+S,'uarm'+S),'hElbow'+S:('uarm'+S,'farm'+S,'farm'+S),'hHip'+S:('hips','thigh'+S,'thigh'+S),'hKnee'+S:('thigh'+S,'shin'+S,'shin'+S)}
ORDER=list(PAR)+list(HELP)
def fk(J,rot,root=np.zeros(3)):
    """rot: Drehung je Knochen im Weltsystem relativ zum Elternteil"""
    G={};M={}
    for b,p in PAR.items():
        r=rot.get(b,Ro.identity());G[b]=(G[p]*r) if p else r
        x=np.eye(4);x[:3,:3]=G[b].as_matrix();pos=(M[p]@np.r_[J[b],1])[:3] if p else J[b]+root;x[:3,3]=pos-x[:3,:3]@J[b];M[b]=x
    for h,(a,b,j) in HELP.items():
        g=Ro.from_quat(Ro.concatenate([G[a],G[b]]).mean().as_quat());x=np.eye(4);x[:3,:3]=g.as_matrix();pos=(M[b]@np.r_[J[j],1])[:3];x[:3,3]=pos-x[:3,:3]@J[j];M[h]=x
    return M
def blend(M,W):return sum(W[b][:,None,None]*M[b] for b in M if b in W and W[b].any())
def lbs(P,M,W):A=blend(M,W);return np.einsum('nij,nj->ni',A,np.c_[P,np.ones(len(P))])[:,:3]
def unlbs(P,M,W):A=np.linalg.inv(blend(M,W));return np.einsum('nij,nj->ni',A,np.c_[P,np.ones(len(P))])[:,:3]
def norm(W):
    t=sum(W.values());return{k:v/np.maximum(t,1e-9) for k,v in W.items()}
def transfer(P,F,BP,BW,k=6,smooth=12,lam=.6):
    """Gewichte vom Körper auf Kleidung übertragen und glätten"""
    d,i=cKDTree(BP).query(P,k);w=1/(d+.004)**2;w/=w.sum(1)[:,None];L=sdf.laplace(F,len(P));O={}
    for b,x in BW.items():
        v=(x[i]*w).sum(1)
        for _ in range(smooth):v=v*(1-lam)+lam*(L@v)
        O[b]=v
    return norm(O)
