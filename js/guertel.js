// Der Gürtel lag im Modell auf einer zu weiten Hülle: Hinten stand er mehrere Zentimeter vom Rücken ab und sah aus wie ein dicker Reifen.
// Hier wird er beim Laden durch ein flaches, anliegendes Band ersetzt. Die Jacke wird darunter eingeschnürt und fällt von dort über das Gesäß.
import * as T from '../lib/three.min.js';
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},A=96,CX=.045,TAU=Math.PI*2;
const pol=(x,z)=>[Math.hypot(x-CX,z),((Math.atan2(z,x-CX)/TAU+1)%1)*A];
// Werte rund um den Körper: Lücken füllen, dann glätten
const rund=(t,n)=>{for(let i=0;i<A;i++)if(!t[i]){let a=1,b=1;while(a<A&&!t[(i+A-a)%A])a++;while(b<A&&!t[(i+b)%A])b++;const p=t[(i+A-a)%A],q=t[(i+b)%A];t[i]=-(p*b+q*a)/(a+b)}for(let i=0;i<A;i++)t[i]=Math.abs(t[i]);
  for(let k=0;k<n;k++){const c=t.slice();for(let i=0;i<A;i++)t[i]=(c[(i+A-1)%A]+2*c[i]+c[(i+1)%A])/4}return t};
