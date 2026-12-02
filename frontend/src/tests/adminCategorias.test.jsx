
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

import AdminCategorias from "../components/admin/AdminCategorias";

import {
  crearCategoriaAPI,
  actualizarCategoriaAPI,
  eliminarCategoriaAPI
} from "../services/adminApiService";

import {
  obtenerCategoriasAPI
} from "../services/catalogoService";

// Simular las operaciones del backend.
vi.mock("../services/adminApiService", () => ({
  crearCategoriaAPI: vi.fn(),
  actualizarCategoriaAPI: vi.fn(),
  eliminarCategoriaAPI: vi.fn()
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

const CATEGORIAS_PRUEBA = [
  {
    id: 2,
    nombre: "Fantasía",
    descripcion: "Libros de fantasía."
  },
  {
    id: 3,
    nombre: "Romance",
    descripcion: "Novelas románticas."
  },
  {
    id: 4,
    nombre: "Terror",
    descripcion: "Libros de terror."
  }
];

const NUEVA_CATEGORIA = {
  nombre: "Ciencia ficción",
  descripcion: "Libros de mundos futuristas."
};

let categoriasSimuladas;

// Renderizar el componente y esperar su carga.
async function abrirCategorias() {
  render(<AdminCategorias />);

  await screen.findByPlaceholderText(
    "Nueva categoría"
  );
}

// Obtener una fila mediante el nombre.
function obtenerFila(nombre) {
  return screen.getByText(nombre).closest("tr");
}

// Completar el formulario.
function completarFormulario(
  nombre = NUEVA_CATEGORIA.nombre,
  descripcion = NUEVA_CATEGORIA.descripcion
) {
  fireEvent.change(
    screen.getByPlaceholderText("Nueva categoría"),
    { target: { value: nombre } }
  );

  fireEvent.change(
    screen.getByPlaceholderText(
      "Descripción de la categoría"
    ),
    { target: { value: descripcion } }
  );
}

function enviarFormulario() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Agregar Categoría"
    })
  );
}

