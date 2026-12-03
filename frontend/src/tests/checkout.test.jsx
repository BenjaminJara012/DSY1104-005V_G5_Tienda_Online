
// @vitest-environment jsdom

import React from "react";

import {
  render,
  screen,
  fireEvent,
  waitFor,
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

import { MemoryRouter } from "react-router-dom";

import Checkout from "../pages/tienda/Checkout";

// Funciones simuladas de los contextos y servicios.
const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  logout: vi.fn(),
  vaciarCarrito: vi.fn(),
  cargarCatalogo: vi.fn(),
  confirmarCompraAPI: vi.fn()
}));

const CARRITO = [
  {
    id: 1,
    titulo: "Harry Potter",
    precio: 14442,
    cantidad: 2
  }
];

vi.mock("react-router-dom", async (importOriginal) => {
  const original = await importOriginal();

  return {
    ...original,
    useNavigate: () => mocks.navigate
  };
});

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    usuario: {
      id: 3,
      nombre: "Cliente Demo",
      email: "cliente@ejemplo.cl",
      rol: "CLIENTE"
    },
    logout: mocks.logout
  })
}));

vi.mock("../context/CarritoContext", () => ({
  useCarrito: () => ({
    carrito: CARRITO,
    totalCarrito: 28884,
    vaciarCarrito: mocks.vaciarCarrito
  })
}));

vi.mock("../context/CatalogoContext", () => ({
  useCatalogo: () => ({
    cargarCatalogo: mocks.cargarCatalogo,
    cargando: false,
    error: ""
  })
}));

vi.mock("../services/ordenesApiService", () => ({
  confirmarCompraAPI: mocks.confirmarCompraAPI
}));

// Renderiza el formulario dentro del router.
function renderizarCheckout() {
  return render(
    <MemoryRouter>
      <Checkout />
    </MemoryRouter>
  );
}

// Completa los campos obligatorios del formulario.
function completarFormulario() {
  const campos = {
    "Teléfono": "+56912345678",
    "Dirección": "Avenida de Prueba 123",
    "Comuna": "Santiago",
    "Región": "Metropolitana"
  };

  Object.entries(campos).forEach(([etiqueta, valor]) => {
    fireEvent.change(
      screen.getByLabelText(etiqueta),
      {
        target: { value: valor }
      }
    );
  });
}

function confirmarCompra() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Confirmar compra"
    })
  );
}

describe("Integración del componente Checkout", () => {

  beforeEach(() => {
    vi.resetAllMocks();

    mocks.cargarCatalogo.mockResolvedValue(undefined);

    mocks.confirmarCompraAPI.mockResolvedValue({
      id: "ORD-PRUEBA",
      total: 28884,
      estadoPago: "aprobado",
      estadoPedido: "pendiente"
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("debe mostrar el formulario y el resumen del pedido", () => {
    renderizarCheckout();

    expect(
      screen.getByRole("heading", {
        name: "Finalizar compra"
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText("Harry Potter x2")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Total estimado")
    ).toBeInTheDocument();
  });

  it("debe autocompletar los datos del cliente autenticado", () => {
    renderizarCheckout();

    expect(
      screen.getByLabelText("Nombre completo")
    ).toHaveValue("Cliente Demo");

    expect(
      screen.getByLabelText("Correo electrónico")
    ).toHaveValue("cliente@ejemplo.cl");
  });

  it("debe impedir una compra con campos obligatorios vacíos", () => {
    renderizarCheckout();

    confirmarCompra();

    expect(
      screen.getByLabelText("Teléfono")
    ).toHaveAttribute("aria-invalid", "true");

    expect(
      screen.getByLabelText("Dirección")
    ).toHaveAttribute("aria-invalid", "true");

    expect(
      mocks.confirmarCompraAPI
    ).not.toHaveBeenCalled();
  });

  it("debe simular un pago rechazado sin registrar una orden", () => {
    renderizarCheckout();

    completarFormulario();

    fireEvent.change(
      screen.getByRole("combobox"),
      {
        target: { value: "rechazado" }
      }
    );

    confirmarCompra();

    expect(
      mocks.navigate
    ).toHaveBeenCalledWith("/pago-error");

    expect(
      mocks.confirmarCompraAPI
    ).not.toHaveBeenCalled();

    expect(
      mocks.vaciarCarrito
    ).not.toHaveBeenCalled();
  });

  it("debe registrar una compra aprobada y vaciar el carrito", async () => {
    renderizarCheckout();

    completarFormulario();

    confirmarCompra();

    await waitFor(() => {
      expect(
        mocks.navigate
      ).toHaveBeenCalledWith(
        "/pago-exitoso/ORD-PRUEBA",
        { replace: true }
      );
    });

    expect(
      mocks.confirmarCompraAPI
    ).toHaveBeenCalledWith(
      {
        nombre: "Cliente Demo",
        email: "cliente@ejemplo.cl",
        telefono: "+56912345678"
      },
      {
        direccion: "Avenida de Prueba 123",
        comuna: "Santiago",
        region: "Metropolitana"
      },
      CARRITO
    );

    expect(
      mocks.vaciarCarrito
    ).toHaveBeenCalledTimes(1);

    expect(
      mocks.cargarCatalogo
    ).toHaveBeenCalledTimes(1);
  });

  it("debe informar stock insuficiente y actualizar el catálogo", async () => {
    mocks.confirmarCompraAPI.mockRejectedValueOnce(
      Object.assign(
        new Error("Stock insuficiente."),
        { status: 409 }
      )
    );

    renderizarCheckout();

    completarFormulario();

    confirmarCompra();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Stock insuficiente.");

    expect(
      mocks.cargarCatalogo
    ).toHaveBeenCalledTimes(1);

    expect(
      mocks.vaciarCarrito
    ).not.toHaveBeenCalled();

    expect(
      mocks.navigate
    ).not.toHaveBeenCalled();

    expect(
      screen.getByRole("button", {
        name: "Confirmar compra"
      })
    ).toBeEnabled();
  });

  it("debe bloquear nuevos intentos cuando el resultado es incierto", async () => {
    mocks.confirmarCompraAPI.mockRejectedValueOnce(
      new Error("Error de conexión")
    );

    renderizarCheckout();

    completarFormulario();

    confirmarCompra();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "No pudimos confirmar el resultado de la compra."
    );

    expect(
      screen.getByRole("button", {
        name: "Compra pendiente de verificación"
      })
    ).toBeDisabled();

    expect(
      screen.getByRole("link", {
        name: "Revisar mis compras"
      })
    ).toHaveAttribute("href", "/mis-ordenes");

    expect(
      mocks.vaciarCarrito
    ).not.toHaveBeenCalled();
  });

  it("debe impedir solicitudes simultáneas de compra", async () => {
    let resolverCompra;

    mocks.confirmarCompraAPI.mockReturnValueOnce(
      new Promise(resolve => {
        resolverCompra = resolve;
      })
    );

    const { container } = renderizarCheckout();

    completarFormulario();

    const formulario = container.querySelector("form");

    fireEvent.submit(formulario);
    fireEvent.submit(formulario);

    expect(
      mocks.confirmarCompraAPI
    ).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("button", {
        name: "Procesando..."
      })
    ).toBeDisabled();

    await act(async () => {
      resolverCompra({
        id: "ORD-PRUEBA",
        total: 28884
      });
    });

    expect(
      mocks.vaciarCarrito
    ).toHaveBeenCalledTimes(1);
  });
});
