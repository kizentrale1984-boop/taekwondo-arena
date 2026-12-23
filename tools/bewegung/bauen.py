"""Überträgt Bewegungsaufnahmen (CMU, mocap.cs.cmu.edu, frei nutzbar) in die Haltungskanäle von js/moves.js -> js/mocap.js
Aufruf: python3 tools/bewegung/bauen.py <Ordner mit data/ aus una-dinosauria/cmu-mocap>"""
import sys,os,json,numpy as np;sys.path.insert(0,os.path.dirname(__file__))
from bvh import load
D=sys.argv[1];n0=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def smooth(a,w=2):
    k=np.exp(-.5*(np.arange(-3*w,3*w+1)/w)**2);k/=k.sum();p=np.pad(a,((3*w,3*w),)+((0,0),)*(a.ndim-1),'edge');return np.apply_along_axis(lambda c:np.convolve(c,k,'valid'),0,p)
def channels(P,R,I,x):
    """alle Kanäle im Kämpferraum; x = Richtung zum Gegner (waagrecht)"""
    x=n0(np.array([x[0],0,x[2]]));y=np.array([0,1.,0]);z=np.cross(x,y);B=np.stack([x,y,z]);W=lambda v:v@B.T
    c={};
    def orient(j,pre):
        M=np.einsum('ij,tjk->tik',B,R[:,I[j]]);u=M[:,:,1];f=M[:,:,2];c[pre+'ux']=u[:,0];c[pre+'uz']=u[:,2]
        ax=np.cross(np.array([0,1.,0]),u);s=np.linalg.norm(ax,axis=1);co=u[:,1];k=ax/np.maximum(s,1e-9)[:,None];s=-s # f mit der Gegenkippung zurückdrehen
        g=f*co[:,None]+np.cross(k,f)*s[:,None]+k*(np.sum(k*f,1)*(1-co))[:,None];c[pre+'yaw']=np.degrees(np.unwrap(np.arctan2(g[:,2],g[:,0])));return M
    orient('Hips','p');C=orient('Spine1','c');orient('Head','h')
    m=(P[:,I['LeftArm']]+P[:,I['RightArm']])/2
    for S,s in(('Left','L'),('Right','R')):
        g=lambda n:P[:,I[S+n]];al=np.linalg.norm(g('Arm')-g('ForeArm'),axis=1)[0]+np.linalg.norm(g('ForeArm')-g('Hand'),axis=1)[0];h=np.einsum('tji,tj->ti',C,W(g('Hand')-m))*(.52/al)
        # Brustachsen: x vorn, y oben, z rechts  (CMU: z vorn, x links)
        c[s+'hx']=h[:,2];c[s+'hy']=h[:,1];c[s+'hz']=-h[:,0]
        t=n0(W(g('Leg')-g('UpLeg')));q=n0(W(g('Foot')-g('Leg')));k=np.einsum('ij,tj->ti',B,R[:,I[S+'UpLeg']][:,:,2]);b=t-q;w=ss(.15,.6,np.linalg.norm(b,axis=1))[:,None];k=n0(n0(b)*w+k*(1-w))
        for n,v in(('t',t),('s',q),('n',k)):
            for i,a in enumerate('xyz'):c[s+n+a]=v[:,i]
        f=W(g('ToeBase')-g('Foot'));c[s+'fy']=np.degrees(np.unwrap(np.arctan2(f[:,2],f[:,0])));c[s+'_y']=g('Foot')[:,1]
    c['_pel']=W(P[:,I['Hips']]);c['_f']={s:W(P[:,I[S+'Foot']]) for S,s in(('Left','L'),('Right','R'))};return c
NEG=['puz','pyaw','cuz','cyaw','huz','hyaw']+[a+b for a in'LR' for b in('hz','tz','sz','nz','fy')]
def mirror(c):
    o={}
    for k,v in c.items():
        if k[0]=='_':continue
        q={'L':'R','R':'L'}.get(k[0],k[0])+k[1:];o[q]=-v if k in NEG else v
    o['_pel']=c['_pel']*[1,1,-1];o['_f']={'L':c['_f']['R']*[1,1,-1],'R':c['_f']['L']*[1,1,-1]};return o
