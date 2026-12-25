// Grafikstufe wählen: -1 Sehr niedrig, 0 Niedrig, 1 Mittel, 2 Hoch, 3 Ultra. Läuft vor allem anderen, damit gleich die richtigen Figuren geladen werden.
// „Auto“ am Handy: erst schätzen, dann beim ersten Start echt messen (G.eichen in js/main.js) und das Ergebnis nur auf diesem Gerät merken ('tkd-auto').
// Gemerkt wird: s Stufe, max höchste erlaubte Stufe (sinkt, sobald es im Kampf ruckelt, damit nichts hin und her springt), test Zahl der Messungen, res Auflösung
(()=>{const W=globalThis,FACH='tkd-auto',MAX=3;
const lies=()=>{try{const a=JSON.parse(localStorage.getItem(FACH)||'null');return a&&a.v===1&&a.s>=-1&&a.s<=2?a:null}catch{return null}};
// true nur, wenn es wirklich gespeichert ist: Sonst würde das Spiel sich endlos neu laden
const merke=a=>{try{const t=JSON.stringify(a);localStorage.setItem(FACH,t);return localStorage.getItem(FACH)===t}catch{return false}};
const S=W.STUFE={
  // Erste Schätzung aus Kernen, Speicher (6 GB melden sich im Browser meist als 4, iPhones gar nicht) und Name des Grafikchips
  schaetze({kerne=4,ram,gpu=''}){if(/mali-(4|t|(g31|g5[12])(?!\d))|adreno[^\d]*([345]\d\d|6[01]\d)|powervr|sgx/i.test(gpu)||kerne<=4&&ram<=3||ram<=2)return -1;if(ram===undefined)return kerne>=6||/apple/i.test(gpu)?1:0;return kerne>=8&&ram>=6?1:0},
  // ms: gemessene Zeit für ein ganzes Bild auf Stufe s. „Hoch“ kostet am Handy rund doppelt so viel wie „Mittel“, darum die strenge Grenze nach oben
  urteil(s,ms){if(s>=2)return ms>13?1:2;if(s===1)return ms>34?-1:ms>19?0:ms<6?2:1;if(s===0)return ms>18?-1:ms<8?1:0;return ms<5?0:-1},
  lies,merke,vergiss(){try{localStorage.removeItem(FACH)}catch{}},
  // Messung eintragen, liefert die neue Stufe oder null, wenn sie nicht gemerkt werden kann
  gemessen(s,ms){const a=lies()||{v:1,s,max:2,test:0};let n=Math.min(a.max,S.urteil(s,ms));if(n<s)a.max=n;a.test=n===s||n<s?MAX:a.test+1;a.s=n;a.res=1;return merke(a)?n:null},
  // Im Kampf hat es trotz kleinster Auflösung geruckelt: eine Stufe tiefer, ab dem nächsten Laden
  tiefer(s){const n=Math.max(-1,s-1);return merke({v:1,s:n,max:n,test:MAX,res:1})},
  aufloesung(r){const a=lies();if(a&&a.res!==r){a.res=Math.max(.7,Math.min(1,r));merke(a)}},
  offen(){const a=lies();return!!a&&a.test<MAX},wert:2,auto:false,leicht:false};
if(typeof document==='undefined')return;
const chip=()=>{try{const g=document.createElement('canvas').getContext('webgl2'),x=g.getExtension('WEBGL_debug_renderer_info'),n=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER));g.getExtension('WEBGL_lose_context')?.loseContext();return n}catch{return''}};
let c={};try{c=JSON.parse(localStorage.getItem('tkd-cfg')||'{}')}catch{}
const q=new URLSearchParams(location.search),wahl=c.quality??'auto',touch=matchMedia('(pointer:coarse)').matches;
if(q.has('q'))S.wert=+q.get('q');else if(wahl!=='auto')S.wert=+wahl;else{S.auto=true;
  if(!touch)S.wert=2;else{let a=lies();if(!a){a={v:1,s:S.schaetze({kerne:navigator.hardwareConcurrency,ram:navigator.deviceMemory,gpu:chip()}),max:2,test:0,res:1};merke(a)}S.wert=a.s;S.res=a.res}}
S.leicht=S.wert<0})();
