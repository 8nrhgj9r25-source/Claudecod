# Estudio de la grabación de referencia

Este documento recoge qué se observó en la grabación de pantalla de la app de referencia y cómo se
traslada a lovi. **El vídeo, su índice y los fotogramas no forman parte del repositorio** (están
excluidos en `.gitignore` y se trabajaron en una carpeta temporal aparte). Aquí no hay imágenes del
vídeo ni datos de la persona que aparece en él: solo descripciones, medidas y tiempos.

## Cómo se estudió

| Dato | Valor |
| --- | --- |
| Formato | H.264, 576 × 1248 px, 30 fps, sin audio |
| Duración | 110,47 s |
| Fotogramas decodificados | **3313 de 3313** (todos), con FFmpeg 9.1 |
| Fotogramas idénticos al anterior | 310 (agrupados con el anterior al revisar) |
| Intervalos | 3311 de 33,3 ms y 1 de 66,7 ms (entre el 1 y el 2) |
| Tramos con movimiento | 91 (diferencia media de luma y croma entre fotogramas > 0,6) |
| Índice del paquete | Regenerado con el script del paquete (cambiando `-vsync` por `-fps_mode passthrough`, que FFmpeg 9 ya no admite): idéntico a `indice.csv` |

**Revisión visual realizada** (y solo esta):

- Todo el vídeo, un fotograma de cada 10, en 7 hojas de contacto.
- Fotograma a fotograma en estos tramos: #16–63, #86–125, #272–319, #320–367, #484–531, #596–603,
  #672–707, #1058–1105, #1164–1211, #1240–1287, #1574–1621, #2110–2125, #2150–2165, #2182–2197,
  #2414–2431, #2496–2525, #2770–2805, #2843–2854, #2982–3001, #3052–3079, #3087–3101 y #3168–3200.
- A resolución completa, comparados junto a las capturas de lovi: #290, #1070, #1190, #1200, #2110,
  #2445, #2800 y #3080.
- **No revisados a ojo**: el resto de tramos fotograma a fotograma; en particular #1644–1691 y las
  hojas de detalle del carrusel de categorías y de la lista de temas de la presentación, que se
  generaron pero no se llegaron a mirar. De esos tramos solo se conoce lo que muestran las hojas
  de un fotograma de cada 10.

**Ignorado por indicación**: la hoja de compartir de iOS (4,37–9,0 s), el código de invitación
(enmascarado), las pantallas de planes y pago (28,9–35,4 s), el reloj del sistema, el teclado
nativo y el selector de apps.

**Leyenda** de la tabla: **O** = observado en el vídeo · **I** = inferido (el vídeo lo sugiere pero
no lo muestra entero) · **A** = añadido o cambiado en lovi (por la especificación o por
privacidad/accesibilidad).

## Recorrido

