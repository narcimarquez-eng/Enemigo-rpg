import * as THREE from 'three';
import type { EnemyConfig } from '../types/enemy';
import { C, C0, RealisticSculpt, SCULPT_BONES, VOXEL, addClaws, digits, mixInto, v3 } from './realisticSculpts';
import { detailFor, detailTile } from './realisticDetail';
import {
  EyeLook, FineZone, PaintInput, PartBuffer, Prim, ReliefFn, SculptedBody, SkinPoint, V3,
  cell3, clamp01, eyeGeometry, eyeTexture, fbm3, mirrored, noise3, rng, smooth,
} from './sculptCore';

/**
 * Piezas anatómicas compartidas por los realistas V2: cuerpos bípedos y cuadrúpedos, cabezas con hocico
 * o rostro, pelaje, cuernos y dentaduras. Cada criatura las combina y les añade lo suyo.
 *
 * Zonas de color comunes: 0 piel · 1 vientre · 2 dorso · 3 mucosa · 4 extremidades · 5 brillo elemental.
 */
export type Claw = { a: V3; b: V3; r: number; bone: string };
export type EyeSpot = { p: V3; r: number; yaw: number; pitch?: number };
export type Style = 'hide' | 'scales' | 'fur' | 'stone' | 'bark' | 'slick' | 'chitin';

export interface Frame {
  joints: Record<string, V3>;
  bind: Record<string, V3>;
  prims: Prim[];
  claws: Claw[];
}

export interface Bufs {
  /** Cuernos, garras y dientes. */ ivory: PartBuffer;
  /** Pelo, cuero, tela, hojas. */ soft: PartBuffer;
  /** Interior de la boca. */ maw: PartBuffer;
  /** Lengua, membranas húmedas. */ wet: PartBuffer;
  /** Luz propia. */ glow: PartBuffer;
  /** Acero, bronce, oro. */ metal: PartBuffer;
}

const mul = (r: number | V3, s: number): number | V3 => (typeof r === 'number' ? r * s : [r[0] * s, r[1] * s, r[2] * s]);

/** Lleva volúmenes descritos en local a su sitio. */
export function place(prims: Prim[], at: V3, s = 1, from: V3 = [0, 0, 0]): Prim[] {
  const m = (p: V3): V3 => [at[0] + (p[0] - from[0]) * s, at[1] + (p[1] - from[1]) * s, at[2] + (p[2] - from[2]) * s];
  return prims.map((q) => ({ ...q, a: m(q.a), b: q.b && m(q.b), ra: mul(q.ra, s), rb: q.rb && q.rb * s, k: q.k * s }));
}

// ------------------------------------------------------------------ cuerpos

export interface BipedOptions {
  /** Media anchura de hombros. */ sh: number;
  chest: V3; belly: V3; hips: V3;
  /** Grosor de brazo, antebrazo, pierna y mano (1 = ogro). */
  arm: number; fore: number; leg: number; hand: number;
  nail: number;
  feet: 'plant' | 'digit' | 'hoof' | 'root';
  neck: [number, number];
  head: V3;
  muscle?: number;
}

