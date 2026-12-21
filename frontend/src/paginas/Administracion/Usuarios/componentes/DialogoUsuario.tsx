// Formulario modal de alta y edición de usuarios con manejo efímero de contraseñas temporales.
import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Circle, Copy, Eye, EyeOff, Loader2, RefreshCw } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { CampoCorreoInstitucional } from '@/componentes/comunes/CampoCorreoInstitucional';
import { SelectorArea } from '@/componentes/comunes/SelectorArea';
import { Button } from '@/componentes/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/componentes/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/componentes/ui/dialog';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import { crearUsuarioAdminFormularioEsquema } from '@/esquemas/usuarioAdminEsquema';
import { useActualizarUsuario } from '@/ganchos/administracion/useActualizarUsuario';
import { useCrearUsuario } from '@/ganchos/administracion/useCrearUsuario';
import { useRolesAdmin } from '@/ganchos/administracion/useRolesAdmin';
import { construirCorreo } from '@/esquemas/inicioSesionEsquema';
import { normalizarError } from '@/servicios/clienteHttp';
import { separarNombreCompleto } from '@/utilidades/usuario';
import { formatearNombreCorto } from '@/utilidades/usuario';
import type { RolAdmin } from '@/tipos/catalogos';
import type {
  SolicitudActualizarUsuarioApi,
  SolicitudCrearUsuarioApi,
  UsuarioAdmin,
} from '@/tipos/usuarios';
import { aplicarErroresServidor } from '@/utilidades/erroresFormulario';
import { esRolAdministrador, ETIQUETAS_ROL } from '@/utilidades/roles';

type DatosFormularioUsuario = z.input<ReturnType<typeof crearUsuarioAdminFormularioEsquema>>;

interface PropiedadesDialogoUsuario {
  open: boolean;
  usuario: UsuarioAdmin | null;
  idUsuarioActual: number | null;
  onOpenChange: (open: boolean) => void;
}

const ROLES_VACIOS: RolAdmin[] = [];
const REQUISITOS_CONTRASENA = [
  { etiqueta: 'Al menos 12 caracteres', cumple: (valor: string) => valor.length >= 12 },
  { etiqueta: 'Una letra mayúscula', cumple: (valor: string) => /[A-Z]/.test(valor) },
  { etiqueta: 'Una letra minúscula', cumple: (valor: string) => /[a-z]/.test(valor) },
  { etiqueta: 'Un número', cumple: (valor: string) => /[0-9]/.test(valor) },
  { etiqueta: 'Un símbolo', cumple: (valor: string) => /[^A-Za-z0-9]/.test(valor) },
];
const MAYUSCULAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const MINUSCULAS = 'abcdefghijklmnopqrstuvwxyz';
const NUMEROS = '0123456789';
const SIMBOLOS = '!@#$%^&*()-_=+[]{};:,.?';
const CARACTERES_CONTRASENA = MAYUSCULAS + MINUSCULAS + NUMEROS + SIMBOLOS;

function generarContrasenaTemporal(): string {
  const aleatorios = window.crypto.getRandomValues(new Uint32Array(32));
  const grupos = [MAYUSCULAS, MINUSCULAS, NUMEROS, SIMBOLOS];
  const caracteres = grupos.map((grupo, indice) => grupo[aleatorios[indice] % grupo.length]);

  for (let indice = 4; indice < 16; indice += 1) {
    caracteres.push(CARACTERES_CONTRASENA[aleatorios[indice] % CARACTERES_CONTRASENA.length]);
  }
  for (let indice = caracteres.length - 1; indice > 0; indice -= 1) {
    const posicion = 16 + (caracteres.length - 1 - indice);
    const indiceAleatorio = aleatorios[posicion] % (indice + 1);
    [caracteres[indice], caracteres[indiceAleatorio]] = [
      caracteres[indiceAleatorio],
      caracteres[indice],
    ];
  }
  return caracteres.join('');
}

function ocultarContrasenaEnTexto(texto: string, contrasena: string): string {
  return contrasena ? texto.split(contrasena).join('[oculta]') : texto;
}

