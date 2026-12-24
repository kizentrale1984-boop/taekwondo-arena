// Echte 3D-Brille am Kopf: Form, Farbe und Dicke kommen aus dem Foto (js/foto.js). Bewegt sich fest mit dem Kopf.
import * as T from '../lib/three.min.js';
import {glas} from './foto.js';
// g: Brille aus dem Foto, body: Modell, haut: angepasste Kopfhaut (damit nichts in Nase, Brauen oder Wangen steckt), fein: „Ultra“
export function baueBrille(g,body,haut,fein){const [ex,ey]=body.lm.e,P=haut.attributes.position.array,hi=body.id.head;
  // Oberfläche des Gesichts von vorn als Höhenbild
  const S=.002,W=84,H=44,X=new Float32Array(W*H).fill(-1);for(let i=0;i<P.length;i+=3){const x=P[i]-ex,u=Math.round(P[i+2]/S+W/2),v=Math.round((P[i+1]-ey)/S+H/2);if(x<-.06||u<0||v<0||u>=W||v>=H)continue;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const q=(v+b)*W+u+a;if(q>=0&&q<W*H&&x>X[q])X[q]=x}}
  const ob=(z,y)=>X[Math.max(0,Math.min(H-1,Math.round(y/S+H/2)))*W+Math.max(0,Math.min(W-1,Math.round(z/S+W/2)))];
  const d=g.dick*1.05,tief=Math.max(.0016,Math.min(.0042,d*1.15)),K=2.6,N=fein?72:40,kurve=[];for(let i=0;i<N;i++){const p=glas(g,i/N*6.28319);kurve.push([g.z+p[0],g.y+p[1]])}
  // so weit vorn, dass überall etwas Luft zur Haut bleibt
  let xf=-1;for(const[z,y]of kurve)for(const s of[-1,1])xf=Math.max(xf,Math.min(.030,ob(s*z,y))+K*z*z);for(let y=-.004;y<=.004;y+=.002)xf=Math.max(xf,ob(0,g.steg+y)-.004);xf+=tief/2+.0012;
  const pos=[],ix=[],px=z=>xf-K*z*z,rohr=(pts,zu,ds,tf)=>{ // Rohr mit abgerundet rechteckigem Querschnitt; pts: [x,y,z]
    const M=8,o=pos.length/3,n=pts.length,A=new T.Vector3(),B=new T.Vector3(),U=new T.Vector3(),V=new T.Vector3();pts.forEach((p,i)=>{const a=pts[zu?(i+n-1)%n:Math.max(0,i-1)],b=pts[zu?(i+1)%n:Math.min(n-1,i+1)];A.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();U.set(...p[3]);V.crossVectors(A,U).normalize();U.crossVectors(V,A).normalize();for(let k=0;k<M;k++){const w=(k+.5)/M*6.28319,c=Math.cos(w),s=Math.sin(w),e=.62,u=Math.sign(c)*Math.abs(c)**e*tf/2,v=Math.sign(s)*Math.abs(s)**e*(p[4]||ds)/2;pos.push(p[0]+U.x*u+V.x*v,p[1]+U.y*u+V.y*v,p[2]+U.z*u+V.z*v)}});
    for(let i=0;i<(zu?n:n-1);i++)for(let k=0;k<M;k++){const a=o+i*M+k,b=o+i*M+(k+1)%M,c=o+((i+1)%n)*M+k,e=o+((i+1)%n)*M+(k+1)%M;ix.push(a,c,b,b,c,e)}
    if(!zu)for(const[i,r]of[[0,1],[n-1,0]])for(let k=1;k<M-1;k++){const q=o+i*M;r?ix.push(q,q+k,q+k+1):ix.push(q,q+k+1,q+k)}};
  const VX=[1,0,0],metall=g.dick<.0016;
  for(const s of[-1,1]){const L=kurve.map(([z,y])=>[px(z),y,s*z,VX]);rohr(s>0?L:L.reverse(),true,d,tief);
    // Bügel: vom Scharnier zurück bis hinter das Ohr, dort verdeckt ihn der Helm
    const zh=g.z+g.a*(1+g.q*.5),yh=g.y+g.b*.52,za=Math.max(zh+.002,body.lm.breite?body.lm.breite+.002:.074),bh=metall?d:Math.min(.0062,d*1.7);rohr([[px(zh)+.0004,yh,s*(zh-.0005),VX],[px(zh)-.0012,yh,s*(zh+.0028),[.7,0,s*.7],bh],[px(zh)-.007,yh,s*(zh+.0052),[0,0,s],bh],[px(zh)-.03,yh-.001,s*Math.max(zh+.0055,za*.95),[0,0,s],bh],[-.10,yh-.004,s*za,[0,0,s],bh]].map(p=>p),false,bh,Math.max(.0014,tief*.6))}
  {const zi=g.z-g.a,n=7,L=[];for(let i=0;i<n;i++){const t=i/(n-1)*2-1,z=t*(zi+.0006);L.push([px(z)+.0005,g.steg+(1-t*t)*Math.min(.0025,zi*.2),z,VX])}rohr(L,false,metall?d:d*1.15,tief)}
  const skin=(q,mat)=>{const n=q.attributes.position.count,si=new Uint8Array(n*4),w=new Float32Array(n*4);for(let i=0;i<n;i++){si[i*4]=hi;w[i*4]=1}q.setAttribute('skinIndex',new T.BufferAttribute(si,4));q.setAttribute('skinWeight',new T.BufferAttribute(w,4));const m=new T.SkinnedMesh(q,mat);m.frustumCulled=false;return m};
  const welt=a=>{for(let i=0;i<a.length;i+=3){a[i]+=ex;a[i+1]+=ey}return new T.BufferAttribute(new Float32Array(a),3)},geo=new T.BufferGeometry();geo.setAttribute('position',welt(pos));geo.setIndex(ix);geo.computeVertexNormals();
  // Farbe: Das Foto zeigt das Gestell samt Glanz, darum etwas dunkler
  const f=g.farbe.map(v=>Math.min(255,v/Math.max(60,g.hell)*150*.8)),m=skin(geo,new T.MeshStandardMaterial({color:new T.Color().setRGB(f[0]/255,f[1]/255,f[2]/255,T.SRGBColorSpace),roughness:metall?.28:.34,metalness:metall?.75:0,envMapIntensity:1}));m.castShadow=!!fein;m.receiveShadow=!!fein;m.name='brille';const R=[m];
  // Gläser: dunkel bei Sonnenbrillen, sonst nur auf „Ultra“ eine feine Spiegelung
  if(g.dunkel||fein){const q=[],j=[];for(const s of[-1,1]){const o=q.length/3;q.push(px(g.z)+.0008,g.y,s*g.z);for(const[z,y]of kurve)q.push(px(z),y,s*z);for(let i=0;i<N;i++){const a=o+1+i,b=o+1+(i+1)%N;s>0?j.push(o,b,a):j.push(o,a,b)}}const G2=new T.BufferGeometry();G2.setAttribute('position',welt(q));G2.setIndex(j);G2.computeVertexNormals();
    const l=skin(G2,g.dunkel?new T.MeshStandardMaterial({color:0x07080a,roughness:.08,transparent:true,opacity:.95,envMapIntensity:1.2,side:2,depthWrite:false}):new T.MeshStandardMaterial({color:0x000000,roughness:.06,envMapIntensity:.55,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:2}));l.name='glas';l.renderOrder=2;R.push(l)}
  return R}
