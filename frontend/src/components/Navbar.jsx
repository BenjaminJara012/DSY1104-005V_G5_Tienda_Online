import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";

import { useCarrito } from "../context/CarritoContext";
import { useAuth } from "../context/AuthContext";
import { useCatalogo } from "../context/CatalogoContext";

function Navbar() {
  const { cantidadTotal } = useCarrito();

  const {
  usuario,
  esAdministrador,
  esVendedor,
  esCliente,
  logout
} = useAuth();

  const { categorias } = useCatalogo();

  const [busqueda, setBusqueda] = useState("");
  const navigate = useNavigate();

  // Realiza una búsqueda por título.
  const manejarBusqueda = (e) => {
    e.preventDefault();

    const texto = busqueda.trim();

    if (!texto) return;

    navigate(`/buscar?q=${encodeURIComponent(texto)}`);
    setBusqueda("");
  };

  // Cierra la sesión y vuelve al inicio.
  const manejarCerrarSesion = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <header className="header-principal">
      <div className="header-top">

        {/* Logo de la tienda */}
        <Link to="/" className="brand text-decoration-none">
          <span className="logo-icon"></span>
          <span className="brand-name">
            RELATOS & PÁGINAS
          </span>
        </Link>

        {/* Buscador */}
        <form
          className="search-bar"
          onSubmit={manejarBusqueda}
        >
          <input
            type="text"
            placeholder="Busca libros por título..."
            aria-label="Buscar libros"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />

          <button
            type="submit"
            aria-label="Buscar"
          >
            🔍
          </button>
        </form>

        {/* Autenticación y carrito */}
        <div className="header-actions">
          <div className="auth-links">
            {usuario ? (
              <>
                {esAdministrador && (
                  <Link to="/admin">
                    Panel administrador
                  </Link>
                )}

                {esVendedor && (
                  <Link to="/vendedor">
                    Panel vendedor
                  </Link>
                )}

                {esCliente && (
                  <Link to="/mis-ordenes">
                    Mis compras
                  </Link>
                )}

                <span>Hola, {usuario.nombre}</span>


                <span>|</span>

                <button
                  type="button"
                  onClick={manejarCerrarSesion}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    color: "inherit",
                    font: "inherit",
                    cursor: "pointer"
                  }}
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <>
                <Link to="/login">
                  Iniciar sesión
                </Link>

                <span>|</span>

                <Link to="/registro">
                  Registrarse
                </Link>
              </>
            )}
          </div>

          <span
            className="action-item icon-only"
            title="Favoritos"
          >
            🤍
          </span>

          <Link
            to="/carrito"
            className="action-item cart-icon"
          >
            🛒{" "}
            <span id="cart-count">
              {cantidadTotal}
            </span>
          </Link>
        </div>
      </div>

      {/* Navegación dinámica de categorías */}
      <nav className="nav-categories">
        <ul>
          <li>
            <Link to="/productos">
              LIBROS
            </Link>
          </li>

          {categorias.map((categoria) => (
            <li key={categoria.id}>
              <Link
                to={`/categorias/${encodeURIComponent(categoria.nombre)}`}
              >
                {categoria.nombre.toUpperCase()}
              </Link>
            </li>
          ))}

          <li>
            <Link
              to="/ofertas"
              className="highlight-pink"
            >
              LIBROS CON DESCUENTO%
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export default Navbar;