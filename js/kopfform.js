// Scan auf den 3D-Kopf übertragen: Kiefer, Wangen, Nase und Kinn verschieben (Form) und die Haut der Seiten aus den Seitenbildern holen.
import {form,modell,abbild,LM,N,NP} from './gesichtsform.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const I=Object.fromEntries(LM.map((k,i)=>[k,i])),AUGE=new Set([33,263,133,362,159,386,145,374]),STIRN=new Set([10,151,109,338,67,297,103,332,54,284,21,251]),SCHLAEFE=new Set([162,389,127,356,234,454,93,323]);
// Weiche 3D-Verschiebung, die an den Stützpunkten (fast) genau stimmt
function feld(X,D,glatt=.006){const n=X.length+1,m=n-1,A=[...Array(n)].map((_,i)=>[...Array(n)].map((_,j)=>i===m&&j===m?0:i===m||j===m?1:-Math.hypot(X[i][0]-X[j][0],X[i][1]-X[j][1],X[i][2]-X[j][2])+(i===j?glatt:0))),B=[...D.map(d=>d.slice()),[0,0,0]];
  for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];[B[c],B[p]]=[B[p],B[c]];const d=A[c][c]||1e-12;for(let r=c+1;r<n;r++){const k=A[r][c]/d;if(!k)continue;for(let q=c;q<n;q++)A[r][q]-=k*A[c][q];for(let q=0;q<3;q++)B[r][q]-=k*B[c][q]}}
  for(let c=n-1;c>=0;c--)for(let q=0;q<3;q++){let v=B[c][q];for(let r=c+1;r<n;r++)v-=A[c][r]*B[r][q];B[c][q]=v/(A[c][c]||1e-12)}
  const o=[0,0,0];return(x,y,z)=>{o[0]=B[m][0];o[1]=B[m][1];o[2]=B[m][2];for(let i=0;i<m;i++){const p=X[i],r=-Math.sqrt((x-p[0])**2+(y-p[1])**2+(z-p[2])**2);o[0]+=B[i][0]*r;o[1]+=B[i][1]*r;o[2]+=B[i][2]*r}return o}}
// scan: {v:[{q:Punkte im Bild, f:Brennweite, c:Bild (nur Seiten)}], echt: mit der Kamera aufgenommen}; grund(p): bisherige Anpassung an ein Foto
export function kopfForm(scan,sex,grund){const v=scan.v.filter(a=>a?.q?.length===N);if(!v.length)return null;const r=form(v,sex),p0=r.pose[0];
  // Schaut das Hauptbild nicht nach vorn oder passt nichts zusammen, bleibt die alte Anpassung
  if(Math.abs(p0.g)>.32||Math.abs(p0.n)>.5||p0.fehler>.0065)return null;
  const M=modell(sex),G=M.map(grund),mehr=v.length>1,k=scan.echt?1:.8,D=[],X=[];
  for(let i=0;i<N;i++){const l=LM[i],P=r.P[i];let d=[mehr?(P[0]-G[i][0])*.9:0,(P[1]-G[i][1])*k,(P[2]-G[i][2])*k];const s=Math.sign(G[i][2]);
    if(AUGE.has(l))d=[0,0,0];else if(STIRN.has(l))d=[cl(d[0],-.003,.003),0,s*cl(s*d[2],-.004,.001)];else if(SCHLAEFE.has(l))d=[0,0,s*cl(s*d[2],-.007,.002)];
    else{const z=s*d[2];d=[cl(d[0],-.009,.009),cl(d[1],-.010,.010),s*cl(z,-.012,.008)]}
    X.push(G[i]);D.push(d)}
  // Der Mund des Kopfs ist geschlossen: innere Lippenränder gemeinsam bewegen
  {const a=D[I[13]],b=D[I[14]];for(let j=0;j<3;j++)a[j]=b[j]=(a[j]+b[j])/2}
  // Augäpfel, Ohren und Hals bleiben an ihrem Platz
  for(const s of[-1,1]){const e=grund([0,0,s*.031]);for(const x of[.012,0,-.014])X.push([x,e[1],e[2]]),D.push([0,0,0]);X.push([-.085,-.01,s*.078],[-.07,-.115,s*.05]);D.push([0,0,0],[0,0,0])}
  const F=feld(X,D),o=[0,0,0],maske=(x,y)=>ss(-.080,-.052,x)*ss(-.152,-.130,y)*ss(.10,.06,y),weg=(x,y,z)=>{const m=maske(x,y);if(m<=0){o[0]=o[1]=o[2]=0;return o}const d=F(x,y,z);o[0]=d[0]*m;o[1]=d[1]*m;o[2]=d[2]*m;return o};
  const ziel=X.slice(0,N).map(p=>{const d=weg(...p);return p.map((c,j)=>c+d[j])});return{weg,ziel,punkte:r.P,pose:r.pose,v,groesst:Math.max(...D.map(d=>Math.hypot(...d)))}}
