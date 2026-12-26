// Welcher Siegestanz? Steht in cfg.tanz. Neue Tänze hier eintragen, Bewegungen in eigener Datei (js/tanz.js, js/paar.js)
export const TAENZE={taekwondo:{name:'Taekwondo',text:'Du allein: Fauststöße, Kicks und ein Drehsprung zu Trommeln und Fanfaren.'},rock:{name:'Rock ’n’ Roll',text:'Zu zweit: Du tanzt mit deinem Gegner, mit Kicks, Drehungen und Boogie-Musik.'}};
export const WAHL={...TAENZE,zufall:{name:'Zufall',text:'Jedes Mal eine Überraschung.'},aus:{name:'Kein Tanz',text:'Nach dem Sieg kommt sofort das Ergebnis.'}};
// Ältere Spielstände kennen nur an (true) und aus (false)
export const wahl=c=>c.tanz===false?'aus':WAHL[c.tanz]?c.tanz:'taekwondo';
export const ziehe=(c,r=Math.random)=>{const w=wahl(c),k=Object.keys(TAENZE);return w==='aus'?null:w==='zufall'?k[r()*k.length|0]:w};
