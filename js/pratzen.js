// Pratzentraining, sichtbarer Teil: die Pratze (Schlagkelle mit zwei Lagen) und die Haltung des Trainers. Gleiche Schnittstelle wie js/bretter.js.
import * as T from '../lib/three.min.js';
import {LAGE} from './bretter.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),D=Math.PI/180,X=V(),Y=V(),Z=V(),m4=new T.Matrix4();
const TR=.98,GR=1.62; // Trainer steht so weit hinter der Mitte der Matte; Größe der Pratze gegenüber einer echten, damit man sie am Handy gut erkennt
function bild(){const c=document.createElement('canvas');c.width=192;c.height=256;const g=c.getContext('2d');g.fillStyle='#b3131f';g.fillRect(0,0,192,256);const e=(k,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(96,128,96*k,128*k,0,0,7);g.fill()};e(.98,'#c81a27');e(.74,'#f6f7fb');e(.56,'#12347c');e(.24,'#ffc53d');const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export class Pratzen{
  constructor(scene,pc){this.scene=scene;this.map=bild();const n=pc?40:22,leder=new T.MeshStandardMaterial({color:0x8f0f19,roughness:.5,envMapIntensity:.7}),ziel=new T.MeshStandardMaterial({map:this.map,roughness:.46,envMapIntensity:.7}),griff=new T.MeshStandardMaterial({color:0x14161d,roughness:.8});
    this.g=new T.Group();scene.add(this.g);this.k=new T.Group();this.g.add(this.k);const add=(geo,m)=>{const o=new T.Mesh(geo,m);o.castShadow=true;o.receiveShadow=true;this.k.add(o);return o};
    // Zwei Lagen, die beim Treffer aufeinanderklatschen
    this.lagen=[-1,1].map(s=>{const a=add(new T.SphereGeometry(1,n,n>>1),leder);a.scale.set(.088*GR,.118*GR,.013*GR);a.position.z=s*.016*GR;const b=add(new T.CircleGeometry(1,n),ziel);b.scale.set(.074*GR,.100*GR,1);b.position.z=s*.0285*GR;if(s<0)b.rotation.y=Math.PI;b.castShadow=false;return[a,b]});
    const h=add(new T.CylinderGeometry(.0135,.0155,.17,pc?16:9),griff);h.position.y=.118*GR+.05;this.lage={y:.8,w:0,k:0,x:.78};this.soll={...this.lage};this.stoss=0;this.stossV=0;this.links=false;this.P=V();this.N=V();this.H=V();this.halte={p:V(),S:'R'};this.setz()}
  // Pratze für einen Tritt hinhalten. Beim gedrehten Kopftritt kommt der Fuß von der anderen Seite, dann dreht der Trainer sie mit
  zeige(tech,x,links){const L=LAGE[tech];this.links=links;this.soll={y:L.y,w:L.w?L.w*(links?-1:1):L.k?0:26,k:L.k,x}} // gerade Tritte: leicht zur Kamera gedreht, sonst sieht man nur die Kante
  ruhe(){this.soll={y:.86,w:0,k:0,x:(this.soll.x||.49)+.22}}
  setz(){const L=this.lage,w=L.w*D,k=L.k*D,s=this.stoss*.09;this.N.set(-Math.cos(w)*Math.cos(k),Math.sin(k),Math.sin(w)*Math.cos(k));this.P.set(L.x,L.y,0).addScaledVector(this.N,-s);
    // Griff zeigt zum Trainer, liegt aber immer in der Ebene der Pratze
    const seite=L.w?Math.sign(L.w):this.links?-1:1;const H=this.H.set(.9,-.10,.55*seite);H.addScaledVector(this.N,-H.dot(this.N)).normalize();
    Z.copy(this.N);Y.copy(this.H);X.crossVectors(Y,Z).normalize();this.k.quaternion.setFromRotationMatrix(m4.makeBasis(X,Y,Z));this.k.position.copy(this.P);const z=Math.max(0,this.stoss)*.012*GR;this.lagen.forEach(([a,b],i)=>{const q=i?1:-1;a.position.z=q*(.016*GR-z);b.position.z=q*(.0285*GR-z)});
    // Hand am Griff, auf der Seite, zu der er zeigt (Trainer schaut zum Spieler: links ist +z)
    this.halte.p.copy(this.P).addScaledVector(this.H,.118*GR+.075);if(Math.abs(this.H.z)>.12)this.halte.S=this.H.z>0?'L':'R'}
  trainer(f){return{...f,x:TR,z:0,vx:0,vz:0,face:Math.PI,act:'idle',tech:null,moving:0,st:100}}
  // Punkt, den der Fuß trifft
  punkt(tief=0,out=V()){return out.copy(this.P).addScaledVector(this.N,.02*GR-tief*.55)}
  triff(kraft=1){this.stossV+=15*kraft}
  update(dt){if(dt<=0)return;const e=1-Math.exp(-dt*13),L=this.lage;for(const k in L)L[k]+=(this.soll[k]-L[k])*e;let r=dt;while(r>1e-5){const h=Math.min(r,1/120);r-=h;this.stossV+=(-260*this.stoss-17*this.stossV)*h;this.stoss+=this.stossV*h}this.setz()}
  fort(){this.scene.remove(this.g);const m=new Set;this.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();m.add(o.material)}});m.forEach(x=>x.dispose());this.map.dispose()}
}
