import { request, session } from './api.js';
import { el, showMessage, money, productImage } from './dom.js';
import { renderNav, refreshCartCount } from './nav.js';

const FREE_SHIPPING_FROM = 899;
const messages = document.getElementById('messages');
const itemsBox = document.getElementById('items');
const checkoutForm = document.getElementById('checkout-form');

// cambia la cantidad o quita un producto y vuelve a dibujar con lo que responde el servidor
async function change(path, method, body) {
  try {
    render(await request(path, { method, body }));
    await refreshCartCount();
    showMessage(messages);
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

function renderItem(item) {
  const row = el('div', undefined, 'cart-item');

  const info = el('div');
  const name = el('a', item.name);
  name.href = `/product.html?id=${item.productId}`;
  const title = el('strong');
  title.append(name);
  info.append(el('div', item.brandName, 'eyebrow'), title, el('div', `${money(item.price)} c/u`, 'small muted'));
  if (!item.available) info.append(el('span', `No disponible: quedan ${item.stock} piezas`, 'pill red'));

  const qty = el('div', undefined, 'qty');
  const minus = el('button', '−');
  minus.type = 'button';
  minus.disabled = item.quantity <= 1;
  minus.addEventListener('click', () => change(`/api/cart/items/${item.productId}`, 'PUT', { quantity: item.quantity - 1 }));
  const plus = el('button', '+');
  plus.type = 'button';
  plus.addEventListener('click', () => change(`/api/cart/items/${item.productId}`, 'PUT', { quantity: item.quantity + 1 }));
  qty.append(minus, el('span', String(item.quantity), 'small'), plus);
  info.append(qty);

  const side = el('div');
  side.append(el('div', money(item.subtotal), 'price'));
  const remove = el('button', 'Quitar', 'link-button');
  remove.addEventListener('click', () => change(`/api/cart/items/${item.productId}`, 'DELETE'));
  side.append(remove);

  row.append(productImage(item.productId), info, side);
  return row;
}

function render(cart) {
  itemsBox.replaceChildren(...cart.items.map(renderItem));
  document.getElementById('empty').classList.toggle('hidden', cart.items.length > 0);
  document.getElementById('checkout-box').classList.toggle('hidden', cart.items.length === 0);
  document.getElementById('subtotal').textContent = money(cart.subtotal);
  document.getElementById('shipping').textContent = cart.shipping === 0 ? 'Gratis' : money(cart.shipping);
  document.getElementById('cart-total').textContent = money(cart.total);

  // barra que muestra cuanto falta para el envio gratis
  const missing = Math.max(0, FREE_SHIPPING_FROM - cart.subtotal);
  document.getElementById('shipping-note').textContent = missing === 0
    ? '¡Felicidades! Tienes envío gratis'
    : `Te faltan ${money(missing)} para el envío gratis`;
  document.getElementById('shipping-bar').style.width = `${Math.min(100, (cart.subtotal / FREE_SHIPPING_FROM) * 100)}%`;
}

checkoutForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const pay = document.getElementById('pay');
  pay.disabled = true;
  try {
    const order = await request('/api/orders', { method: 'POST', body: Object.fromEntries(new FormData(checkoutForm)) });
    window.location.href = `/orders.html?new=${order.id}`;
  } catch (error) {
    // si el pago se rechaza el carrito se queda igual y se puede intentar otra vez
    showMessage(messages, error.message, 'error');
    pay.disabled = false;
    render(await request('/api/cart'));
  }
});

// el carrito es solo para clientes y si no hay sesion se va al login y despues regresa aqui
if (session.role() !== 'client') {
  window.location.href = '/login.html?next=/cart.html';
} else {
  renderNav();
  request('/api/cart').then(render).catch((error) => showMessage(messages, error.message, 'error'));
}
