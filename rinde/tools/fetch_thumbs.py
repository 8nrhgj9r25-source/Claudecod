"""Download missing candidate thumbnails slowly (Wikimedia rate limits) and build contact sheets.
usage: fetch_thumbs.py <dir> [max_per_slug]"""
import json, os, sys, time, io, urllib.request
from PIL import Image, ImageDraw, ImageFont
UA = "RindeImageCurator/1.0 (recipe app image curation)"
D = sys.argv[1]; MAXN = int(sys.argv[2]) if len(sys.argv) > 2 else 8
cands = json.load(open(os.path.join(D, 'candidates.json')))
def get(url):
    delay = 8
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                return r.read()
        except Exception as e:
            if '429' in str(e): time.sleep(delay); delay = min(delay * 2, 90); continue
            raise
    raise RuntimeError('gave up')
for slug, cs in cands.items():
    for i, c in enumerate(cs[:MAXN]):
        p = os.path.join(D, f"{slug}__{i}.jpg")
        if os.path.exists(p): continue
        try:
            b = get(c["thumb"]); Image.open(io.BytesIO(b)).convert("RGB").save(p, quality=85)
        except Exception as e:
            print("fail", slug, i, e, flush=True)
        time.sleep(1.6)
TW, TH = 210, 158; COLS = MAXN
try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
except: font = ImageFont.load_default()
slugs = list(cands.keys())
for s in range(0, len(slugs), 6):
    chunk = slugs[s:s+6]
    sheet = Image.new("RGB", (COLS*(TW+4)+4, len(chunk)*(TH+26)+4), (30,30,30)); d = ImageDraw.Draw(sheet)
    for ri, slug in enumerate(chunk):
        y = 4 + ri*(TH+26); d.text((6, y), slug, fill=(255,220,120), font=font)
        for ci in range(COLS):
            p = os.path.join(D, f"{slug}__{ci}.jpg")
            if not os.path.exists(p): continue
            im = Image.open(p); w, h = im.size; sc = max(TW/w, TH/h); im = im.resize((int(w*sc)+1, int(h*sc)+1)); w, h = im.size
            im = im.crop(((w-TW)//2, (h-TH)//2, (w-TW)//2+TW, (h-TH)//2+TH)); x = 4 + ci*(TW+4)
            sheet.paste(im, (x, y+20)); d.rectangle([x, y+20, x+22, y+40], fill=(0,0,0)); d.text((x+5, y+21), str(ci), fill=(255,255,255), font=font)
    sheet.save(os.path.join(D, f"sheet_{s//6:02d}.jpg"), quality=82)
print("sheets done", flush=True)
