import { request, session } from './api.js';
import { showMessage } from './dom.js';
import { renderNav } from './nav.js';

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const messages = document.getElementById('messages');

// convierte un formulario en un objeto simple. los name de los inputs
// son los mismos campos que espera la api (email password name phone)
const readForm = (form) => Object.fromEntries(new FormData(form));

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const data = await request('/api/auth/login', { method: 'POST', body: readForm(loginForm) });
    session.save(data);
    // la administradora va a su panel y el cliente al catalogo
    window.location.href = data.role === 'admin' ? '/admin.html' : '/';
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const body = readForm(registerForm);
  // el telefono es opcional. si esta vacio no se manda
  if (!body.phone) delete body.phone;
  try {
    await request('/api/auth/register', { method: 'POST', body });
    registerForm.reset();
    showMessage(messages, 'Cuenta creada. Ahora puedes iniciar sesión.', 'ok');
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
});

renderNav();
