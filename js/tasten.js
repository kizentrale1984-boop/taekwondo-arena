// Touch-Steuerung einstellen: Größe und Platz von Steuerkreis und Knöpfen.
// Gemerkt wird die Mitte jedes Teils als Anteil der Bildschirmgröße. So passt die Anordnung auch auf andere Bildschirme.
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const GROESSE={klein:.86,normal:1,gross:1.18};
let G,edit=false,probe=null; // probe: Anordnung, die gerade ausprobiert wird
const teile=()=>[$('stick'),...$('pads').children],stand=()=>edit?probe:G.cfg.tasten||{};
// Überlappen sich zwei Teile spürbar (mehr als ein Fünftel des kleineren)?
const eng=(a,b)=>{const w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);return w>0&&h>0&&w*h>.2*Math.min(a.width*a.height,b.width*b.height)};
export const frei=()=>{const R=teile().map(e=>e.getBoundingClientRect());for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++)if(eng(R[i],R[j]))return false;return true};
const setzen=(e,p)=>{e.style.translate='';if(!p)return;const r=e.getBoundingClientRect(),m=4,w=r.width/2+m,h=r.height/2+m,x=clamp(p[0]*innerWidth,w,innerWidth-w),y=clamp(p[1]*innerHeight,h,innerHeight-h);e.style.translate=`${x-r.left-r.width/2}px ${y-r.top-r.height/2}px`};
export function layout(){const T=$('touch'),s=stand();T.style.setProperty('--tg',GROESSE[s.gr]||1);if(!$('pads').getBoundingClientRect().width)return;for(const e of teile())setzen(e,s.pos?.[e.dataset.k]);
  // passt die gemerkte Anordnung nicht auf diesen Bildschirm, gilt hier die Standardanordnung
  if(!edit&&s.pos&&!frei())for(const e of teile())setzen(e,null)}
export function init(g){G=g;new ResizeObserver(layout).observe($('pads'));addEventListener('resize',layout);
  let z=null;const T=$('touch'),mitte=e=>{const r=e.getBoundingClientRect();return[(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight]};
  T.addEventListener('pointerdown',e=>{if(!edit)return;e.stopPropagation();e.preventDefault();const t=e.target.closest('#stick,#pads button');if(!t||z)return;const L=t.id==='stick'||einzeln?[t]:[...$('pads').children];document.querySelector('.anl')?.classList.add('weg');z={id:e.pointerId,x:e.clientX,y:e.clientY,L:L.map(k=>[k,mitte(k)]),alt:{...probe.pos}};try{T.setPointerCapture(e.pointerId)}catch{}L.forEach(k=>k.classList.add('zieh'))},true);
  T.addEventListener('pointermove',e=>{if(!edit||z?.id!==e.pointerId)return;e.stopPropagation();let dx=(e.clientX-z.x)/innerWidth,dy=(e.clientY-z.y)/innerHeight;
    // die ganze Gruppe bleibt zusammen am Rand stehen
    for(const[k,p]of z.L){const r=k.getBoundingClientRect(),w=(r.width/2+4)/innerWidth,h=(r.height/2+4)/innerHeight;dx=clamp(dx,w-p[0],1-w-p[0]);dy=clamp(dy,h-p[1],1-h-p[1])}
    probe.pos??={};for(const[k,p]of z.L){probe.pos[k.dataset.k]=[p[0]+dx,p[1]+dy];setzen(k,probe.pos[k.dataset.k])}T.classList.toggle('eng',!frei())},true);
  const up=e=>{if(!edit||z?.id!==e.pointerId)return;e.stopPropagation();document.querySelector('.anl')?.classList.remove('weg');z.L.forEach(([k])=>k.classList.remove('zieh'));if(!frei()){probe.pos=z.alt;layout()}T.classList.remove('eng');z=null};T.addEventListener('pointerup',up,true);T.addEventListener('pointercancel',up,true)}
let einzeln=false;
// Leiste beim Anordnen: lässt sich wegschieben und einklappen, damit kein Knopf dahinter gefangen bleibt. Platz als Mitte in Anteilen des Bildschirms
let lPos=null,lZu=false;
const lSetzen=()=>{const L=document.querySelector('.anl');if(!L||!lPos)return;const w=L.offsetWidth/2+4,h=L.offsetHeight/2+4;L.style.transform='none';L.style.left=clamp(lPos[0]*innerWidth,w,innerWidth-w)-w+4+'px';L.style.top=clamp(lPos[1]*innerHeight,h,innerHeight-h)-h+4+'px'};
let lZug=null;
export function leiste(L){lSetzen();L.addEventListener('pointerdown',e=>{if(lZug)return;const r=L.getBoundingClientRect();lZug={L,id:e.pointerId,x:e.clientX,y:e.clientY,m:[r.left+r.width/2,r.top+r.height/2],zog:false}})}
addEventListener('resize',()=>edit&&lSetzen());
addEventListener('pointermove',e=>{const s=lZug;if(s?.id!==e.pointerId)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;if(!s.zog&&Math.hypot(dx,dy)<8)return;if(!s.zog){s.zog=true;try{s.L.setPointerCapture(e.pointerId)}catch{}}lPos=[(s.m[0]+dx)/innerWidth,(s.m[1]+dy)/innerHeight];lSetzen()});
// nach dem Ziehen darf der Knopf unter dem Finger nicht auslösen
const lAus=e=>{const s=lZug;if(s?.id!==e.pointerId)return;lZug=null;if(!s.zog)return;const stop=c=>{c.stopPropagation();c.preventDefault()};s.L.addEventListener('click',stop,true);const los=()=>{s.L.removeEventListener('click',stop,true);removeEventListener('pointerdown',los,true)};addEventListener('pointerdown',los,true);setTimeout(los,60)};
addEventListener('pointerup',lAus);addEventListener('pointercancel',lAus);
export const anordnen={
  klappe(){lZu=!lZu},istZu:()=>lZu,
  start(){const t=G.cfg.tasten||{};probe={gr:t.gr,pos:t.pos?structuredClone(t.pos):undefined};edit=true;einzeln=false;lPos=null;lZu=false;$('hud').className='anord';$('touch').classList.remove('hide');layout()},
  einzeln(v){einzeln=v},istEinzeln:()=>einzeln,groesse(v){probe.gr=v;layout();if(!frei()){probe.pos=undefined;layout()}},gr:()=>probe.gr||'normal',
  zurueck(){probe={};layout()},
  ende(sichern){if(sichern){G.cfg.tasten={gr:probe.gr,pos:probe.pos&&Object.keys(probe.pos).length?probe.pos:undefined};G.save()}edit=false;probe=null;$('hud').className='hide';$('touch').classList.add('hide')}};
export const amAnordnen=()=>edit;
