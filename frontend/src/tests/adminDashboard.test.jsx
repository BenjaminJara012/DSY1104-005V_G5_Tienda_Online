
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

import AdminDashboard from "../components/admin/AdminDashboard";

import {
  obtenerResumenAPI,
  obtenerStockBajoAPI
} from "../services/reportesApiService";

// Simular las solicitudes al backend.
vi.mock("../services/reportesApiService", () => ({
  obtenerResumenAPI: vi.fn(),
  obtenerStockBajoAPI: vi.fn()
}));

// Datos simulados para comprobar los indicadores.
const RESUMEN_PRUEBA = {
  ingresosTotales: 196833,
  totalOrdenes: 4,
  unidadesVendidas: 13,
  productosActivos: 10,
  productosStockBajo: 1
};

const STOCK_PRUEBA = [
  {
    productoId: 1,
    titulo: "Harry Potter y la Piedra Filosofal",
    categoria: "Fantasía",
    stock: 2
  }
];

// Obtener el valor de una tarjeta mediante su título.
function obtenerIndicador(titulo) {
  const encabezado = screen.getByRole("heading", {
    name: titulo,
    exact: true
  });

  return within(encabezado.closest(".card-body"));
}

describe("Dashboard administrativo", () => {

  beforeEach(() => {
    vi.resetAllMocks();

    obtenerResumenAPI.mockResolvedValue(RESUMEN_PRUEBA);
    obtenerStockBajoAPI.mockResolvedValue(STOCK_PRUEBA);
  });

  afterEach(() => {
    cleanup();
  });

  // 1. Mostrar el estado de carga.
  it("debe mostrar un indicador mientras carga los datos", () => {

    obtenerResumenAPI.mockReturnValue(
      new Promise(() => {})
    );

    render(<AdminDashboard />);

    expect(screen.getByRole("status"))
      .toHaveTextContent("Cargando indicadores administrativos");

    expect(
      screen.getByRole("button", {
        name: "Actualizar datos"
      })
    ).toBeDisabled();
  });

  // 2. Mostrar los cinco indicadores administrativos.
  it("debe mostrar correctamente los indicadores del backend", async () => {

    render(<AdminDashboard />);

    await screen.findByText("$196.833");

    expect(
      obtenerIndicador("Ingresos totales")
        .getByText("$196.833")
    ).toBeInTheDocument();

    expect(
      obtenerIndicador("Órdenes aprobadas")
        .getByText("4")
    ).toBeInTheDocument();

    expect(
      obtenerIndicador("Unidades vendidas")
        .getByText("13")
    ).toBeInTheDocument();

    expect(
      obtenerIndicador("Productos activos")
        .getByText("10")
    ).toBeInTheDocument();

    expect(
      obtenerIndicador("Productos con stock bajo")
        .getByText("1")
    ).toBeInTheDocument();

    expect(obtenerResumenAPI)
      .toHaveBeenCalledTimes(1);

    expect(obtenerStockBajoAPI)
      .toHaveBeenCalledTimes(1);
  });

  // 3. Mostrar productos con stock bajo.
  it("debe mostrar las alertas de inventario", async () => {

    render(<AdminDashboard />);

    const tabla = await screen.findByRole("table");

    expect(
      within(tabla).getByText(
        "Harry Potter y la Piedra Filosofal"
      )
    ).toBeInTheDocument();

    expect(
      within(tabla).getByText("Fantasía")
    ).toBeInTheDocument();

    expect(
      within(tabla).getByText("2")
    ).toBeInTheDocument();

    expect(
      within(tabla).getByText("Stock bajo")
    ).toBeInTheDocument();
  });

  // 4. Identificar productos agotados.
  it("debe identificar un producto sin stock como agotado", async () => {

    obtenerStockBajoAPI.mockResolvedValue([
      {
        ...STOCK_PRUEBA[0],
        stock: 0
      }
    ]);

    render(<AdminDashboard />);

    expect(
      await screen.findByText("Agotado")
    ).toBeInTheDocument();
  });

  // 5. Gestionar un inventario sin alertas.
  it("debe informar cuando no existen productos con stock bajo", async () => {

    obtenerResumenAPI.mockResolvedValue({
      ...RESUMEN_PRUEBA,
      productosStockBajo: 0
    });

    obtenerStockBajoAPI.mockResolvedValue([]);

    render(<AdminDashboard />);

    expect(
      await screen.findByText(
        "No hay productos con stock bajo."
      )
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("table")
    ).not.toBeInTheDocument();
  });

  // 6. Actualizar los indicadores.
  it("debe consultar nuevamente los datos al actualizar", async () => {

    render(<AdminDashboard />);

    await screen.findByText("$196.833");

    obtenerResumenAPI.mockResolvedValue({
      ...RESUMEN_PRUEBA,
      ingresosTotales: 250000,
      totalOrdenes: 5
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actualizar datos"
      })
    );

    expect(
      await screen.findByText("$250.000")
    ).toBeInTheDocument();

    expect(
      obtenerIndicador("Órdenes aprobadas")
        .getByText("5")
    ).toBeInTheDocument();

    expect(obtenerResumenAPI)
      .toHaveBeenCalledTimes(2);

    expect(obtenerStockBajoAPI)
      .toHaveBeenCalledTimes(2);
  });

  // 7. Recuperarse de un error de conexión.
  it("debe mostrar un error y permitir reintentar", async () => {

    obtenerResumenAPI.mockRejectedValueOnce(
      new Error("Error de conexión")
    );

    render(<AdminDashboard />);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Error de conexión");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar"
      })
    );

    expect(
      await screen.findByText("$196.833")
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.queryByRole("alert")
      ).not.toBeInTheDocument();
    });

    expect(obtenerResumenAPI)
      .toHaveBeenCalledTimes(2);
  });
});
