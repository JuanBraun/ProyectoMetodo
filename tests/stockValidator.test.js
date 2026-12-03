// tests/stockValidator.test.js
const { describe, it, mock } = require('node:test');
const assert = require('node:assert/strict');
const StockValidator = require('../src/services/stockValidator');
const productoService = require('../src/services/productoService');

describe('StockValidator - validarStockInicial', () => {
  it('permite valores válidos dentro del rango (normal)', () => {
    assert.doesNotThrow(() => {
      StockValidator.validarStockInicial({
        stock_actual: 10,
        stock_minimo: 5,
        stock_max: 20,
      });
    });
  });

  it('permite stock_actual en 0 (límite inferior)', () => {
    assert.doesNotThrow(() => {
      StockValidator.validarStockInicial({
        stock_actual: 0,
        stock_minimo: 2,
        stock_max: 10,
      });
    });
  });

  it('permite stock_actual igual al stock_max (límite superior)', () => {
    assert.doesNotThrow(() => {
      StockValidator.validarStockInicial({
        stock_actual: 20,
        stock_minimo: 5,
        stock_max: 20,
      });
    });
  });

  it('lanza error 400 cuando stock_minimo es igual a stock_max (borde inválido)', () => {
    assert.throws(
      () => {
        StockValidator.validarStockInicial({
          stock_actual: 5,
          stock_minimo: 10,
          stock_max: 10,
        });
      },
      (err) => err.status === 400 && /mínimo no puede ser mayor o igual/i.test(err.message)
    );
  });

  it('lanza error 400 si el stock_actual es negativo', () => {
    assert.throws(
      () => {
        StockValidator.validarStockInicial({
          stock_actual: -1,
          stock_minimo: 5,
          stock_max: 20,
        });
      },
      (err) => err.status === 400 && /negativo/i.test(err.message)
    );
  });

  it('lanza error 400 si el stock_actual supera el stock_max', () => {
    assert.throws(
      () => {
        StockValidator.validarStockInicial({
          stock_actual: 25,
          stock_minimo: 5,
          stock_max: 20,
        });
      },
      (err) => err.status === 400 && /superar el límite/i.test(err.message)
    );
  });

  it('lanza error 400 si falta stock_max o no es numérico', () => {
    assert.throws(
      () => {
        StockValidator.validarStockInicial({
          stock_actual: 10,
          stock_minimo: 5,
        });
      },
      (err) => err.status === 400
    );
  });
});

describe('ProductoService - validación de stock en creación y actualización', () => {
  it('rechaza con 400 crearProducto cuando stock_actual supera stock_max (caso consigna) sin llamar al repositorio', async () => {
    const crearMock = mock.method(productoService.repository, 'crear', async () => ({ id: 1 }));
    const codigoMock = mock.method(
      productoService.repository,
      'obtenerSiguienteCodigoBarras',
      async () => '750000001'
    );

    try {
      await assert.rejects(
        async () => {
          await productoService.crearProducto({
            nombre: 'Taladro de prueba',
            precio_venta: 100,
            stock_actual: 25,
            stock_minimo: 5,
            stock_max: 20,
          });
        },
        (err) => err.status === 400 && /superar el límite/i.test(err.message)
      );

      assert.equal(crearMock.mock.callCount(), 0);
      assert.equal(codigoMock.mock.callCount(), 0);
    } finally {
      crearMock.mock.restore();
      codigoMock.mock.restore();
    }
  });

  it('permite crearProducto cuando stock_actual está dentro de stock_minimo y stock_max', async () => {
    const productoSimulado = {
      id: 1,
      codigo_barras: '750000001',
      nombre: 'Taladro válido',
      precio_venta: 100,
      stock_actual: 15,
      stock_minimo: 5,
      stock_max: 20,
    };

    const crearMock = mock.method(productoService.repository, 'crear', async () => productoSimulado);
    const codigoMock = mock.method(
      productoService.repository,
      'obtenerSiguienteCodigoBarras',
      async () => '750000001'
    );
    const notificarMock = mock.method(productoService, 'notificarObservers', () => {});

    try {
      const resultado = await productoService.crearProducto({
        nombre: 'Taladro válido',
        precio_venta: 100,
        stock_actual: 15,
        stock_minimo: 5,
        stock_max: 20,
      });

      assert.equal(resultado.id, 1);
      assert.equal(crearMock.mock.callCount(), 1);
      assert.equal(notificarMock.mock.callCount(), 1);
    } finally {
      crearMock.mock.restore();
      codigoMock.mock.restore();
      notificarMock.mock.restore();
    }
  });

  it('rechaza con 400 actualizarProducto si el nuevo stock_actual supera stock_max', async () => {
    const obtenerMock = mock.method(productoService.repository, 'obtenerPorId', async () => ({
      id: 1,
      codigo_barras: '750000001',
      nombre: 'Taladro',
      precio_venta: 100,
      stock_actual: 10,
      stock_minimo: 5,
      stock_max: 20,
    }));
    const actualizarMock = mock.method(productoService.repository, 'actualizar', async () => ({}));

    try {
      await assert.rejects(
        async () => {
          await productoService.actualizarProducto(1, {
            stock_actual: 25,
          });
        },
        (err) => err.status === 400 && /superar el límite/i.test(err.message)
      );

      assert.equal(actualizarMock.mock.callCount(), 0);
    } finally {
      obtenerMock.mock.restore();
      actualizarMock.mock.restore();
    }
  });
});