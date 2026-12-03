import { session } from './api.js';
import { el } from './dom.js';

// arma el menu de arriba segun si hay sesion y segun el rol
export function renderNav() {
  const nav = document.getElementById('nav');
  nav.replaceChildren();

  const home = el('a', 'Catálogo');
  home.href = '/';
  nav.append(home);

  if (!session.token()) {
    const login = el('a', 'Entrar o registrarme');
    login.href = '/login.html';
    nav.append(login);
    return;
  }

  if (session.role() === 'admin') {
    const admin = el('a', 'Administración');
    admin.href = '/admin.html';
    nav.append(admin);
  }

  const logout = el('button', 'Salir');
  logout.addEventListener('click', () => {
    session.clear();
    window.location.href = '/';
  });
  nav.append(logout);
}
