// Gesichter: fertig gemalte Haut einfärben oder ein Foto auf den 3D-Kopf legen. Alles bleibt auf dem Gerät.
import * as T from '../lib/three.min.js';
import {kopfForm,anker,seitenhaut,normalen} from './kopfform.js';
import {Bild,findeBrille,ohneBrille,ellipsen,findeZaehne,gleicheLicht,gueltig} from './foto.js';
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const SKINS=['#eec3a6','#d9a27e','#bb8660','#8f5f40','#6e4833'];
// Dünnplatten-Abbildung: legt gesetzte Punkte exakt aufeinander und biegt dazwischen weich
export function tps(src,dst){const n=src.length,N=n+3,A=[...Array(N)].map(()=>new Float64Array(N+2));const U=r2=>r2<1e-9?0:r2*Math.log(r2);
  for(let i=0;i<n;i++){for(let j=0;j<n;j++)A[i][j]=U((src[i][0]-src[j][0])**2+(src[i][1]-src[j][1])**2)+(i===j?.002:0);A[i][n]=A[n][i]=1;A[i][n+1]=A[n+1][i]=src[i][0];A[i][n+2]=A[n+2][i]=src[i][1];A[i][N]=dst[i][0];A[i][N+1]=dst[i][1]}
  for(let c=0;c<N;c++){let p=c;for(let r=c+1;r<N;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];for(let r=0;r<N;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<N+2;k++)A[r][k]-=f*A[c][k]}}
  const w=A.map((r,i)=>[r[N]/r[i],r[N+1]/r[i]]);return(x,y)=>{let u=w[n][0]+w[n+1][0]*x+w[n+2][0]*y,v=w[n][1]+w[n+1][1]*x+w[n+2][1]*y;for(let i=0;i<n;i++){const k=U((x-src[i][0])**2+(y-src[i][1])**2);u+=w[i][0]*k;v+=w[i][1]*k}return[u,v]}}
