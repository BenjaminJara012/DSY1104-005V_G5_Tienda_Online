import { useParams } from "react-router-dom";
import { useCatalogo } from "../../context/CatalogoContext";
import ListadoProductos from "../../components/ListadoProductos";

function Categorias() {
  const { categoria } = useParams();

  const {
    productos,
    categorias
  } = useCatalogo();

  // Busca la categoría registrada en el backend.
  const categoriaActual = categorias.find(
    (item) =>
      item.nombre.toLowerCase() ===
      categoria.toLowerCase()
  );

  // Filtra los productos mediante el ID de categoría.
  const productosFiltrados = categoriaActual
    ? productos.filter(
        (producto) =>
          producto.categoriaId === categoriaActual.id
      )
    : [];

  return (
    <main>
      <section className="productos-section">
        <h2 className="section-title">
          Categoría: {categoriaActual?.nombre ?? categoria}
        </h2>

        <ListadoProductos
          productos={productosFiltrados}
          mensajeVacio="No hay libros disponibles en esta categoría."
        />
      </section>
    </main>
  );
}

export default Categorias;