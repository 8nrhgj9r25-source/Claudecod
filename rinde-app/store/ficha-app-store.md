# Ficha de Rinde en la App Store

Textos listos para copiar en App Store Connect (idioma principal: **Español (España)**).
Los límites de caracteres de Apple están indicados entre paréntesis; todos los textos los cumplen.

## Información de la app

| Campo | Valor |
|---|---|
| Nombre (30) | `Rinde: compra, menú y ahorro` |
| Subtítulo (30) | `Tickets, despensa y recetas` |
| Categoría principal | Comida y bebida |
| Categoría secundaria | Estilo de vida |
| Identificador del paquete (bundle ID) | `es.rinde.app` |
| SKU | `rinde-ios-1` |
| Precio | Gratis |
| Disponibilidad | España (la app muestra los importes en euros) |
| Copyright | `2026 ` + tu nombre o el de tu empresa |

> Si el nombre ya está cogido en la App Store, prueba `Rinde · compra del mes` o `Rinde: tu compra del mes`.
> En la pantalla del iPhone la app se seguirá llamando «Rinde».

## Texto promocional (170)

Haz una foto al ticket y Rinde ordena tu mes: lo que gastas, lo que queda en la despensa y qué cocinar esta semana. Sin cuentas y sin que tus datos salgan de tu iPhone.

## Descripción (4000)

```
Rinde te ayuda con la compra de todo el mes: cuánto llevas gastado, qué tienes en casa, qué vas a cocinar y qué falta en la lista. Sin cuentas, sin publicidad y sin enviar tus datos a ningún sitio.

FOTO AL TICKET Y LISTO
• Haz una foto al ticket (o abre la factura en PDF de tu compra online) y Rinde lee los productos y los precios en tu propio iPhone.
• Tú revisas lo leído antes de guardar: lo dudoso se marca en amarillo.

TU MES, DE UN VISTAZO
• Presupuesto mensual: lo gastado, lo que te queda y cuánto puedes gastar al día.
• Compara con el mes anterior y mira en qué se va el dinero.

LA DESPENSA, AL DÍA
• Lo que compras pasa a tu despensa: nevera, congelador y armario.
• Te recuerda lo que conviene usar pronto y lo que puede estar acabándose.

MENÚ DE LA SEMANA Y RECETAS
• Planifica desayuno, comida y cena en un minuto, o deja que Rinde te proponga un menú con lo que ya tienes.
• Recetas caseras y sencillas, con su coste aproximado por ración.
• Añade a la lista solo lo que falta.

LISTA DE LA COMPRA POR PASILLOS
• Ordenada por secciones del súper, con lo que pide tu menú y lo que se acaba en casa.
• Modo compra con botones grandes para usarla con una mano.

PRECIOS QUE CAMBIAN
• Mira qué productos han subido o bajado desde la última vez, según tus propios tickets.

RETOS Y COMPAÑEROS
• Oli, Monchi y Brote te acompañan con pequeños retos para cocinar, ahorrar y aprovechar.

PRIVADA DE VERDAD
• Todo se guarda en tu iPhone. Sin registro, sin servidores, sin analítica.
• Exporta una copia cuando quieras y llévala a otro iPhone.

Rinde no está asociada a ningún supermercado: los precios son los de tus tickets.
```

## Palabras clave (100)

```
lista,ticket,supermercado,despensa,menú semanal,recetas,ahorro,presupuesto,gastos,precios,cocina
```

(No repiten palabras del nombre, que Apple ya tiene en cuenta.)

## Direcciones web

| Campo | Dirección |
|---|---|
| URL de soporte | https://8nrhgj9r25-source.github.io/Claudecod/rinde/soporte.html |
| URL de la política de privacidad | https://8nrhgj9r25-source.github.io/Claudecod/rinde/privacidad.html |
| URL de marketing (opcional) | https://8nrhgj9r25-source.github.io/Claudecod/rinde/ |

## Capturas de pantalla

Están en `store/capturas/` (iPhone de 6,9", 1320 × 2868 px, JPG sin transparencia), en este orden:

1. `01-mi-mes.jpg` — Tu mes de compra, claro
2. `02-ticket.jpg` — Foto al ticket y listo
3. `03-lista.jpg` — La lista, por pasillos
4. `04-menu.jpg` — El menú de la semana
5. `05-recetas.jpg` — Recetas caseras y sencillas
6. `06-precios.jpg` — Sabrás cuándo sube un precio
7. `07-retos.jpg` — Ahorrar también es un juego

Se suben en «iPhone 6,9"»; App Store Connect las adapta al resto de tamaños de iPhone.
La app es solo para iPhone, así que no hacen falta capturas de iPad.
Los datos que aparecen son inventados (para regenerarlas: `node tools/capturas.mjs`).

## Privacidad de la app (cuestionario de App Store Connect)

- ¿Recopilas datos de esta app? → **No, no recopilamos datos de esta app.**
- Resultado: «Datos no recopilados».

## Clasificación por edad

Responde **No / Ninguno** a todas las preguntas (no hay violencia, contenido para adultos, apuestas,
chat, contenido generado por usuarios ni navegación web libre). Resultado esperado: **4+**.

## Derechos sobre el contenido

«¿Tu app contiene, muestra o accede a contenido de terceros?» → **Sí, y tengo los derechos necesarios.**
Las fotos de recetas vienen de Wikimedia Commons con licencias libres, los dibujos de productos son
Fluent Emoji (MIT) y las tipografías Gabarito y Figtree (SIL OFL). Todo está acreditado dentro de la
app, en Ajustes → «Créditos y licencias».

## Cifrado (exportación)

Ya está resuelto: la app declara que no usa cifrado propio (`ITSAppUsesNonExemptEncryption = NO`),
así que App Store Connect no pedirá documentación.

## Notas para la revisión de Apple (en inglés)

```
Rinde works fully offline. There are no accounts and no login. All data stays on the device; nothing is collected or sent anywhere.

How to try the main feature without a real receipt:
1. Complete the short welcome (type any name and tap the buttons).
2. On the first screen ("Mi mes"), tap "Escanear ticket".
3. Tap "Probar con un ticket de ejemplo". The sample receipt is read on the device (text recognition) and the review screen opens. Tap "Guardar compra".

Native features: camera (photo of a receipt), the iOS share sheet (Ajustes > "Exportar una copia", and "Compartir" on any recipe), haptic feedback when ticking items on the shopping list and when completing challenges, and a status bar that follows the light/dark theme.

The app is in Spanish.
```

## Información de contacto para la revisión

Tu nombre, teléfono y correo. Solo los ve el equipo de revisión de Apple (no se publican).
No hace falta cuenta de demostración: la app no tiene inicio de sesión.
