"""World-space water. Generate one tile at a time to keep memory bounded."""
from pathlib import Path
import numpy as np
from PIL import Image
out=Path(__file__).resolve().parents[1]/'assets/explore/world-water'
out.mkdir(parents=True,exist_ok=True)
regions=[(-1440,540,2880,810,'329e9f'),(1440,540,1440,810,'3db9c1'),
         (2880,540,1440,540,'347fa6'),(4320,540,1440,540,'388ba9'),
         (5760,540,1440,540,'407f88'),(2880,0,1440,540,'589fbc'),
         (2880,1080,1440,810,'293d69')]
def smooth(t):
    t=np.clip(t,0,1);return t*t*(3-2*t)
def rgb(s):return np.array(tuple(bytes.fromhex(s)),dtype=np.float32)
for tx in range(18):
    for ty in range(7):
        x=np.arange(-1440+tx*480,-1440+(tx+1)*480,dtype=np.float32)[None,:]
        y=np.arange(ty*270,(ty+1)*270,dtype=np.float32)[:,None]
        base=rgb('319fae')+(rgb('174361')-rgb('319fae'))*smooth(y/1600)[...,None]
        base=np.broadcast_to(base,(270,480,3)).copy()
        col=base*.18;weight=np.full((270,480),.18,dtype=np.float32)
        for rx,ry,w,h,c in regions:
            dx=np.maximum(np.maximum(rx-x,x-rx-w),0)
            dy=np.maximum(np.maximum(ry-y,y-ry-h),0)
            influence=1-smooth(np.sqrt(dx*dx+dy*dy)/700)
            col+=influence[...,None]*rgb(c);weight+=influence
        col/=weight[...,None]
        cloud=(np.sin(x*.027+np.sin(y*.031)*2)+np.sin(x*.013-y*.019))*1.8
        rays=np.maximum(0,np.cos((x+y*.38)/73))**14*(1-smooth(y/1200))*12
        col+=(cloud+rays)[...,None]*np.array([.65,1,1],dtype=np.float32)
        Image.fromarray(np.clip(col,0,255).astype('uint8')).save(out/f'{tx}-{ty}.png',optimize=True)
