
// @vitest-environment jsdom

import React from "react";

import {
  render,
  screen,
  cleanup,
  act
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

import {
  MemoryRouter,
  Routes,
  Route
} from "react-router-dom";

import PagoExitoso from "../pages/tienda/PagoExitoso";

const mocks = vi.hoisted(() => ({
  obtenerOrdenPorIdAPI: vi.fn()
}));

vi.mock("../services/ordenesApiService", () => ({
  obtenerOrdenPorIdAPI: mocks.obtenerOrdenPorIdAPI
}));

const ORDEN = {
  id: "ORD-PRUEBA",
  total: 28884,
  estadoPago: "aprobado",
  estadoPedido: "pendiente"
};

// Simula el acceso a una orden mediante su URL.
function renderizarComprobante(id = "ORD-PRUEBA") {
  return render(
    <MemoryRouter
      initialEntries={[`/pago-exitoso/${id}`]}
    >
      <Routes>
        <Route
          path="/pago-exitoso/:id"
          element={<PagoExitoso />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("Integración del comprobante de compra", () => {

  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("debe mostrar el comprobante de una compra aprobada", async () => {
    mocks.obtenerOrdenPorIdAPI.mockResolvedValueOnce(
      ORDEN
    );

    renderizarComprobante();

    expect(
      await screen.findByRole("heading", {
        name: "¡Pago aprobado!"
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(/ORD-PRUEBA/)
    ).toBeInTheDocument();

    expect(
      screen.getByText(/Estado del pedido: pendiente/)
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /28\.884/
      )
    ).toBeInTheDocument();

    expect(
      mocks.obtenerOrdenPorIdAPI
    ).toHaveBeenCalledWith(
      "ORD-PRUEBA",
      expect.any(AbortSignal)
    );

    expect(
      screen.getByRole("link", {
        name: "Ver mis compras"
      })
    ).toHaveAttribute("href", "/mis-ordenes");
  });

  it("debe manejar una orden inexistente o inaccesible", async () => {
    mocks.obtenerOrdenPorIdAPI.mockRejectedValueOnce(
      Object.assign(
        new Error("Orden no encontrada"),
        { status: 404 }
      )
    );

    renderizarComprobante("ORD-INEXISTENTE");

    expect(
      await screen.findByRole("heading", {
        name: "No se pudo mostrar la orden"
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        "No encontramos una compra con ese identificador."
      )
    ).toBeInTheDocument();

    expect(
      screen.queryByText("¡Pago aprobado!")
    ).not.toBeInTheDocument();
  });

  it("debe mostrar un estado de carga mientras consulta la orden", async () => {
    let resolverOrden;

    mocks.obtenerOrdenPorIdAPI.mockReturnValueOnce(
      new Promise(resolve => {
        resolverOrden = resolve;
      })
    );

    renderizarComprobante();

    expect(
      screen.getByRole("status")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Consultando tu compra...")
    ).toBeInTheDocument();

    await act(async () => {
      resolverOrden(ORDEN);
    });

    expect(
      screen.queryByRole("status")
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "¡Pago aprobado!"
      })
    ).toBeInTheDocument();
  });
});
