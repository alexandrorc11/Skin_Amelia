# Skin Amelia (Sprint 2 corregido + Sprint 3)

Tienda en línea de skincare. La app es **un solo servidor Node**: la API vive en `/api/...` y el frontend
(html, css y js vanilla) se sirve desde la carpeta `public/`. Así no hay que desplegar dos cosas.

## Qué incluye
- **Sprint 2 (corregido):** registro e inicio de sesión, catálogo con filtros, administración de productos, categorías y marcas.
- **Sprint 3:** frontend vanilla integrado, prueba E2E inicial (Playwright), despliegue en Render, infraestructura documentada y CI/CD con GitHub Actions.

**URL desplegada:** `https://__PEGAR_AQUI_LA_URL__.onrender.com`  (se llena después del primer despliegue, ver `docs/INFRAESTRUCTURA.md`)

## Cómo correrlo
```bash
npm install
cp .env.example .env      # en Windows: copy .env.example .env
```
Llena `.env` (mira los ejemplos en los comentarios). La única variable **crítica** es `JWT_SECRET`.
```bash
npm start                 # http://localhost:3000
npm run seed              # opcional: productos de ejemplo
npm test                  # pruebas con jest
npm run test:cov          # pruebas con reporte de cobertura
npx playwright install chromium   # solo la primera vez
npm run test:e2e          # prueba e2e en un navegador real
```
Páginas: `/` catálogo, `/login.html` entrar o registrarse, `/admin.html` panel de la administradora.

## Variable crítica (la app truena sin ella)
| Variable | ¿Crítica? | Qué pasa si falta |
|---|---|---|
| `JWT_SECRET` | **Sí** | La app **no arranca** (error claro). Sin esta llave no se pueden firmar tokens de forma segura. En producción además debe tener 32 caracteres o más. |
| `PORT`, `DB_PATH`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, límites | No | Usan un valor por defecto seguro. |
| `ADMIN_CORREO`, `ADMIN_CONTRASENA` | No | Solo no se crea la administradora inicial. |
| `SEED_DEMO` | No | Si es `true` carga productos de ejemplo cuando la base está vacía. |

Se probó en `tests/env.test.js`.

## Código del proyecto vs diagrama
Los nombres de **tablas, columnas y campos del JSON** son los del diagrama ER/UML (`Producto`, `tipoPielRecomendado`, `idCategoria`...).
Todo lo demás (funciones, archivos, variables) está en inglés y los mensajes para la persona usuaria van en español sencillo.

| Entidad del diagrama | Tabla | Estado |
|---|---|---|
| Cliente (`idCliente, nombre, correo, telefono, contrasena`) | `Cliente` | Hecha |
| Administrador (`idAdmin, nombre, correo, contrasena`) | `Administrador` | Hecha |
| Categoria, Marca | `Categoria`, `Marca` | Hechas |
| Producto (`idProducto, nombre, precio, ingredientes, tipoPielRecomendado, stock, fk_idCategoria, fk_idMarca`) | `Producto` | Hecha |
| Carrito, DetalleCarrito, Pedido, DetallePedido, Pago, Resena | — | Siguientes sprints |

**Diferencias con el diagrama (hay que actualizar el Word):**
1. `Producto.activo`: columna extra para dar de baja un producto (HU-16). Agregarla al diagrama.
2. `contrasena` guarda el **hash** de bcrypt, no la contraseña.
3. Quitamos del código los campos `beneficios`, `modoUso`, `stockMinimo` y el bloqueo de cuenta por intentos, porque **no están en el diagrama** y complicaban todo.
   El control de intentos fallidos (RS-07) ahora lo hace el limitador de login por IP.
4. `tipoPielRecomendado` es un solo valor (`seca`, `grasa`, `mixta`, `normal`, `sensible` o `todas`), como en el diagrama (un VARCHAR).

## Endpoints
| Método | Ruta | Acceso | Historia |
|---|---|---|---|
| POST | `/api/auth/register` | Público | HU-01 |
| POST | `/api/auth/login` | Público | HU-02 |
| GET | `/api/auth/profile` | Con sesión | HU-02 |
| GET | `/api/products` | Público | HU-03, HU-05, HU-06 |
| GET | `/api/products/:id` | Público | HU-04 |
| GET | `/api/categories`, `/api/brands` | Público | HU-17 |
| GET, POST | `/api/admin/products` | Administradora | HU-14 |
| PUT | `/api/admin/products/:id` | Administradora | HU-15 |
| PATCH | `/api/admin/products/:id/status` | Administradora | HU-16 |
| POST, PUT | `/api/admin/categories(/:id)`, `/api/admin/brands(/:id)` | Administradora | HU-17 |

