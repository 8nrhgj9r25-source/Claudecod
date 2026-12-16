# Prueba con dos móviles

Guía para que dos personas (A y B) prueben lovi de verdad, cada una con su móvil. Se tarda unos
20 minutos. Necesitas lovi desplegada con Supabase (ver el [README](../README.md)).

> El modo demo no sirve para dos móviles: guarda los datos en un solo navegador. Para ensayar el
> recorrido en un ordenador, abre dos pestañas y entra como Mar y como Leo.

## Antes de empezar

- [ ] lovi está publicada con **HTTPS** (un despliegue de prueba en Netlify, Vercel o Cloudflare
      Pages vale). Con `http://` en la red local, copiar y compartir del sistema no funcionan.
- [ ] En Supabase, *Site URL* y *Redirect URLs* apuntan a esa dirección (`…/auth/callback`).
- [ ] Las plantillas de correo incluyen `{{ .ConfirmationURL }}` y `{{ .Token }}`.
- [ ] Cada persona tiene un correo propio que puede abrir en su móvil.
- [ ] Opcional: en el móvil, «Añadir a pantalla de inicio» para usarla como app.

Anotad en cada paso ✅ o ❌ y, si falla, qué se veía.

## 1. Alta y vinculación

| # | Quién | Qué hacer | Qué debe pasar |
| --- | --- | --- | --- |
| 1 | A | Abre la app → «¡Empecemos!» → escribe su correo → «Entrar». | Llega un correo con enlace y código. |
| 2 | A | Abre el enlace del correo (o escribe el código en la app). | Entra en «¿Cómo te llamas?». |
| 3 | A | Nombre → avatar → «Crear nuestro espacio». | Aparecen un código de 8 cifras (caduca en 1 h) y un enlace (24 h). |
| 4 | A | «Compartir invitación» y envía el enlace a B por mensajería. | Se abre el menú de compartir del sistema. |
| 5 | B | Abre el enlace en su móvil y entra con su correo. | Tras el nombre y el avatar ve «A te invita a su espacio». |
| 6 | B | «Unirme a A». | Los dos ven «¡Pareja conectada!» solo cuando el servidor lo confirma. |
| 7 | B | Vuelve a abrir el mismo enlace. | «Esta invitación ya se ha usado.» |

## 2. ¿Cuánto cariño sientes ahora mismo?

| # | Quién | Qué hacer | Qué debe pasar |
| --- | --- | --- | --- |
| 8 | A | En Hoy, toca la cara «muy lovi». | Se marca, pero B **no** ve nada todavía. |
| 9 | A | Elige «Un rato contigo» y toca «Compartir». | A ve «Compartido». En unos segundos, B ve «A se siente muy lovi · Le vendría bien un rato contigo», sin recargar. |
| 10 | A | Elige otra cara y pulsa «Cancelar» o vuelve atrás. | B no recibe nada. |
| 11 | B | Toca «Busquemos un rato». | A recibe el gesto en Hoy y en Avisos; el botón de B queda hecho y no se puede repetir. |
| 12 | A | Activa el modo avión, comparte otra cara y desactívalo. | Sale «No se ha podido enviar. Tu estado sigue aquí.»; con «Reintentar» llega a B. |

## 3. Alerta «Estoy de enfado»

| # | Quién | Qué hacer | Qué debe pasar |
| --- | --- | --- | --- |
| 13 | A | «Estoy de enfado» → «Necesito un rato» → «Avisar a mi pareja». | B la ve en Hoy y en Avisos. El medidor de A no cambia. |
| 14 | B | «Te he leído ❤️». | A lo ve; B no puede enviarlo otra vez. |
| 15 | B | Busca cómo cerrar la alerta. | B no puede: solo A tiene «Ya se me pasó». |
| 16 | A | «Ya se me pasó». | La alerta desaparece para los dos. |

## 4. Jugar

| # | Quién | Qué hacer | Qué debe pasar |
| --- | --- | --- | --- |
| 17 | A y B | Abrid Jugar. | «Para hoy» muestra las mismas dos propuestas a los dos. |
| 18 | A | Responde una pregunta. | B ve que A ya ha respondido, pero no la respuesta. |
| 19 | B | Responde la misma. | Los dos ven las dos respuestas. |
| 20 | A | Abre un reto de dibujo, dibuja y pulsa volver. | Pregunta «¿Salir sin enviar el dibujo?». Al dibujar, la página no se mueve. |
| 21 | A | «Seguir dibujando» → enviar. | «Tu respuesta está guardada»; B no ve el dibujo hasta dibujar el suyo. |
| 22 | A | Perfil › Temas de preguntas → activa «Dinero». | Sigue sin aparecer hasta que B también lo activa. |

## 5. Notas y Momentos

| # | Quién | Qué hacer | Qué debe pasar |
| --- | --- | --- | --- |
| 23 | A | Hoy › Notas compartidas › «Crear»: título, una lista y una palabra en negrita → «Guardar». | B la ve con el mismo formato, pero no puede editarla. |
| 24 | A | Momentos › «+» › «Recuerdo»: título, foto y lugar (busca una ciudad) → «Guardar». | B lo ve en su diario y en el mapa, con el país marcado. |
| 25 | B | Abre el recuerdo, mantén pulsada la foto, guárdala y mira su información en la galería. | No lleva ubicación ni datos de la cámara. |
| 26 | A y B | Momentos › «Historial lovi». | Aparecen los estados por días; las alertas de enfado no. |

## 6. Cierre

| # | Quién | Qué hacer | Qué debe pasar |
| --- | --- | --- | --- |
| 27 | A | Perfil › Cerrar sesión y vuelve a entrar. | Todo sigue igual. |
| 28 | A | Perfil › Desvincular (opcional: es definitivo). | Los dos vuelven a ver «Invitar a mi pareja». Cada uno conserva lo suyo y un vínculo nuevo empieza vacío. |

## Si algo falla

- **No llega el correo**: revisa el spam y el límite de envíos del correo de Supabase.
- **El enlace abre otra página**: comprueba *Site URL*, *Redirect URLs* y `VITE_SITE_URL`.
- **B no ve los cambios al momento**: deberían aparecer al volver a la app o al recuperar la
  conexión; si nunca llegan, revisa que la migración de tiempo real se aplicó.
