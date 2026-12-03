import {
  obtenerResumenAPI,
  obtenerProductosMasVendidosAPI,
  obtenerVentasPorCategoriaAPI,
  obtenerVentasMensualesAPI,
  obtenerVentasPorTemporadaAPI,
  obtenerStockBajoAPI
} from "../src/services/reportesApiService";

describe("Servicio de reportes estadísticos", () => {

  const API = "http://localhost:8085/api/v1";

  function respuestaJSON(datos, status = 200) {
    return new Response(JSON.stringify(datos), {
      status,
      headers: {
        "Content-Type": "application/json"
      }
    });
  }

  // Comprobar la ruta, autenticación y método HTTP.
  function verificarConsulta(ruta, signal) {
    expect(window.fetch.calls.count()).toBe(1);

    const [url, opciones] =
      window.fetch.calls.mostRecent().args;

    expect(url).toBe(`${API}${ruta}`);

    expect(opciones.method || "GET").toBe("GET");

    expect(
      opciones.headers.get("Authorization")
    ).toBe("Bearer token-admin-prueba");

    expect(opciones.body).toBeUndefined();

    if (signal !== undefined) {
      expect(opciones.signal).toBe(signal);
    }
  }

  beforeEach(() => {
    localStorage.setItem(
      "sesionLibreria",
      JSON.stringify({
        id: 1,
        nombre: "Administrador",
        email: "admin@ejemplo.cl",
        rol: "ADMIN",
        token: "token-admin-prueba",
        refreshToken: "refresh-admin-prueba"
      })
    );

    spyOn(window, "fetch");
  });

  afterEach(() => {
    localStorage.removeItem("sesionLibreria");
  });

  // 1. Indicadores generales.
  it("debe recuperar el resumen general del negocio", async () => {
    const resumen = {
      ingresosTotales: 196833,
      totalOrdenes: 4,
      unidadesVendidas: 13,
      productosActivos: 10,
      productosStockBajo: 1
    };

    window.fetch.and.resolveTo(
      respuestaJSON(resumen)
    );

    const controlador = new AbortController();

    const resultado = await obtenerResumenAPI(
      controlador.signal
    );

    verificarConsulta(
      "/reportes/resumen",
      controlador.signal
    );

    expect(resultado).toEqual(resumen);
  });

  // 2. Ranking de productos.
  it("debe recuperar los productos más vendidos", async () => {
    const productos = [
      {
        productoId: 1,
        titulo: "Harry Potter",
        unidadesVendidas: 8,
        ingresos: 115536
      }
    ];

    window.fetch.and.resolveTo(
      respuestaJSON(productos)
    );

    const resultado =
      await obtenerProductosMasVendidosAPI();

    verificarConsulta(
      "/reportes/productos-mas-vendidos"
    );

    expect(resultado).toEqual(productos);
  });

  // 3. Ventas por categoría.
  it("debe recuperar las ventas por categoría", async () => {
    const categorias = [
      {
        categoria: "Fantasía",
        unidadesVendidas: 12,
        ingresos: 185536
      },
      {
        categoria: "Terror",
        unidadesVendidas: 1,
        ingresos: 11297
      }
    ];

    window.fetch.and.resolveTo(
      respuestaJSON(categorias)
    );

    const resultado =
      await obtenerVentasPorCategoriaAPI();

    verificarConsulta(
      "/reportes/ventas-por-categoria"
    );

    expect(resultado).toEqual(categorias);
  });

  // 4. Ventas mensuales con año.
  it("debe consultar las ventas mensuales de un año específico", async () => {
    const ventas = [
      {
        anio: 2026,
        mes: 12,
        totalOrdenes: 4,
        ingresos: 196833
      }
    ];

    window.fetch.and.resolveTo(
      respuestaJSON(ventas)
    );

    const controlador = new AbortController();

    const resultado = await obtenerVentasMensualesAPI(
      2026,
      controlador.signal
    );

    verificarConsulta(
      "/reportes/ventas-mensuales?anio=2026",
      controlador.signal
    );

    expect(resultado).toEqual(ventas);
  });

  // 5. Ventas mensuales sin año.
  it("debe omitir el parámetro cuando no se indica el año mensual", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON([])
    );

    const resultado =
      await obtenerVentasMensualesAPI();

    verificarConsulta(
      "/reportes/ventas-mensuales"
    );

    expect(resultado).toEqual([]);
  });

  // 6. Ventas por temporada con año.
  it("debe consultar las ventas por temporada de un año específico", async () => {
    const temporadas = [
      {
        temporada: "Verano",
        totalOrdenes: 4,
        ingresos: 196833
      }
    ];

    window.fetch.and.resolveTo(
      respuestaJSON(temporadas)
    );

    const controlador = new AbortController();

    const resultado =
      await obtenerVentasPorTemporadaAPI(
        2026,
        controlador.signal
      );

    verificarConsulta(
      "/reportes/ventas-por-temporada?anio=2026",
      controlador.signal
    );

    expect(resultado).toEqual(temporadas);
  });

  // 7. Ventas por temporada sin año.
  it("debe omitir el parámetro cuando no se indica el año de temporada", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON([])
    );

    const resultado =
      await obtenerVentasPorTemporadaAPI();

    verificarConsulta(
      "/reportes/ventas-por-temporada"
    );

    expect(resultado).toEqual([]);
  });

  // 8. Inventario crítico.
  it("debe recuperar los productos con stock bajo", async () => {
    const productos = [
      {
        productoId: 1,
        titulo: "Harry Potter",
        categoria: "Fantasía",
        stock: 2
      }
    ];

    window.fetch.and.resolveTo(
      respuestaJSON(productos)
    );

    const resultado = await obtenerStockBajoAPI();

    verificarConsulta(
      "/reportes/stock-bajo"
    );

    expect(resultado).toEqual(productos);
  });

  // 9. Acceso denegado.
  it("debe gestionar el acceso denegado a los reportes", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        mensaje: "Acceso denegado."
      }, 403)
    );

    await expectAsync(
      obtenerResumenAPI()
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 403,
        message: "Acceso denegado."
      })
    );

    verificarConsulta(
      "/reportes/resumen"
    );
  });

  // 10. Error del servidor.
  it("debe gestionar un error del servidor al consultar reportes", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        mensaje: "Error interno del servidor."
      }, 500)
    );

    await expectAsync(
      obtenerVentasMensualesAPI(2026)
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 500,
        message: "Error interno del servidor."
      })
    );

    verificarConsulta(
      "/reportes/ventas-mensuales?anio=2026"
    );
  });
});
