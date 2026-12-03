// src/services/stockValidator.js

class StockValidator {
    static validarStockInicial({ stock_actual, stock_minimo, stock_max, stock_maximo }) {
        const valorMaximo = stock_max !== undefined ? stock_max : stock_maximo;

        if (
            stock_actual === undefined || stock_actual === null ||
            stock_minimo === undefined || stock_minimo === null ||
            valorMaximo === undefined || valorMaximo === null
        ) {
            const error = new Error('Los campos stock_actual, stock_minimo y stock_max son obligatorios');
            error.status = 400;
            throw error;
        }

        const actual = Number(stock_actual);
        const minimo = Number(stock_minimo);
        const maximo = Number(valorMaximo);

        if (Number.isNaN(actual) || Number.isNaN(minimo) || Number.isNaN(maximo)) {
            const error = new Error('Los valores de stock deben ser numéricos');
            error.status = 400;
            throw error;
        }

        if (actual < 0) {
            const error = new Error('El stock inicial no puede ser un valor negativo');
            error.status = 400;
            throw error;
        }

        if (minimo < 0) {
            const error = new Error('El stock mínimo no puede ser un valor negativo');
            error.status = 400;
            throw error;
        }

        if (minimo >= maximo) {
            const error = new Error('El stock mínimo no puede ser mayor o igual al stock máximo');
            error.status = 400;
            throw error;
        }

        if (actual > maximo) {
            const error = new Error('El stock inicial no puede superar el límite del stock máximo configurado');
            error.status = 400;
            throw error;
        }
    }
}

module.exports = StockValidator;