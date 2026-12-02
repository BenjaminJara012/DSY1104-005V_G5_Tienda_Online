import { useSearchParams } from "react-router-dom";
import { useCatalogo } from "../../context/CatalogoContext";
import ListadoProductos from "../../components/ListadoProductos";

function Busqueda() {
  const [searchParams] = useSearchParams();

  const texto = searchParams.get("q") || "";

  const { productos } = useCatalogo();

  // Normaliza el texto para ignorar mayúsculas y tildes.
  const normalizarTexto = (valor) =>
    valor
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const busqueda = normalizarTexto(texto);

  // Busca coincidencias dentro del título.
  const productosEncontrados = busqueda
    ? productos.filter(
        (producto) =>
          normalizarTexto(producto.titulo)
            .includes(busqueda)
      )
    : [];

  return (
    <main>
      <section className="productos-section">
        <h2 className="section-title">
          RESULTADOS DE BÚSQUEDA
        </h2>

        <p className="text-center mb-4">
          Resultados para: <strong>{texto}</strong>
        </p>

        <ListadoProductos
          productos={productosEncontrados}
          mensajeVacio="No encontramos libros con esa búsqueda."
        />
      </section>
    </main>
  );
}

export default Busqueda;