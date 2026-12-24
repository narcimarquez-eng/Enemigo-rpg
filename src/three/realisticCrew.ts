import * as THREE from 'three';
import { HORDE_A } from './realisticHordeA';
import { HORDE_B } from './realisticHordeB';
import { HORDE_H } from './realisticHordeH';
import { HORDE_G } from './realisticHordeG';
import { HORDE_F } from './realisticHordeF';
import { HORDE_E } from './realisticHordeE';
import { HORDE_D } from './realisticHordeD';
import { HORDE_C } from './realisticHordeC';
import type { EnemyConfig } from '../types/enemy';
import { Bufs, Frame, biped, buildCreature, faceHead, fur, horn, loincloth, muzzleHead, quadruped } from './realisticKit';
import { C, RealisticSculpt, mixInto, v3 } from './realisticSculpts';
import { PartBuffer, Prim, SculptedBody, V3, fbm3, mirrored, noise3, rng, smooth } from './sculptCore';

type Build = (cfg: EnemyConfig, wire: boolean) => RealisticSculpt;
const X = (s: number, p: V3): V3 => [s * p[0], p[1], p[2]];
const both = (f: (s: 1 | -1) => void) => { f(1); f(-1); };
const crack = (x: number, y: number, z: number, f: number, w: number) => 1 - smooth(0, w, Math.abs(fbm3(x * f + 9, y * f, z * f, 2) - 0.5));

/** Placa o lámina ancha: hojas, aletas, escudos óseos. */
function blade(b: PartBuffer, pts: V3[], w: (t: number) => number, up: V3, flat: number, a: string, z: string, skin: ReturnType<SculptedBody['rigid']>, segs = 12, rings = 12) {
  const A = C(a), Z = C(z);
  b.sweep({ pts: pts.map(v3), segs, rings, flat, up: v3(up), r: w, color: (t, q) => A.clone().lerp(Z, t).multiplyScalar(0.8 + 0.25 * Math.abs(Math.cos(q))), skin });
}

// ------------------------------------------------------------------ 1. Minotauro
const minotaur: Build = (cfg, wire) => {
  const at: V3 = [0, 1.92, 0.33];
  const frame = biped({ sh: 0.5, chest: [0.4, 0.33, 0.28], belly: [0.29, 0.25, 0.23], hips: [0.28, 0.16, 0.2], arm: 1.16, fore: 1.12, leg: 1.1, hand: 1.05, nail: 0.03, feet: 'hoof', neck: [0.21, 0.16], head: at, muscle: 1.15 });
  const head = muzzleHead({ at, s: 1.22, skull: [0.118, 0.108, 0.125], L: 0.19, w: [0.088, 0.066], drop: 0.085, gape: 0.012, eye: { p: [0.086, 0.045, 0.062], r: 0.024, yaw: 0.85 }, brow: 1.4, teeth: { n: 7, len: 0.016, fang: 1 }, nose: 'bull' });
  const extra: Prim[] = mirrored([
    { a: [0.13, 1.99, 0.28], b: [0.29, 1.96, 0.2], ra: 0.045, rb: 0.016, k: 0.03, bone: 'head', reg: 0 },
    { a: [0.09, 2.04, 0.3], ra: 0.055, k: 0.04, bone: 'head', reg: 2 },
  ]);
  return buildCreature('Minotaur', cfg, wire, {
    frame, head, extra, style: 'hide', headR: 0.34, flesh: '#2b1814', fine: [{ c: [0, 1.92, 0.42], r: 0.27, voxel: 0.5 }],
    eye: { sclera: '#6b2a12', scleraEdge: '#1a0603', iris: '#c63a0a', irisInner: '#ffb03a', irisR: 0.66, pupil: 'round', pupilR: 0.36, veins: 12 }, eyeGlow: 0.25, nails: ['#15100c', '#4e4033'],
    tint: (v, out) => { mixInto(out, C('#0c0908'), v.reg[4] * (v.y < 0.2 ? 0.8 : 0.2)); mixInto(out, C('#d8d0c0'), smooth(0.62, 0.8, fbm3(v.x * 7, v.y * 7, v.z * 7)) * 0.12); },
    parts: (b, body, q) => {
      const hd = body.rigid('head');
      both((s) => horn(b.ivory, [X(s, [0.09, 2.06, 0.29]), X(s, [0.27, 2.1, 0.27]), X(s, [0.41, 2.16, 0.36]), X(s, [0.42, 2.32, 0.52])], 0.06, hd, '#2a2019', '#d9c8a0', 110));
      // Argolla de bronce en la nariz
      const c = v3([0, 1.755, 0.66]);
      b.ivory.sweep({ pts: Array.from({ length: 19 }, (_, i) => c.clone().add(new THREE.Vector3(Math.cos((i / 18) * 6.283) * 0.043, Math.sin((i / 18) * 6.283) * 0.043, 0.012))), segs: 8, rings: 36, r: () => 0.0085, color: () => C('#b57a28'), skin: hd });
      fur(b.soft, body, {
        d: 0.017 * q, w: 0.0085, a: '#120c08', z: '#5a3a22', lift: 0.28,
        on: (v) => (v.nz < 0.5 && v.y > 1.52 && v.y < 2.12 && Math.abs(v.x) < 0.42 && v.z < 0.36 && v.reg[4] < 0.3) || (v.y > 2.0 && v.z < 0.42 && Math.abs(v.x) < 0.1) || (v.y < 0.78 && v.y > 0.14 && v.reg[4] < 0.7) || (Math.abs(v.x) < 0.09 && v.y > 1.62 && v.y < 1.82 && v.z > 0.2),
        len: (p) => (p[1] < 0.8 ? 0.075 : 0.14), flow: (p) => (p[1] < 0.8 ? [0, -1, -0.15] : [p[0] * 0.6, -0.8, -0.7]),
      });
      loincloth(b.soft, body, { a: '#3a2417', z: '#120b07', belt: '#8c6a34', len: 0.4 });
      // Hombreras de hueso atadas con cuero
      both((s) => { for (let i = 0; i < 3; i++) blade(b.ivory, [X(s, [0.4 + i * 0.05, 1.9 - i * 0.035, -0.02]), X(s, [0.6 + i * 0.03, 1.9 - i * 0.07, 0]), X(s, [0.72 + i * 0.02, 1.76 - i * 0.09, 0.02])], (t) => 0.13 * Math.sin(Math.PI * (0.18 + 0.8 * t)) + 0.004, [s * 0.5, 1, 0], 0.16, '#4b3d2c', '#b8a47c', body.rigid(s > 0 ? 'arm_L' : 'arm_R')); });
    },
  });
};

