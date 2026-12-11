# Infraestructura y despliegue

## 1. Resumen
Skin Amelia es **un solo servicio Node**: sirve la API (`/api/...`) y el frontend vanilla (carpeta `public/`).
La base de datos es un archivo SQLite dentro del mismo servicio. No hay servidor de base de datos aparte.

**URL desplegada:** `https://skin-amelia.onrender.com`

## 2. Componentes
```mermaid
flowchart LR
  P[Persona usuaria<br/>navegador] -->|HTTPS| R[Render<br/>servicio web Node]
  R --> F[public/<br/>html css js]
  R --> A[API express<br/>/api]
  A --> D[(SQLite<br/>archivo)]
  G[GitHub Actions] -->|deploy hook| R
```

| Componente | Qué es | Por qué |
|---|---|---|
| Render (servicio web) | Donde corre `npm start` | Despliega desde GitHub, da HTTPS gratis y tiene plan gratis para el curso. |
| Node 22 | Runtime | Lo mismo que usamos en local y en CI. Se fija con `NODE_VERSION`. |
| SQLite | Base de datos en un archivo | No hay que contratar ni configurar otro servidor. |
| GitHub Actions | CI/CD | Corre las pruebas y pide el despliegue. Ya está en el repo. |

## 3. Variables de entorno en producción
Se configuran en el panel de Render (**Environment**). **Nunca** van en el código ni en git.

| Variable | Valor | Nota |
|---|---|---|
| `NODE_ENV` | `production` | Exige que `JWT_SECRET` tenga 32 caracteres o más. |
| `JWT_SECRET` | Render la genera (`generateValue`) | **Crítica**: si falta, la app no arranca. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Se escriben a mano | Crean la administradora inicial al arrancar. Usar una contraseña distinta a la de local. |
| `SEED_DEMO` | `true` | Carga productos de ejemplo si la base está vacía (ver sección 6). |
| `DB_PATH` | Solo con disco: `/data/skin_amelia.db` | Sin disco se usa la ruta por defecto. |
| `PORT` | La pone Render | La app ya la lee. |

## 4. Cómo desplegar la primera vez (una persona)
Se hace cuando todo el código ya está en `main` (después del PR `develop` → `main`).

1. Entrar a [render.com](https://render.com) con la cuenta de GitHub y elegir **New → Blueprint**.
2. Escoger el repositorio. Render lee `render.yaml` y propone el servicio `skin-amelia`.
3. Escribir `ADMIN_EMAIL` y `ADMIN_PASSWORD` cuando los pida y crear el servicio.
4. Cuando termine el primer despliegue, copiar la URL (`https://skin-amelia-xxxx.onrender.com`) y pegarla en este archivo y en el README.
5. Comprobar `https://TU-URL/api/health`: debe responder `{"status":"ok"}`.
6. Entrar a `/login.html` con la administradora y crear un producto de prueba.

## 5. CD: cómo se despliega después
`render.yaml` tiene `autoDeploy: false`: **Render no despliega solo**. El despliegue lo pide GitHub Actions, y únicamente si pasaron las pruebas. Si todavía no existen los secrets, el job `deploy` se salta con una advertencia en lugar de ponerse rojo.

```
push a main ─▶ tests (jest) ─▶ e2e (playwright) ─▶ deploy ─▶ revisar /api/health
                  │ si falla algo, el deploy NO se ejecuta
```

Configuración que se hace **una vez** (en GitHub: Settings → Secrets and variables → Actions):

| Secret | De dónde sale |
|---|---|
| `RENDER_DEPLOY_HOOK_URL` | Render → el servicio → Settings → **Deploy Hook** (copiar la URL). |
| `APP_URL` | La URL pública del servicio, sin `/` al final. |

El deploy hook es una URL secreta: quien la tenga puede forzar un despliegue. Solo va en secrets, nunca en el código.

Recomendado en GitHub: Settings → Branches → proteger `main` y `develop` exigiendo que pase el CI antes de unir un PR.

## 6. Limitaciones que hay que conocer
- **Plan gratis de Render:** el sistema de archivos es temporal. Cada reinicio o redeploy **borra la base SQLite**. Además el servicio se duerme tras 15 minutos sin tráfico y la primera visita tarda en despertar.
- **Por qué `SEED_DEMO=true`:** como la base empieza vacía, al arrancar se vuelve a crear la administradora y se cargan productos de ejemplo. Sirve para la demo, pero **los clientes, pedidos, reseñas y productos nuevos se pierden** en cada reinicio. Para la defensa conviene hacer la compra de demostración el mismo día y abrir la URL unos minutos antes para despertar el servicio.
- **Para conservar datos:** usar un plan de paga con disco persistente (se activa en `render.yaml`, ver comentarios). Solo se puede una instancia con disco.
- **La revisión de salud del CD puede pasar antes de terminar el redeploy:** el deploy hook solo *pide* el despliegue y la versión anterior sigue respondiendo un rato. Para esta etapa es suficiente.

## 7. Cómo regresar a una versión anterior (rollback)
En Render: el servicio → **Events/Deploys** → elegir un despliegue anterior → **Rollback**. En git: `git revert` del commit malo en `main` y el pipeline vuelve a desplegar.

## 8. Entornos
| | Local | CI | Producción |
|---|---|---|---|
| Cómo corre | `npm start` | `npm audit`, `npm run test:cov` (mínimo 90%) y `npm run test:e2e` | Render |
| Base de datos | `./data/skin_amelia.db` | memoria (jest) o `data/e2e.db` (e2e) | archivo en Render |
| Variables | archivo `.env` | falsas dentro de `tests/setup-env.js` y `e2e/playwright.config.js` | panel de Render |

## 9. Checklist para la entrega final (v1.0.0)
- [ ] URL desplegada pegada arriba y en el README
- [ ] `/api/health` responde 200 en la URL
- [ ] Secrets `RENDER_DEPLOY_HOOK_URL` y `APP_URL` configurados en GitHub
- [ ] Un push a `main` muestra los tres jobs (tests, e2e, deploy) en verde en la pestaña Actions
- [ ] Ramas `main` y `develop` protegidas
- [ ] En la URL: comprar con la tarjeta 4242 4242 4242 4242, ver el pedido en el panel y cambiar su estado
- [ ] Etiqueta `v1.0.0` creada en `main`
