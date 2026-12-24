// Foto für den 3D-Kopf vorbereiten: Brille finden und herausrechnen, Zähne schließen, Licht und Glanz ausgleichen.
// Alles rechnet auf einem kleinen Bild in Kopfmaßen (z zur Seite, y nach oben, Meter, Augenhöhe = 0) und nur auf dem Gerät.
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},cl=(x,a,b)=>x<a?a:x>b?b:x;
export const med=a=>a.length?a.sort((x,y)=>x-y)[a.length>>1]:0;
const S=.0004,W=392,H=568,Z0=-W/2*S,Y1=.092; // Zeile 0 liegt oben (Stirn)
export class Bild{
  constructor(samp){const d=this.d=new Float32Array(W*H*3);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=samp(Z0+i*S,Y1-j*S),q=(j*W+i)*3;d[q]=o[0];d[q+1]=o[1];d[q+2]=o[2]}this.o=[0,0,0];this.licht()}
  licht(){const d=this.d,L=this.L??=new Float32Array(W*H);for(let p=0,q=0;p<W*H;p++,q+=3)L[p]=d[q]*.3+d[q+1]*.59+d[q+2]*.11}
  ix(z,y){return cl(Math.round((Y1-y)/S),0,H-1)*W+cl(Math.round((z-Z0)/S),0,W-1)}
  l(z,y){return this.L[this.ix(z,y)]}
  c(z,y){const p=this.ix(z,y);return(this.d[p*3]-this.d[p*3+2])/Math.max(6,this.L[p])}
  // weich abgetastete Farbe
  at(z,y){const x=cl((z-Z0)/S,0,W-1.01),v=cl((Y1-y)/S,0,H-1.01),X=x|0,Y=v|0,a=x-X,c=v-Y,i=(Y*W+X)*3,j=i+W*3,d=this.d,o=this.o;for(let k=0;k<3;k++)o[k]=(d[i+k]*(1-a)+d[i+3+k]*a)*(1-c)+(d[j+k]*(1-a)+d[j+3+k]*a)*c;return o}
  // Haut als Maßstab: Wangen links und rechts
  haut(){const l=[],c=[];for(const s of[-1,1])for(let z=.018;z<.046;z+=.0014)for(let y=-.056;y<-.034;y+=.0016){l.push(this.l(s*z,y));c.push(this.c(s*z,y))}return{L:med(l),C:med(c)}}
}
// Löcher aus der Umgebung füllen (w = 0 im Loch): erst verkleinern, dann von grob nach fein auffüllen
export function fuelle(d,w,Wd=W,Hd=H){const N=[{d:new Float32Array(d.length),w:new Float32Array(w),W:Wd,H:Hd}];for(let p=0;p<w.length;p++)for(let k=0;k<3;k++)N[0].d[p*3+k]=d[p*3+k]*w[p];
  while(N.at(-1).W>4&&N.at(-1).H>4){const a=N.at(-1),w2=a.W+1>>1,h2=a.H+1>>1,b={d:new Float32Array(w2*h2*3),w:new Float32Array(w2*h2),W:w2,H:h2};for(let j=0;j<a.H;j++)for(let i=0;i<a.W;i++){const p=j*a.W+i,q=(j>>1)*w2+(i>>1);b.w[q]+=a.w[p];for(let k=0;k<3;k++)b.d[q*3+k]+=a.d[p*3+k]}for(let q=0;q<b.w.length;q++)if(b.w[q]>1){const f=1/b.w[q];b.w[q]=1;for(let k=0;k<3;k++)b.d[q*3+k]*=f}N.push(b)}
  {const t=N.at(-1);for(let q=0;q<t.w.length;q++)for(let k=0;k<3;k++)t.d[q*3+k]/=Math.max(1e-4,t.w[q])}
  for(let n=N.length-2;n>=0;n--){const a=N[n],b=N[n+1];for(let j=0;j<a.H;j++)for(let i=0;i<a.W;i++){const p=j*a.W+i;if(a.w[p]>=1)continue;const x=cl((i-.5)/2,0,b.W-1),y=cl((j-.5)/2,0,b.H-1),X=Math.min(b.W-2,x|0),Y=Math.min(b.H-2,y|0),u=x-X,v=y-Y,q=(Y*b.W+X)*3,r=q+b.W*3;for(let k=0;k<3;k++)a.d[p*3+k]+=(1-a.w[p])*((b.d[q+k]*(1-u)+b.d[q+3+k]*u)*(1-v)+(b.d[r+k]*(1-u)+b.d[r+3+k]*u)*v)}}
  return N[0].d}
