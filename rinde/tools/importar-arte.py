#!/usr/bin/env python3
"""Rinde — import the companion art set into the app.

Takes a folder of originals named after the selection log (`tools/arte-seleccion.json`):

    mascotas__copito__base.png        a single portrait on magenta
    mascotas__copito__poses-3x3.webp  a sheet of 9 poses on magenta
    fondos__chapi-termas.webp         an illustrated scene (kept whole)
    laminas__objetos-4x4.webp         a sheet of 16 objects on magenta

and writes optimised WebP files under rinde/img/:

    img/m/<kind>/<name>.webp     512 × 512 canvas, transparent, the figure standing on the same
    img/m/<kind>/<name>-s.webp   baseline and at the same scale in every file (so a pose, a
                                 portrait and a blink can replace one another in place); -s = 256 px
    img/m/<kind>/carrito-*.webp  the companion with its cart, trimmed (720 / 360 px high)
    img/m/<kind>/icono.webp      the round app-style portrait, background kept (512 / 192 px)
    img/escenas/<name>.webp      scenes: 1080 px square (+ -s 540 px); the shop entrance also as a
                                 9:16 phone crop around the doorway (tienda-movil.webp)
    img/objetos/<name>.webp      felt objects (256 px)
    img/ramas/<name>.webp        corner branches (480 px)
    img/temporada/<name>.webp    seasonal accessories (256 px)

The originals stay outside the repository (they are 2048 px and weigh ~200 MB in total).
Only the magenta cut-out background is removed; scenes and icons keep their surfaces.

    python3 tools/importar-arte.py /ruta/a/originales            # import everything
    python3 tools/importar-arte.py /ruta/a/originales --revision  # + check sheets on light and dark

Needs Pillow and NumPy. Reuses the keying and sheet splitting of tools/arte.py.
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import importlib.util
_spec = importlib.util.spec_from_file_location('arte', Path(__file__).resolve().parent / 'arte.py')
arte = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(arte)

ROOT = Path(__file__).resolve().parents[1]
IMG = ROOT / 'img'
LOG = Path(__file__).resolve().parent / 'arte-seleccion.json'
KINDS = arte.KINDS
POSES = arte.POSES
ACTIONS = arte.ACTIONS
OBJECTS = arte.OBJECTS
BRANCHES = arte.BRANCHES
SEASON = arte.SEASON
SINGLES = ['base', 'sonrisa', 'guino', 'guino-variante', 'ojos-cerrados', 'base-variante']

CANVAS = 512          # mascot canvas
FIG = 0.80            # the reference figure (the base portrait) fills 80 % of the canvas height
BASE_Y = 0.975        # and stands on this line


def alpha_box(rgba, thr=8):
    al = np.asarray(rgba)[..., 3]
    ys, xs = np.where(al > thr)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def place(rgba, scale, cx_src=None):
    """Scale a cut-out and put it on the canvas: feet on the baseline, centred on its own body.
    Returns the canvas and how much of the figure had to be clipped (0 if none)."""
    x0, y0, x1, y1 = alpha_box(rgba)
    fig = rgba.crop((x0, y0, x1, y1))
    w, h = max(1, round(fig.width * scale)), max(1, round(fig.height * scale))
    fig = fig.resize((w, h), Image.LANCZOS)
    cx = (cx_src - x0) * scale if cx_src is not None else w / 2
    left = round(CANVAS / 2 - cx)
    top = round(CANVAS * BASE_Y - h)
    clip = max(0, -top) + max(0, -left) + max(0, left + w - CANVAS)
    out = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    out.alpha_composite(fig, (max(0, left), max(0, top)), (max(0, -left), max(0, -top)))
    return out, clip


def body_centre_x(rgba):
    """x of the body's centre: the median column of the lower half of the silhouette (ignores a raised arm or a tail)."""
    al = np.asarray(rgba)[..., 3] > 128
    ys, xs = np.where(al)
    y0, y1 = ys.min(), ys.max()
    low = ys > y0 + (y1 - y0) * 0.45
    return float(np.median(xs[low]))


