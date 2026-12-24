"""Make the small card pictures used in grids (site/assets/thumb). Run after adding cards: python3 scripts/make-thumbs.py  (needs Pillow)"""
from pathlib import Path
from PIL import Image
src = Path(__file__).resolve().parent.parent / 'site' / 'assets'
(src / 'thumb').mkdir(exist_ok=True)
for f in sorted(src.glob('cat-*.jpg')):
    out = src / 'thumb' / f.name
    if out.exists() and out.stat().st_mtime >= f.stat().st_mtime:
        continue
    im = Image.open(f).convert('RGB')
    im.thumbnail((560, 560))
    im.save(out, 'JPEG', quality=74, optimize=True, progressive=True)
print(sum(f.stat().st_size for f in (src / 'thumb').glob('*.jpg')) // 1024, 'KB of thumbnails')
