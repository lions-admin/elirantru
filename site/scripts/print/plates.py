"""Nine sequence plates, all 2:3, at 320, 480, 640 and 1280 wide (320 and 480 for phones, where a plate is
about 36vw: 1x and 3x screens). Crop windows (x0,y0,f) = left/top as fractions of the source, f = crop height fraction.
Run: python3 site/scripts/print/plates.py"""
import os, json
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
SRC = os.path.join(ROOT, 'media-src', 'src')
OUT = os.path.join(ROOT, 'site', 'public', 'print', 'plates')
# id, verb, crop (x0, y0, f) ; width fraction derived from 2:3
SEQ = [
 ('0934', 'להדליק', (0.02, 0.20, 0.78)),
 ('527760', 'לחכות', (0.0, 0.0, 1.0)),
 ('528358', 'לתלות', (0.0, 0.0, 1.0)),
 ('528383', 'לפרוס', (0.0, 0.0, 0.90)),
 ('528042', 'לזלף', (0.0, 0.02, 0.92)),
 ('528002', 'להגיש', (0.0, 0.0, 1.0)),
 ('528257', 'לטעום', (0.12, 0.14, 0.80)),
 ('0660', 'להרים כוס', (0.10, 0.20, 0.80)),
 ('528572', 'לרקוד', (0.49, 0.0, 1.0)),
]

def crop(i, c):
    im = Image.open(os.path.join(SRC, f'moshiks-{i}.jpg')).convert('RGB')
    W, H = im.size
    x0, y0, f = c
    h = f * H; w = h * 2 / 3
    x0p, y0p = x0 * W, y0 * H
    if x0p + w > W: x0p = W - w
    if y0p + h > H: y0p = H - h
    return im.crop((round(x0p), round(y0p), round(x0p + w), round(y0p + h)))

def main():
    os.makedirs(OUT, exist_ok=True)
    man = []
    for n, (i, verb, c) in enumerate(SEQ, 1):
        im = crop(i, c)
        files = {}
        for w, h in ((320, 480), (480, 720), (640, 960), (1280, 1920)):
            fn = f'{n:02d}-{i}-{w}.webp'
            im.resize((w, h), Image.LANCZOS).save(os.path.join(OUT, fn), quality=(68 if i == '0660' else 80), method=6)
            files[str(w)] = fn
        man.append({'n': n, 'id': i, 'verb': verb, 'files': files, 'width': 640, 'height': 960, 'width2x': 1280, 'height2x': 1920})
    json.dump(man, open(os.path.join(OUT, 'plates.json'), 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
