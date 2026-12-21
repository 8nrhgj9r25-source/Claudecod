# Imágenes de Exhala para Higgsfield

La app ya funciona sin estas imágenes: mientras no existan, dibuja un sustituto sencillo con código. En cuanto subas un PNG a `exhala/img/` con el **nombre exacto** de la tabla, la app lo usa sola, sin tocar nada más.

## Cómo generarlas

1. En Higgsfield usa **Seedream 5.5**, el modelo de imagen por defecto. Acepta fondo transparente y saca PNG.
2. En **Background** elige `transparent` en todas menos en `fondo-widget` y `paywall-hero`, que van con fondo `opaque`.
3. Usa el formato (aspect ratio) que pone cada prompt y la resolución **2k**.
4. Descarga el PNG, renómbralo como dice la tabla y ponlo en `exhala/img/`. También me lo puedes pasar y lo coloco yo.

Los prompts van en inglés porque los modelos de imagen responden mejor en inglés. Pégalos tal cual.

**Para que las 10 imágenes tengan el mismo estilo:** genera primero `vaper-pod`. Si te gusta, súbela como *image reference* en las demás.

| # | Archivo | Dónde sale en la app | Formato | Fondo |
|---|---------|----------------------|---------|-------|
| 1 | `vaper-desechable.png` | Paso «¿Con qué vapeas?», «Tus números reales», tarjeta de Hoy y Plan | 2:3 | transparente |
| 2 | `vaper-pod.png` | Igual que la 1 (es la opción por defecto) | 2:3 | transparente |
| 3 | `vaper-tanque.png` | Igual que la 1 | 2:3 | transparente |
| 4 | `hucha-monedas.png` | «Tus números reales» y pestaña Hucha | 3:4 | transparente |
| 5 | `paywall-hero.png` | Cabecera de «Toma el control del vapeo» (paywall) | 16:9 | opaco |
| 6 | `premio-arcoiris.png` | Sale dentro del anillo de Hoy en la primera calada | 1:1 | transparente |
| 7 | `premio-cerebro.png` | Premio dentro del anillo («Mente despejada») | 1:1 | transparente |
| 8 | `premio-pulmones.png` | Premio dentro del anillo («Sesión tranquila») | 1:1 | transparente |
| 9 | `insignia-bronce.png` | Celebración «Nueva insignia · Bronce · Presentarse» | 1:1 | transparente |
| 10 | `fondo-widget.png` | Fondo de pantalla detrás de los widgets de ejemplo | 3:4 | opaco |

---

### 1 · `vaper-desechable.png` (2:3, transparente)

```
A single disposable vape device, standing upright, three-quarter front view. Slim rounded-rectangle body in matte dark graphite with a soft metallic sheen, a small vertical window showing deep navy blue e-liquid (#1B2F73), short black mouthpiece on top. Premium 3D product render, soft studio lighting from the top left, gentle reflections, subtle contact shadow. Centered, full object visible with margin around it. No text, no logos, no brand marks, no hands. Isolated on a transparent background.
```

### 2 · `vaper-pod.png` (2:3, transparente)

```
A single pod-system vape, standing upright, three-quarter front view. Rounded rectangular battery body in matte dark graphite, with a translucent clear pod clicked on top filled with deep navy blue e-liquid (#1B2F73), black flat mouthpiece, one small round button on the front. Premium 3D product render, soft studio lighting from the top left, gentle glossy reflections on the pod, subtle contact shadow. Centered, full object visible with margin around it. No text, no logos, no brand marks, no hands. Isolated on a transparent background.
```

### 3 · `vaper-tanque.png` (2:3, transparente)

```
A single compact refillable tank vape (small box mod with a glass tank on top), standing upright, three-quarter front view. Matte dark graphite box body, cylindrical glass tank filled with deep navy blue e-liquid (#1B2F73), short black drip tip, small fire button. Premium 3D product render, soft studio lighting from the top left, glossy glass reflections, subtle contact shadow. Centered, full object visible with margin around it. No text, no logos, no screen, no hands. Isolated on a transparent background.
```

### 4 · `hucha-monedas.png` (3:4, transparente)

```
A clear glass jar used as a savings jar, front view, with a rounded navy blue lid (#1B2F73). The jar is about 60% full of neatly stacked shiny gold coins, lying flat in layers. Thick transparent glass with soft highlights and a vertical white reflection on the left side. Cute, premium 3D render, soft studio lighting, subtle shadow under the jar. Centered with margin around it. No text, no labels, no currency symbols. Isolated on a transparent background.
```

### 5 · `paywall-hero.png` (16:9, opaco)

```
Playful 3D illustration for a quit-vaping app banner. On the left, a dark graphite vape device snapped cleanly in half with a little puff of grey vapor fading away. On the right, a cheerful round smiling sun-like character with rosy cheeks, surrounded by small floating hearts, sparkles and a tiny leaf. Wide composition with lots of breathing room. Soft pastel palette: navy blue (#1B2F73), light periwinkle, warm peach and white. Background is a very light gradient from pale blue-white to soft peach. Clean, friendly, premium, glossy 3D style. No text, no logos.
```

### 6 · `premio-arcoiris.png` (1:1, transparente)

```
A cute 3D emoji-style rainbow arching over two fluffy white clouds, with two tiny smiling suns and a few sparkles around it. Bright glossy colors, rounded soft shapes, soft studio lighting, subtle shadows. Centered, compact icon composition with margin around it. No text. Isolated on a transparent background.
```

### 7 · `premio-cerebro.png` (1:1, transparente)

```
A cute 3D emoji-style pink human brain, glossy and soft, with a small glowing yellow lightbulb above it and a few sparkles around, conveying a clear and calm mind. Rounded friendly shapes, soft studio lighting, subtle shadow. Centered, compact icon composition with margin around it. No text. Isolated on a transparent background.
```

### 8 · `premio-pulmones.png` (1:1, transparente)

```
A cute 3D emoji-style pair of healthy pink lungs, glossy and soft, with small light-blue air swirls and a few sparkles around them, conveying easy, fresh breathing. Rounded friendly shapes, soft studio lighting, subtle shadow. Centered, compact icon composition with margin around it. No text. Isolated on a transparent background.
```

### 9 · `insignia-bronce.png` (1:1, transparente)

```
A hexagonal achievement badge, pointy top, front view. Thick bevelled bronze/copper outer frame with warm metallic gradients and polished highlights. Inside, a glossy deep navy blue enamel hexagon (#1B2F73 to #2A46A0) with a simple white flame icon in the center. Premium 3D game-reward style, soft studio lighting, small light glint on the top left edge. Centered with margin around it. No text, no ribbon. Isolated on a transparent background.
```

### 10 · `fondo-widget.png` (3:4, opaco)

```
Abstract smartphone wallpaper. Large soft curved shapes and gentle folds in warm beige, sand and caramel brown tones, with smooth gradients and soft shadows, slightly blurred like fabric or sculpted paper. Calm, elegant, minimal. No objects, no people, no text, no icons.
```

---

## Si quieres cambiar el estilo de todas

Añade al final de cada prompt, por ejemplo, `clay 3D style, matte` (todo como plastilina mate) o `flat vector illustration` (plano, tipo icono). Las tres de premio (6, 7 y 8) quedan mejor con el mismo estilo entre ellas.
