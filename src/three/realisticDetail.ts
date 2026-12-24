import type { Style } from './realisticKit';
import type * as THREE from 'three';
import { ReliefFn, cell3, detailNormalMap, fbm3, noise3, smooth, tiledCells } from './sculptCore';

const line = (v: number, w: number) => 1 - smooth(0, w, Math.abs(v - 0.5) * 2);

/**
 * Relieve milimétrico de cada tipo de piel. No cabe en la malla: se hornea en las texturas de la versión
 * para juegos (poros, pliegues finos, hebras del pelo, estrías de escama, grano de piedra).
 */
export function detailFor(style: Style): ReliefFn {
  return (x, y, z, reg) => {
    const dry = 1 - reg[3] * 0.7;
    if (style === 'scales') {
      const c = cell3(x * 95, y * 95, z * 95);
      return ((smooth(0, 0.3, c[1] - c[0]) - 0.6) * 0.0011 + (noise3(x * 260, y * 70, z * 260) - 0.5) * 0.0007) * dry;
    }
    if (style === 'fur') return ((noise3(x * 190, y * 26, z * 120) - 0.5) * 0.0034 + (noise3(x * 90, y * 14, z * 60) - 0.5) * 0.003) * dry;
    if (style === 'stone') {
      const c = cell3(x * 120, y * 120, z * 120);
      return (fbm3(x * 60, y * 60, z * 60) - 0.5) * 0.004 - (c[2] > 0.72 ? 1 - smooth(0.1, 0.42, c[0]) : 0) * 0.0022;
    }
    if (style === 'bark') return (noise3(x * 210, y * 24, z * 210) - 0.5) * 0.0034 + (noise3(x * 80, y * 9, z * 80) - 0.5) * 0.003;
    if (style === 'chitin') {
      const c = cell3(x * 150, y * 150, z * 150);
      return (-(1 - smooth(0.05, 0.34, c[0])) * 0.0009 + (noise3(x * 40, y * 220, z * 40) - 0.5) * 0.0005) * dry;
    }
    if (style === 'slick') {
      const c = cell3(x * 130, y * 130, z * 130);
      return ((1 - smooth(0.1, 0.4, c[0])) * (c[2] > 0.5 ? 0.0009 : 0.0003) - line(noise3(x * 30, y * 70, z * 30), 0.16) * 0.0008) * dry;
    }
    // Cuero: poros, pliegues en red y arrugas cruzadas
    const w = noise3(x * 14, y * 14, z * 14) * 2, p = cell3(x * 175, y * 175, z * 175), c = cell3(x * 70 + w, y * 82 + w, z * 70);
    return (-(1 - smooth(0.04, 0.36, p[0])) * 0.0008 - (1 - smooth(0, 0.16, c[1] - c[0])) * 0.0012 - line(noise3(x * 26 + w, y * 62 + w, z * 26), 0.14) * 0.0014 + (fbm3(x * 45, y * 45, z * 45) - 0.5) * 0.0018) * dry;
  };
}

const TAU = Math.PI * 2;
/** Ruido repetible en 0..1 sumando celdas. */
const grain = (u: number, v: number, n: number, m = n) => tiledCells(u, (v * m) / n % 1, n)[1];
/** La misma idea en una textura pequeña y repetida, para verlo al momento en la escultura completa. */
export function detailTile(style: Style): THREE.CanvasTexture {
  const c = (u: number, v: number, n: number, w: number) => smooth(0, w, tiledCells(u, v, n)[0]);
  const f: Record<Style, (u: number, v: number) => number> = {
    hide: (u, v) => c(u, v, 64, 0.35) * 0.4 + c(u, v, 27, 0.16) * 0.8 + c(u, v, 11, 0.07) * 0.7,
    scales: (u, v) => c(u, v, 34, 0.3) * 1.1 + 0.15 * Math.sin(v * TAU * 90 + tiledCells(u, v, 34)[1] * 6),
    fur: (u, v) => { const k = Math.sin(TAU * v * 2) * 0.012 + Math.sin(TAU * (v * 3 + u)) * 0.008; return 0.55 * Math.sin(TAU * (u + k) * 46) * (0.5 + 0.5 * Math.sin(TAU * (v * 5 + Math.floor(u * 46) * 0.37))) + 0.4 * Math.sin(TAU * (u - k) * 83) + c(u, v, 20, 0.5) * 0.3; },
    stone: (u, v) => c(u, v, 70, 0.6) * 0.5 + tiledCells(u, v, 40)[1] * 0.5 + c(u, v, 9, 0.05) * 1.1,
    bark: (u, v) => Math.sin(TAU * (u * 38 + Math.sin(TAU * v * 3) * 0.6 + Math.sin(TAU * (v * 7 + u)) * 0.3)) * 0.8 + grain(u, v, 60) * 0.6,
    slick: (u, v) => c(u, v, 48, 0.5) * 0.35 + c(u, v, 13, 0.1) * 0.35,
    chitin: (u, v) => c(u, v, 56, 0.4) * 0.35 + 0.2 * Math.sin(TAU * (v * 60 + Math.sin(TAU * u * 4) * 0.5)),
  };
  return detailNormalMap(f[style], 2, 512);
}
