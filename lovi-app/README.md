# lovi

App web privada para parejas, pensada para usarse con una mano desde el móvil.
Abres lovi y ves cómo está tu pareja, qué le vendría bien y compartes cómo estás tú en dos toques:
**¿Cuánto cariño sientes ahora mismo?** Después vienen las preguntas y los juegos, las notas y el
diario.

- **Hoy**: estado de tu pareja, medidor de 5 caras, necesidades y gestos, alerta «Estoy de enfado»,
  propuestas del día, notas, recomendaciones, widgets y vuestros números.
- **Jugar**: 47 propuestas propias en 10 temas y 6 formatos. Las respuestas no se ven hasta que
  respondáis los dos, y los temas sensibles necesitan el sí de ambos.
- **Momentos**: «Nuestro diario» (recuerdos y días especiales con lugar elegido a mano y mapa) e
  «Historial lovi».
- **Avisos** dentro de la app y **Perfil** con invitación, temas, widgets, privacidad y desvincular.

React 19 + TypeScript + Vite, con Supabase (Auth, Postgres con RLS, Realtime y Storage privado).
Sin credenciales funciona un **modo demo** aislado con dos perfiles ficticios.

**Demo publicada:** <https://8nrhgj9r25-source.github.io/Claudecod/lovi/> (modo demo: cada móvil tiene sus
propios datos ficticios y no se ven entre sí).

## Requisitos

- Node.js 20.19 o posterior y npm.
- Para producción, un proyecto de [Supabase](https://supabase.com).
- Para las pruebas de navegador y las capturas, Microsoft Edge o Google Chrome instalados.

## Probarlo en un minuto (modo demo)

```bash
npm install
npm run dev
```

Abre <http://localhost:5173>. Sin `.env.local`, lovi arranca en modo demo (lo indica una pestaña
«DEMO» arriba). En la bienvenida elige «Entrar como Mar»; abre otra pestaña del mismo navegador y
elige «Entrar como Leo». Lo que hace una persona le llega a la otra al momento. Los datos son
ficticios y se guardan solo en ese navegador; nada sale a la red.

## Configurar Supabase

1. **Crea un proyecto** en Supabase y apunta la *Project URL* y la clave pública (*anon* o
   *publishable*) en *Project Settings › API*. No uses nunca la clave `service_role` en lovi.
2. **Aplica las migraciones** de `supabase/migrations/`, en orden:
   - Con la CLI:
     ```bash
     npx supabase init          # solo la primera vez; no toca las migraciones
     npx supabase login
     npx supabase link --project-ref TU_REF
     npx supabase db push
     ```
   - O desde el panel: *SQL Editor*, pega y ejecuta cada archivo por orden de nombre.

   Las migraciones crean las tablas, las restricciones, las políticas RLS, las funciones del
   servidor, los dos buckets **privados** (`lovi-privado` y `avatares`), el catálogo de preguntas y
   la publicación de tiempo real.
3. **Enlaces de acceso** (*Authentication › URL Configuration*):
   - *Site URL*: la dirección pública de la app, por ejemplo `https://lovi.tudominio.es`.
   - *Redirect URLs*: añade `https://lovi.tudominio.es/auth/callback` y, para desarrollo,
     `http://localhost:5173/auth/callback`.
4. **Correo** (*Authentication › Providers › Email*): deja activado el acceso por correo. En
   *Authentication › Email Templates*, edita las plantillas *Magic Link* y *Confirm signup* para que
   incluyan el enlace y también el código, así se puede entrar escribiéndolo si el enlace se abre en
   otro navegador:
   ```html
   <h2>Entra en lovi</h2>
   <p><a href="{{ .ConfirmationURL }}">Abrir lovi</a></p>
   <p>O escribe este código en la app: <strong>{{ .Token }}</strong></p>
   ```
   El correo integrado de Supabase tiene límites de envío bajos: para uso real, configura un SMTP
   propio en *Project Settings › Authentication*.
5. **Variables de entorno**: copia `.env.example` como `.env.local` y rellénalo:

   | Variable | Valor |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Project URL |
   | `VITE_SUPABASE_ANON_KEY` | Clave pública (*anon* / *publishable*) |
   | `VITE_SITE_URL` | Origen público, sin barra final (`http://localhost:5173` en local) |
   | `VITE_LOVI_MODE` | Vacío; `demo` fuerza el modo demo aunque haya credenciales |

   Todo lo que empieza por `VITE_` acaba en el navegador: aquí solo van datos públicos.

## Ejecutar

```bash
npm run dev       # desarrollo en http://localhost:5173
npm run build     # comprobación de tipos + compilación en dist/
npm run preview   # sirve dist/ en http://localhost:4173
```

