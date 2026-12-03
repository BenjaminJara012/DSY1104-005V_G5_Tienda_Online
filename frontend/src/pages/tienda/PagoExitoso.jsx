import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  obtenerOrdenPorIdAPI
} from "../../services/ordenesApiService";

function PagoExitoso() {
  const { id } = useParams();

  const [orden, setOrden] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function cargarOrden() {
      setCargando(true);
      setError("");
      setOrden(null);

      try {
        const datos = await obtenerOrdenPorIdAPI(
          id,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setOrden(datos);
        }

      } catch (error) {
        if (
          error.name !== "AbortError" &&
          !controller.signal.aborted
        ) {
          setError(
            error.status === 404
              ? "No encontramos una compra con ese identificador."
              : error.message
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarOrden();

    return () => controller.abort();

  }, [id]);

  if (cargando) {
    return (
      <main className="container py-5 text-center">
        <div
          className="spinner-border text-success"
          role="status"
        />
        <p className="mt-3">Consultando tu compra...</p>
      </main>
    );
  }

  if (error || !orden || orden.estadoPago !== "aprobado") {
    return (
      <main className="container py-5 text-center">
        <h2>No se pudo mostrar la orden</h2>

        <p>
          {error || "No encontramos una compra aprobada."}
        </p>

        <Link
          to="/mis-ordenes"
          className="btn btn-outline-success"
        >
          Revisar mis compras
        </Link>
      </main>
    );
  }

  return (
    <main className="container py-5 text-center">
      <div
        className="card shadow-sm p-5 mx-auto"
        style={{ maxWidth: "600px" }}
      >
        <h1 className="text-success">
          ¡Pago aprobado!
        </h1>

        <p className="mt-3">
          Tu compra se registró correctamente.
        </p>

        <p>
          <strong>Número de orden:</strong>
          <br />
          {orden.id}
        </p>

        <p>
          <strong>Total pagado:</strong>
          <br />
          ${Number(orden.total).toLocaleString("es-CL")}
        </p>

        <p className="text-muted">
          Estado del pedido: {orden.estadoPedido}
        </p>

        <Link
          to="/mis-ordenes"
          className="btn btn-outline-success mt-3"
        >
          Ver mis compras
        </Link>

        <Link
          to="/productos"
          className="btn btn-success mt-3"
        >
          Seguir comprando
        </Link>
      </div>
    </main>
  );
}

export default PagoExitoso;