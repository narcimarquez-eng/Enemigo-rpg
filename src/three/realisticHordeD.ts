import * as THREE from 'three';
import { anatomy, humanHead } from './realisticAnatomy';
import { BipedOptions, biped, fur, horn, loincloth, muzzleHead, quadruped } from './realisticKit';
import {
  Build, WingOptions, X, ball, blade, bone, both, box, cap, creature, ell, hoop, limbs, look, membrane, moss, onHead, pauldron, robe, row, spots, stripes, tailOf, tints, wash, weapon, wingBones, wrap,
} from './realisticGear';
import { C, v3 } from './realisticSculpts';
import type { Frame } from './realisticKit';
import { castOnPrims, PartBuffer, SculptedBody, SkinPoint, V3, cell3, fbm3, mirrored, noise3, rng, smooth } from './sculptCore';

/** Horda D: bestias con anatomía de animal real y guerreros humanos. */
export const rope = (b: PartBuffer, pts: V3[], r: number, col: string, skin: SkinPoint | ((p: THREE.Vector3) => SkinPoint), segs = 7) => b.sweep({ pts: pts.map(v3), segs, rings: Math.min(60, pts.length * 7), r: () => r, bump: (t, a) => 1 + 0.18 * Math.sin(t * pts.length * 16 + a * 2), color: (t) => C(col).multiplyScalar(0.7 + 0.35 * noise3(t * 40, r * 50, 2)), skin });
/** Correa que rodea el tronco: de frente va de `y0` (derecha) a `y1` (izquierda). `z` la usa alrededor de un cuadrúpedo. */
export function strap(b: PartBuffer, body: SculptedBody, f: Frame, o: { y: number; tilt?: number; w: number; col: string; z?: number; off?: number; a?: [number, number] }): THREE.Vector3[] {
  const list = f.prims.filter((p) => /^(torso|pelvis)$/.test(p.bone)), off = o.off ?? 0.014, [a0, a1] = o.a ?? [0, 6.2832];
  const pts = Array.from({ length: 37 }, (_, i) => { const a = a0 + (i / 36) * (a1 - a0), S = Math.sin(a), Q = Math.cos(a); return o.z === undefined ? v3(castOnPrims(list, [S * 1.1, o.y + (o.tilt ?? 0) * S, Q * 1.1], [-S, 0, -Q])).add(new THREE.Vector3(S * off, 0, Q * off)) : v3(castOnPrims(list, [S * 1.2, o.y + Q * 1.2, o.z], [-S, -Q, 0])).add(new THREE.Vector3(S * off, Q * off, 0)); });
  for (let i = 0; i < 36; i++) { // a cada lado se orienta plana contra el cuerpo
    const p = pts[i], q = pts[i + 1], a = a0 + ((i + 0.5) / 36) * (a1 - a0), n = o.z === undefined ? new THREE.Vector3(Math.sin(a), 0, Math.cos(a)) : new THREE.Vector3(Math.sin(a), Math.cos(a), 0), e = q.clone().sub(p).multiplyScalar(0.06);
    b.sweep({ pts: [p.clone().sub(e), q.clone().add(e)], segs: 8, rings: 2, flat: 0.2, up: n, r: () => o.w, color: () => C(o.col).multiplyScalar(0.72 + 0.35 * noise3(i * 0.7, o.y * 9, 1)), skin: (v) => body.skinAt(v.x, v.y, v.z) });
  }
  return pts;
}
export const whisk = (b: PartBuffer, from: V3, to: V3, skin: SkinPoint, r = 0.0022, col = '#cfc6b4') => b.sweep({ pts: [v3(from), v3([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.02, (from[2] + to[2]) / 2 + 0.03]), v3(to)], segs: 4, rings: 6, r: (t) => r * (1 - t * 0.7), color: () => C(col), skin });
export const scar = (a: V3, z: V3, w = 0.012, col = '#c08a78') => {
  const A = v3(a), D = v3(z).sub(A), L = D.lengthSq(), p = new THREE.Vector3();
  return (v: { x: number; y: number; z: number }, out: THREE.Color) => { p.set(v.x, v.y, v.z).sub(A); const t = Math.max(0, Math.min(1, p.dot(D) / L)); const d = p.addScaledVector(D, -t).length(); out.lerp(C(col), (1 - smooth(w * 0.5, w * 1.4, d + noise3(v.x * 40, v.y * 40, v.z * 40) * w * 0.5)) * 0.75); };
};

