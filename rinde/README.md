# Rinde · tu día a día, más fácil

![Logo de Rinde: Oli, Monchi y Brote juntos](icon.svg)

Rinde es la evolución de la app **Compra mensual**: un asistente para la cocina y la compra de casa que acompaña todo el mes. Registras lo que compras (con foto del ticket, factura PDF, texto o a mano) y la app te ayuda a decidir qué cocinar con lo que tienes, aprovechar lo que está a punto de pasarse, planificar el menú, preparar la siguiente lista, vigilar los precios y llegar a fin de mes con el presupuesto.

Es una PWA sin compilación: HTML, CSS y módulos de JavaScript con Preact + htm. Funciona sin conexión y se puede instalar en el iPhone.

## Abrirla en el iPhone

Está publicada en GitHub Pages: `https://8nrhgj9r25-source.github.io/Claudecod/rinde/` (se actualiza cuando los cambios llegan a `main`).

1. Ábrela en Safari.
2. Compartir → «Añadir a pantalla de inicio».
3. Se abre a pantalla completa, guarda los datos en el teléfono y funciona sin conexión.

También hay una **app nativa para la App Store** en [`../rinde-app/`](../rinde-app/), con los pasos para publicarla en [`GUIA-APP-STORE.md`](../rinde-app/GUIA-APP-STORE.md).

En local:

```bash
cd rinde
python3 -m http.server 8000
# http://localhost:8000  (mejor con la vista de móvil del navegador)
# ?hoy=2026-12-05 simula otra fecha para probar
```

## Identidad

- **Diseño «Huerto vivo»**: verde Huerta `#13382B` para textos y botones principales, Tea Green `#C6EED6` para selección y superficies tranquilas, Lemon Chiffon `#FFF9C8` para la voz del compañero y las recompensas, y Tomate `#E5533D` solo para lo que falta o sube de precio, sobre fondo Rocío `#F4F7F1`. Títulos y cifras en Gabarito, texto en Figtree. Iconos de línea propios (24 px, trazo 2) y una barra de pestañas flotante. Cada pestaña tiene una rama ilustrada (cítricos, tomatitos, fresas o zanahorias, `js/ui/botanica.js`) que asoma por una esquina sin tapar nada. Los compañeros se dibujan en estilo plano con la misma cara; cada uno lleva su zona: el tuyo en Mi mes y en Retos, Monchi en recetas y menú. Modo claro y oscuro.
- **Logo**: Oli, Monchi y Brote juntos en una vaina crema sobre Tea Green (`js/mascot/brand.js`). Los iconos de la app salen de él (`node tools/make-icons.mjs`).
- **Pantalla de apertura**: sobre Tea Green, con una rama de cítricos y otra de fresas, los tres compañeros cruzan en un carrito de derecha a izquierda llenando la barra de carga, con «Tu día a día, más fácil». Dura unos 3 segundos y va ligada a la carga real: si la app aún no está lista, el carrito espera al 88 %. Está en línea en `index.html` (la genera `tools/build.mjs`) para verse antes de que cargue nada más; con «reducir movimiento» el carrito no se desplaza.

## Qué hay en cada sección

| Sección | Qué hace |
| --- | --- |
| **Mi mes** | Saludo según la hora del móvil y con tu nombre («¡Buenas noches, Alex!»), tu compañero con su frase del día, el mes en una frase («Vas por buen camino», «Te quedan 69 € para este mes») con una barra que marca dónde deberías ir hoy, accesos rápidos y solo las tarjetas que importan hoy: preparar la compra, qué cocinar, qué usar pronto, precios, cambios que ahorran o planificar la semana. |
| **Compra · Lista** | Una sola lista alimentada por recetas, menú, despensa, habituales y lo que escribes. Junta duplicados y suma cantidades, agrupa por pasillos (orden configurable), estima el precio con tus tickets (o con precios orientativos, y lo dice). Modo compra con botones grandes, pantalla siempre encendida y, al terminar, registrar la compra desde la lista o escanear el ticket. |
| **Compra · Despensa** | «Tienes unas 54 cosas en casa». Se construye sola a partir de las compras. Distingue «estimado» de «confirmado», detecta lo que conviene usar pronto y pregunta por lo comprado hace tiempo. Revisión rápida por tarjetas (lo tengo / queda poco / se acabó) y paso a la lista de lo que se acabó. |
| **Compra · Compras** | «En noviembre has gastado 181 €», historial por meses con gráfico, gasto por persona y día, en qué se fue, borradores, detalle de cada ticket (IVA, ofertas, diferencias entre total y productos) y edición completa: añadir, editar, duplicar y eliminar líneas. |
| **Compra · Precios** | Un resumen claro («Buenas noticias: nada ha subido») y cada producto comparado con su compra anterior en euros. Si cambia el tamaño, compara €/kg o €/l («pagaste 1,10 € más, pero el precio por kilo es el mismo»). Alternativas más baratas de tu propio historial, comparación entre supermercados con tus tickets o precios anotados, y la ficha de cada producto con su gráfico. |
| **Menú** | Cada día tiene tres comidas: desayuno, comida y cena. En el menú «⋯» de cada día: día libre, copiar este día a mañana y añadir snack. Comidas con foto, hecho, cambiar, mover, repetir y comidas sin receta. Propuesta automática de la semana (primero lo que tienes y lo más fresco, sin repetir, cenas rápidas entre semana), lo que falta a la lista y vista mensual. |
| **Recetas** | 58 recetas con foto: las 29 de tu recetario original (con cantidades, tiempos, temporizadores y trucos) y 29 nuevas, seis de ellas dulces caseros (flan, natillas, galletas de avena, magdalenas, tarta de queso y compota). Cinco entradas grandes con foto: Sin comprar nada, En 20 minutos, Gastar poco (baratas y con 5 ingredientes o menos), Desayuno y merienda, y Dulces caseros; además de búsqueda por receta o ingrediente. Cada tarjeta dice en una línea por qué merece la pena («Tienes todo», «Solo te falta limón», «Muy barata»). En cada receta: qué tienes, qué falta y qué sustituyes, raciones ajustables, coste estimado, pasos con temporizador, modo cocina y «la he cocinado» (que actualiza la despensa). |
| **Retos** | Con su llama. 12 retos opcionales, cada uno con un objetivo claro y su progreso (Despensa al rescate, Cero desperdicio, Semana exprés, Recetas nuevas, Con 5 ingredientes, Menú económico, Sin improvisar, Más verde, Vuelta al mundo, Operación congelador, Compra organizada y Semana de ahorro). Se pueden empezar, pausar, retomar o dejar sin castigo. Hojas por acciones útiles (nunca por gastar), niveles y el rincón de la mascota con accesorios y decoración que se desbloquean. |

