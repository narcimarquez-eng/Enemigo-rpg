import * as THREE from 'three';
import { humanHead } from './realisticAnatomy';
import { rope, scar, whisk } from './realisticHordeD';
import { at4, human, lathe, strands } from './realisticHordeE';
import { HeadKit, biped, fur, horn, muzzleHead, quadruped } from './realisticKit';
import {
  Build, WingOptions, X, ball, beakHead, blade, bone, both, bug, bugTips, cap, creature, ell, hoop, horns, look, membrane, onHead, orbHead, row, spots, stripes, tailOf, tints, wash, wingBones,
} from './realisticGear';
import { C, v3 } from './realisticSculpts';
import { Prim, SculptedBody, V3, fbm3, mirrored, noise3, rng, smooth } from './sculptCore';

/** Horda F: bestias prehistóricas y monstruos de leyenda. */

/** Cabeza de más: se esculpe igual, pero va pegada a otro hueso. */
const extraHead = (h: HeadKit, on: string) => ({ prims: h.prims.map((p): Prim => ({ ...p, bone: on })), finish: (b: Parameters<HeadKit['finish']>[0], body: SculptedBody) => h.finish(b, Object.assign(Object.create(body) as SculptedBody, { rigid: () => body.rigid(on) })), eyes: h.eyes });
/** Quita la cola de serie para poner otra con forma propia. */
const noTail = (f: ReturnType<typeof quadruped>) => { f.prims = f.prims.filter((p) => !/^tail/.test(p.bone)); return f; };
/** Recoge las patas delanteras: brazos cortos o alones. */
const noFront = (f: ReturnType<typeof quadruped>, el: V3) => { f.prims = f.prims.filter((p) => !/^elbow/.test(p.bone) && !(/^arm/.test(p.bone) && p.b)); f.claws = f.claws.filter((c) => !c.bone.startsWith('elbow')); Object.assign(f.joints, { elbow_L: el, elbow_R: X(-1, el) }); return f; };

const smilodon = creature('Smilodon', () => {
  const at: V3 = [0, 1.13, 0.84];
  const frame = quadruped({ y: 0.88, front: 0.42, rear: -0.48, width: 0.19, chest: [0.27, 0.32, 0.36], belly: [0.21, 0.22, 0.48], hips: [0.19, 0.22, 0.25], legF: 1.32, legR: 1.08, feet: 'paw', neck: [0.23, 0.17], head: at, tail: [0.28, 0.045], nail: 0.06 });
  return {
    frame, head: muzzleHead({ at, s: 1.36, skull: [0.118, 0.098, 0.135], L: 0.175, w: [0.086, 0.062], drop: 0.03, gape: 0.075, eye: { p: [0.062, 0.042, 0.106], r: 0.018, yaw: 0.32 }, brow: 1.8, teeth: { n: 6, len: 0.016, fang: 1.6 }, nose: 'wet', tooth: '#d8c698' }),
    extra: [...onHead(at, 1.36, [ell([0.1, 0.108, -0.035], [0.042, 0.042, 0.018], 'head', 0, 0.015, [0, 0.5, -0.3]), ell([0.103, 0.111, -0.02], [0.028, 0.028, 0.014], 'head', 3, 0.008, [0, 0.5, -0.3], true), ell([0.036, -0.042, 0.17], [0.038, 0.034, 0.034], 'head', 1, 0.016)]), ell([0, 1.1, 0.34], [0.16, 0.13, 0.2], 'torso', 2, 0.1)],
    style: 'fur', headR: 0.36, eye: look('#8a6a1a', '#d8b04a', { sclera: '#1e140a', irisR: 0.86, pupilR: 0.26 }), flesh: '#6a2e2a', nails: ['#1a1410', '#9a8a6e'],
    tint: tints(wash('#a8804e', (v) => v.reg[1] * smooth(0.7, 0.86, v.y) * (v.z < 0.6 ? 0.9 : 0)), stripes('#4a2e1a', 15, 0.6, (v) => (v.z < 0.6 && v.y > 0.35 ? 1 - v.reg[1] : 0)), spots('#4a2e1a', 15, 0.3, 0.5, (v) => (v.y < 0.6 ? 1 : 0)), wash('#e0d0ac', (v) => (v.z > 0.95 && v.y < 1.1 ? 0.6 : 0)), scar([-0.1, 1.27, 1.0], [-0.06, 1.08, 1.1], 0.008, '#7a4438')),
    parts: (b, body, q) => {
      const hd = body.rigid('head');
      both((s) => { horn(b.ivory, [[s * 0.06, 1.045, 1.055], [s * 0.066, 0.95, 1.085], [s * 0.064, 0.85, 1.07], [s * 0.058, 0.76, 1.02]], 0.026, hd, '#8a6a3a', '#efe2bc', 18, 12); for (let i = 0; i < 6; i++) whisk(b.soft, [s * 0.075, 1.075 + (i % 3) * 0.012, 1.06], [s * (0.25 + (i % 2) * 0.04), 1.06 + (i - 2.5) * 0.03, 1.02], hd); });
      fur(b.soft, body, { d: 0.022 * q, w: 0.011, a: '#5a3a20', z: '#c89a5e', lift: 0.3, on: (v) => v.z > 0.25 && v.z < 0.86 && v.y > 0.8 && v.reg[3] < 0.2 && v.reg[4] < 0.2, len: (p) => (p[1] < 1 ? 0.12 : 0.09), flow: () => [0, -0.8, -0.8] });
      fur(b.soft, body, { d: 0.033 * q, w: 0.0065, a: '#7a5430', z: '#d0a870', lift: 0.18, on: (v) => v.z < 0.3 && v.y > 0.3 && v.reg[4] < 0.2, len: () => 0.05, flow: () => [0, -0.5, -1] });
    },
  };
});

