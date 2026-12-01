import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { obtenerToken } from "../../services/authService";

const API = "http://localhost:8085/api";

export default function VendedorPage() {
  const { usuario } = useAuth();

  const [productos, setProductos] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [tab, setTab] = useState("productos");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function consultar() {
    setCargando(true);
    setError("");

    try {
      const headers = {
        Authorization: `Bearer ${obtenerToken()}`
      };

      const respuesta = await fetch(`${API}/${tab}`, { headers });

      if (!respuesta.ok) {
        throw new Error(`Error de consulta: ${respuesta.status}`);
      }

      const datos = await respuesta.json();

      if (tab === "productos") {
        setProductos(datos);
      } else {
        setOrdenes(datos);
      }
    } catch {
      setError("No se pudo consultar ms-tienda. Verifica que este ejecutandose en el puerto 8085 y que tengas permisos.");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    consultar();
  }, [tab]);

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
          onClick={() => setTab("productos")}>
          Productos
        </button>

        <button
          className={`btn ${tab === "ordenes"
            ? "btn-success" : "btn-outline-success"}`}
          onClick={() => setTab("ordenes")}>
          Ordenes
        </button>

        <button
          className="btn btn-outline-secondary"
          onClick={consultar}>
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
