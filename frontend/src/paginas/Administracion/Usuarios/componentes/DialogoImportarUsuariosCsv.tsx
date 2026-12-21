// Importa usuarios desde CSV validando catálogos y duplicados antes de enviar.
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button } from '@/componentes/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/componentes/ui/dialog';
import { useAreasAdmin } from '@/ganchos/administracion/useAreasAdmin';
import { claves } from '@/configuracion/clavesConsulta';
import { listar as listarUsuarios, importar } from '@/servicios/administracion/usuariosServicio';
import { listar as listarRoles } from '@/servicios/administracion/rolesServicio';
import { crearCsv, leerCsv, type FilaCsv } from '@/utilidades/csv';
import type { AreaAdmin, RolAdmin } from '@/tipos/catalogos';
import type { UsuarioImportacionApi } from '@/tipos/usuarios';
import { toast } from 'sonner';

interface Props {
  abierto: boolean;
  alCerrar: () => void;
}
interface FilaValidada {
  fila: number;
  usuario?: UsuarioImportacionApi;
  error?: string;
}

const esquemaUsuario = z.object({
  nombres: z.string().trim().min(2).max(80),
  apellidoPaterno: z.string().trim().min(2).max(80),
  apellidoMaterno: z.string().trim().max(80).nullable(),
  correo: z.string().trim().email().toLowerCase(),
});

function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('es-MX');
}

async function obtenerUsuariosExistentes() {
  const acumulados = [];
  for (let page = 0; page < 50; page += 1) {
    const respuesta = await listarUsuarios({ page, size: 50 });
    acumulados.push(...respuesta.content);
    if (respuesta.last) break;
  }
  return acumulados;
}

function validarFilas(
  filas: FilaCsv[],
  roles: RolAdmin[],
  areas: AreaAdmin[],
  correosExistentes: Set<string>,
): FilaValidada[] {
  const usados = new Set(correosExistentes);
  return filas.map(({ numero, valores }) => {
    const resultado = esquemaUsuario.safeParse({
      ...valores,
      apellidoMaterno: valores.apellidomaterno || null,
    });
    if (!resultado.success) return { fila: numero, error: 'Nombre, apellidos o correo no válido.' };
    const correo = resultado.data.correo;
    if (usados.has(correo)) return { fila: numero, error: `Fila ${numero}: correo duplicado.` };
    usados.add(correo);
    const rol = roles.find((item) => normalizar(item.nombre) === normalizar(valores.rol ?? ''));
    if (!rol) return { fila: numero, error: `Fila ${numero}: rol no válido.` };
    const area = areas.find((item) => normalizar(item.nombre) === normalizar(valores.area ?? ''));
    if (valores.area && !area) return { fila: numero, error: `Fila ${numero}: área no válida.` };
    if (rol.esAreaOperativa && !area)
      return { fila: numero, error: `Fila ${numero}: el rol requiere área.` };
    return {
      fila: numero,
      usuario: {
        ...resultado.data,
        apellidoMaterno: resultado.data.apellidoMaterno ?? null,
        rolId: rol.id,
        areaId: area?.id ?? null,
      },
    };
  });
}

