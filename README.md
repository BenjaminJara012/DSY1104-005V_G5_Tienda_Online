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