def kick(fn,side,t,act,rec=.55,wind=None):
    P,R,I,fps=load(f'{D}/data/{fn}.bvh');P=smooth(P);q=int(t*fps);S={'L':'Left','R':'Right'}[side]
    a=P[:,I[S+'Foot']];h=P[:,I[S+'UpLeg']];x=(a-h)[q];c=channels(P,R,I,x)
    if side=='L':c=mirror(c)
    y=c['_f']['R'][:,1];r0=np.percentile(y,8)
    l=q
    while l>0 and y[l]>r0+.035:l-=1
    e=q
    while e<len(y)-1 and y[e]>r0+.05:e+=1
    lift=(q-l)/fps;down=(e-q)/fps;print(fn,side,t,'Abheben->Treffer %.2f s, Treffer->Boden %.2f s'%(lift,down))
    T0=q-(q-l)*1.18;T2=q+act*fps;T3=min(e+.04*fps,q+rec*2*fps)
    ps=[.12,.24,.36,.48,.6,.7,.8,.88,.95,1.02,1.4,2.0,2.12,2.25,2.38,2.52,2.66,2.8];K=[]
    st=c['_f']['L'];ph=np.percentile(c['_pel'][:,1],90)
    for p in ps:
        tt=T0+p*(q-T0) if p<1 else q+(p-1)*(T2-q) if p<2 else T2+(p-2)*(T3-T2);i=int(np.clip(tt,0,len(y)-2));u=np.clip(tt-i,0,1);g=lambda v:v[i]*(1-u)+v[i+1]*u
        o={k:float(g(v)) for k,v in c.items() if k[0]!='_' and k[1]!='_'};o['Rk']=float(ss(.0,.10,g(y)-r0));o['py']=float(np.clip(g(c['_pel'][:,1])-ph,-.17,.05));o['pz']=float(np.clip((g(c['_pel'][:,2])-g(st[:,2]))*.4,-.08,.08));o['Lhe']=float(np.clip(g(st[:,1])-np.percentile(st[:,1],10),0,.07))
        for k in list(o):
            if k in('Lk',) or k[:2] in('Lt','Ls','Ln') or k in('Rfy','hyaw'):o.pop(k)
        K.append(o)
    # Gierwinkel an die Kampfstellung anschließen
    for k in('pyaw','cyaw','Lfy'):
        b={'pyaw':48,'cyaw':44,'Lfy':14}[k];d=360*round((b-K[0][k])/360)
        for o in K:o[k]+=d
    return dict(p=ps,c={k:[round(o[k],1 if k.endswith('yaw') or k=='Lfy' else 3) for o in K] for k in K[0]})
def punch(fn,side,t,act=.05,wind=.26,rec=.36):
    """Fauststoß der hinteren Hand zum Körper; Beine setzt das Spiel selbst"""
    P,R,I,fps=load(f'{D}/data/{fn}.bvh');P=smooth(P,1);q=int(t*fps);S={'L':'Left','R':'Right'}[side];x=(P[:,I[S+'Hand']]-P[:,I[S+'Arm']])[q];c=channels(P,R,I,x)
    if side=='L':c=mirror(c)
    ps=[.15,.3,.45,.6,.72,.82,.91,1.0,1.5,2.0,2.15,2.35,2.55,2.8];K=[];ph=np.percentile(c['_pel'][:,1],90)
    for p in ps:
        tt=q-(1-p)*wind*fps if p<1 else q+(p-1)*act*fps if p<2 else q+(act+(p-2)*rec)*fps;i=int(np.clip(tt,0,len(P)-2));u=np.clip(tt-i,0,1);g=lambda v:v[i]*(1-u)+v[i+1]*u
        o={k:float(g(c[k])) for k in('pux','puz','pyaw','cux','cuz','cyaw','Rhx','Rhy','Rhz','Lhx','Lhy','Lhz')};o['py']=float(np.clip(g(c['_pel'][:,1])-ph,-.2,.02));K.append(o)
    for k,b in(('pyaw',50),('cyaw',44)):
        d=360*round((b-K[0][k])/360)
        for o in K:o[k]+=d
    return dict(p=ps,c={k:[round(o[k],1 if k.endswith('yaw') else 3) for o in K] for k in K[0]})
def idle(fn,a,b):
    """Lebendigkeit: Abweichungen eines Boxers von seiner Grundhaltung als nahtlose Schleife"""
    P,R,I,fps=load(f'{D}/data/{fn}.bvh');P=smooth(P);s=slice(int(a*fps),int(b*fps));f=np.einsum('tij->tj',R[s][:,I['Hips']][:,:,2:3].transpose(0,2,1));c=channels(P[s],R[s],I,f.mean(0));n=len(c['pux']);o={}
    w=int(.5*fps)
    for k in['pux','puz','pyaw','cux','cuz','cyaw','Lhx','Lhy','Lhz','Rhx','Rhy','Rhz']:
        v=np.array(c[k]);v=v[:n-w]*1.;t=np.linspace(0,1,w);v[:w]=v[:w]*t+c[k][n-w:]*(1-t);v-=v.mean();o[k]=[round(float(x),3 if 'yaw' not in k else 1) for x in v[::3]]
    return dict(hz=fps/3,c=o)
if __name__=='__main__':
    M=dict(ap=[kick('135/135_04','R',6.77,.07),kick('135/135_04','L',4.87,.07)],dollyoH=[kick('135/135_07','R',6.45,.07),kick('135/135_07','L',9.38,.07)],yop=[kick('135/135_11','R',5.07,.08),kick('135/135_11','L',17.77,.08)])
    M['jirugi']=[punch('013/13_17','R',18.67),punch('013/13_17','R',20.13)];M['naeryo']=[kick('144/144_05','R',6.68,.12),kick('144/144_09','L',7.52,.12)]
    M['idle']=[idle('013/13_17',35.0,40.3),idle('014/14_02',7.0,12.5)]
    open(os.path.join(os.path.dirname(__file__),'../../js/mocap.js'),'w').write('// Erzeugt mit tools/bewegung/bauen.py aus echten Bewegungsaufnahmen (CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu)\nexport const MOCAP='+json.dumps(M,separators=(',',':'))+';\n')
    for k,v in list(M.items())[:0]:
        for m in v:
            print(k);
            for c in('pux','puz','pyaw','cux','cuz','cyaw','Rtx','Rty','Rtz','Rsx','Rsy','Rsz','Lfy','Rhx','Rhy','Rhz','py'):print('  ',c,m['c'][c])
            break