const hex=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const px=t=>{const i=t.image,c=mk(i.width,i.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height)};
// Merkpunkte des 3D-Kopfs in der Vorderansicht (z nach rechts, y nach oben, relativ zu den Augen, in Metern)
export const canon=lm=>({eL:[lm.eye[2],lm.eye[1]],eR:[-lm.eye[2],lm.eye[1]],no:[0,lm.nose[1]],mL:[lm.corner[2],lm.corner[1]],mR:[-lm.corner[2],lm.corner[1]],ch:[0,lm.chin[1]]});
// Augen im Foto suchen: Iris (dunkle, runde Scheibe zwischen hellem Augenweiß) und Lidöffnung. samp(z,y) liest das Foto an einer Stelle des Kopfs.
// Ergebnis je Seite in Metern: z,y Mitte der Iris, r Radius, i/a Augenwinkel innen/außen, o/u Lidrand oben/unten. Ist etwas unsicher (Augen zu, Sonnenbrille, starke Spiegelung), kommt null.
const med=a=>a.length?a.sort((x,y)=>x-y)[a.length>>1]:0;
export function findeAugen(samp,ez,ey){const W=77,H=61,S=.0005,R={};
  for(const s of[1,-1]){const L=new Float32Array(W*H),C=new Float32Array(W*H),rgb=new Float32Array(W*H*3);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=samp(s*(ez+(i-38)*S),ey+(j-30)*S),q=j*W+i,l=o[0]*.3+o[1]*.59+o[2]*.11;L[q]=l;C[q]=(o[0]-o[2])/Math.max(6,l);rgb.set(o,q*3)}
    const at=(A,x,y)=>A[Math.max(0,Math.min(H-1,Math.round(y)))*W+Math.max(0,Math.min(W-1,Math.round(x)))];
    // Haut unter dem Auge als Vergleich
    const hl=[],hc=[];for(let j=2;j<9;j++)for(let i=16;i<60;i+=2){hl.push(L[j*W+i]);hc.push(C[j*W+i])}const HL=med(hl),HC=med(hc);if(HL<9||HC<.12)return null;
    let b=null;const pruef=(x,y,r)=>{let i1=0,o1=0,o2=0,e=0;for(const w of[-.55,-.3,0,.3]){const c=Math.cos(w),d=Math.sin(w);i1+=at(L,x+c*r*.62,y+d*r*.62)+at(L,x-c*r*.62,y+d*r*.62);e+=at(L,x+c*r*.86,y+d*r*.86)+at(L,x-c*r*.86,y+d*r*.86)}
      for(const w of[-.3,0,.25]){const c=Math.cos(w),d=Math.sin(w);o1+=at(L,x+c*r*1.22,y+d*r*1.22);o2+=at(L,x-c*r*1.22,y+d*r*1.22)}
      i1/=8;e/=8;o1/=3;o2/=3;const ou=Math.min(o1,o2)*.65+Math.max(o1,o2)*.35,q=((ou-e)+.5*(ou-i1))/HL-.004*Math.hypot(x-38,y-30)-.03*Math.abs(r-12);if(!b||q>b.q)b={q,x,y,r,i1,ou,e}};
    for(let y=16;y<=44;y+=2)for(let x=24;x<=52;x+=2)for(let r=9;r<=15;r+=2)pruef(x,y,r);{const{x,y,r}=b;for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++)for(const w of[-1,0,1])pruef(x+u,y+v,r+w)}
    const th=(b.i1+b.ou)/2;let n=0,k=0;for(let y=-.55;y<=.31;y+=.1)for(let x=-.5;x<=.51;x+=.125){n++;k+=at(L,b.x+x*b.r,b.y+y*b.r)<th}
    // Augenweiß: wer zur Seite schaut, zeigt es nur auf einer Seite der Iris
    const wc=[[],[]];for(const w of[-.2,0,.2])for(const g of[0,1])for(const f of[1.2,1.4])wc[g].push(at(C,b.x+(g*2-1)*Math.cos(w)*b.r*f,b.y+Math.sin(w)*b.r*f));const WC=Math.min(med(wc[0]),med(wc[1]))/HC;
    b.voll=k/n;b.weiss=WC;b.rat=b.i1/b.ou;
    if(b.rat>.70||b.voll<.78||WC>.68){ // Augen zu? Dann liegt fast überall Haut, wo sonst das Auge ist
      let h=0,m=0;for(let j=26;j<=42;j+=2)for(let i=24;i<=52;i+=2){m++;h+=at(C,i,j)>HC*.46&&at(L,i,j)>HL*.5}if(h/m<.84||HC<.2)return null;R[s]={zu:1};continue}
    // Lidöffnung: vom Rand der Iris nach außen, bis Haut kommt
    const auge=(x,y)=>at(C,x,y)<HC*.72||at(L,x,y)<HL*.42,lauf=(x,y,dx,dy,m)=>{let l=0,z=0;for(let t=0;t<m;t++){if(auge(x+dx*t,y+dy*t)){l=t;z=0}else if(++z>=3)break}return l};
    const v=[[],[],[],[]];for(let t=-2;t<=2;t++){v[0].push(lauf(b.x-b.r*.8,b.y+t,-1,0,24)+b.r*.8);v[1].push(lauf(b.x+b.r*.8,b.y+t,1,0,24)+b.r*.8);v[2].push(lauf(b.x+t*1.5,b.y,0,1,18));v[3].push(lauf(b.x+t*1.5,b.y,0,-1,18))}
    const[i,a,o,u]=v.map(x=>med(x)*S);
    // Irisfarbe: mittlerer Ring, ohne Spiegelpunkte; Augenweiß als Maß für die Farbe des Lichts
    const ir=[[],[],[]],ws=[[],[],[]];for(let w=0;w<6.28;w+=.2)for(const f of[.55,.68,.8]){const y=b.y+Math.sin(w)*b.r*f,x=b.x+Math.cos(w)*b.r*f;if((y-b.y)*S>o*.8||at(L,x,y)>th)continue;const q=(Math.round(y)*W+Math.round(x))*3;for(let c=0;c<3;c++)ir[c].push(rgb[q+c])}
    for(const g of[-1,1])for(const f of[1.2,1.35])for(const d of[-2,0,2]){const q=(Math.max(0,Math.min(H-1,Math.round(b.y+d)))*W+Math.max(0,Math.min(W-1,Math.round(b.x+g*b.r*f))))*3;for(let c=0;c<3;c++)ws[c].push(rgb[q+c])}
    R[s]={z:ez+(b.x-38)*S,y:ey+(b.y-30)*S,r:b.r*S,i,a,o,u,iris:ir.map(med),weiss:ws.map(med),q:b.q}}
  const A=R[1],B=R[-1];if(A.zu&&B.zu)return R;if(A.zu||B.zu||Math.abs(A.r-B.r)>.0025||Math.abs(A.y-B.y)>.009)return null;return R}
