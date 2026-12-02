
import { solicitarTienda } from "./apiTienda";

// ==================== PRODUCTOS ====================

// Obtener productos activos e inactivos.
export function obtenerTodosProductosAPI(signal) {
  return solicitarTienda("/productos/todos", {
    autenticado: true,
    signal
  });
}

// Crear un producto en el catálogo.
export function crearProductoAPI(producto) {
  return solicitarTienda("/productos", {
    method: "POST",
    autenticado: true,
    body: JSON.stringify(producto)
  });
}

// Actualizar los datos de un producto.
export function actualizarProductoAPI(id, producto) {
  return solicitarTienda(`/productos/${id}`, {
    method: "PUT",
    autenticado: true,
    body: JSON.stringify(producto)
  });
}

// Desactivar un producto sin eliminar su historial.
export function desactivarProductoAPI(id) {
  return solicitarTienda(`/productos/${id}`, {
    method: "DELETE",
    autenticado: true
  });
}

// Volver a habilitar un producto inactivo.
export function reactivarProductoAPI(id) {
  return solicitarTienda(`/productos/${id}/reactivar`, {
    method: "PATCH",
    autenticado: true
  });
}

// ==================== CATEGORÍAS ====================

// Crear una categoría.
export function crearCategoriaAPI(categoria) {
  return solicitarTienda("/categorias", {
    method: "POST",
    autenticado: true,
    body: JSON.stringify(categoria)
  });
}

// Actualizar una categoría existente.
export function actualizarCategoriaAPI(id, categoria) {
  return solicitarTienda(`/categorias/${id}`, {
    method: "PUT",
    autenticado: true,
    body: JSON.stringify(categoria)
  });
}

// Eliminar una categoría sin productos asociados.
export function eliminarCategoriaAPI(id) {
  return solicitarTienda(`/categorias/${id}`, {
    method: "DELETE",
    autenticado: true
  });
}