const ankylosaur = creature('Ankylosaur', () => {
  const at: V3 = [0, 0.6, 1.0];
  const frame = quadruped({ y: 0.68, front: 0.42, rear: -0.45, width: 0.3, chest: [0.4, 0.33, 0.4], belly: [0.54, 0.34, 0.58], hips: [0.42, 0.33, 0.4], legF: 1.15, legR: 1.25, feet: 'pillar', neck: [0.25, 0.18], head: at, tail: [1.15, 0.16], nail: 0 });
  const end = frame.prims[frame.prims.length - 1].b as V3;
  return {
    frame, head: muzzleHead({ at, s: 1.38, skull: [0.15, 0.105, 0.14], L: 0.17, w: [0.105, 0.072], drop: 0.05, gape: 0.02, eye: { p: [0.112, 0.03, 0.05], r: 0.0185, yaw: 1.0 }, brow: 1.8, teeth: { n: 4, len: 0.002, fang: 1 }, nose: 'bull' }),
    extra: [ell([end[0], end[1], end[2] - 0.12], [0.22, 0.13, 0.19], 'tailTip', 2, 0.04), ...mirrored([ell([end[0] + 0.13, end[1], end[2] - 0.08], [0.13, 0.1, 0.13], 'tailTip', 2, 0.03)])],
    style: 'scales', gloss: 0.14, headR: 0.4, fine: [{ c: [0, 0.6, 1.1], r: 0.32, voxel: 0.6 }], eye: look('#8a5a1a', '#d89a3a', { sclera: '#1c120a', irisR: 0.9, pupilR: 0.36 }), flesh: '#7a4032',
    tint: tints(wash('#8a4a2a', (v) => (v.ny > 0.1 ? 0.6 * smooth(0.45, 0.62, fbm3(v.x * 5, v.y * 5, v.z * 5)) : 0)), wash('#c8b488', (v) => smooth(0.45, 0.2, v.y) * 0.4)),
    parts: (b, body) => {
      const hd = body.rigid('head'), tt = body.rigid('tailTip');
      // Placas óseas en filas, cada una clavada en la piel
      for (let r = 0; r < 9; r++) for (let i = -4; i <= 4; i++) {
        const z = 0.6 - r * 0.155, a = i * 0.3 + (r % 2 ? 0.15 : 0), S = Math.sin(a), Q = Math.cos(a), p = body.cast([S * 1.3, 0.66 + Q * 1.3, z], [-S, -Q, 0]), big = i % 2 === 0;
        if (Math.hypot(p.x, p.y - 0.66) < 0.12) continue; const R = big ? 0.062 : 0.04;
        b.ivory.sweep({ pts: [[-0.02], [R * 0.4], [R * (big ? 1.5 : 0.8)]].map(([h]) => new THREE.Vector3(p.x + S * h, p.y + Q * h, p.z - Math.max(0, h) * 0.5)), segs: 10, rings: 7, flat: 0.75, up: new THREE.Vector3(0, 0, 1), r: (t) => R * Math.pow(1 - t, 0.55) + 0.002, color: (t) => C('#4a3a28').lerp(C('#b09a72'), t).multiplyScalar(0.8 + 0.3 * noise3(p.x * 9, p.z * 9, 1)), skin: body.skinAt(p.x, p.y, p.z) });
      }
      both((s) => {
        for (let i = 0; i < 8; i++) { const z = 0.62 - i * 0.175, p = body.cast([s * 1.4, 0.62, z], [-s, 0, 0]), L = 0.16 + 0.13 * Math.sin(Math.PI * (i + 0.6) / 8); horn(b.ivory, [[p.x - s * 0.04, p.y, z], [p.x + s * L * 0.6, p.y + 0.015, z - 0.03], [p.x + s * L * 1.1, p.y + 0.05, z - 0.11]], 0.062, body.skinAt(p.x, p.y, p.z), '#4a3a28', '#d0bc90', 14, 10); }
        horn(b.ivory, [[s * 0.17, 0.72, 0.93], [s * 0.27, 0.78, 0.85], [s * 0.34, 0.83, 0.74]], 0.055, hd, '#4a3a28', '#c8b488', 14, 10); horn(b.ivory, [[s * 0.18, 0.56, 0.95], [s * 0.27, 0.52, 0.88], [s * 0.33, 0.48, 0.8]], 0.045, hd, '#4a3a28', '#c8b488', 14, 10);
        for (let i = 0; i < 4; i++) { const a = i * 0.8 - 0.4; horn(b.ivory, [[end[0] + s * 0.2 * Math.cos(a), end[1], end[2] - 0.12 - 0.15 * Math.sin(a)], [end[0] + s * 0.38 * Math.cos(a), end[1] + 0.02, end[2] - 0.12 - 0.3 * Math.sin(a)]], 0.05, tt, '#3a2c1c', '#c8b488', 8, 9); }
      });
      for (let i = 0; i < 12; i++) { const x = ((i % 4) - 1.5) * 0.07, z = 0.92 + Math.floor(i / 4) * 0.075, p = body.cast([x, 1.4, z], [0, -1, 0]); ball(b.ivory, [p.x, p.y, p.z], [0.032, 0.018, 0.034], i % 2 ? '#7a6a4a' : '#9a8a62', hd); }
    },
  };
});

