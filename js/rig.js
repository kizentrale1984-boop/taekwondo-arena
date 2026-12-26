// Bringt eine Figur in Bewegung: mischt Haltungen, setzt Füße auf den Boden, löst Knie und Ellbogen, lässt Stoff schwingen.
import * as T from '../lib/three.min.js';
import {TECH,FPS} from './combat.js';
import {C,CH,NC,YAW,STANCE,BLOCK,ATTENTION,FEET,REST_FEET,MOVES,mirror,evalMove,evalFein,evalGlatt,IDLE} from './moves.js';
import {treffer,reagiere,leer} from './treffer.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),D=Math.PI/180,UP=V(0,1,0);
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const wrap=d=>((d+540)%360+360)%360-180;
const m4=new T.Matrix4(),t1=V(),t2=V(),t3=V(),ONE=V(1,1,1);
// Drehung, deren y-Achse gegen dir zeigt und deren x-Achse nach front
function basis(dir,front,q=Q()){const y=t1.copy(dir).negate().normalize(),x=t2.copy(front).addScaledVector(y,-front.dot(y));if(x.lengthSq()<1e-6)x.set(y.y,-y.x,0);x.normalize();const z=t3.crossVectors(x,y);return q.setFromRotationMatrix(m4.makeBasis(x,y,z))}
function basisZ(dir,hinge,q=Q()){const y=t1.copy(dir).negate().normalize(),z=t2.copy(hinge).addScaledVector(y,-hinge.dot(y));if(z.lengthSq()<1e-6)z.set(0,0,1);z.normalize();const x=t3.crossVectors(y,z);return q.setFromRotationMatrix(m4.makeBasis(x,y,z))}
const lean=(x,z,yaw,q)=>{const l=x*x+z*z;const up=V(x,Math.sqrt(Math.max(.0004,1-l)),z).normalize();q.setFromUnitVectors(UP,up);return q.multiply(Q().setFromAxisAngle(UP,-yaw*D))};
const mSTANCE={L:STANCE,R:mirror(STANCE)},mBLOCK={L:BLOCK,R:mirror(BLOCK)};
const mirFeet=f=>({L:[f.R[0],-f.R[1],-f.R[2]],R:[f.L[0],-f.L[1],-f.L[2]]});
const mFEET={L:FEET,R:mirFeet(FEET)};
// Weicher Übergang: übernimmt beim Wechsel der Haltung auch den Schwung (Polynom 5. Grades von Lage x und Tempo v auf null)
function sanft(x,v,T,t){if(t>=T)return 0;const s=x<0?-1:x>0?1:Math.sign(v);x*=s;v*=s;if(v<0&&x>0)T=Math.min(T,-5*x/v);if(t>=T)return 0;const a0=Math.max(0,(-8*v*T-20*x)/(T*T)),T2=T*T,T3=T2*T,A=-(a0*T2+6*v*T+12*x)/(2*T3*T2),B=(3*a0*T2+16*v*T+30*x)/(2*T2*T2),D3=-(3*a0*T2+12*v*T+20*x)/(2*T3);return s*(((((A*t+B)*t+D3)*t+a0/2)*t+v)*t+x)}
class Spring{ // schwingendes Stoffteil: Spitze hängt träge an einem Knochen
  constructor(rest,o){this.rest=rest;this.len=rest.length();this.dir=rest.clone().normalize();this.p=null;this.v=V();this.o=o}
  step(dt,pos,q,out,weg){const o=this.o,want=t1.copy(this.rest).applyQuaternion(q).add(pos);if(!this.p||this.p.distanceTo(want)>1.2){this.p=want.clone();this.v.set(0,0,0)}
    const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let i=0;i<n;i++){this.v.x+=(want.x-this.p.x)*o.k*h;this.v.y+=(want.y-this.p.y)*o.k*h-(o.g||0)*h;this.v.z+=(want.z-this.p.z)*o.k*h;this.v.multiplyScalar(Math.exp(-o.d*h));this.p.addScaledVector(this.v,h);t2.copy(this.p).sub(pos);const l=t2.length()||1;this.p.copy(pos).addScaledVector(t2,this.len/l)}
    if(o.floor&&this.p.y<.03)this.p.y=.03;
    if(weg&&weg(this.p)){t2.copy(this.p).sub(pos);this.p.copy(pos).addScaledVector(t2,this.len/(t2.length()||1))}
    const cur=t2.copy(this.p).sub(pos).normalize(),w=t1.copy(want).sub(pos).normalize();const ang=Math.acos(clamp(cur.dot(w),-1,1));const r=Q().setFromUnitVectors(w,cur);if(ang>o.max){r.slerp(Q(),1-o.max/ang);this.v.multiplyScalar(.9)}
    return out.copy(r).multiply(q)}
}
// Nur „Ultra“: Körper als einfache Formen, damit Hände und Unterarme nicht in Weste, Beinen oder Gegner verschwinden.
// Weste im Brustraum: Ellipse (Mitte 6 cm vor der Achse), Maße aus dem Modell
const WX=.06,WA=.152,WB=.186,HR=.046,c1=V(),c2=V(),c3=V(),c4=V(),c5=V(),qi=Q();
const inWeste=(p,pos,q,s,rad,vor,out)=>{ // schiebt p aus der Weste, bevorzugt nach vorn; liefert die Tiefe
  const l=c1.copy(p).sub(pos).applyQuaternion(qi.copy(q).invert()),y=l.y/s,w=ss(-.27,-.20,y)*(1-ss(.20,.27,y));if(w<=0)return 0;const A=WA*s+rad,B=WB*s+rad,u=(l.x-WX*s)/A,v=l.z/B,r2=u*u+v*v;if(r2>=1)return 0;
  let du=u+vor,dv=v;const n=Math.hypot(du,dv)||1;du/=n;dv/=n;const b=u*du+v*dv,t=(-b+Math.sqrt(Math.max(0,b*b+1-r2)))*w;out.set(du*A*t,0,dv*B*t).applyQuaternion(q);return out.length()};