const lion = creature('Lion', () => {
  const at: V3 = [0, 1.13, 0.84];
  const frame = quadruped({ y: 0.9, front: 0.42, rear: -0.5, width: 0.17, chest: [0.23, 0.3, 0.34], belly: [0.19, 0.21, 0.5], hips: [0.19, 0.23, 0.27], legF: 1.08, legR: 1.05, feet: 'paw', neck: [0.2, 0.15], head: at, tail: [0.8, 0.036], nail: 0.05 });
  return {
    frame, head: muzzleHead({ at, s: 1.28, skull: [0.118, 0.1, 0.135], L: 0.175, w: [0.084, 0.06], drop: 0.03, gape: 0.042, eye: { p: [0.06, 0.04, 0.108], r: 0.0185, yaw: 0.3 }, brow: 1.6, teeth: { n: 6, len: 0.017, fang: 2.9 }, nose: 'wet', tooth: '#d8c698' }),
    extra: [...onHead(at, 1.28, [ell([0.1, 0.115, -0.03], [0.045, 0.045, 0.018], 'head', 0, 0.015, [0, 0.5, -0.3]), ell([0.103, 0.118, -0.014], [0.03, 0.03, 0.014], 'head', 3, 0.008, [0, 0.5, -0.3], true), ell([0.034, -0.05, 0.17], [0.036, 0.028, 0.03], 'head', 1, 0.016)]), ell([0, 1.07, 0.32], [0.13, 0.12, 0.18], 'torso', 2, 0.1)],
    style: 'fur', headR: 0.34, eye: look('#6a3e12', '#b07a28', { sclera: '#1e120a', irisR: 0.86, pupilR: 0.3 }), flesh: '#5a2e28', nails: ['#1a1410', '#8a7a62'],
    tint: tints(wash('#d8c8a0', (v) => smooth(-0.1, -0.8, v.ny) * 0.5), scar([0.05, 1.32, 0.92], [0.09, 1.08, 1.04], 0.009, '#8a5a4a'), scar([-0.2, 1.0, 0.0], [-0.2, 0.82, -0.24], 0.012, '#7a4a3a'), scar([-0.2, 1.04, -0.06], [-0.2, 0.86, -0.3], 0.01, '#7a4a3a')),
    parts: (b, body, q) => {
      fur(b.soft, body, { d: 0.021 * q, w: 0.013, a: '#1c120c', z: '#6a4220', lift: 0.34, on: (v) => v.z > 0.2 && v.z < 0.92 && v.y > 0.68 && v.reg[4] < 0.2 && v.reg[3] < 0.2 && !(v.z > 0.86 && v.y > 1.0) && Math.abs(v.x) < 0.26 && (v.y > 0.86 || v.z > 0.5), len: (p) => (p[2] > 0.75 ? 0.17 : 0.27), flow: (p) => [p[0] * 1.2, -0.8, -0.75] });
      const tip = frame.joints.tailTip, sk = body.rigid('tailTip'); for (let i = 0; i < 26; i++) { const a = i * 2.4, e: V3 = [0.05 + Math.cos(a) * 0.03, tip[1] - 0.1, -1.5]; blade(b.soft, [[0.045, 0.62, -1.42], e, [0.05 + Math.cos(a) * 0.06, 0.52 + Math.sin(a) * 0.05, -1.62 - (i % 4) * 0.02]], (t) => 0.014 * (1 - t) + 0.002, [0, 1, 0], 0.4, '#1c120c', '#4a2c18', sk, 4, 4); }
      const hd = body.rigid('head'); both((s) => { for (let i = 0; i < 6; i++) whisk(b.soft, [s * 0.07, 1.075 + (i % 3) * 0.012, 1.05], [s * (0.24 + (i % 2) * 0.04), 1.06 + (i - 2.5) * 0.03, 1.0], hd); });
    },
  };
});

const hyena = creature('Hyena', () => {
  const at: V3 = [0, 1.05, 0.86];
  const frame = quadruped({ y: 0.82, front: 0.42, rear: -0.42, width: 0.16, chest: [0.22, 0.3, 0.32], belly: [0.18, 0.2, 0.46], hips: [0.16, 0.19, 0.22], legF: 1, legR: 0.92, feet: 'paw', neck: [0.18, 0.135], head: at, tail: [0.42, 0.036], nail: 0.045 });
  return {
    frame, head: muzzleHead({ at, s: 1.22, skull: [0.108, 0.108, 0.125], L: 0.185, w: [0.082, 0.052], drop: 0.045, gape: 0.05, eye: { p: [0.064, 0.042, 0.098], r: 0.0185, yaw: 0.45 }, brow: 0.9, teeth: { n: 7, len: 0.021, fang: 1.9 }, nose: 'wet', tooth: '#cbb888' }),
    extra: [ell([0, 1.0, 0.3], [0.13, 0.15, 0.22], 'torso', 2, 0.1), ...onHead(at, 1.22, [ell([0.096, 0.135, -0.03], [0.055, 0.068, 0.018], 'head', 0, 0.015, [0.1, 0.4, -0.3]), ell([0.1, 0.14, -0.012], [0.038, 0.05, 0.016], 'head', 3, 0.008, [0.1, 0.4, -0.3], true)])],
    style: 'fur', headR: 0.34, eye: look('#4a2c12', '#8a5a26', { sclera: '#2a1a10', irisR: 0.9, pupilR: 0.36 }), flesh: '#3a201c',
    tint: tints(spots('#2a1c12', 13, 0.42, 0.85, (v) => (v.z < 0.55 && v.y > 0.35 ? 1 : 0) * (1 - v.reg[1] * 0.7)), wash('#1c130e', (v) => smooth(0.95, 1.1, v.z) * 0.75 + smooth(0.32, 0.12, v.y) * 0.6), wash('#7a1c14', (v) => (v.z > 0.9 && v.y < 1.0 ? 0.6 * smooth(0.45, 0.6, noise3(v.x * 22, v.y * 22, v.z * 22)) : 0))),
    parts: (b, body, q) => {
      fur(b.soft, body, { d: 0.018 * q, w: 0.01, a: '#1e140c', z: '#7a5a38', lift: 0.8, on: (v) => Math.abs(v.x) < 0.06 && v.ny > 0.35 && v.z > -0.45 && v.z < 0.78, len: (p) => 0.08 + 0.13 * smooth(-0.4, 0.4, p[2]), flow: () => [0, 0.5, -0.9] });
      fur(b.soft, body, { d: 0.03 * q, w: 0.006, a: '#5a4228', z: '#a8855a', lift: 0.22, on: (v) => v.y > 0.45 && v.z < 0.85 && v.reg[3] < 0.2 && v.reg[4] < 0.2, len: () => 0.05, flow: () => [0, -0.6, -1] });
      const sk = body.rigid('tailTip'); for (let i = 0; i < 22; i++) { const a = i * 2.4; blade(b.soft, [[0.03, 0.66, -0.92], [0.04 + Math.cos(a) * 0.04, 0.6, -1.06], [0.05 + Math.cos(a) * 0.05, 0.5 + Math.sin(a) * 0.05, -1.2]], (t) => 0.014 * (1 - t) + 0.002, [0, 1, 0], 0.4, '#1a110a', '#3a2818', sk, 4, 4); }
      const nk = body.rigid('neck'); rope(b.soft, Array.from({ length: 15 }, (_, i): V3 => { const a = (i / 14) * 6.283; return body.cast([Math.sin(a) * 0.6, 0.98 + Math.cos(a) * 0.55, 0.62 + Math.cos(a) * 0.1], [-Math.sin(a), -Math.cos(a), 0]).add(new THREE.Vector3(Math.sin(a) * 0.015, Math.cos(a) * 0.015, 0)).toArray() as V3; }), 0.017, '#6a4a2a', nk);
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.062; horn(b.ivory, [[x, 0.8 + Math.abs(x) * 0.5, 0.735], [x * 1.1, 0.75 + Math.abs(x) * 0.5, 0.76], [x * 1.15, 0.68 + Math.abs(x) * 0.6, 0.745]], 0.016, nk, '#7a6a4a', '#dccfa8', 8, 7); }
    },
  };
});

