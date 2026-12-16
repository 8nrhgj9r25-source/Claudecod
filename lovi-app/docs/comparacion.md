# Comparación lado a lado con la referencia

Las capturas de lovi están en [`docs/capturas/`](capturas/) a 320, 390 y 430 px de ancho
(`npm run capturas`, modo demo con los perfiles ficticios Mar y Leo). Para comparar, cada captura de
390 px se puso junto al fotograma equivalente del vídeo a resolución completa. **Esas composiciones
se hicieron y se revisaron fuera del repositorio** y no se incluyen: llevan imágenes de una persona
real. Aquí solo queda el resultado.

Los fotogramas usados fueron: invitación #290, Inicio #1070, Jugar #2110, diario vacío #1190, hoja
de crear #2445, nota #2800 y lienzo #3080.

## Qué se cambió en lovi tras comparar

| Pantalla | Diferencia encontrada | Cambio |
| --- | --- | --- |
| Lienzo | Las herramientas iban debajo del lienzo y la nota dentro del mismo panel. | Un solo panel: herramientas arriba, lienzo cuadrado, 9 colores debajo; nota y enviar fuera, como en la referencia. |
| Lienzo (320 px) | La paleta no cabía y el último color quedaba cortado. | Las columnas encogen (24 px a 320) y la zona táctil de cada color se amplía sobre el hueco. |
| Hoja de crear | Dos tarjetas apiladas con icono pequeño. | Dos opciones grandes en fila con ilustración, como en la referencia. |
| Diario | Sin acceso al mapa con el diario vacío. | Botón de mapa junto al «+». |
| Jugar | Faltaba el título «Categorías» sobre el carrusel. | Añadido. |
| Nota | Barra de formato en otro orden. | Negrita, cursiva, subrayado, listas y título, en el orden de la referencia. |
| Bienvenida | Faltaba «Ya tengo una cuenta»; a 320 × 640 la tarjeta del modo demo tapaba el título. | Enlace añadido; los botones de la bienvenida ya no se fijan abajo. |
| Hoja inferior | Subía en 340 ms; la referencia tarda 5–8 fotogramas. | 280 ms con el mismo rebote. |

## Diferencias que se mantienen (y por qué)

| Pantalla | Igual que la referencia | Diferente en lovi | Motivo |
| --- | --- | --- | --- |
| Invitación | Título a la izquierda, tarjeta del código con caducidad en minutos, botón para compartir, salida «Ahora no». | Invitar y unirse son pasos separados; además del código hay enlace de un solo uso, «Anular invitación» y espera hasta que el servidor confirma. | Especificación (§08): «Crear nuestro espacio» / «Unirme a mi pareja», enlace de 24 h y código de 1 h, revocables. |
| Hoy | Dos avatares con arco discontinuo, insignia «+», tarjetas de actividad con categoría, miniavatares y botón de responder, barra flotante de 5 destinos. | Arriba van el estado de la pareja, las 5 caras y «Estoy de enfado»; el centro del arco es un corazón; tema claro; logotipo arriba. | La pregunta que define lovi va primero (§04). Sin cuentas atrás ni rachas (§06). Identidad propia (§03). |
| Jugar | Chips «Tu turno», «Respondidos», «Completados»; «Categorías» con tarjetas giradas; actividades del día. | Título grande a la izquierda; buscador de ancho completo; cada categoría dice cuántas propuestas tiene. | Guía de identidad (§03) y búsqueda pedida en §06. Sin cuenta atrás ni racha. |
| Diario vacío | Mapa y «+» arriba; tres fotos en abanico; mensaje de vacío; acción de crear. | Selector «Nuestro diario / Historial lovi»; ilustraciones en vez de fotos; botón «Añadir el primero». | §07 pide los dos apartados. Nada de fotos ajenas. |
| Hoja de crear | Tirador, dos opciones grandes en fila, el abanico se recoge detrás. | Título «Añadir a vuestro diario» y una línea de ayuda en cada opción; tema claro. | Claridad y accesibilidad. |
| Nota | Pantalla completa sin barra de pestañas, volver a la izquierda, guardar a la derecha, barra de formato sobre el teclado. | Fondo claro con 5 colores de nota; «Guardar» con texto; lista numerada en lugar de lista de tareas. | Identidad propia; un botón con texto se entiende mejor; el formato admitido se limita a lo que se sanea en el servidor. |
| Lienzo | Panel único, lienzo cuadrado blanco, 9 colores, nota y enviar redondo debajo, confirmación al salir. | Enunciado en una tarjeta con su tema y el aviso «… no verá tu respuesta hasta que responda la suya»; «Saltar» en lugar de «…». | Privacidad de las respuestas (§06) y poder saltar sin revelar nada. |

## Ancho de pantalla

- **320 × 640**: la cabecera de Hoy se compacta (avatares de 60 px); el estado de la pareja y las
  cinco caras caben sin desplazar, pero «Estoy de enfado» queda bajo la barra inferior y hay que
  desplazar un poco para tocarlo. En el lienzo, la nota y el botón de enviar quedan bajo el pliegue.
- **390 × 844**: el estado de la pareja, las cinco caras y «Estoy de enfado» se ven sin desplazar,
  por encima de la barra inferior (requisito de §04).
- **430 × 932**: misma composición con más aire; la columna nunca pasa de 480 px.
