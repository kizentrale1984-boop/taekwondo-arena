"""Zuschauer: echte Körper (MakeHuman, CC0), angezogen, in vier Haltungen (sitzen, Klatschen auf/zu, jubelnd stehen), stark vereinfacht."""
import sys,os,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import body,skin,pose,sdf,bake
from ao import ao
from sdf import ss
from skin import Ro
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../data/');R=pose.R
def grob(P,F,n):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True);m=bpy.data.meshes.new('m');m.from_pydata(P.tolist(),[],F.tolist());o=bpy.data.objects.new('o',m);bpy.context.collection.objects.link(o);w=o.modifiers.new('w','WELD');w.merge_threshold=.004;d=o.modifiers.new('d','DECIMATE');d.ratio=n/len(F);d.use_collapse_triangulate=True
    e=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));V=np.array([v.co for v in e.vertices]);T=np.array([list(q.vertices) for q in e.polygons]);return sdf.compact(V,T)[:2]
def arms2(J,u,f,ul,fl):
    r={}
    for S,q,U,G in(('L',-1,ul,fl),('R',1,u,f)):
        d=J['farm'+S]-J['uarm'+S];U=np.array(U,float)*[1,1,q];G=np.array(G,float)*[1,1,q];r['uarm'+S]=body.between(d,U);r['farm'+S]=body.between(U,G)
    return r
# weitere Staturen: kräftig, schmal, rundlich, sportlich
STATUR={4:dict(weight=.98,muscle=.45),5:dict(weight=.22,muscle=.35),6:dict(weight=.80,muscle=.30),7:dict(weight=.95,muscle=.35)};S0={k:dict(v) for k,v in body.SHAPE.items()}
def figure(sex,kind,tris):
    body.SHAPE[sex]={**S0[sex],**STATUR.get(kind,{})};b=body.build(sex);J=b['J'];F=b['F'][b['G']=='body'];P,F,u=sdf.compact(b['P'],F);W={k:v[u] for k,v in b['W'].items()};N=sdf.normals(P,F);s=b['s'];e=(b['eye']['L']+b['eye']['R'])/2;q=P-e
    hd=W['head'];hand=W['handL']+W['handR'];foot=sum(W[k+S] for k in('foot','toe') for S in'LR');leg=sum(W[k+S] for k in('thigh','shin','hKnee') for S in'LR')+W['hHipL']*.5+W['hHipR']*.5
    top=(P[:,1]>J['hips'][1]-.03*s)|(leg<.4);skinm=(hand>.5)|(hd+W['neck']>.55)
    if kind%2==0:skinm|=(sum(W['farm'+S] for S in'LR')>.6) # kurze Ärmel
    part=np.where(foot>.5,4,np.where(skinm,1,np.where(top,0,3)))
    hy=.052-ss(-.03,-.08,q[:,0])*.07-ss(-.085,-.14,q[:,0])*(.06 if sex=='m' else .13);hair=(hd>.5)&(q[:,1]>hy)&~((abs(q[:,2])>.079)&(q[:,1]<.02));part=np.where(hair&(kind!=4),2,part)
    # Kleidung und Haare auftragen
    L=sdf.laplace(F,len(P));th=np.select([part==0,part==3,part==2,part==4],[.017 if kind%2==0 else .026,.016,.014 if sex=='m' else .022,.012],0.)
    for _ in range(3):th=.5*th+.5*(L@th)*(part!=1)
    X=P.copy()
    for _ in range(9):Y=L@X;w=((part==0)|(part==3))*.6;X=X*(1-w[:,None])+Y*w[:,None]
    X=X+N*th[:,None]
    if sex=='f' and kind in(2,3,6): # lange Haare
        k=(part==2)&(q[:,1]<.03);X[k]+=np.c_[-.012*np.ones(k.sum()),-.05*ss(.03,-.06,q[k,1]),q[k,2]*.12]
    F3=bake.tri(F);pp,ff=bake.simplify(X,F,tris)
    if len(ff)>tris*1.3:pp,ff=grob(pp,ff,tris)
    T=bake.bary(X,F3,pp,16,sdf.normals(pp,ff));near=F3[T[0]][np.arange(len(pp)),T[1].argmax(1)];pt=part[near];w={a:bake.smp(v,F3,T) for a,v in W.items()}
    sit=lambda k=0:pose.legs(86,82,86,82,9)
    M={}
    lean=lambda a:{'spine':R([0,0,1],-a*.5),'chest':R([0,0,1],-a*.5),'head':R([0,0,1],a*.5)}
    poses=[sit()|lean(9)|arms2(J,(.42,-.88,.12),(.80,-.38,-.42),(.42,-.88,.12),(.80,-.38,-.42)),
           sit()|lean(4)|arms2(J,(.50,-.80,.30),(.62,.62,-.10),(.50,-.80,.30),(.62,.62,-.10)),
           sit()|lean(4)|arms2(J,(.55,-.80,.12),(.62,.62,-.48),(.55,-.80,.12),(.62,.62,-.48)),
           pose.legs(8,6,8,6,7)|arms2(J,(.10,.80,.55),(.05,.97,.18),(.25,.70,.62),(.15,.96,.05))|{'head':R([0,0,1],8)}]
    V=[];NN=[]
    for i,p in enumerate(poses):
        m=skin.fk(J,p);v=skin.lbs(pp,m,w);h=J['hips']
        v=v-[h[0]+.02,(h[1]-.085*s) if i<3 else (0),0] # sitzend: Ursprung = Sitzfläche; stehend: Boden
        V.append(v);NN.append(sdf.normals(v,ff))
    a=ao(V[0],NN[0],[(V[0],ff)],.35,24);a2=ao(V[3],NN[3],[(V[3],ff)],.35,24);a=np.minimum(a,.5+a2*.5)
    # Augenhöhlen und Brauen als dunkle Punkte
    qq=pp-e;ey=np.exp(-(((abs(qq[:,2])-.032)/.013)**2+((qq[:,1]-.004)/.010)**2))*(qq[:,0]>-.03)*(pt==1);a=a*(1-.45*ey)
    return V,NN,ff,pt,a
