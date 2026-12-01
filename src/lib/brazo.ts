// Pose del brazo que saluda: dos segmentos (hombro→codo→mano) dibujados como una sola curva.
// Ángulos en grados, en las coordenadas del SVG: 0 apunta a la derecha y crecen en sentido horario.

export const HOMBRO = { x: 252, y: 262 };
const LARGO_BRAZO = 40;
const LARGO_ANTEBRAZO = 42;
// La mano se dibuja un poco más allá de donde termina el trazo, así la línea entra en la pelotita.
const RADIO_MANO = 10;

export const REPOSO = { brazo: 65, antebrazo: 75 };
export const ARRIBA = { brazo: -15, antebrazo: -78 };

const direccion = (grados: number) => {
  const r = (grados * Math.PI) / 180;
  return { x: Math.cos(r), y: Math.sin(r) };
};
const redondear = (n: number) => Math.round(n * 10) / 10;

export function poseBrazo(brazo: number, antebrazo: number) {
  const d1 = direccion(brazo);
  const d2 = direccion(antebrazo);
  const codo = { x: HOMBRO.x + LARGO_BRAZO * d1.x, y: HOMBRO.y + LARGO_BRAZO * d1.y };
  const punta = { x: codo.x + LARGO_ANTEBRAZO * d2.x, y: codo.y + LARGO_ANTEBRAZO * d2.y };
  // Punto de control para que la curva cuadrática pase justo por el codo.
  const control = { x: 2 * codo.x - (HOMBRO.x + punta.x) / 2, y: 2 * codo.y - (HOMBRO.y + punta.y) / 2 };
  return {
    trazo: `M${HOMBRO.x} ${HOMBRO.y}Q${redondear(control.x)} ${redondear(control.y)} ${redondear(punta.x)} ${redondear(punta.y)}`,
    mano: { x: redondear(punta.x + RADIO_MANO * d2.x), y: redondear(punta.y + RADIO_MANO * d2.y) },
  };
}

// Sonrisa de 0 (normal) a 1 (grande, mientras saluda).
export function boca(sonrisa: number) {
  const s = sonrisa;
  return `M${redondear(168 - 3 * s)} ${redondear(180 - 2 * s)}q${redondear(12 + 3 * s)} ${redondear(9 + 6 * s)} ${redondear(24 + 6 * s)} 0`;
}
