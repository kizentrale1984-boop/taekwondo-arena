# Stoff im Hintergrund: echter Bildtakt, Kämpferwechsel, Zeitlupe, Ausfall des Hintergrund-Rechners. python3 tests/stoff.py
from shot import *
ok=bad=0
def chk(n,v):
    global ok,bad
    print('ok   ' if v else 'FEHLT',n);ok+=bool(v);bad+=not v
INFO="async()=>(await import('/js/stoff.js')).stoffInfo()"
with sync_playwright() as p:
    b,pg=open_page(p,'index.html?q=1&werker=1',240,140);pg.wait_for_function('window.G&&G.ready',timeout=120000)
    pg.evaluate("()=>{document.getElementById('ui').innerHTML='';document.hasFocus=()=>false;G.start('demo',{quick:true,seed:9,level:'schwer'})}")
    a=pg.evaluate(INFO);pg.wait_for_timeout(9000);c=pg.evaluate(INFO);print(a,c);chk('Rechner läuft im Hintergrund',c['werker']>=1);chk('Stoff bewegt sich im echten Bildtakt',c['schritte'][0]-a['schritte'][0]>15)
    chk('Werte bleiben gültig',pg.evaluate("G.figs.every(f=>f.cloth.data.every(x=>isFinite(x)&&Math.abs(x)<=2.01))"))
    chk('Stoff weicht höchstens so weit ab wie erlaubt',pg.evaluate("G.figs.every(f=>{const d=f.cloth.data,K=f.cloth.N.K;for(let i=0;i<K;i++)if(Math.hypot(d[i*4],d[i*4+1],d[i*4+2])>.45)return false;return true})"))
    pg.evaluate("async()=>{for(let i=0;i<4;i++){G.cfg.p[1].sex=i%2?'m':'f';await G.setFighter(1)}}");pg.wait_for_timeout(2500);d=pg.evaluate(INFO);chk('Alte Figuren werden abgemeldet',len(d['schritte'])==len(c['schritte']));chk('Neue Figur hat Stoff',d['schritte'][-1]>3)
    pg.evaluate("G.figs[0].cloth.wk.onerror({preventDefault(){}})");x=pg.evaluate(INFO);pg.wait_for_timeout(2500);y=pg.evaluate(INFO);chk('Ausfall: Hauptprogramm rechnet weiter',y['werker']==0 and y['schritte'][0]>x['schritte'][0])
    chk('Keine Fehler',not[e for e in pg.errs if 'script-src' not in e]);print(pg.errs[-3:]);b.close()
    b,pg=open_page(p,'about:blank' if False else 'index.html?q=1&werker=1',240,140);pg.route('**/stoffwerker.js',lambda r:r.abort());pg.reload();pg.wait_for_function('window.G&&G.ready',timeout=120000);pg.wait_for_timeout(1500);chk('Datei fehlt: Stoff läuft trotzdem',pg.evaluate("G.figs[0].cloth.zahl>1&&!G.figs[0].cloth.wk"));b.close()
print(ok,'ok,',bad,'fehlen')
