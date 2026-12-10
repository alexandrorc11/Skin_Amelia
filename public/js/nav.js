import { request, session } from './api.js';
import { el } from './dom.js';

// esto arma el encabezado (logo buscador y menu) y el pie de pagina de todas las paginas
// el menu cambia segun si hay sesion y segun el rol
function link(text, href) {
  const a = el('a', text);
  a.href = href;
  // esto marca la pagina en la que estamos
  if (window.location.pathname === href || (href === '/' && window.location.pathname === '/index.html')) {
    a.classList.add('active');
  }
  return a;
}

// numero de piezas en el carrito junto al enlace
export async function refreshCartCount() {
  const badge = document.getElementById('cart-count');
  if (!badge) return;
  try {
    const cart = await request('/api/cart');
    const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = count;
    badge.classList.toggle('hidden', count === 0);
  } catch {
    badge.classList.add('hidden');
  }
}

// lo usan el catalogo y el detalle y si no hay sesion manda al login y luego regresa
export async function addToCart(productId, quantity = 1) {
  if (!session.token()) {
    window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    return null;
  }
  const cart = await request('/api/cart/items', { method: 'POST', body: { productId, quantity } });
  await refreshCartCount();
  return cart;
}

function renderHeader() {
  const header = document.getElementById('header');
  header.replaceChildren();

  const logo = el('a', undefined, 'logo');
  logo.href = '/';
  logo.append(el('strong', 'SKIN'), el('span', 'DERMACOSMÉTICA'));

  // el buscador manda al catalogo con el texto en la url (?q=)
  const search = el('form', undefined, 'header-search');
  search.action = '/';
  const input = el('input');
  input.name = 'q';
  input.type = 'search';
  input.placeholder = 'Buscar productos, marcas o categorías';
  input.maxLength = 100;
  search.append(input);

  const nav = el('nav');
  nav.id = 'nav';
  nav.append(link('Catálogo', '/'));

  if (!session.token()) {
    nav.append(link('Entrar o registrarme', '/login.html'));
  } else if (session.role() === 'admin') {
    nav.append(link('Panel de administración', '/admin.html'));
  } else {
    const cart = link('Carrito', '/cart.html');
    const badge = el('span', '0', 'badge-count hidden');
    badge.id = 'cart-count';
    cart.append(badge);
    nav.append(cart, link('Mis pedidos', '/orders.html'));
  }

  if (session.token()) {
    const logout = el('button', 'Salir');
    logout.title = `Sesión de ${session.name() || ''}`;
    logout.addEventListener('click', () => {
      session.clear();
      window.location.href = '/';
    });
    nav.append(logout);
  }

  header.append(logo, search, nav);
}

function renderFooter() {
  const footer = document.getElementById('footer');
  if (!footer) return;
  const inner = el('div', undefined, 'footer-inner');
  inner.append(
    el('span', '© 2026 SKIN Amelia · Dermacosmética con ingredientes limpios'),
    el('span', 'Envío gratis desde $899 · Pagos seguros')
  );
  footer.replaceChildren(inner);
}

// cierre de sesion por inactividad (rs-03): si pasan 30 minutos sin usar la pagina
// se borra la sesion y se manda al login y ademas el token se vence solo en el servidor
const IDLE_MINUTES = 30;

function watchInactivity() {
  const check = () => {
    if (session.token() && session.idleMinutes() >= IDLE_MINUTES) {
      session.clear();
      window.location.href = '/login.html?expired=1';
    }
  };
  check();
  // cualquier clic tecla o scroll cuenta como actividad
  ['click', 'keydown', 'scroll'].forEach((type) => window.addEventListener(type, () => {
    if (session.token()) session.touch();
  }, { passive: true }));
  setInterval(check, 60 * 1000);
}

export function renderNav() {
  watchInactivity();
  renderHeader();
  renderFooter();
  if (session.role() === 'client') refreshCartCount();
}