export function biped(o: BipedOptions): Frame {
  const d = o.sh - 0.45, A = o.arm, F = o.fore, L = o.leg, m = o.muscle ?? 1;
  const digit = o.feet === 'digit' || o.feet === 'hoof';
  const knee: V3 = digit ? [0.25, 0.6, 0.15] : [0.27, 0.55, 0.075];
  const [hx, hy, hz] = o.head;
  const joints: Record<string, V3> = {
    pelvis: [0, 1, 0], torso: [0, 1.14, 0], neck: [0, 1.7, hz * 0.4], head: o.head, jaw: [hx, hy - 0.01, hz + 0.05],
    tail: [0, 0.98, -0.18], tailTip: [0, 0.72, -0.72],
    arm_L: [0.45 + d, 1.7, 0], elbow_L: [0.78 + d, 1.3, -0.03], arm_R: [-0.45 - d, 1.7, 0], elbow_R: [-0.78 - d, 1.3, -0.03],
    leg_L: [0.18, 0.93, 0], knee_L: knee, leg_R: [-0.18, 0.93, 0], knee_R: [-knee[0], knee[1], knee[2]],
  };
  const claws: Claw[] = [];
  const P: V3 = [1.035 + d, 0.815, 0.115], H = o.hand;
  const hp = (x: number, y: number, z: number): V3 => [P[0] + (x - 1.035) * H, P[1] + (y - 0.815) * H, P[2] + (z - 0.115) * H];
  const side: Prim[] = [
    { a: [0.19, 1.57, o.chest[2] * 0.55], ra: [0.2 * m, 0.13, 0.1 * m], rot: [0.1, 0.3, -0.25], k: 0.07, bone: 'torso', reg: 0 },
    { a: [0.31 + d * 0.6, 1.6, -0.08], b: [o.belly[0] * 0.62, 1.16, -0.07], ra: 0.12 * m, rb: 0.06, k: 0.09, bone: 'torso', reg: 2 },
    { a: [0.19, 1.66, -o.chest[2] * 0.75], ra: [0.13, 0.17, 0.07 * m], rot: [0.25, 0, 0.35], k: 0.05, bone: 'torso', reg: 2 },
    { a: [0.05, 1.72, o.chest[2] * 0.72], b: [0.36 + d, 1.76, 0.06], ra: 0.02, rb: 0.026, k: 0.04, bone: 'torso', reg: 0 },
    { a: [0.09, 1.82, hz * 0.25], b: [0.4 + d, 1.75, -0.02], ra: 0.085 * m, rb: 0.08 * A, k: 0.08, bone: 'torso', reg: 2 },
    { a: [0.5 + d, 1.69, 0], ra: [0.15 * A, 0.17 * A, 0.15 * A], rot: [0, 0, 0.55], k: 0.06, bone: 'arm_L', reg: 0 },
    { a: [0.47 + d, 1.68, 0], b: [0.78 + d, 1.3, -0.03], ra: 0.11 * A, rb: 0.072 * A, k: 0.05, bone: 'arm_L', reg: 0 },
    { a: [0.63 + d, 1.51, 0.055 * A], ra: [0.072 * A * m, 0.15, 0.068 * A * m], rot: [0, 0, 0.69], k: 0.035, bone: 'arm_L', reg: 0 },
    { a: [0.62 + d, 1.5, -0.07 * A], ra: [0.072 * A * m, 0.17, 0.062 * A * m], rot: [0, 0, 0.69], k: 0.035, bone: 'arm_L', reg: 2 },
    { a: [0.78 + d, 1.3, -0.03], b: [1.0 + d, 0.89, 0.09], ra: 0.078 * F, rb: 0.052 * F, k: 0.03, bone: 'elbow_L', reg: 0 },
    { a: [0.855 + d, 1.2, 0.02], ra: [0.09 * F * m, 0.17, 0.082 * F * m], rot: [-0.25, 0, 0.5], k: 0.04, bone: 'elbow_L', reg: 0 },
    { a: [0.795 + d, 1.295, -0.08], ra: 0.036 * F, k: 0.03, bone: 'elbow_L', reg: 2 },
    { a: P, ra: [0.054 * H, 0.095 * H, 0.084 * H], rot: [-0.3, 0, 0.42], k: 0.035, bone: 'elbow_L', reg: 4 },
    { a: [o.hips[0] * 0.5, 0.97, -0.1], ra: [0.15 * L, 0.15, 0.13], k: 0.06, bone: 'pelvis', reg: 0 },
  ];
  const f: Array<[V3, V3, V3, number, number]> = [
    [[1.04, 0.755, 0.19], [1.075, 0.655, 0.215], [1.06, 0.575, 0.205], 0.03, 1],
    [[1.065, 0.74, 0.145], [1.105, 0.63, 0.155], [1.085, 0.54, 0.145], 0.032, 1.1],
    [[1.075, 0.74, 0.095], [1.115, 0.635, 0.09], [1.095, 0.55, 0.08], 0.031, 1],
    [[1.07, 0.755, 0.05], [1.1, 0.67, 0.03], [1.085, 0.6, 0.02], 0.027, 0.85],
    [[0.99, 0.84, 0.18], [0.975, 0.765, 0.24], [0.985, 0.695, 0.262], 0.033, 0.95],
  ];
  side.push(...digits(f.map(([a, b, c, r, n]) => ({ pts: [hp(...a), hp(...b), hp(...c)], r: r * H * (0.75 + 0.25 * F), claw: o.nail * n })), 'elbow_L', 4, claws));

  if (digit) {
    side.push(
      { a: [0.17, 0.92, -0.01], b: knee, ra: 0.165 * L, rb: 0.098 * L, k: 0.05, bone: 'leg_L', reg: 0 },
      { a: [0.21, 0.8, 0.09], ra: [0.12 * L * m, 0.2, 0.1 * L * m], rot: [-0.4, 0, 0.12], k: 0.05, bone: 'leg_L', reg: 0 },
      { a: [0.2, 0.8, -0.1], ra: [0.1 * L, 0.18, 0.09 * L], rot: [-0.3, 0, 0.1], k: 0.05, bone: 'leg_L', reg: 2 },
      { a: knee, b: [0.26, 0.31, -0.13], ra: 0.095 * L, rb: 0.052 * L, k: 0.03, bone: 'knee_L', reg: 0 },
      { a: [0.26, 0.48, -0.03], ra: [0.08 * L * m, 0.13, 0.08 * L * m], rot: [0.75, 0, 0], k: 0.04, bone: 'knee_L', reg: 0 },
      { a: [0.26, 0.31, -0.14], b: [0.27, 0.1, 0.0], ra: 0.052 * L, rb: 0.052 * L, k: 0.02, bone: 'knee_L', reg: 4 }
    );
    if (o.feet === 'hoof') for (const t of [-1, 1]) side.push({ a: [0.27 + t * 0.042, 0.055, 0.06], ra: [0.05, 0.06, 0.095], rot: [0.15, t * 0.12, 0], k: 0.012, bone: 'knee_L', reg: 4 });
    else {
      side.push({ a: [0.27, 0.06, 0.05], ra: [0.088, 0.05, 0.1], k: 0.03, bone: 'knee_L', reg: 4 });
      side.push(...digits([-1.1, -0.35, 0.4, 1.1].map((t) => ({ pts: [[0.27 + t * 0.045, 0.05, 0.1], [0.27 + t * 0.062, 0.06, 0.18 - Math.abs(t) * 0.02], [0.27 + t * 0.07, 0.032, 0.235 - Math.abs(t) * 0.025]] as V3[], r: 0.032, claw: Math.max(0.03, o.nail * 0.8) })), 'knee_L', 4, claws));
    }
  } else {
    side.push(
      { a: [0.18, 0.91, 0], b: [0.27, 0.56, 0.065], ra: 0.165 * L, rb: 0.11 * L, k: 0.05, bone: 'leg_L', reg: 0 },
      { a: [0.235, 0.78, 0.08], ra: [0.125 * L * m, 0.21, 0.105 * L * m], rot: [-0.12, 0, 0.16], k: 0.05, bone: 'leg_L', reg: 0 },
      { a: [0.27, 0.545, 0.115 * L], ra: [0.065 * L, 0.07, 0.048], k: 0.03, bone: 'knee_L', reg: 2 },
      { a: [0.27, 0.55, 0.06], b: [0.285, 0.12, -0.02], ra: 0.104 * L, rb: 0.07 * L, k: 0.03, bone: 'knee_L', reg: 0 },
      { a: [0.285, 0.38, -0.035], ra: [0.1 * L * m, 0.165, 0.095 * L * m], rot: [0.1, 0, 0], k: 0.045, bone: 'knee_L', reg: 0 },
      { a: [0.285, 0.12, 0], b: [0.305, 0.055, 0.14], ra: 0.066 * L, rb: 0.055, k: 0.04, bone: 'knee_L', reg: 4 },
      { a: [0.285, 0.06, -0.06], ra: [0.066, 0.06, 0.07], k: 0.03, bone: 'knee_L', reg: 4 }
    );
    if (o.feet === 'plant')
      side.push(...digits([[0.235, 0.225, 0.25, 0.04], [0.29, 0.295, 0.262, 0.034], [0.34, 0.355, 0.24, 0.031], [0.38, 0.402, 0.205, 0.027]].map(([x0, x1, z, r]) => ({ pts: [[x0, 0.045, z - 0.07], [x1, 0.037, z]] as V3[], r, claw: o.nail * 0.7 })), 'knee_L', 4, claws));
    else
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283 + 0.4, c = Math.cos(a), s = Math.sin(a);
        side.push({ a: [0.29 + c * 0.05, 0.1, s * 0.05], b: [0.29 + c * 0.17, 0.03, 0.03 + s * 0.2], ra: 0.058, rb: 0.022, k: 0.04, bone: 'knee_L', reg: 4 });
      }
  }
  const prims: Prim[] = [
    { a: [0, 0.99, -0.02], ra: o.hips, k: 0, bone: 'pelvis', reg: 0 },
    { a: [0, 1.2, o.belly[2] * 0.3], ra: o.belly, k: 0.1, bone: 'torso', reg: 1 },
    { a: [0, 1.5, 0], ra: o.chest, k: 0.1, bone: 'torso', reg: 0 },
    { a: [0, 1.7, -0.08], ra: [o.chest[0] * 0.9, 0.17, 0.18], k: 0.1, bone: 'torso', reg: 2 },
    { a: [0, 1.68, 0.02], b: [hx, hy - 0.03, hz - 0.04], ra: o.neck[0], rb: o.neck[1], k: 0.08, bone: 'neck', reg: 0 },
    ...mirrored(side),
    { a: [0, 1.64, o.chest[2] * 1.2], b: [0, 1.42, o.chest[2] * 1.4], ra: 0.03, rb: 0.012, k: 0.05, bone: 'torso', reg: 0, sub: true },
    { a: [0, 1.7, -0.31], b: [0, 1.15, -0.25], ra: 0.03, rb: 0.03, k: 0.06, bone: 'torso', reg: 2, sub: true },
  ];
  return { joints, bind: { arm_L: [0, 0, 0.42], arm_R: [0, 0, -0.42] }, prims, claws };
}