// Umriss eines Brillenglases: n = Ecken unten, m = Ecken oben (2 rund, 5 eckig), q = oben breiter als unten
export function glas(g,t){const c=Math.cos(t),s=Math.sin(t),n=s>0?g.m??g.n:g.n,r=(Math.abs(c/g.a)**n+Math.abs(s/g.b)**n)**(-1/n),y=r*s;return[r*c*(1+g.q*y/g.b),y]}
const NT=40,umriss=g=>{const P=[];for(let i=0;i<NT;i++){const t=i/NT*6.28319,p=glas(g,t),a=glas(g,t-.04),b=glas(g,t+.04),dz=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dz,dy)||1;P.push([p[0],p[1],dy/l,-dz/l,t])}return P};
// Brille suchen. Ergebnis: Form in Metern, Farbe, Dicke, dunkle Gläser; null, wenn nichts Sicheres da ist. zwang: beste Form auch ohne sicheren Fund
export function findeBrille(B,ez,zwang){const h=B.haut();if(h.L<9)return null;const L=(z,y)=>B.l(z,y)/h.L;
  // dunkle Gläser?
  let dk=[];for(const s of[-1,1])for(let z=-.012;z<=.0121;z+=.002)for(let y=-.009;y<=.005;y+=.002)dk.push(L(s*(ez+z),y));dk.sort((a,b)=>a-b);const dunkel=dk[dk.length*.85|0]<.42;
  // Zuerst der Steg: ein dunkler Balken quer über die Nasenwurzel. Ohne ihn ist es keine Brille (Augenringe, Falten und Brauen haben keinen)
  const steg={r:0,y:.0045};for(let y=-.008;y<=.0141;y+=.0006){let r=0,n=0;for(let z=-.0052;z<=.0053;z+=.0013){n++;const m=Math.min(L(z,y),L(z,y+.0006),L(z,y-.0006)),o=Math.min(Math.max(L(z,y+.0045),L(z,y+.0062)),Math.max(L(z,y-.0045),L(z,y-.0062)));r+=Math.min(.25,Math.max(0,Math.min(o,1.1)-m))}r/=n;if(r>steg.r){steg.r=r;steg.y=y}}
  const klar=steg.r>.10;if(!klar&&!zwang)return null;
  // Antwort an einem Punkt des Umrisses: dunkler als innen und außen (Gestell) oder außen hell und innen dunkel (Sonnenbrille)
  const rand=(z,y,nz,ny,s)=>{const v=d=>L(s*(z+nz*d),y+ny*d),o=Math.min(v(.0044),v(.0058));if(dunkel)return cl(o-v(-.002),0,.5);const m=Math.min(v(0),v(.0008),v(-.0008)),i=Math.min(v(-.0044),v(-.0058)),r=Math.min(i,o,1.1)-m;
    return cl(ny>.7?Math.max(r,.6*(Math.min(i,1.1)-m),klar?.75*(Math.min(o,1.1)-m):0):r,0,.45)}; // oben liegt oft die Braue direkt am Rand
  // Grobe Suche auf einem 1-mm-Bild, das dünne Linien verbreitert
  const cw=141,ch=64,LC=new Float32Array(cw*ch),LM=new Float32Array(cw*ch);for(let j=0;j<ch;j++)for(let i=0;i<cw;i++)LC[j*cw+i]=L((i-70)*.001,.032-j*.001);for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){let m=9;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)m=Math.min(m,LC[cl(j+v,0,ch-1)*cw+cl(i+u,0,cw-1)]);LM[j*cw+i]=m}
  const g1=(A,z,y)=>A[cl((.0325-y)*1000|0,0,ch-1)*cw+cl(z*1000+70.5|0,0,cw-1)],grob=(z,y,nz,ny,s)=>{const o=g1(LC,s*(z+nz*.005),y+ny*.005);if(dunkel)return cl(o-g1(LC,s*(z-nz*.002),y-ny*.002),0,.5);const i=g1(LC,s*(z-nz*.005),y-ny*.005),m=g1(LM,s*z,y),r=Math.min(i,o,1.1)-m;return cl(ny>.7?Math.max(r,.6*(Math.min(i,1.1)-m),klar?.75*(Math.min(o,1.1)-m):0):r,0,.45)};
  const st=dunkel?.18:.06,wert=(g,U,z0,y0,sa,S0=[-1,1],R=rand,k=1)=>{let q=0,n=0;for(const s of S0)for(let i=0;i<NT;i+=k){const p=U[i];q+=Math.min(sa,R(z0+p[0],y0+p[1],p[2],p[3],s));n++}return q/n/sa};
  const deck=(g,z,y)=>{let n=0,q=0,m=1;for(const s of[-1,1]){let a=0,b=0;for(const p of umriss(g)){const r=rand(z+p[0],y+p[1],p[2],p[3],s),t=p[3]>.75;q+=Math.min(.25,r)*(t?.5:1);n+=(r>st)*(t?.5:1);if(p[3]<-.75){a+=r>st;b++}}m=Math.min(m,a/Math.max(1,b))}return(n+q*2)/NT/2+.35*m};
  const fein=(b,S0,R,form,sa)=>{b.v=wert(b.g,umriss(b.g),b.z,b.y,sa,S0);for(let r=0;r<R;r++){const e0=r<R*.4?.0012:.0005;let neu=false;for(const[k,e]of[['a',e0],['b',e0],['z',e0],['y',e0],['n',.6],['m',.6],['q',.03]])for(const w of[-1,1]){if(!form&&(k==='n'||k==='m'||k==='q'))continue;const g={...b.g},o={g,z:b.z,y:b.y};if(k==='z'||k==='y')o[k]+=w*e;else g[k]=k==='n'||k==='m'?cl(g[k]+w*e,2,7):k==='q'?cl(g.q+w*e,-.03,.15):cl(g[k]+w*e,k==='a'?.017:.0115,k==='a'?.033:.027);if(o.y<-.0125||o.y>.0085||o.z-g.a<.003||klar&&o.y+g.b<steg.y-.0005)continue;const v=wert(g,umriss(g),o.z,o.y,sa,S0);if(v>b.v+1e-5){b={v,...o};neu=true}}if(!neu&&r>=R*.4)break}return b};
  let b=null;
  // Sonnenbrille: die dunkle Fläche selbst vermessen (dünne Teile wie Bügel, Steg und Brauen vorher wegnehmen)
  if(dunkel){const m=[],gr=Math.min(.5,dk[dk.length*.85|0]+.07);for(const s of[-1,1]){const D=new Uint8Array(cw*ch),E=new Uint8Array(cw*ch),R=2;for(let p=0;p<cw*ch;p++)D[p]=LC[p]<gr;for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){let k=1;for(let v=-R;v<=R&&k;v++)for(let u=-R;u<=R;u++)if(!D[cl(j+v,0,ch-1)*cw+cl(i+u,0,cw-1)]){k=0;break}E[j*cw+i]=k}
      let st0=Math.round(.032*1000)*cw+Math.round(s*ez*1000)+70;for(let v=-7;v<=7;v++)for(let u=-9;u<=9;u++)if(!E[st0]&&E[st0+v*cw+u])st0+=v*cw+u;const Q=[st0];if(!E[st0])return null;E[st0]=2;let x0=999,x1=0,y0=999,y1=0,f=0,fo=0;while(Q.length){const p=Q.pop(),i=p%cw,j=p/cw|0;f++;x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j);y1=Math.max(y1,j);if(i<1||j<1||i>cw-2||j>ch-2)continue;for(const q of[p-1,p+1,p-cw,p+cw])if(E[q]===1){E[q]=2;Q.push(q)}}
      { // nur Zeilen und Spalten zählen, die breit genug zum Glas gehören
        const zl=new Float32Array(ch),sp=new Float32Array(cw);for(let p=0;p<cw*ch;p++)if(E[p]===2){zl[p/cw|0]++;sp[p%cw]++}const gz=Math.max(...zl)*.33,gs=Math.max(...sp)*.33;y0=zl.findIndex(v=>v>gz)-R;y1=zl.findLastIndex(v=>v>gz)+R;x0=sp.findIndex(v=>v>gs*1.6)-R;x1=sp.findLastIndex(v=>v>gs*1.6)+R;f=0;for(let p=0;p<cw*ch;p++){const i=p%cw,j=p/cw|0;if(E[p]===2){if(i<x0+R||i>x1-R||j<y0+R||j>y1-R)E[p]=1;else f++}}}
      const mj=(y0+y1)/2;for(let p=0;p<cw*ch;p++)if(E[p]===2&&(p/cw|0)<mj)fo++;const a=(x1-x0+1)/2,c=(y1-y0+1)/2,nn=v=>cl(2*(.215/Math.max(.02,1-v))**.588,2,7);m.push({a:a*.001,b:c*.001,z:s*((x0+x1)/2-70)*.001,y:.032-mj*.001,n:nn(2*(f-fo)/((2*a-4)*(2*c-4))),m:nn(2*fo/((2*a-4)*(2*c-4)))})}
    let[u,v]=m;const w=k=>(m[0][k]+m[1][k])/2;if(Math.abs(u.a-v.a)>.004||Math.abs(u.b-v.b)>.004){const k=u.a*u.b<v.a*v.b?0:1;m[1-k]={...m[k]}} // eine Seite läuft in den Schatten: die kleinere gilt für beide
    b={g:{a:cl(w('a'),.017,.034),b:cl(w('b'),.012,.028),n:w('n'),m:w('m'),q:0},z:w('z'),y:w('y'),sa:.3};b.v=1}
  else for(const sa of[.12,.26]){const best=[];for(const n of[2,3,5])for(let a=.0185;a<=.0305;a+=.002)for(let c=.0125;c<=.0245;c+=.002){const g={a,b:c,n,m:n,q:.04},U=umriss(g);for(let z=ez-.002;z<=ez+.0061;z+=.002){if(z-a<.0035)continue;for(let y=-.0095;y<=.0066;y+=.002){if(klar&&y+c<steg.y-.0005)continue;const v=wert(g,U,z,y,sa,[-1,1],grob,2)-.08*Math.abs(c/a-.72);if(best.length<9||v>best.at(-1).v){best.push({v,g,z,y});best.sort((x,y)=>y.v-x.v);if(best.length>9)best.pop()}}}}
    for(const k of best){const f=fein(k,[-1,1],7,true,sa),d=deck(f.g,f.z,f.y);if(!b||d>b.d)b={...f,d,sa}}}
  if(!b)return null;if(!dunkel){const sa=b.sa;let q=null;for(const[n,m,h2]of[[b.g.n,b.g.m,0],[2.2,2.2,0],[3.2,3.2,0],[2.6,5.5,0],[5.5,5.5,0],[3.5,6,.0014],[4.5,7,.0026]]){const f=fein({...b,y:b.y+h2,g:{...b.g,n,m,b:b.g.b+h2}},[-1,1],12,true,sa),d=deck(f.g,f.z,f.y)+wert(f.g,umriss(f.g),f.z,f.y,.3);if(!q||d>q.d)q={...f,d,sa}}b=q}
  // jede Seite einzeln nachstellen, falls der Kopf im Foto leicht gedreht ist
  const seite={};for(const s of[-1,1]){if(dunkel){seite[s]={...b.g,z:b.z,y:b.y};continue}const f=fein({...b},[s],16,false,b.sa);seite[s]=f.v>b.v*.8&&Math.abs(f.z-b.z)<.006&&Math.abs(f.y-b.y)<.006?{...f.g,z:f.z,y:f.y}:{...b.g,z:b.z,y:b.y}}
  const Q=[0,0,0,0],N=[0,0,0,0],col=[[],[],[]],dick=[];let min=1;
  for(const s of[-1,1]){const e=[0,0,0,0],m=[0,0,0,0],B2=seite[s],U=umriss(B2);for(const p of U){const k=Math.abs(p[3])>.75?(p[1]>0?0:1):p[0]>0?2:3,r=rand(B2.z+p[0],B2.y+p[1],p[2],p[3],s);m[k]++;if(r>st){e[k]++;
        let bd=null;for(let t=-.0015;t<=.0015;t+=.0005){const l=L(s*(B2.z+p[0]+p[2]*t),B2.y+p[1]+p[3]*t);if(!bd||l<bd[0])bd=[l,t]}if(k===0)continue;const lim=bd[0]+r*.55;let w=1;for(const d of[-1,1])for(let t=.0005;t<.006&&L(s*(B2.z+p[0]+p[2]*(bd[1]+d*t)),B2.y+p[1]+p[3]*(bd[1]+d*t))<lim;t+=.0005)w++;dick.push(w*.0005);
        const q=B.ix(s*(B2.z+p[0]+p[2]*bd[1]),B2.y+p[1]+p[3]*bd[1])*3;for(let c=0;c<3;c++)col[c].push(B.d[q+c])}}
    for(let k=0;k<4;k++){Q[k]+=e[k];N[k]+=m[k];if(k===1||k===2)min=Math.min(min,e[k]/Math.max(1,m[k]))}}
  {const l=seite[1],r=seite[-1],m=k=>(l[k]+r[k])/2;b={v:b.v,sa:b.sa,z:m('z'),y:m('y'),g:{...b.g,a:m('a'),b:m('b')}}}
  const d=Q.map((x,i)=>x/Math.max(1,N[i])),ges=Q.reduce((x,y)=>x+y)/N.reduce((x,y)=>x+y),sicher=klar&&d[1]>.62&&ges>(dunkel?.5:.6)&&d[3]>.6;
  const R={...b.g,z:b.z,y:b.y,steg:klar?steg.y:b.y+b.g.b*.35,dick:cl((med(dick)||.0022)*.9,.0009,.0042),farbe:sicher?col.map(c=>(med(c),c[c.length*.25|0])):[26,24,26],hell:h.L,dunkel,sicher,seite,wert:b.v,d,ges,sr:steg.r};
  if(dunkel)R.dick=.0022;return sicher||zwang?R:null}
