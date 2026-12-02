# Skin Amelia (Sprint 2 corregido + Sprint 3)

Tienda en línea de skincare. La app es **un solo servidor Node**: la API vive en `/api/...` y el frontend (html, css y js sin frameworks) se sirve desde la carpeta `public/`. Así solo hay una cosa que desplegar.

- **Sprint 2 (corregido):** registro e inicio de sesión, catálogo con búsqueda y filtros, y administración de productos, categorías y marcas.
- **Sprint 3:** frontend vanilla integrado, prueba E2E inicial (Playwright), despliegue en Render, infraestructura documentada y CI/CD con GitHub Actions.

**URL desplegada:** `https://__PEGAR_AQUI_LA_URL__.onrender.com` (se llena después del primer despliegue, ver `docs/INFRAESTRUCTURA.md`)

## Requisitos
- Node.js 20 o más nuevo

## Instalación
```bash
npm install
cp .env.example .env     # en windows: copy .env.example .env
```
Abre `.env` y llena lo que falta:
- `JWT_SECRET`: llave para firmar tokens. Se genera con `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_EMAIL` y `ADMIN_PASSWORD`: con esto se crea la administradora al arrancar (si no los llenas, simplemente no se crea)
- `SEED_DEMO=true` (opcional): carga productos de ejemplo al arrancar si la base está vacía

Si falta `JWT_SECRET` la app **no arranca** (ver "Variables de entorno"). El archivo `.env` está en `.gitignore` y nunca se sube.

## Ejecutar
```bash
npm start                         # servidor en http://localhost:3000
npm run seed                      # opcional: carga productos de ejemplo
npm test                          # pruebas con jest
npm run test:cov                  # pruebas con cobertura
npx playwright install chromium   # solo la primera vez
npm run test:e2e                  # prueba e2e en un navegador real
```
Páginas: `/` catálogo, `/login.html` entrar o registrarse, `/admin.html` panel de la administradora.

## Endpoints
| Método | Ruta | Acceso | Historia |
|---|---|---|---|
| GET | `/api/health` | Público | base |
| POST | `/api/auth/register` | Público | HU-01 |
| POST | `/api/auth/login` | Público | HU-02 |
| GET | `/api/auth/profile` | Con sesión | HU-02 |
| GET | `/api/products` | Público | HU-03, HU-05, HU-06 |
| GET | `/api/products/:id` | Público | HU-04 |
| GET | `/api/categories` y `/api/brands` | Público | HU-17 |
| GET / POST | `/api/admin/products` | Administradora | HU-14 |
| PUT | `/api/admin/products/:id` | Administradora | HU-15 |
| PATCH | `/api/admin/products/:id/status` | Administradora | HU-16 |
| POST / PUT | `/api/admin/categories(/:id)` y `/api/admin/brands(/:id)` | Administradora | HU-17 |

Filtros de `GET /api/products`: `q`, `skinType`, `categoryId`, `brandId`, `minPrice`, `maxPrice`, `page`, `limit`.
Códigos usados: 200, 201, 400 (datos no válidos), 401 (sin sesión o token malo), 403 (sin permiso), 404, 409 (repetido), 413, 429 (demasiadas solicitudes) y 500.

## Cómo coincide con los diagramas
La base de datos usa **los mismos nombres del diagrama entidad-relación** (en español). El código JavaScript está en inglés y la traducción se hace en un solo lugar: los `models`, con `AS` en las consultas SQL. Así el resto del código nunca ve nombres en español.

| Diagrama (tabla.columna) | Código |
|---|---|
| `Cliente.idCliente / nombre / correo / telefono / contrasena` | `id / name / email / phone / passwordHash` (`client.model.js`) |
| `Administrador.idAdmin / nombre / correo / contrasena` | `id / name / email / passwordHash` (`admin.model.js`) |
| `Categoria.idCategoria / nombre` | `id / name` (`category.model.js`) |
| `Marca.idMarca / nombre` | `id / name` (`brand.model.js`) |
| `Producto.idProducto / nombre / precio / ingredientes / tipoPielRecomendado / stock` | `id / name / price / ingredients / skinTypes / stock` |
| `Producto.fk_idCategoria / fk_idMarca` | `categoryId / brandId` |
| Diagrama de clases: `registrarCliente()`, `iniciarSesion()` | `registerClient()`, `login()` en `auth.service.js` |
| `registrarProducto()`, `actualizarProducto()` | `create()`, `update()` en `product.service.js` |
| `registrarCategoria()`, `registrarMarca()` | `create()` en `category.controller.js` y `brand.controller.js` |
| `gestionarCatalogo()` del Administrador | todas las rutas bajo `/api/admin` |

Diferencias que quedan y hay que reflejar en el Word:
- `Producto.activo` (0 o 1) **no está en el diagrama**. Se usa para dar de baja sin borrar (HU-16). Hay que agregarlo al diagrama ER y al de clases.
- `Cliente.contrasena` y `Administrador.contrasena` guardan el **hash** de bcrypt, nunca la contraseña real.
- Carrito, Pedido, Pago, Reseña, DetalleCarrito y DetallePedido todavía no existen en la base. Se crean en los siguientes sprints.

