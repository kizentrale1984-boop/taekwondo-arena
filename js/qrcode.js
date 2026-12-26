// QR-Codes selbst schreiben und lesen, ohne fremde Bibliothek. Nur was „Zu zweit“ braucht: Text als Bytes, Fehlerschutz „M“, Größe 1 bis 12.
// Geprüft in tests/qrcode.py gegen segno (schreiben) und mit schrägen, unscharfen, verrauschten Bildern (lesen)
const EC=[0,[10,1,16],[16,1,28],[26,1,44],[18,2,32],[24,2,43],[16,4,27],[18,4,31],[22,2,38,2,39],[22,3,36,2,37],[26,4,43,1,44],[30,1,50,4,51],[22,6,36,2,37]]; // Schutz je Block, dann Blöcke und Daten je Block
const AUS=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58]],MAXV=12;
const bloecke=v=>{const[,a,b,c=0,d=0]=EC[v];return[...Array(a).fill(b),...Array(c).fill(d)]},platz=v=>bloecke(v).reduce((a,b)=>a+b,0);
// Rechnen im Galois-Feld 256
const EX=new Uint8Array(512),LG=new Uint8Array(256);{let x=1;for(let i=0;i<255;i++){EX[i]=x;LG[x]=i;x<<=1;if(x&256)x^=285}for(let i=255;i<512;i++)EX[i]=EX[i-255]}
const mal=(a,b)=>a&&b?EX[LG[a]+LG[b]]:0;
const schutz=(D,n)=>{let g=[1];for(let i=0;i<n;i++){const h=Array(g.length+1).fill(0);g.forEach((c,j)=>{h[j]^=c;h[j+1]^=mal(c,EX[i])});g=h}const r=[...D,...Array(n).fill(0)];for(let i=0;i<D.length;i++){const f=r[i];if(f)for(let j=0;j<g.length;j++)r[i+j]^=mal(g[j],f)}return r.slice(D.length)};
// Fehler berichtigen (Berlekamp-Massey, Chien, Forney). null, wenn zu viel kaputt ist
function heile(W,n){const S=[];let ok=true;for(let i=0;i<n;i++){let s=0;for(const w of W)s=mal(s,EX[i])^w;S.push(s);if(s)ok=false}if(ok)return W;
  let C=[1],B=[1],L=0,m=1,b=1;for(let i=0;i<n;i++){let d=S[i];for(let j=1;j<=L;j++)d^=mal(C[j]||0,S[i-j]);if(!d){m++;continue}const T=C.slice(),k=mal(d,EX[255-LG[b]]);B.forEach((x,j)=>{C[j+m]=(C[j+m]||0)^mal(k,x)});for(let j=0;j<C.length;j++)C[j]||=0;if(2*L<=i){L=i+1-L;B=T;b=d;m=1}else m++}
  if(L*2>n)return null;const wert=(P,x)=>P.reduceRight((a,c)=>mal(a,x)^c,0),O=[];for(let i=0;i<n;i++){let s=0;for(let j=0;j<=i&&j<C.length;j++)s^=mal(C[j],S[i-j]);O.push(s)}const A=[];for(let j=1;j<C.length;j+=2)A[j-1]=C[j];for(let j=0;j<A.length;j++)A[j]||=0;
  const R=W.slice();let z=0;for(let p=0;p<W.length;p++){const e=W.length-1-p,x=EX[(255-e%255)%255];if(wert(C,x))continue;z++;const q=wert(A,x);if(!q)return null;R[p]^=mal(EX[e%255],mal(wert(O,x),EX[255-LG[q]]))}
  if(z!==L)return null;for(let i=0;i<n;i++){let s=0;for(const w of R)s=mal(s,EX[i])^w;if(s)return null}return R}