const inKapsel=(p,a,b,R,bias,out)=>{const d=c1.copy(b).sub(a),L=d.lengthSq()||1,t=clamp(c2.copy(p).sub(a).dot(d)/L,0,1),n=c2.copy(p).sub(a).addScaledVector(d,-t),m=n.length();if(m>=R)return 0;const e=c3.copy(n).divideScalar(R).add(bias);e.addScaledVector(d,-e.dot(d)/L);const el=e.length();if(el<1e-5)return 0;e.divideScalar(el);const k=n.dot(e),x=-k+Math.sqrt(Math.max(0,k*k+R*R-m*m));out.copy(e).multiplyScalar(x);return x};
// wie inWeste, aber der Weg hinaus geht in eine feste Richtung dir (waagerecht, Länge 1)
const ausWeste=(p,pos,q,s,rad,dir,out)=>{qi.copy(q).invert();const l=c1.copy(p).sub(pos).applyQuaternion(qi),y=l.y/s,w=ss(-.27,-.20,y)*(1-ss(.20,.27,y));if(w<=0)return 0;const A=WA*s+rad,B=WB*s+rad,u=(l.x-WX*s)/A,v=l.z/B,r2=u*u+v*v;if(r2>=1)return 0;const e=c2.copy(dir).applyQuaternion(qi),du=e.x/A,dv=e.z/B,a=du*du+dv*dv,b=u*du+v*dv;if(a<1e-6)return 0;const t=(-b+Math.sqrt(Math.max(0,b*b-a*(r2-1))))/a*w;out.copy(dir).multiplyScalar(t);return t};
// kürzeste Verbindung zweier Strecken (von der zweiten zur ersten), s = Stelle auf der ersten
const AB={s:0};function abstand(p1,q1,p2,q2,out,r){const d=c1.copy(q1).sub(p1),e=c2.copy(q2).sub(p2),w=c3.copy(p1).sub(p2),a=d.dot(d),g=e.dot(e),f=e.dot(w),c=d.dot(w),b=d.dot(e),n=a*g-b*b;let s=n>1e-9?clamp((b*f-c*g)/n,0,1):0,t=(b*s+f)/g;if(t<0){t=0;s=clamp(-c/a,0,1)}else if(t>1){t=1;s=clamp((b-c)/a,0,1)}r.s=s;return out.copy(w).addScaledVector(d,s).addScaledVector(e,-t)}
// Platz im Nahkampf: ab diesem Abstand rücken die Figuren sichtbar auseinander; RAND Luft zwischen Beinen, TEILE Anteil jedes Kämpfers, LA Vorausschau in s, F1/F2 Tempo hin/zurück, SA/SB ab wann ein Treffer die Bahn freigibt
const PLATZ_AB=1.16,PLATZ=.3,RAND=.03,TEILE=.8,BZ=.4,F1=80,F2=18,EY=.3,ME=4,CA=.36,LA=.05,SA=1.15,SB=1.6;
// Bogen für unterbrochene hohe Tritte: ab welchem Winkel (rad), wie weit nach vorn, wie stark das Knie beugt, zusätzliche Zeit in s
const GR=.135,BG0=1.3,BG1=2.1,BGV=.65,BGF=.35,BGT=.12;
// Naeryo: ab wann der Fuß ausweicht (Bewegungsphase), wie weit höchstens, Tempo hin/zurück; Prüfpunkte an Schienbein, Knöchel, Fuß und Zehen
const NA0=.85,NA1=1.0,NA2=1.2,NTOL=.015,NMAX=.55,NARM=.05,NVOR=.28,NV=11,NF2=20,NPKT=[[.45,0,.045],[.75,0,.045],[1,0,.045],[1,.5,.035],[1,1,.03]];
const NULL=V(),feder=(o,z,w,dt)=>{let r=dt;while(r>1e-5){const h=Math.min(r,1/240);r-=h;o.v.addScaledVector(c1.copy(z).sub(o.p),w*w*h).multiplyScalar(Math.exp(-2*w*h));o.p.addScaledVector(o.v,h)}return o.p};
export class Rig{
  constructor(fig){
    this.fig=fig;this.fein=!!fig.fein;this.weich=fig.weich??!!fig.fein;const b=this.b=fig.body;this.id=b.id;this.n=b.bones.length;this.rest=b.bones.map(x=>V(...x.pos));
    this.P=this.rest.map(p=>p.clone());this.Q=this.rest.map(()=>Q());this.S=this.rest.map(()=>1);
    const r=n=>this.rest[this.id[n]];this.R=r;this.s=b.s;
    this.len={};this.dirs={};
    for(const S of'LR'){this.len['th'+S]=r('shin'+S).distanceTo(r('thigh'+S));this.len['sh'+S]=r('foot'+S).distanceTo(r('shin'+S));this.len['ua'+S]=r('farm'+S).distanceTo(r('uarm'+S));this.len['fa'+S]=r('hand'+S).distanceTo(r('farm'+S));
      const th=r('shin'+S).clone().sub(r('thigh'+S)).normalize(),sh=r('foot'+S).clone().sub(r('shin'+S)).normalize();this.dirs['th'+S]=basis(th,V(1,0,0)).invert();this.dirs['sh'+S]=basis(sh,V(1,0,0)).invert();
      const a=r('farm'+S).clone().sub(r('uarm'+S)).normalize();this.dirs['a'+S]=basis(a,V(1,0,0)).invert();}
    this.cur=new Float64Array(NC).fill(0);this.cur.set(STANCE);this.off=new Float64Array(NC);this.offV=new Float64Array(NC);this.tgt=new Float64Array(NC);this.prevT=new Float64Array(NC);this.tmp=new Float64Array(NC);this.tmp2=new Float64Array(NC);this.vel=new Float64Array(NC);this.basis=new Float64Array(NC);this.basis.set(STANCE);this.offV=new Float64Array(NC);this.hs={L:{p:null,v:V()},R:{p:null,v:V()}};this.gw=V();this.qk=null;
    this.feet={};for(const S of'LR')this.feet[S]={x:0,z:0,yaw:0,lift:0,step:null,init:false,he:0};
    this.key='';this.time=0;this.blockW=0;this.cl=0;this.move=V();this.imp=V();this.impV=V();this.twist=0;this.twistV=0;this.shake=0;this.phase=0;this.dip=this.dipV=0;this.sw=V();this.swV=V();this.va=[0,0,0,0,0,0];this.re=null;this.rl=leer();this.rf={L:[0,0],R:[0,0]};
    const sp=(n,tip,o)=>[n,new Spring(tip,o)];
    this.sp=[];for(const S of'LR'){const sd=r('foot'+S).clone().sub(r('shin'+S)).normalize();this.sp.push(['hem'+S,'shin'+S,new Spring(sd.clone().multiplyScalar(.25),{k:900,d:13,g:3,max:.42})]);const ad=r('hand'+S).clone().sub(r('farm'+S)).normalize();this.sp.push(['cuff'+S,'farm'+S,new Spring(ad.multiplyScalar(.2),{k:900,d:14,g:3,max:.4})]);
      this.sp.push(['belt1'+S,'hips',new Spring(V(.01,-.12,S==='L'?-.02:.02),{k:60,d:3.2,g:22,max:1.5})]);this.sp.push(['belt2'+S,'belt1'+S,new Spring(V(0,-.12,S==='L'?-.01:.01),{k:40,d:3,g:22,max:1.2})])}
    this.sp.push(['flapF','hips',new Spring(V(.02,-.2,0),{k:300,d:9,g:3,max:.45})],['flapB','hips',new Spring(V(-.02,-.2,0),{k:300,d:9,g:3,max:.5})]);
    if(b.sex==='f')this.sp.push(['pony1','head',new Spring(r('pony2').clone().sub(r('pony1')),{k:160,d:5,g:9,max:.8})],['pony2','pony1',new Spring(r('pony3').clone().sub(r('pony2')),{k:60,d:3.6,g:14,max:.9})],['pony3','pony2',new Spring(V(-.005,-.13,0),{k:40,d:3.2,g:14,max:.9})]);
  }
  // Schalter „Weiche Bewegungen“: gemerkte Zwischenwerte verwerfen, damit nichts springt
  setWeich(v){if(this.weich===v)return;this.weich=v;if(this.feinMit)this.fein=v;this.ma=this.pk=this.ab=null;this.rw=0;this.dk=0;this.gz1=null;this.hs.L.p=this.hs.R.p=null;for(const S of'LR')this.feet[S].ro=0}
  masse(S,z,dt,frei,A,luft,solve,merk){const F=(this.ma??={L:{},R:{}})[S];if(!F.p||F.p.distanceTo(z)>1.3){F.p=z.clone();F.v=V();F.z=z.clone();F.w=0;merk();return}
    const g=z.clone().sub(F.z).divideScalar(dt);if(this.fein&&this.neu)g.copy(F.v);F.z.copy(z);F.w=frei||!luft?Math.max(0,F.w-dt*(frei?10:7)):F.w<.02?1:Math.min(1,F.w+dt*30);
    if(F.w<.02){F.v.lerp(g,.6);F.p.copy(z);merk();return}
    const w=A==='down'?38:46;let r=dt;while(r>1e-6){const h=Math.min(r,1/240);r-=h;F.v.addScaledVector(t1.copy(z).sub(F.p),w*w*h).addScaledVector(t1.copy(F.v).sub(t2.copy(g).multiplyScalar(.55)),-2*w*h);F.p.addScaledVector(F.v,h)}
    F.p.y=Math.max(F.p.y,Math.min(z.y,.066*this.s));const e=F.w*F.w*(3-2*F.w);solve(z.lerp(F.p,e))}
  // Hand und Unterarm aus eigenem Körper und Gegner herausdrücken. Sh Schulter, z Handziel; gibt das verschobene Ziel zurück
  frei(S,Sh,z,pp,geg,dt,faust){const q=S==='L'?-1:1,s=this.s,I=this.id,P=this.P,Qq=this.Q,ua=this.len['ua'+S],fa=this.len['fa'+S],o=(this.fo??={L:{p:V(),v:V()},R:{p:V(),v:V()}})[S],need=(this.fn??=V()).set(0,0,0),x=c4,out=c5;
    const lat=(this.f1??=V()).set(.25,.35,q*.55).applyQuaternion(Qq[I.hips]),T0=S==='L'?'R':'L',g=geg&&geg.P[I.hips].distanceToSquared(P[I.hips])<4?geg:null,J=g?.id;
    for(let it=0;it<5;it++){const d=(this.f2??=V()).copy(z).add(need).sub(Sh),L=clamp(d.length(),.12,(ua+fa)*.995);d.normalize();const a=Math.acos(clamp((ua*ua+L*L-fa*fa)/(2*ua*L),-1,1)),n=(this.f3??=V()).copy(pp).addScaledVector(d,-pp.dot(d)).normalize(),El=(this.f4??=V()).copy(Sh).addScaledVector(d,Math.cos(a)*ua).addScaledVector(n,Math.sin(a)*ua),W=(this.f5??=V()).copy(Sh).addScaledVector(d,L).sub(El);let mx=0;const e=(this.f6??=V()).set(0,0,0);
      const nimm=(t,k=1)=>{const l=out.length()*k/Math.max(.55,Math.min(1,t));if(l>mx){mx=l;e.copy(out).setLength(l)}};
      for(let j=0;j<4;j++){const t=j===3?1+.06*s/fa:.4+.3*j,R=HR*s*(j===3?1:.9);x.copy(El).addScaledVector(W,t);
        if(inWeste(x,P[I.chest],Qq[I.chest],s,R,.45,out))nimm(t);
        for(const K of'LR'){const A=P[I['thigh'+K]],B=P[I['shin'+K]];if(inKapsel(x,A,B,.083*s+R,lat,out))nimm(t)}
        if(inKapsel(x,P[I.head],P[I.neck],.095*s+R,lat,out))nimm(t);
        if(S==='R'&&this.hands?.L&&inKapsel(x,P[I.farmL],this.hands.L,.042*s+R,lat,out))nimm(t);
        if(g&&!faust){const G=g.P,b=NULL;if(inWeste(x,G[J.chest],g.Q[J.chest],g.s,R,0,out))nimm(t,.9);if(inKapsel(x,G[J.head],G[J.neck],.10*g.s+R,b,out))nimm(t,.9);for(const K of'LR'){if(inKapsel(x,G[J['shin'+K]],G[J['foot'+K]],.058*g.s+R,b,out))nimm(t,.9);if(inKapsel(x,G[J['thigh'+K]],G[J['shin'+K]],.08*g.s+R,b,out))nimm(t,.9);if(g.hands&&inKapsel(x,G[J['farm'+K]],g.hands[K],.04*g.s+R,b,out))nimm(t,.5)}}}
      if(mx<.001)break;need.add(e)}
    if(need.length()>.3)need.setLength(.3);if(faust)need.multiplyScalar(1-faust);return z.add(feder(o,need,need.lengthSq()>o.p.lengthSq()?62:26,dt))}
  // Verschiebung des Knöchels, damit Oberschenkel und Unterschenkel nicht in den Beinen des Gegners stecken. H Hüfte, K Knie, F Knöchel
  beinFrei(o,g,H,K,F,kw,dt,q,qPel,tritt){const need=(this.g1??=V()).set(0,0,0),J=g.id,G=g.P,rand=RAND*this.s;
    // Ein paar Bilder vorausschauen, sonst kommt das Ausweichen bei schnellen Beinen zu spät
    const vk=this.h1??=V(),vf=this.h2??=V();vk.set(0,0,0);vf.set(0,0,0);if(o.K&&o.kw>.02&&dt>.004){vk.copy(K).sub(o.K).multiplyScalar(LA/dt).clampLength(0,.3);vf.copy(F).sub(o.F).multiplyScalar(LA/dt).clampLength(0,.45)}(o.K??=V()).copy(K);(o.F??=V()).copy(F);o.kw=kw;
    if(kw>.02&&F.distanceToSquared(G[J.hips])<2.6&&!g.liegt){const eig=tritt?this.schlag:0,w=(1-eig)*(g.schlag>.5?1:TEILE);if(w>.01){
      const zur=(this.g2??=V()).copy(H).sub(G[J.hips]).setY(0).normalize().multiplyScalar(BZ).addScaledVector((this.g3??=V()).set(0,0,q).applyQuaternion(qPel).setY(0),.25).addScaledVector(o.p,ME),k=this.g4??=V(),f=this.g5??=V(),n=this.g6??=V(),e=this.g7??=V();
      for(let it=0;it<5;it++){let mx=0;for(const vor of LA?[0,1]:[0]){k.copy(K).addScaledVector(need,.45);f.copy(F).add(need);if(vor){k.add(vk);f.add(vf)}for(const T of'LR')for(let i=0;i<4;i++){const os=i&1,gs=i>>1,R=(os?.054:.078)*this.s+(gs?.054:.078)*g.s+rand;abstand(os?k:H,os?f:k,G[J[(gs?'shin':'thigh')+T]],G[J[(gs?'foot':'shin')+T]],n,AB);const d=n.length();if(d>=R)continue;e.copy(n).divideScalar(R);e.y*=EY;e.add(zur);const el=e.length();if(el<1e-4)continue;e.divideScalar(el);const b=n.dot(e),x=(-b+Math.sqrt(Math.max(0,b*b+R*R-d*d)))/(os?Math.max(.5,.45+.55*AB.s):Math.max(.3,AB.s*.5));if(x>mx){mx=x;(this.g8??=V()).copy(e)}}}
        if(mx<.002)break;need.addScaledVector(this.g8,Math.min(mx,.2))}
      const L=need.length();if(L>CA)need.multiplyScalar(CA/L);need.multiplyScalar(w*Math.min(1,kw*3))}}
    return feder(o,need,need.lengthSq()>o.p.lengthSq()?F1:F2,dt)}
  // Naeryo Chagi im Nahkampf: Nach dem Auftreffen gleitet das Bein vor dem Gegner herunter, statt durch Kopf und Brust zu fallen.
  // Ohne Berührung bleibt die Bewegung unverändert. Liefert die Verschiebung des Knöchels
  absetzen(o,g,S,H,K,F,kw,dt,an){const need=(this.n1??=V()).set(0,0,0);if(an&&kw>.02&&!g.liegt){const J=g.id,G=g.P,s=this.s,p=this.p,zur=(this.n2??=V()).copy(H).sub(G[J.chest]).setY(0).normalize(),bias=(this.n3??=V()).copy(zur).multiplyScalar(2.6),
      zeh=(this.n4??=V()).copy(this.P[this.id['toe'+S]]).sub(this.P[this.id['foot'+S]]),x=this.n5??=V(),out=this.n6??=V(),weich=NTOL*(1-ss(NA1,NA2,p)),kv=(this.n7??=V()).set(0,0,0);if(o.k)kv.copy(G[J.head]).sub(o.k).clampLength(0,.12);(o.k??=V()).copy(G[J.head]); // der Kopf nickt nach dem Treffer nach vorn: ein Bild vorausschauen
      for(let it=0;it<5;it++){let mx=0;for(const[t,z,rad]of NPKT){x.copy(K).lerp(F,t).addScaledVector(need,Math.min(1,t)).addScaledVector(zeh,z);const R=rad*s-weich;
          let l=ausWeste(x,G[J.chest],g.Q[J.chest],g.s,R,zur,out);(this.n8??=V()).copy(x).sub(kv);const k=inKapsel(this.n8,G[J.head],G[J.neck],.105*g.s+R,bias,c5);if(k>l)l=k;
          if(g.hands&&need.length()<NARM)for(const U of'LR'){const q=Math.max(inKapsel(x,G[J['farm'+U]],g.hands[U],.040*g.s+R,bias,c5),inKapsel(x,G[J['uarm'+U]],G[J['farm'+U]],.045*g.s+R,bias,c5));if(q*.8>l)l=q*.8}
          if(l/t>mx)mx=l/t}
        if(mx<.002)break;need.addScaledVector(zur,Math.min(mx,.25))}
      // nicht so weit, dass das Bein unter der eigenen Hüfte zusammenklappt: sonst schlägt das Knie um
      const vor=x.copy(F).sub(H).dot(zur)*-1,frei=Math.min(NMAX,Math.max(0,vor-NVOR*s));if(need.length()>frei)need.setLength(frei);need.multiplyScalar(ss(NA0,NA1,p)*Math.min(1,kw*3))}
    // hinein in die Berührung folgt der Fuß sofort, danach kehrt er weich auf seine Bahn zurück
    if(need.lengthSq()>=o.p.lengthSq()){const d=(this.n9??=V()).copy(need).sub(o.p);d.clampLength(0,NV*dt);o.p.add(d);o.v.set(0,0,0);return o.p}return feder(o,need,NF2,dt)}
  // Sichtbare Reaktion auslösen; ein neuer Treffer ersetzt den alten
  reagiere(o){if(this.weich&&this.re){const r=this.r0??=new Float64Array(NC);for(let i=0;i<NC;i++)r[i]=this.rl[i];this.rw=1}this.re=treffer(o)}
  reset(){this.ma=this.pk=this.ab=null;this.nz=null;this.fo=this.bo=this.fq=this.go=null;this.hr=undefined;this.rw=0;this.re=null;this.rl.fill(0);this.vel.fill(0);this.hs.L.p=this.hs.R.p=null;this.qk=null;this.fig.cloth?.reset();for(const S of'LR')this.feet[S].init=false;this.sp.forEach(s=>s[2].p=null);this.key='';this.imp.set(0,0,0);this.impV.set(0,0,0)}
  // Treffer-Impuls (Richtung im Kämpferraum)
  hit(x,z,s,tech,pow){this.pw=pow?clamp(.62+pow/52,.7,1.7):.8;this.by=tech;this.impV.x+=x*s;this.impV.z+=z*s;this.push=Math.abs(z)>.3?Math.sign(z):0;this.twistV+=(z?Math.sign(z):1)*s*34;this.shake=1}
  // f: Kämpfer aus der Kampflogik; o: {target:V3|null, show:'bow'|'win'|'lose'|'att'|null, showT}
  update(f,dt,o={}){
    // Neu aufgestellt (Rundenbeginn): Füße mitnehmen, sonst stehen sie noch am alten Platz und die Figur sackt zusammen
    if(this.fein){if(this.ox!==undefined&&Math.hypot(f.x-this.ox,f.z-this.oz)>.6)this.reset();this.ox=f.x;this.oz=f.z}
    this.time+=dt;for(let i=0;i<NC;i++)this.cur[i]-=this.rl[i];const A=f.act,st=mSTANCE[f.front];let key=A+(A==='attack'?f.lastAtk:'')+(o.show||''),move=null,p=0,mir=false,s0=st,s1=st,flip=false;
    if(o.show){if(o.show==='att'){this.tgt.set(ATTENTION)}else{const m=MOVES[o.show],b=m.att||o.ref?ATTENTION:STANCE;(this.weich?evalGlatt:evalMove)(o.show,Math.min(o.showT,m.end),b,b,this.tgt);if((!m.att||m.spiegel)&&(o.side??1)<0)mirror(this.tgt.slice(),this.tgt)}if(o.ref||o.show==='bow'||o.show==='att')this.att=1;else this.att=0}
    else{this.att=0;
      if(A==='attack'||A==='feint'){
        const n0=A==='feint'?'feint':f.tech;let n=MOVES[n0+'#0']&&!(globalThis.G?.alt)?n0+'#'+(f.lastAtk&1):n0;if(this.weich&&MOVES[n+'~'])n+='~';const m=MOVES[n];if(this.key!==key)this.side0=f.front;const s=this.side0;move=m;
        // Trittbein: hinten = nicht vorderes Bein
        const kick=m.front?s:s==='L'?'R':'L';mir=kick==='L';flip=!!m.flip;
        if(A==='feint')p=f.t/f.dur*3;else p=f.t<=f.wind?f.t/f.wind:f.t<=f.wind+f.actv?1+(f.t-f.wind)/f.actv:2+(f.t-f.wind-f.actv)/f.rec;
        p=Math.min(3,p+(o.alpha||0)/60);
        // Kein Mensch tritt zweimal genau gleich: kleine Unterschiede in Rhythmus, Neigung und Armen
        if(this.key!==key||p<(this.p1||0)-.5){const r=()=>Math.random()*2-1;this.va=[r(),r(),r(),r(),r(),r()];this.fern=false}this.p1=p;if(p<1)p+=this.va[0]*.05*Math.sin(Math.PI*p)*(this.weich?Math.sin(Math.PI*p):1);
        const canon=m.front?mSTANCE.R:STANCE,end=flip?mSTANCE.R:canon;this.weich?evalFein(n,p,A==='feint'?[f.dur/3,f.dur/3,f.dur/3]:[f.wind,f.actv,f.rec],canon,end,this.tmp):evalMove(n,p,canon,end,this.tmp);{const v=this.va,w=Math.sin(Math.PI*Math.min(1,p/3)),e=this.tmp;e[C.pux]+=v[1]*.035*w;e[C.cux]+=v[1]*.055*w;e[C.cuz]+=v[2]*.05*w;e[C.Lhy]+=v[3]*.04*w;e[C.Rhy]+=v[4]*.05*w;e[C.Rhz]+=v[5]*.04*w;e[C.cyaw]+=v[3]*4*w}
        if(mir)mirror(this.tmp,this.tgt);else this.tgt.set(this.tmp);this.kick=kick;
        // Fehltritt: der Schwung reißt den Oberkörper weiter
        if(A==='attack'&&p>1.95&&!this.fern){this.fern=true;if(!f.landed){this.twistV+=(kick==='L'?1:-1)*(n0==='jirugi'?20:46);this.dipV-=.25}}this.p=p;this.tech=n0;
        if(this.weich){if(p<1)this.ruck=false;else if(f.landed&&!this.ruck){this.ruck=true;const w=n0==='jirugi'?.35:n0==='yop'||n0==='dwit'?1:.65;this.dipV-=.26*w;this.swV.x-=.55*w}}
      }else if(A==='down'||A==='getup'||A==='lean'){
        const n=A==='down'?(this.by==='naeryo'?'downF':this.push?'downS':'down'):A;const m=MOVES[n];p=m.abs?f.t/FPS:f.t/f.dur*3;if(A==='down')p=Math.min(p,3.6);const mm=n==='downS'?this.push<0:f.front==='R';if(this.weich){if(m.abs)evalGlatt(n,p,STANCE,STANCE,this.tmp);else evalFein(n,p,[f.dur/3,f.dur/3,f.dur/3],STANCE,STANCE,this.tmp);
          // Aufprall: der Körper federt kurz vom Boden, Arme und Kopf schlagen nach, Atmen danach
          if(A==='down'){const u=p-(n==='downF'?.84:.60),e=this.tmp;if(n==='down')e[C.py]-=.052*ss(-.12,.12,u);if(u>0){const k=Math.exp(-u*7),b=k*Math.abs(Math.sin(u*13));e[C.py]+=.055*b;e[C.cux]*=1-.05*b;e[C.hux]*=1-.16*k*Math.abs(Math.sin(u*10));for(const S of'LR'){e[C[S+'hy']]+=.10*k*Math.abs(Math.sin(u*11+(S==='L'?.5:0)));e[C[S+'ty']]+=.10*b;e[C[S+'sy']]+=.16*k*Math.abs(Math.sin(u*9))}}}
        }else evalMove(n,p,STANCE,STANCE,this.tmp);
        if(mm)mirror(this.tmp,this.tgt);else this.tgt.set(this.tmp);
      }else if(A==='block'||A==='blockstun'){this.tgt.set(mBLOCK[f.front]);
        // Deckung passt sich an: hoch gegen Kopftritte, tief und kompakt gegen Tritte zum Körper
        if(this.weich){const z=o.abwehr==='kopf'?1:o.abwehr==='rumpf'?-1:0;this.dk=(this.dk||0)+(z-(this.dk||0))*Math.min(1,dt*(z?13:4));const h=Math.max(0,this.dk),t=Math.max(0,-this.dk),e=this.tgt;for(const S of'LR'){e[C[S+'hy']]+=.15*h-.055*t;e[C[S+'hx']]+=-.02*h-.03*t}e[C.hux]+=.06*h;e[C.cux]+=-.07*h+.09*t;e[C.py]-=.045*t+.01*h;e[C.pux]-=.03*h}}
      else{this.tgt.set(st);if(A==='hop'){const k=Math.sin(Math.PI*clamp(f.t/14,0,1));this.tgt[C.py]+=.05*k-.03;this.tgt[C.pux]-=.1*k;this.tgt[C.cux]+=.1*k}
        if(A==='side'){const k=Math.sin(Math.PI*clamp(f.t/15,0,1));this.tgt[C.puz]+=.2*k*f.side;this.tgt[C.cuz]+=.12*k*f.side;this.tgt[C.py]-=.04*k}}
    }
    // Schiedsrichter und Betreuer: hängende Hände weiter außen, sonst stecken sie in der Jacke
    if(o.ref)for(const S of'LR'){const i=C[S+'hz'],y=this.tgt[C[S+'hy']],k=ss(-.30,-.46,y);this.tgt[i]*=1+.42*k;this.tgt[C[S+'hx']]+=.03*k}
    // Wird ein Tritt unterbrochen, behält das Bein seine Haltung und sinkt gleichmäßig zum Boden
    if(!(A==='attack'||A==='feint'||A==='down'||A==='getup'||o.show==='tanz'||o.show==='paar'))for(const b of[C.Rk,C.Lk])for(let i=b+1;i<=b+10;i++)this.tgt[i]=this.cur[i];
    // Trägheit: Sprung zwischen zwei Haltungen weich ausklingen lassen
    if(key!==this.key){for(let i=0;i<NC;i++){let d=this.cur[i]-this.tgt[i];if(YAW.has(i))d=wrap(d);this.off[i]=d;const y=YAW.has(i),q=Math.abs(d);this.offV[i]=clamp(this.vel[i],-(q*7+(y?70:.35)),q*7+(y?70:.35))}
      // Steht das Bein am Boden, zählt seine alte Tritthaltung nicht mehr. Sonst schnellt der Fuß beim nächsten Tritt kurz nach oben
      for(const b of[C.Rk,C.Lk])if(this.cur[b]<.05)for(let i=b+1;i<=b+10;i++)this.off[i]=this.offV[i]=0;
      this.hoch=this.weich&&!(A==='attack'||A==='feint'||A==='down'||A==='getup')?Math.max(...'LR'.split('').map(S=>this.cur[C[S+'k']]>.6?ss(-.3,.7,(this.cur[C[S+'ty']]+this.cur[C[S+'sy']])/2):0)):0;this.neu=true;if(this.fein&&this.zi){this.zi.an=0;this.zi.ld=false}this.key=key;this.blend=0;this.lt=null;this.bd=A==='stun'?.16:A==='attack'?.18:A==='down'?.12:A==='getup'?.45:A==='block'?.20:A==='feint'?.2:.36;if(o.show)this.bd=.6}
    this.blend+=dt;const tl=Math.max(this.bd,A==='stun'?.32:.27)+BGT*(this.hoch||0),c=this.cur;for(let i=0;i<NC;i++){const o0=this.off[i],v0=this.offV[i];c[i]=this.tgt[i]+(o0||v0?sanft(o0,v0,i>=C.Rk&&i<=C.Lft?tl:this.bd,this.blend):0)}
    if(dt>.004){const b=this.basis,k=Math.min(1,dt*40);for(let i=0;i<NC;i++){let d=c[i]-b[i];if(YAW.has(i))d=wrap(d);this.vel[i]+=(d/dt-this.vel[i])*k;b[i]=c[i]}}
    if(this.fr>.01){const l=IDLE[this.id0??=Math.random()<.5?0:1],u=(this.time*.85+(this.t00??=Math.random()*9))*l.hz%l.n,i=u|0,k=u-i,j=(i+1)%l.n,mi=f.front==='R'?-1:1;for(const[n,v]of l.c){const x=v[i]+(v[j]-v[i])*k,h=n[1]==='h',y=n.endsWith('yaw'),z=n.endsWith('z'),m=mi<0&&h?(n[0]==='L'?'R':'L')+n.slice(1):n;c[C[m]]+=clamp(x,y?-14:-.12,y?14:.12)*(y?.45:h?.6:.5)*(y||z?mi:1)*this.fr*(A==='block'?.35:1)}}
    // Trefferreaktion über die Haltung legen (wird vor dem nächsten Bild wieder abgezogen)
    if(this.re){if(!reagiere(this.re,dt,o.show?'show':A,f.front,this.rl,this.rf)){this.re=null;this.rl.fill(0);this.rf.L[0]=this.rf.L[1]=this.rf.R[0]=this.rf.R[1]=0}}
    if(this.rw>0){this.rw=Math.max(0,this.rw-dt/.16);const k=ss(0,1,this.rw);for(let i=0;i<NC;i++)this.rl[i]+=this.r0[i]*k;if(!this.rw&&!this.re)this.rl.fill(0)}
    for(let i=0;i<NC;i++)c[i]+=this.rl[i];
    // Federn für Aufprall und Bewegung
    const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let i=0;i<n;i++){this.impV.addScaledVector(this.imp,-170*h).multiplyScalar(Math.exp(-11*h));this.imp.addScaledVector(this.impV,h);this.twistV+=(-this.twist*200)*h;this.twistV*=Math.exp(-11*h);this.twist+=this.twistV*h}
    const cf=Math.cos(f.face),sf=Math.sin(f.face);const vf=f.vx*cf-f.vz*sf,vl=f.vx*sf+f.vz*cf;this.move.x+=(vf-this.move.x)*Math.min(1,dt*9);this.move.z+=(vl-this.move.z)*Math.min(1,dt*9);
    const free=!o.show&&(A==='idle'||A==='block');this.fr=(this.fr??1)+((free?1:0)-(this.fr??1))*Math.min(1,dt*8);
    // Gewicht: beim Aufsetzen federt der Körper ein, beim Anlaufen und Bremsen schwingt der Oberkörper nach
    {const kn=Math.max(c[C.Lk],c[C.Rk]);if((this.kn||0)>.3&&kn<=.3&&A!=='down'&&A!=='getup'&&!o.show){this.dipV-=.62;this.auf=1}this.kn=kn;
     if(!o.show){const a=clamp(vf-(this.v0||0),-1.2,1.2),b=clamp(vl-(this.v1||0),-1.2,1.2);this.swV.x-=a*.62;this.swV.z-=b*.62}this.v0=vf;this.v1=vl;
     for(let i=0;i<n;i++){this.dipV+=(-150*this.dip-13*this.dipV)*h;this.dip+=this.dipV*h;this.swV.addScaledVector(this.sw,-120*h).multiplyScalar(Math.exp(-10*h));this.sw.addScaledVector(this.swV,h)}this.dip=clamp(this.dip,-.08,.04);this.sw.clampLength(0,.14)}
    // Federndes Tänzeln
    const rate=5.4+(Math.abs(vf)>.4?1.2:0);this.phase+=dt*rate*Math.PI/1.6;const bo=Math.sin(this.phase)*(this.weich?1.22+.3*Math.sin(this.time*.63+(this.t00||0)):1),bw2=this.fr*(A==='block'?.35:1)*(f.st<30?.55:1);
    const tired=(1-f.st/100),br=this.br=Math.sin(this.time*(2+tired*5));
    const px=c[C.px]+this.imp.x*.35-this.move.x*.0,py=c[C.py]+bo*.017*bw2+this.dip,pz=c[C.pz]+this.imp.z*.35;
    const pux=c[C.pux]+this.move.x*.045*this.fr+this.imp.x*.4,puz=c[C.puz]+this.move.z*.04*this.fr+this.imp.z*.4;
    const cux=c[C.cux]+this.move.x*.03*this.fr+this.imp.x*1.1+tired*.09*this.fr+br*.008*(1+tired*2)+this.sw.x-this.dip*.7,cuz=c[C.cuz]+this.imp.z*1.1+Math.cos(this.phase*.5)*.012*bw2+this.sw.z;
    // Gewicht wandert auf das Bein, das gerade steht
    {const sl=this.feet.L.step,sr=this.feet.R.step,on=!o.show&&A!=='down'&&A!=='getup'&&A!=='attack',fz=on&&(!!sl!==!!sr)?(sl?1:-1)*.030:0,_=0;const G=this.gv??=V();let r=dt;while(r>1e-5){const h=Math.min(r,1/120),w=13;r-=h;G.z+=((fz-this.gw.z)*w*w-2*w*G.z)*h;G.y+=((on&&(sl||sr)?-.012:0)-this.gw.y)*w*w*h-2*w*G.y*h;this.gw.addScaledVector(G,h)}}
    // Schritte gehen durch den ganzen Körper: Die Hüfte dreht mit dem Bein, Schultern und Arme schwingen dagegen
    if(this.weich){const st=(this.feet.L.step?Math.sin(Math.PI*(this.feet.L.step.k||0)):0)-(this.feet.R.step?Math.sin(Math.PI*(this.feet.R.step.k||0)):0),z=(o.show||A==='down'||A==='getup'||A==='attack')?0:st*clamp(Math.abs(vf)*.9,.25,1.3);const w=20;let r=dt;this.gz1??=[0,0];while(r>1e-5){const h=Math.min(r,1/120);r-=h;this.gz1[1]+=((z-this.gz1[0])*w*w-2*w*this.gz1[1])*h;this.gz1[0]+=this.gz1[1]*h}}
    const gang=this.weich?this.gz1[0]:0;
    // Wurzel: Kämpferraum -> Welt
    const root=this.root??=Q();root.setFromAxisAngle(UP,f.face);const org=t=>t.applyQuaternion(root).add(this.o);this.o??=V();this.o.set(f.x,0,f.z);this.wx=f.x;this.wz=f.z;
    // Ganz nah beieinander stehen die Figuren sichtbar ein paar Zentimeter weiter auseinander, als die Regeln rechnen. So haben beide Beinpaare Platz
    const geg=this.weich&&!o.show&&o.gegner?.wx!==undefined?o.gegner:null;if(geg){const dx=f.x-geg.wx,dz=f.z-geg.wz,d=Math.hypot(dx,dz);if(d>.05&&d<PLATZ_AB){const u=PLATZ_AB-d,k=PLATZ*u*Math.min(1,u/.12)/d*(A==='attack'&&this.tech==='jirugi'?1-1.8*ss(.25,.95,this.p)*(1-ss(1.4,2.6,this.p)):1);this.o.x+=dx*k;this.o.z+=dz*k}}
    