// Lidöffnung der beiden Kopfmodelle von vorn, vom Augenmittelpunkt aus in Metern: innen, außen, oben, unten
const LID={m:[.0096,.0132,.0022,.0056],f:[.0116,.0124,.0036,.0052]};
// photo: Canvas, pts: {eL,eR,no,mL,mR,ch} in Bildpunkten
// scan: Punkte und Seitenbilder aus der Gesichtserkennung (js/kopfform.js), darf fehlen
// brille: 'auto' (wenn im Foto eine erkannt wird), 'keine' oder '3d'
const grundform=(lm,fit)=>([x,y,z])=>[x,y+shiftY(-y,fit),z*(1+(fit.w-1)*(1-ss(.045,.064,Math.abs(z))*.75))];
// Viele Stützpunkte rechnen langsam: auf einem groben Netz auswerten, dazwischen weich verbinden
function raster(f){const x0=-.62,y0=-.72,h=.0125,W=100,H=118,A=new Float32Array(W*H*2),o=[0,0];for(let j=0;j<H;j++)for(let i=0;i<W;i++){const q=f(x0+i*h,y0+j*h);A[(j*W+i)*2]=q[0];A[(j*W+i)*2+1]=q[1]}
  return(x,y)=>{x=Math.min(W-1.01,Math.max(0,(x-x0)/h));y=Math.min(H-1.01,Math.max(0,(y-y0)/h));const X=x|0,Y=y|0,a=x-X,b=y-Y,p=(Y*W+X)*2,q=p+W*2;for(let k=0;k<2;k++)o[k]=(A[p+k]*(1-a)+A[p+2+k]*a)*(1-b)+(A[q+k]*(1-a)+A[q+2+k]*a)*b;return o}}