// Feste Felder: Suchmuster, Taktlinien, Ausrichtung, Format, Größe. Liefert Karte (belegt) und Bild (dunkel)
const lager={};function gerippe(v){if(lager[v])return lager[v];const n=17+4*v,F=new Uint8Array(n*n),M=new Uint8Array(n*n),s=(x,y,d)=>{if(x>=0&&y>=0&&x<n&&y<n){F[y*n+x]=1;M[y*n+x]=d?1:0}};
  for(const[a,b]of[[0,0],[n-7,0],[0,n-7]])for(let y=-1;y<8;y++)for(let x=-1;x<8;x++)s(a+x,b+y,x>=0&&x<7&&y>=0&&y<7&&(x===0||x===6||y===0||y===6||(x>1&&x<5&&y>1&&y<5)));
  for(let i=8;i<n-8;i++){s(i,6,!(i&1));s(6,i,!(i&1))}
  const P=AUS[v],l=P[P.length-1];for(const a of P)for(const b of P)if(!(a===6&&b===6||a===6&&b===l||a===l&&b===6))for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)s(a+x,b+y,Math.max(Math.abs(x),Math.abs(y))!==1);
  for(let i=0;i<9;i++){if(i!==6){s(8,i,0);s(i,8,0)}if(i<8){s(n-1-i,8,0);s(8,n-1-i,0)}}s(8,n-8,1);
  if(v>6){let r=v;for(let i=0;i<12;i++)r=r<<1^(r>>11)*0x1f25;const b=v<<12|r;for(let i=0;i<18;i++){const d=b>>i&1,x=n-11+i%3,y=i/3|0;s(x,y,d);s(y,x,d)}}
  return lager[v]={n,F,M}}
function*weg(n,F){let hoch=true;for(let x=n-1;x>0;x-=2){if(x===6)x--;for(let i=0;i<n;i++){const y=hoch?n-1-i:i;for(const a of[x,x-1])if(!F[y*n+a])yield y*n+a}hoch=!hoch}}
const MASKE=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>((y>>1)+(x/3|0))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2].map(f=>(x,y)=>!f(x,y));
const format=m=>{let r=m;for(let i=0;i<10;i++)r=r<<1^(r>>9)*0x537;return(m<<10|r)^0x5412}; // „M“ hat die Kennung 00
const fplatz=n=>[...Array(15)].map((_,i)=>[i<6?[8,i]:i===6?[8,7]:i===7?[8,8]:i===8?[7,8]:[14-i,8],i<8?[n-1-i,8]:[8,n-15+i]]);
function strafe(M,n){let p=0,d=0;for(const q of[0,1])for(let a=0;a<n;a++){let l=0,c=-1,h=0;for(let b=0;b<n;b++){const v=q?M[b*n+a]:M[a*n+b];if(v===c){l++;if(l===5)p+=3;else if(l>5)p++}else{c=v;l=1}h=(h<<1|v)&2047;if(b>9&&(h===0b10111010000||h===0b00001011101))p+=40}}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){d+=M[y*n+x];if(x&&y){const v=M[y*n+x];if(v===M[y*n+x-1]&&v===M[(y-1)*n+x]&&v===M[(y-1)*n+x-1])p+=3}}return p+10*Math.floor(Math.abs(d*20-n*n*10)/(n*n))}
export function schreibe(text){const T=new TextEncoder().encode(text);let v=1;while(v<=MAXV&&platz(v)<T.length+(v>9?3:2))v++;if(v>MAXV)throw Error('Text zu lang für den QR-Code');
  const N=platz(v),bits=[];const b=(w,k)=>{for(let i=k-1;i>=0;i--)bits.push(w>>i&1)};b(4,4);b(T.length,v>9?16:8);for(const t of T)b(t,8);for(let i=0;i<4&&bits.length<N*8;i++)bits.push(0);while(bits.length%8)bits.push(0);const D=[];for(let i=0;i<bits.length;i+=8)D.push(bits.slice(i,i+8).reduce((a,c)=>a<<1|c,0));for(let i=0;D.length<N;i++)D.push(i&1?17:236);
  let o=0;const B=bloecke(v).map(k=>D.slice(o,o+=k)),E=B.map(k=>schutz(k,EC[v][0])),W=[];for(let i=0;i<B[B.length-1].length;i++)for(const k of B)if(i<k.length)W.push(k[i]);for(let i=0;i<EC[v][0];i++)for(const k of E)W.push(k[i]);
  const{n,F,M}=gerippe(v);let best=null;for(let m=0;m<8;m++){const A=M.slice();let i=0;for(const p of weg(n,F)){A[p]=(i<W.length*8?W[i>>3]>>(7-(i&7))&1:0)^MASKE[m](p%n,p/n|0);i++}const f=format(m);fplatz(n).forEach((L,j)=>{for(const[x,y]of L)A[y*n+x]=f>>j&1});const s=strafe(A,n);if(!best||s<best.s)best={s,A}}
  return{n,m:best.A}}