const tyrant = creature('Tyrant', () => {
  const at: V3 = [0, 1.92, 0.82];
  const frame = noFront(quadruped({ y: 1.2, front: 0.3, rear: -0.1, width: 0.24, chest: [0.27, 0.32, 0.34], belly: [0.26, 0.29, 0.42], hips: [0.25, 0.31, 0.34], legF: 0.6, legR: 1.95, feet: 'paw', neck: [0.24, 0.18], head: at, tail: [1.55, 0.22], nail: 0.085 }), [0.29, 0.98, 0.46]);
  const hands = mirrored([cap([0.22, 1.12, 0.42], [0.29, 0.97, 0.46], 0.065, 0.045, 'arm_L'), cap([0.29, 0.97, 0.46], [0.26, 0.96, 0.62], 0.042, 0.03, 'elbow_L'), ...[-0.022, 0.022].map((d) => cap([0.26 + d * 0.5, 0.96, 0.62], [0.26 + d, 0.91, 0.69], 0.018, 0.012, 'elbow_L', 4, 0.012))]);
  return {
    frame, head: muzzleHead({ at, s: 1.72, skull: [0.125, 0.12, 0.15], L: 0.3, w: [0.098, 0.066], drop: 0.02, gape: 0.075, eye: { p: [0.088, 0.066, 0.07], r: 0.0175, yaw: 0.75 }, brow: 2.1, teeth: { n: 12, len: 0.03, fang: 1.5 }, nose: 'slit', tooth: '#d8c690' }), extra: [...hands, ...onHead(at, 1.72, [ell([0.08, -0.07, 0.03], [0.05, 0.05, 0.09], 'jaw', 0, 0.03)])], style: 'scales', gloss: 0.18, headR: 0.55, fine: [{ c: [0, 1.95, 1.08], r: 0.46, voxel: 0.6 }],
    eye: look('#c8781a', '#ffd86a', { pupil: 'slit', pupilR: 0.28, sclera: '#7a3a10', irisR: 0.9 }), flesh: '#7a2e2a', nails: ['#14100c', '#6a5c46'],
    tint: tints(stripes('#1e1a14', 11, 0.65, (v) => (v.y > 0.9 ? 1 - v.reg[1] : 0.2)), wash('#7a2a16', (v) => (v.y > 2.02 && v.z > 0.7 ? 0.6 * smooth(0.4, 0.6, fbm3(v.x * 8, v.y * 8, v.z * 8)) : 0)), scar([0.14, 2.06, 1.0], [0.17, 1.84, 1.1], 0.012, '#8a5a48'), scar([-0.28, 1.4, 0.2], [-0.27, 1.1, -0.1], 0.016, '#8a5a48')),
    parts: (b, body) => {
      const hd = body.rigid('head');
      both((s) => { for (const d of [-0.022, 0.022]) horn(b.ivory, [X(s, [0.26 + d, 0.91, 0.685]), X(s, [0.26 + d, 0.87, 0.72]), X(s, [0.26 + d, 0.82, 0.71])], 0.015, body.rigid(bone(s, 'elbow_L')), '#14100c', '#a8987a', 4, 8); horn(b.ivory, [[s * 0.13, 2.08, 0.97], [s * 0.15, 2.13, 0.95], [s * 0.16, 2.15, 0.9]], 0.055, hd, '#2a2018', '#6a5a42', 14, 10); });
      for (let i = 0; i < 9; i++) both((s) => ball(b.ivory, [s * (0.055 + 0.008 * Math.sin(i)), 2.05 - i * 0.012, 1.02 + i * 0.05], [0.018, 0.012, 0.024], i % 2 ? '#2a2018' : '#4a3a28', hd));
      row(b.ivory, body, 30, (t) => (t < 0.25 ? [[0, 2.3 - t * 1.6, 0.45 - t * 0.7], [0, -0.5, 1]] : [[0, 2.2, 0.3 - (t - 0.25) * 2.6], [0, -1, 0]]), (t) => 0.11 * (1 - t * 0.5), [0, 1, -0.6], 0.32, 0.4, '#1e1a14', '#6a4a30');
    },
  };
});

const terrorBird = creature('TerrorBird', () => {
  const at: V3 = [0, 2.05, 0.5];
  const frame = noFront(quadruped({ y: 1.12, front: 0.26, rear: -0.12, width: 0.17, chest: [0.23, 0.28, 0.3], belly: [0.23, 0.25, 0.36], hips: [0.2, 0.23, 0.26], legF: 0.6, legR: 1.35, feet: 'paw', neck: [0.16, 0.1], head: at, tail: [0.3, 0.09], nail: 0.11 }), [0.27, 0.95, 0.1]);
  return {
    frame, head: beakHead({ at, s: 1.55, L: 0.3, hook: 2.4, thick: 1.35, eye: 0.022, col: ['#1e1a16', '#c88a2a'], brow: 1.9 }), extra: mirrored([cap([0.2, 1.18, 0.28], [0.27, 0.98, 0.05], 0.075, 0.05, 'arm_L'), cap([0.27, 0.98, 0.05], [0.26, 0.92, -0.12], 0.05, 0.03, 'elbow_L')]), style: 'scales', headR: 0.3, gloss: 0.2, fine: [{ c: [0, 2.08, 0.6], r: 0.24, voxel: 0.5 }], eye: look('#e8a01a', '#fff0a0', { sclera: '#3a1a0a', irisR: 0.92, pupilR: 0.3 }), eyeGlow: 0.25, nails: ['#0e0c0a', '#4a4236'],
    tint: tints(wash('#c8923a', (v) => smooth(0.75, 0.6, v.y) * 0.8), wash('#a8302a', (v) => (v.y > 1.85 && v.z < 0.62 ? 0.75 : 0))),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), tl = body.rigid('tail');
      fur(b.soft, body, { d: 0.027 * q, w: 0.022, a: '#1c1a22', z: '#5a5a6a', lift: 0.14, on: (v) => v.y > 0.74 && v.y < 1.98 && v.reg[4] < 0.3 && !(v.y > 1.85 && v.z > 0.42), len: (p) => (p[1] > 1.45 ? 0.1 : 0.17), flow: (p) => [p[0] * 0.4, -0.7, -0.9] });
      fur(b.soft, body, { d: 0.03 * q, w: 0.02, a: '#c8c0b0', z: '#f0e8d8', lift: 0.18, on: (v) => v.z > 0.3 && v.y > 1.02 && v.y < 1.72 && v.nz > 0.4, len: () => 0.14, flow: () => [0, -1, 0.1] });
      both((s) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const t = i / 8; blade(b.soft, [X(s, [0.27 - t * 0.02, 1.12 - t * 0.18, 0.2 - t * 0.3]), X(s, [0.34 - k * 0.02, 0.98 - t * 0.16 + k * 0.06, 0.02 - t * 0.36]), X(s, [0.32 - k * 0.01, 0.8 - t * 0.08 + k * 0.1, -0.16 - t * 0.38])], (w) => 0.042 * Math.sin(Math.PI * Math.min(0.96, 0.2 + w * 0.76)), [s, 0.3, 0], 0.1, k ? '#5a5a6a' : '#14121a', k ? '#8a8a9a' : '#3a3a4a', body.rigid(bone(s, t < 0.4 ? 'arm_L' : 'elbow_L')), 6, 7); } });
      for (let i = 0; i < 13; i++) { const k = (i - 6) / 6; blade(b.soft, [[k * 0.06, 1.08, -0.4], [k * 0.2, 1.02 - Math.abs(k) * 0.05, -0.68], [k * 0.32, 0.84 - Math.abs(k) * 0.08, -0.98]], (t) => 0.055 * Math.sin(Math.PI * Math.min(0.96, 0.2 + t * 0.76)), [0, 1, 0.4], 0.09, '#14121a', i % 2 ? '#a8302a' : '#4a4a5a', tl, 6, 8); }
      for (let i = 0; i < 11; i++) { const k = (i - 5) / 5, L = 0.3 - Math.abs(k) * 0.1; blade(b.soft, [[k * 0.05, 2.2, 0.48 - Math.abs(k) * 0.03], [k * 0.12, 2.24 + L * 0.5, 0.34], [k * 0.2, 2.2 + L * 0.6, 0.12]], (t) => 0.026 * Math.sin(Math.PI * Math.min(0.96, 0.18 + t * 0.78)), [1, 0.3, 0], 0.14, '#7a1c18', '#e0503a', hd, 6, 7); }
    },
  };
});

