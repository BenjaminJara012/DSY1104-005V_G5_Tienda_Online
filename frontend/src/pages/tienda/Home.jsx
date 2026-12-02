import { useCatalogo } from "../../context/CatalogoContext";
import ListadoProductos from "../../components/ListadoProductos";

function Home() {
  const { productos } = useCatalogo();

  return (
    <main>
      <section
        id="catalogo"
        className="productos-section"
      >
        <h2 className="section-title">
          NUESTRO CATÁLOGO
        </h2>

        <ListadoProductos
          productos={productos}
          mensajeVacio="No hay productos disponibles."
        />
      </section>
    </main>
  );
}

export default Home;