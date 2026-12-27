// Gesicht über „Zu zweit“, ohne Browser: Zerlegen, Sammeln und Prüfen fremder Daten
import {zerlege,Sammler,mass,pruefe} from '../js/gesichtfunk.js';
import {N} from '../js/gesichtsform.js';
let ok=0,fehl=0;const chk=(n,b,x='')=>{b?ok++:fehl++;console.log(b?'ok   ':'FEHLT',n,b?'':JSON.stringify(x))};
const jpg=(w,h)=>btoa(String.fromCharCode(255,216,255,224,0,4,1,2,255,192,0,11,8,h>>8,h&255,w>>8,w&255,1,1,17,0,255,217));
const gut=()=>({b:jpg(600,700),pts:{eL:[200,250],eR:[400,250],no:[300,350],mL:[220,450],mR:[380,450],ch:[300,600]},brille:'auto',scan:{echt:true,f:900,q:Array.from({length:N},(_,i)=>[100+i,200+i]),seiten:[{b:jpg(400,500),f:800,q:Array.from({length:N},(_,i)=>[90+i,100+i])}]}});
const T=JSON.stringify(gut()),lang=T+' '.repeat(2e5),L=zerlege(lang,3),S=new Sammler();
chk('Zerlegt in kleine Nachrichten',L.length>5&&L.every(d=>JSON.stringify(d).length<6e4));let r;L.forEach((d,i)=>{const x=S.nimm(d);if(i<L.length-1&&x!==undefined)r='zu früh';else if(i===L.length-1)r=x});chk('Kommt vollständig an',r===lang);
chk('„Nicht zeigen“ kommt als null',S.nimm({k:'bild',n:0})===null);
S.nimm(L[0]);chk('Lücke: nichts Halbes',S.nimm(L[2])===undefined&&L.slice(3).every(d=>S.nimm(d)===undefined));
S.nimm(L[0]);S.nimm(L[1]);const M=zerlege(T,4);chk('Neues Gesicht ersetzt ein angefangenes',S.nimm(M[0])===T);
chk('Zu viel wird abgelehnt',zerlege('x'.repeat(3e6),1).length===0&&S.nimm({nr:1,i:0,n:1e9,t:'x'})===undefined&&S.nimm({nr:1,i:0,n:1,t:'x'.repeat(4e4)})===undefined&&S.nimm({nr:1,i:0,n:1.5,t:'x'})===undefined&&S.nimm({nr:1,i:0,n:1,t:5})===undefined);
chk('Bildgröße aus dem Kopf',mass(Uint8Array.from(atob(jpg(600,700)),c=>c.charCodeAt(0))).join()==='600,700');
const p=pruefe(T);chk('Gutes Gesicht geht durch',p&&p.scan.seiten.length===1&&p.scan.q.length===N&&p.B.w===600);
const mit=f=>{const d=gut();f(d);return pruefe(JSON.stringify(d))};
const schlecht={'kein JSON':pruefe('{'),leer:pruefe('null'),'Riesenbild':mit(d=>d.b=jpg(60000,60000)),'kein Bild':mit(d=>d.b='PHN2Zz4='),'kein Text':mit(d=>d.b={}),'Punkt fehlt':mit(d=>delete d.pts.ch),'Punkt ist Text':mit(d=>d.pts.eL=['1','2']),'Punkt weit weg':mit(d=>d.pts.eL=[1e9,0]),'alle Punkte gleich':mit(d=>{for(const k in d.pts)d.pts[k]=[300,300]})};
for(const k in schlecht)chk('Abgelehnt: '+k,schlecht[k]===null,schlecht[k]);
chk('Kaputter Scan: nur das Frontbild bleibt',mit(d=>d.scan.q.pop())?.scan===undefined&&!!mit(d=>d.scan.q.pop())&&mit(d=>d.scan.f=null)?.scan===undefined);chk('Kaputtes Seitenbild fällt weg',mit(d=>d.scan.seiten[0].b=jpg(9000,9000)).scan.seiten.length===0);chk('Unbekanntes fällt weg',!('x'in mit(d=>d.x=1))&&mit(d=>d.brille='<b>').brille==='auto');
console.log(ok,'ok',fehl,'fehlen');process.exit(fehl?1:0);
