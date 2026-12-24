import type { SkillLayer, SolidShape } from './skillFx';

/** Capas de efecto con ventanas de tiempo ya afinadas: se combinan para escribir una habilidad en pocas líneas. */
type Lay = 'line' | 'circle' | 'fan';
export const fxRing = (c: string, c2: string, r: number, n = 1, w = 0.5): SkillLayer => ({ k: 'ring', t: [0.41, n > 1 ? 0.88 : 0.74], c, c2, r, n, w });
/** Dibujo en el suelo; `z` lo adelanta delante del enemigo. */
export const fxDisc = (art: 'rune' | 'pool' | 'crack', c: string, r: number, z?: number): SkillLayer => ({ k: 'disc', t: [art === 'rune' ? 0.06 : 0.36, 1], c, r, h: z, art });
export const fxSpikes = (shape: SolidShape, lay: Lay, c: string, c2: string, r: number, h: number, n: number, w?: number): SkillLayer => ({ k: 'spikes', t: [0.41, 1], c, c2, shape, lay, r, h, n, w });
export const fxJet = (c: string, c2: string, r = 4.4, w = 1, n = 320): SkillLayer => ({ k: 'jet', t: [0.33, 0.97], c, c2, r, w, n });
export const fxBurst = (c: string, c2: string, r = 2.8, h = 1.4, n = 150): SkillLayer => ({ k: 'burst', t: [0.42, 0.92], c, c2, r, h, n });
export const fxRain = (shape: SolidShape, c: string, c2: string, r = 3, n = 16, w = 0.36, lay?: Lay): SkillLayer => ({ k: 'rain', t: [0.34, 1], c, c2, shape, r, n, h: 4.4, w, lay });
export const fxOrbit = (shape: SolidShape, c: string, c2: string, r = 1.8, n = 9, h = 2.1, w = 0.24): SkillLayer => ({ k: 'orbit', t: [0.04, 0.96], c, c2, shape, r, n, h, w });
/** Proyectiles en abanico. */
export const fxShots = (shape: SolidShape, c: string, c2: string, r = 4.6, n = 5, h = 1.8, w = 0.28): SkillLayer => ({ k: 'orbit', t: [0.06, 0.9], c, c2, shape, lay: 'line', r, n, h, w });
export const fxVortex = (c: string, c2: string, w = 1.7, h = 2.6, z = 0, n = 300): SkillLayer => ({ k: 'vortex', t: [0.28, 0.98], c, c2, r: z, h, w, n });
export const fxBeam = (c: string, c2: string, r = 5.6, w = 0.24): SkillLayer => ({ k: 'beam', t: [0.38, 0.94], c, c2, r, w });
export const fxBolt = (c: string, c2: string, lay: Lay = 'circle', n = 9, r = 3): SkillLayer => ({ k: 'bolt', t: [0.4, 0.94], c, c2, lay, n, r, h: 5, w: 0.6 });
export const fxDome = (c: string, r = 2.2): SkillLayer => ({ k: 'dome', t: [0.08, 0.96], c, r });
export const fxWave = (c: string, c2: string, r = 4.4, n = 4, h = 1.6, w = 0.9): SkillLayer => ({ k: 'wave', t: [0.37, 0.95], c, c2, r, n, h, w });