const hippo = creature('Hippo', () => {
  const at: V3 = [0, 0.86, 0.96];
  const frame = quadruped({ y: 0.82, front: 0.42, rear: -0.52, width: 0.25, chest: [0.42, 0.42, 0.4], belly: [0.46, 0.41, 0.62], hips: [0.39, 0.39, 0.36], legF: 1.4, legR: 1.4, feet: 'pillar', neck: [0.34, 0.24], head: at, tail: [0.28, 0.045], nail: 0 });
  return {
    frame, head: muzzleHead({ at, s: 1.55, skull: [0.142, 0.12, 0.15], L: 0.27, w: [0.11, 0.115], drop: 0.05, gape: 0.075, eye: { p: [0.096, 0.095, 0.03], r: 0.02, yaw: 1.0 }, brow: 1.1, teeth: { n: 5, len: 0.026, fang: 1.5 }, nose: 'wet', tooth: '#cdb77c', tongue: '#a85a58' }),
    extra: [...onHead(at, 1.55, [ell([0.105, 0.14, -0.05], [0.026, 0.032, 0.014], 'head', 0, 0.015, [0, 0.5, -0.4]), ell([0.075, -0.03, 0.29], [0.055, 0.06, 0.06], 'head', 0, 0.03)]), ell([0, 0.55, 0.72], [0.22, 0.14, 0.18], 'neck', 1, 0.08)],
    style: 'hide', gloss: 0.4, headR: 0.5, fine: [{ c: [0, 0.86, 1.2], r: 0.44, voxel: 0.62 }], eye: look('#3a2412', '#6a4420', { sclera: '#4a2e26', irisR: 0.85, pupilR: 0.4 }), flesh: '#8a5a56',
    tint: tints(wash('#a07068', (v) => (v.reg[1] * 0.25 + smooth(1.05, 1.3, v.z) * 0.2) * (0.6 + 0.6 * noise3(v.x * 9, v.y * 9, v.z * 9))), wash('#4a3c26', (v) => smooth(0.55, 0.15, v.y) * 0.75), scar([-0.44, 1.0, 0.1], [-0.45, 0.76, -0.3], 0.02, '#c89488'), scar([-0.42, 1.08, 0.0], [-0.46, 0.84, -0.4], 0.016, '#c89488'), scar([0.44, 1.02, 0.2], [0.45, 0.8, -0.05], 0.018, '#c89488')),
    parts: (b, body) => {
      const jw = body.rigid('jaw');
      both((s) => { horn(b.ivory, [[s * 0.13, 0.62, 1.33], [s * 0.155, 0.72, 1.4], [s * 0.16, 0.83, 1.42]], 0.032, jw, '#8a6a3a', '#e4d4a0', 12, 10); horn(b.ivory, [[s * 0.045, 0.62, 1.4], [s * 0.05, 0.68, 1.47], [s * 0.05, 0.71, 1.53]], 0.018, jw, '#8a6a3a', '#e4d4a0', 10, 8); });
      // Arreos de guerra: cinchas y collar de hierro
      const tor = body.rigid('torso');
      for (const z of [-0.05, -0.42]) { const p = strap(b.soft, body, frame, { y: 0.8, z, w: 0.05, col: '#4a2f1c' }); for (const k of [1, 4, 7, 29, 32, 35]) ball(b.metal, p[k].clone().add(new THREE.Vector3(p[k].x * 0.02, 0.008, 0)).toArray() as V3, 0.022, '#8a7a5a', tor); }
    },
  };
});

const snapper = creature('Snapper', () => {
  const at: V3 = [0, 0.56, 0.92];
  const frame = quadruped({ y: 0.5, front: 0.4, rear: -0.45, width: 0.36, chest: [0.36, 0.2, 0.34], belly: [0.44, 0.2, 0.56], hips: [0.36, 0.2, 0.32], legF: 1.2, legR: 1.2, feet: 'paw', neck: [0.18, 0.15], head: at, tail: [0.8, 0.12], nail: 0.1 });
  return {
    frame, head: muzzleHead({ at, s: 1.45, skull: [0.135, 0.1, 0.14], L: 0.17, w: [0.105, 0.04], drop: 0.045, gape: 0.05, eye: { p: [0.088, 0.045, 0.1], r: 0.0175, yaw: 0.65 }, brow: 1.3, teeth: { n: 3, len: 0.002, fang: 1 }, nose: 'slit', tongue: '#a86a5a' }),
    extra: [ell([0, 0.62, -0.04], [0.53, 0.28, 0.66], 'torso', 2, 0.03), ell([0, 0.52, -0.04], [0.58, 0.07, 0.7], 'torso', 2, 0.05), ...onHead(at, 1.45, [cap([0.06, 0.09, 0.04], [0.05, 0.1, -0.12], 0.018, 0.014, 'head', 2, 0.02), cap([0.1, -0.02, -0.02], [0.13, -0.02, -0.1], 0.02, 0.01, 'head', 2, 0.02)])],
    style: 'scales', headR: 0.42, gloss: 0.2, fine: [{ c: [0, 0.58, 1.05], r: 0.32, voxel: 0.55 }], eye: look('#4a3e18', '#8a7a34', { sclera: '#1c160c', irisR: 0.9, pupil: 'slit', pupilR: 0.9 }), flesh: '#a87a62', nails: ['#1c1812', '#8a7c5c'],
    tint: tints(moss('#4a5a22', 0.75), wash('#1c1710', (v) => { const c = cell3(v.x * 5.2, 0.5, v.z * 5.2); return v.reg[2] * 0.7 * (1 - smooth(0, 0.12, c[1] - c[0])); }), wash('#5c4a2c', (v) => smooth(0.4, 0.1, v.y) * 0.5)),
    parts: (b, body) => {
      const t = body.rigid('torso');
      for (const [x, k, n] of [[0, 1, 7], [0.25, 0.85, 6], [-0.25, 0.85, 6]] as Array<[number, number, number]>) for (let i = 0; i < n; i++) { const z = 0.42 - (i / (n - 1)) * 0.95, p = body.cast([x, 1.4, z], [0, -1, 0]), h = 0.15 * k * (0.7 + 0.5 * Math.sin((i / (n - 1)) * 3.1)); b.ivory.sweep({ pts: [v3([p.x * 0.98, p.y - 0.03, z + 0.03]), v3([p.x * 1.03, p.y + h * 0.55, z - 0.02]), v3([p.x * 1.08, p.y + h, z - 0.1])], segs: 9, rings: 9, r: (u) => 0.095 * k * Math.pow(1 - u, 0.8), bump: (u, a) => 1 + 0.08 * Math.sin(a * 4 + u * 20), color: (u) => C('#3a3222').lerp(C('#8a7a54'), u).multiplyScalar(0.85 + 0.15 * Math.sin(u * 40)), skin: t }); }
      for (let i = 0; i < 22; i++) { const a = 0.45 + (i / 21) * 5.38, p = v3([Math.sin(a) * 0.56, 0.52, -0.04 + Math.cos(a) * 0.68]), d = v3([Math.sin(a), -0.05, Math.cos(a)]); b.ivory.sweep({ pts: [p, p.clone().addScaledVector(d, 0.13)], segs: 7, rings: 6, flat: 0.45, up: v3([0, 1, 0]), r: (u) => 0.075 * Math.pow(1 - u, 0.75), color: (u) => C('#4a3f2a').lerp(C('#9a8a62'), u), skin: t }); }
      row(b.ivory, body, 9, (u) => [[0, 1.2, -0.62 - u * 0.62], [0, -1, 0]], (u) => 0.1 * (1 - u * 0.6), [0, 0.8, -0.6], 0.5, 0.4, '#3a3222', '#8a7a54');
      const hd = body.rigid('head'), jw = body.rigid('jaw');
      b.ivory.sweep({ pts: [v3([0, 0.6, 1.1]), v3([0, 0.575, 1.22]), v3([0, 0.47, 1.265])], segs: 14, rings: 14, flat: 0.8, r: (u) => 0.08 * Math.pow(1 - u, 0.6) + 0.002, color: (u) => C('#5a4a30').lerp(C('#1e1810'), u), skin: hd }); horn(b.ivory, [[0, 0.42, 1.1], [0, 0.43, 1.19], [0, 0.49, 1.225]], 0.05, jw, '#4a3c28', '#1e1810', 6, 12);
    },
  };
});

