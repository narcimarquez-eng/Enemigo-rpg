import * as THREE from 'three';
import type { BipedOptions, Frame, HeadKit } from './realisticKit';
import { place } from './realisticKit';
import type { Prim, V3 } from './sculptCore';
import { mirrored } from './sculptCore';

/** Anatomía fina de los realistas: músculos que se leen bajo la piel y cabezas humanas. */
const cap = (a: V3, b: V3, ra: number, rb: number, bone: string, reg: number, k: number, sub = false): Prim => ({ a, b, ra, rb, k, bone, reg, sub });
const ell = (a: V3, ra: V3 | number, bone: string, reg: number, k: number, rot?: V3, sub = false): Prim => ({ a, ra, k, bone, reg, rot, sub });

/** Abdominales, serratos, deltoides separados, tendones y venas sobre un `biped`. `g` = definición. */
export function anatomy(o: BipedOptions, g = 1): Prim[] {
  const d = o.sh - 0.45, A = o.arm, F = o.fore, L = o.leg, [hx, hy, hz] = o.head;
  const front = (y: number) => o.belly[2] * 0.3 + o.belly[2] * Math.sqrt(Math.max(0.05, 1 - ((y - 1.2) / o.belly[1]) ** 2));
  const side: Prim[] = [];
  for (const [y, h] of [[1.36, 0.036], [1.275, 0.038], [1.185, 0.04], [1.08, 0.055]]) side.push(ell([0.046, y, front(y) - 0.012], [0.04, h, 0.021 * g], 'torso', 0, 0.012));
  for (let i = 0; i < 4; i++) {
    const a = 0.95 + i * 0.05, y = 1.47 - i * 0.055, r = 1 - i * 0.04;
    side.push(cap([Math.sin(a) * o.chest[0] * r, y, Math.cos(a) * o.chest[2] * 0.95], [Math.sin(a + 0.5) * o.chest[0] * r, y + 0.045, Math.cos(a + 0.5) * o.chest[2]], 0.017 * g, 0.012, 'torso', 0, 0.014));
  }
  side.push(
    ell([o.belly[0] * 0.8, 1.12, o.belly[2] * 0.45], [0.055, 0.1, 0.05 * g], 'torso', 0, 0.03, [0, 0, 0.35]),
    cap([0.018, 1.67, o.chest[2] * 0.85], [0.075, hy - 0.05, hz - 0.075], 0.02, 0.025, 'neck', 0, 0.02),
    // deltoides en tres haces y surco con el bíceps
    ell([0.53 + d, 1.665, 0.075 * A], [0.05 * A, 0.12 * A, 0.055 * A], 'arm_L', 0, 0.016, [0, 0, 0.6]),
    ell([0.57 + d, 1.67, 0], [0.05 * A, 0.12 * A, 0.055 * A], 'arm_L', 0, 0.016, [0, 0, 0.6]),
    ell([0.53 + d, 1.665, -0.08 * A], [0.05 * A, 0.115 * A, 0.05 * A], 'arm_L', 2, 0.016, [0, 0, 0.6]),
    // antebrazo: supinador, tendones y venas
    cap([0.79 + d, 1.33, 0.02], [0.93 + d, 1.02, 0.085], 0.034 * F * g, 0.016 * F, 'elbow_L', 0, 0.014),
    cap([0.95 + d, 1.0, 0.1], [1.02 + d, 0.86, 0.135], 0.009, 0.008, 'elbow_L', 0, 0.012),
    cap([0.6 + d, 1.56, 0.125 * A], [0.74 + d, 1.36, 0.075 * A], 0.0065 * g, 0.006, 'arm_L', 0, 0.007),
    cap([0.83 + d, 1.24, 0.075 * F], [0.9 + d, 1.06, 0.1 * F], 0.0065 * g, 0.005, 'elbow_L', 0, 0.007),
  );
  for (let i = 0; i < 3; i++) side.push(cap([1.04 + d, 0.84, 0.13 - i * 0.035], [1.062 + d + 0.01 * i, 0.765, 0.18 - i * 0.045], 0.0065 * o.hand, 0.007 * o.hand, 'elbow_L', 4, 0.009));
  if (o.feet === 'plant') side.push(
    ell([0.21, 0.7, 0.115 * L], [0.045 * L, 0.095, 0.04 * L * g], 'leg_L', 0, 0.02, [-0.1, 0, 0.2]), ell([0.305, 0.72, 0.09 * L], [0.045 * L, 0.11, 0.045 * L * g], 'leg_L', 0, 0.02),
    ell([0.25, 0.39, -0.075 * L], [0.045 * L, 0.1, 0.045 * L * g], 'knee_L', 0, 0.018), ell([0.325, 0.4, -0.065 * L], [0.04 * L, 0.095, 0.04 * L * g], 'knee_L', 0, 0.018),
    cap([0.285, 0.27, -0.085 * L], [0.285, 0.09, -0.095], 0.016, 0.022, 'knee_L', 0, 0.02), ell([0.245, 0.115, -0.005], 0.026, 'knee_L', 0, 0.018), ell([0.325, 0.105, -0.01], 0.024, 'knee_L', 0, 0.018),
  );
  return [...mirrored(side), cap([0, 1.42, front(1.42) + 0.01], [0, 1.08, front(1.08) + 0.012], 0.008, 0.008, 'torso', 0, 0.016, true), ell([0, 1.115, front(1.115) + 0.008], [0.009, 0.014, 0.018], 'torso', 3, 0.012, undefined, true), ell([hx, (1.7 + hy) / 2, hz * 0.55 + 0.055], [0.016, 0.026, 0.02], 'neck', 0, 0.016)];
}

