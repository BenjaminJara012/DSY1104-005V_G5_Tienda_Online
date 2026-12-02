## Evaluación Parcial 3 — Implementación Backend

Para esta evaluación se incorpora una arquitectura basada en microservicios utilizando Spring Boot y MySQL, manteniendo el frontend desarrollado en React durante las evaluaciones anteriores.

### Arquitectura del proyecto

| Componente | Tecnología | Puerto |
|---|---|---|
| Frontend | React + Vite | 5173 |
| ms-tienda | Spring Boot | 8085 |
| ms-auth (planificado) | Spring Boot | 8086 |
| Base de datos | MySQL 8.4 | 3307 |

### Requisitos previos

- Java 21.
- Docker Desktop.
- Node.js y npm.
- Git.

### Configuración de la base de datos

Desde la raíz del repositorio, copiar el archivo de ejemplo:

```powershell
Copy-Item .env.example .env
```

Configurar las contraseñas correspondientes en el archivo `.env`.

- `MYSQL_ROOT_PASSWORD`: contraseña del administrador de MySQL.
- `TIENDA_DB_PASSWORD`: contraseña del usuario de ms-tienda.
- `AUTH_DB_PASSWORD`: contraseña del usuario de ms-auth (opcional durante la configuración inicial).

Las contraseñas de los microservicios deben utilizar letras, números o los caracteres `._@!-`.

Levantar el contenedor:

```powershell
docker compose up -d
```

Durante la primera inicialización se crearán automáticamente las bases de datos `tienda_db` y `auth_db`, junto con los usuarios configurados y sus respectivos permisos.

### Ejecutar ms-tienda

```powershell
cd backend/ms-tienda
```

Configurar la variable de entorno:

```powershell
$env:TIENDA_DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Contraseña de tienda_user" -AsSecureString)).Password
```

Ingresar la contraseña definida en el archivo `.env` y ejecutar:

```powershell
.\mvnw.cmd spring-boot:run
```

El microservicio estará disponible en http://localhost:8085.

### Consideraciones

- Cada integrante utiliza sus propias credenciales locales.
- El archivo `.env` no debe subirse al repositorio.
- Los scripts de inicialización se ejecutan automáticamente al crear un volumen nuevo de MySQL.
- Modificar las contraseñas del archivo `.env` no modifica las credenciales de usuarios existentes en MySQL.
- Si ms-auth se configura después de inicializar MySQL, será necesario crear o actualizar su usuario manualmente.
- No ejecutar `docker compose down -v` si se desea conservar la información almacenada.

## API REST — Microservicio de tienda

El microservicio `ms-tienda` administra el catálogo de productos y categorías de Relatos & Páginas, utilizando Spring Boot, Spring Data JPA y MySQL.

**URL base:** `http://localhost:8085/api`

### Endpoints de categorías

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/categorias` | Listar categorías |
| GET | `/categorias/{id}` | Buscar categoría por ID |
| POST | `/categorias` | Crear categoría |
| PUT | `/categorias/{id}` | Actualizar categoría |
| DELETE | `/categorias/{id}` | Eliminar categoría sin productos asociados |

### Endpoints de productos

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/productos` | Listar productos activos |
| GET | `/productos/todos` | Listar todos los productos |
| GET | `/productos/{id}` | Buscar producto activo |
| POST | `/productos` | Crear producto |
| PUT | `/productos/{id}` | Actualizar producto |
| DELETE | `/productos/{id}` | Desactivar producto |
| PATCH | `/productos/{id}/reactivar` | Reactivar producto |
| GET | `/productos/categoria/{id}` | Filtrar por categoría |
| GET | `/productos/ofertas` | Listar productos en oferta |
| GET | `/productos/buscar?titulo=Harry` | Buscar por título |

### Reglas de negocio

- Validación de datos mediante Jakarta Validation.
- Prevención de categorías duplicadas.
- Protección de categorías con productos asociados.
- Eliminación lógica y reactivación de productos.
- Validación de precios, descuentos y stock.
- Cálculo del precio final mediante BigDecimal.
- Manejo centralizado de excepciones HTTP.
- Separación entre entidades y respuestas de la API mediante DTOs.

### Carga inicial del catálogo

El microservicio dispone de una carga inicial opcional que registra tres categorías y diez libros, con diez unidades de stock por producto.

Para activar la carga inicial desde PowerShell, configurar la siguiente variable antes de iniciar el microservicio:

```powershell
$env:TIENDA_CATALOGO_INICIALIZAR = "true"
.\mvnw.cmd spring-boot:run
```

La carga verifica la existencia de categorías y productos antes de registrarlos, evitando duplicados por nombre o título y conservando los datos existentes.

Después de inicializar el catálogo, detener el microservicio y desactivar la carga:

```powershell
$env:TIENDA_CATALOGO_INICIALIZAR = "false"
```

### Estado de seguridad

Actualmente los endpoints se encuentran disponibles para pruebas locales de desarrollo. La autenticación JWT y la autorización por roles se incorporarán durante la integración con `ms-auth`.

## Módulo de compras e inventario

