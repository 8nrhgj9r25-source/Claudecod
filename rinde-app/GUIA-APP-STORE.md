# Rinde en la App Store · guía paso a paso

Esta guía explica qué está preparado y qué tienes que hacer tú para publicar Rinde en la App Store. Los pasos 1 a 5 se hacen una sola vez. Calcula una tarde para ellos, más la espera de Apple para aprobar tu cuenta.

## Qué está preparado

- **App nativa para iPhone** en `rinde-app/` (Capacitor 8 con Swift Package Manager). Lleva dentro la misma app de `rinde/` y funciona sin conexión.
- **Sin tus datos personales.** La versión de la tienda no incluye tus tickets de Dia ni tu menú: empieza vacía y ofrece «Probar con un ticket de ejemplo». La versión web sigue igual.
- **Funciones nativas** (Apple rechaza las apps que son solo una web metida en una caja):
  - vibración al tachar un producto y al completar un reto;
  - la barra de estado sigue el tema claro u oscuro;
  - la hoja de compartir de iOS para guardar la copia de seguridad y compartir recetas;
  - los enlaces externos se abren en Safari.
- **Proyecto de iOS listo para la revisión de Apple:**
  - icono de 1024 px sin transparencias y pantalla de arranque en Tea Green;
  - solo iPhone y en vertical, con la app en español;
  - textos que explican por qué pide la cámara y las fotos;
  - manifiesto de privacidad y declaración de que la app no usa cifrado propio, para que Apple no pregunte por la exportación.
- **Ficha de la tienda** en [`store/ficha-app-store.md`](store/ficha-app-store.md): nombre, subtítulo, descripción, palabras clave, privacidad, edad y notas para Apple.
- **Nueve capturas** de 6,9" (1320 × 2868) en [`store/capturas/`](store/capturas/), hechas con datos de ejemplo. Se rehacen con `node tools/capturas.mjs`.
- **Páginas de privacidad y de ayuda**: `rinde/privacidad.html` y `rinde/soporte.html`. Se publican en GitHub Pages cuando los cambios llegan a `main`. Apple exige que existan antes de enviar la app.
- **Subida automática a TestFlight** con GitHub Actions, en `.github/workflows/ios-testflight.yml`. Un Mac de GitHub compila la app, la firma con un certificado que Apple guarda en su nube y la sube a App Store Connect. No necesitas un Mac ni crear certificados a mano.

## 1. Cuenta de desarrollador de Apple

1. Entra en <https://developer.apple.com/programs/enroll/> con tu Apple ID. Necesitas tener activada la verificación en dos pasos.
2. Inscríbete como **persona física**: cuesta 99 € al año. Como empresa hace falta un número D-U-N-S.
3. Apple suele aprobar la cuenta en uno o dos días y a veces pide verificar tu identidad.
4. Cuando te aprueben, entra en <https://appstoreconnect.apple.com> y acepta los acuerdos pendientes. Para una app gratuita no hace falta el acuerdo de apps de pago.
5. **Ley de Servicios Digitales de la UE.** En App Store Connect → Negocios (Business), Apple te pedirá declarar si eres «comerciante».
   - Si lo eres, tu dirección, teléfono y correo se muestran públicamente en la ficha de la UE.
   - Si publicas Rinde a título personal y sin fines comerciales, puedes declarar que no lo eres.
   - Sin esta declaración, la app no se publica en la UE.
   - Decidir si eres comerciante es responsabilidad tuya. Si tienes dudas, consúltalo con un asesor.

> Ten en cuenta que, con una cuenta de persona física, tu nombre legal aparece como vendedor en la App Store.

## 2. Registrar el identificador de la app

1. Abre <https://developer.apple.com/account>, ve a Certificates, Identifiers & Profiles → Identifiers y pulsa **+**.
2. Elige **App IDs** → **App** y continúa.
3. Rellena los campos:
   - Description: `Rinde`.
   - Bundle ID: **Explicit**, con el valor `es.rinde.app`.
   - No marques ninguna capacidad: Rinde no necesita ninguna.
