# Rinde · tu día a día, más fácil

![Logo de Rinde: Copito, Chapi y Pingu asomando de una vaina](icon.svg)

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

- **Diseño «Huerto vivo»**: verde Huerta `#13382B` para textos y botones principales, Tea Green `#C6EED6` para selección y superficies tranquilas, Lemon Chiffon `#FFF9C8` para la voz del compañero y las recompensas, y Tomate `#E5533D` solo para lo que falta o sube de precio, sobre fondo Rocío `#F4F7F1`. Títulos y cifras en Gabarito, texto en Figtree. Iconos de línea propios (24 px, trazo 2) y una barra de pestañas flotante. Cada pestaña tiene una rama ilustrada (cítricos, tomatitos, fresas o zanahorias, `js/ui/botanica.js`) que asoma por una esquina sin tapar nada. Los seis compañeros se dibujan en estilo plano con el mismo sistema de caras (y, con las ilustraciones activadas, en fieltro), y el que eliges es el único que aparece en Mi mes, Recetas, Retos y sus reacciones. Modo claro y oscuro.
- **Logo**: Copito, Chapi y Pingu (los tres que te reciben en la primera pantalla) asomando de una vaina crema sobre Tea Green (`js/mascot/brand.js`). Los iconos de la app salen de él (`node tools/make-icons.mjs`).
- **Apertura**: mientras carga se ve una placa tranquila con el color de la marca y el nombre (está en línea en `index.html`, la genera `tools/build.mjs` desde `tools/splash.mjs`). Después empieza la apertura de verdad: la primera vez, tres compañeros saltan sobre las letras de «Rinde»; las siguientes veces que abres la app, las puertas automáticas de la tienda se abren y tu compañero entra con su carrito y te saluda (unos 3 segundos, `js/ui/onboarding/doors.js`). Con «reducir movimiento» se ve una imagen fija y el saludo.

## Qué hay en cada sección

