# Relatos & Páginas — Evaluación Parcial 3

## Descripción del proyecto

Relatos & Páginas es una aplicación web de comercio electrónico orientada a la venta de libros, desarrollada para la asignatura Desarrollo Fullstack II (DSY1104) de Duoc UC.

El proyecto integra una aplicación frontend desarrollada con React y dos microservicios REST desarrollados con Spring Boot, utilizando MySQL como sistema de persistencia y JWT como mecanismo de autenticación y autorización.

## 1. Funcionalidades

### Cliente

- Visualización del catálogo de libros.
- Navegación por categorías.
- Búsqueda de productos.
- Visualización de ofertas y descuentos.
- Consulta del detalle de productos.
- Gestión del carrito de compras.
- Sincronización de precios y disponibilidad de stock.
- Autenticación de usuarios.
- Checkout con simulación de pagos.
- Historial personal de compras.
- Visualización de comprobantes de compra.

### Administrador

- Dashboard con indicadores generales del negocio.
- Creación y edición de productos.
- Desactivación y reactivación de productos.
- Gestión de categorías.
- Consulta de órdenes y comprobantes.
- Actualización de estados de pedidos.
- Visualización de usuarios de demostración.
- Reportes estadísticos y gráficos dinámicos.
- Alertas de inventario con stock bajo.

### Vendedor

- Consulta de productos activos.
- Consulta del detalle de productos: imagen, descripción, categoría, precio original, descuento, precio final y stock.
- Consulta de órdenes registradas.
- Consulta del detalle de órdenes: cliente, envío, productos, cantidades, subtotales, total y estados.
- Actualización manual de los listados y reintento de consultas fallidas.
- Acceso de solo lectura, sin permisos de modificación.

## 2. Arquitectura del sistema

El proyecto utiliza una arquitectura distribuida basada en dos microservicios independientes.

| Componente | Responsabilidad | Puerto |
|---|---|---:|
| Frontend | Interfaz de usuario y consumo de APIs | 5173 |
| ms-tienda | Catálogo, inventario, compras y reportes | 8085 |
| ms-auth | Autenticación, usuarios, roles y JWT | 8086 |
| MySQL | Persistencia de datos | 3307 |

Cada microservicio utiliza una base de datos independiente dentro de la instancia MySQL:

- tienda_db: productos, categorías, órdenes y detalles de compra.
- auth_db: usuarios y sesiones de autenticación.

Los microservicios utilizan una clave JWT compartida para permitir la validación de los tokens emitidos por ms-auth.

## 3. Tecnologías utilizadas

### Frontend

- React.
- Vite.
- React Router.
- Bootstrap.
- Recharts.
- Context API.
- LocalStorage.

### Backend

- Java 21 para ms-tienda.
- Java 17 para ms-auth.
- Spring Boot.
- Spring Data JPA.
- Spring Security.
- OAuth2 Resource Server.
- JWT.
- BCrypt.
- Jakarta Validation.
- Lombok.
- Maven.
- SpringDoc OpenAPI y Swagger UI.

### Base de datos e infraestructura

- MySQL 8.4.
- Docker.
- Docker Compose.
- H2 para pruebas automatizadas.

### Pruebas y control de versiones

- JUnit 5.
- Mockito.
- MockMvc.
- Jasmine.
- Karma.
- Istanbul.
- Vitest.
- React Testing Library.
- Git y GitHub.

## 4. Requisitos previos

- JDK 21.
- Docker Desktop.
- Node.js y npm compatibles con la versión de Vite utilizada.
- Git.
- PowerShell para ejecutar los comandos de esta documentación.

Los microservicios incluyen Maven Wrapper, por lo que no es necesario instalar Maven globalmente.

## 5. Instalación y configuración

### 5.1. Clonar el repositorio

```powershell
git clone https://github.com/BenjaminJara012/DSY1104-005V_G5_Tienda_Online.git
cd DSY1104-005V_G5_Tienda_Online
```

Utilizar la rama que contiene la integración correspondiente a la Evaluación Parcial 3.

### 5.2. Configurar MySQL

Desde la raíz del repositorio:

```powershell
Copy-Item .env.example .env
```

Configurar las siguientes variables en el archivo .env:

- MYSQL_ROOT_PASSWORD: contraseña del administrador de MySQL.
- TIENDA_DB_PASSWORD: contraseña del usuario tienda_user.
- AUTH_DB_PASSWORD: contraseña del usuario auth_user.

