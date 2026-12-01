// tests/api.e2e.test.js
require('dotenv').config();
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const pool = require('../src/config/database');

describe('E2E API - Flujo completo de Productos y Movimientos (HTTP + Express + MySQL)', () => {
  let server;
  let baseUrl;
  let productoCreadoId = null;

  before(async () => {
    // Verifica conexión real a MySQL antes de levantar el servidor de prueba
    const conn = await pool.getConnection();
    conn.release();

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    // Limpieza del producto de prueba en MySQL si quedó creado
    if (productoCreadoId) {
      await pool.query('DELETE FROM movimientos_stock WHERE producto_id = ?', [productoCreadoId]);
      await pool.query('DELETE FROM productos WHERE id = ?', [productoCreadoId]);
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  });

  it('POST /api/productos devuelve 400 Bad Request cuando stock_actual supera stock_max (caso consigna)', async () => {
    const response = await fetch(`${baseUrl}/api/productos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Taladro de prueba',
        precio_venta: 100,
        stock_actual: 25,
        stock_minimo: 5,
        stock_max: 20,
      }),
    });

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.match(body.error || body.message || '', /superar el límite/i);
  });

  it('POST /api/productos devuelve 201 Created con stock válido y GET /api/productos/:id lo recupera', async () => {
    const createRes = await fetch(`${baseUrl}/api/productos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Taladro E2E Valido',
        descripcion: 'Producto temporal de prueba E2E',
        precio_venta: 150,
        stock_actual: 10,
        stock_minimo: 5,
        stock_max: 20,
      }),
    });

    const creado = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.ok(creado.id);
    assert.equal(creado.stock_actual, 10);
    assert.equal(creado.stock_max, 20);

    productoCreadoId = creado.id;

    const getRes = await fetch(`${baseUrl}/api/productos/${productoCreadoId}`);
    const obtenido = await getRes.json();
    assert.equal(getRes.status, 200);
    assert.equal(obtenido.nombre, 'Taladro E2E Valido');
  });

  it('POST /api/movimientos devuelve 400 cuando se intenta egresar más stock del disponible', async () => {
    assert.ok(productoCreadoId, 'Debe existir el producto creado en el paso previo');

    const movRes = await fetch(`${baseUrl}/api/movimientos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        producto_id: productoCreadoId,
        tipo: 'EGRESO',
        cantidad: 50,
        motivo: 'Prueba E2E egreso excesivo',
      }),
    });

    const body = await movRes.json();
    assert.equal(movRes.status, 400);
    assert.match(body.error || body.message || '', /insuficiente/i);
  });
});