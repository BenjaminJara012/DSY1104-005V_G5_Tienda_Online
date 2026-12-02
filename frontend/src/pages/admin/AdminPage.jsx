import { useState, lazy, Suspense } from "react";

import AdminDashboard from "../../components/admin/AdminDashboard";
import AdminProductos from "../../components/admin/AdminProductos";
import AdminCategorias from "../../components/admin/AdminCategorias";
import AdminOrdenes from "../../components/admin/AdminOrdenes";

// Cargar los gráficos solamente cuando se necesiten.
const AdminReportes = lazy(
  () => import("../../components/admin/AdminReportes")
);

const USUARIOS_DEMO = [
  {
    id: 1,
    nombre: "Administrador",
    email: "admin@ejemplo.cl",
    rol: "ADMIN"
  },
  {
    id: 2,
    nombre: "Vendedor",
    email: "vendedor@ejemplo.cl",
    rol: "VENDEDOR"
  },
  {
    id: 3,
    nombre: "Cliente",
    email: "cliente@ejemplo.cl",
    rol: "CLIENTE"
  }
];

export const AdminPage = () => {

  const [tabActiva, setTabActiva] =
    useState("dashboard");

  const pestañas = [
    ["dashboard", "Dashboard"],
    ["productos", "Productos"],
    ["categorias", "Categorías"],
    ["usuarios", "Usuarios"],
    ["ordenes", "Órdenes y Boletas"],
    ["reportes", "Reportes"]
  ];

  return (
    <main className="container py-4">

      <header className="mb-4">
        <h1>Panel de Administración</h1>

        <p className="text-muted">
          Gestión de la librería Relatos &amp; Páginas
        </p>
      </header>

      <nav
        className="d-flex flex-wrap gap-2 mb-4"
        aria-label="Secciones de administración"
      >

        {pestañas.map(([clave, etiqueta]) => (
          <button
            key={clave}
            type="button"
            className={
              tabActiva === clave
                ? "btn btn-primary"
                : "btn btn-outline-primary"
            }
            onClick={() => setTabActiva(clave)}
          >
            {etiqueta}
          </button>
        ))}

      </nav>

      {tabActiva === "dashboard" && (
        <AdminDashboard />
      )}

      {tabActiva === "productos" && (
        <AdminProductos />
      )}

      {tabActiva === "categorias" && (
        <AdminCategorias />
      )}

      {tabActiva === "usuarios" && (
        <section>

          <h2 className="h4 mb-3">
            Usuarios y perfiles de demostración
          </h2>

          <div className="table-responsive">

            <table className="table table-bordered">

              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Rol</th>
                </tr>
              </thead>

              <tbody>
                {USUARIOS_DEMO.map((usuario) => (
                  <tr key={usuario.id}>
                    <td>{usuario.id}</td>
                    <td>{usuario.nombre}</td>
                    <td>{usuario.email}</td>
                    <td>
                      <span
                        className={`badge ${
                          usuario.rol === "ADMIN"
                            ? "bg-danger"
                            : usuario.rol === "VENDEDOR"
                              ? "bg-primary"
                              : "bg-success"
                        }`}
                      >
                        {usuario.rol}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>

          </div>

        </section>
      )}

      {tabActiva === "ordenes" && (
        <AdminOrdenes />
      )}

      {tabActiva === "reportes" && (
        <Suspense
          fallback={
            <div className="text-center py-5" role="status">
              <div
                className="spinner-border text-primary"
                aria-hidden="true"
              />

              <p className="mt-3">
                Cargando módulo de reportes...
              </p>
            </div>
          }
        >
          <AdminReportes />
        </Suspense>
      )}

    </main>
  );
};
