// Enrutador principal con páginas diferidas y autorización visual por rol.
import { Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { CargadorPagina } from '@/componentes/comunes/CargadorPagina';
import {
  LayoutPrincipalDiferido,
  PaginaActividadDiferida,
  PaginaConfiguracionDiferida,
  PaginaAreasDiferida,
  PaginaPerfilDiferida,
  PaginaPerfilPublicoDiferida,
  PaginaBandejaDiferida,
  PaginaDetallePeticionDiferida,
  PaginaInicioSesionDiferida,
  PaginaNoEncontradaDiferida,
  PaginaNuevaPeticionDiferida,
  PaginaNotificacionesDiferida,
  PaginaPeticionesDiferida,
  PaginaPrioridadesDiferida,
  PaginaReportesDiferida,
  PaginaRolesDiferida,
  PaginaTableroDiferida,
  PaginaTiposIncidenciaDiferida,
  PaginaUsuariosDiferida,
} from '@/rutas/paginasDiferidas';
import { RutaProtegida } from '@/rutas/RutaProtegida';
import { RutaPublica } from '@/rutas/RutaPublica';

export const enrutador = createBrowserRouter([
  {
    element: <RutaPublica />,
    children: [
      {
        path: '/iniciar-sesion',
        element: (
          <Suspense fallback={<CargadorPagina />}>
            <PaginaInicioSesionDiferida />
          </Suspense>
        ),
      },
    ],
  },
  {
    path: '/',
    element: (
      <Suspense fallback={<CargadorPagina />}>
        <LayoutPrincipalDiferido />
      </Suspense>
    ),
    children: [
      { index: true, element: <Navigate to="/tablero" replace /> },
      {
        path: 'tablero',
        element: (
          <RutaProtegida>
            <PaginaTableroDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'peticiones',
        element: (
          <RutaProtegida>
            <PaginaPeticionesDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'peticiones/nueva',
        element: (
          <RutaProtegida>
            <PaginaNuevaPeticionDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'peticiones/:numero',
        element: (
          <RutaProtegida>
            <PaginaDetallePeticionDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'notificaciones',
        element: (
          <RutaProtegida>
            <PaginaNotificacionesDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'perfil',
        element: (
          <RutaProtegida>
            <PaginaPerfilDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'usuarios/:id/perfil',
        element: (
          <RutaProtegida>
            <PaginaPerfilPublicoDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'bandeja',
        element: (
          <RutaProtegida rolesOAreaOperativa={['ADMIN', 'SUPERVISOR']}>
            <PaginaBandejaDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'reportes',
        element: (
          <RutaProtegida rolesOAreaOperativa={['ADMIN', 'SUPERVISOR']}>
            <PaginaReportesDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'administracion',
        element: (
          <RutaProtegida roles={['ADMIN', 'ADMIN']}>
            <Navigate to="/administracion/usuarios" replace />
          </RutaProtegida>
        ),
      },
      {
        path: 'administracion/usuarios',
        element: (
          <RutaProtegida roles={['ADMIN', 'ADMIN']}>
            <PaginaUsuariosDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'administracion/roles',
        element: (
          <RutaProtegida roles={['ADMIN', 'ADMIN']}>
            <PaginaRolesDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'administracion/areas',
        element: (
          <RutaProtegida roles={['ADMIN', 'ADMIN']}>
            <PaginaAreasDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'administracion/tipos-incidencia',
        element: (
          <RutaProtegida roles={['ADMIN', 'ADMIN']}>
            <PaginaTiposIncidenciaDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'administracion/prioridades',
        element: (
          <RutaProtegida roles={['ADMIN', 'ADMIN']}>
            <PaginaPrioridadesDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'administracion/actividad',
        element: (
          <RutaProtegida roles={['ADMIN', 'ADMIN']}>
            <PaginaActividadDiferida />
          </RutaProtegida>
        ),
      },
      {
        path: 'administracion/configuracion',
        element: (
          <RutaProtegida roles={['ADMIN', 'ADMIN']}>
            <PaginaConfiguracionDiferida />
          </RutaProtegida>
        ),
      },
    ],
  },
  {
    path: '*',
    element: (
      <Suspense fallback={<CargadorPagina />}>
        <PaginaNoEncontradaDiferida />
      </Suspense>
    ),
  },
]);
