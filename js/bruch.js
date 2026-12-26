// Bruchtest: Ablauf und Wertung. Reine Logik ohne Grafik, darum mit Node prüfbar (tests/bruch.mjs). Die Kampfregeln in js/combat.js bleiben unberührt.
// Ein Zeiger läuft hin und her (-1 bis 1). Wer im grünen Feld tritt, trifft mit voller Kraft; außerhalb brechen nur einige oder keine Bretter.
export const STUFEN={
  brett:{name:'Ein Brett',text:'Sechs Bretter, sechs verschiedene Tritte. Drei Versuche. Gut zum Kennenlernen.',leben:3,plan:[['ap',1],['dollyo',1],['yop',1],['naeryo',1],['dollyoH',1],['dwit',1]],feld:i=>.34-.012*i,tempo:i=>1.7+.08*i},
  stapel:{name:'Mehrere Bretter',text:'Erst eins, dann zwei, am Ende fünf auf einmal. Das grüne Feld wird immer schmaler.',leben:3,plan:[1,2,3,4,5].map(n=>[null,n]),feld:i=>.27-.043*i,tempo:i=>2+.2*i},
  serie:{name:'Serie auf Zeit',text:'45 Sekunden. So viele Bretter, wie du schaffst. Mit jedem Brett wird es schneller.',zeit:45,feld:i=>Math.max(.17,.30-.006*i),tempo:i=>Math.min(3.2,2.1+.05*i)}};
export const POOL=['ap','dollyo','yop','naeryo','dollyoH','dwit','huryeo'];
export const MEDAILLE=['','Bronze','Silber','Gold'];
export const SERIE=[10,17,24];
export class Bruch{
  // folge: feste Reihenfolge der Tritte (Vereinsmeisterschaft), damit alle dieselbe Aufgabe haben
  constructor(stufe,r=Math.random,folge=null){this.stufe=stufe;this.plan0=folge;this.S=stufe.pruef?stufe:STUFEN[stufe];this.r=r;this.i=0;this.leben=this.S.leben??0;this.rest=this.S.zeit??0;this.n=0;this.perfekt=0;this.fehler=0;this.folge=0;this.beste=0;this.uhr=false;this.ev=[];this.neu(true)}
  emit(type,d={}){this.ev.push({type,...d})}
  ereignisse(){const e=this.ev;this.ev=[];return e}
  neu(anders){const p=this.S.plan?.[this.i];if(anders){let t=p?.[0]||this.plan0?.[this.i];while(!t||(!p?.[0]&&!this.plan0&&t===this.tech))t=POOL[this.r()*POOL.length|0];this.tech=t}this.bretter=p?.[1]??1;this.feld=this.S.feld(this.i);this.tempo=this.S.tempo(this.i);this.x=(this.plan0?this.i%2:this.r()<.5)?-1:1;this.d=-this.x;this.zu('wechsel');this.emit('neu',{tech:this.tech,n:this.bretter})}
  zu(z){this.z=z;this.t=0}
  // Tritt gedrückt. Liefert die Technik, wenn getreten wird, sonst null
  tritt(tech){if(this.z!=='ziel'||!tech)return null;if(tech!==this.tech){this.emit('falsch',{tech});return null}
    this.uhr=true;const e=Math.abs(this.x),g=e<=this.feld?1:Math.max(0,1-(e-this.feld)/.5);this.kraft=g;this.gut=g===1?this.bretter:Math.min(this.bretter-1,Math.floor(this.bretter*g));this.genau=e<=this.feld*.34;this.zu('tritt');return tech}
  // Fuß ist am Brett
  treffer(){if(this.z!=='tritt'||this.t<0)return;const alle=this.gut>=this.bretter;this.n+=this.gut;if(alle){this.folge++;this.beste=Math.max(this.beste,this.folge);if(this.genau){this.perfekt++;if(this.S.zeit)this.rest+=1}}else{this.folge=0;this.fehler++;if(this.S.leben)this.leben--}
    this.emit('bruch',{n:this.gut,von:this.bretter,alle,genau:alle&&this.genau,tech:this.tech,kraft:this.kraft});this.alle=alle;this.zu('danach')}
  // bereit: Figur steht wieder. dt in Sekunden
  step(dt,bereit=true){this.t+=dt;if(this.uhr&&this.S.zeit&&this.z!=='ende'){this.rest=Math.max(0,this.rest-dt)}
    if(this.z==='wechsel'){if(this.t>(this.S.zeit?.22:.75)&&bereit)this.zu('ziel')}
    if(this.z==='ziel'){this.x+=this.d*this.tempo*dt;if(this.x>1){this.x=2-this.x;this.d=-1}else if(this.x<-1){this.x=-2-this.x;this.d=1}}
    const aus=this.S.zeit&&this.rest<=0;
    if(this.z==='danach'&&bereit&&this.t>(this.S.zeit?.15:.7)){if(this.S.leben&&this.leben<=0)return this.schluss(false);if(this.alle)this.i++;if(this.S.plan&&this.i>=this.S.plan.length)return this.schluss(true);if(aus)return this.schluss(true);this.neu(this.alle)}
    else if(aus&&(this.z==='ziel'||this.z==='wechsel'))this.schluss(true)}
  schluss(geschafft){this.geschafft=geschafft;this.medaille=this.S.zeit?SERIE.filter(x=>this.n>=x).length:geschafft?Math.max(1,3-this.fehler):0;this.zu('ende');this.emit('ende')}
}
// Rekord merken; liefert true, wenn er neu ist
export function merke(cfg,b){const R=cfg.bruch??={},a=R[b.stufe]||{n:0,m:0},neu=b.n>a.n||b.medaille>a.m;R[b.stufe]={n:Math.max(a.n,b.n),m:Math.max(a.m,b.medaille)};return neu&&b.n>0}