export function faceTexture({photo,pts,skin,body,scan,brille='auto'}){
  const lm=body.lm,B=body.skinPx??=px(body.tex.skin_a),SZ=B.width,b=B.data,isPhoto=!!photo,C=canon(lm),keys=Object.keys(C);
  let FO=null,AU=null,ZA=null,BR=null,FB=null,GU=null,hell=1,fit=null,tone,f=null,samp=null;const n=parseInt(skin.slice(1),16);tone=[n>>16,n>>8&255,n&255];const o=[0,0,0];
  if(isPhoto){const P=pts,mid=[(P.eL[0]+P.eR[0])/2,(P.eL[1]+P.eR[1])/2],H=Math.hypot(P.ch[0]-mid[0],P.ch[1]-mid[1]),ax=[(P.ch[0]-mid[0])/H,(P.ch[1]-mid[1])/H],al=q=>((q[0]-mid[0])*ax[0]+(q[1]-mid[1])*ax[1])/H,cl=(x,a,b)=>Math.min(b,Math.max(a,x));
    const h0=C.eL[1]-C.ch[1],ed=Math.hypot(P.eR[0]-P.eL[0],P.eR[1]-P.eL[1])/H*h0/2,mo=[(P.mL[0]+P.mR[0])/2,(P.mL[1]+P.mR[1])/2],mw=Math.hypot(P.mR[0]-P.mL[0],P.mR[1]-P.mL[1])/H*h0/2,n0=C.eL[1]-C.no[1],m0=C.eL[1]-C.mL[1];
    fit={w:cl(ed/lm.eye[2],.90,1.13),no:cl(al(P.no)*h0,n0*.8,n0*1.25),mo:cl(al(mo)*h0,m0*.86,m0*1.14),mw:cl(mw/lm.corner[2],.8,1.25),n0,m0,h0};
    C.eL[0]*=fit.w;C.eR[0]*=fit.w;C.no[1]=C.eL[1]-fit.no;C.mL=[lm.corner[2]*fit.mw,C.eL[1]-fit.mo];C.mR=[-C.mL[0],C.mL[1]];
    try{if(scan)FO=fit.form=kopfForm(scan,body.sex,grundform(lm,fit))}catch(e){console.warn('Scan',e);FO=null}
    const an=FO?anker(FO):[];f=tps([...keys.map(k=>[-C[k][0]*6,-C[k][1]*6]),...an.map(a=>[-a.z*6,-a.y*6])],[...keys.map(k=>P[k]),...an.map(a=>a.q)]);if(FO)f=raster(f);
    const W=photo.width,Hh=photo.height,sd=photo.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,Hh).data;
    samp=(z,y)=>{let[x,v]=f(-z*6,-y*6);x=Math.max(0,Math.min(W-1.01,x));v=Math.max(0,Math.min(Hh-1.01,v));const X=x|0,Y=v|0,a=x-X,c=v-Y,i=(Y*W+X)*4,j=i+W*4;for(let k=0;k<3;k++)o[k]=(sd[i+k]*(1-a)+sd[i+4+k]*a)*(1-c)+(sd[j+k]*(1-a)+sd[j+4+k]*a)*c;if(hell>1)for(let k=0;k<3;k++)o[k]=Math.min(255,o[k]*hell);return o};
    // Foto in Kopfmaße umrechnen und dort aufbereiten
    FB=new Bild(samp);const lid=LID[body.sex]||LID.m,ez=C.eL[0],ey=C.eL[1];samp=(z,y)=>{const q=FB.at(z,y);o[0]=q[0];o[1]=q[1];o[2]=q[2];return o};
    BR=findeBrille(FB,ez,brille==='3d');if(BR?.sicher)ohneBrille(FB,BR);
    const R=findeAugen(samp,ez,ey);AU=augenLage(R,C,lid,fit.w);if(AU?.hell>1){const d=FB.d,h=AU.hell;for(let i=0;i<d.length;i++)d[i]=Math.min(255,d[i]*h);FB.licht()}
    // Foto-Auge aus der Lidhaut nehmen, davor sitzt das bewegliche Auge. Nicht sicher gefunden: großzügiger, mit üblicher Augenfarbe
    if(AU&&!R[1].zu)ellipsen(FB,[1,-1].map(s=>{const e=R[s];return[s*(e.z+(e.a-e.i)/2),e.y+(e.o-e.u)/2,(e.i+e.a)/2+.0012,(e.o+e.u)/2+.0010]}));
    else if(!AU&&FB.haut().L>=9){ellipsen(FB,[1,-1].map(s=>[s*(ez+.001),ey-.0005,.0165,.0085]));AU=(z,y)=>[z,y]}
    const L=[[],[],[]],E=lm.eye[2]*fit.w;for(const s of[-1,1])for(let i=0;i<14;i++)for(let j=0;j<10;j++){samp(s*(E*.82+i*.0013),-.040+j*.0018);for(let k=0;k<3;k++)L[k].push(o[k])}for(let i=0;i<20;i++)for(let j=0;j<6;j++){samp(-.02+i*.002,.034+j*.0014);for(let k=0;k<3;k++)L[k].push(o[k])}
    tone=L.map(a=>a.sort((x,y)=>x-y)[a.length*.55|0]);
    ZA=findeZaehne(FB,C.mL[0],C.mL[1],C.mL[1]+lm.mouth[1]-lm.corner[1]);gleicheLicht(FB,tone);GU=gueltig(FB,tone)}
  const out=mk(SZ,SZ),g=out.getContext('2d'),im=g.createImageData(SZ,SZ),d=im.data,mask=isPhoto?new Float32Array(SZ*SZ):null;
  // z-Lage jedes Texturpunkts auf dem Kopf (kleine Tabelle aus dem Modellbau)
  const zg=lm.zg,G=48,za=(u,v)=>{u=Math.min(G-1.01,Math.max(0,u*G-.5));v=Math.min(G-1.01,Math.max(0,v*G-.5));const X=u|0,Y=v|0,a=u-X,c=v-Y,i=Y*G+X;return(zg[i]*(1-a)+zg[i+1]*a)*(1-c)+(zg[i+G]*(1-a)+zg[i+G+1]*a)*c};
  const ph=isPhoto?new Float32Array(SZ*SZ*3):null;
  // Lage eines Texturpunkts auf dem angepassten Kopf und seine Verschiebung durch den Scan (grobes Netz)
  let ort=null,DG=null;const GS=16,GN=SZ/GS+2;if(FO){const gr=grundform(lm,fit),rad=(u,v)=>{const t=(.5-u)*lm.w,q=Math.abs(t)<.07?.07/lm.w:0;if(!q)return za(u,v)/Math.sin(t);return(za(.5-q,v)/Math.sin(q*lm.w)+za(.5+q,v)/Math.sin(-q*lm.w))/2};
    ort=(i,j)=>{const u=(i+.5)/SZ,v=1-(j+.5)/SZ,y=v*lm.h-lm.low,th=(.5-u)*lm.w;if(y<-.16||y>.1||Math.abs(th)>1.62)return null;const ro=rad(u,v),p=gr([lm.xc+ro*Math.cos(th),y,ro*Math.sin(th)]),d=FO.weg(...p);return{th,p:[p[0]+d[0],p[1]+d[1],p[2]+d[2]],d:[d[1],d[2]]}};
    DG=new Float32Array(GN*GN*2);for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const t=ort(i*GS,j*GS);if(t){DG[(j*GN+i)*2]=t.d[0];DG[(j*GN+i)*2+1]=t.d[1]}}}
  const DI=(i,j,k)=>{const x=i/GS,y=j/GS,X=x|0,Y=y|0,a=x-X,b=y-Y,p=(Y*GN+X)*2+k,q=p+GN*2;return(DG[p]*(1-a)+DG[p+2]*a)*(1-b)+(DG[q]*(1-a)+DG[q+2]*a)*b};
  if(isPhoto)for(let j=0;j<SZ;j++){const v=1-(j+.5)/SZ,y=v*lm.h-lm.low;if(y<-.16||y>.09)continue;for(let i=0;i<SZ;i++){const u=(i+.5)/SZ,th=(.5-u)*lm.w;if(Math.abs(th)>1.45)continue;let z=za(u,v);
      const zz=z/(1+(fit.w-1)*(1-ss(.045,.064,Math.abs(z))*.75)); // Tabelle gilt vor der Formanpassung
      z=zz*(1+(fit.w-1)*(1-ss(.045,.064,Math.abs(zz))*.75));let yy=y+shiftY(-y,fit);const e=Math.abs(z)/(.0635*Math.sqrt(fit.w)),w=yy>-.02?(yy+.02)/.078:(-.02-yy)/(.02-C.ch[1]+.006),r=Math.pow(e**2.6+w**2.6,1/2.6);let a=ss(1,.72,r);if(a<=0)continue;if(DG){z+=DI(i,j,1);yy+=DI(i,j,0)}let q=AU?AU(z,yy):[z,yy];if(ZA)q=[q[0],ZA(q[0],q[1])];
      // Wo sich der Kopf nach hinten dreht, würde das Foto zu Streifen gezogen: dort weich zur gemalten Haut
      {const t2=.025*lm.w,k=Math.abs(za(u-.0125,v)-za(u+.0125,v))/t2/Math.max(.03,Math.abs(z)/Math.sin(Math.min(1.5,Math.abs(th)))),m=ss(.037,.051,Math.abs(z));a*=1-m*(1-ss(.30,.58,k));a*=GU(q[0],q[1]);if(a<=0)continue}
      samp(q[0],q[1]);let du=1;if(ZA&&Math.abs(z)<ZA.zc){const e=Math.abs(yy-ZA.linie(z));du=1-.5*(1-ss(.0004,.0016,e))}const p=j*SZ+i;mask[p]=a;ph[p*3]=o[0]*du;ph[p*3+1]=o[1]*du;ph[p*3+2]=o[2]*du}}
  const SH=FO?seitenhaut(FO,SZ,ort,ph,mask,tone):null;
  for(let p=0;p<SZ*SZ;p++){const m=mask?mask[p]:0,sw=SH?SH.w[p]*(1-m):0,
    // gemalte Brauen des Modells ausblenden, sonst stehen sie am Rand des Fotos doppelt
    by=isPhoto?(1-((p/SZ|0)+.5)/SZ)*lm.h-lm.low:0,mn=by>0&&by<.056?118*ss(0,.014,by)*ss(.056,.040,by):0;for(let k=0;k<3;k++){const s=tone[k]*Math.max(mn,b[p*4+k])/127.5;d[p*4+k]=sw>0?s*(1-m-sw)+ph[p*3+k]*m+SH.col[p*3+k]*sw:m>0?s*(1-m)+ph[p*3+k]*m:s}d[p*4+3]=255}
  g.putImageData(im,0,0);const t=new T.CanvasTexture(out);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return{tex:t,tone:hex(tone),fit,canvas:out,augen:!!AU,iris:AU?.iris,brille:brille!=='keine'&&BR||null,zaehne:!!ZA,form:!!FO,seiten:!!SH}}