const sloth = creature('Megathere', () => {
  const at: V3 = [0, 1.95, 0.36];
  const frame = biped({ sh: 0.52, chest: [0.38, 0.36, 0.3], belly: [0.42, 0.36, 0.38], hips: [0.36, 0.2, 0.28], arm: 1.25, fore: 1.35, leg: 1.4, hand: 1.35, nail: 0.0, feet: 'plant', neck: [0.23, 0.16], head: at });
  return {
    frame, head: muzzleHead({ at, s: 1.3, skull: [0.115, 0.1, 0.13], L: 0.19, w: [0.078, 0.06], drop: 0.03, gape: 0.022, eye: { p: [0.078, 0.04, 0.08], r: 0.0175, yaw: 0.65 }, brow: 1.1, teeth: { n: 5, len: 0.004, fang: 1.2 }, nose: 'wet', tongue: '#7a4a6a' }),
    extra: [...onHead(at, 1.3, [ell([0.12, 0.06, -0.03], [0.025, 0.04, 0.03], 'head', 0, 0.015)]), ...tailOf(frame, [[0, 0.9, -0.2], [0, 0.55, -0.45], [0, 0.2, -0.72], [0, 0.1, -1.05]], [0.2, 0.18, 0.12, 0.05])], style: 'fur', headR: 0.34, eye: look('#2a160a', '#6a3e1a', { sclera: '#1a100a', irisR: 0.95, pupilR: 0.45 }), flesh: '#4a302c', nails: ['#2a2018', '#a8946a'],
    tint: tints(wash('#c8b088', (v) => 0.5 * smooth(1.88, 1.98, v.y) * smooth(0.46, 0.56, v.z)), wash('#1c120c', (v) => (v.z > 0.4 && Math.abs(Math.abs(v.x) - 0.115) < 0.035 && Math.abs(v.y - 2.0) < 0.05 ? 0.75 : 0))),
    parts: (b, body, q) => {
      fur(b.soft, body, { d: 0.0255 * q, w: 0.015, a: '#3a2414', z: '#9a6a3a', lift: 0.28, on: (v) => v.reg[4] < 0.35 && v.reg[3] < 0.2 && !(v.y > 1.85 && v.z > 0.42) && v.y > 0.12, len: (p) => (Math.abs(p[0]) > 0.5 ? 0.19 : p[1] > 1.6 ? 0.14 : 0.2), flow: (p) => [p[0] * 0.25, -1, 0.05] });
      both((s) => { const el = body.rigid(bone(s, 'elbow_L')), kn = body.rigid(bone(s, 'knee_L')); for (let i = 0; i < 3; i++) { const x = 1.06 + (i - 1) * 0.055; horn(b.ivory, [X(s, [x, 0.6, 0.2]), X(s, [x + 0.01, 0.42, 0.32]), X(s, [x, 0.24, 0.36]), X(s, [x - 0.02, 0.1, 0.28])], 0.034, el, '#2a2018', '#c8b488', 20, 10); horn(b.ivory, [X(s, [0.2 + i * 0.075, 0.07, 0.24]), X(s, [0.2 + i * 0.08, 0.09, 0.33]), X(s, [0.2 + i * 0.085, 0.02, 0.4])], 0.028, kn, '#2a2018', '#a8946a', 8, 9); } });
fur(b.soft, body, { d: 0.034 * q, w: 0.014, a: '#4a5a22', z: '#8a9a4a', lift: 0.3, seed: 9, on: (v) => v.y > 1.1 && v.z < 0.12 && v.reg[4] < 0.3 && noise3(v.x * 5, v.y * 5, v.z * 5) > 0.55, len: () => 0.2, flow: (p) => [p[0] * 0.25, -1, 0.05] });
    },
  };
});

