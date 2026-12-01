import { request } from './api.js';
import { el, showMessage } from './dom.js';
import { renderNav } from './nav.js';

const form = document.getElementById('filters');
const list = document.getElementById('products');
const messages = document.getElementById('messages');
const pageInfo = document.getElementById('page-info');
const prev = document.getElementById('prev');
const next = document.getElementById('next');

let page = 1;
let totalPages = 1;

// llena un select con las categorias o las marcas que manda el servidor
async function fillSelect(selectId, path) {
  const select = document.getElementById(selectId);
  for (const item of await request(path)) {
    const option = el('option', item.name);
    option.value = item.id;
    select.append(option);
  }
}

// lee los filtros del formulario y arma la url
// solo se mandan los filtros que tienen valor
function buildQuery() {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (value.trim() !== '') params.set(key, value.trim());
  }
  params.set('page', page);
  return params.toString();
}

function renderCard(product) {
  const card = el('div', undefined, 'card');
  card.append(el('h3', product.name));
  card.append(el('div', `$${product.price.toFixed(2)}`, 'price'));
  card.append(el('div', `${product.brand.name} - ${product.category.name}`, 'small'));
  card.append(el('div', `Piel: ${product.skinTypes.join(', ')}`, 'small'));
  card.append(el('div', `Ingredientes: ${product.ingredients}`, 'small'));
  card.append(el('div', product.stock > 0 ? `Disponibles: ${product.stock}` : 'Agotado', 'small'));
  return card;
}

async function load() {
  showMessage(messages);
  try {
    const data = await request(`/api/products?${buildQuery()}`);
    totalPages = data.totalPages;
    list.replaceChildren();
    if (data.items.length === 0) {
      showMessage(messages, 'No encontramos productos con esos filtros', 'error');
    }
    data.items.forEach((product) => list.append(renderCard(product)));
    pageInfo.textContent = `Página ${data.page} de ${data.totalPages}`;
    prev.disabled = page <= 1;
    next.disabled = page >= totalPages;
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  page = 1;
  load();
});
prev.addEventListener('click', () => { page -= 1; load(); });
next.addEventListener('click', () => { page += 1; load(); });

renderNav();
fillSelect('categoryId', '/api/categories').catch(() => {});
fillSelect('brandId', '/api/brands').catch(() => {});
load();
