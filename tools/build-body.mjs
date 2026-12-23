// Baut die Körper-Modelle offline aus mathematischen Formen (SDF) und speichert sie in data/.
// Aufruf: node tools/build-body.mjs
import fs from 'fs';
const V=(x,y,z)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a),norm=a=>mul(a,1/len(a));
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
function cone(a,b,ra,rb){const ba=sub(b,a),l2=dot(ba,ba);return p=>{const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2],h=clamp((x*ba[0]+y*ba[1]+z*ba[2])/l2);return Math.hypot(x-ba[0]*h,y-ba[1]*h,z-ba[2]*h)-(ra+(rb-ra)*h)}}
function ell(c,r){const m=Math.min(...r);return p=>{const x=(p[0]-c[0]),y=(p[1]-c[1]),z=(p[2]-c[2]);const k0=Math.hypot(x/r[0],y/r[1],z/r[2]),k1=Math.hypot(x/r[0]**2,y/r[1]**2,z/r[2]**2);return k1<1e-6?-m:k0*(k0-1)/k1}}
// Hash-Rauschen
const h3=(x,y,z)=>{let n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-Math.floor(n)};
function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;const u=x*x*(3-2*x),v=y*y*(3-2*y),w=z*z*(3-2*z);let r=0;for(let i=0;i<8;i++){const a=i&1,b=i>>1&1,c=i>>2&1;r+=h3(X+a,Y+b,Z+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w)}return r}
const ridge=n=>1-Math.abs(2*n-1);