// Gestell aus der Haut rechnen. Es wird nur ersetzt, was sich von der Umgebung abhebt; Haut und Brauen daneben bleiben
export function ohneBrille(B,g){const w=new Float32Array(W*H).fill(1),br=new Float32Array(W*H),K={};for(const s of[-1,1]){const e=g.seite[s],U=[];for(let i=0;i<160;i++){const p=glas(e,i/160*6.28319);U.push([e.z+p[0],e.y+p[1]])}K[s]=U}const G=g;g={...g}
  const hb=g.dick/2+.0044,ho=g.dick/2+.0034,zi=G.z-G.a+.003,za=G.z+G.a-.002,in_=(z,y)=>{const v=(y-g.y)/g.b,u=(z-g.z)/(g.a*(1+g.q*v)),n=v>0?g.m:g.n;return Math.abs(u)**n+Math.abs(v)**n};
  for(let j=0;j<H;j++){const y=Y1-j*S;if(y<g.y-g.b-.008||y>g.y+g.b+.012)continue;for(let i=0;i<W;i++){const zz=Z0+i*S,z=Math.abs(zz),p=j*W+i,U=K[zz<0?-1:1];Object.assign(g,G.seite[zz<0?-1:1]);let m=0;
      if(z>zi-.004&&z<za+.008){let d=1;for(const u of U){const e=Math.hypot(z-u[0],y-u[1]);if(e<d)d=e}const o=y>g.y+g.b*.55&&z>zi+.007?ho:hb;m=1-ss(o-.0008,o+.0008,d);if(g.dunkel&&in_(z,y)<1)m=1}
      if(z<zi+.005)m=Math.max(m,1-ss(hb-.0008,hb+.0012,Math.abs(y-g.steg)));
      if(z>za)m=Math.max(m,ss(g.y-.002,g.y+.001,y)*(1-ss(g.y+g.b+.002,g.y+g.b+.006,y)));
      if(m>0){w[p]=m>.02?0:1;br[p]=m}}}
  const f=fuelle(B.d,w),d=B.d;for(let p=0;p<W*H;p++)if(br[p]>0){const q=p*3,l=B.L[p],fl=f[q]*.3+f[q+1]*.59+f[q+2]*.11,e=(Math.abs(d[q]-f[q])+Math.abs(d[q+1]-f[q+1])+Math.abs(d[q+2]-f[q+2]))/3/g.hell,a=br[p]*(g.dunkel?1:ss(.03,.10,e));for(let k=0;k<3;k++)d[q+k]+=(f[q+k]-d[q+k])*a}
  B.licht()}
