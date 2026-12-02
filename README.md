## Evaluación Parcial 3 — Implementación Backend

Para esta evaluación se incorpora una arquitectura basada en microservicios utilizando Spring Boot y MySQL, manteniendo el frontend desarrollado en React durante las evaluaciones anteriores.

### Arquitectura del proyecto

| Componente | Tecnología | Puerto |
|---|---|---|
| Frontend | React + Vite | 5173 |
| ms-tienda | Spring Boot | 8085 |
| ms-auth | Spring Boot | 8086 |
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

$env:TIENDA_DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Contraseña de tienda_user" -AsSecureString)).Password

$env:JWT_SECRET = [System.Net.NetworkCredential]::new("", (Read-Host "Clave JWT compartida" -AsSecureString)).Password

.\mvnw.cmd spring-boot:run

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


### Ejecutar ms-auth

Desde una terminal independiente, acceder al microservicio:

```powershell
cd backend/ms-auth
```

Configurar las variables de entorno para utilizar MySQL:

```powershell
$env:SPRING_PROFILES_ACTIVE = "mysql"
$env:DB_URL = "jdbc:mysql://localhost:3307/auth_db"
$env:DB_USER = "auth_user"

$env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Contraseña de auth_user" -AsSecureString)).Password

$env:JWT_SECRET = [System.Net.NetworkCredential]::new("", (Read-Host "Clave JWT compartida" -AsSecureString)).Password

$env:DEMO_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Contraseña de usuarios demo" -AsSecureString)).Password

.\mvnw.cmd spring-boot:run
```

El microservicio estará disponible en http://localhost:8086.

Ambos microservicios deben utilizar la misma clave JWT,
codificada en Base64 y con al menos 32 bytes de longitud
una vez decodificada.

### Usuarios de demostración

| Correo electrónico | Rol |
|---|---|
| admin@ejemplo.cl | ADMIN |
| vendedor@ejemplo.cl | VENDEDOR |
| cliente@ejemplo.cl | CLIENTE |

Los usuarios de demostración se inicializan cuando no existen
en la base de datos.

La contraseña inicial corresponde a la variable DEMO_PASSWORD.
Modificar esta variable no cambia las contraseñas de usuarios
previamente registrados.

### Autenticación

El microservicio ms-auth administra la autenticación de usuarios,
la emisión de tokens JWT y la renovación de sesiones.

| Método | Endpoint | Descripción |
|---|---|---|
| POST | /api/v1/auth/login | Iniciar sesión |
| POST | /api/v1/auth/refresh | Renovar tokens |
| POST | /api/v1/auth/logout | Revocar refresh token |
| GET | /api/v1/auth/me | Consultar usuario autenticado |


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

El proyecto utiliza Jasmine, Karma, Vitest y React Testing Library
para verificar los servicios JavaScript y componentes React.

| Herramienta o módulo | Pruebas aprobadas |
|---|---:|
| Jasmine/Karma | 82 |
| Vitest - Administración | 5 |
| Vitest - Catálogo y carrito | 8 |
| Vitest - Checkout | 8 |
| Vitest - Historial de compras | 3 |
| Vitest - Comprobante de compra | 3 |
| **Total frontend** | **109** |

Para ejecutar las pruebas desde la carpeta frontend:

```powershell
npm.cmd test
npx.cmd vitest run src/tests
```

Para verificar la compilación de producción:

```powershell
npm.cmd run build
```

### Cobertura de servicios JavaScript

| Métrica | Cobertura | Elementos cubiertos |
|---|---:|---:|
| Sentencias | 79,21 % | 202/255 |
| Ramas | 75,44 % | 126/167 |
| Funciones | 87,87 % | 58/66 |
| Líneas | 80,40 % | 201/250 |

El informe HTML de cobertura se genera en:

`frontend/coverage/html/index.html`

La cobertura corresponde a los servicios JavaScript instrumentados
mediante Jasmine/Karma y no representa la totalidad del código React.

Las pruebas automatizadas utilizan respuestas HTTP y dependencias
simuladas. Las pruebas manuales complementan estas verificaciones
mediante la comunicación real entre React, Spring Boot y MySQL.

### Resumen de pruebas automatizadas

| Módulo | Último resultado registrado |
|---|---:|
| Backend ms-tienda | 56 |
| Backend ms-auth | 10 |
| Frontend Jasmine/Karma | 82 |
| Frontend Vitest | 27 |
| **Total** | **175** |

