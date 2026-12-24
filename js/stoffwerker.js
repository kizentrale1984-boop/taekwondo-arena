// Hintergrund-Rechner für den Stoff: bekommt Knochenstellungen, schickt die Verschiebung des Stoffs zurück.
import {Kern} from './stoffkern.js';
const L=new Map();
onmessage=({data:q})=>{if(q.neu)L.set(q.id,new Kern(q.neu));else if(q.weg)L.delete(q.id);else{const k=L.get(q.id);if(!k)return;k.step(q.B,q.I,q.dt,q.fresh,q.it,q.hz);const D=q.D;D.set(k.data);postMessage({id:q.id,gen:q.gen,B:q.B,D},[q.B.buffer,D.buffer])}};
postMessage({bereit:true});
