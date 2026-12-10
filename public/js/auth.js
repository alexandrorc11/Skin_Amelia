import { request, session } from './api.js';
import { showMessage } from './dom.js';
import { renderNav } from './nav.js';

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const messages = document.getElementById('messages');

// esto convierte un formulario en un objeto sencillo y los name de los inputs
// son los mismos campos que espera la api (email password name y phone)
const readForm = (form) => Object.fromEntries(new FormData(form));

// esto muestra una pestana y esconde la otra
function showTab(showLogin) {
  loginForm.classList.toggle('hidden', !showLogin);
  registerForm.classList.toggle('hidden', showLogin);
  tabLogin.classList.toggle('active', showLogin);
  tabRegister.classList.toggle('active', !showLogin);
}
tabLogin.addEventListener('click', () => { showMessage(messages); showTab(true); });
tabRegister.addEventListener('click', () => { showMessage(messages); showTab(false); });

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const data = await request('/api/auth/login', { method: 'POST', body: readForm(loginForm) });
    session.save(data);
    // la administradora va a su panel y el cliente a donde iba (o al catalogo)
    const next = new URLSearchParams(window.location.search).get('next');
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
    window.location.href = data.role === 'admin' ? '/admin.html' : safeNext;
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const body = readForm(registerForm);
  try {
    await request('/api/auth/register', { method: 'POST', body });
    // despues de registrarse se pasa a la pestana de entrar con el correo ya escrito
    loginForm.elements.email.value = body.email;
    registerForm.reset();
    showTab(true);
    showMessage(messages, 'Cuenta creada. Ahora puedes iniciar sesión.', 'ok');
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
});

// si en la url viene ?tab=register se abre directo la pestana de crear cuenta
const params = new URLSearchParams(window.location.search);
if (params.get('tab') === 'register') showTab(false);
// si la sesion se cerro por inactividad se le avisa (rs-03)
if (params.get('expired')) showMessage(messages, 'Tu sesión se cerró por inactividad. Vuelve a iniciar sesión.', 'error');

renderNav();
