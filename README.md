# Skin Amelia (entrega final, versión B: fiel al documento del 6 de noviembre)

Tienda en línea de skincare. La app es **un solo servidor Node**: la API vive en `/api/...` y el frontend (html, css y js sin frameworks) se sirve desde la carpeta `public/`. Así solo hay una cosa que desplegar.

**URL desplegada:** `https://skin-amelia.onrender.com` (detalles en `docs/INFRAESTRUCTURA.md`)

## Qué incluye
| Módulo | Historias | Qué hace |
|---|---|---|
| Cuentas | HU-01, HU-02, CU-01 | Registro con teléfono obligatorio y cifrado, inicio de sesión con token que se vence, bloqueo de la cuenta tras 5 fallos, cierre por inactividad |
| Catálogo | HU-03 a HU-06, CU-02, CU-03 | Búsqueda, filtros combinados (incluye beneficios), detalle con modo de uso y beneficios, destacados |
| Carrito | HU-07 | Agregar, cambiar cantidad y quitar. El servidor calcula subtotal, envío y total |
| Pedidos y pago | HU-08 a HU-11 | Checkout en un paso, pago simulado con tarjetas de prueba, historial, seguimiento y aviso al cliente |
| Reseñas | HU-12, HU-13 | Solo quien compró califica (1 a 5, una vez). Promedio con un decimal |
| Administración | CU-10 a CU-13 (RF-01 a RF-05, RF-19, RF-23 a RF-27) | Productos, categorías, marcas, inventario con alerta de bajo stock, pedidos y reportes de ventas |

## Requisitos
- Node.js 20 o más nuevo (usamos 22)

## Instalación
```bash
npm install
cp .env.example .env     # en windows: copy .env.example .env
```
Abre `.env` y llena lo que falta:
- `JWT_SECRET`: llave para firmar tokens. Se genera con `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_EMAIL` y `ADMIN_PASSWORD`: con esto se crea la administradora al arrancar (si no los llenas, simplemente no se crea)
- `SEED_DEMO=true` (opcional): carga productos de ejemplo al arrancar si la base está vacía

- `DATA_KEY` (opcional): llave para cifrar teléfono y dirección (RS-10). Si no se pone, se saca de `JWT_SECRET`. Si cambia, los datos cifrados ya no se pueden leer.

Si falta `JWT_SECRET` la app **no arranca** (ver "Variables de entorno"). El archivo `.env` está en `.gitignore` y nunca se sube.

Si ya tenías una base de un sprint anterior en `data/`, bórrala una vez para que se creen las tablas nuevas (carrito, pedidos, pagos y reseñas).

## Ejecutar
```bash
npm start                         # servidor en http://localhost:3000
npm run seed                      # opcional: carga productos de ejemplo
npm test                          # pruebas con jest
npm run test:cov                  # pruebas con cobertura (falla si baja de 90%)
npx playwright install chromium   # solo la primera vez
npm run test:e2e                  # prueba e2e en un navegador real
```

| Página | Para qué |
|---|---|
| `/` | Catálogo con destacados, búsqueda y filtros |
| `/product.html?id=1` | Detalle del producto y reseñas |
| `/login.html` | Entrar o crear cuenta |
| `/cart.html` | Carrito y checkout (solo clientes) |
| `/orders.html` | Mis pedidos y su seguimiento (solo clientes) |
| `/admin.html` | Panel: reportes, inventario, pedidos y catálogo (solo administradora) |

### Pago simulado
No hay un proveedor de pagos real. `payment.service.js` hace de pasarela, igual que el modo de prueba de Stripe o Mercado Pago:

| Tarjeta | Resultado |
|---|---|
| `4242 4242 4242 4242` | Aprobada |
| `4000 0000 0000 0002` | Rechazada (el carrito se conserva) |
| Un número mal escrito (no pasa el algoritmo de Luhn) | Rechazada |

El número de tarjeta **nunca se guarda**: la tabla `Pago` solo tiene método, monto, estatus y una referencia (`SIM-XXXXXXXX`).

