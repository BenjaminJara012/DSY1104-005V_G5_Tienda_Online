// @vitest-environment jsdom

import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi
} from "vitest";

import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
  cleanup
} from "@testing-library/react";

import "@testing-library/jest-dom/vitest";

import VendedorPage from "../pages/vendedor/VendedorPage";

import {
  obtenerProductosAPI,
  obtenerProductoPorIdAPI
} from "../services/catalogoService";

import {
  obtenerOrdenesAPI,
  obtenerOrdenPorIdAPI
} from "../services/ordenesApiService";

// Simular la sesión del vendedor.
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    usuario: {
      id: 2,
      nombre: "Vendedor de prueba",
      rol: "VENDEDOR"
    }
  })
}));

// Simular las consultas de productos.
vi.mock("../services/catalogoService", () => ({
  obtenerProductosAPI: vi.fn(),
  obtenerProductoPorIdAPI: vi.fn()
}));

// Simular las consultas de órdenes.
vi.mock("../services/ordenesApiService", () => ({
  obtenerOrdenesAPI: vi.fn(),
  obtenerOrdenPorIdAPI: vi.fn()
}));

const productosPrueba = [
  {
    id: 1,
    titulo: "Harry Potter y la Piedra Filosofal",
    categoria: "Fantasía",
    descripcion: "Libro de fantasía y aventuras.",
    imagen: "/img/hp1.jpg",
    precio: 16990,
    precioFinal: 14442,
    oferta: true,
    descuento: 15,
    stock: 5,
    activo: true
  },
  {
    id: 2,
    titulo: "Harry Potter y la Cámara Secreta",
    categoria: "Fantasía",
    descripcion: "Segunda aventura de Harry Potter.",
    imagen: "/img/hp2.jpg",
    precio: 17500,
    precioFinal: 17500,
    oferta: false,
    descuento: 0,
    stock: 0,
    activo: true
  }
];

const ordenPrueba = {
  id: "ORD-PRUEBA-001",
  fecha: "2026-12-01T15:00:00Z",
  cliente: {
    nombre: "Cliente de prueba",
    email: "cliente@ejemplo.cl",
    telefono: "912345678"
  },
  envio: {
    direccion: "Dirección de prueba 123",
    comuna: "Santiago",
    region: "Metropolitana"
  },
  productos: [
    {
      id: 1,
      titulo: "Harry Potter y la Piedra Filosofal",
      precioOriginal: 16990,
      precio: 14442,
      cantidad: 2,
      subtotal: 28884
    }
  ],
  total: 28884,
  metodoPago: "simulado",
  estadoPago: "aprobado",
  estadoPedido: "pendiente"
};

// Abre el detalle de un producto determinado.
async function abrirProducto(indice = 0) {

  const botones = await screen.findAllByRole(
    "button",
    { name: "Ver detalle" }
  );

  fireEvent.click(botones[indice]);
}

// Abre la pestaña de órdenes.
async function abrirOrdenes() {

  fireEvent.click(
    screen.getByRole("button", { name: "Órdenes" })
  );

  await screen.findByText(ordenPrueba.id);
}

// Abre el detalle de la orden de prueba.
async function abrirDetalleOrden() {

  await abrirOrdenes();

  fireEvent.click(
    screen.getByRole("button", { name: "Ver detalle" })
  );
}