export interface QuadOptions {
  y: number; front: number; rear: number; width: number;
  chest: V3; belly: V3; hips: V3;
  legF: number; legR: number;
  feet: 'paw' | 'pillar';
  neck: [number, number]; head: V3;
  tail: [number, number];
  nail: number;
}

export function quadruped(o: QuadOptions): Frame {
  const { y, front: zf, rear: zr, width: w } = o, [hx, hy, hz] = o.head;
  const el: V3 = [w + 0.05, y * 0.56, zf - 0.09], kn: V3 = [w + 0.05, y * 0.6, zr + 0.17];
  const tl = o.tail[0];
  const t1: V3 = [0, y - 0.1 - tl * 0.12, zr - 0.2 - tl * 0.45], t2: V3 = [0.05, y - 0.2 - tl * 0.05, zr - 0.2 - tl];
  const joints: Record<string, V3> = {
    pelvis: [0, y, zr], torso: [0, y + 0.02, (zf + zr) / 2], neck: [0, y + 0.08, zf + 0.12], head: o.head, jaw: [hx, hy - 0.02, hz + 0.05],
    tail: [0, y, zr - 0.18], tailTip: t1,
    arm_L: [w, y - 0.03, zf], elbow_L: el, arm_R: [-w, y - 0.03, zf], elbow_R: [-el[0], el[1], el[2]],
    leg_L: [w * 0.95, y - 0.02, zr], knee_L: kn, leg_R: [-w * 0.95, y - 0.02, zr], knee_R: [-kn[0], kn[1], kn[2]],
  };
  const claws: Claw[] = [], F = o.legF, R = o.legR, pillar = o.feet === 'pillar';
  const hock: V3 = [w + 0.05, y * 0.33, zr - (pillar ? 0.03 : 0.12)];
  const side: Prim[] = [
    { a: [w * 0.85, y + 0.02, zf - 0.02], ra: [0.11 * F, 0.23, 0.17 * F], rot: [0.3, 0, 0.18], k: 0.07, bone: 'arm_L', reg: 0 },
    { a: [w, y - 0.05, zf], b: el, ra: 0.115 * F, rb: 0.075 * F, k: 0.045, bone: 'arm_L', reg: 0 },
    { a: el, b: [w + 0.04, 0.13, zf + 0.01], ra: 0.075 * F, rb: (pillar ? 0.075 : 0.046) * F, k: 0.025, bone: 'elbow_L', reg: 0 },
    { a: [w + 0.05, y * 0.46, zf - 0.05], ra: [0.068 * F, 0.12, 0.068 * F], k: 0.03, bone: 'elbow_L', reg: 0 },
    { a: [w * 0.85, y - 0.03, zr], ra: [0.12 * R, 0.24, 0.2 * R], rot: [-0.35, 0, 0.2], k: 0.07, bone: 'leg_L', reg: 0 },
    { a: [w * 0.95, y - 0.06, zr + 0.03], b: kn, ra: 0.13 * R, rb: 0.082 * R, k: 0.05, bone: 'leg_L', reg: 0 },
    { a: kn, b: hock, ra: 0.08 * R, rb: (pillar ? 0.075 : 0.045) * R, k: 0.03, bone: 'knee_L', reg: 0 },
    { a: hock, b: [w + 0.05, 0.12, zr + 0.01], ra: (pillar ? 0.075 : 0.045) * R, rb: (pillar ? 0.078 : 0.044) * R, k: 0.02, bone: 'knee_L', reg: 0 },
  ];
  for (const [z, bone, k] of [[zf + 0.03, 'elbow_L', F], [zr + 0.03, 'knee_L', R]] as Array<[number, string, number]>) {
    side.push({ a: [w + 0.045, pillar ? 0.075 : 0.055, z], ra: pillar ? [0.1 * k, 0.08, 0.11 * k] : [0.066 * k, 0.046, 0.075 * k], k: 0.03, bone, reg: 4 });
    if (pillar) for (const t of [-1, 0, 1]) side.push({ a: [w + 0.045 + t * 0.06 * k, 0.05, z + 0.085 * k - Math.abs(t) * 0.025], ra: [0.036 * k, 0.05, 0.034 * k], k: 0.008, bone, reg: 4 });
    else side.push(...digits([-1.1, -0.4, 0.4, 1.1].map((t) => ({ pts: [[w + 0.045 + t * 0.032 * k, 0.05, z + 0.04], [w + 0.045 + t * 0.045 * k, 0.052, z + 0.105 - Math.abs(t) * 0.014], [w + 0.045 + t * 0.05 * k, 0.03, z + 0.145 - Math.abs(t) * 0.018]] as V3[], r: 0.027 * k, claw: o.nail })), bone, 4, claws));
  }
  const prims: Prim[] = [
    { a: [0, y, zr], ra: o.hips, k: 0, bone: 'pelvis', reg: 0 },
    { a: [0, y - 0.05, (zf + zr) / 2], ra: o.belly, k: 0.12, bone: 'torso', reg: 1 },
    { a: [0, y + 0.02, zf - 0.1], ra: o.chest, k: 0.1, bone: 'torso', reg: 0 },
    { a: [0, y + o.hips[1] * 0.75, zr], b: [0, y + o.chest[1] * 0.75, zf - 0.08], ra: 0.075, rb: 0.09, k: 0.09, bone: 'torso', reg: 2 },
    { a: [0, y + 0.06, zf + 0.05], b: [hx, hy - 0.02, hz - 0.05], ra: o.neck[0], rb: o.neck[1], k: 0.08, bone: 'neck', reg: 0 },
    ...mirrored(side),
    { a: [0, y - 0.02, zr - 0.12], b: t1, ra: o.tail[1], rb: o.tail[1] * 0.62, k: 0.07, bone: 'tail', reg: 0 },
    { a: t1, b: t2, ra: o.tail[1] * 0.62, rb: o.tail[1] * 0.18, k: 0.03, bone: 'tailTip', reg: 0 },
  ];
  return { joints, bind: {}, prims, claws };
}