## Endpoints
| Método | Ruta | Acceso | Historia |
|---|---|---|---|
| GET | `/api/health` | Público | base |
| POST | `/api/auth/register` | Público | HU-01 |
| POST | `/api/auth/login` | Público | HU-02 |
| GET | `/api/auth/profile` | Con sesión | HU-02 |
| GET | `/api/products` (filtros `q`, `skinType`, `benefit`, `categoryId`, `brandId`, `minPrice`, `maxPrice`) | Público | HU-03, HU-05, HU-06 |
| GET | `/api/products/featured` | Público | HU-03 |
| GET | `/api/products/:id` | Público | HU-04 |
| GET | `/api/products/:id/reviews` | Público | HU-13 |
| POST | `/api/products/:id/reviews` | Cliente | HU-12 |
| GET | `/api/categories` y `/api/brands` | Público | CU-10, RF-04, RF-05 |
| GET | `/api/cart` | Cliente | HU-07 |
| POST | `/api/cart/items` | Cliente | HU-07 |
| PUT / DELETE | `/api/cart/items/:productId` | Cliente | HU-07 |
| POST | `/api/orders` | Cliente | HU-08, HU-09 |
| GET | `/api/orders` y `/api/orders/:id` | Cliente (solo los suyos) | HU-10 |
| GET / POST | `/api/admin/products` | Administradora | CU-10, RF-01 |
| PUT | `/api/admin/products/:id` | Administradora | CU-10, RF-02 |
| PATCH | `/api/admin/products/:id/status` | Administradora | CU-10, RF-03 |
| POST / PUT | `/api/admin/categories(/:id)` y `/api/admin/brands(/:id)` | Administradora | CU-10, RF-04, RF-05 |
| GET | `/api/admin/inventory` | Administradora | CU-11, RF-23, RF-24 |
| PATCH | `/api/admin/products/:id/stock` | Administradora | CU-11, RF-23 |
| GET | `/api/admin/orders?status=` | Administradora | CU-12, RF-19 |
| PATCH | `/api/admin/orders/:id/status` | Administradora | HU-11, CU-12, RF-19, RF-20 |
| GET | `/api/admin/reports/sales?from=&to=` | Administradora | CU-13, RF-26, RF-27 |

Códigos usados: 200, 201 (se creó algo), 400 (datos no válidos), 401 (sin sesión o token malo), 402 (pago rechazado), 403 (sin permiso), 404, 409 (repetido, sin existencia o cambio de estado no permitido), 413, 429 (demasiadas solicitudes) y 500.

## Manejo de errores (corrección del profe)
Cada función de los controllers está dentro de `try/catch`, porque son promesas y un error sin atrapar podría tirar el programa. Si todo sale bien responden **200** (o **201** cuando se crea algo). Si algo falla, el `catch` manda el error con `next(error)` al `errorHandler`, que responde el código de nuestros errores (400, 401, 404, 409...) o **500** si fue algo inesperado, sin mostrar detalles internos.

```js
exports.login = async (req, res, next) => {
  try {
    const session = await authService.login(req.data.body);
    res.status(200).json(session);
  } catch (error) {
    next(error);
  }
};
```
`tests/errors.test.js` revisa **todas** las funciones de **todos** los controllers: les da una respuesta que truena y comprueba que el error llega a `next` y que el servidor sigue respondiendo después de un 500.

## Reglas de negocio importantes
- **Envío:** $99, gratis desde $899 de subtotal. Lo calcula el servidor (riesgo de manipulación de totales, sección 13).
- **Disponibilidad:** antes de cobrar se revisa cada producto. Si falta alguno, se dice cuál y no se cobra (CU-07).
- **Transacción:** pedido, renglones, descuento de stock, pago y vaciado del carrito se guardan juntos. El descuento usa `WHERE stock >= cantidad`, así la última pieza no se vende dos veces (RF-25 y riesgo de venta duplicada).
- **Precio congelado:** `DetallePedido.precioUnitario` guarda el precio del momento de la compra (regla de DetallePedido).
- **Estados del pedido:** solo avanzan `preparacion → enviado → entregado` (CU-12). Cada cambio avisa al cliente; si el aviso falla se registra el error y el cambio no se revierte (HU-11). El aviso se escribe en los logs del servidor (no mandamos correos reales).
- **Bajo inventario:** 5 piezas o menos (RF-24, extend de CU-11). Es un mínimo igual para todos.
- **Reportes:** solo cuentan pedidos con pago validado. Si no se elige periodo, se usan los últimos 30 días.