// Als Zeichnung, mit weißem Rand, den Kameras brauchen
export function svg(text,k='',name='QR-Code'){const{n,m}=schreibe(text),g=n+8;let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y*n+x]){const a=x;while(x<n&&m[y*n+x])x++;d+=`M${a+4} ${y+4}h${x-a}v1h${a-x}z`}return`<svg class="qr ${k}" viewBox="0 0 ${g} ${g}" shape-rendering="crispEdges" role="img" aria-label="${name}"><rect width="${g}" height="${g}" fill="#fff"/><path fill="#04102e" d="${d}"/></svg>`}
// ---- Lesen. feld(x,y) liefert, ob ein Feld dunkel ist
function deute(n,feld){const v=(n-17)/4;if(v<1||v>MAXV||v%1)return null;const P=fplatz(n);let m=-1,k=4;for(const s of[0,1]){let g=0;P.forEach((L,i)=>{if(feld(...L[s]))g|=1<<i});for(let a=0;a<8;a++){let x=g^format(a),c=0;while(x){c+=x&1;x>>=1}if(c<k){k=c;m=a}}}if(m<0)return null;
  const{F}=gerippe(v),W=[];let i=0,w=0;for(const p of weg(n,F)){const x=p%n,y=p/n|0;w=w<<1|(feld(x,y)^MASKE[m](x,y));if(++i%8===0){W.push(w);w=0}}
  const L=bloecke(v),e=EC[v][0],B=L.map(()=>[]),E=L.map(()=>[]);let o=0;for(let j=0;j<L[L.length-1];j++)L.forEach((l,q)=>{if(j<l)B[q].push(W[o++])});for(let j=0;j<e;j++)for(const q of E)q.push(W[o++]);
  const D=[];for(let q=0;q<L.length;q++){const r=heile([...B[q],...E[q]],e);if(!r)return null;D.push(...r.slice(0,L[q]))}let z=0;const hol=k=>{let r=0;while(k--){r=r<<1|(D[z>>3]>>(7-(z&7))&1);z++}return r};if(hol(4)!==4)return null;const l=hol(v>9?16:8);if(l>D.length-2)return null;const T=new Uint8Array(l);for(let j=0;j<l;j++)T[j]=hol(8);return new TextDecoder().decode(T)}