export function DialogoImportarUsuariosCsv({ abierto, alCerrar }: Props) {
  const cliente = useQueryClient();
  const areas = useAreasAdmin();
  const roles = useQuery({
    queryKey: claves.admin.roles(),
    queryFn: listarRoles,
    enabled: abierto,
  });
  const usuarios = useQuery({
    queryKey: [...claves.admin.usuarios(), 'importar'],
    queryFn: obtenerUsuariosExistentes,
    enabled: abierto,
  });
  const [paso, setPaso] = useState(1);
  const [filas, setFilas] = useState<FilaCsv[]>([]);
  const [erroresArchivo, setErroresArchivo] = useState<string | null>(null);
  const [pestana, setPestana] = useState<'validas' | 'errores'>('validas');
  const [erroresServidor, setErroresServidor] = useState<Array<{ fila: number; motivo: string }>>(
    [],
  );
  const resultado = useMemo(
    () =>
      validarFilas(
        filas,
        roles.data ?? [],
        (areas.data ?? []).filter((area) => area.activo),
        new Set((usuarios.data ?? []).map((usuario) => usuario.correo.toLowerCase())),
      ),
    [filas, roles.data, areas.data, usuarios.data],
  );
  const validas = resultado.filter((fila) => fila.usuario);
  const invalidas = resultado.filter((fila) => fila.error);
  const erroresVisibles = [
    ...invalidas.map((fila) => ({ fila: fila.fila, motivo: fila.error ?? '' })),
    ...erroresServidor,
  ];
  const mutacion = useMutation({
    mutationFn: () => importar(validas.flatMap((fila) => (fila.usuario ? [fila.usuario] : []))),
    onSuccess: async (respuesta) => {
      await cliente.invalidateQueries({ queryKey: claves.admin.usuarios() });
      setErroresServidor(respuesta.errores);
      if (respuesta.errores.length) setFilas([]);
      toast.success(
        `${respuesta.creados} usuarios importados${respuesta.errores.length ? `; ${respuesta.errores.length} filas con error` : ''}.`,
      );
      if (!respuesta.errores.length) {
        reiniciar();
        alCerrar();
      }
    },
    onError: () => toast.error('No fue posible importar los usuarios.'),
  });

  function reiniciar() {
    setPaso(1);
    setFilas([]);
    setErroresArchivo(null);
    setErroresServidor([]);
  }
  function descargarPlantilla() {
    const csv = crearCsv([
      ['nombres', 'apellidoPaterno', 'apellidoMaterno', 'correo', 'rol', 'area'],
      ['Ana María', 'López', 'Pérez', 'ana.lopez@helpdesk.com', 'AGENTE', 'Sistemas'],
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'plantilla-usuarios.csv';
    enlace.click();
    URL.revokeObjectURL(url);
  }
  async function leerArchivo(archivo?: File) {
    setErroresArchivo(null);
    if (!archivo) return;
    if (!archivo.name.toLocaleLowerCase().endsWith('.csv') || archivo.size > 1024 * 1024) {
      setErroresArchivo('Selecciona un CSV de máximo 1 MB.');
      return;
    }
    try {
      const registros = leerCsv(await archivo.text());
      const encabezados = [
        'nombres',
        'apellidopaterno',
        'apellidomaterno',
        'correo',
        'rol',
        'area',
      ];
      if (encabezados.some((campo) => !Object.hasOwn(registros[0]?.valores ?? {}, campo)))
        throw new Error('La plantilla debe incluir los seis encabezados requeridos.');
      if (registros.length > 500) throw new Error('El archivo supera el límite de 500 filas.');
      setFilas(registros);
      setPaso(3);
    } catch (error: unknown) {
      setErroresArchivo(error instanceof Error ? error.message : 'No se pudo leer el archivo.');
    }
  }
  function descargarErrores() {
    const csv = crearCsv([
      ['fila', 'motivo'],
      ...erroresVisibles.map((fila) => [fila.fila, fila.motivo]),
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'errores-usuarios.csv';
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Dialog
      open={abierto}
      onOpenChange={(open) => {
        if (!open) {
          reiniciar();
          alCerrar();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Importar usuarios desde CSV</DialogTitle>
          <DialogDescription>
            Paso {paso} de 3 · Instrucciones · Archivo · Vista previa
          </DialogDescription>
        </DialogHeader>
        {paso === 1 ? (
          <div className="space-y-4 text-sm">
            <p>
              El CSV no debe incluir contraseñas. El backend asignará una contraseña temporal o
              enviará una activación.
            </p>
            <p>
              Encabezados: nombres, apellidoPaterno, apellidoMaterno, correo, rol, area. Límite: 500
              filas y 1 MB.
            </p>
            <p>
              Roles válidos: {(roles.data ?? []).map((rol) => rol.nombre).join(', ') || 'Cargando…'}
            </p>
            <p>
              Áreas válidas:{' '}
              {(areas.data ?? [])
                .filter((area) => area.activo)
                .map((area) => area.nombre)
                .join(', ') || 'Cargando…'}
            </p>
            <Button type="button" variant="outline" onClick={descargarPlantilla}>
              Descargar plantilla
            </Button>
          </div>
        ) : null}
        {paso === 2 ? (
          <div className="space-y-3">
            <label
              htmlFor="archivo-csv"
              className="block rounded-md border border-dashed p-8 text-center text-sm focus-within:ring-2 focus-within:ring-ring"
            >
              Selecciona o arrastra un archivo CSV
              <input
                id="archivo-csv"
                className="mt-3 block w-full"
                type="file"
                accept=".csv,text/csv"
                onChange={(evento) => void leerArchivo(evento.currentTarget.files?.[0])}
              />
            </label>
            {erroresArchivo ? (
              <p role="alert" className="text-sm text-destructive">
                {erroresArchivo}
              </p>
            ) : null}
          </div>
        ) : null}
        {paso === 3 ? (
          <div className="space-y-3">
            <p className="text-sm">
              {validas.length} válidas · {erroresVisibles.length} con error
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={pestana === 'validas' ? 'default' : 'outline'}
                onClick={() => setPestana('validas')}
              >
                Válidas ({validas.length})
              </Button>
              <Button
                type="button"
                variant={pestana === 'errores' ? 'default' : 'outline'}
                onClick={() => setPestana('errores')}
              >
                Con error ({erroresVisibles.length})
              </Button>
            </div>
            {pestana === 'errores' ? (
              <>
                <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
                  {erroresVisibles.map((fila, indice) => (
                    <li key={`${fila.fila}-${indice}`}>
                      Fila {fila.fila}: {fila.motivo}
                    </li>
                  ))}
                </ul>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!erroresVisibles.length}
                  onClick={descargarErrores}
                >
                  Descargar errores
                </Button>
              </>
            ) : (
              <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
                {validas.slice(0, 30).map((fila) => (
                  <li key={fila.fila}>
                    {fila.usuario?.nombres} {fila.usuario?.apellidoPaterno} · {fila.usuario?.correo}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => (paso === 1 ? (reiniciar(), alCerrar()) : setPaso(paso - 1))}
          >
            {' '}
            {paso === 1 ? 'Cancelar' : 'Atrás'}
          </Button>
          {paso === 1 ? (
            <Button type="button" onClick={() => setPaso(2)}>
              Continuar
            </Button>
          ) : null}
          {paso === 3 ? (
            <Button
              type="button"
              disabled={
                !validas.length ||
                mutacion.isPending ||
                roles.isPending ||
                areas.isPending ||
                usuarios.isPending
              }
              onClick={() => mutacion.mutate()}
            >
              {mutacion.isPending ? 'Importando…' : `Importar ${validas.length} usuarios`}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