// ------------------------------------------------------------------ 2. Araña
const spider: Build = (cfg, wire) => {
  const y = 0.78, joints: Record<string, V3> = {
    pelvis: [0, y, -0.1], torso: [0, y, 0.05], neck: [0, y, 0.25], head: [0, y + 0.02, 0.38], jaw: [0, y - 0.05, 0.5],
    tail: [0, y + 0.03, -0.2], tailTip: [0, y + 0.1, -0.75],
    arm_L: [0.2, y, 0.18], elbow_L: [0.62, 1.22, 0.5], arm_R: [-0.2, y, 0.18], elbow_R: [-0.62, 1.22, 0.5],
    leg_L: [0.2, y, -0.05], knee_L: [0.62, 1.22, -0.42], leg_R: [-0.2, y, -0.05], knee_R: [-0.62, 1.22, -0.42],
  };
  const claws: Frame['claws'] = [];
  const legs: Prim[] = [], tips: Array<[V3, V3, string]> = [];
  for (const [az, kz, fz, reach, bone] of [[0.27, 0.72, 1.18, 0.85, 'arm_L'], [0.14, 0.27, 0.48, 1.08, 'arm_L'], [0.0, -0.26, -0.42, 1.1, 'leg_L'], [-0.1, -0.64, -1.12, 0.95, 'leg_L']] as Array<[number, number, number, number, string]>) {
    const low = bone === 'arm_L' ? 'elbow_L' : 'knee_L';
    const k: V3 = [0.6 * (reach * 0.5 + 0.5), 1.22, kz], m: V3 = [reach, 0.52, (kz + fz) / 2 + (fz - kz) * 0.18], f: V3 = [reach + 0.1, 0.03, fz];
    legs.push(
      { a: [0.17, y - 0.02, az], b: [0.32, y + 0.06, az + (kz - az) * 0.25], ra: 0.062, rb: 0.052, k: 0.025, bone, reg: 0 },
      { a: [0.32, y + 0.06, az + (kz - az) * 0.25], b: k, ra: 0.058, rb: 0.04, k: 0.012, bone, reg: 0 },
      { a: k, ra: 0.047, k: 0.012, bone: low, reg: 2 },
      { a: k, b: m, ra: 0.044, rb: 0.03, k: 0.012, bone: low, reg: 0 },
      { a: m, ra: 0.034, k: 0.01, bone: low, reg: 2 },
      { a: m, b: f, ra: 0.029, rb: 0.012, k: 0.01, bone: low, reg: 4 }
    );
    tips.push([m, f, low]);
  }
  const prims: Prim[] = [
    { a: [0, y, 0.1], ra: [0.225, 0.13, 0.27], k: 0, bone: 'torso', reg: 0 },
    { a: [0, y + 0.08, 0.13], ra: [0.14, 0.09, 0.17], k: 0.06, bone: 'torso', reg: 2 },
    { a: [0, y, -0.14], b: [0, y + 0.03, -0.27], ra: 0.06, rb: 0.07, k: 0.03, bone: 'pelvis', reg: 0 },
    { a: [0, y + 0.13, -0.72], ra: [0.37, 0.34, 0.47], k: 0.06, bone: 'tail', reg: 0 },
    { a: [0, y + 0.2, -0.95], ra: [0.27, 0.25, 0.27], k: 0.1, bone: 'tail', reg: 2 },
    { a: [0, y + 0.0, -1.16], b: [0, y - 0.04, -1.26], ra: 0.075, rb: 0.03, k: 0.05, bone: 'tail', reg: 4 },
    { a: [0, y + 0.03, 0.4], ra: [0.145, 0.115, 0.13], k: 0.05, bone: 'head', reg: 0 },
    { a: [0, y + 0.06, 0.47], ra: [0.1, 0.075, 0.075], k: 0.04, bone: 'head', reg: 0 },
    ...mirrored(legs),
    ...mirrored([
      { a: [0.055, y - 0.03, 0.5], b: [0.066, y - 0.12, 0.6], ra: 0.056, rb: 0.045, k: 0.018, bone: 'jaw', reg: 0 },
      { a: [0.12, y - 0.05, 0.46], b: [0.18, y - 0.1, 0.66], ra: 0.03, rb: 0.022, k: 0.02, bone: 'jaw', reg: 0 },
      { a: [0.18, y - 0.1, 0.66], b: [0.15, y - 0.28, 0.74], ra: 0.024, rb: 0.014, k: 0.012, bone: 'jaw', reg: 4 },
    ]),
  ];
  const eyes = [[0.036, 0.1, 0.535, 0.032, 0.15], [0.098, 0.105, 0.495, 0.02, 0.6], [0.05, 0.152, 0.485, 0.017, 0.3], [0.108, 0.148, 0.435, 0.014, 0.9]].flatMap(([x, dy, z, r, yaw]) => [1, -1].map((s) => ({ p: [s * x, y + dy - 0.02, z] as V3, r, yaw: yaw * s })));
  return buildCreature('Spider', cfg, wire, {
    frame: { joints, bind: {}, prims, claws }, head: { prims: [], eyes, finish: () => undefined }, style: 'chitin', headR: 0.2, gloss: 0.55,
    fine: [{ c: [0, y, 0.52], r: 0.24, voxel: 0.5 }],
    eye: { sclera: '#3a0508', scleraEdge: '#0a0102', iris: '#7a0a12', irisInner: '#ff3b30', irisR: 0.9, pupil: 'round', pupilR: 0.22 }, eyeGlow: 0.5, nails: ['#120d0c', '#40302a'],
    tint: (v, out) => {
      // Calavera pálida sobre el abdomen
      if (v.z < -0.3 && v.ny > 0) {
        const u = v.x / 0.2, w = (v.z + 0.72) / 0.26;
        const skull = 1 - smooth(0.82, 1, Math.hypot(u, w * (w > 0 ? 1 : 0.85) + 0.1));
        const holes = Math.min(smooth(0.2, 0.3, Math.hypot(Math.abs(u) - 0.4, w + 0.02)), smooth(0.08, 0.14, Math.hypot(u, w - 0.42)));
        mixInto(out, C('#cdb48a'), skull * holes * 0.85 * (0.7 + 0.5 * noise3(v.x * 30, v.y * 30, v.z * 30)));
      }
      mixInto(out, C('#8a1712'), v.reg[2] * (v.z > -0.6 ? 0.55 : 0.1));
    },
    parts: (b, body, q) => {
      both((s) => {
        horn(b.ivory, [X(s, [0.066, y - 0.12, 0.61]), X(s, [0.074, y - 0.22, 0.645]), X(s, [0.035, y - 0.31, 0.61])], 0.03, body.rigid('jaw'), '#120a0a', '#7c2018', 10, 12);
        for (const [m, f, bone] of tips) horn(b.ivory, [X(s, [f[0] - (f[0] - m[0]) * 0.12, 0.09, f[2] - (f[2] - m[2]) * 0.12]), X(s, [f[0], 0.04, f[2]]), X(s, [f[0] + 0.015, 0, f[2]])], 0.017, body.rigid(s > 0 ? bone : bone.replace('_L', '_R')), '#0e0a0a', '#453530', 6, 8);
      });
      fur(b.soft, body, { d: 0.03 * q, w: 0.0035, a: '#0a0707', z: '#6b4a3a', lift: 0.75, on: (v) => v.reg[4] < 0.6 && !(v.z > 0.42 && Math.abs(v.x) < 0.15 && v.y > y), len: (p) => (p[2] < -0.35 ? 0.06 : 0.045), flow: () => [0, 0.1, -1] });
      // Huevas colgando bajo el abdomen
      const rd = rng(4);
      for (let i = 0; i < 9; i++) b.wet.mesh(new THREE.SphereGeometry(0.035 + rd() * 0.028, 14, 10), new THREE.Matrix4().setPosition((rd() - 0.5) * 0.3, y - 0.19 + rd() * 0.03, -0.72 + (rd() - 0.5) * 0.4), C('#c9b98e').multiplyScalar(0.7 + rd() * 0.4), body.rigid('tail'));
    },
  });
};