const an=(t,a)=>{const i=Math.floor(a)%A,f=a-Math.floor(a);return t[i]*(1-f)+t[(i+1)%A]*f};
export function guertelAnlegen(geos,parts,fein){
  const g=geos.gear,c=geos.cloth,by=n=>parts.find(p=>p.name===n),b=by('belt'),h=by('hogu'),j=by('jacke');if(!g||!c||!b||!h||!j)return;
  const P=g.attributes.position.array,Q=c.attributes.position.array;let y0=9;for(let i=h.v0;i<h.v0+h.n;i++)y0=Math.min(y0,P[i*3+1]);
  const lo=y0-.034,hi=y0+.012,mid=(lo+hi)/2,R0=new Float32Array(A),W=new Float32Array(A);
  for(let i=b.v0;i<b.v0+b.n;i++){const[r,a]=pol(P[i*3],P[i*3+2]);if(Math.abs(P[i*3+1]-mid)<.022&&!(P[i*3]>.05&&Math.abs(P[i*3+2])<.03))R0[a|0]=Math.max(R0[a|0],r)}
  for(let i=h.v0;i<h.v0+h.n;i++){const y=P[i*3+1]-y0;if(y<.004||y>.05)continue;const[r,a]=pol(P[i*3],P[i*3+2]);W[a|0]=Math.max(W[a|0],r)}
  rund(R0,2);rund(W,5);
  // Außenmaß des neuen Bands: vorn wie bisher (dort sitzt der Knoten), hinten knapp außerhalb der Weste
  const Ro=new Float32Array(A);for(let i=0;i<A;i++){const w=Math.abs(((i+.5)/A*360+180)%360-180),k=ss(50,105,w);Ro[i]=R0[i]*(1-k)+Math.min(R0[i],W[i]+.0095)*k}rund(Ro,3);
  // Ein gespannter Gürtel folgt keiner Mulde: konvexe Hülle nehmen
  {const p=[...Ro].map((r,i)=>[Math.cos((i+.5)/A*TAU)*r,Math.sin((i+.5)/A*TAU)*r]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),kr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),halb=L=>{const h=[];for(const q of L){while(h.length>1&&kr(h.at(-2),h.at(-1),q)<=0)h.pop();h.push(q)}h.pop();return h},K=[...halb(p),...halb(p.reverse())];
    for(let i=0;i<A;i++){const c=Math.cos((i+.5)/A*TAU),d=Math.sin((i+.5)/A*TAU);for(let k=0;k<K.length;k++){const a=K[k],b=K[(k+1)%K.length],ex=b[0]-a[0],ez=b[1]-a[1],D=c*ez-d*ex;if(Math.abs(D)<1e-9)continue;const t=(a[0]*ez-a[1]*ex)/D,u=(a[0]*d-a[1]*c)/D;if(t>0&&u>=-1e-6&&u<=1+1e-6)Ro[i]=Math.max(Ro[i],t)}}rund(Ro,2)}
  const D=.0065,wo=z=>.004*Math.sin(z*11);
  // Jacke und Hose: weiches Verschiebefeld nach innen, volle Weite wieder unterhalb des Gesäßansatzes
  const H=44,dy=.0045,yb=lo-.115,E=new Float32Array(A*H);
  for(let i=j.v0;i<j.v0+j.n;i++){const k=Math.round((Q[i*3+1]-yb)/dy);if(k<0||k>=H)continue;const[r,a]=pol(Q[i*3],Q[i*3+2]);if(r<.27)E[k*A+(a|0)]=Math.max(E[k*A+(a|0)],r)}
  const S=new Float32Array(A*H);for(let k=0;k<H;k++){const z=E.slice(k*A,k*A+A);if(!z.some(x=>x))continue;rund(z,1);const y=yb+k*dy;for(let i=0;i<A;i++){const u=Math.max(0,lo+.004-y),L=Ro[i]-D-.0015+u*.62+u*u*5.5;S[k*A+i]=Math.max(0,z[i]-L)}}
  for(let n=0;n<5;n++){const o=S.slice();for(let k=0;k<H;k++)for(let i=0;i<A;i++){const u=o[Math.max(0,k-1)*A+i],d=o[Math.min(H-1,k+1)*A+i];S[k*A+i]=Math.max(k*dy+yb>lo?o[k*A+i]:0,(o[k*A+i]*2+u+d+o[k*A+(i+1)%A]+o[k*A+(i+A-1)%A])/6)}}
  const feld=(y,a)=>{const v=(y-yb)/dy;if(v<=0||v>=H-1)return 0;const k=v|0,f=v-k,i=Math.floor(a)%A,i2=(i+1)%A,q=a-Math.floor(a);return((S[k*A+i]*(1-q)+S[k*A+i2]*q)*(1-f)+(S[k*A+A+i]*(1-q)+S[k*A+A+i2]*q)*f)*ss(0,.02,y-yb)};
  let tief=0;for(const geo of[c,geos.clothR])if(geo&&!geo.userData.taille){geo.userData.taille=true;const V=geo.attributes.position.array,n0=geo.attributes.normal.array,vor=glatt(geo);
    for(let i=0;i<V.length;i+=3){if(V[i+1]<yb||V[i+1]>yb+H*dy)continue;const[r,a]=pol(V[i],V[i+2]);if(r>.27||r<.02)continue;const s=Math.min(feld(V[i+1],(a+A-.5)%A),r*.7);if(s<=0)continue;tief=Math.max(tief,s);const q=1-s/r;V[i]=CX+(V[i]-CX)*q;V[i+2]*=q}
    const nach=glatt(geo);for(let i=0;i<V.length/3;i++){let l=0;const n=[0,1,2].map(k=>{const v=n0[i*4+k]/32767+nach[i*3+k]-vor[i*3+k];l+=v*v;return v});l=Math.sqrt(l)||1;for(let k=0;k<3;k++)n0[i*4+k]=n[k]/l*32767}geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true}
  // Altes Band entfernen, Knoten und Enden bleiben
  const I=g.index.array;let q0=0;for(const p of parts){if(p===b)break;if(p.mat==='gear'&&!p.ref)q0+=p.ni}
  const weg=i=>{const x=P[i*3],z=P[i*3+2],y=P[i*3+1],w=Math.abs(Math.atan2(z,x-CX));return y>lo-.012&&w>.42};let mu=b.v0,md=9;for(let i=b.v0;i<b.v0+b.n;i++){const d=Math.abs(P[i*3+1]-mid)+Math.abs(P[i*3+2]-.1)*.3+(P[i*3]<.05?1:0);if(d<md){md=d;mu=i}}
  const rest=[];for(let i=q0;i<q0+b.ni;i+=3)if(!(weg(I[i])&&weg(I[i+1])&&weg(I[i+2])))rest.push(I[i],I[i+1],I[i+2]);
  // Neues Band: Querschnitt mit runden Kanten und der Stufe der zweiten Wicklung
  let F=[[-1,-1],[-.97,-.25],[-.88,0],[-.45,-.02],[.02,0],[.06,-.42],[.12,-.45],[.55,-.42],[.90,-.45],[.98,-.65],[1,-1]];
  // „Ultra“: Steppnähte wie an den Gürtelenden
  if(fein){const G=[];F.forEach((q,i)=>{G.push(q);const n=F[i+1];if(n&&n[0]-q[0]>.4)for(let k=1;k<=4;k++){const m=k/5,w=.013,z=u=>q[1]+(n[1]-q[1])*(u-q[0])/(n[0]-q[0]),u=q[0]+(n[0]-q[0])*m;G.push([u-w*2,z(u)],[u,z(u)-.16],[u+w*2,z(u)])}});F=G}
  const seg=b.n>1500?96:64,m=F.length,n0=P.length/3,N=(seg+1)*m,hb=(hi-lo)/2,X=[],NN=[];
  for(let s=0;s<=seg;s++){const w=s/seg*A,r0=an(Ro,(w+A-.5)%A),t=w/A*TAU;for(const[u,d]of F){const r=r0+.0006+d*D,x=CX+Math.cos(t)*r,z=Math.sin(t)*r;X.push(x,mid+u*hb+wo(z),z)}}
  for(let s=0;s<=seg;s++)for(let k=0;k<m;k++){const i=(s*m+k)*3,l=((s===0?seg-1:s-1)*m+k)*3,r=((s===seg?1:s+1)*m+k)*3,u=(s*m+Math.max(0,k-1))*3,o=(s*m+Math.min(m-1,k+1))*3,a=[0,1,2].map(e=>X[r+e]-X[l+e]),b2=[0,1,2].map(e=>X[o+e]-X[u+e]);let v=[b2[1]*a[2]-b2[2]*a[1],b2[2]*a[0]-b2[0]*a[2],b2[0]*a[1]-b2[1]*a[0]];const e=Math.hypot(...v)||1;NN.push(...v.map(q=>q/e))}
  for(const k in g.attributes){const at=g.attributes[k],z=at.itemSize,o=at.array,a=new o.constructor(o.length+N*z);a.set(o);if(k==='position'||k==='rest')a.set(X,o.length);else for(let i=0;i<N;i++)for(let e=0;e<z;e++)a[o.length+i*z+e]=k==='normal'?(e<3?Math.round(NN[i*3+e]*32767):0):k==='uv'?Math.min(65535,o[mu*z+e]+(e?(i%m)*4:i/m|0)):o[mu*z+e];g.setAttribute(k,new T.BufferAttribute(a,z,at.normalized))}
  const band=[];for(let s=0;s<seg;s++)for(let k=0;k<m-1;k++){const a=n0+s*m+k,d=a+1,e=a+m,f=e+1;band.push(a,d,e,d,f,e)}
  const neu=[...rest,...band],K=g.attributes.position.count>65535?Uint32Array:I.constructor,J=new K(I.length-b.ni+neu.length);J.set(I.subarray(0,q0));J.set(neu,q0);J.set(I.subarray(q0+b.ni),q0+neu.length);b.ni=neu.length;g.setIndex(new T.BufferAttribute(J,1));
  if(geos.faustR){const l=geos.faustR.index;geos.faustR.setIndex(l)}
  const r=g.clone();r.setIndex(new T.BufferAttribute(new K(neu),1));r.boundingSphere=g.boundingSphere;geos.beltR=r;g.userData.guertel={tief,lo,hi,Ro}}
// Glatte Flächennormalen, über Textur-Nähte hinweg
function glatt(g){const P=g.attributes.position.array,I=g.index.array,n=P.length/3,N=new Float32Array(n*3),R=g.attributes.rest.array,key=g.userData.naht??=(()=>{const M=new Map(),w=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(P[i*3]*1e4)+','+Math.round(P[i*3+1]*1e4)+','+Math.round(P[i*3+2]*1e4);w[i]=M.get(k)??(M.set(k,i),i)}return w})();
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const i of[I[t],I[t+1],I[t+2]]){const k=key[i]*3;N[k]+=x;N[k+1]+=y;N[k+2]+=z}}
  const o=new Float32Array(n*3);for(let i=0;i<n;i++){const k=key[i]*3,l=Math.hypot(N[k],N[k+1],N[k+2])||1;for(let e=0;e<3;e++)o[i*3+e]=N[k+e]/l}return o}
