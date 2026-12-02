
// @vitest-environment jsdom

import React from "react";

import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
  cleanup
} from "@testing-library/react";

import "@testing-library/jest-dom/vitest";

import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi
} from "vitest";

import { AdminPage } from "../pages/admin/AdminPage";

import {
  obtenerTodosProductosAPI,
  crearProductoAPI,
  actualizarProductoAPI,
  desactivarProductoAPI,
  reactivarProductoAPI
} from "../services/adminApiService";

import {
  obtenerCategoriasAPI
} from "../services/catalogoService";

// Simular las operaciones administrativas.
vi.mock("../services/adminApiService", () => ({
  obtenerTodosProductosAPI: vi.fn(),
  crearProductoAPI: vi.fn(),
  actualizarProductoAPI: vi.fn(),
  desactivarProductoAPI: vi.fn(),
  reactivarProductoAPI: vi.fn()
}));

vi.mock("../services/catalogoService", () => ({
  obtenerCategoriasAPI: vi.fn()
}));

// Simular la actualización del catálogo público.
const { cargarCatalogo } = vi.hoisted(() => ({
  cargarCatalogo: vi.fn()
}));

vi.mock("../context/CatalogoContext", () => ({
  useCatalogo: () => ({
    cargarCatalogo
  })
}));

// Aislar las pruebas del Dashboard.
vi.mock("../components/admin/AdminDashboard", () => ({
  default: () => null
}));

const CATEGORIAS_PRUEBA = [
  {
    id: 2,
    nombre: "Fantasía",
    descripcion: ""
  },
  {
    id: 4,
    nombre: "Terror",
    descripcion: ""
  }
];

const PRODUCTOS_PRUEBA = [
  {
    id: 1,
    titulo: "Harry Potter y la Piedra Filosofal",
    precio: 16990,
    precioFinal: 16990,
    stock: 10,
    categoriaId: 2,
    categoria: "Fantasía",
    imagen: "/img/hp1.jpg",
    descripcion: "Primer libro de Harry Potter.",
    oferta: false,
    descuento: 0,
    activo: true
  },
  {
    id: 2,
    titulo: "El Resplandor",
    precio: 13290,
    precioFinal: 13290,
    stock: 5,
    categoriaId: 4,
    categoria: "Terror",
    imagen: "/img/king1.jpg",
    descripcion: "Novela de Stephen King.",
    oferta: false,
    descuento: 0,
    activo: true
  }
];

const NUEVO_PRODUCTO = {
  titulo: "El Principito",
  precio: 12990,
  stock: 10,
  categoriaId: 2,
  imagen: "/img/hp1.jpg",
  descripcion: "Libro de prueba.",
  oferta: false,
  descuento: 0
};

let productosSimulados;

// Abrir la pestaña de productos.
async function abrirProductos() {
  render(<AdminPage />);

  fireEvent.click(
    screen.getByRole("button", {
      name: "Productos",
      exact: true
    })
  );

  await screen.findByPlaceholderText("Título del libro");
}

// Obtener una fila mediante el título del producto.
function obtenerFila(titulo) {
  return screen.getByText(titulo).closest("tr");
}

// Completar un formulario válido.
function completarFormulario() {
  fireEvent.change(
    screen.getByPlaceholderText("Título del libro"),
    { target: { value: NUEVO_PRODUCTO.titulo } }
  );

  fireEvent.change(
    screen.getByPlaceholderText("Precio"),
    { target: { value: "12990" } }
  );

  fireEvent.change(
    screen.getByLabelText("Categoría"),
    { target: { value: "2" } }
  );

  fireEvent.change(
    screen.getByPlaceholderText("/img/libro.jpg"),
    { target: { value: NUEVO_PRODUCTO.imagen } }
  );

  fireEvent.change(
    screen.getByPlaceholderText("Descripción del libro"),
    { target: { value: NUEVO_PRODUCTO.descripcion } }
  );
}

function enviarFormulario() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Crear Producto"
    })
  );
}

