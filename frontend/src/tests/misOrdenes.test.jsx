
// @vitest-environment jsdom

import React from "react";

import {
  render,
  screen,
  fireEvent,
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

import { MemoryRouter } from "react-router-dom";

import MisOrdenes from "../pages/tienda/MisOrdenes";

const mocks = vi.hoisted(() => ({
  obtenerMisOrdenesAPI: vi.fn()
}));

vi.mock("../services/ordenesApiService", () => ({
  obtenerMisOrdenesAPI: mocks.obtenerMisOrdenesAPI
}));

// Orden simulada con la estructura del backend.
const ORDEN = {
  id: "ORD-PRUEBA",
  fecha: "2026-12-01T12:00:00Z",
  estadoPedido: "pendiente",
  estadoPago: "aprobado",
  total: 28884,
  productos: [
    {
      id: 1,
      titulo: "Harry Potter",
      cantidad: 2,
      precio: 14442,
      subtotal: 28884
    }
  ]
};

function renderizarHistorial() {
  return render(
    <MemoryRouter>
      <MisOrdenes />
    </MemoryRouter>
  );
}

describe("Integración del historial de compras", () => {

  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("debe mostrar las órdenes recuperadas del backend", async () => {
    mocks.obtenerMisOrdenesAPI.mockResolvedValueOnce([
      ORDEN
    ]);

    renderizarHistorial();

    expect(
      await screen.findByText("Orden: ORD-PRUEBA")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Harry Potter")
    ).toBeInTheDocument();

    expect(
      screen.getByText("pendiente")
    ).toBeInTheDocument();

    expect(
      screen.getByText("aprobado")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "Ver comprobante"
      })
    ).toHaveAttribute(
      "href",
      "/pago-exitoso/ORD-PRUEBA"
    );

    expect(
      mocks.obtenerMisOrdenesAPI
    ).toHaveBeenCalledTimes(1);
  });

  it("debe informar cuando el cliente no tiene compras", async () => {
    mocks.obtenerMisOrdenesAPI.mockResolvedValueOnce([]);

    renderizarHistorial();

    expect(
      await screen.findByText(
        "Todavía no tienes compras registradas"
      )
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "Explorar catálogo"
      })
    ).toHaveAttribute("href", "/productos");
  });

  it("debe permitir recuperar el historial después de un error", async () => {
    mocks.obtenerMisOrdenesAPI
      .mockRejectedValueOnce(
        new Error("Error de conexión")
      )
      .mockResolvedValueOnce([ORDEN]);

    renderizarHistorial();

    expect(
      await screen.findByText("Error de conexión")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar"
      })
    );

    expect(
      await screen.findByText("Orden: ORD-PRUEBA")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Error de conexión")
    ).not.toBeInTheDocument();

    expect(
      mocks.obtenerMisOrdenesAPI
    ).toHaveBeenCalledTimes(2);
  });
});
