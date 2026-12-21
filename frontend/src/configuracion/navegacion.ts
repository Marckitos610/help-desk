// Definición tipada de la navegación visible según el perfil autenticado.
import type { LucideIcon } from 'lucide-react';
import {
  Building2,
  ChartColumn,
  ClipboardList,
  Gauge,
  Inbox,
  LayoutDashboard,
  ListChecks,
  SquarePen,
  Settings2,
  Shield,
  Tags,
  Users,
} from 'lucide-react';
import type { Usuario } from '@/tipos/autenticacion';
import { esRolAdministrador } from '@/utilidades/roles';

export interface OpcionNavegacion {
  etiqueta: string;
  ruta: string;
  icono: LucideIcon;
  visible: (usuario: Usuario) => boolean;
}

export interface GrupoNavegacion {
  etiqueta: string;
  elementos: OpcionNavegacion[];
}

// Solo controla qué se muestra; los permisos reales los valida el backend (403).
export const NAVEGACION: GrupoNavegacion[] = [
  {
    etiqueta: 'General',
    elementos: [
      { etiqueta: 'Tablero', ruta: '/tablero', icono: LayoutDashboard, visible: () => true },
      {
        etiqueta: 'Nueva petición',
        ruta: '/peticiones/nueva',
        icono: SquarePen,
        visible: () => true,
      },
      { etiqueta: 'Mis peticiones', ruta: '/peticiones', icono: Inbox, visible: () => true },
    ],
  },
  {
    etiqueta: 'Atención',
    elementos: [
      {
        etiqueta: 'Bandeja del área',
        ruta: '/bandeja',
        icono: ListChecks,
        visible: (usuario) => usuario.rol.esAreaOperativa || usuario.rol.alcanceGlobal,
      },
    ],
  },
  {
    etiqueta: 'Gestión',
    elementos: [
      {
        etiqueta: 'Reportes',
        ruta: '/reportes',
        icono: ChartColumn,
        // Pendiente de confirmar con backend: los operativos consultan únicamente su área.
        visible: (usuario) => usuario.rol.esAreaOperativa || usuario.rol.alcanceGlobal,
      },
    ],
  },
  {
    etiqueta: 'Administración',
    elementos: [
      {
        etiqueta: 'Usuarios',
        ruta: '/administracion/usuarios',
        icono: Users,
        visible: (usuario) => esRolAdministrador(usuario.rol.nombre),
      },
      {
        etiqueta: 'Roles',
        ruta: '/administracion/roles',
        icono: Shield,
        visible: (usuario) => esRolAdministrador(usuario.rol.nombre),
      },
      {
        etiqueta: 'Áreas',
        ruta: '/administracion/areas',
        icono: Building2,
        visible: (usuario) => esRolAdministrador(usuario.rol.nombre),
      },
      {
        etiqueta: 'Tipos de incidencia',
        ruta: '/administracion/tipos-incidencia',
        icono: Tags,
        visible: (usuario) => esRolAdministrador(usuario.rol.nombre),
      },
      {
        etiqueta: 'Prioridades',
        ruta: '/administracion/prioridades',
        icono: Gauge,
        visible: (usuario) => esRolAdministrador(usuario.rol.nombre),
      },
      {
        etiqueta: 'Actividad',
        ruta: '/administracion/actividad',
        icono: ClipboardList,
        visible: (usuario) => esRolAdministrador(usuario.rol.nombre),
      },
      {
        etiqueta: 'Configuración',
        ruta: '/administracion/configuracion',
        icono: Settings2,
        visible: (usuario) => esRolAdministrador(usuario.rol.nombre),
      },
    ],
  },
];

export const ETIQUETAS_RUTA: Record<string, string[]> = {
  '/tablero': ['Tablero'],
  '/notificaciones': ['Notificaciones'],
  '/perfil': ['Mi perfil'],
  '/peticiones': ['Peticiones', 'Mis peticiones'],
  '/peticiones/nueva': ['Peticiones', 'Nueva petición'],
  '/bandeja': ['Atención', 'Bandeja del área'],
  '/reportes': ['Gestión', 'Reportes'],
  '/administracion/usuarios': ['Administración', 'Usuarios'],
  '/administracion/roles': ['Administración', 'Roles'],
  '/administracion/areas': ['Administración', 'Áreas'],
  '/administracion/tipos-incidencia': ['Administración', 'Tipos de incidencia'],
  '/administracion/prioridades': ['Administración', 'Prioridades'],
  '/administracion/actividad': ['Administración', 'Actividad'],
  '/administracion/configuracion': ['Administración', 'Configuración'],
};