| Sección | Qué hace |
| --- | --- |
| **Mi mes** | La fecha, un saludo según la hora con tu nombre y tu compañero, su frase del día, «Hoy puedes cocinar» y cómo va el presupuesto, y cuatro accesos. **Hoy puedes cocinar** enseña primero lo que sale solo con lo que tienes y después lo que necesita una o dos cosas (dichas por su nombre y a un toque de la lista), para las personas de casa. **El presupuesto** se lee de un vistazo: una barra que pasa de amarillo suave a naranja y a rojo al llegar al límite, con un tramo rojo intenso si te pasas, y debajo presupuesto, gastado (y la diferencia con el mes anterior), lo que queda o el exceso, y el porcentaje consumido. Se puede ir a los meses anteriores. |
| **Compra · Lista** | Una sola lista alimentada por recetas, menú, despensa, habituales y lo que escribes. Junta duplicados y suma cantidades, agrupa por pasillos (orden configurable), estima el precio con tus tickets (o con precios orientativos, y lo dice). Modo compra con botones grandes, pantalla siempre encendida y, al terminar, registrar la compra desde la lista o escanear el ticket. |
| **Compra · Despensa** | Se construye sola a partir de las compras y separa comida, limpieza y aseo. Se ve por lugar (Nevera, Congelador, Despensa, Limpieza y aseo) o por sección (Frutas, Verduras, Carnes, Pescados y mariscos… Limpieza, Aseo personal), con búsqueda, filtros y avisos de lo que se acaba o conviene usar pronto. Cada producto tiene su página con cantidad, precio, tienda, fecha de compra y el historial de uso y reposición; si le cambias la sección, la app lo aprende para la próxima compra. Distingue «estimado» de «confirmado», tiene revisión rápida por tarjetas y pasa a la lista lo que se acabó. Limpieza y aseo nunca entran en las recetas. |
| **Compra · Compras** | «En noviembre has gastado 181 €», historial por meses con gráfico, gasto por persona y día, en qué se fue, borradores, detalle de cada ticket (IVA, ofertas, diferencias entre total y productos) y edición completa: añadir, editar, duplicar y eliminar líneas. |
| **Compra · Precios** | Qué ha subido y qué ha bajado desde tu compra anterior, de un vistazo y en euros, con avisos de lo que merece la pena mirar. Si cambia el tamaño, compara €/kg o €/l («pagaste 1,10 € más, pero el precio por kilo es el mismo»). Alternativas más baratas de tu propio historial, barras por supermercado con tus tickets o precios anotados, y la ficha de cada producto con su gráfico. Solo compara el mismo formato (o el mismo precio por kilo o litro). Aparte y solo si se activa, «Precios online» (ver más abajo). |
| **Menú** | Cada día tiene tres comidas: desayuno, comida y cena. En el menú «⋯» de cada día: día libre, copiar este día a mañana y añadir snack. Comidas con foto, hecho, cambiar, mover, repetir y comidas sin receta. Propuesta automática de la semana (primero lo que tienes y lo más fresco, sin repetir, cenas rápidas entre semana), lo que falta a la lista y vista mensual. |
| **Recetas** | 121 recetas: las 29 de tu recetario original (con cantidades, tiempos, temporizadores y trucos), 29 caseras más (seis de ellas dulces) y 63 de 21 cocinas del mundo, al menos tres por país (de Cuba, arroz congrí, picadillo a la habanera y ropa vieja). Arriba, tu compañero y cuatro entradas con foto: En 20 minutos, Gastar poco, Desayuno y merienda, y Dulces y postres. Debajo, «De tus cocinas» con las banderas que elegiste en la bienvenida (cada una abre su colección) y las recetas de esas cocinas, que además salen antes en las recomendaciones. Búsqueda por receta, ingrediente o cocina («cubana», «Japón»). Cada tarjeta dice en una línea por qué merece la pena («Tienes todo», «Solo te falta limón», «Muy barata»). En cada receta: de qué cocina es, qué tienes, qué falta y qué sustituyes, raciones ajustables, coste estimado, pasos con temporizador, modo cocina y «la he cocinado» (que actualiza la despensa). |
| **Retos** | Con su llama. 12 retos opcionales, cada uno con un objetivo claro y su progreso (Despensa al rescate, Cero desperdicio, Semana exprés, Recetas nuevas, Con 5 ingredientes, Menú económico, Sin improvisar, Más verde, Vuelta al mundo, Operación congelador, Compra organizada y Semana de ahorro). Se pueden empezar, pausar, retomar o dejar sin castigo. Hojas por acciones útiles (nunca por gastar), niveles y el rincón de la mascota con accesorios y decoración que se desbloquean. |

### Modo ahorro

Desde Mi mes, Precios o Ajustes se llega a «Gastar menos»: recetas que salen sin comprar nada, las más económicas con tus precios, un menú económico para la semana, los cambios de producto que ahorran según tus propios tickets, qué supermercado te sale mejor para lo que repites, lo que está de temporada e ideas para congelar antes de que se estropee. Con el modo ahorro activado, las recomendaciones y el menú automático priorizan el coste por ración.

### Los compañeros

Seis personajes originales dibujados en SVG (`js/mascot/art.js`), con la misma cara y doce expresiones (contento, risa, guiño, cariño, sorpresa, pensativo, curioso, tranquilo, orgulloso, preocupado, triste y dormido). Cada parte del cuerpo va en su propio grupo, así que parpadean, mueven las orejas, saludan, saltan y botan de verdad:

- **Copito**, el perrito blanco: alegre y fiel, celebra cada pequeño logro. «¡Cada compra bien hecha merece una fiesta!»
- **Pocholo**, el hipopótamo lila: tranquilo, achuchable y fan de la buena comida. «Lo que se cocina con calma sabe el doble.»
- **Robin**, el mapache con antifaz: listo y pillo, encuentra las mejores ofertas. «El mejor precio es el que ya has comparado.»
- **Chapi**, la capibara con una mandarina en la cabeza: serena y paciente, mantiene la despensa en orden. «Despacio y con buena letra, la despensa rinde más.»
- **Chipas**, la nutria: juguetona y curiosa, convierte la cocina en un juego. «¿Y si hoy probamos algo nuevo?»
- **Pingu**, la pingüina azul marino con bufanda menta: ordenada y puntual, lo tiene todo planificado. «Un buen plan ahorra tiempo, dinero y disgustos.»

