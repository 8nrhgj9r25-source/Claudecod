# Servicio de precios: contrato para apps cliente (Táper y Rinde)

El servicio de precios (`rinde-proxy`) es un servidor pequeño entre las apps y la API B2B de Tracce. Las apps le hablan con **su propio código de acceso**; el servidor añade la clave de Tracce, que solo vive en su configuración, y reenvía un conjunto cerrado de consultas de solo lectura.

- **Contrato máquina**: [`openapi.yaml`](openapi.yaml) (OpenAPI 3.1, validado).
- **Ejemplos**: [`ejemplos/`](ejemplos), respuestas reales recortadas y anonimizadas (origen de cada una en el [apartado 15](#15-ejemplos-json)). Sirven también como datos simulados para las pruebas de Táper.
- **Servidor**: [`../server.mjs`](../server.mjs) y [`../README.md`](../README.md) (configuración y despliegue).

Datos de este documento: la documentación oficial de Tracce (v1), las 45 consultas reales autorizadas del 20/12/2026 y las 7 del 21/12/2026 (plan Sandbox). Para escribirlo **no se ha hecho ninguna consulta nueva** a Tracce.

## Reparto de responsabilidades

| Quién | Hace | No hace |
|---|---|---|
| **Servicio de precios** | Guardar la clave de Tracce; validar y reenviar consultas de lectura; caché corta en memoria; topes de consumo (global y por app); errores uniformes. | No guarda datos personales ni registros de consultas. No transforma las respuestas 200 de Tracce. No sabe nada de tickets, despensas ni planes. |
| **Táper** | Tickets, despensa, planificación nutricional y estadísticas personales (**en exclusiva**). Normalizar las respuestas de Tracce a su modelo; equivalencias entre cadenas; caché propia; textos de error. | No lleva la clave de Tracce. No llama a Tracce directamente. No sustituye un importe pagado por un precio de Tracce. |
| **Rinde** | Lo mismo para su propio dominio, con su propio código de acceso. | Rinde y Táper no comparten datos entre sí: solo comparten el servicio y la cuota de Tracce. |

## Resumen: qué da Tracce y qué hay que poner encima

| # | Necesidad | En Tracce (plan Sandbox) | En el servicio | Lógica que falta en Táper |
|---|---|---|---|---|
| 1 | URL base | `https://api-b2b.tracce.es` (solo servidor) | Por desplegar; local en `http://127.0.0.1:8787` | Configurar la dirección en la compilación |
| 2 | Autenticación | Clave `X-Api-Key` (solo servidor) | `Authorization: Bearer <código de Táper>` | Guardar el código; renovarlo si se revoca |
| 3 | Cadenas por código postal | ✅ | ✅ `GET /v1/postal-codes/{cp}/supermarkets` | — |
| 4 | Búsqueda por nombre | ✅ (sin orden por relevancia) | ✅ `GET /v1/products?q=` | Puntuar y filtrar resultados |
| 5 | Producto por EAN | ✅ con límites (Alcampo sin EAN) | ✅ `GET /v1/products/by-ean/{ean}` | Plan B por nombre cuando no hay EAN |
| 6 | Precio en varias cadenas | ⚠️ Solo por EAN común; si no, una consulta por producto | ✅ `…/prices` y `…/by-ean/{ean}/prices` | Elegir el producto equivalente de cada cadena |
| 7 | Lista completa en una consulta | ❌ en Sandbox (`POST /v1/prices/batch` es del plan Pro) | ❌ no expuesto | Consultas en serie, con caché y sin repetir |
| 8 | Marcas blancas | ❌ no hay campo | — | Lista de marcas propias por cadena |
| 9 | Peso, volumen, unidades, formatos | ⚠️ `unitSize` + `referenceFormat`, con incoherencias | — | Analizar el nombre y corregir |
| 10 | Precio normal, promocional y condiciones | ❌ solo el precio vigente | — | No disponible: hace falta otra fuente |
| 11 | Fecha de cada precio | ✅ `updatedAt` (último cambio) + `delayDays` | ✅ + `X-Rinde-Fetched-At` | Mostrar las dos fechas sin confundirlas |
| 12 | Disponibilidad y cobertura | ✅ `isAvailable`, almacén por código postal, estado por cadena | ✅ | Interpretar `data` vacío y cadenas `stale` |
| 13 | Errores y productos sin equivalencia | Problem Details | ✅ problem+json con `code` estable | Estados «sin resultados», «sin precio», «dudoso» |
| 14 | Caché y consumo | 1.000 consultas/mes para toda la cuenta | Caché 5 min–24 h y topes | Caché propia; nada en segundo plano |
| 15 | Ejemplos JSON | — | [`ejemplos/`](ejemplos) | — |

✅ disponible · ⚠️ disponible con límites · ❌ no disponible

---

## 1. URL base

- **Servicio de precios**: en Render, plan gratuito (receta en [`../README.md`](../README.md#desplegarlo-en-render-plan-gratuito) y [`../../render.yaml`](../../render.yaml)). La dirección es `https://rinde-taper-precios.onrender.com` o la que muestre Render si ese nombre ya existía. Conviene ponerle después un dominio propio estable.
- **En desarrollo**: `http://127.0.0.1:8787` (`node server.mjs` con las variables del README).
- **Tracce** (`https://api-b2b.tracce.es`): solo la usa el servidor. Táper nunca la llama.
- Táper debe recibir la dirección **al compilar** (como Rinde con `RINDE_TRACCE_ENDPOINT`), no escrita a fuego en el código. La dirección no es secreta.
- El plan gratuito de Render duerme el servicio tras 15 minutos sin uso. Antes de la primera consulta, llamar a `GET /health` con un tiempo de espera de **60 s**: no gasta cuota y lo despierta.

## 2. Autenticación de las apps cliente

```http
GET /v1/products?q=leche%20entera HTTP/1.1
Authorization: Bearer <código de acceso de Táper>
```

- **Códigos de Táper**: en la variable `TAPER_TOKENS` del servidor. Render la genera al crear el servicio (un valor aleatorio de 256 bits en base64, de 44 caracteres, que puede tener `+`, `/` y `=`). Rinde usa `RINDE_TOKENS`, con otro código distinto.
  - Cómo recibirlo de forma segura: [README → Entregar el código de Táper](../README.md#entregar-el-código-de-táper).
  - Puede haber varios separados por comas (por ejemplo, uno para desarrollo y otro para pruebas). De 8 a 200 caracteres, sin espacios. El servidor los compara en tiempo constante y nunca los muestra.
  - **Revocar o cambiar**: editar `TAPER_TOKENS` en Render y guardar; el servicio se reinicia y el código anterior deja de valer.
  - Para otras apps queda `CLIENT_TOKENS=app:<código>`.
- **Tope diario por app**: `APP_DAILY_LIMITS=rinde:15,taper:15`. Si Táper lo alcanza, recibe 429 `app-daily-limit` y Rinde sigue funcionando (y al revés).
- **CORS**: solo afecta a navegadores y WebViews.
  - App nativa (Swift, Kotlin): no envía `Origin`, no hace falta nada.
  - Táper con Capacitor (iOS): el origen es `capacitor://localhost`, ya permitido.
  - Táper web (PWA en otro dominio): añadir su origen exacto a `ALLOWED_ORIGINS`.
  - El origen **no** es una medida de seguridad; lo es el código.
- **Lo que protege el código y lo que no**: la clave de Tracce no sale nunca del servidor, y cada app se puede cortar o limitar por separado. Pero un código metido dentro de una app publicada se puede extraer. Para una app pública en la tienda hará falta un código por instalación (por ejemplo, emitido tras App Attest/DeviceCheck), que **no está hecho**.
- Táper **no debe** llevar la clave de Tracce en el código, en la configuración de compilación, en registros ni en ficheros del repositorio.

## 3. Cadenas que reparten en un código postal

`GET /v1/postal-codes/{postalCode}/supermarkets` · 1 consulta · caché 24 h · ejemplo [`supermercados-cp.json`](ejemplos/supermercados-cp.json)

```json
{ "data": [
  { "id": "alcampo", "name": "Alcampo", "warehouseId": "alcampo-00000000-0000-0000-0000-000000000000" },
  { "id": "dia", "name": "Dia", "warehouseId": "dia-0000" },
  { "id": "elcorteingles", "name": "El Corte Inglés", "warehouseId": "elcorteingles-0000-DELIVERY" },
  { "id": "mercadona", "name": "Mercadona", "warehouseId": "0000" }
] }
```

- Cada cadena fija sus precios **por almacén**, y cada almacén sirve unos códigos postales. Una cadena que no aparece no reparte en esa zona: no hay que buscarle precios.
- Hacerlo **una vez** cuando la persona fija su código postal y guardarlo en Táper (las zonas cambian poco).
- `GET /v1/supermarkets` da la lista completa de cadenas (1 consulta, caché 24 h).

## 4. Búsqueda de productos por nombre

`GET /v1/products?q=…` · 1 consulta por página · caché 6 h · ejemplo [`productos-busqueda.json`](ejemplos/productos-busqueda.json)

| Parámetro | Obligatorio | Valores |
|---|---|---|
| `q` | sí | 2–60 caracteres; busca en nombre y marca, sin tildes ni mayúsculas |
| `supermarket` | no | `mercadona`, `dia`, `alcampo`, `hiperdino`, `elcorteingles` |
| `category` | no | id de categoría o subcategoría (`lacteos-y-huevos.huevos`) |
| `brand` | no | id de marca (`hacendado`) |
| `cursor` | no | el `nextCursor` de la página anterior (`null` = no hay más) |
| `limit` | no | 1–50 (Tracce admite 100; el servicio lo limita a 50) |

Cualquier otro parámetro da 400 `param-not-allowed`. Ojo: es `supermarket`, no `supermarketId`.

Lo que hay que saber (visto en las consultas reales):

- **No ordena por relevancia**. Busca el texto dentro del nombre: «leche entera» devolvió primero chocolates «con leche y almendras enteras». Táper debe puntuar (palabras exactas, menos palabras de sobra, descartar «chocolate», «batido», etc.). Rinde lo hace en `suggestLinks()` de [`rinde/js/domain/tracce.js`](../../rinde/js/domain/tracce.js), que se puede usar como referencia.
- **Sin `supermarket` busca en todas las cadenas a la vez**: es la forma más barata de comparar (1 consulta para todas).
- El nombre lleva dentro marca y formato, distinto en cada cadena: `Leche entera Hacendado` (Mercadona), `Leche entera Dia Láctea botella 1.5 L` (Dia), `AUCHAN Leche entera de vaca 1 l. Producto Alcampo` (Alcampo), `Arroz largo paquete 1 kg - Sos` (El Corte Inglés).
- Las categorías ayudan a filtrar, pero no siempre son fiables (un atún en conserva aparece en «Mermelada, miel y conservas de fruta y verdura»).
- No buscar mientras se escribe: lanzar la búsqueda al confirmar y reutilizar resultados.

## 5. Consulta por EAN

`GET /v1/products/by-ean/{ean}` · 1 consulta · caché 24 h · ejemplo [`productos-por-ean.json`](ejemplos/productos-por-ean.json)

Devuelve todos los productos con ese EAN, uno por cadena que lo vende. Si el dígito de control no cuadra, el servicio responde 400 `bad-ean` **sin gastar consulta**.

Limitaciones reales (1.558 productos de las consultas de prueba):

| Cadena | Productos | Sin EAN |
|---|---|---|
| Alcampo | 914 | **914 (todos)** |
| El Corte Inglés | 119 | 21 |
| Mercadona | 193 | 5 |
| Dia | 262 | 0 |
| HiperDino | 70 | 0 |

- De 586 EAN distintos, **solo 31 aparecen en más de una cadena** (marcas de fabricante: Puleva, Larsa, Gaza, SOS, Calvo…). Las marcas propias (Hacendado, Dia Láctea…) tienen EAN propio de cada cadena.
- Uso recomendado: escanear un producto de un ticket o de la despensa → EAN → productos de otras cadenas con el mismo EAN. Si no hay, plan B por nombre (apartado 6).

## 6. Precio de un producto en varias cadenas

En Tracce **un producto pertenece a una sola cadena**. Para comparar hay dos caminos:

**A. Mismo EAN** · `GET /v1/products/by-ean/{ean}/prices?postalCode=…` · 1 consulta para todas las cadenas.
Solo sirve para artículos con el mismo EAN. En la prueba real, un EAN que Mercadona y Dia tienen en catálogo devolvió `data: []` en ese código postal ([`precio-por-ean-vacio.json`](ejemplos/precio-por-ean-vacio.json)). No hay que contar con él como única vía.

**B. Por nombre** (el que usa Rinde):

1. `GET /v1/products?q=<artículo>` sin `supermarket` → 1 consulta.
2. Táper elige el producto equivalente de cada cadena que reparte en la zona (apartado 3). Equivalente = mismo tipo de producto y formato comparable, **confirmado por la persona** la primera vez y guardado en Táper.
3. `GET /v1/products/{productId}/prices?postalCode=…` por cada producto elegido → 1 consulta por cadena.

Coste: una lista de *N* artículos en *C* cadenas cuesta hasta *N* + *N*×*C* consultas la primera vez. Por ejemplo, 15 artículos en 4 cadenas son 75 consultas, un 7,5 % del mes. Las siguientes veces solo las de precio, y la caché de 6 h del servicio las abarata.

Respuesta de precio (real, [`precio.json`](ejemplos/precio.json)):

```json
{
  "productId": "dia-105429",
  "supermarketId": "dia",
  "currency": "EUR",
  "delayDays": 7,
  "data": [
    { "warehouseId": "dia-0000", "unitPrice": 0.82, "bulkPrice": 1.64, "referencePrice": 1.64,
      "referenceFormat": "kg", "updatedAt": "2026-09-30T03:57:37.6301696Z", "isAvailable": true }
  ]
}
```

Siempre con `postalCode`: sin él Tracce devuelve todos los almacenes de la cadena.

## 7. Consulta conjunta de una lista

- **Tracce sí lo tiene**: `POST /v1/prices/batch` da el precio de hasta 100 productos o EAN en una petición que cuenta como **1 consulta**, con los que no existen en `notFound`.
- **Pero es del plan Pro o superior**: según la documentación, con Sandbox responde 403 `PlanUpgradeRequired` (no se ha probado para no gastar cuota). Por eso el servicio **no lo expone** (solo admite `GET`), y no se cambia de plan sin decisión expresa.
- **Hoy**: consultas de una en una, en serie (el servicio ya las espacia 1,2 s y no admite concurrencia hacia Tracce). Táper debe pedirlas en serie y cortar en el primer error de cuota.
- **Si algún día se contrata Pro**, la ampliación propuesta es una ruta `POST /v1/prices/batch` en el servicio con el mismo cuerpo que Tracce (`productIds`, `eans`, `postalCode`, máximo 100), validada, y que cuente como una consulta en los topes. No está hecha.

## 8. Marcas blancas

Tracce **no indica** si un producto es de marca propia. Da `brand: { id, name }`, o `null` en frescos y a granel (60 de 193 productos de Mercadona). Táper necesita una lista de marcas propias por cadena. Estas son las vistas en las consultas reales (ids de `brand.id`):

| Cadena | Marcas propias vistas |
|---|---|
| Mercadona | `hacendado` |
| Dia | `dia`, `dia-lactea`, `seleccion-de-dia`, `el-molino-de-dia`, `dia-vegecampo`, `dia-al-diante`, `dia-fidias`, `dia-mari-marinera`, `dia-la-almazara-del-olivar`, `dia-al-punto`, `dia-arrozona`, `gran-dia`, `dia-imaqe` |
| Alcampo | `producto-alcampo`, `producto-alcampo-collection`, `producto-economico-alcampo`, `alcampo-cultivamos-lo-bueno`, `alcampo-cultivamos-lo-bueno-ecologico`, `alcampo-ecologico`, `alcampo-gourmet`, `auchan` |
| El Corte Inglés | `el-corte-ingles` |
| HiperDino | `hiperdino` |

- Alcampo usa además `hortaliza`, `hortaliza-ecologica`, `mis-verduras-seleccionadas` y `mis-frutas-seleccionadas` para frescos sin marca: tratarlos como «fresco sin marca», no como marca blanca.
- La lista es incompleta (solo lo que salió en alimentación básica). Faltan seguro otras de droguería o perfumería (por ejemplo, Deliplus o Bosque Verde en Mercadona, que no aparecieron). Mantenerla en Táper como dato, no en el código, y revisarla de vez en cuando.
- Regla: `brand.id` en la lista de esa cadena → marca blanca; `brand` `null` → sin marca (fresco o granel); resto → marca de fabricante.

## 9. Peso, volumen, unidades y formato de envase

Tracce da `unitSize` (texto) y `referenceFormat` (unidad), que **no son coherentes entre cadenas**:

| Qué se ve | Ejemplo real |
|---|---|
| `referenceFormat` en mayúsculas o minúsculas | `L` (Mercadona, Dia), `l` (Alcampo) |
| Docenas | `unitSize "12.0"`, `referenceFormat "dc"` (huevos, Mercadona) |
| Gramos con unidad kg | `unitSize "750"`, `kg` en «Pechugas … Selección de Dia 750 g aprox.» |
| Cifra que no cuadra | `unitSize "220"`, `kg` en «Tomate ensalada granel 1 Kg aprox.» |
| Multipack en el texto | `unitSize "3 x 56"`, `g` (HiperDino) |
| `isPack` incoherente | «Leche … pack 6 x 1 L» con `isPack: false`; un yogur de 4 con `true` |
| Otras unidades | `u`, `ud`, `dz`, `100 ml`, y a veces `unitSize: null` |

Orden recomendado para Táper:

1. **Leer el formato del nombre** («6 x 125 g», «1.5 L», «pack 6 x 1 L», «1 Kg aprox.»). Es lo más fiable.
2. Si el nombre no lo dice, `unitSize` + `referenceFormat`, con estas correcciones:
   - unidad en minúsculas;
   - `dc` = docena;
   - `kg` con cifra ≥ 20 → probablemente gramos: comprobarlo con `unitPrice / bulkPrice`.
3. Si nombre y `unitSize` no coinciden en más de un 5 %, marcar el formato como **dudoso** y no compararlo por kilo sin avisar.
4. «aprox.» o «granel»: se vende al peso. El precio es una estimación por pieza o bolsa.

Referencia: `sizeOf()` en [`rinde/js/domain/tracce.js`](../../rinde/js/domain/tracce.js) y `parseFormat()` en [`rinde/js/domain/basket.js`](../../rinde/js/domain/basket.js) hacen exactamente esto (funciones puras, sin red).

Para comparar precios por kilo o litro, el apartado 10 explica qué es cada precio.

## 10. Precio normal, promocional y condiciones

Tracce da **el precio vigente** de cada almacén, con tres cifras:

| Campo | Qué es | Ejemplos reales |
|---|---|---|
| `unitPrice` | Precio del artículo tal como se vende, en EUR | 0,82 € (avena 500 g) |
| `bulkPrice` | Precio por unidad de medida: €/kg, €/L; **en docenas, € por huevo** | 1,64 €/kg; 0,24 € por huevo ([`precio-docena.json`](ejemplos/precio-docena.json)) |
| `referencePrice` | Precio de referencia de la cadena: en conservas, **por kilo escurrido**; en huevos, por docena | 11,67 €/kg escurrido frente a 8,75 €/kg neto ([`precio-escurrido.json`](ejemplos/precio-escurrido.json)) |

Lo que **no** da:

- Ni precio normal frente a precio de oferta. Si hay una rebaja, `unitPrice` ya es el precio rebajado, sin ninguna marca.
- Ni condiciones de promoción (2x1, 3x2, 2.ª unidad al 50 %, precio con tarjeta de cliente, mínimos de compra).
- Ni el precio de la tienda física: son precios **online**, del almacén que reparte en el código postal.

Consecuencias para Táper:

- Mostrar siempre «precio online de *cadena*», nunca «oferta».
- Detectar una bajada exigiría el histórico de Tracce, que el servicio no expone. Su profundidad depende del plan y gasta cuota; las estadísticas son del plan Pro.
- Las promociones con condiciones necesitan **otra fuente**: no se pueden sacar de Tracce.

## 11. Fecha de actualización de cada precio

Hay tres fechas distintas; no hay que confundirlas:

| Fecha | Dónde | Qué significa |
|---|---|---|
| `updatedAt` | cada fila de precio | Cuándo **cambió** ese precio por última vez, no cuándo se comprobó. Una fecha antigua (`2024-12-10`) solo dice que el precio no se ha movido. Trae hasta 7 decimales en los segundos; `Date.parse` de JavaScript la lee bien. |
| `delayDays` | respuesta de precios | Retraso del dato por el plan: **7 días en Sandbox**. Mostrarlo: «dato con 7 días de retraso». |
| `X-Rinde-Fetched-At` | cabecera del servicio | Cuándo consultó el servicio a Tracce. En un acierto de caché (`X-Rinde-Cache: hit`) es la hora de la consulta original. |

Si los datos de una cadena están al día lo dice `GET /v1/status` (apartado 12).

## 12. Disponibilidad y cobertura geográfica

- **Cadenas**: Mercadona, Dia, Alcampo, HiperDino y El Corte Inglés.
  - En la prueba de un código postal peninsular repartían Alcampo, Dia, El Corte Inglés y Mercadona, no HiperDino.
  - La cobertura real de cada zona la da siempre el apartado 3.
- **Disponibilidad**: `isAvailable` en el producto y en cada fila de precio.
- **`data: []` en precios** = esa cadena no tiene precio para ese producto en el almacén de la zona. Pasó en **8 de 45** consultas reales ([`precio-sin-datos.json`](ejemplos/precio-sin-datos.json)). Tratarlo como «sin precio en tu zona», no como error.
- **Frescura por cadena**: `GET /v1/status` ([`estado.json`](ejemplos/estado.json)) da `upToDate` (menos de 36 h), `delayed` o `stale`.
  - El 21/12/2026 el servicio estaba `degraded`, con El Corte Inglés `stale`.
  - Recomendación: no meter en un ranking las cadenas `stale`, y avisar de las `delayed`.

## 13. Errores y productos sin equivalencia

Todas las respuestas de error son del servicio, en `application/problem+json`:

```json
{ "type": "about:blank", "status": 429, "code": "app-daily-limit", "title": "Esta app ha alcanzado su límite diario de consultas" }
```

`code` es estable. Los del servicio van en minúsculas con guiones; los que vienen de Tracce, en CamelCase. `title` es para registros: Táper pone su propio texto. Lista completa con cuerpos y cabeceras en [`errores.json`](ejemplos/errores.json).

| HTTP | `code` | Qué hacer en Táper |
|---|---|---|
| 400 | `bad-param`, `missing-param`, `param-not-allowed`, `bad-id`, `bad-ean` | Error de programación o EAN mal leído. No reintentar. |
| 401 | `unauthorized` | Código de Táper inválido o revocado. Pedir actualización; no reintentar. |
| 403 | `origin-not-allowed` | Origen web no autorizado (`ALLOWED_ORIGINS`). |
| 405 | `method-not-allowed` | Solo se admite `GET` (y `OPTIONS` para CORS). |
| 500 | `internal` | Fallo del servicio. Reintentar más tarde, una vez. |
| 404 | `not-found` | Ese producto o EAN no existe en Tracce. |
| 404 | `route-not-allowed` | Ruta no expuesta (lote, histórico…). |
| 429 | `client-rate` | Más de 60 peticiones por minuto con el mismo código. Esperar `Retry-After`. |
| 429 | `cooldown`, `upstream-rate`, `RequestsPerSecondExceeded` | Tracce pidió esperar: el servicio pausa a todas las apps. Esperar `Retry-After`. |
| 429 | `daily-limit` / `app-daily-limit` | Tope del día (de todas las apps / de Táper). Volver mañana; mostrar los precios en caché. |
| 429 | `MonthlyQuotaExceeded` | Cuota mensual agotada. Sin precios online hasta el día 1 (00:00 UTC). |
| 503 | `quota-floor` | Quedan 100 consultas o menos este mes; el servicio se reserva el resto. Igual que el anterior. |
| 503 | `busy` | Cola llena. Reintentar una vez tras `Retry-After`. |
| 503 | `not-configured` | El servidor no tiene la clave de Tracce. Aviso de configuración. |
| 502 | `PlanUpgradeRequired`, `PermissionRequired`, `upstream-forbidden` | El plan o la clave no cubren esa consulta. No reintentar. |
| 502 | `upstream-timeout`, `upstream-unreachable`, `upstream-error`, `upstream-bad-json` | Fallo de Tracce. Reintentar más tarde, nunca en bucle. |
| — | (sin respuesta) | Sin red o servicio dormido: `GET /health` con espera de 60 s y luego una sola vez. |

**Reglas de reintento**: nunca reintentar automáticamente un 4xx; esperar siempre `Retry-After`; como mucho **un** reintento manual en 502/503; en una serie (lista de la compra), parar en el primer 429 o 503.

**Productos sin equivalencia**: Táper debe distinguir estos estados y **no rellenarlos con estimaciones**:

| Estado | Cuándo |
|---|---|
| `sin-resultados` | La búsqueda no da nada en esa cadena (o nada que pase el filtro de equivalencia) |
| `sin-precio` | El producto existe, pero `data: []` en la zona |
| `no-disponible` | `isAvailable: false` |
| `formato-dudoso` | Nombre y `unitSize` no cuadran (apartado 9): no comparar por kilo sin avisar |
| `cadena-desactualizada` | La cadena está `stale` en `/v1/status` |
| `sin-servicio` | Error de cuota, red o configuración |

En una comparación de lista, el total de cada cadena debe decir cuántos artículos faltan («12 de 15 artículos»). Un artículo sin precio no cuenta como cero. **Nunca sustituir un importe pagado (ticket) por un precio de Tracce.**

## 14. Caché y consumo del Sandbox

**Cuota de Tracce (plan Sandbox)**:

- 1.000 consultas al mes para **toda la cuenta**: Rinde y Táper comparten la misma bolsa (`X-Quota-Limit: 1000`). Se reinicia el día 1 a las 00:00 UTC.
- `GET /v1/status` no la consume según Tracce, pero sí cuenta en los topes diarios del servicio.
- Precios con 7 días de retraso. El límite por segundo del Sandbox no está publicado: el servicio deja al menos 1,2 s entre consultas y hace una sola a la vez.

**Caché del servicio** (en memoria, compartida por todas las apps, se pierde al reiniciar):

| Ruta | Vida |
|---|---|
| `/v1/status` | 5 min |
| `/v1/supermarkets`, `/v1/postal-codes/{cp}/supermarkets`, `/v1/products/{id}`, `/v1/products/by-ean/{ean}` | 24 h |
| `/v1/products?q=…`, `/v1/products/{id}/prices`, `/v1/products/by-ean/{ean}/prices` | 6 h |

- `X-Rinde-Cache: hit` no gasta cuota; `miss` gasta una.
- La clave de caché es la consulta normalizada (parámetros ordenados): pedir exactamente lo mismo aprovecha la caché aunque lo pida la otra app.

**Topes del servicio** (variables de entorno; valores recomendados mientras sea Sandbox con dos apps). El servidor gratuito olvida los contadores del día al dormirse; por eso el tope diario también se comprueba con el contador mensual de Tracce: en el mes nunca se gastan más de `DAILY_LIMIT` consultas por cada día transcurrido. En ese caso responde el mismo 429 `daily-limit`.

| Variable | Por defecto | Recomendado con Rinde y Táper |
|---|---|---|
| `DAILY_LIMIT` | 300 | **30** (≈ 900 al mes); ya fijado en `render.yaml` |
| `APP_DAILY_LIMITS` | sin tope por app | **`rinde:15,taper:15`**; ya fijado en `render.yaml` |
| `QUOTA_FLOOR` | 100 | 100 |
| `PER_TOKEN_PER_MIN` | 60 | 60 |
| `MIN_INTERVAL_MS` | 1200 | 1200 |

**Reglas para Táper**:

- Ninguna consulta en segundo plano, ni sincronizaciones, ni precarga «por si acaso». Solo cuando la persona lo pide (buscar, comparar, actualizar precio).
- No buscar mientras se escribe. Agrupar y no repetir consultas iguales en la misma sesión.
- Caché propia en el dispositivo con las mismas vidas que el servicio, y mostrar «consultado hace X».
- **Guardar de forma permanente los datos de Tracce está sin confirmar** en sus condiciones. Hasta confirmarlo, solo caché temporal. Lo que sí se guarda en Táper son las decisiones de la persona (qué producto de cada cadena equivale a su artículo), no los precios.
- Coste por acción:

| Acción | Consultas |
|---|---|
| Cadenas de un código postal | 1 (una vez) |
| Buscar un artículo en todas las cadenas | 1 por página |
| Precio de un producto en una cadena | 1 |
| Comparar un EAN en todas las cadenas | 1 |
| Comparar una lista de *N* artículos en *C* cadenas | hasta *N* + *N*×*C* la primera vez; *N*×*C* después |
| `GET /health` | 0 |

## 15. Ejemplos JSON

Todos en [`ejemplos/`](ejemplos). Anonimizados: identificadores de almacén cambiados por ceros con el mismo formato, código postal fuera de las respuestas, sin `traceId`, cabeceras de cuenta ni claves. Recortados a pocos elementos. Los productos, EAN, marcas y precios son datos de catálogo reales tal como los dio Tracce (Sandbox, con 7 días de retraso).

| Archivo | Ruta | Origen |
|---|---|---|
| `health.json` | `GET /health` | Real (servicio en local, 21/12/2026, tope de prueba de 10 al día) |
| `estado.json` | `GET /v1/status` | Estados reales del 21/12/2026; fechas ilustrativas |
| `supermercados-cp.json` | `GET /v1/postal-codes/{cp}/supermarkets` | Real (21/12/2026), almacenes anonimizados |
| `productos-busqueda.json` | `GET /v1/products?q=leche entera` | Productos reales de búsquedas del 20/12/2026; cursor ilustrativo |
| `producto.json` | `GET /v1/products/31505` | Producto real (huevos, sin marca, docena) |
| `productos-por-ean.json` | `GET /v1/products/by-ean/8411700026139` | Productos reales del catálogo con ese EAN, reunidos en la forma documentada (esta ruta no se consultó) |
| `precio.json` | `GET /v1/products/dia-105429/prices` | Real |
| `precio-docena.json` | `GET /v1/products/31505/prices` | Real |
| `precio-escurrido.json` | `GET /v1/products/18018/prices` | Real |
| `precio-sin-datos.json` | `GET /v1/products/69193/prices` | Real (`data` vacío en la zona) |
| `precio-por-ean-vacio.json` | `GET /v1/products/by-ean/8411700026139/prices` | Real |
| `errores.json` | errores del servicio | Generados por el código del servicio (`server.mjs`) |

---

## Alta de Táper en el servicio

1. `render.yaml` ya crea el código de Táper (`TAPER_TOKENS`), su tope (`APP_DAILY_LIMITS`) y el tope global (`DAILY_LIMIT=30`).
2. Si Táper funciona en un navegador o en una WebView con otro origen que `capacitor://localhost`, añadir ese origen exacto a `ALLOWED_ORIGINS` en Render.
3. Comprobar `GET /health` (`configured: true`). No gasta cuota.
4. Dar a Táper la dirección del servicio (al compilar) y su código por un canal privado ([README](../README.md#entregar-el-código-de-táper)), nunca en un repositorio.
5. Probar Táper contra los ejemplos de [`ejemplos/`](ejemplos) o contra el Tracce simulado del repositorio antes de gastar cuota real.

## Lo que este contrato no cubre todavía

- Un código por instalación para una app pública (apartado 2).
- Lote, histórico y estadísticas: requieren plan Pro o un cambio en el servicio (apartados 7 y 10).
- Promociones y precios de tienda física: no están en Tracce.
- Confirmar con Tracce si se pueden guardar sus datos y mostrarlos en una app pública.
- Varias instancias del servicio: los topes y la caché están en memoria y harían falta en un almacén compartido.
