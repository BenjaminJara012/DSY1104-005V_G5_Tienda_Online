
import { solicitarTienda } from "./apiTienda";

// Obtener los indicadores generales del negocio.
export function obtenerResumenAPI(signal) {
  return solicitarTienda("/reportes/resumen", {
    autenticado: true,
    signal
  });
}

// Obtener el ranking de productos más vendidos.
export function obtenerProductosMasVendidosAPI(signal) {
  return solicitarTienda("/reportes/productos-mas-vendidos", {
    autenticado: true,
    signal
  });
}

// Obtener las ventas agrupadas por categoría.
export function obtenerVentasPorCategoriaAPI(signal) {
  return solicitarTienda("/reportes/ventas-por-categoria", {
    autenticado: true,
    signal
  });
}

// Obtener las ventas mensuales de un año.
export function obtenerVentasMensualesAPI(anio, signal) {
  const parametros = new URLSearchParams();

  if (anio != null) {
    parametros.set("anio", String(anio));
  }

  const consulta = parametros.toString();

  return solicitarTienda(
    `/reportes/ventas-mensuales${consulta ? `?${consulta}` : ""}`,
    {
      autenticado: true,
      signal
    }
  );
}

// Obtener las ventas agrupadas por temporada.
export function obtenerVentasPorTemporadaAPI(anio, signal) {
  const parametros = new URLSearchParams();

  if (anio != null) {
    parametros.set("anio", String(anio));
  }

  const consulta = parametros.toString();

  return solicitarTienda(
    `/reportes/ventas-por-temporada${consulta ? `?${consulta}` : ""}`,
    {
      autenticado: true,
      signal
    }
  );
}

// Obtener los productos activos con stock bajo.
export function obtenerStockBajoAPI(signal) {
  return solicitarTienda("/reportes/stock-bajo", {
    autenticado: true,
    signal
  });
}