const chimera = creature('Chimera', () => {
  const at: V3 = [0, 1.1, 0.88], G: V3 = [0.0, 1.62, 0.12];
  const frame = noTail(quadruped({ y: 0.9, front: 0.42, rear: -0.5, width: 0.18, chest: [0.25, 0.3, 0.35], belly: [0.2, 0.22, 0.5], hips: [0.2, 0.24, 0.28], legF: 1.15, legR: 1.12, feet: 'paw', neck: [0.21, 0.155], head: at, tail: [0.8, 0.04], nail: 0.055 }));
  const goat = extraHead(muzzleHead({ at: G, s: 1.05, skull: [0.09, 0.1, 0.12], L: 0.2, w: [0.068, 0.045], drop: 0.08, gape: 0.03, eye: { p: [0.072, 0.045, 0.06], r: 0.018, yaw: 0.85 }, brow: 1.2, teeth: { n: 5, len: 0.008, fang: 1 }, nose: 'wet' }), 'torso');
  const T: V3[] = [[0, 0.95, -0.72], [0, 1.0, -1.0], [0.05, 1.22, -1.2], [0.1, 1.5, -1.16], [0.1, 1.68, -1.0], [0.08, 1.7, -0.84]];
  return {
    frame, head: muzzleHead({ at, s: 1.28, skull: [0.118, 0.1, 0.135], L: 0.175, w: [0.086, 0.062], drop: 0.03, gape: 0.06, eye: { p: [0.06, 0.04, 0.108], r: 0.0185, yaw: 0.3 }, brow: 1.8, teeth: { n: 6, len: 0.019, fang: 2.8 }, nose: 'wet' }),
    extra: [...onHead(at, 1.28, [ell([0.1, 0.115, -0.03], [0.045, 0.045, 0.018], 'head', 0, 0.015, [0, 0.5, -0.3]), ell([0.034, -0.05, 0.17], [0.036, 0.028, 0.03], 'head', 1, 0.016)]), cap([0, 1.1, 0.05], [0, 1.56, 0.06], 0.13, 0.085, 'torso', 0, 0.08), ...goat.prims, ...onHead(G, 1.05, [ell([0.12, 0.03, -0.04], [0.075, 0.025, 0.04], 'torso', 0, 0.02, [0, 0.4, -0.35])]), ...tailOf(frame, T, [0.075, 0.07, 0.062, 0.055, 0.05, 0.06], 4), ell([0.08, 1.69, -0.8], [0.075, 0.05, 0.11], 'tailTip', 4, 0.03)],
    style: 'fur', headR: 0.34, eye: look('#c8781a', '#ffc84a', { sclera: '#1e120a', irisR: 0.88, pupilR: 0.28 }), eyeGlow: 0.4, flesh: '#5a2620', nails: ['#1a1410', '#8a7a62'], glow: '#ff8a2a', fine: [{ c: [0, 1.65, 0.25], r: 0.25, voxel: 0.55 }, { c: [0.08, 1.69, -0.8], r: 0.15, voxel: 0.6 }],
    tint: tints(wash('#b07a42', (v) => v.reg[1] * smooth(0.7, 0.88, v.y) * (v.z < 0.6 ? 0.9 : 0)), wash('#d8d0c0', (v) => (v.y > 1.36 && v.z > -0.2 && v.z < 0.5 ? 0.85 : 0)), wash('#3a5a2a', (v) => (v.z < -0.66 && v.y > 0.75 ? 0.95 : 0)), wash('#1c2a14', (v) => (v.z < -0.7 && v.y > 0.8 ? 0.6 * smooth(0.2, 0.5, Math.sin((v.y - v.z) * 34)) : 0))),
    parts: (b, body, q) => {
      const tor = body.rigid('torso'), tt = body.rigid('tailTip'); goat.finish(b, body);
      fur(b.soft, body, { d: 0.021 * q, w: 0.013, a: '#3a160a', z: '#b0561e', lift: 0.34, on: (v) => v.z > 0.3 && v.z < 0.94 && v.y > 0.68 && v.y < 1.34 && v.reg[4] < 0.2 && v.reg[3] < 0.2 && !(v.z > 0.9 && v.y > 1.0), len: () => 0.24, flow: (p) => [p[0] * 1.2, -0.8, -0.75] });
      fur(b.soft, body, { d: 0.022 * q, w: 0.01, a: '#8a8478', z: '#e8e2d4', lift: 0.25, on: (v) => v.y > 1.2 && v.y < 1.72 && v.z < 0.22 && v.z > -0.25, len: () => 0.1, flow: () => [0, -1, -0.2] });
      strands(b.soft, 34, (i, r) => [(r - 0.5) * 0.06, 1.47, 0.33 - (i % 6) * 0.012], [0, -1, 0.1], 0.2, 0.007, '#b8b0a0', '#f0ece0', tor, 5);
      both((s) => { horn(b.ivory, [[s * 0.05, 1.73, 0.12], [s * 0.1, 1.92, 0.02], [s * 0.17, 1.98, -0.16], [s * 0.24, 1.88, -0.32], [s * 0.28, 1.74, -0.36]], 0.042, tor, '#2a221a', '#8a7a5c', 80, 12); ball(b.glow, [s * 0.088, 1.668, 0.19], 0.014, '#ffb03a', tor); ball(b.glow, [0.08 + s * 0.055, 1.715, -0.74], 0.012, '#c8ff3a', tt); horn(b.ivory, [[0.08 + s * 0.028, 1.66, -0.7], [0.08 + s * 0.028, 1.6, -0.685]], 0.009, tt, '#e0d4b0', '#f4ecd0', 4, 6); });
      b.wet.sweep({ pts: [v3([0.08, 1.665, -0.7]), v3([0.08, 1.65, -0.58]), v3([0.1, 1.67, -0.5])], segs: 5, rings: 8, flat: 0.4, r: (t) => 0.008 * (1 - t * 0.6), color: () => C('#a81a2a'), skin: tt });
    },
  };
});

const soldierAnt = creature('SoldierAnt', () => {
  const at: V3 = [0, 0.92, 0.72];
  const { frame, tips } = bug({ y: 0.8, thorax: [0.17, 0.18, 0.3], abdomen: { at: [0, 0.78, -0.72], r: [0.28, 0.27, 0.38] }, head: { at, r: [0.22, 0.17, 0.2] }, kneeH: 0.86, leg: 0.92, legs: [[0.22, 0.5, 0.72, 0.62, true], [0.04, 0.02, 0.05, 0.78, false], [-0.12, -0.45, -0.75, 0.72, false]] });
  frame.prims = frame.prims.map((p) => (p.bone === 'pelvis' ? { ...p, a: [0, 0.8, -0.18] as V3, b: [0, 0.8, -0.44] as V3, ra: 0.055, rb: 0.05, k: 0.03 } : p));
  return {
    frame, head: orbHead({ at, s: 1.5, skull: [0.15, 0.12, 0.15], eye: { p: [0.135, 0.045, 0.03], r: 0.024, yaw: 1.1, open: 1.1 } }), extra: [ell([0, 0.86, -0.3], [0.075, 0.1, 0.05], 'pelvis', 2, 0.02), ...onHead(at, 1.5, [ell([0.065, 0.045, -0.03], [0.085, 0.095, 0.12], 'head', 0, 0.04)])], style: 'chitin', gloss: 0.85, headR: 0.4, fine: [{ c: [0, 0.92, 0.85], r: 0.3, voxel: 0.55 }], eye: look('#0c0604', '#3a1208', { sclera: '#0a0504', irisR: 0.98, pupilR: 0.01 }), flesh: '#2a0c06',
    tint: tints(wash('#1a0a08', (v) => smooth(-0.4, -0.6, v.z) * 0.85), stripes('#7a2a12', 17, 0.55, (v) => (v.z < -0.45 ? 1 : 0)), wash('#d86a2a', (v) => (v.y < 0.45 ? 0.35 : 0))),
    parts: (b, body, q) => {
      bugTips(b, body, tips); const hd = body.rigid('head'), jw = body.rigid('jaw'), tl = body.rigid('tail');
      both((s) => {
        b.ivory.sweep({ pts: [v3([s * 0.13, 0.82, 0.9]), v3([s * 0.27, 0.8, 1.08]), v3([s * 0.24, 0.78, 1.3]), v3([s * 0.04, 0.77, 1.42])], segs: 12, rings: 26, flat: 0.55, up: v3([0, 1, 0]), r: (t) => 0.072 * Math.pow(1 - t, 0.6) + 0.004, color: (t) => C('#5a1c0c').lerp(C('#0c0604'), t), skin: jw });
        for (let i = 0; i < 5; i++) horn(b.ivory, [[s * (0.215 - i * 0.022), 0.785, 1.1 + i * 0.062], [s * (0.15 - i * 0.022), 0.783, 1.12 + i * 0.062]], 0.022, jw, '#2a0c06', '#0c0604', 4, 7);
        b.soft.sweep({ pts: [v3([s * 0.08, 0.99, 0.96]), v3([s * 0.26, 1.24, 1.0]), v3([s * 0.36, 1.18, 1.2]), v3([s * 0.42, 1.02, 1.4])], segs: 7, rings: 34, r: (t) => 0.018 * (t > 0.32 ? 0.75 : 1), bump: (t) => 1 + 0.2 * Math.max(0, Math.sin(t * 90)), color: () => C('#5a1c0c'), skin: hd });
      });
      row(b.ivory, body, 5, (t) => [[0, 1.6, 0.22 - t * 0.3], [0, -1, 0]], () => 0.1, [0, 0.8, -0.6], 0.36, 0.8, '#3a1008', '#c85a2a');
      horn(b.ivory, [[0, 0.72, -1.06], [0, 0.66, -1.18], [0, 0.7, -1.3]], 0.035, tl, '#5a1c0c', '#0c0604', 8, 9);
      fur(b.soft, body, { d: 0.05 * q, w: 0.0035, a: '#b0542a', z: '#e09a5a', lift: 0.9, on: (v) => v.y > 0.7 && v.ny > -0.2, len: () => 0.06, flow: () => [0, 0.2, -1] });
    },
  };
});