export interface HumanOptions { at: V3; s: number; brow?: number; jaw?: number; gaunt?: number; nose?: number; lips?: number; eyes?: boolean; open?: number; ears?: boolean }
/** Rostro humano: órbitas, pómulos, nariz con aletas, labios y orejas. */
export function humanHead(o: HumanOptions): HeadKit {
  const W = o.brow ?? 1, J = o.jaw ?? 1, G = o.gaunt ?? 0, N = o.nose ?? 1, M = o.lips ?? 1, open = o.open ?? 0;
  const side: Prim[] = [
    cap([0.014, 0.047, 0.127], [0.076, 0.049, 0.094], 0.0145 * W, 0.015 * W, 'head', 0, 0.02),
    ell([0.037, 0.02, 0.146], [0.029, 0.02, 0.026], 'head', 0, 0.016, undefined, true),
    ell([0.036, 0.019, 0.113], [0.021, 0.0195, 0.021], 'head', 0, 0.007),
    cap([0.017, 0.029, 0.133], [0.056, 0.03, 0.122], 0.0055, 0.0055, 'head', 0, 0.006),
    ell([0.0365, 0.0165, 0.134], [0.0175, 0.0068, 0.016], 'head', 3, 0.0025, [0, 0.12, -0.06], true),
    ell([0.068, -0.008, 0.092], [0.026, 0.018, 0.03], 'head', 0, 0.022),
    cap([0.026, -0.03, 0.146], [0.046, -0.074, 0.12], 0.0035, 0.004, 'head', 0, 0.012, true),
    ell([0.0145 * N, -0.026, 0.146], [0.011 * N, 0.0105, 0.014], 'head', 0, 0.006),
    ell([0.0085 * N, -0.036, 0.151], [0.0055, 0.006, 0.008], 'head', 3, 0.003, undefined, true),
    cap([0.004, -0.056, 0.141], [0.029, -0.0635, 0.122], 0.0085 * M, 0.0045, 'head', 3, 0.007),
    cap([0.0, -0.073 - open, 0.138], [0.026, -0.0685 - open * 0.6, 0.121], 0.0098 * M, 0.0045, 'jaw', 3, 0.007),
    cap([0.086 * J, -0.03, 0.0], [0.042 * J, -0.106 - open, 0.09], 0.024, 0.021, 'jaw', 0, 0.028),
    ell([0.098, 0.05, 0.045], [0.02, 0.035, 0.04], 'head', 0, 0.025, undefined, true),
  ];
  if (G > 0) side.push(ell([0.077, -0.055, 0.085], [0.02, 0.03 * G + 0.008, 0.035], 'head', 0, 0.026, undefined, true));
  if (o.ears !== false) side.push(ell([0.109, 0.002, -0.012], [0.011, 0.036, 0.023], 'head', 0, 0.007, [0.15, 0.45, 0.12]), ell([0.119, 0.004, -0.004], [0.007, 0.022, 0.012], 'head', 0, 0.005, [0.15, 0.45, 0.12], true));
  const prims: Prim[] = [
    ell([0, 0.066, -0.012], [0.106, 0.11, 0.135], 'head', 0, 0.05), ell([0, -0.012, 0.055], [0.084, 0.1, 0.076], 'head', 0, 0.05),
    ell([0, -0.052, 0.105], [0.044, 0.034, 0.03], 'head', 0, 0.022), ell([0, -0.09 - open, 0.07], [0.054 * J, 0.032, 0.05], 'jaw', 0, 0.03), ell([0, -0.114 - open, 0.11], [0.027 * J, 0.02, 0.02], 'jaw', 0, 0.022),
    cap([0, 0.034, 0.13], [0, -0.016, 0.157 + 0.006 * N], 0.0105, 0.0135 * N, 'head', 0, 0.012), ell([0, -0.024, 0.16 + 0.006 * N], [0.0155 * N, 0.014, 0.0145], 'head', 0, 0.007),
    ...mirrored(side), cap([0, -0.041, 0.15], [0, -0.052, 0.147], 0.004, 0.0045, 'head', 0, 0.006, true),
    ell([0, -0.0655 - open * 0.5, 0.137], [0.033, 0.0022 + open * 0.55, 0.024], 'jaw', 3, 0.0025, undefined, true),
  ];
  return {
    prims: place(prims, o.at, o.s),
    eyes: o.eyes === false ? [] : [1, -1].map((s) => ({ p: [o.at[0] + s * 0.036 * o.s, o.at[1] + 0.0185 * o.s, o.at[2] + 0.1135 * o.s] as V3, r: 0.0182 * o.s, yaw: 0.05 * s })),
    finish: (b, body) => {
      if (open < 0.004) return;
      for (const up of [true, false]) for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.2, p = new THREE.Vector3(Math.sin(a) * 0.036, up ? -0.0615 : -0.071 - open, 0.088 + Math.cos(a) * 0.036).multiplyScalar(o.s).add(new THREE.Vector3(...o.at));
        b.ivory.mesh(new THREE.SphereGeometry(1, 7, 5), new THREE.Matrix4().makeRotationY(a).scale(new THREE.Vector3(0.0042 * o.s, 0.007 * o.s, 0.003 * o.s)).setPosition(p), new THREE.Color('#c8b48a'), body.rigid(up ? 'head' : 'jaw'));
      }
    },
  };
}

/** Alarga o acorta las piernas de un bípedo; todo lo demás sube con ellas. Devuelve cuánto. */
export function legsTo(f: Frame, k: number): number {
  const up = 0.93 * (k - 1), m = (p: V3): V3 => [p[0], p[1] < 0.93 ? p[1] * k : p[1] + up, p[2]];
  for (const p of f.prims) { p.a = m(p.a); if (p.b) p.b = m(p.b); if (/^(leg|knee)/.test(p.bone) && Array.isArray(p.ra) && p.ra[1] > 0.09) p.ra = [p.ra[0], p.ra[1] * k, p.ra[2]]; }
  for (const c of f.claws) { c.a = m(c.a); c.b = m(c.b); }
  for (const j of Object.keys(f.joints)) f.joints[j] = m(f.joints[j]);
  return up;
}
