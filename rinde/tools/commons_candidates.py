import json, sys, os, urllib.request, urllib.parse, concurrent.futures as cf, io, time
from PIL import Image, ImageDraw, ImageFont
UA = "RindeImageCurator/1.0 (recipe app image curation)"
OUT = sys.argv[2]
os.makedirs(OUT, exist_ok=True)
recipes = json.load(open(sys.argv[1]))

def get(url, tries=5):
    err = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except Exception as e:
            err = e; time.sleep(3 * (i + 1))
    raise err

def legacy_thumb(orig, w=330):
    # https://upload.wikimedia.org/wikipedia/commons/5/51/Name.jpg -> .../commons/thumb/5/51/Name.jpg/330px-Name.jpg
    orig = orig.split("?")[0]
    pre, rest = orig.split("/wikipedia/commons/", 1)
    name = rest.split("/")[-1]
    return f"{pre}/wikipedia/commons/thumb/{rest}/{w}px-{name}"

def search(q, limit=10):
    params = {"action": "query", "format": "json", "generator": "search",
              "gsrsearch": q + " filetype:bitmap", "gsrnamespace": "6", "gsrlimit": str(limit),
              "prop": "imageinfo", "iiprop": "url|size|extmetadata|mime", "iiurlwidth": "330"}
    data = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)))
    pages = sorted(data.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 99))
    res = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        if ii.get("mime") not in ("image/jpeg", "image/png", "image/webp"): continue
        if ii.get("width", 0) < 800: continue
        md = ii.get("extmetadata", {})
        res.append({"title": p["title"], "thumb": legacy_thumb(ii.get("url")), "url": ii.get("url").split("?")[0], "w": ii.get("width"), "h": ii.get("height"),
                    "artist": md.get("Artist", {}).get("value", ""), "license": md.get("LicenseShortName", {}).get("value", ""),
                    "desc": md.get("ImageDescription", {}).get("value", "")[:200]})
    return res

allc = {}
for r in recipes:
    seen = set(); cands = []
    for q in r["q"]:
        try:
            for c in search(q):
                if c["title"] in seen: continue
                seen.add(c["title"]); cands.append(c)
        except Exception as e:
            print("ERR", r["slug"], q, e, file=sys.stderr)
        time.sleep(0.6)
    allc[r["slug"]] = cands[:int(sys.argv[3]) if len(sys.argv) > 3 else 10]
    print(r["slug"], len(cands), file=sys.stderr)
json.dump(allc, open(os.path.join(OUT, "candidates.json"), "w"), ensure_ascii=False, indent=1)
if os.environ.get("NODL"): sys.exit(0)

# download thumbs
jobs = []
for slug, cs in allc.items():
    for i, c in enumerate(cs):
        jobs.append((slug, i, c["thumb"]))
def dl(job):
    slug, i, url = job
    p = os.path.join(OUT, f"{slug}__{i}.jpg")
    if os.path.exists(p): return
    try:
        b = get(url)
        im = Image.open(io.BytesIO(b)).convert("RGB"); im.save(p, quality=85)
    except Exception as e:
        print("DLERR", slug, i, e, file=sys.stderr)
for j in jobs:
    dl(j); time.sleep(0.15)

# sheets: rows = recipes, cols = candidates
TW, TH = 210, 158; COLS = 10; per_sheet = 6
try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
except: font = ImageFont.load_default()
slugs = list(allc.keys())
for s in range(0, len(slugs), per_sheet):
    chunk = slugs[s:s+per_sheet]
    sheet = Image.new("RGB", (COLS*(TW+4)+4, len(chunk)*(TH+26)+4), (30,30,30))
    d = ImageDraw.Draw(sheet)
    for ri, slug in enumerate(chunk):
        y = 4 + ri*(TH+26)
        d.text((6, y), slug, fill=(255,220,120), font=font)
        for ci in range(COLS):
            p = os.path.join(OUT, f"{slug}__{ci}.jpg")
            if not os.path.exists(p): continue
            im = Image.open(p); im.thumbnail((TW*2, TH*2))
            # center crop to TWxTH
            w, h = im.size; sc = max(TW/w, TH/h); im = im.resize((int(w*sc)+1, int(h*sc)+1))
            w, h = im.size; im = im.crop(((w-TW)//2, (h-TH)//2, (w-TW)//2+TW, (h-TH)//2+TH))
            x = 4 + ci*(TW+4)
            sheet.paste(im, (x, y+20))
            d.rectangle([x, y+20, x+22, y+40], fill=(0,0,0)); d.text((x+5, y+21), str(ci), fill=(255,255,255), font=font)
    sheet.save(os.path.join(OUT, f"sheet_{s//per_sheet:02d}.jpg"), quality=82)
print("done", file=sys.stderr)
