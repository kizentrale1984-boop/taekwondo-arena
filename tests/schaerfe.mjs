// Auflösung: erholt sich nach einem Ruckler, pendelt aber nicht auf einem zu langsamen Gerät
import {neu,schritt,luft} from '../js/schaerfe.js';const O={ab:19,min:.6,faktor:.9};let gut=0;const chk=(n,b)=>{if(!b){console.log('FEHLER',n);process.exitCode=1}else gut++};
const lauf=(last,o,n=900)=>{const z=neu();let r=1,w=0;const v=[];for(let i=0;i<n;i++){const ft=Math.max(16.7,last(i,r)),x=schritt(z,r,ft,i%35>30,o);if(x!==r)w++;r=x;v.push(r)}return{r,w,v}};
let a=lauf(i=>i===20||i===21?30:8,O);chk('Ruckler senkt',a.v[21]<.85);chk('Erholt sich ganz',a.r===1);chk('In der nächsten Pause',a.v[34]===1);
a=lauf((i,r)=>21*r*r,O);chk('Zu langsam: bleibt unten',a.r<1);chk('Zu langsam: wenig Wechsel in 30 Minuten: '+a.w,a.w<16);
a=lauf((i,r)=>22*r*r,{ab:19,min:.85,faktor:.95,geduld:3});chk('Handy: nie unter 85 %',Math.min(...a.v)>=.85);chk('Handy: wenig Wechsel: '+a.w,a.w<16);
a=lauf(()=>9,O);chk('Schnelles Gerät: keine Wechsel',a.w===0);{const geh=(ms,n=60)=>{let r=1,w=0;for(let i=0;i<n;i++){const x=luft(r,ms*r*r,i%5>3);if(x!==r)w++;r=x}return[r,w]};
let b=geh(4);chk('Viel Luft: 130 %',b[0]===1.3&&b[1]===3);b=geh(11.5);chk('Wenig Luft: bleibt bei 100 %',b[0]===1);b=geh(9);chk('Etwas Luft: kein Pendeln',b[0]>1&&b[0]<1.3&&b[1]<3);chk('Karte wird langsamer: wieder runter',luft(1.3,15,false)===1.2&&luft(1,15,false)===1);chk('Mitten im Kampf nie hoch',luft(1,3,false)===1);chk('Ohne Messung nichts ändern',luft(1,0,true)===1&&luft(.8,3,true)===.8)}
console.log(gut,'Prüfungen ok');