Cada uno habla con su propia voz (`js/mascot/voice.js`): frase del día en Mi mes, las preguntas de la bienvenida y sus reacciones. **Reaccionan** a lo que pasa en la app (`js/mascot/react.js`): al abrirla, al guardar una compra, al leer un ticket, al ver una receta, al cerrar un mes por debajo del presupuesto, al pasarse, al planificar la semana y al volver después de unos días. Para que no sea ruido: una reacción cada vez, al menos 15 segundos entre dos, algunas solo una vez al día y la de las recetas solo de vez en cuando. **Los sonidos** se sintetizan en el momento con Web Audio (no hay archivos de audio), son cortos y suaves, van sincronizados con el movimiento y respetan el interruptor «Sonidos» de Ajustes, el modo silencio del iPhone y las reglas del navegador (nada suena hasta que tocas la pantalla). El compañero se puede cambiar, ocultar, silenciar o dejar sin animaciones, y la app funciona igual sin él.

### Ilustraciones de fieltro

Los seis compañeros, sus casas, la tienda y algunos objetos tienen también una versión ilustrada en fieltro (imágenes generadas aparte e importadas con `tools/importar-arte.py`). Son **opcionales**: Ajustes → Compañero → «Ilustraciones» vuelve al dibujo clásico, y la app usa el dibujo SVG de siempre cuando falta una imagen, cuando una imagen no carga (sin red y sin caché, por ejemplo), cuando el compañero lleva accesorios (están dibujados para el SVG) o cuando sostiene un objeto dibujado. `js/mascot/assets.js` decide qué imagen corresponde a cada estado:

| Estado en la app | Imagen |
|---|---|
| contento | `base` (Robin: `sonrisa`, que encaja con su guiño y sus ojos cerrados) |
| tranquilo · guiño · risa | `sonrisa` · `guino` · `ojos-cerrados` (Chapi no tiene ojos cerrados: su risa usa `sonrisa` y no parpadea) |
| parpadeo | `ojos-cerrados` encima de `base` durante 150 ms (se alinean al píxel) |
| celebrar · saludar · pensar/curioso · orgulloso · preocupado/triste · dormido · sorpresa · cocinar | poses `celebrate` · `wave` · `think` · `proud` · `worried` · `sleep` · `surprised` · `cook` |
| cariño | acción `corazon` |
| leyendo un ticket · lista vacía · despensa vacía | acciones `ticket` · `cesta` · `caja` |
| entrar por las puertas | `carrito-saludo` sobre la tienda (`tienda-movil` 9:16 en el móvil, `tienda` cuadrada en pantallas anchas); la puerta, el umbral y el horizonte salen de la propia imagen |
| modo compra | `carrito-carrera` avanza por la barra de progreso; «¡Todo en el carro!» con `carrito-saludo` |
| Ajustes | `icono` |
| Su rincón y Retos | su casa (`copito-jardin`, `pocholo-estanque`, `robin-arbol`, `chapi-termas`, `chipas-rio`, `pingu-iglu-dia` y `pingu-iglu-noche` en modo oscuro) |
| ramas de las cabeceras | `img/ramas/` colocadas desde la misma esquina que el dibujo |
| sin compañero | objetos `lista`, `nevera`, `carrito` |

Las chispas, las zetas, la interrogación, los corazones y las líneas de sorpresa siguen siendo SVG y flotan encima. Las animaciones de reposo, los saltos, los sonidos, «Reducir movimiento» y el interruptor de animaciones funcionan igual con las imágenes. Sin usar todavía (se conservan): las acciones `hucha`, `campana`, `olla`, `trofeo` y `calendario`, los objetos que no salen arriba, los accesorios de temporada (`img/temporada/`: gorro y bufanda de Navidad, cuernos de reno, corona de Reyes; harían falta versiones colocadas sobre cada imagen), las variantes `base-variante` y `guino-variante`, y la composición de grupo (el logo se queda como está: en el grupo el centro es Pocholo y en el logo son Copito, Chapi y Pingu). La selección completa, con lo importado y lo que no, está en `tools/arte-seleccion.json`.

