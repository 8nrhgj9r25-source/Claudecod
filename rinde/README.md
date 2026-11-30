# Rinde · tu compra, todo el mes

Rinde es la evolución de la app **Compra mensual**: un asistente para la cocina y la compra de casa que acompaña todo el mes. Registras lo que compras (con foto del ticket, factura PDF, texto o a mano) y la app te ayuda a decidir qué cocinar con lo que tienes, aprovechar lo que está a punto de pasarse, planificar el menú, preparar la siguiente lista, vigilar los precios y llegar a fin de mes con el presupuesto.

Es una PWA sin compilación: HTML, CSS y módulos de JavaScript con Preact + htm. Funciona sin conexión y se puede instalar en el iPhone.

## Abrirla en el iPhone

Cuando esta rama se publique en GitHub Pages, la dirección será `https://8nrhgj9r25-source.github.io/Claudecod/rinde/`.

1. Ábrela en Safari.
2. Compartir → «Añadir a pantalla de inicio».
3. Se abre a pantalla completa, guarda los datos en el teléfono y funciona sin conexión.

En local:

```bash
cd rinde
python3 -m http.server 8000
# http://localhost:8000  (mejor con la vista de móvil del navegador)
# ?hoy=2026-12-05 simula otra fecha para probar
```

## Qué hay en cada sección

| Sección | Qué hace |
| --- | --- |
| **Mi mes** | Gasto del mes frente al presupuesto y al mes anterior (con aviso cuando un cupón distorsiona la comparación), mensaje contextual de la mascota, accesos rápidos y tarjetas que se ordenan según lo que importa hoy: preparar la próxima compra, qué cocinar ahora, qué conviene usar pronto, menú de hoy, cambios de precio, alternativas más baratas, revisar la despensa o planificar la semana. |
| **Compra · Lista** | Una sola lista alimentada por recetas, menú, despensa, habituales y lo que escribes. Junta duplicados y suma cantidades, agrupa por pasillos (orden configurable), estima el precio con tus tickets (o con precios orientativos, y lo dice). Modo compra con botones grandes, pantalla siempre encendida y, al terminar, registrar la compra desde la lista o escanear el ticket. |
| **Compra · Despensa** | Se construye sola a partir de las compras. Distingue «estimado» de «confirmado», detecta lo que conviene usar pronto y pregunta por lo comprado hace tiempo. Revisión rápida por tarjetas (lo tengo / queda poco / se acabó) y paso a la lista de lo que se acabó. |
| **Compra · Compras** | Historial por meses con gráfico de gasto, gasto por persona y día, reparto por secciones, borradores, detalle de cada ticket (IVA, ofertas, diferencias entre total y productos) y edición completa: añadir, editar, duplicar y eliminar líneas. |
| **Compra · Precios** | Cada producto se compara con su compra anterior en euros. Si cambia el tamaño, compara €/kg o €/l («pagaste 1,10 € más, pero el precio por kilo es el mismo»). Alternativas más baratas de tu propio historial, comparación entre supermercados con tus tickets o precios anotados, y la ficha de cada producto con su gráfico. |
| **Menú** | Semana con días, comidas con foto, hecho, cambiar, mover, repetir, días libres y comidas sin receta. Propuesta automática de la semana (primero lo que tienes y lo más fresco, sin repetir, cenas rápidas entre semana), lo que falta a la lista y vista mensual. |
| **Recetas** | 52 recetas con foto: las 29 de tu recetario original (ahora con cantidades, tiempos, temporizadores y trucos) y 23 nuevas de temporada, aprovechamiento, desayunos e internacionales. Descubrimiento por colecciones, «¿qué hago con…?», búsqueda y filtros. En cada receta: qué tienes, qué falta y qué sustituyes, raciones ajustables, coste estimado, pasos con temporizador, modo cocina y «la he cocinado» (que actualiza la despensa). |
| **Retos** | 13 retos opcionales (sin desperdicio, despensa, recetas nuevas, congelador, menú económico…) que se pueden empezar, pausar, retomar o dejar sin castigo. Hojas por acciones útiles (nunca por gastar), niveles y el rincón de la mascota con accesorios y decoración que se desbloquean. |

### Modo ahorro

Desde Mi mes, Precios o Ajustes se llega a «Gastar menos»: recetas que salen sin comprar nada, las más económicas con tus precios, un menú económico para la semana, los cambios de producto que ahorran según tus propios tickets, qué supermercado te sale mejor para lo que repites, lo que está de temporada e ideas para congelar antes de que se estropee. Con el modo ahorro activado, las recomendaciones y el menú automático priorizan el coste por ración.