Los resultados corresponden a las últimas ejecuciones registradas
de cada módulo.


### Cobertura de servicios JavaScript

| Métrica | Cobertura |
|---|---:|
| Sentencias | 72,57 % |
| Ramas | 71,90 % |
| Funciones | 82,97 % |
| Líneas | 73,25 % |

El informe HTML de cobertura se genera en `frontend/coverage/html/index.html`.

Las pruebas automatizadas de comunicación HTTP utilizan respuestas simuladas, mientras que las pruebas manuales verifican la comunicación real entre React, Spring Boot y MySQL.


## Integración del checkout y las órdenes de compra

El frontend permite realizar compras autenticadas mediante
la API REST de ms-tienda, utilizando los tokens JWT emitidos
por ms-auth.

### Funcionalidades implementadas

- Protección de rutas exclusivas para clientes autenticados.
- Redirección al checkout después de iniciar sesión.
- Autocompletado de datos del cliente.
- Validación de formularios de compra.
- Simulación de pagos aprobados y rechazados.
- Registro de órdenes y detalles de compra en MySQL.
- Cálculo definitivo de precios y descuentos desde el backend.
- Actualización automática del inventario después de una compra.
- Historial de compras asociado al usuario autenticado.
- Consulta de comprobantes mediante el código de la orden.
- Manejo de errores de conexión y disponibilidad de productos.
- Prevención de solicitudes simultáneas desde el checkout.

### Arquitectura de integración

- `apiTienda.js`: centraliza solicitudes públicas y autenticadas,
  encabezados HTTP, errores y renovación de tokens.
- `ordenesApiService.js`: administra las solicitudes de compras,
  historial, consulta de órdenes y actualización de estados.
- `authService.js`: administra el inicio, renovación y cierre
  de sesiones.
- `AuthContext.jsx`: sincroniza el estado de autenticación
  con los cambios de sesión.
- `Checkout.jsx`: administra el formulario y confirmación de compra.
- `MisOrdenes.jsx`: presenta el historial del cliente autenticado.
- `PagoExitoso.jsx`: consulta y presenta el comprobante de compra.

### Gestión de sesiones

Las solicitudes protegidas incluyen el JWT mediante el encabezado
Authorization Bearer.

Ante una respuesta HTTP 401, el frontend intenta renovar el token
y repetir la solicitud una única vez.

Si el refresh token es rechazado definitivamente, se elimina
la sesión almacenada y se actualiza el contexto de autenticación.

Los errores temporales de conexión no eliminan automáticamente
la sesión del usuario.

### Flujo de compra

1. El cliente selecciona productos desde el catálogo.
2. El carrito sincroniza precios y cantidades disponibles.
3. El cliente inicia sesión y completa el formulario.
4. Se selecciona el resultado del pago simulado.
5. Si el pago es aprobado, se envía la solicitud a ms-tienda.
6. El backend valida los productos, calcula los totales y
   registra la compra mediante una transacción.
7. El inventario se actualiza automáticamente.
8. El frontend vacía el carrito y presenta el comprobante.
9. La compra queda disponible en el historial del cliente.

### Consideraciones y limitaciones

- El sistema no realiza cobros reales.
- El carrito conserva su persistencia local.
- Las órdenes y el inventario se almacenan en MySQL.
- Las órdenes anteriores a la integración JWT que no tienen
  propietario asociado no aparecen en el historial del cliente.
- Ante una respuesta de compra incierta, se bloquean nuevos
  intentos en el formulario y se solicita revisar el historial.
- La prevención de solicitudes simultáneas en React no
  constituye un mecanismo de idempotencia en el backend.

### Estado de integración

| Módulo | Estado |
|---|---|
| Autenticación JWT | Implementado |
| Catálogo público | Integrado |
| Categorías y búsqueda | Integrado |
| Carrito de compras | Integrado |
| Checkout | Integrado |
| Historial de compras | Integrado |
| Comprobante de compra | Integrado |
| API de reportes administrativos | Implementado |
| Integración completa del panel administrativo | Pendiente |
| Gráficos de ventas | Pendiente |

La siguiente etapa contempla la integración del panel administrativo
con los servicios REST de productos, categorías, órdenes y reportes.