describe("Panel vendedor integrado con API REST", () => {

  beforeEach(() => {

    vi.resetAllMocks();

    obtenerProductosAPI.mockResolvedValue(
      productosPrueba
    );

    obtenerProductoPorIdAPI.mockImplementation(
      async id => productosPrueba.find(p => p.id === id)
    );

    obtenerOrdenesAPI.mockResolvedValue(
      [ordenPrueba]
    );

    obtenerOrdenPorIdAPI.mockResolvedValue(
      ordenPrueba
    );

  });

  afterEach(() => {
    cleanup();
  });

  // 1. Renderizado inicial del panel.
  it("debe mostrar el panel y el nombre del vendedor", async () => {

    render(<VendedorPage />);

    expect(
      screen.getByRole("heading", {
        name: "Panel del vendedor"
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/Bienvenido, Vendedor de prueba/)
    ).toBeInTheDocument();

    await screen.findByText(productosPrueba[0].titulo);

  });

  // 2. Consulta de productos.
  it("debe mostrar los productos recuperados del backend", async () => {

    render(<VendedorPage />);

    expect(
      await screen.findByText(productosPrueba[0].titulo)
    ).toBeInTheDocument();

    expect(
      screen.getByText(productosPrueba[1].titulo)
    ).toBeInTheDocument();

    expect(obtenerProductosAPI).toHaveBeenCalled();

  });

  // 3. Precio final con descuento.
  it("debe mostrar el precio final de los productos", async () => {

    render(<VendedorPage />);

    const titulo = await screen.findByText(
      productosPrueba[0].titulo
    );

    const fila = titulo.closest("tr");

    expect(
      within(fila).getByText(/\$14\.442/)
    ).toBeInTheDocument();

  });

  // 4. Detalle individual.
  it("debe consultar el detalle de un producto por su ID", async () => {

    render(<VendedorPage />);

    await abrirProducto();

    expect(
      await screen.findByText(productosPrueba[0].descripcion)
    ).toBeInTheDocument();

    expect(
      obtenerProductoPorIdAPI
    ).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        signal: expect.anything()
      })
    );

    expect(
      screen.getByRole("img", {
        name: productosPrueba[0].titulo
      })
    ).toHaveAttribute("src", "/img/hp1.jpg");

    expect(
      screen.getByText(/5 unidades/)
    ).toBeInTheDocument();

  });

  // 5. Producto agotado.
  it("debe indicar cuando un producto no tiene stock", async () => {

    render(<VendedorPage />);

    await abrirProducto(1);

    expect(
      await screen.findByText("Sin stock")
    ).toBeInTheDocument();

  });

  // 6. Cierre del detalle.
  it("debe cerrar correctamente el detalle del producto", async () => {

    render(<VendedorPage />);

    await abrirProducto();

    await screen.findByText(
      productosPrueba[0].descripcion
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Cerrar detalle"
      })
    );

    expect(
      screen.queryByRole("heading", {
        name: "Detalle del producto"
      })
    ).not.toBeInTheDocument();

  });

  // 7. Cambio de pestaña.
  it("debe recuperar las órdenes al cambiar de pestaña", async () => {

    render(<VendedorPage />);

    await abrirOrdenes();

    expect(
      screen.getByText(ordenPrueba.id)
    ).toBeInTheDocument();

    expect(
      obtenerOrdenesAPI
    ).toHaveBeenCalledWith(expect.anything());

  });

  // 8. Consulta del detalle de una orden.
  it("debe consultar una orden mediante su código", async () => {

    render(<VendedorPage />);

    await abrirDetalleOrden();

    expect(
      await screen.findByText("cliente@ejemplo.cl")
    ).toBeInTheDocument();

    expect(
      obtenerOrdenPorIdAPI
    ).toHaveBeenCalledWith(
      ordenPrueba.id,
      expect.anything()
    );

  });

  // 9. Información del cliente y envío.
  it("debe mostrar los datos del cliente y del envío", async () => {

    render(<VendedorPage />);

    await abrirDetalleOrden();

    expect(
      await screen.findByText("Cliente de prueba")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Dirección de prueba 123")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Santiago")
    ).toBeInTheDocument();

  });

  // 10. Productos y total de la orden.
  it("debe mostrar los productos comprados y el total", async () => {

    render(<VendedorPage />);

    await abrirDetalleOrden();

    expect(
      await screen.findByText(
        productosPrueba[0].titulo
      )
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: /Total:.*28\.884/
      })
    ).toBeInTheDocument();

  });

  // 11. Interfaz de solo lectura.
  it("no debe mostrar acciones administrativas", async () => {

    render(<VendedorPage />);

    await screen.findByText(productosPrueba[0].titulo);

    expect(
      screen.queryByRole("button", {
        name: /crear|editar|eliminar|desactivar|reactivar/i
      })
    ).not.toBeInTheDocument();

    await abrirDetalleOrden();

    await screen.findByText("cliente@ejemplo.cl");

    expect(
      screen.queryByRole("button", {
        name: /modificar estado|actualizar estado|avanzar estado/i
      })
    ).not.toBeInTheDocument();

  });

  // 12. Limpiar el detalle al cambiar de sección.
  it("debe cerrar el detalle al cambiar de pestaña", async () => {

    render(<VendedorPage />);

    await abrirProducto();

    await screen.findByText(
      productosPrueba[0].descripcion
    );

    await abrirOrdenes();

    expect(
      screen.queryByRole("heading", {
        name: "Detalle del producto"
      })
    ).not.toBeInTheDocument();

  });

  // 13. Actualización manual del listado.
  it("debe consultar nuevamente el listado al actualizar", async () => {

    render(<VendedorPage />);

    await screen.findByText(productosPrueba[0].titulo);

    const llamadasIniciales =
      obtenerProductosAPI.mock.calls.length;

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actualizar"
      })
    );

    await waitFor(() => {

      expect(
        obtenerProductosAPI.mock.calls.length
      ).toBeGreaterThan(llamadasIniciales);

    });

    await screen.findByText(productosPrueba[0].titulo);

  });

  // 14. Manejo de errores del listado.
  it("debe mostrar un error si el backend no está disponible", async () => {

    obtenerProductosAPI.mockRejectedValueOnce(
      new Error("No se pudo conectar con ms-tienda.")
    );

    render(<VendedorPage />);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "No se pudo conectar con ms-tienda."
    );

  });

  // 15. Error y recuperación del detalle.
  it("debe permitir reintentar una consulta de detalle fallida", async () => {

    obtenerProductoPorIdAPI.mockRejectedValueOnce(
      new Error("No se pudo consultar el producto.")
    );

    render(<VendedorPage />);

    await abrirProducto();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "No se pudo consultar el producto."
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar detalle"
      })
    );

    expect(
      await screen.findByText(
        productosPrueba[0].descripcion
      )
    ).toBeInTheDocument();

    expect(
      obtenerProductoPorIdAPI
    ).toHaveBeenCalledTimes(2);

  });

});
