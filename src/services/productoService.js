const defaultRepository = require("../repositorios/productoRepository");
const stockValidator = require("./stockValidator");
const stockAlertObserver = require("./observers/stockAlertObserver");
const ubicacionService = require("./ubicacionService");

class ProductoService {
    constructor(repository = defaultRepository) {
        this.repository = repository;
        this.observers = [];
        this.suscribirObserver(stockAlertObserver);
    }

    suscribirObserver(observer) {
        this.observers.push(observer);
    }

    notificarObservers(producto) {
        this.observers.forEach((obs) => obs.notificar(producto));
    }

    async listarProductos() {
        return await this.repository.obtenerTodos();
    }

    async obtenerProducto(id) {
        const producto = await this.repository.obtenerPorId(id);
        if (!producto) {
            const error = new Error("Producto no encontrado");
            error.status = 404;
            throw error;
        }
        return producto;
    }

    async crearProducto(datosProducto) {
        let ubicacionId = datosProducto.ubicacion_id || null;

        if (datosProducto.pasillo && datosProducto.estante && datosProducto.nivel) {
            const nuevaUbicacion = await ubicacionService.crearUbicacion({
                pasillo: datosProducto.pasillo,
                estante: datosProducto.estante,
                nivel: datosProducto.nivel,
                descripcion: datosProducto.descripcion_ubicacion || ""
            });
            ubicacionId = nuevaUbicacion.id;
        }

        const stockMaxNormalizado = datosProducto.stock_max ?? datosProducto.stock_maximo;

        const productoNormalizado = {
            ...datosProducto,
            stock_max: stockMaxNormalizado,
            ubicacion_id: ubicacionId
        };

        stockValidator.validarStockInicial(productoNormalizado);

        const codigoGenerado = await this.repository.obtenerSiguienteCodigoBarras();
        productoNormalizado.codigo_barras = codigoGenerado;

        const nuevoProducto = await this.repository.crear(productoNormalizado);
        this.notificarObservers(nuevoProducto);
        return nuevoProducto;
    }

    async actualizarProducto(id, datosProducto) {
        const productoActual = await this.obtenerProducto(id);

        let ubicacionId = datosProducto.ubicacion_id ?? productoActual.ubicacion_id ?? null;
        if (datosProducto.pasillo && datosProducto.estante && datosProducto.nivel) {
            const nuevaUbicacion = await ubicacionService.crearUbicacion({
                pasillo: datosProducto.pasillo,
                estante: datosProducto.estante,
                nivel: datosProducto.nivel,
                descripcion: datosProducto.descripcion_ubicacion || ""
            });
            ubicacionId = nuevaUbicacion.id;
        }

        const stockMaxNormalizado =
            datosProducto.stock_max ?? datosProducto.stock_maximo ?? productoActual.stock_max;

        const productoNormalizado = {
            ...productoActual,
            ...datosProducto,
            codigo_barras: productoActual.codigo_barras,
            stock_max: stockMaxNormalizado,
            ubicacion_id: ubicacionId
        };

        stockValidator.validarStockInicial(productoNormalizado);
        const productoActualizado = await this.repository.actualizar(id, productoNormalizado);
        this.notificarObservers(productoActualizado);
        return productoActualizado;
    }

    async eliminarProducto(id) {
        await this.obtenerProducto(id);
        return await this.repository.eliminar(id);
    }
}

module.exports = new ProductoService();