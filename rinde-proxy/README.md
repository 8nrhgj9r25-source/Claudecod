# rinde-proxy

Servidor intermediario entre las apps (Rinde y, cuando se integre, Táper) y la API B2B de Tracce. **No está desplegado.** Existe para que la clave de Tracce nunca llegue a la PWA, a GitHub Pages ni a las apps de móvil: cada app llama a este servidor con un código de acceso propio y el servidor añade la clave, que solo vive en su configuración.

**Para integrar una app nueva (Táper)**: [`docs/CONTRATO.md`](docs/CONTRATO.md) (guía y qué lógica falta en la app), [`docs/openapi.yaml`](docs/openapi.yaml) (contrato OpenAPI 3.1) y [`docs/ejemplos/`](docs/ejemplos) (respuestas reales anonimizadas).

Node 18 o posterior, sin dependencias.

## Qué permite y qué no

Solo `GET`, con cada parámetro validado:

| Ruta | Parámetros | Caché en memoria |
|---|---|---|
| `/v1/status` | — | 5 min |
| `/v1/supermarkets` | — | 24 h |
| `/v1/postal-codes/{cp}/supermarkets` | — | 24 h |
| `/v1/products` | `q` (obligatorio, 2–60), `supermarket`, `category`, `brand`, `cursor`, `limit` (1–50) | 6 h |
| `/v1/products/{id}` | — | 24 h |
| `/v1/products/by-ean/{ean}` | — | 24 h |
| `/v1/products/{id}/prices` | `postalCode` | 6 h |
| `/v1/products/by-ean/{ean}/prices` | `postalCode` | 6 h |
| `/health` | — (sin código de acceso; no gasta cuota ni muestra secretos) | — |

Todo lo demás responde 404. No hay rutas de pago (lotes, estadísticas, cambios de precio, exportaciones) ni histórico.

- **Acceso**: `Authorization: Bearer <código>` con uno de los códigos de `RINDE_TOKENS` (Rinde) o de `CLIENT_TOKENS` (`app:código`, por ejemplo `taper:…`), comparados en tiempo constante, y CORS solo para `ALLOWED_ORIGINS`. No se reenvía ninguna cabecera del cliente.
- **Límites**: una consulta a Tracce cada vez y al menos `MIN_INTERVAL_MS` entre ellas; tope diario para todas las apps (`DAILY_LIMIT`) y, si se fija, uno por app (`APP_DAILY_LIMITS`); tope por código y minuto (`PER_TOKEN_PER_MIN`); cola corta (`QUEUE_MAX`); se detiene cuando `X-Quota-Remaining` llega a `QUOTA_FLOOR`. Un EAN con el dígito de control mal se rechaza sin gastar consulta.
- **Errores** (problem+json con un `code` estable): un 429 de Tracce pausa todo hasta `Retry-After`, sin reintentos; 401/403 de Tracce se devuelven como 502 con su código (`PermissionRequired`, `PlanUpgradeRequired`); caída, tiempo agotado o JSON no válido, como 502.
- **Cabeceras de respuesta**: `X-Rinde-Source`, `X-Rinde-Fetched-At` (cuándo se consultó), `X-Rinde-Cache` (`hit`/`miss`) y `X-Rinde-Quota-Remaining`.
- **Caché**: solo en memoria y con vidas cortas; nada se escribe en disco. La documentación de Tracce no dice si se pueden guardar sus datos: hasta confirmarlo, no hay caché persistente.

## Configuración (variables de entorno)

| Variable | Por defecto | Para qué |
|---|---|---|
| `TRACCE_API_KEY` | — | La clave de Tracce. Solo en el gestor de secretos del despliegue, nunca en el repositorio. |
| `RINDE_TOKENS` | — | Códigos de acceso de Rinde, separados por comas (largos y aleatorios). |
| `CLIENT_TOKENS` | — | Códigos de otras apps, como `app:código` separados por comas: `taper:…,taper:…`. Hace falta al menos un código entre esta variable y la anterior. |
| `APP_DAILY_LIMITS` | — | Tope diario de consultas a Tracce por app, p. ej. `rinde:15,taper:15`. Sin él, solo cuenta `DAILY_LIMIT`. |
| `ALLOWED_ORIGINS` | — | Orígenes que pueden llamar desde el navegador, p. ej. `https://8nrhgj9r25-source.github.io,capacitor://localhost`. |
| `TRACCE_BASE_URL` | `https://api-b2b.tracce.es` | |
| `PORT` / `HOST` | `8787` / `127.0.0.1` | |
| `MIN_INTERVAL_MS` | `1200` | Separación mínima entre consultas a Tracce. |
| `DAILY_LIMIT` | `300` | Consultas a Tracce al día, entre todos. |
| `PER_TOKEN_PER_MIN` | `60` | Peticiones por código y minuto (una cesta de 15 productos en 3 cadenas son 45). |
| `QUEUE_MAX` | `10` | Peticiones esperando turno. |
| `QUOTA_FLOOR` | `100` | Cuota mensual que se deja sin tocar. |
| `TIMEOUT_MS` | `8000` | Tiempo máximo por consulta. |
| `TRACCE_KEY_INJECTED` | — | `1` solo en un entorno cuya red ya añade la clave por su cuenta (pruebas). |

