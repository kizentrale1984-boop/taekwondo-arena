"""Umgebungsverschattung je Punkt mit Strahlen (Blender-Suchbaum)."""
import numpy as np
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
def ao(P,N,scene,dist=.22,n=28,seed=0):
    V=np.concatenate([p for p,f in scene]);o=0;T=[]
    for p,f in scene:T+= (f+o).tolist();o+=len(p)
    b=BVHTree.FromPolygons(V.tolist(),T,epsilon=0.);r=np.random.default_rng(seed);out=np.zeros(len(P));cast=b.ray_cast
    u=np.arange(n)+.5;ph=u*2.399963;c=np.sqrt(1-u/n);s=np.sqrt(u/n);D=np.stack([np.cos(ph)*s,np.sin(ph)*s,c],1)
    a=np.where(abs(N[:,:1])<.8,np.array([[1.,0,0]]),np.array([[0,1.,0]]));t=np.cross(a,N);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;bt=np.cross(N,t);S=P+N*.0025
    for i in range(len(P)):
        rot=r.random()*6.283;cs,sn=np.cos(rot),np.sin(rot);d=D[:,0]*cs-D[:,1]*sn;e=D[:,0]*sn+D[:,1]*cs;R=d[:,None]*t[i]+e[:,None]*bt[i]+D[:,2:]*N[i];o=Vector(S[i]);k=0.
        for q in R.tolist():
            h=cast(o,q,dist)[3]
            if h is not None:k+=1-(h/dist)**.8*.85
        out[i]=1-k/n
    return out