## Organización del código
```
src/
  routes/        qué URL existe, quién puede entrar y qué se valida
  middlewares/   sesión, rol, validación, límites de solicitudes y errores
  controllers/   reciben la petición y arman la respuesta
  services/      reglas de negocio (login, revisar categoría y marca, etc.)
  models/        consultas a la base de datos
  validators/    esquemas que dicen qué datos se aceptan
  config/        variables de entorno, conexión, tablas y datos de ejemplo
public/          frontend vanilla (html, css y js)
tests/           pruebas de integración con jest
e2e/            prueba E2E con playwright
docs/            infraestructura y despliegue
```
Solo hay `service` donde hay reglas de negocio (auth y productos). Categorías y marcas no tienen reglas, así que su controller usa el model directo.

## Variables de entorno
La app truena al arrancar **solo si falta `JWT_SECRET`**, porque sin esa llave no se pueden firmar tokens y quedaría insegura. Todas las demás tienen un valor por defecto seguro.

| Variable | ¿Crítica? | Qué pasa si falta |
|---|---|---|
| `JWT_SECRET` | **Sí** | La app **no arranca** (error claro). En producción además debe tener 32 caracteres o más. |
| `PORT`, `DB_PATH`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, límites | No | Usan un valor por defecto. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | No | Solo no se crea la administradora inicial. |
| `SEED_DEMO` | No | Si no es `true`, no se cargan productos de ejemplo. |

En `.env.example` los datos que no son sensibles tienen valor de ejemplo, y los sensibles (`JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) solo traen comentarios. Está probado en `tests/env.test.js`.

## Por qué usamos cada librería
| Librería | Para qué | Por qué esa y no otra |
|---|---|---|
| express | Servidor HTTP, rutas y archivos del frontend | Es el framework más usado para APIs en Node y la versión 5 manda los errores de funciones `async` al manejador de errores sin código extra |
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
| Contraseñas con hash (bcrypt) y reglas mínimas | `auth.service.js`, `auth.validator.js` |
| Token firmado, con vencimiento y solo HS256 | `auth.service.js`, `authenticate.js` |
| Acceso por rol (cliente o administradora) | `authenticate.js`, `admin.routes.js` |
| Validar todo en el servidor y rechazar campos desconocidos | `validate.js`, `validators/` |
| Consultas con `?` para evitar inyección SQL | `models/` |
| Límite de solicitudes general y límite de intentos fallidos de login | `rateLimiters.js` |
| Secretos en variables de entorno | `env.js`, `.gitignore` |
| Cabeceras de seguridad (incluye CSP) y CORS cerrado | `app.js` |
| Textos siempre con `textContent` (nunca `innerHTML`) contra XSS | `public/js/dom.js` |
| Mensajes de error sin detalles internos | `errorHandler.js` |

Nota: se quitó el bloqueo de cuenta tras 5 intentos fallidos. Ese bloqueo necesitaba columnas que no están en el diagrama. La protección contra fuerza bruta la hace el límite de intentos fallidos del login (`express-rate-limit`): después de 5 fallos desde la misma IP se bloquea un rato. Los inicios de sesión correctos no cuentan.

## Flujo de trabajo con Git
- `main`: versión estable. `release/sprint-3`: rama de integración del sprint 3. `feature/...`, `fix/...`, `docs/...`, `chore/...` y `test/...`: una rama por cambio.
- Todo entra a `release/sprint-3` con pull request (plantilla en `.github/pull_request_template.md`), al menos una revisión (nadie aprueba su propio PR) y se fusiona con "Create a merge commit". Al terminar el sprint, `release/sprint-3` se une a `main`.
- Mensajes de commit claros: `fix(auth): cambiar nombres a ingles`.

## Frontend vanilla (sprint 3)
- Sin frameworks: html, css y js con módulos (`type="module"`). React empieza después de esta revisión.
- `public/js/api.js` es el **único** archivo que llama a la API. Guarda el token en `localStorage` por simplicidad (el riesgo es que un XSS lo lea, por eso nunca usamos `innerHTML`).
- No hay scripts ni `onclick` dentro del html, porque la política de seguridad de helmet (CSP) los bloquearía. Hay una prueba que lo revisa.
- Los `name` de los campos de los formularios son los mismos nombres que espera la API (`email`, `password`, `skinType`, `categoryId`...), así no hay que traducir nada.
- El panel `/admin.html` se oculta si no eres administradora, **pero la seguridad real la hace el servidor** (401 y 403).

## Prueba E2E (sprint 3)
- **Qué es:** una prueba que abre un navegador real (Chromium) y usa la app como una persona. Las pruebas de jest llaman a la API; esta comprueba que el frontend y la API funcionan **juntos**.
- **Por qué Playwright:** instala y controla su propio navegador, arranca el servidor solo y espera a que los elementos aparezcan, así la prueba no falla por tiempos.
- **Qué prueba:** (1) la administradora entra y crea categoría, marca y producto; (2) una visitante busca y filtra sin sesión; (3) una cliente se registra, entra y no puede ver el panel de administración.
- **Cómo se aísla:** usa su propia base (`data/e2e.db`) que se borra al arrancar y variables falsas, así que no toca los datos de desarrollo.
- Está en `e2e/` y jest no la corre (jest solo busca en `tests/`).

## CI/CD
Archivo `.github/workflows/ci.yml`:
1. **tests:** jest con cobertura (en cada PR y en cada push a `develop` o `main`).
2. **e2e:** Playwright (solo si pasó el paso 1).
3. **deploy:** solo en push a `main` y solo si pasaron los dos anteriores. Pide el despliegue a Render y revisa `/api/health`.

Detalles, secrets y limitaciones del hosting en [`docs/INFRAESTRUCTURA.md`](docs/INFRAESTRUCTURA.md).

## Pendiente
Carrito, pedidos, pagos, reseñas, React y ampliación de la prueba E2E (sprint 4 en adelante).