// ------------------------------------------------------------------ 3. Licántropo
const werewolf: Build = (cfg, wire) => {
  const at: V3 = [0, 1.91, 0.34];
  const frame = biped({ sh: 0.42, chest: [0.32, 0.3, 0.26], belly: [0.2, 0.25, 0.17], hips: [0.22, 0.15, 0.17], arm: 0.92, fore: 1.12, leg: 0.95, hand: 1.18, nail: 0.085, feet: 'digit', neck: [0.18, 0.125], head: at });
  const head = muzzleHead({ at, s: 1.12, skull: [0.108, 0.098, 0.125], L: 0.215, w: [0.066, 0.038], drop: 0.05, gape: 0.03, eye: { p: [0.06, 0.05, 0.085], r: 0.021, yaw: 0.45 }, brow: 1.2, teeth: { n: 11, len: 0.023, fang: 2.3 }, nose: 'wet' });
  const extra: Prim[] = [
    ...mirrored([
      { a: [0.08, 2.0, 0.29], b: [0.115, 2.16, 0.25], ra: 0.045, rb: 0.01, k: 0.025, bone: 'head', reg: 0 } as Prim,
      { a: [0.088, 2.03, 0.325], b: [0.113, 2.12, 0.275], ra: 0.022, rb: 0.008, k: 0.008, bone: 'head', reg: 3, sub: true } as Prim,
    ]),
    { a: [0, 0.98, -0.16], b: [0, 0.72, -0.72], ra: 0.05, rb: 0.03, k: 0.05, bone: 'tail', reg: 2 },
    { a: [0, 0.72, -0.72], b: [0, 0.66, -0.98], ra: 0.03, rb: 0.01, k: 0.02, bone: 'tailTip', reg: 2 },
  ];
  return buildCreature('Werewolf', cfg, wire, {
    frame, head, extra, style: 'fur', headR: 0.32, flesh: '#2a1719', fine: [{ c: [0, 1.93, 0.45], r: 0.27, voxel: 0.5 }],
    eye: { sclera: '#cfe8ef', scleraEdge: '#1c2c38', iris: '#2f8fb8', irisInner: '#d8fbff', irisR: 0.74, pupil: 'round', pupilR: 0.26 }, eyeGlow: 0.35, nails: ['#0f0d0d', '#5a5148'],
    parts: (b, body, q) => {
      const c = cfg.materials;
      fur(b.soft, body, {
        d: 0.0165 * q, w: 0.0095, a: c.secondaryColor, z: c.primaryColor, lift: 0.26,
        on: (v) => v.reg[3] < 0.2 && v.reg[4] < 0.55 && !(v.z > 0.5 && v.y > 1.7) && v.y < 2.05,
        len: (p) => {
          if (p[1] > 1.8 && p[2] > 0.2) return p[2] > 0.36 ? 0.022 : 0.05;
          if (p[2] < -0.3) return 0.17;
          if (p[1] > 1.5 && p[1] < 2 && p[2] < 0.3 && Math.abs(p[0]) < 0.34) return 0.16;
          if (p[2] > 0.05 && p[1] > 1.05 && p[1] < 1.6) return 0.05;
          return Math.abs(p[0]) > 0.7 ? 0.085 : 0.07;
        },
        flow: (p) => (p[1] > 1.78 && p[2] > 0.25 ? [p[0], 0.2, -1] : p[2] < -0.3 ? [0, -0.5, -1] : [p[0] * 0.25, -1, -0.25]),
      });
      loincloth(b.soft, body, { a: '#26303a', z: '#0d1217', belt: '#5b4a35', len: 0.3, n: 12 });
      // Grilletes rotos
      both((s) => {
        const w = v3(X(s, [0.945, 0.985, 0.065])), ax = v3(X(s, [0.22, -0.41, 0.12])).normalize(), u = new THREE.Vector3().crossVectors(ax, new THREE.Vector3(0, 0, 1)).normalize(), k = new THREE.Vector3().crossVectors(ax, u);
        const sk = body.rigid(s > 0 ? 'elbow_L' : 'elbow_R');
        b.ivory.sweep({ pts: Array.from({ length: 21 }, (_, i) => w.clone().addScaledVector(u, Math.cos((i / 20) * 6.283) * 0.085).addScaledVector(k, Math.sin((i / 20) * 6.283) * 0.085)), segs: 8, rings: 40, r: () => 0.022, color: (t) => C('#5c5f63').multiplyScalar(0.5 + 0.5 * noise3(t * 40, 2, 1)), skin: sk });
        for (let i = 0; i < (s > 0 ? 5 : 3); i++) b.ivory.mesh(new THREE.TorusGeometry(0.024, 0.007, 7, 14), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, i % 2 ? 1.57 : 0, 0)).scale(new THREE.Vector3(1, 1.5, 1)).setPosition(w.x + s * 0.04, w.y - 0.1 - i * 0.055, w.z - 0.07), C('#54575b').multiplyScalar(0.7), sk);
      });
    },
  });
};

