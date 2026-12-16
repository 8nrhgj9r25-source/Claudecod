// Reprocesa las imágenes en el dispositivo antes de subirlas. Al redibujarlas en un lienzo
// se descartan los metadatos EXIF, incluida la ubicación GPS, y se limita el tamaño.

async function loadBitmap(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(blob, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    } catch {
      /* algunos navegadores no aceptan opciones */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen'))), type, quality),
  );
}

export async function sanitizeImage(
  file: Blob,
  opts: { maxSide?: number; square?: boolean; type?: 'image/jpeg' | 'image/webp' | 'image/png'; quality?: number } = {},
): Promise<Blob> {
  const { maxSide = 1600, square = false, type = 'image/jpeg', quality = 0.86 } = opts;
  const bmp = await loadBitmap(file);
  const w = 'width' in bmp ? bmp.width : 0;
  const h = 'height' in bmp ? bmp.height : 0;
  if (!w || !h) throw new Error('Imagen no válida');
  let sx = 0;
  let sy = 0;
  let sw = w;
  let sh = h;
  if (square) {
    const side = Math.min(w, h);
    sx = (w - side) / 2;
    sy = (h - side) / 2;
    sw = sh = side;
  }
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext('2d')!;
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bmp as CanvasImageSource, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  if ('close' in bmp) bmp.close();
  return toBlob(canvas, type, quality);
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