// Stützpunkte für das Frontbild: Kopfstelle (z,y) zu Bildpunkt, ohne Augen, Nasenspitze, Mundwinkel und Kinn (die setzt der Nutzer)
export const anker=f=>LM.flatMap((l,i)=>AUGE.has(l)||STIRN.has(l)||[1,4,5,61,291,152,175,234,454,127,356,162,389].includes(l)?[]:[{z:f.ziel[i][2],y:f.ziel[i][1],q:f.v[0].q[i]}]);
// Haut der Seiten: Texturfarbe aus dem Bild, in dem diese Kopfseite zu sehen ist. ort(i,j) = Lage im Kopfraum, blick = Winkel der Oberfläche
export function seitenhaut(form,SZ,ort,front,maske,tone){const A=[];form.v.forEach((a,i)=>{const P=form.pose[i];if(!a.c||Math.abs(P.g)<.3||P.fehler>.008)return;
    const W=a.c.width,H=a.c.height,d=a.c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data;
    // Rest zwischen Rechnung und Bild an den sichtbaren Punkten weich ausgleichen
    const X=[],R=[];form.punkte.forEach((p,j)=>{const z=form.ziel[j];if(Math.sign(P.g)*z[2]<-.012)return;const q=abbild(P,z,a.f);X.push([q[0]/P.s,q[1]/P.s,0]);R.push([cl((a.q[j][0]-q[0])/P.s,-.012,.012),cl((a.q[j][1]-q[1])/P.s,-.012,.012),0])});
    A.push({P,W,H,d,f:a.f,s:Math.sign(P.g),rest:feld(X,R)})});if(!A.length)return null;
  const S=8,n=SZ/S|0,col=new Float32Array(SZ*SZ*3),w=new Float32Array(SZ*SZ),L=c=>c[0]*.3+c[1]*.59+c[2]*.11,o=[0,0,0];
  for(const a of A){const gx=new Float32Array((n+2)*(n+2)),gy=gx.slice(),ga=gx.slice();for(let j=0;j<n+2;j++)for(let i=0;i<n+2;i++){const t=ort(i*S,j*S);if(!t)continue;const b=ss(.50,.80,Math.cos(t.th-a.P.g))*ss(.10,.32,t.th*a.s)*ss(1.50,1.28,Math.abs(t.th))*ss(.074,.05,t.p[1])*ss(-.128,-.112,t.p[1]);if(b<=0)continue;const q=abbild(a.P,t.p,a.f),r=a.rest(q[0]/a.P.s,q[1]/a.P.s,0),k=j*(n+2)+i;gx[k]=q[0]+r[0]*a.P.s;gy[k]=q[1]+r[1]*a.P.s;ga[k]=b}
    const sum=[0,0,0],su2=[0,0,0];let anz=0;const mein=[];
    for(let j=0;j<SZ;j++)for(let i=0;i<SZ;i++){const X=i/S|0,Y=j/S|0,u=i/S-X,v=j/S-Y,k=Y*(n+2)+X,k2=k+n+2;if(!(ga[k]&&ga[k+1]&&ga[k2]&&ga[k2+1]))continue;const mi=g=>(g[k]*(1-u)+g[k+1]*u)*(1-v)+(g[k2]*(1-u)+g[k2+1]*u)*v,x=mi(gx),y=mi(gy);if(x<1||y<1||x>a.W-2||y>a.H-2)continue;
      const x0=x|0,y0=y|0,e=x-x0,c=y-y0,q=(y0*a.W+x0)*4,q2=q+a.W*4,p=j*SZ+i;for(let h=0;h<3;h++)o[h]=(a.d[q+h]*(1-e)+a.d[q+4+h]*e)*(1-c)+(a.d[q2+h]*(1-e)+a.d[q2+4+h]*e)*c;if(a.d[q+3]<200)continue;col[p*3]=o[0];col[p*3+1]=o[1];col[p*3+2]=o[2];w[p]=mi(ga);mein.push(p);
      if(maske[p]>.7&&w[p]>.5){for(let h=0;h<3;h++){sum[h]+=front[p*3+h];su2[h]+=o[h]}anz++}}
    // Farbe an das Frontbild angleichen, danach grobe Lichtunterschiede der Seite mildern
    const g=[0,1,2].map(h=>anz>200?cl(sum[h]/Math.max(1,su2[h]),.5,2.2):1),m=new Float32Array(n*n*4);
    for(const p of mein){let l=0;for(let h=0;h<3;h++)col[p*3+h]=Math.min(255,col[p*3+h]*g[h]);const c=[col[p*3],col[p*3+1],col[p*3+2]];l=L(c);const T=L(tone),ch=(c[0]-c[2])/Math.max(8,l)-(tone[0]-tone[2])/T,gut=ss(.28,.46,l/T)*ss(2.0,1.6,l/T)*ss(.42,.24,Math.abs(ch));const X=Math.min(n-1,(p%SZ)/S|0),Y=Math.min(n-1,(p/SZ|0)/S|0),q=(Y*n+X)*4;m[q]+=gut;m[q+1]+=l*gut;m[q+2]+=1}
    const weich=(f,r,k)=>{for(let z=0;z<k;z++)for(const[dx,dy]of[[1,0],[0,1]]){const c=f.slice();for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0,t=0;for(let i=-r;i<=r;i++){const X=x+dx*i,Y=y+dy*i;if(X<0||Y<0||X>=n||Y>=n)continue;v+=c[Y*n+X];t++}f[y*n+x]=v/t}}return f};
    const G=new Float32Array(n*n),V=G.slice(),l1=G.slice(),l0=G.slice();for(let q=0;q<n*n;q++){V[q]=m[q*4+2]?m[q*4]/m[q*4+2]:0;l0[q]=m[q*4];l1[q]=m[q*4+1]}for(let q=0;q<n*n;q++)G[q]=V[q];
    // eine schlechte Stelle (Haare, Ohr, Hintergrund) zieht ihre Nachbarn mit
    for(let z=0;z<2;z++){const c=G.slice();for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++)if(m[(y*n+x)*4+2])for(const e of[-1,1,-n,n])if(m[(y*n+x+e)*4+2])G[y*n+x]=Math.min(G[y*n+x],c[y*n+x+e])}weich(G,1,1);weich(l0,3,2);weich(l1,3,2);const T=L(tone);
    for(const p of mein){const x=Math.min(n-1.01,Math.max(0,(p%SZ)/S-.5)),y=Math.min(n-1.01,Math.max(0,(p/SZ|0)/S-.5)),X=x|0,Y=y|0,u=x-X,v=y-Y,q=Y*n+X,mi=f=>(f[q]*(1-u)+f[q+1]*u)*(1-v)+(f[q+n]*(1-u)+f[q+n+1]*u)*v,a0=mi(l0),k=a0>.5?Math.pow(cl(T/Math.max(8,mi(l1)/a0),.6,1.6),.7):1;w[p]*=mi(G);for(let h=0;h<3;h++)col[p*3+h]=Math.min(255,col[p*3+h]*k)}}
  return{col,w}}
