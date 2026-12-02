
import { useEffect, useState, useRef } from "react";

import {
  obtenerOrdenesAPI,
  actualizarEstadoOrdenAPI
} from "../../services/ordenesApiService";

const SIGUIENTE_ESTADO = {
  pendiente: "preparando",
  preparando: "enviado",
  enviado: "entregado"
};

const COLORES_ESTADO = {
  pendiente: "bg-warning text-dark",
  preparando: "bg-primary",
  enviado: "bg-info text-dark",
  entregado: "bg-success"
};

const formatoPrecio = (valor) =>
  `$${Number(valor).toLocaleString("es-CL")}`;

const formatoFecha = (fecha) =>
  fecha
    ? new Date(fecha).toLocaleString("es-CL", {
        timeZone: "America/Santiago"
      })
    : "Sin fecha";

export default function AdminOrdenes() {

  const [ordenes, setOrdenes] = useState([]);
  const [ordenSeleccionadaId, setOrdenSeleccionadaId] =
    useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [intento, setIntento] = useState(0);

  const operacionEnCurso = useRef(false);

  // Recuperar todas las compras desde el backend.
  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;

    async function cargarOrdenes() {
      setCargando(true);
      setErrorCarga("");

      try {
        const datos = await obtenerOrdenesAPI(signal);

        if (signal.aborted) return;

        setOrdenes(datos);

      } catch (error) {
        if (signal.aborted) return;

        setErrorCarga(
          error.message ||
          "No se pudieron cargar las órdenes."
        );

      } finally {
        if (!signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarOrdenes();

    return () => controlador.abort();
  }, [intento]);

  // Obtener el detalle desde el listado actualizado.
  const ordenSeleccionada = ordenes.find(
    (orden) => orden.id === ordenSeleccionadaId
  );

  // Actualizar manualmente el listado.
  const actualizarListado = () => {
    setError("");
    setMensaje("");
    setIntento((anterior) => anterior + 1);
  };

  // Avanzar al siguiente estado permitido.
  const handleCambiarEstado = async (orden) => {
    if (operacionEnCurso.current) return;

    const siguienteEstado =
      SIGUIENTE_ESTADO[orden.estadoPedido];

    if (!siguienteEstado) return;

    if (!window.confirm(
      `¿Deseas cambiar el estado del pedido a "${siguienteEstado}"?`
    )) {
      return;
    }

    setError("");
    setMensaje("");

    operacionEnCurso.current = true;
    setGuardando(true);

    try {
      await actualizarEstadoOrdenAPI(
        orden.id,
        siguienteEstado
      );

      setMensaje(
        "Estado del pedido actualizado correctamente."
      );

      setIntento((anterior) => anterior + 1);

    } catch (error) {
      setError(
        error.message ||
        "No se pudo actualizar el estado del pedido."
      );

      // Recuperar el estado real si existe un conflicto.
      if (error.status === 409) {
        setIntento((anterior) => anterior + 1);
      }

    } finally {
      operacionEnCurso.current = false;
      setGuardando(false);
    }
  };

  return (
    <section>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 className="h4 mb-0">
          Órdenes e historial de compras
        </h2>

        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={actualizarListado}
          disabled={cargando || guardando}
        >
          Actualizar órdenes
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {mensaje && (
        <div className="alert alert-success" role="status">
          {mensaje}
        </div>
      )}

      {cargando ? (
        <div className="text-center py-5" role="status">
          <div
            className="spinner-border text-primary"
            aria-hidden="true"
          />

          <p className="mt-3">
            Cargando órdenes...
          </p>
        </div>

      ) : errorCarga ? (
        <div className="alert alert-danger" role="alert">
          <p>{errorCarga}</p>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={actualizarListado}
          >
            Reintentar
          </button>
        </div>

      ) : (
        <>
          <h3 className="h5">
            Órdenes registradas ({ordenes.length})
          </h3>

          {ordenes.length === 0 ? (
            <p>No hay compras registradas todavía.</p>

          ) : (
            <div className="table-responsive mb-4">
              <table className="table table-striped table-bordered align-middle">
                <thead>
                  <tr>
                    <th>Nº orden</th>
                    <th>Cliente</th>
                    <th>Fecha</th>
                    <th>Total</th>
                    <th>Estado de pago</th>
                    <th>Estado del pedido</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {ordenes.map((orden) => {
                    const siguienteEstado =
                      SIGUIENTE_ESTADO[orden.estadoPedido];

                    return (
                      <tr
                        key={orden.id}
                        data-testid="fila-orden"
                      >
                        <td className="text-break">
                          {orden.id}
                        </td>

                        <td>
                          {orden.cliente?.nombre ||
                            "Sin identificar"}
                        </td>

                        <td>
                          {formatoFecha(orden.fecha)}
                        </td>

                        <td>
                          {formatoPrecio(orden.total)}
                        </td>

                        <td>
                          <span
                            className={`badge text-capitalize ${
                              orden.estadoPago === "aprobado"
                                ? "bg-success"
                                : "bg-secondary"
                            }`}
                          >
                            {orden.estadoPago}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`badge text-capitalize ${
                              COLORES_ESTADO[orden.estadoPedido] ||
                              "bg-secondary"
                            }`}
                          >
                            {orden.estadoPedido}
                          </span>
                        </td>

                        <td>
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() =>
                                setOrdenSeleccionadaId(
                                  orden.id
                                )
                              }
                            >
                              Ver detalle
                            </button>

                            {siguienteEstado && (
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                disabled={guardando}
                                onClick={() =>
                                  handleCambiarEstado(orden)
                                }
                              >
                                Marcar como {siguienteEstado}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {ordenSeleccionada && (
            <article
              className="card shadow-sm mb-4"
              aria-label="Detalle de la orden"
            >
              <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                <h3 className="h5 mb-0">
                  Detalle de la compra
                </h3>

                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() =>
                    setOrdenSeleccionadaId(null)
                  }
                >
                  Cerrar detalle
                </button>
              </div>

              <div className="card-body">

                <h4 className="h5 text-success">
                  Relatos &amp; Páginas
                </h4>

                <p className="text-muted">
                  Comprobante de compra simulada
                </p>

                <p className="text-break">
                  <strong>Número de orden: </strong>
                  {ordenSeleccionada.id}
                </p>

                <p>
                  <strong>Fecha: </strong>
                  {formatoFecha(ordenSeleccionada.fecha)}
                </p>

                <hr />

                <div className="row g-3 mb-4">

                  <div className="col-md-6">
                    <h4 className="h6">
                      Datos del cliente
                    </h4>

                    <p className="mb-1">
                      <strong>Nombre: </strong>
                      {ordenSeleccionada.cliente?.nombre}
                    </p>

                    <p className="mb-1 text-break">
                      <strong>Correo: </strong>
                      {ordenSeleccionada.cliente?.email}
                    </p>

                    <p className="mb-1">
                      <strong>Teléfono: </strong>
                      {ordenSeleccionada.cliente?.telefono}
                    </p>
                  </div>

                  <div className="col-md-6">
                    <h4 className="h6">
                      Datos de envío
                    </h4>

                    <p className="mb-1">
                      <strong>Dirección: </strong>
                      {ordenSeleccionada.envio?.direccion}
                    </p>

                    <p className="mb-1">
                      <strong>Comuna: </strong>
                      {ordenSeleccionada.envio?.comuna}
                    </p>

                    <p className="mb-1">
                      <strong>Región: </strong>
                      {ordenSeleccionada.envio?.region}
                    </p>
                  </div>

                </div>

                <h4 className="h6">
                  Productos comprados
                </h4>

                <div className="table-responsive">
                  <table className="table table-bordered align-middle">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Precio original</th>
                        <th>Precio pagado</th>
                        <th>Cantidad</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>

                    <tbody>
                      {ordenSeleccionada.productos.map(
                        (producto) => (
                          <tr key={producto.id}>
                            <td>{producto.titulo}</td>

                            <td>
                              {formatoPrecio(
                                producto.precioOriginal
                              )}
                            </td>

                            <td>
                              {formatoPrecio(
                                producto.precio
                              )}
                            </td>

                            <td>{producto.cantidad}</td>

                            <td>
                              {formatoPrecio(
                                producto.subtotal
                              )}
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="text-end">
                  <h4 className="h5 text-success">
                    Total: {formatoPrecio(
                      ordenSeleccionada.total
                    )}
                  </h4>

                  <p className="mb-1">
                    <strong>Método de pago: </strong>
                    {ordenSeleccionada.metodoPago}
                  </p>

                  <p className="mb-1 text-capitalize">
                    <strong>Estado de pago: </strong>
                    {ordenSeleccionada.estadoPago}
                  </p>

                  <p className="mb-1 text-capitalize">
                    <strong>Estado del pedido: </strong>
                    {ordenSeleccionada.estadoPedido}
                  </p>
                </div>

              </div>
            </article>
          )}
        </>
      )}
    </section>
  );
}
