// Formulario de inicio de sesión con usuario de empresa, límite de intentos y accesibilidad.
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { Alert, AlertDescription } from '@/componentes/ui/alert';
import { Button } from '@/componentes/ui/button';
import { CampoCorreoInstitucional } from '@/componentes/comunes/CampoCorreoInstitucional';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/componentes/ui/form';
import { Input } from '@/componentes/ui/input';
import { Separator } from '@/componentes/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/componentes/ui/tooltip';
import {
  construirCorreo,
  inicioSesionEsquema,
  type DatosInicioSesion,
} from '@/esquemas/inicioSesionEsquema';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { normalizarError } from '@/servicios/clienteHttp';

const MAXIMO_INTENTOS_FALLIDOS = 5;
const SEGUNDOS_BLOQUEO_CLIENTE = 30;

export function FormularioInicioSesion() {
  const navegar = useNavigate();
  const { iniciarSesion } = useAutenticacion();

  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [estaEnviando, setEstaEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [intentosFallidos, setIntentosFallidos] = useState(0);
  const [segundosRestantes, setSegundosRestantes] = useState(0);

  const estaBloqueado = segundosRestantes > 0;

  const formulario = useForm<DatosInicioSesion>({
    resolver: zodResolver(inicioSesionEsquema),
    defaultValues: {
      usuario: '',
      contrasena: '',
    },
  });

  useEffect(() => {
    if (segundosRestantes <= 0) {
      return;
    }

    const temporizador = window.setInterval(() => {
      setSegundosRestantes((anterior) => {
        if (anterior <= 1) {
          setIntentosFallidos(0);
          return 0;
        }
        return anterior - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(temporizador);
    };
  }, [segundosRestantes]);

  async function manejarEnvio(datos: DatosInicioSesion) {
    if (estaBloqueado || estaEnviando) {
      return;
    }

    setErrorServidor(null);
    setEstaEnviando(true);

    try {
      await iniciarSesion({
        correo: construirCorreo(datos.usuario),
        contrasena: datos.contrasena,
      });
      setIntentosFallidos(0);
      navegar('/tablero', { replace: true });
    } catch (error: unknown) {
      const { mensaje } = normalizarError(error, 'autenticacion');
      setErrorServidor(mensaje);

      // Limpia el campo de contraseña y devuelve el foco cuando el control vuelve a estar habilitado.
      formulario.setValue('contrasena', '');

      // Esto es solo una medida disuasoria en el cliente; el límite real de intentos lo aplica el backend.
      const siguientesIntentos = intentosFallidos + 1;
      setIntentosFallidos(siguientesIntentos);

      if (siguientesIntentos >= MAXIMO_INTENTOS_FALLIDOS) {
        setSegundosRestantes(SEGUNDOS_BLOQUEO_CLIENTE);
      } else {
        window.requestAnimationFrame(() => {
          formulario.setFocus('contrasena');
        });
      }
    } finally {
      setEstaEnviando(false);
    }
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="w-full">
        <div className="mb-7">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Iniciar sesión</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Ingresa con tu cuenta de empresa
          </p>
        </div>

        <Form {...formulario}>
          <form onSubmit={formulario.handleSubmit(manejarEnvio)} noValidate className="space-y-5">
            <FormField
              control={formulario.control}
              name="usuario"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Usuario de empresa</FormLabel>
                  <FormControl>
                    <CampoCorreoInstitucional
                      {...field}
                      type="text"
                      placeholder="nombre.usuario"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={100}
                      disabled={estaEnviando || estaBloqueado}
                      error={Boolean(fieldState.error)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={formulario.control}
              name="contrasena"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contraseña</FormLabel>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <FormControl>
                      <Input
                        {...field}
                        type={mostrarContrasena ? 'text' : 'password'}
                        autoComplete="current-password"
                        maxLength={128}
                        disabled={estaEnviando || estaBloqueado}
                        className="pl-9 pr-10 transition-colors duration-150"
                      />
                    </FormControl>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => setMostrarContrasena((estado) => !estado)}
                          disabled={estaEnviando || estaBloqueado}
                          aria-label={
                            mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'
                          }
                          aria-pressed={mostrarContrasena}
                          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                        >
                          {mostrarContrasena ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <span>
                          {mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        </span>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {(errorServidor || estaBloqueado) && (
              <Alert variant="destructive" aria-live="assertive">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                <AlertDescription>
                  {estaBloqueado
                    ? `Demasiados intentos fallidos. Espera ${segundosRestantes} segundos para volver a intentarlo.`
                    : errorServidor}
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              disabled={estaEnviando || estaBloqueado}
              className="w-full transition-colors duration-150"
            >
              {estaEnviando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Verificando...</span>
                </>
              ) : (
                <>
                  <span>Iniciar sesión</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>
        </Form>

        <Separator className="my-6" />

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          ¿Problemas para acceder? Contacta al área de Sistemas.
        </p>
      </div>
    </TooltipProvider>
  );
}
