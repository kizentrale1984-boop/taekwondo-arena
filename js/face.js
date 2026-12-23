// Gesichter: neutrales Gesicht malen oder ein Foto auf den 3D-Kopf legen. Alles bleibt auf dem Gerät.
import * as T from '../lib/three.min.js';
const SZ=768,mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const SKINS=['#f0c8a8','#dda882','#c08a62','#94623f','#5f3c28'];
const PW=640,PH=800,PX=3700; // Vorderansicht: Bildpunkte je Meter
const toP=(z,y)=>[PW/2-z*PX,PH*.45-(y-1.665)*PX]; // z>0 = rechte Gesichtshälfte = links im Bild
export const CANON={eL:toP(.0325,1.684),eR:toP(-.0325,1.684),no:toP(0,1.648),mL:toP(.0245,1.6175),mR:toP(-.0245,1.6175),ch:toP(0,1.569)};
const shade=(hex,m,d=[0,0,0])=>{const n=parseInt(hex.slice(1),16);return'rgb('+[n>>16,n>>8&255,n&255].map((v,i)=>Math.max(0,Math.min(255,v*m+d[i]))|0).join()+')'};
export function neutralFace(sex,skin,hair='#1d1410',eye='#5a3a22'){
  const c=mk(PW,PH),g=c.getContext('2d'),m=sex==='m';g.fillStyle=skin;g.fillRect(0,0,PW,PH);
  const blob=(z,y,r,col,a,sx=1)=>{const[p,q]=toP(z,y);g.save();g.translate(p,q);g.scale(sx,1);const G=g.createRadialGradient(0,0,0,0,0,r*PX);G.addColorStop(0,col);G.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=a;g.fillStyle=G;g.beginPath();g.arc(0,0,r*PX,0,7);g.fill();g.restore()};
  // Hautton lebendig machen
  for(const s of[-1,1]){blob(s*.04,1.65,.026,shade(skin,.98,[26,-14,-14]),.5);blob(s*.033,1.672,.018,shade(skin,.68),.45,1.3);blob(s*.03,1.699,.018,shade(skin,.8),.35,1.5)}
  blob(0,1.647,.014,shade(skin,.98,[22,-10,-10]),.5);blob(0,1.72,.04,shade(skin,1.08),.35,1.4);blob(0,1.592,.016,shade(skin,.8),.3,1.6);
  if(m){for(let i=0;i<2600;i++){const z=(Math.random()-.5)*.13,y=1.563+Math.random()*.062;const d=Math.hypot(z/.066,(y-1.6)/.05);if(d>1||(Math.abs(z)<.024&&y>1.611&&y<1.6235))continue;const[p,q]=toP(z,y);g.fillStyle='rgba(30,22,20,.13)';g.fillRect(p,q,1.6,2.2)}}
  for(let i=0;i<5200;i++){g.fillStyle=Math.random()<.5?'rgba(255,240,220,.035)':'rgba(60,20,10,.035)';g.beginPath();g.arc(Math.random()*PW,Math.random()*PH,Math.random()*2.4,0,7);g.fill()}
  const path=pts=>{g.beginPath();pts.forEach((p,i)=>{const q=p.map((v,j)=>v);if(!i)g.moveTo(...toP(q[0],q[1]));else if(q.length===2)g.lineTo(...toP(q[0],q[1]));else g.quadraticCurveTo(...toP(q[0],q[1]),...toP(q[2],q[3]))})};
  for(const s of[-1,1]){const e=(z,y)=>[s*(.0325+z),1.6838+y];const h=m?.0050:.0060;
    const almond=()=>path([e(-.0142,-.0018),[...e(-.006,h*1.35),...e(.004,h)],[...e(.0105,h*.75),...e(.0148,.0012)],[...e(.007,-.0062),...e(-.002,-.0050)],[...e(-.009,-.0042),...e(-.0142,-.0018)]]);
    g.save();almond();g.fillStyle='#e9e4df';g.fill();g.clip();
    const[ix,iy]=toP(...e(.0004,.0009)),R=.0058*PX;let G=g.createRadialGradient(ix,iy,R*.2,ix,iy,R);G.addColorStop(0,shade(eye,1.25));G.addColorStop(.75,eye);G.addColorStop(1,shade(eye,.35));g.fillStyle=G;g.beginPath();g.arc(ix,iy,R,0,7);g.fill();
    g.fillStyle='#080606';g.beginPath();g.arc(ix,iy,R*.44,0,7);g.fill();g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.arc(ix-R*.32,iy-R*.36,R*.2,0,7);g.fill();
    G=g.createLinearGradient(0,iy-R*1.2,0,iy+R*.4);G.addColorStop(0,'rgba(30,14,10,.75)');G.addColorStop(1,'rgba(30,14,10,0)');g.fillStyle=G;g.fillRect(ix-90,iy-60,180,120);g.restore();
    g.lineCap='round';g.strokeStyle='rgba(28,14,10,.92)';g.lineWidth=m?4.2:6;path([e(-.0142,-.0018),[...e(-.006,h*1.35),...e(.004,h)],[...e(.0105,h*.75),...e(m?.0152:.0166,m?.0010:.0022)]]);g.stroke();
    g.strokeStyle=shade(skin,.55);g.globalAlpha=.55;g.lineWidth=2.4;path([e(-.012,.0035),[...e(-.004,h*2.1),...e(.006,h*1.6)],[...e(.012,h*1.1),...e(.0165,.003)]]);g.stroke();path([e(-.012,-.004),[...e(0,-.0085),...e(.0135,-.0022)]]);g.globalAlpha=.35;g.stroke();g.globalAlpha=1;
    // Augenbraue aus Härchen
    for(let i=0;i<230;i++){const t=Math.random(),z=-.0145+t*.034,th=(m?.0033:.0021)*(1-Math.abs(t-.3)*.9)*(t>.8?.7:1),y=.0148+Math.sin(t*2.5)*.0042-(m?.0012:-.0008)+(Math.random()-.5)*2*th;g.strokeStyle=hair;g.globalAlpha=.55;g.lineWidth=1.7;g.beginPath();g.moveTo(...toP(...e(z,y)));g.lineTo(...toP(...e(z+.0042,y+.0016-t*.0026)));g.stroke()}g.globalAlpha=1;
    // Nasenloch, Nasenflügel
    g.fillStyle='rgba(50,18,12,.6)';const[nx,ny]=toP(s*.0066,1.6400);g.beginPath();g.ellipse(nx,ny,11,4.6,s*.25,0,7);g.fill();
  }
  // Lippen
  const lip=m?shade(skin,.8,[14,-14,-10]):shade(skin,.86,[34,-34,-26]);g.fillStyle=lip;
  path([[-.0245,1.6172],[-.012,1.6235,-.0042,1.6243],[0,1.6222,.0042,1.6243],[.012,1.6235,.0245,1.6172],[.012,1.6172,0,1.6163],[-.012,1.6172,-.0245,1.6172]]);g.fill();
  g.fillStyle=shade(skin,m?.88:.92,[m?16:36,m?-10:-28,m?-8:-20]);path([[-.0235,1.617],[-.012,1.617,0,1.6158],[.012,1.617,.0235,1.617],[.013,1.6062,0,1.6058],[-.013,1.6062,-.0235,1.617]]);g.fill();
  g.strokeStyle='rgba(60,18,14,.8)';g.lineWidth=2.8;path([[-.025,1.6174],[-.012,1.6168,0,1.6161],[.012,1.6168,.025,1.6174]]);g.stroke();
  blob(0,1.6108,.006,'rgba(255,235,225,1)',.25,2);
  return c;
}
// Dünnplatten-Abbildung: legt gesetzte Punkte exakt aufeinander und biegt dazwischen weich
function tps(src,dst){const n=src.length,N=n+3,A=[...Array(N)].map(()=>new Float64Array(N+2));const U=r2=>r2<1e-9?0:r2*Math.log(r2);
  for(let i=0;i<n;i++){for(let j=0;j<n;j++)A[i][j]=U((src[i][0]-src[j][0])**2+(src[i][1]-src[j][1])**2)+(i===j?.002:0);A[i][n]=A[n][i]=1;A[i][n+1]=A[n+1][i]=src[i][0];A[i][n+2]=A[n+2][i]=src[i][1];A[i][N]=dst[i][0];A[i][N+1]=dst[i][1]}
  for(let c=0;c<N;c++){let p=c;for(let r=c+1;r<N;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];for(let r=0;r<N;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<N+2;k++)A[r][k]-=f*A[c][k]}}
  const w=A.map((r,i)=>[r[N]/r[i],r[N+1]/r[i]]);return(x,y)=>{let u=w[n][0]+w[n+1][0]*x+w[n+2][0]*y,v=w[n][1]+w[n+1][1]*x+w[n+2][1]*y;for(let i=0;i<n;i++){const k=U((x-src[i][0])**2+(y-src[i][1])**2);u+=w[i][0]*k;v+=w[i][1]*k}return[u,v]}}