Las contraseñas de los microservicios deben utilizar letras, números o los caracteres permitidos por los scripts de inicialización: `._@!-`.

Iniciar el contenedor:

```powershell
docker compose up -d
docker compose ps
```

Durante la primera inicialización se crean las bases de datos y los usuarios correspondientes, con permisos independientes.

La conexión desde los microservicios se realiza mediante el puerto 3307 del equipo anfitrión.

### 5.3. Configurar la clave JWT

Ambos microservicios deben utilizar la misma clave JWT, codificada en Base64 y con una longitud mínima de 32 bytes una vez decodificada.

Para generar una clave local desde PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Conservar la clave de manera privada y utilizarla en ambos microservicios.

No publicar contraseñas, claves JWT ni archivos .env con credenciales reales en GitHub.

### 5.4. Ejecutar ms-tienda

Desde una terminal independiente:

```powershell
cd backend/ms-tienda

$env:TIENDA_DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Contraseña de tienda_user" -AsSecureString)).Password

$env:JWT_SECRET = [System.Net.NetworkCredential]::new("", (Read-Host "Clave JWT compartida" -AsSecureString)).Password

$env:TIENDA_CATALOGO_INICIALIZAR = "true"

.\mvnw.cmd spring-boot:run
```

URL del microservicio:

http://localhost:8085

La carga inicial opcional registra tres categorías y diez libros de demostración, evitando duplicados por nombre o título.

Después de inicializar el catálogo, se puede desactivar esta opción para las siguientes ejecuciones:

```powershell
$env:TIENDA_CATALOGO_INICIALIZAR = "false"
```

### 5.5. Ejecutar ms-auth

Desde otra terminal, partiendo de la raíz del repositorio:

```powershell
cd backend/ms-auth

$env:SPRING_PROFILES_ACTIVE = "mysql"
$env:DB_URL = "jdbc:mysql://localhost:3307/auth_db"
$env:DB_USER = "auth_user"

$env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Contraseña de auth_user" -AsSecureString)).Password

$env:JWT_SECRET = [System.Net.NetworkCredential]::new("", (Read-Host "Clave JWT compartida" -AsSecureString)).Password

$env:DEMO_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Contraseña de usuarios demo" -AsSecureString)).Password

.\mvnw.cmd spring-boot:run
```

URL del microservicio:

http://localhost:8086

### 5.6. Ejecutar el frontend

Desde una tercera terminal:

```powershell
cd frontend
npm.cmd ci
```

Crear el archivo .env.local dentro de frontend, utilizando .env.example como referencia.

```env
VITE_TIENDA_API_URL=http://localhost:8085/api/v1
```

Iniciar la aplicación:

```powershell
npm.cmd run dev
```

Acceder desde el navegador a:

http://localhost:5173

## 6. Usuarios de demostración

| Correo electrónico | Rol |
|---|---|
| admin@ejemplo.cl | ADMIN |
| vendedor@ejemplo.cl | VENDEDOR |
| cliente@ejemplo.cl | CLIENTE |

La contraseña inicial de los usuarios corresponde al valor configurado en DEMO_PASSWORD.

Los usuarios se crean cuando no existen en la base de datos. Modificar esta variable posteriormente no modifica las contraseñas de los usuarios existentes.

## 7. API REST — ms-tienda

URL base: http://localhost:8085/api/v1

- Swagger UI: http://localhost:8085/swagger-ui.html
- OpenAPI JSON: http://localhost:8085/v3/api-docs

### Productos

| Método | Endpoint | Permiso |
|---|---|---|
| GET | /productos | Público |
| GET | /productos/todos | ADMIN |
| GET | /productos/{id} | Público |
| GET | /productos/categoria/{id} | Público |
| GET | /productos/ofertas | Público |
| GET | /productos/buscar?titulo=Harry | Público |
| POST | /productos | ADMIN |
| PUT | /productos/{id} | ADMIN |
| DELETE | /productos/{id} | ADMIN |
| PATCH | /productos/{id}/reactivar | ADMIN |

### Categorías

| Método | Endpoint | Permiso |
|---|---|---|
| GET | /categorias | Público |
| GET | /categorias/{id} | Público |
| POST | /categorias | ADMIN |
| PUT | /categorias/{id} | ADMIN |
| DELETE | /categorias/{id} | ADMIN |

### Órdenes