def save_pair(im, path, small):
    arte.save(im, path, quality=86)
    s = im.resize((small, round(im.height * small / im.width)), Image.LANCZOS)
    arte.save(s, path.with_name(path.stem + '-s.webp'), quality=84)


def figure_scale(heights, ref_h):
    """One scale for a whole sheet: its median figure is drawn as tall as the reference portrait."""
    return CANVAS * FIG / ref_h * (ref_h / float(np.median(heights)))


def import_kind(k, files, log, out_root):
    out = out_root / 'm' / k
    cut = {}
    for name in SINGLES:
        f = files.get(f'mascotas__{k}__{name}')
        if f:
            cut[name] = arte.unkey(Image.open(f))
    if 'base' not in cut:
        print(f'  {k}: falta la base, no importo sus retratos', file=sys.stderr)
        return
    # portraits generated with the same framing share one transform, so a blink or a smile lines up
    # with the base; one generated with another framing (>3 % taller or shorter) is scaled on its own
    heights = {n: alpha_box(im)[3] - alpha_box(im)[1] for n, im in cut.items()}
    ref_h = float(np.median(list(heights.values())))
    for name, im in cut.items():
        x0, y0, x1, y1 = alpha_box(im)
        same = abs(heights[name] / ref_h - 1) <= 0.03
        scale = CANVAS * FIG / (ref_h if same else heights[name])
        canvas, clip = place(im, scale, body_centre_x(im))
        save_pair(canvas, out / f'{name}.webp', 256)
        log.append({'origen': f'mascotas/{k}/{name}', 'salida': [f'img/m/{k}/{name}.webp', f'img/m/{k}/{name}-s.webp'],
                    'alto_figura': round((y1 - y0) / ref_h, 3), 'recorte': clip})
    for sheet, names in (('poses-3x3', POSES), ('acciones-3x3', ACTIONS)):
        f = files.get(f'mascotas__{k}__{sheet}')
        if not f:
            continue
        cells = arte.split(arte.unkey(Image.open(f)), 3, 3)
        hs = [c.height for c in cells]
        s = CANVAS * FIG / float(np.median(hs))
        # a pose with raised arms is taller: shrink the whole sheet if one figure would not fit
        tallest = max(hs) * s
        if tallest > CANVAS * BASE_Y:
            s *= CANVAS * BASE_Y * 0.98 / tallest
        prefix = '' if sheet.startswith('poses') else 'accion-'
        for name, c in zip(names, cells):
            canvas, clip = place(c, s, body_centre_x(c))
            save_pair(canvas, out / f'{prefix}{name}.webp', 256)
            log.append({'origen': f'mascotas/{k}/{sheet} · {name}', 'salida': [f'img/m/{k}/{prefix}{name}.webp'], 'recorte': clip})
    for name in ('carrito-carrera', 'carrito-saludo'):
        f = files.get(f'mascotas__{k}__{name}')
        if f:
            im = arte.trim(arte.unkey(Image.open(f)), pad=0.02)
            arte.save(im, out / f'{name}.webp', height=720, quality=86)
            arte.save(im, out / f'{name}-s.webp', height=360, quality=84)
            log.append({'origen': f'mascotas/{k}/{name}', 'salida': [f'img/m/{k}/{name}.webp', f'img/m/{k}/{name}-s.webp']})
    f = files.get(f'mascotas__{k}__icono')
    if f:
        im = Image.open(f).convert('RGB')
        arte.save(im, out / 'icono.webp', height=512, quality=84)
        arte.save(im, out / 'icono-s.webp', height=192, quality=82)
        log.append({'origen': f'mascotas/{k}/icono', 'salida': [f'img/m/{k}/icono.webp', f'img/m/{k}/icono-s.webp'], 'fondo': 'conservado'})