const pangolin = creature('Pangolin', () => {
  const at: V3 = [0, 0.66, 0.84];
  const frame = quadruped({ y: 0.68, front: 0.36, rear: -0.4, width: 0.2, chest: [0.27, 0.29, 0.32], belly: [0.3, 0.3, 0.48], hips: [0.27, 0.27, 0.28], legF: 1.15, legR: 1.1, feet: 'paw', neck: [0.18, 0.12], head: at, tail: [0.5, 0.18], nail: 0.13 });
  return {
    frame, head: muzzleHead({ at, s: 1.15, skull: [0.098, 0.09, 0.13], L: 0.25, w: [0.066, 0.026], drop: 0.075, gape: 0.008, eye: { p: [0.066, 0.035, 0.09], r: 0.017, yaw: 0.8 }, brow: 0.8, teeth: { n: 3, len: 0.001, fang: 1 }, nose: 'wet' }),
    extra: tailOf(frame, [[0, 0.66, -0.55], [0.02, 0.5, -0.9], [0.12, 0.3, -1.2], [0.36, 0.16, -1.42], [0.66, 0.1, -1.46]], [0.23, 0.21, 0.16, 0.1, 0.03], 2, 0.1),
    style: 'hide', headR: 0.3, eye: look('#1c1008', '#4a2c14', { sclera: '#140c08', irisR: 0.95, pupilR: 0.5 }), flesh: '#8a5a4a', nails: ['#2a2016', '#b8a47a'], tint: wash('#b89a80', (v) => v.reg[1] * 0.5),
    parts: (b, body, q) => {
      const cs = ['#5a3c1e', '#7a5528', '#8f6a36', '#4a3018'];
      body.scatter(0.072 * q, 33, (v) => v.reg[3] < 0.1 && v.reg[4] < 0.3 && (v.ny > -0.15 || (v.z < -0.5 && v.ny > -0.75)) && v.y > 0.16 && !(v.z > 0.98) && !(v.reg[1] > 0.6 && v.ny < 0.05)).forEach(({ p, n }, i) => {
        const tail = p.z < -0.7, hd = p.z > 0.72, k = hd ? 0.5 : tail ? 0.95 : 1.12, f = new THREE.Vector3(p.z < -1.1 ? 0.8 : 0, p.z > -0.6 && Math.abs(p.x) > 0.2 ? -0.5 : -0.12, -1);
        f.addScaledVector(n, -f.dot(n)).normalize();
        const L = 0.17 * k, w = 0.078 * k, A = C(cs[i % 4]), Z = A.clone().lerp(C('#d8b878'), 0.45), side = new THREE.Vector3().crossVectors(n, f);
        b.soft.sweep({ pts: [p.clone().addScaledVector(n, -0.004).addScaledVector(f, -L * 0.3), p.clone().addScaledVector(n, 0.03 * k).addScaledVector(f, L * 0.3), p.clone().addScaledVector(n, 0.034 * k).addScaledVector(f, L * 0.75)], segs: 10, rings: 7, flat: 0.16, up: n, r: (t) => w * (t < 0.5 ? 0.75 + t * 0.5 : Math.sqrt(Math.max(0.02, 1 - Math.pow((t - 0.5) * 2, 2.4)))), color: (t, a) => A.clone().lerp(Z, smooth(0.55, 1, t)).multiplyScalar(0.72 + 0.28 * Math.abs(Math.sin(a * 5))), skin: body.skinAt(p.x + side.x * 0, p.y, p.z) });
      });
    },
  };
});

