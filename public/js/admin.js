import { request, session } from './api.js';
import { el, showMessage, money } from './dom.js';
import { renderNav } from './nav.js';
import { loadReports, loadInventory, loadOrders } from './admin-panels.js';

// si no es la administradora se regresa al login
// esconder el panel no es seguridad porque la seguridad de verdad es el 401 y el 403 del servidor
if (session.role() !== 'admin') window.location.href = '/login.html';

const messages = document.getElementById('messages');
const tableBody = document.getElementById('rows');
const form = document.getElementById('product-form');
const formTitle = document.getElementById('form-title');
const cancelEdit = document.getElementById('cancel-edit');
const categorySelect = document.getElementById('categoryId');
const brandSelect = document.getElementById('brandId');

// id del producto que se esta editando (si es null es que se esta creando uno nuevo)
let editingId = null;

async function fillSelect(select, path) {
  select.replaceChildren();
  for (const item of await request(path)) {
    const option = el('option', item.name);
    option.value = item.id;
    select.append(option);
  }
}

// esto convierte el formulario en el objeto que espera la api (con numeros de verdad)
function readProduct() {
  const data = Object.fromEntries(new FormData(form));
  return {
    name: data.name,
    price: Number(data.price),
    ingredients: data.ingredients,
    skinTypes: new FormData(form).getAll('skinTypes'),
    usage: data.usage,
    benefits: new FormData(form).getAll('benefits'),
    stock: Number(data.stock),
    categoryId: Number(data.categoryId),
    brandId: Number(data.brandId)
  };
}

function startEdit(product) {
  editingId = product.id;
  formTitle.textContent = `Editando: ${product.name}`;
  form.elements.name.value = product.name;
  form.elements.price.value = product.price;
  form.elements.ingredients.value = product.ingredients;
  form.elements.stock.value = product.stock;
  form.elements.categoryId.value = product.category.id;
  form.elements.brandId.value = product.brand.id;
  for (const box of form.querySelectorAll('[name=skinTypes]')) {
    box.checked = product.skinTypes.includes(box.value);
  }
  form.elements.usage.value = product.usage;
  for (const box of form.querySelectorAll('[name=benefits]')) {
    box.checked = product.benefits.includes(box.value);
  }
  cancelEdit.classList.remove('hidden');
  form.scrollIntoView({ behavior: 'smooth' });
}

function resetForm() {
  editingId = null;
  form.reset();
  formTitle.textContent = 'Nuevo producto';
  cancelEdit.classList.add('hidden');
}

// dar de baja no borra el producto solo cambia active a false (baja logica)
async function toggleActive(product) {
  try {
    await request(`/api/admin/products/${product.id}/status`, { method: 'PATCH', body: { active: !product.active } });
    await loadProducts();
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

function renderRow(product) {
  const row = el('tr');
  [product.name, money(product.price), product.category.name, product.brand.name, product.stock]
    .forEach((value) => row.append(el('td', String(value))));
  const status = el('td');
  status.append(el('span', product.active ? 'Activo' : 'Inactivo', product.active ? 'pill green' : 'pill'));
  row.append(status);

  const actions = el('td');
  const edit = el('button', 'Editar', 'secondary');
  edit.addEventListener('click', () => startEdit(product));
  const toggle = el('button', product.active ? 'Dar de baja' : 'Reactivar', product.active ? 'danger' : 'soft');
  toggle.addEventListener('click', () => toggleActive(product));
  actions.append(edit, ' ', toggle);
  row.append(actions);
  return row;
}

async function loadProducts() {
  try {
    // limit 50 es lo maximo que deja la api y con eso alcanza para el catalogo del negocio
    const data = await request('/api/admin/products?limit=50');
    tableBody.replaceChildren(...data.items.map(renderRow));
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const product = readProduct();
  if (product.skinTypes.length === 0) {
    showMessage(messages, 'Elige al menos un tipo de piel', 'error');
    return;
  }
  if (product.benefits.length === 0) {
    showMessage(messages, 'Elige al menos un beneficio', 'error');
    return;
  }
  try {
    if (editingId) {
      await request(`/api/admin/products/${editingId}`, { method: 'PUT', body: product });
      showMessage(messages, 'Producto actualizado', 'ok');
    } else {
      await request('/api/admin/products', { method: 'POST', body: product });
      showMessage(messages, 'Producto creado', 'ok');
    }
    resetForm();
    await loadProducts();
  } catch (error) {
    showMessage(messages, error.message, 'error');
  }
});
cancelEdit.addEventListener('click', resetForm);

// formularios chiquitos para crear una categoria o una marca
// despues de guardar se vuelve a llenar el select para que ya aparezca
function setupNameForm(formId, adminPath, publicPath, select) {
  const small = document.getElementById(formId);
  small.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await request(adminPath, { method: 'POST', body: { name: small.elements.name.value } });
      small.reset();
      await fillSelect(select, publicPath);
      showMessage(messages, 'Guardado', 'ok');
    } catch (error) {
      showMessage(messages, error.message, 'error');
    }
  });
}
setupNameForm('category-form', '/api/admin/categories', '/api/categories', categorySelect);
setupNameForm('brand-form', '/api/admin/brands', '/api/brands', brandSelect);

// menu de lado que muestra una seccion y carga sus datos cada que se abre
const LOADERS = { reports: loadReports, inventory: loadInventory, orders: loadOrders, catalog: loadProducts };

function showSection(name) {
  showMessage(messages);
  for (const button of document.querySelectorAll('#sidebar button')) {
    button.classList.toggle('active', button.dataset.section === name);
    document.getElementById(`section-${button.dataset.section}`).classList.toggle('hidden', button.dataset.section !== name);
  }
  LOADERS[name]();
}

document.getElementById('sidebar').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) showSection(button.dataset.section);
});

renderNav();
fillSelect(categorySelect, '/api/categories').catch(() => {});
fillSelect(brandSelect, '/api/brands').catch(() => {});
showSection('reports');
