import {
  confirmarCompraAPI,
  obtenerMisOrdenesAPI,
  obtenerOrdenPorIdAPI,
  obtenerOrdenesAPI,
  actualizarEstadoOrdenAPI
} from "../src/services/ordenesApiService";

describe("Servicio de órdenes del backend", () => {
  const API = "http://localhost:8085/api/v1";

  const cliente = {
    nombre: "Cliente Demo",
    email: "cliente@ejemplo.cl",
    telefono: "+56912345678"
  };

  const envio = {
    direccion: "Avenida de Prueba 123",
    comuna: "Santiago",
    region: "Metropolitana"
  };

  const carrito = [
    {
      id: 1,
      titulo: "Harry Potter",
      precio: 14442,
      cantidad: 2
    }
  ];

  function respuestaJSON(datos, status = 200) {
    return new Response(JSON.stringify(datos), {
      status,
      headers: {
        "Content-Type": "application/json"
      }
    });
  }

  beforeEach(() => {
    localStorage.setItem(
      "sesionLibreria",
      JSON.stringify({
        id: 3,
        nombre: "Cliente Demo",
        email: "cliente@ejemplo.cl",
        rol: "CLIENTE",
        token: "token-prueba",
        refreshToken: "refresh-prueba"
      })
    );

    spyOn(window, "fetch");
  });

  afterEach(() => {
    localStorage.removeItem("sesionLibreria");
  });

  it("debe registrar una compra mediante POST", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        id: "ORD-PRUEBA",
        total: 28884
      }, 201)
    );

    const resultado = await confirmarCompraAPI(
      cliente,
      envio,
      carrito
    );

    const [url, opciones] =
      window.fetch.calls.mostRecent().args;

    expect(url).toBe(`${API}/ordenes`);
    expect(opciones.method).toBe("POST");
    expect(resultado.id).toBe("ORD-PRUEBA");
    expect(resultado.total).toBe(28884);
  });

  it("debe enviar solamente los datos necesarios de la compra", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({ id: "ORD-PRUEBA" }, 201)
    );

    await confirmarCompraAPI(
      cliente,
      envio,
      carrito
    );

    const [, opciones] =
      window.fetch.calls.mostRecent().args;

    const cuerpo = JSON.parse(opciones.body);

    expect(cuerpo).toEqual({
      cliente,
      envio,
      productos: [
        {
          id: 1,
          cantidad: 2
        }
      ]
    });

    expect(cuerpo.total).toBeUndefined();
    expect(cuerpo.productos[0].precio).toBeUndefined();
  });

  it("debe enviar el JWT del usuario autenticado", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON([])
    );

    await obtenerMisOrdenesAPI();

    const [, opciones] =
      window.fetch.calls.mostRecent().args;

    expect(
      opciones.headers.get("Authorization")
    ).toBe("Bearer token-prueba");
  });

  it("debe recuperar el historial de compras del cliente", async () => {
    const ordenes = [
      {
        id: "ORD-001",
        total: 35000
      }
    ];

    window.fetch.and.resolveTo(
      respuestaJSON(ordenes)
    );

    const resultado = await obtenerMisOrdenesAPI();

    const [url] =
      window.fetch.calls.mostRecent().args;

    expect(url).toBe(`${API}/ordenes/mis-ordenes`);
    expect(resultado).toEqual(ordenes);
  });

  it("debe recuperar una orden mediante su código", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        id: "ORD-001",
        total: 35000
      })
    );

    const resultado =
      await obtenerOrdenPorIdAPI("ORD-001");

    const [url] =
      window.fetch.calls.mostRecent().args;

    expect(url).toBe(`${API}/ordenes/ORD-001`);
    expect(resultado.id).toBe("ORD-001");
  });

  it("debe recuperar todas las órdenes administrativas", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON([])
    );

    const resultado = await obtenerOrdenesAPI();

    const [url] =
      window.fetch.calls.mostRecent().args;

    expect(url).toBe(`${API}/ordenes`);
    expect(resultado).toEqual([]);
  });

  it("debe actualizar el estado de una orden mediante PATCH", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        id: "ORD-001",
        estadoPedido: "preparando"
      })
    );

    const resultado = await actualizarEstadoOrdenAPI(
      "ORD-001",
      "preparando"
    );

    const [url, opciones] =
      window.fetch.calls.mostRecent().args;

    expect(url).toBe(
      `${API}/ordenes/ORD-001/estado`
    );

    expect(opciones.method).toBe("PATCH");

    expect(JSON.parse(opciones.body)).toEqual({
      estadoPedido: "preparando"
    });

    expect(resultado.estadoPedido).toBe("preparando");
  });

  it("debe gestionar una compra con stock insuficiente", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({
        mensaje: "Stock insuficiente."
      }, 409)
    );

    await expectAsync(
      confirmarCompraAPI(cliente, envio, carrito)
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 409,
        message: "Stock insuficiente."
      })
    );

    expect(window.fetch.calls.count()).toBe(1);
  });
});
