# rinde-proxy

Servidor intermediario entre las apps (Rinde y Táper) y la API B2B de Tracce. Desplegado en Render con el plan gratuito: **https://rinde-taper-precios.onrender.com** ([cómo](#desplegarlo-en-render-plan-gratuito)). Existe para que la clave de Tracce nunca llegue a la PWA, a GitHub Pages ni a las apps de móvil: cada app llama a este servidor con un código de acceso propio y el servidor añade la clave, que solo vive en su configuración.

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

- **Acceso**: `Authorization: Bearer <código>` con uno de los códigos de `RINDE_TOKENS` (Rinde), `TAPER_TOKENS` (Táper) o `CLIENT_TOKENS` (`app:código`, para otras apps), comparados en tiempo constante, y CORS solo para `ALLOWED_ORIGINS`. No se reenvía ninguna cabecera del cliente.
- **Límites**: una consulta a Tracce cada vez y al menos `MIN_INTERVAL_MS` entre ellas; tope diario para todas las apps (`DAILY_LIMIT`) y, si se fija, uno por app (`APP_DAILY_LIMITS`); tope por código y minuto (`PER_TOKEN_PER_MIN`); cola corta (`QUEUE_MAX`); se detiene cuando `X-Quota-Remaining` llega a `QUOTA_FLOOR` o cuando el mes ya ha gastado más de `DAILY_LIMIT` por cada día transcurrido (según el contador de Tracce, que no se pierde si el servidor se reinicia). Un EAN con el dígito de control mal se rechaza sin gastar consulta.
- **Errores** (problem+json con un `code` estable): un 429 de Tracce pausa todo hasta `Retry-After`, sin reintentos; 401/403 de Tracce se devuelven como 502 con su código (`PermissionRequired`, `PlanUpgradeRequired`); caída, tiempo agotado o JSON no válido, como 502.
- **Cabeceras de respuesta**: `X-Rinde-Source`, `X-Rinde-Fetched-At` (cuándo se consultó), `X-Rinde-Cache` (`hit`/`miss`) y `X-Rinde-Quota-Remaining`.
- **Caché**: solo en memoria y con vidas cortas; nada se escribe en disco. La documentación de Tracce no dice si se pueden guardar sus datos: hasta confirmarlo, no hay caché persistente.

## Configuración (variables de entorno)

| Variable | Por defecto | Para qué |
|---|---|---|
| `TRACCE_API_KEY` | — | La clave de Tracce. Solo en el gestor de secretos del despliegue, nunca en el repositorio. |
| `RINDE_TOKENS` | — | Códigos de acceso de Rinde, separados por comas (largos y aleatorios). En Render los genera Render. |
| `TAPER_TOKENS` | — | Códigos de acceso de Táper, igual que los de Rinde. |
| `CLIENT_TOKENS` | — | Códigos de otras apps, como `app:código` separados por comas. Hace falta al menos un código entre estas tres variables. |
| `APP_DAILY_LIMITS` | — | Tope diario de consultas a Tracce por app, p. ej. `rinde:15,taper:15`. Sin él, solo cuenta `DAILY_LIMIT`. |
| `ALLOWED_ORIGINS` | — | Orígenes que pueden llamar desde el navegador, p. ej. `https://8nrhgj9r25-source.github.io,capacitor://localhost`. |
| `TRACCE_BASE_URL` | `https://api-b2b.tracce.es` | |
| `PORT` / `HOST` | `8787` / `127.0.0.1` | |
| `MIN_INTERVAL_MS` | `1200` | Separación mínima entre consultas a Tracce. |
| `DAILY_LIMIT` | `300` | Consultas a Tracce al día, entre todos (en Render, `30`). |
| `PER_TOKEN_PER_MIN` | `60` | Peticiones por código y minuto (una cesta de 15 productos en 3 cadenas son 45). |
| `QUEUE_MAX` | `10` | Peticiones esperando turno. |
| `QUOTA_FLOOR` | `100` | Cuota mensual que se deja sin tocar. |
| `TIMEOUT_MS` | `8000` | Tiempo máximo por consulta. |
| `TRACCE_KEY_INJECTED` | — | `1` solo en un entorno cuya red ya añade la clave por su cuenta (pruebas). |

## Probarlo en local

