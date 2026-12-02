import {
  agregarProducto,
  eliminarProducto,
  modificarCantidad,
  vaciarProductos,
  calcularCantidadTotal,
  calcularTotalCarrito
} from "../src/services/carritoService.js";

import {
  calcularPrecioFinal,
  obtenerProductos
} from "../src/services/productosService.js";

import {
  sincronizarCarrito
} from "../src/services/carritoService";

describe("Carrito de compras", () => {

  const producto = {
    id: 1,
    titulo: "Harry Potter",
    precio: 20000,
    oferta: true,
    descuento: 25
  };

  it("debe agregar un producto al carrito", () => {
    const productoCatalogo = obtenerProductos().find(
      (item) => item.id === producto.id
    );

    const precioEsperado = calcularPrecioFinal(productoCatalogo);

    const carrito = agregarProducto([], producto);

    expect(carrito.length).toBe(1);
    expect(carrito[0].cantidad).toBe(1);
    expect(carrito[0].precio).toBe(precioEsperado);
  });

  it("debe aumentar la cantidad de un producto existente", () => {
    let carrito = agregarProducto([], producto);

    carrito = agregarProducto(carrito, producto);

    expect(carrito.length).toBe(1);
    expect(carrito[0].cantidad).toBe(2);
  });

  it("debe modificar la cantidad de un producto", () => {
    let carrito = agregarProducto([], producto);

    carrito = modificarCantidad(carrito, 1, 3);

    expect(carrito[0].cantidad).toBe(3);
  });

  it("debe eliminar un producto del carrito", () => {
    let carrito = agregarProducto([], producto);

    carrito = eliminarProducto(carrito, 1);

    expect(carrito.length).toBe(0);
  });

  it("debe calcular el total con descuento", () => {
    const productoCatalogo = obtenerProductos().find(
      (item) => item.id === producto.id
    );

    const precioEsperado = calcularPrecioFinal(productoCatalogo);

    let carrito = agregarProducto([], producto);

    carrito = modificarCantidad(carrito, producto.id, 2);

    const total = calcularTotalCarrito(carrito);
    const cantidad = calcularCantidadTotal(carrito);

    expect(total).toBe(precioEsperado * 2);
    expect(cantidad).toBe(2);
  });

  it("debe vaciar el carrito completamente", () => {
    const carrito = agregarProducto([], producto);

    const resultado = vaciarProductos();

    expect(carrito.length).toBe(1);
    expect(resultado).toEqual([]);
  });
    describe("Sincronización del carrito con el backend", () => {

  const productoBackend = {
    id: 1,
    titulo: "Harry Potter",
    precio: 16990,
    precioFinal: 14442,
    oferta: true,
    descuento: 15,
    stock: 3,
    activo: true
  };

  const itemCarrito = {
    ...productoBackend,
    precioOriginal: 16990,
    precio: 14442,
    cantidad: 2
  };

  it("debe conservar un carrito vacío", () => {
    const resultado = sincronizarCarrito(
      [],
      [productoBackend]
    );

    expect(resultado.carrito).toEqual([]);
    expect(resultado.avisos).toEqual([]);
  });

  it("debe conservar un producto sin modificaciones", () => {
    const resultado = sincronizarCarrito(
      [itemCarrito],
      [productoBackend]
    );

    expect(resultado.carrito).toEqual([itemCarrito]);
    expect(resultado.avisos).toEqual([]);
  });

  it("debe actualizar un precio desactualizado", () => {
    const resultado = sincronizarCarrito(
      [{ ...itemCarrito, precio: 999 }],
      [productoBackend]
    );

    expect(resultado.carrito[0].precio).toBe(14442);
    expect(resultado.avisos.length).toBe(1);
  });

  it("debe actualizar el precio cuando cambia el descuento", () => {
    const resultado = sincronizarCarrito(
      [itemCarrito],
      [{
        ...productoBackend,
        descuento: 20,
        precioFinal: 13592
      }]
    );

    expect(resultado.carrito[0].precio).toBe(13592);
    expect(resultado.carrito[0].descuento).toBe(20);
  });

  it("debe ajustar la cantidad al stock disponible", () => {
    const resultado = sincronizarCarrito(
      [{ ...itemCarrito, cantidad: 10 }],
      [productoBackend]
    );

    expect(resultado.carrito[0].cantidad).toBe(3);
    expect(resultado.avisos.length).toBe(1);
  });

  it("debe retirar un producto agotado", () => {
    const resultado = sincronizarCarrito(
      [itemCarrito],
      [{ ...productoBackend, stock: 0 }]
    );

    expect(resultado.carrito).toEqual([]);
    expect(resultado.avisos.length).toBe(1);
  });

  it("debe retirar un producto inactivo", () => {
    const resultado = sincronizarCarrito(
      [itemCarrito],
      [{ ...productoBackend, activo: false }]
    );

    expect(resultado.carrito).toEqual([]);
    expect(resultado.avisos.length).toBe(1);
  });

  it("debe retirar un producto inexistente", () => {
    const resultado = sincronizarCarrito(
      [itemCarrito],
      []
    );

    expect(resultado.carrito).toEqual([]);
    expect(resultado.avisos.length).toBe(1);
  });

  it("debe actualizar el precio y cantidad simultáneamente", () => {
    const resultado = sincronizarCarrito(
      [{
        ...itemCarrito,
        precio: 999,
        cantidad: 10
      }],
      [productoBackend]
    );

    expect(resultado.carrito[0].precio).toBe(14442);
    expect(resultado.carrito[0].cantidad).toBe(3);
    expect(resultado.avisos.length).toBe(2);
  });

  it("no debe modificar el carrito original", () => {
    const carritoOriginal = [{
      ...itemCarrito,
      cantidad: 10
    }];

    sincronizarCarrito(
      carritoOriginal,
      [productoBackend]
    );

    expect(carritoOriginal[0].cantidad).toBe(10);
  });

});
});