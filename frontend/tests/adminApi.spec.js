import {
  obtenerTodosProductosAPI,
  crearProductoAPI,
  actualizarProductoAPI,
  desactivarProductoAPI,
  reactivarProductoAPI,
  crearCategoriaAPI,
  actualizarCategoriaAPI,
  eliminarCategoriaAPI
} from "../src/services/adminApiService";

describe("Servicio de administración del backend", () => {

  const API = "http://localhost:8085/api/v1";

  const producto = {
    titulo: "Libro de prueba",
    precio: 15000,
    stock: 10,
    categoriaId: 2,
    imagen: "/img/hp1.jpg",
    descripcion: "Descripción de prueba",
    oferta: true,
    descuento: 20
  };

  const categoria = {
    nombre: "Ciencia ficción",
    descripcion: "Libros de ciencia ficción"
  };

  function respuestaJSON(datos, status = 200) {
    return new Response(JSON.stringify(datos), {
      status,
      headers: {
        "Content-Type": "application/json"
      }
    });
  }

  // Comprobar los datos de la solicitud HTTP.
  function verificarSolicitud(
    ruta,
    metodo = "GET",
    cuerpo
  ) {
    expect(window.fetch.calls.count()).toBe(1);

    const [url, opciones] =
      window.fetch.calls.mostRecent().args;

    expect(url).toBe(`${API}${ruta}`);

    expect(opciones.method || "GET").toBe(metodo);

    expect(
      opciones.headers.get("Authorization")
    ).toBe("Bearer token-admin-prueba");

    if (cuerpo !== undefined) {
      expect(JSON.parse(opciones.body))
        .toEqual(cuerpo);

      expect(
        opciones.headers.get("Content-Type")
      ).toBe("application/json");
    } else {
      expect(opciones.body).toBeUndefined();
    }

    return opciones;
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

  // 1. Recuperar productos activos e inactivos.
  it("debe recuperar todos los productos administrativos", async () => {
    const productos = [
      { id: 1, titulo: "Libro activo", activo: true },
      { id: 2, titulo: "Libro inactivo", activo: false }
    ];

    window.fetch.and.resolveTo(
      respuestaJSON(productos)
    );

    const controlador = new AbortController();

    const resultado = await obtenerTodosProductosAPI(
      controlador.signal
    );

    const opciones = verificarSolicitud(
      "/productos/todos"
    );

    expect(opciones.signal).toBe(controlador.signal);

    expect(resultado).toEqual(productos);
  });

  // 2. Crear un producto.
  it("debe crear un producto mediante POST", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        id: 11,
        ...producto,
        activo: true
      }, 201)
    );

    const resultado = await crearProductoAPI(producto);

    verificarSolicitud(
      "/productos",
      "POST",
      producto
    );

    expect(resultado.id).toBe(11);
    expect(resultado.activo).toBeTrue();
  });

  // 3. Actualizar un producto.
  it("debe actualizar un producto mediante PUT", async () => {
    const actualizado = {
      ...producto,
      precio: 18000,
      stock: 5
    };

    window.fetch.and.resolveTo(
      respuestaJSON({
        id: 11,
        ...actualizado
      })
    );

    const resultado = await actualizarProductoAPI(
      11,
      actualizado
    );

    verificarSolicitud(
      "/productos/11",
      "PUT",
      actualizado
    );

    expect(resultado.precio).toBe(18000);
    expect(resultado.stock).toBe(5);
  });

  // 4. Desactivar un producto.
  it("debe desactivar un producto mediante DELETE", async () => {
    window.fetch.and.resolveTo(
      new Response(null, { status: 204 })
    );

    const resultado = await desactivarProductoAPI(11);

    verificarSolicitud(
      "/productos/11",
      "DELETE"
    );

    expect(resultado).toBeNull();
  });

  // 5. Reactivar un producto.
  it("debe reactivar un producto mediante PATCH", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        id: 11,
        activo: true
      })
    );

    const resultado = await reactivarProductoAPI(11);

    verificarSolicitud(
      "/productos/11/reactivar",
      "PATCH"
    );

    expect(resultado.activo).toBeTrue();
  });

  // 6. Crear una categoría.
  it("debe crear una categoría mediante POST", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        id: 5,
        ...categoria
      }, 201)
    );

    const resultado = await crearCategoriaAPI(
      categoria
    );

    verificarSolicitud(
      "/categorias",
      "POST",
      categoria
    );

    expect(resultado.id).toBe(5);
    expect(resultado.nombre).toBe("Ciencia ficción");
  });

  // 7. Actualizar una categoría.
  it("debe actualizar una categoría mediante PUT", async () => {
    const actualizada = {
      nombre: "Ciencia ficción editada",
      descripcion: "Descripción actualizada"
    };

    window.fetch.and.resolveTo(
      respuestaJSON({
        id: 5,
        ...actualizada
      })
    );

    const resultado = await actualizarCategoriaAPI(
      5,
      actualizada
    );

    verificarSolicitud(
      "/categorias/5",
      "PUT",
      actualizada
    );

    expect(resultado.nombre)
      .toBe("Ciencia ficción editada");
  });

  // 8. Eliminar una categoría.
  it("debe eliminar una categoría mediante DELETE", async () => {
    window.fetch.and.resolveTo(
      new Response(null, { status: 204 })
    );

    const resultado = await eliminarCategoriaAPI(5);

    verificarSolicitud(
      "/categorias/5",
      "DELETE"
    );

    expect(resultado).toBeNull();
  });

  // 9. Categoría con productos asociados.
  it("debe gestionar un conflicto al eliminar una categoría", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        mensaje: "La categoría tiene productos asociados."
      }, 409)
    );

    await expectAsync(
      eliminarCategoriaAPI(2)
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 409,
        message: "La categoría tiene productos asociados."
      })
    );

    verificarSolicitud(
      "/categorias/2",
      "DELETE"
    );
  });

  // 10. Solicitud sin autenticación.
  it("debe rechazar una operación administrativa sin sesión", async () => {
    localStorage.removeItem("sesionLibreria");

    await expectAsync(
      crearProductoAPI(producto)
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 401
      })
    );

    expect(window.fetch).not.toHaveBeenCalled();
  });
});