// Zieht das Foto rund um jedes Auge so zurecht, dass die Lidränder des Fotos auf denen des Kopfs liegen. Weiter weg bleibt es unverändert.
function augenLage(R,C,lid,w){if(!R)return null;if(R[1].zu)return(z,y)=>[z,y];const D={},[i,a,o,u]=[lid[0]*w,lid[1]*w,lid[2],lid[3]],E=.0010;
  for(const s of[1,-1]){const e=R[s],z=e.z-C.eL[0],y=e.y-C.eL[1],d=D[s]=[z-e.i-E+i,z+e.a+E-a,y+e.o+E-o,y-e.u-E+u];if(Math.abs(d[0])>.0075||Math.abs(d[1])>.0075||Math.abs(d[2])>.0085||Math.abs(d[3])>.0065||e.o+e.u<.0045||e.i+e.a<.015)return null}
  const f=(z,y)=>{const s=z<0?-1:1,m=z*s-C.eL[0],h=y-C.eL[1],q=Math.hypot(m/.0245,h/(h>0?.0165:.0175));if(q>=1)return[z,y];const k=ss(1,.42,q),d=D[s],t=ss(-i,a,m),v=ss(-u,o,h);return[z+s*k*(d[0]*(1-t)+d[1]*t),y+k*(d[3]*(1-v)+d[2]*v)]};
  // Irisfarbe auf neutrales Licht umrechnen (Augenweiß ist weiß)
  const c=[0,1,2].map(k=>{let v=0;for(const s of[1,-1])v+=R[s].iris[k]/Math.max(8,R[s].weiss[k])*[212,206,200][k]/2;return Math.max(10,Math.min(170,v*1.18))});c[1]=Math.max(c[1],c[0]*.58);f.iris=hex(c);
  // sehr dunkles Foto: das Augenweiß verrät, wie stark aufgehellt werden darf, ohne dunkle Haut heller zu machen
  const wl=[1,-1].reduce((q,s)=>q+(R[s].weiss[0]*.3+R[s].weiss[1]*.59+R[s].weiss[2]*.11)/2,0);f.hell=Math.max(1,Math.min(3,105/Math.max(8,wl)));return f}
