// esto revisa que la app sirva las paginas del frontend
const { api } = require('./helpers');

const PAGES = ['/', '/login.html', '/product.html', '/cart.html', '/orders.html', '/admin.html'];
const SCRIPTS = ['api', 'dom', 'nav', 'auth', 'catalog', 'product', 'cart', 'orders', 'admin', 'admin-panels'];

describe('frontend vanilla', () => {
  test.each(PAGES)('%s se sirve con 200', async (route) => {
    const res = await api().get(route);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
  });

  test.each(SCRIPTS)('/js/%s.js existe', async (name) => {
    const res = await api().get(`/js/${name}.js`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/javascript/);
  });

  // la csp de helmet bloquea los scripts que estan dentro del html
  // por eso todo el js va en archivos aparte
  test('las paginas no tienen scripts dentro del html', async () => {
    for (const route of PAGES) {
      const res = await api().get(route);
      expect(res.text).not.toMatch(/<script(?![^>]*\bsrc=)/i);
      expect(res.text).not.toMatch(/\son[a-z]+=/i);
    }
  });

  // esto es contra xss: ningun archivo del frontend usa innerhtml
  test('el javascript del frontend nunca usa innerHTML', async () => {
    for (const name of SCRIPTS) {
      const res = await api().get(`/js/${name}.js`);
      expect(res.text).not.toMatch(/innerHTML/);
    }
  });

  test('la csp de helmet esta activa', async () => {
    const res = await api().get('/');
    expect(res.headers['content-security-policy']).toMatch(/script-src 'self'/);
  });
});
