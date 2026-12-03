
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

import AdminReportes from "../components/admin/AdminReportes";

import {
  obtenerProductosMasVendidosAPI,
  obtenerVentasPorCategoriaAPI,
  obtenerVentasMensualesAPI,
  obtenerVentasPorTemporadaAPI,
  obtenerStockBajoAPI
} from "../services/reportesApiService";

// Simular las consultas al backend.
vi.mock("../services/reportesApiService", () => ({
  obtenerProductosMasVendidosAPI: vi.fn(),
  obtenerVentasPorCategoriaAPI: vi.fn(),
  obtenerVentasMensualesAPI: vi.fn(),
  obtenerVentasPorTemporadaAPI: vi.fn(),
  obtenerStockBajoAPI: vi.fn()
}));

// Simular Recharts para comprobar los datos de los gráficos.
vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }) => (
    <div>{children}</div>
  ),

  BarChart: ({ data, layout, children }) => (
    <div
      data-testid={
        layout === "vertical"
          ? "grafico-productos"
          : "grafico-temporadas"
      }
      data-datos={JSON.stringify(data)}
    >
      {children}
    </div>
  ),

  LineChart: ({ data, children }) => (
    <div
      data-testid="grafico-mensual"
      data-datos={JSON.stringify(data)}
    >
      {children}
    </div>
  ),

  PieChart: ({ children }) => (
    <div>{children}</div>
  ),

  Pie: ({ data }) => (
    <div
      data-testid="grafico-categorias"
      data-datos={JSON.stringify(data)}
    />
  ),

  Bar: () => null,
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  Legend: () => null,
  Cell: () => null
}));

const ANIO_ACTUAL = Number(
  new Intl.DateTimeFormat("es-CL", {
    year: "numeric",
    timeZone: "America/Santiago"
  }).format(new Date())
);

const PRODUCTOS = [
  {
    productoId: 2,
    titulo: "Harry Potter y la Cámara Secreta",
    unidadesVendidas: 4,
    ingresos: 70000
  },
  {
    productoId: 1,
    titulo: "Harry Potter y la Piedra Filosofal",
    unidadesVendidas: 8,
    ingresos: 115536
  },
  {
    productoId: 8,
    titulo: "El Resplandor",
    unidadesVendidas: 1,
    ingresos: 11297
  }
];

const CATEGORIAS = [
  {
    categoria: "Fantasía",
    unidadesVendidas: 12,
    ingresos: 185536
  },
  {
    categoria: "Terror",
    unidadesVendidas: 1,
    ingresos: 11297
  }
];

const STOCK_BAJO = [
  {
    productoId: 1,
    titulo: "Harry Potter y la Piedra Filosofal",
    categoria: "Fantasía",
    stock: 2
  }
];

function crearVentasMensuales(anio) {
  return Array.from({ length: 12 }, (_, indice) => ({
    anio,
    mes: indice + 1,
    totalOrdenes:
      anio === ANIO_ACTUAL && indice === 11 ? 4 : 0,
    ingresos:
      anio === ANIO_ACTUAL && indice === 11 ? 196833 : 0
  }));
}

function crearVentasTemporada(anio) {
  return [
    {
      temporada: "Verano",
      totalOrdenes: anio === ANIO_ACTUAL ? 4 : 0,
      ingresos: anio === ANIO_ACTUAL ? 196833 : 0
    },
    {
      temporada: "Otoño",
      totalOrdenes: 0,
      ingresos: 0
    },
    {
      temporada: "Invierno",
      totalOrdenes: 0,
      ingresos: 0
    },
    {
      temporada: "Primavera",
      totalOrdenes: 0,
      ingresos: 0
    }
  ];
}

function obtenerDatosGrafico(testId) {
  return JSON.parse(
    screen.getByTestId(testId).getAttribute("data-datos")
  );
}

async function abrirReportes() {
  render(<AdminReportes />);

  await screen.findByTestId("grafico-productos");
}