Filtros de `GET /api/products`: `q`, `tipoPiel`, `idCategoria`, `idMarca`, `precioMin`, `precioMax`, `page`, `limit`.
Códigos: 200, 201, 400 (datos inválidos), 401 (sin sesión), 403 (sin permiso), 404, 409 (repetido), 413, 429 (demasiados intentos), 500.

## Organización del código
```
src/
  routes/        qué URL existe y qué middlewares pasa antes
  middlewares/   auth, validación, límites de intentos, errores
  controllers/   reciben la petición y responden (no tocan la base)
  services/      reglas del negocio (login, revisar categoría y marca)
  models/        consultas a la base de datos
  validators/    esquemas de zod (nuestros DTO)
  config/        variables de entorno, conexión y esquema sql
public/          frontend vanilla (html, css, js)
tests/           pruebas con jest
```
Cada capa hace una sola cosa: si algo falla, sabemos en qué archivo buscar.

## ¿Por qué usamos cada librería? (justificación)
| Librería | Para qué | Por qué esta y no otra |
|---|---|---|
| **express 5** | Servidor y rutas | Es lo visto en clase y la más usada. La versión 5 manda sola los errores de funciones `async` al manejador, así que no necesitamos `try/catch` en cada controlador. |
| **zod** | Validar lo que manda el usuario (**nuestros DTO**) | Un DTO es la forma que debe tener un dato que entra. Con zod cada esquema describe esa forma, limpia el dato (`trim`, minúsculas, números) y rechaza campos extra (`strict`). *express-validator* funciona por cadenas de middlewares y mezcla reglas y rutas; *joi* es parecido a zod pero zod trae mejores mensajes y no necesita más cosas. Escogimos uno solo para no duplicar. |
| **better-sqlite3** | Base de datos | SQLite es un archivo: no hay que instalar ni pagar un servidor de base de datos y los datos persisten. Es síncrona, lo que hace el código más fácil de leer. Las consultas usan `?` (parámetros) contra inyección SQL. |
| **bcryptjs** | Hash de contraseñas | Nunca se guarda la contraseña real. Es lenta a propósito, lo que frena ataques de fuerza bruta. Versión en js puro: se instala igual en Windows, Mac y en CI. |
| **jsonwebtoken** | Token de sesión (JWT) | El servidor no guarda sesiones: el token lleva el rol y el id y expira solo. Fijamos el algoritmo `HS256` para rechazar tokens sin firma. |
| **helmet** | Cabeceras de seguridad | Una línea activa varias protecciones (CSP, no adivinar el framework, etc.). |
| **cors** | Controlar quién puede llamar la API desde otro origen | Por defecto no se permite ningún origen extra. |
| **express-rate-limit** | Limitar solicitudes | Evita fuerza bruta en el login (RS-07) y abuso general. |
| **dotenv** | Leer `.env` | Los secretos no van en el código ni en git. |
| **jest** | Pruebas automáticas | Ver abajo. |
| **supertest** | Hacer peticiones HTTP en las pruebas | Prueba la app completa sin abrir un puerto. |

### ¿Por qué jest? (motivo y explicación)
- **Motivo:** el sprint 2 pide pruebas de integración y el CI las corre en cada pull request. Con jest, si alguien rompe el login o un permiso, el PR se pone rojo antes de llegar a `develop`.
- **Explicación:** jest trae todo junto (correr pruebas, `expect`, cobertura y *mocks*). No hay que instalar otras cosas. Usamos **supertest** para llamar a los endpoints y una base **en memoria** para que cada prueba empiece limpia y sea rápida. Probamos tres tipos de caso: que funcione (200/201), datos malos (400) y acceso prohibido (401/403).
- **Por qué no mocha o vitest:** mocha necesita agregar librerías de aserciones y cobertura; vitest está pensado para proyectos con Vite. Jest es lo más directo para Node + Express.

