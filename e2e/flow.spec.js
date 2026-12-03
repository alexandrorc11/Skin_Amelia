const { test, expect } = require('@playwright/test');
const { ADMIN, CLIENT, PRODUCT } = require('./data');

// las pruebas van en orden porque cada una usa lo que creo la anterior
test.describe.configure({ mode: 'serial' });

test('la administradora entra y crea un producto', async ({ page }) => {
  await page.goto('/login.html');
  await page.fill('#login-form [name=email]', ADMIN.email);
  await page.fill('#login-form [name=password]', ADMIN.password);
  await page.click('#login-form button[type=submit]');
  await page.waitForURL('**/admin.html');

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
  await page.fill('#product-form [name=stock]', '7');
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

  // el producto es para piel seca asi que el filtro grasa no lo debe mostrar
  await page.selectOption('#filters [name=skinType]', 'grasa');
  await page.click('#filters button[type=submit]');
  await expect(page.locator('#products .card')).toHaveCount(0);
  await expect(page.locator('#messages')).toContainText('No encontramos');

  await page.selectOption('#filters [name=skinType]', 'seca');
  await page.click('#filters button[type=submit]');
  await expect(page.locator('#products .card')).toHaveCount(1);
});

test('una cliente se registra entra y no puede ver el panel de administracion', async ({ page }) => {
  await page.goto('/login.html');
  await page.fill('#register-form [name=name]', CLIENT.name);
  await page.fill('#register-form [name=email]', CLIENT.email);
  await page.fill('#register-form [name=password]', CLIENT.password);
  await page.click('#register-form button[type=submit]');
  await expect(page.locator('#messages')).toContainText('Cuenta creada');

  await page.fill('#login-form [name=email]', CLIENT.email);
  await page.fill('#login-form [name=password]', CLIENT.password);
  await page.click('#login-form button[type=submit]');
  await page.waitForURL((url) => url.pathname === '/');

  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Administración' })).toHaveCount(0);

  // si entra al panel la regresan al login
  await page.goto('/admin.html');
  await page.waitForURL('**/login.html');
});
