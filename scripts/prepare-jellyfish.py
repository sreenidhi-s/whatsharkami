"""Crop the supplied jellyfish sheet's swimming row into equal animation cells."""
from pathlib import Path
from sys import argv
from PIL import Image

sheet = Image.open(argv[1]).convert("RGBA")
if sheet.size != (224, 160):
    raise ValueError("Expected the 224 × 160 jellyfish sheet")
out = Path("assets/explore/jellyfish")
out.mkdir(parents=True, exist_ok=True)
atlas = Image.new("RGBA", (16 * 5, 20))
for i in range(5):
    frame = sheet.crop((i * 32 + 8, 32 + 7, i * 32 + 24, 32 + 27))
    atlas.paste(frame, (i * 16, 0))
atlas.save(out / "swim.png", optimize=True)