// ------------------------------------------------------------------ 4. Gárgola
const gargoyle: Build = (cfg, wire) => {
  const at: V3 = [0, 1.88, 0.27];
  const frame = biped({ sh: 0.44, chest: [0.34, 0.3, 0.24], belly: [0.23, 0.24, 0.19], hips: [0.25, 0.15, 0.19], arm: 1, fore: 1.12, leg: 1, hand: 1.1, nail: 0.07, feet: 'digit', neck: [0.16, 0.12], head: at });
  Object.assign(frame.joints, { wing_L: [0.13, 1.66, -0.2], wing_R: [-0.13, 1.66, -0.2] });
  const head = faceHead({ at, s: 1.22, gaunt: 0.7, jaw: 1.12, ears: 'bat', nose: 'hook', brow: 1.5, fangs: 1.7 });
  const wing: Prim[] = [
    { a: [0.1, 1.64, -0.18], b: [0.42, 2.12, -0.36], ra: 0.062, rb: 0.045, k: 0.05, bone: 'wing_L', reg: 2 },
    { a: [0.42, 2.12, -0.36], b: [1.12, 2.28, -0.5], ra: 0.046, rb: 0.022, k: 0.02, bone: 'wing_L', reg: 2 },
    { a: [0.42, 2.12, -0.36], b: [1.18, 1.62, -0.56], ra: 0.032, rb: 0.014, k: 0.02, bone: 'wing_L', reg: 2 },
    { a: [0.42, 2.12, -0.36], b: [0.86, 1.18, -0.54], ra: 0.03, rb: 0.013, k: 0.02, bone: 'wing_L', reg: 2 },
    { a: [0.42, 2.12, -0.36], b: [0.48, 1.0, -0.46], ra: 0.028, rb: 0.012, k: 0.02, bone: 'wing_L', reg: 2 },
  ];
  const extra: Prim[] = [
    ...mirrored(wing),
    { a: [0, 0.96, -0.16], b: [0, 0.7, -0.7], ra: 0.07, rb: 0.045, k: 0.05, bone: 'tail', reg: 0 },
    { a: [0, 0.7, -0.7], b: [0.05, 0.82, -1.12], ra: 0.045, rb: 0.02, k: 0.02, bone: 'tailTip', reg: 0 },
    { a: [0.05, 0.86, -1.18], ra: [0.075, 0.09, 0.03], rot: [0.9, 0, 0], k: 0.02, bone: 'tailTip', reg: 2 },
  ];
  return buildCreature('Gargoyle', cfg, wire, {
    frame, head, extra, style: 'stone', headR: 0.24, glow: '#5fd0ff', gloss: 0.02, flesh: '#2a2c2e', fine: [{ c: [0, 1.92, 0.36], r: 0.25, voxel: 0.5 }],
    eye: { sclera: '#2b88b8', scleraEdge: '#0b2a40', iris: '#4fc4f5', irisInner: '#d8f6ff', irisR: 0.62, pupil: 'round', pupilR: 0.12 }, eyeGlow: 0.6, nails: ['#1d1f21', '#6e7275'],
    tint: (v, out) => {
      mixInto(out, C('#5e6b34'), smooth(0.3, 0.9, v.ny) * smooth(0.45, 0.65, fbm3(v.x * 6, v.y * 6, v.z * 6)) * 0.75); // musgo
      mixInto(out, C('#c9cdc6'), smooth(0.68, 0.8, noise3(v.x * 11, v.y * 11, v.z * 11)) * 0.4); // liquen
      const chest = 1 - smooth(0.06, 0.34, Math.hypot(v.x, v.y - 1.52)); // núcleo agrietado
      const c = crack(v.x, v.y, v.z, 8, 0.03) * chest * smooth(0.1, 0.2, v.z);
      out.lerp(C('#5fd0ff').multiplyScalar(1.7), c);
    },
    parts: (b, body) => {
      const hd = body.rigid('head');
      both((s) => {
        horn(b.ivory, [X(s, [0.075, 2.06, 0.32]), X(s, [0.13, 2.2, 0.24]), X(s, [0.14, 2.3, 0.08]), X(s, [0.1, 2.33, -0.1])], 0.042, hd, '#3b3e40', '#8b8f8d', 70);
        // Membrana de ala: abanico entre dedos con borde festoneado
        const w = s > 0 ? 'wing_L' : 'wing_R', P = (p: V3) => v3(X(s, p)), sk = body.rigid(w);
        const O = P([0.42, 2.11, -0.37]), tips = [P([1.1, 2.27, -0.5]), P([1.16, 1.63, -0.56]), P([0.85, 1.2, -0.54]), P([0.47, 1.02, -0.46]), P([0.12, 1.36, -0.24])];
        const pos: number[] = [], uv: number[] = [], ix: number[] = [], N = 12, R = 10;
        for (let k = 0; k < 4; k++) for (let i = 0; i <= N; i++) for (let j = 0; j <= R; j++) {
          const t = i / N, q = j / R, e = tips[k].clone().lerp(tips[k + 1], t).lerp(O, 0.2 * Math.sin(Math.PI * t)), p = O.clone().lerp(e, q);
          p.z -= 0.07 * Math.sin(Math.PI * t) * q; pos.push(p.x, p.y, p.z); uv.push(t, q);
          if (i < N && j < R) { const a = (k * (N + 1) + i) * (R + 1) + j; ix.push(a, a + 1, a + R + 1, a + 1, a + R + 2, a + R + 1); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
        b.soft.mesh(g, new THREE.Matrix4(), C('#4a4d4c'), sk);
      });
    },
  });
};

// ------------------------------------------------------------------ 5. Necrófago
const ghoul: Build = (cfg, wire) => {
  const at: V3 = [0, 1.82, 0.36];
  const frame = biped({ sh: 0.36, chest: [0.24, 0.25, 0.19], belly: [0.135, 0.22, 0.11], hips: [0.19, 0.12, 0.14], arm: 0.6, fore: 0.72, leg: 0.62, hand: 1.28, nail: 0.1, feet: 'plant', neck: [0.09, 0.07], head: at, muscle: 0.75 });
  const head = faceHead({ at, s: 1.2, gaunt: 1, jaw: 0.92, ears: 'long', nose: 'hollow', brow: 0.9, fangs: 1.2, eyeR: 0.026 });
  const extra: Prim[] = [];
  for (let i = 0; i < 6; i++) {
    const y = 1.63 - i * 0.062, w = 0.225 - Math.abs(i - 2) * 0.012;
    extra.push(...mirrored([{ a: [0.03, y - 0.03, 0.2 - i * 0.008], b: [w * 0.85, y + 0.01, 0.1], ra: 0.013, rb: 0.015, k: 0.014, bone: 'torso', reg: 0 }, { a: [w * 0.85, y + 0.01, 0.1], b: [w * 0.8, y + 0.06, -0.12], ra: 0.015, rb: 0.012, k: 0.014, bone: 'torso', reg: 0 }]));
  }
  for (let i = 0; i < 9; i++) extra.push({ a: [0, 1.76 - i * 0.082, -0.24 + Math.abs(i - 2) * 0.012], ra: [0.02, 0.022, 0.032], k: 0.018, bone: 'torso', reg: 2 });
  return buildCreature('Ghoul', cfg, wire, {
    frame, head, extra, style: 'hide', headR: 0.24, flesh: '#3d2226', fine: [{ c: [0, 1.85, 0.44], r: 0.24, voxel: 0.48 }],
    eye: { sclera: '#d8f0a8', scleraEdge: '#22350e', iris: '#8fd13a', irisInner: '#efffb0', irisR: 0.5, pupil: 'round', pupilR: 0.22, veins: 20 }, eyeGlow: 0.7, nails: ['#19140f', '#6a5b42'],
    tint: (v, out) => {
      mixInto(out, C('#4a2f4a'), smooth(0.52, 0.72, fbm3(v.x * 6 + 3, v.y * 6, v.z * 6)) * 0.55); // livideces
      const wound = smooth(0.745, 0.8, noise3(v.x * 11 + 6, v.y * 11, v.z * 11) + 0.08 * noise3(v.x * 50, v.y * 50, v.z * 50) - 0.04); mixInto(out, C('#43120f'), wound * 0.8);
      if (v.y < 1.95 && v.z > 0.42) mixInto(out, C('#4a0c0a'), (1 - smooth(1.72, 1.8, v.y)) * 0.7);
    },
    parts: (b, body, q) => {
      fur(b.soft, body, { d: 0.013 * q, w: 0.004, a: '#17130f', z: '#8a8470', lift: 0.12, on: (v) => v.y > 1.93 && v.z < 0.42 && noise3(v.x * 14, v.y * 14, v.z * 14) > 0.42, len: () => 0.3, flow: (p) => [p[0] * 1.6, -0.75, -0.6] });
      loincloth(b.soft, body, { a: '#6b6148', z: '#2a2417', belt: '#4b4232', len: 0.52, wide: 0.07, y: 0.98 });
      // Lápidas a la espalda: tablas de ataúd atadas con cadena
      for (const [x, y, r, h] of [[-0.09, 1.45, 0.3, 0.62], [0.12, 1.42, -0.22, 0.5]]) {
        const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.08, 0, r)).setPosition(x, y, -0.31 - Math.abs(x) * 0.2);
        b.ivory.mesh(new THREE.BoxGeometry(0.17, h, 0.035, 3, 8, 1), m, C('#3b2a1a'), body.rigid('torso'));
        for (const k of [-1, 1]) b.ivory.mesh(new THREE.BoxGeometry(0.185, 0.03, 0.045), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, k * h * 0.32, 0)), C('#6a5a3a'), body.rigid('torso'));
      }
      const tie = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * 6.283, s = Math.sin(a), c = Math.cos(a); return body.cast([s * 0.33, 1.45 + s * 0.17, c * 0.6], [-s, 0, -c]).add(new THREE.Vector3(s * 0.015, 0, c < -0.3 ? -0.085 : c * 0.015)); });
      b.ivory.sweep({ pts: tie, segs: 7, rings: 120, r: () => 0.013, bump: (t, a) => 1 + 0.35 * Math.sin(t * 260 + a), color: () => C('#4a4238'), skin: body.rigid('torso') });
    },
  });
};

