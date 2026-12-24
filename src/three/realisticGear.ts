import * as THREE from 'three';
import type { EnemyConfig } from '../types/enemy';
import { Bufs, Claw, CreatureSpec, Frame, HeadKit, Style, buildCreature, horn, place } from './realisticKit';
import { C, RealisticSculpt, mixInto, v3 } from './realisticSculpts';
import { EyeLook, FineZone, PaintInput, PartBuffer, Prim, SculptedBody, SkinPoint, V3, castOnPrims, cell3, fbm3, mirrored, noise3, rng, smooth } from './sculptCore';

/** Segunda caja de piezas de los realistas V2: cuerpos no humanos, cabezas raras, alas, armas, armaduras y telas. */
export type Build = (cfg: EnemyConfig, wire: boolean) => RealisticSculpt;
export type Skin = SkinPoint | ((p: THREE.Vector3) => SkinPoint);
export type Parts = (b: Bufs, body: SculptedBody, q: number) => void;

export const X = (s: number, p: V3): V3 => [s * p[0], p[1], p[2]];
export const both = (f: (s: 1 | -1) => void) => { f(1); f(-1); };
export const TAU = Math.PI * 2;
export const bone = (s: number, n: string) => (s > 0 ? n : n.replace('_L', '_R'));
const xf = (p: V3, r: V3 = [0, 0, 0], s: V3 | number = 1) =>
  new THREE.Matrix4().compose(v3(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : v3(s));

// ------------------------------------------------------------------ geometría suelta

export function blade(b: PartBuffer, pts: V3[], w: (t: number) => number, up: V3, flat: number, a: string, z: string, skin: Skin, segs = 8, rings = 8) {
  const A = C(a), Z = C(z);
  b.sweep({ pts: pts.map(v3), segs, rings, flat, up: v3(up), r: w, color: (t, q) => A.clone().lerp(Z, t).multiplyScalar(0.8 + 0.25 * Math.abs(Math.cos(q))), skin });
}
/** Cuernos simétricos. */
export const horns = (b: Bufs, body: SculptedBody, pts: V3[], r: number, a = '#2a2019', z = '#cdbb92', ridges = 70, on = 'head') => both((s) => horn(b.ivory, pts.map((p) => X(s, p)), r, body.rigid(on), a, z, ridges));
export const ball = (buf: PartBuffer, p: V3, s: V3 | number, col: string, skin: Skin, r: V3 = [0, 0, 0]) => buf.mesh(new THREE.SphereGeometry(1, 18, 12), xf(p, r, s), C(col), skin);
export const box = (buf: PartBuffer, p: V3, s: V3, col: string, skin: Skin, r: V3 = [0, 0, 0]) => buf.mesh(new THREE.BoxGeometry(...s), xf(p, r), C(col), skin);
export function hoop(buf: PartBuffer, c: V3, u: V3, w: V3, r: number, col: string, skin: Skin, bump = 0) {
  const O = v3(c), U = v3(u), W = v3(w);
  buf.sweep({ pts: Array.from({ length: 29 }, (_, i) => O.clone().addScaledVector(U, Math.cos((i / 28) * TAU)).addScaledVector(W, Math.sin((i / 28) * TAU))), segs: 8, rings: 48, r: () => r, bump: bump ? (t, a) => 1 + bump * Math.sin(t * 160 + a) : undefined, color: (t) => C(col).multiplyScalar(0.65 + 0.45 * noise3(t * 30, r * 90, 1)), skin });
}
export function crystal(buf: PartBuffer, p: V3, dir: V3, r: number, h: number, col: string, skin: Skin, gain = 1) {
  const m = new THREE.Matrix4().compose(v3(p), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3(dir).normalize()), new THREE.Vector3(1, 1, 1));
  const flat = (g: THREE.BufferGeometry) => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };
  buf.mesh(flat(new THREE.CylinderGeometry(r, r * 0.7, h * 0.68, 6)), m.clone().multiply(xf([0, h * 0.3, 0])), C(col).multiplyScalar(gain), skin);
  buf.mesh(flat(new THREE.ConeGeometry(r, h * 0.36, 6)), m.clone().multiply(xf([0, h * 0.82, 0])), C(col).multiplyScalar(gain * 1.25), skin);
}
/** Llama esculpida. */
export function flame(buf: PartBuffer, p: V3, L: number, r: number, skin: Skin, cols: [string, string, string] = ['#ffc21e', '#ff5a08', '#8a1402'], lean: V3 = [0, 0, -0.5], j = 0) {
  const [h, m, d] = cols.map(C);
  h.multiplyScalar(1.15);
  buf.sweep({ pts: [v3(p), v3([p[0] + j + lean[0] * L * 0.4, p[1] + L * 0.45, p[2] + lean[2] * L * 0.4]), v3([p[0] - j * 0.6 + lean[0] * L * 0.8, p[1] + L * 0.78, p[2] + lean[2] * L * 0.8]), v3([p[0] + j * 0.5 + lean[0] * L, p[1] + L * 1.05, p[2] + lean[2] * L])], segs: 7, rings: 11, flat: 0.55, r: (t) => r * Math.sin(Math.PI * Math.min(1, 0.32 + t * 0.68)) * (1 + 0.2 * Math.sin(t * 14)), color: (t) => (t < 0.45 ? h.clone().lerp(m, t / 0.45) : m.clone().lerp(d, (t - 0.45) / 0.55)), skin });
}
/** Púas o placas en hilera sobre el lomo. `from`/`dir` lanzan el rayo que las apoya. */
export function row(b: PartBuffer, body: SculptedBody, n: number, from: (t: number) => [V3, V3], len: (t: number) => number, dir: V3, w: number, flat: number, a: string, z: string, sk?: string) {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, [f, d] = from(t), p = body.cast(f, d), L = len(t), D = v3(dir).normalize();
    if (L < 0.01 || p.distanceTo(v3(f)) > 2.6) continue;
    const at = (k: number, sag: number): V3 => p.clone().addScaledVector(D, L * k).add(new THREE.Vector3(0, -sag * L, 0)).toArray() as V3;
    blade(b, [at(-0.12, 0), at(0.5, 0), at(1, 0.12)], (q) => w * L * Math.pow(1 - q, 0.8) + 0.002, [1, 0, 0], flat, a, z, sk ? body.rigid(sk) : body.skinAt(p.x, p.y, p.z));
  }
}

// ------------------------------------------------------------------ pintura

