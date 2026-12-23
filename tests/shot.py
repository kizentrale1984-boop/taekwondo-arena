import sys,subprocess,time,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def end_headers(s):s.send_header('Cache-Control','no-store');super().end_headers()
def serve():
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=s.serve_forever,daemon=True).start();return s.server_port
def open_page(p,path,w=960,h=540,**k):
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    c=b.new_context(viewport={'width':w,'height':h},bypass_csp=True,**k);pg=c.new_page();pg.errs=[]
    pg.on('console',lambda m:(pg.errs.append(m.text),print('KONSOLE',m.type,m.text[:600])) if m.type in('error','warning') and 'GPU stall' not in m.text else None);pg.on('pageerror',lambda e:(pg.errs.append(str(e)),print('FEHLER',e)))
    pg.goto(f'http://127.0.0.1:{serve()}/{path}');return b,pg
