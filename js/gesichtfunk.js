// „Zu zweit“: das eigene Gesicht aufs andere Handy bringen, nur mit Zustimmung (Seiten dazu in js/zweiseiten.js). Es geht in Stücken über die direkte Verbindung.
// Der Empfänger hält es nur im Arbeitsspeicher, nie im Browser-Speicher. Was ankommt, stammt von einem fremden Gerät und wird darum streng geprüft.
import {N} from './gesichtsform.js';
const STUECK=3e4,VIEL=80,KANTE=800,PKT=['eL','eR','no','mL','mR','ch'],r1=v=>Math.round(v*10)/10,paar=p=>[r1(p[0]),r1(p[1])];
const leinwand=F=>{if(F.canvas)return F.canvas;const c=document.createElement('canvas');c.width=F.w;c.height=F.h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(F.data),F.w,F.h),0,0);return c};
const jpg=F=>leinwand(F).toDataURL('image/jpeg',.92).split(',')[1];
// Gespeichertes Gesicht (G.faces[0]) in Nachrichten zerlegen
export function stuecke(F,nr){const s=F.scan,t=JSON.stringify({b:jpg(F),pts:Object.fromEntries(PKT.map(k=>[k,paar(F.pts[k])])),brille:F.brille||'auto',...(s?.q?{scan:{echt:!!s.echt,f:r1(s.f),q:s.q.map(paar),seiten:(s.seiten||[]).slice(0,2).map(a=>({b:jpg(a),f:r1(a.f),q:a.q.map(paar)}))}}:{})});return zerlege(t,nr)}
export function zerlege(t,nr){const n=Math.ceil(t.length/STUECK);return n>VIEL?[]:Array.from({length:n},(_,i)=>({k:'bild',nr,i,n,t:t.slice(i*STUECK,(i+1)*STUECK)}))}
// Stücke sammeln. Ergebnis: undefined = noch nicht fertig, null = kein Gesicht, sonst der ganze Text
export class Sammler{nimm(d){if(d.n===0){this.T=null;return null}if(!Number.isInteger(d.n)||d.n<0||d.n>VIEL||typeof d.t!=='string'||d.t.length>STUECK){this.T=null;return}if(d.i===0){this.T=[];this.nr=d.nr;this.n=d.n}if(!this.T||d.nr!==this.nr||d.n!==this.n||d.i!==this.T.length)return;this.T.push(d.t);if(this.T.length<this.n)return;const t=this.T.join('');this.T=null;return t}}
// Größe aus dem JPEG-Kopf lesen, bevor der Browser es auspackt: Ein winziges Bild könnte sich sonst riesig aufblasen
export function mass(u){if(u[0]!==255||u[1]!==216)return null;for(let i=2;i+9<u.length;){if(u[i]!==255)return null;const m=u[i+1];if(m===255){i++;continue}if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC)return[u[i+7]<<8|u[i+8],u[i+5]<<8|u[i+6]];const l=u[i+2]<<8|u[i+3];if(l<2)return null;i+=2+l}return null}
const punkt=(p,w,h)=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>-w&&p[0]<2*w&&p[1]>-h&&p[1]<2*h?[p[0],p[1]]:null;
const bytes=b=>{if(typeof b!=='string')return null;let u;try{u=Uint8Array.from(atob(b),c=>c.charCodeAt(0))}catch{return null}const m=mass(u);return m&&m[0]>=32&&m[1]>=32&&m[0]<=KANTE&&m[1]<=KANTE?{u,w:m[0],h:m[1]}:null};
const netz=(a,B)=>{if(!Array.isArray(a?.q)||a.q.length!==N||!Number.isFinite(a.f)||a.f<50||a.f>2e4)return null;const q=a.q.map(p=>punkt(p,B.w,B.h));return q.every(Boolean)?{f:a.f,q}:null};
// Nur Bekanntes durchlassen. null, wenn das Gesicht unbrauchbar ist. Ist nur der Scan-Teil kaputt, bleibt das Frontbild
export function pruefe(t){let d;try{d=JSON.parse(t)}catch{return null}const B=bytes(d?.b);if(!B)return null;const pts={};for(const k of PKT)if(!(pts[k]=punkt(d.pts?.[k],B.w,B.h)))return null;
  const mx=(pts.eL[0]+pts.eR[0])/2,my=(pts.eL[1]+pts.eR[1])/2;if(Math.hypot(pts.eR[0]-pts.eL[0],pts.eR[1]-pts.eL[1])<B.w*.08||Math.hypot(pts.ch[0]-mx,pts.ch[1]-my)<B.h*.12)return null;
  const o={B,pts,brille:['auto','keine','3d'].includes(d.brille)?d.brille:'auto'},v=d.scan&&netz(d.scan,B);
  if(v)o.scan={echt:!!d.scan.echt,...v,seiten:(Array.isArray(d.scan.seiten)?d.scan.seiten:[]).slice(0,2).map(a=>{const S=bytes(a?.b),n=S&&netz(a,S);return n&&{B:S,...n}}).filter(Boolean)};return o}
const male=async B=>{const b=await createImageBitmap(new Blob([B.u],{type:'image/jpeg'})),c=document.createElement('canvas');c.width=b.width;c.height=b.height;c.getContext('2d',{willReadFrequently:true}).drawImage(b,0,0);b.close();return c};
// Fertiges Gesicht in derselben Form wie G.faces
export async function lade(t){const d=pruefe(t);if(!d)return null;const F={canvas:await male(d.B),pts:d.pts,brille:d.brille};if(d.scan)F.scan={echt:d.scan.echt,f:d.scan.f,q:d.scan.q,seiten:await Promise.all(d.scan.seiten.map(async a=>({canvas:await male(a.B),f:a.f,q:a.q})))};return F}