// ------------------------------------------------------------------ cabezas

export interface HeadKit {
  prims: Prim[];
  eyes: EyeSpot[];
  finish: (b: Bufs, body: SculptedBody) => void;
}

export interface MuzzleOptions {
  at: V3; s: number;
  skull: V3;
  /** Largo del hocico, grosor base y punta, caída de la punta. */
  L: number; w: [number, number]; drop: number;
  gape: number;
  eye: { p: V3; r: number; yaw: number };
  brow: number;
  teeth: { n: number; len: number; fang: number };
  nose?: 'wet' | 'bull' | 'slit';
  tooth?: string;
  tongue?: string;
}

/** Cabeza de bestia: hocico cónico, mandíbula articulada, boca hendida con dientes. */
export function muzzleHead(o: MuzzleOptions): HeadKit {
  const { L, w: [w0, w1], drop, gape: g } = o, slope = -drop / L;
  const yM = (z: number) => -w1 * 0.72 + slope * z; // línea de la boca
  const e = o.eye.p, er = o.eye.r, Y = o.eye.yaw, out: V3 = [Math.sin(Y), 0, Math.cos(Y)];
  const side: Prim[] = [
    { a: [w0 * 0.92, 0.055, 0.02], b: [w0 * 0.5, 0.03, L * 0.45], ra: 0.026 * o.brow, rb: 0.016, k: 0.022, bone: 'head', reg: 2 },
    { a: [w0 * 0.95, -0.045, 0], ra: [0.045, 0.075, 0.085], k: 0.04, bone: 'head', reg: 0 },
    { a: [w0 * 0.72, -0.005, L * 0.35], b: [w1 * 0.7, yM(L) + w1 * 0.62, L * 0.92], ra: w0 * 0.34, rb: w1 * 0.55, k: 0.025, bone: 'head', reg: 0 },
    { a: [e[0] + out[0] * er * 0.7, e[1], e[2] + out[2] * er * 0.7], ra: [er * 0.95, er * 0.85, er * 1.05], k: 0.016, bone: 'head', reg: 0, sub: true },
    { a: e, ra: er * 1.24, k: 0.008, bone: 'head', reg: 0 },
    { a: [e[0] + out[0] * er * 0.95, e[1] - er * 0.05, e[2] + out[2] * er * 0.95], ra: [er * 0.98, er * 0.39, er * 0.98], rot: [0.32, Y, 0], k: 0.004, bone: 'head', reg: 3, sub: true },
    { a: [w0 * 0.7, yM(0.03) - g - 0.02, 0.03], b: [w1 * 0.42, yM(L) - g - w1 * 0.32, L * 0.9], ra: w0 * 0.42, rb: w1 * 0.48, k: 0.025, bone: 'jaw', reg: 0 },
  ];
  const nr = o.nose === 'bull' ? 0.42 : 0.26;
  side.push({ a: [w1 * 0.42, -drop + w1 * 0.12, L + w1 * 0.72], ra: [w1 * nr, w1 * nr * 0.8, w1 * 0.4], k: 0.006, bone: 'head', reg: 3, sub: true });
  const prims: Prim[] = [
    { a: [0, 0.02, 0], ra: o.skull, k: 0.05, bone: 'head', reg: 0 },
    { a: [0, 0.005, 0.05], b: [0, -drop, L], ra: w0, rb: w1, k: 0.045, bone: 'head', reg: 0 },
    { a: [0, yM(0) - g - 0.03, 0.02], b: [0, yM(L) - g - w1 * 0.45, L * 0.9], ra: w0 * 0.55, rb: w1 * 0.55, k: 0.03, bone: 'jaw', reg: 1 },
    ...(o.nose === 'slit' ? [] : [{ a: [0, -drop + w1 * 0.25, L + w1 * 0.55], ra: [w1 * (o.nose === 'bull' ? 0.95 : 0.62), w1 * 0.55, w1 * 0.55], k: 0.012, bone: 'head', reg: 3 } as Prim]),
    ...mirrored(side),
    { a: [0, yM(L * 0.72) - g * 0.5, L * 0.72], ra: [w0 * 1.7, 0.007 + g * 0.5, L * 0.56], rot: [-slope * 0.95, 0, 0], k: 0.007, bone: 'jaw', reg: 3, sub: true },
  ];
  const T = (p: V3) => new THREE.Vector3(o.at[0] + p[0] * o.s, o.at[1] + p[1] * o.s, o.at[2] + p[2] * o.s);
  return {
    prims: place(prims, o.at, o.s),
    eyes: [1, -1].map((s) => ({ p: T([e[0] * s, e[1], e[2]]).toArray() as V3, r: er * o.s, yaw: Y * s })),
    finish: (b, body) => {
      const head = body.rigid('head'), jaw = body.rigid('jaw'), rd = rng(31), col = C(o.tooth ?? '#e6d9b4'), gum = C('#6d3a2a');
      const n = o.teeth.n;
      if (o.teeth.len > 0.003) for (const s of [1, -1])
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), z = L * (0.34 + 0.66 * t), x = (w0 * 0.78 + (w1 * 0.62 - w0 * 0.78) * t) * (1 - 0.35 * t ** 6);
          const big = i === n - 2 ? o.teeth.fang : (i % 3 === 1 ? 1.3 : 0.8) * (0.85 + rd() * 0.3);
          for (const up of [true, false]) {
            if (!up && i % 2) continue;
            const len = o.teeth.len * big * (up ? 1 : 0.85), dir = up ? -1 : 1, y = yM(z) + (up ? 0.012 : -g - 0.012);
            b.ivory.sweep({
              pts: [T([s * x, y - dir * 0.008, z]), T([s * (x + 0.003), y + dir * len * 0.55, z + 0.002]), T([s * x, y + dir * len, z - len * 0.22])],
              segs: 8, rings: 6, r: (q) => 0.0075 * o.s * Math.sqrt(big) * Math.pow(1 - q, 0.7), color: (q) => gum.clone().lerp(col, smooth(0, 0.35, q)), skin: up ? head : jaw,
            });
          }
        }
      b.maw.mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.Matrix4().makeRotationX(-slope).scale(v3([w0 * 0.82 * o.s, (0.012 + g * 0.5) * o.s, L * 0.44 * o.s])).setPosition(T([0, yM(L * 0.42) - g * 0.5, L * 0.42])), C0, head);
      const tc = C(o.tongue ?? '#8c3a42');
      b.wet.sweep({ pts: [T([0, yM(L * 0.3) - g * 0.8, L * 0.3]), T([0, yM(L * 0.65) - g * 0.72, L * 0.65]), T([0, yM(L * 0.92) - g * 0.9, L * 0.95])], segs: 12, rings: 12, flat: 0.32, r: (t) => w1 * 0.52 * o.s * Math.sqrt(1 - t * t * 0.9), color: () => tc, skin: jaw });
    },
  };
}

