"""Liest das freie (CC0) MakeHuman-Grundmodell und formt daraus einen Körper in Spielkoordinaten (x vorn, y oben, z rechts)."""
import numpy as np, json, os, functools
R=os.environ.get('MH','/tmp/mh/repo')+'/makehuman/data/'
@functools.lru_cache
def base():
    V=[];UV=[];F=[];FT=[];G=[];g=''
    for l in open(R+'3dobjs/base.obj'):
        t=l.split()
        if not t:continue
        if t[0]=='v':V.append([float(x) for x in t[1:4]])
        elif t[0]=='vt':UV.append([float(x) for x in t[1:3]])
        elif t[0]=='g':g=t[1]
        elif t[0]=='f':
            q=[a.split('/') for a in t[1:]];F.append([int(a[0])-1 for a in q]);FT.append([int(a[1])-1 for a in q]);G.append(g)
    return np.array(V),np.array(UV),np.array(F),np.array(FT),np.array(G)
@functools.lru_cache(maxsize=256)
def target(n):
    i=[];d=[]
    for l in open(R+'targets/'+n+'.target'):
        if l[0]=='#' or not l.strip():continue
        t=l.split();i.append(int(t[0]));d.append([float(x) for x in t[1:4]])
    return np.array(i,dtype=int),np.array(d,dtype=float).reshape(-1,3)
def apply(V,n,w):
    if not os.path.exists(R+'targets/'+n+'.target'):return
    if abs(w)<1e-6:return
    i,d=target(n);V[i]+=d*w
def toGame(V):return np.stack([V[:,2],V[:,1],-V[:,0]],1)
def macro(V,sex,muscle=.75,weight=.5,asian=.4,height=.0,prop=1.):
    s={'m':'male','f':'female'}[sex]
    for r,w in(('caucasian',1-asian),('asian',asian)):apply(V,f'macrodetails/{r}-{s}-young',w)
    M=[('averagemuscle',2-2*muscle),('maxmuscle',2*muscle-1)] if muscle>=.5 else [('minmuscle',1-2*muscle),('averagemuscle',2*muscle)]
    W=[('averageweight',2-2*weight),('maxweight',2*weight-1)] if weight>=.5 else [('minweight',1-2*weight),('averageweight',2*weight)]
    for m,a in M:
        for w,b in W:
            apply(V,f'macrodetails/universal-{s}-young-{m}-{w}',a*b)
            apply(V,f'macrodetails/proportions/{s}-young-{m}-{w}-idealproportions',a*b*prop)
            if height:apply(V,f"macrodetails/height/{s}-young-{m}-{w}-{'max' if height>0 else 'min'}height",a*b*abs(height))
            if s=='female':apply(V,f'breast/female-young-{m}-{w}-averagecup-averagefirmness',a*b)
SK=json.load(open(R+'rigs/default.mhskel'));WT=json.load(open(R+'rigs/default_weights.mhw'))['weights']
def joint(V,n):return V[SK['joints'][n]].mean(0)
def head(V,b):return joint(V,SK['bones'][b]['head'])
def tail(V,b):return joint(V,SK['bones'][b]['tail'])
def weights(b,n):
    w=np.zeros(n)
    for i,x in WT.get(b,[]):w[i]=x
    return w
