<!-- Define las convenciones de desarrollo del frontend. -->
# Convenciones del Frontend — Help Desk

Este documento define las reglas de arquitectura, estilo, accesibilidad y seguridad que deben seguirse en todo el desarrollo del cliente web de **Help Desk** (empresa, ).

## 1. Idioma y nomenclatura

- Carpetas, archivos, funciones, variables, parámetros y tipos en **ESPAÑOL**.
- **Excepciones permitidas:** términos estándar (`hooks`, `ui`, `assets`, `public`, `index`, `main`, `App`), nombres propios de librerías y el prefijo `use` en hooks personalizados.
- **Componentes:** `PascalCase` tanto para el nombre del componente como para el archivo (ejemplo: `PaginaInicioSesion.tsx`).
- **Funciones y variables:** `camelCase` (ejemplo: `iniciarSesion`, `listaIncidencias`).
- **Constantes globales:** `MAYUSCULAS_CON_GUION_BAJO` (ejemplo: `TIEMPO_ESPERA_HTTP_MS`).
- **Hooks personalizados:** prefijo `use` obligatorio seguido de `PascalCase` en español (ejemplo: `useAutenticacion.ts`).

## 2. Estructura de archivos y TypeScript

- **Un componente por archivo.** (Excepción: componentes base generados por `shadcn/ui` en `src/componentes/ui/`).
- **Exportaciones nombradas** (`export function MiComponente() {}`) en lugar de `export default`, salvo archivos de configuración que lo requieran (`vite.config.ts`, `tailwind.config.js`, `eslint.config.js`).
- **Prohibido usar `any`.** Utilizar tipos estrictos, `unknown` con validación (`zod`) o genéricos.
- Cada archivo nuevo o modificado debe incluir un **comentario inicial de una línea** indicando su propósito.
- Los comentarios internos deben ser breves, en español y explicar el **porqué** de una decisión, no repetir lo que el código hace literalmente.

## 3. Diseño visual y experiencia de usuario

- Librería base: **shadcn/ui + Radix UI** sobre Tailwind CSS 3.4.
- Paleta estrictamente **blanco y negro (escala de grises)** basada en el tema `neutral`. El color destructivo se reserva exclusivamente para errores.
- Estética **profesional e de empresa**: sin degradados de colores, sin emojis, sin easter eggs ni textos informales.
- Tipografía principal: **Inter Variable** (`@fontsource-variable/inter`).
- Diseño **responsivo obligatorio** con enfoque *mobile first* usando los breakpoints estándar (`sm`, `md`, `lg`, `xl`).

## 4. Accesibilidad

- Todo campo de formulario debe contar con su `label` asociado (`htmlFor` / `FormLabel`).
- Los campos con error de validación deben exponer `aria-invalid` y `aria-describedby` apuntando al mensaje de error.
- Mantener **foco visible** (`focus-visible`) en todos los controles interactivos.
- Garantizar **navegación completa con teclado** (Tab, Enter, Escape, flechas cuando aplique en menús o tooltips).

## 5. Seguridad

- **Prohibido usar `dangerouslySetInnerHTML`.**
- **No guardar tokens, sesiones ni datos sensibles en `localStorage` o `sessionStorage`.** La autenticación se gestiona mediante cookies seguras emitidas por el backend.
- Única excepción documentada: almacenTokens.ts guarda temporalmente el refreshToken en sessionStorage.
- **No colocar secretos, llaves privadas ni credenciales en variables `VITE_*`**, ya que se incrustan en el bundle público.
- **No imprimir datos sensibles** (contraseñas, tokens, información personal completa) en `console.*`. En compilación de producción se eliminan `console` y `debugger`.

## 6. Comunicación con el backend

- Toda llamada HTTP debe pasar obligatoriamente por `src/servicios/clienteHttp.ts`.
- Todas las rutas/endpoints de la API se centralizan en `src/configuracion/endpoints.ts`.
- Las respuestas simuladas solo para desarrollo se ubican en `src/servicios/simulacion/` y se activan mediante `VITE_USAR_SIMULACION`.

## 7. Control de versiones

- Los mensajes de commit siguen **Conventional Commits en español** usando los prefijos:
  - `feat:` nueva funcionalidad
  - `fix:` corrección de error
  - `chore:` tareas de mantenimiento o configuración
  - `docs:` documentación
  - `refactor:` refactorización sin cambio de comportamiento