// Verschiebung der Höhe, damit Nase und Mund dort sitzen, wo sie im Foto sind
function shiftY(e,f){if(e<=0)return 0;const k=[[0,0],[f.n0,f.no-f.n0],[f.m0,f.mo-f.m0],[f.h0,0]];for(let q=0;q<3;q++)if(e>=k[q][0]&&e<=k[q+1][0]){const t=(e-k[q][0])/(k[q+1][0]-k[q][0]);return-(k[q][1]+(k[q+1][1]-k[q][1])*t)}return 0}
// Kopfform an das Foto anpassen (gilt für Haut, Augen, Wimpern und Mund gleichermaßen)
export function fitHead(geo,lm,fit,eyeUV,haut){
  if(!fit&&!eyeUV)return geo;const g=geo.clone(),P=g.attributes.position,p=P.array,[ex,ey]=lm.e;g.userData=geo.userData;
  if(eyeUV){const u=new Float32Array(P.count*2);for(let i=0;i<P.count;i++){const x=p[i*3]-ex,y=p[i*3+1]-ey,z=p[i*3+2];u[i*2]=.5-Math.atan2(z,x-lm.xc)/lm.w;u[i*2+1]=(y+lm.low)/lm.h}g.setAttribute('uv',new T.BufferAttribute(u,2))}
  if(fit)for(let i=0;i<p.length;i+=3){const x=p[i]-ex,y=p[i+1]-ey,z=p[i+2];if(x<-.09||y<-.14||y>.12)continue;const fw=ss(-.09,-.04,x);p[i+1]+=shiftY(-y,fit)*fw;p[i+2]*=1+(fit.w-1)*fw*(1-ss(.045,.064,Math.abs(z))*.75)}
  // Scan: Kiefer, Wangen, Nase und Kinn
  if(fit?.form){const alt=p.slice(),w=fit.form.weg;for(let i=0;i<p.length;i+=3){const d=w(p[i]-ex,p[i+1]-ey,p[i+2]);if(d[0]||d[1]||d[2]){p[i]+=d[0];p[i+1]+=d[1];p[i+2]+=d[2]}}if(haut){g.setAttribute('normal',g.attributes.normal.clone());normalen(g,alt,p)}}
  P.needsUpdate=true;return g}
