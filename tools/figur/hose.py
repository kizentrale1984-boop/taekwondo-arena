import numpy as np,sdf,skin
from sdf import *
def cut(P,F,f):
    """entlang f=0 sauber abschneiden: Randpunkte auf die Schnittlinie ziehen"""
    d=f(P);P,F,u=compact(P,F[(d[F]<0).sum(1)>=2]);
    for _ in range(4):
        E,c=edges(F);r=np.unique(E[c==1]);d=f(P[r]);g=np.stack([(f(P[r]+np.eye(3)[i]*1e-4)-f(P[r]-np.eye(3)[i]*1e-4))/2e-4 for i in range(3)],1);P[r]-=g*(d/np.maximum((g*g).sum(1),1e-6))[:,None]
        e=E[c==1];A=np.zeros_like(P);k=np.zeros(len(P));np.add.at(A,e[:,0],P[e[:,1]]);np.add.at(A,e[:,1],P[e[:,0]]);np.add.at(k,e.ravel(),1);o=r[k[r]==2];P[o]=P[o]*.5+A[o]/4
    return P,F
def make(b,h=.0085):
    J=b['J'];s=b['s'];m=b['sex']=='m';f=1 if m else .9
    def D(P):
        d=None
        for S in'LR':
            q=-1 if S=='L' else 1;hp,k,a=J['thigh'+S],J['shin'+S],J['foot'+S]
            l=smin(cone(P,hp+[-.012,-.03,q*-.004],k+[0,0,0],.118*f,.1*f),cone(P,k,a+[.008,-.03,0],.1*f,.1*f),.05)
            d=l if d is None else smin(d,l,.012)
        y=J['hips'][1];z=.158 if m else .165
        pel=ell(P,[-.02,y-.035*s,0],[.142*f,.16*s,z+.006]);gl=np.minimum(ell(P,[-.055,y-.085*s,-.075],[.1*f,.11,.09]),ell(P,[-.055,y-.085*s,.075],[.1*f,.11,.09]))
        return smin(smin(d,pel,.05),gl,.04)
    y1=J['hips'][1]+.035*s;P,F=nets(D,[-.26,-.02,-.36],[.22,y1+.05,.36],h)
    hem=J['footL'][1]+.05*s;P,F=cut(P,F,lambda p:np.maximum(p[:,1]-y1,hem-.10*(p[:,0]-J['footL'][0])-p[:,1]))
    return P,F,D
