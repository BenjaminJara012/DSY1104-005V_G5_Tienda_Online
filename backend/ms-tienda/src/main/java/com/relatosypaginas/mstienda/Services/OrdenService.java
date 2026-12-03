package com.relatosypaginas.mstienda.Services;

import com.relatosypaginas.mstienda.DTOs.*;
import com.relatosypaginas.mstienda.Exceptions.ConflictoException;
import com.relatosypaginas.mstienda.Exceptions.RecursoNoEncontradoException;
import com.relatosypaginas.mstienda.Models.DetalleOrden;
import com.relatosypaginas.mstienda.Models.Orden;
import com.relatosypaginas.mstienda.Models.Producto;
import com.relatosypaginas.mstienda.Repositories.DetalleOrdenRepository;
import com.relatosypaginas.mstienda.Repositories.OrdenRepository;
import com.relatosypaginas.mstienda.Repositories.ProductoRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class OrdenService {

        private final OrdenRepository ordenRepository;
        private final DetalleOrdenRepository detalleOrdenRepository;
        private final ProductoRepository productoRepository;
        private final ProductoService productoService;

        public OrdenResponseDTO confirmarCompra(
                OrdenRequestDTO dto, Long usuarioId) {

        if (usuarioId == null || usuarioId <= 0) {
                throw new IllegalArgumentException(
                        "El identificador del usuario no es válido");
        }

        Map<Long, Integer> cantidades = validarCarrito(dto);

        Orden orden = new Orden();

        orden.setCodigo("ORD-" + UUID.randomUUID());
        orden.setFecha(Instant.now());

        // Asociar la orden al usuario autenticado
        orden.setUsuarioId(usuarioId);

        // Datos del cliente
        orden.setNombreCliente(dto.getCliente().getNombre());
        orden.setEmailCliente(dto.getCliente().getEmail());
        orden.setTelefonoCliente(dto.getCliente().getTelefono());

        // Datos de envío
        orden.setDireccion(dto.getEnvio().getDireccion());
        orden.setComuna(dto.getEnvio().getComuna());
        orden.setRegion(dto.getEnvio().getRegion());

        // Pago simulado
        orden.setMetodoPago("simulado");
        orden.setEstadoPago("aprobado");
        orden.setEstadoPedido("pendiente");

        List<DetalleOrden> detalles = new ArrayList<>();

        BigDecimal total = BigDecimal.ZERO;

        // Procesar productos en orden ascendente de ID
        for (Map.Entry<Long, Integer> item : cantidades.entrySet()) {

                Long productoId = item.getKey();
                int cantidad = item.getValue();

                Producto producto = productoRepository
                        .buscarPorIdConBloqueo(productoId)
                        .orElseThrow(() ->
                                new RecursoNoEncontradoException(
                                        "Producto no encontrado: " + productoId));

                // Validar disponibilidad del producto
                if (!producto.isActivo()) {
                        throw new ConflictoException(
                                "El producto no está disponible: "
                                        + producto.getTitulo());
                }

                // Validar stock disponible
                if (producto.getStock() < cantidad) {
                        throw new ConflictoException(
                                "Stock insuficiente para: "
                                        + producto.getTitulo());
                }

                // Calcular precios utilizando los datos de MySQL
                BigDecimal precioOriginal = producto.getPrecio();

                BigDecimal precioUnitario =
                        productoService.calcularPrecioFinal(producto);

                BigDecimal subtotal = precioUnitario.multiply(
                        BigDecimal.valueOf(cantidad));

                // Registrar los datos históricos de la venta
                DetalleOrden detalle = new DetalleOrden();

                detalle.setOrden(orden);
                detalle.setProducto(producto);
                detalle.setTituloProducto(producto.getTitulo());
                detalle.setPrecioOriginal(precioOriginal);
                detalle.setPrecioUnitario(precioUnitario);
                detalle.setCantidad(cantidad);
                detalle.setSubtotal(subtotal);

                detalles.add(detalle);

                total = total.add(subtotal);

                // Descontar unidades del inventario
                producto.setStock(producto.getStock() - cantidad);

                productoRepository.save(producto);
                }

                // Evitar superar la capacidad monetaria de la columna total
                if (total.precision() > 15) {
                throw new ConflictoException(
                        "El total de la compra supera el límite permitido");
                }

        // Registrar la orden
        orden.setTotal(total);

        Orden ordenGuardada = ordenRepository.save(orden);

        // Asociar y guardar los detalles
        for (DetalleOrden detalle : detalles) {
            detalle.setOrden(ordenGuardada);
        }

        List<DetalleOrden> detallesGuardados =
                detalleOrdenRepository.saveAll(detalles);

        return convertirDTO(ordenGuardada, detallesGuardados);
        }

        // Listar todas las órdenes
        @Transactional(readOnly = true)
        public List<OrdenResponseDTO> listar() {

                return ordenRepository.findAllByOrderByFechaDesc()
                        .stream()
                        .map(this::convertirDTO)
                        .toList();
        }

        // Listar las órdenes del usuario autenticado
        @Transactional(readOnly = true)
        public List<OrdenResponseDTO> listarPorUsuario(Long usuarioId) {

        return ordenRepository
                .findByUsuarioIdOrderByFechaDesc(usuarioId)
                .stream()
                .map(this::convertirDTO)
                .toList();
        }

        // Buscar una orden mediante su código
        @Transactional(readOnly = true)
        public OrdenResponseDTO buscarPorCodigo(String codigo) {

                Orden orden = obtenerOrden(codigo);

                return convertirDTO(orden);
        }

        // Buscar una orden perteneciente al usuario autenticado
        @Transactional(readOnly = true)
        public OrdenResponseDTO buscarPorCodigoYUsuario(
                String codigo, Long usuarioId) {

        Orden orden = ordenRepository
                .findByCodigoAndUsuarioId(codigo, usuarioId)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Orden no encontrada: " + codigo));

        return convertirDTO(orden);
        }

        // Actualizar el estado del pedido
        public OrdenResponseDTO actualizarEstado(
                String codigo, EstadoOrdenRequestDTO dto) {

                Orden orden = ordenRepository
                .buscarPorCodigoConBloqueo(codigo)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Orden no encontrada: " + codigo));

                String actual = orden.getEstadoPedido();
                String nuevo = dto.getEstadoPedido();

                // Permitir mantener el estado actual
                if (actual.equals(nuevo)) {
                return convertirDTO(orden);
                }

                boolean transicionValida = switch (actual) {
                case "pendiente" -> nuevo.equals("preparando");
                case "preparando" -> nuevo.equals("enviado");
                case "enviado" -> nuevo.equals("entregado");
                default -> false;
                };

                if (!transicionValida) {
                throw new ConflictoException(
                        "No se puede cambiar el estado de "
                                + actual + " a " + nuevo);
                }

                orden.setEstadoPedido(nuevo);

                return convertirDTO(ordenRepository.save(orden));
        }

        // Validar carrito y evitar productos duplicados
        private Map<Long, Integer> validarCarrito(OrdenRequestDTO dto) {

                if (dto.getProductos() == null
                        || dto.getProductos().isEmpty()) {

                throw new ConflictoException(
                        "El carrito no puede estar vacío");
                }

                Map<Long, Integer> cantidades = new TreeMap<>();

                for (DetalleOrdenRequestDTO item : dto.getProductos()) {

                if (item == null
                        || item.getId() == null
                        || item.getId() <= 0
                        || item.getCantidad() == null
                        || item.getCantidad() <= 0) {

                        throw new ConflictoException(
                                "Los datos del producto no son válidos");
                }

                if (cantidades.containsKey(item.getId())) {

                        throw new ConflictoException(
                                "El carrito contiene productos duplicados");
                }

                cantidades.put(item.getId(), item.getCantidad());
                }

                return cantidades;
        }

        // Obtener una orden existente
        private Orden obtenerOrden(String codigo) {

                return ordenRepository.findByCodigo(codigo)
                        .orElseThrow(() ->
                                new RecursoNoEncontradoException(
                                        "Orden no encontrada: " + codigo));
        }

        // Obtener los detalles asociados a una orden
        private OrdenResponseDTO convertirDTO(Orden orden) {

                List<DetalleOrden> detalles =
                        detalleOrdenRepository.findByOrden_Id(
                                orden.getId());

                return convertirDTO(orden, detalles);
        }

        // Convertir la orden y sus detalles a DTO
        private OrdenResponseDTO convertirDTO(
                Orden orden, List<DetalleOrden> detalles) {

                ClienteResponseDTO cliente = new ClienteResponseDTO(
                        orden.getNombreCliente(),
                        orden.getEmailCliente(),
                        orden.getTelefonoCliente()
        );

        EnvioResponseDTO envio = new EnvioResponseDTO(
                orden.getDireccion(),
                orden.getComuna(),
                orden.getRegion()
        );

        List<DetalleOrdenResponseDTO> productos = detalles
                .stream()
                .map(detalle -> new DetalleOrdenResponseDTO(
                        detalle.getProducto().getId(),
                        detalle.getTituloProducto(),
                        detalle.getPrecioOriginal(),
                        detalle.getPrecioUnitario(),
                        detalle.getCantidad(),
                        detalle.getSubtotal()
                ))
                .toList();

        return new OrdenResponseDTO(
                orden.getCodigo(),
                orden.getFecha(),
                cliente,
                envio,
                productos,
                orden.getTotal(),
                orden.getMetodoPago(),
                orden.getEstadoPago(),
                orden.getEstadoPedido()
        );
    }
}
