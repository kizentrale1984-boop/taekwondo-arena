"""BVH-Aufnahmen lesen (CMU Motion Capture) und Gelenkpunkte berechnen. Ergebnis in Metern, y oben."""
import numpy as np
def load(fn,step=2):
    L=open(fn).read().split('\n');names=[];par=[];off=[];ch=[];st=[];i=0
    while not L[i].startswith('MOTION'):
        t=L[i].split()
        if t:
            if t[0] in('ROOT','JOINT'):names.append(t[1]);par.append(st[-1] if st else -1);off.append(None);ch.append([]);cur=len(names)-1
            elif t[0]=='End':names.append(names[st[-1]]+'_end');par.append(st[-1]);off.append(None);ch.append([]);cur=len(names)-1
            elif t[0]=='{':st.append(cur)
            elif t[0]=='}':st.pop()
            elif t[0]=='OFFSET':off[st[-1]]=[float(x) for x in t[1:4]]
            elif t[0]=='CHANNELS':ch[st[-1]]=t[2:]
        i+=1
    n=int(L[i+1].split()[1]);D=np.array([L[k].split() for k in range(i+3,i+3+n,step)],float);off=np.array(off);F=len(D)
    P=np.zeros((F,len(names),3));R=np.zeros((F,len(names),3,3));c=0
    def rot(a,ax):
        a=np.radians(a);C,S=np.cos(a),np.sin(a);M=np.zeros((F,3,3));k={'X':0,'Y':1,'Z':2}[ax];i,j=(k+1)%3,(k+2)%3;M[:,k,k]=1;M[:,i,i]=C;M[:,j,j]=C;M[:,i,j]=-S;M[:,j,i]=S;return M
    for j in range(len(names)):
        T=np.tile(off[j],(F,1));M=np.tile(np.eye(3),(F,1,1))
        for q in ch[j]:
            if q.endswith('position'):T[:,'XYZ'.index(q[0])]=D[:,c] if par[j]<0 else D[:,c]
            else:M=M@rot(D[:,c],q[0])
            c+=1
        if par[j]<0:P[:,j]=T;R[:,j]=M
        else:P[:,j]=P[:,par[j]]+(R[:,par[j]]@T[:,:,None])[:,:,0];R[:,j]=R[:,par[j]]@M
    I={n:i for i,n in enumerate(names)};P-=[0,0,0];leg=np.linalg.norm(P[0,I['LeftUpLeg']]-P[0,I['LeftLeg']])+np.linalg.norm(P[0,I['LeftLeg']]-P[0,I['LeftFoot']])
    s=.84/leg;P=P*s;P[:,:,1]-=np.percentile(P[:,[I['LeftToeBase'],I['RightToeBase']],1],5)-.02
    return P,R,I,120/step
