import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  obtenerMisOrdenesAPI
} from "../../services/ordenesApiService";

function MisOrdenes() {
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function cargarOrdenes() {
      setCargando(true);
      setError("");
      setOrdenes([]);

      try {
        const datos = await obtenerMisOrdenesAPI(
          controller.signal
        );

        if (!controller.signal.aborted) {
          setOrdenes(datos);
        }

      } catch (error) {
        if (
          error.name !== "AbortError" &&
          !controller.signal.aborted
        ) {
          setError(error.message);
        }

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarOrdenes();

    return () => controller.abort();

  }, [intento]);

  const formatearPrecio = (valor) =>
    Number(valor).toLocaleString("es-CL");

  return (
    <main className="container py-5">
      <h1 className="mb-4">Mis compras</h1>

      {cargando && (
        <div className="text-center py-4">
          <div
            className="spinner-border text-success"
            role="status"
          />
          <p className="mt-3">Consultando tus compras...</p>
        </div>
      )}

      {error && (
        <div className="alert alert-danger">
          <p>{error}</p>

          <button
            className="btn btn-outline-danger"
            onClick={() => setIntento(i => i + 1)}
          >
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && ordenes.length === 0 && (
        <div className="text-center py-4">
          <h4>Todavía no tienes compras registradas</h4>

          <Link to="/productos" className="btn btn-success">
            Explorar catálogo
          </Link>
        </div>
      )}

      {!cargando && !error && ordenes.map(orden => (
        <div
          className="card shadow-sm mb-4"
          key={orden.id}
        >
          <div className="card-header">
            <strong>Orden: {orden.id}</strong>
          </div>

          <div className="card-body">
            <div className="row mb-3">
              <div className="col-md-6">
                <p>
                  <strong>Fecha:</strong>{" "}
                  {new Date(orden.fecha).toLocaleString("es-CL")}
                </p>

                <p>
                  <strong>Estado del pedido:</strong>{" "}
                  <span className="badge bg-secondary">
                    {orden.estadoPedido}
                  </span>
                </p>
              </div>

              <div className="col-md-6">
                <p>
                  <strong>Estado del pago:</strong>{" "}
                  {orden.estadoPago}
                </p>

                <p>
                  <strong>Total:</strong>{" "}
                  ${formatearPrecio(orden.total)}
                </p>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Precio unitario</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>

                <tbody>
                  {orden.productos.map(producto => (
                    <tr key={producto.id}>
                      <td>{producto.titulo}</td>
                      <td>{producto.cantidad}</td>
                      <td>
                        ${formatearPrecio(producto.precio)}
                      </td>
                      <td>
                        ${formatearPrecio(producto.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Link
              to={`/pago-exitoso/${orden.id}`}
              className="btn btn-outline-success"
            >
              Ver comprobante
            </Link>
          </div>
        </div>
      ))}
    </main>
  );
}

export default MisOrdenes;