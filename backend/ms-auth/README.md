# Microservicio de autenticacion - Relatos & Paginas

## Descripcion

Microservicio responsable de autenticar usuarios, generar y validar
tokens JWT, renovar sesiones y controlar el acceso segun el rol.

Proyecto DSY1104 - Desarrollo Fullstack II - Duoc UC.

## Tecnologias

- Java 17
- Spring Boot 3.5.8
- Spring Security
- Spring Data JPA
- JWT HS256
- BCrypt
- H2 y perfil MySQL
- Swagger / OpenAPI
- JUnit
- React, Jasmine y Karma

## Puertos

- ms-auth: 8086
- ms-tienda: 8085
- Frontend React: 5173

## Ejecucion del backend

Desde backend/ms-auth, configurar las variables de entorno:

    $env:JWT_SECRET = "CLAVE_COMPARTIDA_BASE64"
    $env:DEMO_PASSWORD = "CONTRASENA_DE_PRUEBA"
    .\mvnw.cmd spring-boot:run

La clave JWT debe coincidir entre ambos microservicios.
No almacenar claves reales en GitHub.

## Endpoints REST

Base: http://localhost:8086/api/v1/auth

| Metodo | Endpoint | Funcion |
|---|---|---|
| POST | /login | Autenticar usuario |
| POST | /refresh | Renovar tokens |
| POST | /logout | Revocar refresh token |
| GET | /me | Consultar usuario autenticado |
| GET | /admin | Acceso administrativo |
| GET | /vendedor | Acceso ADMIN o VENDEDOR |

## Roles

- ADMIN: acceso administrativo.
- VENDEDOR: consulta de productos y ordenes.
- CLIENTE: acceso a las funcionalidades de compra.

## Usuarios de demostracion

- admin@ejemplo.cl
- vendedor@ejemplo.cl
- cliente@ejemplo.cl

La contrasena inicial se configura mediante DEMO_PASSWORD.

## Seguridad

- Contrasenas protegidas mediante BCrypt.
- Access token JWT con duracion de 15 minutos.
- Refresh token con duracion de 7 dias.
- Rotacion de refresh tokens.
- Revocacion de refresh token al cerrar sesion.
- Autorizacion mediante roles.
- El access token permanece valido hasta su expiracion.

## Base de datos

El perfil predeterminado utiliza H2 persistente.

Existe un perfil MySQL configurable mediante:

    $env:SPRING_PROFILES_ACTIVE = "mysql"
    $env:DB_URL = "jdbc:mysql://localhost:3306/auth_db"
    $env:DB_USER = "USUARIO_MYSQL"
    $env:DB_PASSWORD = "CONTRASENA_MYSQL"
    .\mvnw.cmd spring-boot:run

La conexion real con MySQL queda pendiente de validacion.

## Swagger

http://localhost:8086/swagger-ui.html

## Integracion React

El frontend implementa:

- Inicio y cierre de sesion real.
- AuthContext.
- Persistencia de sesion mediante localStorage.
- Renovacion automatica de tokens.
- Proteccion de rutas por rol.
- Panel de vendedor de solo consulta.
- Envio del JWT mediante Authorization Bearer.

## Pruebas automatizadas

Backend:

    .\mvnw.cmd clean test

Resultado: 10 pruebas aprobadas.

Frontend, desde la carpeta frontend:

    npm.cmd install
    npm.cmd test
    npm.cmd run dev

Resultado: 41 pruebas aprobadas, incluyendo 8 de autenticacion.

Cobertura de los servicios frontend:

- Sentencias: 69.27%
- Ramas: 64%
- Funciones: 82.22%
- Lineas: 71.06%

## Estado de integracion

- Autenticacion backend: probada.
- Login real desde React: probado con vendedor.
- Panel vendedor: implementado y compilado.
- Consulta real a ms-tienda: pendiente de prueba conjunta.
- Seguridad JWT en ms-tienda: pendiente de confirmacion.
- Validacion manual completa de roles: pendiente.
- Conexion MySQL: pendiente de validacion.

## Consideraciones

La configuracion corresponde a un entorno academico local.
Antes de desplegar en produccion se deben renovar los secretos
expuestos durante el desarrollo y reforzar el almacenamiento
de tokens y la gestion de sesiones.
