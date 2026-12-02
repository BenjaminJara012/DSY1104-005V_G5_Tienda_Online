
import { useEffect, useState, useRef } from "react";

import {
  obtenerTodosProductosAPI,
  crearProductoAPI,
  actualizarProductoAPI,
  desactivarProductoAPI,
  reactivarProductoAPI
} from "../../services/adminApiService";

import {
  obtenerCategoriasAPI
} from "../../services/catalogoService";

import {
  useCatalogo
} from "../../context/CatalogoContext";

const FORMULARIO_INICIAL = {
  titulo: "",
  precio: "",
  stock: "10",
  categoriaId: "",
  imagen: "",
  descripcion: "",
  oferta: false,
  descuento: "0"
};

const formatoPrecio = (valor) =>
  `$${Number(valor).toLocaleString("es-CL")}`;

export default function AdminProductos() {

  const { cargarCatalogo } = useCatalogo();

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  const [formulario, setFormulario] = useState({
    ...FORMULARIO_INICIAL
  });

  const [editandoId, setEditandoId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [intento, setIntento] = useState(0);

  const operacionEnCurso = useRef(false);

  // Recuperar productos activos, inactivos y categorías.
  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;

    async function cargarDatos() {
      setCargando(true);
      setErrorCarga("");

      try {
        const [datosProductos, datosCategorias] =
          await Promise.all([
            obtenerTodosProductosAPI(signal),
            obtenerCategoriasAPI({ signal })
          ]);

        if (signal.aborted) return;

        setProductos(datosProductos);
        setCategorias(datosCategorias);

      } catch (error) {
        if (signal.aborted) return;

        setErrorCarga(
          error.message ||
          "No se pudieron cargar los productos."
        );

      } finally {
        if (!signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarDatos();

    return () => controlador.abort();
  }, [intento]);

  // Actualizar un campo del formulario.
  const actualizarCampo = (campo, valor) => {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor
    }));
  };

  // Restablecer el formulario de creación.
  const limpiarFormulario = () => {
    setFormulario({ ...FORMULARIO_INICIAL });
    setEditandoId(null);
    setError("");
  };

  // Validar los datos antes de enviarlos al backend.
  const validarFormulario = () => {
    const {
      titulo,
      precio,
      stock,
      categoriaId,
      imagen,
      descripcion,
      oferta,
      descuento
    } = formulario;

    if (!titulo.trim() || !categoriaId) {
      return "El título y la categoría son obligatorios.";
    }

    if (titulo.trim().length > 200) {
      return "El título no puede superar los 200 caracteres.";
    }

    if (!categorias.some(
      (categoria) =>
        String(categoria.id) === categoriaId
    )) {
      return "Selecciona una categoría válida.";
    }

    if (
      precio.trim() === "" ||
      !Number.isInteger(Number(precio)) ||
      Number(precio) <= 0 ||
      Number(precio) > 999999999999
    ) {
      return "El precio debe ser un entero positivo de hasta 12 dígitos.";
    }

    if (
      stock.trim() === "" ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0 ||
      Number(stock) > 2147483647
    ) {
      return "El stock debe ser un entero válido mayor o igual a cero.";
    }

    if (!imagen.trim() || !descripcion.trim()) {
      return "La imagen y la descripción son obligatorias.";
    }

    if (imagen.trim().length > 500) {
      return "La ruta de imagen no puede superar los 500 caracteres.";
    }

    if (descripcion.trim().length > 2000) {
      return "La descripción no puede superar los 2000 caracteres.";
    }

    if (
      oferta &&
      (
        descuento.trim() === "" ||
        !Number.isInteger(Number(descuento)) ||
        Number(descuento) < 0 ||
        Number(descuento) > 100
      )
    ) {
      return "El descuento debe ser un entero entre 0 y 100.";
    }

    return "";
  };

  // Actualizar el listado administrativo y el catálogo público.
  const sincronizarDatos = async () => {
    setIntento((anterior) => anterior + 1);
    await cargarCatalogo();
  };

  // Crear o actualizar un producto mediante la API REST.
  const handleGuardarProducto = async (e) => {
    e.preventDefault();

    if (operacionEnCurso.current) return;

    setError("");
    setMensaje("");

    const errorValidacion = validarFormulario();

    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    const datosProducto = {
      titulo: formulario.titulo.trim(),
      precio: Number(formulario.precio),
      stock: Number(formulario.stock),
      categoriaId: Number(formulario.categoriaId),
      imagen: formulario.imagen.trim(),
      descripcion: formulario.descripcion.trim(),
      oferta: formulario.oferta,
      descuento: formulario.oferta
        ? Number(formulario.descuento)
        : 0
    };

    operacionEnCurso.current = true;
    setGuardando(true);

    try {
      if (editandoId !== null) {
        await actualizarProductoAPI(
          editandoId,
          datosProducto
        );

        setMensaje("Libro actualizado correctamente.");

      } else {
        await crearProductoAPI(datosProducto);

        setMensaje("Libro creado correctamente.");
      }

      limpiarFormulario();
      await sincronizarDatos();

    } catch (error) {
      setError(
        error.message ||
        "No se pudo guardar el producto."
      );

    } finally {
      operacionEnCurso.current = false;
      setGuardando(false);
    }
  };

  // Cargar los datos del libro seleccionado.
  const handleEditar = (producto) => {
    setEditandoId(producto.id);

    setFormulario({
      titulo: producto.titulo ?? "",
      precio: String(producto.precio ?? ""),
      stock: String(producto.stock ?? 0),
      categoriaId: String(producto.categoriaId ?? ""),
      imagen: producto.imagen ?? "",
      descripcion: producto.descripcion ?? "",
      oferta: Boolean(producto.oferta),
      descuento: String(producto.descuento ?? 0)
    });

    setError("");
    setMensaje("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Cambiar el estado sin eliminar el historial del libro.
  const handleCambiarEstado = async (producto) => {
    if (operacionEnCurso.current) return;

    const accion = producto.activo
      ? "desactivar"
      : "reactivar";

    if (!window.confirm(
      `¿Deseas ${accion} este libro?`
    )) {
      return;
    }

    setError("");
    setMensaje("");

    operacionEnCurso.current = true;
    setGuardando(true);

    try {
      if (producto.activo) {
        await desactivarProductoAPI(producto.id);

        setMensaje("Libro desactivado correctamente.");

      } else {
        await reactivarProductoAPI(producto.id);

        setMensaje("Libro reactivado correctamente.");
      }

      if (editandoId === producto.id) {
        limpiarFormulario();
      }

      await sincronizarDatos();

    } catch (error) {
      setError(
        error.message ||
        "No se pudo cambiar el estado del libro."
      );

    } finally {
      operacionEnCurso.current = false;
      setGuardando(false);
    }
  };

  const actualizarListado = () => {
    setError("");
    setMensaje("");
    setIntento((anterior) => anterior + 1);
  };

  return (
    <section>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 className="h4 mb-0">
          Gestión de libros
        </h2>

        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={actualizarListado}
          disabled={cargando || guardando}
        >
          Actualizar listado
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {mensaje && (
        <div className="alert alert-success" role="status">
          {mensaje}
        </div>
      )}

      {cargando ? (
        <div className="text-center py-5" role="status">
          <div
            className="spinner-border text-primary"
            aria-hidden="true"
          />
          <p className="mt-3">
            Cargando productos...
          </p>
        </div>

      ) : errorCarga ? (
        <div className="alert alert-danger" role="alert">
          <p>{errorCarga}</p>

          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={actualizarListado}
          >
            Reintentar
          </button>
        </div>

      ) : (
        <>
          <form
            onSubmit={handleGuardarProducto}
            className="card card-body mb-4"
            noValidate
          >
            <h3 className="h5">
              {editandoId !== null
                ? "Editar libro"
                : "Agregar nuevo libro"}
            </h3>

            <fieldset disabled={guardando}>
              <div className="row g-3">

                <div className="col-md-6">
                  <label
                    className="form-label"
                    htmlFor="admin-titulo"
                  >
                    Título
                  </label>

                  <input
                    id="admin-titulo"
                    className="form-control"
                    placeholder="Título del libro"
                    maxLength={200}
                    value={formulario.titulo}
                    onChange={(e) =>
                      actualizarCampo("titulo", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-3">
                  <label
                    className="form-label"
                    htmlFor="admin-precio"
                  >
                    Precio
                  </label>

                  <input
                    id="admin-precio"
                    type="number"
                    min="1"
                    step="1"
                    className="form-control"
                    placeholder="Precio"
                    value={formulario.precio}
                    onChange={(e) =>
                      actualizarCampo("precio", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-3">
                  <label
                    className="form-label"
                    htmlFor="admin-stock"
                  >
                    Stock
                  </label>

                  <input
                    id="admin-stock"
                    type="number"
                    min="0"
                    step="1"
                    className="form-control"
                    placeholder="Stock"
                    value={formulario.stock}
                    onChange={(e) =>
                      actualizarCampo("stock", e.target.value)
                    }
                  />
                </div>

                <div className="col-md-4">
                  <label
                    className="form-label"
                    htmlFor="admin-categoria"
                  >
                    Categoría
                  </label>

                  <select
                    id="admin-categoria"
                    className="form-select"
                    value={formulario.categoriaId}
                    onChange={(e) =>
                      actualizarCampo(
                        "categoriaId",
                        e.target.value
                      )
                    }
                  >
                    <option value="">
                      Selecciona una categoría
                    </option>

                    {categorias.map((categoria) => (
                      <option
                        key={categoria.id}
                        value={categoria.id}
                      >
                        {categoria.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-8">
                  <label
                    className="form-label"
                    htmlFor="admin-imagen"
                  >
                    Ruta de imagen
                  </label>

                  <input
                    id="admin-imagen"
                    className="form-control"
                    placeholder="/img/libro.jpg"
                    maxLength={500}
                    value={formulario.imagen}
                    onChange={(e) =>
                      actualizarCampo("imagen", e.target.value)
                    }
                  />
                </div>

                <div className="col-12">
                  <label
                    className="form-label"
                    htmlFor="admin-descripcion"
                  >
                    Descripción
                  </label>

                  <textarea
                    id="admin-descripcion"
                    className="form-control"
                    rows="3"
                    maxLength={2000}
                    placeholder="Descripción del libro"
                    value={formulario.descripcion}
                    onChange={(e) =>
                      actualizarCampo(
                        "descripcion",
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="col-md-4">
                  <div className="form-check mt-2">
                    <input
                      id="admin-oferta"
                      type="checkbox"
                      className="form-check-input"
                      checked={formulario.oferta}
                      onChange={(e) =>
                        actualizarCampo(
                          "oferta",
                          e.target.checked
                        )
                      }
                    />

                    <label
                      className="form-check-label"
                      htmlFor="admin-oferta"
                    >
                      Libro en oferta
                    </label>
                  </div>
                </div>

                {formulario.oferta && (
                  <div className="col-md-4">
                    <label
                      className="form-label"
                      htmlFor="admin-descuento"
                    >
                      Descuento (%)
                    </label>

                    <input
                      id="admin-descuento"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      className="form-control"
                      placeholder="Descuento (%)"
                      value={formulario.descuento}
                      onChange={(e) =>
                        actualizarCampo(
                          "descuento",
                          e.target.value
                        )
                      }
                    />
                  </div>
                )}
              </div>

              <div className="d-flex gap-2 mt-3">
                <button
                  type="submit"
                  className="btn btn-success"
                >
                  {guardando
                    ? "Guardando..."
                    : editandoId !== null
                      ? "Guardar Cambios"
                      : "Crear Producto"}
                </button>

                {editandoId !== null && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={limpiarFormulario}
                  >
                    Cancelar edición
                  </button>
                )}
              </div>
            </fieldset>
          </form>

          <h3 className="h5">
            Libros registrados ({productos.length})
          </h3>

          {productos.length === 0 ? (
            <p>No hay libros registrados.</p>

          ) : (
            <div className="table-responsive">
              <table className="table table-striped table-bordered align-middle">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Categoría</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {productos.map((producto) => (
                    <tr
                      key={producto.id}
                      data-testid="fila-producto"
                    >
                      <td>{producto.titulo}</td>

                      <td>
                        {formatoPrecio(producto.precio)}
                      </td>

                      <td>{producto.stock}</td>

                      <td>{producto.categoria}</td>

                      <td>
                        <span
                          className={`badge ${
                            producto.activo
                              ? "bg-success"
                              : "bg-secondary"
                          }`}
                        >
                          {producto.activo
                            ? "Activo"
                            : "Inactivo"}
                        </span>
                      </td>

                      <td>
                        <div className="d-flex flex-wrap gap-2">

                          <button
                            type="button"
                            className="btn btn-sm btn-warning"
                            disabled={guardando}
                            onClick={() =>
                              handleEditar(producto)
                            }
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className={`btn btn-sm ${
                              producto.activo
                                ? "btn-danger"
                                : "btn-success"
                            }`}
                            disabled={guardando}
                            onClick={() =>
                              handleCambiarEstado(producto)
                            }
                          >
                            {producto.activo
                              ? "Desactivar"
                              : "Reactivar"}
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
