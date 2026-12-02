
import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";

import { useCarrito } from "../../context/CarritoContext";
import { useCatalogo } from "../../context/CatalogoContext";
import { useAuth } from "../../context/AuthContext";

import { confirmarCompraAPI } from "../../services/ordenesApiService";
import { validarCheckout } from "../../services/checkoutService";

function Checkout() {
  const navigate = useNavigate();

  const { usuario, logout } = useAuth();

  const {
    cargarCatalogo,
    cargando: cargandoCatalogo,
    error: errorCatalogo
  } = useCatalogo();

  const {
    carrito,
    totalCarrito,
    vaciarCarrito
  } = useCarrito();

  // Evita solicitudes simultáneas de compra.
  const compraEnCurso = useRef(false);

  // Autocompleta los datos del usuario autenticado.
  const [formulario, setFormulario] = useState({
    nombre: usuario?.nombre || "",
    email: usuario?.email || "",
    telefono: "",
    direccion: "",
    comuna: "",
    region: ""
  });

  const [errores, setErrores] = useState({});
  const [resultadoPago, setResultadoPago] = useState("aprobado");
  const [procesando, setProcesando] = useState(false);
  const [compraIncierta, setCompraIncierta] = useState(false);

  const formatearPrecio = (valor) =>
    Number(valor).toLocaleString("es-CL");

  // Actualiza los campos del formulario.
  const manejarCambio = (e) => {
    const { name, value } = e.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));

    setErrores((anterior) => ({
      ...anterior,
      [name]: ""
    }));
  };

  // Valida los datos antes de enviar la compra.
  const validarFormulario = () => {
    const nuevosErrores = validarCheckout(formulario);

    setErrores(nuevosErrores);

    return Object.keys(nuevosErrores).length === 0;
  };

  // Registra la compra mediante el microservicio de tienda.
  const finalizarCompra = async (e) => {
    e.preventDefault();

    if (
      compraEnCurso.current ||
      procesando ||
      compraIncierta ||
      cargandoCatalogo ||
      errorCatalogo ||
      carrito.length === 0
    ) {
      return;
    }

    if (!validarFormulario()) return;

    compraEnCurso.current = true;
    setProcesando(true);

    // Un pago rechazado no genera una orden.
    if (resultadoPago === "rechazado") {
      compraEnCurso.current = false;
      setProcesando(false);

      navigate("/pago-error");
      return;
    }

    // Datos de contacto del cliente.
    const cliente = {
      nombre: formulario.nombre.trim(),
      email: formulario.email.trim(),
      telefono: formulario.telefono.trim()
    };

    // Datos de entrega de la compra.
    const envio = {
      direccion: formulario.direccion.trim(),
      comuna: formulario.comuna.trim(),
      region: formulario.region.trim()
    };

    let ordenGuardada;

    try {
      // El backend valida el stock y calcula los precios.
      ordenGuardada = await confirmarCompraAPI(
        cliente,
        envio,
        carrito
      );

      if (!ordenGuardada?.id) {
        throw new Error("Respuesta de compra incompleta.");
      }

    } catch (error) {
      let mensaje;

      switch (error.status) {
        case 400:
          mensaje = error.message;
          break;

        case 401:
          // Solicita nuevamente la autenticación.
          void logout();

          navigate("/login", {
            replace: true,
            state: { desde: "/checkout" }
          });

          return;

        case 403:
          mensaje =
            "No tienes permisos para realizar compras.";
          break;

        case 404:
        case 409:
          // Actualiza el catálogo ante cambios de inventario.
          mensaje = error.message;

          await cargarCatalogo();
          break;

        default:
          // La compra podría haberse registrado aunque
          // no se haya recibido la respuesta del servidor.
          setCompraIncierta(true);

          mensaje =
            "No pudimos confirmar el resultado de la compra. " +
            "Revisa tu historial antes de volver a intentarlo.";
      }

      setErrores({ general: mensaje });
      setProcesando(false);
      compraEnCurso.current = false;

      return;
    }

    // La compra fue registrada correctamente en MySQL.
    vaciarCarrito();

    navigate(
      `/pago-exitoso/${encodeURIComponent(ordenGuardada.id)}`,
      { replace: true }
    );

    // Actualiza el inventario mostrado en el frontend.
    void cargarCatalogo();
  };

  // Informa cuando no existen productos en el carrito.
  if (carrito.length === 0 && !procesando && !compraIncierta) {
    return (
      <main className="container py-5 text-center">
        <h2>Tu carrito está vacío</h2>

        <p>
          {errores.general ||
            "Agrega productos antes de finalizar una compra."}
        </p>

        <Link to="/productos" className="btn btn-success">
          Ver catálogo
        </Link>
      </main>
    );
  }

  return (
    <main className="container py-5">
      <h1 className="mb-4">Finalizar compra</h1>

      <div className="row g-4">
        <div className="col-lg-7">
          <form onSubmit={finalizarCompra} noValidate>
            <div className="card p-4 shadow-sm">

              {/* Datos personales del cliente */}
              <h4 className="mb-3">
                Datos del cliente
              </h4>

              {[
                ["nombre", "Nombre completo"],
                ["email", "Correo electrónico"],
                ["telefono", "Teléfono"]
              ].map(([campo, etiqueta]) => (
                <div className="mb-3" key={campo}>
                  <label
                    htmlFor={campo}
                    className="form-label"
                  >
                    {etiqueta}
                  </label>

                  <input
                    id={campo}
                    name={campo}
                    type={
                      campo === "email"
                        ? "email"
                        : campo === "telefono"
                          ? "tel"
                          : "text"
                    }
                    className={`form-control ${
                      errores[campo] ? "is-invalid" : ""
                    }`}
                    value={formulario[campo]}
                    onChange={manejarCambio}
                    aria-invalid={Boolean(errores[campo])}
                    disabled={procesando || compraIncierta}
                    required
                  />

                  {errores[campo] && (
                    <div className="invalid-feedback">
                      {errores[campo]}
                    </div>
                  )}
                </div>
              ))}

              {/* Dirección de entrega */}
              <h4 className="mt-3 mb-3">
                Dirección de entrega
              </h4>

              {[
                ["direccion", "Dirección"],
                ["comuna", "Comuna"],
                ["region", "Región"]
              ].map(([campo, etiqueta]) => (
                <div className="mb-3" key={campo}>
                  <label
                    htmlFor={campo}
                    className="form-label"
                  >
                    {etiqueta}
                  </label>

                  <input
                    id={campo}
                    name={campo}
                    type="text"
                    className={`form-control ${
                      errores[campo] ? "is-invalid" : ""
                    }`}
                    value={formulario[campo]}
                    onChange={manejarCambio}
                    aria-invalid={Boolean(errores[campo])}
                    disabled={procesando || compraIncierta}
                    required
                  />

                  {errores[campo] && (
                    <div className="invalid-feedback">
                      {errores[campo]}
                    </div>
                  )}
                </div>
              ))}

              {/* Simulación del resultado del pago */}
              <h4 className="mt-3 mb-3">
                Simulación de pago
              </h4>

              <p className="text-muted">
                Selecciona el resultado para probar
                ambos escenarios de la evaluación.
              </p>

              <select
                className="form-select mb-4"
                value={resultadoPago}
                disabled={procesando || compraIncierta}
                onChange={(e) =>
                  setResultadoPago(e.target.value)
                }
              >
                <option value="aprobado">
                  Simular pago aprobado
                </option>

                <option value="rechazado">
                  Simular pago rechazado
                </option>
              </select>

              {/* Errores durante el registro de la compra */}
              {errores.general && (
                <div className="alert alert-danger" role="alert">
                  {errores.general}
                </div>
              )}

              {/* Estado de actualización del catálogo */}
              {cargandoCatalogo && (
                <div className="alert alert-info">
                  Actualizando disponibilidad de productos...
                </div>
              )}

              {/* Error de conexión con el catálogo */}
              {errorCatalogo && (
                <div className="alert alert-warning">
                  No se pudo actualizar el catálogo.

                  <button
                    type="button"
                    className="btn btn-outline-secondary d-block mt-2"
                    disabled={procesando || cargandoCatalogo}
                    onClick={() => cargarCatalogo()}
                  >
                    Actualizar catálogo
                  </button>
                </div>
              )}

              {/* Permite comprobar una compra incierta */}
              {compraIncierta && (
                <Link
                  to="/mis-ordenes"
                  className="btn btn-outline-primary w-100 mb-3"
                >
                  Revisar mis compras
                </Link>
              )}

              {/* Confirmación de la compra */}
              <button
                type="submit"
                className="btn btn-success w-100"
                disabled={
                  procesando ||
                  compraIncierta ||
                  cargandoCatalogo ||
                  Boolean(errorCatalogo) ||
                  carrito.length === 0
                }
              >
                {procesando
                  ? "Procesando..."
                  : compraIncierta
                    ? "Compra pendiente de verificación"
                    : "Confirmar compra"}
              </button>
            </div>
          </form>
        </div>

        {/* Resumen de los productos seleccionados */}
        <div className="col-lg-5">
          <div className="card p-4 shadow-sm">
            <h4>Resumen del pedido</h4>

            <hr />

            {carrito.map((producto) => (
              <div
                key={producto.id}
                className="d-flex justify-content-between mb-3"
              >
                <span>
                  {producto.titulo}
                  {" "}x{producto.cantidad}
                </span>

                <strong>
                  ${formatearPrecio(
                    producto.precio * producto.cantidad
                  )}
                </strong>
              </div>
            ))}

            <hr />

            <div className="d-flex justify-content-between">
              <h5>Total estimado</h5>

              <h5 className="text-success">
                ${formatearPrecio(totalCarrito)}
              </h5>
            </div>

            <small className="text-muted mt-3">
              El total definitivo será calculado por el servidor
              al confirmar la compra.
            </small>

            <small className="text-muted mt-2">
              Compra simulada. No se realizará ningún
              cobro real.
            </small>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Checkout;
