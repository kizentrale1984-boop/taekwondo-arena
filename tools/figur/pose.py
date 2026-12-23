import numpy as np,skin
from skin import Ro
from body import between
R=lambda ax,d:Ro.from_rotvec(np.radians(d)*np.array(ax,float))
def legs(kneeL,hipL,kneeR,hipR,out=6):
    r={}
    for S,q,k,h in(('L',-1,kneeL,hipL),('R',1,kneeR,hipR)):r|={'thigh'+S:R([0,0,1],h)*R([1,0,0],-out*q),'shin'+S:R([0,0,1],-k),'foot'+S:R([0,0,1],k-h if h<60 else 0)}
    return r
def arms(J,u,f):
    """u,f: Richtung Ober- und Unterarm für die rechte Seite"""
    r={}
    for S,q in(('L',-1),('R',1)):
        d=J['farm'+S]-J['uarm'+S];U=np.array(u,float)*[1,1,q];G=np.array(f,float)*[1,1,q];a=between(d,U)
        r['clav'+S]=R([1,0,0],0);r['uarm'+S]=a;r['farm'+S]=between(U,G)
    return r
def mix(a,b,t):return {k:Ro.from_rotvec(a.get(k,Ro.identity()).as_rotvec()*(1-t)+b.get(k,Ro.identity()).as_rotvec()*t) for k in set(a)|set(b)}
