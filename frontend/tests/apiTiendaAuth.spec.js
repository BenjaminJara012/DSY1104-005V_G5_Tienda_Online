
import {
  solicitarTienda
} from "../src/services/apiTienda";

import {
  EVENTO_SESION
} from "../src/services/authService";

describe("Solicitudes HTTP autenticadas", () => {
  const sesion = {
    id: 3,
    nombre: "Cliente Demo",
    email: "cliente@ejemplo.cl",
    rol: "CLIENTE",
    token: "token-original",
    refreshToken: "refresh-original"
  };

  const sesionRenovada = {
    ...sesion,
    token: "token-renovado",
    refreshToken: "refresh-renovado"
  };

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
      JSON.stringify(sesion)
    );

    spyOn(window, "fetch");
  });

  afterEach(() => {
    localStorage.removeItem("sesionLibreria");
  });

  it("debe enviar el JWT en solicitudes protegidas", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON([])
    );

    await solicitarTienda("/ordenes/mis-ordenes", {
      autenticado: true
    });

    const [, opciones] =
      window.fetch.calls.mostRecent().args;

    expect(
      opciones.headers.get("Authorization")
    ).toBe("Bearer token-original");
  });

  it("no debe enviar JWT en consultas públicas", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON([])
    );

    await solicitarTienda("/productos");

    const [, opciones] =
      window.fetch.calls.mostRecent().args;

    expect(
      opciones.headers.has("Authorization")
    ).toBeFalse();
  });

  it("debe rechazar una solicitud protegida sin sesión", async () => {
    localStorage.removeItem("sesionLibreria");

    await expectAsync(
      solicitarTienda("/ordenes/mis-ordenes", {
        autenticado: true
      })
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 401
      })
    );

    expect(window.fetch).not.toHaveBeenCalled();
  });

  it("debe renovar el JWT y reintentar una solicitud rechazada", async () => {
    window.fetch.and.returnValues(
      Promise.resolve(
        respuestaJSON({}, 401)
      ),
      Promise.resolve(
        respuestaJSON(sesionRenovada)
      ),
      Promise.resolve(
        respuestaJSON([{ id: "ORD-001" }])
      )
    );

    const resultado = await solicitarTienda(
      "/ordenes/mis-ordenes",
      { autenticado: true }
    );

    expect(resultado).toEqual([
      { id: "ORD-001" }
    ]);

    expect(window.fetch.calls.count()).toBe(3);

    const [urlRefresh, opcionesRefresh] =
      window.fetch.calls.argsFor(1);

    expect(urlRefresh).toContain("/auth/refresh");

    expect(JSON.parse(opcionesRefresh.body)).toEqual({
      refreshToken: "refresh-original"
    });

    const [, opcionesReintento] =
      window.fetch.calls.argsFor(2);

    expect(
      opcionesReintento.headers.get("Authorization")
    ).toBe("Bearer token-renovado");

    expect(
      JSON.parse(
        localStorage.getItem("sesionLibreria")
      ).token
    ).toBe("token-renovado");
  });

  it("debe notificar cuando se renueva la sesión", async () => {
    const listener = jasmine.createSpy("listener");

    window.addEventListener(
      EVENTO_SESION,
      listener
    );

    try {
      window.fetch.and.returnValues(
        Promise.resolve(
          respuestaJSON({}, 401)
        ),
        Promise.resolve(
          respuestaJSON(sesionRenovada)
        ),
        Promise.resolve(
          respuestaJSON([])
        )
      );

      await solicitarTienda("/ordenes/mis-ordenes", {
        autenticado: true
      });

      expect(listener).toHaveBeenCalledTimes(1);

    } finally {
      window.removeEventListener(
        EVENTO_SESION,
        listener
      );
    }
  });

  it("debe eliminar y notificar una sesión definitivamente expirada", async () => {
    const listener = jasmine.createSpy("listener");

    window.addEventListener(
      EVENTO_SESION,
      listener
    );

    try {
      window.fetch.and.returnValues(
        Promise.resolve(
          respuestaJSON({}, 401)
        ),
        Promise.resolve(
          respuestaJSON({}, 401)
        )
      );

      await expectAsync(
        solicitarTienda("/ordenes/mis-ordenes", {
          autenticado: true
        })
      ).toBeRejectedWith(
        jasmine.objectContaining({
          status: 401
        })
      );

      expect(
        localStorage.getItem("sesionLibreria")
      ).toBeNull();

      expect(listener).toHaveBeenCalledTimes(1);
      expect(window.fetch.calls.count()).toBe(2);

    } finally {
      window.removeEventListener(
        EVENTO_SESION,
        listener
      );
    }
  });

  it("no debe renovar el token ante un error 403", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({}, 403)
    );

    await expectAsync(
      solicitarTienda("/reportes/resumen", {
        autenticado: true
      })
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 403
      })
    );

    expect(window.fetch.calls.count()).toBe(1);
  });

  it("no debe reintentar una solicitud ante un error 500", async () => {
    window.fetch.and.resolveTo(
      respuestaJSON({}, 500)
    );

    await expectAsync(
      solicitarTienda("/ordenes", {
        method: "POST",
        autenticado: true,
        body: JSON.stringify({})
      })
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 500
      })
    );

    expect(window.fetch.calls.count()).toBe(1);
  });

  it("debe conservar la sesión si falla temporalmente la renovación", async () => {
    window.fetch.and.returnValues(
      Promise.resolve(
        respuestaJSON({}, 401)
      ),
      Promise.resolve(
        respuestaJSON({}, 500)
      )
    );

    await expectAsync(
      solicitarTienda("/ordenes/mis-ordenes", {
        autenticado: true
      })
    ).toBeRejectedWithError(
      "No se pudo renovar la sesión. Intenta nuevamente."
    );

    expect(
      JSON.parse(
        localStorage.getItem("sesionLibreria")
      )
    ).toEqual(sesion);

    expect(window.fetch.calls.count()).toBe(2);
  });

  it("debe limitar la renovación a un único reintento", async () => {
    window.fetch.and.returnValues(
      Promise.resolve(
        respuestaJSON({}, 401)
      ),
      Promise.resolve(
        respuestaJSON(sesionRenovada)
      ),
      Promise.resolve(
        respuestaJSON({}, 401)
      )
    );

    await expectAsync(
      solicitarTienda("/ordenes/mis-ordenes", {
        autenticado: true
      })
    ).toBeRejectedWith(
      jasmine.objectContaining({
        status: 401
      })
    );

    expect(window.fetch.calls.count()).toBe(3);
  });
});