```sh
npm test                       # 17 pruebas con un Tracce simulado, del contrato y de render.yaml: no usa red ni cuota

TRACCE_API_KEY=… RINDE_TOKENS=un-codigo-largo ALLOWED_ORIGINS=http://127.0.0.1:8790 node server.mjs
```

Y en Rinde: Ajustes › Precios › «Precios online de supermercados», con `http://127.0.0.1:8787`, el código y un código postal. La app solo acepta `https://` o `localhost`/`127.0.0.1`.

Lo que se puede probar en local: rutas permitidas y rechazadas, códigos de acceso, CORS, límites, cola, pausa tras un 429, errores de Tracce, caché en memoria, y la app de punta a punta (búsqueda, precio, comparación de la lista, errores y modo sin red).

## Desplegarlo en Render (plan gratuito)

La receta está en [`../render.yaml`](../render.yaml), en la raíz del repositorio, donde Render la busca. Crea **un solo servicio web gratuito** y nada más:

| Qué | Valor |
|---|---|
| Servicio | `rinde-taper-precios`, Node, plan **Free**, Fráncfort |
| Código | carpeta `rinde-proxy/` de la rama `claude/relaxed-davinci-sda0s3` |
| Despliegues | solo cuando lo lanzas tú (`autoDeploy: false`) |
| `TRACCE_API_KEY` | la escribes tú en Render; no está en ningún otro sitio |
| `RINDE_TOKENS`, `TAPER_TOKENS` | los genera Render: un código aleatorio distinto para cada app |
| Topes | `DAILY_LIMIT=30`, `APP_DAILY_LIMITS=rinde:15,taper:15`, `QUOTA_FLOOR=100` |
| Orígenes | `capacitor://localhost` (apps de iPhone) y GitHub Pages |

El plan gratuito se duerme tras 15 minutos sin uso y tarda hasta un minuto en despertar. Las apps llaman antes a `/health` (no gasta cuota) y esperan. Al dormirse olvida la caché y los contadores del día. Por eso el tope diario también se comprueba con el contador mensual de Tracce: en el mes nunca se gastan más de 30 consultas por cada día transcurrido.

### Paso a paso