| Método | Endpoint | Permiso |
|---|---|---|
| POST | /ordenes | CLIENTE |
| GET | /ordenes | ADMIN, VENDEDOR |
| GET | /ordenes/mis-ordenes | CLIENTE |
| GET | /ordenes/{codigo} | ADMIN, VENDEDOR, CLIENTE propietario |
| PATCH | /ordenes/{codigo}/estado | ADMIN |

### Reportes

Todos los endpoints de reportes requieren el rol ADMIN.

| Método | Endpoint | Descripción |
|---|---|---|
| GET | /reportes/resumen | Indicadores generales |
| GET | /reportes/productos-mas-vendidos | Ranking de productos |
| GET | /reportes/ventas-por-categoria | Ventas por categoría |
| GET | /reportes/ventas-mensuales?anio=2026 | Ventas mensuales |
| GET | /reportes/ventas-por-temporada?anio=2026 | Ventas por temporada |
| GET | /reportes/stock-bajo | Alertas de inventario |

## 8. API REST — ms-auth

URL base: http://localhost:8086/api/v1/auth

- Swagger UI: http://localhost:8086/swagger-ui.html
- OpenAPI JSON: http://localhost:8086/v3/api-docs

| Método | Endpoint | Descripción |
|---|---|---|
| POST | /login | Iniciar sesión |
| POST | /refresh | Renovar tokens |
| POST | /logout | Revocar refresh token |
| GET | /me | Consultar usuario autenticado |
| GET | /admin | Comprobar acceso ADMIN |
| GET | /vendedor | Comprobar acceso ADMIN o VENDEDOR |

## 9. Seguridad

El sistema utiliza autenticación mediante JWT y autorización basada en roles.

- Firma de tokens mediante HS256.
- Validación de firma, emisor y expiración.
- Contraseñas almacenadas mediante BCrypt.
- Configuración de seguridad sin estado.
- Protección de endpoints mediante Spring Security.
- Protección de rutas en React.
- Configuración CORS para la comunicación entre frontend y backend.
- Renovación de tokens de acceso.
- Reintento único de solicitudes protegidas ante una respuesta HTTP 401.
- Restricción del historial de compras al usuario propietario.

### Permisos por rol

| Funcionalidad | Público | CLIENTE | VENDEDOR | ADMIN |
|---|---|---|---|---|
| Consultar catálogo | Sí | Sí | Sí | Sí |
| Gestionar catálogo | No | No | No | Sí |
| Consultar productos inactivos | No | No | No | Sí |
| Registrar compras | No | Sí | No | No |
| Consultar historial propio | No | Sí | No | No |
| Consultar todas las órdenes | No | No | Sí | Sí |
| Actualizar estados mediante API | No | No | No | Sí |
| Consultar reportes | No | No | No | Sí |

El vendedor puede consultar listados y detalles de productos y órdenes. La actualización de estados está restringida al rol ADMIN tanto en la interfaz como en la API.

### Respuestas HTTP

- 200: operación exitosa.
- 201: recurso creado.
- 204: operación exitosa sin contenido.
- 400: solicitud inválida.
- 401: autenticación ausente, inválida o expirada.
- 403: permisos insuficientes.
- 404: recurso inexistente o no accesible para el cliente.
- 409: conflicto con las reglas de negocio.

## 10. Compras e inventario

El backend administra el registro de compras mediante transacciones de base de datos.

Las principales reglas de negocio son:

- Validación de productos activos.
- Validación de cantidades y disponibilidad de stock.
- Prevención de productos duplicados dentro de una solicitud.
- Cálculo de precios y descuentos desde el backend.
- Conservación de precios históricos.
- Actualización automática del inventario.
- Generación de códigos únicos para las órdenes.
- Asociación de las compras al usuario autenticado.
- Uso de bloqueo pesimista para controlar compras concurrentes.
- Procesamiento de productos en orden ascendente de ID para reducir el riesgo de bloqueos mutuos.
- Rollback ante operaciones fallidas.

### Flujo de compra

1. El cliente selecciona productos.
2. El carrito sincroniza precios y disponibilidad.
3. El cliente inicia sesión.
4. Completa los datos del checkout.
5. Selecciona el resultado del pago simulado.
6. El backend valida y registra la compra aprobada.
7. Se actualiza el inventario.
8. Se presenta el comprobante.
9. La orden queda disponible en el historial del cliente.

### Estados del pedido