describe("Administración de productos mediante API REST", () => {

  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();

    productosSimulados = PRODUCTOS_PRUEBA.map(
      (producto) => ({ ...producto })
    );

    obtenerTodosProductosAPI.mockImplementation(
      async () => productosSimulados.map(
        (producto) => ({ ...producto })
      )
    );

    obtenerCategoriasAPI.mockResolvedValue(
      CATEGORIAS_PRUEBA
    );

    cargarCatalogo.mockResolvedValue(undefined);

    crearProductoAPI.mockImplementation(async (datos) => {
      const nuevo = {
        ...datos,
        id: 3,
        categoria: "Fantasía",
        precioFinal: datos.precio,
        activo: true
      };

      productosSimulados.push(nuevo);

      return nuevo;
    });

    actualizarProductoAPI.mockImplementation(
      async (id, datos) => {
        productosSimulados = productosSimulados.map(
          (producto) =>
            producto.id === id
              ? { ...producto, ...datos }
              : producto
        );

        return productosSimulados.find(
          (producto) => producto.id === id
        );
      }
    );

    desactivarProductoAPI.mockImplementation(
      async (id) => {
        productosSimulados = productosSimulados.map(
          (producto) =>
            producto.id === id
              ? { ...producto, activo: false }
              : producto
        );
      }
    );

    reactivarProductoAPI.mockImplementation(
      async (id) => {
        productosSimulados = productosSimulados.map(
          (producto) =>
            producto.id === id
              ? { ...producto, activo: true }
              : producto
        );
      }
    );

    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("confirm", vi.fn(() => true));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  // 1. Listado administrativo.
  it("debe mostrar los productos recuperados del backend", async () => {
    await abrirProductos();

    expect(
      screen.getAllByTestId("fila-producto")
    ).toHaveLength(2);

    expect(
      screen.getByText("Harry Potter y la Piedra Filosofal")
    ).toBeInTheDocument();

    expect(
      screen.getByText("El Resplandor")
    ).toBeInTheDocument();

    expect(obtenerTodosProductosAPI)
      .toHaveBeenCalledTimes(1);
  });

  // 2. Categorías reales.
  it("debe cargar las categorías desde la API", async () => {
    await abrirProductos();

    const selector = screen.getByLabelText("Categoría");

    expect(
      within(selector).getByRole("option", {
        name: "Fantasía"
      })
    ).toHaveValue("2");

    expect(
      within(selector).getByRole("option", {
        name: "Terror"
      })
    ).toHaveValue("4");
  });

  // 3. Creación de productos.
  it("debe crear un libro mediante la API REST", async () => {
    await abrirProductos();

    completarFormulario();
    enviarFormulario();

    expect(
      await screen.findByText("El Principito")
    ).toBeInTheDocument();

    expect(crearProductoAPI)
      .toHaveBeenCalledWith(NUEVO_PRODUCTO);

    expect(
      screen.getAllByTestId("fila-producto")
    ).toHaveLength(3);

    expect(cargarCatalogo).toHaveBeenCalledTimes(1);
  });

  // 4. Edición de productos.
  it("debe actualizar un libro existente", async () => {
    await abrirProductos();

    fireEvent.click(
      within(
        obtenerFila("Harry Potter y la Piedra Filosofal")
      ).getByRole("button", { name: "Editar" })
    );

    fireEvent.change(
      screen.getByPlaceholderText("Título del libro"),
      {
        target: {
          value: "Harry Potter - Edición Especial"
        }
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Guardar Cambios"
      })
    );

    expect(
      await screen.findByText(
        "Harry Potter - Edición Especial"
      )
    ).toBeInTheDocument();

    expect(actualizarProductoAPI)
      .toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          titulo: "Harry Potter - Edición Especial",
          categoriaId: 2
        })
      );

    expect(cargarCatalogo).toHaveBeenCalledTimes(1);
  });

  // 5. Desactivación lógica.
  it("debe desactivar un libro sin eliminarlo del listado", async () => {
    await abrirProductos();

    fireEvent.click(
      within(
        obtenerFila("Harry Potter y la Piedra Filosofal")
      ).getByRole("button", { name: "Desactivar" })
    );

    await screen.findByRole("button", {
      name: "Reactivar"
    });

    expect(desactivarProductoAPI)
      .toHaveBeenCalledWith(1);

    expect(
      screen.getAllByTestId("fila-producto")
    ).toHaveLength(2);

    expect(
      within(
        obtenerFila("Harry Potter y la Piedra Filosofal")
      ).getByText("Inactivo")
    ).toBeInTheDocument();

    expect(cargarCatalogo).toHaveBeenCalledTimes(1);
  });

  // 6. Reactivación.
  it("debe reactivar un producto inactivo", async () => {
    productosSimulados[0].activo = false;

    await abrirProductos();

    fireEvent.click(
      within(
        obtenerFila("Harry Potter y la Piedra Filosofal")
      ).getByRole("button", { name: "Reactivar" })
    );

    await waitFor(() => {
      expect(
        within(
          obtenerFila("Harry Potter y la Piedra Filosofal")
        ).getByText("Activo", { exact: true })
      ).toBeInTheDocument();
    });

    expect(reactivarProductoAPI)
      .toHaveBeenCalledWith(1);

    expect(cargarCatalogo).toHaveBeenCalledTimes(1);
  });

  // 7. Cancelación de una desactivación.
  it("debe conservar el producto si se cancela la operación", async () => {
    window.confirm.mockReturnValue(false);

    await abrirProductos();

    fireEvent.click(
      within(
        obtenerFila("Harry Potter y la Piedra Filosofal")
      ).getByRole("button", { name: "Desactivar" })
    );

    expect(window.confirm).toHaveBeenCalled();

    expect(desactivarProductoAPI)
      .not.toHaveBeenCalled();

    expect(cargarCatalogo)
      .not.toHaveBeenCalled();
  });

  // 8. Validación de título.
  it("debe rechazar un formulario sin título", async () => {
    await abrirProductos();

    enviarFormulario();

    expect(screen.getByRole("alert"))
      .toHaveTextContent(
        "El título y la categoría son obligatorios."
      );

    expect(crearProductoAPI)
      .not.toHaveBeenCalled();
  });

  // 9. Validación de precio.
  it("debe rechazar un precio negativo", async () => {
    await abrirProductos();

    completarFormulario();

    fireEvent.change(
      screen.getByPlaceholderText("Precio"),
      { target: { value: "-100" } }
    );

    enviarFormulario();

    expect(screen.getByRole("alert"))
      .toHaveTextContent("El precio debe ser");

    expect(crearProductoAPI)
      .not.toHaveBeenCalled();
  });

  // 10. Validación de stock.
  it("debe rechazar un stock negativo", async () => {
    await abrirProductos();

    completarFormulario();

    fireEvent.change(
      screen.getByPlaceholderText("Stock"),
      { target: { value: "-5" } }
    );

    enviarFormulario();

    expect(screen.getByRole("alert"))
      .toHaveTextContent("El stock debe ser");

    expect(crearProductoAPI)
      .not.toHaveBeenCalled();
  });

  // 11. Validación de descuentos.
  it("debe rechazar un descuento superior al 100%", async () => {
    await abrirProductos();

    completarFormulario();

    fireEvent.click(
      screen.getByLabelText("Libro en oferta")
    );

    fireEvent.change(
      screen.getByPlaceholderText("Descuento (%)"),
      { target: { value: "150" } }
    );

    enviarFormulario();

    expect(screen.getByRole("alert"))
      .toHaveTextContent(
        "El descuento debe ser un entero entre 0 y 100."
      );

    expect(crearProductoAPI)
      .not.toHaveBeenCalled();
  });

  // 12. Validación de imagen.
  it("debe rechazar un producto sin imagen", async () => {
    await abrirProductos();

    completarFormulario();

    fireEvent.change(
      screen.getByPlaceholderText("/img/libro.jpg"),
      { target: { value: "" } }
    );

    enviarFormulario();

    expect(screen.getByRole("alert"))
      .toHaveTextContent(
        "La imagen y la descripción son obligatorias."
      );

    expect(crearProductoAPI)
      .not.toHaveBeenCalled();
  });

  // 13. Error durante una creación.
  it("debe mostrar el error devuelto por el backend", async () => {
    crearProductoAPI.mockRejectedValueOnce(
      new Error("No se pudo registrar el producto.")
    );

    await abrirProductos();

    completarFormulario();
    enviarFormulario();

    expect(await screen.findByRole("alert"))
      .toHaveTextContent(
        "No se pudo registrar el producto."
      );

    expect(cargarCatalogo)
      .not.toHaveBeenCalled();
  });

  // 14. Recuperación ante errores de conexión.
  it("debe permitir reintentar la carga de productos", async () => {
    obtenerTodosProductosAPI.mockRejectedValueOnce(
      new Error("Error de conexión")
    );

    render(<AdminPage />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Productos",
        exact: true
      })
    );

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Error de conexión");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar"
      })
    );

    expect(
      await screen.findByText("El Resplandor")
    ).toBeInTheDocument();

    expect(obtenerTodosProductosAPI)
      .toHaveBeenCalledTimes(2);
  });

  // 15. Creación de un producto en oferta.
  it("debe enviar correctamente el descuento al backend", async () => {
    await abrirProductos();

    completarFormulario();

    fireEvent.click(
      screen.getByLabelText("Libro en oferta")
    );

    fireEvent.change(
      screen.getByPlaceholderText("Descuento (%)"),
      { target: { value: "20" } }
    );

    enviarFormulario();

    await screen.findByText("El Principito");

    expect(crearProductoAPI)
      .toHaveBeenCalledWith({
        ...NUEVO_PRODUCTO,
        oferta: true,
        descuento: 20
      });

    expect(cargarCatalogo)
      .toHaveBeenCalledTimes(1);
  });
});