| Tiempo | Pantalla | Interacción | Detalle a conservar | Adaptación en lovi |
| --- | --- | --- | --- | --- |
| 0,00–0,70 s | Bienvenida | Estado inicial. Toque en la píldora → transición *push* (0,70–1,13 s). | **O** Ilustración en la mitad superior; nombre y lema centrados; píldora principal casi a todo el ancho (91 %, ≈53 px de alto a 390 px); enlace «Ya tengo una cuenta» debajo; texto legal mínimo. | `/bienvenida`: logotipo lovi, ilustración propia, «¿Cuánto cariño sientes ahora mismo?», «¡Empecemos!» con las mismas proporciones y «Ya tengo una cuenta». **A** Ambos llevan al acceso por enlace mágico; en modo demo, tarjeta «Entrar como Mar / Leo». |
| 1,03–3,0 s | Nombre | Toque en el campo → el teclado sube en 4–6 fotogramas y el bloque sube con él; «Continuar» aparece sin animación al escribir la primera letra (#58→#59). Volver: botón circular arriba a la izquierda. | **O** Pregunta grande, campo «Tu nombre», botón atrás circular translúcido (≈43 px), «Continuar» al 83,5 % del ancho. | `/alta/nombre`: «¿Cómo te llamas?», «Continuar» aparece al escribir (**O**). **A** Títulos alineados a la izquierda (guía de identidad) y barra de progreso del alta. |
| 3,03–4,3 s | Avatar | Toque en los botones pequeños para cambiar de cara o elegir foto; «Continuar». | **O** Círculo claro grande (≈200 px a 390 px) con cara ilustrada y dos botones pequeños. | `/alta/avatar`: avatar grande con caras propias o foto. **A** La foto se recorta en el móvil y se vuelve a codificar sin metadatos (también sin ubicación). |
| 4,37–9,0 s | Compartir del sistema | Enmascarado. | — Ignorado. | **A** lovi usa la hoja nativa (`navigator.share`) si existe; si no, copiar enlace o código. |
| 9,37–10,0 s | Conectar con la pareja | Dos tarjetas: «Envía este código» (código oculto, «Expira en 59 minutos», «Enviar código») e «Introduce el código» + «Conectar»; «Ahora no». | **O** Título a la izquierda, aviso de que todo se compartirá, tarjetas al 83 % del ancho, cuenta atrás. | **A** Por la especificación se separa en `/alta/espacio` («Crear nuestro espacio», «Unirme a mi pareja», «Ahora no, empezar sin pareja») → `/alta/invitar` (código de 8 cifras que caduca en 1 h con cuenta atrás, enlace de un solo uso de 24 h, «Compartir invitación», «Anular invitación», «Lo haré más tarde») o `/alta/unirme` (se ve quién invita antes de confirmar). El aviso de historial compartido da el recuento real. |
| 10,03–11,0 s | Modal del buzón | Fundido de ≈8 fotogramas; «¿Has enviado el código…?» con dos respuestas. | **O** Modal centrado con ilustración. | **A** No se pregunta: lovi muestra «Esperando a que tu pareja se una…» y pasa a «¡Pareja conectada!» solo cuando el servidor lo confirma. |
| 11,0–19,5 s | Presentación de preguntas | Carrusel horizontal de categorías (lanzamiento con desaceleración, las tarjetas mantienen su giro, #487–518); lista de temas con desplazamiento automático y rebote (#323–350). | **O** Tarjetas giradas con ilustración; filas de tema con icono, color y barra de progreso. | Carrusel de categorías en Jugar con el mismo giro e ilustraciones propias; filas de tema con progreso real. **A** Sin cifras de reclamo: 47 propuestas propias en 10 temas y 6 formatos. |
| 19,6–22,4 s | Personalizar temas | Interruptores por tema. | **O** Filas icono + título + descripción + interruptor. | `/alta/temas` y Perfil › Temas de preguntas con interruptores. **A** Los temas sensibles (Infancia, Dinero, Relaciones pasadas e Intimidad) solo se activan con el sí de los dos. |
| 22,5–28,4 s | Presentación de widgets | Carrusel de vistas previas con 5 puntos. | **O** Carrusel + puntos + pie. | `/alta/intro`: tres diapositivas propias con puntos, «Siguiente» y «Empezar». **A** Los widgets de Hoy usan datos reales. |
| 28,9–35,4 s | Planes y pago | Fuera de alcance. | — Excluido. | **A** lovi no tiene compras, precios ni funciones de pago. |
| 35,43 s | Inicio | Corte desde el alta. | **O** Cabecera con degradado; dos avatares (≈83 px) unidos por un arco discontinuo con un elemento central; insignia «+» en el propio; tarjetas con márgenes de 16 px y radio ≈20 px; barra flotante de 5 iconos (90,8 % del ancho, ≈61 px de alto, píldora activa ≈74 × 52 px). | `/hoy`: logotipo + avatares + arco con corazón; tocar tu avatar abre «¿En qué piensas?»; barra flotante con esas proporciones e indicador que se desliza. **A** El primer bloque es el estado de la pareja + medidor de 5 caras + «Estoy de enfado» (a 390 px se ven sin desplazar); sin cuenta atrás ni rachas. |
| 36,0–38,0 s | Inicio (desplazamiento) | Desplazamiento vertical. | **O** Notas como tarjetas superpuestas y giradas con «+ Crear»; carrusel de recomendaciones; widgets en 2 columnas; estadísticas en tarjetas de colores. | Mismo orden tras el medidor: «Para hoy», «Notas compartidas», «Recomendaciones», «Widgets» («Tiempo juntos», «Hasta que nos veamos», nota destacada, distancia aproximada) y «Vuestros números». **A** Números reales; nada ficticio. |
| 38,97–39,7 s | Diario vacío | Toque en la pestaña del corazón (corte; el indicador se desliza en ≈4 fotogramas) → tres fotos se abren en abanico con rebote (6–12 fotogramas, #1175–1187). | **O** Botón de mapa, título «Nuestro diario», «+»; abanico; «Tu diario está vacío»; «CREAR ›». | `/momentos`: botones de mapa y «+», abanico de tres ilustraciones con el mismo rebote, que se repite al volver. **A** Selector «Nuestro diario / Historial lovi» (especificación) y botón «Añadir el primero». |
| 39,9–42,3 s | Mapa | Hoja inferior de presentación → *push* al mapa mundial con contadores. | **O** Mapa del mundo y recuento de países. | `/momentos/mapa`: mapa propio con los lugares elegidos a mano en cada recuerdo y países visitados. **A** Sin «rascar» ni porcentajes; nunca se pide ni se sigue la ubicación. |
| 46,2–47,0 s | Vuelta al diario | Volver; el abanico se abre otra vez. | **O** La animación se repite. | Igual. |
| 52,6–55,7 s | Actividad escrita | *Push*; modal de respeto y límites (6 fotogramas) con «Okay!»; «‹» → Inicio. | **O** Enunciado grande a la izquierda, «‹» y «…», barra «Escribe tu respuesta» abajo. | `/actividad/:id`: enunciado grande, volver y «Saltar»; la primera vez, «Puedes saltar cualquier pregunta» con «Entendido». **A** La respuesta es privada hasta que respondan los dos (lo impone el servidor, también para archivos y tiempo real). |
| 59,7–63,5 s | Widgets | Contadores que avanzan; carrusel horizontal. | **O** Cuentas atrás vivas. | «Hasta que nos veamos» en días, horas y minutos; «Tiempo juntos» en días. |
| 69,7–71,8 s | Preguntas y juegos | Toque en la pestaña de tarjetas (corte). | **O** Título pequeño centrado; lupa y chips «Tu turno», «Respondidos», «Completados»; «Categorías»; actividades del día; «Temas». | `/jugar`: buscador, los mismos chips, «Categorías», «Para hoy» (dos propuestas iguales para los dos) y «Temas» con progreso. **A** Título grande a la izquierda (guía de identidad). |
| 73,0 s | Avisos vacíos | La campana se balancea al entrar (#2186–2197). | **O** Campana, texto y «Permitir notificaciones ›». | `/avisos`: campana propia con el mismo balanceo. **A** Solo avisos dentro de la app con marcas de no leído; no se piden permisos del sistema. |
| 73,8 s | Perfil | — | **O** Ajustes agrupados en tarjetas. | `/perfil`: tú, tu pareja, relación, temas, widgets, avisos, privacidad, cerrar sesión y desvincular. |
| 80,6–84,0 s | Hoja de crear | «+» → hoja inferior en 5–8 fotogramas con ligero rebote; se cierra arrastrando (#1243–1248); el abanico se recoge en una sola foto. | **O** Dos opciones grandes una junto a otra: «Recuerdo» y «Día especial». | Misma hoja con tirador, arrastrar para cerrar y abanico recogido; ilustraciones propias. **A** Título «Añadir a vuestro diario» y una línea de ayuda en cada opción. |
| 84,0–85,3 s | Editor de recuerdo | Título, fecha y hora, texto; barra con foto, calendario, hora y lugar; «GUARDAR ›». Volver con gesto interactivo desde el borde (85,3 s). | **O** Campos en ese orden y guardar arriba. | `/momentos/recuerdo/nuevo`: título, fecha, hora, texto, foto y lugar elegido a mano con buscador de ciudades; «Guardar». **I** El gesto de borde lo da el navegador o el sistema. |
| 92,5–97,0 s | Editor de nota | Pantalla completa sin barra de pestañas; el teclado sube en 4–6 fotogramas y la barra de formato viaja encima. | **O** «‹», selector de color, guardar arriba a la derecha; barra con negrita, cursiva, subrayado, lista, lista de tareas y título, en ese orden. | `/notas/nueva`: mismo orden (negrita, cursiva, subrayado, viñetas, numerada, título) sobre el teclado; 5 colores de nota; «Guardar». **A** Fondo claro; el formato se sanea en el cliente y en el servidor. |
| 97,4 s | Recomendaciones | Deslizamiento horizontal. | **O** Tarjetas que se suceden. | Carrusel «Recomendaciones» en Hoy con propuestas propias. |
| 99,6–102,4 s | Reto de dibujo | Trazo con el dedo. | **O** Enunciado grande; un panel con deshacer, rehacer, grosor y cuentagotas arriba, lienzo blanco cuadrado y 9 colores (blanco, negro, azul, verde, amarillo, naranja, rojo, morado y arcoíris); fuera del panel, «Añade una nota…» y botón de enviar redondo (Ø≈56 px); trazo ≈10 px con extremos redondeados. | Misma estructura y colores. **A** Enunciado en tarjeta con su tema y aviso de privacidad; «Saltar»; la página no se desplaza mientras se dibuja. |
| 103,1–106,4 s | Salir del dibujo | «‹» con trazos → diálogo (fundido + escala en 4 fotogramas) «¿Seguro que quieres salir? Tu progreso no se guardará» con «Salir» y «Cancelar»; «Cancelar» lo cierra en 5 fotogramas; salir → Inicio. La segunda salida (#3191) fue un gesto de volver sin diálogo. | **O** Confirmación antes de perder el dibujo. | «¿Salir sin enviar el dibujo?», «Se perderá lo que has dibujado.», «Salir» / «Seguir dibujando». **A** También protege el botón y el gesto de atrás del navegador mientras haya trazos sin enviar. |
| 106,4–110,5 s | Inicio | Fin de la grabación. | — | — |

## Medidas (a 576 px de ancho; × 0,677 para pasar a 390 px CSS)

| Elemento | Vídeo | lovi a 390 px |
| --- | --- | --- |
| Píldora principal de bienvenida | 91,3 % del ancho, 78 px de alto (≈53 px) | `btn-block` a todo el ancho de la columna, 52 px |
| «Continuar» del alta | 83,5 % del ancho | Botón de bloque con 16 px de margen lateral |
| Avatar del alta | 51,2 % del ancho (≈200 px) | ≈200 px |
| Márgenes laterales de las tarjetas | 4,2 % (≈16 px) | 16 px (`--gutter`) |
| Radio de las tarjetas | ≈30 px (≈20 px) | 20–24 px |
| Avatares de la cabecera de Inicio | Ø≈122 (≈83 px) | 76 px (60 px en pantallas de menos de 700 px de alto) |
| Barra inferior flotante | 90,8 % del ancho, ≈61 px de alto, a 22–32 px del borde | 358 px a 390 (91,8 %), 62 px de alto, sobre el área segura |
| Píldora de la pestaña activa | ≈74 × 52 px | ≈69 × 50 px, se desliza al cambiar |
| Botones circulares (atrás, «…») | Ø≈64 (≈43 px) | 44 px |
| Lienzo de dibujo | Cuadrado de 516 px dentro de un panel de 528 px | Cuadrado a todo el ancho del panel |
| Botón de enviar del dibujo | Ø≈56 px | 56 px |
| Trazo | ≈2 % del lienzo | 2,6 % por defecto (26 de 1000 unidades), ajustable de 6 a 80 |

Las medidas del vídeo se tomaron sobre fotogramas a resolución completa (#0, #60, #110, #400, #1070
y #3080).

## Tiempos de transición (fotogramas de 33,3 ms)

| Movimiento | Vídeo | lovi |
| --- | --- | --- |
| Avanzar (*push*) | 8–10 fotogramas (270–330 ms) con desaceleración; la pantalla que sale se desplaza ~1/3 | 320 ms, la que sale se desplaza un 30 % (View Transitions) |
| Volver (*pop*) | 6–8 fotogramas (200–270 ms) | 260 ms |
| Cambio de pestaña | Corte; el indicador se desliza en ≈4 fotogramas | Corte; el indicador se desliza en 260 ms con rebote |
| Teclado | 4–6 fotogramas; el contenido y la barra de formato suben con él | Variable `--kb` con `visualViewport` |
| Hoja inferior | 5–8 fotogramas con ligero rebote; se cierra arrastrando | 280 ms con rebote; arrastrar hacia abajo la cierra |
| Modales | 6–8 fotogramas (4 en el de salir del dibujo) | 200 ms fundido + escala |
| Abanico del diario | 6–12 fotogramas con rebote; se recoge al abrir la hoja | 520 ms con rebote; se recoge con la hoja |
| Entrada escalonada (#680–703) | Título → 2.ª línea (+0,27 s) → imagen con fundido y escala (+0,5 s) → pie | Mismo escalonado: 0, 270, 500 y 760 ms |
| Campana de avisos | Balanceo al entrar | Balanceo de 1,1 s al entrar; el icono de la barra se balancea 0,9 s cuando llega un aviso |

Con «reducir movimiento» activado en el sistema, lovi elimina estas animaciones.

## Lo que lovi añade (no aparece en el vídeo)

- El medidor «¿Cuánto cariño sientes ahora mismo?» con 5 caras, necesidades opcionales y gestos de
  respuesta («Te mando un abrazo», «Te escucho», «Busquemos un rato», «Lo entiendo»).
- La alerta «Estoy de enfado» con «Te he leído ❤️» y «Ya se me pasó».
- El «Historial lovi», la invitación por enlace de un solo uso, desvincular, el modo demo aislado,
  los borradores y «Reintentar» sin conexión.
