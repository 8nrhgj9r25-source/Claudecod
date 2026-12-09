"""One editorial grade for every recipe photo, so pictures taken by different people look like one set:
neutral whites (from the plate or napkin when there is one), the same exposure and contrast range, similar
colour intensity and a slightly warm, bright finish. Conservative on purpose: it corrects, it doesn't restyle."""
import numpy as np
from PIL import Image, ImageFilter

def grade(im, sharpen=True):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255.0
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    mx, mn = a.max(axis=2), a.min(axis=2)
    sat = np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0)
    # 1. white balance from the brightest near-neutral pixels (plates, cloths); skipped when there are none
    hi = lum >= np.percentile(lum, 93)
    neutral = hi & (sat < 0.22) & (lum < 0.985)
    if neutral.mean() > 0.008:
        ref = a[neutral].mean(axis=0)
        gains = np.clip(ref.mean() / np.maximum(ref, 1e-3), 0.86, 1.16)
        a = a * (1 + 0.75 * (gains - 1))
    # 2. levels: same black and white points for every photo (limited gain, never crushes)
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    lo, hi_ = np.percentile(lum, 0.8), np.percentile(lum, 99.4)
    gain = np.clip(0.955 / max(hi_ - lo, 1e-3), 1.0, 1.4)
    a = (a - lo * 0.85) * gain + 0.02
    # 3. mid-tones: bring the median to a bright, even exposure
    lum = np.clip(a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32), 1e-4, 1)
    med = float(np.median(lum))
    gamma = float(np.clip(np.log(0.53) / np.log(max(min(med, 0.95), 0.05)), 0.78, 1.22))
    a = np.clip(a, 0, 1) ** gamma
    # 4. colour intensity towards a common level, then a slightly warm finish
    mx, mn = a.max(axis=2), a.min(axis=2)
    s_mean = float(np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0).mean())
    k = float(np.clip(0.36 / max(s_mean, 1e-3), 0.92, 1.18))
    l3 = (a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
    a = l3 + (a - l3) * k
    a = a * np.array([1.012, 1.0, 0.982], dtype=np.float32)
    out = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    return out.filter(ImageFilter.UnsharpMask(radius=1.6, percent=35, threshold=3)) if sharpen else out