export interface FaceOptions {
  at: V3; s: number;
  /** Hundimiento de mejillas y ojos 0..1. */ gaunt: number;
  jaw: number; ears: 'long' | 'bat' | 'none'; nose: 'broad' | 'hollow' | 'hook';
  brow?: number; fangs: number; eyeR?: number;
}

/** Rostro humanoide deforme. */
export function faceHead(o: FaceOptions): HeadKit {
  const J = o.jaw, G = o.gaunt, W = o.brow ?? 1;
  const side: Prim[] = [
    { a: [0.018, 0.084, 0.158], b: [0.09, 0.106, 0.122], ra: 0.026 * W, rb: 0.028 * W, k: 0.03, bone: 'head', reg: 2 },
    { a: [0.058, 0.02, 0.158], b: [0.118, 0.034, 0.06], ra: 0.032, rb: 0.03, k: 0.03, bone: 'head', reg: 0 },
    { a: [0.056, 0.054, 0.19], ra: [0.034, 0.026, 0.03], k: 0.018, bone: 'head', reg: 3, sub: true },
    { a: [0.053, 0.054, 0.155], ra: 0.0315, k: 0.008, bone: 'head', reg: 0 },
    { a: [0.055, 0.052, 0.182], ra: [0.027, 0.0125, 0.026], rot: [0, 0, 0.3], k: 0.004, bone: 'head', reg: 3, sub: true },
    { a: [0.042, -0.01, 0.2], b: [0.082, -0.058, 0.165], ra: 0.014, rb: 0.015, k: 0.018, bone: 'head', reg: 0 },
    { a: [0.1 * J, -0.01, 0.03], b: [0.05 * J, -0.09, 0.155], ra: 0.042, rb: 0.036, k: 0.035, bone: 'jaw', reg: 0 },
  ];
  if (G > 0) side.push({ a: [0.105, -0.035, 0.11], ra: [0.035, 0.045 * G + 0.01, 0.055], k: 0.035, bone: 'head', reg: 0, sub: true });
  if (J > 1.2) side.push({ a: [0.088, -0.035, 0.09], ra: [0.045, 0.055, 0.07], k: 0.03, bone: 'head', reg: 0 });
  if (o.ears === 'long')
    side.push({ a: [0.12, 0.06, -0.01], b: [0.29, 0.13, -0.09], ra: 0.034, rb: 0.007, k: 0.02, bone: 'head', reg: 0 });
  if (o.ears === 'bat')
    side.push({ a: [0.15, 0.15, -0.02], ra: [0.06, 0.13, 0.018], rot: [0, 0.35, -0.5], k: 0.02, bone: 'head', reg: 0 }, { a: [0.155, 0.15, 0.002], ra: [0.04, 0.1, 0.014], rot: [0, 0.35, -0.5], k: 0.008, bone: 'head', reg: 3, sub: true });
  const mid: Prim[] =
    o.nose === 'hollow'
      ? [{ a: [0, 0.015, 0.215], ra: [0.018, 0.028, 0.03], k: 0.006, bone: 'head', reg: 3, sub: true }]
      : o.nose === 'hook'
        ? [{ a: [0, 0.075, 0.175], b: [0, 0.0, 0.245], ra: 0.015, rb: 0.022, k: 0.016, bone: 'head', reg: 0 }, { a: [0, -0.018, 0.232], ra: 0.014, k: 0.012, bone: 'head', reg: 0 }]
        : [{ a: [0, 0.07, 0.17], b: [0, 0.005, 0.22], ra: 0.018, rb: 0.028, k: 0.022, bone: 'head', reg: 0 }, { a: [0, -0.008, 0.233], ra: [0.036, 0.026, 0.024], k: 0.014, bone: 'head', reg: 3 }];
  const prims: Prim[] = [
    { a: [0, 0.07, 0.03], ra: [0.122, 0.125, 0.145], k: 0.06, bone: 'head', reg: 0 },
    { a: [0, 0.02, 0.09], ra: [0.092, 0.085, 0.095], k: 0.04, bone: 'head', reg: 0 },
    { a: [0, -0.038, 0.16], ra: [0.07, 0.044, 0.058], k: 0.035, bone: 'head', reg: 0 },
    { a: [0, -0.104, 0.16], ra: [0.056 * J, 0.034, 0.05], k: 0.035, bone: 'jaw', reg: 0 },
    ...mid, ...mirrored(side),
    { a: [0, -0.066, 0.18], ra: [0.076, 0.015, 0.09], k: 0.007, bone: 'jaw', reg: 3, sub: true },
  ];
  const T = (p: V3) => new THREE.Vector3(o.at[0] + p[0] * o.s, o.at[1] + p[1] * o.s, o.at[2] + p[2] * o.s);
  const er = o.eyeR ?? 0.0272;
  return {
    prims: place(prims, o.at, o.s),
    eyes: [1, -1].map((s) => ({ p: T([0.053 * s, 0.054, 0.155]).toArray() as V3, r: er * o.s, yaw: 0.05 * s })),
    finish: (b, body) => {
      const col = C('#d9caa0'), root = C('#5b3d20');
      const tooth = (x: number, len: number, r: number, up: boolean) =>
        b.ivory.sweep({
          pts: [T([x, up ? -0.05 : -0.084, 0.196]), T([x * 1.05, (up ? -0.05 : -0.084) + (up ? -1 : 1) * len * 0.5, 0.207]), T([x, (up ? -0.05 : -0.084) + (up ? -1 : 1) * len, 0.2])],
          segs: 9, rings: 8, r: (t) => r * o.s * Math.pow(1 - t, 0.6), color: (t) => root.clone().lerp(col, smooth(0, 0.4, t)), skin: body.rigid(up ? 'head' : 'jaw'),
        });
      for (const s of [1, -1]) {
        tooth(s * 0.04, 0.034 * o.fangs, 0.0105, true); tooth(s * 0.024, 0.017, 0.008, true); tooth(s * 0.009, 0.015, 0.009, true);
        tooth(s * 0.032, 0.026 * o.fangs, 0.0095, false); tooth(s * 0.011, 0.015, 0.0085, false);
      }
      b.maw.mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.Matrix4().makeScale(0.066 * o.s, 0.017 * o.s, 0.06 * o.s).setPosition(T([0, -0.066, 0.14])), C0, body.rigid('head'));
    },
  };
}

