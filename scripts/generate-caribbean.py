"""Generate Caribbean game art and a continuous water corridor. Pillow + NumPy."""
from pathlib import Path
import json, math, random
import numpy as np
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'assets/explore'
OUT=BASE/'caribbean'
EP=BASE/'eastern-pacific'
W,H,T=1440,810,480
R=random.Random(7418)
N=np.random.default_rng(7418)
OUT.mkdir(parents=True,exist_ok=True)

def rgb(s): return np.array(tuple(bytes.fromhex(s)),dtype=float)
def smooth(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)
def noise(w,h,s):
    a=N.integers(0,256,(max(2,h//s+1),max(2,w//s+1)),dtype=np.uint8)
    return np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC)).astype(float)/255
def rgba(a,alpha):
    return Image.fromarray(np.dstack((np.clip(a,0,255).astype('uint8'),np.asarray(alpha,dtype='uint8'))),'RGBA')
def tiles(im,layer):
    folder=OUT/layer;folder.mkdir(exist_ok=True)
    for x in range(W//T):
        for y in range(H//270):
            im.crop((x*T,y*270,(x+1)*T,(y+1)*270)).save(folder/f'{x}-{y}.png',optimize=True)
def ep_edge(layer):
    im=Image.new('RGBA',(240,H))
    for y in range(3):
        tile=Image.open(EP/layer/f'5-{y}.png').convert('RGBA')
        im.paste(tile.crop((240,0,480,270)),(0,y*270))
    return im
def composite_at(im,asset,x,y):
    im.alpha_composite(asset,(int(x),int(y)))

def limestone(w,h,seed,arch=False):
    rng=random.Random(seed)
    mask=Image.new('L',(w,h));d=ImageDraw.Draw(mask)
    pts=[(0,h-1)]
    for x in range(0,w,2):
        t=x/(w-1)
        y=h-2-h*(math.sin(math.pi*t)**.48)*(.78+.12*math.sin(t*17+seed)+.06*math.sin(t*37))
        pts.append((x,int(y)))
    pts.append((w-1,h-1));d.polygon(pts,fill=255)
    if arch:
        d.polygon([(w*.29,h),(w*.33,h*.65),(w*.43,h*.48),(w*.58,h*.46),
                   (w*.69,h*.64),(w*.73,h)],fill=0)
    yy,xx=np.mgrid[0:h,0:w]
    n=noise(w,h,3)*.35+noise(w,h,9)*.4+noise(w,h,24)*.25
    strata=np.sin(yy*.38+xx*.07+n*4)
    shade=np.floor(np.clip(.72-yy/h*.34+(n-.5)*.65+strata*.13,0,1)*14)/14
    col=rgb('524b3c')+shade[...,None]*(rgb('d0bd87')-rgb('524b3c'))
    pits=(noise(w,h,2)>.68)&(n<.5)
    col[pits]*=.73
    # Porous limestone and warm, broken sediment bands.
    pores=(np.sin(xx*.43+n*7)*np.cos(yy*.57+n*3)>.70)
    col[pores]*=.76
    rim=(np.sin(yy*.38+xx*.07+n*4)>.88)&(n>.43)
    col[rim]+=np.array([12,10,5])
    return rgba(col,np.asarray(mask))

def coral(kind,seed):
    rng=random.Random(seed); w,h=64,66
    im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im)
    palettes=[['#894b57','#cb775a','#f2ac6e'],['#714966','#bd668e','#f0a2ac'],
              ['#756043','#bd9449','#f0ca74']]
    dark,mid,light=palettes[seed%3]
    if kind=='plate':
        for i in range(4):
            x=32+rng.randrange(-12,13);y=53-i*11
            d.line((32,65,x,y),fill=dark,width=5)
            d.ellipse((x-17+i,y-4,x+17-i,y+5),fill=mid,outline=dark,width=2)
            d.arc((x-15+i,y-4,x+14-i,y+3),185,350,fill=light,width=2)
            for _ in range(12):
                a=x+rng.randrange(-11,12);b=y+rng.randrange(-2,3)
                d.point((a,b),fill=light)
    else:
        def branch(x,y,angle,length,width,level):
            ex=x+math.cos(angle)*length;ey=y+math.sin(angle)*length
            d.line((x+1,y+1,ex+1,ey+1),fill=dark,width=width+2)
            d.line((x,y,ex,ey),fill=mid,width=width)
            d.line((x-1,y-1,ex-1,ey-1),fill=light,width=max(1,width//2))
            if level:
                for turn in [-.5,.08,.53]:
                    branch(ex,ey,angle+turn+rng.uniform(-.15,.15),length*.63,max(1,width-1),level-1)
        for x in [22,35,44]:
            branch(x,64,-math.pi/2+rng.uniform(-.3,.3),18,4,2)
    return im

def grass(seed):
    rng=random.Random(seed);im=Image.new('RGBA',(48,66));d=ImageDraw.Draw(im)
    for i in range(11):
        x=rng.randrange(9,40);top=rng.randrange(6,43);bend=rng.randrange(-14,15)
        pts=[(x+int(bend*math.sin((65-y)/62*1.5)),y) for y in range(top,66,2)]
        d.line(pts,fill='#385d43',width=3)
        d.line(pts,fill=rng.choice(['#679457','#8aa866','#7b994d']),width=2)
        for px,py in pts[3::5]:
            side=rng.choice([-1,1])
            d.polygon([(px,py+2),(px+side*4,py-3),(px+side*7,py-5),
                       (px+side*5,py),(px+side*2,py+3)],fill='#759c50')
            d.line((px+side*2,py,px+side*6,py-4),fill='#b0b86b')
    return im

def palm(d,x,y,height,seed):
    rng=random.Random(seed); bend=rng.randrange(-18,19)
    pts=[(x+int(bend*(i/height)**1.6),y-i) for i in range(height+1)]
    d.line(pts,fill='#665335',width=4);d.line(pts,fill='#a08349',width=2)
    for i in range(4,height,5):
        px=x+int(bend*(i/height)**1.6)
        d.line((px-2,y-i,px+2,y-i-1),fill='#594b34')
    cx,cy=pts[-1]
    for a in [-3.05,-2.55,-1.95,-1.25,-.6,.05,.48]:
        length=rng.randrange(15,25)
        line=[]
        for j in range(length):
            t=j/length
            line.append((cx+int(math.cos(a)*j),cy+int(math.sin(a)*j*.55+12*t*t)))
        d.line(line,fill='#3c6e45',width=3)
        d.line(line[:int(length*.8)],fill='#83a451',width=1)
        for j in range(4,len(line)-2,3):
            px,py=line[j];d.line((px,py,px-2,py+4),fill='#60904a')

def fish(seed):
    rng=random.Random(seed);im=Image.new('RGBA',(24,12));d=ImageDraw.Draw(im)
    colors=[('#dbb352','#f6df8e'),('#56aeb5','#a7e0d0'),('#cf7659','#f2b570')]
    dark,light=colors[seed%3]
    d.polygon([(1,2),(8,5),(8,7),(1,10),(3,6)],fill=dark)
    d.polygon([(7,5),(11,2),(18,2),(23,5),(22,7),(16,10),(10,9),(7,7)],fill=dark)
    d.line((10,4,18,4,21,5),fill=light,width=2);d.point((20,5),fill='#253e46')
    return im

def anemone(seed):
    rng=random.Random(seed);im=Image.new('RGBA',(45,40));d=ImageDraw.Draw(im)
    d.ellipse((9,29,36,39),fill='#735465')
    for i in range(21):
        x=rng.randrange(10,35);y=rng.randrange(4,24);end=x+rng.randrange(-8,9)
        d.line((x,34,x,23,end,y+3,end+2,y),fill='#a76487',width=3)
        d.line((x,31,x,23,end,y+3,end+2,y),fill='#e89db2',width=1)
        d.point((end+2,y),fill='#f7c7c0')
    return im

def brain_coral(seed):
    rng=random.Random(seed);w,h=62,37
    im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im)
    d.ellipse((1,3,60,35),fill='#856339',outline='#624b38',width=2)
    d.ellipse((5,4,55,28),fill='#c69d54')
    for y in range(7,28,4):
        pts=[]
        for x in range(7,55):
            py=y+int(2*math.sin(x*.46+y))
            if ((x-30)/25)**2+((py-16)/13)**2<1:
                pts.append((x,py))
        if len(pts)>2:
            d.line(pts,fill='#86663d',width=2)
            d.line([(x,y-1) for x,y in pts],fill='#e5bd6a',width=1)
    for i in range(20):
        x=rng.randrange(7,55);y=rng.randrange(10,28)
        d.point((x,y),fill='#e8c675')
    return im

def sponge(seed):
    rng=random.Random(seed);im=Image.new('RGBA',(45,48));d=ImageDraw.Draw(im)
    for x in [10,21,33]:
        top=rng.randrange(3,23);bend=rng.randrange(-4,5)
        d.polygon([(x-5,45),(x-5+bend,top+3),(x+5+bend,top+3),(x+5,45)],fill='#c77b39')
        d.line((x-2,42,x-2+bend,top+5),fill='#edaa54',width=3)
        d.ellipse((x-5+bend,top,x+5+bend,top+5),fill='#f3ba65',outline='#a35b35')
        d.ellipse((x-2+bend,top+1,x+2+bend,top+3),fill='#704739')
    return im

def starfish():
    im=Image.new('RGBA',(29,27));d=ImageDraw.Draw(im)
    pts=[]
    for i in range(10):
        a=-math.pi/2+i*math.pi/5;r=13 if i%2==0 else 5
        pts.append((14+math.cos(a)*r,13+math.sin(a)*r))
    d.polygon(pts,fill='#d88858',outline='#99563c')
    d.point((14,13),fill='#f3b578')
    return im

def main():
    shared=OUT/'shared';shared.mkdir(exist_ok=True)
    rocks=[limestone(82+i*15,45+i*8,30+i,i==3) for i in range(4)]
    corals=[coral('plate' if i%3==0 else 'branch',i+31) for i in range(6)]
    grasses=[grass(i+30) for i in range(4)]
    fishs=[fish(i) for i in range(3)]
    anemones=[anemone(i) for i in range(2)]
    brains=[brain_coral(i) for i in range(2)]
    sponges=[sponge(i) for i in range(2)]
    stars=[starfish()]
    for name,items in [('limestone',rocks),('coral',corals),('seagrass',grasses),('fish',fishs),('anemone',anemones),('brain',brains),('sponge',sponges),('starfish',stars)]:
        for i,im in enumerate(items):im.save(shared/f'{name}-{i}.png')
    yy,xx=np.mgrid[0:H,0:W]
    depth=smooth(yy/H)[...,None]
    color=rgb('39c9d0')*(1-depth)+rgb('164d65')*depth
    n=(noise(W,H,80)-.5)*19+(noise(W,H,12)-.5)*8
    rays=np.maximum(0,np.cos((xx+yy*.38)/74))**12*np.maximum(0,1-yy/700)*23
    color+=(n+rays)[...,None]*np.array([.75,1,.85])
    # Match the preceding habitat at the boundary, over 600 world pixels.
    edge=np.asarray(ep_edge('water'))[:,-1:,:3].astype(float)
    blend=smooth(xx/600)[...,None]
    color=edge*(1-blend)+color*blend
    water=Image.fromarray(np.clip(color,0,255).astype('uint8'),'RGB').convert('RGBA')
    d=ImageDraw.Draw(water,'RGBA')
    for i in range(1200):
        x=R.randrange(20,W);y=R.randrange(3,42)
        d.line((x,y,x+R.randrange(2,14),y),fill=R.choice([(173,238,210,75),(35,125,145,85)]))
    tiles(water,'water')
    distant=Image.new('RGBA',(W,H));d=ImageDraw.Draw(distant)
    # Island silhouettes and palms sit at the surface, with submerged limestone below.
    for x,span,height in [(180,170,22),(550,270,35),(1040,240,30),(1330,130,17)]:
        pts=[(x-span//2,36)]
        for j in range(0,span,3):
            t=j/span
            pts.append((x-span//2+j,36-int(math.sin(math.pi*t)**.7*height)))
        pts.append((x+span//2,36))
        d.polygon(pts,fill='#678e64')
        d.line((x-span//2,36,x+span//2,36),fill='#c6ae74',width=3)
        for j in range(3):
            px=x-span//4+j*span//4
            palm(d,px,32-int(height*.55),R.randrange(15,29),px)
    for x in range(-100,W,170):
        r=rocks[(x//170)%4].copy()
        # Retain the limestone's texture in the distance and soften its base.
        a=np.asarray(r).copy()
        a[:,:,:3]=(a[:,:,:3]*.48+np.array([32,105,108])*.52).astype('uint8')
        fade=np.clip((r.height-1-np.arange(r.height))/24,0,1)[:,None]
        a[:,:,3]=(a[:,:,3]*fade*.42).astype('uint8')
        composite_at(distant,Image.fromarray(a),x,510-r.height+R.randrange(-18,18))
    prior=np.asarray(ep_edge('distant')).copy()
    current=np.asarray(distant).copy()
    # Distant haze can fade across the join; solid terrain remains opaque.
    for x in range(160):
        a=1-float(smooth(x/160))
        col=prior[:,239-x,:].copy()
        col[:,3]=(col[:,3]*a).astype('uint8')
        strip=Image.fromarray(col[:,None,:])
        base=Image.fromarray(current[:,x:x+1,:])
        base.alpha_composite(strip)
        current[:,x:x+1,:]=np.asarray(base)
    distant=Image.fromarray(current)
    tiles(distant,'distant')
    floor=656+30*np.sin(xx[0]/150)+19*np.sin(xx[0]/59+1)+8*np.sin(xx[0]/21)
    epmeta=json.loads((EP/'manifest.json').read_text())
    start=epmeta['floor'][-1]
    weight=smooth(xx[0]/430)
    floor=start*(1-weight)+floor*weight
    grain=noise(W,H,3)*.28+noise(W,H,12)*.44+noise(W,H,39)*.28
    shade=np.floor(np.clip(.53+(grain-.5)*.8,0,1)*14)/14
    sand=rgb('8d8053')+shade[...,None]*(rgb('e6d295')-rgb('8d8053'))
    ripple=np.sin(yy*.61+xx*.16+grain*4)>.84
    sand[ripple]+=np.array([9,8,4])
    terrain=rgba(sand,(yy>=floor[None,:])*255)
    # Continue the previous terrain into the first 160 pixels of the corridor.
    old=ep_edge('terrain')
    left=np.asarray(old.crop((239,0,240,H))).copy()
    material=np.asarray(terrain).copy()
    blend=smooth(np.arange(160)/160)[None,:,None]
    old_rgb=left[:,:,:3].astype(float)
    target=material[:,:160,:]
    both=(left[:,:,3:4]>0)&(target[:,:,3:4]>0)
    mixed=old_rgb*(1-blend)+target[:,:,:3]*blend
    target[:,:,:3]=np.where(both,mixed,target[:,:,:3]).astype('uint8')
    material[:,0:1,:]=left
    terrain=Image.fromarray(material)
    for x in [100,350,660,990,1270]:
        for j in range(3):
            px=max(0,min(W-125,x+R.randrange(-45,46)))
            rock=rocks[R.randrange(4)]
            composite_at(terrain,rock,px,floor[px]+12-rock.height)
        for j in range(5):
            px=max(0,min(W-65,x+R.randrange(-45,65)))
            c=corals[R.randrange(6)]
            composite_at(terrain,c,px,floor[px]+6-c.height)
        for j in range(4):
            px=max(0,min(W-48,x+R.randrange(-75,75)))
            g=grasses[R.randrange(4)]
            composite_at(terrain,g,px,floor[px]+7-g.height)
        if x>200:
            px=min(W-45,x+35)
            composite_at(terrain,anemones[x%2],px,floor[px]+7-40)
            px=min(W-62,x-30)
            composite_at(terrain,brains[x%2],px,floor[px]+8-37)
            px=min(W-45,x+75)
            composite_at(terrain,sponges[x%2],px,floor[px]+7-48)
            composite_at(terrain,stars[0],px-20,floor[px]+3)
    tiles(terrain,'terrain')
    foreground=Image.new('RGBA',(W,H))
    # Foreground grass is placed and animated by the scene at these roots.
    tiles(foreground,'foreground')
    meta={'seed':7418,'width':W,'height':H,'tileWidth':T,'tileHeight':270,
          'floorStep':8,'floor':floor[::8].astype(int).tolist(),
          'layers':['water','distant','terrain','foreground'],'columns':3,'rows':3,
          'grassRoots':[[x,int(floor[x])+12,i%4] for i,x in enumerate([55,230,470,760,1090,1330])]}
    (OUT/'manifest.json').write_text(json.dumps(meta,separators=(',',':')))
    preview=water.copy()
    for layer in [distant,terrain,foreground]:preview.alpha_composite(layer)
    preview.crop((480,450,960,720)).save(OUT/'caribbean-preview.png')
    sheet=Image.new('RGB',(400,320),'#17465a');sd=ImageDraw.Draw(sheet)
    for row,(label,items) in enumerate([('Limestone',rocks),('Coral',corals),('Seagrass',grasses),('Fish',fishs)]):
        sd.text((5,row*80+2),label,fill='white')
        for i,im in enumerate(items):sheet.paste(im,(i*65+5,row*80+15),im)
    sheet.save(OUT/'asset-contact-sheet.png')

if __name__=='__main__':main()