// ------------------------------------------------------------------ 6. Hombre cocodrilo
const croc: Build = (cfg, wire) => {
  const at: V3 = [0, 1.86, 0.32];
  const frame = biped({ sh: 0.47, chest: [0.36, 0.31, 0.27], belly: [0.31, 0.28, 0.27], hips: [0.28, 0.17, 0.22], arm: 1.05, fore: 1.1, leg: 1.12, hand: 1.02, nail: 0.055, feet: 'plant', neck: [0.22, 0.17], head: at });
  const head = muzzleHead({ at, s: 1.15, skull: [0.135, 0.085, 0.15], L: 0.4, w: [0.085, 0.052], drop: 0.045, gape: 0.05, eye: { p: [0.078, 0.095, 0.055], r: 0.026, yaw: 0.75 }, brow: 1.2, teeth: { n: 17, len: 0.03, fang: 1.5 }, nose: 'slit' });
  const extra: Prim[] = [
    { a: [0, 0.97, -0.14], b: [0, 0.66, -0.66], ra: 0.185, rb: 0.12, k: 0.09, bone: 'tail', reg: 0 },
    { a: [0, 0.66, -0.66], b: [0.06, 0.34, -1.12], ra: 0.12, rb: 0.065, k: 0.03, bone: 'tailTip', reg: 0 },
    { a: [0.06, 0.34, -1.12], b: [0.2, 0.2, -1.52], ra: 0.065, rb: 0.016, k: 0.03, bone: 'tailTip', reg: 0 },
  ];
  frame.joints.tail = [0, 0.97, -0.16]; frame.joints.tailTip = [0, 0.66, -0.66];
  return buildCreature('Croc', cfg, wire, {
    frame, head, extra, style: 'scales', headR: 0.42, gloss: 0.3, fine: [{ c: [0, 1.88, 0.55], r: 0.36, voxel: 0.52 }],
    eye: { sclera: '#c9a92a', scleraEdge: '#2a2408', iris: '#a8b81c', irisInner: '#f4f07a', irisR: 0.74, pupil: 'slit', pupilR: 0.36 }, nails: ['#17150f', '#5d553f'],
    parts: (b, body) => {
      // Crestas óseas en dos hileras por espalda y cola
      const rd = rng(9);
      for (let i = 0; i < 26; i++) {
        const t = i / 25;
        for (const s of [1, -1]) {
          const from: V3 = t < 0.5 ? [s * (0.075 - t * 0.03), 1.86 - t * 1.75, -0.9] : [s * 0.045 + (t > 0.8 ? (t - 0.8) * 0.8 : 0), 1.7, -0.25 - (t - 0.5) * 2.45];
          const p = body.cast(from, t < 0.5 ? [0, 0, 1] : [0, -1, 0]); if (p.y < 0.1 || p.z > 0.2) continue;
          const L = 0.085 * (0.55 + 0.7 * Math.sin(Math.PI * Math.min(1, t * 1.25))) * (0.85 + rd() * 0.3), up: V3 = t < 0.5 ? [0, 0.35, -1] : [0, 1, -0.4];
          blade(b.ivory, [p.toArray() as V3, [p.x + s * L * 0.15, p.y + up[1] * L * 0.6, p.z + up[2] * L * 0.6], [p.x + s * L * 0.2, p.y + up[1] * L, p.z + up[2] * L * 1.05 - 0.01]], (q) => 0.042 * (1 - q) + 0.002, [1, 0, 0], 0.4, '#1b2015', '#77764f', body.skinAt(p.x, p.y, p.z), 9, 7);
        }
      }
      loincloth(b.soft, body, { a: '#5a2f1c', z: '#1f120b', belt: '#c29a45', len: 0.42 });
      // Collar de placas doradas y turquesa
      for (let k = 0; k < 3; k++) for (let i = 0; i < 17; i++) {
        const a = -0.95 + (i / 16) * 1.9, s = Math.sin(a), c = Math.cos(a), y = 1.735 - k * 0.05 - 0.07 * Math.max(0, c);
        const p = body.cast([s * 0.8, y, c * 0.8], [-s, 0, -c]).add(new THREE.Vector3(s * 0.014, 0, c * 0.014));
        b.ivory.mesh(new THREE.BoxGeometry(0.036, 0.046, 0.012), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.35, a, 0, 'YXZ')).setPosition(p), C(k === 1 ? '#1d7f86' : '#b98a2e'), body.rigid('torso'));
      }
      both((s) => { const sk = body.rigid(s > 0 ? 'arm_L' : 'arm_R'), c = v3(X(s, [0.665, 1.46, 0])), ax = v3(X(s, [0.31, -0.4, 0])).normalize(), u = new THREE.Vector3(0, 0, 1), w = new THREE.Vector3().crossVectors(ax, u);
        for (const o of [-0.022, 0.022]) b.ivory.sweep({ pts: Array.from({ length: 21 }, (_, i) => c.clone().addScaledVector(ax, o).addScaledVector(u, Math.cos((i / 20) * 6.283) * 0.135).addScaledVector(w, Math.sin((i / 20) * 6.283) * 0.125)), segs: 7, rings: 40, r: () => 0.016, color: () => C('#b98a2e'), skin: sk }); });
    },
  });
};

// ------------------------------------------------------------------ 7. Behemot rinoceronte
const rhino: Build = (cfg, wire) => {
  const at: V3 = [0, 1.02, 0.98];
  const frame = quadruped({ y: 0.98, front: 0.48, rear: -0.5, width: 0.23, chest: [0.33, 0.36, 0.38], belly: [0.34, 0.32, 0.55], hips: [0.31, 0.33, 0.33], legF: 1.5, legR: 1.4, feet: 'pillar', neck: [0.27, 0.19], head: at, tail: [0.45, 0.055], nail: 0 });
  const head = muzzleHead({ at, s: 1.3, skull: [0.135, 0.13, 0.16], L: 0.27, w: [0.1, 0.075], drop: 0.13, gape: 0.012, eye: { p: [0.112, 0.03, 0.09], r: 0.02, yaw: 1.1 }, brow: 1.5, teeth: { n: 5, len: 0.016, fang: 1 }, nose: 'bull' });
  const extra = mirrored([{ a: [0.13, 1.16, 0.9], b: [0.2, 1.32, 0.84], ra: 0.045, rb: 0.022, k: 0.03, bone: 'head', reg: 0 } as Prim, { a: [0.155, 1.23, 0.915], b: [0.2, 1.31, 0.87], ra: 0.02, rb: 0.012, k: 0.01, bone: 'head', reg: 3, sub: true } as Prim]);
  return buildCreature('Rhino', cfg, wire, {
    frame, head, extra, style: 'hide', headR: 0.42, fine: [{ c: [0, 0.97, 1.14], r: 0.34, voxel: 0.55 }], flesh: '#5a3a34',
    eye: { sclera: '#4a2a14', scleraEdge: '#120804', iris: '#a83c10', irisInner: '#ff8a2a', irisR: 0.7, pupil: 'round', pupilR: 0.34 }, eyeGlow: 0.25, nails: ['#221c17', '#5d5246'],
    tint: (v, out) => mixInto(out, C('#6e4a2c'), (1 - smooth(0.1, 0.7, v.y)) * 0.5),
    parts: (b, body) => {
      const hd = body.rigid('head');
      horn(b.ivory, [[0, 0.93, 1.4], [0, 1.14, 1.55], [0, 1.38, 1.54], [0, 1.56, 1.42]], 0.088, hd, '#1d1713', '#a9977a', 60, 18);
      horn(b.ivory, [[0, 1.1, 1.24], [0, 1.27, 1.28], [0, 1.4, 1.22]], 0.055, hd, '#1d1713', '#8b7a60', 40);
      both((s) => horn(b.ivory, [X(s, [0.1, 0.83, 1.22]), X(s, [0.22, 0.82, 1.33]), X(s, [0.24, 0.93, 1.45])], 0.034, body.rigid('jaw'), '#3a2f25', '#c9b991', 30));
      // Armadura natural: placas solapadas a lo largo del lomo
      const rd = rng(6);
      for (let i = 0; i < 9; i++) {
        const t = i / 8, z = 0.62 - t * 1.38;
        for (let k = -3; k <= 3; k++) {
          const a = k * 0.36 + (i % 2) * 0.1, dir: V3 = [-Math.sin(a), -Math.cos(a), 0];
          const p = body.cast([Math.sin(a) * 0.9, 0.98 + Math.cos(a) * 0.9, z], dir), n = new THREE.Vector3(Math.sin(a), Math.cos(a), 0);
          const g = new THREE.SphereGeometry(1, 26, 12, 0, 6.2832, 0, 1.75), gp = g.attributes.position;
          for (let j = 0; j < gp.count; j++) { const x = gp.getX(j), y = gp.getY(j), w = gp.getZ(j), f = 1 + (noise3(x * 3 + i * 7, y * 3, w * 3 + k * 5) - 0.5) * 0.5 + (noise3(x * 11, y * 11 + i, w * 11) - 0.5) * 0.22; gp.setXYZ(j, x * (0.8 + f * 0.2), y * f * (1 + 0.5 * (1 - Math.min(1, Math.abs(x) * 5))), w * (0.8 + f * 0.2)); }
          g.computeVertexNormals();
          const S = 0.128 * (0.85 + rd() * 0.25) * (1 - Math.abs(k) * 0.05);
          const m = new THREE.Matrix4().compose(p.addScaledVector(n, -0.012), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().add(new THREE.Vector3(0, 0, 0.32)).normalize()), new THREE.Vector3(S * 1.02, 0.052, S * 1.25));
          b.ivory.mesh(g, m, C('#5a5148').lerp(C('#2f2a26'), rd() * 0.7), body.skinAt(p.x, p.y, p.z));
          if (Math.abs(k) < 3 && (i + k) % 2 === 0) horn(b.ivory, [p.clone().addScaledVector(n, 0.03).toArray() as V3, p.clone().addScaledVector(n, 0.1).add(new THREE.Vector3(0, 0, -0.03)).toArray() as V3, p.clone().addScaledVector(n, 0.15).add(new THREE.Vector3(0, 0, -0.08)).toArray() as V3], 0.03, body.skinAt(p.x, p.y, p.z), '#2a231d', '#b3a07c', 14, 9);
        }
      }
      fur(b.soft, body, { d: 0.02, w: 0.006, a: '#0e0b09', z: '#3a2c20', on: (v) => v.z < -1.08 && v.y > 0.3, len: () => 0.13, flow: () => [0, -0.6, -1] });
    },
  });
};