Tamaños: compañeros 512 px con copia de 256 px (el navegador elige según el hueco), carritos 720 px de alto con copia de 360, casas 1080 px con copia de 540, objetos 256 px, ramas 480 px. Se cargan solo cuando se ven (`loading="lazy"`), el service worker las guarda la primera vez que se usan y no están en la precarga. Las originales (2048 px) no están en el repositorio.

### La bienvenida

Solo la primera vez (`js/ui/onboarding/flow.js`); si cierras la app a medias, vuelve al mismo paso.

1. **Las letras**: Copito, Chapi y Pingu saltan sobre «Rinde» y cada letra se aplasta al aterrizar. Se puede saltar.
2. **Acceso**: «Tu día a día más fácil», con elegir compañero o iniciar sesión, y las condiciones debajo.
3. **Elegir compañero**: el carrito en el centro y los seis alrededor. Al tocar uno se presenta; al elegirlo salta en arco y cae dentro del carrito. Si eliges otro, el primero salta fuera y vuelve a su sitio.
4. **Cuenta (opcional)**: con un código de un solo uso por teléfono o correo. Los campos, la validación, la cuenta atrás para reenviar y los mensajes de error son reales; el envío del código depende de un proveedor (`js/core/auth.js`). Mientras no haya uno conectado, la pantalla lo dice y deja seguir sin cuenta: los datos se quedan en el dispositivo.
5. **Las puertas de cristal**: tu compañero corre hacia ti empujando el carrito, choca con las puertas de la tienda dos veces (se agrietan) y a la tercera el cristal estalla y entra rodando.
6. **La entrevista**: tu compañero te hace nueve preguntas con su voz y reacciona a las respuestas: nombre, presupuesto mensual, cocinas favoritas, cuántos sois en casa, supermercados, dieta, alimentos que evitas, tiempo para cocinar y objetivos. Todo se usa después: el presupuesto en el análisis del mes; las cocinas, la dieta, lo que evitas, el tiempo y las personas en recetas, raciones, menús y lista; los supermercados en compras y comparaciones. Se puede cambiar en Ajustes.
7. **Tu plan está listo** y, solo en la versión web de la persona propietaria, la opción de importar sus compras anteriores.
8. **Planes**: Rinde es gratis. Un plan de pago solo aparecerá cuando existan productos reales en la tienda con el precio que dé la tienda (`js/core/payments.js`, preparado para las compras dentro de la app de Apple). Hoy no se cobra nada.

## Lectura de tickets

Todos los lectores son reales y siempre hay una pantalla de revisión antes de guardar:

- **Dentro de Claude** (si la app se abre como página publicada con permiso para usar Claude): las fotos se leen con Claude. Esa versión no lleva el lector del móvil (su modelo de idioma es un tipo de archivo que esas páginas no sirven), así que si no das permiso a Claude ofrece PDF, texto pegado o entrada a mano.
- **En el móvil**: reconocimiento de texto con Tesseract.js y el modelo de español, incluidos en `vendor/`. No envía la foto a ningún sitio. La imagen se amplía y se limpia antes de leerla.
- **Facturas PDF** de compras online: se lee su texto con pdf.js (si es un escaneo, se pasa a OCR).
- **Texto pegado** del correo del pedido.

El analizador entiende los formatos habituales (cantidad × precio, peso × €/kg, descuentos en la misma línea o en la siguiente, columnas del PDF), recompone precios que el OCR lee mal («175» → 1,75) y marca en amarillo todo lo dudoso. Compara la suma de productos con el total y avisa si no cuadra.

## Honestidad con los datos