export type Tint = (v: PaintInput, out: THREE.Color, cfg: EnemyConfig) => void;
export const tints = (...l: Tint[]): Tint => (v, o, c) => l.forEach((f) => f(v, o, c));
export const cracks = (col: string, f = 8, w = 0.03, where: (v: PaintInput) => number = () => 1, gain = 1.5): Tint => (v, out) => {
  const c = 1 - smooth(0, w, Math.abs(fbm3(v.x * f + 9, v.y * f, v.z * f, 2) - 0.5));
  out.lerp(C(col).multiplyScalar(gain), c * where(v) * (1 - v.reg[3]));
};
export const stripes = (col: string, f = 26, amt = 0.8, where: (v: PaintInput) => number = () => 1, axis: 'y' | 'z' = 'z'): Tint => (v, out) => mixInto(out, C(col), smooth(0.25, 0.6, Math.sin(v[axis] * f + noise3(v.x * 6, v.y * 6, v.z * 6) * 4)) * amt * where(v) * (1 - v.reg[1] * 0.8) * (1 - v.reg[3]));
export const spots = (col: string, f = 9, size = 0.3, amt = 0.8, where: (v: PaintInput) => number = () => 1, gain = 1): Tint => (v, out) => {
  const c = cell3(v.x * f, v.y * f, v.z * f);
  out.lerp(C(col).multiplyScalar(gain), (1 - smooth(size * 0.7, size, c[0])) * (c[2] > 0.35 ? 1 : 0) * amt * where(v) * (1 - v.reg[3]));
};
export const moss = (col = '#5e6b34', amt = 0.8): Tint => (v, out) => mixInto(out, C(col), smooth(0.3, 0.9, v.ny) * smooth(0.45, 0.65, fbm3(v.x * 6, v.y * 6, v.z * 6)) * amt);
export const wash = (col: string, f: (v: PaintInput) => number): Tint => (v, out) => mixInto(out, C(col), f(v));

// ------------------------------------------------------------------ cuerpos

/** Quita las piernas de un bípedo (nagas, espectros). */
export function legless(f: Frame): Frame {
  f.prims = f.prims.filter((p) => !/^(leg|knee)/.test(p.bone));
  f.claws = f.claws.filter((c) => !/^(leg|knee)/.test(c.bone));
  return f;
}
/** Cuerpo de serpiente enroscado bajo un torso. Devuelve los volúmenes de los anillos. */
export function coil(r0 = 0.24, R = 0.42): Prim[] {
  const P: V3[] = [[0, 1.0, 0], [0, 0.72, 0.1], [0.02, 0.42, 0.16]], turns = 22;
  for (let i = 0; i <= turns; i++) { const a = 0.35 + (i / turns) * 7.6, k = R * (1 + i * 0.012); P.push([Math.sin(a) * k, Math.max(r0 * 0.7, 0.3 - i * 0.04), Math.cos(a) * k * 0.9 - 0.1]); }
  const last = P[P.length - 1];
  for (let i = 1; i <= 6; i++) P.push([last[0] + i * 0.05, 0.11 - i * 0.008, last[2] - i * 0.16]);
  const n = P.length - 1, r = (i: number) => r0 * (i < 3 ? 1.02 : Math.pow(1 - (i / n) * 0.93, 0.8));
  return P.slice(0, -1).map((a, i) => ({ a, b: P[i + 1], ra: r(i), rb: r(i + 1), k: i ? 0.025 : 0.09, bone: 'pelvis', reg: i < 3 ? 1 : 0 }));
}
/** Cola a partir de una línea de puntos; mueve las articulaciones con ella. */
export function tailOf(f: Frame, pts: V3[], r: number[], reg = 0, root = 0.07): Prim[] {
  const m = Math.max(1, Math.floor(pts.length / 2));
  f.joints.tail = pts[0]; f.joints.tailTip = pts[m];
  return pts.slice(0, -1).map((a, i) => ({ a, b: pts[i + 1], ra: r[i], rb: r[i + 1], k: i ? 0.03 : root, bone: i < m ? 'tail' : 'tailTip', reg }));
}

export interface BugOptions { y: number; thorax: V3; abdomen: { at: V3; r: V3 }; head: { at: V3; r: V3 }; legs: Array<[az: number, kz: number, fz: number, reach: number, front: boolean]>; kneeH: number; leg: number }
/** Artrópodo: tórax, abdomen, cabeza y patas en dos tramos. */
export function bug(o: BugOptions): { frame: Frame; tips: Array<[V3, V3, string]> } {
  const y = o.y, kx = o.thorax[0] + 0.4;
  const joints: Record<string, V3> = {
    pelvis: [0, y, -0.1], torso: [0, y, 0.05], neck: [0, y, o.head.at[2] - 0.13], head: o.head.at, jaw: [0, o.head.at[1] - 0.05, o.head.at[2] + 0.1],
    tail: [0, y, o.abdomen.at[2] + o.abdomen.r[2] * 0.9], tailTip: o.abdomen.at,
    arm_L: [0.2, y, 0.18], elbow_L: [kx, o.kneeH, 0.4], arm_R: [-0.2, y, 0.18], elbow_R: [-kx, o.kneeH, 0.4],
    leg_L: [0.2, y, -0.05], knee_L: [kx, o.kneeH, -0.35], leg_R: [-0.2, y, -0.05], knee_R: [-kx, o.kneeH, -0.35],
  };
  const side: Prim[] = [], tips: Array<[V3, V3, string]> = [], L = o.leg;
  for (const [az, kz, fz, reach, front] of o.legs) {
    const up = front ? 'arm_L' : 'leg_L', low = front ? 'elbow_L' : 'knee_L';
    const k: V3 = [reach * 0.6, o.kneeH, kz], m: V3 = [reach * 0.92, o.kneeH * 0.42, (kz + fz) / 2], f: V3 = [reach, 0.03, fz];
    side.push({ a: [o.thorax[0] * 0.75, y, az], b: k, ra: 0.062 * L, rb: 0.046 * L, k: 0.03, bone: up, reg: 0 }, { a: k, ra: 0.055 * L, k: 0.012, bone: low, reg: 2 },
      { a: k, b: m, ra: 0.05 * L, rb: 0.034 * L, k: 0.012, bone: low, reg: 0 }, { a: m, b: f, ra: 0.033 * L, rb: 0.012 * L, k: 0.012, bone: low, reg: 4 });
    tips.push([m, f, low]);
  }
  const prims: Prim[] = [
    { a: [0, y, 0.06], ra: o.thorax, k: 0, bone: 'torso', reg: 0 },
    { a: [0, y, -0.1], b: o.abdomen.at, ra: o.thorax[1] * 0.6, rb: o.abdomen.r[1] * 0.5, k: 0.06, bone: 'pelvis', reg: 0 },
    { a: o.abdomen.at, ra: o.abdomen.r, k: 0.05, bone: 'tail', reg: 0 },
    { a: o.head.at, ra: o.head.r, k: 0.05, bone: 'head', reg: 0 },
    { a: [0, y, 0.15], b: o.head.at, ra: o.thorax[1] * 0.55, rb: o.head.r[1] * 0.6, k: 0.05, bone: 'neck', reg: 0 },
    ...mirrored(side),
  ];
  return { frame: { joints, bind: {}, prims, claws: [] }, tips };
}
export const bugTips = (b: Bufs, body: SculptedBody, tips: Array<[V3, V3, string]>, r = 0.02, a = '#0e0a0a', z = '#453530') =>
  both((s) => { for (const [m, f, bn] of tips) horn(b.ivory, [X(s, [f[0] - (f[0] - m[0]) * 0.12, 0.09, f[2] - (f[2] - m[2]) * 0.12]), X(s, [f[0], 0.04, f[2]]), X(s, [f[0] + 0.015, 0, f[2]])], r, body.rigid(bone(s, bn)), a, z, 6, 8); });

