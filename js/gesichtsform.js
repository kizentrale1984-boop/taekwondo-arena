// Aus erkannten Gesichtspunkten (478 je Bild) Lage und Form des Kopfs berechnen. Reine Rechnung ohne Grafik, testbar mit Node.
// Kopfmaße in Metern, Ursprung zwischen den Augen: x nach vorn, y nach oben, z zur im Bild linken Seite.
import {KOPF} from './gesichtsmass.js';
export const PAARE=[[33,263],[133,362],[159,386],[145,374],[70,300],[63,293],[105,334],[66,296],[107,336],[98,327],[129,358],[61,291],[37,267],[84,314],[50,280],[205,425],[116,345],[123,352],[187,411],[234,454],[93,323],[132,361],[58,288],[172,397],[136,365],[150,379],[149,378],[176,400],[148,377],[127,356],[162,389],[21,251],[54,284],[103,332],[67,297],[109,338]],
  MITTE=[10,151,9,8,168,6,197,195,5,4,1,2,0,13,14,17,18,200,199,175,152];
export const LM=[...PAARE.flat(),...MITTE],N=LM.length,NP=PAARE.length;
const RAND=new Set([234,93,132,58,172,136,150,149,176,148,127,162,21,54,103,67,109,10,152,454,323,361,288,397,365,379,378,400,377,356,389,251,284,332,297,338]);
// Augen und Nasenrücken sind fest, Mund und Kinn beweglich, der Umriss wandert beim Drehen
const GEW=LM.map(k=>[33,133,263,362,168,6,197,195].includes(k)?2:[61,291,0,17,13,14,37,267,84,314,18,200].includes(k)?.5:RAND.has(k)?.35:1);
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const modell=sex=>KOPF[sex]||KOPF.m;
export const waehle=p=>LM.map(k=>[p[k*2],p[k*2+1]]);
// Pose {g: Gieren, n: Nicken, r: Neigen (rad), s: Bildpunkte je Meter, x, y}; f: Brennweite in Bildpunkten
const dreh=(P,p)=>{const cg=Math.cos(P.g),sg=Math.sin(P.g),cn=Math.cos(P.n),sn=Math.sin(P.n),cr=Math.cos(P.r),sr=Math.sin(P.r);
  // Blickrichtung der Kamera d, rechts e, oben u (im Kopfraum)
  const x=p[0],y=p[1],z=p[2],t=x*cg*cn+y*sn+z*sg*cn,e=x*sg-z*cg,o=-x*cg*sn+y*cn-z*sg*sn;return[e*cr+o*sr,-e*sr+o*cr,t]};
export const abbild=(P,p,f)=>{const[a,b,t]=dreh(P,p),w=P.s/(1-t*P.s/f);return[P.x+a*w,P.y-b*w]};
export const sichtbar=(P,z)=>ss(-.45,.25,Math.sin(P.g)*z/.06); // die abgewandte Seite wird nur geraten
const loese=(A,b)=>{const n=b.length;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];[b[c],b[p]]=[b[p],b[c]];const d=A[c][c]||1e-12;for(let r=c+1;r<n;r++){const k=A[r][c]/d;if(!k)continue;for(let q=c;q<n;q++)A[r][q]-=k*A[c][q];b[r]-=k*b[c]}}for(let c=n-1;c>=0;c--){let v=b[c];for(let q=c+1;q<n;q++)v-=A[c][q]*b[q];b[c]=v/(A[c][c]||1e-12)}return b};
// Lage des Kopfs in einem Bild: Q = gemessene Bildpunkte in der Reihenfolge von LM
export function lage(Q,M,f,start){const mid=(a,b)=>[(Q[a][0]+Q[b][0])/2,(Q[a][1]+Q[b][1])/2],e=mid(0,1),ch=Q[N-1],h=Math.hypot(ch[0]-e[0],ch[1]-e[1])||1;
  let P=start?{...start}:{g:0,n:0,r:0,s:h/.119,x:e[0],y:e[1]};
  if(!start){const nx=Q[2*NP+10][0]-e[0];P.g=cl(-Math.asin(cl(-nx/P.s/.044,-.9,.9)),-1,1)}
  const K=['g','n','r','s','x','y'],E=[1e-4,1e-4,1e-4,P.s*1e-4,.01,.01];let fe=0;
  for(let it=0;it<14;it++){const A=K.map(()=>new Array(6).fill(0)),b=new Array(6).fill(0);fe=0;let sw=0;
    for(let i=0;i<N;i++){const q=abbild(P,M[i],f),rx=Q[i][0]-q[0],ry=Q[i][1]-q[1],r=Math.hypot(rx,ry)/P.s,w=GEW[i]*(.15+.85*sichtbar(P,M[i][2]))/(1+(r/.006)**2);fe+=w*r;sw+=w;const J=K.map((k,j)=>{const o=abbild({...P,[k]:P[k]+E[j]},M[i],f);return[(o[0]-q[0])/E[j],(o[1]-q[1])/E[j]]});for(let j=0;j<6;j++){b[j]+=w*(J[j][0]*rx+J[j][1]*ry);for(let k=0;k<6;k++)A[j][k]+=w*(J[j][0]*J[k][0]+J[j][1]*J[k][1])}}
    fe/=sw;for(let j=0;j<6;j++)A[j][j]*=1.001;const d=loese(A,b);K.forEach((k,j)=>P[k]+=j<3?cl(d[j],-.25,.25):d[j]);P.g=cl(P.g,-1.4,1.4);P.n=cl(P.n,-.8,.8);P.s=Math.max(1,P.s);if(Math.abs(d[0])+Math.abs(d[1])+Math.abs(d[2])<1e-5)break}
  P.fehler=fe;return P}
