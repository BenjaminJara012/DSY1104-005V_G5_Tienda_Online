import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback
} from "react";

import {
  obtenerProductosAPI,
  obtenerCategoriasAPI
} from "../services/catalogoService";

const CatalogoContext = createContext(null);

export function CatalogoProvider({ children }) {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Recuperar el catálogo desde el backend.
  const cargarCatalogo = useCallback(async (signal) => {
    setCargando(true);
    setError("");

    try {
      const [datosProductos, datosCategorias] =
        await Promise.all([
          obtenerProductosAPI({ signal }),
          obtenerCategoriasAPI({ signal })
        ]);

      if (signal?.aborted) return;

      setProductos(datosProductos);
      setCategorias(datosCategorias);

    } catch (error) {
      if (signal?.aborted || error.name === "AbortError") {
        return;
      }

      setError(error.message);

    } finally {
      if (!signal?.aborted) {
        setCargando(false);
      }
    }
  }, []);

  // Cargar los datos al iniciar la aplicación.
  useEffect(() => {
    const controller = new AbortController();

    cargarCatalogo(controller.signal);

    return () => controller.abort();
  }, [cargarCatalogo]);

  // Buscar un producto dentro del catálogo.
  const obtenerProductoPorId = (id) => {
    return productos.find(
      (producto) => producto.id === Number(id)
    );
  };

  return (
    <CatalogoContext.Provider
      value={{
        productos,
        categorias,
        cargando,
        error,
        cargarCatalogo,
        obtenerProductoPorId
      }}
    >
      {children}
    </CatalogoContext.Provider>
  );
}

export function useCatalogo() {
  const context = useContext(CatalogoContext);

  if (!context) {
    throw new Error(
      "useCatalogo debe utilizarse dentro de CatalogoProvider"
    );
  }

  return context;
}