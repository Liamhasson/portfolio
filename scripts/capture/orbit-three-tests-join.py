# Joins the three takes of orbit-class-take.mjs into one looping film (film/00000.png on) and prints when each test comes.
import math,os,shutil,json
from multiprocessing import Pool
from PIL import Image
R=os.environ['OUT']+'/'; O=R+'film/'; W,H=804,1748; P=33   # a push takes 0.55 s
bars=Image.open(R+'bars.png').convert('RGBA')
def ease(x):  # iOS push: cubic-bezier(.32,.72,0,1)
    lo,hi=0,1
    for _ in range(24):
        t=(lo+hi)/2; bx=3*(1-t)**2*t*.32+3*(1-t)*t*t*0+t**3
        if bx<x: lo=t
        else: hi=t
    return 3*(1-t)**2*t*.72+3*(1-t)*t*t*1+t**3
SPLIT=600; HOLD=18   # each new drawing waits 0.3 s, until its screen has slid in
# (take, first, last, wait): the film opens on the finished weathercock and closes on the same take just before it
parts=[('however',SPLIT,732,0),('tea',12,450,HOLD),('umbrella',12,392,HOLD),('however',96,SPLIT,0)]
seq=[];cues=[];n=0
for i,(k,a,b,wait) in enumerate(parts):
    f=[a]*wait+list(range(a,b))
    if i: # overlap with the end of the one before
        base=len(seq)-P
        cues.append(((base+P*.35)/60,k))
        for j in range(P): seq[base+j]=(seq[base+j][0],seq[base+j][1],k,f[j],(j+1)/P)
        f=f[P:]
    seq+=[(k,x,None,None,None) for x in f]
def load(k,x): return Image.open(f'{R}{k}/{x:04d}.jpg').convert('RGB')
def one(a):
    i,(k,x,k2,x2,t)=a; im=load(k,x)
    if k2:
        e=ease(t) if t<1 else 1; old=im; im=Image.new('RGB',(W,H)); dx=round(-.3*W*e); im.paste(old,(dx,0)); im=Image.blend(im,Image.new('RGB',(W,H)),.35*e); im.paste(load(k2,x2),(round(W*(1-e)),0))
    im.paste(bars,(0,0),bars); im.save(f'{O}{i:05d}.png',compress_level=1)
if __name__=='__main__':
    shutil.rmtree(O,ignore_errors=True); os.makedirs(O)
    with Pool(8) as p: p.map(one,list(enumerate(seq)),chunksize=16)
    print(len(seq),len(seq)/60,cues)
    json.dump(dict(cues=cues,frames=len(seq)),open(R+'cues.json','w'))
    c=[round(q*60) for q,_ in cues]; ks=[0]+[c0+d for c0 in c for d in (-8,-2,6,20,60,200)]+[len(seq)-1]
    s=Image.new('RGB',(200*10,437*2)); [s.paste(Image.open(f'{O}{min(q,len(seq)-1):05d}.png').resize((198,433)),(j%10*200,j//10*437)) for j,q in enumerate(ks[:20])]; s.save(R+'film.jpg',quality=88)
