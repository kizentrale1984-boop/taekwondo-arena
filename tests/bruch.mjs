// Bruchtest ohne Grafik: node tests/bruch.mjs. Prüft Ablauf, Wertung und ob die Stufen für verschieden gute Spieler passen
import {Bruch,STUFEN,merke,POOL} from '../js/bruch.js';import {TECH} from '../js/combat.js';
let ok=0,bad=0;const chk=(n,c,x='')=>{c?ok++:bad++;console.log(c?'ok   ':'FEHLT',n,c?'':x)};
let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,norm=()=>Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.283*r());
// Spieler zielt auf die Mitte und drückt um sig Sekunden daneben, braucht nach dem Erscheinen kurz zum Lesen
function spiel(st,sig,lesen=.35){const b=new Bruch(st,r);let k=0,f=null,t=0,plan=null;while(b.z!=='ende'&&t++<60*240){
    if(f&&++f.t>=f.dur)f=null;
    if(b.z==='ziel'){if(plan===null&&b.t>lesen){const w=b.d>0?-b.x:b.x,zeit=(w<0?w+2+0:w)/b.tempo;plan=b.t+Math.max(0,(w<0?(1-Math.abs(b.x)+1)/b.tempo:zeit)+norm()*sig)}if(plan!==null&&b.t>=plan){const T=TECH[b.tech];if(b.tritt(b.tech))f={t:0,w:T.w,dur:T.w+T.a+T.r};plan=null}}
    if(f&&b.z==='tritt'&&f.t>f.w)b.treffer();b.step(1/60,!f);b.ereignisse()}return b}
const mittel=(st,sig,n=300)=>{let B=0,M=0,g=0,P=0,T=0;for(let i=0;i<n;i++){const b=spiel(st,sig);B+=b.n;M+=b.medaille;g+=b.geschafft?1:0;P+=b.perfekt}return{bretter:B/n,medaille:M/n,geschafft:g/n,perfekt:P/n}};
const E={};for(const st in STUFEN)for(const[n,sig]of[['Anfänger',.16],['geübt',.085],['stark',.045]]){E[st+n]=mittel(st,sig);console.log(st.padEnd(7),n.padEnd(9),Object.entries(E[st+n]).map(([k,v])=>k+' '+v.toFixed(2)).join('  '))}
chk('Ein Brett: Anfänger schaffen es meistens',E['brettAnfänger'].geschafft>.55,E['brettAnfänger'].geschafft);
chk('Mehrere Bretter ist schwerer als Ein Brett',E['stapelgeübt'].geschafft<E['brettgeübt'].geschafft+.001);
chk('Mehrere Bretter: Geübte schaffen es oft, Anfänger selten',E['stapelgeübt'].geschafft>.35&&E['stapelAnfänger'].geschafft<.6,JSON.stringify([E['stapelgeübt'],E['stapelAnfänger']]));
chk('Serie: Anfänger unter Gold, Starke über Silber',E['serieAnfänger'].medaille<2.2&&E['seriestark'].medaille>2,JSON.stringify([E['serieAnfänger'],E['seriestark']]));
{const b=new Bruch('brett',r);b.step(1,true);b.step(1/60);chk('Falscher Tritt kostet nichts',b.tritt('huryeo')===null&&b.leben===3&&b.ereignisse().some(e=>e.type==='falsch'));b.x=0;b.tritt('ap');b.treffer();chk('Mitte = Durchbruch und perfekt',b.n===1&&b.perfekt===1);
 for(let i=0;i<120;i++)b.step(1/60);chk('Danach kommt der nächste Tritt',b.tech==='dollyo'&&b.i===1);b.x=1;b.tritt('dollyo');b.treffer();chk('Ganz daneben: Brett hält, ein Versuch weniger',b.n===1&&b.leben===2);for(let i=0;i<120;i++)b.step(1/60);chk('Gleiches Brett noch einmal',b.tech==='dollyo'&&b.i===1)}
{const b=new Bruch('stapel',r);b.i=4;b.neu(true);b.zu('ziel');b.x=b.feld+.12;b.tritt(b.tech);b.treffer();chk('Knapp daneben: nur ein Teil der fünf Bretter bricht',b.n>0&&b.n<5&&!b.alle,b.n)}
{const b=new Bruch('serie',r);for(let i=0;i<600;i++)b.step(1/60);chk('Uhr startet erst mit dem ersten Tritt',b.rest===45);b.x=1;b.tritt(b.tech);b.treffer();for(let i=0;i<60*46;i++)b.step(1/60);chk('Serie endet mit der Uhr',b.z==='ende'&&b.rest===0)}
{const c={},b={stufe:'serie',n:9,medaille:1};chk('Rekord wird gemerkt',merke(c,b)&&!merke(c,{...b,n:7})&&merke(c,{...b,n:10})&&c.bruch.serie.n===10)}
chk('Alle Tritte gibt es in der Kampflogik',POOL.every(k=>TECH[k]));console.log(ok,'ok,',bad,'fehlen');process.exit(bad?1:0);