// Mundschleimhaut im Kopf: Beim Schrei drückte sie sich als helle Spitze durch die Wange. Hier wird sie nur in dieser Mimik ein Stück nach innen gezogen
export function mundInnen(g,lm){const M=g.morphAttributes.position?.[1];if(!M||!lm?.mouth)return;const P=g.attributes.position.array,I=g.index.array,A=M.array,[ex,ey]=lm.e,my=ey+lm.mouth[1],mx=ex+lm.mouth[0],S=.001,W=96,H=84,X=new Float32Array(W*H).fill(-9),u=i=>P[i*3+2]/S+W/2,v=i=>(P[i*3+1]-my)/S+H/2;
  for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2];if(P[a*3]<mx-.06||Math.abs(P[a*3+1]-my)>.05)continue;const au=u(a),av=v(a),bu=u(b)-au,bv=v(b)-av,cu=u(c)-au,cv=v(c)-av,D=bu*cv-cu*bv;if(Math.abs(D)<1e-9)continue;
    for(let y=Math.max(0,Math.ceil(av+Math.min(0,bv,cv)));y<=Math.min(H-1,av+Math.max(0,bv,cv));y++)for(let x=Math.max(0,Math.ceil(au+Math.min(0,bu,cu)));x<=Math.min(W-1,au+Math.max(0,bu,cu));x++){const s=((x-au)*cv-cu*(y-av))/D,t=(bu*(y-av)-(x-au)*bv)/D;if(s<0||t<0||s+t>1)continue;const d=P[a*3]*(1-s-t)+P[b*3]*s+P[c*3]*t,k=y*W+x;if(d>X[k])X[k]=d}}
  let n=0;for(let i=0;i<P.length/3;i++){const z=P[i*3+2],x=Math.round(u(i)),y=Math.round(v(i));if(x<0||y<0||x>=W||y>=H||P[i*3]<mx-.06||Math.abs(z)<.012)continue;const t=X[y*W+x]-P[i*3];if(t<.005)continue;A[i*3+2]-=Math.sign(z)*.009*ss(.005,.009,t)*ss(.012,.02,Math.abs(z));n++}M.needsUpdate=true;return n}
