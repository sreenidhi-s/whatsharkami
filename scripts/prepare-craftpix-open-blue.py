"""Prepare game-only textures from the locally licensed CraftPix ZIP.

Usage: python scripts/prepare-craftpix-open-blue.py path/to/pack.zip
The archive and editable originals are never copied into the repository.
"""
from io import BytesIO
from pathlib import Path
from sys import argv
from zipfile import ZipFile
from PIL import Image

OUT = Path("assets/explore/open-blue")
OUT.mkdir(parents=True, exist_ok=True)

with ZipFile(argv[1]) as pack:
    def layer(background, number):
        return Image.open(BytesIO(pack.read(f"background {background}/{number}.png"))).convert("RGBA")

    def repeat_row(image, width):
        result = Image.new("RGBA", (width, image.height))
        for i, x in enumerate(range(0, width, image.width)):
            part = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if i % 2 else image
            result.paste(part, (x, 0))
        return result

    def soften(image, horizontal=110, vertical=0):
        # Quantized alpha keeps the transition on the pixel grid.
        alpha = image.getchannel("A")
        pixels = alpha.load()
        for y in range(image.height):
            for x in range(image.width):
                edge = min(1, x / horizontal, (image.width - 1 - x) / horizontal)
                if vertical:
                    edge *= min(1, y / vertical, (image.height - 1 - y) / vertical)
                pixels[x, y] = round(pixels[x, y] * round(edge * 8) / 8)
        image.putalpha(alpha)
        return image

    surface = layer(1, 1).crop((0, 0, 576, 130))
    # Fade the surface into the shared world water below.
    a = surface.getchannel("A")
    for y in range(105, 130):
        a.paste(round(255 * (129 - y) / 24 / 8) * 8, (0, y, 576, y + 1))
    surface.putalpha(a)
    result = Image.new("RGBA", (1440, 540))
    result.paste(repeat_row(surface, 1440), (0, 0))
    soften(result).save(OUT / "surface.png", optimize=True)

    for number, name, crop in [
        (3, "distant-rock", (0, 130, 576, 324)),
        (4, "sand", (0, 235, 576, 324)),
        (5, "reef-edges", (0, 169, 576, 324)),
        (2, "fish", (0, 126, 576, 235)),
    ]:
        part = layer(1, number).crop(crop)
        result = Image.new("RGBA", (1440, 540))
        result.paste(repeat_row(part, 1440), (0, crop[1] if number == 2 else 540 - part.height))
        soften(result).save(OUT / f"{name}.png", optimize=True)

    # A single wreck, with its surrounding seabed feathered into Open Blue.
    wreck = layer(3, 3).crop((0, 65, 576, 324))
    soften(wreck, horizontal=65).save(OUT / "shipwreck.png", optimize=True)
    for number, name in [(4, "wreck-particles"), (5, "wreck-bubbles")]:
        part = layer(3, number).crop((0, 0, 576, 200))
        soften(part, horizontal=65, vertical=12).save(OUT / f"{name}.png", optimize=True)