// ------------------------------------------------------------------ 8. Sabueso infernal
const hound: Build = (cfg, wire) => {
  const at: V3 = [0, 1.13, 0.72];
  const frame = quadruped({ y: 0.86, front: 0.36, rear: -0.42, width: 0.155, chest: [0.19, 0.26, 0.27], belly: [0.14, 0.15, 0.42], hips: [0.155, 0.17, 0.2], legF: 0.98, legR: 0.95, feet: 'paw', neck: [0.155, 0.115], head: at, tail: [0.75, 0.06], nail: 0.055 });
  const head = muzzleHead({ at, s: 1.12, skull: [0.112, 0.098, 0.125], L: 0.235, w: [0.074, 0.05], drop: 0.045, gape: 0.04, eye: { p: [0.068, 0.045, 0.085], r: 0.022, yaw: 0.5 }, brow: 1.4, teeth: { n: 12, len: 0.026, fang: 2.1 }, nose: 'wet', tongue: '#d2521c' });
  const extra = mirrored([{ a: [0.085, 1.2, 0.68], b: [0.15, 1.33, 0.58], ra: 0.036, rb: 0.007, k: 0.022, bone: 'head', reg: 2 } as Prim]);
  for (let i = 0; i < 5; i++) extra.push(...mirrored([{ a: [0.05, 1.0, 0.26 - i * 0.095], b: [0.165 - i * 0.008, 0.76, 0.24 - i * 0.095], ra: 0.016, rb: 0.017, k: 0.016, bone: 'torso', reg: 0 }]));
  return buildCreature('Hound', cfg, wire, {
    frame, head, extra, style: 'hide', headR: 0.33, glow: '#ff6a12', gloss: 0.2, flesh: '#7a1f0c', fine: [{ c: [0, 1.14, 0.84], r: 0.28, voxel: 0.5 }],
    eye: { sclera: '#ffb52e', scleraEdge: '#7a1c02', iris: '#ff7a10', irisInner: '#fff2a8', irisR: 0.8, pupil: 'slit', pupilR: 0.24 }, eyeGlow: 1.3, nails: ['#120c0a', '#5e2a14'],
    tint: (v, out) => {
      // Lava bajo la piel: grietas en costillas, patas y garganta
      const heat = Math.max(smooth(0.1, -0.5, v.ny) * 0.7, 1 - smooth(0.08, 0.5, v.y), smooth(0.5, 0.75, fbm3(v.x * 3, v.y * 3, v.z * 3)));
      const c = crack(v.x, v.y, v.z, 9, 0.035);
      out.lerp(C('#ff3c00').multiplyScalar(1.3), smooth(0.05, 0.6, c) * heat * 0.8 * (1 - v.reg[3]));
      out.lerp(C('#ffc040').multiplyScalar(1.6), smooth(0.65, 1, c) * heat * (1 - v.reg[3]));
    },
    parts: (b, body, q) => {
      const hd = body.rigid('head');
      both((s) => { horn(b.ivory, [X(s, [0.06, 1.22, 0.74]), X(s, [0.1, 1.34, 0.64]), X(s, [0.11, 1.38, 0.48])], 0.026, hd, '#140d0b', '#6a3a24', 40); });
      // Melena de fuego: llamas esculpidas en la cruz y la cola
      const rd = rng(12), hot = C('#ffc21e').multiplyScalar(1.15), mid = C('#ff5a08'), red = C('#8a1402');
      const flame = (p: V3, L: number, r: number, sk: ReturnType<SculptedBody['rigid']>, back = 0.7) => {
        const j = (rd() - 0.5) * 0.12;
        b.glow.sweep({ pts: [v3(p), v3([p[0] + j, p[1] + L * 0.45, p[2] - L * back * 0.45]), v3([p[0] - j * 0.6, p[1] + L * 0.75, p[2] - L * back]), v3([p[0] + j * 0.5, p[1] + L * 1.05, p[2] - L * back * 1.15])], segs: 7, rings: 12, flat: 0.55, r: (t) => r * Math.sin(Math.PI * Math.min(1, 0.32 + t * 0.68)) * (1 + 0.2 * Math.sin(t * 14)), color: (t) => (t < 0.45 ? hot.clone().lerp(mid, t / 0.45) : mid.clone().lerp(red, (t - 0.45) / 0.55)), skin: sk });
      };
      for (let i = 0; i < 46; i++) {
        const t = i / 45, z = 0.66 - t * 0.98, p = body.cast([(rd() - 0.5) * 0.11, 1.9, z], [0, -1, 0]);
        if (p.y < 0.6) continue;
        flame([p.x, p.y - 0.015, p.z], 0.24 * (1 - t * 0.55) * (0.6 + rd() * 0.6), 0.034, body.skinAt(p.x, p.y, p.z));
      }
      for (let i = 0; i < 12; i++) { const t = i / 11, p = body.cast([0.05 * t, 1.5, -0.72 - t * 0.6], [0, -1, 0]); if (p.y > 0.2) flame([p.x, p.y, p.z], 0.13 + t * 0.12, 0.028, body.skinAt(p.x, p.y, p.z), 1); }
      fur(b.soft, body, { d: 0.022 * q, w: 0.006, a: '#080605', z: '#2c1c16', on: (v) => v.y > 0.75 && v.ny > -0.1 && v.z < 0.68 && v.reg[3] < 0.2, len: () => 0.045, flow: () => [0, -0.3, -1] });
    },
  });
};