    const I=this.id,PP=this.P,QQ=this.Q,R=this.R,set=(n,p,q)=>{PP[I[n]].copy(p);QQ[I[n]].copy(q)};
    const qPel=lean(pux,puz,c[C.pyaw]+this.twist*.2+gang*4.5,Q()).premultiply(root),qCh=lean(cux,cuz,c[C.cyaw]-gang*3.5+this.twist+Math.sin(this.phase*.5)*2.2*bw2,Q()).premultiply(root);
    // --- Füße planen
    const hipH=R('hips').y;let pel=org(V(px,0,pz+this.gw.z));pel.y=hipH*(1)+(py+this.gw.y)*this.s;
    const ideal=o.fuss||(this.att?REST_FEET:o.show?mFEET[(o.side??1)<0?'R':'L']:null);const front=A==='attack'&&move?(flip&&this.p>1.6?(this.side0==='L'?'R':'L'):this.side0):f.front;const fs=ideal||mFEET[front];
    const fe=this.fein&&this.weich,wf={};for(const S of'LR'){const F=this.feet[S],y0=F.yaw,i=fs[S],w=org(V((i[0]+this.rf[S][0])*this.s,0,(i[1]+this.rf[S][1])*this.s)),yaw=i[2]-f.face/D;const kw=c[C[S+'k']];const kicking=kw>.02;
      if(!F.init){F.x=w.x;F.z=w.z;F.yaw=yaw;F.init=true;F.step=null;F.lift=0}
      let ay=null;if((A==='attack'||A==='feint')&&!(S===this.kick&&move!==MOVES.jirugi))ay=c[C[S+'fy']]-f.face/D;if(A==='attack'&&this.tech==='jirugi')ay=c[C[S+'fy']]-f.face/D;
      const dx=w.x-F.x,dz=w.z-F.z,dd=Math.hypot(dx,dz),oth=this.feet[S==='L'?'R':'L'],sup=(A==='attack'||A==='feint')&&S!==this.kick&&this.p>.15&&this.p<2.6&&move!==MOVES.jirugi;
      if(kicking){const early=(A==='attack'||A==='feint')&&S===this.kick&&this.p<(A==='feint'?1.45:1.6);if(!early){const e=kw>.6?1:Math.min(1,dt*18);F.x+=dx*e;F.z+=dz*e;F.yaw+=wrap(yaw-F.yaw)*e}F.lift*=.8;F.step=null}
      else if(F.step){const s=F.step;s.t+=dt;const k=clamp(s.t/s.d,0,1),e=k*k*k*(k*(k*6-15)+10);let tx=w.x+f.vx*(s.d-s.t)*.6,tz=w.z+f.vz*(s.d-s.t)*.6;if(fe){const q=this.neu||k>.8?0:Math.min(1,dt*28);if(s.gx===undefined){s.gx=tx;s.gz=tz}else{tx=s.gx+=(tx-s.gx)*q;tz=s.gz+=(tz-s.gz)*q}}F.x=s.x+(tx-s.x)*e;F.z=s.z+(tz-s.z)*e;F.yaw=s.y+wrap((ay??yaw)-s.y)*e;F.lift=16*k*k*(1-k)*(1-k)*s.h;s.k=k;if(k>=1){F.step=null;F.lift=0}}
      else if(sup){F.yaw+=wrap(ay-F.yaw)*Math.min(1,dt*30);
        // Standfuß rutscht mit, wenn der Körper ihn wegzieht
        const hx=pel.x-F.x,hz=pel.z-F.z,hd=Math.hypot(hx,hz),mx=.30*this.s;if(hd>mx){const k=(hd-mx)/hd*Math.min(1,dt*22);F.x+=hx*k;F.z+=hz*k;F.lift=.012}else F.lift*=.8}
      else{const yd=Math.abs(wrap(yaw-F.yaw));if(ay!==null)F.yaw+=wrap(ay-F.yaw)*Math.min(1,dt*20);const turnOk=ay!==null?false:yd>32;const hop=A==='hop'||A==='side';
        if((dd>(o.show?.05:.09)||turnOk)&&(!oth.step||oth.step.t>oth.step.d*(hop?.25:.62)||dd>.42)){F.step={x:F.x,z:F.z,y:F.yaw,t:0,d:hop?.19:o.fuss?(o.eilig?.15:.24):o.show?.38:clamp(.235-dd*.14,.15,.23),h:Math.min(.085,.022+dd*.13)}}
        else F.yaw+=wrap(yaw-F.yaw)*Math.min(1,dt*(yd>32?0:3)),F.lift*=.8}
      const he=c[C[S+'he']]+(free?Math.max(0,bo)*.022*bw2:0)+(F.step?.055*Math.sin(Math.PI*Math.min(1,(F.step.k||0)*1.25)):0);if(this.weich){const an=kicking&&(A!=='attack'&&A!=='feint'||S===this.kick&&this.p>1.7)&&A!=='down'&&A!=='getup';F.ro=(F.ro||0)+((an?1:0)-(F.ro||0))*Math.min(1,dt*(an?20:8.5))}
      if(fe&&!F.step&&!kicking&&F.yaw!==y0){const l=.055*this.s,a=y0*D,b=F.yaw*D;F.x+=l*(Math.cos(a)-Math.cos(b));F.z+=l*(Math.sin(a)-Math.sin(b))}
      F.hh=(F.hh||0)+(he+(this.weich?.062*(F.ro||0):0)-(F.hh||0))*Math.min(1,dt*28);
      wf[S]={kw,he:F.hh*this.s,F};}
    // Hüfte so tief, dass beide Standbeine reichen
    lean(pux,puz,c[C.pyaw]+this.twist*.2+gang*4.5,qPel).premultiply(root);
    const hipL=R('hips'),hj={},ank={},footQ={};
    for(const S of'LR'){const F=wf[S].F,q=Q().setFromAxisAngle(UP,-F.yaw*D),he=wf[S].he,ang=Math.asin(clamp(he/(.17*this.s),0,.85));
      // Abrollen über den Ballen
      const rA=R('foot'+S).clone(),rB=R('toe'+S).clone();const v=rA.sub(rB);v.z=0;const pitch=Q().setFromAxisAngle(V(0,0,1),-ang);v.applyQuaternion(pitch).applyQuaternion(q);
      const ball=V(.055*this.s,rB.y,0).applyQuaternion(q);ank[S]=V(F.x+ball.x+v.x,rB.y+v.y+F.lift,F.z+ball.z+v.z);footQ[S]=q.clone().multiply(pitch);hj[S]=R('thigh'+S).clone().sub(hipL).applyQuaternion(qPel)}
    let drop=0;for(const S of'LR'){if(wf[S].kw>.5)continue;const L=(this.len['th'+S]+this.len['sh'+S])*.992;const h=t1.copy(hj[S]).add(pel).sub(ank[S]);const hz=Math.hypot(h.x,h.z);if(hz<L){const mxy=Math.sqrt(L*L-hz*hz);drop=Math.max(drop,(h.y-mxy)*(1-wf[S].kw*2))}else drop=Math.max(drop,h.y-.2)}
    {const D=this.drop??0;let v=this.dropV??0,x=D,r=dt;while(r>1e-5){const h=Math.min(r,1/120),w=30;r-=h;v+=((drop-x)*w*w-1.9*w*v)*h;x+=v*h}this.drop=Math.max(0,x);this.dropV=v}let ab=Math.max(this.drop,Math.min(drop,.3)-.030*this.s);if(this.weich){const a0=this.ab??ab;ab=this.ab=clamp(ab,a0-3.2*dt,a0+3.2*dt)}pel.y-=ab;
    set('hips',pel,qPel);
    // --- Wirbelsäule
    const qSp=qPel.clone().slerp(qCh,.45);const at=(c,p)=>R(c).clone().sub(R(p)).applyQuaternion(QQ[I[p]]).add(PP[I[p]]);
    const pSp=at('spine','hips');set('spine',pSp,qSp);set('chest',at('chest','spine'),qCh);
    this.S[I.chest]=1+.011*br*(.5+tired);let look=c[C.hyaw];
    // Kopf dreht nie den langen Weg durch den Rücken: Er merkt sich, auf welcher Seite er über die Schulter schaut
    if(this.fein&&this.weich&&!this.att){let r=wrap(look-c[C.cyaw]);const a=this.hr??r;r+=360*Math.round((a-r)/360);if(Math.abs(r)>300)r=wrap(r);this.hr=r;look=c[C.cyaw]+clamp(r,-84,84)}else this.hr=undefined;
    const qH=lean(c[C.hux]+this.imp.x*1.6+this.sw.x*.55+tired*.05*this.fr,c[C.huz]+this.imp.z*1.6+this.sw.z*.55,look+this.twist*.6,Q()).premultiply(root);
    // Kopf nicht weiter als 80 Grad gegen die Brust drehen
    const rel=qCh.clone().invert().multiply(qH);const an=2*Math.acos(clamp(Math.abs(rel.w),0,1));if(an>1.45)qH.copy(qCh).slerp(qCh.clone().multiply(rel),1.45/an);
    if(dt>.0005){if(this.qk&&!this.att)qH.copy(this.qk.slerp(qH,1-Math.exp(-dt*(A==='stun'||A==='down'?40:24))));(this.qk??=Q()).copy(qH)}const qN=qCh.clone().slerp(qH,.5);set('neck',at('neck','chest'),qN);set('head',at('head','neck'),qH);
    for(const S of'LR'){const p=at('eye'+S,'head'),q=qH.clone();if(o.look){const v=o.look.clone().sub(p).applyQuaternion(qH.clone().invert());const y=clamp(Math.atan2(-v.z,v.x),-.45,.45),z=clamp(Math.atan2(v.y,Math.hypot(v.x,v.z)),-.3,.3);(this.gz??=V()).lerp(V(0,clamp(y+(this.sac?.y||0),-.5,.5),clamp(z+(this.sac?.z||0),-.34,.34)),Math.min(1,dt*(S==='L'?38:0)));q.multiply(Q().setFromEuler(new T.Euler(0,this.gz.y,this.gz.z,'YZX')))}set('eye'+S,p,q)}
    this.liegt=A==='down'||A==='getup';this.schlag=A==='attack'&&this.tech!=='jirugi'?ss(.6,.95,this.p)*(1-ss(f.landed?SA:1.6,f.landed?SB:2.1,this.p)):0;
    // --- Beine
    for(const S of fe&&this.kick==='L'?'RL':'LR'){const q=S==='L'?-1:1,w=wf[S],kw=ss(0,1,w.kw),H=hj[S].add(pel),l1=this.len['th'+S],l2=this.len['sh'+S];
      let th=V(),sh=V(),kn=V(),fq=footQ[S];
      const solve=(tar,pole)=>{const d=tar.clone().sub(H);let L=d.length();const mx=(l1+l2)*.9985;if(L>mx){L=mx}if(L<.2)L=.2;d.normalize();const a=Math.acos(clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1));const pp=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();th.copy(d).multiplyScalar(Math.cos(a)).addScaledVector(pp,Math.sin(a));const k=t1.copy(H).addScaledVector(th,l1);sh.copy(d).multiplyScalar(L).add(H).sub(k).normalize();kn.copy(pp)};
      // Wohin zeigt das Knie wirklich? Nur bei gestrecktem Bein zählt die Vorgabe
      const knie=(a,b,k)=>{const d=a.clone().multiplyScalar(l1).addScaledVector(b,l2).normalize(),v=a.clone().addScaledVector(d,-a.dot(d)),l=v.length(),e=ss(.06,.22,l);v.divideScalar(l||1).multiplyScalar(e);const u=k.clone().addScaledVector(d,-k.dot(d));if(u.lengthSq()>1e-6)v.addScaledVector(u.normalize(),1-e);return v.lengthSq()<1e-4?k.clone():v.normalize()};
      const fy=w.F.yaw*D,fwd=V(Math.cos(fy),.0,Math.sin(fy)).applyAxisAngle(UP,0);
      const pf=V(1,0,0).applyQuaternion(qPel);const pole=fwd.clone().multiplyScalar(.75).addScaledVector(pf,.35).normalize();if(kw<1)solve(ank[S],pole);
      const th0=th.clone(),sh0=sh.clone(),kn0=kn.clone();
      if(kw>0){const g=k=>V(c[C[S+k+'x']],c[C[S+k+'y']],c[C[S+k+'z']]).normalize().applyQuaternion(root);const a=g('t'),b=g('s'),k=g('n');
        if(kw<1&&this.weich){const A1=H.clone().addScaledVector(a,l1).addScaledVector(b,l2),z=ank[S].clone().lerp(A1,kw);
          // Unterbrochener hoher Tritt: Der Fuß sinkt im Bogen vor dem Körper, statt gerade durch die eigene Hüfte zu fallen
          if(!(A==='attack'||A==='feint'||A==='down'||A==='getup')){const u=A1.sub(H),v=ank[S].clone().sub(H),lu=u.length(),lv=v.length(),be=ss(BG0,BG1,u.angleTo(v)),t=1-kw,m=4*t*kw;if(be>0){const d=u.multiplyScalar(kw/lu).addScaledVector(v,t/lv).addScaledVector(pf,m*BGV).normalize();z.lerp(d.multiplyScalar((lu*kw+lv*t)*(1-BGF*m)).add(H),be)}}
          z.y=Math.max(z.y,Math.min(ank[S].y,.07*this.s));k.copy(knie(a,b,k)).lerp(knie(th0,sh0,kn0),1-kw).normalize();solve(z,k);a.copy(th);b.copy(sh);k.copy(kn)}
        else if(kw<1){const sl=(u,v)=>{const an=Q().setFromUnitVectors(u,v);return u.clone().applyQuaternion(Q().slerp(an,kw))};a.copy(sl(th0,a));b.copy(sl(sh0,b));k.lerp(kn0,1-kw).normalize()}
        if(this.weich&&kw>=1)k.copy(knie(a,b,k));th.copy(a);sh.copy(b);kn.copy(k);
        // Treffpunkt nachführen: Fuß landet wirklich auf Weste oder Helm
        if(o.target)(this.lt??=V()).copy(o.target);if(this.lt&&S===this.kick&&A==='attack'&&this.tech!=='jirugi'){const fe=this.weich,ww=ss(.72,1.0,this.p)*(1-(fe?ss(1.55,2+8/Math.max(8,f.rec||20),this.p):ss(1.7,2.15,this.p)));if(ww>0||fe){const ft=c[C[S+'ft']]*D;const an=t2.copy(H).addScaledVector(th,l1).addScaledVector(sh,l2).clone();const end=an.clone().addScaledVector(sh,.05+.06*Math.sin(Math.max(0,ft)));const dl=this.lt.clone().sub(end);const m=dl.length();const mz=this.fein&&fe?.85:.42;if(m>mz)dl.multiplyScalar(mz/m);if(fe){const L=this.zi??={z:V(),an:0};if(this.p<.5){L.an=0;L.ld=false}if(!f.landed||!L.ld)L.z.copy(dl);else if(this.fein)L.z.lerp(dl,Math.min(1,dt*11));L.ld=f.landed;L.an=Math.min(1,L.an+dt*13);if(ww>0)solve(an.addScaledVector(L.z,ww*ss(0,1,L.an)),k)}else solve(an.addScaledVector(dl,ww),k)}}
        // nie durch den Boden
        const fa=t2.copy(H).addScaledVector(th,l1).addScaledVector(sh,l2).clone();if(fa.y<.07*this.s){fa.y=.07*this.s;solve(fa,k)}
        const ft=c[C[S+'ft']]*D;}
      if(fe&&dt>0&&S===(this.kick==='L'?'L':'R')){const o=this.bo??={p:V(),v:V()},T0=S==='L'?'R':'L',lat=(this.b1??=V()).set(0,0,q).applyQuaternion(qPel),k0=(this.b2??=V()).copy(H).addScaledVector(th,l1),a0=(this.b3??=V()).copy(k0).addScaledVector(sh,l2+.05*this.s),B0=PP[I['shin'+T0]],C0=PP[I['foot'+T0]],A0=PP[I['thigh'+T0]];let m=0;lat.y=0;lat.normalize();
        if(kw>0&&A!=='down'&&A!=='getup')for(const[u,v,R]of[[B0,C0,.115],[A0,B0,.13]]){abstand(k0,a0,u,v,this.b4??=V(),AB);const R0=R*this.s,d=this.b4.length();if(d<R0){const k=this.b4.dot(lat);m=Math.max(m,(-k+Math.sqrt(Math.max(0,k*k+R0*R0-d*d)))/Math.max(.45,AB.s))}}
        const z=feder(o,(this.b5??=V()).copy(lat).multiplyScalar(Math.min(m,.2)*Math.min(1,kw*4)),m?55:24,dt);if(z.lengthSq()>1e-6)solve(a0.copy(H).addScaledVector(th,l1).addScaledVector(sh,l2).add(z),kn.clone())}
      // Beine des Gegners: Ein Bein in der Luft weicht ihnen aus. Wer gerade trifft, behält seine Bahn, dann weicht der andere ganz
      if(geg&&dt>0&&A!=='down'&&A!=='getup'){const o=(this.go??={L:{p:V(),v:V()},R:{p:V(),v:V()}})[S],z=this.beinFrei(o,geg,H,V().copy(H).addScaledVector(th,l1),V().copy(H).addScaledVector(th,l1).addScaledVector(sh,l2),kw,dt,q,qPel,A==='attack'&&S===this.kick);if(z.lengthSq()>4e-6)solve(V().copy(H).addScaledVector(th,l1).addScaledVector(sh,l2).add(z),kn.clone().addScaledVector(z,3))}
      if(geg&&dt>0&&S===this.kick&&(this.tech==='naeryo'||this.nz)){const an=A==='attack'&&this.tech==='naeryo'&&this.p>NA0;if(an||this.nz){const o=this.nz??={p:V(),v:V()},K1=V().copy(H).addScaledVector(th,l1),z=this.absetzen(o,geg,S,H,K1,K1.clone().addScaledVector(sh,l2),kw,dt,an);if(z.lengthSq()>4e-6)solve(K1.addScaledVector(sh,l2).add(z),kn.clone().addScaledVector(UP,3*z.length()).addScaledVector(pf,2*z.length()));else if(!an&&o.v.lengthSq()<1e-4)this.nz=null}}
      // Weiche Bewegungen: Der Fuß hat Masse. Außer im Tritt selbst folgt er seiner Bahn weich, ohne in einem Bild zu springen
      if(this.weich&&dt>0){kn.copy(knie(th,sh,kn));this.masse(S,H.clone().addScaledVector(th,l1).addScaledVector(sh,l2),dt,A==='attack'&&S===this.kick&&this.p<2.02,A,w.kw>.02,z=>{const P=(this.pk??={L:kn.clone(),R:kn.clone()})[S];const e=.40*this.s,v=z.clone().sub(H),m=v.length();if(m<e){v.addScaledVector(pf,(e-m)*1.6).normalize();z.copy(H).addScaledVector(v,e)}const d=z.clone().sub(H).normalize(),u=P.clone().addScaledVector(d,-P.dot(d)),g=kn.clone().addScaledVector(d,-kn.dot(d));if(u.lengthSq()<1e-4)u.copy(g);u.normalize();let w=Math.atan2(V().crossVectors(u,g).dot(d),u.dot(g));w=clamp(w*Math.min(1,dt*18),-dt*10,dt*10);P.copy(u.applyAxisAngle(d,w));solve(z,P.clone())},()=>(this.pk??={L:kn.clone(),R:kn.clone()})[S].copy(kn))}
      const hinge=t1.crossVectors(sh,th).clone();const bend=hinge.length();const hk=V().crossVectors(kn,th.clone().negate()).normalize();if(bend>.02)hinge.normalize();if(hinge.dot(hk)<0)hinge.negate();const bk=ss(.05,.35,bend);hinge.multiplyScalar(bk).addScaledVector(hk,1-bk).normalize();
      const qT=basisZ(th,hinge).multiply(this.dirs['th'+S]),qS=basisZ(sh,hinge).multiply(this.dirs['sh'+S]);
      set('thigh'+S,H,qT);const K=H.clone().addScaledVector(th,l1);set('shin'+S,K,qS);const An=K.clone().addScaledVector(sh,l2);
      const ft=c[C[S+'ft']]*D,kq=qS.clone().multiply(Q().setFromAxisAngle(V(0,0,1),-ft));const qF=fq.clone().slerp(kq,kw);
      if(fe&&dt>0){ // Sprunggelenk: dreht weich mit und legt sich in seiner eigenen Richtung flach, statt in einem Bild zur Standrichtung zu schnappen
        const M=(this.fq??={L:null,R:null}),eben=x=>{const u=c1.set(1,0,0).applyQuaternion(x),y=c2.copy(R('toe'+S)).sub(R('foot'+S)).applyQuaternion(x).y+An.y;if(y<.024&&u.x*u.x+u.z*u.z>.04)x.slerp(qi.setFromAxisAngle(UP,Math.atan2(-u.z,u.x)),clamp((.024-y)/.05,0,1))};
        if(kw>0)eben(qF);const m=M[S];if(!m)M[S]=qF.clone();else{const hit=A==='attack'&&S===this.kick&&this.p>.7&&this.p<2.1,an=m.angleTo(qF),st=w.F.sz=w.kw>.02||w.F.step?0:(w.F.sz||0)+dt,k=1-Math.exp(-dt*(hit?55:32+st*5000));m.slerp(qF,k);qF.copy(m);if(an>.02)eben(qF)}}
      let tp=R('toe'+S).clone().sub(R('foot'+S)).applyQuaternion(qF).add(An);if(kw>0&&tp.y<.024){qF.slerp(Q().setFromAxisAngle(UP,-w.F.yaw*D),clamp((.024-tp.y)/.05,0,1));tp=R('toe'+S).clone().sub(R('foot'+S)).applyQuaternion(qF).add(An)}set('foot'+S,An,qF);const flat=Q().setFromAxisAngle(UP,-w.F.yaw*D);
      const tq=flat.slerp(qF.clone().multiply(Q().setFromAxisAngle(V(0,0,1),(this.tech==='ap'?.7:-.15))),kw*ss(.03,.13,tp.y));set('toe'+S,tp,tq);
      const qHh=qPel.clone().slerp(qT,.5);set('hHip'+S,H,qHh);const qK=qT.clone().slerp(qS,.5);
      set('hKnee'+S,K,qK);this.S[I['hKnee'+S]]=1+.05*(1-y01(th.dot(sh)));{const bend=Math.acos(clamp(th.dot(sh),-1,1)),up=Math.acos(clamp(-th.dot(t1.set(0,1,0).applyQuaternion(qPel)),-1,1)),st=1-ss(.12,.85,bend),e=ss(.55,1.35,up);(this.lm??={})[S]=[st*(1-e),st*e]}
      this.ends??={};this.ends[S]=An.clone().addScaledVector(sh,.06);}
    // --- Arme
    for(const S of'LR'){const q=S==='L'?-1:1,ua=this.len['ua'+S],fa=this.len['fa'+S],Ch=PP[I.chest];
      const hand=V(c[C[S+'hx']],c[C[S+'hy']],c[C[S+'hz']]);hand.y+=bo*.012*bw2+this.dip*.5-tired*.07*this.fr*(A==='block'?0:1)+br*.004*(1+tired*2);hand.x+=gang*q*-.022+Math.sin(this.phase+q)*.008*bw2+.055*clamp(1.6-Math.abs(hand.z)*2.2,0,1);{const q=this.hs[S],fest=A==='attack'&&this.tech==='jirugi'&&S===this.kick||o.show;if(!q.p||fest&&(o.show||!this.weich)){(q.p??=V()).copy(hand);q.v.set(0,0,0)}else{const w=fest?62:A==='attack'||A==='block'||A==='blockstun'?34:25;let r=dt;while(r>1e-5){const h=Math.min(r,1/120);r-=h;q.v.addScaledVector(t1.copy(hand).sub(q.p),w*w*h).multiplyScalar(Math.exp(-1.5*w*h));q.p.addScaledVector(q.v,h)}hand.copy(q.p)}}const base=V(-.01,R('uarm'+S).y-R('chest').y,0);const tar=hand.multiplyScalar(this.s).add(base).applyQuaternion(qCh).add(Ch);tar.y=Math.max(tar.y,.06);if(o.halte?.S===S)tar.copy(o.halte.p); // Trainer hält die Pratze
      if(o.hand?.[S]?.w>0)tar.lerp(o.hand[S].p,o.hand[S].w); // Paartanz: Hände fassen sich an
      if(o.fist&&this.weich)(this.lf??=V()).copy(o.fist);if(A!=='attack'||this.p<.3)this.lf=null;const faust=o.fist||this.lf;if(faust&&S===this.kick&&this.tech==='jirugi'&&A==='attack'){const ww=ss(.6,1,this.p)*(1-(this.weich?ss(1.5,2.45,this.p):ss(1.6,2.1,this.p)));const e=faust.clone().sub(tar);const m=e.length();if(m>.35)e.multiplyScalar(.35/m);tar.addScaledVector(e,ww)}
      const sh0=R('uarm'+S).clone().sub(R('chest')).applyQuaternion(qCh).add(Ch);
      // Schulter geht mit
      const dv=t1.copy(tar).sub(sh0);const lcl=dv.clone().applyQuaternion(qCh.clone().invert());const qC=qCh.clone().multiply(Q().setFromEuler(new T.Euler(q*-clamp(lcl.y*.55+.1,-.1,.5)*1,-q*clamp(lcl.x*.5-.08,-.2,.3),0)));set('clav'+S,at('clav'+S,'chest'),qC);
      const Sh=at('uarm'+S,'clav'+S);if(this.fein&&this.weich&&!o.show&&dt>0)this.frei(S,Sh,tar,V(-.35,-1,q*.55).applyQuaternion(qCh),A==='down'||A==='getup'?null:o.gegner,dt,A==='attack'&&this.tech==='jirugi'&&S===this.kick?ss(.3,.6,this.p)*(1-ss(1.9,2.5,this.p)):0);else if(this.fo)this.fo=null;let d=tar.clone().sub(Sh),L=clamp(d.length(),.12,(ua+fa)*.995);d.normalize();const a=Math.acos(clamp((ua*ua+L*L-fa*fa)/(2*ua*L),-1,1));
      const up=lcl.y>.3?.2:0;const pole=V(-.35-up,-1+up*3,q*.55).normalize().applyQuaternion(qCh);const pp=pole.addScaledVector(d,-pole.dot(d)).normalize();
      const u=d.clone().multiplyScalar(Math.cos(a)).addScaledVector(pp,Math.sin(a)),El=Sh.clone().addScaledVector(u,ua),fv=Sh.clone().addScaledVector(d,L).sub(El).normalize();
      // Beugeachse
      const hg=V().crossVectors(u,fv);const hb=V().crossVectors(pp.clone().negate(),d);if(hg.length()<.05)hg.copy(hb).negate();hg.normalize();
      const front=x=>V().crossVectors(hg,x).normalize(); // zeigt in Beugerichtung
      const qU=basis(u,front(u)).multiply(this.dirs['a'+S]),qA=basis(fv,front(fv)).multiply(this.dirs['a'+S]);
      set('uarm'+S,Sh,qU);const roll=-q*(q>0?-1:-1)*c[C[S+'hr']]*D;const qR=Q().setFromAxisAngle(fv,roll);const qHd=qR.clone().multiply(qA);
      set('farm'+S,El,Q().slerp(qR,.4).multiply(qA));set('hand'+S,El.clone().addScaledVector(fv,fa),qHd);
      set('hShoulder'+S,Sh,qC.clone().slerp(qU,.5));set('hElbow'+S,El,qU.clone().slerp(qA,.5));this.S[I['hElbow'+S]]=1+.1*(1-y01(u.dot(fv)));this.hands??={};this.hands[S]=El.clone().addScaledVector(fv,fa+.07)}
    // --- Stoff
    // Gürtelenden liegen auf Oberschenkel und Jackenschoß, statt durch sie hindurch zu hängen
    const vorn=(this.i1??=V()).set(1,.25,0).applyQuaternion(QQ[I.hips]).multiplyScalar(.8),raus=this.i2??=V(),gurtweg=x=>{let t=false;for(const S of'LR'){if(inKapsel(x,PP[I['thigh'+S]],PP[I['shin'+S]],GR*this.s,vorn,raus)){x.add(raus);t=true}}return t};
    const q0=Q();for(const[n,par,s]of this.sp){const p=at(n,par);let pq=QQ[I[par]];if(n==='flapF'||n[0]==='b'){ // Schoß und Gürtel weichen dem gehobenen Bein aus
        const lift=S=>{const v=V(0,-1,0).applyQuaternion(QQ[I['thigh'+S]]).applyQuaternion(q0.copy(QQ[I.hips]).invert());return clamp(Math.atan2(v.x,-v.y),-.3,2)};if(par==='hips'){const l=Math.max(lift('L'),lift('R'),0),e=Math.max(0,l-.6);pq=pq.clone().multiply(Q().setFromAxisAngle(V(0,0,1),n==='flapF'?e*.45:n==='flapB'?e*.5:l*.95))}}
      if(this.fig.cloth&&(n[0]==='h'||n[0]==='c'||n[0]==='f'))QQ[I[n]].copy(pq);else s.step(Math.min(dt,.05),p,pq,QQ[I[n]],n[0]==='b'&&this.weich?gurtweg:null);PP[I[n]].copy(p)}
    this.neu=false;this.write();this.fig.cloth?.step(dt);
  }
  write(){if(this.lm)this.fig.legs?.(this.lm.L[0],this.lm.R[0],this.lm.L[1],this.lm.R[1]);const B=this.fig.bones;for(let i=0;i<this.n;i++){const s=this.S[i];B[i].matrixWorld.compose(this.P[i],this.Q[i],s===1?ONE:V(s,s,s))}
    // Stoffknochen mit Überbreite nur an Gelenken
  }
  // Haltung sichern und wieder abspielen (Zeitlupen-Wiederholung)
  snap(){const n=this.n,a=new Float32Array(n*8+4);for(let i=0;i<n;i++){const p=this.P[i],q=this.Q[i],o=i*8;a[o]=p.x;a[o+1]=p.y;a[o+2]=p.z;a[o+3]=q.x;a[o+4]=q.y;a[o+5]=q.z;a[o+6]=q.w;a[o+7]=this.S[i]}if(this.lm)a.set([...this.lm.L,...this.lm.R],n*8);return a}
  play(a,b,k,dt=0){const n=this.n,q=Q();for(let i=0;i<n;i++){const o=i*8;this.P[i].set(a[o]+(b[o]-a[o])*k,a[o+1]+(b[o+1]-a[o+1])*k,a[o+2]+(b[o+2]-a[o+2])*k);this.Q[i].set(a[o+3],a[o+4],a[o+5],a[o+6]).slerp(q.set(b[o+3],b[o+4],b[o+5],b[o+6]),k);this.S[i]=a[o+7]}const o=n*8;if(this.lm){this.lm.L=[a[o],a[o+1]];this.lm.R=[a[o+2],a[o+3]]}this.write();this.fig.cloth?.step(dt)}
  pos(n){return this.P[this.id[n]]}
  // Oberflächenpunkt für Treffer: Mitte Weste bzw. Helmseite
  trunkPoint(from,out=V()){const c=this.P[this.id.chest].clone().lerp(this.P[this.id.spine],.45);const d=from.clone().sub(c);d.y=0;d.normalize();
    // „Ultra“: echter Umriss der Weste, vorn dicker als hinten. Der Fuß liegt auf, statt einzutauchen
    if(this.fein&&this.weich){const q=qi.copy(this.Q[this.id.chest]).invert(),l=c1.copy(c).sub(this.P[this.id.chest]).applyQuaternion(q),e=c2.copy(d).applyQuaternion(q),A=WA*this.s,B=WB*this.s,u=(l.x-WX*this.s)/A,v=l.z/B,a=e.x/A,b=e.z/B,k=a*a+b*b,h=u*a+v*b,t=(-h+Math.sqrt(Math.max(0,h*h-k*(u*u+v*v-1))))/k;return out.copy(c).addScaledVector(d,clamp(t-.012,.08,.24))}
    return out.copy(c).addScaledVector(d,.17)}
  headPoint(from,out=V()){const c=V(-.005,.062,0).applyQuaternion(this.Q[this.id.head]).add(this.P[this.id.head]);const d=from.clone().sub(c);d.y*=.3;d.normalize();return out.copy(c).addScaledVector(d,.12)}
}
const y01=x=>clamp((x+1)/2,0,1);