const bat = creature('Bat', () => {
  const at: V3 = [0, 1.84, 0.34];
  const frame = biped({ sh: 0.36, chest: [0.27, 0.29, 0.24], belly: [0.18, 0.25, 0.17], hips: [0.19, 0.14, 0.16], arm: 0.6, fore: 0.62, leg: 0.68, hand: 1.15, nail: 0.12, feet: 'digit', neck: [0.16, 0.12], head: at, muscle: 0.8 });
  const w: WingOptions = { root: [0.14, 1.64, -0.16], elbow: [0.62, 2.1, -0.3], tips: [[1.62, 2.28, -0.42], [1.6, 1.42, -0.52], [1.12, 0.86, -0.46]], end: [0.14, 1.0, -0.22], thick: 0.85 };
  return {
    frame, head: muzzleHead({ at, s: 1.24, skull: [0.108, 0.1, 0.12], L: 0.15, w: [0.075, 0.046], drop: 0.02, gape: 0.05, eye: { p: [0.06, 0.05, 0.088], r: 0.0165, yaw: 0.4 }, brow: 1, teeth: { n: 6, len: 0.016, fang: 3 }, nose: 'bull', tongue: '#a83a42' }),
    extra: [...wingBones(frame, w), ...onHead(at, 1.24, [ell([0.112, 0.2, -0.03], [0.07, 0.16, 0.02], 'head', 0, 0.02, [0.05, 0.35, -0.28]), ell([0.114, 0.2, -0.008], [0.052, 0.135, 0.018], 'head', 3, 0.01, [0.05, 0.35, -0.28], true), cap([0.088, 0.11, 0.02], [0.1, 0.16, 0.022], 0.009, 0.004, 'head', 3, 0.008), cap([0.009, 0.012, 0.185], [0.003, 0.055, 0.17], 0.012, 0.003, 'head', 3, 0.01)])],
    style: 'fur', headR: 0.36, fine: [{ c: [0, 1.93, 0.42], r: 0.34, voxel: 0.5 }], eye: look('#2a0e06', '#8a3a18', { sclera: '#120807', irisR: 0.95, pupilR: 0.45 }), flesh: '#6a4038', nails: ['#120d0a', '#5a4a3a'],
    tint: tints(wash('#5a3a30', (v) => smooth(0.75, 1.1, Math.abs(v.x)) * 0.6 + v.reg[4] * 0.5), wash('#6a1812', (v) => (v.z > 0.4 && v.y < 1.8 ? 0.55 * smooth(0.4, 0.6, noise3(v.x * 20, v.y * 12, v.z * 20)) : 0))),
    parts: (b, body, q) => {
      membrane(b.soft, body, w, '#3a2420', 0.16);
      both((s) => { const sk = body.rigid(bone(s, 'wing_L')), O = v3(X(s, w.elbow)); for (const [t, n] of [[0.35, 5], [0.7, 6]] as Array<[number, number]>) for (let i = 0; i < n; i++) { const p = O.clone().lerp(v3(X(s, w.tips[1])), t).add(new THREE.Vector3(0, (i - n / 2) * 0.09, -0.05)); b.soft.sweep({ pts: [O.clone().add(new THREE.Vector3(0, 0, -0.02)), p], segs: 4, rings: 8, r: (u) => 0.005 * (1 - u * 0.7), color: () => C('#5a2c26'), skin: sk }); } horn(b.ivory, [X(s, w.elbow), X(s, [0.6, 2.2, -0.24]), X(s, [0.54, 2.25, -0.16])], 0.02, sk, '#1a1410', '#7a6a52', 8, 7); });
      fur(b.soft, body, { d: 0.02 * q, w: 0.01, a: '#2c1a10', z: '#9a6236', lift: 0.45, on: (v) => v.y > 1.3 && v.reg[3] < 0.2 && Math.abs(v.x) < 0.42 && !(v.z > 0.36 && v.y > 1.7) && !(v.y > 1.98), len: (p) => (p[1] > 1.55 && p[1] < 1.8 ? 0.13 : 0.07), flow: (p) => [p[0] * 0.6, -1, p[2] * 0.5] });
      fur(b.soft, body, { d: 0.03 * q, w: 0.008, a: '#2c1a10', z: '#6a4226', on: (v) => v.y < 1.32 && v.y > 0.5 && v.reg[4] < 0.3, len: () => 0.07, flow: () => [0, -1, -0.3] });
    },
  };
});

const ceratops = creature('Ceratops', () => {
  const at: V3 = [0, 0.92, 1.0];
  const frame = quadruped({ y: 0.95, front: 0.42, rear: -0.55, width: 0.25, chest: [0.36, 0.4, 0.4], belly: [0.4, 0.38, 0.6], hips: [0.33, 0.38, 0.38], legF: 1.35, legR: 1.45, feet: 'pillar', neck: [0.27, 0.2], head: at, tail: [0.95, 0.2], nail: 0 });
  return {
    frame, head: muzzleHead({ at, s: 1.5, skull: [0.135, 0.125, 0.16], L: 0.24, w: [0.095, 0.045], drop: 0.12, gape: 0.02, eye: { p: [0.105, 0.03, 0.05], r: 0.0185, yaw: 1.05 }, brow: 1.4, teeth: { n: 4, len: 0.002, fang: 1 }, nose: 'bull' }),
    extra: [ell([0, 1.26, 0.72], [0.5, 0.48, 0.05], 'head', 2, 0.07, [-0.55, 0, 0]), ...mirrored([ell([0.22, 1.33, 0.75], [0.14, 0.17, 0.05], 'head', 3, 0.04, [-0.55, 0, 0.2], true), cap([0.17, 0.86, 0.92], [0.27, 0.8, 0.84], 0.06, 0.02, 'head', 0, 0.05)])],
    style: 'scales', headR: 0.62, gloss: 0.12, fine: [{ c: [0, 1.02, 1.12], r: 0.42, voxel: 0.62 }], eye: look('#5a3210', '#a86a22', { sclera: '#1c120a', irisR: 0.9, pupilR: 0.34 }), flesh: '#8a4a32',
    tint: tints(wash('#8a4a2c', (v) => (v.y > 1.12 && v.z > 0.5 ? smooth(0.42, 0.6, fbm3(v.x * 7, v.y * 7, v.z * 7)) * 0.6 : 0)), stripes('#2a2a1c', 13, 0.55, (v) => (v.z < 0.45 && v.ny > -0.1 ? 1 : 0)), wash('#5a4a30', (v) => smooth(0.5, 0.1, v.y) * 0.6)),
    parts: (b, body) => {
      const hd = body.rigid('head'); both((s) => horn(b.ivory, [[s * 0.13, 1.12, 1.08], [s * 0.17, 1.3, 1.24], [s * 0.19, 1.42, 1.44], [s * 0.17, 1.5, 1.66]], 0.075, hd, '#4a3c28', '#ddcda0', 80, 14)); horn(b.ivory, [[0, 0.96, 1.34], [0, 1.08, 1.4], [0, 1.18, 1.42]], 0.055, hd, '#4a3c28', '#c8b88a', 30, 12);
      for (let i = 0; i < 15; i++) { const a = -2.0 + (i / 14) * 4, S = Math.sin(a), Q = Math.cos(a), p: V3 = [S * 0.485, 1.26 + Q * 0.47 * 0.853, 0.72 - Q * 0.47 * 0.522]; horn(b.ivory, [p, [p[0] + S * 0.06, p[1] + Q * 0.05, p[2] - Q * 0.03], [p[0] + S * 0.11, p[1] + Q * 0.1 + 0.01, p[2] - Q * 0.05]], 0.042, hd, '#5a4a32', '#cbb98a', 8, 8); }
      b.ivory.sweep({ pts: [v3([0, 0.86, 1.28]), v3([0, 0.79, 1.42]), v3([0, 0.66, 1.45])], segs: 14, rings: 14, flat: 0.62, r: (u) => 0.085 * Math.pow(1 - u, 0.6) + 0.002, color: (u) => C('#6a5838').lerp(C('#2a2216'), u), skin: hd }); horn(b.ivory, [[0, 0.68, 1.25], [0, 0.65, 1.34], [0, 0.68, 1.38]], 0.05, body.rigid('jaw'), '#5a4a30', '#2a2216', 6, 10);
      row(b.ivory, body, 13, (u) => [[0, 1.9, 0.3 - u * 1.4], [0, -1, 0]], (u) => 0.07 + 0.05 * Math.sin(u * 3.1), [0, 0.85, -0.5], 0.42, 0.45, '#3a3020', '#a8946a');
    },
  };
});

