import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";

export default function VendedorPage() {
  const { usuario } = useAuth();

  return (
    <main className="container py-5">
      <h1>Panel del vendedor</h1>
      <p>Bienvenido, {usuario?.nombre}</p>

      <div className="card card-body mb-3">
        <h2 className="h5">Consultar productos</h2>
        <Link to="/productos" className="btn btn-outline-primary">
          Ver catálogo
        </Link>
      </div>

      <div className="card card-body">
        <h2 className="h5">Órdenes</h2>
        <p>Consulta de pedidos pendiente de integración con ms-tienda.</p>
      </div>
    </main>
  );
}