// ------------------------------------------------------------------ 9. Ent
const treant: Build = (cfg, wire) => {
  const at: V3 = [0, 1.9, 0.2];
  const frame = biped({ sh: 0.47, chest: [0.32, 0.36, 0.25], belly: [0.25, 0.27, 0.21], hips: [0.25, 0.18, 0.2], arm: 0.95, fore: 1.25, leg: 1.05, hand: 1.25, nail: 0.08, feet: 'root', neck: [0.2, 0.16], head: at });
  const head = faceHead({ at, s: 1.35, gaunt: 0.8, jaw: 1.15, ears: 'none', nose: 'hook', brow: 1.8, fangs: 0.9 });
  const extra: Prim[] = [
    ...mirrored([
      { a: [0.42, 1.78, -0.04], b: [0.58, 2.02, -0.12], ra: 0.08, rb: 0.035, k: 0.05, bone: 'arm_L', reg: 2 } as Prim,
      { a: [0.58, 2.02, -0.12], b: [0.56, 2.24, -0.1], ra: 0.035, rb: 0.01, k: 0.02, bone: 'arm_L', reg: 2 } as Prim,
      { a: [0.85, 1.22, -0.06], b: [1.0, 1.32, -0.2], ra: 0.04, rb: 0.012, k: 0.03, bone: 'elbow_L', reg: 2 } as Prim,
    ]),
    { a: [0, 1.4, 0.25], ra: [0.075, 0.12, 0.09], k: 0.03, bone: 'torso', reg: 3, sub: true },
    { a: [0, 1.4, 0.17], ra: [0.055, 0.085, 0.05], k: 0.01, bone: 'torso', reg: 5 },
  ];
  return buildCreature('Treant', cfg, wire, {
    frame, head, extra, style: 'bark', headR: 0.24, glow: '#b6ff3c', gloss: 0, flesh: '#1a120c', fine: [{ c: [0, 1.96, 0.33], r: 0.27, voxel: 0.55 }],
    eye: { sclera: '#5c8a14', scleraEdge: '#1c3006', iris: '#a8e02c', irisInner: '#f4ffb0', irisR: 0.6, pupil: 'round', pupilR: 0.16 }, eyeGlow: 0.6, nails: ['#1c130c', '#6a4d30'],
    tint: (v, out) => {
      mixInto(out, C('#435418'), smooth(0.35, 0.95, v.ny + (fbm3(v.x * 5, v.y * 5, v.z * 5) - 0.5) * 1.4) * 0.8);
      const sap = crack(v.x, v.y * 0.5, v.z, 7, 0.022) * (1 - smooth(0.05, 0.36, Math.hypot(v.x, v.y - 1.4))) * smooth(0, 0.12, v.z);
      out.lerp(C('#b6ff3c').multiplyScalar(1.5), sap);
    },
    parts: (b, body, q) => {
      const hd = body.rigid('head'), rd = rng(21);
      const leafs = (p: V3, n: number, R: number, sk: ReturnType<SculptedBody['rigid']>) => {
        for (let i = 0; i < n; i++) {
          const a = v3([(rd() - 0.5) * R, (rd() - 0.35) * R, (rd() - 0.5) * R]).add(v3(p)), d = new THREE.Vector3(rd() - 0.5, rd() * 0.5 - 0.35, rd() - 0.5).normalize(), L = 0.055 + rd() * 0.05;
          const tone = rd(); blade(b.soft, [a.toArray() as V3, a.clone().addScaledVector(d, L * 0.5).add(new THREE.Vector3(0, 0.012, 0)).toArray() as V3, a.clone().addScaledVector(d, L).toArray() as V3], (t) => 0.024 * Math.sin(Math.PI * Math.min(0.98, 0.12 + t * 0.88)), [d.z, 0.8, -d.x], 0.12, tone > 0.8 ? '#7a3a14' : '#26380f', tone > 0.8 ? '#c4722a' : '#7f9a34', sk, 6, 5);
        }
      };
      both((s) => {
        const br = (pts: V3[], r: number) => horn(b.ivory, pts.map((p) => X(s, p)), r, hd, '#2a1c11', '#7d5d3a', 26, 10);
        br([[0.09, 2.1, 0.2], [0.24, 2.28, 0.12], [0.3, 2.5, 0.14], [0.44, 2.66, 0.1]], 0.05);
        br([[0.25, 2.32, 0.12], [0.42, 2.38, 0.18], [0.54, 2.5, 0.2]], 0.028); br([[0.29, 2.46, 0.14], [0.22, 2.62, 0.08], [0.24, 2.76, 0.02]], 0.024); br([[0.06, 2.12, 0.12], [0.1, 2.32, -0.02], [0.08, 2.5, -0.12]], 0.032);
        const n = Math.round(26 / Math.max(1, q));
        for (const p of [[0.44, 2.64, 0.1], [0.54, 2.5, 0.2], [0.24, 2.74, 0.02], [0.09, 2.48, -0.12]] as V3[]) leafs(X(s, p), n, 0.24, hd);
        leafs(X(s, [0.57, 2.2, -0.1]), n, 0.24, body.rigid(s > 0 ? 'arm_L' : 'arm_R')); leafs(X(s, [0.98, 1.31, -0.18]), n / 2, 0.16, body.rigid(s > 0 ? 'elbow_L' : 'elbow_R'));
      });
      // Barba de líquenes y hongos en repisa
      fur(b.soft, body, { d: 0.013 * q, w: 0.0065, a: '#4b5a2a', z: '#a8b070', lift: 0.12, on: (v) => v.y < 1.83 && v.y > 1.72 && v.z > 0.3 && Math.abs(v.x) < 0.12, len: () => 0.2, flow: (p) => [p[0], -1, 0.1] });
      for (let i = 0; i < 10; i++) {
        const s = i % 2 ? 1 : -1, y = 1.12 + rd() * 0.5, p = body.cast([s * 0.9, y, 0.06 - rd() * 0.16], [-s, 0, 0]), S = 0.05 + rd() * 0.04;
        b.ivory.mesh(new THREE.SphereGeometry(S, 16, 8, 0, 6.283, 0, 1.5), new THREE.Matrix4().makeScale(1, 0.5, 1).setPosition(p), C('#b0572a').lerp(C('#e0b070'), rd()), body.skinAt(p.x, p.y, p.z));
      }
      loincloth(b.soft, body, { a: '#4a5a24', z: '#1d2a0e', belt: '#5a4128', len: 0.34, wide: 0.05, n: 24 });
    },
  });
};

