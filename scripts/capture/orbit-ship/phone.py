import sys,os,shutil,json
from multiprocessing import Pool
from PIL import Image
S=630; E=832; P=33; HOLD=18; WIPE=56; A0=12; W,H=804,1748
bars=Image.open('bars.png').convert('RGBA')
def ease(x):
    lo,hi=0,1
    for _ in range(24):
        t=(lo+hi)/2; bx=3*(1-t)**2*t*.32+t**3
        if bx<x: lo=t
        else: hi=t
    return 3*(1-t)**2*t*.72+3*(1-t)*t*t+t**3
seq=[(i,None,None,None) for i in range(S,E)]
new=[A0]*HOLD+list(range(A0,S))
for j,f in enumerate(new): seq.append((f, E+j if j<P else None, (j+1)/P if j<P else None, j))
def one(a):
    tag,i,(f,o,u,j)=a; L=lambda k: Image.open(f'take-{tag}/{k:04d}.jpg').convert('RGB'); im=L(f)
    if o is not None:
        e=ease(u); old=L(o); n=im; im=Image.new('RGB',(W,H)); im.paste(old,(round(-.3*W*e),0)); im=Image.blend(im,Image.new('RGB',(W,H)),.35*e); im.paste(n,(round(W*(1-e)),0))
    im.paste(bars,(0,0),bars); im.save(f'phone-{tag}/{i:04d}.jpg',quality=96,subsampling=0)
if __name__=='__main__':
    for t in 'dm': shutil.rmtree(f'phone-{t}',ignore_errors=True); os.makedirs(f'phone-{t}')
    with Pool(8) as p: p.map(one,[(t,i,s) for t in 'dm' for i,s in enumerate(seq)],chunksize=16)
    plan=[]
    for f,o,u,j in seq:
        t=(f+1)/60+.004 if not (j is not None and j<HOLD) else .2
        lv=None
        if j is not None and j<WIPE: lv=[min((E+j+1)/60,99)+.004,.3*ease(min(1,(j+1)/P)),1-(1-(j+1)/WIPE)**2.2]
        plan.append([t,lv])
    json.dump(plan,open('plan.json','w')); print(len(plan),len(plan)/60)