const centaur = creature('Centaur', () => {
  const at: V3 = [0, 2.02, 0.5];
  const frame = quadruped({ y: 0.98, front: 0.36, rear: -0.55, width: 0.16, chest: [0.22, 0.29, 0.3], belly: [0.2, 0.23, 0.5], hips: [0.2, 0.25, 0.28], legF: 1.0, legR: 1.12, feet: 'pillar', neck: [0.2, 0.105], head: at, tail: [0.3, 0.05], nail: 0 });
  const n = 'neck', H: V3 = [-0.5, 1.28, 0.78];
  return {
    frame, head: humanHead({ at, s: 1.1, brow: 1.4, jaw: 1.1, gaunt: 0.4, nose: 1.1, open: 0.01, ears: false }),
    extra: [ell([0, 1.33, 0.42], [0.185, 0.24, 0.14], n, 0, 0.06), ell([0, 1.6, 0.42], [0.25, 0.2, 0.155], n, 0, 0.06), cap([0, 1.75, 0.42], [0, 1.92, 0.47], 0.105, 0.075, n, 0, 0.05),
      ...mirrored([ell([0.115, 1.63, 0.54], [0.12, 0.085, 0.05], n, 0, 0.022, [0, 0.25, 0.1]), ...[0, 1, 2].map((i) => ell([0.05, 1.45 - i * 0.085, 0.56 - i * 0.004], [0.043, 0.037, 0.022], n, 0, 0.012)), ell([0.3, 1.7, 0.42], [0.105, 0.11, 0.105], n, 0, 0.035)]),
      cap([0.31, 1.66, 0.42], [0.5, 1.42, 0.4], 0.075, 0.056, n), cap([0.5, 1.42, 0.4], [0.5, 1.38, 0.68], 0.056, 0.038, n), ell([0.5, 1.38, 0.74], [0.04, 0.05, 0.06], n, 0, 0.02),
      cap([-0.31, 1.66, 0.42], [-0.5, 1.4, 0.46], 0.078, 0.058, n), cap([-0.5, 1.4, 0.46], H, 0.058, 0.04, n), ell(H, [0.052, 0.048, 0.058], n, 0, 0.02)],
    style: 'hide', gloss: 0.24, headR: 0.24, fine: [{ c: [0, 2.02, 0.6], r: 0.19, voxel: 0.4 }], eye: human('#3a2a12', '#8a6a2a', 14), flesh: '#8a4a3c', nails: ['#14100c', '#3a3026'],
    tint: tints(wash('#3a2416', (v) => smooth(1.3, 1.12, v.y + (v.z < 0.2 ? -0.4 : 0)) * 0.94), wash('#14100c', (v) => smooth(0.4, 0.2, v.y) * 0.8), scar([-0.14, 1.72, 0.58], [0.12, 1.5, 0.58], 0.009), wash('#2a4a6a', (v) => (v.y > 1.35 && v.x > 0.18 && Math.abs(Math.sin(v.y * 34 + v.z * 12)) > 0.82 ? 0.7 : 0))),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), nk = body.rigid(n), tl = body.rigid('tail');
      fur(b.soft, body, { d: 0.0125 * q, w: 0.01, a: '#120c08', z: '#4a3020', lift: 0.3, on: (v) => v.y > 2.0 && v.reg[3] < 0.1 && (v.y > 2.12 ? v.z < 0.63 : v.z < 0.49) && Math.abs(v.x) < 0.15, len: (p) => (p[2] > 0.5 ? 0.24 : 0.32), flow: (p) => [p[0] * 1.6, p[1] > 2.12 ? 0.05 : -0.9, -0.9] });
      strands(b.soft, 80, (i, r) => { const a = -1.2 + (i / 79) * 2.4; return [Math.sin(a) * (0.066 + r * 0.02), 1.945 - 0.04 * Math.cos(a) - r * 0.015 + Math.abs(a) * 0.03, 0.555 + Math.cos(a) * (0.07 + r * 0.015)]; }, [0, -1, 0.12], 0.13, 0.0065, '#1a110a', '#4a3020', body.rigid('jaw'), 6);
      fur(b.soft, body, { d: 0.03 * q, w: 0.0065, a: '#1c120c', z: '#5a3a24', lift: 0.16, on: (v) => (v.y < 1.14 && v.y > 0.3) || (v.y > 0.05 && v.y < 0.3 && v.reg[4] < 0.6), len: (p) => (p[1] < 0.32 ? 0.13 : 0.045), flow: (p) => (p[1] < 0.32 ? [0, -1, 0.1] : [0, -0.6, -1]) });
      strands(b.soft, 90, (i, r) => [((i % 9) - 4) * 0.01, 1.0 - r * 0.05, -0.92 - (i % 5) * 0.02], [0, -0.85, -0.45], 0.85, 0.012, '#120c08', '#3a2618', tl, 9);
      // Correaje, collar de colmillos y casco abierto
      for (const s of [1, -1]) rope(b.soft, Array.from({ length: 13 }, (_, i): V3 => { const t = i / 12, x = s * (0.27 - t * 0.46), y = 1.76 - t * 0.46, p = body.cast([x, y, 1.4], [0, 0, -1]); return [p.x, p.y, p.z + 0.008]; }), 0.014, '#4a2e1a', nk); ball(b.metal, [0, 1.53, 0.6], [0.05, 0.05, 0.018], '#b0883a', nk);
      hoop(b.soft, [0, 1.16, 0.42], [0.215, 0, 0], [0, 0, 0.185], 0.035, '#3a2416', nk); for (let i = 0; i < 9; i++) { const a = -1 + i * 0.25; horn(b.ivory, [[Math.sin(a) * 0.13, 1.79 - Math.cos(a) * 0.05, 0.45 + Math.cos(a) * 0.12], [Math.sin(a) * 0.16, 1.73 - Math.cos(a) * 0.06, 0.45 + Math.cos(a) * 0.155]], 0.013, nk, '#8a7048', '#e6dab4', 6, 7); }
      hoop(b.metal, [0, 2.1, 0.485], [0.148, 0, 0], [0, 0.02, 0.172], 0.013, '#b0883a', hd); hoop(b.metal, [-0.5, 1.38, 0.62], [0.064, 0, 0], [0, 0.064, 0], 0.013, '#b0883a', nk); hoop(b.metal, [0.5, 1.385, 0.56], [0.064, 0, 0], [0, 0.064, 0], 0.013, '#b0883a', nk);
      // Lanza de caballería
      const Y = v3([0.06, 0.32, 0.95]).normalize(), P = (t: number) => v3(H).addScaledVector(Y, t); b.soft.sweep({ pts: [P(-0.95), P(0.95)], segs: 9, rings: 20, r: () => 0.02, color: (t) => C('#5a3c22').multiplyScalar(0.8 + 0.3 * noise3(t * 30, 1, 1)), skin: nk }); b.metal.sweep({ pts: [P(0.92), P(1.02), P(1.42)], segs: 4, rings: 14, flat: 0.28, up: v3([0, 1, 0]), r: (t) => (t < 0.25 ? 0.022 + t * 0.2 : 0.072 * (1 - t) * 1.33), color: () => C('#a8acb0'), skin: nk }); strands(b.soft, 24, (i) => P(0.88 - (i % 4) * 0.012).toArray() as V3, [0, -1, 0], 0.17, 0.008, '#7a1c14', '#b8382a', nk, 7);
      // Escudo redondo
      const m = at4([0.56, 1.36, 0.86], [0, 0.35, 0]); b.metal.mesh(new THREE.SphereGeometry(0.5, 36, 12, 0, 6.2832, 0, 0.72).rotateX(1.5708).translate(0, 0, -0.41), m, C('#6a2a1a'), nk); b.metal.mesh(new THREE.TorusGeometry(0.33, 0.02, 8, 44).translate(0, 0, -0.035), m, C('#b0883a'), nk); b.metal.mesh(new THREE.SphereGeometry(0.075, 18, 12).scale(1, 1, 0.6).translate(0, 0, 0.085), m, C('#b0883a'), nk); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.metal.sweep({ pts: [0.09, 0.2, 0.31].map((r) => new THREE.Vector3(Math.cos(a + r) * r, Math.sin(a + r) * r, 0.094 - r * r * 1.08).applyMatrix4(m)), segs: 5, rings: 8, r: (t) => 0.012 * (1 - t * 0.6), color: () => C('#b0883a'), skin: nk }); }
    },
  };
});