// Eine Ellipse füllen (Augen: Der echte Augapfel des Modells sitzt davor, auf dem Lid darf nichts vom Foto-Auge übrig bleiben)
export function ellipsen(B,E){const w=new Float32Array(W*H).fill(1),m=new Float32Array(W*H);for(const[z0,y0,a,b]of E)for(let j=Math.max(0,((Y1-y0-b*1.4)/S)|0);j<Math.min(H,(Y1-y0+b*1.4)/S);j++)for(let i=Math.max(0,((z0-a*1.4-Z0)/S)|0);i<Math.min(W,(z0+a*1.4-Z0)/S);i++){const r=Math.hypot((Z0+i*S-z0)/a,(Y1-j*S-y0)/b),k=1-ss(.92,1.12,r),p=j*W+i;if(k>0){w[p]=0;m[p]=Math.max(m[p],k)}}
  const f=fuelle(B.d,w);for(let p=0;p<W*H;p++)if(m[p]>0)for(let k=0;k<3;k++)B.d[p*3+k]+=(f[p*3+k]-B.d[p*3+k])*m[p];B.licht()}
// Zähne: je Spalte die Lücke zwischen den Lippen suchen. Ergebnis: Funktion, die Ober- und Unterlippe des Fotos auf den geschlossenen Mund des Kopfs zieht
export function findeZaehne(B,zc,yc,ym){const h=B.haut();if(h.L<9||h.C<.08)return null;const n=41,T=[],G=[];let z0=0;
  for(let i=0;i<n;i++){const z=(i/(n-1)*2-1)*zc*1.12;let o=null,u=null,t=0,tf=0,loch=0,best=null;for(let y=yc+.007;y>yc-.016;y-=.0004){const l=B.l(z,y)/h.L,c=B.c(z,y)/h.C,zahn=c<.55&&l>.52,tief=l<.30;if(zahn||tief){if(o===null){o=y;t=tf=0}u=y;loch=0;if(zahn)t+=.0004;else tf+=.0004}else if(o!==null&&++loch>4){if(!best||t>best.t)best={o,u,t,tf};o=null;t=0}}if(o!==null&&(!best||t>best.t))best={o,u,t,tf};
    if(best&&(best.t>.0022||best.tf>.0016)&&best.o-best.u<.02){G[i]=best;if(best.t>.0022)z0++}}
  if(z0<n*.34)return null;const o=new Float32Array(n),u=new Float32Array(n);
  // je ein glatter Bogen für Ober- und Unterlippe; Ausreißer (Schatten, Bart) fallen heraus. Zu den Mundwinkeln schließt sich die Lücke
  const bogen=k=>{let I=[...Array(n).keys()].filter(i=>G[i]),c=null;for(let r=0;r<3;r++){const A=[[0,0,0,0],[0,0,0,0],[0,0,0,0]];for(const i of I){const x=i/(n-1)*2-1,v=[1,x,x*x];for(let a=0;a<3;a++){for(let b=0;b<3;b++)A[a][b]+=v[a]*v[b];A[a][3]+=v[a]*G[i][k]}}for(let a=0;a<3;a++)A[a][a]+=1e-4;
      for(let p=0;p<3;p++)for(let q=0;q<3;q++)if(q!==p){const f=A[q][p]/A[p][p];for(let j=p;j<4;j++)A[q][j]-=f*A[p][j]}c=A.map((v,i)=>v[3]/v[i]);const J=I.filter(i=>{const x=i/(n-1)*2-1;return Math.abs(c[0]+c[1]*x+c[2]*x*x-G[i][k])<.0022});if(J.length===I.length||J.length<n*.25)break;I=J}
    const l=I[0]/(n-1)*2-1,h=I.at(-1)/(n-1)*2-1;return x=>c[0]+c[1]*x+c[2]*x*x},fo=bogen('o'),fu=bogen('u');
  const gI=[...Array(n).keys()].filter(i=>G[i]),x0=gI[0]/(n-1)*2-1,x1=gI.at(-1)/(n-1)*2-1;if(fo(0)-fu(0)<.0025)return null;
  for(let i=0;i<n;i++){const x=i/(n-1)*2-1,a=fo(cl(x,x0,x1)),b=fu(cl(x,x0,x1)),t=x<x0?1-(x0-x)/Math.max(.02,x0+1):x>x1?1-(x-x1)/Math.max(.02,1-x1):1,m=((a+b)/2)*t+yc*(1-t),hh=Math.max(0,(a-b)/2)*Math.sqrt(cl(t,0,1));o[i]=m+hh;u[i]=m-hh}
  const linie=z=>ym+(yc-ym)*Math.min(1.3,(z/zc)**2),R=(z,y)=>{const m=linie(z),d=y-m;if(d>.028||d<-.026||Math.abs(z)>zc*1.7)return y;const x=cl((z/zc/1.12+1)/2*(n-1),0,n-1.01),X=x|0,t=x-X,A=d>=0?o:u,e=d>=0?.0006:-.0006,q=A[X]*(1-t)+A[X+1]*t+e,k=(d>=0?1-ss(.007,.028,d):1-ss(.009,.026,-d))*(1-ss(zc*1.12,zc*1.7,Math.abs(z)));return y+(q-m)*k};
  R.linie=linie;R.zc=zc;R.anteil=z0/n;return R}
