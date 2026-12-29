# the phone's screens for the loop: 840 pictures of the app, with the phone's own bars on top (they never move)
import os,shutil,json
from multiprocessing import Pool
from PIL import Image
N=840; A=600
bars=Image.open('bars.png').convert('RGBA')
def one(a):
    t,i=a; im=Image.open(f'take-{t}/{i:04d}.jpg').convert('RGB'); im.paste(bars,(0,0),bars); im.save(f'phone-{t}/{i:04d}.jpg',quality=96,subsampling=0)
if __name__=='__main__':
    for t in 'dm': shutil.rmtree(f'phone-{t}',ignore_errors=True); os.makedirs(f'phone-{t}')
    with Pool(8) as p: p.map(one,[(t,i) for t in 'dm' for i in range(N)],chunksize=16)
    json.dump([[(A+i+1)/60+.004,None] for i in range(N)],open('plan.json','w')); print(N,N/60)
