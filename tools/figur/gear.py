"""Schutzausrüstung als Abstandsfunktionen, passend auf Rumpf, Kopf, Hände und Füße."""
import numpy as np,sdf
from sdf import *
from scipy.spatial import cKDTree
nz=lambda v:v/np.linalg.norm(v)
class Shell:
    def __init__(s,P,F,smooth=0,k=6):
        P,F,_=compact(P,F);L=laplace(F,len(P));P=P.copy()
        for _ in range(smooth):P=P*.5+.5*(L@P)
        N=normals(P,F);C=P[F].mean(1);E=[.5*(P[F[:,i]]+P[F[:,(i+1)%4]]) for i in range(4)];s.P=np.concatenate([P,C,*E]);s.N=np.concatenate([N,N[F].mean(1),*[.5*(N[F[:,i]]+N[F[:,(i+1)%4]]) for i in range(4)]]);s.N/=np.linalg.norm(s.N,axis=1)[:,None]+1e-9;s.T=cKDTree(s.P);s.k=k
    def __call__(s,P):
        d,i=s.T.query(P,s.k);w=1/(d+.003)**3;w/=w.sum(1)[:,None];v=P[:,None]-s.P[i];return ((v*s.N[i]).sum(2)*w).sum(1)
G=lambda v,c,w:np.exp(-((v-c)/w)**2)
def parts(b,I):
    J=b['J'];s=b['s'];m=b['sex']=='m';f=1 if m else .9;T=I['T'];yb=I['yb'];uy=J['uarmR'][1];uz=J['uarmR'][2];F=b['F'][b['G']=='body'];P0=b['P'];W=b['W'];O=[]
    X0=-.02;T2=I['T2']
    def add(n,mat,fn,lo,hi,h,bones,col=None):O.append(dict(name=n,mat=mat,f=fn,lo=lo,hi=hi,h=h,bones=bones,col=col))
    Yn=lambda P:1.005+(P[:,1]-yb)/(uy-yb)*.415  # genormte Höhe: 1.005 Gürtel, 1.42 Schulter
    # ---- Weste
    def pads(P):
        y=Yn(P);pz=abs(P[:,2]);front=P[:,0]>X0+.0
        plate=np.maximum(np.maximum(pz-.098,1.072-y),y-1.292-.03*G(pz,0,.09));return y,pz,front,plate
    def hogu(P):
        y,pz,front,plate=pads(P);t=T(P);d=T2(P)-.047-.008*ss(1.33,1.42,y)
        # Hauptpolster vorn hebt sich ab, dazwischen Nähte
        rs=ss(.004,-.004,plate)*front;d-=.0055*rs;d+=.0065*G(plate,0,.0032)*front
        d+=.0055*(G(y,1.145,.003)+G(y,1.222,.003))*front*(plate<-.004)
        side=front*(plate>.006)|(~front)
        d+=.005*side*(G(y,1.11,.0032)+G(y,1.19,.0032)+G(y,1.27,.0032))*(pz>.03);d+=.005*G(P[:,0],X0-.0,.0035)*(pz>.1)*(y<1.31)
        d+=.005*G(y,1.345,.003)*(pz<.15)
        d=smax(d,1.017+.010*pz/.17-y,.014)
        hole=np.hypot((P[:,0]-J['uarmR'][0])*1.0,(P[:,1]-uy+.018*s))-.098*s;d=smax(d,-np.maximum(hole,uz-.048*s-pz),.016)
        d=smax(d,np.minimum(pz-uz+(.040 if m else .026),(y-1.27)*.5),.018)
        nk=np.hypot((P[:,0]-J['neck'][0]+.02)*.85,P[:,2])-.079*(1 if m else .95);d=smax(d,-np.maximum(nk*-1*-1,1.36-y),.016)
        ng=np.hypot(P[:,2],(y-1.485)*.80)-.094;d=np.where(P[:,0]>J['neck'][0]-.03,smax(d,-ng,.02),d)
        d=np.where(P[:,0]<X0-.03,smax(d,.026-pz,.01),d)
        return smax(d,-(t-.013),.004)
    def hcol(P):
        y,pz,front,plate=pads(P);n=len(P);C=np.ones((n,3));team=np.ones(n);w=np.zeros(n);r=np.full(n,.40)
        w=np.maximum(w,ss(.0035,.002,abs(y-1.033)-.004))
        rim=front*ss(.003,.0015,abs(plate-.0065)-.0022);w=np.maximum(w,rim)
        ch=y-1.325+pz*.0;w=np.maximum(w,ss(.0025,.001,abs(ch)-.0045)*(pz<.15))
        rr=np.hypot(y-1.185,P[:,2]);w=np.maximum(w,front*(plate<0)*np.maximum(ss(.002,.0006,abs(rr-.034)-.0026),ss(.002,.0006,rr-.012)))
        C[:]=np.where(w[:,None]>.5,.93,1.);team=1-w
        dk=ss(-.004,-.012,T(P)-.040)*0;return C,team,r
    add('hogu','gear',hogu,[-.24,yb-.03,-.27],[.26,uy+.16,.27],.0042,('spine',),hcol)
    def lace(P):
        y=Yn(P);t=T(P);d=np.full(len(P),1.);z=P[:,2]
        for yy in(1.09,1.16,1.23,1.30,1.36):
            for q in(-1,1):d=np.minimum(d,np.hypot(t-.043,(y-yy-q*z*.6))-.0048)
        return np.maximum(np.maximum(d,abs(z)-.05),P[:,0]-X0+.03)
    add('laces','gear',lace,[-.24,yb,-.07],[-.02,uy+.05,.07],.0036,('spine',),lambda P:(np.full((len(P),3),.9),np.zeros(len(P)),np.full(len(P),.7)))
    # ---- Gürtel
    D=I['D'];BK=lambda P:(np.full((len(P),3),.022)+(.02*(np.sin(P[:,1]*2600)>.2))[:,None],np.zeros(len(P)),np.full(len(P),.75))
    def bx(P,c,r,R,rd=.002):return box(P,c,r,R,rd)
    g=np.linspace(0,.3,600);ln=np.c_[g,np.full(600,yb),np.zeros(600)];kx=g[np.argmax(D(ln)>0)]+.006
    from scipy.spatial.transform import Rotation as Ro
    def belt(P):
        t=D(P);ang=np.arctan2(P[:,2],P[:,0]);yy=P[:,1]-yb-.004*np.sin(P[:,2]*11);d=np.maximum(abs(t-.006)-.0038,abs(yy)-.0235)+.0012*G(yy,.0,.0014)+.0008*np.cos(yy*900)
        k=smin(ell(P,[kx+.004,yb,0],[.018,.024,.021]),bx(P,[kx+.006,yb+.002,0],[.012,.02,.013],Ro.from_euler('x',35,degrees=True).as_matrix()),.006);d=smin(d,k,.004)
        for q in(-1,1):
            c=np.array([kx+.036,yb-.105,q*.042]);v0=1;R=(Ro.from_euler('z',15,degrees=True)*Ro.from_euler('x',-q*17,degrees=True)).as_matrix();v=(P-c)@R;d=np.minimum(d,bx(P,c+[.006*0,0,0],[.0028,.100,.018],R)+.0011*G(v[:,2],.0125,.001)+.0011*G(v[:,2],-.0125,.001)+.0008*np.cos(v[:,2]*900))
        return d
    def bcol(P):
        C=np.full((len(P),3),.028);tip=(P[:,1]<yb-.17)&(P[:,0]>kx-.01);C[tip]=[.55,.38,.10];return C,np.zeros(len(P)),np.full(len(P),.72)
    add('belt','gear',belt,[-.25,yb-.27,-.26],[.26,yb+.04,.26],.0036,('belt',),bcol)
    # ---- Kopfschutz (Koordinaten relativ zu den Augen)
    e=(b['eye']['L']+b['eye']['R'])/2;hw=(W['head']+W['neck'])[F].min(1)>.5;ear=((abs(P0[F][:,:,2]).max(1)>.079)&(P0[F][:,:,1].min(1)>e[1]-.06))|((abs(P0[F][:,:,2]).max(1)>.0725)&(abs(P0[F][:,:,1].mean(1)-e[1]+.016)<.045)&(abs(P0[F][:,:,0].mean(1)-e[0]+.092)<.036))
    H=Shell(P0,F[hw&~ear],7);Hr=Shell(P0,F[hw],1)
    def hc(P):v=P-e;return v[:,0],v[:,1],abs(v[:,2]),np.c_[v[:,:2],abs(v[:,2])]
    # Gesichtsöffnung
    def opening(x,y,z):
        a=np.maximum(z/.0605,0);o=((a**3.2+np.maximum((y+.045)/.088,0)**3.2)**(1/3.2)-1)*.06;return np.maximum(o,-.055-x)
    def helm(P):
        x,y,z,v=hc(P);h=H(P);d=h-.0235-.006*ss(.02,.06,y)*ss(-.06,.0,x)
        d=smin(d,ell(v,[-.088,-.022,.078],[.056,.060,.040]),.03);d=smin(d,ell(v,[-.165,-.03,0],[.040,.055,.070]),.05)
        o=opening(x,y,z);d=smax(d,-o,.012)
        low=-.092+ss(-.06,-.17,x)*.022;d=smax(d,low-y,.012);d=smax(d,-smax(-.030-(y+.03)*.12-x,y+.004,.05),.012)
        # Polstersegmente
        gr=G(z,.034,.0032)*ss(.052,.062,y);gr=np.maximum(gr,G(y-.062+z*.22,0,.0032)*(z>.034)*ss(-.13,-.10,x));gr=np.maximum(gr,G(x+.095,0,.0032)*(z<.034)*(y>.06));gr=np.maximum(gr,G(x+.045,0,.0032)*(z<.034)*(y>.06))
        gr=np.maximum(gr,G(x+.140+y*.2,0,.0032)*(y>-.09)*(y<.055)*(z>.02));gr=np.maximum(gr,G(z,.022,.003)*(x<-.14)*(y<.06))
        gr=gr*ss(.040,.048,np.where(z>.05,np.hypot(x+.088,y+.018),1.));d+=.0068*gr;d-=.0022*G(o,.007,.004)
        # Ohrmuschel: Ringe und Öffnungen
        r=np.hypot(x+.088,(y+.018));sd=z>.045
        d=smin(d,smax(r-.0335,z-.113,.006),.010);d+=.004*sd*G(r,.0345,.0022)
        for q in range(6):a=q*np.pi/3;d=np.where(sd,smax(d,-np.maximum(np.hypot(x+.088-.0142*np.cos(a),y+.018-.0142*np.sin(a))-.0044,.106-z),.002),d)
        d=np.where(sd,smax(d,-np.maximum(r-.0050,.106-z),.002),d)
        for cx,cz in((-.070,.0),(-.115,.0),(-.02,.0),(-.075,.052),(-.115,.05)):d=np.where(y>.045,smax(d,-(np.hypot((x-cx)/2.2,z-cz)-.0048),.003),d)
        return smax(d,-(h-.004),.003)
    def hecol(P):
        x,y,z,v=hc(P);n=len(P);w=np.zeros(n);r=np.hypot(x+.088,y+.018);w=np.maximum(w,(z>.08)*ss(.0015,.0005,abs(r-.029)-.0012))
        o=opening(x,y,z);w=np.maximum(w,ss(.0012,.0004,abs(o-.0165)-.0014)*(x>-.05)*(y>-.02))
        inner=ss(.012,.006,H(P));C=np.where(w[:,None]>.5,.93,1.)*np.ones((n,3));C=C*(1-inner[:,None])+.05*inner[:,None];return C,(1-w)*(1-inner),np.full(n,.42)+.3*inner
    add('helm','gear',helm,[e[0]-.26,e[1]-.115,-.145],[e[0]+.07,e[1]+.165,.145],.0040,('head',),hecol)
    def strap(P):
        x,y,z,v=hc(P);h=Hr(P);ln=x+.052-(y+.09)*-.35;d=np.maximum(abs(h-.0035)-.0022,abs(ln)-.0095);cup=np.maximum(abs(h-.0055)-.0042,np.hypot(ln*1.0,z*.55)-.020)
        return np.maximum(np.minimum(d,cup),np.maximum(y+.068,-.165-y))
    add('strap','gear',strap,[e[0]-.12,e[1]-.17,-.10],[e[0]+.03,e[1]-.06,.10],.0030,('head',),lambda P:(np.full((len(P),3),.035),np.zeros(len(P)),np.full(len(P),.6)))
    # ---- Hände, Füße
    for S,q in(('L',-1),('R',1)):
        h=J['hand'+S];d=I['d'][S];pn=-np.array([0,np.sin(.72),q*np.cos(.72)]);hm=(W['hand'+S]+W['farm'+S])[F].min(1)>.6;HS=Shell(P0,F[hm],1,4);HM=Shell(P0,F[hm],4,5)
        kn=(J['handEnd'+S]-h)@d
        def glove(P,h=h,d=d,pn=pn,HS=HS,HM=HM,kn=kn):
            v=P-h;x=v@d;n=v@pn;t=HS(P);dorsal=ss(.006,-.010,n);o=HM(P)-.0055-.0065*dorsal*ss(-.03,0,x)
            o+=.0045*dorsal*(G(x,kn*.45,.0028)+G(x,kn*.88,.0028));fing=ss(kn-.004,kn+.004,x)*dorsal
            o=smax(o,x-kn-.020*dorsal-.0*fing,.006);o=smax(o,-.062-x,.004);o+=.003*(G(x,-.018,.0022)+G(x,-.050,.002))
            return o
        def gcol(P,h=h,d=d,pn=pn,kn=kn):
            v=P-h;x=v@d;n=v@pn;C=np.full((len(P),3),.86);t=np.zeros(len(P));st=(x<-.02)&(x>-.047);C[st]=1.;t[st]=1.;pal=n>.012;C[pal&(x>-.01)]=.11;return C,t,np.full(len(P),.5)
        add('glove'+S,'gear',glove,(h+np.minimum(-d*.08,d*.15)-.065).tolist(),(h+np.maximum(-d*.08,d*.15)+.065).tolist(),.0034,('hand'+S,),gcol)
        a=J['foot'+S];tb=J['toe'+S];fm=(W['foot'+S]+W['shin'+S]+W['toe'+S])[F].min(1)>.6;FS=Shell(P0,F[fm],2,5)
        def sock(P,a=a,tb=tb,FS=FS):
            x=P[:,0];y=P[:,1];o=FS(P)-.0042;top=ss(.030,.045,y)*ss(a[0]+.02,a[0]+.045,x);o-=.0045*top*(ss(.0,.02,x-a[0]-.03))
            for c in(a[0]+.062,a[0]+.094,a[0]+.126):o+=.0045*top*G(x,c,.0024)
            o=smax(o,x-(tb[0]-.012)+.12*(P[:,2]-a[2])*q,.004);o=smax(o,y-a[1]-.088*s,.004);o+=.0025*G(y,a[1]+.078*s,.002)
            return smax(o,-(np.hypot(x-a[0]+.062*s,y-.024)-.027),.006)
        def scol(P,a=a):
            C=np.full((len(P),3),.88);t=np.zeros(len(P));x=P[:,0];y=P[:,1];pad=(y>.036)&(x>a[0]+.034)&(np.minimum.reduce([abs(x-a[0]-c) for c in(.062,.094,.126)])>.0035);C[pad]=.13;bd=y>a[1]+.070*s;C[bd]=1.;t[bd]=1.;return C,t,np.full(len(P),.7)
        add('sock'+S,'gear',sock,[a[0]-.10,-.01,a[2]-.085],[tb[0]+.03,a[1]+.105,a[2]+.085],.0034,('foot'+S,),scol)
    return O,dict(H=H,e=e,kx=kx)
