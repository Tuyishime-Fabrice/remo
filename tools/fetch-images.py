#!/usr/bin/env python3
"""Copy REMO's images from the WordPress media library into assets/img/.

Run once from the repository root, on a machine that can reach remo.rw:

    python3 -m pip install Pillow
    python3 tools/fetch-images.py

For each entry in tools/image-sources.json it downloads the original,
writes resized files plus a WebP copy, then corrects the width and
height attributes in the HTML so they match the files written.

Photos: 1600 px and 800 px wide, JPEG and WebP.
Logos: at most 400 px wide, PNG or JPEG plus WebP. SVG logos are copied.
Brand mark: 96 px (header) and 120 px (footer), PNG and WebP.
Icon: favicon.ico (16, 32, 48), icon-192.png, apple-touch-icon.png (180).
"""
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "assets" / "img"
SOURCES = json.loads((ROOT / "tools" / "image-sources.json").read_text())


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "remo-image-migration"})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read()


def fit(im, width):
    if im.width <= width:
        return im.copy()
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def save(im, path, fmt):
    path.parent.mkdir(parents=True, exist_ok=True)
    if fmt == "jpg":
        im.convert("RGB").save(path.with_suffix(".jpg"), "JPEG", quality=82, optimize=True, progressive=True)
    elif fmt == "png":
        im.save(path.with_suffix(".png"), "PNG", optimize=True)
    elif fmt == "webp":
        im.save(path.with_suffix(".webp"), "WEBP", quality=80, method=6)
    return im.size


sizes = {}  # served path -> (width, height)
failed = []
for entry in SOURCES:
    out = IMG / entry["out"]
    try:
        data = fetch(entry["url"])
    except Exception as err:  # keep going; report at the end
        failed.append((entry["url"], str(err)))
        continue
    kind = entry["kind"]
    if kind == "logo" and entry.get("fmt") == "svg":
        out.parent.mkdir(parents=True, exist_ok=True)
        out.with_suffix(".svg").write_bytes(data)
        box = re.search(rb'viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)', data)
        if box:
            sizes["/assets/img/" + entry["out"] + ".svg"] = (round(float(box.group(1))), round(float(box.group(2))))
        continue
    im = Image.open(io.BytesIO(data))
    im = im.convert("RGBA") if im.mode in ("P", "LA", "RGBA") or "transparency" in im.info else im.convert("RGB")
    rel = "/assets/img/" + entry["out"]
    if kind == "photo":
        for width, suffix in ((1600, ""), (800, "-800")):
            small = fit(im, width)
            target = out.with_name(out.name + suffix)
            sizes[rel + suffix + ".jpg"] = save(small, target, "jpg")
            save(small, target, "webp")
    elif kind == "logo":
        small = fit(im, 400)
        sizes[rel + "." + entry["fmt"]] = save(small, out, entry["fmt"])
        save(small, out, "webp")
    elif kind == "mark":
        for px in (96, 120):
            small = im.resize((px, round(im.height * px / im.width)), Image.LANCZOS)
            target = out.with_name(f"{out.name}-{px}")
            sizes[f"{rel}-{px}.png"] = save(small, target, "png")
            save(small, target, "webp")
    elif kind == "icon":
        square = im.convert("RGBA")
        out.parent.mkdir(parents=True, exist_ok=True)
        square.save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
        square.resize((192, 192), Image.LANCZOS).save(out.with_name("icon-192.png"), optimize=True)
        square.resize((180, 180), Image.LANCZOS).save(out.with_name("apple-touch-icon.png"), optimize=True)
        square.resize((32, 32), Image.LANCZOS).save(out.with_name("icon-32.png"), optimize=True)

# Make declared dimensions match the files on disk.
tag = re.compile(r'<img\b[^>]*>')
pages = [p for p in ROOT.rglob("*.html") if "node_modules" not in p.parts]
for page in pages:
    html = page.read_text(encoding="utf-8")

    def fix(m):
        t = m.group(0)
        src = re.search(r'\ssrc="([^"]+)"', t)
        if not src or src.group(1) not in sizes:
            return t
        if "/brand/" in src.group(1):
            return t  # the header and footer mark keeps its display size
        w, h = sizes[src.group(1)]
        t = re.sub(r'\swidth="\d+"', f' width="{w}"', t)
        return re.sub(r'\sheight="\d+"', f' height="{h}"', t)

    new = tag.sub(fix, html)
    if new != html:
        page.write_text(new, encoding="utf-8")

# Keep the logo sizes in the partner data in step, so tiles the build makes stay right.
data_file = ROOT / "assets" / "data" / "partners.json"
if data_file.exists():
    data = json.loads(data_file.read_text(encoding="utf-8"))
    for p in data["partners"]:
        if p.get("logo") in sizes:
            p["logoWidth"], p["logoHeight"] = sizes[p["logo"]]
    data_file.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

print(f"Wrote {len(sizes)} images (plus WebP copies).")
if failed:
    print("Could not download:")
    for url, err in failed:
        print(f"  {url}  ({err})")
    sys.exit(1)