// ------------------------------------------------------------------ cabezas

const T = (at: V3, s: number) => (p: V3): V3 => [at[0] + p[0] * s, at[1] + p[1] * s, at[2] + p[2] * s];
const lids = (e: V3, r: number, yaw: number, open = 0.5): Prim[] => {
  const o: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
  return [
    { a: [e[0] + o[0] * r * 0.7, e[1], e[2] + o[2] * r * 0.7], ra: r * 0.98, k: 0.014, bone: 'head', reg: 0, sub: true },
    { a: e, ra: r * 1.22, k: 0.008, bone: 'head', reg: 0 },
    { a: [e[0] + o[0] * r * 0.95, e[1], e[2] + o[2] * r * 0.95], ra: [r * 0.98, r * open, r * 0.98], rot: [0.15, yaw, 0], k: 0.004, bone: 'head', reg: 3, sub: true },
  ];
};
const eyePair = (at: V3, s: number, e: V3, r: number, yaw: number) => [1, -1].map((k) => ({ p: T(at, s)(X(k, e)), r: r * s, yaw: yaw * k }));

/** Cabeza de ave: cráneo redondo y pico curvo en dos piezas. */
export function beakHead(o: { at: V3; s: number; L: number; hook: number; thick: number; eye?: number; col?: [string, string]; brow?: number }): HeadKit {
  const e: V3 = [0.082, 0.045, 0.07], r = o.eye ?? 0.028, P = T(o.at, o.s), [a, z] = o.col ?? ['#2a2420', '#8a7a5a'];
  return {
    prims: place([
      { a: [0, 0.02, 0], ra: [0.115, 0.11, 0.135], k: 0.05, bone: 'head', reg: 0 },
      { a: [0, 0.0, 0.08], ra: [0.075, 0.07, 0.08], k: 0.05, bone: 'head', reg: 0 },
      ...mirrored([{ a: [0.055, 0.085, 0.13], b: [0.115, 0.095, 0.02], ra: 0.024 * (o.brow ?? 1), rb: 0.02, k: 0.025, bone: 'head', reg: 2 }, ...lids(e, r, 0.95, 0.7)]),
    ], o.at, o.s),
    eyes: eyePair(o.at, o.s, e, r, 0.95),
    finish: (b, body) => {
      const A = C(a), Z = C(z), w = 0.062 * o.thick * o.s, L = o.L;
      const col = (t: number) => Z.clone().lerp(A, smooth(0.35, 1, t));
      b.ivory.sweep({ pts: [P([0, 0.02, 0.09]), P([0, 0.03, 0.12 + L * 0.35]), P([0, 0.01, 0.12 + L * 0.75]), P([0, -0.05 * o.hook - 0.01, 0.12 + L])].map(v3), segs: 16, rings: 22, flat: 0.95, r: (t) => w * Math.pow(1 - t, 0.55) * (1 + 0.12 * Math.sin(t * 5)), color: col, skin: body.rigid('head') });
      b.ivory.sweep({ pts: [P([0, -0.035, 0.08]), P([0, -0.05, 0.12 + L * 0.4]), P([0, -0.045, 0.12 + L * 0.78])].map(v3), segs: 14, rings: 14, flat: 0.55, r: (t) => w * 0.8 * Math.pow(1 - t, 0.6), color: col, skin: body.rigid('jaw') });
      both((s) => ball(b.maw, P([s * 0.034 * o.thick, 0.045, 0.14 + L * 0.12]), [0.008 * o.s, 0.007 * o.s, 0.018 * o.s], '#0a0605', body.rigid('head')));
    },
  };
}

/** Cráneo descarnado, humano (`L` = 0) o de ciervo/bestia (`L` > 0), con brasas en las cuencas. */
export function skullHead(o: { at: V3; s: number; L?: number; teeth?: number; ember?: number; col?: string }): HeadKit {
  const L = o.L ?? 0, P = T(o.at, o.s), hz = 0.13 + L, w = L ? 0.04 : 0.062;
  const jawY = L ? -0.075 - L * 0.28 : -0.115;
  return {
    prims: place([
      { a: [0, 0.055, 0], ra: [0.118, 0.115, 0.14], k: 0.03, bone: 'head', reg: 1 },
      { a: [0, 0.0, 0.07], b: [0, -0.045 - L * 0.3, hz], ra: 0.08, rb: w, k: 0.03, bone: 'head', reg: 1 },
      { a: [0, jawY + 0.005, 0.05], b: [0, jawY - L * 0.12, hz - 0.01], ra: 0.05, rb: w * 0.72, k: 0.02, bone: 'jaw', reg: 1 },
      ...mirrored([
        { a: [0.05, 0.075, 0.115], b: [0.1, 0.06, 0.08], ra: 0.022, rb: 0.022, k: 0.02, bone: 'head', reg: 1 },
        { a: [0.105, 0.0, 0.05], b: [0.06, -0.012, 0.13], ra: 0.017, rb: 0.02, k: 0.02, bone: 'head', reg: 1 },
        { a: [0.088, -0.02, 0.0], b: [0.062, jawY, 0.06], ra: 0.026, rb: 0.024, k: 0.02, bone: 'jaw', reg: 1 },
        { a: [0.054, 0.03, 0.145], ra: [0.034, 0.032, 0.05], k: 0.008, bone: 'head', reg: 3, sub: true },
        { a: [0.095, -0.045, 0.075], ra: [0.03, 0.028, 0.05], k: 0.012, bone: 'head', reg: 3, sub: true },
        ...(L ? [{ a: [0.016, -0.02 - L * 0.24, hz + 0.01], ra: [0.011, 0.016, 0.05], k: 0.006, bone: 'head', reg: 3, sub: true } as Prim] : []),
      ] as Prim[]),
      ...(L ? [] : [{ a: [0, -0.012, 0.19], ra: [0.017, 0.026, 0.035], k: 0.005, bone: 'head', reg: 3, sub: true } as Prim]),
      { a: [0, (jawY - 0.052) / 2 - L * 0.16 - 0.004, hz * 0.75], ra: [0.1, 0.007, hz * 0.55], rot: [L ? 0.24 : 0, 0, 0], k: 0.004, bone: 'jaw', reg: 3, sub: true },
    ], o.at, o.s),
    eyes: o.ember ? eyePair(o.at, o.s, [0.054, 0.03, 0.125], 0.018 * o.ember, 0.1) : [],
    finish: (b, body) => {
      const n = o.teeth ?? 6;
      for (const s of [1, -1]) for (let i = 0; i < n; i++) for (const up of [true, false]) {
        const t = (i + 0.5) / n, a = L ? 0 : t * 1.25;
        const x = L ? 0.045 * (1 - t * 0.35) : Math.sin(a) * 0.058, z = L ? 0.05 + (hz - 0.03) * t : 0.105 + Math.cos(a) * 0.075;
        const y = (up ? -0.055 : jawY + 0.026) - L * (L ? t * 0.3 : 0), d = up ? -1 : 1, h = 0.02;
        b.ivory.sweep({ pts: [v3(P([s * x, y - d * 0.006, z])), v3(P([s * x, y + d * h, z]))], segs: 6, rings: 3, r: (q) => 0.0068 * o.s * (1 - q * 0.45), color: () => C(o.col ?? '#d8cba0'), skin: body.rigid(up ? 'head' : 'jaw') });
      }
    },
  };
}

