import sys,os,time,json,numpy as np,cv2,importlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import body,skin,cloth,hose,jacke,gear,pose,sdf,bake,haut
from ao import ao
from sdf import ss
SX=sys.argv[1];STEP=sys.argv[2:] ;CA='/tmp/cache/';os.makedirs(CA,exist_ok=True);OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../data/')
t0=time.time();log=lambda *a:print(SX,round(time.time()-t0),*a,flush=True)
b=body.build(SX);J=b['J'];s=b['s'];BF=b['F'][b['G']=='body'];BP,BF,bu=sdf.compact(b['P'],BF);BW={k:v[bu] for k,v in b['W'].items()}
def cached(n,fn):
    p=CA+SX+'_'+n+'.npz'
    if os.path.exists(p) and n not in STEP:return dict(np.load(p))
    r=fn();np.savez(p,**r);return r
def FK(rot):
    M=skin.fk(J,rot)
    for S in'LR':M['hem'+S]=M['shin'+S];M['cuff'+S]=M['farm'+S];M['belt1'+S]=M['belt2'+S]=M['hips'];M['eye'+S]=M['head']
    M['flapF']=M['flapB']=M['hips'];return M
def legdir(P,S):k=J['shin'+S];d=J['foot'+S]-k;d/=np.linalg.norm(d);return (P-k)@d
# ---------- Hose
P,F,_=hose.make(b,.007)
def wh():
    W=skin.transfer(P,F,BP,BW)
    for S in'LR':
        W['shin'+S]=W['shin'+S]+W.pop('foot'+S)+W.pop('toe'+S);h=ss(.13,.36,legdir(P,S))*.9;W['hem'+S]=W['shin'+S]*h;W['shin'+S]=W['shin'+S]*(1-h)
    return {k:v for k,v in W.items() if v.max()>1e-3}
W=wh();low=BP[BF][:,:,1].max(1)<1.3;lP,lF,lu=sdf.compact(BP,BF[low]);lW={k:v[lu] for k,v in BW.items()}
low=~((abs(lP[lF][:,:,2]).max(1)>.33*s));lP,lF,l2=sdf.compact(lP,lF[low]);lW={k:v[l2] for k,v in lW.items()}
def hs(e):
    pin=ss(J['hips'][1]-.01,J['hips'][1]+.03,P[:,1]);ch=pose.legs(112,92,112,92)
    def anim(a):
        c=np.sin(np.pi*min(1,a/.7))**2*.75 if a<.7 else 0;M=FK(pose.mix(pose.mix({},e,a),ch,c));return skin.lbs(P,M,W),skin.lbs(lP,M,lW)
    Q=cloth.sim(P,F,pin,lF,anim,cb=.03,grow=1.02,growY=lambda p:1.07,sub=30,selfr=.0056,frames=45,settle=45,tether=[(0,-.04,0),(0,-.1,0),(0,-.25,0)]);return skin.unlbs(Q,FK(e),W)
HA=cached('hoseA',lambda:dict(X=hs(pose.legs(58,36,58,36))))['X'];log('hose A')
HB=cached('hoseB',lambda:dict(X=hs(pose.legs(3,1,3,1,3))))['X'];log('hose B')
HC=cached('hoseC',lambda:dict(X=hs(pose.legs(8,88,8,88,9))))['X'];log('hose C')
def relax(X,F,n,l=.5,w=None):
    L=sdf.laplace(F,len(X));E,c=sdf.edges(F);r=np.unique(E[c==1]);X=X.copy()
    for _ in range(n):Y=X*(1-l)+l*(L@X);Y[r]=X[r];X=Y if w is None else X+(Y-X)*w[:,None]
    return X
BS=gear.Shell(BP,BF,2,5)
def tuck(X):
    """unter dem Jackenschoß liegt die Hose eng an, damit nichts durchsticht"""
    top=J['hips'][1]-.235*s;d=BS(X);lim=.007+.09*ss(top+.05,top-.03,X[:,1]);k=np.clip(d-lim,0,None);n=BS.N[BS.T.query(X)[1]];return X-n*(k*(k<.2))[:,None]
