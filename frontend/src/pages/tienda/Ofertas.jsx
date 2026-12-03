import { useCatalogo } from "../../context/CatalogoContext";
import ListadoProductos from "../../components/ListadoProductos";

function Ofertas() {
  const { productos } = useCatalogo();

  // Filtra los productos con descuentos activos.
  const productosEnOferta = productos.filter(
    (producto) =>
      producto.oferta === true &&
      Number(producto.descuento) > 0
  );

  return (
    <main>
      <section className="productos-section">
        <h2 className="section-title">
          OFERTAS ESPECIALES
        </h2>

        <ListadoProductos
          productos={productosEnOferta}
          mensajeVacio="No hay ofertas disponibles actualmente."
        />
      </section>
    </main>
  );
}

export default Ofertas;