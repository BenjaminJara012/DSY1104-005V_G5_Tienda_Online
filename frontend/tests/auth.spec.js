import {
  iniciarSesion,
  obtenerSesion,
  obtenerToken,
  renovarSesion,
  cerrarSesion
} from "../src/services/authService";

describe("Autenticacion JWT", () => {
  const clave = "sesionLibreria";

  const sesion = {
    id: 1,
    nombre: "Administrador",
    email: "admin@ejemplo.cl",
    rol: "ADMIN",
    token: "token-prueba",
    refreshToken: "refresh-prueba"
  };

  function respuesta(datos, status = 200) {
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: async () => datos
    });
  }

  beforeEach(() => {
    localStorage.removeItem(clave);
    spyOn(window, "fetch");
  });

  afterEach(() => {
    localStorage.removeItem(clave);
  });

  it("debe iniciar sesion y guardar el JWT", async () => {
    window.fetch.and.returnValue(respuesta(sesion));

    await iniciarSesion("admin@ejemplo.cl", "password");

    expect(obtenerSesion()).toEqual(sesion);
    expect(obtenerToken()).toBe("token-prueba");
  });

  it("debe rechazar credenciales incorrectas", async () => {
    window.fetch.and.returnValue(respuesta({}, 401));

    await expectAsync(
      iniciarSesion("correo", "incorrecta")
    ).toBeRejected();

    expect(obtenerSesion()).toBeNull();
  });

  it("debe recuperar una sesion persistida", () => {
    localStorage.setItem(clave, JSON.stringify(sesion));

    expect(obtenerSesion()).toEqual(sesion);
  });

  it("debe devolver null cuando no existe sesion", () => {
    expect(obtenerSesion()).toBeNull();
    expect(obtenerToken()).toBeNull();
  });

  it("debe manejar una sesion corrupta", () => {
    localStorage.setItem(clave, "json-invalido");

    expect(obtenerSesion()).toBeNull();
  });

  it("debe renovar el token y guardar la nueva sesion", async () => {
    localStorage.setItem(clave, JSON.stringify(sesion));

    const nueva = {
      ...sesion,
      token: "token-renovado",
      refreshToken: "refresh-renovado"
    };

    window.fetch.and.returnValue(respuesta(nueva));

    await renovarSesion();

    expect(obtenerToken()).toBe("token-renovado");
    expect(obtenerSesion().refreshToken).toBe("refresh-renovado");
  });

  it("debe eliminar la sesion si el refresh es invalido", async () => {
    localStorage.setItem(clave, JSON.stringify(sesion));

    window.fetch.and.returnValue(respuesta({}, 401));

    await expectAsync(renovarSesion()).toBeRejected();

    expect(obtenerSesion()).toBeNull();
  });

  it("debe cerrar sesion y eliminar el token", async () => {
    localStorage.setItem(clave, JSON.stringify(sesion));

    window.fetch.and.returnValue(respuesta(null, 204));

    await cerrarSesion();

    expect(obtenerSesion()).toBeNull();
    expect(obtenerToken()).toBeNull();
    expect(window.fetch).toHaveBeenCalled();
  });
});
