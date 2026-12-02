import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { obtenerProductosAPI } from "../../services/catalogoService";
import { obtenerOrdenesAPI } from "../../services/ordenesApiService";

export default function VendedorPage() {
  const { usuario } = useAuth();
    const [productos, setProductos] = useState([]);
    const [ordenes, setOrdenes] = useState([]);
    const [tab, setTab] = useState("productos");
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(true);
    const [intento, setIntento] = useState(0);

    // Consultar nuevamente al cambiar de pestaña
    // o actualizar manualmente el listado.
    useEffect(() => {
    const controller = new AbortController();

      async function consultar() {
        try {
          const datos = tab === "productos"
            ? await obtenerProductosAPI({
                signal: controller.signal
              })
            : await obtenerOrdenesAPI(
                controller.signal
              );

          if (controller.signal.aborted) {
            return;
          }

          if (tab === "productos") {
            setProductos(datos);
          } else {
            setOrdenes(datos);
          }

        } catch (error) {
          if (!controller.signal.aborted) {
            setError(
              error.message ||
              "No se pudieron consultar los datos de ms-tienda."
            );
          }
        } finally {
          if (!controller.signal.aborted) {
            setCargando(false);
          }
        }
      }

      consultar();

      return () => controller.abort();

    }, [tab, intento]);

    // Cambiar la sección activa del panel.
    function cambiarTab(nuevaTab) {
      if (nuevaTab === tab) {
        return;
      }

      setError("");
      setCargando(true);
      setTab(nuevaTab);
    }

    // Actualizar los datos de la sección actual.
    function actualizarListado() {
      setError("");
      setCargando(true);
      setIntento(anterior => anterior + 1);
    }


  const precio = valor =>
    Number(valor ?? 0).toLocaleString("es-CL", {
      style: "currency",
      currency: "CLP"
    });

  return (
    <main className="container py-5">
      <h1>Panel del vendedor</h1>
      <p className="text-muted">
        Bienvenido, {usuario?.nombre}
      </p>

      <div className="d-flex gap-2 mb-4 flex-wrap">
        <button
          className={`btn ${tab === "productos"
            ? "btn-success" : "btn-outline-success"}`}
          onClick={() => cambiarTab("productos")}>
          Productos
        </button>

        <button
          className={`btn ${tab === "ordenes"
            ? "btn-success" : "btn-outline-success"}`}
          onClick={() => cambiarTab("ordenes")}>
          Ordenes
        </button>

        <button
          className="btn btn-outline-secondary"
          onClick={actualizarListado}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      {error && (
        <div className="alert alert-warning">{error}</div>
      )}

      {cargando && <p>Cargando datos...</p>}

      {!cargando && !error && tab === "productos" && (
        <section>
          <h2 className="h4">Consulta de productos</h2>

          <div className="table-responsive">
            <table className="table table-striped table-bordered">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Libro</th>
                  <th>Precio</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((p, i) => (
                  <tr key={p.id ?? i}>
                    <td>{p.id}</td>
                    <td>{p.titulo ?? p.nombre}</td>
                    <td>{precio(p.precio)}</td>
                    <td>{p.stock ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {productos.length === 0 &&
            <p>No hay productos registrados.</p>}
        </section>
      )}

      {!cargando && !error && tab === "ordenes" && (
        <section>
          <h2 className="h4">Consulta de ordenes</h2>

          <div className="table-responsive">
            <table className="table table-striped table-bordered">
              <thead>
                <tr>
                  <th>Orden</th>
                  <th>Fecha</th>
                  <th>Total</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {ordenes.map((o, i) => (
                  <tr key={o.codigo ?? o.id ?? i}>
                    <td>{o.codigo ?? o.id}</td>
                    <td>{o.fecha ?? o.fechaCreacion ?? "-"}</td>
                    <td>{precio(o.total)}</td>
                    <td>{o.estado ?? o.estadoPedido ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {ordenes.length === 0 &&
            <p>No hay ordenes registradas.</p>}
        </section>
      )}
    </main>
  );
}
