// Animación del robot de contacto, en un ciclo de 6 s:
// 0–0,8 en equilibrio · 0,8–2,6 gira dos vueltas · 2,6–3,1 frena tambaleando
// 3,1–4,6 mareado (ojos en espiral, lengua, estrellitas) · 4,6–5 guiña · y vuelve a empezar.
import { quieto } from '../lib/movimiento';

const svg = document.querySelector<SVGSVGElement>('.trompo');
if (svg) iniciar(svg);

function iniciar(svg: SVGSVGElement) {
  const el = <T extends SVGElement = SVGElement>(clase: string) => svg.querySelector<T>(`.${clase}`)!;
  const balanceo = el('balanceo');
  const giro = el('giro');
  const cara = el('cara');
  const sombra = el('sombra');
  const piezas = {
    brazoIzq: el('brazo-izq'), manoIzq: el('mano-izq'), brazoDer: el('brazo-der'), manoDer: el('mano-der'),
    piernaIzq: el('pierna-izq'), pieIzq: el('pie-izq'), piernaDer: el('pierna-der'), pieDer: el('pie-der'),
  };
  const ojosNormales = el('ojos-normales');
  const ojosMareados = el('ojos-mareados');
  const espiralIzq = el('espiral-izq');
  const espiralDer = el('espiral-der');
  const ojoIzq = el('ojo-izq');
  const ojoDer = el('ojo-der');
  const boca = el('boca');
  const lengua = el('lengua');
  const estrellas = el('estrellas');
  const cadaEstrella = [...svg.querySelectorAll<SVGPathElement>('.estrella')];

  const CICLO = 6;
  const lim = (v: number) => Math.min(1, Math.max(0, v));
  const suave = (v: number) => v * v * (3 - 2 * v);
  const tramo = (t: number, a: number, b: number) => suave(lim((t - a) / (b - a)));
  const r1 = (n: number) => String(Math.round(n * 10) / 10);
  const set = (e: SVGElement, atributos: Record<string, string>) => {
    for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  };

  // Brazo o pierna desde un punto, en el dibujo parado: ángulo desde "abajo", positivo hacia afuera.
  const miembro = (ox: number, oy: number, lado: number, angulo: number, largo: number, curva: number) => {
    const a = (angulo * Math.PI) / 180;
    const x = ox + lado * Math.sin(a) * largo;
    const y = oy + Math.cos(a) * largo;
    const cx = (ox + x) / 2 + lado * curva;
    return { d: `M${ox} ${oy}Q${r1(cx)} ${r1((oy + y) / 2)} ${r1(x)} ${r1(y)}`, x, y };
  };

  function dibujar(tiempo: number) {
    const t = tiempo % CICLO;
    const vuelta = tramo(t, 0.8, 2.6);
    const angulo = vuelta * 4 * Math.PI;
    const girando = t > 0.8 && t < 2.6;
    const escala = girando ? Math.cos(angulo) : 1;
    giro.setAttribute('transform', `translate(180 0) scale(${escala.toFixed(3)} 1) translate(-180 0)`);
    cara.style.opacity = escala < 0 ? '0' : '1';

    // Tambaleo: apenas en reposo; fuerte y amortiguado al frenar.
    let inclinacion = 1.5 * Math.sin(t * 2.2);
    if (t > 2.6 && t < 3.6) inclinacion += 10 * Math.sin((t - 2.6) * 14) * Math.exp(-(t - 2.6) * 4);
    balanceo.setAttribute('transform', `rotate(${inclinacion.toFixed(2)} 180 400)`);
    sombra.setAttribute('rx', r1(70 + (girando ? 18 * Math.abs(Math.sin(angulo / 2)) : 0)));

    // Brazos abiertos para equilibrar; al girar se estiran hacia afuera.
    const brazos = 150 - 40 * Math.sin(Math.PI * vuelta);
    const bi = miembro(108, 262, -1, brazos + 4 * Math.sin(t * 3), 70, 8);
    const bd = miembro(252, 262, 1, brazos + 4 * Math.sin(t * 3 + 1), 70, 8);
    set(piezas.brazoIzq, { d: bi.d });
    set(piezas.manoIzq, { cx: r1(bi.x), cy: r1(bi.y) });
    set(piezas.brazoDer, { d: bd.d });
    set(piezas.manoDer, { cx: r1(bd.x), cy: r1(bd.y) });

    // Piernas para arriba: tijera en reposo, abiertas en V mientras gira.
    const tijera = (1 - Math.sin(Math.PI * vuelta)) * 14 * Math.sin(t * 4);
    const abre = 18 + 22 * Math.sin(Math.PI * vuelta);
    const pi = miembro(140, 340, -1, abre + tijera, 96, -10);
    const pd = miembro(220, 340, 1, abre - tijera, 96, -10);
    set(piezas.piernaIzq, { d: pi.d });
    set(piezas.pieIzq, { x: r1(pi.x - 19), y: r1(pi.y - 6) });
    set(piezas.piernaDer, { d: pd.d });
    set(piezas.pieDer, { x: r1(pd.x - 19), y: r1(pd.y - 6) });

    // Mareo: ojos en espiral, boca ondulada, lengua afuera y estrellitas girando.
    const mareo = tramo(t, 3.0, 3.2) * (1 - tramo(t, 4.4, 4.6));
    ojosNormales.style.opacity = String(1 - mareo);
    ojosMareados.style.opacity = String(mareo);
    const g = (t * 540) % 360;
    espiralIzq.setAttribute('transform', `rotate(${g.toFixed(1)} 153 131)`);
    espiralDer.setAttribute('transform', `rotate(${(-g).toFixed(1)} 207 131)`);
    boca.setAttribute('d', mareo > 0.5 ? 'M164 180q5 -6 8 0t8 0t8 0t8 0' : 'M168 180q12 9 24 0');
    lengua.style.opacity = mareo > 0.5 ? '1' : '0';

    // Las estrellas dan vueltas en una elipse alrededor de la cabeza (abajo, porque está dado vuelta).
    // Las de adelante se ven más grandes y nítidas; las de atrás, chicas y tenues.
    estrellas.style.opacity = String(mareo);
    cadaEstrella.forEach((e, i) => {
      const a = t * 3.2 + (i * 2 * Math.PI) / cadaEstrella.length;
      const adelante = (Math.sin(a) + 1) / 2;
      const x = 180 + 118 * Math.cos(a);
      const y = 262 + 22 * Math.sin(a);
      e.setAttribute('transform', `translate(${r1(x)} ${r1(y)}) rotate(${(t * 200 + i * 40).toFixed(0)}) scale(${(1 + 0.6 * adelante).toFixed(2)})`);
      e.style.opacity = String(0.45 + 0.55 * adelante);
    });

    // Guiño al recuperarse y un pestañeo en el equilibrio.
    const guino = t > 4.75 && t < 5.05 ? Math.sin((Math.PI * (t - 4.75)) / 0.3) : 0;
    const pestaneo = t > 0.3 && t < 0.45 ? Math.sin((Math.PI * (t - 0.3)) / 0.15) : 0;
    ojoIzq.setAttribute('ry', r1(11 * (1 - 0.9 * Math.max(guino, pestaneo))));
    ojoDer.setAttribute('ry', r1(11 * (1 - 0.9 * pestaneo)));
  }

  dibujar(0);
  if (quieto) return;

  // Solo anima mientras está en pantalla; arranca el ciclo desde el principio cada vez que aparece.
  let inicio = 0;
  let cuadro = 0;
  const animar = (ahora: number) => {
    if (!inicio) inicio = ahora;
    dibujar((ahora - inicio) / 1000);
    cuadro = requestAnimationFrame(animar);
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(cuadro);
    inicio = 0;
    if (e.isIntersecting) cuadro = requestAnimationFrame(animar);
  }).observe(svg);
}