let HOLLOW=true; // nur im feinen Modell, in groben würde der dünne Stoff Löcher bekommen
function makeBody(sex){
 const m=sex==='m',s=m?1:.945,bw=m?1:.9; // Größe, Breite
 const Y=y=>y*s, J={};
 const sh=m?.185:.158,hp=m?.098:.1;
 J.hips=V(0,Y(.965),0);J.spine=V(-.005,Y(1.07),0);J.chest=V(-.012,Y(1.22),0);J.neck=V(-.022,Y(1.465),0);J.head=V(-.008,Y(1.565)-.03,0);
 for(const [S,q] of [['L',-1],['R',1]]){
  J['clav'+S]=V(-.012,Y(1.425),q*.035);J['uarm'+S]=V(-.02,Y(1.42),q*sh);
  const d=V(0,-Math.cos(.72),q*Math.sin(.72));
  J['farm'+S]=add(J['uarm'+S],mul(d,.285*s));J['hand'+S]=add(J['farm'+S],mul(d,.255*s));J['handEnd'+S]=add(J['hand'+S],mul(d,.1*s));
  J['thigh'+S]=V(0,Y(.925),q*hp);J['shin'+S]=V(.008,Y(.505),q*(hp+.018));J['foot'+S]=V(-.02,Y(.085),q*(hp+.035));J['toe'+S]=V(.115,Y(.028),q*(hp+.047));J['toeEnd'+S]=V(.185*s,Y(.022),q*(hp+.05));
 }
 // Knochenliste
 const B=[],id={};const bone=(n,p,pos)=>{id[n]=B.length;B.push({n,p:p?id[p]:-1,pos})};
 bone('hips',null,J.hips);bone('spine','hips',J.spine);bone('chest','spine',J.chest);bone('neck','chest',J.neck);bone('head','neck',J.head);
 for(const S of 'LR'){const q=S==='L'?-1:1;bone('clav'+S,'chest',J['clav'+S]);bone('uarm'+S,'clav'+S,J['uarm'+S]);bone('farm'+S,'uarm'+S,J['farm'+S]);bone('hand'+S,'farm'+S,J['hand'+S]);
  bone('thigh'+S,'hips',J['thigh'+S]);bone('shin'+S,'thigh'+S,J['shin'+S]);bone('foot'+S,'shin'+S,J['foot'+S]);bone('toe'+S,'foot'+S,J['toe'+S]);
  bone('hShoulder'+S,'clav'+S,J['uarm'+S]);bone('hElbow'+S,'uarm'+S,J['farm'+S]);bone('hHip'+S,'hips',J['thigh'+S]);bone('hKnee'+S,'thigh'+S,J['shin'+S]);
  bone('hem'+S,'shin'+S,add(J['shin'+S],mul(sub(J['foot'+S],J['shin'+S]),.45)));bone('cuff'+S,'farm'+S,add(J['farm'+S],mul(sub(J['hand'+S],J['farm'+S]),.3)));
  bone('belt1'+S,'hips',V(.135*bw,Y(1.0),q*.02));bone('belt2'+S,'belt1'+S,V(.15*bw,Y(.88),q*.045));}
 bone('flapF','hips',V(.11,Y(.98),0));bone('flapB','hips',V(-.11,Y(.98),0));
 bone('pony1','head',V(-.115,Y(1.70),0));bone('pony2','pony1',V(-.165,Y(1.62),0));bone('pony3','pony2',V(-.175,Y(1.52),0));
 const A=(...n)=>n; 
 // Gewichte
 const W=()=>new Map(),put=(w,n,v)=>{if(v>1e-4)w.set(id[n],(w.get(id[n])||0)+v)};
 function chainW(p,S,names,joints,helpers,width,w,scale){ // names: Segmentknochen, joints: Gelenke 1..n-1
  let rest=scale;for(let i=0;i<joints.length;i++){const j=joints[i],d=norm(sub(joints[i+1]||names.end,i?joints[i-1]:names.start));const t=dot(sub(p,j),d)/width[i];const a=ss(-1,0.15,t),b=ss(-.15,1,t); // a: Anteil jenseits Beginn, b: jenseits Ende
   const before=rest*(1-a),mid=rest*(a-b);put(w,names.b[i],before);put(w,helpers[i],mid);rest=rest*b;}
  put(w,names.b[joints.length],rest);}
 const leg=(p,S,w,k,hem)=>{const t=[];const jh=J['thigh'+S],jk=J['shin'+S],jf=J['foot'+S];
  // Hüfte
  const d=norm(sub(jk,jh));const th=dot(sub(p,jh),d);const a=ss(-.13,.02,th),b=ss(-.02,.15,th);put(w,'hips',k*(1-a));put(w,'hHip'+S,k*(a-b));let r=k*b;
  const d2=norm(sub(jf,jh)),tk=dot(sub(p,jk),d2);const a2=ss(-.09,.015,tk),b2=ss(-.015,.09,tk);put(w,'thigh'+S,r*(1-a2));put(w,'hKnee'+S,r*(a2-b2));r*=b2;
  if(hem){const h=ss(.13,.36,tk);put(w,'hem'+S,r*h*.9);put(w,'shin'+S,r*(1-h*.9));}
  else{const ta=dot(sub(p,jf),d2)+(p[0]-jf[0])*.5;const f=ss(-.03,.03,ta),toe=ss(-.012,.02,p[0]-J['toe'+S][0]);put(w,'shin'+S,r*(1-f));put(w,'foot'+S,r*f*(1-toe));put(w,'toe'+S,r*f*toe);}};
 const torso=(p,w,k)=>{const y=p[1]/s;const a=ss(.98,1.1,y),b=ss(1.12,1.27,y),c=ss(1.45,1.52,y),d=ss(1.54,1.6,y);put(w,'hips',k*(1-a));put(w,'spine',k*(a-b));put(w,'chest',k*(b-c));put(w,'neck',k*(c-d));put(w,'head',k*d);};
 const arm=(p,S,w,k,cuff)=>{const q=S==='L'?-1:1,js=J['uarm'+S],je=J['farm'+S],jh=J['hand'+S],d=norm(sub(je,js));const t=dot(sub(p,js),d)+ (p[1]<js[1]-.05?-.02:0);
  const a=ss(-.08,.03,t),b=ss(-.01,.12,t);const cl=ss(.05,.15,q*p[2])*ss(1.3,1.42,p[1]/s);const body=k*(1-a);if(body>0){torso(p,w,body*(1-cl*.7));put(w,'clav'+S,body*cl*.7);}put(w,'hShoulder'+S,k*(a-b));let r=k*b;
  const te=dot(sub(p,je),d),a2=ss(-.075,.012,te),b2=ss(-.012,.075,te);put(w,'uarm'+S,r*(1-a2));put(w,'hElbow'+S,r*(a2-b2));r*=b2;
  if(cuff){const h=ss(.08,.24,te);put(w,'cuff'+S,r*h*.85);put(w,'farm'+S,r*(1-h*.85));}else{const f=ss(-.02,.02,dot(sub(p,jh),d));put(w,'farm'+S,r*(1-f));put(w,'hand'+S,r*f);}};
 const fold=(p,j,d,sp,amp,seed,fr=1)=>{const v=sub(p,j),t=dot(v,d);const g=Math.exp(-t*t/(sp*sp));if(g<.02)return 0;const r=sub(v,mul(d,t));const n=noise(r[0]*8+seed,t*27*fr+r[0]*12+r[2]*9,r[2]*8+seed*2);return g*amp*(Math.pow(ridge(n),1.5)-.45)};
 const parts=[];const part=(name,mat,sdf,box,res,wf,ex={})=>parts.push({name,mat,sdf,box,res,wf,...ex});
 const f=bw; const R=1.0;
 // ---- Hose
 const legD={},armD={};for(const S of 'LR'){legD[S]=norm(sub(J['foot'+S],J['thigh'+S]));armD[S]=norm(sub(J['farm'+S],J['uarm'+S]))}
 const pantLeg=S=>{const h=J['thigh'+S],k=J['shin'+S],a=J['foot'+S],q=S==='L'?-1:1;const hem=add(a,V(.0,Y(.035),0));
  const c1=cone(add(h,V(-.005,-.02,0)),add(k,V(0,0,0)),.105*f,.086*f),c2=cone(k,hem,.086*f,.098*f),ci=cone(add(hem,mul(sub(k,hem),.3)),add(hem,V(0,-.05,0)),.065*f,.077*f);
  return p=>{let d=smin(c1(p),c2(p),.05);d-=fold(p,k,legD[S],.13,.017,3+q)+fold(p,add(a,V(0,.09,0)),legD[S],.1,.013,7+q,.9)+fold(p,add(h,V(0,-.09,0)),legD[S],.1,.012,1+q);
   // lange Fallfalten
   const v=sub(p,k);const ang=Math.atan2(v[2],v[0]);d-=.005*Math.sin(ang*5+p[1]*7+q)*ss(Y(.85),Y(.6),p[1]);
   d=smax(d,hem[1]-p[1]+(p[0]-hem[0])*.12,.008);return HOLLOW?smax(d,-ci(p),.006):d}};
 const pL=pantLeg('L'),pR=pantLeg('R');const pel=ell(V(-.012,Y(.965),0),[.118*f,.13*s,(m?.165:.17)*(m?1:.96)]),glut=S=>ell(V(-.045,Y(.915),(S==='L'?-1:1)*.075),[.09*f,.1,.085]);const gL=glut('L'),gR=glut('R');
 part('pants',9,p=>{const l=pL(p),r=pR(p);let d=smin(l,r,.012);d=smin(d,pel(p),.05);d=smin(d,smin(gL(p),gR(p),.03),.04);return smax(d,p[1]-Y(1.0),.01)},[[-.22,Y(.05),-.32],[.2,Y(1.03),.32]],.0115,(p,w)=>{const k=ss(-.012,.012,pL(p)-pR(p));leg(p,'L',w,1-k,true);leg(p,'R',w,k,true)});
 // ---- Jacke
 const tor=[ell(V(-.012,Y(1.03),0),[.118*f,.17*s,.158*f]),ell(V(-.012,Y(1.27),0),[.128*f,.21*s,(m?.178:.158)]),ell(V(-.015,Y(1.375),0),[.1*f,.1*s,(m?.19:.163)]),ell(V(-.03,Y(1.45),0),[.062*f,.05*s,.12*f])];
 const bust=m?null:[ell(V(.075,Y(1.285),-.062),[.055,.06,.06]),ell(V(.075,Y(1.285),.062),[.055,.06,.06])];
 const torD=p=>{let d=smin(tor[0](p),tor[1](p),.09);d=smin(d,tor[2](p),.07);d=smin(d,tor[3](p),.05);if(bust)d=smin(d,Math.min(bust[0](p),bust[1](p)),.05);return d};
 const slv=S=>{const a=J['uarm'+S],e=J['farm'+S],h=J['hand'+S],q=S==='L'?-1:1,end=add(e,mul(sub(h,e),.86));const c1=cone(a,e,.064*f,.062*f),c2=cone(e,end,.064*f,.07*f),ei=cone(add(end,mul(armD[S],-.07)),add(end,mul(armD[S],.05)),.041*f,.049*f),dl=cone(add(a,V(0,.0,0)),add(a,mul(armD[S],.05)),.067*f,.064*f);
  return p=>{let d=smin(smin(c1(p),dl(p),.04),c2(p),.04);d-=fold(p,e,armD[S],.1,.014,11+q)+fold(p,add(h,mul(armD[S],-.07)),armD[S],.08,.011,17+q)+fold(p,add(a,mul(armD[S],.06)),armD[S],.09,.011,23+q);
   d=smax(d,dot(sub(p,end),armD[S]),.008);return HOLLOW?smax(d,-ei(p),.005):d}};
 const sL=slv('L'),sR=slv('R');
 const skirt=p=>{ // Schoß unter dem Gürtel
  const y=p[1]/s,t=clamp((1.02-y)/.24);const rx=(.122+t*.05)*f,rz=(.162+t*.05)*(m?1:.98);const ang=Math.atan2(p[2]/rz,(p[0]+.012)/rx);const fl=1+.05*t*Math.sin(ang*7+1)+.03*t*Math.sin(ang*13);
  const q=Math.hypot((p[0]+.012)/rx,p[2]/rz)/fl;let d=(q-1)*Math.min(rx,rz);d=smax(d,Y(.785)+.012*Math.sin(ang*3)-p[1],.01);d=smax(d,p[1]-Y(1.05),.01);
  // Seitenschlitze
  const slit=.012-Math.abs(p[0]+.012)+Math.max(0,(y-.92))*.3;return p[1]<Y(.94)?smax(d,slit*.8,.008):d};
 const neckHole=p=>{const y=p[1]-Y(1.33);const vw=.012+clamp(y/.16)*.062;return Math.max(Math.abs(p[2])-vw,-(p[0]-.0),-y)*.8};
 const neckTop=cone(V(-.03,Y(1.42),0),V(.005,Y(1.56),0),.066*(m?1:.9),.072);
 const jacketSolid=p=>{let d=torD(p);d-=.006*(ridge(noise(p[0]*9,p[1]*20+p[2]*14,p[2]*9+5))-.4)*ss(Y(1.3),Y(1.05),p[1])+.004*(ridge(noise(p[0]*12+3,p[1]*9-p[2]*22,p[2]*8))-.4);
  d=smin(d,Math.min(sL(p),sR(p)),.06);d=smin(d,skirt(p),.02);return d};
 part('jacket',0,p=>{let d=jacketSolid(p);d=smax(d,-neckHole(p),.008);d=smax(d,-neckTop(p),.012);return d},[[-.24,Y(.76),-.62],[.24,Y(1.55),.62]],.0115,(p,w)=>{
   const y=p[1]/s;const q=p[2]<0?-1:1,S=q<0?'L':'R';
   if(y<1.03&&Math.abs(p[2])<.3){const k=ss(1.03,.86,y);const rr=ss(-.09,.09,p[2]);put(w,'hips',1-k);const fr=p[0]>-.012;put(w,'hHipL',k*.62*(1-rr));put(w,'hHipR',k*.62*rr);put(w,fr?'flapF':'flapB',k*.38);return}
   const near=ss(-.05,.03,torD(p)-(q<0?sL:sR)(p));if(near>0)arm(p,S,w,near,true);if(near<1)torso(p,w,1-near);
 });
 // Kragen (schwarz, Dan-Träger)
 part('collar',1,p=>{const n=neckHole(p),t=neckTop(p);const e=Math.min(Math.max(n,-.02),t+0);const edge=Math.abs(Math.min(n,t))-.013;const j=jacketSolid(p);const top=Math.max(p[1]-Y(1.505));return smax(smax(smax(Math.abs(j)-.0075,edge,.004),Y(1.325)-p[1],.004),top,.004)},[[-.16,Y(1.3),-.16],[.16,Y(1.54),.16]],.0062,(p,w)=>torso(p,w,1));
 part('shirt',m?5:0,p=>smax(smax(smin(torD(p),neckTop(p),.05)+.011,Y(1.22)-p[1],.01),smax(p[1]-Y(1.44),.0-p[0],.01),.01),[[-.03,Y(1.19),-.22],[.2,Y(1.46),.22]],.0085,(p,w)=>torso(p,w,1));
 // Gürtel
 const beltR=p=>{const rx=.133*f,rz=.172*f;const q=Math.hypot((p[0]+.012)/rx,p[2]/rz);return Math.max(Math.abs((q-1)*rx)-.008,Math.abs(p[1]-Y(1.005)-.006*Math.sin(p[2]*9))-.02)};
 const box=(c,r,rot=0)=>{const cs=Math.cos(rot),sn=Math.sin(rot);return p=>{const x=p[0]-c[0],y0=p[1]-c[1],z0=p[2]-c[2],y=y0*cs-z0*sn,z=y0*sn+z0*cs;const a=Math.abs(x)-r[0],b=Math.abs(y)-r[1],e=Math.abs(z)-r[2];return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(e,0))+Math.min(Math.max(a,b,e),0)-.004}};
 const kx=.133*f;const knot=ell(V(kx-.002,Y(1.005),0),[.022,.026,.03]);const e1=box(V(kx+.012,Y(.88),-.045),[.003,.12,.017],-.2),e2=box(V(kx+.014,Y(.885),.045),[.003,.115,.017],.2);
 part('belt',2,p=>Math.min(smin(beltR(p),knot(p),.012),e1(p),e2(p)),[[-.2,Y(.72),-.22],[.2,Y(1.05),.22]],.0062,(p,w)=>{const y=p[1]/s;const S=p[2]<0?'L':'R';const inEnd=p[0]>kx-.006&&y<.985;if(inEnd){const a=ss(.985,.95,y),b=ss(.9,.85,y);put(w,'hips',1-a);put(w,'belt1'+S,a-b*a);put(w,'belt2'+S,a*b)}else put(w,'hips',1)});
 // Weste (Hogu)
 const hoguD=p=>{const y=p[1]/s;let t=torD(p);const inf=.034+.009*ss(1.35,1.44,y);let d=t-inf;
   // Steppnähte
   const g=(v,c,wd)=>Math.exp(-(((v-c)/wd)**2));let seam=0;const pz=Math.abs(p[2]);if(p[0]>-.05){seam=g(pz,.052,.0045)*ss(.99,1.05,y)+g(pz,.118,.0045)+g(y,1.13,.0045)*(pz>.052?1:0)+g(y,1.24,.0045)*(pz>.052?1:0)}d+=seam*.007;
   // Unten, Oben, Armausschnitt
   d=smax(d,Y(1.0)+.02*Math.abs(p[2])/.17-p[1],.018);
   const hole=Math.hypot((p[0]+.012)*1.05,(p[1]-Y(1.405)))-.094*s;d=smax(d,-Math.max(hole,(m?.13:.112)-pz),.016);
   const nk=Math.hypot((p[0]+.03)*.9,p[2])-.076;d=smax(d,-Math.max(nk,Y(1.33)-p[1]),.014);
   const ngap=Math.hypot(p[2],(p[1]-Y(1.475))*.85)-.088;if(p[0]>0)d=smax(d,-ngap,.02);
   // hinten offen (Schnürung)
   if(p[0]<-.05)d=smax(d,.022-pz,.01);return d};
 part('hogu',3,hoguD,[[-.22,Y(.97),-.25],[.24,Y(1.5),.25]],.0085,(p,w)=>{const y=p[1]/s;const a=ss(1.0,1.12,y)*.8+.2,b=ss(1.1,1.24,y);put(w,'hips',1-a);put(w,'spine',a-a*b);put(w,'chest',a*b)});
 // Schnürung hinten
 part('laces',4,p=>{let d=1;const t=torD(p);for(const y of [1.08,1.18,1.28,1.36]){d=Math.min(d,Math.hypot(t-.03,(p[1]-Y(y)-Math.abs(p[2])*.35))-.0052)}return Math.max(d,Math.abs(p[2])-.055,p[0]+.03)},[[-.22,Y(1.04),-.08],[-.02,Y(1.42),.08]],.0045,(p,w)=>{const y=p[1]/s,b=ss(1.1,1.24,y);put(w,'spine',1-b);put(w,'chest',b)});
 // ---- Füße + Unterschenkelansatz + Fußschutz
 for(const S of 'LR'){const q=S==='L'?-1:1,a=J['foot'+S],tb=J['toe'+S],k=J['shin'+S];
  const sh1=cone(add(a,mul(sub(k,a),.6)),a,.045*f,.034*f),heel=ell(add(a,V(-.028,-.045*s,0)),[.036,.036,.031]),arch=cone(add(a,V(.0,-.025,0)),add(tb,V(0,.004,q*-.006)),.036*f,.03*f),ball=ell(add(tb,V(-.005,.0,0)),[.05,.026,.043*f]);
  const toes=[];for(let i=0;i<5;i++){const z=-q*(.03-.0165*i)*f,l=[.062,.056,.048,.038,.026][i],r=[.0135,.0098,.0092,.0088,.0085][i];toes.push(cone(add(tb,V(.022,-.004,z)),add(tb,V(.02+l,-.011,z*1.12)),r+.001,r))}
  const ft=p=>{let d=smin(sh1(p),heel(p),.04);d=smin(d,arch(p),.035);d=smin(d,ball(p),.03);let t=1;for(const c of toes)t=Math.min(t,c(p));d=smin(d,t,.012);return smax(d,.004-p[1],.01)};
  part('foot'+S,5,ft,[[-.1,-.01,a[2]-.09],[.25,Y(.34),a[2]+.09]],.0068,(p,w)=>leg(p,S,w,1,false));
  part('sock'+S,6,p=>{let d=ft(p)-.0085;d=smax(d,p[0]-(tb[0]+.012),.006);d=smax(d,p[1]-Y(.17),.006);const under=Math.max(.012-p[1],Math.abs(p[0]-(a[0]-.03))-.045);return smax(d,-Math.hypot((p[0]-a[0]+.075)/1,(p[1]-.02)/1)+.036,.006)},[[-.12,-.02,a[2]-.1],[.2,Y(.2),a[2]+.1]],.0068,(p,w)=>leg(p,S,w,1,false));
  // Hand: Faust
  const h=J['hand'+S],d=armD[S],fw=V(1,0,0),up=norm(V(0,d[2]*q>0?Math.abs(d[2]):0,q*Math.abs(d[1])));const fr=(x,y,z)=>add(h,add(mul(d,x),add(mul(fw,y),mul(up,z)))); // x: entlang, y: Daumenseite(vorn), z: Handrücken
  const wrist=cone(fr(-.09,0,0),fr(.01,0,0),.031*f,.026*f),palm=(()=>{const c=fr(.052*s,.0,.0);return p=>{const v=sub(p,c),x=dot(v,d),y=dot(v,fw),z=dot(v,up);const a=Math.abs(x)-.03*f,b=Math.abs(y)-.028*f,e=Math.abs(z)-.014*f;return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(e,0))+Math.min(Math.max(a,b,e),0)-.013}})();
  const fing=[];for(let i=0;i<4;i++){const y=(.0315-.0208*i)*f;fing.push([cone(fr(.075*s,y,.006),fr(.088*s,y,-.018),.0122,.0118),cone(fr(.088*s,y,-.018),fr(.055*s,y,-.034),.0115,.0105)])}
  const th=[cone(fr(.03,.034*f,-.008),fr(.062,.04*f,-.028),.013,.012),cone(fr(.062,.04*f,-.028),fr(.078,.012,-.04),.0118,.0105)];
  const hd=p=>{let x=1;for(const g of fing)x=Math.min(x,smin(g[0](p),g[1](p),.006));x=smin(x,palm(p),.01);x=smin(x,smin(th[0](p),th[1](p),.006),.007);return smin(x,wrist(p),.025)};
  const bx=[[h[0]-.09,h[1]-.16,h[2]-.13],[h[0]+.1,h[1]+.11,h[2]+.13]];
  part('hand'+S,5,hd,bx,.0052,(p,w)=>arm(p,S,w,1,false));
  part('glove'+S,6,p=>{const x=dot(sub(p,h),d);let g=smin(palm(p),wrist(p),.03)-.006;g=smax(g,x-.074*s,.006);g=smax(g,-.045-x,.004);return g},bx,.006,(p,w)=>arm(p,S,w,1,false));
 }
 // ---- Kopf (in absoluten Koordinaten, Kopfhöhe hy)
 const hy=Y(1.565)-1.595,jw=m?1:.9,H=(x,y,z)=>V(x,y+hy,z);
 const mir=fn=>p=>fn([p[0],p[1],Math.abs(p[2])]);
 const cran=ell(H(-.012,1.715,0),[.1,.092,.0775]),face=ell(H(.034,1.66,0),[.062,.083,.0645*jw+.002]),chin=ell(H(.078,1.584,0),[.02,.0165*(m?1.05:.95),.021*jw]);
 const jaw=mir(cone(H(-.002,1.622,.05*jw),H(.07,1.588,.014),.018,.017)),chk=mir(ell(H(.058,1.655,.042*jw+.002),[.026,.026,.022])),brow=mir(cone(H(.092,1.700,.008),H(.076,1.702,.046),m?.0105:.0085,.009));
 const sock=mir(ell(H(.108,1.684,.0325),[.017,.0125,.0205])),ball=mir(ell(H(.0745,1.6835,.0325),[.0168,.0128,.0158]));
 const nb=cone(H(.0925,1.694,0),H(.1098,1.651,0),.0062*(m?1.05:.9),.0088*(m?1.05:.92)),nt=ell(H(.1108,1.648,0),[.0098,.0086,.0098*(m?1.05:.92)]),ala=mir(ell(H(.1035,1.6455,.0118),[.0095,.0068,.0068])),nost=mir(ell(H(.1055,1.6395,.0062),[.0055,.0032,.0032]));
 const lipU=mir(cone(H(.1005,1.6215,.001),H(.0905,1.6178,.0225),.0056,.0022)),lipL=mir(cone(H(.0985,1.6105,.0),H(.0905,1.6155,.021),m?.0066:.0072,.002));
 const muz=ell(H(.08,1.617,0),[.0195,.026,.03]),neck=cone(V(-.032,Y(1.43),0),H(-.018,1.6,0),m?.061:.05,m?.057:.047),tr=mir(cone(V(-.035,Y(1.48),.025),V(-.03,Y(1.44),.10),.045,.035));
 const scm=mir(cone(V(.02,Y(1.44),.012),H(-.02,1.625,.052),.009,.012)),ear=mir(ell(H(-.012,1.668,.0755),[.018,.031,.009])),earIn=mir(ell(H(-.006,1.67,.086),[.0105,.02,.007]));
 const headD=p=>{let d=smin(cran(p),face(p),.045);d=smin(d,jaw(p),.03);d=smin(d,chin(p),.028);d=smin(d,chk(p),.028);d=smin(d,muz(p),.022);d=smin(d,brow(p),.02);d=smax(d,-sock(p),.014);d=smin(d,ball(p),.004);
   d=smin(d,smin(nb(p),nt(p),.009),.012);d=smin(d,ala(p),.006);d=smax(d,-nost(p),.003);d=smin(d,smin(lipU(p),1,.001),.006);d=smin(d,lipL(p),.005);
   const mz=Math.abs(p[2]);const my=1.6162+hy+mz*mz*2.2;d+=.0016*Math.exp(-(((p[1]-my)/.0024)**2))*ss(.0265,.02,mz)*ss(.08,.09,p[0]);
   d=smin(d,smax(ear(p),-earIn(p),.004),.008);d=smin(d,neck(p),.03);d=smin(d,scm(p),.016);d=smin(d,tr(p),.04);return d};
 part('head',7,p=>smax(headD(p),Y(1.415)-p[1],.01),[[-.15,Y(1.39),-.17],[.145,Y(1.565)+.26,.17]],.0039,(p,w)=>{const y=(p[1]-hy);if(p[0]>.03&&y>1.56){put(w,'head',1);return}const d=ss(1.535,1.605,y+p[0]*.35),c=ss(1.44,1.5,p[1]/s);put(w,'chest',(1-c)*(1-d));put(w,'neck',c*(1-d));put(w,'head',d)},{uv:true});
 // Haare (unter dem Helm)
 part('hair',8,p=>{let d=cran(p)-.0085;const y=p[1]-hy;const wv=ridge(noise(p[0]*16+y*20,y*9,p[2]*34));d-=.0065*wv+.004*ss(1.76,1.80,y);const line=1.744-ss(.0,-.07,p[0]-.035)*.062-ss(.045,.07,Math.abs(p[2]))*.026*ss(.06,.02,p[0])+.004*noise(p[2]*70,3,p[0]*40);d=smax(d,(line-y),.006);d=smin(d,smax(ell(H(-.055,1.655,0),[.052,.06,.058])(p),p[0]+.045,.008),.02);
   if(!m){const pc=[cone(H(-.105,1.722,0),H(-.155,1.66,0),.02,.027),cone(H(-.155,1.66,0),H(-.175,1.55,0),.027,.022),cone(H(-.175,1.55,0),H(-.172,1.44,0),.022,.005)];let q=1;for(const c of pc)q=smin(q,c(p),.02);q-=.004*Math.sin(Math.atan2(p[2],p[0]+.165)*7+p[1]*18);d=smin(d,q,.008)}return d},[[-.23,Y(1.565)-.2,-.12],[.12,Y(1.565)+.27,.12]],.0062,(p,w)=>{const y=p[1]-hy;if(p[0]<-.118&&!m){const a=ss(1.66,1.61,y),b=ss(1.57,1.5,y);put(w,'pony1',1-a);put(w,'pony2',a-a*b);put(w,'pony3',a*b)}else put(w,'head',1)});
 // Kopfschutz
 const helmO=p=>{let d=ell(H(-.014,1.712,0),[.128,.119,.106])(p);d=smin(d,mir(ell(H(-.004,1.645,.066),[.058,.062,.040]))(p),.03);d=smin(d,ell(H(-.075,1.655,0),[.052,.066,.075])(p),.04);return d};
 part('helm',3,p=>{const y=p[1]-hy,z=Math.abs(p[2]);let d=helmO(p);
   
   // Gesichtsöffnung
   const oy=(y-1.638)/.092,oz=z/(.0615*(m?1:.95));const o=(Math.pow(Math.pow(Math.abs(oy),3)+Math.pow(oz,3),1/3)-1)*.06;d=smax(d,-Math.max(o,.02-p[0]),.012);
   d=smax(d,(1.6+ .012*ss(.03,.09,z)) - y - (p[0]<-.03?.0:0),.012);
   if(y<1.64&&p[0]>.035)d=smax(d,p[0]-.055,.01);
   // Ohrloch, Lüftung, Nähte
   d=smax(d,-(Math.hypot(p[0]+.006,y-1.668)-.0145),.006);
   for(const [x,zz] of [[-.05,.03],[0,.03],[.045,.027],[-.05,.0],[0,.0]])d=smax(d,-Math.max(Math.hypot((p[0]-x)/1.9,z-zz)-.0062,1.78-y),.004);
   d+=.0028*Math.exp(-(((z-.055)/.0035)**2))*ss(1.70,1.73,y);return d},[[-.17,Y(1.565)-.03,-.13],[.15,Y(1.565)+.29,.13]],.0062,(p,w)=>put(w,'head',1));
 part('strap',4,p=>{const y=p[1]-hy;const c=Math.max(Math.abs(headD(p)-.003)-.0028,Math.abs(p[0]-.03-(1.6-y)*.35)-.0085);return Math.max(c,y-1.635,1.565-y-.01)},[[-.03,Y(1.565)-.05,-.09],[.1,Y(1.565)+.09,.09]],.0042,(p,w)=>put(w,'head',1));
 // Landmarken des Gesichts (für das Foto)
 const lm={hy,eye:[.0875,1.6835+hy,.0325],nose:[.124,1.648+hy,0],mouth:[.101,1.6162+hy,.0],mouthC:[.091,1.6175+hy,.0245],chin:[.09,1.572+hy,0],brow:[.095,1.702+hy,.03]};
 return {sex,B,id,parts,J,lm,s,occ:[jacketSolid,p=>Math.min(pL(p),pR(p),pel(p)),p=>torD(p)-.034,headD,helmO]};
}
// ---------- Surface Nets
function mesh(part,body,scale=1){
 const h=part.res*scale,[lo,hi]=part.box,n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+2),f=part.sdf;
 const N=n[0]*n[1]*n[2],g=new Float32Array(N),at=(i,j,k)=>i+n[0]*(j+n[1]*k);const pos=(i,j,k)=>[lo[0]+(i-.5)*h,lo[1]+(j-.5)*h,lo[2]+(k-.5)*h];
 const st=3;for(let k=0;k<n[2];k+=st)for(let j=0;j<n[1];j+=st)for(let i=0;i<n[0];i+=st){const c=f(pos(i+1,j+1,k+1));const far=Math.abs(c)>h*st*2.2+.03;for(let c2=k;c2<Math.min(k+st,n[2]);c2++)for(let b=j;b<Math.min(j+st,n[1]);b++)for(let a=i;a<Math.min(i+st,n[0]);a++)g[at(a,b,c2)]=far?c:f(pos(a,b,c2))}
 for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)if(!i||!j||!k||i==n[0]-1||j==n[1]-1||k==n[2]-1)g[at(i,j,k)]=Math.max(g[at(i,j,k)],h*.3);
 const vid=new Int32Array(N).fill(-1),P=[],I=[];
 for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){let c=0,x=0,y=0,z=0;const v=[];for(let q=0;q<8;q++)v.push(g[at(i+(q&1),j+(q>>1&1),k+(q>>2&1))]);
  for(let a=0;a<8;a++)for(let b=0;b<3;b++){const e=a|1<<b;if(e===a)continue;if((v[a]<0)!==(v[e]<0)){const t=v[a]/(v[a]-v[e]);const pa=[a&1,a>>1&1,a>>2&1];pa[b]+=t;x+=pa[0];y+=pa[1];z+=pa[2];c++}}
  if(c){vid[at(i,j,k)]=P.length;const o=pos(i,j,k);P.push([o[0]+x/c*h,o[1]+y/c*h,o[2]+z/c*h])}}
 for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){const s0=g[at(i,j,k)]<0;const q=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
  if(s0!==(g[at(i+1,j,k)]<0))q(vid[at(i,j-1,k-1)],vid[at(i,j,k-1)],vid[at(i,j,k)],vid[at(i,j-1,k)],s0);
  if(s0!==(g[at(i,j+1,k)]<0))q(vid[at(i-1,j,k-1)],vid[at(i-1,j,k)],vid[at(i,j,k)],vid[at(i,j,k-1)],s0);
  if(s0!==(g[at(i,j,k+1)]<0))q(vid[at(i-1,j-1,k)],vid[at(i,j-1,k)],vid[at(i,j,k)],vid[at(i-1,j,k)],s0);}
 const e=h*.35,grad=p=>{const x=f([p[0]+e,p[1],p[2]])-f([p[0]-e,p[1],p[2]]),y=f([p[0],p[1]+e,p[2]])-f([p[0],p[1]-e,p[2]]),z=f([p[0],p[1],p[2]+e])-f([p[0],p[1],p[2]-e]);const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l,l/(2*e)]};
 const Nn=P.map(p=>{for(let it=0;it<2;it++){const gr=grad(p),d=f(p)/Math.max(.5,gr[3]);const dd=clamp(d,-h*.5,h*.5);p[0]-=gr[0]*dd;p[1]-=gr[1]*dd;p[2]-=gr[2]*dd}return grad(p)});
 // Umgebungsverschattung
 const occ=p0=>{let m=1;for(const o of body.occ)m=Math.min(m,o(p0));return m};
 const AO=P.map((p,i)=>{let o=0,w=1;for(const d of [.02,.045,.09,.15]){const q=[p[0]+Nn[i][0]*d,p[1]+Nn[i][1]*d,p[2]+Nn[i][2]*d];const s=Math.min(occ(q),f(q));o+=w*Math.max(0,d-s)/d;w*=.7}return clamp(1-o*.3,.25,1)});
 return {P,Nn,AO,I};
}
const out={};
for(const lod of [0,1,2])for(const sex of ['m','f']){HOLLOW=lod===0;const b=makeBody(sex);const bufs=[],meta=[];let off=0;const push=ta=>{const u=Buffer.from(ta.buffer,ta.byteOffset,ta.byteLength);const pad=(4-off%4)%4;if(pad){bufs.push(Buffer.alloc(pad));off+=pad}const o=off;bufs.push(u);off+=u.length;return o};let tv=0,tt=0;
 for(const pt of b.parts){const g=mesh(pt,b,lod>1?(pt.name==='head'?1.45:pt.name.startsWith('hand')?1.7:2.1):lod?1.45:1);const n=g.P.length;const lo=pt.box[0],sc=Math.max(...pt.box[1].map((v,i)=>v-lo[i]+.05));
  const p=new Uint16Array(n*3),nr=new Int8Array(n*3),ao=new Uint8Array(n),si=new Uint8Array(n*4),sw=new Uint8Array(n*4);
  for(let i=0;i<n;i++){for(let k=0;k<3;k++){p[i*3+k]=Math.round(clamp((g.P[i][k]-lo[k]+.02)/sc)*65535);nr[i*3+k]=Math.round(g.Nn[i][k]*127)}ao[i]=g.AO[i]*255;const w=new Map();pt.wf(g.P[i],w);let a=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4);const t=a.reduce((q,x)=>q+x[1],0);let rem=255;a.forEach((x,k)=>{si[i*4+k]=x[0];const v=k===a.length-1?rem:Math.min(rem,Math.round(x[1]/t*255));sw[i*4+k]=v;rem-=v})}
  const idx=n>65535?new Uint32Array(g.I):new Uint16Array(g.I);
  meta.push({name:pt.name,mat:pt.mat,n,ni:g.I.length,i32:n>65535,lo:lo.map(v=>v-.02),sc,o:[push(p),push(nr),push(ao),push(si),push(sw),push(idx)]});tv+=n;tt+=g.I.length/3}
 fs.writeFileSync(`data/body_${sex}${lod}.bin`,Buffer.concat(bufs));fs.writeFileSync(`data/body_${sex}${lod}.json`,JSON.stringify({bones:b.B.map(x=>({n:x.n,p:x.p,pos:x.pos.map(v=>+v.toFixed(4))})),parts:meta,lm:b.lm,s:b.s}));console.log(sex,lod,'Punkte',tv,'Dreiecke',tt,'KB',off>>10)}