const hex=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
// photo: Canvas, pts: {eL,eR,no,mL,mR,ch} in Bildpunkten
export function faceTexture({photo,pts,sex,skin,lm}){
  const isPhoto=!!photo;const src=photo||neutralFace(sex,skin);const P=pts||CANON;
  const keys=['eL','eR','no','mL','mR','ch'];
  // Gesichtsform: Verhältnis Augenabstand / Höhe / Nase / Mund
  let fit=null;const tgt={...CANON};
  if(isPhoto){const mid=[(P.eL[0]+P.eR[0])/2,(P.eL[1]+P.eR[1])/2],H=Math.hypot(P.ch[0]-mid[0],P.ch[1]-mid[1]),ax=[(P.ch[0]-mid[0])/H,(P.ch[1]-mid[1])/H];const al=q=>((q[0]-mid[0])*ax[0]+(q[1]-mid[1])*ax[1])/H;
    const h0=1.684-1.569,cl=(x,a,b)=>Math.min(b,Math.max(a,x));const ed=Math.hypot(P.eR[0]-P.eL[0],P.eR[1]-P.eL[1])/H*h0/2;const mo=[(P.mL[0]+P.mR[0])/2,(P.mL[1]+P.mR[1])/2],mw=Math.hypot(P.mR[0]-P.mL[0],P.mR[1]-P.mL[1])/H*h0/2;
    fit={w:cl(ed/.0325,.88,1.12),no:cl(al(P.no)*h0,.028,.046),mo:cl(al(mo)*h0,.056,.08),mw:cl(mw,.018,.031)};
    tgt.eL=toP(.0325*fit.w,1.684);tgt.eR=toP(-.0325*fit.w,1.684);tgt.no=toP(0,1.684-fit.no);tgt.mL=toP(fit.mw,1.684-fit.mo);tgt.mR=toP(-fit.mw,1.684-fit.mo)}
  const S=1/PW;const f=isPhoto?tps(keys.map(k=>tgt[k].map(v=>v*S)),keys.map(k=>P[k])):null;
  const sc=src.getContext('2d',{willReadFrequently:true}),W=src.width,H=src.height,sd=sc.getImageData(0,0,W,H).data;
  const samp=(x,y,o)=>{x=Math.max(0,Math.min(W-1.01,x));y=Math.max(0,Math.min(H-1.01,y));const X=x|0,Y=y|0,a=x-X,b=y-Y,i=(Y*W+X)*4,j=i+W*4;for(let k=0;k<3;k++)o[k]=(sd[i+k]*(1-a)+sd[i+4+k]*a)*(1-b)+(sd[j+k]*(1-a)+sd[j+4+k]*a)*b;return o};
  const o=[0,0,0];let tone=null;
  if(isPhoto){const L=[[],[],[]];for(const s of[-1,1])for(let i=0;i<14;i++)for(let j=0;j<10;j++){const[p,q]=toP(s*(.026+i*.0014),1.642+j*.0018);samp(...f(p*S,q*S),o);for(let k=0;k<3;k++)L[k].push(o[k])}
    for(let i=0;i<20;i++)for(let j=0;j<6;j++){const[p,q]=toP(-.02+i*.002,1.708+j*.0014);samp(...f(p*S,q*S),o);for(let k=0;k<3;k++)L[k].push(o[k])}
    tone=L.map(a=>a.sort((x,y)=>x-y)[a.length*.55|0])}else{const n=parseInt(skin.slice(1),16);tone=[n>>16,n>>8&255,n&255]}
  // Kopf abwickeln
  const out=mk(SZ,SZ),g=out.getContext('2d'),im=g.createImageData(SZ,SZ),d=im.data,mask=new Float32Array(SZ*SZ);
  for(let j=0;j<SZ;j++){const y=1.55+(1-(j+.5)/SZ)*.22;for(let i=0;i<SZ;i++){const th=(.5-(i+.5)/SZ)*Math.PI*1.1;const q=(j*SZ+i)*4;let a=0;
    if(Math.abs(th)<1.5){const s=Math.sin(th),c=Math.cos(th);const k=ss(1.6,1.57,y)*.35;const r=1/Math.sqrt((c/(.112))**2+(s/(.069*(1-k)))**2);const z=r*s;
      const e=Math.max(Math.abs(z)/.066,0),v=y>1.665?(y-1.665)/.083:(1.665-y)/.104;const rr=Math.pow(e**2.4+v**2.4,1/2.4);a=ss(1.0,.74,rr);
      if(a>0){const[p,qy]=toP(z,y);if(f)samp(...f(p*S,qy*S),o);else samp(p,qy,o)}}
    mask[j*SZ+i]=a;d[q]=a>0?o[0]:tone[0];d[q+1]=a>0?o[1]:tone[1];d[q+2]=a>0?o[2]:tone[2];d[q+3]=255}}
  if(isPhoto){ // Beleuchtung des Fotos glätten: grobe Helligkeit an den Hautton angleichen
    const n=48,lo=new Float32Array(n*n*4),st=SZ/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let w=0,r=[0,0,0];for(let b=0;b<st;b+=2)for(let a=0;a<st;a+=2){const p=((j*st+b|0)*SZ+(i*st+a|0));const m=mask[p];if(m<=0)continue;const l=d[p*4]*.3+d[p*4+1]*.59+d[p*4+2]*.11,tl=tone[0]*.3+tone[1]*.59+tone[2]*.11;const ww=m*(l>tl*.45?1:.08);w+=ww;for(let k=0;k<3;k++)r[k]+=d[p*4+k]*ww}const q=(j*n+i)*4;lo[q+3]=w;for(let k=0;k<3;k++)lo[q+k]=r[k]}
    const bl=new Float32Array(n*n*3),R=5;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let w=1e-3,r=tone.map(t=>t*1e-3);for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const x=i+a,y=j+b;if(x<0||y<0||x>=n||y>=n)continue;const q=(y*n+x)*4,g2=Math.exp(-(a*a+b*b)/12);w+=lo[q+3]*g2;for(let k=0;k<3;k++)r[k]+=lo[q+k]*g2}for(let k=0;k<3;k++)bl[(j*n+i)*3+k]=r[k]/w}
    for(let j=0;j<SZ;j++)for(let i=0;i<SZ;i++){const p=j*SZ+i,m=mask[p];if(m<=0)continue;const u=Math.min(n-1.01,Math.max(0,i/st-.5)),v=Math.min(n-1.01,Math.max(0,j/st-.5)),X=u|0,Y=v|0,a=u-X,b=v-Y;const edge=.55+.45*(1-m);for(let k=0;k<3;k++){const q=(Y*n+X)*3+k,l=(bl[q]*(1-a)+bl[q+3]*a)*(1-b)+(bl[q+n*3]*(1-a)+bl[q+n*3+3]*a)*b;const gain=Math.min(1.9,Math.max(.5,tone[k]/Math.max(12,l)));d[p*4+k]*=1+(gain-1)*edge}}}
  for(let p=0;p<SZ*SZ;p++){const m=mask[p];if(m<1)for(let k=0;k<3;k++)d[p*4+k]=d[p*4+k]*m+tone[k]*(1-m)}
  g.putImageData(im,0,0);
  // Zweites Bild mit geschlossenen Augen: Lid in der Hautfarbe direkt über dem Auge
  const cl=mk(SZ,SZ),c=cl.getContext('2d');c.drawImage(out,0,0);const w=fit?fit.w:1;
  const at=(z,y)=>{let th=0;for(let k=0;k<12;k++){const r=1/Math.sqrt((Math.cos(th)/.112)**2+(Math.sin(th)/.069)**2);th=Math.asin(Math.max(-1,Math.min(1,z/r)))}return[(.5-th/(Math.PI*1.1))*SZ,(1-(y-1.55)/.22)*SZ]};
  for(const s of[-1,1]){const E=at(s*.0325*w,1.6838),L=at(s*(.0325*w+.0155),1.6828),R0=at(s*(.0325*w-.0145),1.6822),up=at(s*.0325*w,1.6925),dn=at(s*.0325*w,1.6768);
    const p=((up[1]|0)*SZ+(up[0]|0))*4,col=[0,1,2].map(k=>d[p+k]*.56+tone[k]*.32);const p2=((dn[1]+3|0)*SZ+(dn[0]|0))*4,co2=[0,1,2].map(k=>d[p2+k]*.55+tone[k]*.35);const rgb=x=>`rgb(${x.map(v=>v|0).join()})`;
    const G=c.createLinearGradient(0,up[1],0,dn[1]);G.addColorStop(0,rgb(col));G.addColorStop(.75,rgb(co2));G.addColorStop(1,rgb(co2));c.save();c.filter='blur(1.2px)';c.fillStyle=G;c.beginPath();c.moveTo(...L);c.quadraticCurveTo(E[0],up[1]-(dn[1]-up[1])*.35,...R0);c.quadraticCurveTo(E[0],dn[1]+(dn[1]-up[1])*.42,...L);c.fill();c.restore();
    c.strokeStyle='rgba(30,16,12,.85)';c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(L[0],L[1]+2);c.quadraticCurveTo(E[0],dn[1]+(dn[1]-up[1])*.3,R0[0],R0[1]+2);c.stroke()}
  const mkT=q=>{const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};const t=mkT(out);return{tex:t,shut:mkT(cl),tone:hex(tone),fit,canvas:out};
}
// Kopfform an das Foto anpassen
export function fitHead(geo,lm,fit){
  const g=geo.clone(),p=g.attributes.position.array,hy=lm.hy;if(!fit)return g;const n0=1.684-1.648,m0=1.684-1.6168;
  for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1]-hy,z=p[i+2];if(x<.0||y<1.56)continue;const fw=ss(0,.05,x),e=1.684-y;let dy=0;
    if(e>0){const k=[[0,0],[n0,fit.no-n0],[m0,fit.mo-m0],[.115,0]];for(let q=0;q<3;q++)if(e>=k[q][0]&&e<=k[q+1][0]){const t=(e-k[q][0])/(k[q+1][0]-k[q][0]);dy=-(k[q][1]+(k[q+1][1]-k[q][1])*t)}}
    p[i+1]+=dy*fw;p[i+2]*=1+(fit.w-1)*fw*(1-ss(.045,.064,Math.abs(z))*.75)}
  g.attributes.position.needsUpdate=true;return g}
// --- Lokaler Speicher (IndexedDB)
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('taekwondo-arena',1);r.onupgradeneeded=()=>r.result.createObjectStore('faces');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('faces',mode),r=fn(t.objectStore('faces'));t.oncomplete=()=>{ok(r.result);d.close()};t.onerror=()=>no(t.error)})};
export const saveFace=(k,v)=>tx('readwrite',s=>s.put(v,k)),loadFace=k=>tx('readonly',s=>s.get(k)),deleteFaces=()=>tx('readwrite',s=>s.clear()),deleteFace=k=>tx('readwrite',s=>s.delete(k));