// Licht im Foto ausgleichen: Seitenlicht und halbseitige Schatten raus, Glanz dämpfen; Bart, Falten und Brauen bleiben
export function gleicheLicht(B,tone){const F=4,w=W/F|0,h=H/F|0,tl=tone[0]*.3+tone[1]*.59+tone[2]*.11,tc=(tone[0]-tone[2])/tl,G=[0,1,2,3].map(()=>new Float32Array(w*h)),st=S*F;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const s=[0,0,0,0];for(let b=0;b<F;b++)for(let a=0;a<F;a++){const p=(j*F+b)*W+i*F+a;for(let k=0;k<3;k++)s[k]+=B.d[p*3+k]/16}const l=s[0]*.3+s[1]*.59+s[2]*.11,z=Z0+(i+.5)*st,y=Y1-(j+.5)*st,c=(s[0]-s[2])/Math.max(6,l);
      // Gewicht: Haut zählt, Brauen, Augen, Lippen, Haare und Hintergrund kaum; außerhalb des Gesichts gar nicht
      let g=ss(1.06,.9,Math.hypot(z/.068,(y+.022)/(y>-.022?.088:.102)));g*=1-.9*ss(.35,.75,Math.abs(c-tc)/Math.max(.2,Math.abs(tc)));
      g*=1-.95*Math.max(Math.exp(-(((Math.abs(z)-.031)/.016)**2+(y/.010)**2)),Math.exp(-((z/.026)**4+((y+.076)/.012)**2)));const p=j*w+i;for(let k=0;k<3;k++)G[k][p]=s[k]*g;G[3][p]=g+1e-4}
  // zweiter Durchgang weiter unten: Was viel dunkler ist als seine eigene Umgebung (Brauen, Bart, Nasenlöcher), zählt kaum
  const weich=(A,r)=>{const t=new Float32Array(w*h);let a=A;for(let n=0;n<3;n++){for(const[dx,N,M]of[[1,w,h],[w,h,w]]){const o=new Float32Array(w*h),q=dx===1?w:1;for(let j=0;j<M;j++){let s=0;const b=j*q;for(let i=-r;i<=r;i++)s+=a[b+cl(i,0,N-1)*dx];for(let i=0;i<N;i++){o[b+i*dx]=s/(2*r+1);s+=a[b+Math.min(N-1,i+r+1)*dx]-a[b+Math.max(0,i-r)*dx]}}a=o}}return a};
  const mm=x=>Math.max(1,Math.round(x/st));{const n=weich(G[0].map((v,p)=>v*.3+G[1][p]*.59+G[2][p]*.11),mm(.010)),q=weich(G[3],mm(.010));for(let p=0;p<w*h;p++){const e=G[3][p]+1e-6,l=(G[0][p]*.3+G[1][p]*.59+G[2][p]*.11)/e,u=(n[p]+1e-3)/(q[p]+1e-5),f=.03+.97*ss(.52,.72,l/Math.max(4,u));for(let k=0;k<4;k++)G[k][p]*=f}}
  const feld=r=>{const q=G.map(g=>weich(g,mm(r)));return[0,1,2].map(k=>q[k].map((v,p)=>(v+tone[k]*2e-3)/(q[3][p]+2e-3)))},A=feld(.009),C=feld(.0042);
  const lm=(X,p)=>X[0][p]*.3+X[1][p]*.59+X[2][p]*.11,sp=p=>{const j=p/w|0;return j*w+(w-1-(p-j*w))},V=[0,1,2].map(()=>new Float32Array(w*h)),K=new Float32Array(w*h);
  for(let p=0;p<w*h;p++){const m=sp(p),y=Y1-((p/w|0)+.5)*st,cA=(A[0][p]-A[2][p])/Math.max(6,lm(A,p))/Math.max(.05,tc),bart=ss(-.040,-.055,y)*(1-ss(.62,.88,cA)); // Bart ist grauer als Haut, Schatten nicht
    for(let k=0;k<3;k++){const a=Math.log(Math.max(4,A[k][p])/Math.max(4,tone[k])),b=Math.log(Math.max(4,A[k][m])/Math.max(4,tone[k])),sy=(a+b)/2,an=(a-b)/2;
      // zweite, feinere Stufe nur für halbseitige Unterschiede (Schlagschatten der Nase)
      const c=Math.log(Math.max(4,C[k][p])/Math.max(4,A[k][p])),e=Math.log(Math.max(4,C[k][m])/Math.max(4,A[k][m])),fa=(c-e)/2;
      V[k][p]=Math.exp(-cl(sy*(sy<0?.85-.6*bart:.85)+an*.95+fa*.75,-1.2,1.5-.9*ss(.040,.056,Math.abs(Z0+((p%w)+.5)*st))))}K[p]=lm(C,p)}
  const lies=(X,i,j)=>{const x=cl((i+.5)/F-.5,0,w-1.01),y=cl((j+.5)/F-.5,0,h-1.01),a=x|0,b=y|0,u=x-a,v=y-b,p=b*w+a;return(X[p]*(1-u)+X[p+1]*u)*(1-v)+(X[p+w]*(1-u)+X[p+w+1]*u)*v};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=j*W+i,q=p*3,z=Z0+i*S,y=Y1-j*S;
    // Glanz: deutlich heller als die Umgebung, nicht an Augen und Mund
    const l=B.L[p],b=lies(K,i,j),r=l/Math.max(8,b);let g=1;if(r>1.06){const au=Math.exp(-(((Math.abs(z)-.031)/.018)**4+(y/.011)**4));g=1+((1.06+(r-1.06)*.35)/r-1)*(1-au)}
    for(let k=0;k<3;k++){let v=B.d[q+k];if(g<1){const f=lies(C[k],i,j)*r*g;v=v*g+(f-v*g)*.45}B.d[q+k]=Math.min(255,v*lies(V[k],i,j))}}
  B.licht()}
