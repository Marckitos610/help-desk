// Conserva la foto y portada de perfil en memoria durante la sesión autenticada.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ContextoApariencia } from '@/contextos/aparienciaContexto';
import {
  guardarAparienciaPerfil,
  limpiarAparienciaPerfil,
  obtenerAparienciaPerfil,
} from '@/servicios/aparienciaMemoria';
import {
  eliminarFotoPersistida,
  eliminarPortadaPersistida,
  guardarEstiloPortadaPersistido,
  guardarFotoPersistida,
  guardarPortadaPersistida,
  obtenerAparienciaPersistida,
  obtenerFotoPersistida,
  obtenerPortadaPersistida,
  usaSimulacionApariencia,
} from '@/servicios/aparienciaPerfilServicio';

const PORTADA_PREDETERMINADA = 'bg-gradient-to-r from-primary to-primary/60';

export function ProveedorApariencia({
  children,
  usuarioId,
}: {
  children: ReactNode;
  usuarioId: number;
}) {
  const [apariencia, setApariencia] = useState(() => obtenerAparienciaPerfil(usuarioId));
  const { foto, portada } = apariencia;

  useEffect(() => {
    let activo = true;
    const urls: string[] = [];
    if (usuarioId <= 0 || usaSimulacionApariencia()) {
      return () => limpiarAparienciaPerfil(usuarioId);
    }

    async function cargarApariencia() {
      try {
        const persistida = await obtenerAparienciaPersistida();
        const [archivoFoto, archivoPortada] = await Promise.all([
          persistida.fotoDisponible ? obtenerFotoPersistida() : Promise.resolve(null),
          persistida.portadaComoArchivo ? obtenerPortadaPersistida() : Promise.resolve(null),
        ]);
        if (!activo) return;
        const fotoCargada = archivoFoto ? URL.createObjectURL(archivoFoto) : null;
        const portadaCargada = archivoPortada
          ? URL.createObjectURL(archivoPortada)
          : persistida.portadaEstilo || PORTADA_PREDETERMINADA;
        if (fotoCargada) urls.push(fotoCargada);
        if (archivoPortada && typeof portadaCargada === 'string' && portadaCargada.startsWith('blob:'))
          urls.push(portadaCargada);
        const siguiente = { foto: fotoCargada, portada: portadaCargada };
        setApariencia(siguiente);
        guardarAparienciaPerfil(usuarioId, siguiente);
      } catch {
        if (activo) toast.error('No se pudo cargar la foto o portada guardada.');
      }
    }

    void cargarApariencia();
    return () => {
      activo = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
      limpiarAparienciaPerfil(usuarioId);
    };
  }, [usuarioId]);

  const actualizarFoto = useCallback(
    async (archivo: File | null) => {
      if (!usaSimulacionApariencia()) {
        try {
          if (archivo) await guardarFotoPersistida(archivo);
          else await eliminarFotoPersistida();
        } catch {
          toast.error('No se pudo guardar la foto de perfil.');
          return;
        }
      }
      if (foto?.startsWith('blob:')) URL.revokeObjectURL(foto);
      const siguiente = archivo
        ? URL.createObjectURL(usaSimulacionApariencia() ? archivo : await obtenerFotoPersistida())
        : null;
      const actualizada = { foto: siguiente, portada };
      setApariencia(actualizada);
      guardarAparienciaPerfil(usuarioId, actualizada);
      if (!usaSimulacionApariencia()) toast.success(archivo ? 'Foto guardada.' : 'Foto eliminada.');
    },
    [foto, portada, usuarioId],
  );

  const actualizarPortada = useCallback(
    async (valor: string | File) => {
      if (!usaSimulacionApariencia()) {
        try {
          if (valor instanceof File) await guardarPortadaPersistida(valor);
          else if (valor.startsWith('blob:')) {
            toast.error('Selecciona de nuevo la imagen de portada para guardarla.');
            return;
          } else if (valor === '') await eliminarPortadaPersistida();
          else await guardarEstiloPortadaPersistido(valor);
        } catch {
          toast.error('No se pudo guardar la portada del perfil.');
          return;
        }
      }
      if (portada.startsWith('blob:')) URL.revokeObjectURL(portada);
      const portadaSiguiente =
        valor instanceof File
          ? URL.createObjectURL(usaSimulacionApariencia() ? valor : await obtenerPortadaPersistida())
          : valor;
      const actualizada = { foto, portada: portadaSiguiente };
      setApariencia(actualizada);
      guardarAparienciaPerfil(usuarioId, actualizada);
      if (!usaSimulacionApariencia()) toast.success('Portada guardada.');
    },
    [foto, portada, usuarioId],
  );

  const valor = useMemo(
    () => ({ foto, portada, actualizarFoto, actualizarPortada }),
    [foto, portada, actualizarFoto, actualizarPortada],
  );
  return <ContextoApariencia.Provider value={valor}>{children}</ContextoApariencia.Provider>;
}
