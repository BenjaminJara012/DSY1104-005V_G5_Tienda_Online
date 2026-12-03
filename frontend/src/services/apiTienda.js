import {
    obtenerSesion,
    renovarSesion
} from "./authService";

const API_URL = (
    import.meta.env.VITE_TIENDA_API_URL ||
    "http://localhost:8085/api/v1"
).replace(/\/+$/, "");

// Genera un error cuando no existe una sesión válida.
function errorSesion() {
    const error = new Error(
        "Tu sesión ha expirado. Inicia sesión nuevamente."
    );

    error.status = 401;

    return error;
}

// Comprueba que la solicitud siga perteneciendo al mismo usuario.
function mismoUsuario(original, actual) {
    return Boolean(
        original &&
        actual &&
        original.id === actual.id &&
        original.email === actual.email &&
        original.rol === actual.rol
    );
}

// Ejecuta una solicitud HTTP al microservicio de tienda.
async function ejecutarSolicitud(endpoint, opciones, token) {
    const headers = new Headers(opciones.headers);

    headers.set("Accept", "application/json");

    if (opciones.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    let respuesta;

    try {
        respuesta = await fetch(`${API_URL}${endpoint}`, {
            ...opciones,
            headers
        });
    } catch (error) {
        if (error.name === "AbortError") {
            throw error;
        }

        throw new Error(
            "No se pudo establecer conexión con el servidor."
        );
    }

    // Las respuestas 204 no contienen un cuerpo.
    if (respuesta.status === 204) {
        return null;
    }

    const tipoContenido =
        respuesta.headers.get("Content-Type") || "";

    const datos = tipoContenido.includes("application/json")
        ? await respuesta.json()
        : await respuesta.text();

    // Gestiona las respuestas HTTP de error.
    if (!respuesta.ok) {
        const error = new Error(
            datos?.mensaje ||
            datos?.message ||
            `Error HTTP ${respuesta.status}`
        );

        error.status = respuesta.status;
        error.datos = datos;

        throw error;
    }

    return datos;
}

// Centraliza las solicitudes públicas y autenticadas.
export async function solicitarTienda(
    endpoint,
    opciones = {}
) {
    const {
        autenticado = false,
        ...opcionesFetch
    } = opciones;

    // Las consultas públicas no necesitan JWT.
    if (!autenticado) {
        return ejecutarSolicitud(
            endpoint,
            opcionesFetch,
            null
        );
    }

    const sesionOriginal = obtenerSesion();

    if (!sesionOriginal) {
        throw errorSesion();
    }

    try {
        return await ejecutarSolicitud(
            endpoint,
            opcionesFetch,
            sesionOriginal.token
        );
    } catch (error) {
        // Solo se intenta renovar ante una respuesta 401.
        if (error.status !== 401) {
            throw error;
        }

        let sesionActual = obtenerSesion();

        if (!mismoUsuario(sesionOriginal, sesionActual)) {
            throw errorSesion();
        }

        // Evita renovar nuevamente si otra solicitud
        // ya actualizó el token.
        if (sesionActual.token === sesionOriginal.token) {
            try {
                await renovarSesion();
            } catch (errorRenovacion) {
                if (errorRenovacion.status === 401) {
                    throw errorSesion();
                }

                throw new Error(
                    "No se pudo renovar la sesión. Intenta nuevamente."
                );
            }
        }

        sesionActual = obtenerSesion();

        if (!mismoUsuario(sesionOriginal, sesionActual)) {
            throw errorSesion();
        }

        // Reintenta la solicitud una única vez.
        return ejecutarSolicitud(
            endpoint,
            opcionesFetch,
            sesionActual.token
        );
    }
}