## Cómo coincide con el documento (diccionario de datos, sección 9.1)
Las tablas, columnas y tipos son **los del diccionario de datos**: `idDetalleCarrito`, `idDetallePedido`, `fecha` de tipo `DATE`, `estatus VARCHAR(30)`, `correo VARCHAR(100)`, `contrasena VARCHAR(255)`, `Categoria.nombre VARCHAR(50)`, `ingredientes TEXT`, `Resena.comentario TEXT`, etc. El código JavaScript está en inglés y la traducción se hace en los `models` con `AS`.

Como dice el diccionario, `Carrito.total` y `DetalleCarrito.subtotal` **se guardan** en la base. `calcularSubtotal()` y `calcularTotal()` los vuelven a guardar cada vez que se lee o cambia el carrito, así nunca quedan con un precio viejo. `Carrito.total` es la suma de los subtotales (sin envío); el total del pedido sí incluye el envío.

| Diagrama de clases | Código |
|---|---|
| `Cliente.registrarCliente()`, `iniciarSesion()` | `auth.service.js` |
| `Producto.registrarProducto()`, `actualizarStock()` | `product.model.js` (`create`), `inventory.model.js` (`setStock`) |
| `Carrito.calcularTotal()`, `DetalleCarrito.calcularSubtotal()` | `summarize()` en `cart.service.js` y `saveTotals()` en `cart.model.js` |
| `Pedido.generarPedido()`, `actualizarEstatus()` | `order.model.js` (`create`, `updateStatus`) |
| `Pago.procesarPago()`, `validarPago()` | `charge()` en `payment.service.js` |
| `Resena.registrarResena()` | `review.model.js` (`create`) |
| `Administrador.gestionarCatalogo()`, `gestionarPedidos()` | rutas `/api/admin/...` |

**Columnas que el documento pide pero el diccionario no tiene** (hay que agregarlas al diccionario):
| Columna | La pide |
|---|---|
| `Producto.activo` | RF-03, HU-03 y HU-04 (dar de baja sin borrar) |
| `Producto.modoUso` y `Producto.beneficios` | RF-01, HU-04 y HU-06 |
| `Pedido.direccionEnvio` | HU-08 y RS-10 |
| `Pago.referencia` | HU-09 y RS-09 |

Otros detalles:
- `Cliente.telefono` es obligatorio (en el diccionario no acepta nulos) y va **cifrado** (RS-10). El texto cifrado mide más de 15, así que la columna es `VARCHAR(255)`.
- El costo de envío no tiene columna: ya va dentro de `Pedido.total` (HU-08) y la API lo calcula restando los renglones.
- `Resena` no tiene fecha, así que las reseñas no muestran cuándo se escribieron.

## Organización del código
```
src/
  routes/        qué URL existe, quién puede entrar y qué se valida
  middlewares/   sesión, rol, validación, límites de solicitudes y errores
  controllers/   reciben la petición y arman la respuesta (try/catch)
  services/      reglas de negocio (login, carrito, pedidos, pago, reseñas, reportes)
  models/        consultas a la base de datos
  validators/    esquemas que dicen qué datos se aceptan
  config/        variables de entorno, conexión, tablas y datos de ejemplo
public/          frontend vanilla (html, css y js)
tests/           pruebas de integración con jest
e2e/             prueba E2E con playwright
docs/            infraestructura y despliegue
```
Categorías y marcas no tienen reglas de negocio, así que su controller usa el model directo.

## Pruebas
- **Jest + supertest:** 250+ pruebas de integración. `npm run test:cov` exige **90%** de cobertura en líneas, ramas, funciones y sentencias (`jest.config.js`); hoy está arriba de 95% en todo.
- **Playwright (E2E):** 6 escenarios en un navegador real: (1) la administradora crea categoría, marca y producto; (2) una visitante filtra; (3) una cliente se registra y no puede entrar al panel; (4) la cliente compra, primero con tarjeta rechazada y luego aprobada; (5) la administradora ve la venta en reportes, el stock bajo y envía el pedido; (6) la cliente ve el pedido enviado, lo califica y el catálogo muestra la calificación.
- La E2E usa su propia base (`data/e2e.db`) que se borra al arrancar, así no toca los datos de desarrollo.

## Variables de entorno
La app truena al arrancar **solo si falta `JWT_SECRET`**, porque sin esa llave no se pueden firmar tokens y quedaría insegura. Todas las demás tienen un valor por defecto seguro.

