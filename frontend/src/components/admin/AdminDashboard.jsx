
import { useEffect, useState } from "react";

import {
  obtenerResumenAPI,
  obtenerStockBajoAPI
} from "../../services/reportesApiService";

// Formatear los ingresos en pesos chilenos.
const formatoPrecio = (valor) =>
  `$${Number(valor).toLocaleString("es-CL")}`;

export default function AdminDashboard() {
  const [resumen, setResumen] = useState(null);
  const [stockBajo, setStockBajo] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  // Consultar los indicadores y las alertas del backend.
  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;

    async function cargarDashboard() {
      setCargando(true);
      setError("");

      try {
        const [datosResumen, datosStock] = await Promise.all([
          obtenerResumenAPI(signal),
          obtenerStockBajoAPI(signal)
        ]);

        if (signal.aborted) return;

        setResumen(datosResumen);
        setStockBajo(datosStock);

      } catch (error) {
        if (signal.aborted) return;

        setError(
          error.message ||
          "No se pudo cargar el Dashboard."
        );

      } finally {
        if (!signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarDashboard();

    return () => controlador.abort();
  }, [intento]);

  // Solicitar nuevamente los datos al backend.
  const actualizarDashboard = () => {
    setIntento((anterior) => anterior + 1);
  };

  return (
    <section>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 className="h4 mb-0">
          Métricas principales
        </h2>

        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={actualizarDashboard}
          disabled={cargando}
        >
          Actualizar datos
        </button>
      </div>

      <p className="text-muted">
        Indicadores comerciales obtenidos desde el
        microservicio de tienda.
      </p>

      {cargando ? (
        <div
          className="text-center py-5"
          role="status"
        >
          <div
            className="spinner-border text-primary"
            aria-hidden="true"
          />

          <p className="mt-3">
            Cargando indicadores administrativos...
          </p>
        </div>

      ) : error ? (
        <div className="alert alert-danger" role="alert">
          <p>{error}</p>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={actualizarDashboard}
          >
            Reintentar
          </button>
        </div>

      ) : resumen && (
        <>
          <div className="row g-3 mb-4">

            {[
              {
                etiqueta: "Ingresos totales",
                valor: formatoPrecio(resumen.ingresosTotales),
                clase: "text-success"
              },
              {
                etiqueta: "Órdenes aprobadas",
                valor: resumen.totalOrdenes,
                clase: "text-primary"
              },
              {
                etiqueta: "Unidades vendidas",
                valor: resumen.unidadesVendidas,
                clase: "text-primary"
              },
              {
                etiqueta: "Productos activos",
                valor: resumen.productosActivos,
                clase: ""
              },
              {
                etiqueta: "Productos con stock bajo",
                valor: resumen.productosStockBajo,
                clase: "text-danger"
              }
            ].map(({ etiqueta, valor, clase }) => (
              <div
                className="col-12 col-sm-6 col-lg"
                key={etiqueta}
              >
                <div className="card h-100 shadow-sm">
                  <div className="card-body">
                    <h3 className="h6 text-muted">
                      {etiqueta}
                    </h3>

                    <p className={`fs-3 fw-bold mb-0 ${clase}`}>
                      {valor}
                    </p>
                  </div>
                </div>
              </div>
            ))}

          </div>

          <div className="card shadow-sm">
            <div className="card-header bg-white">
              <h3 className="h5 mb-0">
                Alertas de inventario
              </h3>
            </div>

            <div className="card-body">
              <p className="text-muted">
                Productos activos con cinco unidades
                disponibles o menos.
              </p>

              {stockBajo.length === 0 ? (
                <div className="alert alert-success mb-0">
                  No hay productos con stock bajo.
                </div>

              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th scope="col">Producto</th>
                        <th scope="col">Categoría</th>
                        <th scope="col">Stock</th>
                        <th scope="col">Estado</th>
                      </tr>
                    </thead>

                    <tbody>
                      {stockBajo.map((producto) => (
                        <tr key={producto.productoId}>
                          <td>{producto.titulo}</td>
                          <td>{producto.categoria}</td>
                          <td>{producto.stock}</td>

                          <td>
                            <span
                              className={`badge ${
                                producto.stock === 0
                                  ? "bg-danger"
                                  : "bg-warning text-dark"
                              }`}
                            >
                              {producto.stock === 0
                                ? "Agotado"
                                : "Stock bajo"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