## Probarlo en local

```sh
npm test                       # 14 pruebas con un Tracce simulado y del contrato: no usa red ni cuota

TRACCE_API_KEY=… RINDE_TOKENS=un-codigo-largo ALLOWED_ORIGINS=http://127.0.0.1:8790 node server.mjs
```

Y en Rinde: Ajustes › Precios › «Precios online de supermercados», con `http://127.0.0.1:8787`, el código y un código postal. La app solo acepta `https://` o `localhost`/`127.0.0.1`.

Lo que se puede probar en local: rutas permitidas y rechazadas, códigos de acceso, CORS, límites, cola, pausa tras un 429, errores de Tracce, caché en memoria, y la app de punta a punta (búsqueda, precio, comparación de la lista, errores y modo sin red).

## Desplegarlo (cuando lo autorices)

Todo está preparado, pero nada se despliega solo. Hace falta un servicio con HTTPS que mantenga **un único proceso** encendido, porque los límites y la caché viven en memoria.

**Opción A · Render (plan gratuito).** Se duerme tras 15 minutos sin uso y tarda hasta un minuto en despertar; la app lo espera y avisa («Conectando con el servidor de precios…»).

1. En Render: **New → Blueprint**, elige este repositorio y como ruta del blueprint `rinde-proxy/render.yaml`.
2. Render pide los dos secretos marcados `sync: false`:
   - `TRACCE_API_KEY`: la clave de Tracce. Solo ahí: nunca en el repositorio, en la app ni en un chat.
   - `RINDE_TOKENS`: uno o varios códigos de acceso largos, separados por comas. Para crear uno: `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`.
3. `ALLOWED_ORIGINS` ya incluye la app de iPhone (`capacitor://localhost`) y GitHub Pages.
4. Cuando esté en marcha, abre `https://<tu-servicio>.onrender.com/health`: debe responder `{"ok":true,"configured":true}`.

**Opción B · cualquier servicio de contenedores.** `rinde-proxy/Dockerfile` construye una imagen sin dependencias (Node 22, usuario sin privilegios, escucha en `0.0.0.0:$PORT`, comprobación de salud en `/health`). Las mismas variables de entorno.

**Después, en la app:**

- Para que la app de TestFlight venga ya apuntando al servidor: en GitHub → Settings → Secrets and variables → Actions → **Variables**, crea `RINDE_TRACCE_ENDPOINT` con la dirección `https://…` (es pública, no es un secreto). La compilación la escribe en `js/config.js`.
- Cada persona que pruebe la app escribe en Ajustes › Precios › «Precios online de supermercados» el código de acceso que le des y su código postal, y pulsa «Probar conexión» (no gasta cuota).
- Para cortar el acceso a alguien, quita su código de `RINDE_TOKENS` y reinicia el servicio.

## Lo que falta para producción

1. **Dónde vive**: preparado para Render o cualquier contenedor (arriba), sin desplegar. Con varias instancias, los límites y la caché tendrían que pasar a un almacén compartido.
2. **La clave** en el gestor de secretos de ese servicio (`TRACCE_API_KEY`) y un plan de Tracce acorde al uso. El plan de pruebas da precios con 7 días de retraso.
3. **Códigos de acceso**: cómo se reparten y se revocan (hoy, listas fijas por app en `RINDE_TOKENS` y `CLIENT_TOKENS`). Para una app pública haría falta algo por usuario o por instalación.
4. **Cuota compartida**: Rinde y Táper gastan la misma cuota de Tracce (1.000 consultas al mes en Sandbox). Mientras sea así, conviene `DAILY_LIMIT=30` y `APP_DAILY_LIMITS=rinde:15,taper:15` (ver `docs/CONTRATO.md`, apartado 14).
5. **Orígenes**: ya configurados en `render.yaml` (GitHub Pages y `capacitor://localhost`); en otro servicio, ponlos en `ALLOWED_ORIGINS`.
6. **Condiciones de Tracce**: confirmar si se pueden guardar sus datos (caché persistente) y mostrarlos en una app pública.
7. **Registro y alertas** de cuota y errores, sin registrar códigos ni claves.
