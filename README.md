# Kanban

Tablero Kanban full stack inspirado en Trello. Cada usuario se registra, crea sus propios tableros con columnas y tarjetas, y las reorganiza con **arrastrar y soltar**. Backend REST con **Spring Boot** y autenticación **JWT**, frontend en **Angular**, base de datos **PostgreSQL** y todo empaquetado con **Docker Compose**.

![Vista del tablero Kanban](docs/images/tablero.png)

## Prueba rápida

Solo necesitas [Docker Desktop](https://www.docker.com/products/docker-desktop/):

```bash
git clone https://github.com/t0balbetan/Kanban.git
cd Kanban
docker compose up --build
```

La primera vez tarda unos minutos porque compila el backend y el frontend. Después abre **http://localhost:4200** e inicia sesión con la cuenta de demostración:

| Campo      | Valor             |
| ---------- | ----------------- |
| Email      | `demo@kanban.dev` |
| Contraseña | `demo12345`       |

Ya trae un tablero de ejemplo con columnas y tarjetas listas para arrastrar. También puedes registrar tu propia cuenta.

Para detener todo: `Ctrl + C`, y `docker compose down` para eliminar los contenedores (agrega `-v` si quieres borrar también los datos).

## Funcionalidades

- Registro e inicio de sesión con contraseñas cifradas (BCrypt) y sesión mediante token JWT.
- Tableros: crear, renombrar y eliminar.
- Columnas: crear, renombrar y eliminar dentro de cada tablero.
- Tarjetas: crear, editar (título, descripción y fecha límite) y eliminar.
- **Arrastrar y soltar** tarjetas para reordenarlas o moverlas entre columnas; el orden se guarda en el servidor.
- Cada usuario ve y modifica únicamente sus propios datos.
- Rutas protegidas en el frontend y cierre de sesión automático si el token expira.
- Documentación interactiva de la API con Swagger UI.

## Capturas

| Inicio de sesión | Mis tableros |
| :---: | :---: |
| ![Inicio de sesión](docs/images/login.png) | ![Lista de tableros](docs/images/tableros.png) |

| Edición de una tarjeta | Documentación de la API |
| :---: | :---: |
| ![Diálogo de tarjeta](docs/images/tarjeta.png) | ![Swagger UI](docs/images/swagger.png) |

## Tecnologías

| Capa | Tecnologías |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Spring Web MVC, Spring Data JPA (Hibernate), Spring Security con JWT (HS256), Bean Validation, Lombok |
| Frontend | Angular 22 (componentes standalone, signals, formularios reactivos, interceptor y guard funcionales), Angular CDK (drag and drop), SCSS |
| Base de datos | PostgreSQL 16 |
| Documentación | springdoc-openapi (Swagger UI) |
| Pruebas | JUnit, Mockito, MockMvc, H2 en memoria |
| Infraestructura | Docker, Docker Compose, nginx |

## Cómo ejecutarlo en modo desarrollo

Requisitos: Java 21, Node.js, Angular CLI y Docker.

```bash
# 1. Base de datos (PostgreSQL en Docker)
cd backend
docker compose up -d

# 2. Backend (http://localhost:8080)
./mvnw spring-boot:run        # en Windows PowerShell: .\mvnw spring-boot:run

# 3. Frontend (http://localhost:4200), en otra terminal
cd frontend
npm install
ng serve
```

Si quieres crear la cuenta de demostración también en este modo, define la variable `APP_DEMO_DATA_ENABLED=true` antes de arrancar el backend.

No ejecutes a la vez el modo desarrollo y el Compose completo: usan los mismos puertos (4200 y 8080).

## Pruebas

```bash
cd backend
./mvnw test
```

Son 20 pruebas entre unitarias (lógica de tarjetas y autenticación, con Mockito) y de integración (API completa con MockMvc). Usan una base H2 en memoria, así que **no necesitan Docker ni tocan la base de desarrollo**.

Qué cubren:

- Reordenamiento al mover y borrar tarjetas, incluyendo mover entre columnas y posiciones fuera de rango.
- Registro y login: contraseña cifrada, email repetido, credenciales incorrectas.
- Seguridad: rutas sin token, token inválido y **aislamiento entre usuarios** (un usuario no puede leer, modificar ni borrar los datos de otro).
- Formato uniforme de los errores de la API.

## Configuración

El backend lee estas variables de entorno (en el Compose ya tienen valores de desarrollo):

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | URL JDBC de PostgreSQL | `jdbc:postgresql://localhost:5432/kanban` |
| `SPRING_DATASOURCE_USERNAME` | Usuario de la base | `kanban` |
| `SPRING_DATASOURCE_PASSWORD` | Contraseña de la base | `kanban` |
| `JWT_SECRET` | Clave para firmar los tokens (mínimo 32 caracteres) | clave de desarrollo |
| `APP_CORS_ALLOWED_ORIGINS` | Origen permitido para el frontend | `http://localhost:4200` |
| `APP_DEMO_DATA_ENABLED` | Crea la cuenta y el tablero de demostración | `false` |

> En un despliegue real hay que definir un `JWT_SECRET` propio y no versionarlo.

## API

La documentación interactiva está en **http://localhost:8080/swagger-ui.html** (y la especificación OpenAPI en `/v3/api-docs`). Todos los endpoints, salvo registro y login, requieren el header `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/auth/register` | Crear una cuenta |
| POST | `/auth/login` | Iniciar sesión y obtener el token |
| GET | `/auth/me` | Datos del usuario autenticado |
| GET, POST | `/boards` | Listar o crear tableros |
| GET, PUT, DELETE | `/boards/{id}` | Ver, renombrar o eliminar un tablero |
| GET, POST | `/boards/{boardId}/columns` | Listar o crear columnas |
| PUT, DELETE | `/columns/{id}` | Renombrar o eliminar una columna |
| GET, POST | `/columns/{columnId}/cards` | Listar o crear tarjetas |
| PUT, DELETE | `/cards/{id}` | Editar o eliminar una tarjeta |
| PATCH | `/cards/{id}/move` | Mover una tarjeta (columna y posición destino) |

Los errores tienen siempre el mismo formato:

```json
{
  "timestamp": "2026-12-26T21:05:30Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Datos inválidos",
  "fieldErrors": { "name": "no debe estar vacío" }
}
```

## Estructura del proyecto

```
Kanban
├── backend                  API REST (Spring Boot)
│   └── src/main/java/com/example/kanban
│       ├── auth             registro, login y generación de tokens
│       ├── board            tableros
│       ├── column           columnas
│       ├── card             tarjetas y lógica de mover y reordenar
│       ├── user             usuarios
│       ├── config           seguridad, JWT, CORS, OpenAPI y datos de demostración
│       └── common           manejo global de errores
├── frontend                 Aplicación Angular
│   └── src/app
│       ├── auth             pantallas de login y registro
│       ├── boards           lista de tableros y vista Kanban
│       └── core             servicios, interceptor, guard y modelos
├── docs/images              capturas del README
└── docker-compose.yml       levanta base de datos, backend y frontend
```

## Decisiones técnicas

- **Aislamiento por usuario.** Cada consulta filtra por el dueño, que se obtiene del token y no de parámetros de la petición. Si alguien pide un recurso ajeno, la API responde `404` en lugar de `403`, para no revelar que existe.
- **Autenticación sin estado.** JWT firmado con HS256 y expiración de 60 minutos; las contraseñas se guardan con BCrypt y nunca se devuelven en las respuestas.
- **Orden de las tarjetas.** Cada tarjeta guarda su posición dentro de la columna. Al mover o borrar, se renumeran las posiciones afectadas para que nunca queden huecos, todo dentro de una transacción.
- **Actualización optimista en el frontend.** Al soltar una tarjeta la pantalla cambia al instante y la petición se envía después; si el servidor falla, la tarjeta vuelve a su lugar y se vuelve a sincronizar el tablero.
- **DTOs en lugar de entidades.** La API nunca expone las entidades JPA, lo que evita filtrar datos sensibles y problemas con relaciones circulares.
- **Errores uniformes.** Un manejador global convierte validaciones, recursos no encontrados y fallos inesperados en un mismo formato JSON.
- **Límite conocido.** El token se guarda en `localStorage`, que es simple pero vulnerable a XSS. Para producción sería preferible usar cookies `httpOnly` con un refresh token.

## Próximos pasos

- Despliegue en línea.
- Reordenar columnas arrastrándolas.
- Diseño responsive y soporte táctil.
- Pruebas del frontend e integración continua con GitHub Actions.

## Autor

**Cristóbal Betancurt** · [GitHub](https://github.com/t0balbetan) · [LinkedIn](https://www.linkedin.com/in/tobalbetan)