/** Yelmo cerrado con visera y dos luces dentro. */
export function helmHead(o: { at: V3; s: number; slit?: number; crest?: boolean }): HeadKit {
  return {
    prims: place([
      { a: [0, 0.05, 0], ra: [0.128, 0.14, 0.15], k: 0.02, bone: 'head', reg: 2 },
      { a: [0, -0.04, 0.03], b: [0, -0.1, 0.06], ra: 0.115, rb: 0.075, k: 0.03, bone: 'head', reg: 2 },
      { a: [0, 0.11, 0.13], b: [0, -0.11, 0.17], ra: 0.018, rb: 0.016, k: 0.02, bone: 'head', reg: 2 },
      ...(o.crest ? [{ a: [0, 0.18, 0.08], b: [0, 0.16, -0.12], ra: 0.022, rb: 0.03, k: 0.012, bone: 'head', reg: 2 } as Prim] : []),
      ...mirrored([
        { a: [0.02, 0.028, 0.165], b: [0.085, 0.045, 0.12], ra: 0.0145 * (o.slit ?? 1), rb: 0.0145 * (o.slit ?? 1), k: 0.004, bone: 'head', reg: 5, sub: true },
        ...[0, 1, 2].map((i): Prim => ({ a: [0.03, -0.045 - i * 0.026, 0.165], b: [0.066, -0.043 - i * 0.026, 0.13], ra: 0.006, rb: 0.006, k: 0.003, bone: 'head', reg: 3, sub: true })),
      ]),
    ], o.at, o.s),
    eyes: eyePair(o.at, o.s, [0.05, 0.036, 0.118], 0.02, 0.35),
    finish: () => undefined,
  };
}

/** Cabeza lisa con ojos grandes laterales (peces, insectos, sectarios del abismo). */
export function orbHead(o: { at: V3; s: number; skull: V3; eye: { p: V3; r: number; yaw: number; open?: number }; snout?: { L: number; r: [number, number]; drop: number }; jaw?: boolean }): HeadKit {
  const n = o.snout;
  return {
    prims: place([
      { a: [0, 0.02, 0], ra: o.skull, k: 0.05, bone: 'head', reg: 0 },
      ...(n ? [{ a: [0, 0, o.skull[2] * 0.4], b: [0, -n.drop, o.skull[2] * 0.4 + n.L], ra: n.r[0], rb: n.r[1], k: 0.05, bone: 'head', reg: 0 } as Prim] : []),
      ...(o.jaw ? [{ a: [0, -o.skull[1] * 0.75, o.skull[2] * 0.3], ra: [o.skull[0] * 0.75, o.skull[1] * 0.35, o.skull[2] * 0.8], k: 0.03, bone: 'jaw', reg: 1 } as Prim, { a: [0, -o.skull[1] * 0.42, o.skull[2] * 0.7], ra: [o.skull[0] * 1.2, 0.012, o.skull[2] * 0.8], k: 0.006, bone: 'jaw', reg: 3, sub: true } as Prim] : []),
      ...mirrored(lids(o.eye.p, o.eye.r, o.eye.yaw, o.eye.open ?? 0.85)),
    ], o.at, o.s),
    eyes: eyePair(o.at, o.s, o.eye.p, o.eye.r, o.eye.yaw), finish: () => undefined,
  };
}

// ------------------------------------------------------------------ alas