- Los precios vienen de tus tickets y de los que anotas. No hay ofertas inventadas: cuando una comparación no es posible, se dice.
- Los precios online (Tracce) son opcionales y van siempre aparte: cada uno dice su fuente, su formato, cuándo se consultó, cuándo cambió por última vez y que llega con 7 días de retraso en el plan de pruebas. Son el precio online del almacén que reparte en tu código postal, no el de la tienda física. Nunca sustituyen lo que pagaste ni entran en tu historial de precios.
- Lo que la despensa deduce de una compra aparece como «estimado» hasta que lo confirmas.
- El coste de las recetas es aproximado y dice cuántos ingredientes usan tu precio real.
- No hay información nutricional porque no sería fiable.
- Los avisos se muestran dentro de la app; los avisos con la app cerrada necesitarían un servidor.
- No hay cuentas ni cobros de mentira: la cuenta necesita un proveedor real de códigos y el plan de pago, productos reales en la tienda (ver «La bienvenida»). Hasta entonces la app lo dice y funciona entera sin cuenta.
- Las recetas del mundo dicen qué se cambia respecto a la original cuando un ingrediente es difícil de encontrar en España (por ejemplo, el ají amarillo de la causa o las guascas del ajiaco).
- Solo hay foto de una receta si tiene licencia libre y autor anotados; si no, se ve su ilustración. Hoy tienen foto 107 de las 121 recetas: de las 14 restantes no hay en Wikimedia Commons una foto libre que muestre de verdad ese plato.

### Precios online (opcional, en pruebas)

Ajustes › Precios › «Precios online de supermercados». Se activa con la dirección de un servidor de precios (`../rinde-proxy/`), un código de acceso y el código postal. Sin esto la app funciona igual; con esto:

- **Compra › Precios › Precios online**: busca en el catálogo de las cadenas y consulta el precio de un producto en tu código postal. Muestra el estado de cada cadena (al día, con retraso, desactualizada).
- **Compra › Lista › Comparar supermercados**: enlazas cada producto de tu lista con el de cada cadena (el mismo o uno equivalente que te sirva; las versiones especiales como «sin gluten» o «integral» solo cuentan si las aceptas) y Rinde calcula la mejor tienda única, con hasta dos y con hasta tres paradas: artículos por tienda, unidades, coste, sobrantes, productos pendientes y diferencia frente a la mejor tienda única. Antes de calcular dice cuántas consultas hará.
- **Gastar menos**: resume la última comparación de la sesión.

El motor (`js/domain/basket.js`) trabaja en céntimos; en envases cubre al menos la cantidad pedida y prueba combinaciones de formatos; a granel usa el peso pedido y el precio por kilo y lo marca como estimación; si el peso y el precio por kilo de un envase no cuadran da un intervalo y no declara ganador cuando ese intervalo puede cambiarlo; un precio que falta nunca cuenta como cero; el ahorro solo se calcula entre opciones que cubren los mismos productos; en empate gana la opción con menos paradas; las cadenas marcadas como desactualizadas en `/v1/status` no entran en el ranking. Los gastos de envío o desplazamiento no se conocen y se dice.

Nada se consulta solo: cada búsqueda y cada precio empieza con un toque, sin reintentos automáticos. Las respuestas se guardan en memoria mientras la app está abierta (no en el dispositivo: las condiciones de Tracce no dicen todavía si se puede). Lo que sí se guarda es tu elección de productos enlazados (nombre y formato del catálogo, nunca precios). El código de acceso se queda en este dispositivo y no va en las copias exportadas.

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
                        platform (funciones nativas dentro de la app de iPhone), sound (efectos
                        con Web Audio), auth y payments (preparados para un proveedor real),
                        tracce (cliente del servidor de precios opcional)
js/data/                catálogo (18 secciones, 123 ingredientes, reglas producto→ingrediente),
                        recetas (recipes.js y recipes-world.js), cocinas del mundo, respuestas de
                        la entrevista, tus tickets, sprite de iconos, créditos de fotos
js/domain/              productos y precios, despensa, cocina (análisis de recetas, coste,
                        recomendaciones), menú, lista, compras y presupuesto, mi mes, retos,
                        basket.js (motor de cesta entre supermercados) y tracce.js (lectura de
                        respuestas de Tracce: formatos, granel, peso escurrido, estado)
js/import/              analizador de tickets y lectores (Claude, Tesseract, PDF, texto)
js/mascot/              los compañeros (ilustración SVG, imágenes de fieltro en assets.js, voz,
                        frases del día y reacciones), el carrito y la marca (logo)
