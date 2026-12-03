import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";

import {
  obtenerProductosAPI,
  obtenerProductoPorIdAPI
} from "../../services/catalogoService";

import {
  obtenerOrdenesAPI,
  obtenerOrdenPorIdAPI
} from "../../services/ordenesApiService";

// Formatea los valores monetarios en pesos chilenos.
function precio(valor) {
  return Number(valor ?? 0).toLocaleString("es-CL", {
    style: "currency",
    currency: "CLP"
  });
}

// Formatea las fechas de las órdenes.
function formatearFecha(valor) {
  if (!valor) return "-";

  const fecha = new Date(valor);

  return Number.isNaN(fecha.getTime())
    ? "-"
    : fecha.toLocaleString("es-CL");
}

export default function VendedorPage() {

  const { usuario } = useAuth();

  const [productos, setProductos] = useState([]);
  const [ordenes, setOrdenes] = useState([]);

  const [tab, setTab] = useState("productos");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [intento, setIntento] = useState(0);

  // Estados independientes para la consulta de detalles.
  const [seleccion, setSeleccion] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");

  // Consulta el listado de la pestaña activa.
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

        if (controller.signal.aborted) return;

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

  // Consulta individual del producto o la orden seleccionada.
  useEffect(() => {

    if (!seleccion) return;

    const controller = new AbortController();

    async function consultarDetalle() {

      try {

        const datos = seleccion.tipo === "producto"
          ? await obtenerProductoPorIdAPI(
              seleccion.id,
              { signal: controller.signal }
            )
          : await obtenerOrdenPorIdAPI(
              seleccion.id,
              controller.signal
            );

        if (!controller.signal.aborted) {
          setDetalle(datos);
        }

      } catch (error) {

        if (!controller.signal.aborted) {
          setErrorDetalle(
            error.message ||
            "No se pudo consultar el detalle."
          );
        }

      } finally {

        if (!controller.signal.aborted) {
          setCargandoDetalle(false);
        }

      }
    }

    consultarDetalle();

    return () => controller.abort();

  }, [seleccion]);

  // Cierra el detalle y limpia sus estados.
  function cerrarDetalle() {

    setSeleccion(null);
    setDetalle(null);
    setErrorDetalle("");
    setCargandoDetalle(false);

  }

  // Cambia la sección activa del panel.
  function cambiarTab(nuevaTab) {

    if (nuevaTab === tab) return;

    cerrarDetalle();

    setError("");
    setCargando(true);
    setTab(nuevaTab);

  }

  // Actualiza el listado de la sección actual.
  function actualizarListado() {

    cerrarDetalle();

    setError("");
    setCargando(true);
    setIntento(anterior => anterior + 1);

  }

  // Selecciona un producto o una orden para consultar.
  function verDetalle(tipo, id) {

    setDetalle(null);
    setErrorDetalle("");
    setCargandoDetalle(true);

    setSeleccion({ tipo, id });

  }

  return (

    <main className="container py-5">

      <h1>Panel del vendedor</h1>

      <p className="text-muted">
        Bienvenido, {usuario?.nombre}
      </p>

      <p className="text-muted">
        Consulta de productos y órdenes de venta.
        Acceso de solo lectura.
      </p>

      {/* Navegación del panel */}

      <div className="d-flex gap-2 mb-4 flex-wrap">

        <button
          className={`btn ${tab === "productos"
            ? "btn-success"
            : "btn-outline-success"}`}
          onClick={() => cambiarTab("productos")}
        >
          Productos
        </button>

        <button
          className={`btn ${tab === "ordenes"
            ? "btn-success"
            : "btn-outline-success"}`}
          onClick={() => cambiarTab("ordenes")}
        >
          Órdenes
        </button>

        <button
          className="btn btn-outline-secondary"
          onClick={actualizarListado}
          disabled={cargando}
        >
          Actualizar
        </button>

      </div>

      {/* Estados del listado */}

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {cargando && <p>Cargando datos...</p>}

      {/* Listado de productos */}

      {!cargando && !error && tab === "productos" && (

        <section>

          <h2 className="h4">Consulta de productos</h2>

          <div className="table-responsive">

            <table className="table table-striped table-bordered align-middle">

              <thead>
                <tr>
                  <th>ID</th>
                  <th>Libro</th>
                  <th>Categoría</th>
                  <th>Precio final</th>
                  <th>Stock</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>

                {productos.map(p => (

                  <tr key={p.id}>

                    <td>{p.id}</td>

                    <td>{p.titulo}</td>

                    <td>{p.categoria}</td>

                    <td>
                      {precio(p.precioFinal ?? p.precio)}
                    </td>

                    <td>{p.stock}</td>

                    <td>

                      <button
                        className="btn btn-sm btn-outline-success"
                        onClick={() =>
                          verDetalle("producto", p.id)
                        }
                      >
                        Ver detalle
                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          {productos.length === 0 && (
            <p>No hay productos registrados.</p>
          )}

        </section>

      )}

      {/* Listado de órdenes */}

      {!cargando && !error && tab === "ordenes" && (

        <section>

          <h2 className="h4">Consulta de órdenes</h2>

          <div className="table-responsive">

            <table className="table table-striped table-bordered align-middle">

              <thead>
                <tr>
                  <th>Orden</th>
                  <th>Fecha</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>

                {ordenes.map(o => (

                  <tr key={o.id}>

                    <td>{o.id}</td>

                    <td>{formatearFecha(o.fecha)}</td>

                    <td>{precio(o.total)}</td>

                    <td className="text-capitalize">
                      {o.estadoPedido}
                    </td>

                    <td>

                      <button
                        className="btn btn-sm btn-outline-success"
                        onClick={() =>
                          verDetalle("orden", o.id)
                        }
                      >
                        Ver detalle
                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

          {ordenes.length === 0 && (
            <p>No hay órdenes registradas.</p>
          )}

        </section>

      )}

      {/* Panel de detalle */}

      {seleccion && (

        <section className="card shadow-sm mt-4">

          <div className="card-header d-flex justify-content-between align-items-center">

            <h2 className="h5 mb-0">
              {seleccion.tipo === "producto"
                ? "Detalle del producto"
                : "Detalle de la orden"}
            </h2>

            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={cerrarDetalle}
            >
              Cerrar detalle
            </button>

          </div>

          <div className="card-body">

            {cargandoDetalle && (
              <p>Cargando detalle...</p>
            )}

            {errorDetalle && (

              <div className="alert alert-warning" role="alert">

                <p>{errorDetalle}</p>

                <button
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() =>
                    verDetalle(seleccion.tipo, seleccion.id)
                  }
                >
                  Reintentar detalle
                </button>

              </div>

            )}

            {/* Detalle individual del producto */}

            {!cargandoDetalle &&
              !errorDetalle &&
              detalle &&
              seleccion.tipo === "producto" && (

                <div className="row g-4">

                  <div className="col-md-3 text-center">

                    <img
                      src={detalle.imagen}
                      alt={detalle.titulo}
                      className="img-fluid rounded"
                      style={{ maxHeight: "280px" }}
                    />

                  </div>

                  <div className="col-md-9">

                    <h3 className="h4">
                      {detalle.titulo}
                    </h3>

                    <p>
                      <strong>ID:</strong> {detalle.id}
                    </p>

                    <p>
                      <strong>Categoría:</strong>{" "}
                      {detalle.categoria}
                    </p>

                    <p>
                      <strong>Descripción:</strong>{" "}
                      {detalle.descripcion}
                    </p>

                    <p>
                      <strong>Precio original:</strong>{" "}
                      {precio(detalle.precio)}
                    </p>

                    <p>
                      <strong>Oferta:</strong>{" "}
                      {detalle.oferta ? "Sí" : "No"}
                    </p>

                    <p>
                      <strong>Descuento:</strong>{" "}
                      {detalle.oferta
                        ? detalle.descuento
                        : 0}%
                    </p>

                    <p className="text-success">

                      <strong>Precio final:</strong>{" "}

                      {precio(
                        detalle.precioFinal ?? detalle.precio
                      )}

                    </p>

                    <p>

                      <strong>Stock disponible:</strong>{" "}

                      {detalle.stock} unidades

                    </p>

                    <span className={`badge ${
                      detalle.stock > 0
                        ? "bg-success"
                        : "bg-danger"
                    }`}>

                      {detalle.stock > 0
                        ? "Disponible"
                        : "Sin stock"}

                    </span>

                  </div>

                </div>

              )}

            {/* Detalle individual de la orden */}

            {!cargandoDetalle &&
              !errorDetalle &&
              detalle &&
              seleccion.tipo === "orden" && (

                <div>

                  <h3 className="h5">
                    {detalle.id}
                  </h3>

                  <p className="text-muted">
                    {formatearFecha(detalle.fecha)}
                  </p>

                  <div className="row g-3 mb-4">

                    <div className="col-md-6">

                      <h4 className="h6">
                        Datos del cliente
                      </h4>

                      <p className="mb-1">
                        <strong>Nombre:</strong>{" "}
                        {detalle.cliente?.nombre}
                      </p>

                      <p className="mb-1">
                        <strong>Correo:</strong>{" "}
                        {detalle.cliente?.email}
                      </p>

                      <p className="mb-1">
                        <strong>Teléfono:</strong>{" "}
                        {detalle.cliente?.telefono}
                      </p>

                    </div>

                    <div className="col-md-6">

                      <h4 className="h6">
                        Datos de envío
                      </h4>

                      <p className="mb-1">
                        <strong>Dirección:</strong>{" "}
                        {detalle.envio?.direccion}
                      </p>

                      <p className="mb-1">
                        <strong>Comuna:</strong>{" "}
                        {detalle.envio?.comuna}
                      </p>

                      <p className="mb-1">
                        <strong>Región:</strong>{" "}
                        {detalle.envio?.region}
                      </p>

                    </div>

                  </div>

                  <h4 className="h6">
                    Productos comprados
                  </h4>

                  <div className="table-responsive">

                    <table className="table table-bordered">

                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th>Precio original</th>
                          <th>Precio unitario</th>
                          <th>Cantidad</th>
                          <th>Subtotal</th>
                        </tr>
                      </thead>

                      <tbody>

                        {(detalle.productos ?? []).map(p => (

                          <tr key={p.id}>

                            <td>{p.titulo}</td>

                            <td>
                              {precio(p.precioOriginal)}
                            </td>

                            <td>{precio(p.precio)}</td>

                            <td>{p.cantidad}</td>

                            <td>{precio(p.subtotal)}</td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                  <div className="text-end">

                    <h4 className="h5 text-success">
                      Total: {precio(detalle.total)}
                    </h4>

                  </div>

                  <hr />

                  <p className="text-capitalize">

                    <strong>Método de pago:</strong>{" "}

                    {detalle.metodoPago}

                  </p>

                  <p className="text-capitalize">

                    <strong>Estado del pago:</strong>{" "}

                    {detalle.estadoPago}

                  </p>

                  <p className="text-capitalize">

                    <strong>Estado del pedido:</strong>{" "}

                    {detalle.estadoPedido}

                  </p>

                </div>

              )}

          </div>

        </section>

      )}

    </main>

  );
}