Pendiente → Preparando → Enviado → Entregado.

El backend impide retroceder o saltar etapas.

## 11. Arquitectura del frontend

La aplicación utiliza componentes reutilizables, contextos de React y servicios especializados para separar la presentación de la comunicación con el backend.

| Archivo | Responsabilidad |
|---|---|
| apiTienda.js | Solicitudes HTTP, JWT y manejo de errores |
| catalogoService.js | Consultas del catálogo |
| ordenesApiService.js | Compras, historial y órdenes |
| adminApiService.js | Gestión administrativa |
| reportesApiService.js | Consultas estadísticas |
| authService.js | Gestión de sesiones |
| CatalogoContext.jsx | Estado compartido del catálogo |
| CarritoContext.jsx | Estado y sincronización del carrito |
| AuthContext.jsx | Estado de autenticación |

### Componentes administrativos

El panel administrativo se encuentra dividido en componentes especializados para:

- Dashboard.
- Productos.
- Categorías.
- Órdenes y comprobantes.
- Reportes estadísticos.

La sección de usuarios presenta las tres cuentas de demostración.

El panel vendedor reutiliza los servicios HTTP del proyecto, incluyendo el manejo centralizado de errores y la renovación de JWT para solicitudes protegidas.

## 12. Reportes estadísticos

Los reportes utilizan información persistida en MySQL y consideran únicamente las órdenes con estado de pago aprobado para los indicadores de ventas.

El panel incorpora:

- Gráfico de productos más vendidos.
- Gráfico de ventas por categoría.
- Gráfico de ventas mensuales.
- Gráfico de ventas por temporada.
- Indicadores generales de ingresos, órdenes y unidades vendidas.
- Alertas de productos activos con cinco unidades de stock o menos.

Los gráficos se implementan mediante Recharts.

Las consultas mensuales y por temporada permiten seleccionar el año correspondiente. El procesamiento de fechas utiliza la zona horaria America/Santiago.

Las temporadas se agrupan dentro del año calendario:

| Temporada | Meses |
|---|---|
| Verano | Diciembre, enero y febrero |
| Otoño | Marzo, abril y mayo |
| Invierno | Junio, julio y agosto |
| Primavera | Septiembre, octubre y noviembre |

### Optimización

El módulo de reportes utiliza Lazy Loading para cargar sus componentes y dependencias cuando el usuario accede a dicha sección.

Esta implementación permite separar la biblioteca de gráficos del paquete JavaScript inicial. En la compilación final, el paquete principal ocupa 337,88 kB y el módulo de reportes 485,10 kB. Frente a los 817,36 kB del paquete principal anterior a la optimización, la reducción es del 58,66 %.

## 13. Pruebas automatizadas

El proyecto utiliza pruebas unitarias, pruebas de componentes y pruebas de seguridad para verificar el comportamiento de los distintos módulos.

### Resultados generales

| Módulo | Herramienta | Pruebas aprobadas |
|---|---|---:|
| ms-tienda | JUnit, Mockito y MockMvc | 68 |
| ms-auth | JUnit | 10 |
| Frontend | Jasmine y Karma | 98 |
| Frontend | Vitest y React Testing Library | 101 |
| **Total** | | **277** |

Última validación: 277 pruebas aprobadas, sin fallos registrados.

### Pruebas de ms-tienda

| Clase | Pruebas aprobadas |
|---|---:|
| CategoriaServiceTest | 7 |
| ProductoServiceTest | 8 |
| OrdenServiceTest | 16 |
| ReporteServiceTest | 10 |
| SecurityConfigTest | 26 |
| MsTiendaApplicationTests | 1 |
| **Total** | **68** |

Las pruebas verifican reglas de negocio, inventario, compras, reportes, autenticación, autorización y carga del contexto.

### Ejecución de pruebas del backend

Desde backend/ms-tienda:

```powershell
.\mvnw.cmd clean test
```

Desde backend/ms-auth:

```powershell
.\mvnw.cmd clean test
```

Las pruebas de contexto utilizan una base de datos H2 para mantener su aislamiento respecto de los datos reales de MySQL.

Los resultados de Maven Surefire se generan dentro de target/surefire-reports de cada microservicio.

### Ejecución de pruebas del frontend

Desde frontend:

```powershell
npm.cmd test
npx.cmd vitest run src/tests
```

### Compilación y análisis estático

