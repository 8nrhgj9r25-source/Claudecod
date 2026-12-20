#!/usr/bin/env python3
"""Rinde — turn the images generated with the image kit into app assets.

The kit asks for every character, object and branch on a flat magenta background (#FF00FF).
This tool removes that background with soft edges (fur, felt fibres), splits the sheets of
poses or objects into single images, trims them and saves WebP files with transparency.
Scenes, recipe photos and the app icon keep their background and are only cropped and resized.

    python3 rinde/tools/arte.py arte-nuevo/                  # everything in the folder
    python3 rinde/tools/arte.py arte-nuevo/copito-heroe.png  # one file
    python3 rinde/tools/arte.py arte-nuevo/ --preview        # also a check sheet on light and dark

Only needs Pillow and NumPy. File names follow the kit (copito-heroe, chapi-poses, receta-fabada…).
"""
import argparse
import re
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]          # rinde/
IMG = ROOT / 'img'
KINDS = ['copito', 'pocholo', 'robin', 'chapi', 'chipas', 'pingu']
POSES = ['happy', 'wave', 'celebrate', 'think', 'cook', 'proud', 'worried', 'sleep', 'surprised']
ACTIONS = ['ticket', 'cesta', 'caja', 'hucha', 'corazon', 'campana', 'olla', 'trofeo', 'calendario']
OBJECTS = ['ticket', 'cesta', 'lista', 'calendario', 'olla', 'hucha', 'campana', 'lupa',
           'trofeo', 'regalo', 'carrito', 'nevera', 'temporizador', 'llama', 'hoja', 'etiqueta']
BADGES = ['despensa', 'sin-desperdicio', 'rapidas', 'cinco-nuevas', 'cinco-ingredientes', 'menu-economico',
          'no-improvises', 'verduras', 'mundo', 'congelador', 'organiza-compra', 'semana-ahorro']   # = CHALLENGES in game.js
SEASON = ['gorro-navidad', 'cuernos-reno', 'bufanda-navidad', 'corona-reyes']
EDITS = {'parpadeo': 'parpadeo', 'boca': 'boca', 'guino': 'guino'}
IMAGE_EXT = ('.png', '.jpg', '.jpeg', '.webp')
VIDEO_EXT = ('.mp4', '.mov', '.webm', '.m4v')
ACCESSORIES = ['gorro-chef', 'gorro-lana', 'corona-flores', 'gorro-dormir', 'bufanda', 'delantal', 'pajarita', 'gafas',
               'cuchara', 'hoja', 'moneda', 'estrella', 'concha', 'corazon', 'brillo', 'gota']
BRANCHES = ['citricos', 'tomates', 'fresas', 'zanahorias']


# ---------------------------------------------------------------------------------------- keying
def key_color(a):
    """Median colour of the border pixels that look magenta."""
    b = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    m = np.minimum(b[:, 0], b[:, 2]) - b[:, 1]
    b = b[m > 150]
    if len(b) < 50:
        raise ValueError('el borde no es magenta: ¿se generó con otro fondo?')
    return np.median(b, axis=0)


