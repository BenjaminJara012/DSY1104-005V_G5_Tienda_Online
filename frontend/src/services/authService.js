const API = "http://localhost:8086/api/v1/auth";
const CLAVE = "sesionLibreria";

export function obtenerSesion() {
  try {
    const u = JSON.parse(localStorage.getItem(CLAVE));
    return u?.token && u?.refreshToken ? u : null;
  } catch {
    return null;
  }
}

async function solicitar(endpoint, datos) {
  const r = await fetch(`${API}/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos)
  });

  if (!r.ok) {
    const error = new Error(
      r.status === 401
        ? "Credenciales o sesion invalidas."
        : "Error de autenticacion."
    );
    error.status = r.status;
    throw error;
  }

  return r.status === 204 ? null : r.json();
}

export async function iniciarSesion(email, password) {
  const u = await solicitar("login", { email, password });
  localStorage.setItem(CLAVE, JSON.stringify(u));
  return u;
}

let pendiente = null;

export async function renovarSesion() {
  if (pendiente) return pendiente;

  const u = obtenerSesion();
  if (!u) return null;

  pendiente = (async () => {
    try {
      const nuevo = await solicitar("refresh", {
        refreshToken: u.refreshToken
      });

      if (obtenerSesion()?.refreshToken !== u.refreshToken)
        return null;

      localStorage.setItem(CLAVE, JSON.stringify(nuevo));
      return nuevo;
    } catch (error) {
      if (error.status === 401 &&
          obtenerSesion()?.refreshToken === u.refreshToken) {
        localStorage.removeItem(CLAVE);
      }
      throw error;
    } finally {
      pendiente = null;
    }
  })();

  return pendiente;
}

export function obtenerToken() {
  return obtenerSesion()?.token || null;
}

export async function cerrarSesion() {
  const u = obtenerSesion();
  localStorage.removeItem(CLAVE);

  if (u) {
    await solicitar("logout", {
      refreshToken: u.refreshToken
    });
  }
}