hw=ss(J['footL'][1]+.17*s,J['footL'][1]+.09*s,P[:,1]);HA,HB,HC=[relax(tuck(relax(relax(x,F,1),F,14,.6,hw)),F,1) for x in(HA,HB,HC)]
# ---------- Jacke
JP,JF,I=jacke.make(b,.007);yb=I['yb']
def wj():
    P=JP;W=skin.transfer(P,JF,BP,BW)
    for S in'LR':
        W['farm'+S]=W['farm'+S]+W.pop('hand'+S);e=J['farm'+S];h=ss(.08,.24,(P-e)@I['d'][S])*.85*(abs(P[:,2])>.25*s);W['cuff'+S]=W['farm'+S]*h;W['farm'+S]=W['farm'+S]*(1-h)
    k=ss(yb+.03,yb-.14*s,P[:,1])*(abs(P[:,2])<.3*s);in_=(P[:,1]<yb+.03)&(abs(P[:,2])<.3*s);rr=ss(-.09,.09,P[:,2]);fr=ss(-.03,.01,P[:,0]);Z=np.zeros(len(P));N={'hips':1-k,'hHipL':k*.62*(1-rr),'hHipR':k*.62*rr,'flapF':k*.38*fr,'flapB':k*.38*(1-fr)}
    t=ss(yb+.05,yb+.02,P[:,1])*(abs(P[:,2])<.3*s)
    for q in set(W)|set(N):W[q]=W.get(q,Z)*(1-t)+N.get(q,Z)*t
    return {k:v for k,v in skin.norm(W).items() if v.max()>1e-3}
WJ=wj()
def js():
    P=JP;e=pose.legs(58,36,58,36)|pose.arms(J,(.42,-.85,.30),(.66,.66,-.36));N=sdf.normals(BP,BF);leg=sum(BW[k+S] for k in('thigh','hHip','shin') for S in'LR')+BW['hips'];B2=BP+N*(.013*np.clip(leg,0,1))[:,None];ax=I['d']
    al=np.max([(P-J['uarm'+S])@ax[S] for S in'LR'],0)*(abs(P[:,2])>J['uarmR'][2]-.05);al2=np.max([(P-J['hand'+S])@ax[S] for S in'LR'],0);pin=ss(yb-.012,yb+.012,P[:,1])*(1-ss(0,.05,al));pin=np.maximum(pin,ss(-.075,-.05,al2)*(abs(P[:,2])>.3*s))
    def anim(a):M=FK(pose.mix({},e,a));return skin.lbs(P,M,WJ),skin.lbs(B2,M,BW)
    Q=cloth.sim(P,JF,pin,BF,anim,cb=.03,grow=1.01,growY=lambda p:1.0+.11*ss(.03,.1,np.max([(p-J['uarm'+S])@ax[S] for S in'LR'],0)*(abs(p[:,2])>J['uarmR'][2]-.05)),frames=40,settle=40,sub=30,selfr=.0056,tether=[tuple(ax[S]*x) for S in'LR' for x in(.05,.14)]+[(0,-.05,0),(0,-.15,0)]);return skin.unlbs(Q,FK(e),WJ)
JA=cached('jacke',lambda:dict(X=js()))['X'];log('jacke');JA=relax(JA,JF,3);ew=np.max([ss(.085,.035,np.linalg.norm(JP-J['farm'+S]-[-.03,0,0],axis=1)) for S in'LR'],0);JA=relax(JA,JF,25,.6,ew);jn=sdf.normals(JA,JF);JA=JA-jn*(.008*ss(yb-.034,yb-.022,JP[:,1])*ss(yb+.13,yb+.09,JP[:,1])*(abs(JP[:,2])<.25))[:,None]
# ---------- Ausrüstung
O,GX=gear.parts(b,I);GX['d']=I['d'];GX['cover']={o['name']:o['f'] for o in O};O.append(gear.collar(b,I));O+=haut.hair(b,GX,J)
def gn():
    r={}
    for o in O:p,f=sdf.nets(o['f'],o['lo'],o['hi'],o['h']*(.66 if o['name'] in('hogu','helm') else .8));r[o['name']+'_P']=p;r[o['name']+'_F']=f
    return r
