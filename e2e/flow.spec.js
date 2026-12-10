const { test, expect } = require('@playwright/test');
const { ADMIN, CLIENT, PRODUCT, CARDS } = require('./data');

// las pruebas van en orden porque cada una usa lo que creo la anterior
test.describe.configure({ mode: 'serial' });

async function login(page, { email, password }) {
  await page.goto('/login.html');
  await page.fill('#login-form [name=email]', email);
  await page.fill('#login-form [name=password]', password);
  await page.click('#login-form button[type=submit]');
}

test('la administradora entra y crea un producto', async ({ page }) => {
  await login(page, ADMIN);
  await page.waitForURL('**/admin.html');
  await page.click('#sidebar [data-section=catalog]');

  // primero la categoria y la marca porque el producto las necesita
  await page.fill('#category-form [name=name]', PRODUCT.category);
  await page.click('#category-form button[type=submit]');
  await expect(page.locator('#categoryId option', { hasText: PRODUCT.category })).toHaveCount(1);

  await page.fill('#brand-form [name=name]', PRODUCT.brand);
  await page.click('#brand-form button[type=submit]');
  await expect(page.locator('#brandId option', { hasText: PRODUCT.brand })).toHaveCount(1);

  await page.fill('#product-form [name=name]', PRODUCT.name);
  await page.fill('#product-form [name=price]', '299.90');
  await page.fill('#product-form [name=ingredients]', 'Agua, niacinamida');
  await page.check('#product-form [name=skinTypes][value=seca]');
  await page.check('#product-form [name=benefits][value=hidratacion]');
  await page.fill('#product-form [name=usage]', 'Aplicar 3 gotas por la noche');
  await page.fill('#product-form [name=stock]', '3');
  await page.selectOption('#categoryId', { label: PRODUCT.category });
  await page.selectOption('#brandId', { label: PRODUCT.brand });
  await page.click('#product-form button[type=submit]');

  await expect(page.locator('#messages')).toContainText('Producto creado');
  await expect(page.locator('#rows')).toContainText(PRODUCT.name);
});

test('una visitante busca y filtra en el catalogo sin iniciar sesion', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#products .card')).toHaveCount(1);

  await page.fill('#filters [name=q]', 'Serum');
  await page.click('#filters button[type=submit]');
  await expect(page.locator('#products .card')).toHaveCount(1);

  // el producto es para piel seca por eso el filtro grasa no lo debe mostrar
  await page.selectOption('#filters [name=skinType]', 'grasa');
  await page.click('#filters button[type=submit]');
  await expect(page.locator('#products .card')).toHaveCount(0);
  await expect(page.locator('#messages')).toContainText('No encontramos');

  await page.selectOption('#filters [name=skinType]', 'seca');
  await page.click('#filters button[type=submit]');
  await expect(page.locator('#products .card')).toHaveCount(1);

  // filtro por beneficio (hu-06)
  await page.selectOption('#filters [name=benefit]', 'proteccion-solar');
  await page.click('#filters button[type=submit]');
  await expect(page.locator('#products .card')).toHaveCount(0);
  await page.selectOption('#filters [name=benefit]', 'hidratacion');
  await page.click('#filters button[type=submit]');
  await expect(page.locator('#products .card')).toHaveCount(1);

  // el detalle muestra el modo de uso y los beneficios (hu-04)
  await page.click('#products .card h3 a');
  await expect(page.locator('#usage')).toHaveText('Aplicar 3 gotas por la noche');
  await expect(page.locator('#benefits')).toContainText('Hidratación');
});

test('una cliente se registra entra y no puede ver el panel de administracion', async ({ page }) => {
  await page.goto('/login.html');
  await page.click('#tab-register');
  await page.fill('#register-form [name=name]', CLIENT.name);
  await page.fill('#register-form [name=email]', CLIENT.email);
  await page.fill('#register-form [name=phone]', CLIENT.phone);
  await page.fill('#register-form [name=password]', CLIENT.password);
  await page.click('#register-form button[type=submit]');
  await expect(page.locator('#messages')).toContainText('Cuenta creada');

  await page.fill('#login-form [name=password]', CLIENT.password);
  await page.click('#login-form button[type=submit]');
  await page.waitForURL((url) => url.pathname === '/');

  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Panel de administración' })).toHaveCount(0);

  // si entra al panel la regresan al login
  await page.goto('/admin.html');
  await page.waitForURL('**/login.html');
});

