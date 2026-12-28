"""Bake native-pixel Kelp Forest and Deep Sea Tiled artwork for Explore.

Usage: python scripts/prepare-tiled-regions.py <forwhatsharkami directory>
The exported TMX has missing external tilesets and overlapping Deep Sea
firstgids. Object IDs below resolve those ambiguities using the supplied
object packs. Source coordinates are uniformly converted at 4:1.
"""
from pathlib import Path
from zipfile import ZipFile
from PIL import Image, ImageChops, ImageOps
import xml.etree.ElementTree as ET
import sys, math, io

src=Path(sys.argv[1])
out=Path("assets/explore/regions")
out.mkdir(parents=True,exist_ok=True)
W,H=576,324
R=Image.Resampling.NEAREST

def read(path):
    return Image.open(path).convert("RGBA")

def tint(im, color):
    if not color or color.lower()=="#ffffff": return im
    rgb=ImageChops.multiply(im.convert("RGB"),Image.new("RGB",im.size,tuple(bytes.fromhex(color[1:]))))
    rgb.putalpha(im.getchannel("A"))
    return rgb

def stamp(canvas, im, obj):
    w=max(1,round(float(obj.get("width","0"))/4))
    h=max(1,round(float(obj.get("height","0"))/4))
    raw=int(obj.get("gid","0"))
    # Some exported objects have mismatched aspect ratios. Fit the source
    # inside the authored box, retaining its bottom-left anchor.
    scale=min(w/im.width,h/im.height)
    iw,ih=max(1,round(im.width*scale)),max(1,round(im.height*scale))
    anchored=Image.new("RGBA",(w,h))
    anchored.alpha_composite(im.resize((iw,ih),R),(0,h-ih))
    im=anchored
    if raw & 0x20000000: im=im.transpose(Image.Transpose.TRANSPOSE)
    if raw & 0x80000000: im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if raw & 0x40000000: im=im.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    w,h=im.size
    angle=math.radians(float(obj.get("rotation","0")))
    c,s=math.cos(angle),math.sin(angle)
    corners=[(x*c-y*s,x*s+y*c) for x,y in [(0,0),(w,0),(0,-h),(w,-h)]]
    l,t=math.floor(min(p[0] for p in corners)),math.floor(min(p[1] for p in corners))
    r,b=math.ceil(max(p[0] for p in corners)),math.ceil(max(p[1] for p in corners))
    im=im.transform((r-l,b-t),Image.Transform.AFFINE,
        (c,s,c*l+s*t,-s,c,-s*l+c*t+h),R)
    canvas.alpha_composite(im,(round(float(obj.get("x","0"))/4+l),round(float(obj.get("y","0"))/4+t)))

def save(im,folder,name):
    im.save(folder/(name+".png"),optimize=True)

def extend(im, width, height, y, fade=True):
    # Centre the authored section and mirror only its extensions. No scaling.
    result=Image.new("RGBA",(width,height))
    origin=(width-im.width)//2
    for n in range(-3,4):
        part=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if n%2 else im
        result.alpha_composite(part,(origin+n*im.width,y))
    if fade:
        a=result.getchannel("A")
        for x in range(width):
            t=min(1,x/56,(width-1-x)/56)
            a.paste(a.crop((x,0,x+1,height)).point(lambda v:round(v*t)),(x,0))
        result.putalpha(a)
    return result

def surface(im):
    # Remove the flat water field, keeping the source's surface detail.
    base=im.getpixel((0,323))[:3]
    px=im.load()
    for y in range(H):
        for x in range(W):
            if px[x,y][:3]==base or y>=150: px[x,y]=(0,0,0,0)
    return im

with ZipFile(src/"assets/kelp-forest-objects-tiled.zip") as z:
    ts=ET.fromstring(z.read("kelp-forest-objects/kelp-forest-objects.tsx"))
    kelp={13+int(t.get("id")):Image.open(io.BytesIO(z.read("kelp-forest-objects/"+t.find("image").get("source")))).convert("RGBA") for t in ts.findall("tile")}
deepdir=src/"assets/deep-sea-objects"
ts=ET.parse(deepdir/"deep-sea-objects.tsx")
deep={1+int(t.get("id")):read(deepdir/t.find("image").get("source")) for t in ts.findall("tile")}

