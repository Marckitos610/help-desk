// Fondo ambiental con halos y órbitas lentas para dar profundidad sin distraer del acceso.
export function FondoAnimadoInicioSesion() {
  return (
    <div
      className="fondo-animado-inicio-sesion pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className="fondo-animado-inicio-sesion__halo fondo-animado-inicio-sesion__halo--izquierdo" />
      <div className="fondo-animado-inicio-sesion__halo fondo-animado-inicio-sesion__halo--derecho" />
      <div className="fondo-animado-inicio-sesion__orbita fondo-animado-inicio-sesion__orbita--izquierda">
        <span />
      </div>
      <div className="fondo-animado-inicio-sesion__orbita fondo-animado-inicio-sesion__orbita--derecha">
        <span />
      </div>
    </div>
  );
}
