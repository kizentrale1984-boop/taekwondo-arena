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
  T.addEventListener('pointerdown',e=>{if(!edit)return;e.stopPropagation();e.preventDefault();const t=e.target.closest('#stick,#pads button');if(!t||z)return;const L=t.id==='stick'||einzeln?[t]:[...$('pads').children];z={id:e.pointerId,x:e.clientX,y:e.clientY,L:L.map(k=>[k,mitte(k)]),alt:{...probe.pos}};try{T.setPointerCapture(e.pointerId)}catch{}L.forEach(k=>k.classList.add('zieh'))},true);
  T.addEventListener('pointermove',e=>{if(!edit||z?.id!==e.pointerId)return;e.stopPropagation();let dx=(e.clientX-z.x)/innerWidth,dy=(e.clientY-z.y)/innerHeight;
    // die ganze Gruppe bleibt zusammen am Rand stehen
    for(const[k,p]of z.L){const r=k.getBoundingClientRect(),w=(r.width/2+4)/innerWidth,h=(r.height/2+4)/innerHeight;dx=clamp(dx,w-p[0],1-w-p[0]);dy=clamp(dy,h-p[1],1-h-p[1])}
    probe.pos??={};for(const[k,p]of z.L){probe.pos[k.dataset.k]=[p[0]+dx,p[1]+dy];setzen(k,probe.pos[k.dataset.k])}T.classList.toggle('eng',!frei())},true);
  const up=e=>{if(!edit||z?.id!==e.pointerId)return;e.stopPropagation();z.L.forEach(([k])=>k.classList.remove('zieh'));if(!frei()){probe.pos=z.alt;layout()}T.classList.remove('eng');z=null};T.addEventListener('pointerup',up,true);T.addEventListener('pointercancel',up,true)}
let einzeln=false;
export const anordnen={
  start(){const t=G.cfg.tasten||{};probe={gr:t.gr,pos:t.pos?structuredClone(t.pos):undefined};edit=true;einzeln=false;$('hud').className='anord';$('touch').classList.remove('hide');layout()},
  einzeln(v){einzeln=v},istEinzeln:()=>einzeln,groesse(v){probe.gr=v;layout();if(!frei()){probe.pos=undefined;layout()}},gr:()=>probe.gr||'normal',
  zurueck(){probe={};layout()},
  ende(sichern){if(sichern){G.cfg.tasten={gr:probe.gr,pos:probe.pos&&Object.keys(probe.pos).length?probe.pos:undefined};G.save()}edit=false;probe=null;$('hud').className='hide';$('touch').classList.add('hide')}};
export const amAnordnen=()=>edit;