test('la cliente compra: el pago rechazado conserva el carrito y el aprobado crea el pedido', async ({ page }) => {
  await login(page, CLIENT);
  await page.waitForURL((url) => url.pathname === '/');
  await page.click('#products .card button:has-text("Agregar")');
  await expect(page.locator('#messages')).toContainText('se agregó a tu carrito');
  await expect(page.locator('#cart-count')).toHaveText('1');

  await page.goto('/cart.html');
  await expect(page.locator('.cart-item')).toHaveCount(1);
  // 299.90 mas 99 de envio porque no llega a 899
  await expect(page.locator('#cart-total')).toContainText('398.90');

  await page.fill('#checkout-form [name=address]', 'Av. Universidad 940, Aguascalientes');
  await page.fill('#checkout-form [name=cardHolder]', CLIENT.name);
  await page.fill('#checkout-form [name=cardNumber]', CARDS.rejected);
  await page.click('#pay');
  await expect(page.locator('#messages')).toContainText('rechazado');
  await expect(page.locator('.cart-item')).toHaveCount(1);

  await page.fill('#checkout-form [name=cardNumber]', CARDS.approved);
  await page.click('#pay');
  await page.waitForURL('**/orders.html?new=*');
  await expect(page.locator('#messages')).toContainText('se confirmó');
  await expect(page.locator('.order-card')).toHaveCount(1);
  await expect(page.locator('.order-status')).toHaveText('En preparación');
});

test('la administradora ve la venta, el inventario y envia el pedido', async ({ page }) => {
  await login(page, ADMIN);
  await page.waitForURL('**/admin.html');

  // reportes: un pedido pagado y el producto en el ranking
  await expect(page.locator('#report-kpis')).toContainText('$398.90');
  await expect(page.locator('#top-rows')).toContainText(PRODUCT.name);

  // inventario: quedaban 3 y se vendio 1 asi que con 2 piezas sale con alerta
  await page.click('#sidebar [data-section=inventory]');
  const row = page.locator('#inventory-rows tr', { hasText: PRODUCT.name });
  await expect(row).toContainText('Bajo stock');
  await expect(row.locator('input[name=stock]')).toHaveValue('2');

  await page.click('#sidebar [data-section=orders]');
  await page.click('#order-rows button:has-text("Marcar como enviado")');
  await expect(page.locator('#messages')).toContainText('actualizado a Enviado');
  await expect(page.locator('#order-rows')).toContainText('Marcar como entregado');
});

test('la cliente ve su pedido enviado y califica el producto', async ({ page }) => {
  await login(page, CLIENT);
  await page.waitForURL((url) => url.pathname === '/');
  await page.goto('/orders.html');
  await expect(page.locator('.order-status')).toHaveText('Enviado');

  await page.click('.order-item a:has-text("Calificar producto")');
  await page.selectOption('#review-form [name=rating]', '4');
  await page.fill('#review-form [name=comment]', 'Mi piel se siente hidratada');
  await page.click('#review-form button[type=submit]');
  await expect(page.locator('#messages')).toContainText('Tu reseña se publicó');
  await expect(page.locator('#review-list')).toContainText('Mi piel se siente hidratada');
  await expect(page.locator('#average')).toContainText('4.0 de 5');

  // el catalogo ya muestra la calificacion y el producto sale en destacados
  await page.goto('/');
  await expect(page.locator('#products .card')).toContainText('4.0 (1)');
  await expect(page.locator('#top-sellers .card')).toHaveCount(1);
});

test('la sesion se cierra sola despues de 30 minutos sin actividad', async ({ page }) => {
  await login(page, CLIENT);
  await page.waitForURL((url) => url.pathname === '/');
  // aqui hacemos como si la ultima actividad hubiera sido hace 31 minutos
  await page.evaluate(() => localStorage.setItem('skin_last_activity', String(Date.now() - 31 * 60 * 1000)));
  await page.goto('/orders.html');
  await page.waitForURL('**/login.html?expired=1');
  await expect(page.locator('#messages')).toContainText('inactividad');
});
