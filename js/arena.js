// Die Halle: Matte, Tribünen mit Publikum, Banden, Licht. Alles per Code erzeugt.
import * as T from '../lib/three.min.js';
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tex=(c,srgb=true)=>{const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const oct=(r,k=Math.tan(Math.PI/8))=>{const s=r*k;return[[r,-s],[r,s],[s,r],[-s,r],[-r,s],[-r,-s],[-s,-r],[s,-r]]};
export function buildArena(scene,renderer,q){
  const A={};const g=new T.Group();scene.add(g);
  scene.background=new T.Color(0x05070c);scene.fog=new T.FogExp2(0x070a12,.026);
  // Spiegelungen: kleine Studio-Umgebung
  {const s=new T.Scene();s.background=new T.Color(0x0c1018);const b=(x,y,z,w,h,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};b(0,8,0,9,5,0xffffff,5);b(8,5,3,3,4,0xcfe0ff,3);b(-8,5,-3,3,4,0xffe2c8,3);b(0,4,9,8,1.4,0xffffff,1.6);b(0,4,-9,8,1.4,0xaac8ff,1.6);const f=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshBasicMaterial({color:0x14305e}));f.rotation.x=-Math.PI/2;f.position.y=-1.4;s.add(f);const p=new T.PMREMGenerator(renderer);scene.environment=p.fromScene(s,.04).texture;scene.environmentIntensity=.42}
  // --- Matte
  const M=1024*(q>0?2:1),W=13;const px=v=>(v/W+.5)*M;
  const mat=cv(M,M,(c)=>{const poly=(r,f)=>{c.beginPath();oct(r).forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](px(x),px(z)));c.closePath();c.fillStyle=f;c.fill()};
    c.fillStyle='#20242c';c.fillRect(0,0,M,M);poly(6.2,'#7d141c');poly(4.0,'#123a7c');
    // Mattenfugen im 1-Meter-Raster
    for(let i=-6;i<6;i++)for(let j=-6;j<6;j++){c.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,20'},${Math.random()*.035})`;c.fillRect(px(i),px(j),px(1)-px(0),px(1)-px(0))}
    c.strokeStyle='rgba(0,0,0,.28)';c.lineWidth=M/900;for(let i=-6;i<=6;i++){c.beginPath();c.moveTo(px(i),0);c.lineTo(px(i),M);c.moveTo(0,px(i));c.lineTo(M,px(i));c.stroke()}
    c.strokeStyle='rgba(255,255,255,.07)';for(let i=-6;i<=6;i++){c.beginPath();c.moveTo(px(i)+M/800,0);c.lineTo(px(i)+M/800,M);c.stroke()}
    c.strokeStyle='#f4f6fa';c.lineWidth=M*.0042;c.beginPath();oct(4.0).forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](px(x),px(z)));c.closePath();c.stroke();
    // Zeichen in der Mitte (eigener Entwurf)
    c.save();c.translate(M/2,M/2);const u=M/W;c.globalAlpha=.16;c.strokeStyle='#fff';c.lineWidth=u*.06;c.beginPath();c.arc(0,0,u*1.25,0,7);c.stroke();c.lineWidth=u*.025;c.beginPath();c.arc(0,0,u*1.12,0,7);c.stroke();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font=`800 ${u*.46}px "Arial Narrow",Arial,sans-serif`;c.fillText('TAEKWONDO',0,-u*.14,u*2);c.font=`600 ${u*.27}px "Arial Narrow",Arial,sans-serif`;c.fillText('A R E N A',0,u*.28);c.restore();
    // Startmarken
    c.globalAlpha=.8;c.fillStyle='#e9eef8';const e=M/W;for(const s of[-1,1])c.fillRect(px(s*1.15)-e*.03,px(0)-e*.2,e*.06,e*.4)});
  const bump=cv(256,256,(c,w,h)=>{const d=c.createImageData(w,h);for(let i=0;i<w*h;i++){const x=i%w,y=i/w|0;const v=128+26*Math.sin(x*Math.PI/8)*Math.sin(y*Math.PI/8)+(Math.random()-.5)*40;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v;d.data[i*4+3]=255}c.putImageData(d,0,0)});const bt=tex(bump,false);bt.wrapS=bt.wrapT=T.RepeatWrapping;bt.repeat.set(50,50);
  const floor=new T.Mesh(new T.CylinderGeometry(6.2/Math.cos(Math.PI/8),6.3/Math.cos(Math.PI/8),.5,8,1),[new T.MeshStandardMaterial({color:0x0d1017,roughness:.6}),new T.MeshStandardMaterial({map:tex(mat),bumpMap:bt,bumpScale:.6,roughness:.62,envMapIntensity:.55}),new T.MeshStandardMaterial({color:0})]);
  // Deckfläche: eigene UV aus der Position
  {const p=floor.geometry.attributes.position,n=floor.geometry.attributes.normal,uv=floor.geometry.attributes.uv;const a=Math.PI/8;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),X=x*Math.cos(a)-z*Math.sin(a),Z=x*Math.sin(a)+z*Math.cos(a);p.setX(i,X);p.setZ(i,Z);if(n.getY(i)>.9)uv.setXY(i,X/W+.5,.5-Z/W)}floor.geometry.computeBoundingSphere()}
  floor.position.y=-.25;floor.receiveShadow=true;g.add(floor);
  const strip=new T.Mesh(new T.CylinderGeometry(6.32/Math.cos(a8),6.32/Math.cos(a8),.035,8,1,true),new T.MeshBasicMaterial({color:new T.Color(0x3d8bff).multiplyScalar(1.6)}));strip.rotation.y=a8;strip.position.y=-.12;g.add(strip);
  const ground=new T.Mesh(new T.CircleGeometry(40,48),new T.MeshStandardMaterial({color:0x0b0e15,roughness:.32,metalness:.3}));ground.rotation.x=-Math.PI/2;ground.position.y=-.5;g.add(ground);
  // --- LED-Banden
  const led=cv(2048,64,(c,w,h)=>{const G=c.createLinearGradient(0,0,w,0);['#0a2f7d','#0b4fc4','#7a1020','#c4161f','#0a2f7d'].forEach((k,i)=>G.addColorStop(i/4,k));c.fillStyle=G;c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='800 40px "Arial Narrow",Arial,sans-serif';c.textBaseline='middle';const t=['TAEKWONDO ARENA','★','RESPEKT','★','DISZIPLIN','★','MUT','★'];let x=20;for(let k=0;x<w-60;k++){c.fillText(t[k%8],x,34);x+=c.measureText(t[k%8]).width+46}for(let i=0;i<w;i+=4){c.fillStyle='rgba(0,0,0,.18)';c.fillRect(i,0,1,h)}for(let i=0;i<h;i+=4)c.fillRect(0,i,w,1)});
  A.led=tex(led);A.led.wrapS=T.RepeatWrapping;A.led.repeat.set(1,1);const lm=new T.MeshBasicMaterial({map:A.led,color:new T.Color(1.25,1.25,1.25)});
  for(let i=0;i<8;i++){const a=i*Math.PI/4,b=new T.Mesh(new T.PlaneGeometry(6.6,.62),lm);const r=8.6;b.position.set(Math.cos(a)*r,-.17,Math.sin(a)*r);b.lookAt(0,-.17,0);g.add(b);const back=new T.Mesh(new T.BoxGeometry(6.7,.7,.12),new T.MeshStandardMaterial({color:0x090b10}));back.position.set(Math.cos(a)*(r+.08),-.17,Math.sin(a)*(r+.08));back.lookAt(0,-.17,0);g.add(back)}
  // --- Tribüne + Publikum
  const rows=[5,7,9][q];const st=new T.MeshStandardMaterial({color:0x11151f,roughness:.9});
  for(let r=0;r<rows;r++){const R=10.6+r*1.02;const m=new T.Mesh(new T.CylinderGeometry(R+1.04,R+1.04,.55,40,1,false),st);const ring=new T.Mesh(new T.RingGeometry(R,R+1.05,40),st);ring.rotation.x=-Math.PI/2;ring.position.y=.02+r*.52;g.add(ring);const riser=new T.Mesh(new T.CylinderGeometry(R,R,.54,40,1,true),new T.MeshStandardMaterial({color:0x181e2c,roughness:.8,side:T.BackSide}));riser.position.y=-.25+r*.52;g.add(riser)}
  { // Zuschauer: sitzende Figur aus wenigen Flächen, als Instanzen. Teil 0 Oberteil, 1 Haut, 2 Haar, 3 Hose, 4/5 Arme
    const P=[],N=[],I=[],K=[];const add=(geo,part,m)=>{geo.applyMatrix4(m);const o=P.length/3,p=geo.attributes.position,n=geo.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));K.push(part)}for(const x of geo.index.array)I.push(x+o)};
    const M=(x,y,z,sx=1,sy=1,sz=1,rx=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)),new T.Vector3(sx,sy,sz));const sg=q>1?8:5,sv=q>1?6:4;
    add(new T.CylinderGeometry(.2,.165,.5,sg+1,1,true),0,M(0,.28,0,1,1,.62));add(new T.SphereGeometry(1,sg+1,sv),0,M(0,.525,0,.212,.075,.115));add(new T.CylinderGeometry(.045,.05,.1,5,1,true),1,M(0,.6,.005));add(new T.SphereGeometry(1,sg,sv),1,M(0,.715,.01,.078,.105,.09));add(new T.SphereGeometry(1,sg,sv),2,M(0,.755,-.018,.087,.09,.095));
    for(const e of[-1,1]){add(new T.CylinderGeometry(.075,.06,.4,q>1?6:4,1,true),3,M(e*.09,.1,.2,1,1,1,Math.PI/2-.12));add(new T.CylinderGeometry(.052,.04,.5,q>1?6:4,1,true),e<0?4:5,M(e*.235,.3,.06,1,1,1,-.35,e*.14));add(new T.SphereGeometry(.045,4,3),e<0?4:5,M(e*.27,.06,.16))}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));geo.setAttribute('kp',new T.Float32BufferAttribute(K,1));geo.setIndex(I);
    const list=[];for(let r=0;r<rows;r++){const R=11.1+r*1.02,c=Math.floor(2*Math.PI*R/.62);for(let i=0;i<c;i++){if(Math.random()<.1)continue;const a=i/c*Math.PI*2;const sect=(a/(Math.PI/4)+.5)%1;if(sect<.06)continue;list.push([a,R+(Math.random()-.5)*.1,.02+r*.52])}}
    const mat=new T.MeshLambertMaterial({color:0xffffff});A.cu={t:{value:0},e:{value:0}};mat.onBeforeCompile=s=>{s.uniforms.uT=A.cu.t;s.uniforms.uE=A.cu.e;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uE;attribute float ph,kp;varying float vK,vP,vY;').replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
float act=uE*step(.3,fract(ph*7.)),wv=sin(uT*(6.+ph*4.)+ph*40.);float an=smoothstep(0.,1.,act*1.3)*(2.5+wv*.3)+sin(uT+ph*50.)*.05;float cA=cos(-an),sA=sin(-an);if(kp>3.5)objectNormal.yz=mat2(cA,sA,-sA,cA)*objectNormal.yz;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vK=kp;vP=ph;
if(kp>3.5){float sd=kp>4.5?1.:-1.;vec3 pv=vec3(sd*.21,.52,.02);vec3 q=transformed-pv;float c=cA,s=sA;q.yz=mat2(c,s,-s,c)*q.yz;q.x+=sd*act*.05;transformed=pv+q;}
transformed.y+=max(0.,wv)*.16*act;transformed.x+=sin(uT*.8+ph*30.)*.025*position.y;transformed.z+=sin(uT*.6+ph*70.)*.03*position.y;vY=position.y;`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vK,vP,vY;').replace('#include <color_fragment>',`#include <color_fragment>
float k2=vK+.5;vec3 skn=mix(vec3(.55,.36,.26),vec3(.2,.11,.07),pow(fract(vP*13.),2.))*.42;vec3 hr=mix(vec3(.02,.016,.014),vec3(.16,.1,.05),pow(fract(vP*29.),3.));
if(k2>1.&&k2<2.)diffuseColor.rgb=skn;else if(k2>2.&&k2<3.)diffuseColor.rgb=hr;else if(k2>3.&&k2<4.)diffuseColor.rgb=mix(vec3(.02,.025,.045),vec3(.06,.055,.05),fract(vP*17.));else if(k2>4.&&vY<.12)diffuseColor.rgb=skn;`)};
    const im=new T.InstancedMesh(geo,mat,list.length),ph=new Float32Array(list.length),o=new T.Object3D(),col=new T.Color();const pal=[0x31486e,0x7c2530,0x8a8f99,0x3b3f48,0x5a4a34,0x1f5a58,0xa6a08e,0x4b3a62,0x1c2740,0xb8b4aa,0x23262e];
    list.forEach(([a,R,y],i)=>{o.position.set(Math.cos(a)*R,y,Math.sin(a)*R);const s=.92+Math.random()*.18;o.scale.set(s*(.92+Math.random()*.2),s,s);o.rotation.y=-Math.PI/2-a+(Math.random()-.5)*.5;o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,col.set(pal[Math.random()*pal.length|0]).multiplyScalar((.42+Math.random()*.4)*(1-r01(R)*.55)));ph[i]=Math.random()});geo.setAttribute('ph',new T.InstancedBufferAttribute(ph,1));im.frustumCulled=false;g.add(im)}
  const wall=new T.Mesh(new T.CylinderGeometry(24,24,14,40,1,true),new T.MeshStandardMaterial({color:0x0a0d15,roughness:1,side:T.BackSide}));wall.position.y=5;g.add(wall);
  // --- Traverse und Scheinwerfer
  const steel=new T.MeshStandardMaterial({color:0x2a2f3a,roughness:.45,metalness:.8});const bar=(x,y,z,l,ry)=>{for(const d of[[-.18,0],[.18,0],[0,.3]]){const b=new T.Mesh(new T.CylinderGeometry(.03,.03,l,6),steel);b.rotation.z=Math.PI/2;const h=new T.Group();b.position.set(0,d[1],d[0]);h.add(b);h.position.set(x,y,z);h.rotation.y=ry;g.add(h)}};
  bar(0,6.4,-4.4,11,0);bar(0,6.4,4.4,11,0);bar(-4.4,6.4,0,11,Math.PI/2);bar(4.4,6.4,0,11,Math.PI/2);
  const cone=cv(64,256,(c,w,h)=>{const G=c.createLinearGradient(0,0,0,h);G.addColorStop(0,'rgba(255,255,255,.55)');G.addColorStop(.5,'rgba(255,255,255,.13)');G.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=G;c.fillRect(0,0,w,h)});const ct=tex(cone);
  A.beams=[];const lampM=new T.MeshBasicMaterial({color:new T.Color(3,3.1,3.4)});
  for(const s of[-1,1])for(const x of[-4,-1.5,1.5,4]){const l=new T.Mesh(new T.CylinderGeometry(.17,.22,.32,12),steel);l.position.set(x,6.2,s*4.4);const tgt=new T.Vector3(x*.45,0,s*.7);l.lookAt(tgt);l.rotateX(-Math.PI/2);g.add(l);const f=new T.Mesh(new T.CircleGeometry(.17,12),lampM);f.position.copy(l.position).add(tgt.clone().sub(l.position).normalize().multiplyScalar(.17));f.lookAt(tgt);g.add(f);
    const L=7,b=new T.Mesh(new T.CylinderGeometry(.18,1.15,L,20,1,true),new T.MeshBasicMaterial({map:ct,color:x*s>0?0x9fc2ff:0xffffff,transparent:true,opacity:.085,blending:T.AdditiveBlending,depthWrite:false,side:2,fog:false}));const dir=tgt.clone().sub(l.position).normalize();b.position.copy(l.position).addScaledVector(dir,L/2);b.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),dir);g.add(b);A.beams.push(b)}
  // --- Licht
  g.add(new T.HemisphereLight(0xd6e0f6,0x1c2738,.62));
  const key=new T.DirectionalLight(0xfff2e2,3.3);key.castShadow=true;const sm=q>1?4096:q>0?1536:1024;key.shadow.mapSize.set(sm,sm);const sc=key.shadow.camera;sc.left=-3;sc.right=3;sc.top=3;sc.bottom=-3;sc.near=1;sc.far=14;key.shadow.bias=-.0006;key.shadow.normalBias=.009;key.shadow.radius=3;scene.add(key,key.target);
  const fill=new T.DirectionalLight(0xfff6ee,1.05);scene.add(fill,fill.target);const rimB=new T.DirectionalLight(0x6fa4ff,1.7),rimR=new T.DirectionalLight(0xff9a7a,1.05);scene.add(rimB,rimB.target,rimR,rimR.target);
  // Abstandshilfe: Bogen auf der Matte in Reichweite des Dollyo Chagi
  {const m=new T.Mesh(new T.RingGeometry(.955,1,48,1,-.42,.84),new T.MeshBasicMaterial({color:0x9fd0ff,transparent:true,opacity:0,depthWrite:false}));m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.position.y=.012;scene.add(m);A.aid=m}
  // weiche Kontaktschatten unter den Füßen
  {const c=cv(64,64,(c)=>{const G=c.createRadialGradient(32,32,2,32,32,31);G.addColorStop(0,'rgba(0,0,0,.85)');G.addColorStop(.45,'rgba(0,0,0,.42)');G.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=G;c.fillRect(0,0,64,64)}),t=tex(c);A.blobs=[];for(let i=0;i<9;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:0,color:0}));m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.position.y=.006+i*.0004;m.renderOrder=1;scene.add(m);A.blobs.push(m)}}
  A.blob=(i,x,z,yaw,h,w,l,o)=>{const m=A.blobs[i];const k=Math.max(0,1-h/.35);m.visible=k>.02;m.position.x=x;m.position.z=z;m.rotation.y=yaw;m.scale.set(l*(1+h*2),w*(1+h*2),1);m.material.opacity=o*k*k};
  A.excite=0;A.light=(mid,right,back)=>{fill.position.copy(mid).addScaledVector(back,6).addScaledVector(right,1.2).add(new T.Vector3(0,2.2,0));fill.target.position.copy(mid).setY(1);key.position.copy(mid).addScaledVector(back,-3.2).addScaledVector(right,-1.6).add(new T.Vector3(0,7,0));key.target.position.copy(mid);rimB.position.copy(mid).addScaledVector(back,5).addScaledVector(right,-3).add(new T.Vector3(0,3.4,0));rimB.target.position.copy(mid);rimR.position.copy(mid).addScaledVector(back,5).addScaledVector(right,4).add(new T.Vector3(0,3,0));rimR.target.position.copy(mid)};
  A.update=(dt,t)=>{A.led.offset.x=(t*.018)%1;A.cu.t.value=t;A.excite=Math.max(.08,A.excite-dt*.45);A.cu.e.value+=(Math.min(1,A.excite)-A.cu.e.value)*Math.min(1,dt*4)};
  return A;
}
const a8=Math.PI/8,r01=R=>Math.min(1,Math.max(0,(R-11)/9));
// Trefferfunken, Staub und Tritt-Spur
export class Effects{
  constructor(scene){const N=this.N=260;this.p=new Float32Array(N*3);this.v=new Float32Array(N*3);this.a=new Float32Array(N*4);this.life=new Float32Array(N);this.max=new Float32Array(N).fill(1);this.i=0;const g=this.g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('aC',new T.BufferAttribute(this.a,4));this.s=new Float32Array(N);g.setAttribute('aS',new T.BufferAttribute(this.s,1));
    this.pts=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:700}},vertexShader:'attribute vec4 aC;attribute float aS;varying vec4 vC;uniform float h;void main(){vC=aC;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=aS*h/-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(vC.rgb,vC.a*a*a);}'}));this.pts.frustumCulled=false;scene.add(this.pts);
    const rt=cv(256,256,(c)=>{const G=c.createRadialGradient(128,128,40,128,128,126);G.addColorStop(0,'rgba(255,255,255,0)');G.addColorStop(.72,'rgba(255,255,255,.12)');G.addColorStop(.9,'rgba(255,255,255,.95)');G.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=G;c.fillRect(0,0,256,256);c.translate(128,128);for(let i=0;i<22;i++){c.rotate(Math.PI*2/22+(Math.random()-.5)*.2);c.fillStyle='rgba(255,255,255,.5)';const l=60+Math.random()*60;c.beginPath();c.moveTo(20,-1.8);c.lineTo(l,0);c.lineTo(20,1.8);c.fill()}});
    this.rings=[0,1,2].map(()=>{const m=new T.Sprite(new T.SpriteMaterial({map:tex(rt),transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,opacity:0}));m.userData.t=1;scene.add(m);return m});this.ri=0;
    this.trails=[0,1].map(()=>{const n=22,geo=new T.BufferGeometry(),p=new Float32Array(n*6),c=new Float32Array(n*8),ix=[];for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('color',new T.BufferAttribute(c,4));geo.setIndex(ix);const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending}));m.frustumCulled=false;scene.add(m);return{n,p,c,geo,h:[]}})}
  spawn(x,y,z,vx,vy,vz,r,g,b,a,s,l){const i=this.i=(this.i+1)%this.N;this.p.set([x,y,z],i*3);this.v.set([vx,vy,vz],i*3);this.a.set([r,g,b,a],i*4);this.s[i]=s;this.life[i]=this.max[i]=l}
  burst(p,dir,power,head){const n=8+power*.5|0;for(let i=0;i<n;i++){const s=1+Math.random()*3.5,a=Math.random()*6.28,u=(Math.random()-.2)*2;this.spawn(p.x,p.y,p.z,dir.x*s*.8+Math.cos(a)*s*.6,u+1,dir.z*s*.8+Math.sin(a)*s*.6,.95,.97,1,.75,.012+Math.random()*.018,.3+Math.random()*.35)}
    const r=this.rings[this.ri=(this.ri+1)%3];r.position.copy(p);r.userData.t=0;r.userData.s=.5+power*.013;r.material.rotation=Math.random()*6;r.material.color.set(head?0xffd890:0xdfeaff)}
  dust(x,z){for(let i=0;i<5;i++)this.spawn(x,.03,z,(Math.random()-.5)*.9,.25+Math.random()*.3,(Math.random()-.5)*.9,.75,.8,.9,.11,.12+Math.random()*.1,.5+Math.random()*.3)}
  trail(k,p,on,col){const t=this.trails[k];if(on)t.h.unshift({x:p.x,y:p.y,z:p.z,a:1});else if(t.h.length)t.h.unshift({...t.h[0],a:0});if(t.h.length>t.n)t.h.length=t.n;t.col=col}
  update(dt,cam){for(let i=0;i<this.N;i++){if(this.life[i]<=0){this.s[i]=0;continue}this.life[i]-=dt;const j=i*3,f=Math.exp(-3*dt);this.v[j]*=f;this.v[j+2]*=f;this.v[j+1]=this.v[j+1]*f-4*dt;this.p[j]+=this.v[j]*dt;this.p[j+1]=Math.max(.01,this.p[j+1]+this.v[j+1]*dt);this.p[j+2]+=this.v[j+2]*dt;const k=Math.max(0,this.life[i]/this.max[i]);this.a[i*4+3]*=k<.5?Math.exp(-6*dt):1;if(this.life[i]<=0)this.s[i]=0}
    for(const k of['position','aC','aS'])this.g.attributes[k].needsUpdate=true;
    for(const r of this.rings){const u=r.userData;if(u.t<1){u.t+=dt/.26;const e=1-(1-Math.min(1,u.t))**3;r.scale.setScalar(u.s*(.25+e));r.material.opacity=Math.max(0,1-u.t)*.95}else r.material.opacity=0}
    for(const t of this.trails){const h=t.h;for(const q of h)q.a*=Math.exp(-dt*9);while(h.length&&h.at(-1).a<.02)h.pop();for(let i=0;i<t.n;i++){const q=h[Math.min(i,h.length-1)]||{x:0,y:-9,z:0,a:0},w=.055*(1-i/t.n);t.p.set([q.x,q.y+w,q.z,q.x,q.y-w,q.z],i*6);const a=q.a*(1-i/t.n)*.4*Math.min(1,(i+.2)/4),c=t.col||[1,1,1];t.c.set([...c,a,...c,a*.2],i*8)}t.geo.attributes.position.needsUpdate=t.geo.attributes.color.needsUpdate=true}}
}

// Konfetti für den Kampfsieg
export class Confetti{
  constructor(scene,n=260){this.n=n;this.m=new T.InstancedMesh(new T.PlaneGeometry(.045,.028),new T.MeshBasicMaterial({side:2}),n);this.m.frustumCulled=false;this.m.visible=false;scene.add(this.m);this.p=[];this.o=new T.Object3D()}
  start(x,z,team){const c=new T.Color(),pal=team?[0xe0303c,0xffffff,0xffcf5a]:[0x3b7bf0,0xffffff,0xffcf5a];this.p=Array.from({length:this.n},(_,i)=>{this.m.setColorAt(i,c.set(pal[i%3]));return{x:x+(Math.random()-.5)*5,y:2.6+Math.random()*4.2,z:z+(Math.random()-.5)*4,v:.7+Math.random()*.7,a:Math.random()*7,b:Math.random()*7,w:2+Math.random()*6}});this.m.instanceColor.needsUpdate=true;this.m.visible=true}
  stop(){this.m.visible=false;this.p=[]}
  update(dt,t){if(!this.m.visible)return;this.p.forEach((q,i)=>{if(q.y>.01){q.y-=q.v*dt;q.x+=Math.sin(t*2+q.a)*.35*dt;q.z+=Math.cos(t*1.7+q.b)*.35*dt;q.a+=q.w*dt;q.b+=q.w*.7*dt;this.o.rotation.set(q.a,q.b,0)}else{q.y=.008;this.o.rotation.set(-Math.PI/2,0,q.b)}this.o.position.set(q.x,q.y,q.z);this.o.updateMatrix();this.m.setMatrixAt(i,this.o.matrix)});this.m.instanceMatrix.needsUpdate=true}
}