// ------------------------------------------------------------------ añadidos

export function horn(b: PartBuffer, pts: V3[], r: number, skin: SkinPoint, a: string, z: string, ridges = 90, segs = 14) {
  const A = C(a), Z = C(z);
  b.sweep({
    pts: pts.map(v3), segs, rings: Math.round(Math.min(48, 12 + ridges / 3)), r: (t) => r * Math.pow(1 - t, 0.72),
    bump: (t, q) => 1 + 0.05 * Math.sin(t * ridges) * (1 - t) + 0.03 * Math.sin(q * 6 + t * 3),
    color: (t) => A.clone().lerp(Z, smooth(0.1, 1, t)).multiplyScalar(0.85 + 0.2 * Math.sin(t * ridges)), skin,
  });
}

export function fur(
  b: PartBuffer, body: SculptedBody,
  o: { d: number; len: (p: V3) => number; w: number; a: string; z: string; on: (v: PaintInput) => boolean; flow: (p: V3) => V3; lift?: number; seed?: number }
) {
  const A = C(o.a), Z = C(o.z), rd = rng(o.seed ?? 5), lift = o.lift ?? 0.3;
  for (const { p, n } of body.scatter(o.d, o.seed ?? 5, o.on)) {
    const q = p.toArray() as V3, len = o.len(q) * (0.7 + rd() * 0.6);
    if (len < 0.004) continue;
    const f = v3(o.flow(q)).add(new THREE.Vector3((rd() - 0.5) * 0.5, (rd() - 0.5) * 0.3, (rd() - 0.5) * 0.5));
    f.addScaledVector(n, -f.dot(n) * 0.85).normalize();
    const col = A.clone().lerp(Z, clamp01(fbm3(q[0] * 5, q[1] * 5, q[2] * 5) * 1.3 - 0.3 + (rd() - 0.5) * 0.5));
    b.sweep({
      pts: [p.clone().addScaledVector(n, -0.006), p.clone().addScaledVector(n, len * lift).addScaledVector(f, len * 0.45), p.clone().addScaledVector(n, len * lift * 0.7).addScaledVector(f, len)],
      segs: 3, rings: 3, flat: 0.4, up: n, r: (t) => o.w * Math.min(1, len / 0.055) * (t < 0.3 ? 0.7 + t : 1.43 * (1 - t)) + 0.0004,
      color: (t) => col.clone().multiplyScalar(0.4 + 0.75 * t), skin: body.skinAt(...q),
    });
  }
}