### Modo ahorro

Desde Mi mes, Precios o Ajustes se llega a «Gastar menos»: recetas que salen sin comprar nada, las más económicas con tus precios, un menú económico para la semana, los cambios de producto que ahorran según tus propios tickets, qué supermercado te sale mejor para lo que repites, lo que está de temporada e ideas para congelar antes de que se estropee. Con el modo ahorro activado, las recomendaciones y el menú automático priorizan el coste por ración.

### Los compañeros

Tres personajes originales dibujados en SVG, con expresiones, poses y accesorios:

- **Oli**, el zorro listo: el ahorro y el olfato para las buenas oportunidades. «Lo que ya tienes en casa es tu mejor oferta.»
- **Monchi**, la gata curiosa: la creatividad, el descubrimiento y el disfrute de la comida. «La creatividad no tiene receta.»
- **Brote**, el brote tranquilo: el aprovechamiento, la sostenibilidad y el cuidado. «Sigue creciendo, sigue cocinando.»

Al empezar se eligen con una tarjeta para cada uno (personalidad, qué aporta y su frase). Cada día el compañero guarda una frase nueva en Mi mes, con su propia voz: se descubre tocándola, no se repite hasta haber dicho las demás y debajo aparece, si hay, la sugerencia del día con su acceso directo. Al tocarlo reacciona con un gesto y un consejo. Se puede cambiar, ocultar, silenciar o dejar sin animaciones, y la app funciona igual sin compañero.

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

## App para iPhone

[`../rinde-app/`](../rinde-app/) mete esta misma app en un contenedor nativo de iOS (Capacitor) para publicarla en la App Store:

- `node tools/build.mjs --app` copia la app a `../rinde-app/www`. Se salta el manifiesto y el service worker, añade el puente de Capacitor y deja `js/data/seed.js` vacío: la versión de la tienda no lleva las compras de Dia. `npm run build` dentro de `rinde-app/` hace esto y además actualiza el proyecto de Xcode.
- `js/core/platform.js` detecta si la app va dentro del iPhone. Si es así, usa la vibración, la barra de estado y la hoja de compartir nativas. En el navegador no hace nada, así que la web funciona igual.
- `privacidad.html` y `soporte.html` son la política de privacidad y la página de ayuda que pide Apple. Se enlazan desde Ajustes → Sobre Rinde.

## Estructura

```
index.html              página de la PWA
css/app.css             sistema de diseño (tokens claro/oscuro, componentes, animaciones)
js/main.js              armazón: pestañas, pila de pantallas, hojas, avisos, celebraciones
js/core/                util (dinero, fechas), db (IndexedDB + sincronización Claude), store,
                        platform (funciones nativas dentro de la app de iPhone)
js/data/                catálogo (secciones, 100 ingredientes, reglas producto→ingrediente),
                        recetas, tus tickets, sprite de iconos, créditos de fotos
js/domain/              productos y precios, despensa, cocina (análisis de recetas, coste,
                        recomendaciones), menú, lista, compras y presupuesto, mi mes, retos
js/import/              analizador de tickets y lectores (Claude, Tesseract, PDF, texto)
js/mascot/              los compañeros (ilustración, voz y frases del día) y la marca (logo y carrito)
js/ui/                  componentes, iconos, navegación y pantallas
vendor/                 Preact, htm, Tesseract.js (+ modelo español), pdf.js
img/r/                  fotos de recetas (WebP 960 y 480 px)
img/emoji.webp          sprite de ilustraciones 3D
privacidad.html         política de privacidad (para la App Store)
soporte.html            ayuda y contacto (para la App Store)
tools/                  build.mjs (service worker, pantalla de apertura, versión para Claude
                        y para el iPhone), make-icons.mjs, splash.mjs, sprite y fotos
```

`node tools/build.mjs` regenera `sw.js` con la lista de archivos y su huella. Con `--artifact` prepara la versión para publicar como página de Claude en `dist-artifact/`, y con `--app` la de la App Store en `../rinde-app/www`.

## Créditos

- Fotos de recetas: Wikimedia Commons, con sus licencias libres (lista completa en Ajustes → Créditos).
- Ilustraciones 3D: Fluent Emoji de Microsoft (MIT).
- Tipografías: Gabarito y Figtree (SIL OFL).
- Software: Preact (MIT), htm (Apache 2.0), Tesseract.js y su modelo de español (Apache 2.0), pdf.js (Apache 2.0).
