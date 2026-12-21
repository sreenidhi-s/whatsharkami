"""Prepare reef artwork and continuous native-pixel terrain tiles."""
from pathlib import Path
import math, json, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/explore/coral-reef'
OUT.mkdir(parents=True,exist_ok=True)
SHARED=OUT/'shared';SHARED.mkdir(exist_ok=True)
W,H=1440,540
N=np.random.default_rng(481)
def smooth(x):
    t=np.clip(x,0,1);return t*t*(3-2*t)
def noise(w,h,s):
    a=N.integers(0,256,(max(2,h//s+1),max(2,w//s+1)),dtype=np.uint8)
    return np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC)).astype(float)/255
def rgb(s):return np.array(tuple(bytes.fromhex(s)),dtype=float)
def rgba(c,a):return Image.fromarray(np.dstack((np.clip(c,0,255).astype('uint8'),a.astype('uint8'))),'RGBA')
def tiles(im,name):
    folder=OUT/name;folder.mkdir(exist_ok=True)
    for x in range(3):
        for y in range(2):im.crop((x*480,y*270,(x+1)*480,(y+1)*270)).save(folder/f'{x}-{y}.png',optimize=True)

def main():
    # The generated atlas is retained with the project for reproducibility.
    src=Image.open(OUT/'reef-atlas.png').convert('RGBA')
    sprites=[]
    for row in range(2):
        for col in range(3):
            cell=src.crop((col*512,row*512,(col+1)*512,(row+1)*512))
            alpha=cell.getchannel('A')
            alpha=alpha.point(lambda a:0 if a<45 else min(255,int((a-45)*255/160)))
            cell.putalpha(alpha)
            bounds=alpha.getbbox()
            if bounds:cell=cell.crop(bounds)
            # Downsample to a consistent game-pixel density.
            cell.thumbnail((145,130),Image.Resampling.LANCZOS)
            cell=cell.quantize(colors=96,method=Image.Quantize.FASTOCTREE).convert('RGBA')
            cell.save(SHARED/f'reef-{len(sprites)}.png');sprites.append(cell)
    yy,xx=np.mgrid[0:H,0:W]
    depth=smooth(yy/H)[...,None]
    water=rgb('299cb4')*(1-depth)+rgb('163d67')*depth
    n=(noise(W,H,65)-.5)*15+(noise(W,H,10)-.5)*7
    rays=np.maximum(0,np.cos((xx+yy*.38)/71))**14*np.maximum(0,1-yy/500)*21
    water+=(n+rays)[...,None]*np.array([.6,.9,1])
    # Tile edges are cuts from one world-space image. Match the preceding
    # preview's water palette over a broad corridor without a screen fade.
    blend=smooth(xx/520)[...,None]
    edge=rgb('267fa2')*(1-depth)+rgb('194b68')*depth
    water=edge*(1-blend)+water*blend
    tiles(rgba(water,np.full((H,W),255)),'water')
    far=Image.new('RGBA',(W,H));d=ImageDraw.Draw(far)
    for x in range(-100,W,140):
        sprite=sprites[(x//140)%6].copy()
        sprite.thumbnail((220,170),Image.Resampling.NEAREST)
        a=np.asarray(sprite).copy()
        a[:,:,:3]=(a[:,:,:3]*.25+np.array([26,90,112])*.75).astype('uint8')
        a[:,:,3]=(a[:,:,3]*.44).astype('uint8')
        far.alpha_composite(Image.fromarray(a),(x,390-sprite.height//2))
    tiles(far,'distant')
    floor=(435+27*np.sin(xx[0]/135)+17*np.sin(xx[0]/53+1)+7*np.sin(xx[0]/19)).astype(int)
    grain=noise(W,H,3)*.25+noise(W,H,13)*.45+noise(W,H,40)*.3
    shade=np.floor(np.clip(.48+(grain-.5)*.85,0,1)*14)/14
    rock=rgb('26394c')+shade[...,None]*(rgb('687184')-rgb('26394c'))
    sand=rgb('756f66')+shade[...,None]*(rgb('b6aa87')-rgb('756f66'))
    stone=smooth((np.sin(xx/110)+np.sin(xx/46)+.7)/1.4)[...,None]
    material=rock*stone+sand*(1-stone)
    terrain=rgba(material,(yy>=floor[None,:])*255)
    for i,x in enumerate([35,230,460,710,980,1210,1330]):
        sprite=sprites[i%6]
        px=min(W-sprite.width,x)
        if x<160: continue
        terrain.alpha_composite(sprite,(px,int(floor[px])+12-sprite.height))
    tiles(terrain,'terrain')
    foreground=Image.new('RGBA',(W,H))
    for i,x in enumerate([140,550,870,1130]):
        sprite=sprites[(i+2)%6].copy()
        sprite.thumbnail((80,65),Image.Resampling.NEAREST)
        foreground.alpha_composite(sprite,(x,int(floor[x])+15-sprite.height))
    tiles(foreground,'foreground')
    meta={'width':W,'height':H,'tileWidth':480,'tileHeight':270,'columns':3,'rows':2,
          'floorStep':8,'floor':floor[::8].tolist(),'layers':['water','distant','terrain','foreground']}
    (OUT/'manifest.json').write_text(json.dumps(meta,separators=(',',':')))
    preview=rgba(water,np.full((H,W),255))
    for layer in [far,terrain,foreground]:preview.alpha_composite(layer)
    preview.crop((480,230,960,500)).save(OUT/'coral-reef-preview.png')
    sheet=Image.new('RGBA',(450,260),'#16475e')
    for i,s in enumerate(sprites):sheet.alpha_composite(s,((i%3)*150,(i//3)*130))
    sheet.save(OUT/'contact-sheet.png')
if __name__=='__main__':main()
