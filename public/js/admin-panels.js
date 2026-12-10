import { request } from './api.js';
import { el, showMessage, money, formatDate, STATUS_LABELS } from './dom.js';

// secciones de reportes inventario y pedidos del panel
// la seccion del catalogo esta en admin.js
const messages = document.getElementById('messages');

function kpi(label, value, note) {
  const box = el('div', undefined, 'kpi');
  box.append(el('div', label, 'eyebrow'), el('div', value, 'value'));
  if (note) box.append(el('div', note, 'small muted'));
  return box;
}

// fecha en formato aaaa-mm-dd para los campos de tipo date (en utc igual que la base)
const isoDate = (date) => date.toISOString().slice(0, 10);

// aqui empieza la seccion de reportes (cu-13)
const reportForm = document.getElementById('report-form');

export async function loadReports() {
  // la primera vez se usan los ultimos 30 dias
  if (!reportForm.elements.from.value) {
    reportForm.elements.from.value = isoDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
    reportForm.elements.to.value = isoDate(new Date());
  }
  const params = new URLSearchParams(new FormData(reportForm));
  try {
    const [report, inventory] = await Promise.all([
      request(`/api/admin/reports/sales?${params}`),
      request('/api/admin/inventory')
    ]);
    document.getElementById('report-kpis').replaceChildren(
      kpi('Ventas totales', money(report.totalSales), `Del ${report.from} al ${report.to}`),
      kpi('Pedidos pagados', String(report.orders)),
      kpi('Ticket promedio', money(report.averageTicket)),
      kpi('Bajo inventario', String(inventory.lowStockCount), `Con ${inventory.lowStockLimit} piezas o menos`)
    );

    const rows = document.getElementById('top-rows');
    if (report.topProducts.length === 0) {
      // cu-13: si no hay datos en el periodo se muestra un mensaje
      const cell = el('td', 'No hay ventas en este periodo', 'muted');
      cell.colSpan = 5;
      const row = el('tr');
      row.append(cell);
      rows.replaceChildren(row);
      return;
    }
    // la barra compara las unidades contra el primer lugar
    const max = report.topProducts[0].units;
    rows.replaceChildren(...report.topProducts.map((product, index) => {
      const row = el('tr');
      const bar = el('div', undefined, 'bar');
      bar.style.width = `${Math.round((product.units / max) * 100)}%`;
      const barCell = el('td', undefined, 'bar-cell');
      barCell.append(bar);
      row.append(el('td', String(index + 1).padStart(2, '0')), el('td', product.name),
        el('td', `${product.units} ${product.units === 1 ? 'unidad' : 'unidades'}`), el('td', money(product.revenue)), barCell);
      return row;
    }));
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

reportForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadReports();
});

// aqui empieza la seccion de inventario (cu-11)
function stockPill(item) {
  if (item.stock === 0) return el('span', 'Agotado', 'pill red');
  if (item.lowStock) return el('span', 'Bajo stock', 'pill pink');
  return el('span', 'Saludable', 'pill green');
}

export async function loadInventory() {
  try {
    const data = await request('/api/admin/inventory');
    const units = data.items.reduce((sum, item) => sum + item.stock, 0);
    document.getElementById('inventory-kpis').replaceChildren(
      kpi('Total de unidades', String(units)),
      kpi('Productos activos', String(data.items.filter((item) => item.active).length), `de ${data.items.length} registrados`),
      kpi('En riesgo', String(data.lowStockCount), `Con ${data.lowStockLimit} piezas o menos`)
    );

    document.getElementById('inventory-rows').replaceChildren(...data.items.map((item) => {
      const row = el('tr');
      const name = el('td');
      name.append(el('strong', item.name), el('div', `${item.categoryName}${item.active ? '' : ' · dado de baja'}`, 'small muted'));

      // para cambiar rapido las existencias
      const form = el('form', undefined, 'row');
      const input = el('input');
      input.type = 'number';
      input.min = '0';
      input.step = '1';
      input.value = item.stock;
      input.name = 'stock';
      input.setAttribute('aria-label', `Stock de ${item.name}`);
      form.append(input, el('button', 'Guardar', 'outlined'));
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        try {
          await request(`/api/admin/products/${item.id}/stock`, { method: 'PATCH', body: { stock: Number(input.value) } });
          showMessage(messages, `Stock de ${item.name} actualizado`, 'ok');
          await loadInventory();
        } catch (error) {
          showMessage(messages, error.message, 'error');
        }
      });
      const formCell = el('td');
      formCell.append(form);

      const pillCell = el('td');
      pillCell.append(stockPill(item));
      row.append(name, el('td', item.brandName), el('td', String(item.stock)), pillCell, formCell);
      return row;
    }));
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

// aqui empieza la seccion de pedidos (cu-12)
const NEXT = { preparacion: 'enviado', enviado: 'entregado' };
let orderFilter = '';

export async function loadOrders() {
  try {
    const query = orderFilter ? `?status=${orderFilter}` : '';
    const orders = await request(`/api/admin/orders${query}`);
    const rows = document.getElementById('order-rows');
    if (orders.length === 0) {
      const cell = el('td', 'No hay pedidos con ese estado', 'muted');
      cell.colSpan = 7;
      const row = el('tr');
      row.append(cell);
      rows.replaceChildren(row);
      return;
    }
    rows.replaceChildren(...orders.map((order) => {
      const row = el('tr');
      const client = el('td');
      client.append(el('strong', order.client.name), el('div', order.client.email, 'small muted'));
      const items = order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ');

      const statusCell = el('td');
      statusCell.append(el('span', STATUS_LABELS[order.status], `pill ${order.status === 'entregado' ? 'green' : 'pink'}`));

      // solo se puede avanzar al siguiente estado
      const action = el('td');
      const next = NEXT[order.status];
      if (next) {
        const button = el('button', `Marcar como ${STATUS_LABELS[next].toLowerCase()}`, 'soft');
        button.addEventListener('click', async () => {
          try {
            await request(`/api/admin/orders/${order.id}/status`, { method: 'PATCH', body: { status: next } });
            showMessage(messages, `Pedido #SK-${order.id} actualizado a ${STATUS_LABELS[next]}`, 'ok');
            await loadOrders();
          } catch (error) {
            showMessage(messages, error.message, 'error');
          }
        });
        action.append(button);
      } else {
        action.append(el('span', 'Completado', 'small muted'));
      }

      row.append(el('td', `#SK-${order.id}`), client, el('td', formatDate(order.date), 'small'),
        el('td', items, 'small'), el('td', money(order.total)), statusCell, action);
      return row;
    }));
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

document.getElementById('order-filter').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  orderFilter = button.dataset.status;
  document.querySelectorAll('#order-filter .chip').forEach((chip) => chip.classList.toggle('active', chip === button));
  loadOrders();
});
