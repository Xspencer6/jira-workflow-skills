"""Draw numbered highlight boxes on an existing screenshot (phone screenshots, or any PNG).

python annotate.py <in.png> <out.png> --box "x,y,w,h|Label" [--box ...] [--blur "x,y,w,h"] ...

Coordinates are in the image's own pixels (open the image to read them).
Same look as capture-web.mjs: red rounded box, numbered label.
"""
import argparse
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RED = (225, 29, 72)


def rect(spec):
    x, y, w, h = (int(float(v)) for v in spec.split(","))
    return x, y, w, h


def font(size):
    for name in ("segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("src")
    p.add_argument("out")
    p.add_argument("--box", action="append", default=[])
    p.add_argument("--blur", action="append", default=[])
    a = p.parse_args()

    img = Image.open(a.src).convert("RGB")
    scale = max(1, round(img.width / 1000))
    for spec in a.blur:
        x, y, w, h = rect(spec)
        region = img.crop((x, y, x + w, y + h)).filter(ImageFilter.GaussianBlur(12 * scale))
        img.paste(region, (x, y))

    draw = ImageDraw.Draw(img)
    f = font(16 * scale)
    for i, spec in enumerate(a.box, 1):
        coords, _, label = spec.partition("|")
        x, y, w, h = rect(coords)
        pad, line = 6 * scale, 3 * scale
        draw.rounded_rectangle((x - pad, y - pad, x + w + pad, y + h + pad), radius=8 * scale, outline=RED, width=line)
        text = f"{i}  {label.strip()}" if label.strip() else str(i)
        tw, th = draw.textbbox((0, 0), text, font=f)[2:]
        tx = max(2, x - pad)
        ty = y - pad - th - 14 * scale if y - pad - th - 14 * scale > 0 else y + h + pad + 4 * scale
        draw.rounded_rectangle((tx, ty, tx + tw + 16 * scale, ty + th + 10 * scale), radius=6 * scale, fill=RED)
        draw.text((tx + 8 * scale, ty + 4 * scale), text, fill="white", font=f)

    img.save(a.out)
    print(a.out)


if __name__ == "__main__":
    main()
