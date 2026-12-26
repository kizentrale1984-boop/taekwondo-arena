# Musik zum Paartanz: eigenes kleines Boogie-Stück (keine Vorlage), 150 Schläge je Minute, passend zu js/paar.js: zwei Schläge Auftakt, 22 Schläge Tanz, Schlussakkord.
# Instrumente: FluidR3 GM (Frank Wen, MIT-Lizenz). Braucht: apt install fluidsynth fluid-soundfont-gm, pip install mido. Aufruf: python3 tools/klang/boogie.py
import os,subprocess,tempfile,mido
Z=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','ton','boogie.mp3');TPB=480;BPM=150;SW=2/3 # Swing: das Und kommt spät
ev=[]
def n(ch,p,b,d,v):
    i=int(b);f=b-i;b=i+(SW if abs(f-.5)<.01 else f);ev.append((round(b*TPB),1,ch,p,v));ev.append((round((b+d)*TPB)-6,0,ch,p,0))
A=2;AK=['C','C','F','C','G'];G={'C':36,'F':41,'G':43}
# Auftakt: Trommel und Lauf im Bass
for b,p,v in((0,38,80),(.5,38,70),(1,38,95),(1.5,41,95)):n(9,p,b,.3,v)
for k,p in enumerate((43,45,47)):n(1,p-12+12,.5+k*.5,.4,92)
LAUF=[(0,4,7,9),(12,9,7,4)]
for t,a in enumerate(AK):
    g=G[a];b0=A+t*4
    for k in range(4):
        n(1,g+LAUF[t%2][k],b0+k,.9,104);n(0,g+12+(7 if k%2==0 else 9),b0+k,.42,70);n(0,g+12,b0+k,.42,66);n(0,g+12+(7 if k%2==0 else 9),b0+k+.5,.25,56)
        n(9,51,b0+k,.3,74);n(9,36,b0+k,.3,88 if k%2==0 else 60)
        if k%2:n(9,38,b0+k,.3,100);n(9,39,b0+k,.3,58);n(9,51,b0+k+.5,.2,60)
    # Akkorde auf dem Und
    for k in(.5,2.5):
        for q in(0,4,7,10):n(0,g+24+q,b0+k,.28,72)
# Melodie: eigene kurze Rufe und Antworten
M=[(0,72,.4),(.5,75,.3),(1,76,.6),(2,79,.4),(2.5,81,.3),(3,79,.8), (4.5,84,.3),(5,82,.4),(5.5,81,.3),(6,79,.4),(6.5,76,.3),(7,72,.8),
   (8,81,.4),(8.5,80,.3),(9,81,.6),(10,84,.4),(10.5,81,.3),(11,77,.8),(12,76,.4),(12.5,79,.3),(13,84,.9),(14.5,79,.3),(15,82,.4),(15.5,79,.3),
   (16,83,.4),(16.5,79,.3),(17,74,.4),(17.5,77,.3),(18,79,.9),(19,81,.3),(19.5,83,.3)]
for b,p,d in M:n(0,p,A+b,d,98);n(2,p-12,A+b,d,74)
# Schluss: Stopp auf 20 und 21, Schlag auf 22
for b in(20,21):
    for p in(48,52,55,58,64):n(0,p,A+b,.3,92)
    n(1,36,A+b,.3,108);n(9,36,A+b,.3,100);n(9,38,A+b,.3,100)
for k,p in enumerate((60,64,67)):n(0,p+12,A+21.25+k*.25,.24,84)
for p in(36,48,55,60,64,69,72,76):n(0,p,A+22,2.6,106)
n(1,36,A+22,2.4,112);n(9,49,A+22,2,108);n(9,36,A+22,.3,112);n(9,38,A+22,.3,96)
for p in(60,64,67):n(2,p,A+22,1.2,86)
m=mido.MidiFile(ticks_per_beat=TPB);t=mido.MidiTrack();m.tracks.append(t);t.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(BPM)))
for c,p in((0,0),(1,32),(2,66)):t.append(mido.Message('program_change',channel=c,program=p)) # Klavier, Kontrabass, Tenorsaxofon
for c,v in((0,122),(1,74),(2,84),(9,96)):t.append(mido.Message('control_change',channel=c,control=7,value=v))
alt=0
for z,an,c,p,v in sorted(ev):t.append(mido.Message('note_on' if an else 'note_off',channel=c,note=p,velocity=v,time=z-alt));alt=z
with tempfile.TemporaryDirectory() as d:
    m.save(d+'/a.mid');subprocess.run(['fluidsynth','-ni','-q','-g','.6','-r','44100','-F',d+'/a.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',d+'/a.mid'],check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',d+'/a.wav','-t','12','-af','highpass=f=55,equalizer=f=90:t=q:w=1:g=-5,equalizer=f=1800:t=q:w=.8:g=3,loudnorm=I=-16:TP=-2,afade=t=out:st=11:d=1','-ar','44100','-b:a','96k',Z],check=True)
