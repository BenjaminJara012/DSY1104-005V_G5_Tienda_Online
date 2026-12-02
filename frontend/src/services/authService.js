
const API = "http://localhost:8086/api/v1/auth";
const CLAVE = "sesionLibreria";

export const EVENTO_SESION = "sesionLibreriaActualizada";

// Notifica a React cuando cambia la sesión.
function notificarCambioSesion() {
  window.dispatchEvent(new Event(EVENTO_SESION));
}

// Guarda la sesión y notifica su actualización.
function guardarSesion(usuario) {
  localStorage.setItem(CLAVE, JSON.stringify(usuario));
  notificarCambioSesion();
}

// Elimina la sesión y notifica su cierre.
function eliminarSesion() {
  localStorage.removeItem(CLAVE);
  notificarCambioSesion();
}

// Recupera la sesión almacenada.
export function obtenerSesion() {
  try {
    const u = JSON.parse(localStorage.getItem(CLAVE));

    return u?.token && u?.refreshToken ? u : null;
  } catch {
    return null;
  }
}

// Realiza solicitudes al microservicio de autenticación.
async function solicitar(endpoint, datos) {
  const r = await fetch(`${API}/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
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

// Autentica al usuario y almacena sus tokens.
export async function iniciarSesion(email, password) {
  const u = await solicitar("login", {
    email,
    password
  });

  guardarSesion(u);

  return u;
}

let pendiente = null;

// Renueva el JWT utilizando el refresh token.
export async function renovarSesion() {
  if (pendiente) return pendiente;

  const u = obtenerSesion();

  if (!u) return null;

  pendiente = (async () => {
    try {
      const nuevo = await solicitar("refresh", {
        refreshToken: u.refreshToken
      });

      // Evita restaurar una sesión cerrada o reemplazada.
      if (
        obtenerSesion()?.refreshToken !== u.refreshToken
      ) {
        return null;
      }

      guardarSesion(nuevo);

      return nuevo;

    } catch (error) {
      // Elimina la sesión únicamente si el refresh
      // token fue rechazado definitivamente.
      if (
        error.status === 401 &&
        obtenerSesion()?.refreshToken === u.refreshToken
      ) {
        eliminarSesion();
      }

      throw error;

    } finally {
      pendiente = null;
    }
  })();

  return pendiente;
}

// Recupera el token de acceso actual.
export function obtenerToken() {
  return obtenerSesion()?.token || null;
}

// Cierra la sesión local y revoca el refresh token.
export async function cerrarSesion() {
  const u = obtenerSesion();

  eliminarSesion();

  if (u) {
    await solicitar("logout", {
      refreshToken: u.refreshToken
    });
  }
}
