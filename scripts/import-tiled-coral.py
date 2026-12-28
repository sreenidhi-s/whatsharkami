"""Import the supplied coral TMX into runtime JSON. Run from the repository root.

Usage: python scripts/import-tiled-coral.py <forwhatsharkami folder>
The supplied TMX references two absent TSX files. Their GID ranges are
resolved from the numbered background layers and the coral object archive.
"""
import json
import shutil
import sys
import xml.etree.ElementTree as ET
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

source = Path(sys.argv[1])
out = Path("assets/explore/tiled/coral-reef")
out.mkdir(parents=True, exist_ok=True)
root = ET.parse(source / "maps/regions/coral_reef.tmx").getroot()
background = source / "maps/tilesets/background 1"
images = {}
for gid in range(1, 6):
    name = f"background-{gid}.png"
    shutil.copyfile(background / f"{gid}.png", out / name)
    images[gid] = {"image": name}
shutil.copyfile(background / "orig_big.png", out / "background.png")
with ZipFile(source / "assets/coral-reef-objects-tiled.zip") as archive:
    tsx = ET.fromstring(archive.read("coral-reef-objects/coral-reef-objects.tsx"))
    for tile in tsx.findall("tile"):
        image = tile.find("image").get("source")
        name = Path(image).name
        (out / name).write_bytes(archive.read("coral-reef-objects/" + image))
        images[6 + int(tile.get("id"))] = {"image": name}

def common(node):
    return {
        "name": node.get("name", ""), "visible": node.get("visible", "1") != "0",
        "opacity": float(node.get("opacity", 1)), "tint": node.get("tintcolor", "#ffffff"),
        "x": float(node.get("offsetx", 0)), "y": float(node.get("offsety", 0)),
        "parallaxx": float(node.get("parallaxx", 1)), "parallaxy": float(node.get("parallaxy", 1)),
        "blend": node.get("blendmode", "normal")
    }

layers = []
for node in root:
    if node.tag == "objectgroup":
        layer = common(node)
        layer.update(type="objects", draworder=node.get("draworder", "topdown"), objects=[])
        for obj in node.findall("object"):
            raw = int(obj.get("gid", 0))
            gid = raw & 0x0fffffff
            if not gid:
                continue
            if gid not in images:
                raise ValueError(f"Unknown GID {gid}")
            layer["objects"].append({
                **images[gid], "id": int(obj.get("id")), "x": float(obj.get("x", 0)),
                "y": float(obj.get("y", 0)), "width": float(obj.get("width", 0)),
                "height": float(obj.get("height", 0)), "rotation": float(obj.get("rotation", 0)),
                "flipH": bool(raw & 0x80000000), "flipV": bool(raw & 0x40000000),
                "flipD": bool(raw & 0x20000000), "visible": obj.get("visible", "1") != "0"
            })
        layers.append(layer)
    elif node.tag == "imagelayer":
        layers.append({**common(node), "type": "image", "image": "background.png",
                       "repeatx": node.get("repeatx") == "1", "repeaty": node.get("repeaty") == "1"})
    elif node.tag == "layer":
        data = node.find("data")
        if data is not None and (data.text or "").strip():
            raise ValueError("Nonempty tile layer requires tile conversion")
        layers.append({**common(node), "type": "empty"})
    elif node.tag == "group":
        raise ValueError("Nested layers require conversion")
(out / "map.json").write_text(json.dumps({"tilewidth": 32, "tileheight": 32,
    "width": 2304, "height": 1296, "layers": layers}, indent=2), encoding="utf-8")
