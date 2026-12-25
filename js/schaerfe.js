// Auflösung an das Gerät anpassen. Runter geht es bei Ruckeln sofort, hoch erst nach einer ruhigen Zeit und nur in Kampfpausen.
// Ein 60-Hz-Bildschirm zeigt nie mehr als 60 Bilder/s, darum lässt sich freie Leistung nicht ablesen: Das Spiel probiert es aus und wartet nach jedem Fehlversuch dreimal so lange.
export const neu=()=>({ruhig:0,warte:4,probe:0,lahm:0});
// z: Zustand, r: Auflösung jetzt, ft: Bildzeit in ms, pause: gerade kein Kampf; o: ab (Ruckelgrenze ms), min, faktor, geduld (Messungen bis zum Absenken)
export function schritt(z,r,ft,pause,o){if(z.probe)z.probe--;
  if(ft>o.ab){z.ruhig=0;if(++z.lahm<(o.geduld||1)||r<=o.min)return r;z.lahm=0;if(z.probe){z.warte=Math.min(400,z.warte*3);z.probe=0}return Math.max(o.min,r*o.faktor)}
  z.lahm=0;z.ruhig++;if(r>=1||z.ruhig<z.warte||!pause)return r;z.probe=6;return Math.min(1,r/o.faktor)}
// „Ultra“ am PC: Hat die Grafikkarte nachweislich Luft, schärfer als der Bildschirm rechnen (höchstens 130 %), aber nur in Kampfpausen hoch.
// ms: Rechenzeit der Grafikkarte je Bild (Spitze der letzten Zeit). Bei 60 Hz sind 16,7 ms Zeit, darum bleibt immer reichlich Reserve
export function luft(r,ms,pause){if(!(ms>0))return r;if(r>1&&ms>13.5)return Math.max(1,Math.round((r-.1)*10)/10);if(r>=1&&r<1.3&&pause&&ms*((r+.1)/r)**2<9.5)return Math.round((r+.1)*10)/10;return r}
