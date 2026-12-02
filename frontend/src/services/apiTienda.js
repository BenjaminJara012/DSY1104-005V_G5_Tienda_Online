const API_URL = (
  import.meta.env.VITE_TIENDA_API_URL ||
  "http://localhost:8085/api"
).replace(/\/+$/, "");

    // Centraliza las solicitudes HTTP al microservicio de tienda.
    export async function solicitarTienda(
    endpoint,
    opciones = {}
    ) {
    const headers = new Headers(opciones.headers);

    headers.set("Accept", "application/json");

    if (opciones.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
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