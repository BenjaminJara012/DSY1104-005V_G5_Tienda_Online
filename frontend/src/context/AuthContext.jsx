import { createContext, useContext, useState, useEffect } from "react";
import {
  iniciarSesion,
  obtenerSesion,
  cerrarSesion,
  renovarSesion
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    async function restaurar() {
      try {
        await renovarSesion();
        if (activo) setUsuario(obtenerSesion());
      } catch {
        if (activo) setUsuario(null);
      } finally {
        if (activo) setCargando(false);
      }
    }

    restaurar();
    const timer = setInterval(restaurar, 720000);

    return () => {
      activo = false;
      clearInterval(timer);
    };
  }, []);

  async function login(email, password) {
    const u = await iniciarSesion(email, password);
    setUsuario(u);
    return u;
  }

  async function logout() {
    const cierre = cerrarSesion();
    setUsuario(null);
    try {
      await cierre;
    } catch {
      console.warn("No se pudo revocar el refresh token.");
    }
  }

  return (
    <AuthContext.Provider value={{
      usuario,
      login,
      logout,
      cargando,
      estaAutenticado: Boolean(usuario),
      esAdministrador: usuario?.rol === "ADMIN",
      esVendedor: usuario?.rol === "VENDEDOR",
      esCliente: usuario?.rol === "CLIENTE"
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("AuthProvider requerido");
  return contexto;
}