/** Faldón de tiras (cuero, tela podrida, algas) con cinturón. */
export function loincloth(b: PartBuffer, body: SculptedBody, o: { a: string; z: string; belt: string; len: number; n?: number; y?: number; wide?: number }) {
  const y0 = o.y ?? 0.985, A = C(o.a), Z = C(o.z), B = C(o.belt), rd = rng(17), n = o.n ?? 16;
  const at = (a: number, y: number, off: number) => {
    const s = Math.sin(a), c = Math.cos(a);
    return body.cast([s * 0.8, y, c * 0.8], [-s, 0, -c]).add(new THREE.Vector3(s * off, 0, c * off));
  };
  b.sweep({ pts: Array.from({ length: 33 }, (_, i) => at((i / 32) * 6.2832, y0 - Math.cos((i / 32) * 6.2832) * 0.03, 0.018)), segs: 8, rings: 96, flat: 1.5, r: () => 0.02, color: (t) => B.clone().multiplyScalar(0.6 + 0.4 * noise3(t * 60, 0, 1)), skin: body.rigid('pelvis') });
  const thigh = (p: THREE.Vector3): SkinPoint => {
    const w = smooth(y0, y0 - 0.27, p.y) * 0.85 * smooth(0.02, 0.13, Math.abs(p.x)), r = body.rigid('pelvis');
    return { idx: [r.idx[0], body.rigid(p.x > 0 ? 'leg_L' : 'leg_R').idx[0], 0, 0], w: [1 - w, w, 0, 0] };
  };
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + k * 0.2, fr = Math.abs(Math.cos(a)), len = o.len * (0.45 + 0.55 * fr * fr) * (0.75 + rd() * 0.4), top = at(a, y0 - 0.02, 0.008 + k * 0.012);
      const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), tone = 0.65 + rd() * 0.45, tear = rd() * 6;
      b.sweep({
        pts: [top, top.clone().addScaledVector(out, 0.045).add(new THREE.Vector3(0, -len * 0.5, 0)), top.clone().addScaledVector(out, 0.035).add(new THREE.Vector3((rd() - 0.5) * 0.04, -len, 0))],
        segs: 12, rings: 9, flat: 0.08, up: out, r: (t) => (o.wide ?? 0.08) * (1 - 0.2 * t) * (t > 0.9 ? 1 - (t - 0.9) * 9 : 1),
        bump: (t, q) => 1 + 0.16 * t * Math.sin(t * 13 + tear + Math.sign(Math.cos(q)) * 2),
        color: (t) => A.clone().lerp(Z, t * 0.7).multiplyScalar(tone), skin: thigh,
      });
    }
}

// ------------------------------------------------------------------ montaje

const ridge = (v: number, w: number) => 1 - smooth(0, w, Math.abs(v - 0.5) * 2);

function reliefFor(style: Style, headAt: V3, headR: number): ReliefFn {
  return (x, y, z, reg) => {
    const hd = 1 - smooth(headR * 0.75, headR * 1.1, Math.hypot(x - headAt[0], y - headAt[1], z - headAt[2]));
    const wet = 1 - reg[3];
    if (style === 'scales') {
      const s = hd > 0.5 ? 44 : reg[4] > 0.5 ? 36 : 21, c = cell3(x * s, y * s * (reg[1] > 0.5 ? 1.7 : 1), z * s);
      return (smooth(0, 0.32, c[1] - c[0]) - 0.5) * (hd > 0.5 ? 0.0032 : reg[2] > 0.5 ? 0.0075 : 0.005) * (0.7 + 0.6 * c[2]) * wet;
    }
    if (style === 'stone') {
      const c = cell3(x * 7, y * 7, z * 7), d = c[1] - c[0], id = c[2];
      const e = cell3(x * 34, y * 34, z * 34);
      return (-(1 - smooth(0, 0.07, d)) * 0.012 * (1 - hd * 0.8) + (id - 0.5) * 0.008 * (1 - hd) + (e[1] - e[0] - 0.4) * 0.0022 - ridge(noise3(x * 13, y * 13, z * 13), 0.05) * 0.003) * wet;
    }
    if (style === 'bark') {
      const w = noise3(x * 5, y * 3, z * 5) * 3, a = Math.atan2(z, Math.abs(x) + 0.01);
      const v = noise3(x * 24 + w, y * 4.5 + a, z * 24 + w);
      return ((smooth(0.3, 0.6, v) - 0.5) * 0.024 * (1 - hd * 0.62) + (noise3(x * 60, y * 22, z * 60) - 0.5) * 0.005) * wet;
    }
    if (style === 'chitin') {
      const c = cell3(x * 30, y * 30, z * 30);
      return ((c[1] - c[0]) * 0.0022 + (c[2] > 0.8 ? (1 - smooth(0.05, 0.3, c[0])) * 0.006 : 0)) * wet;
    }
    if (style === 'slick') {
      const c = cell3(x * 16, y * 16, z * 16);
      return ((c[2] > 0.7 ? (1 - smooth(0.05, 0.26, c[0])) * 0.007 : 0) - ridge(noise3(x * 6, y * 24, z * 6), 0.16) * 0.004 * reg[1]) * wet;
    }
    const s = hd > 0.5 ? 90 : 42, c = cell3(x * s, y * s, z * s), w = noise3(x * 6, y * 6, z * 6) * 1.6;
    let h = (c[1] - c[0]) * (hd > 0.5 ? 0.0009 : 0.0017) - ridge(noise3(x * 5 + w, y * 19 + w, z * 5), 0.2) * 0.0045 * (0.35 + reg[1] * 0.5 + hd * 0.2);
    if (style === 'hide') h += (1 - smooth(0, 0.035, Math.abs(noise3(x * 8 + 3, y * 8, z * 8) - 0.5))) * 0.003 * reg[0] * (1 - hd);
    return h * wet;
  };
}

export interface CreatureSpec {
  frame: Frame;
  head: HeadKit;
  extra?: Prim[];
  style: Style;
  fine: FineZone[];
  /** Centro y radio de la cabeza para afinar el relieve. */ headR: number;
  eye: EyeLook;
  eyeGlow?: number;
  nails: [string, string];
  flesh?: string;
  glow?: string;
  gloss?: number;
  tint?: (v: PaintInput, out: THREE.Color, cfg: EnemyConfig) => void;
  parts?: (b: Bufs, body: SculptedBody, tier: number) => void;
}