// Kopfform aus einer oder mehreren Ansichten. A = [{q: Punkte, f: Brennweite}], sex: Modell. Ergebnis: Punkte im Kopfraum, Posen
export function form(A,sex){const M=modell(sex);let P=M.map(p=>p.slice()),pose=A.map(a=>lage(a.q,P,a.f));
  const seiten=A.length>1;
  for(let runde=0;runde<6;runde++){const neu=P.map((p0,i)=>{let p=p0.slice();for(let it=0;it<2;it++){const H=[[0,0,0],[0,0,0],[0,0,0]],b=[0,0,0];
      // ohne Seitenbilder bleibt die Tiefe wie im Modell
      const l=[seiten?.10:50,.02,.02];for(let k=0;k<3;k++){H[k][k]+=l[k];b[k]+=l[k]*(M[i][k]-p[k])}
      A.forEach((a,v)=>{const W=pose[v],w=.05+.95*sichtbar(W,M[i][2])*(RAND.has(LM[i])&&Math.abs(W.g)>.3?.35:1),q=abbild(W,p,a.f),r=[(a.q[i][0]-q[0])/W.s,(a.q[i][1]-q[1])/W.s],J=[0,1,2].map(k=>{const o=p.slice();o[k]+=1e-4;const z=abbild(W,o,a.f);return[(z[0]-q[0])/1e-4/W.s,(z[1]-q[1])/1e-4/W.s]});for(let j=0;j<3;j++){b[j]+=w*(J[j][0]*r[0]+J[j][1]*r[1]);for(let k=0;k<3;k++)H[j][k]+=w*(J[j][0]*J[k][0]+J[j][1]*J[k][1])}});
      const d=loese(H,b);for(let k=0;k<3;k++)p[k]+=d[k]}return p});
    // links und rechts mitteln: Gesichter sind fast gleichseitig, Messfehler nicht
    for(let k=0;k<NP;k++){const a=neu[2*k],b=neu[2*k+1];for(let j=0;j<2;j++)a[j]=b[j]=(a[j]+b[j])/2;const z=(a[2]-b[2])/2;a[2]=z;b[2]=-z}for(let k=2*NP;k<N;k++)neu[k][2]=0;
    P=norm(neu,M);pose=A.map((a,v)=>lage(a.q,P,a.f,pose[v]))}
  return{P,pose}}
// Drehung um die Querachse und Größe an das Modell angleichen: Augen im Ursprung, Kinn gleich weit weg
function norm(P,M){const mi=(Q,a)=>[(Q[a][0]+Q[a+2][0])/2,(Q[a][1]+Q[a+2][1])/2],e=mi(P,0),m=mi(M,0),k=N-1,ax=P[k][0]-e[0],ay=P[k][1]-e[1],bx=M[k][0]-m[0],by=M[k][1]-m[1],s=Math.hypot(bx,by)/(Math.hypot(ax,ay)||1),w=0;
  return P.map(p=>[(p[0]-e[0])*s+m[0],(p[1]-e[1])*s+m[1],p[2]*s])}
