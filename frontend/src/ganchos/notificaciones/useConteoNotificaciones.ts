// Conteo de notificaciones, avisos de nuevas entradas y polling exclusivo de desarrollo.
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useNavigate } from 'react-router';
import { claves } from '@/configuracion/clavesConsulta';
import { entorno } from '@/configuracion/entorno';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { normalizarError } from '@/servicios/clienteHttp';
import { obtenerConteo } from '@/servicios/notificaciones/notificacionesServicio';

export function useConteoNotificaciones() {
  const { estado, usuario } = useAutenticacion();
  const navegar = useNavigate();
  const cliente = useQueryClient();
  const [mensajeAnuncio, setMensajeAnuncio] = useState('');
  const conteoAnterior = useRef<number | null>(null);
  const sesionActiva = estado === 'autenticado';
  const consulta = useQuery({
    queryKey: claves.notificaciones.conteo(),
    queryFn: obtenerConteo,
    enabled: sesionActiva,
    // Se puede sustituir por SSE o WebSocket sin cambiar la interfaz.
    refetchInterval: sesionActiva ? 60_000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: (intentos, error) => {
      let estadoError: number | undefined;
      if (axios.isAxiosError(error)) {
        estadoError = error.response?.status;
      } else if (
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        typeof error.status === 'number'
      ) {
        estadoError = error.status;
      }
      if (estadoError !== undefined && estadoError >= 400 && estadoError < 500) {
        return false;
      }
      return intentos < 1;
    },
  });

  useEffect(() => {
    if (!sesionActiva || consulta.data === undefined) {
      conteoAnterior.current = null;
      return;
    }

    const anterior = conteoAnterior.current;
    conteoAnterior.current = consulta.data;
    if (anterior === null || consulta.data <= anterior) {
      return;
    }

    const nuevas = consulta.data - anterior;
    const mensaje =
      nuevas === 1 ? 'Tienes una notificación nueva' : `Tienes ${nuevas} notificaciones nuevas`;
    setMensajeAnuncio(mensaje);
    toast(mensaje, {
      action: {
        label: 'Ver',
        onClick: () => navegar('/notificaciones'),
      },
    });
  }, [consulta.data, navegar, sesionActiva]);

  useEffect(() => {
    if (!mensajeAnuncio) {
      return;
    }
    const temporizador = window.setTimeout(() => setMensajeAnuncio(''), 5000);
    return () => window.clearTimeout(temporizador);
  }, [mensajeAnuncio]);

  useEffect(() => {
    if (!sesionActiva || !usuario || !import.meta.env.DEV || !entorno.usarSimulacion) {
      return;
    }

    // Solo para demostración en desarrollo.
    const intervalo = window.setInterval(() => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      void import('@/servicios/simulacion/notificacionesSimuladas')
        .then((simulacion) => simulacion.agregarNotificacionAleatoria(usuario.id))
        .then(() => cliente.invalidateQueries({ queryKey: claves.notificaciones.conteo() }))
        .catch((error: unknown) => toast.error(normalizarError(error).mensaje));
    }, 120_000);

    return () => window.clearInterval(intervalo);
  }, [cliente, sesionActiva, usuario]);

  return { ...consulta, mensajeAnuncio };
}