### ¿Por qué usamos factory method? (y no otra forma)
Un factory method es una función que **construye objetos parecidos** a partir de parámetros. Lo usamos en 4 lugares:

| Dónde | Qué construye | Por qué factory |
|---|---|---|
| `models/account.model.js` | Modelo de `Cliente` y de `Administrador` | Las dos tablas necesitan las mismas consultas y solo cambian la tabla y el id. |
| `models/lookup.model.js` | Modelo de `Categoria` y de `Marca` | Son tablas iguales (id y nombre único). |
| `controllers/lookup.controller.js` | Controlador de categorías y de marcas | Misma lógica, distinto modelo. |
| `app.js` (`createApp`) | La app de express | Las pruebas pueden crear apps con límites bajos sin tocar variables de entorno. |

**Alternativas que descartamos:** copiar y pegar el código (si hay un error hay que arreglarlo en dos lugares); clases con herencia (más conceptos para explicar sin ganar nada con solo dos tablas); un solo modelo con un `if` por tabla (se llena de condiciones). La función factory es lo más corto y fácil de entender.

## Frontend vanilla (sprint 3)
- Sin frameworks: html, css y js con módulos (`type="module"`). React empieza después de esta revisión.
- `public/js/api.js` es el **único** archivo que llama a la API. Guarda el token en `localStorage` por simplicidad.
- Siempre se usa `textContent` y nunca `innerHTML`, para que un nombre de producto con código raro no pueda ejecutarse (XSS).
- No hay scripts ni `onclick` dentro del html, porque la política de seguridad de helmet (CSP) los bloquearía. Hay una prueba que lo revisa.
- El panel `/admin.html` se oculta si no eres administradora, **pero la seguridad real la hace el servidor** (401/403).

## Prueba E2E (sprint 3)
- **Qué es:** una prueba que abre un navegador real (Chromium) y usa la app como una persona. Las pruebas de jest llaman a la API; esta comprueba que el frontend y la API funcionan **juntos**.
- **Por qué Playwright:** instala y controla su propio navegador, arranca el servidor solo (`webServer`) y espera a que los elementos aparezcan, así la prueba no falla por tiempos.
- **Qué prueba:** (1) la administradora entra y crea categoría, marca y producto; (2) una visitante busca y filtra sin sesión; (3) una cliente se registra, entra y no puede ver el panel de administración.
- **Cómo se aísla:** usa su propia base (`data/e2e.db`) que se borra al arrancar y variables falsas, así que no toca los datos de desarrollo.
- Está en la carpeta `e2e/` y jest no la corre (jest solo busca en `tests/`).

## CI/CD
Archivo `.github/workflows/ci.yml`:
1. **tests:** jest con cobertura (en cada PR y push a `develop` o `main`).
2. **e2e:** Playwright (solo si pasó el paso 1).
3. **deploy:** solo en push a `main` y solo si pasaron los dos anteriores. Pide el despliegue a Render y revisa `/api/health`.

Detalles, secrets y limitaciones del hosting en [`docs/INFRAESTRUCTURA.md`](docs/INFRAESTRUCTURA.md).

## Controles de seguridad
| Control | Dónde |
|---|---|
| Hash de contraseñas y política mínima (RS-01, RS-02) | `services/auth.service.js`, `validators/auth.validator.js` |
| Token firmado con expiración y algoritmo fijo (RS-03) | `services/auth.service.js`, `middlewares/auth.js` |
| Acceso por rol (RS-04) | `middlewares/auth.js`, `routes/admin.routes.js` |
| Validación en servidor y rechazo de campos extra (RS-06) | `middlewares/validate.js`, `validators/` |
| Consultas parametrizadas (RS-06) | `models/` |
| Límite de intentos fallidos y de solicitudes (RS-07) | `middlewares/rateLimiters.js` |
| Secretos en variables de entorno (RS-11) | `config/env.js`, `.gitignore` |
| Cabeceras de seguridad y CORS (RS-12) | `app.js` |
| Errores genéricos sin detalles internos (RS-14) | `middlewares/errorHandler.js` |

## Flujo con Git
- `main` estable, `develop` integración, `feature/HU-XX-nombre` una rama por historia.
- Todo entra por pull request con la plantilla de `.github/` y al menos una revisión.
- Commits claros: `feat(catalogo): agregar filtro por tipo de piel`.
