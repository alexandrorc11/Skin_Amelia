// aqui esta todo lo que habla con el servidor
// guardamos el token en localstorage porque es lo mas sencillo para el proyecto
// el riesgo es que un ataque de inyeccion de codigo podria leerlo
// por eso nunca usamos innerhtml (ver dom.js) y la csp de helmet bloquea los scripts dentro del html
const TOKEN_KEY = 'skin_token';
const ROLE_KEY = 'skin_role';
const NAME_KEY = 'skin_name';
const ACTIVITY_KEY = 'skin_last_activity';

export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  role: () => localStorage.getItem(ROLE_KEY),
  name: () => localStorage.getItem(NAME_KEY),
  save(data) {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(ROLE_KEY, data.role);
    localStorage.setItem(NAME_KEY, data.user.name);
    session.touch();
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(NAME_KEY);
    localStorage.removeItem(ACTIVITY_KEY);
  },
  // esto guarda la hora de la ultima actividad para el cierre por inactividad (rs-03)
  touch: () => localStorage.setItem(ACTIVITY_KEY, String(Date.now())),
  idleMinutes: () => (Date.now() - Number(localStorage.getItem(ACTIVITY_KEY) || Date.now())) / 60000
};

// hace la peticion y si el servidor responde con error lanza un error con su mensaje
export async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (session.token()) headers.Authorization = `Bearer ${session.token()}`;

  const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // si el token ya se vencio se borra la sesion para que la persona vuelva a entrar
    if (res.status === 401 && session.token()) session.clear();
    // si el servidor mando detalles los juntamos en un solo texto
    const details = (data.details || []).map((d) => `${d.field}: ${d.message}`).join('. ');
    throw new Error(details ? `${data.error}. ${details}` : data.error || 'Algo salió mal');
  }
  return data;
}