const chameleon = creature('Chameleon', () => {
  const at: V3 = [0, 0.92, 0.72];
  const frame = quadruped({ y: 0.78, front: 0.34, rear: -0.4, width: 0.13, chest: [0.15, 0.29, 0.32], belly: [0.17, 0.33, 0.46], hips: [0.13, 0.23, 0.26], legF: 0.85, legR: 0.85, feet: 'paw', neck: [0.15, 0.12], head: at, tail: [0.5, 0.08], nail: 0.05 });
  const spiral: V3[] = [[0, 0.78, -0.55], [0, 0.72, -0.85], [0, 0.55, -1.12], [0, 0.3, -1.22]]; for (let i = 0; i < 12; i++) { const a = -0.3 - i * 0.62, r = 0.2 * (1 - i / 15); spiral.push([0, 0.3 + Math.sin(a) * r, -1.02 - Math.cos(a) * r]); }
  const e: V3 = [0.122, 0.035, 0.098];
  return {
    frame, head: { ...muzzleHead({ at, s: 1.35, skull: [0.1, 0.11, 0.15], L: 0.19, w: [0.085, 0.045], drop: 0.02, gape: 0.03, eye: { p: e, r: 0.022, yaw: 1.05 }, brow: 1.1, teeth: { n: 7, len: 0.006, fang: 1.2 }, nose: 'slit', tongue: '#d86a72' }) },
    extra: [...tailOf(frame, spiral, spiral.map((_, i) => 0.085 * (1 - (i / 16) * 0.86)), 0, 0.09), ell([0, 1.05, 0.56], [0.045, 0.11, 0.2], 'head', 2, 0.09, [0.45, 0, 0]), ...onHead(at, 1.35, [ell([0.082, 0.035, 0.074], [0.05, 0.05, 0.05], 'head', 0, 0.02)])],
    style: 'scales', gloss: 0.25, headR: 0.36, fine: [{ c: [0, 0.98, 0.8], r: 0.34, voxel: 0.5 }], eye: look('#c86a1a', '#f0c04a', { sclera: '#1c120a', irisR: 0.8, pupilR: 0.42 }), flesh: '#c86a62',
    tint: tints(stripes('#1a5a62', 16, 0.75, (v) => (v.z < 0.55 ? 1 : 0.2)), spots('#e8903a', 13, 0.26, 0.85, (v) => (v.y > 0.6 ? 1 : 0.3))),
    parts: (b, body) => {
      row(b.ivory, body, 26, (u) => [[0, 1.6, 0.42 - u * 0.98], [0, -1, 0]], (u) => 0.055 + 0.03 * Math.sin(u * 3.1), [0, 0.9, -0.4], 0.32, 0.45, '#2a4a3a', '#d8c878'); row(b.ivory, body, 12, (u) => [[0, 0.2, 0.62 - u * 0.5], [0, 1, 0]], () => 0.04, [0, -0.9, -0.4], 0.3, 0.45, '#8aa86a', '#f0e8b8');
      const jw = body.rigid('jaw'); b.wet.sweep({ pts: [v3([0, 0.84, 0.86]), v3([0.02, 0.83, 1.12]), v3([0.05, 0.76, 1.32]), v3([0.09, 0.7, 1.42])], segs: 10, rings: 26, r: (u) => 0.02 + 0.022 * smooth(0.75, 0.95, u), color: (u) => C('#d8747a').lerp(C('#a83a4a'), u), skin: jw });
    },
  };
});