### Las mascotas

Tres personajes originales dibujados en SVG, con expresiones (feliz, tranquila, curiosa, pensativa, sorprendida, celebrando, durmiendo, guiño), poses y accesorios: **Brote** (aprovechar y temporada), **Mochi** (recetas y cocina) y **Oli** (precios y ahorro). Hablan poco y solo cuando aporta. Se pueden cambiar, ocultar, silenciar o dejar sin animaciones, y la app funciona igual sin mascota.

## Lectura de tickets

Todos los lectores son reales y siempre hay una pantalla de revisión antes de guardar:

- **Dentro de Claude** (si la app se abre como página publicada con permiso para usar Claude): las fotos se leen con Claude. Esa versión no lleva el lector del móvil (su modelo de idioma es un tipo de archivo que esas páginas no sirven), así que si no das permiso a Claude ofrece PDF, texto pegado o entrada a mano.
- **En el móvil**: reconocimiento de texto con Tesseract.js y el modelo de español, incluidos en `vendor/`. No envía la foto a ningún sitio. La imagen se amplía y se limpia antes de leerla.
- **Facturas PDF** de compras online: se lee su texto con pdf.js (si es un escaneo, se pasa a OCR).
- **Texto pegado** del correo del pedido.

El analizador entiende los formatos habituales (cantidad × precio, peso × €/kg, descuentos en la misma línea o en la siguiente, columnas del PDF), recompone precios que el OCR lee mal («175» → 1,75) y marca en amarillo todo lo dudoso. Compara la suma de productos con el total y avisa si no cuadra.

## Honestidad con los datos

- Los precios vienen de tus tickets y de los que anotas. No hay precios de supermercados en tiempo real ni ofertas inventadas: cuando una comparación no es posible, se dice.
- Lo que la despensa deduce de una compra aparece como «estimado» hasta que lo confirmas.
- El coste de las recetas es aproximado y dice cuántos ingredientes usan tu precio real.
- No hay información nutricional porque no sería fiable.
- Los avisos se muestran dentro de la app; los avisos con la app cerrada necesitarían un servidor.

## Tus datos

Se guardan en IndexedDB en el dispositivo. Si la app se abre dentro de Claude con la capacidad de base de datos, se copian también al espacio privado de la persona (y se sincronizan entre dispositivos: gana el cambio más reciente). Desde Ajustes se puede exportar e importar una copia o borrarlo todo.

Las dos compras de Dia (octubre y noviembre de 2026), el recetario y el menú de octubre de la app anterior se ofrecen para importar al empezar. Se quitaron los números de pedido y de factura porque ninguna función los necesita.

## Estructura

```
index.html              página de la PWA
css/app.css             sistema de diseño (tokens claro/oscuro, componentes, animaciones)
js/main.js              armazón: pestañas, pila de pantallas, hojas, avisos, celebraciones
js/core/                util (dinero, fechas), db (IndexedDB + sincronización Claude), store
js/data/                catálogo (secciones, 100 ingredientes, reglas producto→ingrediente),
                        recetas, tus tickets, sprite de iconos, créditos de fotos
js/domain/              productos y precios, despensa, cocina (análisis de recetas, coste,
                        recomendaciones), menú, lista, compras y presupuesto, mi mes, retos
js/import/              analizador de tickets y lectores (Claude, Tesseract, PDF, texto)
js/mascot/              ilustración de las mascotas y sus mensajes
js/ui/                  componentes, iconos, navegación y pantallas
vendor/                 Preact, htm, Tesseract.js (+ modelo español), pdf.js
img/r/                  fotos de recetas (WebP 960 y 480 px)
img/emoji.webp          sprite de ilustraciones 3D
tools/                  build.mjs (service worker y versión para Claude), iconos, sprite, fotos
```

`node tools/build.mjs` regenera `sw.js` con la lista de archivos y su huella; `--artifact` prepara la versión para publicar como página de Claude en `dist-artifact/`.

## Créditos

- Fotos de recetas: Wikimedia Commons, con sus licencias libres (lista completa en Ajustes → Créditos).
- Ilustraciones 3D: Fluent Emoji de Microsoft (MIT).
- Tipografías: Bricolage Grotesque y Figtree (SIL OFL), las mismas que usaba Compra mensual.
- Software: Preact (MIT), htm (Apache 2.0), Tesseract.js y su modelo de español (Apache 2.0), pdf.js (Apache 2.0).
