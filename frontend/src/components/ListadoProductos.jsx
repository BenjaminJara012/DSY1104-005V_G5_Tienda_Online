import { Link } from "react-router-dom";
import ProductoCard from "./ProductoCard";
import { useCatalogo } from "../context/CatalogoContext";
import { useCarrito } from "../context/CarritoContext";

function ListadoProductos({
  productos,
  mensajeVacio
}) {
  const {
    cargando,
    error,
    cargarCatalogo
  } = useCatalogo();

  const { agregarAlCarrito } = useCarrito();

  // Estado de carga del catálogo.
  if (cargando) {
    return (
      <div className="text-center py-5">
        <div
          className="spinner-border text-success"
          role="status"
        >
          <span className="visually-hidden">
            Cargando productos...
          </span>
        </div>

        <p className="mt-3">
          Cargando productos...
        </p>
      </div>
    );
  }

  // Error de conexión con el backend.
  if (error) {
    return (
      <div className="alert alert-danger text-center">
        <p>{error}</p>

        <button
          type="button"
          className="btn btn-outline-danger"
          onClick={() => cargarCatalogo()}
        >
          Reintentar
        </button>
      </div>
    );
  }

  // No existen productos para mostrar.
  if (productos.length === 0) {
    return (
      <div className="text-center py-5">
        <p>{mensajeVacio}</p>

        <Link
          to="/productos"
          className="btn btn-success"
        >
          Volver al catálogo
        </Link>
      </div>
    );
  }

  // Renderiza los productos disponibles.
  return (
    <div className="productos-grid">
      {productos.map((producto) => (
        <ProductoCard
          key={producto.id}
          producto={producto}
          onAgregar={agregarAlCarrito}
        />
      ))}
    </div>
  );
}

export default ListadoProductos;