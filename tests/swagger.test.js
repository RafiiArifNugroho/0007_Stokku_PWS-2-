// Smoke test dokumentasi OpenAPI, routing, autentikasi JWT, dan validator tanpa database sungguhan.
const assert = require('node:assert/strict');
const test = require('node:test');

process.env.NODE_ENV = 'development';
process.env.DB_DIALECT = 'postgres';
process.env.DB_USER = 'postgres';
process.env.DB_DATABASE = 'stokku_test';
process.env.JWT_SECRET = 'test-only-secret-stokku-2026';
process.env.JWT_EXPIRES = '15m';

let databaseCalls = 0;
const dbPath = require.resolve('../config/db');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: async () => {
    databaseCalls += 1;
  }
};

const app = require('../index');
const apiRouter = require('../routes/api');
const {
  validateUnitQuantity,
  isValidDateString,
  isValidEmail,
  getTodayDateString,
  computeStockStatus,
  parsePagination
} = require('../utils/validator');

test('Swagger UI, OpenAPI 3.0.3, kecocokan semua route, security, dan validasi dasar', async () => {
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    const base = `http://127.0.0.1:${server.address().port}`;

    // 1. Root info endpoint harus aktif tanpa koneksi DB
    const rootRes = await fetch(base + '/');
    assert.equal(rootRes.status, 200);
    const rootBody = await rootRes.json();
    assert.equal(rootBody.success, true);
    assert.equal(rootBody.data.docs, '/api-docs');

    // 2. Swagger UI & OpenAPI JSON harus bisa diakses tanpa koneksi DB
    const docsRes = await fetch(base + '/api-docs');
    assert.equal(docsRes.status, 200);
    assert.match(await docsRes.text(), /SwaggerUIBundle/);

    const openApiRes = await fetch(base + '/openapi.json');
    assert.equal(openApiRes.status, 200);
    const spec = await openApiRes.json();
    assert.equal(spec.openapi, '3.0.3');
    assert.equal(spec.servers[0].url, '/api');
    assert.equal(databaseCalls, 0);

    // 3. Semua route Express di routes/api.js harus 100% cocok dengan docs/openapi.json
    const actualOps = apiRouter.stack
      .filter((layer) => layer.route)
      .flatMap((layer) =>
        Object.keys(layer.route.methods).map(
          (method) => `${method} ${layer.route.path.replace(/:(\w+)/g, '{$1}')}`
        )
      );

    const documentedOps = Object.entries(spec.paths).flatMap(([pathKey, ops]) =>
      Object.keys(ops).map((method) => `${method} ${pathKey}`)
    );

    assert.deepEqual(documentedOps.sort(), actualOps.sort());
    assert.equal(documentedOps.length, 40);

    // 4. Pastikan setiap endpoint publik dan terproteksi punya aturan security yang benar
    const publicPaths = ['/auth/register', '/auth/login', '/auth/refresh'];
    for (const [pathKey, ops] of Object.entries(spec.paths)) {
      for (const op of Object.values(ops)) {
        assert.deepEqual(
          op.security,
          publicPaths.includes(pathKey) ? [] : [{ bearerAuth: [] }]
        );
      }
    }

    // 5. Semua $ref schema pada openapi.json harus valid
    const verifyRefs = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node.$ref) {
        const schemaName = node.$ref.split('/').pop();
        assert.ok(spec.components.schemas[schemaName], `Missing schema for ${node.$ref}`);
      }
      for (const child of Object.values(node)) {
        verifyRefs(child);
      }
    };
    verifyRefs(spec);

    // 6. Endpoint terproteksi tanpa token harus mengembalikan 401 dan memicu DB init 1x
    const protectedRes = await fetch(base + '/api/items');
    assert.equal(protectedRes.status, 401);
    const protectedBody = await protectedRes.json();
    assert.equal(protectedBody.success, false);
    assert.equal(protectedBody.message, 'Access token tidak ditemukan');
    assert.equal(databaseCalls, 1);

    // 7. Login kosong harus mengembalikan 400 (validasi sebelum query DB)
    const loginRes = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    assert.equal(loginRes.status, 400);
    const loginBody = await loginRes.json();
    assert.equal(loginBody.success, false);

    // 8. Register email invalid harus mengembalikan 400
    const registerRes = await fetch(base + '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test', email: 'bukan-email', password: 'password123' })
    });
    assert.equal(registerRes.status, 400);

    // 9. Refresh tanpa body harus mengembalikan 400
    const refreshRes = await fetch(base + '/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    assert.equal(refreshRes.status, 400);

    // 10. Route tidak ditemukan harus mengembalikan 404 JSON
    const notFoundRes = await fetch(base + '/api/tidak-ada');
    assert.equal(notFoundRes.status, 404);
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundBody.success, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Unit test validator satuan curah/kemasan, tanggal, status stok, dan pagination', () => {
  assert.equal(validateUnitQuantity('kg', 2.5), true);
  assert.equal(validateUnitQuantity('liter', 1.25), true);
  assert.equal(validateUnitQuantity('kg', 1.255), false);
  assert.equal(validateUnitQuantity('pack', 3), true);
  assert.equal(validateUnitQuantity('pack', 3.5), false);
  assert.equal(validateUnitQuantity('butir', -1), false);

  assert.equal(isValidDateString('2026-12-24'), true);
  assert.equal(isValidDateString('2026-02-30'), false);
  assert.equal(isValidDateString('24-12-2026'), false);

  assert.equal(computeStockStatus(0, 10), 'habis');
  assert.equal(computeStockStatus(5, 10), 'menipis');
  assert.equal(computeStockStatus(10, 10), 'menipis');
  assert.equal(computeStockStatus(15, 10), 'aman');

  assert.deepEqual(parsePagination({ page: '2', limit: '50' }), { page: 2, limit: 50, offset: 50 });
  assert.deepEqual(parsePagination({ page: '-1', limit: '999' }), { page: 1, limit: 100, offset: 0 });
});

test('Unit test tambahan untuk validasi email, tanggal hari ini, dan batas satuan', () => {
  assert.equal(isValidEmail('admin@stokku.com'), true);
  assert.equal(isValidEmail(' staf@stokku.com '), true);
  assert.equal(isValidEmail('bukan-email'), false);
  assert.equal(isValidEmail(''), false);

  assert.equal(isValidDateString(getTodayDateString()), true);

  assert.equal(validateUnitQuantity('kg', 0), true);
  assert.equal(validateUnitQuantity('liter', 2.75), true);
  assert.equal(validateUnitQuantity('karung', 4), true);
  assert.equal(validateUnitQuantity('satuan_asing', 1), false);
});
