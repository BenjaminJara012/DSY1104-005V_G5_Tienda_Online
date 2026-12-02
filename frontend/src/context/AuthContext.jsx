
import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

import {
  iniciarSesion,
  obtenerSesion,
  cerrarSesion,
  renovarSesion,
  EVENTO_SESION
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    // Mantiene React sincronizado con la sesión almacenada.
    function sincronizarSesion() {
      if (activo) {
        setUsuario(obtenerSesion());
      }
    }

    // Intenta restaurar o renovar la sesión existente.
    async function restaurar() {
      try {
        await renovarSesion();

      } catch (error) {
        // Un error de conexión no implica necesariamente
        // que la sesión haya expirado.
        console.warn(
          "No se pudo renovar la sesión:",
          error.message
        );

      } finally {
        if (activo) {
          sincronizarSesion();
          setCargando(false);
        }
      }
    }

    // Escucha cambios de sesión dentro de la aplicación.
    window.addEventListener(
      EVENTO_SESION,
      sincronizarSesion
    );

    // Sincroniza cambios realizados desde otras pestañas.
    window.addEventListener(
      "storage",
      sincronizarSesion
    );

    restaurar();

    // Renueva periódicamente el token de acceso.
    const timer = setInterval(restaurar, 720000);

    return () => {
      activo = false;

      clearInterval(timer);

      window.removeEventListener(
        EVENTO_SESION,
        sincronizarSesion
      );

      window.removeEventListener(
        "storage",
        sincronizarSesion
      );
    };
  }, []);

  // Inicia sesión con las credenciales del usuario.
  async function login(email, password) {
    const u = await iniciarSesion(email, password);

    setUsuario(u);

    return u;
  }

  // Cierra la sesión del usuario.
  async function logout() {
    const cierre = cerrarSesion();

    setUsuario(null);

    try {
      await cierre;

    } catch {
      console.warn(
        "No se pudo revocar el refresh token."
      );
    }
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        login,
        logout,
        cargando,
        estaAutenticado: Boolean(usuario),
        esAdministrador: usuario?.rol === "ADMIN",
        esVendedor: usuario?.rol === "VENDEDOR",
        esCliente: usuario?.rol === "CLIENTE"
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error("AuthProvider requerido");
  }

  return contexto;
}