const walrus = creature('Walrus', () => {
  const at: V3 = [0, 1.86, 0.3];
  const o: BipedOptions = { sh: 0.52, chest: [0.38, 0.34, 0.3], belly: [0.4, 0.33, 0.36], hips: [0.33, 0.17, 0.25], arm: 1.15, fore: 1.15, leg: 1.1, hand: 1.25, nail: 0.05, feet: 'plant', neck: [0.29, 0.21], head: at };
  const frame = biped(o);
  return {
    frame, head: muzzleHead({ at, s: 1.4, skull: [0.135, 0.12, 0.14], L: 0.1, w: [0.1, 0.075], drop: 0.045, gape: 0.01, eye: { p: [0.082, 0.05, 0.1], r: 0.0165, yaw: 0.6 }, brow: 1.1, teeth: { n: 3, len: 0.001, fang: 1 }, nose: 'bull' }),
    extra: [...onHead(at, 1.4, [ell([0.052, -0.045, 0.165], [0.06, 0.055, 0.05], 'head', 1, 0.018)]), ell([0, 1.66, 0.22], [0.26, 0.09, 0.14], 'neck', 0, 0.06), ell([0, 1.56, 0.26], [0.29, 0.075, 0.13], 'torso', 0, 0.04)],
    style: 'hide', gloss: 0.22, headR: 0.36, eye: look('#2a160c', '#5a3018', { sclera: '#5a3a30', irisR: 0.85, pupilR: 0.45, veins: 10 }), flesh: '#8a5248',
    tint: tints(wash('#a86a58', (v) => 0.3 * smooth(0.45, 0.7, fbm3(v.x * 4, v.y * 4, v.z * 4))), scar([-0.2, 1.62, 0.3], [0.05, 1.34, 0.36], 0.016, '#d0a090'), scar([0.72, 1.5, 0.12], [0.82, 1.26, 0.08], 0.013, '#d0a090'), scar([0.22, 1.42, 0.3], [0.34, 1.2, 0.26], 0.014, '#d0a090')),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), rd = rng(4);
      both((s) => { horn(b.ivory, [[s * 0.075, 1.78, 0.52], [s * 0.095, 1.62, 0.58], [s * 0.1, 1.44, 0.58], [s * 0.085, 1.26, 0.53]], 0.036, hd, '#8a6c3c', '#efe2b8', 30, 13); for (let i = 0; i < 34; i++) { const x = 0.02 + rd() * 0.11, y = 1.74 + rd() * 0.1, z = 0.585 - Math.pow(x - 0.07, 2) * 9; b.soft.sweep({ pts: [v3([s * x, y, z]), v3([s * x * 1.35, y - 0.03, z + 0.035]), v3([s * x * 1.6, y - 0.075 - rd() * 0.03, z + 0.035])], segs: 4, rings: 6, r: (t) => 0.003 * (1 - t * 0.6), color: () => C('#b8a884'), skin: hd }); } });
      fur(b.soft, body, { d: 0.022 * q, w: 0.014, a: '#5a5248', z: '#d8d0c0', lift: 0.4, on: (v) => v.y > 1.62 && v.y < 1.86 && v.reg[3] < 0.1 && !(v.z > 0.1 && Math.abs(v.x) < 0.3) && Math.abs(v.x) < 0.62, len: () => 0.17, flow: (p) => [p[0] * 1.4, -1, p[2]] });
      loincloth(b.soft, body, { a: '#4a3a2c', z: '#8a7a64', belt: '#3a2618', len: 0.55, wide: 0.1 }); strap(b.soft, body, frame, { y: 1.42, tilt: -0.24, w: 0.034, col: '#5a4028', off: 0.02 }); limbs(b, body, 0.07, { col: '#5a4430', rim: '#8a7a64', arm: 1.28, buf: 'soft' });
      const hp = body.rigid('pelvis'); for (let i = 0; i < 3; i++) { const p = body.cast([0.9, 0.98, 0.25 + i * 0.09], [-1, 0, -0.2 * i]); b.soft.sweep({ pts: [p.clone().add(new THREE.Vector3(0.03, 0.02, 0)), p.clone().add(new THREE.Vector3(0.07, -0.13, 0)), p.clone().add(new THREE.Vector3(0.05, -0.29, 0.01)), p.clone().add(new THREE.Vector3(0.05, -0.35, 0.01))], segs: 8, rings: 14, flat: 0.5, r: (t) => 0.036 * Math.sin(Math.PI * Math.min(0.95, 0.25 + t * 0.55)) + (t > 0.9 ? 0.02 : 0), color: () => C('#7a8a94'), skin: hp }); }
      weapon(b, body, 'spear', { d: 0.07, k: 1.2, dir: [0, 0.8, 0.55], steel: '#a8a8a0', wood: '#6a5438' });
    },
  };
});

