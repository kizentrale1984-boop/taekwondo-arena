// Ergebnis als Bild teilen. Das Bild entsteht nur auf diesem Gerät; verschickt wird es erst, wenn man selbst im Teilen-Menü des Geräts ein Ziel wählt.
const W=1080,H=1350,F='"Bahnschrift","Roboto Condensed","Arial Narrow","Helvetica Neue",system-ui,sans-serif';
const logo=()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='data/verein.webp'});
// Schrift so verkleinern, dass sie in die Breite passt
const text=(g,t,x,y,px,max,stil='800 italic')=>{for(;px>18;px-=2){g.font=`${stil} ${px}px ${F}`;if(g.measureText(t).width<=max)break}g.fillText(t,x,y);return px};
export async function malen(foto,{titel,zeile,unter,name,medaille}){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(foto,0,0,W,H);
  let v=g.createLinearGradient(0,0,0,330);v.addColorStop(0,'#04102ef2');v.addColorStop(.6,'#071a49a0');v.addColorStop(1,'#071a4900');g.fillStyle=v;g.fillRect(0,0,W,330);
  v=g.createLinearGradient(0,H-560,0,H);v.addColorStop(0,'#04102e00');v.addColorStop(.42,'#04102ed8');v.addColorStop(1,'#04102e');g.fillStyle=v;g.fillRect(0,H-560,W,560);
  const l=await logo();if(l){const h=150,w=h*l.width/l.height;g.drawImage(l,W-w-48,42,w,h)}
  g.textBaseline='alphabetic';g.textAlign='left';g.shadowColor='#0009';g.shadowBlur=14;g.font=`800 italic 104px ${F}`;g.fillStyle='#f2f6ff';g.fillText('KICK',48,136);const kw=g.measureText('KICK').width;g.fillStyle='#ffc53d';g.fillText('TAL',48+kw,136);
  g.font=`700 27px ${F}`;g.fillStyle='#cfe0ff';g.fillText('TG NETTETAL TAEKWONDO',52,182);
  g.fillStyle='#ffc53d';g.fillRect(48,H-352,120,8);let x=48;
  if(medaille){const M=[0,['#e9b27e','#8a4f22'],['#ffffff','#8d97a8'],['#ffe690','#d29411']][medaille],q=g.createLinearGradient(48,H-310,178,H-180);q.addColorStop(0,M[0]);q.addColorStop(1,M[1]);g.fillStyle=q;g.beginPath();g.arc(113,H-238,64,0,7);g.fill();g.lineWidth=9;g.strokeStyle='#ffffff66';g.beginPath();g.arc(113,H-238,52,0,7);g.stroke();x=206}
  if(name){g.fillStyle='#8fb9ff';text(g,name,x,H-300,40,W-x-48,'700')}
  g.fillStyle='#fff';text(g,titel,x,H-206,104,W-x-48);g.fillStyle='#ffcf5a';text(g,zeile,x,H-146,46,W-x-48,'700');
  if(unter){g.fillStyle='#cdd6e8';text(g,unter,48,H-98,34,W-96,'500')}
  g.fillStyle='#fff';text(g,'Taekwondo ausprobieren: www.tg-nettetal.de',48,H-42,32,W-96,'600');return c}
export const alsDatei=c=>new Promise((r,x)=>c.toBlob(b=>b?r(new File([b],'kicktal.jpg',{type:'image/jpeg'})):x(new Error('Bild leer')),'image/jpeg',.9));
export const kannTeilen=f=>{try{return!!navigator.canShare?.({files:[f]})}catch{return false}};
export const teilen=(f,t)=>navigator.share({files:[f],text:t});
export const FORMAT=[W,H];
