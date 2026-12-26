// Tondateien holen und auspacken. Der Ton kommt nach den Figuren (js/main.js ruft tonLaden), sonst nimmt er ihnen beim ersten Start die Leitung weg. Ausgepackt wird erst nach dem ersten Tippen.
const base=new URL('../ton/',import.meta.url),lager={};let freigabe;export const darf=new Promise(r=>freigabe=r),tonLaden=()=>freigabe();
export const adresse=n=>new URL(n,base);
export const hole=(n,art='arrayBuffer')=>lager[n]??=darf.then(()=>fetch(adresse(n))).then(r=>{if(!r.ok)throw Error(n);return r[art]()}).catch(e=>{delete lager[n];throw e});
const dekodiere=(c,b)=>new Promise((ok,nein)=>{const p=c.decodeAudioData(b.slice(0),ok,nein);p?.catch?.(()=>{})});
// hz: Abtastrate im Speicher. Publikum braucht keine hohen Töne und liegt darum in halber Rate, das halbiert den Speicher
export const packeAus=async(ac,b,hz=0)=>{if(hz&&hz<ac.sampleRate)try{return await dekodiere(new OfflineAudioContext(1,1,hz),b)}catch{}return dekodiere(ac,b)};
// Vorlauf des MP3-Formats: je nach Browser fehlen am Anfang rund 1100 Werte oder nicht. Gemessen am ersten Knack einer Sammeldatei (44,1 kHz), umgerechnet auf Dateien mit anderer Rate
let werte=0;export const vorlauf={setze(sek){werte=Math.max(0,sek*44100)},fuer:rate=>werte/rate};
export const knack=(d,ab)=>{const x=d.getChannelData(0);let i=0;while(i<9e3&&Math.abs(x[i])<.12)i++;return Math.max(0,i/d.sampleRate-ab-.0015)};
// Sammeldatei mit Verzeichnis: {d Klang, p Stellen, v Vorlauf}
export const sammlung=async(ac,n,hz=0,rate=0)=>{const[p,b]=await Promise.all([hole(n+'.json','json'),hole(n+'.mp3')]),d=await packeAus(ac,b,hz);return{d,p,v:p.marke?knack(d,p.marke[0]):vorlauf.fuer(rate||44100)}};