// ------------------------------------------------------------------ 10. Horror abisal
const abyssal: Build = (cfg, wire) => {
  const at: V3 = [0, 1.84, 0.28];
  const frame = biped({ sh: 0.44, chest: [0.34, 0.31, 0.26], belly: [0.29, 0.28, 0.27], hips: [0.25, 0.16, 0.2], arm: 0.86, fore: 1.05, leg: 0.95, hand: 1.3, nail: 0.05, feet: 'plant', neck: [0.23, 0.2], head: at });
  const E: V3 = [0.15, 1.985, 0.4], er = 0.034;
  const prims: Prim[] = [
    { a: [0, 1.95, 0.28], ra: [0.21, 0.17, 0.26], k: 0.08, bone: 'head', reg: 0 },
    { a: [0, 1.9, 0.45], ra: [0.165, 0.075, 0.13], k: 0.05, bone: 'head', reg: 0 },
    { a: [0, 1.7, 0.36], ra: [0.2, 0.09, 0.25], k: 0.05, bone: 'jaw', reg: 1 },
    { a: [0, 1.715, 0.52], ra: [0.16, 0.055, 0.1], k: 0.05, bone: 'jaw', reg: 0 },
    ...mirrored([
      { a: [0.12, 2.02, 0.38], ra: [0.06, 0.045, 0.06], k: 0.04, bone: 'head', reg: 2 },
      { a: [E[0] + 0.02, E[1], E[2] + 0.028], ra: [0.034, 0.032, 0.034], k: 0.014, bone: 'head', reg: 0, sub: true },
      { a: E, ra: er * 1.18, k: 0.008, bone: 'head', reg: 0 },
      { a: [E[0] + 0.02, E[1], E[2] + 0.028], ra: [0.03, 0.026, 0.03], rot: [0, 0.6, 0], k: 0.004, bone: 'head', reg: 3, sub: true },
      { a: [0.2, 1.83, 0.2], ra: [0.02, 0.09, 0.012], rot: [0.3, 0, 0], k: 0.006, bone: 'neck', reg: 3, sub: true },
      { a: [0.21, 1.82, 0.14], ra: [0.02, 0.08, 0.012], rot: [0.3, 0, 0], k: 0.006, bone: 'neck', reg: 3, sub: true },
    ]),
    { a: [0, 1.8, 0.5], ra: [0.21, 0.04, 0.2], k: 0.012, bone: 'jaw', reg: 3, sub: true },
    { a: [0, 0.95, -0.15], b: [0, 0.6, -0.6], ra: 0.12, rb: 0.07, k: 0.07, bone: 'tail', reg: 0 },
    { a: [0, 0.6, -0.6], b: [0, 0.42, -0.95], ra: 0.07, rb: 0.03, k: 0.03, bone: 'tailTip', reg: 0 },
  ];
  frame.joints.tail = [0, 0.95, -0.17]; frame.joints.tailTip = [0, 0.6, -0.6]; frame.joints.jaw = [0, 1.79, 0.2];
  return buildCreature('Abyssal', cfg, wire, {
    frame, style: 'slick', headR: 0.34, glow: '#48f5e0', gloss: 0.75, flesh: '#5a1f38', fine: [{ c: [0, 1.85, 0.42], r: 0.3, voxel: 0.52 }],
    head: {
      prims, eyes: [1, -1].map((s) => ({ p: X(s, E), r: er, yaw: 0.6 * s })),
      finish: (b, body) => {
        const rd = rng(8), col = C('#dff0e2'), root = C('#4a3a44');
        for (let i = 0; i < 26; i++) {
          const a = -1.35 + (i / 25) * 2.7, up = i % 2 === 0, x = Math.sin(a) * (up ? 0.142 : 0.15), z = 0.4 + Math.cos(a) * (up ? 0.155 : 0.17), L = (up ? 0.085 : 0.115) * (0.65 + rd() * 0.6), y = up ? 1.845 : 1.75, d = up ? -1 : 1;
          b.ivory.sweep({ pts: [v3([x, y - d * 0.012, z]), v3([x * 1.05, y + d * L * 0.55, z + 0.012]), v3([x * 0.96, y + d * L, z - 0.015])], segs: 7, rings: 8, r: (t) => 0.0082 * Math.pow(1 - t, 0.7), color: (t) => root.clone().lerp(col, smooth(0, 0.3, t)), skin: body.rigid(up ? 'head' : 'jaw') });
        }
        b.maw.mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.Matrix4().makeScale(0.155, 0.036, 0.13).setPosition(0, 1.798, 0.36), C('#12040a'), body.rigid('head'));
      },
    },
    eye: { sclera: '#d8f5e8', scleraEdge: '#20504a', iris: '#7fe0c8', irisInner: '#f0fff8', irisR: 0.8, pupil: 'round', pupilR: 0.52 }, eyeGlow: 0.3, nails: ['#0c1518', '#4a6a6a'],
    tint: (v, out) => {
      // Fotóforos: hileras de puntos luminosos en costados, brazos y vientre
      const f = Math.sin(v.y * 62) * Math.sin((Math.atan2(v.x, v.z) + 0.2) * 9);
      const zone = smooth(0.35, 0.6, noise3(v.x * 3 + 2, v.y * 3, v.z * 3)) * (1 - v.reg[3]);
      out.lerp(C('#48f5e0').multiplyScalar(1.6), smooth(0.86, 0.95, f) * zone);
      mixInto(out, C('#7a2f58'), v.reg[1] * 0.25);
    },
    parts: (b, body) => {
      const hd = body.rigid('head'), glow = C('#8ffff0').multiplyScalar(1.7);
      // Señuelo luminoso
      b.wet.sweep({ pts: [v3([0, 2.1, 0.3]), v3([0, 2.34, 0.38]), v3([0, 2.42, 0.62]), v3([0.01, 2.28, 0.8])], segs: 9, rings: 24, r: (t) => 0.024 * (1 - t * 0.65), color: (t) => C('#16323a').lerp(C('#3aa79c'), t), skin: hd });
      b.glow.mesh(new THREE.SphereGeometry(0.052, 20, 16), new THREE.Matrix4().makeScale(1, 1.2, 1).setPosition(0.01, 2.24, 0.81), glow, hd);
      for (let i = 0; i < 5; i++) { const a = i * 1.26; blade(b.wet, [[0.01, 2.2, 0.81], [0.01 + Math.cos(a) * 0.05, 2.12, 0.81 + Math.sin(a) * 0.05], [0.01 + Math.cos(a) * 0.03, 2.03, 0.81 + Math.sin(a) * 0.03]], (t) => 0.007 * (1 - t) + 0.001, [0, 0, 1], 0.6, '#3aa79c', '#c0fff4', hd, 6, 8); }
      // Aletas con espinas: dorso, antebrazos y cola
      const fin = (roots: V3[], dir: (t: number) => V3, L: (t: number) => number, bone: (p: THREE.Vector3) => ReturnType<SculptedBody['rigid']>) => {
        const n = roots.length, pos: number[] = [], ix: number[] = [];
        roots.forEach((p, i) => {
          const t = i / (n - 1), d = dir(t), l = L(t);
          horn(b.ivory, [p, [p[0] + d[0] * l * 0.55, p[1] + d[1] * l * 0.55, p[2] + d[2] * l * 0.55], [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l]], 0.011, bone(v3(p)), '#17343a', '#7fd0c4', 8, 7);
          pos.push(...p, p[0] + d[0] * l * 0.86, p[1] + d[1] * l * 0.86, p[2] + d[2] * l * 0.86);
          if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
        b.wet.mesh(g, new THREE.Matrix4(), C('#2a7f86'), bone);
      };
      const back = Array.from({ length: 12 }, (_, i) => { const p = body.cast([0, 1.98 - i * 0.075, -0.9], [0, 0, 1]); return [0, p.y, p.z + 0.01] as V3; });
      fin(back, () => [0, 0.5, -0.86], (t) => 0.12 + 0.2 * Math.sin(Math.PI * (0.15 + t * 0.8)), (p) => body.skinAt(p.x, p.y, p.z));
      fin(Array.from({ length: 6 }, (_, i) => [0, 0.72 - i * 0.05, -0.45 - i * 0.1] as V3), () => [0, 0.85, -0.5], (t) => 0.2 - Math.abs(t - 0.6) * 0.12, () => body.rigid('tailTip'));
      both((s) => fin(Array.from({ length: 6 }, (_, i) => X(s, [0.82 + i * 0.032, 1.27 - i * 0.065, -0.07 + i * 0.02])), (t) => [s * 0.55, 0.35 - t * 0.5, -0.8], (t) => 0.2 - 0.09 * t, () => body.rigid(s > 0 ? 'elbow_L' : 'elbow_R')));
      loincloth(b.soft, body, { a: '#1e4038', z: '#0b1d1c', belt: '#5a7a5a', len: 0.46, wide: 0.045, n: 24 });
    },
  });
};

const CREW: Record<string, Build> = {
  v2_minotauro_ceniza: minotaur, v2_arana_osario: spider, v2_licantropo_escarcha: werewolf, v2_gargola_catedral: gargoyle, v2_necrofago_cripta: ghoul,
  v2_cocodrilo_delta: croc, v2_behemot_blindado: rhino, v2_sabueso_infernal: hound, v2_ent_corrompido: treant, v2_horror_abisal: abyssal,
  ...HORDE_A, ...HORDE_B, ...HORDE_C, ...HORDE_D, ...HORDE_E, ...HORDE_F, ...HORDE_G, ...HORDE_H,
};

export function buildRealisticCrew(cfg: EnemyConfig, wire: boolean): RealisticSculpt | null {
  return CREW[cfg.archetype]?.(cfg, wire) ?? null;
}
export type { Bufs };