buf=[];off=0;meta=[]
def push(x):
    global off
    x=np.ascontiguousarray(x);p=(4-off%4)%4;buf.append(b'\0'*p);off+=p;o=off;r=x.tobytes();buf.append(r);off+=len(r);return o
for lod,tris in((0,2600),(1,620)):
    for i,(sx,k) in enumerate((('m',0),('f',2),('m',1),('f',3),('m',4),('f',6),('m',5),('f',7))):
        V,N,F,pt,a=figure(sx,k,tris);n=len(V[0]);m=dict(lod=lod,sex=sx,n=n,ni=len(F)*3,o=[])
        for v,nr in zip(V,N):m['o'].append([push((v*8000).round().clip(-32767,32767).astype(np.int16)),push((nr*127).round().astype(np.int8))])
        m['c']=push(np.stack([pt,(a*255).astype(int)],1).astype(np.uint8));m['i']=push(F.astype(np.uint16));meta.append(m);print(lod,sx,n,len(F))
open(OUT+'publikum.bin','wb').write(b''.join(buf));json.dump(meta,open(OUT+'publikum.json','w'));print(off>>10,'KB')
if len(sys.argv)>1:
    import view
    view.scene();z=0
    for sx,k in(('m',0),('f',2),('m',1),('f',3)):
        V,N,F,pt,a=figure(sx,k,2600)
        for j in(0,2,3):
            v=V[j].copy();v[:,2]+=z*.75;v[:,1]+=.5 if j<3 else 0;C=np.array([(.12,.25,.6),(.8,.55,.42),(.06,.03,.02),(.05,.06,.09),(.7,.7,.7)])[pt]*a[:,None];ob=view.mesh('q',v,F);at=ob.data.color_attributes.new('c','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.c_[C,np.ones(len(C))].ravel());nt=ob.active_material.node_tree;nn=nt.nodes.new('ShaderNodeVertexColor');nn.layer_name='c';nt.links.new(nn.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color']);z+=1
    view.light((5,5,8),400,2,(0,1,4));view.shot((13,2.2,4.1),(0,.95,4.1),'/tmp/o.png',1700,500,12,10)
