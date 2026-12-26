# QR-Codes: Schreiben Feld für Feld gegen segno, Lesen mit schrägen, unscharfen, verrauschten Bildern und Fehlalarmprobe. Braucht segno, OpenCV, Node
import subprocess,os,json,sys,tempfile,numpy as np,cv2,segno
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');ok=fehl=0
def chk(n,b,x=''):
    global ok,fehl
    ok+=bool(b);fehl+=not b;print('ok   ' if b else 'FEHLT',n,'' if b else x,flush=True)
D=tempfile.mkdtemp();rng=np.random.default_rng(3);AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
txt=lambda n:''.join(rng.choice(list(AL),n));T=[txt(n) for n in(1,14,26,42,62,84,106,122,150,152,178,180,210,213,251,287)]+['Grüße aus Nettetal ✓'];VOLL=(14,26,42,62,84,106,122,152,180,213,251,287) # nur randvolle Größen: segno füllt den Rest anders auf als die Norm
def node(js,ein):
    p=os.path.join(D,'l.mjs');open(p,'w').write(f"import * as Q from 'file://{os.path.abspath(R)}/js/qrcode.js';import fs from 'fs';const E=JSON.parse(fs.readFileSync('{D}/e.json'));{js}");json.dump(ein,open(D+'/e.json','w'));r=subprocess.run(['node',p],capture_output=True,text=True);assert not r.returncode,r.stderr[:900];return json.loads(r.stdout)
C=node("console.log(JSON.stringify(E.map(t=>{const q=Q.schreibe(t);return[q.n,[...q.m].join('')]})))",T)
gut=0;frei=0
for t,(n,m) in zip(T,C):
    # segno wählt die Maske selbst, darum mit allen acht vergleichen
    a=np.pad(1-np.array(list(m),'u1').reshape(n,n),4,constant_values=1)*255;frei+=cv2.QRCodeDetector().detectAndDecode(np.kron(a,np.ones((6,6),'u1')).astype('u1'))[0]==t
    if len(t) not in VOLL:continue
    v=(n-17)//4;gut+=any(''.join(str(int(x)) for r in segno.make(t.encode(),error='m',version=v,mask=k,mode='byte',micro=False,boost_error=False).matrix for x in r)==m for k in range(8))
chk('Schreiben: alle Größen Feld für Feld gleich mit segno',gut==len(VOLL),(gut,len(VOLL)));chk('Schreiben: OpenCV liest jeden Code',frei==len(T),(frei,len(T)))
B=[];S=[]
def bild(m,n,px,dreh,kipp,unsch,rausch,licht,W=640,H=480):
    a=np.array(list(m),'u1').reshape(n,n);a=np.pad(1-a,4,constant_values=1)*235+15;g=len(a);q=np.kron(a,np.ones((8,8),'u1')).astype('u1');s=g*8;L=g*px/2;w=np.radians(dreh);E=np.array([[-L,-L],[L,-L],[L,L],[-L,L]],'f4');E=E@np.array([[np.cos(w),np.sin(w)],[-np.sin(w),np.cos(w)]]);z=1+kipp*E[:,0]/L*.5;E=(E/z[:,None]+[W/2,H/2]).astype('f4')
    M=cv2.getPerspectiveTransform(np.array([[0,0],[s,0],[s,s],[0,s]],'f4'),E);o=cv2.warpPerspective(q,M,(W,H),flags=cv2.INTER_AREA,borderValue=70).astype('f4');o=cv2.GaussianBlur(o,(0,0),unsch) if unsch else o;o*=np.linspace(1-licht,1,W)[None];o+=rng.normal(0,rausch,o.shape);return np.clip(o,0,255).astype('u1')
F=[('gerade',5,0,0,0,0,0),('gedreht 30°',5,30,0,.8,4,0),('auf dem Kopf',5,178,0,.8,4,0),('schräg',5,6,.25,.8,4,.3),('stark schräg',5,-14,.4,.8,4,.3),('unscharf',5,8,.1,1.8,5,.2),('klein',3.2,5,.1,.6,4,.2),('verrauscht, halbdunkel',5,-20,.15,1,14,.6),('nah',6.5,3,.1,1.5,4,.1)]
for name,*a in F:
    for k in(5,8,10):
        for w in(0,1,2):
            b=bild(C[k][1],C[k][0],min(a[0],440/(C[k][0]+8)),a[1]+w*7,*a[2:]);p=f'{D}/{len(B)}.bin';cv2.cvtColor(b,cv2.COLOR_GRAY2RGBA).tofile(p);B.append(p);S.append((name,T[k]))
for i in range(6):p=f'{D}/r{i}.bin';rng.integers(0,255,(480,640,4),'u1').tofile(p) if i<3 else cv2.cvtColor(cv2.resize(rng.integers(0,255,(48,64),'u1'),(640,480)),cv2.COLOR_GRAY2RGBA).tofile(p);B.append(p);S.append(('kein Code',None))
E=node("console.log(JSON.stringify(E.map(p=>{const t=performance.now(),r=Q.lies(new Uint8ClampedArray(fs.readFileSync(p)),640,480);return[r,performance.now()-t]})))",B)
for n in dict.fromkeys(s[0] for s in S):
    L=[(r[0],s[1],r[1]) for r,s in zip(E,S) if s[0]==n];g=sum(a==b for a,b,_ in L);chk(f'Lesen {n}: {g} von {len(L)}, {np.median([c for *_,c in L]):.0f} ms',g>=len(L)*.88 and not any(a and a!=b for a,b,_ in L),[(a or '')[:9] for a,*_ in L])
print(ok,'ok',fehl,'fehlen');sys.exit(fehl>0)
