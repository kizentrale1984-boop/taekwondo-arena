# Bildstreifen einer Technik: python3 tests/strip.py ausgabe.png tech[:abstand] ... 
import sys,io,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shot import *
from PIL import Image
out=sys.argv[1];cam=os.environ.get('CAM','side');W=300;H=300;N=int(os.environ.get('N','8'))
with sync_playwright() as p:
    b,pg=open_page(p,'tests/anim.html',W,H);pg.wait_for_function('window.ready',timeout=60000)
    rows=[]
    for t in sys.argv[2:]:
        name,_,d=t.partition(':');d=float(d or 1.75);pg.evaluate('d=>start({d:d})',d)
        inp={'mx':0,'mz':0,'block':False,'dodge':False,'feint':False,'tech':None};one=dict(inp)
        if name=='block':one['block']=True
        elif name in('hop','side','lean'):one.update(dodge=True,mx=-1 if name=='hop' else 0,mz=1 if name=='side' else 0)
        elif name=='feint':one['feint']=True
        elif name=='fwd':one['mx']=1
        elif name=='back':one['mx']=-1
        elif name=='down':pg.evaluate("()=>{m.f[0].act='down';m.f[0].t=0}")
        elif name=='getup':pg.evaluate("()=>{m.f[0].act='getup';m.f[0].t=0;m.f[0].dur=70}")
        elif name=='stand':pass
        else:one['tech']=name
        hold=name in('block','fwd','back');pg.evaluate('i=>tick(i)',one)
        tot=pg.evaluate("()=>m.f[0].act==='attack'?m.f[0].dur:m.f[0].act==='down'?60:m.f[0].act==='getup'?70:m.f[0].dur>1e6||!m.f[0].dur?40:m.f[0].dur")
        marks=[tot*(i+.5)/N for i in range(N)]
        if name in('ap','dollyo','dollyoH','yop','naeryo','dwit','huryeo','jirugi'):
            w,a,r=pg.evaluate("()=>[m.f[0].wind,m.f[0].actv,m.f[0].rec]");marks=[w*(.15+.85*i/9) for i in range(10)]+[w+1,w+2,w+a,w+a+4]+[w+a+r*q for q in(.25,.4,.6,.8)] if N==18 else [w*.2,w*.42,w*.62,w*.82,w+1,w+a,w+a+r*.35,w+a+r*.7][:N]
        row=Image.new('RGB',(W*N,H));k=1
        for i,mk in enumerate(marks):
            while k<mk:pg.evaluate('i=>tick(i)',one if hold else inp);k+=1
            pg.evaluate("s=>{const a=R[0].pos('hips');draw(s==='front'?[a.x+3.6,1.5,2.2]:s==='back'?[a.x-2.5,1.6,-3]:[a.x+.4,1.25,4.6],[a.x+.4,1.0,0])}",cam)
            row.paste(Image.open(io.BytesIO(pg.screenshot())),(i*W,0))
        rows.append(row)
    im=Image.new('RGB',(W*N,H*len(rows)));[im.paste(r,(0,i*H)) for i,r in enumerate(rows)];im.save(out);b.close()