// Auge malen: Iris mit Fasern, dunkler Rand, Äderchen
export function eyeTexture(col='#5a3a22'){const c=mk(256,256),g=c.getContext('2d'),n=parseInt(col.slice(1),16),C=[n>>16,n>>8&255,n&255],rg=(m,a=1)=>`rgba(${C.map(v=>Math.min(255,v*m)|0).join()},${a})`;let G=g.createRadialGradient(128,128,30,128,128,128);G.addColorStop(0,'#eee9e4');G.addColorStop(.55,'#e6dcd5');G.addColorStop(1,'#c99c90');g.fillStyle=G;g.fillRect(0,0,256,256);
  g.lineWidth=.8;for(let i=0;i<26;i++){const a=Math.random()*7;g.strokeStyle='rgba(180,60,50,.22)';g.beginPath();let r=126,b=a;g.moveTo(128+Math.cos(b)*r,128+Math.sin(b)*r);while(r>70){r-=9;b+=(Math.random()-.5)*.13;g.lineTo(128+Math.cos(b)*r,128+Math.sin(b)*r)}g.stroke()}
  const R=52;G=g.createRadialGradient(128,128,R*.3,128,128,R*1.06);G.addColorStop(0,rg(1.5));G.addColorStop(.45,rg(1.25));G.addColorStop(.82,rg(.8));G.addColorStop(.94,rg(.22));G.addColorStop(1,rg(.22,0));g.fillStyle=G;g.beginPath();g.arc(128,128,R*1.06,0,7);g.fill();
  for(let i=0;i<170;i++){const a=Math.random()*7,r0=R*(.42+Math.random()*.1),r1=R*(.6+Math.random()*.32);g.strokeStyle=Math.random()<.5?rg(2.1,.28):rg(.35,.3);g.lineWidth=.6+Math.random();g.beginPath();g.moveTo(128+Math.cos(a)*r0,128+Math.sin(a)*r0);g.lineTo(128+Math.cos(a+.05)*r1,128+Math.sin(a+.05)*r1);g.stroke()}
  g.fillStyle='#050404';g.beginPath();g.arc(128,128,R*.42,0,7);g.fill();G=g.createLinearGradient(0,60,0,135);G.addColorStop(0,'rgba(20,8,6,.55)');G.addColorStop(1,'rgba(20,8,6,0)');g.fillStyle=G;g.fillRect(0,0,256,135);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
// Auge für „Ultra“: doppelt so fein, hellere Iris mit Kranz um die Pupille, dunkler Ring am Rand, weicher Übergang ins Weiße
export function augeFein(col){const N=512,H=N/2,c=mk(N,N),g=c.getContext('2d'),n=parseInt(col.slice(1),16),C=[n>>16,n>>8&255,n&255],hell=C[0]+C[1]+C[2]<300?.80:.62,rg=(m,a=1)=>`rgba(${C.map(v=>Math.min(255,v*m*hell+(m>1.5?14:0))|0).join()},${a})`,R=104;let G=g.createRadialGradient(H,H,60,H,H,H);G.addColorStop(0,'#f1ece7');G.addColorStop(.6,'#e9e0da');G.addColorStop(.85,'#dcc2b8');G.addColorStop(1,'#c58f84');g.fillStyle=G;g.fillRect(0,0,N,N);
  g.lineCap='round';for(let i=0;i<44;i++){const a=Math.random()*7;let r=252,b=a;g.lineWidth=.5+Math.random()*1.1;g.strokeStyle=`rgba(178,58,48,${.08+Math.random()*.16})`;g.beginPath();g.moveTo(H+Math.cos(b)*r,H+Math.sin(b)*r);const e=125+Math.random()*70;while(r>e){r-=13;b+=(Math.random()-.5)*.12;g.lineTo(H+Math.cos(b)*r,H+Math.sin(b)*r)}g.stroke()}
  G=g.createRadialGradient(H,H,R*.36,H,H,R*1.08);G.addColorStop(0,rg(1.35));G.addColorStop(.25,rg(1.42));G.addColorStop(.5,rg(1.22));G.addColorStop(.78,rg(.92));G.addColorStop(.92,rg(.38));G.addColorStop(1,rg(.3,0));g.fillStyle=G;g.beginPath();g.arc(H,H,R*1.08,0,7);g.fill();
  for(let i=0;i<520;i++){const a=Math.random()*6.283,r0=R*(.38+Math.random()*.16),r1=R*(.58+Math.random()*.36),w=(Math.random()-.5)*.10;g.strokeStyle=Math.random()<.58?rg(2.3,.10+Math.random()*.18):rg(.4,.10+Math.random()*.18);g.lineWidth=.6+Math.random()*1.5;g.beginPath();g.moveTo(H+Math.cos(a)*r0,H+Math.sin(a)*r0);g.quadraticCurveTo(H+Math.cos(a+w)*(r0+r1)/2,H+Math.sin(a+w)*(r0+r1)/2,H+Math.cos(a+w*.4)*r1,H+Math.sin(a+w*.4)*r1);g.stroke()}
  // Kranz: hellere Zacken rund um die Pupille
  g.strokeStyle=rg(2.1,.22);g.lineWidth=2;g.beginPath();for(let i=0;i<=90;i++){const a=i/90*6.283,r=R*(.54+.045*Math.sin(i*2.3)+.03*Math.sin(i*5.1));g[i?'lineTo':'moveTo'](H+Math.cos(a)*r,H+Math.sin(a)*r)}g.stroke();
  G=g.createRadialGradient(H,H,R*.36,H,H,R*.45);G.addColorStop(0,'#040303');G.addColorStop(.75,'#050404');G.addColorStop(1,'rgba(6,4,4,0)');g.fillStyle=G;g.beginPath();g.arc(H,H,R*.45,0,7);g.fill();
  G=g.createLinearGradient(0,N*.22,0,N*.5);G.addColorStop(0,'rgba(24,10,8,.50)');G.addColorStop(1,'rgba(24,10,8,0)');g.fillStyle=G;g.fillRect(0,0,N,N*.5);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
// --- Lokaler Speicher (IndexedDB)
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('taekwondo-arena',1);r.onupgradeneeded=()=>r.result.createObjectStore('faces');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('faces',mode),r=fn(t.objectStore('faces'));t.oncomplete=()=>{ok(r.result);d.close()};t.onerror=()=>no(t.error)})};
export const saveFace=(k,v)=>tx('readwrite',s=>s.put(v,k)),loadFace=k=>tx('readonly',s=>s.get(k)),deleteFaces=()=>tx('readwrite',s=>s.clear()),deleteFace=k=>tx('readwrite',s=>s.delete(k));
