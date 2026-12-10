import { request, session } from './api.js';
import { el, showMessage, money, stars, productImage, skinPills } from './dom.js';
import { renderNav, addToCart } from './nav.js';

const form = document.getElementById('filters');
const list = document.getElementById('products');
const messages = document.getElementById('messages');
const pageInfo = document.getElementById('page-info');
const total = document.getElementById('total');
const prev = document.getElementById('prev');
const next = document.getElementById('next');

let page = 1;
let totalPages = 1;

// esto llena un select con las categorias o las marcas que manda el servidor
async function fillSelect(selectId, path) {
  const select = document.getElementById(selectId);
  for (const item of await request(path)) {
    const option = el('option', item.name);
    option.value = item.id;
    select.append(option);
  }
}

// esto lee los filtros del formulario y arma la url y solo se mandan los que tienen valor
function buildQuery() {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (value.trim() !== '') params.set(key, value.trim());
  }
  params.set('page', page);
  return params.toString();
}

// tarjeta de producto que usan el catalogo y los destacados
function renderCard(product) {
  const card = el('article', undefined, 'card');
  const detailUrl = `/product.html?id=${product.id}`;

  const image = el('a');
  image.href = detailUrl;
  image.append(productImage(product.id));

  const title = el('h3');
  const titleLink = el('a', product.name);
  titleLink.href = detailUrl;
  title.append(titleLink);

  card.append(
    image,
    el('div', `${product.brand.name} · ${product.category.name}`, 'eyebrow'),
    title,
    stars(product.rating, product.reviewCount),
    skinPills(product.skinTypes)
  );

  // la administradora no compra por eso no ve el boton
  const actions = el('div', undefined, 'actions');
  actions.append(el('span', money(product.price), 'price'));
  if (product.stock === 0) {
    actions.append(el('span', 'Agotado', 'pill red'));
  } else if (session.role() !== 'admin') {
    const button = el('button', 'Agregar', 'primary');
    button.addEventListener('click', async () => {
      try {
        if (await addToCart(product.id, 1)) showMessage(messages, `${product.name} se agregó a tu carrito`, 'ok');
      } catch (error) {
        showMessage(messages, error.message, 'error');
      }
    });
    actions.append(button);
  }
  card.append(actions);
  return card;
}

async function load() {
  showMessage(messages);
  try {
    const data = await request(`/api/products?${buildQuery()}`);
    totalPages = data.totalPages;
    list.replaceChildren(...data.items.map(renderCard));
    if (data.items.length === 0) {
      showMessage(messages, 'No encontramos productos con esos filtros', 'error');
    }
    total.textContent = `${data.total} productos`;
    pageInfo.textContent = `Página ${data.page} de ${data.totalPages}`;
    prev.disabled = page <= 1;
    next.disabled = page >= totalPages;
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

// destacados del inicio (hu-03) y cada lista solo se muestra si tiene productos
async function loadFeatured() {
  const data = await request('/api/products/featured');
  const sections = [['top-sellers', data.topSellers], ['top-rated', data.topRated]];
  for (const [id, products] of sections) {
    document.getElementById(id).replaceChildren(...products.map(renderCard));
    document.getElementById(`${id}-box`).classList.toggle('hidden', products.length === 0);
  }
  document.getElementById('featured').classList.toggle('hidden', !data.topSellers.length && !data.topRated.length);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  page = 1;
  load();
});
document.getElementById('clear-filters').addEventListener('click', () => {
  form.reset();
  page = 1;
  load();
});
prev.addEventListener('click', () => { page -= 1; load(); });
next.addEventListener('click', () => { page += 1; load(); });

// si se llego desde el buscador del encabezado se usa ese texto
const q = new URLSearchParams(window.location.search).get('q');
if (q) form.elements.q.value = q;

renderNav();
fillSelect('categoryId', '/api/categories').catch(() => {});
fillSelect('brandId', '/api/brands').catch(() => {});
loadFeatured().catch(() => {});
load();