export interface WingOptions { root: V3; elbow: V3; tips: V3[]; end: V3; thick?: number }
/** Huesos de ala; añade también sus articulaciones. */
export function wingBones(f: Frame, o: WingOptions): Prim[] {
  Object.assign(f.joints, { wing_L: o.root, wing_R: X(-1, o.root) });
  const k = o.thick ?? 1;
  return mirrored([{ a: o.root, b: o.elbow, ra: 0.06 * k, rb: 0.045 * k, k: 0.05, bone: 'wing_L', reg: 2 }, ...o.tips.map((t, i): Prim => ({ a: o.elbow, b: t, ra: (i ? 0.031 : 0.045) * k, rb: 0.014 * k, k: 0.02, bone: 'wing_L', reg: 2 }))]);
}
function sheet(buf: PartBuffer, nx: number, ny: number, at: (u: number, w: number) => THREE.Vector3, col: THREE.Color, skin: Skin) {
  const pos: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
    const p = at(i / nx, j / ny); pos.push(p.x, p.y, p.z); uv.push(i / nx, j / ny);
    if (i < nx && j < ny) { const a = i * (ny + 1) + j; ix.push(a, a + 1, a + ny + 1, a + 1, a + ny + 2, a + ny + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  buf.mesh(g, new THREE.Matrix4(), col, skin);
}
export function membrane(buf: PartBuffer, body: SculptedBody, o: WingOptions, col: string, holes = 0.2) {
  both((s) => {
    const O = v3(X(s, o.elbow)), tips = [...o.tips, o.end].map((p) => v3(X(s, p)));
    for (let k = 0; k < tips.length - 1; k++) sheet(buf, 12, 9, (t, q) => { const p = O.clone().lerp(tips[k].clone().lerp(tips[k + 1], t).lerp(O, holes * Math.sin(Math.PI * t)), q); p.z -= 0.07 * Math.sin(Math.PI * t) * q; return p; }, C(col).multiplyScalar(0.9 + 0.12 * (k % 2)), body.rigid(bone(s, 'wing_L')));
  });
}
/** Ala emplumada: tres capas de plumas sobre el brazo del ala. */
export function plumage(buf: PartBuffer, body: SculptedBody, o: WingOptions, a: string, z: string, len = 0.62, q = 1, tip = z) {
  const rd = rng(14);
  both((s) => {
    const R = v3(X(s, o.root)), E = v3(X(s, o.elbow)), H = v3(X(s, o.tips[0])), sk = body.rigid(bone(s, 'wing_L'));
    const arm = (t: number) => (t < 0.4 ? R.clone().lerp(E, t / 0.4) : E.clone().lerp(H, (t - 0.4) / 0.6));
    for (let k = 0; k < 3; k++) {
      const n = Math.round([17, 19, 19][k] / Math.sqrt(q)), L = len * [1, 0.62, 0.34][k];
      for (let i = 0; i <= n; i++) {
        const t = i / n, p = arm(t).add(new THREE.Vector3(0, 0.012 * k, 0.018 * k)), out = 0.12 + 1.15 * t * t, l = L * (0.75 + 0.5 * t) * (0.93 + rd() * 0.14);
        const d = new THREE.Vector3(s * out, -1 + t * 0.62, -0.25 - 0.1 * t).normalize();
        blade(buf, [p.toArray() as V3, p.clone().addScaledVector(d, l * 0.5).add(new THREE.Vector3(0, 0, 0.02)).toArray() as V3, p.clone().addScaledVector(d, l).toArray() as V3], (w) => 0.052 * Math.sqrt(len / 0.62) * Math.sin(Math.PI * Math.min(0.97, 0.2 + w * 0.77)), [s * 0.1, 0.25, 1], 0.09, k === 2 ? z : a, k ? z : tip, sk, 6, 7);
      }
    }
  });
}

// ------------------------------------------------------------------ armas (mano en local: +Y = hacia la punta, +X = filo)

const poly = (pts: Array<[number, number]>, depth: number) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth, bevelEnabled: true, bevelThickness: depth * 0.9, bevelSize: Math.min(0.02, depth * 1.1), bevelSegments: 2, curveSegments: 6 });
  return g.translate(0, 0, -depth / 2);
};
export type Weapon = 'sword' | 'greatsword' | 'axe' | 'hammer' | 'mace' | 'club' | 'spear' | 'trident' | 'staff' | 'scythe' | 'cleaver' | 'khopesh';
/** Arma empuñada. `d` = hombros - 0.45; `dir` = hacia dónde apunta. */
export function weapon(b: Bufs, body: SculptedBody, kind: Weapon, o: { d: number; s?: 1 | -1; k?: number; dir?: V3; steel?: string; wood?: string; glow?: string; y?: number }) {
  const s = o.s ?? -1, K = o.k ?? 1, sk = body.rigid(s > 0 ? 'elbow_L' : 'elbow_R'), Y = v3(o.dir ?? [0, 0.42, 0.9]).normalize();
  const Z = new THREE.Vector3(1, 0, 0).addScaledVector(Y, -Y.x).normalize(), Xx = new THREE.Vector3().crossVectors(Y, Z);
  const m = new THREE.Matrix4().makeBasis(Xx, Y, Z).setPosition(s * (1.03 + o.d), o.y ?? 0.665, 0.14).scale(new THREE.Vector3(K, K, K));
  const st = C(o.steel ?? '#8b9096'), wd = o.wood ?? '#4a3220', L = (p: V3) => v3(p).applyMatrix4(m), at = (p: V3) => m.clone().setPosition(L(p));
  const rod = (y0: number, y1: number, r: number, col: string, buf = b.soft, knots = 0) => buf.sweep({ pts: [L([0, y0, 0]), L([knots * 0.02, (y0 + y1) / 2, 0]), L([0, y1, 0])], segs: 10, rings: 22, r: () => r * K, bump: (t, a) => 1 + (knots ? 0.16 * Math.sin(a * 3 + t * 21) : 0.06 * Math.sin(t * 90)), color: (t) => C(col).multiplyScalar(0.75 + 0.3 * noise3(t * 25, 1, 1)), skin: sk });
  const plate = (pts: Array<[number, number]>, y: number, dep = 0.016, col = st) => b.metal.mesh(poly(pts, dep), at([0, y, 0]), col, sk);
  const pommel = (y: number, r: number) => b.metal.mesh(new THREE.SphereGeometry(r, 14, 10), at([0, y, 0]), C('#a5802f'), sk);
  const long = kind === 'spear' || kind === 'trident' || kind === 'staff' || kind === 'scythe';
  if (kind === 'sword' || kind === 'greatsword' || kind === 'khopesh' || kind === 'cleaver') {
    rod(-0.14, 0.13, 0.022, '#2a1a12'); pommel(-0.16, 0.034);
    const g = kind === 'greatsword' ? 1.35 : 1;
    if (kind !== 'cleaver') plate([[-0.13 * g, 0], [0.13 * g, 0], [0.15 * g, 0.045], [0, 0.03], [-0.15 * g, 0.045]], 0.12, 0.022, C('#a5802f'));
    if (kind === 'khopesh') plate([[-0.02, 0], [0.025, 0], [0.03, 0.3], [0.1, 0.42], [0.13, 0.6], [0.06, 0.82], [0.045, 0.8], [0.06, 0.6], [0.02, 0.46], [-0.03, 0.34]], 0.15);
    else if (kind === 'cleaver') plate([[-0.03, 0], [0.16, 0.03], [0.19, 0.5], [0.13, 0.6], [0.1, 0.52], [-0.03, 0.56]], 0.12, 0.018);
    else plate([[-0.05 * g, 0], [0.05 * g, 0], [0.045 * g, 0.7 * g], [0, 0.88 * g], [-0.045 * g, 0.7 * g]], 0.15, 0.014 * g);
    if (o.glow) b.glow.mesh(poly([[-0.01, 0], [0.01, 0], [0.007, 0.6 * g], [-0.007, 0.6 * g]], 0.034 * g), at([kind === 'cleaver' ? 0.07 : 0, 0.18, 0]), C(o.glow).multiplyScalar(1.5), sk);
    return;
  }
  const top = long ? 0.95 : 0.62;
  rod(long ? -0.55 : -0.22, top, kind === 'staff' ? 0.03 : 0.026, wd, b.soft, kind === 'staff' || kind === 'club' ? 1 : 0);
  if (kind === 'axe') { for (const e of [1, -1]) { const w = e > 0 ? 1 : 0.62; plate([[0, -0.07], [0.09 * e * w, -0.06], [0.27 * e * w, -0.2], [0.31 * e * w, 0], [0.27 * e * w, 0.2], [0.09 * e * w, 0.06], [0, 0.07]], top - 0.1, 0.02); } pommel(top, 0.03); }
  if (kind === 'hammer') { b.metal.mesh(new THREE.BoxGeometry(0.42, 0.21, 0.21, 2, 2, 2), at([0, top, 0]), st, sk); for (const e of [1, -1]) b.metal.mesh(new THREE.BoxGeometry(0.05, 0.25, 0.25), at([e * 0.2, top, 0]), st.clone().multiplyScalar(0.7), sk); if (o.glow) b.glow.mesh(new THREE.BoxGeometry(0.12, 0.225, 0.225), at([0, top, 0]), C(o.glow).multiplyScalar(1.4), sk); }
  if (kind === 'mace') { b.metal.mesh(new THREE.SphereGeometry(0.11, 18, 14), at([0, top, 0]), st, sk); for (let i = 0; i < 14; i++) { const a = i * 2.4, h = 1 - (i / 13) * 1.7, r = Math.sqrt(1 - Math.min(1, h * h)), d: V3 = [Math.cos(a) * r, h, Math.sin(a) * r]; b.metal.sweep({ pts: [L([d[0] * 0.09, top + d[1] * 0.09, d[2] * 0.09]), L([d[0] * 0.2, top + d[1] * 0.2, d[2] * 0.2])], segs: 6, rings: 4, r: (t) => 0.026 * K * (1 - t), color: () => st, skin: sk }); } }
  if (kind === 'club') { b.soft.sweep({ pts: [L([0, 0.1, 0]), L([0.02, 0.4, 0]), L([0, 0.78, 0])], segs: 14, rings: 26, r: (t) => (0.035 + 0.085 * Math.sin(Math.PI * Math.min(0.92, 0.1 + t * 0.62))) * K, bump: (t, a) => 1 + 0.12 * Math.sin(a * 5 + t * 9), color: (t, a) => C(wd).multiplyScalar(0.7 + 0.35 * Math.abs(Math.sin(a * 2.5 + t * 4))), skin: sk }); for (let i = 0; i < 11; i++) { const a = i * 2.4, y = 0.42 + (i / 10) * 0.3; b.ivory.sweep({ pts: [L([Math.cos(a) * 0.09, y, Math.sin(a) * 0.09]), L([Math.cos(a) * 0.19, y + 0.03, Math.sin(a) * 0.19])], segs: 6, rings: 4, r: (t) => 0.02 * K * (1 - t), color: () => C('#c9bb94'), skin: sk }); } }
  if (kind === 'spear') plate([[-0.03, 0], [0.03, 0], [0.075, 0.1], [0, 0.4], [-0.075, 0.1]], top - 0.02);
  if (kind === 'trident') { plate([[-0.17, 0], [0.17, 0], [0.18, 0.32], [0.13, 0.08], [0.025, 0.07], [0, 0.42], [-0.025, 0.07], [-0.13, 0.08], [-0.18, 0.32]], top - 0.03, 0.02); }
  if (kind === 'scythe') plate([[-0.04, -0.04], [0.02, 0.1], [0.3, 0.13], [0.55, 0.02], [0.76, -0.22], [0.5, -0.09], [0.28, -0.02]], top - 0.03);
  if (kind === 'staff') {
    for (let i = 0; i < 4; i++) { const a = i * 1.571; b.soft.sweep({ pts: [L([0, top - 0.04, 0]), L([Math.cos(a) * 0.11, top + 0.08, Math.sin(a) * 0.11]), L([Math.cos(a) * 0.09, top + 0.22, Math.sin(a) * 0.09]), L([Math.cos(a) * 0.03, top + 0.3, Math.sin(a) * 0.03])], segs: 7, rings: 12, r: (t) => 0.022 * K * (1 - t * 0.8), color: () => C(wd), skin: sk }); }
    crystal(b.glow, L([0, top + 0.02, 0]).toArray() as V3, Y.toArray() as V3, 0.05 * K, 0.22 * K, o.glow ?? '#7ad0ff', sk, 1.5);
  }
}

