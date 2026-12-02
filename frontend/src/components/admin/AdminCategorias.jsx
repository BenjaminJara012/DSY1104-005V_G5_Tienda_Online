import { useEffect, useState, useRef } from "react";

import {
  crearCategoriaAPI,
  actualizarCategoriaAPI,
  eliminarCategoriaAPI
} from "../../services/adminApiService";

import {
  obtenerCategoriasAPI
} from "../../services/catalogoService";

import {
  useCatalogo
} from "../../context/CatalogoContext";

const FORMULARIO_INICIAL = {
  nombre: "",
  descripcion: ""
};

export default function AdminCategorias() {

  const { cargarCatalogo } = useCatalogo();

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

  // Recuperar las categorías registradas en MySQL.
  useEffect(() => {
    const controlador = new AbortController();
    const { signal } = controlador;

    async function cargarCategorias() {
      setCargando(true);
      setErrorCarga("");

      try {
        const datos = await obtenerCategoriasAPI({
          signal
        });

        if (signal.aborted) return;

        setCategorias(datos);

      } catch (error) {
        if (signal.aborted) return;

        setErrorCarga(
          error.message ||
          "No se pudieron cargar las categorías."
        );

      } finally {
        if (!signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarCategorias();

    return () => controlador.abort();
  }, [intento]);

  // Actualizar un campo del formulario.
  const actualizarCampo = (campo, valor) => {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor
    }));
  };

  // Restablecer el formulario.
  const limpiarFormulario = () => {
    setFormulario({ ...FORMULARIO_INICIAL });
    setEditandoId(null);
    setError("");
  };

  // Validar los datos de la categoría.
  const validarFormulario = () => {
    const nombre = formulario.nombre.trim();
    const descripcion = formulario.descripcion.trim();

    if (!nombre) {
      return "Ingresa un nombre de categoría.";
    }

    if (nombre.length > 100) {
      return "El nombre no puede superar los 100 caracteres.";
    }

    if (descripcion.length > 500) {
      return "La descripción no puede superar los 500 caracteres.";
    }

    const existe = categorias.some(
      (categoria) =>
        categoria.id !== editandoId &&
        categoria.nombre.toLowerCase() ===
          nombre.toLowerCase()
    );

    if (existe) {
      return "Esta categoría ya existe.";
    }

    return "";
  };

  // Actualizar el listado y el catálogo público.
  const sincronizarDatos = async () => {
    setIntento((anterior) => anterior + 1);

    try {
      await cargarCatalogo();
    } catch {
      setError(
        "La operación fue exitosa, pero no se pudo actualizar el catálogo público."
      );
    }
  };

  // Crear o actualizar una categoría.
  const handleGuardarCategoria = async (e) => {
    e.preventDefault();

    if (operacionEnCurso.current) return;

    setError("");
    setMensaje("");

    const errorValidacion = validarFormulario();

    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    const datosCategoria = {
      nombre: formulario.nombre.trim(),
      descripcion: formulario.descripcion.trim()
    };

    operacionEnCurso.current = true;
    setGuardando(true);

    try {
      if (editandoId !== null) {
        await actualizarCategoriaAPI(
          editandoId,
          datosCategoria
        );

        setMensaje(
          "Categoría actualizada correctamente."
        );

      } else {
        await crearCategoriaAPI(datosCategoria);

        setMensaje(
          "Categoría creada correctamente."
        );
      }

      limpiarFormulario();
      await sincronizarDatos();

    } catch (error) {
      setError(
        error.message ||
        "No se pudo guardar la categoría."
      );

    } finally {
      operacionEnCurso.current = false;
      setGuardando(false);
    }
  };

  // Cargar una categoría para su edición.
  const handleEditar = (categoria) => {
    setEditandoId(categoria.id);

    setFormulario({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion ?? ""
    });

    setError("");
    setMensaje("");
  };

  // Eliminar una categoría sin productos asociados.
  const handleEliminar = async (categoria) => {
    if (operacionEnCurso.current) return;

    if (!window.confirm(
      `¿Deseas eliminar la categoría "${categoria.nombre}"?`
    )) {
      return;
    }

    setError("");
    setMensaje("");

    operacionEnCurso.current = true;
    setGuardando(true);

    try {
      await eliminarCategoriaAPI(categoria.id);

      setMensaje(
        "Categoría eliminada correctamente."
      );

      if (editandoId === categoria.id) {
        limpiarFormulario();
      }

      await sincronizarDatos();

    } catch (error) {
      setError(
        error.message ||
        "No se pudo eliminar la categoría."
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
          Gestión de categorías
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
            Cargando categorías...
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
            className="card card-body mb-4"
            onSubmit={handleGuardarCategoria}
            noValidate
          >
            <h3 className="h5">
              {editandoId !== null
                ? "Editar categoría"
                : "Agregar nueva categoría"}
            </h3>

            <fieldset disabled={guardando}>
              <div className="mb-3">
                <label
                  htmlFor="categoria-nombre"
                  className="form-label"
                >
                  Nombre
                </label>

                <input
                  id="categoria-nombre"
                  className="form-control"
                  placeholder="Nueva categoría"
                  maxLength={100}
                  value={formulario.nombre}
                  onChange={(e) =>
                    actualizarCampo(
                      "nombre",
                      e.target.value
                    )
                  }
                />
              </div>

              <div className="mb-3">
                <label
                  htmlFor="categoria-descripcion"
                  className="form-label"
                >
                  Descripción
                </label>

                <textarea
                  id="categoria-descripcion"
                  className="form-control"
                  placeholder="Descripción de la categoría"
                  maxLength={500}
                  rows="3"
                  value={formulario.descripcion}
                  onChange={(e) =>
                    actualizarCampo(
                      "descripcion",
                      e.target.value
                    )
                  }
                />
              </div>

              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-success"
                >
                  {guardando
                    ? "Guardando..."
                    : editandoId !== null
                      ? "Guardar Cambios"
                      : "Agregar Categoría"}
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
            Categorías registradas ({categorias.length})
          </h3>

          {categorias.length === 0 ? (
            <p>No hay categorías registradas.</p>

          ) : (
            <div className="table-responsive">
              <table className="table table-striped table-bordered align-middle">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {categorias.map((categoria) => (
                    <tr
                      key={categoria.id}
                      data-testid="fila-categoria"
                    >
                      <td>{categoria.id}</td>
                      <td>{categoria.nombre}</td>

                      <td>
                        {categoria.descripcion ||
                          "Sin descripción"}
                      </td>

                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-warning"
                            disabled={guardando}
                            onClick={() =>
                              handleEditar(categoria)
                            }
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={guardando}
                            onClick={() =>
                              handleEliminar(categoria)
                            }
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-muted mt-3">
            Solo se pueden eliminar categorías que no
            tengan productos asociados.
          </p>
        </>
      )}
    </section>
  );
}