const gladiator = creature('Gladiator', () => {
  const at: V3 = [0, 1.9, 0.14];
  const o: BipedOptions = { sh: 0.38, chest: [0.27, 0.27, 0.18], belly: [0.19, 0.25, 0.145], hips: [0.2, 0.14, 0.15], arm: 0.78, fore: 0.8, leg: 0.84, hand: 0.98, nail: 0.006, feet: 'plant', neck: [0.115, 0.085], head: at, muscle: 0.95 };
  const frame = biped(o);
  return {
    frame, head: humanHead({ at, s: 1.12, brow: 1.2, jaw: 1.12, gaunt: 0.3, ears: false }), extra: anatomy(o, 1.05), style: 'hide', gloss: 0.3, headR: 0.24, fine: [{ c: [0, 1.9, 0.24], r: 0.2, voxel: 0.36 }], eye: look('#3a2412', '#7a5228', { sclera: '#8a7868', irisR: 0.62, pupilR: 0.42, veins: 14 }), flesh: '#9a5a48', nails: ['#8a6a54', '#c0a088'],
    tint: tints(scar([-0.16, 1.62, 0.2], [0.1, 1.4, 0.2], 0.009), scar([0.03, 1.98, 0.29], [0.08, 1.84, 0.27], 0.005), scar([0.6, 1.58, 0.1], [0.7, 1.46, 0.12], 0.008), wash('#7a1c14', (v) => 0.6 * smooth(0.66, 0.74, fbm3(v.x * 7 + 4, v.y * 7, v.z * 7))), wash('#6a4a34', (v) => 0.45 * smooth(1.0, 0.1, v.y)), wash('#2a1a12', (v) => (v.y > 1.76 && v.y < 1.862 && v.z > 0.16 ? 0.3 * smooth(0.35, 0.6, noise3(v.x * 130, v.y * 130, v.z * 130)) : 0))),
    parts: (b, body) => {
      const hd = body.rigid('head'), pv = body.rigid('pelvis'), m = (x = 0) => new THREE.Matrix4().makeRotationX(x).setPosition(0, 1.925, 0.15);
      const lat = (l: Array<[number, number]>, col: string, x = 0, seg = 56) => b.metal.mesh(new THREE.LatheGeometry(l.map((p) => new THREE.Vector2(p[0] * 1.1, p[1] * 1.05)), seg).scale(0.96, 1, 1.08), m(x), C(col), hd);
      lat([[0.001, 0.19], [0.06, 0.18], [0.115, 0.145], [0.145, 0.09], [0.153, 0.055], [0.158, 0.05]], '#a8793a'); lat([[0.15, 0.058], [0.2, 0.05], [0.245, 0.032], [0.248, 0.025], [0.2, 0.04], [0.15, 0.045]], '#8a6230', 0.05);
      b.metal.mesh(new THREE.CylinderGeometry(0.166, 0.158, 0.16, 40, 3, true, 1.25, 3.78), m().multiply(new THREE.Matrix4().makeTranslation(0, -0.02, 0)), C('#9a6e36'), hd);
      both((s) => { for (let i = 0; i < 4; i++) b.metal.sweep({ pts: [v3([s * (0.012 + i * 0.03), 1.945, 0.285 - i * i * 0.0075]), v3([s * (0.012 + i * 0.028), 1.79, 0.28 - i * i * 0.008])], segs: 6, rings: 6, r: () => 0.0055, color: () => C('#8a6230'), skin: hd }); });
      for (const y of [1.79, 1.86]) b.metal.sweep({ pts: Array.from({ length: 13 }, (_, i) => { const a = -1.05 + i * 0.175; return v3([Math.sin(a) * 0.155, y, 0.13 + Math.cos(a) * 0.155]); }), segs: 6, rings: 30, r: () => 0.007, color: () => C('#a8793a'), skin: hd });
      blade(b.metal, [[0, 2.06, 0.26], [0, 2.17, 0.14], [0, 2.02, -0.04]], () => 0.03, [1, 0, 0], 0.3, '#8a6230', '#a8793a', hd, 8, 20); for (let i = 0; i < 46; i++) { const a = -0.75 + (i / 45) * 2.1, p: V3 = [((i % 3) - 1) * 0.008, 1.92 + Math.cos(a) * 0.22, 0.13 - Math.sin(a) * 0.2]; blade(b.soft, [p, [p[0] * 2, p[1] + Math.cos(a) * 0.12, p[2] - Math.sin(a) * 0.12 - 0.02], [p[0] * 3, p[1] + Math.cos(a) * 0.17, p[2] - Math.sin(a) * 0.17 - 0.06]], (t) => 0.014 * (1 - t * 0.7), [1, 0, 0], 0.5, '#4a0e0c', '#a8281c', hd, 5, 5); }
      robe(b.soft, body, frame, { col: '#7a2018', y0: 1.06, y1: 0.66, flare: 0.09, tear: 0.05, folds: 17 }); hoop(b.metal, [0, 1.05, 0], [0.232, 0, 0], [0, 0, 0.19], 0.042, '#8a6230', pv, 0.05); for (let i = 0; i < 9; i++) { const a = -0.62 + i * 0.155, r = 0.25, x = Math.sin(a) * r, z = Math.cos(a) * 0.215; b.soft.sweep({ pts: [v3([x, 1.03, z]), v3([x * 1.1, 0.86, z + 0.05]), v3([x * 1.15, 0.7, z + 0.06])], segs: 8, rings: 8, flat: 0.16, up: v3([Math.sin(a), 0, Math.cos(a)]), r: () => 0.017, color: () => C('#5a3a20'), skin: pv }); ball(b.metal, [x * 1.16, 0.7, z + 0.063], 0.017, '#a8793a', pv); }
      pauldron(b, body, -0.07, { r: 0.155, col: '#9a7038', rim: '#5a3a1c', n: 5, only: 1 }); limbs(b, body, -0.07, { col: '#9a7038', rim: '#5a3a1c', leg: 0.92 }); limbs(b, body, -0.07, { col: '#5a3a20', arm: 0.86, buf: 'soft' });
      strap(b.soft, body, frame, { y: 1.46, tilt: -0.2, w: 0.03, col: '#5a3a20' });
      weapon(b, body, 'trident', { d: -0.07, k: 0.95, dir: [0, 0.86, 0.5], steel: '#a8a8a4' });
      const sk = body.rigid('elbow_L'); const g = new THREE.CylinderGeometry(0.42, 0.42, 0.86, 26, 6, true, -0.62, 1.24); const sm = new THREE.Matrix4().makeRotationY(0.55).setPosition(0.76, 0.92, -0.1); b.metal.mesh(g, sm, C('#8a2418'), sk); b.metal.mesh(new THREE.CylinderGeometry(0.405, 0.405, 0.84, 26, 1, true, -0.62, 1.24), sm, C('#4a3018'), sk);
      const P = (a: number, y: number, r = 0.428) => v3([Math.sin(a) * r, y, Math.cos(a) * r]).applyMatrix4(sm); const edge = [...Array.from({ length: 9 }, (_, i) => P(-0.62 + i * 0.155, 0.43)), ...Array.from({ length: 7 }, (_, i) => P(0.62, 0.43 - i * 0.143)), ...Array.from({ length: 9 }, (_, i) => P(0.62 - i * 0.155, -0.43)), ...Array.from({ length: 8 }, (_, i) => P(-0.62, -0.43 + i * 0.123))]; b.metal.sweep({ pts: edge, segs: 7, rings: 130, r: () => 0.016, color: () => C('#a8793a'), skin: sk });
      b.metal.mesh(new THREE.SphereGeometry(0.09, 20, 12), new THREE.Matrix4().setPosition(P(0, 0, 0.42)), C('#a8793a'), sk); for (const y of [0.24, -0.24]) for (const a of [-0.32, 0.32]) { const p = P(a, y); ball(b.metal, p.toArray() as V3, 0.028, '#a8793a', sk); } box(b.metal, P(0, 0, 0.43).toArray() as V3, [0.02, 0.8, 0.03], '#a8793a', sk, [0, 0.55, 0]);
    },
  };
});

export const HORDE_D: Record<string, Build> = {
  v2_leon_paramo: lion, v2_hiena_carronera: hyena, v2_hipopotamo_guerra: hippo, v2_tortuga_caiman: snapper, v2_pangolin_acorazado: pangolin,
  v2_murcielago_gigante: bat, v2_ceratops: ceratops, v2_camaleon_acechante: chameleon, v2_hombre_morsa: walrus, v2_gladiador_caido: gladiator,
};