/** Escudo sujeto al antebrazo izquierdo. */
export function shield(b: Bufs, body: SculptedBody, d: number, R: number, col: string, rim: string, shape: 'round' | 'kite' = 'round', boss = rim) {
  const n = new THREE.Vector3(0.62, 0.05, 0.78).normalize(), m = new THREE.Matrix4().compose(new THREE.Vector3(1.0 + d, 1.03, 0.13), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1)), sk = body.rigid('elbow_L');
  const edge = (a: number): [number, number] => { const s = Math.sin(a), c = Math.cos(a); return shape === 'round' ? [s * R, c * R] : [s * R * 0.72 * (c < 0 ? 1 - c * c * 0.55 : 1), c > 0 ? c * R * 0.75 : c * R * 1.25]; };
  const rg: THREE.Vector3[] = [], pos: number[] = [], ix: number[] = [], N = 40, Q = 6;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= Q; j++) { const [x, y] = edge((i / N) * TAU), k = j / Q; pos.push(x * k, y * k, 0.1 * R * 2 * (1 - k * k)); if (i < N && j < Q) { const a = i * (Q + 1) + j; ix.push(a, a + 1, a + Q + 1, a + 1, a + Q + 2, a + Q + 1); } if (j === Q) rg.push(new THREE.Vector3(x, y, 0).applyMatrix4(m)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  b.metal.mesh(g, m, C(col), sk);
  b.metal.sweep({ pts: rg, segs: 8, rings: 80, r: () => 0.022, color: () => C(rim), skin: sk });
  b.metal.mesh(new THREE.SphereGeometry(R * 0.24, 18, 10, 0, TAU, 0, 1.5), m.clone().multiply(xf([0, 0, 0.17 * R], [1.57, 0, 0])), C(boss), sk);
}

// ------------------------------------------------------------------ armadura y tela

const trunk = (f: Frame) => f.prims.filter((p) => /^(torso|pelvis|neck)$/.test(p.bone));
/** Superficie que envuelve el tronco: coraza, peto de cuero, chaleco. `a` en radianes, 0 = frente. */
export function wrap(buf: PartBuffer, body: SculptedBody, f: Frame, o: { y: [number, number]; a?: [number, number]; off?: number; col: string; hem?: (u: number) => number; seg?: number; rib?: number }) {
  const list = trunk(f), [y0, y1] = o.y, [a0, a1] = o.a ?? [0, TAU], off = o.off ?? 0.025, tor = body.rigid('torso'), pel = body.rigid('pelvis');
  sheet(buf, o.seg ?? 44, 12, (u, w) => {
    const a = a0 + (a1 - a0) * u, y = y0 + (y1 - y0) * w + (w < 0.5 ? (o.hem?.(u) ?? 0) * (1 - w * 2) : 0), s = Math.sin(a), c = Math.cos(a), p = v3(castOnPrims(list, [s * 1.1, y, c * 1.1], [-s, 0, -c]));
    const k = off + (o.rib ?? 0) * Math.abs(Math.sin(w * Math.PI * 5));
    return p.add(new THREE.Vector3(s * k, 0, c * k));
  }, C(o.col), (p) => (p.y < 1.08 ? pel : tor));
}
/** Hombrera de láminas. */
export function pauldron(b: Bufs, body: SculptedBody, d: number, o: { r?: number; col: string; rim?: string; spikes?: number; n?: number; buf?: 'metal' | 'ivory' | 'soft'; only?: 1 | -1 }) {
  both((s) => {
    if (o.only && o.only !== s) return;
    const sk = body.rigid(bone(s, 'arm_L')), R = o.r ?? 0.2, buf = b[o.buf ?? 'metal'];
    for (let i = 0; i < (o.n ?? 3); i++) {
      const m = xf([s * (0.5 + d + i * 0.055), 1.75 - i * 0.075, 0], [0, 0, -s * (0.55 + i * 0.25)], [R * (1 - i * 0.07), R * 0.72, R * (1.05 - i * 0.05)]);
      buf.mesh(new THREE.SphereGeometry(1, 26, 10, 0, TAU, 0, 1.35), m, C(o.col).multiplyScalar(1 - i * 0.12), sk);
      buf.sweep({ pts: Array.from({ length: 25 }, (_, k) => new THREE.Vector3(Math.cos((k / 24) * TAU) * 0.977, 0.215, Math.sin((k / 24) * TAU) * 0.977).applyMatrix4(m)), segs: 6, rings: 40, r: () => 0.012, color: () => C(o.rim ?? o.col), skin: sk });
    }
    for (let i = 0; i < (o.spikes ?? 0); i++) { const t = (i / Math.max(1, (o.spikes ?? 1) - 1) - 0.5) * 1.6; horn(b.ivory, [[s * (0.5 + d), 1.86, t * 0.13], [s * (0.56 + d), 1.98, t * 0.2], [s * (0.58 + d), 2.08, t * 0.22]], 0.032, sk, '#2b2622', '#b9ab88', 16, 9); }
  });
}
/** Brazales y grebas. */
export function limbs(b: Bufs, body: SculptedBody, d: number, o: { col: string; rim?: string; arm?: number; leg?: number; buf?: 'metal' | 'soft' }) {
  const buf = b[o.buf ?? 'metal'], rim = C(o.rim ?? o.col), c = C(o.col);
  const tube = (p: V3, q: V3, r0: number, r1: number, sk: SkinPoint) => buf.sweep({ pts: [v3(p), v3(q)], segs: 18, rings: 14, r: (t) => (r0 + (r1 - r0) * t) * (t < 0.08 || t > 0.92 ? 1.1 : 1 + 0.02 * Math.sin(t * 20)), color: (t) => (t < 0.1 || t > 0.9 ? rim : c).clone(), skin: sk });
  both((s) => {
    if (o.arm) tube(X(s, [0.83 + d, 1.2, 0.0]), X(s, [0.975 + d, 0.93, 0.075]), 0.11 * o.arm, 0.078 * o.arm, body.rigid(bone(s, 'elbow_L')));
    if (o.leg) tube(X(s, [0.274, 0.5, 0.05]), X(s, [0.284, 0.17, 0.0]), 0.135 * o.leg, 0.092 * o.leg, body.rigid(bone(s, 'knee_L')));
  });
}
/** Túnica o falda larga con pliegues y bajo rasgado. */
export function robe(buf: PartBuffer, body: SculptedBody, f: Frame, o: { col: string; y0?: number; y1: number; flare: number; tear?: number; folds?: number; open?: number; float?: boolean; z?: number }): (a: number, w: number, off?: number) => THREE.Vector3 {
  const list = trunk(f), all = o.float ? list : [...list, ...f.prims.filter((p) => /^(leg|knee)/.test(p.bone) && p.reg !== 4)], y0 = o.y0 ?? 1.04, pel = body.rigid('pelvis'), op = o.open ?? 0, n = o.folds ?? 11;
  const legs = (p: THREE.Vector3): SkinPoint => { const w = o.float ? 0 : smooth(y0 - 0.1, y0 - 0.6, p.y) * 0.75 * smooth(0, 0.16, Math.abs(p.x)); return { idx: [pel.idx[0], body.rigid(p.x > 0 ? 'leg_L' : 'leg_R').idx[0], 0, 0], w: [1 - w, w, 0, 0] }; };
  const memo = new Map<string, number>(), reach = (set: Prim[], a: number, y: number) => {
    const key = `${set.length},${a.toFixed(4)},${y.toFixed(4)}`; let v = memo.get(key);
    if (v === undefined) { const S = Math.sin(a), Q = Math.cos(a), q = castOnPrims(set, [S * 1.1, y, Q * 1.1], [-S, 0, -Q]); memo.set(key, (v = Math.hypot(q[0], q[2]))); }
    return v;
  };
  // Hasta dónde llegan los muslos en cinco alturas: la tela nunca queda por debajo
  const LV = 5, legsOut = (a: number, w: number) => { const k = Math.min(LV - 1e-4, w * LV), i = Math.floor(k), h = (l: number) => { const y = y0 + (o.y1 - y0) * (l / LV); if (!l || y < 0.3) return 0; const d = reach(all, a, y); return d < 0.6 ? d + 0.03 : 0; }; const p = h(i), q = h(i + 1); return p && q ? p + (q - p) * (k - i) : Math.max(p, q) * (p || q ? 1 : 0); };
  const at = (a: number, w: number, extra = 0, tear = 0) => {
    const S = Math.sin(a), Q = Math.cos(a), y = y0 + (o.y1 + tear - y0) * w;
    let r = Math.max(reach(list, a, y0) + 0.022 + o.flare * Math.pow(w, 0.8), w > 0.04 ? legsOut(a, w) * smooth(0.04, 0.2, w) : 0);
    r += extra + Math.sin(a * n + w * 1.5) * 0.028 * w * (1 + o.flare);
    return new THREE.Vector3(S * r, y, Q * r + (o.z ?? 0) * w * w);
  };
  sheet(buf, 96, 16, (u, w) => at(op + (TAU - 2 * op) * u, w, 0, (o.tear ?? 0) * (noise3(u * 24, 3, 1) + 0.5 * noise3(u * 70, 5, 1))), C(o.col), legs);
  return at;
}
/** Capa a la espalda desde los hombros. */
export function cape(buf: PartBuffer, body: SculptedBody, o: { col: string; sh: number; y1: number; tear?: number; wide?: number; collar?: number; z?: number }) {
  const t = body.rigid('torso'), pe = body.rigid('pelvis'), W = o.wide ?? 1.25;
  sheet(buf, 40, 20, (u, w) => {
    const k = u * 2 - 1, y = 1.83 - 0.06 * k * k + (o.y1 + (o.tear ?? 0.08) * (noise3(u * 14, 2, 1) + 0.5 * noise3(u * 40, 2, 1)) - 1.83) * w, x = k * o.sh * (0.95 + (W - 0.95) * w);
    return new THREE.Vector3(x, y, -0.2 - (o.z ?? 0) - 0.34 * Math.pow(w, 0.7) + 0.2 * Math.abs(k) ** 2.5 * (1 - w * 0.6) + Math.sin(k * 11 + w * 2) * 0.035 * w);
  }, C(o.col), (p) => { const w = smooth(1.35, 0.7, p.y); return { idx: [t.idx[0], pe.idx[0], 0, 0], w: [1 - w, w, 0, 0] }; });
  if (o.collar) sheet(buf, 32, 5, (u, w) => { const a = 0.75 + (TAU - 1.5) * u, r = 0.19 + 0.1 * w; return new THREE.Vector3(Math.sin(a) * r * 1.2, 1.8 + o.collar! * w * (0.55 + 0.45 * Math.abs(Math.cos(a / 2))), 0.05 + Math.cos(a) * r); }, C(o.col).multiplyScalar(1.25), body.rigid('neck'));
}
/** Capucha alrededor de la cabeza. */
export function hood(buf: PartBuffer, body: SculptedBody, at: V3, s: number, col: string, deep = 1) {
  sheet(buf, 34, 14, (u, w) => {
    const a = -2.55 + 5.1 * u, z = 0.17 * deep - 0.42 * w, r = (0.185 + 0.03 * Math.sin(w * Math.PI)) * Math.sqrt(Math.max(0.0, 1 - Math.pow(w, 5)));
    return new THREE.Vector3(at[0] + Math.sin(a) * r * s * 0.92, at[1] + (0.03 + Math.cos(a) * r * 1.12 + 0.05 * (1 - w) * Math.max(0, Math.cos(a))) * s, at[2] + z * s);
  }, C(col), body.rigid('head'));
}
/** Tentáculos colgantes o al viento. */
export function tentacles(buf: PartBuffer, roots: V3[], o: { len: number; r: number; dir: V3; a: string; z: string; skin: Skin; curl?: number; seed?: number; segs?: number }) {
  const rd = rng(o.seed ?? 4), A = C(o.a), Z = C(o.z);
  for (const p of roots) {
    const L = o.len * (0.75 + rd() * 0.5), k = (o.curl ?? 0.2) * L, ph = rd() * 6, d = v3(o.dir);
    const pt = (t: number) => v3(p).addScaledVector(d, L * t).add(new THREE.Vector3(Math.sin(ph + t * 5) * k * t, Math.cos(ph * 2 + t * 4) * k * 0.4 * t, Math.cos(ph + t * 5) * k * t));
    buf.sweep({ pts: [0, 0.25, 0.5, 0.75, 1].map(pt), segs: o.segs ?? 9, rings: 18, r: (t) => o.r * Math.pow(1 - t * 0.93, 0.8), bump: (t, a) => 1 + 0.1 * Math.sin(t * 60) * Math.max(0, Math.cos(a)), color: (t) => A.clone().lerp(Z, t), skin: o.skin });
  }
}
/** Vendas cruzadas sobre el cuerpo (malla de tiras pegadas a la piel). */
export function bandages(buf: PartBuffer, body: SculptedBody, f: Frame, col: string, ys: Array<[number, number]>) {
  const list = trunk(f), rd = rng(8);
  for (const [y, tilt] of ys) buf.sweep({ pts: Array.from({ length: 31 }, (_, i) => { const a = (i / 30) * 6.5, s = Math.sin(a), c = Math.cos(a); return v3(castOnPrims(list, [s * 1.1, y + tilt * s, c * 1.1], [-s, 0, -c])).add(new THREE.Vector3(s * 0.01, 0, c * 0.01)); }), segs: 6, rings: 50, flat: 0.25, up: undefined, r: () => 0.035, color: (t) => C(col).multiplyScalar(0.7 + 0.35 * noise3(t * 20, y * 9, rd())), skin: (p) => body.skinAt(p.x, p.y, p.z) });
}

// ------------------------------------------------------------------ ficha

export const look = (iris: string, inner: string, o: Partial<EyeLook> = {}): EyeLook => ({ sclera: '#cdbf96', scleraEdge: '#1c120a', iris, irisInner: inner, irisR: 0.72, pupil: 'round', pupilR: 0.3, ...o });
/** Ojo todo luz, sin blanco. */
export const ember = (edge: string, core: string): EyeLook => ({ sclera: edge, scleraEdge: '#080404', iris: edge, irisInner: core, irisR: 0.85, pupil: 'round', pupilR: 0.05 });

export interface Sheet { frame: Frame; head: HeadKit; extra?: Prim[]; style: Style; eye: EyeLook; eyeGlow?: number; headR?: number; fine?: FineZone[]; nails?: [string, string]; glow?: string; gloss?: number; flesh?: string; tint?: Tint; parts?: Parts }
export function creature(name: string, make: (cfg: EnemyConfig) => Sheet): Build {
  return (cfg, wire) => {
    const o = make(cfg), h = o.frame.joints.head;
    const spec: CreatureSpec = { ...o, headR: o.headR ?? 0.27, fine: o.fine ?? [{ c: [h[0], h[1] + 0.02, h[2] + 0.1], r: 0.25, voxel: 0.52 }], nails: o.nails ?? ['#17130f', '#6a5b42'] };
    return buildCreature(name, cfg, wire, spec);
  };
}
export type { Claw };

/** Atajos para volúmenes. */
export const cap = (a: V3, b: V3, ra: number, rb: number, on: string, reg = 0, k = 0.03, sub = false): Prim => ({ a, b, ra, rb, k, bone: on, reg, sub });
export const ell = (a: V3, ra: V3 | number, on: string, reg = 0, k = 0.03, rot?: V3, sub = false): Prim => ({ a, ra, k, bone: on, reg, rot, sub });
/** Volúmenes simétricos en coordenadas locales de la cabeza. */
export const onHead = (at: V3, s: number, l: Prim[]) => place(mirrored(l), at, s);