describe("Reportes estadísticos administrativos", () => {

  beforeEach(() => {
    vi.resetAllMocks();

    obtenerProductosMasVendidosAPI.mockResolvedValue(
      structuredClone(PRODUCTOS)
    );

    obtenerVentasPorCategoriaAPI.mockResolvedValue(
      structuredClone(CATEGORIAS)
    );

    obtenerVentasMensualesAPI.mockImplementation(
      async (anio) => crearVentasMensuales(anio)
    );

    obtenerVentasPorTemporadaAPI.mockImplementation(
      async (anio) => crearVentasTemporada(anio)
    );

    obtenerStockBajoAPI.mockResolvedValue(
      structuredClone(STOCK_BAJO)
    );
  });

  afterEach(() => {
    cleanup();
  });

  // 1. Indicador de carga.
  it("debe mostrar un indicador mientras carga los reportes", () => {
    obtenerProductosMasVendidosAPI.mockImplementation(
      () => new Promise(() => {})
    );

    render(<AdminReportes />);

    expect(screen.getByRole("status"))
      .toHaveTextContent("Cargando reportes");

    expect(
      screen.getByRole("button", {
        name: "Actualizar reportes"
      })
    ).toBeDisabled();
  });

  // 2. Consultas al backend.
  it("debe consultar los cinco reportes del backend", async () => {
    await abrirReportes();

    expect(obtenerProductosMasVendidosAPI)
      .toHaveBeenCalledTimes(1);

    expect(obtenerVentasPorCategoriaAPI)
      .toHaveBeenCalledTimes(1);

    expect(obtenerVentasMensualesAPI)
      .toHaveBeenCalledWith(
        ANIO_ACTUAL,
        expect.any(AbortSignal)
      );

    expect(obtenerVentasPorTemporadaAPI)
      .toHaveBeenCalledWith(
        ANIO_ACTUAL,
        expect.any(AbortSignal)
      );

    expect(obtenerStockBajoAPI)
      .toHaveBeenCalledTimes(1);
  });

  // 3. Visualización de los gráficos.
  it("debe mostrar los cuatro gráficos estadísticos", async () => {
    await abrirReportes();

    expect(screen.getByTestId("grafico-productos"))
      .toBeInTheDocument();

    expect(screen.getByTestId("grafico-temporadas"))
      .toBeInTheDocument();

    expect(screen.getByTestId("grafico-mensual"))
      .toBeInTheDocument();

    expect(screen.getByTestId("grafico-categorias"))
      .toBeInTheDocument();
  });

  // 4. Ordenamiento del ranking.
  it("debe ordenar los productos por unidades vendidas", async () => {
    await abrirReportes();

    const datos = obtenerDatosGrafico(
      "grafico-productos"
    );

    expect(
      datos.map((producto) => producto.unidadesVendidas)
    ).toEqual([8, 4, 1]);
  });

  // 5. Límite del ranking.
  it("debe mostrar como máximo diez productos", async () => {
    obtenerProductosMasVendidosAPI.mockResolvedValue(
      Array.from({ length: 15 }, (_, indice) => ({
        productoId: indice + 1,
        titulo: `Libro ${indice + 1}`,
        unidadesVendidas: indice + 1,
        ingresos: (indice + 1) * 1000
      }))
    );

    await abrirReportes();

    const datos = obtenerDatosGrafico(
      "grafico-productos"
    );

    expect(datos).toHaveLength(10);

    expect(datos[0].unidadesVendidas).toBe(15);

    expect(datos[9].unidadesVendidas).toBe(6);
  });

  // 6. Indicadores anuales.
  it("debe calcular los ingresos y órdenes del año", async () => {
    await abrirReportes();

    const tarjetaIngresos = screen.getByText(
      `Ingresos del año ${ANIO_ACTUAL}`
    ).closest(".card");

    const tarjetaOrdenes = screen.getByText(
      `Órdenes aprobadas del año ${ANIO_ACTUAL}`
    ).closest(".card");

    expect(tarjetaIngresos)
      .toHaveTextContent("$196.833");

    expect(
      within(tarjetaOrdenes).getByRole("heading")
    ).toHaveTextContent("4");
  });

  // 7. Ventas mensuales.
  it("debe representar los doce meses del año", async () => {
    await abrirReportes();

    const datos = obtenerDatosGrafico(
      "grafico-mensual"
    );

    expect(datos).toHaveLength(12);

    expect(
      datos.map((venta) => venta.nombreMes)
    ).toEqual([
      "Ene", "Feb", "Mar", "Abr",
      "May", "Jun", "Jul", "Ago",
      "Sep", "Oct", "Nov", "Dic"
    ]);

    expect(datos[11].ingresos).toBe(196833);

    expect(datos[0].ingresos).toBe(0);
  });

  // 8. Ventas por temporada.
  it("debe representar las cuatro temporadas", async () => {
    await abrirReportes();

    const datos = obtenerDatosGrafico(
      "grafico-temporadas"
    );

    expect(datos).toHaveLength(4);

    expect(
      datos.map((venta) => venta.temporada)
    ).toEqual([
      "Verano",
      "Otoño",
      "Invierno",
      "Primavera"
    ]);

    expect(datos[0].ingresos).toBe(196833);
  });

  // 9. Participación por categoría.
  it("debe calcular los porcentajes de ingresos por categoría", async () => {
    await abrirReportes();

    // La tabla de categorías se identifica por su encabezado.
    const tablaCategorias = screen.getByText(
      "Participación"
    ).closest("table");

    expect(tablaCategorias)
      .toHaveTextContent("$185.536");

    expect(tablaCategorias)
      .toHaveTextContent("94,3%");

    expect(tablaCategorias)
      .toHaveTextContent("$11.297");

    expect(tablaCategorias)
      .toHaveTextContent("5,7%");
  });

  // 10. Cambio de año.
  it("debe consultar los reportes del año seleccionado", async () => {
    await abrirReportes();

    const anioAnterior = ANIO_ACTUAL - 1;

    fireEvent.change(
      screen.getByLabelText("Año:"),
      {
        target: {
          value: String(anioAnterior)
        }
      }
    );

    await waitFor(() => {
      expect(obtenerVentasMensualesAPI)
        .toHaveBeenLastCalledWith(
          anioAnterior,
          expect.any(AbortSignal)
        );

      expect(obtenerVentasPorTemporadaAPI)
        .toHaveBeenLastCalledWith(
          anioAnterior,
          expect.any(AbortSignal)
        );

      expect(
        screen.getByText(
          `Ingresos del año ${anioAnterior}`
        ).closest(".card")
      ).toHaveTextContent("$0");
    });

    expect(
      obtenerDatosGrafico("grafico-productos")
        .map((producto) => producto.unidadesVendidas)
    ).toEqual([8, 4, 1]);
  });

  // 11. Reportes sin ventas.
  it("debe informar cuando no existen productos vendidos ni ingresos por categoría", async () => {
    obtenerProductosMasVendidosAPI.mockResolvedValue([]);
    obtenerVentasPorCategoriaAPI.mockResolvedValue([]);

    render(<AdminReportes />);

    await screen.findByTestId("grafico-mensual");

    expect(
      screen.getAllByText(
        "No hay ventas registradas para este reporte."
      )
    ).toHaveLength(2);

    expect(
      screen.queryByTestId("grafico-productos")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByTestId("grafico-categorias")
    ).not.toBeInTheDocument();
  });

  // 12. Inventario crítico.
  it("debe identificar productos con stock bajo y agotados", async () => {
    obtenerStockBajoAPI.mockResolvedValue([
      ...STOCK_BAJO,
      {
        productoId: 8,
        titulo: "El Resplandor",
        categoria: "Terror",
        stock: 0
      }
    ]);

    await abrirReportes();

    const filas = screen.getAllByTestId(
      "fila-stock-bajo"
    );

    expect(filas).toHaveLength(2);

    expect(filas[0]).toHaveTextContent("Stock bajo");

    expect(filas[1]).toHaveTextContent("Agotado");
  });

  // 13. Inventario sin alertas.
  it("debe informar cuando no hay productos con stock crítico", async () => {
    obtenerStockBajoAPI.mockResolvedValue([]);

    await abrirReportes();

    expect(
      screen.getByText(
        "No hay productos con stock crítico."
      )
    ).toBeInTheDocument();
  });

  // 14. Error y recuperación.
  it("debe permitir reintentar ante un error de conexión", async () => {
    obtenerProductosMasVendidosAPI.mockRejectedValueOnce(
      new Error("Error de conexión")
    );

    render(<AdminReportes />);

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Error de conexión");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reintentar"
      })
    );

    expect(
      await screen.findByTestId("grafico-productos")
    ).toBeInTheDocument();

    expect(obtenerProductosMasVendidosAPI)
      .toHaveBeenCalledTimes(2);
  });

  // 15. Actualización manual.
  it("debe consultar nuevamente los reportes al actualizar", async () => {
    await abrirReportes();

    obtenerProductosMasVendidosAPI.mockResolvedValue([
      {
        productoId: 1,
        titulo: "Harry Potter y la Piedra Filosofal",
        unidadesVendidas: 10,
        ingresos: 144420
      }
    ]);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Actualizar reportes"
      })
    );

    await waitFor(() => {
      expect(
        obtenerDatosGrafico("grafico-productos")[0]
          .unidadesVendidas
      ).toBe(10);
    });

    expect(obtenerProductosMasVendidosAPI)
      .toHaveBeenCalledTimes(2);

    expect(obtenerStockBajoAPI)
      .toHaveBeenCalledTimes(2);
  });
});
