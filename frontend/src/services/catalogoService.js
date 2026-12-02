import { solicitarTienda } from "./apiTienda";

    // Obtiene todos los productos activos.
    export function obtenerProductosAPI(opciones = {}) {
    return solicitarTienda("/productos", opciones);
    }

    // Obtiene el detalle de un producto.
    export function obtenerProductoPorIdAPI(id, opciones = {}) {
    return solicitarTienda(`/productos/${id}`, opciones);
    }

    // Obtiene las categorías registradas.
    export function obtenerCategoriasAPI(opciones = {}) {
    return solicitarTienda("/categorias", opciones);
    }

    // Obtiene los productos de una categoría.
    export function obtenerProductosPorCategoriaAPI(
    categoriaId,
    opciones = {}
    ) {
    return solicitarTienda(
        `/productos/categoria/${categoriaId}`,
        opciones
    );
    }

    // Obtiene los productos que tienen ofertas.
    export function obtenerProductosEnOfertaAPI(opciones = {}) {
    return solicitarTienda("/productos/ofertas", opciones);
    }

    // Busca productos por su título.
    export function buscarProductosAPI(texto, opciones = {}) {
    const parametros = new URLSearchParams({
        titulo: texto.trim()
    });

    return solicitarTienda(
        `/productos/buscar?${parametros}`,
        opciones
    );
}