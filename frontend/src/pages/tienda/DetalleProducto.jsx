import { Link, useParams } from "react-router-dom";
import { useCatalogo } from "../../context/CatalogoContext";
import { useCarrito } from "../../context/CarritoContext";
import { calcularPrecioFinal } from "../../services/productosService";

function DetalleProducto() {
  const { id } = useParams();

  const {
    obtenerProductoPorId,
    cargando,
    error,
    cargarCatalogo
  } = useCatalogo();

  const {
    carrito,
    agregarAlCarrito,
    mensajeStock
  } = useCarrito();

  // Buscar el producto en el catálogo del backend.
  const producto = obtenerProductoPorId(id);

  // Estado de carga.
  if (cargando) {
    return (
      <main className="container py-5 text-center">
        <div
          className="spinner-border text-success"
          role="status"
        >
          <span className="visually-hidden">
            Cargando producto...
          </span>
        </div>

        <p className="mt-3">
          Cargando información del producto...
        </p>
      </main>
    );
  }

  // Error de conexión.
  if (error) {
    return (
      <main className="container py-5 text-center">
        <div className="alert alert-danger">
          <p>{error}</p>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => cargarCatalogo()}
          >
            Reintentar
          </button>
        </div>
      </main>
    );
  }

  // Producto inexistente o inactivo.
  if (!producto) {
    return (
      <main className="container py-5 text-center">
        <h2>Producto no encontrado</h2>

        <p>El libro solicitado no existe o no está disponible.</p>

        <Link to="/" className="btn btn-secondary">
          Volver al catálogo
        </Link>
      </main>
    );
  }

  // Priorizar el precio calculado por el backend.
  const precioFinal =
    producto.precioFinal ??
    calcularPrecioFinal(producto);

  const precioFormateado =
    precioFinal.toLocaleString("es-CL");

  const tieneOferta =
    producto.oferta === true &&
    Number(producto.descuento) > 0;

  // Validar el stock disponible.
  const stockDisponible = Number(producto.stock);

  const cantidadEnCarrito =
    carrito.find(
      (item) => item.id === producto.id
    )?.cantidad ?? 0;

  const agotado = stockDisponible <= 0;

  const limiteAlcanzado =
    cantidadEnCarrito >= stockDisponible;

  return (
    <main className="container py-5">
      <div className="row align-items-center g-4">

        {/* Imagen del libro */}
        <div className="col-md-5 text-center">
          <img
            src={producto.imagen}
            alt={producto.titulo}
            className="img-fluid rounded"
            style={{
              maxHeight: "450px",
              objectFit: "contain"
            }}
          />
        </div>

        {/* Información del libro */}
        <div className="col-md-7">
          <h1 className="mb-3">
            {producto.titulo}
          </h1>

          <p className="text-muted">
            Categoría: {producto.categoria}
          </p>

          {/* Descuento y precio original */}
          {tieneOferta && (
            <div className="mb-2">
              <span className="badge bg-danger me-2">
                {producto.descuento}% OFF
              </span>

              <span className="text-muted text-decoration-line-through">
                ${producto.precio.toLocaleString("es-CL")}
              </span>
            </div>
          )}

          <h3 className="text-danger mb-4">
            ${precioFormateado}
          </h3>

          <h5>Descripción</h5>
          <p>{producto.descripcion}</p>

          {/* Stock disponible */}
          <p className={
            agotado ? "text-danger" : "text-success"
          }>
            {agotado
              ? "Producto agotado"
              : `Stock disponible: ${stockDisponible}`}
          </p>

          <div className="d-flex gap-3 mt-4 flex-wrap">
            <button
              type="button"
              className="btn btn-success"
              onClick={() => agregarAlCarrito(producto)}
              disabled={agotado || limiteAlcanzado}
            >
              {agotado
                ? "Agotado"
                : "Agregar al carrito"}
            </button>

            <Link
              to="/"
              className="btn btn-outline-secondary"
            >
              Volver al catálogo
            </Link>
          </div>

          {limiteAlcanzado && !agotado && (
            <p className="text-warning mt-3">
              Ya tienes todas las unidades disponibles
              en tu carrito.
            </p>
          )}

          {mensajeStock &&
            mensajeStock.includes(`"${producto.titulo}"`) && (
              <div
                className="alert alert-warning mt-3"
                role="alert"
              >
                {mensajeStock}
              </div>
            )}
        </div>
      </div>
    </main>
  );
}

export default DetalleProducto;