// Wie gut taugt das Foto an dieser Stelle? 0 = Haare, Helm oder Hintergrund am Rand des Gesichts
export function gueltig(B,tone){const tl=tone[0]*.3+tone[1]*.59+tone[2]*.11,F=8,w=W/F|0,h=H/F|0,g=new Float32Array(w*h),t=tone.map(v=>v/tl);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let s=[0,0,0];for(let b=0;b<F;b+=2)for(let a=0;a<F;a+=2){const p=((j*F+b)*W+i*F+a)*3;for(let k=0;k<3;k++)s[k]+=B.d[p+k]/16}const l=s[0]*.3+s[1]*.59+s[2]*.11,y=Y1-(j+.5)*F*S,c=Math.max(...s.map((v,k)=>Math.abs(v/Math.max(12,l)-t[k])));const z=Math.abs(Z0+(i+.5)*F*S),au=ss(.055,.064,z)*ss(-.05,-.03,y)+ss(.050,.062,y);const e=ss(.034,.046,z);g[j*w+i]=(1-ss(.42-.27*e,.75-.40*e,c))*(1-Math.min(1,au)*(1-ss(.42,.68,l/tl)))*(1-.9*ss(.034,.046,z)*ss(-.012,-.035,y)*(1-ss(.62,.90,l/tl)))}
  // ein schlechter Fleck zieht seine Nachbarn mit
  let a=g;for(let n=0;n<2;n++){const o=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let m=1,s=0,c=0;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const x=a[cl(j+v,0,h-1)*w+cl(i+u,0,w-1)];m=Math.min(m,x);s+=x;c++}o[j*w+i]=n?s/c:m*.7+s/c*.3}a=o}
  return(z,y)=>{const x=cl((z-Z0)/S/F-.5,0,w-1.01),v=cl((Y1-y)/S/F-.5,0,h-1.01),X=x|0,Y=v|0,u=x-X,e=v-Y,p=Y*w+X;return(a[p]*(1-u)+a[p+1]*u)*(1-e)+(a[p+w]*(1-u)+a[p+w+1]*u)*e}}
