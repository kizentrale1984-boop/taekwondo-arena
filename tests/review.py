# Prüfbilder: python3 tests/review.py [tech|ui|fight|mobil|face]  -> /tmp/r_*.png
import sys,io,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
from PIL import Image
what=sys.argv[1:] or ['tech','ui','fight','mobil'];Q=os.environ.get('Q','2')
def sheet(ims,cols,out):
    w,h=ims[0].size;s=Image.new('RGB',(w*cols,h*((len(ims)+cols-1)//cols)));[s.paste(m,((i%cols)*w,(i//cols)*h)) for i,m in enumerate(ims)];s.save(out);print(out)
def grab(pg):return Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
R="G.R.render(G.scene,G.cam)"
def opn(p,w,h,**k):
    b,pg=open_page(p,f'index.html?test=1&q={Q}',w,h,**k);pg.wait_for_function('window.G&&G.ready',timeout=90000);pg.wait_for_timeout(600);return b,pg
with sync_playwright() as p:
    if 'tech' in what:
        b,pg=opn(p,640,400);ims=[]
        pg.evaluate("()=>{document.getElementById('ui').innerHTML='';G.start('training');document.getElementById('train').style.display='none';for(let i=0;i<60;i++)G.frame(1/60)}")
        for t in ['ap','dollyo','dollyoH','yop','naeryo','dwit','huryeo','jirugi']:
            pg.evaluate("t=>{const f=G.match.f;G.match.resetPositions();G.prev=null;G.rigs.forEach(r=>r.reset());f[0].x=-.85;f[1].x=.85;f[0].stale={};f[0].st=100;if(t=='jirugi'){f[0].x=-.6;f[1].x=.6}for(let i=0;i<25;i++)G.frame(1/60);G.input.q={tech:t};let n=0;while(!(f[0].act==='attack'&&f[0].t>=f[0].wind*.62)&&n++<90)G.frame(1/60);"+R+"}",t);ims.append(grab(pg))
            pg.evaluate("()=>{const f=G.match.f;let n=0;while(!f[0].landed&&f[0].act==='attack'&&n++<90)G.frame(1/60);G.frame(1/60);G.frame(1/60);"+R+"}");ims.append(grab(pg))
            pg.evaluate("()=>{for(let i=0;i<60;i++)G.frame(1/60)}")
        sheet(ims,4,'/tmp/r_tech.png');b.close()
    if 'ui' in what:
        b,pg=opn(p,960,540);ims=[]
        pg.evaluate("()=>{for(let i=0;i<60;i++)G.frame(1/60);"+R+"}");ims.append(grab(pg))
        for a in ['f','b','k','b','h','b','s']:
            pg.click(f'[data-a="{a}"]');pg.evaluate("()=>{for(let i=0;i<90;i++)G.frame(1/60);"+R+"}");pg.wait_for_timeout(350)
            if a!='b':ims.append(grab(pg))
        pg.click('[data-a="b"]');pg.click('[data-a="t"]');pg.evaluate("()=>{for(let i=0;i<60;i++)G.frame(1/60);G.input.q={tech:'dollyo'};for(let i=0;i<14;i++)G.frame(1/60);"+R+"}");ims.append(grab(pg));sheet(ims,2,'/tmp/r_ui.png');b.close()
    if 'fight' in what:
        b,pg=opn(p,960,540);ims=[];seed=int(os.environ.get('SEED','5'))
        pg.evaluate("s=>{document.getElementById('ui').innerHTML='';G.start('demo',{seed:s,level:'mittel'});for(let i=0;i<60;i++)G.frame(1/60);"+R+"}",seed);ims.append(grab(pg))
        pg.evaluate("()=>{for(let i=0;i<270;i++)G.frame(1/60);"+R+"}");ims.append(grab(pg))
        for k in range(3):
            pg.evaluate("()=>{const f=G.match.f,s=f[0].stats.landed+f[1].stats.landed;let n=0;while(f[0].stats.landed+f[1].stats.landed===s&&n++<4000)G.frame(1/60);for(let i=0;i<4;i++)G.frame(1/60);"+R+"}");ims.append(grab(pg))
        pg.evaluate("()=>{let n=0;while(G.match.phase!=='count'&&G.match.phase!=='matchEnd'&&n++<30000)G.frame(1/60);for(let i=0;i<110;i++)G.frame(1/60);"+R+"}");ims.append(grab(pg))
        pg.evaluate("()=>{let n=0;while(G.match.phase!=='roundEnd'&&n++<30000)G.frame(1/60);for(let i=0;i<120;i++)G.frame(1/60);"+R+"}");ims.append(grab(pg))
        pg.evaluate("()=>{let n=0;while(G.match.phase!=='matchEnd'&&n++<60000)G.frame(1/60);for(let i=0;i<60;i++)G.frame(1/60);"+R+"}");pg.wait_for_timeout(300);ims.append(grab(pg));sheet(ims,2,'/tmp/r_fight.png');b.close()
    if 'mobil' in what:
        b,pg=opn(p,800,360,has_touch=True,is_mobile=True,device_scale_factor=1.5);ims=[]
        for a in [None,'f','b','k','b','h','b']:
            if a:pg.tap(f'[data-a="{a}"]')
            pg.evaluate("()=>{for(let i=0;i<60;i++)G.frame(1/60);"+R+"}");pg.wait_for_timeout(300)
            if a!='b':ims.append(grab(pg))
        pg.evaluate("()=>{document.getElementById('ui').innerHTML='';G.start('fight');for(let i=0;i<270;i++)G.frame(1/60);"+R+"}");ims.append(grab(pg))
        pg.evaluate("()=>{G.start('training');for(let i=0;i<30;i++)G.frame(1/60);"+R+"}");ims.append(grab(pg));sheet(ims,2,'/tmp/r_mobil.png');b.close()
