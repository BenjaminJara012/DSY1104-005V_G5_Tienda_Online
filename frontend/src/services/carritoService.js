import {
  calcularPrecioFinal,
  obtenerProductos
} from "./productosService";

// Consulta el stock del catálogo recibido.
export function obtenerStockDisponible(
  id,
  productos = obtenerProductos()
) {
  const producto = productos.find(
    (item) => item.id === id
  );

  if (!producto || producto.activo === false) {
    return 0;
  }

  const stock = Number(producto.stock);

  return Number.isInteger(stock) && stock >= 0
    ? stock
    : 0;
}

// Agrega un producto utilizando el catálogo recibido.
export function agregarProducto(
  carrito,
  producto,
  productos = obtenerProductos()
) {
  const productoActual = productos.find(
    (item) => item.id === producto.id
  );

  if (!productoActual) return carrito;

  const stockDisponible = obtenerStockDisponible(
    producto.id,
    productos
  );

  const existe = carrito.find(
    (item) => item.id === producto.id
  );

  const cantidadActual = existe
    ? existe.cantidad
    : 0;

  if (cantidadActual >= stockDisponible) {
    return carrito;
  }

  // Prioriza el precio calculado por el backend.
  const productoConPrecioFinal = {
    ...productoActual,
    precioOriginal: productoActual.precio,
    precio:
      productoActual.precioFinal ??
      calcularPrecioFinal(productoActual)
  };

  if (existe) {
    return carrito.map((item) =>
      item.id === producto.id
        ? {
            ...productoConPrecioFinal,
            cantidad: item.cantidad + 1
          }
        : item
    );
  }

  return [
    ...carrito,
    {
      ...productoConPrecioFinal,
      cantidad: 1
    }
  ];
}

// Elimina un producto del carrito.
export function eliminarProducto(carrito, id) {
  return carrito.filter(
    (item) => item.id !== id
  );
}

// Modifica la cantidad respetando el stock.
export function modificarCantidad(
  carrito,
  id,
  cantidad,
  productos = obtenerProductos()
) {
  const nuevaCantidad = Number(cantidad);

  if (
    !Number.isInteger(nuevaCantidad) ||
    nuevaCantidad < 1
  ) {
    return carrito;
  }

  const stockDisponible = obtenerStockDisponible(
    id,
    productos
  );

  if (nuevaCantidad > stockDisponible) {
    return carrito;
  }

  return carrito.map((item) =>
    item.id === id
      ? { ...item, cantidad: nuevaCantidad }
      : item
  );
}

// Vacía el carrito.
export function vaciarProductos() {
  return [];
}

// Calcula la cantidad total.
export function calcularCantidadTotal(carrito) {
  return carrito.reduce(
    (total, item) => total + item.cantidad,
    0
  );
}

// Calcula el total monetario.
export function calcularTotalCarrito(carrito) {
  return carrito.reduce(
    (total, item) =>
      total + item.precio * item.cantidad,
    0
  );
}

// Sincroniza el carrito con los productos del backend.
export function sincronizarCarrito(carrito, productos) {
  const carritoActualizado = [];
  const avisos = [];

  for (const item of carrito) {
    const productoActual = productos.find(
      (producto) => producto.id === item.id
    );

    // Retira productos inexistentes o inactivos.
    if (
      !productoActual ||
      productoActual.activo === false
    ) {
      avisos.push(
        `"${item.titulo}" ya no está disponible.`
      );

      continue;
    }

    const stock = obtenerStockDisponible(
      item.id,
      productos
    );

    // Retira productos agotados.
    if (stock === 0) {
      avisos.push(
        `"${item.titulo}" fue retirado por falta de stock.`
      );

      continue;
    }

    // Ajusta la cantidad al stock disponible.
    const cantidad = Math.min(
      item.cantidad,
      stock
    );

    if (cantidad !== item.cantidad) {
      avisos.push(
        `La cantidad de "${item.titulo}" se ajustó a ${cantidad}.`
      );
    }

    // Recupera el precio actualizado.
    const precioFinal =
      productoActual.precioFinal ??
      calcularPrecioFinal(productoActual);

    if (precioFinal !== item.precio) {
      avisos.push(
        `El precio de "${item.titulo}" fue actualizado.`
      );
    }

    carritoActualizado.push({
      ...productoActual,
      precioOriginal: productoActual.precio,
      precio: precioFinal,
      cantidad
    });
  }

  return {
    carrito: carritoActualizado,
    avisos
  };
}