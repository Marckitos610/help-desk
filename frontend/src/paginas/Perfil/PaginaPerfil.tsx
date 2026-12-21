// Perfil de cuenta de solo lectura y formulario temporal de cambio de contraseña.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, Eye, EyeOff, ImageUp } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { ContenedorPagina } from '@/componentes/comunes/ContenedorPagina';
import { EncabezadoPagina } from '@/componentes/comunes/EncabezadoPagina';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { Textarea } from '@/componentes/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/componentes/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/componentes/ui/popover';
import { useApariencia } from '@/contextos/useApariencia';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { cambiarContrasena } from '@/servicios/autenticacionServicio';
import { actualizarDescripcionPerfil } from '@/servicios/perfilServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import { describirAdscripcion, obtenerIniciales } from '@/utilidades/usuario';

const esquemaContrasena = z
  .object({
    contrasenaActual: z.string().min(1, 'Escribe tu contraseña actual.'),
    contrasenaNueva: z
      .string()
      .min(8, 'Usa al menos 8 caracteres.')
      .regex(/[A-Z]/, 'Incluye una mayúscula.')
      .regex(/[a-z]/, 'Incluye una minúscula.')
      .regex(/[0-9]/, 'Incluye un número.'),
    confirmarContrasena: z.string(),
  })
  .refine((datos) => datos.contrasenaNueva === datos.confirmarContrasena, {
    path: ['confirmarContrasena'],
    message: 'Las contraseñas no coinciden.',
  });

type DatosContrasena = z.infer<typeof esquemaContrasena>;
const esquemaDescripcion = z.object({
  descripcion: z
    .string()
    .max(160, 'La descripción no puede superar 160 caracteres.')
    .refine((valor) => valor === valor.trim(), 'No uses espacios al inicio o al final.')
    .refine((valor) => !/[\r\n]/.test(valor), 'La descripción debe ser una sola línea.'),
});
type DatosDescripcion = z.infer<typeof esquemaDescripcion>;

