"""Feine Falten, Säume und Nähte in die Stoffbilder backen. Kostet im Spiel nichts, weil alles schon im Bild steckt.
Aufruf nach build.py:  python3 falten.py m f    (liest/schreibt data/fig_*_cloth_n/_o.webp; Ausgangsbilder in FALTEN_QUELLE)"""
import sys,os,json,numpy as np,cv2
from scipy.spatial import cKDTree
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import bake
from haut import noise3
D=os.path.join(HERE,'../../data/');Q=os.environ.get('FALTEN_QUELLE',D)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ridge(q,seed,p=2.2):n=noise3(q,1.,seed);return np.clip(1-abs(2*n-1)*1.5,0,1)**p
def hoehe(P,part,J,cut,bd):
    h=np.zeros(len(P));z=P[:,2];side=np.where(z<0,'L','R')
    warp=(noise3(P,14.,3)-.5)*.035
    def limb(m,A,B,C,wj,am,ende):
        """Glied A-B-C: Querfalten am Gelenk B, gestauchte Falten zum Ende C"""
        nonlocal h
        X=P[m];l1=np.linalg.norm(B-A);l2=np.linalg.norm(C-B);u1=(B-A)/l1;u2=(C-B)/l2;t1=(X-A)@u1;t2=(X-B)@u2;low=t2>0;al=np.where(low,t2,t1-l1);ax=np.where(low[:,None],B+u2*t2[:,None],A+u1*t1[:,None]);r=X-ax
        e1=np.cross(u2,[0,0,1.]);e1/=np.linalg.norm(e1);e2=np.cross(u2,e1);a=r@e1;b=r@e2;R=np.hypot(a,b)+1e-4;ca,sa=a/R,b/R
        g=np.exp(-(al/wj)**2);st=ss(.35,.95,al/l2)*ende;w=al+warp[m]+.022*ca+.016*sa
        q=np.c_[w*46,ca*1.15,sa*1.15];q2=np.c_[w*24+ca*1.2,ca*.9,sa*.9]
        inn=.55+.45*np.clip(-ca if part=='hose' else ca,-1,1) # Kniekehle und Ellenbeuge stärker
        h[m]+=1.7*am*(g*inn*(.0021*ridge(q,1)+.0012*ridge(q*[1.9,1.6,1.6],5))+st*.0014*ridge(q2,7)+.0007*ridge(np.c_[al*9,ca*2.6,sa*2.6],9)*(1-g))
        return al,l2,ca,sa,R
    if part=='hose':
        for S in'LR':
            m=(side==S)&(P[:,1]<J['hips'][1]-.10);al,l2,ca,sa,R=limb(m,J['thigh'+S],J['shin'+S],J['foot'+S],.13,1.,1.)
        cr=np.exp(-((P[:,1]-(J['thighL'][1]-.03))/.09)**2);h+=.0026*cr*ridge(np.c_[(P[:,1]+abs(z)*.8)*34,P[:,0]*7,z*5],11)
        # Seitennaht und Doppelnaht am Saum
        for S in'LR':
            m=side==S;k=J['shin'+S];d=P[m,0]-(k[0]-.004);out=(abs(P[m,2])>abs(k[2])-.0);n=np.exp(-(d/.0011)**2)*out;h[m]-=.0009*n;h[m]+=.0003*np.exp(-((d-.004)/.0022)**2)*out
        d=P[:,1]-cut
    else:
        for S in'LR':
            m=(side==S)&((P-J['uarm'+S])@(J['farm'+S]-J['uarm'+S])>.02);limb(m,J['uarm'+S],J['farm'+S],J['hand'+S],.095,.95,.8)
            a=np.linalg.norm(P-J['uarm'+S]-np.array([0,-.05,0]),axis=1);h+=.0024*np.exp(-(a/.10)**2)*ridge(np.c_[(P[:,1]*.75+abs(z)*.65)*36,P[:,0]*8,z*6],13)
        sk=P[:,1]<J['hips'][1]+.04;an=np.arctan2(z,P[:,0]);h+=sk*(abs(z)<.3)*.0026*ridge(np.c_[np.cos(an)*4.6,np.sin(an)*4.6,P[:,1]*3.5],15)*ss(J['hips'][1]+.04,J['hips'][1]-.10,P[:,1])
        d=bd
    h+=.0009*(noise3(P,60.,21)-.5)+.0004*(noise3(P,170.,23)-.5)
    # Saum: umgeschlagener Stoff mit zwei Steppnähten
    h+=.0007*ss(.027,.024,d)*(d>-1)
    for x in(.0205,.0165):st=np.exp(-((d-x)/.0008)**2);h-=.0006*st*(.55+.45*(np.sin((P[:,0]+z*1.3)*2400)>0))
    return h