// Abbildung vom Gitter (vier Ecken) ins Bild, mit Perspektive
function abbild(Q,Z){const A=[];for(let i=0;i<4;i++){const[u,v]=Q[i],[x,y]=Z[i];A.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])}for(let i=0;i<8;i++){let p=i;for(let r=i;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];if(Math.abs(A[i][i])<1e-9)return null;for(let r=0;r<8;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let c=i;c<9;c++)A[r][c]-=f*A[i][c]}}const h=A.map((r,i)=>r[8]/r[i]);return(u,v)=>{const w=h[6]*u+h[7]*v+1;return[(h[0]*u+h[1]*v+h[2])/w,(h[3]*u+h[4]*v+h[5])/w]}}
// d: Bildpunkte RGBA, W × H. Gibt den Text zurück oder null
export function lies(d,W,H){const g=new Uint8Array(W*H),I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let s=0;for(let x=0;x<W;x++){const i=y*W+x,v=g[i]=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;s+=v;I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+s}}
  for(const teil of[10,5,22]){const r=Math.max(6,Math.min(W,H)/teil|0),B=new Uint8Array(W*H);for(let y=0;y<H;y++){const a=Math.max(0,y-r),b=Math.min(H,y+r+1);for(let x=0;x<W;x++){const c=Math.max(0,x-r),e=Math.min(W,x+r+1),m=(I[b*(W+1)+e]-I[a*(W+1)+e]-I[b*(W+1)+c]+I[a*(W+1)+c])/((b-a)*(e-c));B[y*W+x]=g[y*W+x]<m-4?1:0}}const t=suche(B,W,H);if(t!==null)return t}return null}
