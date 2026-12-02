// @vitest-environment jsdom

import React from "react";

import {
  render,
  screen,
  fireEvent,
  waitFor,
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

import {
  CatalogoProvider
} from "../context/CatalogoContext";

import {
  CarritoProvider,
  useCarrito
} from "../context/CarritoContext";

import Home from "../pages/tienda/Home";

// Datos simulados del backend.
const PRODUCTOS = [
  {
    id: 1,
    titulo: "Harry Potter",
    precio: 16990,
    precioFinal: 14442,
    imagen: "/img/hp1.jpg",
    descripcion: "Libro de prueba",
    categoriaId: 2,
    categoria: "Fantasía",
    oferta: true,
    descuento: 15,
    stock: 3,
    activo: true
  },
  {
    id: 8,
    titulo: "El Resplandor",
    precio: 13290,
    precioFinal: 13290,
    imagen: "/img/king1.jpg",
    descripcion: "Libro de prueba",
    categoriaId: 4,
    categoria: "Terror",
    oferta: false,
    descuento: 0,
    stock: 0,
    activo: true
  }
];

const CATEGORIAS = [
  { id: 2, nombre: "Fantasía" },
  { id: 4, nombre: "Terror" }
];

// Simula las respuestas HTTP del backend.
function simularBackend() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => {
      const datos = url.endsWith("/categorias")
        ? CATEGORIAS
        : PRODUCTOS;

      return new Response(JSON.stringify(datos), {
        status: 200,
        headers: {
          "Content-Type": "application/json"
        }
      });
    })
  );
}

// Permite comprobar el estado real del carrito.
function ContadorPrueba() {
  const { cantidadTotal, totalCarrito } = useCarrito();

  return (
    <>
      <span data-testid="cantidad-carrito">
        {cantidadTotal}
      </span>

      <span data-testid="total-carrito">
        {totalCarrito}
      </span>
    </>
  );
}

// Renderiza los componentes con sus Providers reales.
function renderizarCatalogo() {
  return render(
    <MemoryRouter>
      <CatalogoProvider>
        <CarritoProvider>
          <Home />
          <ContadorPrueba />
        </CarritoProvider>
      </CatalogoProvider>
    </MemoryRouter>
  );
}

describe("Integración del catálogo y carrito", () => {

  beforeEach(() => {
    localStorage.clear();
    simularBackend();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("debe mostrar los productos recibidos del backend", async () => {
    renderizarCatalogo();

    expect(
      await screen.findByText("Harry Potter")
    ).toBeInTheDocument();

    expect(
      screen.getByText("El Resplandor")
    ).toBeInTheDocument();
  });

  it("debe mostrar un estado de carga inicial", async () => {
    renderizarCatalogo();

    expect(
      screen.getByRole("status")
    ).toBeInTheDocument();

    await screen.findByText("Harry Potter");

    expect(
      screen.queryByRole("status")
    ).not.toBeInTheDocument();
  });

  it("debe mostrar un error si falla la conexión", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new TypeError("Failed to fetch")
      )
    );

    renderizarCatalogo();

    expect(
      await screen.findByText(
        "No se pudo establecer conexión con el servidor."
      )
    ).toBeInTheDocument();
  });

  it("debe recuperar el catálogo al reintentar", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new TypeError("Failed to fetch")
      )
    );

    renderizarCatalogo();

    const boton = await screen.findByRole("button", {
      name: "Reintentar"
    });

    simularBackend();

    fireEvent.click(boton);

    expect(
      await screen.findByText("Harry Potter")
    ).toBeInTheDocument();
  });

  it("debe agregar un producto con su precio final", async () => {
    renderizarCatalogo();

    await screen.findByText("Harry Potter");

    const boton = screen.getByRole("button", {
      name: /^agregar$/i
    });

    fireEvent.click(boton);

    expect(
      screen.getByTestId("cantidad-carrito")
    ).toHaveTextContent(/^1$/);

    expect(
      screen.getByTestId("total-carrito")
    ).toHaveTextContent(/^14442$/);
  });

  it("debe impedir superar el stock disponible", async () => {
    renderizarCatalogo();

    await screen.findByText("Harry Potter");

    const boton = screen.getByRole("button", {
      name: /^agregar$/i
    });

    fireEvent.click(boton);
    fireEvent.click(boton);
    fireEvent.click(boton);

    expect(
      screen.getByTestId("cantidad-carrito")
    ).toHaveTextContent(/^3$/);

    expect(boton).toBeDisabled();
  });

  it("debe deshabilitar la compra de productos agotados", async () => {
    renderizarCatalogo();

    await screen.findByText("El Resplandor");

    expect(
      screen.getByRole("button", {
        name: /agotado/i
      })
    ).toBeDisabled();
  });

  it("debe persistir los productos agregados al carrito", async () => {
    renderizarCatalogo();

    await screen.findByText("Harry Potter");

    fireEvent.click(
      screen.getByRole("button", {
        name: /^agregar$/i
      })
    );

    await waitFor(() => {
      const carrito = JSON.parse(
        localStorage.getItem("carritoLibreriaV2")
      );

      expect(carrito).toHaveLength(1);
      expect(carrito[0].id).toBe(1);
      expect(carrito[0].cantidad).toBe(1);
      expect(carrito[0].precio).toBe(14442);
    });
  });

});