El microservicio `ms-tienda` permite registrar compras, administrar órdenes y actualizar automáticamente el inventario de productos mediante transacciones de MySQL.

### Endpoints de órdenes

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/api/ordenes` | Confirmar una compra |
| GET | `/api/ordenes` | Listar todas las órdenes |
| GET | `/api/ordenes/{codigo}` | Consultar una orden por su código |
| PATCH | `/api/ordenes/{codigo}/estado` | Actualizar el estado del pedido |

### Reglas de negocio

- Generación automática de códigos únicos para las órdenes.
- Validación de productos existentes y activos.
- Validación de cantidades y disponibilidad de stock.
- Prevención de productos duplicados dentro de una compra.
- Cálculo de precios, descuentos y subtotales desde el backend.
- Conservación de los precios históricos de cada venta.
- Descuento automático del inventario.
- Uso de `@Transactional` para garantizar la atomicidad de las compras.
- Uso de bloqueo pesimista (`PESSIMISTIC_WRITE`) para controlar modificaciones concurrentes.
- Procesamiento de productos en orden ascendente de ID para reducir el riesgo de bloqueos mutuos.
- Validación de las transiciones de estado de los pedidos.

### Estados del pedido

El flujo establecido para las órdenes es:

`pendiente → preparando → enviado → entregado`

No se permite retroceder ni saltar etapas del pedido.

Actualmente el sistema utiliza un mecanismo de pago simulado. No existe integración con una plataforma de pagos real.

### Pruebas manuales de compras

Se realizaron pruebas mediante Postman, PowerShell y consultas directas a MySQL para comprobar:

- Registro exitoso de compras.
- Persistencia de órdenes y detalles.
- Cálculo de descuentos y totales.
- Actualización automática de inventario.
- Rechazo de compras con stock insuficiente.
- Validación de solicitudes incorrectas.
- Rollback ante compras fallidas.
- Actualización y validación de estados.
- Control de inventario ante solicitudes concurrentes.

En la prueba de concurrencia, dos solicitudes intentaron adquirir cinco unidades de un producto con ocho unidades disponibles. Una solicitud obtuvo HTTP 201 y la otra HTTP 409, conservando un stock final de tres unidades.

## Pruebas automatizadas

El proyecto utiliza JUnit 5 y Mockito para comprobar la lógica de negocio de los servicios, además de una prueba de carga del contexto de Spring Boot.


| Archivo | Pruebas aprobadas |
|---|---:|
| CategoriaServiceTest | 7 |
| ProductoServiceTest | 8 |
| OrdenServiceTest | 10 |
| ReporteServiceTest | 10 |
| MsTiendaApplicationTests | 1 |
| **Total** | **36** |

Para ejecutar todas las pruebas desde `backend/ms-tienda`:

```powershell
.\mvnw.cmd test
```

Para ejecutar exclusivamente las pruebas de órdenes:

```powershell
.\mvnw.cmd "-Dtest=OrdenServiceTest" test
```

Para ejecutar todas las pruebas unitarias de los servicios:

```powershell
.\mvnw.cmd "-Dtest=CategoriaServiceTest,ProductoServiceTest,OrdenServiceTest" test
```

MySQL debe estar disponible y la variable `TIENDA_DB_PASSWORD` debe estar configurada para ejecutar la prueba de contexto de Spring Boot.

**Último resultado:** 26 pruebas ejecutadas, 0 fallos, 0 errores y 0 pruebas omitidas.

Las pruebas unitarias se complementan con verificaciones manuales de persistencia, transacciones y concurrencia sobre MySQL.

### Consideraciones pendientes

Los endpoints se encuentran disponibles para pruebas locales de desarrollo. La autenticación JWT y la autorización por roles se incorporarán durante la integración con `ms-auth`.

## Módulo de reportes y estadísticas

El microservicio ms-tienda proporciona información estadística
para el panel administrativo de Relatos & Páginas, utilizando
los datos persistidos en MySQL.

### Funcionalidades implementadas

- Resumen general de ingresos y órdenes aprobadas.
- Cantidad total de unidades vendidas.
- Ranking de productos más vendidos.
- Ventas agrupadas por categoría.
- Ventas mensuales por año.
- Ventas por temporada: verano, otoño, invierno y primavera.
- Cantidad de productos activos.
- Alertas de inventario con stock igual o inferior a 5 unidades.
- Procesamiento de fechas según la zona horaria America/Santiago.

Los indicadores de ventas consideran únicamente órdenes con
estado de pago aprobado.

Las pruebas fueron implementadas utilizando JUnit y Mockito,
complementadas con pruebas manuales mediante Postman y
consultas SQL directamente en MySQL.

Resultado: 36 pruebas aprobadas, sin fallos ni errores.

## Seguridad e integración JWT

El microservicio `ms-tienda` utiliza Spring Security y OAuth2 Resource Server para validar los tokens JWT emitidos por `ms-auth`.

### Configuración de seguridad

- Autenticación mediante Bearer Token.
- Firma de tokens mediante el algoritmo HS256.
- Validación de firma, emisor y expiración.
- Clave secreta compartida mediante la variable de entorno `JWT_SECRET`.
- Sesiones sin estado (Stateless).
- Autorización basada en roles.
- Configuración CORS para permitir la comunicación con el frontend React.

### Permisos por rol

| Funcionalidad | Público | CLIENTE | VENDEDOR | ADMIN |
|---|---|---|---|---|
| Consultar productos y categorías | Sí | Sí | Sí | Sí |
| Gestionar productos y categorías | No | No | No | Sí |
| Registrar compras | No | Sí | No | No |
| Consultar historial propio | No | Sí | No | No |
| Consultar todas las órdenes | No | No | Sí | Sí |
| Consultar detalle de una orden | No | Solo propias | Sí | Sí |
| Actualizar estado de pedidos | No | No | Sí | Sí |
| Consultar reportes administrativos | No | No | No | Sí |

### Protección de órdenes

Las compras quedan asociadas al identificador del usuario autenticado, obtenido directamente del JWT.

El cliente no puede proporcionar arbitrariamente el identificador del propietario de una orden. Las consultas de historial y detalle se restringen a las órdenes correspondientes al usuario autenticado.

### Nuevo endpoint

`GET /api/ordenes/mis-ordenes`

Permite a un usuario con rol CLIENTE consultar su historial de compras.

### Respuestas de seguridad

- `401 Unauthorized`: autenticación ausente, inválida o expirada.
- `403 Forbidden`: usuario autenticado sin los permisos necesarios.
- `404 Not Found`: recurso inexistente o una orden que no pertenece al cliente autenticado.

### Pruebas automatizadas

Las pruebas de seguridad utilizan JUnit, Mockito, MockMvc y JWT firmados con una clave exclusiva para testing.

| Clase | Cantidad de pruebas |
|---|---:|
| CategoriaServiceTest | 7 |
| ProductoServiceTest | 8 |
| OrdenServiceTest | 16 |
| ReporteServiceTest | 10 |
| SecurityConfigTest | 14 |
| MsTiendaApplicationTests | 1 |
| **Total** | **56** |

Las pruebas verifican reglas de negocio, inventario, compras, reportes, autenticación, autorización por roles, expiración de tokens, consultas de órdenes y configuración CORS.

Las pruebas HTTP de seguridad utilizan servicios simulados, mientras que las pruebas unitarias verifican la lógica de negocio de forma independiente.

## Integración del frontend con ms-tienda

El frontend desarrollado con React y Vite consume la API REST del microservicio de tienda, utilizando MySQL como fuente de datos del catálogo.

### Funcionalidades integradas

- Visualización de productos activos desde el backend.
- Consulta del detalle de productos.
- Categorías dinámicas.
- Filtrado de productos por categoría, ofertas y búsqueda por título.
- Visualización de precios, descuentos y stock.
- Gestión del carrito utilizando los datos del catálogo.
- Sincronización de precios y cantidades del carrito.
- Eliminación automática de productos agotados o no disponibles del carrito.
- Estados de carga, errores de conexión y recuperación mediante reintentos.

### Arquitectura del frontend

- `apiTienda.js`: centraliza las solicitudes HTTP y el manejo de errores.
- `catalogoService.js`: define las operaciones de consulta del catálogo.
- `CatalogoContext.jsx`: administra el estado compartido de productos y categorías.
- `CarritoContext.jsx`: administra el carrito y su sincronización con el catálogo.
- `ListadoProductos.jsx`: componente reutilizable para mostrar productos.

### Configuración

Crear un archivo `.env.local` dentro de la carpeta `frontend`, utilizando como referencia `.env.example`.

```env
VITE_TIENDA_API_URL=http://localhost:8085/api
```

Para ejecutar el frontend:

```bash
cd frontend
npm install
npm run dev
```

### Pruebas automatizadas del frontend

El proyecto utiliza Jasmine, Karma, Vitest y React Testing Library.

| Herramienta | Pruebas aprobadas |
|---|---:|
| Jasmine y Karma | 56 |
| Vitest - Administración | 5 |
| Vitest - Catálogo y carrito | 8 |
| Total | 69 |

Para ejecutar las pruebas:

```bash
npm test
npx vitest run src/tests/admin.test.jsx src/tests/catalogo.test.jsx
```

### Cobertura de servicios JavaScript

| Métrica | Cobertura |
|---|---:|
| Sentencias | 72,57 % |
| Ramas | 71,90 % |
| Funciones | 82,97 % |
| Líneas | 73,25 % |

El informe HTML de cobertura se genera en `frontend/coverage/html/index.html`.

Las pruebas automatizadas de comunicación HTTP utilizan respuestas simuladas, mientras que las pruebas manuales verifican la comunicación real entre React, Spring Boot y MySQL.

### Estado de integración

El catálogo público se encuentra integrado con el backend. El carrito conserva su persistencia local y sincroniza sus datos con el catálogo.

La integración del checkout, las órdenes de compra y el panel administrativo con la API REST se realizará en las siguientes etapas del desarrollo.