def dilate(mask, r):
    """Binary dilation by a square of radius r (Pillow's max filter, done at reduced scale when r is big)."""
    if r <= 0:
        return mask
    im = Image.fromarray((mask * 255).astype(np.uint8))
    s = max(1, r // 6)
    if s > 1:
        small = im.resize((max(1, im.width // s), max(1, im.height // s)), Image.BOX)
        small = small.point(lambda v: 255 if v > 0 else 0)
        k = 2 * (r // s) + 1
        small = small.filter(ImageFilter.MaxFilter(k))
        return np.asarray(small.resize(im.size, Image.NEAREST)) > 0
    return np.asarray(im.filter(ImageFilter.MaxFilter(2 * r + 1))) > 0


def unkey(img, band=10):
    """RGB on magenta → RGBA. Alpha comes from how magenta each pixel is, only near the background,
    so pink cheeks or a lilac hippo inside the silhouette stay solid; the colour of the soft edge is
    recovered by removing the magenta mixed into it (no pink halo)."""
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    K = key_color(a)
    mk = min(K[0], K[2]) - K[1]
    t = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / mk          # 1 = pure background, <=0 = no magenta
    alpha = np.clip((1 - t - 0.06) / (0.96 - 0.06), 0, 1)
    bg = t > 0.5
    near = dilate(bg, band)
    alpha[~near] = 1.0                                                  # far from any background: solid
    al = np.maximum(alpha, 1e-3)[..., None]
    fg = (a - (1 - alpha[..., None]) * K) / al                          # un-mix the key colour
    fg = np.clip(fg, 0, 255)
    # what is left of the pink tint on the edge: no edge pixel may be more magenta than the solid
    # colour right next to it (white fur → neutral, a lilac hippo keeps its lilac)
    edge = near                                                         # the whole band, also its solid outer ring
    solid = (alpha >= 1) & ~dilate(bg, 3) & dilate(bg, band + 8)        # solid colour a few pixels inside the edge
    m = np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1]
    ref = local_mean(np.where(solid, m, 0), solid, 8)
    cap = np.where(np.isnan(ref), 6, np.maximum(ref, 0) + 6)
    over = np.where(edge, np.maximum(m - cap, 0), 0)
    fg[..., 1] += over * 0.6                                            # mostly lift green (keeps whites white)
    fg[..., 0] -= over * 0.4
    fg[..., 2] -= over * 0.4
    fg = np.clip(fg, 0, 255)
    alpha = np.where(edge & (alpha < 1), np.clip((alpha - 0.08) / 0.92, 0, 1), alpha)   # a hair tighter: no faint outer ring
    fg[alpha < 0.004] = 0
    out = np.dstack([fg, alpha * 255]).round().astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def local_mean(values, weight, r):
    """Mean of `values` over the pixels where `weight` is true, in a (2r+1)² window (box blur via cumulative sums)."""
    def box(x):
        c = np.cumsum(np.cumsum(np.pad(x, ((r + 1, r), (r + 1, r))), 0), 1)
        k = 2 * r + 1
        return c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]
    num = box(values.astype(np.float64)); den = box(weight.astype(np.float64))
    with np.errstate(invalid='ignore', divide='ignore'):
        return np.where(den > 0, num / den, np.nan)


def trim(rgba, pad=0.03, thr=8):
    al = np.asarray(rgba)[..., 3]
    ys, xs = np.where(al > thr)
    if not len(xs):
        return rgba
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    p = int(round(max(x1 - x0, y1 - y0) * pad))
    return rgba.crop((max(0, x0 - p), max(0, y0 - p), min(rgba.width, x1 + p), min(rgba.height, y1 + p)))


# ---------------------------------------------------------------------------------------- sheets
def components(mask):
    """4-connected components of a small boolean mask → list of (count, set of flat indices)."""
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    out = []
    flat = mask.ravel()
    for start in np.flatnonzero(flat):
        if seen.flat[start]:
            continue
        q = deque([start]); seen.flat[start] = True; pix = []
        while q:
            i = q.popleft(); pix.append(i)
            y, x = divmod(i, w)
            for j in ((i - w) if y else -1, (i + w) if y < h - 1 else -1, (i - 1) if x else -1, (i + 1) if x < w - 1 else -1):
                if j >= 0 and flat[j] and not seen.flat[j]:
                    seen.flat[j] = True; q.append(j)
        out.append(pix)
    return out


def split(rgba, rows, cols):
    """Cut a sheet of rows×cols items. Items are found as blobs (so it does not matter if the model
    did not place them on an exact grid), grouped with their loose bits, and ordered in reading order."""
    al = np.asarray(rgba)[..., 3]
    s = max(1, rgba.width // 300)
    small = np.asarray(Image.fromarray(al).resize((rgba.width // s, rgba.height // s), Image.BOX)) > 12
    grown = dilate(small, 3)                                            # join a hat, a tail or a spoon to its body
    comps = sorted(components(grown), key=len, reverse=True)
    n = rows * cols
    if len(comps) < n:
        raise ValueError(f'esperaba {n} figuras y encuentro {len(comps)}: se tocan entre sí o con el borde')
    h, w = grown.shape
    if len(comps) > n and len(comps[n]) > 0.15 * len(comps[n - 1]):
        print(f'  aviso: hay una pieza suelta grande ({len(comps[n])} px); revisa el resultado', file=sys.stderr)
    items = []                                                          # (centre y, centre x, label, bbox)
    lab = np.zeros(grown.shape, dtype=np.uint8)
    for k, pix in enumerate(comps[:n], start=1):
        idx = np.array(pix); ys, xs = np.divmod(idx, w)
        lab.flat[idx] = k
        items.append((ys.mean(), xs.mean(), k, (xs.min() * s, ys.min() * s, (xs.max() + 1) * s, (ys.max() + 1) * s)))
    items.sort(key=lambda it: it[0])                                    # reading order: rows by centre y, then x
    ordered = [it for r in range(rows) for it in sorted(items[r * cols:(r + 1) * cols], key=lambda it: it[1])]
    big = dilate_labels(np.asarray(Image.fromarray(lab).resize(rgba.size, Image.NEAREST)), s)
    arr = np.asarray(rgba)
    out = []
    for _, _, k, (x0, y0, x1, y1) in ordered:
        piece = arr.copy()
        piece[..., 3] = np.where(big == k, piece[..., 3], 0)
        box = (max(0, x0 - s), max(0, y0 - s), min(rgba.width, x1 + s), min(rgba.height, y1 + s))
        out.append(trim(Image.fromarray(piece, 'RGBA').crop(box)))
    return out


def dilate_labels(lab, r):
    """Grow each label a little so the soft edge that was below the small-mask threshold stays with it."""
    out = lab.copy()
    im = Image.fromarray(lab)
    grown = np.asarray(im.filter(ImageFilter.MaxFilter(2 * r + 1)))
    out[out == 0] = grown[out == 0]
    return out


# ---------------------------------------------------------------------------------------- output
def save(im, path, height=None, width=None, quality=88):
    path.parent.mkdir(parents=True, exist_ok=True)
    if height and im.height > height:
        im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(path, 'WEBP', quality=quality, method=6, alpha_quality=95)
    return path


def cover(img, w, h):
    """Crop to the w:h ratio around the centre and resize."""
    r = w / h
    if img.width / img.height > r:
        nw = round(img.height * r); x = (img.width - nw) // 2; img = img.crop((x, 0, x + nw, img.height))
    else:
        nh = round(img.width / r); y = (img.height - nh) // 2; img = img.crop((0, y, img.width, y + nh))
    return img.resize((w, h), Image.LANCZOS)


# ---------------------------------------------------------------------------------------- frames of one hero
# The blink, closed-mouth and wink edits must line up with the portrait to the pixel, or the face would
# jump when the app swaps them. So each edit is scaled and moved onto the portrait, and only the part that
# really changed (eyes or mouth) is pasted on top of the portrait; then both get exactly the same crop.
HEROES = {}                                                              # kind → (full-size RGBA, crop box)


def hero_of(k, folder):
    if k not in HEROES:
        src = next((f for f in sorted(folder.glob(f'{k}-heroe.*')) if f.suffix.lower() in IMAGE_EXT), None)
        if not src:
            raise ValueError(f'falta {k}-heroe en la carpeta: las ediciones se alinean con él')
        full = unkey(Image.open(src))
        HEROES[k] = (full, trim_box(full))
    return HEROES[k]


def trim_box(rgba, pad=0.03, thr=8):
    al = np.asarray(rgba)[..., 3]
    ys, xs = np.where(al > thr)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    p = int(round(max(x1 - x0, y1 - y0) * pad))
    return (max(0, x0 - p), max(0, y0 - p), min(rgba.width, x1 + p), min(rgba.height, y1 + p))


def bbox_h(al):
    ys = np.where((al > 128).any(1))[0]
    return ys.max() - ys.min() + 1


def phase_shift(a, b):
    """(dy, dx) that moves b onto a (phase correlation of two masks of the same size)."""
    A, B = np.fft.rfft2(a), np.fft.rfft2(b)
    R = A * np.conj(B)
    r = np.fft.irfft2(R / (np.abs(R) + 1e-6), s=a.shape)
    dy, dx = np.unravel_index(np.argmax(r), r.shape)
    h, w = a.shape
    return (dy - h if dy > h // 2 else dy), (dx - w if dx > w // 2 else dx)


def merge_edit(hero, edit):
    """Paste onto the portrait only what the edit changed, after lining the edit up with it."""
    if edit.size != hero.size:
        edit = edit.resize(hero.size, Image.LANCZOS)
    H = np.asarray(hero).astype(np.float32)
    s = bbox_h(H[..., 3]) / max(1, bbox_h(np.asarray(edit)[..., 3]))
    if abs(s - 1) > 0.004:                                               # same framing, slightly different size
        w, h = edit.size
        big = edit.resize((round(w * s), round(h * s)), Image.LANCZOS)
        canvas = Image.new('RGBA', edit.size, (0, 0, 0, 0))
        canvas.paste(big, ((w - big.width) // 2, (h - big.height) // 2))
        edit = canvas
    E = np.asarray(edit).astype(np.float32)
    dy, dx = phase_shift(H[..., 3] / 255, E[..., 3] / 255)
    E = np.roll(E, (dy, dx), axis=(0, 1))
    d = np.abs(H[..., :3] - E[..., :3]).sum(-1)
    both = (H[..., 3] > 200) & (E[..., 3] > 200)
    thr = max(45.0, float(np.median(d[both])) * 4)
    mask = (d > thr) & both
    # keep the blobs in the upper part of the body (the face), drop specks elsewhere
    ys = np.where(H[..., 3].max(1) > 128)[0]
    face_bottom = ys.min() + 0.7 * (ys.max() - ys.min())
    st = 4
    small = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).resize((mask.shape[1] // st, mask.shape[0] // st), Image.BOX)) > 40
    keep = np.zeros_like(small)
    w = small.shape[1]
    for pix in components(small):
        if len(pix) < 6:
            continue
        idx = np.array(pix); cy = (idx // w).mean() * st
        if cy < face_bottom:
            keep.flat[idx] = True
    if not keep.any():
        print('  aviso: la edición no cambia nada visible; se usa tal cual', file=sys.stderr)
        return Image.fromarray(E.round().astype(np.uint8), 'RGBA')
    m = Image.fromarray((keep * 255).astype(np.uint8)).resize(hero.size, Image.NEAREST)
    m = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(4))
    m = (np.asarray(m).astype(np.float32) / 255)[..., None]
    out = H.copy()
    out[..., :3] = H[..., :3] * (1 - m) + E[..., :3] * m
    print(f'  alineada (desplazamiento {dx:+d},{dy:+d} px, escala {s:.3f})')
    return Image.fromarray(out.round().astype(np.uint8), 'RGBA')


# ---------------------------------------------------------------------------------------- videos
def video(path, dest, height=480):
    """A clip on magenta → MP4 with the colour on top and the transparency below (the app joins them in a
    canvas: it plays everywhere, iPhone included), plus a still for the first frame."""
    import json, subprocess
    info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate',
                                      '-of', 'json', str(path)], capture_output=True, text=True, check=True).stdout)['streams'][0]
    W, H = info['width'], info['height']
    num, den = map(int, info['r_frame_rate'].split('/'))
    fps = min(30, round(num / den))
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-r', str(fps), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
    cut = [np.asarray(unkey(Image.fromarray(f), band=4)) for f in frames]
    al = np.max([c[..., 3] for c in cut], axis=0)                          # one crop for the whole clip
    ys, xs = np.where(al > 8)
    pad = int(0.04 * max(np.ptp(ys), np.ptp(xs)))
    y0, y1 = max(0, ys.min() - pad), min(H, ys.max() + 1 + pad)
    x0, x1 = max(0, xs.min() - pad), min(W, xs.max() + 1 + pad)
    h = min(height, y1 - y0) // 2 * 2
    w = round((x1 - x0) * h / (y1 - y0)) // 2 * 2
    dest.parent.mkdir(parents=True, exist_ok=True)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h * 2}', '-r', str(fps), '-i', '-',
                            '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(dest)], stdin=subprocess.PIPE)
    for c in cut:
        im = Image.fromarray(c[y0:y1, x0:x1]).resize((w, h), Image.LANCZOS)
        a = np.asarray(im)
        stacked = np.concatenate([a[..., :3], np.repeat(a[..., 3:4], 3, axis=2)], axis=0)
        enc.stdin.write(stacked.tobytes())
    enc.stdin.close()
    if enc.wait():
        raise ValueError('ffmpeg no pudo codificar el vídeo')
    poster = save(Image.fromarray(cut[0][y0:y1, x0:x1]), dest.with_suffix('.webp'), height=h)
    return [dest, poster]


def process(path, out_root=IMG):
    """One generated file → its app assets. Returns the list of written files."""
    name = path.stem.lower()
    M = out_root / 'm'
    done = []
    if m := re.fullmatch(r'(\w+)-video-(\w+)', name):
        return video(path, M / m[1] / f'video-{m[2]}.mp4')
    img = Image.open(path)
    img.load()
    if m := re.fullmatch(r'(\w+)-heroe', name):
        k = m[1]; full = unkey(img); box = trim_box(full); HEROES[k] = (full, box)
        im = full.crop(box)
        done += [save(im, M / k / 'heroe.webp', height=720), save(im, M / k / 'heroe-s.webp', height=300)]
    elif (m := re.fullmatch(r'(\w+)-(parpadeo|boca|guino)', name)) and m[1] in KINDS:
        full, box = hero_of(m[1], path.parent)
        im = merge_edit(full, unkey(img)).crop(box)
        done += [save(im, M / m[1] / f'{m[2]}.webp', height=720), save(im, M / m[1] / f'{m[2]}-s.webp', height=300)]
    elif m := re.fullmatch(r'(\w+)-poses', name):
        for pose, im in zip(POSES, split(unkey(img), 3, 3)):
            done.append(save(im, M / m[1] / f'{pose}.webp', height=600))
    elif m := re.fullmatch(r'(\w+)-acciones', name):
        for act, im in zip(ACTIONS, split(unkey(img), 3, 3)):
            done.append(save(im, M / m[1] / f'accion-{act}.webp', height=600))
    elif m := re.fullmatch(r'(\w+)-carrito-(empuja|dentro)', name):
        done.append(save(trim(unkey(img)), M / m[1] / f'carrito-{m[2]}.webp', height=720))
    elif m := re.fullmatch(r'(\w+)-escenario(-noche)?', name):
        done.append(save(cover(img.convert('RGB'), 1200, 1200), out_root / 'escenas' / f'{m[1]}{m[2] or ""}.webp', quality=82))
    elif name == 'tienda-entrada':
        done.append(save(cover(img.convert('RGB'), 1080, 1920), out_root / 'escenas' / 'tienda.webp', quality=82))
    elif name == 'accesorios':
        for acc, im in zip(ACCESSORIES, split(unkey(img), 4, 4)):
            done.append(save(im, M / 'acc' / f'{acc}.webp', height=360))
    elif name == 'objetos':
        for ob, im in zip(OBJECTS, split(unkey(img), 4, 4)):
            done.append(save(im, out_root / 'objetos' / f'{ob}.webp', height=360))
    elif name == 'insignias':
        for b, im in zip(BADGES, split(unkey(img), 3, 4)):
            done.append(save(im, out_root / 'insignias' / f'{b}.webp', height=360))
    elif name == 'temporada':
        for acc, im in zip(SEASON, split(unkey(img), 2, 2)):
            done.append(save(im, M / 'acc' / f'{acc}.webp', height=360))
    elif name == 'ramas':
        for br, im in zip(BRANCHES, split(unkey(img), 2, 2)):
            done.append(save(im, out_root / 'ramas' / f'{br}.webp', height=640))
    elif m := re.fullmatch(r'receta-(.+)', name):
        if m[1] == 'ancla':
            print('  receta-ancla: es solo la referencia de estilo, no va en la app')
            return done
        rgb = img.convert('RGB')
        done += [save(cover(rgb, 960, 720), out_root / 'r' / f'{m[1]}.webp', quality=80),
                 save(cover(rgb, 480, 360), out_root / 'r' / f'{m[1]}-s.webp', quality=78)]
    elif m := re.fullmatch(r'(icono-\w+)', name):
        done.append(save(cover(img.convert('RGB'), 1024, 1024), out_root / 'icono' / f'{m[1]}.webp', quality=92))
    elif m := re.fullmatch(r'iconos-(\d\d)', name):
        for i, im in enumerate(split(unkey(img), 4, 4)):
            done.append(save(im, out_root / 'iconos-nuevos' / f'{m[1]}-{i + 1:02d}.webp', height=256))
    else:
        print(f'  {path.name}: nombre desconocido, lo dejo sin tocar', file=sys.stderr)
    return done


def preview(files, dest):
    """A sheet with every cut-out on the app's light and dark backgrounds, to spot halos."""
    cut = [Image.open(f) for f in files if f.suffix == '.webp' and Image.open(f).mode == 'RGBA']
    if not cut:
        return None
    cell = 260
    cols = min(6, len(cut))
    rows = -(-len(cut) // cols)
    sheet = Image.new('RGB', (cols * cell, rows * cell * 2), '#F4F7F1')
    dark = Image.new('RGB', (cols * cell, rows * cell), '#0E211A')
    sheet.paste(dark, (0, rows * cell))
    for i, im in enumerate(cut):
        im = im.copy(); im.thumbnail((cell - 20, cell - 20), Image.LANCZOS)
        for band in (0, 1):
            x = (i % cols) * cell + (cell - im.width) // 2
            y = band * rows * cell + (i // cols) * cell + (cell - im.height) // 2
            sheet.paste(im, (x, y), im)
    dest.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(dest, quality=88)
    return dest


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('paths', nargs='+', type=Path)
    ap.add_argument('--out', type=Path, default=IMG, help='carpeta de imágenes de la app (por defecto rinde/img)')
    ap.add_argument('--preview', action='store_true', help='crear arte-revision.jpg con los recortes sobre fondo claro y oscuro')
    a = ap.parse_args()
    files = []
    for p in a.paths:
        files += sorted(x for x in p.iterdir() if x.suffix.lower() in IMAGE_EXT + VIDEO_EXT) if p.is_dir() else [p]
    files.sort(key=lambda f: (not f.stem.lower().endswith('-heroe'), f.suffix.lower() in VIDEO_EXT, f.name))   # portraits first
    written = []
    for f in files:
        print(f.name)
        try:
            w = process(f, a.out)
        except ValueError as e:
            print(f'  ERROR: {e}', file=sys.stderr); continue
        for x in w:
            print('  →', x.relative_to(a.out.parent) if a.out.parent in x.parents else x)
        written += w
    if a.preview and written:
        print('revisión:', preview(written, Path('arte-revision.jpg')))


if __name__ == '__main__':
    main()
