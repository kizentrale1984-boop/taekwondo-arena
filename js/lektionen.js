// Training mit Trainer: kurze Lektionen. dummy = Verhalten des Übungspartners, ok = zählt dieses Ereignis?
import {noInput} from './combat.js';
const steht=m=>{const i=noInput();if(m.dist()>2.6)i.mx=1;return i};
// greift in ruhigem Takt an und hält dafür den passenden Abstand
const greift=(techs,every=140,range=1.75)=>m=>{const i=noInput(),d=m.dist();i.mx=d>range+.15?1:d<range-.25?-1:0;if(m.frame%every===0&&d<range+.45)i.tech=techs[(m.frame/every|0)%techs.length];return i};
const blockt=m=>{const i=steht(m);i.block=m.f[0].act!=='idle'||m.dist()<1.9;return i};
// lässt sich von einer Finte täuschen: blockt kurz nach jeder Ausholbewegung, danach ist er offen
const nervoes=m=>{const i=steht(m),o=m.f[0];if((o.act==='feint'||o.act==='attack')&&o.t<9)m.nv=22;if(m.nv>0){m.nv--;i.block=m.nv>9}return i};
const mein=(e,t)=>e.type==='hit'&&e.who===0&&(!t||e.tech===t);
export const LESSONS=[
 {id:'abstand',name:'Der richtige Abstand',n:3,text:'Geh vor, bis der Bogen auf der Matte grün ist. Dann triff mit Dollyo Chagi.',dummy:steht,ok:e=>mein(e,'dollyo')},
 {id:'block',name:'Blocken',n:3,text:'Er greift ruhig an. Halte den Block, sobald er ausholt.',dummy:greift(['dollyo','ap']),ok:e=>e.type==='block'&&e.who===0},
 {id:'konter',name:'Der Konter',n:2,text:'Erst blocken, dann sofort treten. Nach dem Block ist dein Tritt schneller.',dummy:greift(['dollyo','ap'],150),ok:e=>mein(e)&&e.counter},
 {id:'perfekt',name:'Der perfekte Block',n:2,text:'Drück den Block erst im letzten Moment, kurz bevor sein Fuß ankommt.',dummy:greift(['dollyo'],130),ok:e=>e.type==='block'&&e.who===0&&e.perfect},
 {id:'lehnen',name:'Kopftritten ausweichen',n:2,text:'Er tritt zum Kopf. Drück Ausweichen ohne Richtung, dann geht der Tritt vorbei.',dummy:greift(['dollyoH'],150,1.7),ok:(e,m)=>e.type==='evade'&&e.who===0&&m.f[0].act==='lean'},
 {id:'seite',name:'Zur Seite weg',n:2,text:'Er tritt gerade. Drück Ausweichen mit hoch oder runter, dann trittst du aus der Linie.',dummy:greift(['yop','ap'],150,1.7),ok:(e,m)=>e.type==='evade'&&e.who===0&&m.f[0].act==='side'},
 {id:'naeryo',name:'Die Deckung brechen',n:2,text:'Er blockt alles. Naeryo Chagi geht von oben durch die Deckung.',dummy:blockt,ok:e=>mein(e,'naeryo')},
 {id:'finte',name:'Täuschen',n:2,text:'Mach eine Finte und tritt direkt danach. Er blockt zu früh und ist dann offen.',dummy:nervoes,ok:(e,m)=>{if(e.type==='feint'&&e.who===0)m.fi=m.frame;return mein(e)&&m.frame-(m.fi??-999)<75}},
 {id:'kombi',name:'Kombinationen',n:2,text:'Triff sauber und drück sofort eine andere Technik.',dummy:steht,ok:e=>e.type==='combo'&&e.who===0},
];