def lauf(sx,lod):
    fn=f'fig_{sx}{lod}';j=json.load(open(D+fn+'.json'));B=open(D+fn+'.bin','rb').read();J={b['n']:np.array(b['pos']) for b in j['bones']}
    n=cv2.imread(Q+fn+'_cloth_n.webp')[::-1,:,::-1].astype(np.float32)/255;o=cv2.imread(Q+fn+'_cloth_o.webp')[::-1,:,::-1].astype(np.float32)/255;S=n.shape[0];N=n*2-1
    for p in j['parts']:
        if p['mat']!='cloth' or p['ref']:continue
        c=p['n'];P=np.frombuffer(B,np.uint16,c*3,p['o'][0]).reshape(-1,3)/65535*p['sc']+p['lo'];uv=np.frombuffer(B,np.uint16,c*2,p['o'][2]).reshape(-1,2)/65535;F=np.frombuffer(B,np.uint32 if p['i32'] else np.uint16,p['ni'],p['o'][5]).reshape(-1,3).astype(int)
        # Randkanten (nach Verschmelzen gleicher Orte) für die Säume der Jacke
        _,w=np.unique(np.round(P*4000).astype(int),axis=0,return_inverse=True);w=w.ravel();f=w[F];E=np.sort(np.r_[f[:,:2],f[:,1:],f[:,[2,0]]],1);Eo=np.r_[F[:,:2],F[:,1:],F[:,[2,0]]];_,ix,ct=np.unique(E,axis=0,return_index=True,return_counts=True);e=Eo[ix[ct==1]];rp=np.concatenate([P[e[:,0]]*(1-t)+P[e[:,1]]*t for t in np.linspace(0,1,8)]);tr=cKDTree(rp)
        ids,ba=bake.raster(uv,F,S);y,x=np.where(ids>=0);t=ids[y,x];b=ba[y,x].astype(float);b/=b.sum(1)[:,None];X=(P[F[t]]*b[:,:,None]).sum(1)
        bd=tr.query(X,workers=-1)[0] if p['name']=='jacke' else None;cut=J['footL'][1]*1.12
        H=np.concatenate([hoehe(X[i:i+400000],p['name'],J,cut,None if bd is None else bd[i:i+400000]) for i in range(0,len(X),400000)])
        M=np.zeros((S,S),bool);M[y,x]=1;im=np.zeros((S,S,4),np.float32);im[y,x,0]=H;im[y,x,1:]=X
        def dif(ax):
            a=np.roll(im,-1,ax);c_=np.roll(im,1,ax);ma=np.roll(M,-1,ax)&M;mc=np.roll(M,1,ax)&M;a=np.where(ma[...,None],a,im);c_=np.where(mc[...,None],c_,im);L=np.linalg.norm(a[...,1:]-c_[...,1:],axis=2);return np.where((L>1e-6)&(L<.02),(a[...,0]-c_[...,0])/np.maximum(L,1e-6),0)
        gx=np.clip(dif(1),-.9,.9);gy=np.clip(dif(0),-.9,.9);z=np.maximum(N[...,2],.15);n2=np.dstack([N[...,0]/z-gx*1.0,N[...,1]/z-gy*1.0,np.ones_like(z)]);n2/=np.linalg.norm(n2,axis=2)[...,None];N=np.where(M[...,None],n2,N)
        # Täler etwas dunkler
        sig=.006/np.median(np.linalg.norm(np.diff(im[...,1:],axis=1),axis=2)[M[:,1:]&M[:,:-1]]);w1=cv2.GaussianBlur(M.astype(np.float32),(0,0),sig);mh=cv2.GaussianBlur(im[...,0]*M,(0,0),sig)/np.maximum(w1,1e-3);v=np.clip((mh-im[...,0])/.0010,0,1)*M;o[...,0]*=1-.34*v
        print(fn,p['name'],'Texel',len(X),'Höhe mm %.2f'%(H.max()*1e3),flush=True)
    # Rand der Inseln nachziehen
    wr=lambda k,i,q:cv2.imwrite(D+fn+k,(np.clip(i,0,1)*255+.5).astype(np.uint8)[::-1,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,q]);wr('_cloth_n.webp',N*.5+.5,93);wr('_cloth_o.webp',o,88)
if __name__=='__main__':
    for s in sys.argv[1:] or 'mf':
        for l in map(int,os.environ.get('LODS','0,1,2').split(',')):lauf(s,l)