| Variable | ¿Crítica? | Qué pasa si falta |
|---|---|---|
| `JWT_SECRET` | **Sí** | La app **no arranca** (error claro). En producción además debe tener 32 caracteres o más. |
| `PORT`, `DB_PATH`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, límites | No | Usan un valor por defecto. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | No | Solo no se crea la administradora inicial. |
| `SEED_DEMO` | No | Si no es `true`, no se cargan productos de ejemplo. |

## Por qué usamos cada librería
| Librería | Para qué | Por qué esa y no otra |
|---|---|---|
| express | Servidor HTTP, rutas y archivos del frontend | Es el framework más usado para APIs en Node y la versión 5 también manda al manejador los errores de funciones `async` (además del `try/catch` de cada controller) |
| zod | Validar lo que manda el usuario | Ver abajo |
| bcryptjs | Guardar contraseñas con hash | Es JavaScript puro. `bcrypt` necesita compilar código nativo y suele fallar en Windows |
| jsonwebtoken | Token de sesión firmado que se vence | Estándar para APIs sin estado: el servidor no guarda sesiones |
| better-sqlite3 | Base de datos | SQLite es un archivo, no hay que instalar un servidor, y esta librería es síncrona, así que el código es más fácil de leer. El SQL es normal y se puede pasar a MySQL después |
| helmet | Cabeceras de seguridad | Una línea activa protecciones básicas del navegador |
| cors | Decidir qué páginas pueden llamar a la API | Por defecto no deja pasar ninguna. Solo entran las de `CORS_ORIGINS` |
| express-rate-limit | Límite de solicitudes por IP | Frena fuerza bruta en el login y abuso en general |
| dotenv | Leer el archivo `.env` | Así los secretos no están escritos en el código |
| jest + supertest | Pruebas de la API | Ver abajo |
| @playwright/test | Prueba E2E en un navegador real | Ver la sección de prueba E2E |

### zod frente a DTOs, express-validator y joi
- **DTO** es la idea de tener un objeto que define qué forma tienen los datos que entran. En JavaScript sin TypeScript no hay DTOs con validación incluida. Un esquema de zod cumple ese mismo papel.
- **express-validator** pone las reglas campo por campo dentro de las rutas y mezcla validar con limpiar. No rechaza campos desconocidos por sí solo y, para nosotros, las rutas quedaban más largas y difíciles de leer.
- **joi** hace casi lo mismo que zod. Elegimos zod porque trae mensajes en español (`z.locales.es()`), `.strict()` para rechazar campos que no esperamos (así nadie se registra mandando `role: "admin"`) y `z.coerce` para convertir los datos de la URL a número. Joi también se puede usar, no es una diferencia enorme.
- Con zod validamos y limpiamos (quitar espacios, pasar el correo a minúsculas) en un solo lugar y el controller recibe datos ya limpios en `req.data`.

### Por qué jest
- Es una sola herramienta para correr pruebas, hacer comparaciones y sacar cobertura (`npm run test:cov`), sin instalar más cosas.
- `jest.resetModules()` nos deja simular que el servidor se apaga y se vuelve a prender (prueba de persistencia y prueba de variables de entorno).
- Junto con `supertest` probamos las rutas HTTP sin abrir un puerto real.
- Alternativa: `node:test`, que ya viene con Node. Funciona y no necesita instalar nada, pero trae menos herramientas listas (comparaciones, reinicio de módulos). Para este proyecto jest nos ahorra más código.

### Por qué un factory method (`createApp`)
- `createApp()` es una función que fabrica la app de Express. Se usa para que **las pruebas puedan crear una app con límites distintos** (por ejemplo, 3 solicitudes) y comprobar el error 429.
- Si la app fuera una variable global, no se podría cambiar el límite sin tocar variables de entorno en cada prueba.
- Ya no usamos factories en los models ni en los controllers. Antes había una función que fabricaba el model de cliente y administrador, y otra para categoría y marca. Ahorraban código, pero era difícil entender qué consulta se ejecutaba. Con solo dos tablas parecidas es más claro tener un archivo por tabla, aunque se repita un poco.


