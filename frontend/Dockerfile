# Imagen multietapa para compilar el cliente web y servirlo con Nginx sin privilegios de root.

# Etapa de compilación: instala dependencias exactas y genera el bundle de producción.
FROM node:20-alpine AS compilacion
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_URL_API=/api/v1
ARG VITE_USAR_SIMULACION=false
ENV VITE_URL_API=${VITE_URL_API}
ENV VITE_USAR_SIMULACION=${VITE_USAR_SIMULACION}

RUN npm run build

# Etapa de producción: sirve los archivos estáticos en el puerto 8080 con usuario sin privilegios.
FROM nginxinc/nginx-unprivileged:1.27-alpine AS produccion

COPY --from=compilacion /app/dist /usr/share/nginx/html
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/cabeceras-seguridad.conf /etc/nginx/snippets/cabeceras-seguridad.conf

ENV URL_BACKEND=http://backend:8080
ENV RESOLVEDOR_DNS=127.0.0.11

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/salud || exit 1

