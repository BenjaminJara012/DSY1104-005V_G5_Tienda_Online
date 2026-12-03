import {
  obtenerProductosAPI,
  obtenerProductoPorIdAPI,
  obtenerCategoriasAPI,
  obtenerProductosPorCategoriaAPI,
  obtenerProductosEnOfertaAPI,
  buscarProductosAPI
} from "../src/services/catalogoService";

describe("Servicio del catálogo del backend", () => {

  const BASE_URL = "http://localhost:8085/api/v1";

  let fetchMock;

  beforeEach(() => {
    fetchMock = spyOn(window, "fetch");
  });

  // Simula una respuesta exitosa del backend.
  function simularRespuesta(datos) {
    fetchMock.and.resolveTo(
      new Response(JSON.stringify(datos), {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      })
    );
  }

  it("debe recuperar todos los productos activos", async () => {
    const productos = [
      { id: 1, titulo: "Harry Potter" },
      { id: 8, titulo: "El Resplandor" }
    ];

    simularRespuesta(productos);

    const resultado = await obtenerProductosAPI();

    expect(resultado).toEqual(productos);

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/productos`,
      jasmine.any(Object)
    );
  });

  it("debe recuperar un producto por su ID", async () => {
    const producto = {
      id: 8,
      titulo: "El Resplandor"
    };

    simularRespuesta(producto);

    const resultado =
      await obtenerProductoPorIdAPI(8);

    expect(resultado).toEqual(producto);

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/productos/8`,
      jasmine.any(Object)
    );
  });

  it("debe recuperar las categorías registradas", async () => {
    const categorias = [
      { id: 2, nombre: "Fantasía" },
      { id: 3, nombre: "Romance" }
    ];

    simularRespuesta(categorias);

    const resultado = await obtenerCategoriasAPI();

    expect(resultado).toEqual(categorias);

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/categorias`,
      jasmine.any(Object)
    );
  });

  it("debe consultar productos por categoría", async () => {
    const productos = [
      {
        id: 1,
        titulo: "Harry Potter",
        categoriaId: 2
      }
    ];

    simularRespuesta(productos);

    const resultado =
      await obtenerProductosPorCategoriaAPI(2);

    expect(resultado).toEqual(productos);

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/productos/categoria/2`,
      jasmine.any(Object)
    );
  });

  it("debe consultar los productos en oferta", async () => {
    const productos = [
      {
        id: 1,
        titulo: "Harry Potter",
        oferta: true,
        descuento: 15
      }
    ];

    simularRespuesta(productos);

    const resultado =
      await obtenerProductosEnOfertaAPI();

    expect(resultado).toEqual(productos);

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/productos/ofertas`,
      jasmine.any(Object)
    );
  });

  it("debe codificar correctamente una búsqueda", async () => {
    const productos = [
      {
        id: 2,
        titulo: "Harry Potter y la Cámara Secreta"
      }
    ];

    simularRespuesta(productos);

    const resultado = await buscarProductosAPI(
      "  Cámara Secreta  "
    );

    expect(resultado).toEqual(productos);

    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE_URL}/productos/buscar?titulo=C%C3%A1mara+Secreta`,
      jasmine.any(Object)
    );
  });

});