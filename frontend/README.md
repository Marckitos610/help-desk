<!-- Documentación de las cuentas de prueba disponibles en la simulación. -->
# Cuentas de simulación

Las cuentas de desarrollo comparten la contraseña temporal `Prueba1234` y pertenecen al rol Sistemas del área Sistemas:

- Alex Rivera Vega — `alex.rivera@helpdesk.com`
- Samuel Ortiz Luna — `samuel.ortiz@helpdesk.com`
- Paula Mendez Cruz — `paula.mendez@helpdesk.com`

La contraseña solo se declara en la simulación y no forma parte de la compilación de producción.

## Contratos pendientes

- `PUT /usuarios/me` acepta el campo `descripcion` (`string | null`) junto con los datos de perfil ya enviados.
- `GET /usuarios/{id}/perfil-publico` devuelve �nicamente los datos definidos para el perfil p�blico.
- `GET /busqueda?q=&limite=5` devuelve los grupos `peticiones`, `areas` y `personas`, con un m�ximo de cinco resultados por grupo y los permisos aplicados por backend.
