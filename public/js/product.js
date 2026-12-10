import { request, session } from './api.js';
import { el, showMessage, money, stars, productImage, skinPills, benefitPills } from './dom.js';
import { renderNav, addToCart } from './nav.js';

const messages = document.getElementById('messages');
const addForm = document.getElementById('add-form');
const reviewForm = document.getElementById('review-form');
const quantity = addForm.elements.quantity;

// el id del producto viene en la url: /product.html?id=5
const productId = Number(new URLSearchParams(window.location.search).get('id'));

// esto llena el detalle (hu-04) y un producto agotado no se puede agregar
function renderProduct(product) {
  document.title = `SKIN - ${product.name}`;
  document.getElementById('image').replaceChildren(productImage(product.id, 'big'));
  document.getElementById('brand').textContent = `${product.brand.name} · ${product.category.name}`;
  document.getElementById('name').textContent = product.name;
  document.getElementById('rating').replaceChildren(stars(product.rating, product.reviewCount));
  document.getElementById('price').textContent = money(product.price);
  document.getElementById('skin').replaceChildren(skinPills(product.skinTypes));
  document.getElementById('ingredients').textContent = product.ingredients;
  document.getElementById('usage').textContent = product.usage;
  document.getElementById('benefits').replaceChildren(benefitPills(product.benefits));

  const stock = document.getElementById('stock');
  stock.replaceChildren(product.stock > 0
    ? el('span', `En existencia: ${product.stock} piezas`, 'pill green')
    : el('span', 'Agotado', 'pill red'));

  quantity.max = Math.max(1, Math.min(99, product.stock));
  // la administradora no compra y un producto agotado tampoco se puede agregar
  addForm.classList.toggle('hidden', product.stock === 0 || session.role() === 'admin');
  document.getElementById('detail').classList.remove('hidden');
}

// resenas con su promedio (hu-13)
async function loadReviews() {
  const data = await request(`/api/products/${productId}/reviews`);
  document.getElementById('average').textContent = data.average === null
    ? 'Sin calificaciones todavía'
    : `${data.average.toFixed(1)} de 5 · ${data.count} reseñas`;

  const list = document.getElementById('review-list');
  list.replaceChildren(...data.items.map((review) => {
    const box = el('div', undefined, 'review');
    const head = el('div', undefined, 'spread');
    head.append(el('strong', review.clientName));
    box.append(head, stars(review.rating));
    if (review.comment) box.append(el('p', review.comment));
    return box;
  }));
  // solo las clientas ven el formulario y el servidor revisa que lo hayan comprado
  reviewForm.classList.toggle('hidden', session.role() !== 'client');
  document.getElementById('reviews').classList.remove('hidden');
}

document.getElementById('minus').addEventListener('click', () => {
  quantity.value = Math.max(1, Number(quantity.value) - 1);
});
document.getElementById('plus').addEventListener('click', () => {
  quantity.value = Math.min(Number(quantity.max), Number(quantity.value) + 1);
});

addForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    if (await addToCart(productId, Number(quantity.value))) {
      showMessage(messages, 'Producto agregado a tu carrito', 'ok');
    }
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
});

reviewForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const body = { rating: Number(reviewForm.elements.rating.value) };
  const comment = reviewForm.elements.comment.value.trim();
  if (comment) body.comment = comment;
  try {
    await request(`/api/products/${productId}/reviews`, { method: 'POST', body });
    reviewForm.reset();
    showMessage(messages, 'Gracias. Tu reseña se publicó', 'ok');
    await loadReviews();
    renderProduct(await request(`/api/products/${productId}`));
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
});

async function start() {
  renderNav();
  if (!Number.isInteger(productId) || productId <= 0) {
    showMessage(messages, 'Producto no encontrado', 'error');
    return;
  }
  try {
    renderProduct(await request(`/api/products/${productId}`));
    await loadReviews();
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

start();
