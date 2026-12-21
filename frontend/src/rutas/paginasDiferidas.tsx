// Cargas diferidas de las páginas para mantener ligero el primer acceso al sistema.
import { lazy } from 'react';

export const LayoutPrincipalDiferido = lazy(async () => {
  const { LayoutPrincipal } = await import('@/componentes/layout/LayoutPrincipal');
  return { default: LayoutPrincipal };
});

export const PaginaInicioSesionDiferida = lazy(async () => {
  const { PaginaInicioSesion } = await import('@/paginas/InicioSesion/PaginaInicioSesion');
  return { default: PaginaInicioSesion };
});

export const PaginaNoEncontradaDiferida = lazy(async () => {
  const { PaginaNoEncontrada } = await import('@/paginas/NoEncontrada/PaginaNoEncontrada');
  return { default: PaginaNoEncontrada };
});

export const PaginaNotificacionesDiferida = lazy(async () => {
  const { PaginaNotificaciones } = await import('@/paginas/Notificaciones/PaginaNotificaciones');
  return { default: PaginaNotificaciones };
});

export const PaginaTableroDiferida = lazy(async () => {
  const { PaginaTablero } = await import('@/paginas/Tablero/PaginaTablero');
  return { default: PaginaTablero };
});

export const PaginaPeticionesDiferida = lazy(async () => {
  const { PaginaMisPeticiones } = await import('@/paginas/Peticiones/PaginaMisPeticiones');
  return { default: PaginaMisPeticiones };
});

export const PaginaNuevaPeticionDiferida = lazy(async () => {
  const { PaginaNuevaPeticion } = await import('@/paginas/Peticiones/PaginaNuevaPeticion');
  return { default: PaginaNuevaPeticion };
});

export const PaginaDetallePeticionDiferida = lazy(async () => {
  const { PaginaDetallePeticionRuta } =
    await import('@/paginas/Peticiones/PaginaDetallePeticionRuta');
  return { default: PaginaDetallePeticionRuta };
});

export const PaginaBandejaDiferida = lazy(async () => {
  const { PaginaBandeja } = await import('@/paginas/Bandeja/PaginaBandeja');
  return { default: PaginaBandeja };
});

export const PaginaReportesDiferida = lazy(async () => {
  const { PaginaReportes } = await import('@/paginas/Reportes/PaginaReportes');
  return { default: PaginaReportes };
});

export const PaginaUsuariosDiferida = lazy(async () => {
  const { PaginaUsuarios } = await import('@/paginas/Administracion/Usuarios/PaginaUsuarios');
  return { default: PaginaUsuarios };
});

export const PaginaRolesDiferida = lazy(async () => {
  const { PaginaRoles } = await import('@/paginas/Administracion/Roles/PaginaRoles');
  return { default: PaginaRoles };
});

export const PaginaAreasDiferida = lazy(async () => {
  const { PaginaAreas } = await import('@/paginas/Administracion/Areas/PaginaAreas');
  return { default: PaginaAreas };
});

export const PaginaTiposIncidenciaDiferida = lazy(async () => {
  const { PaginaTiposIncidencia } =
    await import('@/paginas/Administracion/TiposIncidencia/PaginaTiposIncidencia');
  return { default: PaginaTiposIncidencia };
});

export const PaginaPrioridadesDiferida = lazy(async () => {
  const { PaginaPrioridades } =
    await import('@/paginas/Administracion/Prioridades/PaginaPrioridades');
  return { default: PaginaPrioridades };
});

export const PaginaPerfilDiferida = lazy(async () => {
  const { PaginaPerfil } = await import('@/paginas/Perfil/PaginaPerfil');
  return { default: PaginaPerfil };
});

export const PaginaPerfilPublicoDiferida = lazy(async () => {
  const { PaginaPerfilPublico } = await import('@/paginas/Perfil/PaginaPerfilPublico');
  return { default: PaginaPerfilPublico };
});

export const PaginaActividadDiferida = lazy(async () => {
  const { PaginaActividad } = await import('@/paginas/Administracion/Actividad/PaginaActividad');
  return { default: PaginaActividad };
});

export const PaginaConfiguracionDiferida = lazy(async () => {
  const { PaginaConfiguracion } =
    await import('@/paginas/Administracion/Configuracion/PaginaConfiguracion');
  return { default: PaginaConfiguracion };
});
