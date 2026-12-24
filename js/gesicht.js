// Gesichtserkennung laden (nur wenn gebraucht) und befragen. Die Bibliothek läuft in einer eigenen, abgeschotteten Seite auf dem Gerät (lib/gesicht).
let seite=null;
export function erkenner(){return seite??=new Promise((ok,no)=>{const f=document.createElement('iframe');f.title='Gesichtserkennung';f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;width:1px;height:1px;left:-9px;top:-9px;border:0;opacity:0;pointer-events:none';f.src=new URL('../lib/gesicht/gesicht.html',import.meta.url).href;
  const aus=e=>{seite=null;f.remove();no(e)};f.onerror=()=>aus(new Error('Seite fehlt'));f.onload=()=>{const w=f.contentWindow;let da=false;try{da=!!w?.bereit}catch{}if(!da)return aus(new Error('Erkennung startet nicht'));
    // Ohne Netz steht im Rahmen nur eine Fehlerseite des Browsers
    ok({finde:(b,einzeln)=>{const p=w.finde(b,einzeln);return Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(new Error('Zeit abgelaufen')),120000))])},zu:async()=>{seite=null;try{await w.ende()}catch{}f.remove()}})};document.body.append(f)})}
export const erkennerZu=async()=>{const s=seite;if(s)try{await(await s).zu()}catch{}};