export function PaginaPerfil() {
  const { usuario, cerrarSesion, actualizarUsuario } = useAutenticacion();
  const navegar = useNavigate();
  const [mostrarContrasenas, setMostrarContrasenas] = useState(false);
  const [mensajeError, setMensajeError] = useState('');
  const [pestanaPerfil, setPestanaPerfil] = useState<'informacion' | 'seguridad' | 'apariencia'>(
    'informacion',
  );
  const { foto, portada, actualizarFoto, actualizarPortada } = useApariencia();
  const entradaFoto = useRef<HTMLInputElement>(null);
  const entradaPortada = useRef<HTMLInputElement>(null);
  const formulario = useForm<DatosContrasena>({
    resolver: zodResolver(esquemaContrasena),
    defaultValues: { contrasenaActual: '', contrasenaNueva: '', confirmarContrasena: '' },
  });
  const formularioDescripcion = useForm<DatosDescripcion>({
    resolver: zodResolver(esquemaDescripcion),
    defaultValues: { descripcion: usuario?.descripcion ?? '' },
  });
  const { reset: resetFormularioDescripcion } = formularioDescripcion;
  useEffect(() => {
    resetFormularioDescripcion({ descripcion: usuario?.descripcion ?? '' });
  }, [resetFormularioDescripcion, usuario?.id, usuario?.descripcion]);
  const descripcion =
    useWatch({ control: formularioDescripcion.control, name: 'descripcion' }) ?? '';
  const nueva = useWatch({ control: formulario.control, name: 'contrasenaNueva' }) ?? '';
  const tieneMayuscula = /[A-Z]/.test(nueva);
  const tieneMinuscula = /[a-z]/.test(nueva);
  const tieneNumero = /[0-9]/.test(nueva);
  const tieneLongitud = nueva.length >= 8;

  async function guardar(datos: DatosContrasena): Promise<void> {
    setMensajeError('');
    try {
      await cambiarContrasena({
        contrasenaActual: datos.contrasenaActual,
        contrasenaNueva: datos.contrasenaNueva,
      });
      toast.success('Contraseña actualizada. Inicia sesión con tu nueva contraseña.');
      await cerrarSesion();
      navegar('/iniciar-sesion', { replace: true });
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      setMensajeError(resultado.mensaje);
      for (const [campo, mensaje] of Object.entries(resultado.erroresCampo)) {
        if (campo === 'contrasenaActual' || campo === 'contrasenaNueva') {
          formulario.setError(campo, { type: 'server', message: mensaje });
        }
      }
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>): void {
    void formulario.handleSubmit(guardar)(evento);
  }

  async function guardarDescripcion(datos: DatosDescripcion): Promise<void> {
    setMensajeError('');
    try {
      const actualizado = await actualizarDescripcionPerfil(datos.descripcion || null);
      actualizarUsuario(actualizado);
      formularioDescripcion.reset({ descripcion: actualizado.descripcion ?? '' });
      toast.success('Descripción guardada.');
    } catch (error: unknown) {
      setMensajeError(normalizarError(error).mensaje);
    }
  }

  function cargarImagen(evento: React.ChangeEvent<HTMLInputElement>, tipo: 'foto' | 'portada') {
    const archivo = evento.currentTarget.files?.[0];
    evento.currentTarget.value = '';
    if (!archivo) return;
    if (
      !/\.(png|jpe?g|webp)$/i.test(archivo.name) ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(archivo.type) ||
      archivo.size > 2 * 1024 * 1024
    ) {
      toast.error('Elige una imagen PNG, JPG o WEBP de máximo 2 MB.');
      return;
    }
    if (tipo === 'foto') void actualizarFoto(archivo);
    else void actualizarPortada(archivo);
  }

  if (!usuario) return null;

  const camposContrasena = [
    { nombre: 'contrasenaActual' as const, etiqueta: 'Contraseña actual' },
    { nombre: 'contrasenaNueva' as const, etiqueta: 'Contraseña nueva' },
    { nombre: 'confirmarContrasena' as const, etiqueta: 'Confirmar contraseña nueva' },
  ];

  return (
    <ContenedorPagina>
      <EncabezadoPagina
        titulo="Mi perfil"
        descripcion="Consulta tus datos y actualiza tu contraseña."
      />
      <Card className="overflow-hidden">
        <div
          className={`relative aspect-[3/1] sm:aspect-[4/1] ${portada.startsWith('bg-') ? portada : ''}`}
          style={
            portada.startsWith('blob:')
              ? {
                  backgroundImage: `url("${portada}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : undefined
          }
        >
          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="secondary" className="absolute right-3 top-3">
                <ImageUp aria-hidden="true" /> Cambiar portada
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="grid gap-3">
              <p className="text-sm font-medium">Portada</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  'bg-gradient-to-r from-primary to-primary/60',
                  'bg-gradient-to-r from-primary/90 to-muted',
                  'bg-gradient-to-r from-muted-foreground/40 to-muted',
                  'bg-gradient-to-r from-secondary to-primary/50',
                  'bg-gradient-to-r from-foreground/80 to-muted-foreground',
                  'bg-gradient-to-r from-muted to-background',
                ].map((opcion, indice) => (
                  <button
                    key={opcion}
                    type="button"
                    aria-label={`Portada predeterminada ${indice + 1}`}
                    className={`h-9 rounded border ${opcion}`}
                    onClick={() => actualizarPortada(opcion)}
                  />
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => entradaPortada.current?.click()}
              >
                Subir imagen
              </Button>
            </PopoverContent>
          </Popover>
        </div>
        <CardContent className="relative pb-5 pt-0">
          <Avatar className="-mt-10 size-20 border-4 border-card bg-primary shadow sm:-mt-14 sm:size-28">
            {foto ? <AvatarImage src={foto} alt={`Foto de ${usuario.nombreCompleto}`} /> : null}
            <AvatarFallback className="bg-primary text-xl text-primary-foreground">
              {obtenerIniciales(usuario.nombreCompleto)}
            </AvatarFallback>
          </Avatar>
          <div className="absolute left-16 top-1 sm:left-24 sm:top-4">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="rounded-full"
                  aria-label="Cambiar foto"
                >
                  <Camera aria-hidden="true" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="grid gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => entradaFoto.current?.click()}
                >
                  Cambiar foto
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!foto}
                  onClick={() => actualizarFoto(null)}
                >
                  Quitar foto
                </Button>
              </PopoverContent>
            </Popover>
          </div>
          <h2 className="mt-3 text-xl font-semibold">{usuario.nombreCompleto}</h2>
          <p className="text-sm text-muted-foreground">{usuario.correo}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full border px-3 py-1">
              {usuario.rol.nombre.replaceAll('_', ' ')}
            </span>
            <span className="rounded-full border px-3 py-1">
              {usuario.area?.nombre ?? describirAdscripcion(usuario)}
            </span>
          </div>
        </CardContent>
        <input
          ref={entradaFoto}
          className="sr-only"
          type="file"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          aria-label="Seleccionar foto de perfil"
          onChange={(evento) => cargarImagen(evento, 'foto')}
        />
        <input
          ref={entradaPortada}
          className="sr-only"
          type="file"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          aria-label="Seleccionar imagen de portada"
          onChange={(evento) => cargarImagen(evento, 'portada')}
        />
      </Card>
      <div
        className="flex flex-wrap gap-2 border-b border-border"
        role="tablist"
        aria-label="Secciones del perfil"
      >
        {(
          [
            ['informacion', 'Información'],
            ['seguridad', 'Seguridad'],
            ['apariencia', 'Apariencia'],
          ] as const
        ).map(([valor, etiqueta]) => (
          <button
            key={valor}
            id={`pestana-perfil-${valor}`}
            type="button"
            role="tab"
            aria-selected={pestanaPerfil === valor}
            aria-controls="panel-perfil"
            className={`border-b-2 px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${pestanaPerfil === valor ? 'border-primary font-medium' : 'border-transparent text-muted-foreground'}`}
            onClick={() => setPestanaPerfil(valor)}
          >
            {etiqueta}
          </button>
        ))}
      </div>
      <div
        id="panel-perfil"
        role="tabpanel"
        aria-labelledby={`pestana-perfil-${pestanaPerfil}`}
        className="grid gap-6 lg:grid-cols-2"
      >
        {pestanaPerfil === 'informacion' ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Datos de la cuenta</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Nombre</p>
                <p className="text-sm font-medium">{usuario.nombreCompleto}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Correo</p>
                <p className="break-all text-sm font-medium">{usuario.correo}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Rol</p>
                <p className="text-sm font-medium">{usuario.rol.nombre.replaceAll('_', ' ')}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Área</p>
                <p className="text-sm font-medium">
                  {usuario.area?.nombre ?? describirAdscripcion(usuario)}
                </p>
              </div>
              <form
                className="space-y-2 sm:col-span-2"
                noValidate
                onSubmit={formularioDescripcion.handleSubmit(guardarDescripcion)}
              >
                <Label htmlFor="descripcion-perfil">Descripción</Label>
                <Textarea
                  id="descripcion-perfil"
                  rows={3}
                  maxLength={160}
                  aria-invalid={Boolean(formularioDescripcion.formState.errors.descripcion)}
                  aria-describedby="descripcion-perfil-contador descripcion-perfil-error"
                  {...formularioDescripcion.register('descripcion')}
                />
                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                  <span id="descripcion-perfil-contador">{descripcion.length}/160</span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      !formularioDescripcion.formState.isDirty ||
                      formularioDescripcion.formState.isSubmitting
                    }
                  >
                    {formularioDescripcion.formState.isSubmitting
                      ? 'Guardando…'
                      : 'Guardar descripción'}
                  </Button>
                </div>
                {formularioDescripcion.formState.errors.descripcion ? (
                  <p
                    id="descripcion-perfil-error"
                    className="text-sm text-destructive"
                    role="alert"
                  >
                    {formularioDescripcion.formState.errors.descripcion.message}
                  </p>
                ) : null}
              </form>
            </CardContent>
          </Card>
        ) : null}
        {pestanaPerfil === 'apariencia' ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Apariencia del perfil</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Usa los botones sobre la portada y la foto para actualizar la apariencia. Las
              imágenes y el estilo se guardan en tu cuenta.
            </CardContent>
          </Card>
        ) : null}
        {pestanaPerfil === 'seguridad' ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-base">Cambiar contraseña</CardTitle>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setMostrarContrasenas((valor) => !valor)}
              >
                {mostrarContrasenas ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                {mostrarContrasenas ? 'Ocultar' : 'Mostrar'}
              </Button>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" noValidate onSubmit={enviar}>
                {camposContrasena.map(({ nombre, etiqueta }) => {
                  const error = formulario.formState.errors[nombre]?.message;
                  return (
                    <div key={nombre} className="space-y-2">
                      <Label htmlFor={nombre}>{etiqueta}</Label>
                      <Input
                        id={nombre}
                        type={mostrarContrasenas ? 'text' : 'password'}
                        autoComplete={
                          nombre === 'contrasenaActual' ? 'current-password' : 'new-password'
                        }
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? `${nombre}-error` : undefined}
                        {...formulario.register(nombre)}
                      />
                      {error ? (
                        <p id={`${nombre}-error`} className="text-sm text-destructive">
                          {error}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
                <ul
                  className="space-y-1 text-xs text-muted-foreground"
                  aria-label="Requisitos de contraseña nueva"
                  aria-live="polite"
                >
                  <li
                    aria-label={
                      tieneLongitud
                        ? 'Cumple: al menos 8 caracteres'
                        : 'Pendiente: al menos 8 caracteres'
                    }
                  >
                    Al menos 8 caracteres
                  </li>
                  <li
                    aria-label={
                      tieneMayuscula ? 'Cumple: una mayúscula' : 'Pendiente: una mayúscula'
                    }
                  >
                    Una letra mayúscula
                  </li>
                  <li
                    aria-label={
                      tieneMinuscula ? 'Cumple: una minúscula' : 'Pendiente: una minúscula'
                    }
                  >
                    Una letra minúscula
                  </li>
                  <li aria-label={tieneNumero ? 'Cumple: un número' : 'Pendiente: un número'}>
                    Un número
                  </li>
                </ul>
                {mensajeError ? (
                  <p className="text-sm text-destructive" role="alert">
                    {mensajeError}
                  </p>
                ) : null}
                <Button type="submit" disabled={formulario.formState.isSubmitting}>
                  {formulario.formState.isSubmitting ? 'Guardando…' : 'Actualizar contraseña'}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </ContenedorPagina>
  );
}