const hydra = creature('Hydra', () => {
  const at: V3 = [0, 1.98, 0.86];
  const mk = (p: V3, s: number) => muzzleHead({ at: p, s, skull: [0.1, 0.08, 0.13], L: 0.24, w: [0.076, 0.046], drop: 0.03, gape: 0.055, eye: { p: [0.074, 0.045, 0.06], r: 0.02, yaw: 0.75 }, brow: 1.5, teeth: { n: 10, len: 0.021, fang: 2.4 }, nose: 'slit', tongue: '#6a1a3a' });
  const frame = quadruped({ y: 0.82, front: 0.38, rear: -0.45, width: 0.26, chest: [0.36, 0.33, 0.38], belly: [0.33, 0.29, 0.52], hips: [0.28, 0.27, 0.32], legF: 1.4, legR: 1.4, feet: 'paw', neck: [0.17, 0.1], head: at, tail: [1.4, 0.19], nail: 0.085 });
  const sideH = ([[1, [0.62, 1.62, 0.92]], [-1, [-0.62, 1.42, 1.0]]] as Array<[number, V3]>).map(([s, p]) => ({ s, p, h: extraHead(mk(p, 1.2), 'neck') }));
  const necks = sideH.flatMap(({ s, p }): Prim[] => { const A: V3[] = [[s * 0.18, 0.95, 0.42], [s * 0.42, 1.1, 0.56], [s * 0.56, (p[1] + 1.1) / 2 + 0.04, 0.62], [p[0], p[1] - 0.03, p[2] - 0.12]]; return A.slice(0, -1).map((a, i) => cap(a, A[i + 1], [0.17, 0.13, 0.11][i], [0.13, 0.11, 0.095][i], 'neck', 0, 0.06)); });
  return {
    frame, head: mk(at, 1.35), extra: [...necks, ...sideH.flatMap((x) => x.h.prims)], style: 'scales', gloss: 0.4, headR: 0.4, fine: [{ c: [0, 1.98, 1.02], r: 0.32, voxel: 0.55 }, ...sideH.map((x) => ({ c: [x.p[0], x.p[1], x.p[2] + 0.12] as V3, r: 0.28, voxel: 0.6 }))], eye: look('#e8d01a', '#ffffc0', { pupil: 'slit', pupilR: 0.26, sclera: '#a88a12' }), eyeGlow: 0.9, glow: '#d8f03a', flesh: '#5a1c34', nails: ['#14120e', '#7a7258'],
    tint: tints(stripes('#0e2226', 14, 0.7, (v) => 1 - v.reg[1]), wash('#d0c07a', (v) => (v.y > 0.9 && v.nz > 0.35 && v.z > 0.5 ? 0.4 : 0))),
    parts: (b, body) => {
      const nk = body.rigid('neck'); sideH.forEach(({ p, h }) => { h.finish(b, body); for (const s of [1, -1]) { const e: V3 = [p[0] + s * 0.089, p[1] + 0.054, p[2] + 0.085]; ball(b.glow, e, 0.019, '#e8e03a', nk); ball(b.maw, [e[0] + s * 0.014, e[1], e[2] + 0.009], [0.004, 0.014, 0.006], '#0c0a04', nk); } });
      const crest = (p: V3, s: number, on: string) => { for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; horn(b.ivory, [[p[0] + k * 0.09 * s, p[1] + (0.09 - k * k * 0.05) * s, p[2] - 0.06], [p[0] + k * 0.19 * s, p[1] + (0.2 - k * k * 0.1) * s, p[2] - 0.17], [p[0] + k * 0.26 * s, p[1] + (0.24 - k * k * 0.12) * s, p[2] - 0.33]], 0.024 * s, body.rigid(on), '#1a2a2a', '#c8d08a', 16, 8); } };
      crest(at, 1.35, 'head'); sideH.forEach((x) => crest(x.p, 1.2, 'neck'));
      row(b.ivory, body, 26, (t) => [[0, 1.9, 0.2 - t * 2.1], [0, -1, 0]], (t) => 0.17 * (1 - t * 0.6), [0, 1, -0.5], 0.3, 0.3, '#12282c', '#a8c85a');
    },
  };
});

