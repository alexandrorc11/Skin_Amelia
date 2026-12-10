import { request, session } from './api.js';
import { el, showMessage, money, formatDate, STATUS_LABELS } from './dom.js';
import { renderNav } from './nav.js';

const messages = document.getElementById('messages');
const list = document.getElementById('orders');
const STEPS = ['preparacion', 'enviado', 'entregado'];
let orders = [];
let filter = '';

// barra con las tres etapas y las que ya pasaron salen en verde
function tracker(status) {
  const box = el('div', undefined, 'tracker');
  const reached = STEPS.indexOf(status);
  STEPS.forEach((step, index) => box.append(el('div', STATUS_LABELS[step], index <= reached ? 'done' : '')));
  return box;
}

function renderOrder(order) {
  const card = el('article', undefined, 'panel order-card');
  card.dataset.orderId = order.id;

  const head = el('div', undefined, 'spread');
  const title = el('div');
  title.append(el('h2', `Pedido #SK-${order.id}`), el('div', `Realizado el ${formatDate(order.date)}`, 'small muted'));
  const status = el('span', STATUS_LABELS[order.status], `pill ${order.status === 'entregado' ? 'green' : 'pink'} order-status`);
  head.append(title, status);

  const items = el('div', undefined, 'order-items');
  for (const item of order.items) {
    const box = el('div', undefined, 'order-item');
    const name = el('a', item.name);
    name.href = `/product.html?id=${item.productId}#reviews`;
    box.append(name, el('div', `Cantidad: ${item.quantity} · ${money(item.subtotal)}`, 'muted'));
    // hu-12: se puede calificar lo que ya se compro
    const rate = el('a', 'Calificar producto', 'small');
    rate.href = `/product.html?id=${item.productId}#reviews`;
    box.append(rate);
    items.append(box);
  }

  const foot = el('div', undefined, 'spread small');
  foot.append(
    el('span', `Envío a: ${order.address}`, 'muted'),
    el('strong', `Total: ${money(order.total)}${order.shipping === 0 ? ' · envío gratis' : ''}`)
  );

  card.append(head, tracker(order.status), el('div', 'Artículos', 'eyebrow'), items, el('br'), foot);
  return card;
}

function render() {
  const visible = orders.filter((order) => !filter || order.status === filter);
  list.replaceChildren(...visible.map(renderOrder));
  if (visible.length === 0) {
    // hu-10: si no hay pedidos se muestra un mensaje
    const empty = el('p', orders.length === 0 ? 'Todavía no tienes pedidos. ' : 'No hay pedidos con ese estado.', 'panel muted');
    if (orders.length === 0) {
      const link = el('a', 'Ir al catálogo');
      link.href = '/';
      empty.append(link);
    }
    list.append(empty);
  }
}

document.getElementById('status-filter').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  filter = button.dataset.status;
  document.querySelectorAll('#status-filter .chip').forEach((chip) => chip.classList.toggle('active', chip === button));
  render();
});

async function start() {
  renderNav();
  if (session.name()) document.getElementById('greeting').textContent = `Hola, ${session.name()}`;
  const newOrder = new URLSearchParams(window.location.search).get('new');
  if (newOrder) showMessage(messages, `¡Gracias! Tu pedido #SK-${newOrder} se confirmó y ya está en preparación`, 'ok');
  try {
    orders = await request('/api/orders');
    render();
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

// los pedidos son solo para clientes y si no hay sesion se va al login y despues regresa aqui
if (session.role() !== 'client') window.location.href = '/login.html?next=/orders.html';
else start();