for region,bg in [("kelp-forest",3),("deep-sea",2)]:
    folder=out/region
    folder.mkdir(exist_ok=True)
    root=ET.parse(src/("maps/regions/"+region.replace("-","_")+".tmx")).getroot()
    bgdir=src/("maps/tilesets/background "+str(bg))
    surf=surface(read(bgdir/"1.png"))
    scenery=Image.new("RGBA",(W,H))
    if bg==3:
        scenery=read(bgdir/"6.png")
    else:
        particles=read(bgdir/"3.png")
        # Continue a native seabed beneath the authored deep-sea objects.
        floor=read(src/"maps/tilesets/background 3/6.png")
        gray=floor.convert("L")
        scenery=ImageOps.colorize(gray,(19,32,54),(52,74,94)).convert("RGBA")
        scenery.putalpha(floor.getchannel("A"))
    layers=[Image.new("RGBA",(W,H)) for _ in range(2)]
    swimmers=[]
    for layer in root.findall("objectgroup"):
        name=layer.get("name")
        if name in ("bg","bg_1","bg1"): continue
        dest=layers[0 if name=="rocks" else 1]
        objects=layer.findall("object")
        if layer.get("draworder","topdown")=="topdown":
            objects=sorted(objects,key=lambda o:float(o.get("y","0")))
        for obj in objects:
            if not obj.get("gid") or obj.get("visible")=="0": continue
            gid=int(obj.get("gid")) & 0x0fffffff
            if (bg==3 and gid==37) or (bg==2 and gid in (20,21,22)):
                swimmers.append([round(float(obj.get("x"))/4),round(float(obj.get("y"))/4)])
                continue
            if bg==3:
                # GIDs 1–6 and 7–12 refer to the missing kelp tilesets.
                # Resolve the plant and debris variants from the supplied pack.
                key=({1:15,2:13,3:14,4:16,5:17,6:18,7:13,8:14,9:24,10:25,11:26,12:25}.get(gid,gid))
                im=kelp.get(key)
            else:
                # The two TSX entries share firstgid=1 in this export.
                # Use the deep-sea object pack for object groups.
                im=deep.get(gid)
            if im is None: continue
            stamp(dest,tint(im,layer.get("tintcolor")),obj)
    save(extend(surf,1440,540,0),folder,"surface-world")
    save(extend(scenery,1440,540,216),folder,"floor-world")
    save(extend(layers[0],1440,540,216),folder,"distant-world")
    save(extend(layers[1],1440,540,216),folder,"foreground-world")
    if bg!=3:
        save(extend(particles,1440,540,0),folder,"particles-world")
    else:
        landmark=read(bgdir/"3.png")
        world=Image.new("RGBA",(1440,540))
        world.alpha_composite(landmark,(432,216))
        save(world,folder,"landmark-world")

# Open Blue uses the same supplied coastal art, in native pixels.
folder=out/"open-blue"
folder.mkdir(exist_ok=True)
bgdir=src/"maps/tilesets/background 1"
save(extend(surface(read(bgdir/"1.png")),1440,540,0),folder,"surface-world")
for number,name in [(3,"distant"),(4,"floor"),(5,"foreground")]:
    save(extend(read(bgdir/(str(number)+".png")),1440,540,216),folder,name+"-world")
save(read(bgdir/"2.png"),folder,"fish-source")

# Arctic has no supplied TMX. Reuse the existing rock and surface art with
# an icy palette, fading the bottom so the Open Blue connection stays open.
folder=out/"arctic"
folder.mkdir(exist_ok=True)
def ice(im):
    gray=im.convert("L")
    colored=ImageOps.colorize(gray,(25,55,83),(194,235,247)).convert("RGBA")
    colored.putalpha(im.getchannel("A"))
    return colored
save(extend(ice(surface(read(bgdir/"1.png"))),1440,540,0),folder,"surface-world")
rocks=extend(ice(read(bgdir/"3.png")),1440,540,0)
a=rocks.getchannel("A")
for y in range(460,540):
    a.paste(a.crop((0,y,1440,y+1)).point(lambda v:round(v*(539-y)/79)),(0,y))
rocks.putalpha(a)
save(rocks,folder,"distant-world")
