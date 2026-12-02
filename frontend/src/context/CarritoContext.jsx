import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import { useCatalogo } from "./CatalogoContext";

import {
  agregarProducto,
  eliminarProducto,
  modificarCantidad,
  vaciarProductos,
  calcularCantidadTotal,
  calcularTotalCarrito,
  obtenerStockDisponible,
  sincronizarCarrito
} from "../services/carritoService";

const CarritoContext = createContext(null);

// Nueva clave para evitar mezclar IDs antiguos.
const CLAVE_CARRITO = "carritoLibreriaV2";

export function CarritoProvider({ children }) {
  const {
    productos,
    cargando,
    error
  } = useCatalogo();

  const [carrito, setCarrito] = useState(() => {
    try {
      const guardado =
        localStorage.getItem(CLAVE_CARRITO);

      const datos = guardado
        ? JSON.parse(guardado)
        : [];

      return Array.isArray(datos) ? datos : [];
    } catch {
      return [];
    }
  });

  const [mensajeStock, setMensajeStock] =
    useState("");

  // Persiste el carrito en el navegador.
  useEffect(() => {
    localStorage.setItem(
      CLAVE_CARRITO,
      JSON.stringify(carrito)
    );
  }, [carrito]);


  // Sincroniza el carrito cuando se actualiza el catálogo.
useEffect(() => {
  // Conserva el carrito si el backend no está disponible.
  if (cargando || error) {
    return;
  }

  const resultado = sincronizarCarrito(
    carrito,
    productos
  );

  // Evita actualizaciones innecesarias del estado.
  if (
    JSON.stringify(resultado.carrito) !==
    JSON.stringify(carrito)
  ) {
    setCarrito(resultado.carrito);
  }

  // Informa al usuario sobre los cambios realizados.
  if (resultado.avisos.length > 0) {
    setMensajeStock(
      resultado.avisos.join(" ")
    );
  }
}, [productos, cargando, error, carrito]);

  // Consulta el stock del catálogo del backend.
  const consultarStock = (id) => {
    return obtenerStockDisponible(id, productos);
  };

  // Agrega productos respetando el stock.
  const agregarAlCarrito = (producto) => {
    if (cargando || error) {
      setMensajeStock(
        "El catálogo no está disponible."
      );

      return false;
    }

    const productoActual = productos.find(
      (item) => item.id === producto.id
    );

    // Evita agregar libros del catálogo antiguo.
    if (
      !productoActual ||
      productoActual.titulo !== producto.titulo
    ) {
      setMensajeStock(
        "El producto no coincide con el catálogo actual."
      );

      return false;
    }

    const stockDisponible =
      consultarStock(producto.id);

    const productoExistente = carrito.find(
      (item) => item.id === producto.id
    );

    const cantidadActual = productoExistente
      ? productoExistente.cantidad
      : 0;

    if (cantidadActual >= stockDisponible) {
      setMensajeStock(
        stockDisponible === 0
          ? `El libro "${producto.titulo}" está agotado.`
          : `Solo hay ${stockDisponible} unidades disponibles de "${producto.titulo}".`
      );

      return false;
    }

    setCarrito((anterior) =>
      agregarProducto(
        anterior,
        producto,
        productos
      )
    );

    setMensajeStock("");
    return true;
  };

  // Elimina un producto.
  const eliminarDelCarrito = (id) => {
    setCarrito((anterior) =>
      eliminarProducto(anterior, id)
    );

    setMensajeStock("");
  };

  // Modifica la cantidad de un producto.
  const cambiarCantidad = (id, cantidad) => {
    if (cargando || error) {
      setMensajeStock(
        "No se pudo consultar el stock."
      );

      return false;
    }

    const stockDisponible = consultarStock(id);
    const nuevaCantidad = Number(cantidad);

    if (
      !Number.isInteger(nuevaCantidad) ||
      nuevaCantidad < 1
    ) {
      return false;
    }

    if (nuevaCantidad > stockDisponible) {
      setMensajeStock(
        `No puedes superar el stock disponible (${stockDisponible} unidades).`
      );

      return false;
    }

    setCarrito((anterior) =>
      modificarCantidad(
        anterior,
        id,
        nuevaCantidad,
        productos
      )
    );

    setMensajeStock("");
    return true;
  };

  // Vacía el carrito.
  const vaciarCarrito = () => {
    setCarrito(vaciarProductos());
    setMensajeStock("");
  };

  const cantidadTotal =
    calcularCantidadTotal(carrito);

  const totalCarrito =
    calcularTotalCarrito(carrito);

  return (
    <CarritoContext.Provider
      value={{
        carrito,
        agregarAlCarrito,
        eliminarDelCarrito,
        cambiarCantidad,
        vaciarCarrito,
        cantidadTotal,
        totalCarrito,
        mensajeStock,
        consultarStock,
        limpiarMensajeStock: () =>
          setMensajeStock("")
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

export function useCarrito() {
  const context = useContext(CarritoContext);

  if (!context) {
    throw new Error(
      "useCarrito debe utilizarse dentro de CarritoProvider"
    );
  }

  return context;
}