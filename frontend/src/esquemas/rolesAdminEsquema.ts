// Validación de los roles administrativos devueltos por la API.
import { z } from 'zod';
import { esRolAlcanceGlobal, NOMBRES_ROL } from '@/utilidades/roles';

const nombreRolEsquema = z.enum(NOMBRES_ROL);

export const rolAdminApiEsquema = z
  .object({
    id: z.number().int().positive(),
    nombre: nombreRolEsquema,
    esAreaOperativa: z.boolean(),
  })
  .transform((rol) => ({
    ...rol,
    alcanceGlobal: esRolAlcanceGlobal(rol.nombre),
  }));

export const listaRolesAdminApiEsquema = z.array(rolAdminApiEsquema);

export const rolCatalogoAdminApiEsquema = z
  .object({
    id: z.number().int().positive(),
    nombre: nombreRolEsquema,
    descripcion: z.string().max(255).nullable().optional(),
    areaId: z.number().int().positive().nullable().optional(),
    esAreaOperativa: z.boolean(),
    alcanceGlobal: z.boolean().optional(),
    esAdmin: z.boolean().optional(),
    puedeVerTodos: z.boolean().optional(),
  })
  .transform((rol) => ({
    id: rol.id,
    nombre: rol.nombre,
    descripcion: rol.descripcion ?? '',
    areaId: rol.areaId ?? null,
    esAreaOperativa: rol.esAreaOperativa,
    alcanceGlobal:
      rol.alcanceGlobal ?? rol.puedeVerTodos ?? esRolAlcanceGlobal(rol.nombre),
  }));

export const listaRolesCatalogoAdminApiEsquema = z.array(rolCatalogoAdminApiEsquema);
export const solicitudActualizarRolEsquema = z.object({
  descripcion: z.string().trim().max(255),
});