## Seguridad
| Control | Dónde |
|---|---|
| Contraseñas con hash (bcrypt) y reglas mínimas (RS-01, RS-02) | `auth.service.js`, `auth.validator.js` |
| Token firmado, con vencimiento y solo HS256 (RS-03) | `auth.service.js`, `authenticate.js` |
| Cierre de sesión por 30 minutos de inactividad (RS-03) | `public/js/nav.js` |
| Bloqueo de la cuenta 15 minutos tras 5 fallos seguidos (HU-02, RS-07) | `auth.service.js` |
| Teléfono y dirección cifrados con AES-256-GCM (RS-10) | `src/utils/crypto.js`, `client.model.js`, `order.model.js` |
| Acceso por rol: cliente o administradora (RS-04) | `authenticate.js` (`adminOnly`, `clientOnly`) |
| Cada cliente solo ve su carrito y sus pedidos (RS-05) | el id sale del token, nunca de la URL; pedido ajeno da 403 |
| Validar todo en el servidor y rechazar campos desconocidos (RS-06) | `validate.js`, `validators/` |
| Consultas con `?` para evitar inyección SQL (RS-06) | `models/` |
| Límite general y de intentos fallidos de login (RS-07) | `rateLimiters.js` |
| HTTPS en producción (RS-08) | Render |
| No se guarda número de tarjeta ni CVV (RS-09) | `payment.service.js`, tabla `Pago` |
| Secretos en variables de entorno (extra) | `env.js`, `.gitignore`, secrets de GitHub y Render |
| Cabeceras de seguridad (CSP) y CORS cerrado (RS-06, escape contra XSS) | `app.js` |
| El servidor calcula precios, envío y totales (riesgo de manipulación de totales) | `cart.service.js` |
| Errores sin detalles internos (extra) | `errorHandler.js` |
| Auditoría de dependencias en el CI (extra) | `npm audit` en `.github/workflows/ci.yml` |
| Textos siempre con `textContent` (nunca `innerHTML`) contra XSS | `public/js/dom.js` y una prueba que lo revisa |

Nota: el bloqueo de cuenta se lleva en memoria porque el diccionario no tiene columnas para guardar intentos. Si el servidor se reinicia, los bloqueos se borran. Además hay un límite por IP con `express-rate-limit` (5 fallos en 15 minutos). Los inicios de sesión correctos no cuentan.

Los requisitos de seguridad del documento llegan hasta RS-10. La auditoría de dependencias, la CSP y los errores sin detalles internos se dejaron porque ya estaban hechos.

## Frontend
- Sin frameworks: html, css y js con módulos (`type="module"`). Colores y letra de la guía visual del equipo (verde, rosa y crema con Plus Jakarta Sans).
- `public/js/api.js` es el **único** archivo que llama a la API. Guarda el token en `localStorage` por simplicidad (el riesgo es que un XSS lo lea, por eso nunca usamos `innerHTML`).
- `nav.js` arma el encabezado y el pie de todas las páginas, y el menú cambia según el rol.
- No hay scripts ni `onclick` dentro del html, porque la CSP de helmet los bloquearía. Hay una prueba que lo revisa.
- Ocultar páginas según el rol **no es la seguridad**: la seguridad real la hace el servidor (401 y 403).
- Como no hay fotos de productos, cada tarjeta muestra un dibujo de frasco hecho con SVG.

## Flujo de trabajo con Git
- `main`: versión estable. `release/final`: rama de integración de la entrega. `feature/...`, `fix/...`, `docs/...`, `chore/...` y `test/...`: una rama por cambio.
- Todo entra a `release/final` con pull request, al menos una revisión (nadie aprueba su propio PR) y "Create a merge commit". El CI (jest) corre en cada PR. Al terminar, `release/final` se une a `main`, el CI despliega y se crea la etiqueta `v1.0.0`.

## CI/CD
Archivo `.github/workflows/ci.yml`:
1. **tests:** `npm audit` de producción y jest con cobertura mínima de 90% (en cada PR a `release/**`, `develop` o `main`).
2. **e2e:** Playwright (solo si pasó el paso 1). No corre en los PR hacia `release/**` porque el frontend se arma en varios PR; sí corre en el PR de `release/final` hacia `main` y en cada push.
3. **deploy:** solo en push a `main` y solo si pasaron los dos anteriores. Pide el despliegue a Render y revisa `/api/health`.

Detalles, secrets y limitaciones del hosting en [`docs/INFRAESTRUCTURA.md`](docs/INFRAESTRUCTURA.md).

## Pendiente / fuera de alcance
- Pasarela de pago real y correos reales (están simulados).
- React: el frontend se quedó en vanilla para entregar todo funcionando.
- Separar frontend y backend en carpetas o repos distintos: se sugirió dejarlo para el siguiente semestre.