const manticore = creature('Manticore', () => {
  const at: V3 = [0, 1.2, 0.8];
  const frame = noTail(quadruped({ y: 0.92, front: 0.4, rear: -0.48, width: 0.18, chest: [0.25, 0.31, 0.35], belly: [0.2, 0.21, 0.48], hips: [0.2, 0.23, 0.27], legF: 1.15, legR: 1.1, feet: 'paw', neck: [0.21, 0.14], head: at, tail: [0.8, 0.04], nail: 0.065 }));
  const w: WingOptions = { root: [0.16, 1.18, 0.16], elbow: [0.58, 1.76, -0.06], tips: [[1.5, 2.05, -0.3], [1.5, 1.42, -0.5], [1.1, 0.98, -0.62]], end: [0.26, 1.02, -0.42], thick: 1 };
  const T: V3[] = [[0, 0.98, -0.7], [0, 1.02, -1.0], [0, 1.24, -1.22], [0, 1.56, -1.26], [0, 1.84, -1.12], [0, 1.98, -0.88]];
  return {
    frame, head: humanHead({ at, s: 1.42, brow: 1.8, jaw: 1.15, gaunt: 0.85, nose: 1.45, lips: 0.9, open: 0.04 }),
    extra: [...wingBones(frame, w), ...tailOf(frame, T, [0.085, 0.08, 0.075, 0.07, 0.065, 0.06], 4), ...T.slice(1).map((p, i) => ell(p, [0.1 - i * 0.006, 0.1 - i * 0.006, 0.085], i < 2 ? 'tail' : 'tailTip', 4, 0.012)), ell([0, 1.98, -0.8], [0.1, 0.105, 0.12], 'tailTip', 4, 0.02)],
    style: 'fur', headR: 0.33, gloss: 0.25, fine: [{ c: [0, 1.2, 0.94], r: 0.24, voxel: 0.42 }], eye: look('#c8a01a', '#ffe86a', { sclera: '#8a5a3a', irisR: 0.7, pupilR: 0.26, veins: 18 }), eyeGlow: 0.5, flesh: '#6a1e1a', nails: ['#120d0a', '#6a5a46'], glow: '#ff5a2a',
    tint: tints(wash('#b8785a', (v) => (v.z > 0.86 && v.y > 1.0 ? 0.55 : 0)), wash('#2a0e0a', (v) => (v.z < -0.72 && v.y > 0.8 ? 0.85 : 0)), scar([0.07, 1.36, 1.0], [0.11, 1.12, 1.02], 0.006, '#7a3a30')),
    parts: (b, body, q) => {
      const jw = body.rigid('jaw'), hd = body.rigid('head'), tt = body.rigid('tailTip');
      membrane(b.soft, body, w, '#5a1c16', 0.18);
      fur(b.soft, body, { d: 0.0215 * q, w: 0.014, a: '#2a0c06', z: '#a83a1a', lift: 0.32, on: (v) => v.z > 0.2 && v.z < 0.94 && v.y > 0.7 && v.reg[3] < 0.2 && v.reg[4] < 0.2 && !(v.z > 0.84 && v.y > 1.04 && v.y < 1.4 && Math.abs(v.x) < 0.17), len: (p) => (p[2] > 0.7 ? 0.22 : 0.28), flow: (p) => [p[0] * 1.6, p[1] > 1.3 ? 0.3 : -0.8, -0.8] });
      strands(b.soft, 90, (i, r) => { const a = -1.25 + (i / 89) * 2.5; return [Math.sin(a) * (0.09 + r * 0.03), 1.105 - 0.055 * Math.cos(a) - r * 0.02 + Math.abs(a) * 0.045, 0.88 + Math.cos(a) * (0.085 + r * 0.02)]; }, [0, -1, 0.14], 0.24, 0.009, '#2a0c06', '#a83a1a', jw, 6);
      for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 0.017; horn(b.ivory, [[x, 1.115, 1.035 - x * x * 4], [x, 1.088, 1.04 - x * x * 4]], 0.0085, hd, '#a89050', '#ece0b8', 4, 6); }
      horns(b, body, [[0.1, 1.42, 0.86], [0.17, 1.54, 0.8], [0.19, 1.66, 0.66]], 0.035, '#1a100c', '#7a5a42', 34);
      horn(b.ivory, [[0, 2.02, -0.74], [0, 2.02, -0.58], [0, 1.92, -0.46], [0, 1.78, -0.42]], 0.055, tt, '#3a1410', '#0c0806', 12, 12); const rd = rng(9); for (let i = 0; i < 14; i++) { const a = rd() * 6.28, y = rd(); horn(b.ivory, [[Math.cos(a) * 0.08, 1.98 + Math.sin(a) * 0.08, -0.9 + y * 0.14], [Math.cos(a) * 0.2, 1.98 + Math.sin(a) * 0.2, -0.95 + y * 0.2]], 0.014, tt, '#3a1410', '#c8a882', 6, 6); }
    },
  };
});

export const HORDE_F: Record<string, Build> = {
  v2_dientes_sable: smilodon, v2_anquilosaurio: ankylosaur, v2_tirano_rey: tyrant, v2_ave_terror: terrorBird, v2_perezoso_gigante: sloth,
  v2_quimera: chimera, v2_hormiga_soldado: soldierAnt, v2_centauro: centaur, v2_hidra: hydra, v2_manticora: manticore,
};