GN=cached('gear',gn);log('gear')
hogu=O[0]['f'];HX=hogu(JP+sdf.normals(JP,JF)*.016)<-.005
Yn=lambda P:1.005+(P[:,1]-yb)/(J['uarmR'][1]-yb)*.415
def torso(P):y=Yn(P);a=ss(1.0,1.12,y)*.8+.2;c=ss(1.1,1.24,y);return {'hips':1-a,'spine':a-a*c,'chest':a*c}
def gw(o,P):
    n=np.ones(len(P));k=o['bones'][0]
    if o['name']=='collar':
        T=bake.bary(JP,bake.tri(JF),P);return {q:bake.smp(v,bake.tri(JF),T) for q,v in WJ.items()}
    if k=='spine':return torso(P)
    if k=='belt':
        y=(P[:,1]-yb)/s;inn=(P[:,0]>GX['kx']+.004)&(y<-.02);a=ss(-.02,-.055,y)*inn;c=ss(-.105,-.155,y);l=(P[:,2]<0);return {'hips':1-a,'belt1L':(a-a*c)*l,'belt2L':a*c*l,'belt1R':(a-a*c)*~l,'belt2R':a*c*~l}
    if k=='pony':return haut.pony_w(P,GX)
    if k[:4] in('hand','foot'):
        S=k[-1];T=bake.bary(BP,bake.tri(BF),P,6);w={q:bake.smp(v,bake.tri(BF),T) for q,v in BW.items() if q in(('hand'+S,'farm'+S) if k[0]=='h' else('foot'+S,'shin'+S,'toe'+S))};return skin.norm(w)
    return {k:n}
# ---------- Knochenliste
bones=[]
def bone(n,p,pos):bones.append((n,p,np.asarray(pos,float)))
for n in('hips','spine','chest','neck','head'):bone(n,skin.PAR[n],J[n])
for S,q in(('L',-1),('R',1)):
    for n in('clav','uarm','farm','hand','thigh','shin','foot','toe'):p=skin.PAR[n+S];bone(n+S,p,J[n+S])
    bone('hShoulder'+S,'clav'+S,J['uarm'+S]);bone('hElbow'+S,'uarm'+S,J['farm'+S]);bone('hHip'+S,'hips',J['thigh'+S]);bone('hKnee'+S,'thigh'+S,J['shin'+S])
    bone('hem'+S,'shin'+S,J['shin'+S]*.55+J['foot'+S]*.45);bone('cuff'+S,'farm'+S,J['farm'+S]*.7+J['hand'+S]*.3)
    bone('belt1'+S,'hips',[GX['kx']+.006,yb-.005,q*.02]);bone('belt2'+S,'belt1'+S,[GX['kx']+.034,yb-.115,q*.042]);bone('eye'+S,'head',b['eye'][S])
bone('flapF','hips',[.12,yb-.02,0]);bone('flapB','hips',[-.12,yb-.02,0])
for i,p in enumerate(GX['pony']):bone(f'pony{i+1}','head' if i==0 else f'pony{i}',p)
BI={n:i for i,(n,_,_) in enumerate(bones)};PI={n:(-1 if p is None else BI[p]) for n,p,_ in bones}
def pack4(W,n):
    A=np.zeros((n,len(bones)));
    for k,v in W.items():A[:,BI[k]]+=v
    i=np.argsort(-A,1)[:,:4];w=np.take_along_axis(A,i,1);w/=np.maximum(w.sum(1),1e-9)[:,None];q=np.floor(w*255+.5).astype(int);q[:,0]+=255-q.sum(1);return i.astype(np.uint8),q.clip(0,255).astype(np.uint8)
