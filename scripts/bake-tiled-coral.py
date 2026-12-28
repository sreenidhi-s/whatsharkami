"""Prepare independent Coral Reef layers at native art resolution.

Tiled coordinates are four times the 576 x 324 source art resolution.
Use a uniform 1/4 conversion for positions, dimensions and rotation anchors.
"""
from pathlib import Path
from PIL import Image, ImageChops
import json, math

root = Path("assets/explore/tiled/coral-reef")
data = json.loads((root / "map.json").read_text(encoding="utf-8"))
out = root / "native"
out.mkdir(exist_ok=True)
W, H = 576, 324

def load(name, tint="#c7b6eb"):
    im = Image.open(root / name).convert("RGBA")
    if tint.lower() != "#ffffff":
        rgb = ImageChops.multiply(im.convert("RGB"), Image.new("RGB", im.size, tuple(bytes.fromhex(tint[1:]))))
        rgb.putalpha(im.getchannel("A"))
        return rgb
    return im

surface = load("background-1.png")
base = ImageChops.multiply(Image.new("RGB",(1,1),(7,126,171)), Image.new("RGB",(1,1),(199,182,235))).getpixel((0,0))
pixels = surface.load()
for y in range(H):
    for x in range(W):
        if pixels[x,y][:3] == base or y >= 140:
            pixels[x,y] = (0,0,0,0)
surface.save(out / "surface.png")
for name,n in [("distant",3),("seabed",4),("reef",5)]:
    load(f"background-{n}.png").save(out / f"{name}.png")

foreground = Image.new("RGBA",(W,H))
for layer in data["layers"]:
    if layer["name"] != "corals" or not layer["visible"]:
        continue
    for o in sorted(layer["objects"],key=lambda o:o["y"]):
        if not o["visible"] or min(o["width"],o["height"]) <= 0:
            continue
        w,h = max(1,round(o["width"]/4)),max(1,round(o["height"]/4))
        im = load(o["image"],layer["tint"]).resize((w,h),Image.Resampling.NEAREST)
        if o["flipD"]: im=im.transpose(Image.Transpose.TRANSPOSE)
        if o["flipH"]: im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if o["flipV"]: im=im.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        angle=math.radians(o["rotation"])
        c,s=math.cos(angle),math.sin(angle)
        corners=[(x*c-y*s,x*s+y*c) for x,y in [(0,0),(w,0),(0,-h),(w,-h)]]
        left,top=math.floor(min(p[0] for p in corners)),math.floor(min(p[1] for p in corners))
        right,bottom=math.ceil(max(p[0] for p in corners)),math.ceil(max(p[1] for p in corners))
        rotated=im.transform((right-left,bottom-top),Image.Transform.AFFINE,
            (c,s,c*left+s*top,-s,c,-s*left+c*top+h),Image.Resampling.NEAREST)
        foreground.alpha_composite(rotated,(round((o["x"]+layer["x"])/4+left),round((o["y"]+layer["y"])/4+top)))
    if layer["opacity"] != 1:
        foreground.putalpha(foreground.getchannel("A").point(lambda a: round(a*layer["opacity"])))
foreground.save(out / "corals.png")

# Continue the opaque seabed below the authored map. The first row matches
# its bottom edge and the mirrored sand retains native pixels.
sand = load("background-4.png").crop((0,243,W,H))
under = sand.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
reef = load("background-5.png").crop((0,243,W,H)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
alpha = reef.getchannel("A").load()
for y in range(reef.height):
    for x in range(reef.width):
        # Dither the reef into the underlying sand instead of a hard cutoff.
        if ((x * 13 + y * 7) % 16) / 16 > 1 - y / reef.height:
            alpha[x,y] = 0
under.alpha_composite(reef)
under.save(out / "underfloor.png")
