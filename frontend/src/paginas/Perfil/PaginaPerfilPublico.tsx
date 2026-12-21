// Presenta los campos limitados del perfil público de una persona.
import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'react-router';
import { z } from 'zod';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent } from '@/componentes/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/componentes/ui/avatar';
import { EstadoError } from '@/componentes/comunes/EstadoError';
import { CargadorPagina } from '@/componentes/comunes/CargadorPagina';
import { useAutenticacion } from '@/hooks/useAutenticacion';
import { obtenerPerfilPublico } from '@/servicios/perfilesServicio';
import { ETIQUETAS_ROL } from '@/utilidades/roles';
import { nombreCortoPersona, obtenerIniciales } from '@/utilidades/usuario';

const esquemaId = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number);

export function PaginaPerfilPublico() {
  const { id } = useParams();
  const { usuario } = useAutenticacion();
  const resultadoId = esquemaId.safeParse(id);
  const consulta = useQuery({
    queryKey: ['perfiles', 'publico', resultadoId.success ? resultadoId.data : id],
    queryFn: ({ signal }) => {
      if (!resultadoId.success) throw new Error('El identificador no es válido.');
      return obtenerPerfilPublico(resultadoId.data, signal);
    },
    enabled: resultadoId.success,
  });

  if (!resultadoId.success) return <p role="alert">Usuario no encontrado.</p>;
  if (consulta.isPending) return <CargadorPagina />;
  if (consulta.isError) {
    const estado =
      typeof consulta.error === 'object' && consulta.error !== null && 'status' in consulta.error
        ? consulta.error.status
        : undefined;
    return estado === 404 ? (
      <p role="status">Usuario no encontrado.</p>
    ) : (
      <EstadoError
        mensaje="No fue posible cargar el perfil. Intenta de nuevo."
        onReintentar={() => void consulta.refetch()}
      />
    );
  }

  const perfil = consulta.data;
  if (perfil.estado === 'NO_ENCONTRADO') return <p role="status">Usuario no encontrado.</p>;
  if (perfil.estado === 'INACTIVO') return <p role="status">Este usuario está inactivo.</p>;
  if (!perfil.nombreCompleto || !perfil.rol) return <p role="status">Usuario no encontrado.</p>;

  const portadaClase = perfil.portada?.startsWith('bg-') ? perfil.portada : '';
  const estiloPortada = perfil.portada?.startsWith('blob:')
    ? {
        backgroundImage: `url("${perfil.portada}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : undefined;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5">
      <Card className="overflow-hidden">
        <div className={`aspect-[3/1] sm:aspect-[4/1] ${portadaClase}`} style={estiloPortada} />
        <CardContent className="pb-6 pt-0">
          <Avatar className="-mt-10 size-20 border-4 border-card bg-primary shadow sm:-mt-14 sm:size-28">
            {perfil.foto ? <AvatarImage src={perfil.foto} alt="" /> : null}
            <AvatarFallback className="bg-primary text-xl text-primary-foreground">
              {obtenerIniciales(perfil.nombreCompleto)}
            </AvatarFallback>
          </Avatar>
          <h1 className="mt-3 text-2xl font-semibold">{perfil.nombreCompleto}</h1>
          <p className="text-sm text-muted-foreground">
            {perfil.nombreCorto ?? nombreCortoPersona(perfil)}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full border px-3 py-1 text-sm">
              {ETIQUETAS_ROL[perfil.rol.nombre]}
            </span>
            <span className="rounded-full border px-3 py-1 text-sm">
              {perfil.area?.nombre ?? 'Sin área asignada'}
            </span>
          </div>
          {perfil.descripcion ? (
            <p className="mt-5 whitespace-pre-wrap break-words text-sm">{perfil.descripcion}</p>
          ) : null}
          {perfil.peticionesAtendidasEsteMes !== undefined ? (
            <p className="mt-5 text-sm text-muted-foreground">
              Peticiones atendidas este mes: {perfil.peticionesAtendidasEsteMes}
            </p>
          ) : null}
          {usuario?.id === perfil.id ? (
            <Button asChild className="mt-5">
              <Link to="/perfil">Editar mi perfil</Link>
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