def import_scenes(files, log, out_root):
    out = out_root / 'escenas'
    for key, f in files.items():
        if not key.startswith('fondos__'):
            continue
        name = key.split('__', 1)[1]
        im = Image.open(f).convert('RGB')
        if name == 'tienda-entrada':
            # the doorway sits in the middle: a 9:16 crop keeps it whole on a phone, the square stays for wide screens
            arte.save(arte.cover(im, 1080, 1920), out / 'tienda-movil.webp', quality=80)
            arte.save(im, out / 'tienda.webp', height=1440, quality=80)
            log.append({'origen': f'fondos/{name}', 'salida': ['img/escenas/tienda-movil.webp', 'img/escenas/tienda.webp'], 'nota': 'recorte 9:16 centrado en la puerta, sin estirar'})
            continue
        arte.save(im, out / f'{name}.webp', height=1080, quality=80)
        arte.save(im, out / f'{name}-s.webp', height=540, quality=78)
        log.append({'origen': f'fondos/{name}', 'salida': [f'img/escenas/{name}.webp', f'img/escenas/{name}-s.webp']})


def import_sheets(files, log, out_root):
    plan = [('laminas__objetos-4x4', 4, 4, OBJECTS, 'objetos', 256),
            ('laminas__ramas-2x2', 2, 2, BRANCHES, 'ramas', 480),
            ('laminas__accesorios-2x2', 2, 2, SEASON, 'temporada', 256)]
    for key, rows, cols, names, folder, size in plan:
        f = files.get(key)
        if not f:
            continue
        cells = arte.split(arte.unkey(Image.open(f)), rows, cols)
        for name, c in zip(names, cells):
            # square canvas, centred, so a list of objects lines up
            side = max(c.width, c.height)
            sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
            sq.alpha_composite(c, ((side - c.width) // 2, (side - c.height) // 2))
            arte.save(sq.resize((size, size), Image.LANCZOS) if folder != 'ramas' else c, out_root / folder / f'{name}.webp',
                      height=size if folder == 'ramas' else None, quality=86)
            log.append({'origen': f'{key.replace("__", "/")} · {name}', 'salida': [f'img/{folder}/{name}.webp']})


def revision(out_root, dest):
    """Every cut-out on light and dark tiles, to look for halos or a lost edge."""
    files = sorted((out_root / 'm').glob('*/*.webp'))
    files = [f for f in files if not f.stem.endswith('-s') and 'icono' not in f.stem]
    files += sorted((out_root / 'objetos').glob('*.webp')) + sorted((out_root / 'ramas').glob('*.webp')) + sorted((out_root / 'temporada').glob('*.webp'))
    T = 160
    cols = 12
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * T, rows * T * 2), 'white')
    for i, f in enumerate(files):
        im = Image.open(f).convert('RGBA'); im.thumbnail((T - 8, T - 8))
        x, y = (i % cols) * T, (i // cols) * T * 2
        for j, bg in enumerate(((244, 247, 241), (14, 33, 26))):
            tile = Image.new('RGBA', (T, T), bg + (255,))
            tile.alpha_composite(im, ((T - im.width) // 2, (T - im.height) // 2))
            sheet.paste(tile.convert('RGB'), (x, y + j * T))
    sheet.save(dest, quality=82)
    print('revisión:', dest)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src', type=Path)
    ap.add_argument('--out', type=Path, default=IMG)
    ap.add_argument('--revision', type=Path, help='write a check sheet (JPEG) to this path')
    a = ap.parse_args()
    files = {p.stem: p for p in sorted(a.src.iterdir()) if p.suffix.lower() in ('.png', '.webp', '.jpg', '.jpeg')}
    log = []
    for k in KINDS:
        print('·', k); import_kind(k, files, log, a.out)
    print('· escenas'); import_scenes(files, log, a.out)
    print('· láminas'); import_sheets(files, log, a.out)
    used = {e['origen'].split(' · ')[0] for e in log}
    left = sorted(k.replace('__', '/') for k in files if k.replace('__', '/') not in used)
    LOG.write_text(json.dumps({'importadas': log, 'sin_usar': left}, ensure_ascii=False, indent=1) + '\n')
    print(f'{len(log)} salidas · sin usar: {left}')
    if a.revision:
        revision(a.out, a.revision)


if __name__ == '__main__':
    main()
