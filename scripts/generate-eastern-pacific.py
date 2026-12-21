"""Generate deterministic, native-resolution Eastern Pacific game art. Requires Pillow and numpy."""
from pathlib import Path
import json
import shutil
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/explore/eastern-pacific'
SHARKS = ROOT / 'assets/explore/sharks'
OUT.mkdir(parents=True, exist_ok=True)
SHARKS.mkdir(parents=True, exist_ok=True)
W, H, TILE = 2880, 810, 480
SEED = 1847
R = random.Random(SEED)
N = np.random.default_rng(SEED)

def noise(w, h, scale):
    small = N.integers(0, 256, (max(2, h // scale + 1), max(2, w // scale + 1)), dtype=np.uint8)
    return np.asarray(Image.fromarray(small).resize((w, h), Image.Resampling.BICUBIC)).astype(float) / 255

def rgb(hexcode):
    return np.array(tuple(bytes.fromhex(hexcode)), dtype=float)

def image(array):
    return Image.fromarray(np.clip(array, 0, 255).astype('uint8'), 'RGB')

def save_tiles(im, layer):
    folder = OUT / layer
    folder.mkdir(exist_ok=True)
    for y in range(0, H, 270):
        for x in range(0, W, TILE):
            im.crop((x, y, x + TILE, y + 270)).save(folder / f'{x // TILE}-{y // 270}.png', optimize=True)

def water():
    yy, xx = np.mgrid[0:H, 0:W]
    depth = np.clip(yy / H, 0, 1)[..., None]
    col = rgb('35c8c4') * (1 - depth) + rgb('12445b') * depth
    cloud = (noise(W,H,64) - .5) * 19 + (noise(W,H,12) - .5) * 9 + (noise(W,H,3)-.5)*4
    rays = np.maximum(0, np.cos((xx + yy * .37) / 64)) ** 14
    light = rays * np.maximum(0, 1 - yy / 740) * 28
    col = col + (cloud + light)[..., None] * np.array([.65, 1, .85])
    im = image(col).convert('RGBA')
    d = ImageDraw.Draw(im, 'RGBA')
    # Broken, irregular horizontal surface glints.
    for _ in range(1900):
        x, y = R.randrange(W), R.randrange(0, 36)
        d.line((x,y,x+R.randrange(2,19),y), fill=R.choice([(164,238,210,100),(19,122,142,110),(89,210,194,120)]))
    return im

def rock(w, h, seed, arch=False):
    rng = random.Random(seed)
    mask = Image.new('L', (w,h))
    d = ImageDraw.Draw(mask)
    points = [(0,h-1)]
    for x in range(0,w,2):
        t = x / max(1,w-1)
        rise = math.sin(math.pi*t) ** .55
        y = h - 2 - rise*h*(.82 + .14*math.sin(t*15+seed) + .08*math.sin(t*32+seed) + rng.uniform(-.025,.025))
        points.append((x, int(y)))
    points.append((w-1,h-1))
    d.polygon(points, fill=255)
    if arch:
        d.ellipse((w*.31,h*.39,w*.72,h*1.38), fill=0)
    m = np.asarray(mask) > 0
    yy, xx = np.mgrid[0:h,0:w]
    grain = noise(w,h,2)*.24 + noise(w,h,6)*.35 + noise(w,h,17)*.41
    strata = np.sin(yy*.72 + xx*.19 + grain*8)
    facets = np.sin(xx*.12 + yy*.16 + grain*3)
    shade = np.clip(.48 + grain*.55 - yy/h*.26 + facets*.12 + strata*.055, 0, 1)
    shade = np.floor(shade*12)/12
    base = rgb('263936') + shade[...,None]*(rgb('c3a569')-rgb('263936'))
    algae = (yy < h*(.44+grain*.22)) & (grain > .40)
    base[algae] = rgb('355d35') + grain[algae,None]*rgb('77934a')
    cracks = (np.abs(np.sin(xx*.16 + yy*.075 + grain*3)) < .09) & (yy>h*.35)
    base[cracks] *= .70
    rgba = np.zeros((h,w,4), dtype=np.uint8)
    rgba[:,:,:3] = np.clip(base,0,255)
    rgba[:,:,3] = m*255
    return Image.fromarray(rgba)

def algae(w,h,seed):
    rng = random.Random(seed)
    im = Image.new('RGBA',(w,h))
    d = ImageDraw.Draw(im)
    for stem in range(7):
        x = rng.randrange(3,w-3)
        top = rng.randrange(0,h//2)
        pts = [(x+round(math.sin(y/8+stem)*3),y) for y in range(top,h)]
        d.line(pts,fill='#487b45',width=2)
        for y in range(top+4,h-3,7):
            px = x+round(math.sin(y/8+stem)*3)
            side = -1 if (y//7)%2 else 1
            d.polygon([(px,y+3),(px+side*5,y-3),(px+side*7,y-4),(px+side*4,y+1)],
                      fill=rng.choice(['#638e44','#86a44f','#9cb457']))
    return im

def coral(w,h,seed):
    rng = random.Random(seed)
    im = Image.new('RGBA',(w,h))
    d = ImageDraw.Draw(im)
    color = rng.choice(['#c57486','#e8a04f','#a581bd','#db8769'])
    for stem in range(5):
        x = int(w*(stem+1)/6)
        top = rng.randrange(3,h//2)
        d.line((x,h-1,x,top),fill=color,width=3)
        for y in range(top+4,h-5,6):
            side = rng.choice([-1,1])
            d.line((x,y+4,x+side*5,y,x+side*6,y-3),fill=color,width=2)
    return im

def main():
    shared = OUT / 'shared'
    shared.mkdir(exist_ok=True)
    rocks = [rock(80+i*13,42+i*7,SEED+i, i==7) for i in range(8)]
    plants = [algae(24+i*3,35+i*6,SEED+i) for i in range(5)]
    corals = [coral(28+i*3,26+i*2,SEED+i) for i in range(6)]
    for kind, items in [('rock',rocks),('algae',plants),('coral',corals)]:
        for i, item in enumerate(items): item.save(shared / f'{kind}-{i}.png')
    # Small, transparent schooling fish. The gold bars follow the body contour.
    for i in range(3):
        fish=Image.new('RGBA',(22,12))
        d=ImageDraw.Draw(fish)
        d.polygon([(1,2),(6,5),(6,7),(1,10),(3,6)],fill='#b79851')
        d.ellipse((5,2,20,9),fill=['#dbc775','#a4c7b2','#c6a85b'][i],outline='#34565a')
        for x in [9,12,15]: d.line((x,3,x-1,8),fill='#52685a',width=1)
        d.point((18,5),fill='#203e46')
        fish.save(shared/f'fish-{i}.png')
    save_tiles(water(), 'water')
    far = Image.new('RGBA',(W,H))
    for x in range(-120,W,135):
        r = rock(R.randrange(150,280),R.randrange(90,175),R.randrange(10000))
        tint = Image.new('RGBA',r.size,(22,88,92,105))
        alpha = np.asarray(r.getchannel('A')).astype(float)
        fade = np.clip((r.height-1-np.arange(r.height))/32,0,1)[:,None]
        tint.putalpha(Image.fromarray((alpha*fade*.22).astype('uint8')))
        far.alpha_composite(tint,(x,550-r.height+R.randrange(-25,25)))
    save_tiles(far,'distant')
    yy, xx = np.mgrid[0:H,0:W]
    floor = np.clip(675 + 38*np.sin(xx/170) + 24*np.sin(xx/67+1) + 12*np.sin(xx/27),620,750).astype(int)
    grain = noise(W,H,3)*.35 + noise(W,H,13)*.4 + noise(W,H,42)*.25
    depth = yy - floor
    shade = np.floor((grain*.8 + .15)*10)/10
    sand = rgb('5b5940') + shade[...,None]*(rgb('c5ab67')-rgb('5b5940'))
    sand += (np.sin(xx*.19 + yy*.55 + grain*3)> .8)[...,None]*np.array([10,9,5])
    arr = np.zeros((H,W,4),dtype=np.uint8)
    arr[:,:,:3] = np.clip(sand,0,255)
    arr[:,:,3] = (depth>=0)*255
    terrain = Image.fromarray(arr)
    # Grouped landmarks leave broad swimming lanes between outcrops.
    for center in [110,380,715,1060,1400,1720,2060,2420,2730]:
        for j in range(5):
            x = max(0,min(W-180,center+R.randrange(-90,91)))
            r = rocks[R.randrange(7)]
            bottom = int(floor[H-1,x])+R.randrange(4,25)
            terrain.alpha_composite(r,(x,bottom-r.height))
        for j in range(6):
            x = max(0,min(W-32,center+R.randrange(-90,91)))
            p = plants[R.randrange(5)]
            terrain.alpha_composite(p,(x,int(floor[H-1,x])+8-p.height))
    for x in [560,1510,2250]:
        r = rocks[7]
        terrain.alpha_composite(r,(x,int(floor[H-1,x])+12-r.height))
    save_tiles(terrain,'terrain')
    foreground = Image.new('RGBA',(W,H))
    for x in range(20,W-35,89):
        p = plants[R.randrange(5)]
        foreground.alpha_composite(p,(x,int(floor[H-1,x])+19-p.height))
    save_tiles(foreground,'foreground')
    # Collision follows the same continuous floor used by the art.
    meta = {'seed':SEED,'width':W,'height':H,'tileWidth':TILE,'tileHeight':270,
            'columns':W//TILE,'rows':H//270,'floor':floor[H-1,::8].tolist(),
            'floorStep':8,'layers':['water','distant','terrain','foreground']}
    (OUT/'manifest.json').write_text(json.dumps(meta,separators=(',',':')))
    temp = Path.home() / 'AppData/Local/Temp'
    manifest_path = SHARKS/'manifest.json'
    manifest = json.loads((manifest_path if manifest_path.exists() else temp/'manifest.json').read_text(encoding='utf-8-sig'))
    for entry in manifest.values():
        if not (SHARKS/entry['file']).exists():
            shutil.copyfile(temp / entry['file'], SHARKS / entry['file'])
    manifest_path.write_text(json.dumps(manifest,indent=2))
    # Compact inspection sheets and a real composite preview.
    full = Image.new('RGBA',(W,H))
    for x in range(6):
        for y in range(3):
            full.paste(Image.open(OUT/'water'/f'{x}-{y}.png'),(x*480,y*270))
    for layer in ['distant','terrain','foreground']:
        for x in range(6):
            for y in range(3):
                full.alpha_composite(Image.open(OUT/layer/f'{x}-{y}.png').convert('RGBA'),(x*480,y*270))
    full.crop((480,510,960,780)).save(OUT/'eastern-pacific-preview.png')
    sheet = Image.new('RGB',(520,310),'#123c50')
    d = ImageDraw.Draw(sheet)
    for row,(label,items) in enumerate([('Rock',rocks),('Algae',plants),('Coral',corals)]):
        d.text((8,row*100+3),label,fill='white')
        for i,item in enumerate(items):
            thumb=item.copy(); thumb.thumbnail((60,70))
            sheet.paste(thumb,(i*64+8,row*100+24),thumb)
    sheet.save(OUT/'asset-contact-sheet.png')
    mood = Image.new('RGB',(720,240),'#123c50')
    d = ImageDraw.Draw(mood)
    for i,(name,colors) in enumerate([
        ('Eastern Pacific',['35c8c4','487b45','aa945c']),('Caribbean',['40d5df','e4c58b','e8a04f']),
        ('Arctic',['54b7d5','294b63','a3d6e7']),('Open Blue',['248dbf','20547f','d2c999']),
        ('Coral Reef',['338cbd','c57486','a581bd']),('Southern Kelp',['387c95','687d42','a5a058'])]):
        x=(i%3)*240; y=(i//3)*120
        d.text((x+10,y+10),name,fill='white')
        for j,c in enumerate(colors): d.rectangle((x+10+j*70,y+35,x+70+j*70,y+100),fill='#'+c)
    mood.save(OUT/'regional-moodboard.png')

if __name__ == '__main__': main()
