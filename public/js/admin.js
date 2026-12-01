import { request, session } from './api.js';
import { el, showMessage } from './dom.js';
import { renderNav } from './nav.js';

// si no es administradora se regresa al login
// ocultar el panel no es seguridad. la seguridad real es el 401 y el 403 del servidor
if (session.role() !== 'admin') window.location.href = '/login.html';

const messages = document.getElementById('messages');
const tableBody = document.getElementById('rows');
const form = document.getElementById('product-form');
const formTitle = document.getElementById('form-title');
const cancelEdit = document.getElementById('cancel-edit');
const categorySelect = document.getElementById('categoryId');
const brandSelect = document.getElementById('brandId');

// id del producto que se esta editando (null es que se esta creando uno nuevo)
let editingId = null;

async function fillSelect(select, path) {
  select.replaceChildren();
  for (const item of await request(path)) {
    const option = el('option', item.name);
    option.value = item.id;
    select.append(option);
  }
}

// convierte el formulario en el objeto que espera la api (con numeros de verdad)
function readProduct() {
  const data = Object.fromEntries(new FormData(form));
  return {
    name: data.name,
    price: Number(data.price),
    ingredients: data.ingredients,
    skinTypes: new FormData(form).getAll('skinTypes'),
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
  cancelEdit.classList.remove('hidden');
  window.scrollTo(0, 0);
}

function resetForm() {
  editingId = null;
  form.reset();
  formTitle.textContent = 'Nuevo producto';
  cancelEdit.classList.add('hidden');
}

// dar de baja no borra el producto. solo cambia active a false (baja logica)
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
  [product.name, `$${product.price.toFixed(2)}`, product.category.name, product.brand.name, product.stock,
    product.active ? 'Activo' : 'Inactivo'].forEach((value) => row.append(el('td', String(value))));

  const actions = el('td');
  const edit = el('button', 'Editar', 'secondary');
  edit.addEventListener('click', () => startEdit(product));
  const toggle = el('button', product.active ? 'Dar de baja' : 'Reactivar', 'secondary');
  toggle.addEventListener('click', () => toggleActive(product));
  actions.append(edit, ' ', toggle);
  row.append(actions);
  return row;
}

async function loadProducts() {
  try {
    // limit 50 es el maximo que permite la api. en este sprint no hay paginacion en el panel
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

// formularios pequenos para crear una categoria o una marca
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

renderNav();
fillSelect(categorySelect, '/api/categories').catch(() => {});
fillSelect(brandSelect, '/api/brands').catch(() => {});
loadProducts();