1. **Cuenta.** Entra en [dashboard.render.com](https://dashboard.render.com) y regístrate o inicia sesión con **GitHub**. Si en algún momento Render pide una tarjeta, no la pongas sin decidirlo: el servicio gratuito no la necesita para funcionar y lo podemos montar de otra forma.
2. **Crear el Blueprint.** Arriba, **New** → **Blueprint**.
   - Si es la primera vez, Render pide permiso para ver tus repositorios de GitHub. Puedes darle acceso **solo** a `Claudecod`.
   - Elige el repositorio `Claudecod` y la rama **`claude/relaxed-davinci-sda0s3`**.
   - Si pide la ruta del Blueprint, deja `render.yaml`. Como nombre del Blueprint, por ejemplo, `precios`.
3. **Revisar lo que va a crear.** Render muestra la lista: debe ser **un único servicio web, `rinde-taper-precios`, plan Free**. Si aparece otro plan o cualquier recurso de pago, para y avísame.
4. **La clave de Tracce.** Render pide un único valor, `TRACCE_API_KEY`. Pega ahí la clave de tu panel de Tracce. Es el único sitio donde se escribe: ni en GitHub, ni en las apps, ni en un chat.
   - Los dos códigos de acceso no los pide: los genera Render.
5. Pulsa **Apply** (o **Deploy Blueprint**). La primera vez tarda unos minutos. Cuando el servicio ponga **Live**, está en marcha.
6. **La dirección pública.** Abre el servicio `rinde-taper-precios`: arriba aparece su dirección, `https://rinde-taper-precios.onrender.com` o parecida (Render añade letras si el nombre ya existe).
   - Abre esa dirección con `/health` al final. Debe responder algo como `{"ok":true,"configured":true,…,"dailyLimit":30}`. No gasta cuota.
   - La dirección no es secreta: es la que va en `RINDE_TRACCE_ENDPOINT` y la que se da a Táper.
7. **Los códigos de acceso.** En el servicio → **Environment** están `RINDE_TOKENS` y `TAPER_TOKENS`, ocultos. Con el icono del ojo los ves y los puedes copiar.
   - **Rinde**: cópialo y pégalo en el iPhone, en Rinde → Ajustes → «Precios online de supermercados» → **Código de acceso**. Activa «Usar precios de supermercados», escribe tu código postal, pulsa «Probar conexión» y luego **Guardar**.
   - **Táper**: ver [Entregar el código de Táper](#entregar-el-código-de-táper).

### Entregar el código de Táper

- Quien lo entrega lo copia de Render → `rinde-taper-precios` → **Environment** → `TAPER_TOKENS`. Nadie más lo genera ni lo guarda en otro sitio.
- Pásalo por un canal privado que no lo guarde a la vista: un gestor de contraseñas compartido (el envío seguro de 1Password o Bitwarden Send, que caduca), o en persona.
- **Nunca** en GitHub (código, issues, PR), en el repositorio de Táper, en un chat, correo o documento compartido, ni en capturas.
- En Táper va en su configuración secreta de compilación o lo escribe cada tester en la app, como en Rinde. No es la clave de Tracce: solo abre este servicio, con el tope de 15 consultas al día de Táper.
- Una app móvil no guarda un secreto del todo: alguien con mucho empeño podría sacarlo. Por eso cada app tiene su código y su tope, y se puede cambiar en cualquier momento.

### Cambiar o revocar un código

- En **Environment**, edita `TAPER_TOKENS` (o `RINDE_TOKENS`). Pon un valor nuevo largo y aleatorio: Render tiene un botón **Generate**. También puedes poner dos separados por comas mientras haces el cambio.
- Guarda con **Save, rebuild, and deploy** (o el botón equivalente). El servicio se reinicia en un minuto y el código antiguo deja de valer.
- Cambiar el código de una app no afecta a la otra.

### Mantenimiento

- Los cambios de este repositorio no se despliegan solos. Para desplegar la última versión: en el servicio, **Manual Deploy** → **Deploy latest commit**.
- `/health` muestra en todo momento cuántas consultas se han hecho hoy (`todayUpstream`), el tope (`dailyLimit`) y la cuota mensual que queda (`quotaRemaining`, cuando Tracce ya la ha dicho). No muestra códigos ni la clave.
- Si Tracce responde que la clave no vale (`upstream-forbidden`), revisa `TRACCE_API_KEY` en **Environment**.

**Otro servicio de contenedores.** `rinde-proxy/Dockerfile` construye una imagen sin dependencias (Node 22, usuario sin privilegios, escucha en `0.0.0.0:$PORT`, comprobación de salud en `/health`). Lleva las mismas variables de entorno.

### Después, en la app

- **La app de TestFlight ya viene apuntando al servidor**: `rinde-app/tools/testflight.sh` escribe `https://rinde-taper-precios.onrender.com` en `js/config.js`.
  - Para usar otro, crea en GitHub → Settings → Secrets and variables → Actions → **Variables** la variable `RINDE_TRACCE_ENDPOINT` con su dirección `https://…`. Es pública, no es un secreto.
- **Cada persona que pruebe la app**:
  - Va a Ajustes → «Precios online de supermercados» y escribe el código de acceso de Rinde y su código postal.
  - Pulsa «Probar conexión»: no gasta cuota de Tracce.

## Lo que falta para producción

1. **Dónde vive**: Render, plan gratuito, una instancia (arriba). Con varias instancias, los límites y la caché tendrían que pasar a un almacén compartido.
2. **La clave** en el gestor de secretos de ese servicio (`TRACCE_API_KEY`) y un plan de Tracce acorde al uso. El plan de pruebas da precios con 7 días de retraso.
3. **Códigos de acceso**: hoy, uno por app (`RINDE_TOKENS`, `TAPER_TOKENS`), generados por Render y revocables (arriba). Para una app pública haría falta algo por usuario o por instalación.
4. **Cuota compartida**: Rinde y Táper gastan la misma cuota de Tracce (1.000 consultas al mes en Sandbox). Por eso `render.yaml` fija `DAILY_LIMIT=30` y `APP_DAILY_LIMITS=rinde:15,taper:15` (ver `docs/CONTRATO.md`, apartado 14).
5. **Orígenes**: ya configurados en `render.yaml` (GitHub Pages y `capacitor://localhost`). Si Táper funciona en un navegador o en una WebView con otro origen (por ejemplo, `https://localhost` en Android), añádelo a `ALLOWED_ORIGINS` en Render.
6. **Condiciones de Tracce**: confirmar si se pueden guardar sus datos (caché persistente) y mostrarlos en una app pública.
7. **Registro y alertas** de cuota y errores, sin registrar códigos ni claves.
