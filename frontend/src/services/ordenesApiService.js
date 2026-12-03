import { solicitarTienda } from "./apiTienda";

// Registra una compra utilizando los datos del cliente y los productos seleccionados en el carrito.
export function confirmarCompraAPI(cliente, envio, carrito) {
    const orden = {
        cliente: {
            nombre: cliente.nombre,
            email: cliente.email,
            telefono: cliente.telefono
        },
        envio: {
            direccion: envio.direccion,
            comuna: envio.comuna,
            region: envio.region
        },
        productos: carrito.map(producto => ({
            id: producto.id,
            cantidad: producto.cantidad
        }))
    };

    return solicitarTienda("/ordenes", {
        method: "POST",
        autenticado: true,
        body: JSON.stringify(orden)
    });
}

// Recupera todas las órdenes del cliente autenticado.
export function obtenerMisOrdenesAPI(signal) {
    return solicitarTienda("/ordenes/mis-ordenes", {
        autenticado: true,
        signal
    });
}

// Recupera una orden mediante su código.
export function obtenerOrdenPorIdAPI(id, signal) {
    return solicitarTienda(
        `/ordenes/${encodeURIComponent(id)}`,
        {
            autenticado: true,
            signal
        }
    );
}

// Recupera todas las órdenes para administración y ventas.
export function obtenerOrdenesAPI(signal) {
    return solicitarTienda("/ordenes", {
        autenticado: true,
        signal
    });
}

// Actualiza el estado de una orden.
export function actualizarEstadoOrdenAPI(id, estadoPedido) {
    return solicitarTienda(
        `/ordenes/${encodeURIComponent(id)}/estado`,
        {
            method: "PATCH",
            autenticado: true,
            body: JSON.stringify({ estadoPedido })
        }
    );
}