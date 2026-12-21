// Proveedor de contexto de autenticación que gestiona la sesión en memoria y eventos de expiración.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { entorno } from '@/configuracion/entorno';
import { clienteConsultas } from '@/configuracion/clienteConsultas';
import {
  ContextoAutenticacion,
  type ValorContextoAutenticacion,
} from '@/contextos/contextoAutenticacionInstancia';
import {
  cerrarSesion as cerrarSesionServicio,
  iniciarSesion as iniciarSesionServicio,
  renovarSesion,
} from '@/servicios/autenticacionServicio';
import type {
  CredencialesInicioSesion,
  EstadoAutenticacion,
  NombreRol,
  Usuario,
} from '@/tipos/autenticacion';

interface PropiedadesProveedorAutenticacion {
  children: ReactNode;
}

export function ProveedorAutenticacion({ children }: PropiedadesProveedorAutenticacion) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [estado, setEstado] = useState<EstadoAutenticacion>('verificando');
  const estadoRef = useRef<EstadoAutenticacion>('verificando');

  useEffect(() => {
    estadoRef.current = estado;
  }, [estado]);

  useEffect(() => {
    let activo = true;

    async function restaurarSesion() {
      try {
        const usuarioActual = await renovarSesion();
        if (!activo) return;

        if (usuarioActual) {
          setUsuario(usuarioActual);
          setEstado('autenticado');
        } else {
          setUsuario(null);
          setEstado('anonimo');
        }
      } catch {
        if (!activo) return;
        setUsuario(null);
        setEstado('anonimo');
      }
    }

    void restaurarSesion();

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    function manejarSesionExpirada() {
      const estabaAutenticado = estadoRef.current === 'autenticado';
      clienteConsultas.clear();
      setUsuario(null);
      setEstado('anonimo');

      // Evita mostrar el aviso durante la verificación inicial de visitantes anónimos.
      if (estabaAutenticado) {
        toast.error('Tu sesión ha expirado. Inicia sesión nuevamente.');
      }
    }

    window.addEventListener('sesion-expirada', manejarSesionExpirada);
    return () => {
      window.removeEventListener('sesion-expirada', manejarSesionExpirada);
    };
  }, []);

  const iniciarSesion = useCallback(async (credenciales: CredencialesInicioSesion) => {
    const usuarioAutenticado = await iniciarSesionServicio(credenciales);
    setUsuario(usuarioAutenticado);
    setEstado('autenticado');
  }, []);

  const cerrarSesion = useCallback(async () => {
    try {
      if (usuario && import.meta.env.DEV && entorno.usarSimulacion) {
        const actividad = await import('@/servicios/simulacion/actividadSimulada');
        actividad.registrarActividad({
          usuarioId: usuario.id,
          accion: 'CIERRE_SESION',
          detalle: 'Cierre de sesión.',
          entidad: 'autenticación',
          entidadId: usuario.id,
        });
      }
      await cerrarSesionServicio();
    } finally {
      clienteConsultas.clear();
      setUsuario(null);
      setEstado('anonimo');
    }
  }, [usuario]);

  const actualizarUsuario = useCallback((usuarioActualizado: Usuario) => {
    setUsuario(usuarioActualizado);
  }, []);

  const tieneRol = useCallback(
    (...roles: NombreRol[]) => {
      // Solo controla qué se muestra en pantalla; los permisos reales los valida el backend.
      return usuario !== null && roles.includes(usuario.rol.nombre);
    },
    [usuario],
  );

  const valor = useMemo<ValorContextoAutenticacion>(
    () => ({
      usuario,
      estado,
      iniciarSesion,
      cerrarSesion,
      actualizarUsuario,
      tieneRol,
    }),
    [usuario, estado, iniciarSesion, cerrarSesion, actualizarUsuario, tieneRol],
  );

  return <ContextoAutenticacion.Provider value={valor}>{children}</ContextoAutenticacion.Provider>;
}
