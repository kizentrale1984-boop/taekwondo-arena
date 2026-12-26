# QR-Code mit der Spieladresse bauen: schreibt js/qr.js. Nur nötig, wenn sich die Adresse ändert.
# Braucht einmalig auf dem Rechner: pip install segno. Das Spiel selbst braucht keine Bibliothek, der fertige Code steckt als Zeichnung in js/qr.js.
# Aufruf: python3 tools/qr/bauen.py
import os,segno
ADR='https://kizentrale1984-boop.github.io/taekwondo-arena/'
q=segno.make(ADR,error='m',micro=False,boost_error=False);M=[[bool(v) for v in r] for r in q.matrix];n=len(M);R=4 # R = weißer Rand, den Kameras zum Erkennen brauchen
d=''
for y,z in enumerate(M):
    x=0
    while x<n:
        if not z[x]:x+=1;continue
        a=x
        while x<n and z[x]:x+=1
        d+=f'M{a+R} {y+R}h{x-a}v1h{a-x}z'
g=n+2*R
js=f"""// QR-Code mit der Adresse des Spiels, gebaut mit tools/qr/bauen.py (dort steht auch, wie man die Adresse ändert). Fertige Zeichnung, kein fremder Dienst.
export const ADR='{ADR}';
export const qr=(k='')=>`<svg class="qr ${{k}}" viewBox="0 0 {g} {g}" shape-rendering="crispEdges" role="img" aria-label="QR-Code zum Spiel"><rect width="{g}" height="{g}" fill="#fff"/><path fill="#04102e" d="{d}"/></svg>`;
"""
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','js','qr.js'),'w').write(js);print('js/qr.js',n,'x',n,len(js),'Zeichen')