4. Pulsa Register.

Si `es.rinde.app` ya está cogido (el identificador es único en toda la App Store), usa otro, por ejemplo `es.rinde.app.tunombre`. Luego tendrás que:

- crear en GitHub la variable `IOS_BUNDLE_ID` con ese valor (paso 5);
- si compilas con un Mac, cambiarlo también en Xcode (pestaña Signing & Capabilities).

## 3. Crear la app en App Store Connect

En <https://appstoreconnect.apple.com> → Apps, pulsa **+** → Nueva app y rellena:

| Campo | Valor |
| --- | --- |
| Plataforma | iOS |
| Nombre | `Rinde: compra, menú y ahorro`. El nombre es único en la tienda; si está cogido, prueba `Rinde · lista, menú y ahorro`. |
| Idioma principal | Español (España) |
| ID del paquete | `es.rinde.app` (el del paso 2) |
| SKU | `rinde-ios-1` |
| Acceso de usuarios | Acceso completo |

En la página de la versión, cambia el número de versión de **1.0** a **1.0.0** para que coincida con la versión que se sube.

## 4. Clave de la API de App Store Connect

Esta clave permite que GitHub firme y suba la app en tu nombre.

1. En App Store Connect, entra en Usuarios y acceso → **Integraciones** → App Store Connect API.
   - La primera vez hay que pulsar «Solicitar acceso» y aceptar las condiciones. Te lo conceden al momento.
2. En **Claves de equipo**, pulsa **+** (Generar clave de API):
   - Nombre: `GitHub Rinde`.
   - Acceso: **Administrador**. Hace falta para que Apple pueda crear el certificado de distribución en su nube; con menos permisos, la firma falla.
3. **Descarga el archivo `AuthKey_XXXXXXXXXX.p8`.** Solo se puede descargar una vez. Guárdalo en un lugar seguro y no lo subas al repositorio.
4. Apunta dos valores:
   - el **ID de la clave** (Key ID), que aparece en la tabla de claves;
   - el **ID del emisor** (Issuer ID), que aparece encima de la tabla.
5. Busca tu **Team ID**: en <https://developer.apple.com/account> → Membership details. Son 10 letras y números.

## 5. Guardar los secretos en GitHub

En el repositorio de GitHub, entra en Settings → Secrets and variables → Actions → **New repository secret** y crea estos cuatro:

| Secreto | Qué pegar |
| --- | --- |
| `APPLE_TEAM_ID` | Tu Team ID |
| `ASC_KEY_ID` | El ID de la clave |
| `ASC_ISSUER_ID` | El ID del emisor |
| `ASC_KEY_P8` | Todo el contenido del archivo `.p8`. Ábrelo con un editor de texto y copia también las líneas `-----BEGIN PRIVATE KEY-----` y `-----END PRIVATE KEY-----`. |

- Si en el paso 2 usaste otro identificador, crea también en la pestaña **Variables** la variable `IOS_BUNDLE_ID` con ese valor.
- Los secretos no los ve nadie más, aunque el repositorio sea público, y GitHub no los pasa a las copias (forks) de otras personas.

## 6. Subir la app a TestFlight

1. El flujo tiene que estar en la rama `main`, así que antes hay que fusionar la PR con estos cambios. Al fusionarla se publican también las páginas de privacidad y de ayuda.
2. En GitHub, ve a la pestaña **Actions** → **iPhone · subir a TestFlight** → **Run workflow**.
   - Deja la versión vacía para usar la de `rinde-app/package.json` (ahora 1.0.0).
   - En «Mac de GitHub» deja `macos-15`, que es el que suele estar libre. El flujo elige solo el Xcode más reciente que tenga ese Mac (Apple exige Xcode 26 o posterior).
   - Pulsa Run workflow.
