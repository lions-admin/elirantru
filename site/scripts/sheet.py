"""Contact sheets from a walk directory.
python3 scripts/sheet.py <dir> <prefix-regex> <out-stem> <cols> <scale> [per-sheet]
Labels each tile with its file name."""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont

d, pat, stem, cols, scale = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), float(sys.argv[5])
per = int(sys.argv[6]) if len(sys.argv) > 6 else 10**6
files = sorted(f for f in os.listdir(d) if f.endswith('.png') and re.match(pat, f))
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18)
except Exception:
    font = ImageFont.load_default()
outs = []
for si in range(0, len(files), per):
    chunk = files[si:si + per]
    ims = [Image.open(os.path.join(d, f)).convert('RGB') for f in chunk]
    w, h = int(ims[0].width * scale), int(ims[0].height * scale)
    lab = 26
    rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * (w + 8) + 8, rows * (h + lab + 8) + 8), (60, 60, 60))
    dr = ImageDraw.Draw(sheet)
    for i, (im, f) in enumerate(zip(ims, chunk)):
        x = 8 + (i % cols) * (w + 8)
        y = 8 + (i // cols) * (h + lab + 8)
        dr.text((x + 2, y + 2), f[:-4], fill=(255, 230, 120), font=font)
        sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y + lab))
    o = f'{stem}-{si // per + 1:02d}.jpg' if len(files) > per else f'{stem}.jpg'
    sheet.save(o, quality=86)
    outs.append(o)
print('\n'.join(outs))
