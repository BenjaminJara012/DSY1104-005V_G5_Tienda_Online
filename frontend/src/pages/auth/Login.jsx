import { useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
  useLocation
} from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function destino(rol, desde) {
  if (rol === "ADMIN") return "/admin";

  if (rol === "VENDEDOR") return "/vendedor";

  if (rol === "CLIENTE") {
    if (desde === "/checkout") return "/checkout";

    if (desde === "/mis-ordenes") return "/mis-ordenes";
  }

  return "/";
}

export default function Login() {
  const { login, usuario, cargando } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const desde = location.state?.desde;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

    if (cargando) return <p className="container py-5">Cargando...</p>;
    if (usuario) {
    return (
      <Navigate
        to={destino(usuario.rol, desde)}
        replace
      />
    );
  }

  async function ingresar(e) {
    e.preventDefault();
    setError("");
    setEnviando(true);

    try {
      const u = await login(email, password);
      navigate(destino(u.rol, desde), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="container py-5">
      <div className="card shadow-sm mx-auto" style={{maxWidth:440}}>
        <div className="card-body p-4">
          <h1 className="h3 text-center mb-4">Iniciar sesión</h1>
          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={ingresar}>
            <label htmlFor="loginEmail">Correo electrónico</label>
            <input id="loginEmail" type="email"
              className="form-control mb-3" value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="username" required />

            <label htmlFor="loginPassword">Contraseña</label>
            <input id="loginPassword" type="password"
              className="form-control mb-3" value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password" required />

            <button className="btn btn-success w-100"
              disabled={enviando}>
              {enviando ? "Ingresando..." : "Ingresar"}
            </button>
          </form>

          <Link to="/" className="d-block text-center mt-3">
            Volver a la tienda
          </Link>
        </div>
      </div>
    </main>
  );
}
