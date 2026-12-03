// aqui vive todo lo que habla con el servidor
// guardamos el token en localstorage porque es lo mas simple para este sprint
// el riesgo es que un ataque de inyeccion de codigo podria leerlo
// por eso nunca usamos innerhtml (ver dom.js)
const TOKEN_KEY = 'skin_token';
const ROLE_KEY = 'skin_role';

export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  role: () => localStorage.getItem(ROLE_KEY),
  save(data) {
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(ROLE_KEY, data.role);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
  }
};

// hace la peticion y si el servidor responde con error lanza un error con su mensaje
export async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (session.token()) headers.Authorization = `Bearer ${session.token()}`;

  const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // si el servidor mando detalles de validacion los juntamos en un solo texto
    const details = (data.details || []).map((d) => `${d.field}: ${d.message}`).join('. ');
    throw new Error(details ? `${data.error}. ${details}` : data.error || 'Algo salió mal');
  }
  return data;
}
