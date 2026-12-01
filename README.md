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

### Pruebas automatizadas

Las pruebas utilizan JUnit 5 y Mockito para verificar la lógica de negocio de los servicios.

| Clase | Pruebas aprobadas |
|---|---:|
| CategoriaServiceTest | 7 |
| ProductoServiceTest | 8 |
| MsTiendaApplicationTests | 1 |
| **Total** | **16** |

Para ejecutar todas las pruebas desde `backend/ms-tienda`:

```powershell
.\mvnw.cmd test
```

MySQL debe estar disponible y la variable `TIENDA_DB_PASSWORD` debe estar configurada para ejecutar la prueba de contexto de Spring Boot.

Para ejecutar únicamente las pruebas unitarias:

```powershell
.\mvnw.cmd "-Dtest=CategoriaServiceTest,ProductoServiceTest" test
```

**Último resultado:** 16 pruebas ejecutadas, 0 fallos, 0 errores y 0 pruebas omitidas.

### Estado de seguridad

Actualmente los endpoints se encuentran disponibles para pruebas locales de desarrollo. La autenticación JWT y la autorización por roles se incorporarán durante la integración con `ms-auth`.