describe("Administración de categorías mediante API REST", () => {

  beforeEach(() => {
    vi.resetAllMocks();

    categoriasSimuladas = CATEGORIAS_PRUEBA.map(
      (categoria) => ({ ...categoria })
    );

    obtenerCategoriasAPI.mockImplementation(
      async () => categoriasSimuladas.map(
        (categoria) => ({ ...categoria })
      )
    );

    cargarCatalogo.mockResolvedValue(undefined);

    crearCategoriaAPI.mockImplementation(
      async (datos) => {
        const nueva = {
          id: 5,
          ...datos
        };

        categoriasSimuladas.push(nueva);

        return nueva;
      }
    );

    actualizarCategoriaAPI.mockImplementation(
      async (id, datos) => {
        categoriasSimuladas = categoriasSimuladas.map(
          (categoria) =>
            categoria.id === id
              ? { ...categoria, ...datos }
              : categoria
        );

        return categoriasSimuladas.find(
          (categoria) => categoria.id === id
        );
      }
    );

    eliminarCategoriaAPI.mockImplementation(
      async (id) => {
        categoriasSimuladas =
          categoriasSimuladas.filter(
            (categoria) => categoria.id !== id
          );
      }
    );

    vi.stubGlobal(
      "confirm",
      vi.fn(() => true)
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  // 1. Listado de categorías.
  it("debe mostrar las categorías recuperadas del backend", async () => {
    await abrirCategorias();

    expect(
      screen.getAllByTestId("fila-categoria")
    ).toHaveLength(3);

    expect(
      screen.getByText("Fantasía")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Romance")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Terror")
    ).toBeInTheDocument();

    expect(obtenerCategoriasAPI)
      .toHaveBeenCalledTimes(1);
  });

  // 2. Creación de categorías.
  it("debe crear una categoría mediante la API REST", async () => {
    await abrirCategorias();

    completarFormulario();
    enviarFormulario();

    expect(
      await screen.findByText("Ciencia ficción")
    ).toBeInTheDocument();

    expect(crearCategoriaAPI)
      .toHaveBeenCalledWith(NUEVA_CATEGORIA);

    expect(
      screen.getAllByTestId("fila-categoria")
    ).toHaveLength(4);

    expect(cargarCatalogo)
      .toHaveBeenCalledTimes(1);
  });

  // 3. Descripción opcional.
  it("debe permitir crear una categoría sin descripción", async () => {
    await abrirCategorias();

    completarFormulario("Historia", "");
    enviarFormulario();

    expect(
      await screen.findByText("Historia")
    ).toBeInTheDocument();

    expect(crearCategoriaAPI)
      .toHaveBeenCalledWith({
        nombre: "Historia",
        descripcion: ""
      });

    expect(
      within(obtenerFila("Historia"))
        .getByText("Sin descripción")
    ).toBeInTheDocument();
  });

  // 4. Edición de categorías.
  it("debe actualizar el nombre y descripción de una categoría", async () => {
    await abrirCategorias();

    fireEvent.click(
      within(obtenerFila("Fantasía"))
        .getByRole("button", { name: "Editar" })
    );

    completarFormulario(
      "Fantasía épica",
      "Descripción actualizada."
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Guardar Cambios"
      })
    );

    expect(
      await screen.findByText("Fantasía épica")
    ).toBeInTheDocument();

    expect(actualizarCategoriaAPI)
      .toHaveBeenCalledWith(2, {
        nombre: "Fantasía épica",
        descripcion: "Descripción actualizada."
      });

    expect(cargarCatalogo)
      .toHaveBeenCalledTimes(1);
  });

  // 5. Cancelar una edición.
  it("debe cancelar una edición sin modificar la categoría", async () => {
    await abrirCategorias();

    fireEvent.click(
      within(obtenerFila("Fantasía"))
        .getByRole("button", { name: "Editar" })
    );

    completarFormulario("Otro nombre", "");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Cancelar edición"
      })
    );

    expect(
      screen.getByPlaceholderText("Nueva categoría")
    ).toHaveValue("");

    expect(
      screen.getByText("Fantasía")
    ).toBeInTheDocument();

    expect(actualizarCategoriaAPI)
      .not.toHaveBeenCalled();
  });

  // 6. Eliminación de categorías.
  it("debe eliminar una categoría sin productos asociados", async () => {
    await abrirCategorias();

    fireEvent.click(
      within(obtenerFila("Terror"))
        .getByRole("button", { name: "Eliminar" })
    );

    await waitFor(() => {
      expect(
        screen.getAllByTestId("fila-categoria")
      ).toHaveLength(2);
    });

    expect(
      screen.queryByText("Terror")
    ).not.toBeInTheDocument();

    expect(eliminarCategoriaAPI)
      .toHaveBeenCalledWith(4);

    expect(cargarCatalogo)
      .toHaveBeenCalledTimes(1);
  });

  // 7. Cancelar una eliminación.
  it("debe conservar una categoría si se cancela su eliminación", async () => {
    window.confirm.mockReturnValue(false);

    await abrirCategorias();

    fireEvent.click(
      within(obtenerFila("Terror"))
        .getByRole("button", { name: "Eliminar" })
    );

    expect(eliminarCategoriaAPI)
      .not.toHaveBeenCalled();

    expect(
      screen.getAllByTestId("fila-categoria")
    ).toHaveLength(3);

    expect(cargarCatalogo)
      .not.toHaveBeenCalled();
  });

  // 8. Validar nombre obligatorio.
  it("debe rechazar una categoría sin nombre", async () => {
    await abrirCategorias();

    enviarFormulario();

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Ingresa un nombre de categoría."
    );

    expect(crearCategoriaAPI)
      .not.toHaveBeenCalled();
  });

  // 9. Validar categorías duplicadas.
  it("debe rechazar categorías duplicadas sin distinguir mayúsculas", async () => {
    await abrirCategorias();

    completarFormulario("fantasía", "");
    enviarFormulario();

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Esta categoría ya existe."
    );

    expect(crearCategoriaAPI)
      .not.toHaveBeenCalled();
  });

  // 10. Integridad referencial.
  it("debe mostrar el error al eliminar una categoría con productos asociados", async () => {
    const conflicto = new Error(
      "La categoría tiene productos asociados."
    );

    conflicto.status = 409;

    eliminarCategoriaAPI.mockRejectedValueOnce(
      conflicto
    );

    await abrirCategorias();

    fireEvent.click(
      within(obtenerFila("Fantasía"))
        .getByRole("button", { name: "Eliminar" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "La categoría tiene productos asociados."
    );

    expect(
      screen.getByText("Fantasía")
    ).toBeInTheDocument();

    expect(cargarCatalogo)
      .not.toHaveBeenCalled();
  });

  // 11. Recuperación ante errores de conexión.
  it("debe permitir reintentar la carga de categorías", async () => {
    obtenerCategoriasAPI.mockRejectedValueOnce(
      new Error("Error de conexión")
    );

    render(<AdminCategorias />);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Error de conexión");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar"
      })
    );

    expect(
      await screen.findByText("Fantasía")
    ).toBeInTheDocument();

    expect(obtenerCategoriasAPI)
      .toHaveBeenCalledTimes(2);
  });

  // 12. Actualización manual del listado.
  it("debe consultar nuevamente las categorías al actualizar el listado", async () => {
    await abrirCategorias();

    categoriasSimuladas.push({
      id: 5,
      nombre: "Historia",
      descripcion: "Libros históricos."
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actualizar listado"
      })
    );

    expect(
      await screen.findByText("Historia")
    ).toBeInTheDocument();

    expect(obtenerCategoriasAPI)
      .toHaveBeenCalledTimes(2);

    expect(
      screen.getAllByTestId("fila-categoria")
    ).toHaveLength(4);
  });
});
