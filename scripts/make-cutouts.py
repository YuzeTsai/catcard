"""Cut the cats out of their photos for the 3D battle (site/assets/cut) and note where each one sat in cards.json.
Run on a Mac after adding cards: python3 scripts/make-cutouts.py  (macOS 14+, Pillow, numpy). A cat that cannot be found gets a soft oval."""
import json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
root = Path(__file__).resolve().parent.parent
site, out = root / 'site', root / 'site' / 'assets' / 'cut'
raw = Path(sys.argv[1]) if len(sys.argv) > 1 else None  # reuse finished PNGs from a folder
out.mkdir(exist_ok=True)
cards = json.loads((site / 'cards.json').read_text('utf8'))
todo = [c for c in cards if not c.get('cut') or not (out / f"cat-{c['id']}.webp").exists()]
if todo and not raw:
    raw = Path(tempfile.mkdtemp())
    subprocess.run(['swiftc', str(root / 'scripts/cutout.swift'), '-o', str(raw / 'cutout')], check=True)
    subprocess.run([str(raw / 'cutout'), str(raw), *[str(site / c['image']) for c in todo]], check=True)

def tidy(alpha):  # drop loose specks: keep blobs at least 6% as big as the largest
    small = np.asarray(alpha.resize((128, 128))) > 90
    label, sizes = np.zeros((128, 128), int), [0]
    for y, x in zip(*np.nonzero(small)):
        if label[y, x]:
            continue
        n, stack, count = len(sizes), [(y, x)], 0
        label[y, x] = n
        while stack:
            a, b = stack.pop(); count += 1
            for u, v in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= u < 128 and 0 <= v < 128 and small[u, v] and not label[u, v]:
                    label[u, v] = n; stack.append((u, v))
        sizes.append(count)
    keep = np.isin(label, [i for i, s in enumerate(sizes) if i and s >= .06 * max(sizes)])
    mask = Image.fromarray((keep * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).resize(alpha.size)
    return Image.fromarray(np.minimum(np.asarray(alpha), np.asarray(mask)))

for c in todo:
    png = raw / f"cat-{c['id']}.png"
    if png.exists():
        im = Image.open(png).convert('RGBA'); im.putalpha(tidy(im.getchannel('A')))
    else:
        im = Image.open(site / c['image']).convert('RGBA')
        a = Image.new('L', im.size); ImageDraw.Draw(a).ellipse((im.width * .04, im.height * .04, im.width * .96, im.height * .96), fill=255)
        im.putalpha(a.filter(ImageFilter.GaussianBlur(min(im.size) * .03)))
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    c['cut'] = [round(v, 3) for v in (x0 / im.width, y0 / im.height, (x1 - x0) / im.width, (y1 - y0) / im.height, im.width / im.height)]
    im = im.crop((x0, y0, x1, y1)); im.thumbnail((640, 640)); im.save(out / f"cat-{c['id']}.webp", quality=82, method=6)
(site / 'cards.json').write_text(json.dumps(cards, ensure_ascii=False), 'utf8')
print(len(todo), 'cats cut out,', sum(f.stat().st_size for f in out.glob('*.webp')) // 1024, 'KB in total')