js/ui/                  componentes, iconos, movimiento, navegación y pantallas
js/ui/onboarding/       la bienvenida (letras, elegir compañero, cuenta, puertas, entrevista)
vendor/                 Preact, htm, Tesseract.js (+ modelo español), pdf.js
img/r/                  fotos de recetas (WebP 960 y 480 px, con el mismo ajuste de color)
img/m/<compañero>/      ilustraciones de fieltro: retratos, poses, acciones, carritos e icono
img/escenas/            casas de los compañeros y la tienda · img/objetos/ · img/ramas/ ·
                        img/temporada/ (importadas, sin usar todavía)
img/flags/              banderas de las cocinas
img/emoji.webp          sprite de ilustraciones 3D
privacidad.html         política de privacidad (para la App Store)
soporte.html            ayuda y contacto (para la App Store)
tools/                  build.mjs (service worker, placa de apertura, versión para Claude
                        y para el iPhone), make-icons.mjs, splash.mjs, sprite y fotos:
                        commons_candidates.py (busca fotos con licencia libre en Wikimedia Commons
                        y hace hojas de contactos), process_photos.py (descarga las elegidas,
                        recorta a 4:3, aplica grade.py y anota autor y licencia), arte.py
                        (convierte las imágenes generadas con fondo magenta en recortes WebP,
                        corta las hojas de poses, alinea parpadeos y prepara los vídeos)
```

`python3 tools/arte.py ../arte-nuevo/ --preview` procesa de una vez lo que se genere con el kit de imágenes: quita el fondo magenta con bordes suaves y sin halo, corta las hojas de 9, 12 o 16 figuras aunque no estén en una rejilla exacta, pega el parpadeo, la boca cerrada y el guiño sobre el retrato para que encajen al píxel, recorta escenarios y fotos de recetas, y convierte cada vídeo en un MP4 con el color arriba y la transparencia abajo (se reproduce con transparencia también en iPhone). Los nombres de archivo dicen qué es cada cosa (`copito-heroe`, `chapi-poses`, `receta-fabada`…). Con `--preview` deja `arte-revision.jpg` con todos los recortes sobre fondo claro y oscuro.

`python3 tools/importar-arte.py <carpeta> --out img --revision revision.jpg` importa las ilustraciones de fieltro desde los originales (nombrados `mascotas__<compañero>__<nombre>`, `fondos__<nombre>`, `laminas__<nombre>`): quita el fondo magenta de recorte conservando los colores, separa las hojas de 3×3 y las láminas, coloca cada figura en el mismo lienzo y la misma línea de suelo para que retratos y parpadeo encajen, adapta la tienda a 9:16 recortando (sin estirar) y escribe `tools/arte-seleccion.json`. Los originales se trabajan en una carpeta temporal fuera del repositorio.

`node --test tests/*.test.mjs` pasa las pruebas del motor de cesta y del cliente de precios (sin red: los productos de prueba son transcripciones mínimas hechas a mano).

`node tools/build.mjs` regenera `sw.js` con la lista de archivos y su huella. Con `--artifact` prepara la versión para publicar como página de Claude en `dist-artifact/`, y con `--app` la de la App Store en `../rinde-app/www`.

## Créditos

- Fotos de recetas: Wikimedia Commons, con sus licencias libres (lista completa en Ajustes → Créditos). Para la app se han recortado, se les ha aplicado el mismo ajuste de luz y color y se han comprimido.
- Banderas: flag-icons de Panayiotis Lipiridis (MIT).
- Ilustraciones 3D: Fluent Emoji de Microsoft (MIT).
- Ilustraciones de fieltro (compañeros, escenas, objetos y ramas): generadas para Rinde con Higgsfield (Nano Banana) a partir del kit de estilo del proyecto, recortadas y optimizadas con `tools/importar-arte.py`.
- Tipografías: Gabarito y Figtree (SIL OFL).
- Software: Preact (MIT), htm (Apache 2.0), Tesseract.js y su modelo de español (Apache 2.0), pdf.js (Apache 2.0).