function suche(B,W,H){const an=(x,y)=>x>=0&&y>=0&&x<W&&y<H?B[y*W+x]:0,F=[];
  const passt=(c)=>{const s=(c[0]+c[1]+c[2]+c[3]+c[4])/7;return s>=1&&Math.abs(c[0]-s)<s*.75&&Math.abs(c[1]-s)<s*.75&&Math.abs(c[3]-s)<s*.75&&Math.abs(c[4]-s)<s*.75&&Math.abs(c[2]-3*s)<s*1.6?s:0};
  // Von einem dunklen Punkt aus in beide Richtungen zählen: 1:1:3:1:1
  const quer=(x,y,dx,dy,mx)=>{const c=[0,0,0,0,0];let i=0;while(an(x-i*dx,y-i*dy)&&c[2]<mx){c[2]++;i++}const a=i;while(!an(x-i*dx,y-i*dy)&&c[1]<mx&&i<W){c[1]++;i++}while(an(x-i*dx,y-i*dy)&&c[0]<mx){c[0]++;i++}let j=1;while(an(x+j*dx,y+j*dy)&&c[2]<mx*2){c[2]++;j++}const b=j;while(!an(x+j*dx,y+j*dy)&&c[3]<mx&&j<W){c[3]++;j++}while(an(x+j*dx,y+j*dy)&&c[4]<mx){c[4]++;j++}const s=passt(c);return s?[(b-a)/2,s]:null};
  for(let y=1;y<H;y+=2){let c=[0,0,0,0,0],k=0;const pr=x=>{const s=passt(c);if(!s)return;let mx=x-c[4]-c[3]-c[2]/2,my=y;const v=quer(mx|0,my,0,1,s*5);if(!v)return;my+=v[0];const h=quer(mx|0,my|0,1,0,s*5);if(!h)return;mx=(mx|0)+h[0]+.5;my+=.5;const m=(h[1]+v[1])/2;for(const f of F)if(Math.hypot(f.x-mx,f.y-my)<f.m*2.5&&m/f.m<1.7&&f.m/m<1.7){f.x=(f.x*f.n+mx)/(f.n+1);f.y=(f.y*f.n+my)/(f.n+1);f.m=(f.m*f.n+m)/(f.n+1);f.n++;return}F.push({x:mx,y:my,m,n:1})};
    let f=0;for(let x=0;x<=W;x++){const v=x<W?B[y*W+x]:!f;if(v===f)c[4]++;else{if(f)pr(x);c=[c[1],c[2],c[3],c[4],1];f=v}}}
  const L=F.filter(f=>f.n>1).sort((a,b)=>b.n-a.n).slice(0,9),T=[];
  for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++)for(let c=b+1;c<L.length;c++){const P=[L[a],L[b],L[c]],s=P.map(p=>p.m),r=Math.max(...s)/Math.min(...s);if(r>1.9)continue;const D=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);for(const[o,p,q]of[[0,1,2],[1,0,2],[2,0,1]]){const A=D(P[o],P[p]),C=D(P[o],P[q]),E=D(P[p],P[q]);if(E<A||E<C)continue;const w=Math.abs((A*A+C*C-E*E)/(2*A*C)),u=Math.max(A,C)/Math.min(A,C);if(w>.5||u>1.8)continue;const kr=(P[p].x-P[o].x)*(P[q].y-P[o].y)-(P[p].y-P[o].y)*(P[q].x-P[o].x);T.push({w:w*2+u+r,E:kr>0?[P[o],P[p],P[q]]:[P[o],P[q],P[p]]})}}
  for(const{E:[a,b,c]}of T.sort((x,y)=>x.w-y.w).slice(0,8)){
    // Feldgröße entlang der Kanten messen, daraus die Zahl der Felder
    const kante=(p,q)=>{const l=Math.hypot(q.x-p.x,q.y-p.y),ux=(q.x-p.x)/l,uy=(q.y-p.y)/l,z=s=>{let w=0,v=1,i=0;const lim=l/2;while(i<lim){i+=.5;const k=an(p.x+ux*i*s|0,p.y+uy*i*s|0);if(k!==v){v=k;if(++w===3)return i}}return 0};const r=z(1),t=z(-1);return r&&t?(r+t)/7:p.m};
    const m=(kante(a,b)+kante(b,a)+kante(a,c)+kante(c,a))/4,l=(Math.hypot(b.x-a.x,b.y-a.y)+Math.hypot(c.x-a.x,c.y-a.y))/2,v0=Math.round((l/m+7-17)/4);
    for(const v of[v0,v0+1,v0-1,v0+2,v0-2]){if(v<1||v>MAXV)continue;const n=17+4*v,Q=[[3.5,3.5],[n-3.5,3.5],[3.5,n-3.5]],Z=[[a.x,a.y],[b.x,b.y],[c.x,c.y]],ecken=[];
      const grob=[b.x+c.x-a.x,b.y+c.y-a.y];
      if(v>1){const q=1-3/(n-7),ex=a.x+(grob[0]-a.x)*q,ey=a.y+(grob[1]-a.y)*q,R=Math.ceil(m*(4+n*.2));
        // Ausrichtungsmuster suchen: dunkler Punkt, heller Ring, dunkler Ring
        const f=an;for(const h of[m,m*.8,m*1.25]){const K=[];for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const X=ex+x,Y=ey+y;if(!f(X|0,Y|0))continue;let s=0;for(const[u,w]of[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){s+=f(X+u*h|0,Y+w*h|0)?-1:1;s+=f(X+u*h*(u&&w?2.6:2)|0,Y+w*h*(u&&w?2.6:2)|0)?1:-1}if(s>=11)K.push([X,Y,s,Math.hypot(x,y)])}
        K.sort((x,y)=>y[2]-x[2]||x[3]-y[3]);const U=[];for(const k of K){let u=U.find(u=>Math.hypot(u.x/u.n-k[0],u.y/u.n-k[1])<m*1.2);if(u){u.x+=k[0];u.y+=k[1];u.n++}else if(U.length<4)U.push({x:k[0],y:k[1],n:1})}for(const u of U)ecken.push([[n-6.5,n-6.5],[u.x/u.n+.5,u.y/u.n+.5]])}}
      ecken.push([[n-3.5,n-3.5],grob]);
      for(const[q,z]of ecken){const A=abbild([...Q,q],[...Z,z]);if(!A)continue;const t=deute(n,(x,y)=>{const[X,Y]=A(x+.5,y+.5);let s=0;for(const[u,w]of[[0,0],[.2,0],[-.2,0],[0,.2],[0,-.2]])s+=an(X+u*m|0,Y+w*m|0);return s>2?1:0});if(t!==null)return t}}}
  return null}