3. Tarda entre 10 y 20 minutos. En repositorios públicos, los Mac de GitHub Actions son gratuitos.
4. Si termina en verde, la app aparece en App Store Connect → Rinde → **TestFlight** cuando Apple acaba de procesarla, normalmente en menos de 30 minutos. Te llegará un correo.
5. Si falla:
   - abre la ejecución, mira el paso en rojo y descarga el artefacto **registros-xcode**;
   - mira la tabla de [problemas frecuentes](#problemas-frecuentes);
   - o pásame el mensaje de error y lo ajusto.

> El número de compilación (build) es el número de ejecución del flujo, así que cada subida tiene uno nuevo automáticamente.

## 7. Probarla en tu iPhone con TestFlight

1. En App Store Connect → TestFlight → **Pruebas internas**, crea un grupo (por ejemplo, `Yo`), añádete y elige la compilación.
2. Instala la app **TestFlight** desde la App Store en tu iPhone, abre la invitación que te llega por correo e instala Rinde.
3. Comprueba sobre todo lo que solo se puede probar en un iPhone de verdad:
   - [ ] Mi mes → «Escanear ticket» → **Hacer una foto**: aparece el permiso con el texto de Rinde y lee bien un ticket real.
   - [ ] Lo mismo con **Galería** (una foto que ya tengas) y con **Factura PDF**.
   - [ ] «Probar con un ticket de ejemplo» → Guardar compra.
   - [ ] Al tachar productos en la lista, el iPhone vibra suavemente.
   - [ ] Con el modo oscuro del iPhone, la hora y la batería se ven claras sobre fondo oscuro.
   - [ ] Ajustes → «Exportar una copia»: se abre la hoja de compartir de iOS y puedes guardarla en Archivos.
   - [ ] Una receta → Compartir.
   - [ ] Ajustes → «Privacidad» y «Ayuda y contacto» abren Safari.
   - [ ] Cierra la app del todo y vuelve a abrirla: tus datos siguen ahí.
   - [ ] En modo avión, todo funciona, incluida la lectura de tickets.

## 8. Completar la ficha y enviarla a revisión

Copia los textos de [`store/ficha-app-store.md`](store/ficha-app-store.md) en estas secciones de App Store Connect:

1. **Información de la app**: subtítulo, categorías, derechos sobre el contenido y clasificación por edad. Responde «No» o «Ninguno» a todo y saldrá **4+**.
2. **Precio y disponibilidad**: gratis, en España (o donde prefieras).
3. **Privacidad de la app**:
   - URL de la política de privacidad;
   - en el cuestionario, «No, no recopilamos datos de esta app»;
   - pulsa **Publicar**.
4. **Página de la versión 1.0.0**:
   - las 9 capturas de `store/capturas/` en orden, en el apartado de iPhone de 6,9" (vale para todos los tamaños);
   - texto promocional, descripción, palabras clave, URL de soporte y de marketing, y copyright;
   - en **Compilación**, elige la que subiste con TestFlight;
   - en **Información de la revisión**, tu nombre, teléfono y correo (solo los ve Apple) y las notas en inglés de la ficha;
   - publicación manual o automática, como prefieras.
5. Pulsa **Añadir para revisión** → **Enviar a revisión de la App Store**. Apple suele responder en uno o dos días.

### Si Apple la rechaza

- **4.2, funcionalidad mínima.** Responde en el Centro de resoluciones explicando que funciona sin conexión, lee los tickets en el propio iPhone y usa vibración, la hoja de compartir y la barra de estado nativas. Si insisten, se pueden añadir más funciones nativas.
- **1.5, URL de soporte.** Si piden una forma de contacto más directa que GitHub, añade un correo a `rinde/soporte.html`.
- **5.1.1, privacidad.** El enlace a la política está en Ajustes → Sobre Rinde y en la ficha. Comprueba que la página se abre.

## Alternativa: subirla desde un Mac

Si prefieres no usar GitHub Actions, o el flujo da problemas con la firma:

1. Instala **Xcode 26** o posterior desde la Mac App Store y **Node 22**.
2. Ejecuta:

   ```bash
   git clone https://github.com/8nrhgj9r25-source/Claudecod.git
   cd Claudecod/rinde-app
   npm ci
   npm run build      # copia la app web al proyecto de iOS
   npx cap open ios   # abre el proyecto en Xcode
   ```

3. En Xcode, selecciona el proyecto **App** → target **App** → **Signing & Capabilities** → elige tu equipo en **Team**.
4. En General → Identity, sube el número de **Build** por encima de la última compilación de TestFlight.
5. Arriba elige el destino **Any iOS Device (arm64)**.
6. Ve a Product → **Archive** → Distribute App → **App Store Connect** → Upload.

## Actualizar la app

La app de la tienda lleva su propia copia de la web: **los cambios de `rinde/` no llegan al iPhone hasta que subes una versión nueva**.

1. Haz y prueba los cambios en `rinde/` como siempre.
2. Sube la versión en `rinde-app/package.json` (por ejemplo, `1.0.1`), o escríbela al lanzar el flujo.
3. Lanza **iPhone · subir a TestFlight** y prueba la compilación en TestFlight.
4. En App Store Connect, pulsa **+** junto a «App para iOS», crea la versión con el mismo número, elige la compilación, escribe las novedades y envíala a revisión.

## Problemas frecuentes

| Mensaje | Qué hacer |
| --- | --- |
| Se queda «En cola» y se cancela con `The job was not acquired by Runner…` | GitHub no tenía Macs libres de ese tipo. Vuelve a lanzarlo eligiendo otro en «Mac de GitHub» (`macos-15-intel`, `macos-26`…). |
| `Este Mac no tiene Xcode 26 o posterior` | Vuelve a lanzarlo eligiendo `macos-26` en «Mac de GitHub». |
| `Faltan secretos del repositorio` | Revisa el paso 5: los nombres tienen que ser exactos. |
| No aparece «iPhone · subir a TestFlight» en Actions | El flujo tiene que estar en `main`: fusiona la PR. |
| `Cloud signing permission error` | La clave de la API tiene que tener acceso de **Administrador** (paso 4). |
| `No profiles for 'es.rinde.app' were found` o `No Accounts` | Comprueba el Team ID y que el identificador del paso 2 existe y coincide. Si usas otro, revisa la variable `IOS_BUNDLE_ID`. |
| `Authentication failed` o `Your session has expired` | El ID de la clave, el ID del emisor o el contenido del `.p8` no son correctos. Vuelve a pegarlos. |
| `A required agreement is missing or has expired` | Acepta los acuerdos pendientes en App Store Connect y en developer.apple.com. |
| `The bundle version must be higher…` | Ya hay una compilación con ese número. Vuelve a lanzar el flujo: el número sube solo. |
| `…must contain a higher version than that of the previously approved version` | Sube la versión (1.0.1, 1.1…) y vuelve a lanzar el flujo. |
| `Your team has no devices from which to generate a provisioning profile` | Solo sale si falla el primer intento de firma. Sube la app desde un Mac (arriba) o pásame el registro. |

## Qué contiene la app (para responder a Apple)

- **Datos**: se guardan solo en el iPhone, en el almacenamiento de la app. No hace falta cuenta; sin servidores, publicidad, analítica ni seguimiento. Entran en las copias de seguridad de iCloud del propio iPhone.
- **Fotos y PDF de tickets**: se leen en el iPhone con Tesseract y pdf.js, y no se guardan ni se envían.
- **Permisos**: cámara y fotos, solo cuando eliges escanear un ticket.
- **Contenido de terceros**: fotos de recetas de Wikimedia Commons con licencias libres (lista en Ajustes → Créditos), ilustraciones Fluent Emoji (MIT) y tipografías Gabarito y Figtree (OFL).
