// Acciones de atención disponibles según los permisos operativos entregados por el API.
import { useRef, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { BotonAccionesFila } from '@/componentes/comunes/BotonAccionesFila';
import { Button } from '@/componentes/ui/button';
import { DropdownMenuItem } from '@/componentes/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/componentes/ui/dialog';
import { Label } from '@/componentes/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/componentes/ui/select';
import { Textarea } from '@/componentes/ui/textarea';
import { claves } from '@/configuracion/clavesConsulta';
import { ESTADOS_PETICION } from '@/configuracion/estadosPeticion';
import { useAsignarPeticion } from '@/ganchos/peticiones/useAsignarPeticion';
import { useCambiarEstadoPeticion } from '@/ganchos/peticiones/useCambiarEstadoPeticion';
import { usePersonalArea } from '@/ganchos/peticiones/usePersonalArea';
import { useReasignarPeticion } from '@/ganchos/peticiones/useReasignarPeticion';
import { useReenviarPeticion } from '@/ganchos/peticiones/useReenviarPeticion';
import { listarActivas as listarAreasActivas } from '@/servicios/catalogos/areasServicio';
import { listarActivosPorArea } from '@/servicios/catalogos/tiposIncidenciaServicio';
import { normalizarError } from '@/servicios/clienteHttp';
import type { EstadoPeticion, PeticionDetalle, PeticionResumen } from '@/tipos/peticiones';
import { nombreCortoPersona } from '@/utilidades/usuario';

type AccionAbierta = 'estado' | 'asignacion' | 'reasignacion' | 'reenvio' | null;

interface PropiedadesBarraAccionesOperativas {
  peticion: PeticionDetalle | PeticionResumen;
  compacto?: boolean;
}

export function BarraAccionesOperativas({
  peticion,
  compacto = false,
}: PropiedadesBarraAccionesOperativas) {
  const [accion, setAccion] = useState<AccionAbierta>(null);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState<EstadoPeticion | ''>('');
  const [responsableSeleccionado, setResponsableSeleccionado] = useState('');
  const [areaSeleccionada, setAreaSeleccionada] = useState('');
  const [tipoSeleccionado, setTipoSeleccionado] = useState('');
  const [motivo, setMotivo] = useState('');
  const [notaResolucion, setNotaResolucion] = useState('');
  const [mensajeError, setMensajeError] = useState('');
  const claveIdempotenciaRef = useRef<string | null>(null);
  const mutacionEstado = useCambiarEstadoPeticion();
  const mutacionAsignar = useAsignarPeticion();
  const mutacionReasignar = useReasignarPeticion();
  const mutacionReenviar = useReenviarPeticion();
  const consultaPersonal = usePersonalArea(peticion.area.id);
  const consultaAreas = useQuery({
    queryKey: claves.catalogos.areas(),
    queryFn: listarAreasActivas,
    enabled: accion === 'reenvio',
    staleTime: 5 * 60_000,
  });
  const areaDestinoId = areaSeleccionada ? Number(areaSeleccionada) : undefined;
  const consultaTiposDestino = useQuery({
    queryKey: claves.catalogos.tiposIncidenciaPorArea(areaDestinoId ?? 0),
    queryFn: () => listarActivosPorArea(areaDestinoId ?? 0),
    enabled: accion === 'reenvio' && areaDestinoId !== undefined,
    staleTime: 5 * 60_000,
  });
  const cargando =
    mutacionEstado.isPending ||
    mutacionAsignar.isPending ||
    mutacionReasignar.isPending ||
    mutacionReenviar.isPending;
  const permisos = peticion.permisosOperativos;

  function abrirDialogo(tipo: Exclude<AccionAbierta, null>): void {
    setMensajeError('');
    setMotivo('');
    setNotaResolucion('');
    claveIdempotenciaRef.current = null;
    if (tipo === 'estado') {
      setEstadoSeleccionado(permisos.transicionesPermitidas[0] ?? '');
    }
    if (tipo === 'reenvio') {
      setAreaSeleccionada('');
      setTipoSeleccionado('');
    }
    setResponsableSeleccionado('');
    setAccion(tipo);
  }

  function obtenerClaveIdempotencia(): string {
    const clave = claveIdempotenciaRef.current ?? window.crypto.randomUUID();
    claveIdempotenciaRef.current = clave;
    return clave;
  }

  function cambiarAreaDestino(valor: string): void {
    claveIdempotenciaRef.current = null;
    setAreaSeleccionada(valor);
    setTipoSeleccionado('');
  }

  async function confirmarAccion(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setMensajeError('');
    try {
      if (accion === 'estado' && estadoSeleccionado) {
        await mutacionEstado.mutateAsync({
          folio: peticion.folio,
          estado: estadoSeleccionado,
          claveIdempotencia: obtenerClaveIdempotencia(),
          ...(estadoSeleccionado === 'RESUELTA' ? { notaResolucion: notaResolucion.trim() } : {}),
          ...(estadoSeleccionado === 'EN_ESPERA' ? { motivo: motivo.trim() } : {}),
        });
        toast.success(`Estado actualizado a ${ESTADOS_PETICION[estadoSeleccionado].etiqueta}`);
      } else if (accion === 'asignacion' && responsableSeleccionado) {
        await mutacionAsignar.mutateAsync({
          folio: peticion.folio,
          responsableId: Number(responsableSeleccionado),
          claveIdempotencia: obtenerClaveIdempotencia(),
        });
        toast.success('Petición asignada');
      } else if (accion === 'reasignacion' && responsableSeleccionado && motivo.trim()) {
        await mutacionReasignar.mutateAsync({
          folio: peticion.folio,
          responsableId: Number(responsableSeleccionado),
          motivo: motivo.trim(),
          claveIdempotencia: obtenerClaveIdempotencia(),
        });
        toast.success('Petición reasignada');
      } else if (
        accion === 'reenvio' &&
        areaDestinoId !== undefined &&
        tipoSeleccionado &&
        motivo.trim()
      ) {
        await mutacionReenviar.mutateAsync({
          folio: peticion.folio,
          areaId: areaDestinoId,
          areaActualId: peticion.area.id,
          tipoIncidenciaId: Number(tipoSeleccionado),
          motivo: motivo.trim(),
          claveIdempotencia: obtenerClaveIdempotencia(),
        });
        const areaNombre = destinos.find((area) => area.id === areaDestinoId)?.nombre;
        toast.success(`Petición reenviada a ${areaNombre ?? 'otra área'}`);
      } else {
        setMensajeError('Completa los campos requeridos antes de continuar.');
        return;
      }
      claveIdempotenciaRef.current = null;
      setAccion(null);
    } catch (error: unknown) {
      setMensajeError(normalizarError(error).mensaje);
    }
  }

  const requiereMotivo =
    accion === 'reasignacion' ||
    accion === 'reenvio' ||
    (accion === 'estado' && estadoSeleccionado === 'EN_ESPERA');
  const requiereNotaResolucion = accion === 'estado' && estadoSeleccionado === 'RESUELTA';
  const personalDisponible = (consultaPersonal.data ?? []).filter(
    (persona) => accion !== 'reasignacion' || persona.id !== peticion.responsable?.id,
  );
  const destinos = (consultaAreas.data ?? []).filter((area) => area.id !== peticion.area.id);

  return (
    <>
      {compacto ? (
        <BotonAccionesFila etiqueta={`Acciones de la petición ${peticion.folio}`}>
          <DropdownMenuItem asChild>
            <Link to={`/peticiones/${peticion.folio}`}>Ver detalle</Link>
          </DropdownMenuItem>
          {permisos.puedeAsignar ? (
            <DropdownMenuItem onSelect={() => abrirDialogo('asignacion')}>Asignar</DropdownMenuItem>
          ) : null}
          {permisos.puedeReasignar ? (
            <DropdownMenuItem onSelect={() => abrirDialogo('reasignacion')}>
              Reasignar
            </DropdownMenuItem>
          ) : null}
          {permisos.transicionesPermitidas.length > 0 ? (
            <DropdownMenuItem onSelect={() => abrirDialogo('estado')}>
              Cambiar estado
            </DropdownMenuItem>
          ) : null}
          {permisos.puedeReenviar ? (
            <DropdownMenuItem onSelect={() => abrirDialogo('reenvio')}>
              Reenviar a otra área
            </DropdownMenuItem>
          ) : null}
        </BotonAccionesFila>
      ) : permisos.transicionesPermitidas.length > 0 ||
        permisos.puedeAsignar ||
        permisos.puedeReasignar ||
        permisos.puedeReenviar ? (
        <section
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center"
          aria-label="Acciones de atención"
        >
          <p className="mr-auto text-sm font-medium">Acciones del área</p>
          {permisos.transicionesPermitidas.length > 0 ? (
            <Button type="button" variant="outline" onClick={() => abrirDialogo('estado')}>
              Cambiar estado
            </Button>
          ) : null}
          {permisos.puedeAsignar ? (
            <Button type="button" onClick={() => abrirDialogo('asignacion')}>
              Asignar responsable
            </Button>
          ) : null}
          {permisos.puedeReasignar ? (
            <Button type="button" onClick={() => abrirDialogo('reasignacion')}>
              Reasignar responsable
            </Button>
          ) : null}
          {permisos.puedeReenviar ? (
            <Button type="button" variant="outline" onClick={() => abrirDialogo('reenvio')}>
              Reenviar a otra área
            </Button>
          ) : null}
        </section>
      ) : null}

      <Dialog
        open={accion !== null}
        onOpenChange={(abierto) => {
          if (!abierto && !cargando) {
            setAccion(null);
            setMensajeError('');
            claveIdempotenciaRef.current = null;
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {accion === 'estado'
                ? 'Cambiar estado de la petición'
                : accion === 'asignacion'
                  ? 'Asignar responsable'
                  : accion === 'reasignacion'
                    ? 'Reasignar responsable'
                    : 'Reenviar petición'}
            </DialogTitle>
            <DialogDescription>
              El cambio se registrará en la bitácora y se notificará a las personas involucradas.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(evento) => void confirmarAccion(evento)}>
            {accion === 'estado' ? (
              <div className="space-y-2">
                <Label htmlFor="accion-estado">Nuevo estado</Label>
                <Select
                  value={estadoSeleccionado}
                  onValueChange={(valor) => {
                    claveIdempotenciaRef.current = null;
                    setEstadoSeleccionado(valor as EstadoPeticion);
                  }}
                >
                  <SelectTrigger id="accion-estado">
                    <SelectValue placeholder="Selecciona un estado" />
                  </SelectTrigger>
                  <SelectContent>
                    {permisos.transicionesPermitidas.map((estado) => (
                      <SelectItem key={estado} value={estado}>
                        {ESTADOS_PETICION[estado].etiqueta}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {accion === 'asignacion' || accion === 'reasignacion' ? (
              <div className="space-y-2">
                <Label htmlFor="accion-responsable">Responsable</Label>
                <Select
                  value={responsableSeleccionado}
                  onValueChange={(valor) => {
                    claveIdempotenciaRef.current = null;
                    setResponsableSeleccionado(valor);
                  }}
                  disabled={!personalDisponible.length || consultaPersonal.isPending}
                >
                  <SelectTrigger id="accion-responsable">
                    <SelectValue placeholder="Selecciona una persona" />
                  </SelectTrigger>
                  <SelectContent>
                    {personalDisponible.map((responsable) => (
                      <SelectItem key={responsable.id} value={String(responsable.id)}>
                        {nombreCortoPersona(responsable)} · {responsable.cargaActiva} activas
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground" role="status">
                  {consultaPersonal.isPending
                    ? 'Cargando personal del área...'
                    : personalDisponible.length
                      ? 'Se muestra la carga activa de cada persona.'
                      : accion === 'reasignacion'
                        ? 'No hay otra persona activa elegible en el área.'
                        : 'No hay personal activo elegible en el área.'}
                </p>
                {consultaPersonal.isError ? (
                  <p className="text-sm text-destructive" role="alert">
                    {normalizarError(consultaPersonal.error).mensaje}
                  </p>
                ) : null}
              </div>
            ) : null}

            {accion === 'reenvio' ? (
              <>
                <p className="rounded-md border border-border bg-muted p-3 text-sm">
                  La petición saldrá de la bandeja de tu área y quedará sin responsable.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="accion-area-destino">Área destino</Label>
                  <Select value={areaSeleccionada} onValueChange={cambiarAreaDestino}>
                    <SelectTrigger id="accion-area-destino">
                      <SelectValue placeholder="Selecciona un área" />
                    </SelectTrigger>
                    <SelectContent>
                      {destinos.map((area) => (
                        <SelectItem key={area.id} value={String(area.id)}>
                          {area.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {consultaAreas.isError ? (
                    <p className="text-sm text-destructive" role="alert">
                      {normalizarError(consultaAreas.error).mensaje}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="accion-tipo-destino">Tipo de incidencia</Label>
                  <Select
                    value={tipoSeleccionado}
                    onValueChange={(valor) => {
                      claveIdempotenciaRef.current = null;
                      setTipoSeleccionado(valor);
                    }}
                    disabled={areaDestinoId === undefined || consultaTiposDestino.isPending}
                  >
                    <SelectTrigger id="accion-tipo-destino">
                      <SelectValue placeholder="Selecciona un tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      {(consultaTiposDestino.data ?? []).map((tipo) => (
                        <SelectItem key={tipo.id} value={String(tipo.id)}>
                          {tipo.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {consultaTiposDestino.isError ? (
                    <p className="text-sm text-destructive" role="alert">
                      {normalizarError(consultaTiposDestino.error).mensaje}
                    </p>
                  ) : null}
                  {areaDestinoId !== undefined &&
                  !consultaTiposDestino.isPending &&
                  !consultaTiposDestino.isError &&
                  consultaTiposDestino.data?.length === 0 ? (
                    <p className="text-xs text-muted-foreground" role="status">
                      El área seleccionada no tiene tipos activos.
                    </p>
                  ) : null}
                </div>
              </>
            ) : null}

            {accion === 'estado' && estadoSeleccionado === 'EN_PROCESO' && !peticion.responsable ? (
              <div className="space-y-2 rounded-md border border-border bg-muted p-3">
                <p className="text-sm">
                  Asigna una persona responsable antes de iniciar el proceso.
                </p>
                {permisos.puedeAsignar ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => abrirDialogo('asignacion')}
                  >
                    Asignar responsable
                  </Button>
                ) : null}
              </div>
            ) : null}

            {requiereMotivo ? (
              <div className="space-y-2">
                <Label htmlFor="accion-motivo">Motivo</Label>
                <Textarea
                  id="accion-motivo"
                  value={motivo}
                  onChange={(evento) => {
                    claveIdempotenciaRef.current = null;
                    setMotivo(evento.target.value);
                  }}
                  rows={3}
                  maxLength={255}
                  aria-describedby="accion-motivo-ayuda"
                />
                <p id="accion-motivo-ayuda" className="text-xs text-muted-foreground">
                  Escribe entre 10 y 255 caracteres.
                </p>
              </div>
            ) : null}

            {requiereNotaResolucion ? (
              <div className="space-y-2">
                <Label htmlFor="accion-nota-resolucion">Nota de resolución</Label>
                <Textarea
                  id="accion-nota-resolucion"
                  value={notaResolucion}
                  onChange={(evento) => {
                    claveIdempotenciaRef.current = null;
                    setNotaResolucion(evento.target.value);
                  }}
                  rows={3}
                  maxLength={1000}
                  aria-describedby="accion-nota-ayuda"
                />
                <p id="accion-nota-ayuda" className="text-xs text-muted-foreground">
                  Describe la solución en al menos 20 caracteres.
                </p>
              </div>
            ) : null}

            {mensajeError ? (
              <p className="text-sm text-destructive" role="alert">
                {mensajeError}
              </p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={cargando}
                onClick={() => setAccion(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={
                  cargando ||
                  (accion === 'estado' &&
                    (!estadoSeleccionado ||
                      (estadoSeleccionado === 'RESUELTA' && notaResolucion.trim().length < 20))) ||
                  (accion === 'estado' &&
                    estadoSeleccionado === 'EN_PROCESO' &&
                    !peticion.responsable) ||
                  ((accion === 'asignacion' || accion === 'reasignacion') &&
                    (!responsableSeleccionado ||
                      !personalDisponible.length ||
                      consultaPersonal.isPending)) ||
                  (requiereMotivo && motivo.trim().length < 10) ||
                  (accion === 'reenvio' &&
                    (!areaDestinoId || !tipoSeleccionado || consultaAreas.isPending))
                }
              >
                {cargando ? 'Guardando…' : 'Confirmar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
