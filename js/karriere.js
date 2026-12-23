// Karriere: Punkte aus Turnierkämpfen verbessern den eigenen Kämpfer. Wirkt nur im Turnier, damit der freie Kampf vergleichbar bleibt.
export const WERTE={tempo:{name:'Tempo',text:'Tritte holen schneller aus, Schritte sind flinker'},ausdauer:{name:'Ausdauer',text:'Tritte kosten weniger Kraft, du erholst dich schneller'},technik:{name:'Technik',text:'Du triffst sauberer und hast mehr Zeit für den Konter'}};
export const MAX=10;export const NEU={punkte:0,tempo:0,ausdauer:0,technik:0,siege:0,niederlagen:0,ko:0,tritte:{}};
export const gewinn=(sieg,finale,meister)=>sieg?1+(finale?1:0)+(meister?2:0):0;
// Titelverteidigung: Nach jedem Turniersieg bringen auch die Gegner bessere Werte mit
export const gegnerWerte=ch=>{const v=Math.min(9,(ch||0)*3);return{tempo:v,ausdauer:v,technik:v}};