export function DialogoUsuario({
  open,
  usuario,
  idUsuarioActual,
  onOpenChange,
}: PropiedadesDialogoUsuario) {
  const consultaRoles = useRolesAdmin();
  const roles = consultaRoles.data ?? ROLES_VACIOS;
  const esquema = useMemo(
    () => crearUsuarioAdminFormularioEsquema(roles, usuario === null),
    [roles, usuario],
  );
  const crearUsuario = useCrearUsuario();
  const actualizarUsuario = useActualizarUsuario();
  const [mensajeServidor, setMensajeServidor] = useState('');
  const [confirmarCambioRol, setConfirmarCambioRol] = useState(false);
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const formulario = useForm<DatosFormularioUsuario>({
    resolver: zodResolver(esquema),
    defaultValues: {
      nombreCompleto: '',
      correo: '',
      rolId: 0,
      areaId: null,
      password: '',
    },
  });
  const { reset } = formulario;
  const rolId = useWatch({ control: formulario.control, name: 'rolId' });
  const areaId = useWatch({ control: formulario.control, name: 'areaId' });
  const correo = useWatch({ control: formulario.control, name: 'correo' }) ?? '';
  const contrasena = useWatch({ control: formulario.control, name: 'password' }) ?? '';
  const rolSeleccionado = roles.find((rol) => rol.id === rolId);
  const areaOperativa = rolSeleccionado?.esAreaOperativa ?? false;
  const enviando = crearUsuario.isPending || actualizarUsuario.isPending;
  const esUsuarioActual = usuario?.id === idUsuarioActual;
  const errorNombre = formulario.formState.errors.nombreCompleto?.message;
  const errorCorreo = formulario.formState.errors.correo?.message;
  const errorRol = formulario.formState.errors.rolId?.message;
  const errorArea = formulario.formState.errors.areaId?.message;
  const errorContrasena = formulario.formState.errors.password?.message;

  useEffect(() => {
    if (open) {
      reset({
        nombreCompleto: usuario?.nombreCompleto ?? '',
        correo: usuario?.correo.split('@')[0] ?? '',
        rolId: usuario?.rol.id ?? 0,
        areaId: usuario?.area?.id ?? null,
        password: '',
      });
    }
  }, [open, reset, usuario]);

  function manejarCambioApertura(abierto: boolean): void {
    if (!abierto) {
      if (enviando) {
        return;
      }
      reset({
        nombreCompleto: '',
        correo: '',
        rolId: 0,
        areaId: null,
        password: '',
      });
      crearUsuario.reset();
      actualizarUsuario.reset();
      setMensajeServidor('');
      setMostrarContrasena(false);
    }
    onOpenChange(abierto);
  }

  function seleccionarRol(rolNuevoId: number, onChange: (valor: number) => void): void {
    const nuevoRol = roles.find((rol) => rol.id === rolNuevoId);
    if (
      esUsuarioActual &&
      usuario &&
      esRolAdministrador(usuario.rol.nombre) &&
      (!nuevoRol || !esRolAdministrador(nuevoRol.nombre))
    ) {
      toast.error('No puedes quitarte el rol de administrador.');
      return;
    }
    onChange(rolNuevoId);
    if (!nuevoRol?.esAreaOperativa) {
      formulario.setValue('areaId', null, { shouldDirty: true, shouldValidate: true });
    }
  }

  async function copiarContrasena(): Promise<void> {
    if (!contrasena) {
      return;
    }
    try {
      await navigator.clipboard.writeText(contrasena);
      toast.success('Contraseña copiada');
    } catch {
      toast.error('No fue posible copiar la contraseña.');
    }
  }

  async function guardar(datos: DatosFormularioUsuario, rolConfirmado = false): Promise<void> {
    setMensajeServidor('');
    const rol = roles.find((elemento) => elemento.id === datos.rolId);
    if (!rol) {
      formulario.setError('rolId', { type: 'server', message: 'Selecciona un rol válido.' });
      return;
    }
    if (
      esUsuarioActual &&
      usuario &&
      esRolAdministrador(usuario.rol.nombre) &&
      !esRolAdministrador(rol.nombre)
    ) {
      toast.error('No puedes quitarte el rol de administrador.');
      return;
    }

    const areaAsignada = rol.esAreaOperativa ? datos.areaId : null;
    const partesNombre = separarNombreCompleto(datos.nombreCompleto);
    if (usuario) {
      if (usuario.rol.id !== rol.id && !rolConfirmado) {
        setConfirmarCambioRol(true);
        return;
      }
      const solicitud: SolicitudActualizarUsuarioApi = {
        nombres: partesNombre.nombres ?? '',
        apellidoPaterno: partesNombre.apellidoPaterno ?? '',
        apellidoMaterno: partesNombre.apellidoMaterno ?? null,
        nombreCompleto: datos.nombreCompleto,
        correo: construirCorreo(datos.correo),
        rolId: datos.rolId,
        areaId: areaAsignada,
      };
      try {
        await actualizarUsuario.mutateAsync({ id: usuario.id, solicitud });
        toast.success('Usuario actualizado');
        manejarCambioApertura(false);
      } catch (error: unknown) {
        const resultado = normalizarError(error);
        aplicarErroresServidor(resultado.erroresCampo, formulario.setError);
        setMensajeServidor(resultado.mensaje);
        actualizarUsuario.reset();
      }
      return;
    }

    if (!datos.password) {
      formulario.setError('password', {
        type: 'server',
        message: 'Ingresa una contraseña temporal.',
      });
      return;
    }
    const solicitud: SolicitudCrearUsuarioApi = {
      nombres: partesNombre.nombres ?? '',
      apellidoPaterno: partesNombre.apellidoPaterno ?? '',
      apellidoMaterno: partesNombre.apellidoMaterno ?? null,
      nombreCompleto: datos.nombreCompleto,
      correo: construirCorreo(datos.correo),
      password: datos.password,
      rolId: datos.rolId,
      areaId: areaAsignada,
    };
    try {
      await crearUsuario.mutateAsync({ ...solicitud });
      crearUsuario.reset();
      toast.success('Usuario creado');
      manejarCambioApertura(false);
    } catch (error: unknown) {
      const resultado = normalizarError(error);
      const erroresCampo = Object.fromEntries(
        Object.entries(resultado.erroresCampo).map(([campo, mensaje]) => [
          campo,
          ocultarContrasenaEnTexto(mensaje, solicitud.password),
        ]),
      );
      aplicarErroresServidor(erroresCampo, formulario.setError);
      setMensajeServidor(ocultarContrasenaEnTexto(resultado.mensaje, solicitud.password));
      crearUsuario.reset();
    }
  }

  const nombreAreaActual = usuario?.area && areaId === usuario.area.id ? usuario.area : null;

  return (
    <Dialog open={open} onOpenChange={manejarCambioApertura}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{usuario ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
          <DialogDescription>
            {usuario
              ? 'Actualiza los datos y la adscripción de esta cuenta.'
              : 'Registra una cuenta de empresa para un integrante de la comunidad.'}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={formulario.handleSubmit((datos) => guardar(datos))}
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="usuario-nombre-completo">Nombre completo</Label>
            <Input
              id="usuario-nombre-completo"
              maxLength={120}
              autoComplete="name"
              aria-invalid={Boolean(errorNombre)}
              aria-describedby={errorNombre ? 'usuario-nombre-error' : undefined}
              {...formulario.register('nombreCompleto')}
            />
            {errorNombre ? (
              <p id="usuario-nombre-error" className="text-sm text-destructive">
                {errorNombre}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="usuario-correo">Correo de empresa</Label>
            <CampoCorreoInstitucional
              id="usuario-correo"
              type="text"
              placeholder="nombre.usuario"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={100}
              aria-invalid={Boolean(errorCorreo)}
              aria-describedby={errorCorreo ? 'usuario-correo-error' : undefined}
              error={Boolean(errorCorreo)}
              value={correo}
              {...formulario.register('correo')}
            />
            {errorCorreo ? (
              <p id="usuario-correo-error" className="text-sm text-destructive">
                {errorCorreo}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="usuario-rol">Rol</Label>
            <Controller
              control={formulario.control}
              name="rolId"
              render={({ field }) => (
                <Select
                  value={field.value > 0 ? String(field.value) : ''}
                  onValueChange={(valor) => seleccionarRol(Number(valor), field.onChange)}
                  disabled={consultaRoles.isPending || consultaRoles.isError || enviando}
                >
                  <SelectTrigger
                    id="usuario-rol"
                    aria-label="Rol"
                    aria-invalid={Boolean(errorRol)}
                    aria-describedby={errorRol ? 'usuario-rol-error' : undefined}
                  >
                    <SelectValue
                      placeholder={
                        consultaRoles.isPending ? 'Cargando roles...' : 'Selecciona un rol'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((rol) => (
                      <SelectItem
                        key={rol.id}
                        value={String(rol.id)}
                        disabled={
                          esUsuarioActual &&
                          Boolean(usuario && esRolAdministrador(usuario.rol.nombre)) &&
                          !esRolAdministrador(rol.nombre)
                        }
                      >
                        {ETIQUETAS_ROL[rol.nombre]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errorRol ? (
              <p id="usuario-rol-error" className="text-sm text-destructive">
                {errorRol}
              </p>
            ) : null}
            {consultaRoles.isError ? (
              <p className="text-sm text-destructive" role="alert">
                {normalizarError(consultaRoles.error).mensaje}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="usuario-area">Área</Label>
            <SelectorArea
              id="usuario-area"
              soloActivas
              value={areaId ?? null}
              onChange={(seleccionada) =>
                formulario.setValue('areaId', seleccionada, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              areaActual={nombreAreaActual}
              disabled={!areaOperativa || enviando}
              invalid={Boolean(errorArea)}
              describedBy={
                errorArea ? 'usuario-area-ayuda usuario-area-error' : 'usuario-area-ayuda'
              }
            />
            <p id="usuario-area-ayuda" className="text-xs text-muted-foreground">
              {areaOperativa
                ? 'Este rol atiende peticiones de un área'
                : 'Este rol no pertenece a un área'}
            </p>
            {errorArea ? (
              <p id="usuario-area-error" className="text-sm text-destructive">
                {errorArea}
              </p>
            ) : null}
          </div>

          {usuario && esUsuarioActual && usuario.rol.id !== rolId ? (
            <p className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground">
              Si cambias tu propio rol podrías perder acceso al panel de administración.
            </p>
          ) : null}

          {!usuario ? (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="usuario-contrasena">Contraseña temporal</Label>
                <div className="relative">
                  <Input
                    id="usuario-contrasena"
                    type={mostrarContrasena ? 'text' : 'password'}
                    autoComplete="new-password"
                    maxLength={128}
                    aria-invalid={Boolean(errorContrasena)}
                    aria-describedby={
                      errorContrasena
                        ? 'usuario-contrasena-error usuario-requisitos'
                        : 'usuario-requisitos'
                    }
                    {...formulario.register('password')}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
                    aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={mostrarContrasena}
                    onClick={() => setMostrarContrasena((visible) => !visible)}
                  >
                    {mostrarContrasena ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
                {errorContrasena ? (
                  <p id="usuario-contrasena-error" className="text-sm text-destructive">
                    {errorContrasena}
                  </p>
                ) : null}
              </div>

              <ul id="usuario-requisitos" className="grid gap-1 text-xs text-muted-foreground">
                {REQUISITOS_CONTRASENA.map((requisito) => {
                  const Icono = requisito.cumple(contrasena) ? Check : Circle;
                  return (
                    <li className="flex items-center gap-2" key={requisito.etiqueta}>
                      <Icono className="size-3.5 text-foreground" aria-hidden="true" />
                      {requisito.etiqueta}
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    try {
                      formulario.setValue('password', generarContrasenaTemporal(), {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      setMostrarContrasena(true);
                    } catch {
                      toast.error('No fue posible generar la contraseña temporal.');
                    }
                  }}
                >
                  <RefreshCw aria-hidden="true" />
                  Generar contraseña temporal
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!contrasena}
                  onClick={() => void copiarContrasena()}
                >
                  <Copy aria-hidden="true" />
                  Copiar
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Comparte la contraseña temporal por un medio seguro. La contraseña se cifra en el
                servidor.
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              El restablecimiento de contraseña estará disponible próximamente.
            </p>
          )}

          {mensajeServidor ? (
            <p className="text-sm text-destructive" role="alert">
              {mensajeServidor}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={enviando}
              onClick={() => manejarCambioApertura(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={enviando || consultaRoles.isPending || consultaRoles.isError}
            >
              {enviando ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      <AlertDialog open={confirmarCambioRol} onOpenChange={setConfirmarCambioRol}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar cambio de rol</AlertDialogTitle>
            <AlertDialogDescription>
              Cambiar el rol de {usuario ? formatearNombreCorto(usuario) : ''} de{' '}
              {usuario ? ETIQUETAS_ROL[usuario.rol.nombre] : ''} a{' '}
              {rolSeleccionado ? ETIQUETAS_ROL[rolSeleccionado.nombre] : ''}.
              {rolSeleccionado?.esAreaOperativa ? ' El nuevo rol requiere un área asociada.' : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(evento) => {
                evento.preventDefault();
                setConfirmarCambioRol(false);
                void formulario.handleSubmit((datos) => guardar(datos, true))();
              }}
            >
              Confirmar cambio
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