// Glatte Normalen vor und nach dem Verformen vergleichen und den Unterschied übernehmen
export function normalen(g,alt,neu){const nn=g.attributes.normal;if(!nn)return;const n=alt.length/3,I=g.index.array,W=new Int32Array(n),M=new Map();for(let i=0;i<n;i++){const k=Math.round(alt[i*3]*2e4)+','+Math.round(alt[i*3+1]*2e4)+','+Math.round(alt[i*3+2]*2e4);const q=M.get(k);if(q===undefined){M.set(k,i);W[i]=i}else W[i]=q}
  const glatt=P=>{const N=new Float32Array(n*3);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const i of[I[t],I[t+1],I[t+2]]){const k=W[i]*3;N[k]+=x;N[k+1]+=y;N[k+2]+=z}}return N},A=glatt(alt),B=glatt(neu),a=nn.array,z=nn.itemSize,sk=nn.normalized||a instanceof Int16Array?32767:1;
  for(let i=0;i<n;i++){if(alt[i*3]===neu[i*3]&&alt[i*3+1]===neu[i*3+1]&&alt[i*3+2]===neu[i*3+2])continue;const k=W[i]*3,la=Math.hypot(A[k],A[k+1],A[k+2])||1,lb=Math.hypot(B[k],B[k+1],B[k+2])||1,v=[0,1,2].map(e=>a[i*z+e]/sk+B[k+e]/lb-A[k+e]/la),l=Math.hypot(...v)||1;for(let e=0;e<3;e++)a[i*z+e]=v[e]/l*sk}nn.needsUpdate=true}
