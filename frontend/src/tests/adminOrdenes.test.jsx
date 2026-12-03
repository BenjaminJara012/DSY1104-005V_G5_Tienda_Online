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

import AdminOrdenes from "../components/admin/AdminOrdenes";

import {
  obtenerOrdenesAPI,
  actualizarEstadoOrdenAPI
} from "../services/ordenesApiService";

vi.mock("../services/ordenesApiService", () => ({
  obtenerOrdenesAPI: vi.fn(),
  actualizarEstadoOrdenAPI: vi.fn()
}));

const ORDEN_PRUEBA = {
  id: "ORD-PRUEBA-001",
  fecha: "2026-12-02T12:00:00Z",

  cliente: {
    nombre: "Cliente de prueba",
    email: "cliente@example.com",
    telefono: "912345678"
  },

  envio: {
    direccion: "Calle de prueba 123",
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

let ordenesSimuladas;

async function abrirOrdenes() {
  render(<AdminOrdenes />);

  await screen.findByTestId("fila-orden");
}

function obtenerFila() {
  return screen.getByTestId("fila-orden");
}

function abrirDetalle() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Ver detalle"
    })
  );

  return screen.getByRole("article", {
    name: "Detalle de la orden"
  });
}

describe("Administración de órdenes mediante API REST", () => {

  beforeEach(() => {
    vi.resetAllMocks();

    ordenesSimuladas = [
      structuredClone(ORDEN_PRUEBA)
    ];

    obtenerOrdenesAPI.mockImplementation(
      async () => structuredClone(ordenesSimuladas)
    );

    actualizarEstadoOrdenAPI.mockImplementation(
      async (id, estadoPedido) => {
        ordenesSimuladas = ordenesSimuladas.map(
          (orden) =>
            orden.id === id
              ? { ...orden, estadoPedido }
              : orden
        );

        return ordenesSimuladas.find(
          (orden) => orden.id === id
        );
      }
    );

    vi.stubGlobal("confirm", vi.fn(() => true));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  // 1. Estado de carga.
  it("debe mostrar un indicador mientras carga las órdenes", () => {
    obtenerOrdenesAPI.mockImplementation(
      () => new Promise(() => {})
    );

    render(<AdminOrdenes />);

    expect(screen.getByRole("status"))
      .toHaveTextContent("Cargando órdenes");

    expect(
      screen.getByRole("button", {
        name: "Actualizar órdenes"
      })
    ).toBeDisabled();
  });

  // 2. Listado de órdenes.
  it("debe mostrar las órdenes recuperadas del backend", async () => {
    await abrirOrdenes();

    expect(obtenerFila())
      .toHaveTextContent("ORD-PRUEBA-001");

    expect(obtenerFila())
      .toHaveTextContent("Cliente de prueba");

    expect(obtenerFila())
      .toHaveTextContent("$28.884");

    expect(obtenerFila())
      .toHaveTextContent("aprobado");

    expect(obtenerOrdenesAPI)
      .toHaveBeenCalledTimes(1);
  });

  // 3. Listado vacío.
  it("debe informar cuando no existen compras registradas", async () => {
    obtenerOrdenesAPI.mockResolvedValue([]);

    render(<AdminOrdenes />);

    expect(
      await screen.findByText(
        "No hay compras registradas todavía."
      )
    ).toBeInTheDocument();
  });

  // 4. Datos del cliente y envío.
  it("debe mostrar los datos del cliente y del envío", async () => {
    await abrirOrdenes();

    const detalle = abrirDetalle();

    expect(detalle)
      .toHaveTextContent("Cliente de prueba");

    expect(detalle)
      .toHaveTextContent("cliente@example.com");

    expect(detalle)
      .toHaveTextContent("912345678");

    expect(detalle)
      .toHaveTextContent("Calle de prueba 123");

    expect(detalle)
      .toHaveTextContent("Santiago");

    expect(detalle)
      .toHaveTextContent("Metropolitana");
  });

  // 5. Precios históricos.
  it("debe mostrar los precios históricos y subtotales", async () => {
    await abrirOrdenes();

    const detalle = abrirDetalle();

    const tabla = within(detalle)
      .getByRole("table");

    expect(tabla)
      .toHaveTextContent(
        "Harry Potter y la Piedra Filosofal"
      );

    expect(tabla).toHaveTextContent("$16.990");
    expect(tabla).toHaveTextContent("$14.442");
    expect(tabla).toHaveTextContent("$28.884");

    expect(
      within(tabla).getByText("2", { exact: true })
    ).toBeInTheDocument();

    expect(detalle)
      .toHaveTextContent("Total: $28.884");
  });

  // 6. Cerrar comprobante.
  it("debe permitir cerrar el detalle de una compra", async () => {
    await abrirOrdenes();

    abrirDetalle();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Cerrar detalle"
      })
    );

    expect(
      screen.queryByRole("article", {
        name: "Detalle de la orden"
      })
    ).not.toBeInTheDocument();
  });

  // 7. Pendiente a preparando.
  it("debe cambiar una orden de pendiente a preparando", async () => {
    await abrirOrdenes();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Marcar como preparando"
      })
    );

    await screen.findByRole("button", {
      name: "Marcar como enviado"
    });

    expect(actualizarEstadoOrdenAPI)
      .toHaveBeenCalledWith(
        "ORD-PRUEBA-001",
        "preparando"
      );

    expect(obtenerFila())
      .toHaveTextContent("preparando");
  });

  // 8. Preparando a enviado.
  it("debe cambiar una orden de preparando a enviado", async () => {
    ordenesSimuladas[0].estadoPedido = "preparando";

    await abrirOrdenes();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Marcar como enviado"
      })
    );

    await screen.findByRole("button", {
      name: "Marcar como entregado"
    });

    expect(actualizarEstadoOrdenAPI)
      .toHaveBeenCalledWith(
        "ORD-PRUEBA-001",
        "enviado"
      );

    expect(obtenerFila())
      .toHaveTextContent("enviado");
  });

  // 9. Enviado a entregado.
  it("debe cambiar una orden de enviado a entregado", async () => {
    ordenesSimuladas[0].estadoPedido = "enviado";

    await abrirOrdenes();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Marcar como entregado"
      })
    );

    await waitFor(() => {
      expect(
        within(obtenerFila()).getByText(
          "entregado",
          { exact: true }
        )
      ).toBeInTheDocument();
    });

    expect(actualizarEstadoOrdenAPI)
      .toHaveBeenCalledWith(
        "ORD-PRUEBA-001",
        "entregado"
      );
  });

  // 10. Estado final.
  it("no debe permitir modificar una orden entregada", async () => {
    ordenesSimuladas[0].estadoPedido = "entregado";

    await abrirOrdenes();

    expect(
      screen.queryByRole("button", {
        name: /Marcar como/i
      })
    ).not.toBeInTheDocument();

    expect(actualizarEstadoOrdenAPI)
      .not.toHaveBeenCalled();
  });

  // 11. Cancelación.
  it("debe conservar el estado cuando se cancela la confirmación", async () => {
    window.confirm.mockReturnValue(false);

    await abrirOrdenes();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Marcar como preparando"
      })
    );

    expect(window.confirm).toHaveBeenCalled();

    expect(actualizarEstadoOrdenAPI)
      .not.toHaveBeenCalled();

    expect(obtenerFila())
      .toHaveTextContent("pendiente");
  });

  // 12. Error durante una actualización.
  it("debe mostrar un error si no se puede actualizar el estado", async () => {
    actualizarEstadoOrdenAPI.mockRejectedValueOnce(
      new Error("No se pudo actualizar la orden.")
    );

    await abrirOrdenes();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Marcar como preparando"
      })
    );

    expect(await screen.findByRole("alert"))
      .toHaveTextContent(
        "No se pudo actualizar la orden."
      );

    expect(obtenerFila())
      .toHaveTextContent("pendiente");
  });

  // 13. Conflicto de estado.
  it("debe recuperar el estado real ante un conflicto HTTP 409", async () => {
    actualizarEstadoOrdenAPI.mockImplementationOnce(
      async () => {
        ordenesSimuladas[0].estadoPedido = "enviado";

        const error = new Error(
          "El estado del pedido ha cambiado."
        );

        error.status = 409;

        throw error;
      }
    );

    await abrirOrdenes();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Marcar como preparando"
      })
    );

    expect(await screen.findByRole("alert"))
      .toHaveTextContent(
        "El estado del pedido ha cambiado."
      );

    await screen.findByRole("button", {
      name: "Marcar como entregado"
    });

    expect(obtenerOrdenesAPI)
      .toHaveBeenCalledTimes(2);
  });

  // 14. Recuperación ante errores de conexión.
  it("debe permitir reintentar la carga de órdenes", async () => {
    obtenerOrdenesAPI.mockRejectedValueOnce(
      new Error("Error de conexión")
    );

    render(<AdminOrdenes />);

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Error de conexión");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar"
      })
    );

    expect(
      await screen.findByTestId("fila-orden")
    ).toBeInTheDocument();

    expect(obtenerOrdenesAPI)
      .toHaveBeenCalledTimes(2);
  });

  // 15. Actualización manual.
  it("debe consultar nuevamente las órdenes al actualizar el listado", async () => {
    await abrirOrdenes();

    ordenesSimuladas.push({
      ...structuredClone(ORDEN_PRUEBA),
      id: "ORD-PRUEBA-002"
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actualizar órdenes"
      })
    );

    expect(
      await screen.findByText("ORD-PRUEBA-002")
    ).toBeInTheDocument();

    expect(
      screen.getAllByTestId("fila-orden")
    ).toHaveLength(2);

    expect(obtenerOrdenesAPI)
      .toHaveBeenCalledTimes(2);
  });
});