## Pruebas

```bash
npm test            # todo: unidad, interfaz y servidor (menos de un minuto)
npm run test:sql    # solo servidor: migraciones, RLS y funciones sobre Postgres en memoria (PGlite)
npm run test:ui     # solo unidad e interfaz
npm run e2e         # dos personas en el navegador (Edge o Chrome), sobre el modo demo
npm run capturas    # capturas a 320, 390 y 430 px en docs/capturas/
```

`npm run e2e` y `npm run capturas` compilan la app en modo demo y la abren con Edge o Chrome. Si
ninguno está en su sitio habitual, indica el ejecutable con la variable `LOVI_E2E_BROWSER`.

Para probar con dos móviles de verdad, sigue [docs/pruebas-dos-moviles.md](docs/pruebas-dos-moviles.md).

## Desplegar

lovi es una aplicación estática: cualquier alojamiento con HTTPS sirve (Netlify, Vercel,
Cloudflare Pages, un bucket con CDN…).

1. Define las variables `VITE_*` en el entorno de compilación del alojamiento.
2. Compila con `npm run build` y publica la carpeta `dist/`.
3. Configura la **vuelta a `index.html`** para cualquier ruta (aplicación de una sola página). En
   Netlify, un archivo `public/_redirects` con `/* /index.html 200`; en Vercel, una regla
   `rewrites` hacia `/index.html`.
4. Añade la dirección final a *Site URL* y *Redirect URLs* de Supabase (paso 3 de arriba).

### Demo en GitHub Pages

La demo de este repositorio vive en la carpeta `lovi/` de la raíz y se publica desde la rama `main`.
Para actualizarla, desde `lovi-app/`:

```bash
npm run pages
```

Compila en modo demo (`.env.pages`) con la ruta base `/Claudecod/lovi/` y deja el resultado en `../lovi/`.
Las rutas profundas (por ejemplo `/Claudecod/lovi/hoy`) funcionan gracias al `404.html` de la raíz del
repositorio, que las reenvía a la app; un script de `index.html` recupera la ruta original.

Recomendado: servir con HTTPS siempre (el portapapeles y compartir del sistema lo necesitan) y añadir
cabeceras `Content-Security-Policy` y `Referrer-Policy: no-referrer`.

## Privacidad

- Al navegador solo llegan la URL y la clave pública de Supabase. Ningún secreto del servidor.
- Las políticas RLS y las funciones del servidor deciden qué ve cada persona: el correo de la pareja
  nunca se envía al cliente, y las respuestas (también fotos y dibujos) siguen privadas hasta que
  respondan los dos, incluso por tiempo real.
- Los archivos están en buckets privados y se abren con URL firmadas que caducan en una hora; no hay
  URL públicas de archivos.
- Las fotos se vuelven a codificar en el móvil antes de subirlas: se eliminan sus metadatos, incluida
  la ubicación. lovi nunca pide ni sigue la ubicación; los lugares se eligen a mano.
- Las invitaciones se guardan con hash, caducan (enlace 24 h, código 1 h), son de un solo uso, se
  pueden anular y limitan los intentos.

## Estructura

```
src/
  app/          rutas, armazón y barra inferior
  screens/      pantallas (hoy, jugar, momentos, avisos, perfil, alta, actividad, notas…)
  components/   piezas comunes, iconos, ilustraciones y caras
  data/         contrato LoviApi con dos implementaciones: supabase/ y demo/
  catalog/      catálogo de preguntas (catalogo.json)
  geo/          mapa del mundo y ciudades (Natural Earth, dominio público)
  lib/          fechas por zona horaria, notas, textos y utilidades
supabase/migrations/   esquema, RLS, funciones, almacenamiento y catálogo
tests/                 unidad, interfaz y servidor (PGlite)
scripts/               e2e, capturas, iconos, catálogo y datos geográficos
docs/                  referencia, comparación, guía de dos móviles y capturas
branding/              logotipo original (no se publica)
```

Otros comandos: `npm run catalogo` regenera la migración del catálogo desde
`src/catalog/catalogo.json`; `npm run geo` regenera `src/geo/` desde Natural Earth; `npm run iconos`
regenera los iconos PNG desde `public/icon.svg`.

## Documentación

- [docs/referencia.md](docs/referencia.md): estudio de la grabación de referencia y su adaptación.
- [docs/comparacion.md](docs/comparacion.md): comparación lado a lado y diferencias.
- [docs/pruebas-dos-moviles.md](docs/pruebas-dos-moviles.md): guía de prueba con dos móviles.
- [docs/capturas/](docs/capturas/): capturas a 320, 390 y 430 px.