```powershell
npm.cmd run build
npm.cmd run lint
npm.cmd audit --omit=dev
```

Última validación:

- Compilación exitosa.
- Cero errores del linter.
- Cinco advertencias relacionadas con los contextos de React.
- Cero vulnerabilidades detectadas por npm audit --omit=dev en las dependencias de producción del frontend.

## 14. Cobertura de código

El frontend utiliza Jasmine, Karma e Istanbul para generar informes de cobertura de los servicios JavaScript.

| Métrica | Cobertura | Elementos cubiertos |
|---|---:|---:|
| Sentencias | 94,22 % | 212/225 |
| Ramas | 85,62 % | 131/153 |
| Funciones | 98,59 % | 70/71 |
| Líneas | 95,49 % | 212/222 |

El informe HTML se genera en:

`frontend/coverage/html/index.html`

Para abrirlo desde PowerShell, dentro de frontend:

```powershell
Start-Process .\coverage\html\index.html
```

La cobertura corresponde exclusivamente a los servicios instrumentados mediante Karma y no representa la totalidad de los componentes React ni del backend.

Durante la migración se eliminó el antiguo servicio de órdenes basado en LocalStorage y sus pruebas asociadas, debido a que su funcionalidad fue reemplazada por la API REST y la persistencia en MySQL.

## 15. Pruebas manuales

Las pruebas automatizadas se complementan con verificaciones manuales mediante el navegador, Postman y consultas SQL.

### Validación administrativa y vendedor

| Módulo | Verificaciones aprobadas |
|---|---:|
| Dashboard | 10 |
| Productos | 22 |
| Categorías | 16 |
| Órdenes y comprobantes | 20 |
| Reportes estadísticos | 24 |
| Panel vendedor inicial | 10 |
| Swagger | 9 |
| Versionado REST | 24 |
| Mejoras del vendedor | 26 |
| Regresión funcional final | 24 |
| **Total** | **185** |

Estas verificaciones acumuladas incluyen regresiones y no necesariamente corresponden a casos únicos.

También se realizaron verificaciones del catálogo público, carrito, checkout, autenticación, historial de compras, persistencia y concurrencia.

En una prueba de concurrencia, dos solicitudes intentaron adquirir cinco unidades de un producto con ocho unidades disponibles. Una solicitud obtuvo HTTP 201 y la otra HTTP 409, conservando un stock final de tres unidades.

## 16. Consideraciones y limitaciones

- El sistema utiliza pagos simulados y no realiza cobros reales.
- Los comprobantes generados no constituyen documentos tributarios oficiales.
- El carrito conserva su persistencia mediante LocalStorage.
- El catálogo, las órdenes y el inventario utilizan MySQL.
- La tabla administrativa de usuarios contiene cuentas de demostración y no constituye un módulo de gestión dinámica de usuarios.
- Las órdenes antiguas sin propietario asociado no aparecen en el historial personal de los clientes.
- Ante una respuesta incierta del checkout, se solicita revisar el historial antes de realizar otro intento.
- La prevención de solicitudes simultáneas desde React no constituye un mecanismo de idempotencia en el backend.
- Los reportes por categoría utilizan la clasificación actual de los productos.
- El cierre de sesión revoca el refresh token; los tokens de acceso emitidos pueden conservar su validez hasta expirar.
- En una auditoría anterior se detectaron cuatro vulnerabilidades moderadas en dependencias de desarrollo; la auditoría final excluyó dichas dependencias.
- Swagger está habilitado para la evaluación local; revisar su exposición antes de un despliegue público.
- Se mantienen cinco advertencias del linter relacionadas con Fast Refresh y actualizaciones de estado dentro de efectos de React.
- Los scripts de inicialización de MySQL se ejecutan al crear un volumen nuevo.
- Modificar las credenciales del archivo .env no modifica automáticamente los usuarios existentes en MySQL.
- No ejecutar docker compose down -v si se desea conservar la información almacenada.

## 17. Estado del proyecto

La aplicación integra el frontend React con los microservicios de tienda y autenticación, incorporando persistencia en MySQL, seguridad JWT, compras transaccionales, gestión administrativa y reportes estadísticos.

La implementación cuenta con 277 pruebas automatizadas aprobadas y 185 verificaciones manuales aprobadas acumuladas durante los bloques noveno y décimo.

Proyecto académico desarrollado para la Evaluación Parcial 3 de Desarrollo Fullstack II — Duoc UC.