export function buildCreature(name: string, cfg: EnemyConfig, wireframe: boolean, o: CreatureSpec): RealisticSculpt {
  const vox = VOXEL[cfg.morphology.meshDensity ?? 'high'], tier = vox / 0.0135;
  const hc = o.head.eyes.length ? (o.head.eyes.reduce((a, e) => [a[0] + e.p[0], a[1] + e.p[1], a[2] + e.p[2]], [0, 0, 0]).map((q) => q / o.head.eyes.length) as V3) : o.frame.joints.head;
  const body = new SculptedBody({
    prims: [...o.frame.prims, ...o.head.prims, ...(o.extra ?? [])], bones: SCULPT_BONES, regions: 6, voxel: vox, skinSoftness: 0.034, uvScale: 5,
    fine: o.fine.map((f) => ({ ...f, voxel: vox * f.voxel })), relief: reliefFor(o.style, hc, o.headR), detail: detailFor(o.style),
  });
  const flesh = C(o.flesh ?? '#8f3f36'), dirt = C('#241c14'), glow = C(o.glow ?? '#ff7a1a'), cold = C('#3f4a5c'), living = o.style === 'hide';
  const paint = (c: EnemyConfig) => {
    const skin = C(c.materials.primaryColor), back = C(c.materials.secondaryColor), belly = C(c.materials.underbodyColor);
    body.paint((v, out) => {
      const m = fbm3(v.x * 5, v.y * 5, v.z * 5, 3);
      out.copy(skin);
      mixInto(out, belly, v.reg[1] * 0.8 + smooth(0.1, -0.7, v.ny) * 0.3);
      mixInto(out, back, v.reg[2] * 0.8 + smooth(0.25, 0.95, v.ny) * 0.35 + smooth(0.5, 0.72, m) * 0.5);
      mixInto(out, dirt, smooth(0.72, 0.9, noise3(v.x * 40, v.y * 40, v.z * 40)) * 0.35);
      mixInto(out, dirt, v.reg[4] * 0.45 + (1 - smooth(0, 0.35, v.y)) * 0.3);
      if (living) {
        // Piel viva: rubor donde roza el hueso, vetas azuladas y manchas de sol
        const thin = noise3(v.x * 9, v.y * 9, v.z * 9), vein = 1 - smooth(0, 0.05, Math.abs(noise3(v.x * 8 + 3, v.y * 8, v.z * 8) - 0.5));
        mixInto(out, flesh, smooth(0.5, 0.85, thin) * 0.16 + v.reg[4] * 0.1);
        mixInto(out, cold, (vein * 0.22 + smooth(0.55, 0.2, thin) * 0.1) * (1 - v.reg[2]));
        const f = cell3(v.x * 46, v.y * 46, v.z * 46);
        if (f[2] > 0.72) mixInto(out, dirt, (1 - smooth(0.1, 0.3, f[0])) * 0.3);
      }
      mixInto(out, flesh, v.reg[3] * 0.85);
      out.multiplyScalar((0.34 + 0.66 * v.ao) * (0.55 + 0.65 * clamp01(0.5 + v.relief * 75)));
      o.tint?.(v, out, c);
      mixInto(out, glow, smooth(0.3, 0.7, v.reg[5]));
    });
  };
  paint(cfg);

  const b: Bufs = { ivory: new PartBuffer(), soft: new PartBuffer(), maw: new PartBuffer(), wet: new PartBuffer(), glow: new PartBuffer(), metal: new PartBuffer() };
  addClaws(b.ivory, body, o.frame.claws, 0.014, C(o.nails[0]), C(o.nails[1]));
  o.head.finish(b, body);
  o.parts?.(b, body, tier);
  const eyes = new PartBuffer();
  for (const e of o.head.eyes)
    eyes.mesh(eyeGeometry(e.r), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(e.pitch ?? 0.04, e.yaw, 0, 'YXZ')).setPosition(...e.p), C('#ffffff'), body.rigid('head'));

  const pores = detailTile(o.style);
  const eyeMap = eyeTexture(o.eye);
  const std = (n: string, p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ name: `Mat_${name}${n}`, vertexColors: true, wireframe, ...p });
  const rough = { hide: 0.6, scales: 0.46, fur: 0.75, stone: 0.86, bark: 0.92, slick: 0.24, chitin: 0.3 }[o.style];
  const eyeMat = std('Eye', { vertexColors: false, map: eyeMap, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 });
  if (o.eyeGlow) { eyeMat.emissiveMap = eyeMap; eyeMat.emissive = C('#ffffff'); eyeMat.emissiveIntensity = o.eyeGlow; }
  const glowMat = std('Glow', { roughness: 0.4, emissive: glow, emissiveIntensity: 0.4 });
  const parts = [
    { name: `${name}_Body`, geometry: body.geometry, material: std('Skin', { roughness: rough, normalMap: pores, normalScale: new THREE.Vector2(0.5, 0.5), clearcoat: o.gloss ?? 0.1, clearcoatRoughness: 0.45 }) },
    { name: `${name}_Eyes`, geometry: eyes.build(), material: eyeMat },
  ];
  const add = (n: string, buf: PartBuffer, material: THREE.MeshPhysicalMaterial) => { if (buf.empty) material.dispose(); else parts.push({ name: `${name}_${n}`, geometry: buf.build(), material }); };
  add('Ivory', b.ivory, std('Ivory', { roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.35 }));
  add('Soft', b.soft, std('Soft', { roughness: 0.78, side: THREE.DoubleSide }));
  add('Maw', b.maw, std('Maw', { roughness: 1, envMapIntensity: 0.15 }));
  add('Wet', b.wet, std('Wet', { roughness: 0.25, clearcoat: 0.9, side: THREE.DoubleSide }));
  add('Glow', b.glow, glowMat);
  add('Metal', b.metal, std('Metal', { roughness: 0.36, metalness: 0.82, side: THREE.DoubleSide }));
  return { parts, joints: o.frame.joints, bind: o.frame.bind, repaint: paint, textures: [pores, eyeMap] };
}
