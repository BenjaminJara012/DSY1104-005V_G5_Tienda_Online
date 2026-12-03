import { useEffect, useState } from "react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";

import {
  obtenerProductosMasVendidosAPI,
  obtenerVentasPorCategoriaAPI,
  obtenerVentasMensualesAPI,
  obtenerVentasPorTemporadaAPI,
  obtenerStockBajoAPI
} from "../../services/reportesApiService";

const MESES = [
  "Ene", "Feb", "Mar", "Abr",
  "May", "Jun", "Jul", "Ago",
  "Sep", "Oct", "Nov", "Dic"
];

const COLORES = [
  "#0d6efd",
  "#198754",
  "#ffc107",
  "#dc3545",
  "#6f42c1",
  "#0dcaf0",
  "#fd7e14",
  "#6c757d"
];

const COLORES_TEMPORADAS = {
  verano: "#ffc107",
  otoño: "#fd7e14",
  invierno: "#0d6efd",
  primavera: "#198754"
};

const ANIO_ACTUAL = Number(
  new Intl.DateTimeFormat("es-CL", {
    year: "numeric",
    timeZone: "America/Santiago"
  }).format(new Date())
);

const formatoPrecio = (valor) =>
  `$${Number(valor || 0).toLocaleString("es-CL")}`;

const formatoNumero = (valor) =>
  Number(valor || 0).toLocaleString("es-CL");