def collar(b,I):
    """Schwarzer Kragen (Dan-Träger) entlang des V-Ausschnitts der Jacke"""
    D=I['D'];J=b['J'];s=b['s'];m=b['sex']=='m';nk=J['neck'];yv=I['yv']
    def vedge(P):
        vw=.004+clamp((P[:,1]-yv)/(.2*s),0,1)*.062;a=np.where(P[:,0]>nk[0]-.03,abs(P[:,2])-vw,1);ring=np.hypot((P[:,0]-(nk[0]-.012)-(nk[1]-P[:,1])*.25)*.95,P[:,2])-.074*(1 if m else .92);r=np.where(P[:,1]>nk[1]-.10,ring,1);return np.where(P[:,0]>nk[0]+.01,a,np.minimum(a,r))
    def f(P):
        v=vedge(P);d=np.maximum(np.maximum(abs(D(P)-.0015)-.0042,abs(v-.006)-.0205),yv-.02-P[:,1]);d+=.0011*G(v,.022,.0012)+.0011*G(v,-.010,.0012);return smax(d,P[:,1]-nk[1]-.03,.004)
    return dict(name='collar',mat='gear',f=f,lo=[-.16,yv-.04,-.15],hi=[.19,nk[1]+.05,.15],h=.0040,bones=('spine',),col=lambda P:(np.full((len(P),3),.03),np.zeros(len(P)),np.full(len(P),.8)))
