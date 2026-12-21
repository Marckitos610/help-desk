# Help Desk

Sistema de gestión de tickets de soporte técnico para una empresa. Permite registrar y dar seguimiento a solicitudes, asignarlas a áreas y responsables, administrar prioridades y revisar indicadores de atención.

Esta entrega es una adaptación académica de un sistema existente. Para esta versión se sustituyeron la identidad visual, la información contextual y los datos de demostración.

## Tecnologías

- Java 21, Spring Boot y PostgreSQL 16
- React, TypeScript y Vite
- Docker Compose para levantar la aplicación y la base de datos

## Requisitos

- Docker Desktop con Docker Compose
- Para ejecutar el frontend fuera de Docker: Node.js y npm

## Iniciar con Docker

Desde la raíz del proyecto:

```bash
docker compose up -d --build
```

Abre `http://localhost:5173` para usar la aplicación. La API está disponible en `http://localhost:8080/api/v1`; su documentación OpenAPI se publica en `http://localhost:8080/swagger-ui.html`.

Para detener los contenedores:

```bash
docker compose down
```

## Iniciar en desarrollo

Primero levanta PostgreSQL con Docker:

```bash
docker compose up -d db
```

En una terminal, inicia el backend:

```bash
cd backend
./mvnw spring-boot:run
```

En otra terminal, instala dependencias y ejecuta el frontend:

```bash
cd frontend
npm install
npm run dev
```

En Windows se puede usar `mvnw.cmd` en lugar de `./mvnw`.

## Datos de demostración

Las migraciones crean las áreas Sistemas, Recursos Humanos, Mantenimiento y Administración, con cuentas ficticias bajo el dominio `helpdesk.com`. Las cuentas semilla del backend comparten la contraseña `password`. En modo de simulación del frontend, las cuentas usan `Prueba1234`.

## Variables de entorno

Los valores de ejemplo están en `frontend/.env.example`. No contiene credenciales reales. Docker Compose define valores locales de desarrollo para la base de datos; cámbialos antes de cualquier despliegue.

## Pruebas del backend

```bash
cd backend
./mvnw test
```