# ---------- AO auf den feinen Netzen
gearS=[(GN[o['name']+'_P'],GN[o['name']+'_F']) for o in O]
def aos():
    r={};N=sdf.normals
    def low(P,F,n):p,f=bake.simplify(P,F,n);return p,f
    G=[low(p,f,max(800,len(f)//5)) for p,f in gearS];h=low(HA,F,16000);j=low(JA,JF,16000);bb=(BP,BF);G=[g for g,o in zip(G,O) if o['name']!='kappe']
    ein=lambda p,f:(p-N(p,f)*.018,f);r['hose']=ao(HA,N(HA,F),[h,j,ein(*bb),*[ein(*g) if o['name'].startswith('sock') else g for g,o in zip(G,[o for o in O if o['name']!='kappe'])]]);r['hoseB']=ao(HA,-N(HA,F),[h,bb]);r['jacke']=ao(JA,N(JA,JF),[j,h,bb,*[g for g,o in zip(G,[o for o in O if o['name']!='kappe']) if o['name']!='belt']]);r['body']=ao(BP,N(BP,BF),[bb,j,h,*G],.12,36)
    for o,(p,f) in zip(O,gearS):r[o['name']]=ao(p,N(p,f),[bb,j,h,*G],.14,24)
    return r
AO=cached('ao',aos);log('ao')
def smooth(v,F,n=2):
    L=sdf.laplace(F,len(v))
    for _ in range(n):v=.5*v+.5*(L@v)
    return v
for k,(p,f) in dict(hose=(HA,F),jacke=(JA,JF),body=(BP,BF),**{o['name']:g for o,g in zip(O,gearS)}).items():AO[k]=smooth(AO[k],f,6 if k in('hose','jacke') else 2)
# ---------- Export je Detailstufe
NUR=os.environ.get('NUR') # NUR=gesicht: nur Kopf, Augen, Mund neu bauen, alles andere aus den fertigen Dateien übernehmen
KOPF=('skin','eye','lash','teeth','tongue')
def export(lod):
    if NUR:
        tex={};parts=[p for p in haut.skin_parts(b,BP,BF,bu,AO['body'],BI,pack4,GX,[2048,1024,3072][lod],tex,lod) if p['mat'] in KOPF];tex.pop('limb');return write(lod,parts,tex,OUT+f'fig_{SX}{lod}')
    k=[1,.42,2.1][lod];size=[2048,1024,3072][lod];parts=[];tex={}
    # Stoff
    def cl(X,F,W,n,mo=()):
        p,f=bake.simplify(X,F,n);T=bake.bary(X,bake.tri(F),p,40,sdf.normals(p,f));t=bake.tri(F);w={a:bake.smp(v,t,T) for a,v in W.items()};return p,f,w,[bake.smp(m,t,T) for m in mo]
    side=ss(-.03,.03,P[:,2]);
    HN=[sdf.normals(x,F) for x in(HA,HB,HC)]
    dB,dC=HB-HA,HC-HA;L=(1-side)[:,None];R=side[:,None]
    ph=cl(HA,F,W,15000*k,[dB*L,dB*R,dC*L,dC*R])
    # kein Stoff von einem Bein zum anderen
    lw={q:sum(v for a,v in ph[2].items() if a.endswith(q) and a!='hips') for q in'LR'};y_=bake.smp(P,bake.tri(F),bake.bary(HA,bake.tri(F),ph[0],40,sdf.normals(ph[0],ph[1])))[:,1];sg=np.where(lw['L']>.6,-1,np.where(lw['R']>.6,1,0));f_=ph[1];bad=(sg[f_].min(1)<0)&(sg[f_].max(1)>0)&(y_[f_].max(1)<J['hips'][1]-.20*s);log('Brücken',bad.sum());ph=(ph[0],f_[~bad],*ph[2:]);
    pj=cl(JA,JF,WJ,17000*k)
    groups={'cloth':[('hose',ph,(HA,F)),('jacke',pj,(JA,JF))],'gear':[]}
    TG=dict(hogu=10000,laces=2200,belt=3000,helm=9500,strap=1100,collar=1900,gloveL=2000,gloveR=2000,sockL=1700,sockR=1700,hair=2600,kappe=3400,pony=2200)
    hairs=[]
    for o in O:
        g=(GN[o['name']+'_P'],GN[o['name']+'_F']);p,f=bake.simplify(*g,TG[o['name']]*k);e=(o['name'],(p,f,gw(o,p),[]),g)
        groups['gear' if o['mat']=='gear' else 'hair']=groups.get('gear' if o['mat']=='gear' else 'hair',[])+[e]
    for gname,ms in groups.items():
        sz=size if gname!='hair' else size//4;at=bake.atlas([(m[1][0],m[1][1],sdf.normals(m[1][0],m[1][1])) for m in ms],sz,weights=[.62 if m[0]=='laces' else 1.35 if m[0]=='helm' else 1 for m in ms])
        ids=np.full((sz,sz),-1,np.int32);ba=np.zeros((sz,sz,3),np.float32);base=0;NM=np.zeros((sz,sz,3),np.float32);NM[...,2]=1;AL=np.ones((sz,sz,3),np.float32);OR=np.ones((sz,sz,3),np.float32)
        for (nm,(p,f,w,mo),(hp,hf)),(vm,uf,uv) in zip(ms,at):
            q=p[vm];N0=sdf.normals(p,f);n=N0[vm];ids[:]=-1;bake.raster(uv,uf,sz,ids,ba);yy_,xx_=np.where(ids>=0)
            HNn=sdf.normals(hp,hf);tr_=bake.cKDTree(hp)
            for c_ in range(0,len(yy_),1000000):
                y=yy_[c_:c_+1000000];x=xx_[c_:c_+1000000];t=ids[y,x];B=ba[y,x].astype(float);B=np.clip(B,0,1);B/=B.sum(1)[:,None];tx=(q[uf[t]]*B[:,:,None]).sum(1);tn=(n[uf[t]]*B[:,:,None]).sum(1);tn/=np.linalg.norm(tn,axis=1)[:,None]+1e-9
                d,i=tr_.query(tx,6,workers=2);ok=(HNn[i]*tn[:,None]).sum(2)>(.42 if gname=='cloth' else .15);ww=ok/(d+.0009)**2+1e-9;ww/=ww.sum(1)[:,None];hn=(HNn[i]*ww[:,:,None]).sum(1);bad=~ok.any(1);hn[bad]=tn[bad];hn/=np.linalg.norm(hn,axis=1)[:,None]+1e-9
                T,Bt=bake.tangent(q,tn,uv,uf,t);NM[y,x]=bake.encode(T,Bt,tn,hn);a=(AO['hoseB' if 0 else nm][i]*ww).sum(1);OR[y,x,0]=a;OR[y,x,1]=.95;OR[y,x,2]=float(nm=='jacke')
                if gname=='gear':
                    o=next(o for o in O if o['name']==nm);C,tm,r=o['col'](tx);AL[y,x]=C;OR[y,x,1]=r;OR[y,x,2]=tm
            m=np.zeros((sz,sz),bool);m[yy_,xx_]=True
            tex.setdefault(gname,[None]*4)
            if tex[gname][3] is None:tex[gname][3]=np.zeros((sz,sz),bool)
            tex[gname][3]|=m
            W4=pack4({a:v[vm] for a,v in w.items()},len(vm));pr=dict(name=nm,ref=int(nm=='kappe'),mat=gname,P=q,N=n,uv=uv,F=uf,si=W4[0],sw=W4[1],morph=[])
            for m_ in mo:r=sdf.normals(p+m_,f)[vm]-n;pr['morph'].append((m_[vm],r))
            if nm=='jacke':
                h=bake.smp(HX.astype(float),bake.tri(JF),bake.bary(JA,bake.tri(JF),q))>.99;hf_=h[uf].all(1);parts.append(dict(pr,name='jackeInnen',F=uf[hf_],ref=1));pr['F']=uf[~hf_]
            parts.append(pr)
        M=tex[gname][3];tex[gname][:3]=[bake.dilate(NM,M),bake.dilate(AL,M),bake.dilate(OR,M)];log('lod',lod,gname)
    parts+=haut.skin_parts(b,BP,BF,bu,AO['body'],BI,pack4,GX,size,tex,lod)
    write(lod,parts,tex)
def write(lod,parts,tex,alt=None):
    bufs=[];off=0;meta=[]
    def push(a):
        nonlocal off
        a=np.ascontiguousarray(a);pad=(4-off%4)%4;bufs.append(b'\0'*pad);off+=pad;o=off;r=a.tobytes();bufs.append(r);off+=len(r);return o
    tv=tf=0
    if alt:
        am=json.load(open(alt+'.json'));ab=open(alt+'.bin','rb').read();raw=lambda o,n:push(np.frombuffer(ab,np.uint8,n,o))
        for p in am['parts']:
            if p['mat'] in KOPF:continue
            n=p['n'];p['o']=[raw(o,z) for o,z in zip(p['o'],(n*6,n*8,n*4,n*4,n*4,p['ni']*(4 if p['i32'] else 2)))]
            if p.get('morph'):p['morph']=[[k,raw(o1,n*6),raw(o2,n*3)] for k,o1,o2 in p['morph']]
            meta.append(p);tv+=n;tf+=p['ni']//3
    for p in parts:
        if len(p['F'])==0:continue
        u,inv=np.unique(p['F'],return_inverse=True);Fi=inv.reshape(-1);A=lambda x:np.asarray(x)[u]
        Q=A(p['P']);lo=Q.min(0)-1e-4;sc=float((Q.max(0)-lo).max()+1e-4);n=len(u);n4=np.zeros((n,4));n4[:,:3]=A(p['N'])*32767
        m=dict(name=p['name'],mat=p['mat'],n=n,ni=len(Fi),lo=[round(float(x),6) for x in lo],sc=sc,i32=int(n>65535),ref=p.get('ref',0),o=[push(((Q-lo)/sc*65535).round().astype(np.uint16)),push(n4.round().astype(np.int16)),push((A(p['uv'])*65535).round().clip(0,65535).astype(np.uint16)),push(A(p['si'])),push(A(p['sw'])),push(Fi.astype(np.uint32 if n>65535 else np.uint16))])
        if p['morph']:
            m['morph']=[]
            for d,nd in p['morph']:
                d=A(d);k=float(abs(d).max()+1e-6);m['morph'].append([k,push((d/k*32767).round().astype(np.int16)),push((A(nd)/2*127).round().clip(-127,127).astype(np.int8))])
            m['mnames']=p.get('mnames')
        meta.append(m);tv+=n;tf+=len(Fi)//3
    fn=OUT+f'fig_{SX}{lod}'
    open(fn+'.bin','wb').write(b''.join(bufs));J_=lambda v:[round(float(x),5) for x in v]
    json.dump(dict(bones=[dict(n=n,p=PI[n],pos=J_(q)) for n,_,q in bones],parts=meta,s=s,lm=GX['lm']),open(fn+'.json','w'))
    srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,0,1)**(1/2.4)-.055)
    for g,(nm,al,orm,_) in tex.items():
        wr=lambda n,im,q:cv2.imwrite(f'{fn}_{n}.webp',(np.clip(im,0,1)*255+.5).astype(np.uint8)[::-1,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
        wr(g+'_n',nm*.5+.5,93)
        if g=='gear':wr(g+'_a',srgb(al),90)
        if g in('skin','limb'):wr(g+'_a',al,93)
        if orm is not None:wr(g+'_o',orm,88)
    log('geschrieben',lod,'Punkte',tv,'Dreiecke',tf,'KB',off>>10)
if __name__=='__main__':
    for l in map(int,os.environ.get('LODS','0,1,2').split(',')):export(l)