const formatoEjeMonetario = (valor) =>
  new Intl.NumberFormat("es-CL", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(valor);

// Contenedor reutilizable para los gráficos.
function TarjetaGrafico({
  titulo,
  descripcion,
  sinDatos,
  children
}) {
  return (
    <div className="card shadow-sm h-100">
      <div className="card-body">

        <h3 className="h5">{titulo}</h3>

        <p className="text-muted small">
          {descripcion}
        </p>

        {sinDatos ? (
          <div
            className="text-center text-muted py-5"
            style={{ minHeight: 300 }}
          >
            No hay ventas registradas para este reporte.
          </div>
        ) : (
          children
        )}

      </div>
    </div>
  );
}

export default function AdminReportes() {

  const [anio, setAnio] = useState(ANIO_ACTUAL);

  const [productosVendidos, setProductosVendidos] =
    useState([]);

  const [ventasCategoria, setVentasCategoria] =
    useState([]);

  const [ventasMensuales, setVentasMensuales] =
    useState([]);

  const [ventasTemporada, setVentasTemporada] =
    useState([]);

  const [stockBajo, setStockBajo] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  // Consultar los reportes reales del backend.
  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;

    async function cargarReportes() {
      setCargando(true);
      setError("");

      try {
        const [
          productos,
          categorias,
          mensuales,
          temporadas,
          inventario
        ] = await Promise.all([
          obtenerProductosMasVendidosAPI(signal),
          obtenerVentasPorCategoriaAPI(signal),
          obtenerVentasMensualesAPI(anio, signal),
          obtenerVentasPorTemporadaAPI(anio, signal),
          obtenerStockBajoAPI(signal)
        ]);

        if (signal.aborted) return;

        setProductosVendidos(productos);
        setVentasCategoria(categorias);
        setVentasMensuales(mensuales);
        setVentasTemporada(temporadas);
        setStockBajo(inventario);

      } catch (error) {
        if (signal.aborted) return;

        setError(
          error.message ||
          "No se pudieron cargar los reportes."
        );

      } finally {
        if (!signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarReportes();

    return () => controlador.abort();

  }, [anio, intento]);

  // Preparar el ranking de los diez libros más vendidos.
  const rankingProductos = [...productosVendidos]
    .sort(
      (a, b) =>
        Number(b.unidadesVendidas) -
        Number(a.unidadesVendidas)
    )
    .slice(0, 10)
    .map((producto) => ({
      ...producto,
      unidadesVendidas: Number(producto.unidadesVendidas),
      ingresos: Number(producto.ingresos)
    }));

  // Convertir el número del mes a su nombre abreviado.
  const datosMensuales = [...ventasMensuales]
    .sort((a, b) => a.mes - b.mes)
    .map((venta) => ({
      ...venta,
      nombreMes: MESES[venta.mes - 1],
      ingresos: Number(venta.ingresos),
      totalOrdenes: Number(venta.totalOrdenes)
    }));

  const datosTemporadas = ventasTemporada.map(
    (venta) => ({
      ...venta,
      ingresos: Number(venta.ingresos),
      totalOrdenes: Number(venta.totalOrdenes)
    })
  );

  const datosCategorias = ventasCategoria
    .map((venta) => ({
      ...venta,
      ingresos: Number(venta.ingresos),
      unidadesVendidas: Number(venta.unidadesVendidas)
    }))
    .filter((venta) => venta.ingresos > 0);

  const totalIngresosAnuales = datosMensuales.reduce(
    (total, venta) => total + venta.ingresos,
    0
  );

  const totalOrdenesAnuales = datosMensuales.reduce(
    (total, venta) => total + venta.totalOrdenes,
    0
  );

  const totalIngresosCategorias = datosCategorias.reduce(
    (total, venta) => total + venta.ingresos,
    0
  );

  const aniosDisponibles = Array.from(
    { length: ANIO_ACTUAL - 2000 + 1 },
    (_, indice) => ANIO_ACTUAL - indice
  );

  const actualizarReportes = () => {
    setIntento((anterior) => anterior + 1);
  };

  return (
    <section>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">

        <div>
          <h2 className="h4 mb-1">
            Reportes y estadísticas
          </h2>

          <p className="text-muted mb-0">
            Análisis de ventas e inventario de la librería.
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">

          <label
            htmlFor="anio-reportes"
            className="fw-semibold"
          >
            Año:
          </label>

          <select
            id="anio-reportes"
            className="form-select w-auto"
            value={anio}
            onChange={(evento) =>
              setAnio(Number(evento.target.value))
            }
          >
            {aniosDisponibles.map((valor) => (
              <option key={valor} value={valor}>
                {valor}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-outline-primary"
            disabled={cargando}
            onClick={actualizarReportes}
          >
            Actualizar reportes
          </button>

        </div>
      </div>

      <p className="text-muted small">
        El año seleccionado se aplica a las ventas
        mensuales y por temporada. El ranking y las
        categorías consideran todas las ventas aprobadas.
      </p>

      {cargando ? (
        <div className="text-center py-5" role="status">

          <div
            className="spinner-border text-primary"
            aria-hidden="true"
          />

          <p className="mt-3">
            Cargando reportes...
          </p>

        </div>

      ) : error ? (
        <div className="alert alert-danger" role="alert">

          <p>{error}</p>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={actualizarReportes}
          >
            Reintentar
          </button>

        </div>

      ) : (
        <>

          {/* Indicadores del año seleccionado */}
          <div className="row g-3 mb-4">

            <div className="col-md-6">
              <div className="card shadow-sm h-100">
                <div className="card-body">

                  <p className="text-muted mb-2">
                    Ingresos del año {anio}
                  </p>

                  <h3 className="h3 text-success mb-0">
                    {formatoPrecio(totalIngresosAnuales)}
                  </h3>

                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card shadow-sm h-100">
                <div className="card-body">

                  <p className="text-muted mb-2">
                    Órdenes aprobadas del año {anio}
                  </p>

                  <h3 className="h3 text-primary mb-0">
                    {formatoNumero(totalOrdenesAnuales)}
                  </h3>

                </div>
              </div>
            </div>

          </div>

          <div className="row g-4 mb-4">

            {/* Gráfico 1: productos más vendidos */}
            <div className="col-12 col-xl-6">

              <TarjetaGrafico
                titulo="Productos más vendidos"
                descripcion="Ranking histórico de los diez libros con más unidades vendidas."
                sinDatos={rankingProductos.length === 0}
              >

                <ResponsiveContainer
                  width="100%"
                  height={Math.max(
                    300,
                    rankingProductos.length * 50
                  )}
                >

                  <BarChart
                    data={rankingProductos}
                    layout="vertical"
                    margin={{
                      top: 10,
                      right: 20,
                      left: 5,
                      bottom: 10
                    }}
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      type="number"
                      allowDecimals={false}
                    />

                    <YAxis
                      type="category"
                      dataKey="titulo"
                      width={145}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(titulo) =>
                        titulo.length > 22
                          ? `${titulo.slice(0, 22)}...`
                          : titulo
                      }
                    />

                    <Tooltip
                      formatter={(valor) => [
                        formatoNumero(valor),
                        "Unidades vendidas"
                      ]}
                    />

                    <Legend />

                    <Bar
                      dataKey="unidadesVendidas"
                      name="Unidades vendidas"
                      fill="#0d6efd"
                      radius={[0, 5, 5, 0]}
                      barSize={24}
                    />

                  </BarChart>

                </ResponsiveContainer>

              </TarjetaGrafico>

            </div>

            {/* Gráfico 2: ventas por temporada */}
            <div className="col-12 col-xl-6">

              <TarjetaGrafico
                titulo="Ventas por temporada"
                descripcion={`Ingresos por estación del año ${anio}.`}
                sinDatos={datosTemporadas.length === 0}
              >

                <ResponsiveContainer
                  width="100%"
                  height={300}
                >

                  <BarChart
                    data={datosTemporadas}
                    margin={{
                      top: 10,
                      right: 15,
                      left: 5,
                      bottom: 10
                    }}
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="temporada"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      tickFormatter={formatoEjeMonetario}
                      allowDecimals={false}
                    />

                    <Tooltip
                      formatter={(valor) => [
                        formatoPrecio(valor),
                        "Ingresos"
                      ]}
                    />

                    <Legend />

                    <Bar
                      dataKey="ingresos"
                      name="Ingresos"
                      radius={[5, 5, 0, 0]}
                    >

                      {datosTemporadas.map((venta) => (
                        <Cell
                          key={venta.temporada}
                          fill={
                            COLORES_TEMPORADAS[
                              venta.temporada.toLowerCase()
                            ] || "#6c757d"
                          }
                        />
                      ))}

                    </Bar>

                  </BarChart>

                </ResponsiveContainer>

              </TarjetaGrafico>

            </div>

            {/* Gráfico 3: ventas mensuales */}
            <div className="col-12 col-xl-6">

              <TarjetaGrafico
                titulo="Ventas mensuales"
                descripcion={`Evolución de los ingresos durante ${anio}.`}
                sinDatos={datosMensuales.length === 0}
              >

                <ResponsiveContainer
                  width="100%"
                  height={300}
                >

                  <LineChart
                    data={datosMensuales}
                    margin={{
                      top: 10,
                      right: 15,
                      left: 5,
                      bottom: 10
                    }}
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="nombreMes"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      tickFormatter={formatoEjeMonetario}
                      allowDecimals={false}
                    />

                    <Tooltip
                      formatter={(valor) => [
                        formatoPrecio(valor),
                        "Ingresos"
                      ]}
                    />

                    <Legend />

                    <Line
                      type="linear"
                      dataKey="ingresos"
                      name="Ingresos"
                      stroke="#198754"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                      activeDot={{ r: 7 }}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </TarjetaGrafico>

            </div>

            {/* Gráfico 4: ventas por categoría */}
            <div className="col-12 col-xl-6">

              <TarjetaGrafico
                titulo="Ventas por categoría"
                descripcion="Distribución histórica de los ingresos según categoría."
                sinDatos={datosCategorias.length === 0}
              >

                <ResponsiveContainer
                  width="100%"
                  height={300}
                >

                  <PieChart>

                    <Pie
                      data={datosCategorias}
                      dataKey="ingresos"
                      nameKey="categoria"
                      cx="50%"
                      cy="45%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={2}
                    >

                      {datosCategorias.map(
                        (categoria, indice) => (
                          <Cell
                            key={categoria.categoria}
                            fill={
                              COLORES[
                                indice % COLORES.length
                              ]
                            }
                          />
                        )
                      )}

                    </Pie>

                    <Tooltip
                      formatter={(valor) => [
                        formatoPrecio(valor),
                        "Ingresos"
                      ]}
                    />

                    <Legend />

                  </PieChart>

                </ResponsiveContainer>

                <div className="table-responsive">
                  <table className="table table-sm mb-0">

                    <thead>
                      <tr>
                        <th>Categoría</th>
                        <th>Ingresos</th>
                        <th>Participación</th>
                      </tr>
                    </thead>

                    <tbody>
                      {datosCategorias.map((categoria) => (
                        <tr key={categoria.categoria}>

                          <td>{categoria.categoria}</td>

                          <td>
                            {formatoPrecio(categoria.ingresos)}
                          </td>

                          <td>
                            {(
                              categoria.ingresos /
                              totalIngresosCategorias *
                              100
                            ).toLocaleString("es-CL", {
                              maximumFractionDigits: 1
                            })}%
                          </td>

                        </tr>
                      ))}
                    </tbody>

                  </table>
                </div>

              </TarjetaGrafico>

            </div>

          </div>

          {/* Reporte de inventario crítico */}
          <div className="card shadow-sm">

            <div className="card-body">

              <h3 className="h5">
                Reporte de stock crítico
              </h3>

              <p className="text-muted">
                Productos activos con cinco unidades o menos.
              </p>

              {stockBajo.length === 0 ? (
                <p className="text-success mb-0">
                  No hay productos con stock crítico.
                </p>

              ) : (
                <div className="table-responsive">

                  <table className="table table-bordered align-middle mb-0">

                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Categoría</th>
                        <th>Stock actual</th>
                        <th>Estado</th>
                      </tr>
                    </thead>

                    <tbody>
                      {stockBajo.map((producto) => (
                        <tr
                          key={producto.productoId}
                          data-testid="fila-stock-bajo"
                        >

                          <td>{producto.titulo}</td>

                          <td>{producto.categoria}</td>

                          <td className="text-danger fw-bold">
                            {producto.stock}
                          </td>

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
