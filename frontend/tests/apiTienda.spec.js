import {
  solicitarTienda
} from "../src/services/apiTienda";

describe("Comunicación HTTP con ms-tienda", () => {

  let fetchMock;

  beforeEach(() => {
    fetchMock = spyOn(window, "fetch");
  });

  it("debe recuperar una respuesta JSON correctamente", async () => {
    const productos = [
      { id: 1, titulo: "Harry Potter" }
    ];

    fetchMock.and.resolveTo(
      new Response(JSON.stringify(productos), {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      })
    );

    const resultado = await solicitarTienda("/productos");

    expect(resultado).toEqual(productos);

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8085/api/v1/productos",
      jasmine.any(Object)
    );
  });

  it("debe gestionar errores de conexión", async () => {
    fetchMock.and.rejectWith(
      new TypeError("Failed to fetch")
    );

    await expectAsync(
      solicitarTienda("/productos")
    ).toBeRejectedWithError(
      "No se pudo establecer conexión con el servidor."
    );
  });

  it("debe gestionar un error HTTP 404", async () => {
    fetchMock.and.resolveTo(
      new Response(
        JSON.stringify({
          mensaje: "Producto no encontrado"
        }),
        {
          status: 404,
          headers: {
            "Content-Type": "application/json"
          }
        }
      )
    );

    await expectAsync(
      solicitarTienda("/productos/99999")
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 404,
        message: "Producto no encontrado"
      })
    );
  });

  it("debe gestionar un error HTTP 500", async () => {
    fetchMock.and.resolveTo(
      new Response("Error interno", {
        status: 500
      })
    );

    await expectAsync(
      solicitarTienda("/productos")
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 500,
        message: "Error HTTP 500"
      })
    );
  });

  it("debe devolver null para una respuesta 204", async () => {
    fetchMock.and.resolveTo(
      new Response(null, {
        status: 204
      })
    );

    const resultado = await solicitarTienda(
      "/productos/1",
      { method: "DELETE" }
    );

    expect(resultado).toBeNull();
  });

  it("debe configurar correctamente los encabezados HTTP", async () => {
    fetchMock.and.resolveTo(
      new Response("{}", {
        status: 201,
        headers: {
          "Content-Type": "application/json"
        }
      })
    );

    await solicitarTienda("/productos", {
      method: "POST",
      headers: {
        Authorization: "Bearer token-prueba"
      },
      body: JSON.stringify({
        titulo: "Libro de prueba"
      })
    });

    const opciones =
      fetchMock.calls.mostRecent().args[1];

    expect(opciones.method).toBe("POST");

    expect(
      opciones.headers.get("Accept")
    ).toBe("application/json");

    expect(
      opciones.headers.get("Content-Type")
    ).toBe("application/json");

    expect(
      opciones.headers.get("Authorization")
    ).toBe("Bearer token-prueba");
  });

  it("debe conservar los errores de cancelación", async () => {
    const errorCancelacion = new DOMException(
      "Solicitud cancelada",
      "AbortError"
    );

    fetchMock.and.rejectWith(errorCancelacion);

    await expectAsync(
      solicitarTienda("/productos")
    ).toBeRejectedWith(errorCancelacion);
  });

});