// Grafikstufe: -1 Sehr niedrig, 0 Niedrig, 1 Mittel, 2 Hoch, 3 Ultra. Läuft vor allem anderen, damit gleich die richtigen Figuren geladen werden.
// „Auto“ entscheidet nur nach Kernen und Speicher: Handy „Mittel“ oder „Niedrig“, PC „Hoch“. Es misst nicht, lädt nicht neu und stellt nichts von selbst um.
// (Eine Messung beim Start gab es am 25.12.2026 kurz. Sie hielt ein gutes Handy für schwach und störte das Laden.)
(()=>{const W=globalThis,S=W.STUFE={auto_(touch,kerne,ram){return touch?((kerne||4)>=8&&(ram||4)>=6?1:0):2},wert:2,auto:false,leicht:false};
if(typeof document==='undefined')return;
let c={};try{c=JSON.parse(localStorage.getItem('tkd-cfg')||'{}');localStorage.removeItem('tkd-auto')}catch{}
const q=new URLSearchParams(location.search),wahl=c.quality??'auto';
if(q.has('q'))S.wert=+q.get('q');else if(wahl!=='auto')S.wert=+wahl;else{S.auto=true;S.wert=S.auto_(matchMedia('(pointer:coarse)').matches,navigator.hardwareConcurrency,navigator.deviceMemory)}
// Notausgang: Kam „Sehr niedrig“ zweimal nicht bis ins Menü, startet das Spiel mit „Niedrig“, statt für immer im Laden zu hängen
const F='tkd-versuch';S.bereit=()=>{try{localStorage.removeItem(F)}catch{}};
if(S.wert<0)try{const n=+localStorage.getItem(F)||0;if(n>1){S.wert=0;S.bereit();c.quality='0';if(!q.has('q'))localStorage.setItem('tkd-cfg',JSON.stringify(c))}else localStorage.setItem(F,n+1)}catch{}
S.leicht=S.wert<0})();
