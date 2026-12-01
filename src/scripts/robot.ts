// Saludo del robot de la portada, cuadro por cuadro: sube el brazo, saluda tres veces, lo baja y descansa.
// Mientras saluda inclina la cabeza, agranda la sonrisa y pestañea. Con el mouse encima (o al tocarlo) sigue saludando.
import { quieto } from '../lib/movimiento';
import { ARRIBA, REPOSO, boca, poseBrazo } from '../lib/brazo';

const robot = document.querySelector<SVGSVGElement>('.robot-portada');
const trazo = robot?.querySelector<SVGPathElement>('.brazo-trazo');
const mano = robot?.querySelector<SVGCircleElement>('.brazo-mano');
const sonrisa = robot?.querySelector<SVGPathElement>('.boca');
const cabeza = robot ? [...robot.querySelectorAll<SVGGElement>('.cabeza')] : [];
const ojos = robot?.querySelector<SVGGElement>('.ojos');

if (robot && trazo && mano && sonrisa && ojos && !quieto) animar(robot, trazo, mano, sonrisa, cabeza, ojos);

function animar(
  robot: SVGSVGElement,
  trazo: SVGPathElement,
  mano: SVGCircleElement,
  sonrisa: SVGPathElement,
  cabeza: SVGGElement[],
  ojos: SVGGElement,
) {
  // Tiempos del ciclo, en segundos.
  const CICLO = 4.2;
  const SUBE = [0, 0.5];
  const SALUDA = [0.5, 2.3];
  const BAJA = [2.4, 3.0];
  const VAIVEN = 0.6; // un ida y vuelta de la mano
  const AMPLITUD = 22;
  // Pestañeos: uno doble en medio del saludo y uno suelto mientras descansa.
  const PESTANEOS = [1.0, 1.25, 3.6];
  const DURA_PESTANEO = 0.16;
  // El parpadeo de CSS de los ojos lo reemplaza este, sincronizado con el saludo.
  ojos.style.animation = 'none';

  const limitar = (v: number) => Math.min(1, Math.max(0, v));
  const suave = (v: number) => v * v * (3 - 2 * v); // smoothstep: arranca y frena despacio
  const tramo = (t: number, [a, b]: number[]) => suave(limitar((t - a) / (b - a)));
  const mezclar = (a: number, b: number, k: number) => a + (b - a) * k;

  let encima = false;
  let soltar = 0;
  robot.addEventListener('pointerenter', () => (encima = true));
  robot.addEventListener('pointerleave', () => (encima = false));
  // En el celu no hay "encima": un toque lo hace saludar un par de segundos más.
  robot.addEventListener('pointerdown', () => {
    encima = true;
    clearTimeout(soltar);
    soltar = window.setTimeout(() => (encima = false), 2500);
  });

  let t = 0;
  let antes = 0;
  let cuadro = 0;

  const dibujar = (ahora: number) => {
    const dt = antes ? Math.min(0.1, (ahora - antes) / 1000) : 0;
    antes = ahora;
    t = (t + dt) % CICLO;
    // Con el mouse encima, antes de que empiece a bajar vuelve dos vaivenes atrás: misma fase, sin saltos.
    if (encima && t > SALUDA[1] - 0.4) t -= 2 * VAIVEN;

    const arriba = tramo(t, SUBE) * (1 - tramo(t, BAJA));
    const envolvente = tramo(t, [SALUDA[0], SALUDA[0] + 0.15]) * (1 - tramo(t, [SALUDA[1] - 0.3, SALUDA[1]]));
    const fase = (2 * Math.PI * (t - SALUDA[0])) / VAIVEN;
    const vaiven = Math.sin(fase) * envolvente;
    // El codo acompaña a la mano con un poco de retraso: eso le da peso al movimiento.
    const retraso = Math.sin(fase - 0.9) * envolvente;

    const pose = poseBrazo(
      mezclar(REPOSO.brazo, ARRIBA.brazo, arriba) + 4 * retraso,
      mezclar(REPOSO.antebrazo, ARRIBA.antebrazo, arriba) + AMPLITUD * vaiven,
    );
    trazo.setAttribute('d', pose.trazo);
    mano.setAttribute('cx', String(pose.mano.x));
    mano.setAttribute('cy', String(pose.mano.y));
    sonrisa.setAttribute('d', boca(arriba));
    const inclinacion = (3 * arriba + 1.5 * vaiven).toFixed(2);
    for (const c of cabeza) c.setAttribute('transform', `rotate(${inclinacion} 180 208)`);

    let abiertos = 1;
    for (const inicio of PESTANEOS) {
      const p = (t - inicio) / DURA_PESTANEO;
      if (p > 0 && p < 1) abiertos = 1 - 0.92 * Math.sin(Math.PI * p);
    }
    ojos.style.transform = `scaleY(${abiertos.toFixed(3)})`;

    cuadro = requestAnimationFrame(dibujar);
  };

  // Solo anima mientras el robot está en pantalla.
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(cuadro);
    antes = 0;
    if (e.isIntersecting) cuadro = requestAnimationFrame(dibujar);
  }).observe(robot);
}
