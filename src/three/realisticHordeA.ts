import * as THREE from 'three';
import { Bufs, biped, faceHead, fur, horn, loincloth, muzzleHead, quadruped } from './realisticKit';
import {
  Build, WingOptions, X, ball, beakHead, blade, bone, both, box, bug, bugTips, cap, cape, coil, cracks, creature, crystal, ell, ember, flame, helmHead, hoop, horns,
  legless, limbs, look, membrane, moss, onHead, orbHead, pauldron, plumage, robe, row, shield, skullHead, spots, stripes, tailOf, tints, wash, weapon, wingBones, wrap,
} from './realisticGear';
import { C, v3 } from './realisticSculpts';
import { Prim, V3, castOnPrims, fbm3, mirrored, noise3, rng, smooth } from './sculptCore';

const troll = creature('Troll', () => {
  const at: V3 = [0, 1.74, 0.42];
  const frame = biped({ sh: 0.52, chest: [0.4, 0.34, 0.3], belly: [0.34, 0.31, 0.32], hips: [0.29, 0.17, 0.22], arm: 1.05, fore: 1.35, leg: 1.1, hand: 1.35, nail: 0.05, feet: 'plant', neck: [0.24, 0.17], head: at });
  return {
    frame, head: faceHead({ at, s: 1.38, gaunt: 0.3, jaw: 1.35, ears: 'long', nose: 'hook', brow: 1.7, fangs: 0.8, eyeR: 0.022 }), style: 'hide', gloss: 0.35, headR: 0.3,
    extra: [cap([0, 1.79, 0.68], [0, 1.6, 0.86], 0.05, 0.062, 'head', 0, 0.03), ...mirrored([ell([0.36, 1.83, -0.12], [0.16, 0.12, 0.16], 'torso', 2, 0.08), ell([0.16, 1.95, -0.02], 0.05, 'head', 2, 0.03), ell([0.24, 1.35, -0.2], 0.06, 'torso', 2, 0.03)])],
    eye: look('#c07a12', '#ffe27a', { pupilR: 0.2 }), eyeGlow: 0.3,
    tint: tints(moss('#4f7a2a', 1), spots('#7f9a62', 13, 0.28, 0.6), wash('#a8604a', (v) => (v.z > 0.76 ? 0.55 : 0))),
    parts: (b, body, q) => {
      both((s) => horn(b.ivory, [X(s, [0.07, 1.6, 0.62]), X(s, [0.105, 1.7, 0.69]), X(s, [0.1, 1.82, 0.68])], 0.022, body.rigid('jaw'), '#5a4326', '#d8caa0', 20, 10));
      fur(b.soft, body, { d: 0.026 * q, w: 0.011, a: '#22340f', z: '#7a9a3a', lift: 0.2, on: (v) => v.ny > -0.2 && ((v.y > 1.72 && v.z < 0.3 && Math.abs(v.x) < 0.5) || (v.y > 1.95 && v.z < 0.5)), len: () => 0.24, flow: (p) => [p[0] * 0.8, -1, -0.5] });
      loincloth(b.soft, body, { a: '#4a5a2a', z: '#1a2410', belt: '#6a5a3a', len: 0.42, wide: 0.06, n: 20 });
      weapon(b, body, 'club', { d: 0.07, k: 1.35, wood: '#5a4a30' });
      const rd = rng(3);
      for (let i = 0; i < 12; i++) { const p = body.cast([(rd() - 0.5) * 0.7, 2.6, -0.1 - rd() * 0.15], [0, -1, 0]); ball(b.ivory, [p.x, p.y + 0.02, p.z], [0.045, 0.025, 0.045], rd() > 0.5 ? '#a8502a' : '#c8a86a', body.skinAt(p.x, p.y, p.z)); }
    },
  };
});

const deathKnight = creature('DeathKnight', () => {
  const at: V3 = [0, 1.92, 0.12];
  const frame = biped({ sh: 0.45, chest: [0.33, 0.31, 0.24], belly: [0.23, 0.25, 0.18], hips: [0.24, 0.15, 0.18], arm: 0.9, fore: 0.95, leg: 0.95, hand: 0.95, nail: 0.02, feet: 'plant', neck: [0.13, 0.1], head: at });
  return {
    frame, head: helmHead({ at, s: 1.22, crest: true }), style: 'hide', eye: ember('#2a8aff', '#e8f8ff'), eyeGlow: 1.6, glow: '#4ab8ff', gloss: 0.4, headR: 0.02,
    tint: (v, out) => { if (v.reg[2] > 0.5 && v.y > 1.7) out.lerp(C('#4d545e').multiplyScalar(0.55 + 0.6 * v.ao), 0.8); },
    parts: (b, body) => {
      horns(b, body, [[0.13, 2.04, 0.12], [0.3, 2.12, 0.1], [0.36, 2.3, 0.14], [0.27, 2.46, 0.2]], 0.045, '#1a1c20', '#6d737c', 40);
      wrap(b.metal, body, frame, { y: [1.12, 1.76], col: '#4a515c', off: 0.03, rib: 0.012 });
      for (const y of [1.14, 1.26]) hoop(b.metal, [0, y, 0.01], [0.275, 0, 0], [0, 0, 0.225], 0.014, '#8a6a2a', body.rigid('torso'));
      ball(b.ivory, [0, 1.5, 0.27], [0.075, 0.08, 0.05], '#c9bc94', body.rigid('torso')); both((s) => ball(b.glow, [s * 0.028, 1.505, 0.315], [0.016, 0.017, 0.012], '#8ad8ff', body.rigid('torso')));
      pauldron(b, body, 0, { r: 0.23, col: '#4a515c', rim: '#8a6a2a', spikes: 3 }); limbs(b, body, 0, { col: '#3f4650', rim: '#8a6a2a', arm: 0.98, leg: 1 });
      cape(b.soft, body, { col: '#2a1420', sh: 0.44, y1: 0.28, tear: 0.3, collar: 0.22, wide: 1.35 });
      robe(b.soft, body, frame, { col: '#1e1a26', y1: 0.5, flare: 0.1, tear: 0.25, open: 0.5 });
      weapon(b, body, 'greatsword', { d: 0, k: 1.15, steel: '#6d7784', glow: '#4ab8ff' });
    },
  };
});

const naga = creature('Naga', () => {
  const at: V3 = [0, 1.92, 0.22];
  const frame = legless(biped({ sh: 0.37, chest: [0.27, 0.27, 0.21], belly: [0.18, 0.25, 0.15], hips: [0.22, 0.17, 0.19], arm: 0.68, fore: 0.75, leg: 1, hand: 0.92, nail: 0.06, feet: 'plant', neck: [0.11, 0.09], head: at, muscle: 0.8 }));
  return {
    frame, head: faceHead({ at, s: 1.12, gaunt: 0.5, jaw: 0.85, ears: 'none', nose: 'hollow', brow: 0.8, fangs: 2 }), style: 'scales', gloss: 0.5, headR: 0.24,
    extra: [...coil(0.235, 0.46), ...mirrored([ell([0.2, 1.98, 0.1], [0.17, 0.27, 0.035], 'head', 2, 0.05, [0.1, 0.25, 0.2])])],
    eye: look('#c8a01a', '#fff6a0', { pupil: 'slit', pupilR: 0.35, sclera: '#e0c23a' }), eyeGlow: 0.5, glow: '#3ad8a0',
    tint: tints(stripes('#0f3a34', 30, 0.75, (v) => (v.y < 1.1 ? 1 : 0.35)), wash('#d8b45a', (v) => v.reg[1] * (0.5 + 0.4 * Math.sin(v.y * 90)))),
    parts: (b, body) => {
      const gold = '#c8962e', hd = body.rigid('head'), t = body.rigid('torso');
      for (let i = -3; i <= 3; i++) blade(b.metal, [[i * 0.045, 2.09, 0.24 - Math.abs(i) * 0.015], [i * 0.075, 2.2 - Math.abs(i) * 0.02, 0.2], [i * 0.1, 2.34 - Math.abs(i) * 0.045, 0.14]], (k) => 0.024 * (1 - k) + 0.004, [0, 0, 1], 0.3, gold, '#ffe49a', hd);
      ball(b.glow, [0, 2.12, 0.29], 0.026, '#4affc0', hd);
      wrap(b.metal, body, frame, { y: [1.42, 1.64], col: gold, off: 0.02 }); wrap(b.metal, body, frame, { y: [0.98, 1.1], col: gold, off: 0.03 });
      for (let k = 0; k < 3; k++) for (let i = 0; i < 13; i++) { const a = -1.1 + i * 0.183, p = body.cast([Math.sin(a) * 0.4, 1.76 - k * 0.045 - 0.05 * Math.cos(a), 0.1 + Math.cos(a) * 0.6], [-Math.sin(a), 0, -Math.cos(a)]); ball(k === 1 ? b.wet : b.metal, [p.x * 1.03, p.y, p.z + 0.01], 0.018, k === 1 ? '#1fa88a' : gold, t); }
      limbs(b, body, -0.08, { col: gold, rim: '#ffe49a', arm: 0.72 });
      weapon(b, body, 'staff', { d: -0.08, wood: '#a87a28', glow: '#3affb8' });
    },
  };
});

const scorpion = creature('Scorpion', () => {
  const y = 0.52, { frame, tips } = bug({ y, thorax: [0.3, 0.15, 0.36], abdomen: { at: [0, y + 0.02, -0.5], r: [0.27, 0.16, 0.32] }, head: { at: [0, y + 0.02, 0.44], r: [0.17, 0.1, 0.13] }, kneeH: 0.86, leg: 1.05, legs: [[0.2, 0.42, 0.72, 0.85, true], [0.05, 0.08, 0.2, 1.0, true], [-0.1, -0.26, -0.4, 1.0, false], [-0.22, -0.6, -0.98, 0.9, false]] });
  const tail: V3[] = [[0, y + 0.05, -0.74], [0, 0.82, -1.06], [0, 1.24, -1.16], [0, 1.62, -0.98], [0, 1.82, -0.64], [0, 1.78, -0.32]];
  const seg = tail.slice(0, -1).flatMap((a, i): Prim[] => { const n = tail[i + 1], r = 0.125 - i * 0.012, on = i < 2 ? 'tail' : 'tailTip', m: V3 = [0, (a[1] + n[1]) / 2, (a[2] + n[2]) / 2]; return [ell(m, [r, r, r * 2.1], on, 0, 0.03, [-Math.atan2(n[1] - a[1], n[2] - a[2]), 0, 0])]; });
  frame.joints.tail = [0, y + 0.05, -0.7]; frame.joints.tailTip = [0, 1.24, -1.14];
  const claw = mirrored([cap([0.2, y - 0.02, 0.36], [0.52, y + 0.06, 0.66], 0.07, 0.075, 'arm_L'), cap([0.52, y + 0.06, 0.66], [0.46, y + 0.14, 0.95], 0.075, 0.085, 'arm_L'), ell([0.45, y + 0.17, 1.1], [0.155, 0.12, 0.2], 'arm_L', 2, 0.03), cap([0.53, y + 0.18, 1.2], [0.42, y + 0.2, 1.56], 0.075, 0.016, 'arm_L', 2, 0.03), cap([0.37, y + 0.16, 1.22], [0.36, y + 0.18, 1.52], 0.05, 0.012, 'arm_L', 2, 0.03)]);
  const eyes = [[0.045, 0.1, 0.5, 0.024, 0.2], [0.11, 0.06, 0.51, 0.016, 0.7]].flatMap(([x, dy, z, r, yaw]) => [1, -1].map((s) => ({ p: [s * x, y + dy, z] as V3, r, yaw: yaw * s })));
  return {
    frame, head: { prims: [], eyes, finish: () => undefined }, style: 'chitin', gloss: 0.9, extra: [...seg, ...claw, ell([0, 1.7, -0.2], [0.1, 0.12, 0.13], 'tailTip', 5, 0.03)], fine: [{ c: [0, y, 0.5], r: 0.25, voxel: 0.55 }],
    eye: ember('#ff7a1a', '#fff0a0'), eyeGlow: 1, glow: '#ff8a1a', tint: tints(cracks('#ff7a12', 7, 0.02, (v) => smooth(0.4, 0.7, fbm3(v.x * 3, v.y * 3, v.z * 3)) + (v.z < -0.8 ? 0.5 : 0)), wash('#8a3a12', (v) => v.reg[2] * 0.45)),
    parts: (b, body) => {
      bugTips(b, body, tips); horn(b.ivory, [[0, 1.68, -0.1], [0, 1.6, 0.06], [0, 1.42, 0.1]], 0.05, body.rigid('tailTip'), '#1a0e0a', '#ff9a3a', 8, 12);
      for (let i = 0; i < 7; i++) { const z = 0.32 - i * 0.16, p = body.cast([0, 1.1, z], [0, -1, 0]), w = 0.3 * (1 - Math.abs(i - 3) * 0.06); b.ivory.mesh(new THREE.SphereGeometry(1, 26, 10, 0, 6.283, 0, 1.5), new THREE.Matrix4().makeRotationX(-0.12).scale(v3([w, 0.07, 0.13])).setPosition(0, p.y - 0.025, z), C('#1d1a20'), body.skinAt(0, p.y, z)); }
      both((s) => { for (let i = 0; i < 5; i++) horn(b.ivory, [X(s, [0.6, y + 0.18, 1.0 + i * 0.06]), X(s, [0.66, y + 0.22, 1.02 + i * 0.06])], 0.014, body.rigid(bone(s, 'arm_L')), '#1a1210', '#8a4a22', 4, 7); });
    },
  };
});

const dragon = creature('Dragon', () => {
  const at: V3 = [0, 1.62, 0.98];
  const frame = quadruped({ y: 0.96, front: 0.42, rear: -0.48, width: 0.21, chest: [0.27, 0.32, 0.36], belly: [0.24, 0.23, 0.5], hips: [0.23, 0.25, 0.28], legF: 1.25, legR: 1.3, feet: 'paw', neck: [0.2, 0.125], head: at, tail: [1.15, 0.13], nail: 0.075 });
  const w: WingOptions = { root: [0.16, 1.22, 0.2], elbow: [0.62, 1.85, -0.1], tips: [[1.75, 2.15, -0.35], [1.7, 1.45, -0.6], [1.25, 0.95, -0.75]], end: [0.3, 1.05, -0.5], thick: 1.15 };
  return {
    frame, head: muzzleHead({ at, s: 1.25, skull: [0.12, 0.1, 0.14], L: 0.27, w: [0.08, 0.052], drop: 0.03, gape: 0.045, eye: { p: [0.074, 0.055, 0.075], r: 0.024, yaw: 0.6 }, brow: 1.5, teeth: { n: 13, len: 0.026, fang: 1.9 }, nose: 'slit' }),
    extra: wingBones(frame, w), style: 'scales', headR: 0.4, gloss: 0.35, glow: '#ff6a12', eye: look('#e87a10', '#fff2a0', { pupil: 'slit', pupilR: 0.3, sclera: '#f0a02a' }), eyeGlow: 1, fine: [{ c: [0, 1.62, 1.12], r: 0.32, voxel: 0.52 }],
    tint: cracks('#ff5a0c', 6, 0.028, (v) => Math.max(v.reg[1], smooth(0.55, 0.7, fbm3(v.x * 3, v.y * 3, v.z * 3)) * 0.8)),
    parts: (b, body) => {
      membrane(b.soft, body, w, '#6a1c12');
      horns(b, body, [[0.09, 1.76, 0.92], [0.16, 1.88, 0.76], [0.2, 1.95, 0.52], [0.17, 2.08, 0.34]], 0.05, '#1c1512', '#a88a62'); horns(b, body, [[0.14, 1.62, 0.92], [0.24, 1.64, 0.78], [0.29, 1.7, 0.64]], 0.03, '#1c1512', '#a88a62', 30);
      row(b.ivory, body, 24, (t) => (t < 0.35 ? [[0, 1.75 - t * 0.9, 0.2 - t * 0.3], [0, -0.35, 1]] : [[0, 1.6, 0.42 - (t - 0.35) * 3.2], [0, -1, 0]]), (t) => 0.2 * (1 - t * 0.65), [0, 1, -0.7], 0.32, 0.25, '#2a1410', '#c8763a');
    },
  };
});

const gryphon = creature('Gryphon', () => {
  const at: V3 = [0, 1.55, 0.72];
  const frame = quadruped({ y: 0.92, front: 0.36, rear: -0.44, width: 0.18, chest: [0.24, 0.31, 0.31], belly: [0.17, 0.18, 0.44], hips: [0.18, 0.2, 0.23], legF: 1.02, legR: 1.1, feet: 'paw', neck: [0.18, 0.12], head: at, tail: [0.95, 0.045], nail: 0.075 });
  const w: WingOptions = { root: [0.17, 1.14, 0.2], elbow: [0.6, 1.72, 0.02], tips: [[1.5, 2.12, -0.3]], end: [0.3, 1, -0.4], thick: 1 };
  return {
    frame, head: beakHead({ at, s: 1.35, L: 0.2, hook: 1.9, thick: 1.05, col: ['#2a2622', '#e0a52e'], brow: 1.5 }), extra: [...wingBones(frame, w), ell([0, 0.72, -1.55], [0.06, 0.06, 0.12], 'tailTip', 2, 0.03)], style: 'fur', eye: look('#e8a010', '#fff0a0', { pupilR: 0.32, sclera: '#f0b428' }), eyeGlow: 0.6, headR: 0.25,
    parts: (b, body, q) => {
      plumage(b.soft, body, w, '#3a4252', '#c8ccd4', 0.68, q, '#1a1e2a');
      fur(b.soft, body, { d: 0.026 * q, w: 0.02, a: '#8a8478', z: '#f2ece0', lift: 0.16, on: (v) => v.z > 0.22 && v.y > 0.72 && v.reg[3] < 0.2 && !(v.z > 0.83 && v.y > 1.5), len: (p) => (p[1] > 1.45 ? 0.07 : 0.14), flow: (p) => [p[0] * 0.5, -0.7, p[1] > 1.4 ? -1 : -0.25] });
      fur(b.soft, body, { d: 0.03 * q, w: 0.008, a: '#5a4020', z: '#c89a5a', lift: 0.2, on: (v) => v.z < 0.24 && v.reg[4] < 0.5 && v.y > 0.3, len: (p) => (p[2] < -1.4 ? 0.16 : 0.05), flow: () => [0, -0.5, -1] });
      both((s) => { for (let i = 0; i < 4; i++) blade(b.soft, [X(s, [0.06, 1.68, 0.66 - i * 0.03]), X(s, [0.1 + i * 0.02, 1.78, 0.52 - i * 0.05]), X(s, [0.13 + i * 0.03, 1.84 - i * 0.03, 0.36 - i * 0.05])], (t) => 0.026 * Math.sin(Math.PI * Math.min(0.96, 0.2 + t * 0.76)), [0, 1, 0.4], 0.14, '#4a5264', '#e8e6e0', body.rigid('head')); });
    },
  };
});

const boar = creature('Boar', () => {
  const at: V3 = [0, 1.82, 0.36];
  const frame = biped({ sh: 0.5, chest: [0.4, 0.33, 0.3], belly: [0.36, 0.31, 0.34], hips: [0.29, 0.17, 0.22], arm: 1.1, fore: 1.08, leg: 1.05, hand: 1, nail: 0.03, feet: 'hoof', neck: [0.25, 0.19], head: at });
  return {
    frame, head: muzzleHead({ at, s: 1.28, skull: [0.125, 0.11, 0.13], L: 0.2, w: [0.085, 0.062], drop: 0.05, gape: 0.02, eye: { p: [0.082, 0.05, 0.07], r: 0.018, yaw: 0.7 }, brow: 1.6, teeth: { n: 6, len: 0.015, fang: 1 }, nose: 'bull' }), style: 'hide', headR: 0.34, flesh: '#8a4a42',
    extra: onHead(at, 1.28, [ell([0.13, 0.12, -0.02], [0.03, 0.085, 0.06], 'head', 0, 0.02, [0.4, 0.3, -0.5])]), eye: look('#a8321a', '#ff9a4a', { sclera: '#5a1a10' }), eyeGlow: 0.35,
    tint: tints(wash('#b07a6a', (v) => v.reg[1] * 0.4), wash('#c23a22', (v) => (Math.abs(v.x) > 0.05 && Math.abs(Math.abs(v.x) - 0.12) < 0.03 && v.y > 1.2 && v.y < 1.6 && v.z > 0.1 ? 0.8 : 0))),
    parts: (b, body, q) => {
      both((s) => horn(b.ivory, [X(s, [0.075, 1.7, 0.56]), X(s, [0.17, 1.68, 0.67]), X(s, [0.21, 1.8, 0.75]), X(s, [0.17, 1.95, 0.74])], 0.034, body.rigid('jaw'), '#7a6440', '#efe4c0', 30));
      fur(b.soft, body, { d: 0.021 * q, w: 0.009, a: '#1c100a', z: '#7a4a2a', lift: 0.65, on: (v) => v.nz < 0.3 && v.y > 1.2 && v.z < 0.42 && Math.abs(v.x) < 0.2, len: (p) => (p[1] > 1.6 ? 0.2 : 0.13), flow: () => [0, 0.2, -1] });
      fur(b.soft, body, { d: 0.028 * q, w: 0.007, a: '#2a1a10', z: '#6a4426', on: (v) => v.reg[4] < 0.4 && v.reg[1] < 0.3 && v.y < 1.9 && !(v.z > 0.45 && v.y > 1.6), len: () => 0.055, flow: () => [0, -1, -0.2] });
      wrap(b.soft, body, frame, { y: [1.02, 1.16], col: '#4a2a18', off: 0.03 }); ball(b.metal, [0, 1.08, 0.4], [0.1, 0.1, 0.03], '#b8923a', body.rigid('torso'));
      loincloth(b.soft, body, { a: '#6a2a1a', z: '#2a100a', belt: '#4a2a18', len: 0.44 }); pauldron(b, body, 0.05, { r: 0.22, col: '#5a4a3a', rim: '#a88a4a', spikes: 3, only: 1 });
      limbs(b, body, 0.05, { col: '#4a2e1c', rim: '#a88a4a', arm: 1.12, buf: 'soft' }); weapon(b, body, 'axe', { d: 0.05, k: 1.25 });
    },
  };
});

const boneKing = creature('BoneKing', () => {
  const at: V3 = [0, 1.92, 0.16];
  const frame = biped({ sh: 0.4, chest: [0.2, 0.24, 0.14], belly: [0.075, 0.2, 0.07], hips: [0.17, 0.09, 0.11], arm: 0.42, fore: 0.5, leg: 0.46, hand: 1.02, nail: 0.05, feet: 'plant', neck: [0.055, 0.05], head: at, muscle: 0.5 });
  const ribs: Prim[] = [ell([0, 1.42, 0.09], [0.13, 0.17, 0.08], 'torso', 3, 0.03, undefined, true)];
  for (let i = 0; i < 7; i++) { const y = 1.68 - i * 0.07, w = 0.24 - Math.abs(i - 2) * 0.012; ribs.push(...mirrored([cap([0.02, y - 0.03, 0.2], [w, y + 0.01, 0.07], 0.016, 0.019, 'torso', 1, 0.01), cap([w, y + 0.01, 0.07], [0.05, y + 0.06, -0.17], 0.019, 0.017, 'torso', 1, 0.01)])); }
  for (let i = 0; i < 12; i++) ribs.push(ell([0, 1.8 - i * 0.075, -0.17 + Math.abs(i - 3) * 0.01], [0.035, 0.03, 0.05], 'torso', 2, 0.012));
  return {
    frame, head: skullHead({ at, s: 1.25, ember: 1.1 }), extra: ribs, style: 'bark', gloss: 0.12, headR: 0.32, glow: '#8a5aff', eye: ember('#8a4aff', '#f0e0ff'), eyeGlow: 2, flesh: '#17100e', nails: ['#5a4a34', '#cbbd94'],
    tint: wash('#4a3826', (v) => smooth(0.5, 0.75, fbm3(v.x * 8, v.y * 8, v.z * 8)) * 0.6),
    parts: (b, body) => {
      const hd = body.rigid('head');
      hoop(b.metal, [0, 2.05, 0.14], [0.155, 0, 0], [0, 0.02, 0.185], 0.022, '#c8962e', hd);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, s = Math.sin(a), c = Math.cos(a), h = i % 2 ? 0.1 : 0.17; blade(b.metal, [[s * 0.155, 2.05, 0.14 + c * 0.185], [s * 0.17, 2.05 + h * 0.6, 0.14 + c * 0.2], [s * 0.185, 2.05 + h, 0.14 + c * 0.215]], (t) => 0.034 * (1 - t) + 0.002, [s, 0, c], 0.25, '#c8962e', '#ffe08a', hd); if (i % 2 === 0) ball(b.glow, [s * 0.17, 2.06, 0.14 + c * 0.2], 0.015, '#a87aff', hd); }
      ball(b.glow, [0, 1.44, 0.02], [0.07, 0.09, 0.06], '#9a6aff', body.rigid('torso'));
      cape(b.soft, body, { col: '#4a1424', sh: 0.4, y1: 0.12, tear: 0.35, collar: 0.26, wide: 1.5 }); robe(b.soft, body, frame, { col: '#3a1220', y1: 0.35, flare: 0.16, tear: 0.4, open: 0.55 });
      pauldron(b, body, -0.05, { r: 0.19, col: '#a87a2a', rim: '#ffe08a', spikes: 2 }); limbs(b, body, -0.05, { col: '#8a6a2a', arm: 0.62, leg: 0.6 }); weapon(b, body, 'scythe', { d: -0.05, steel: '#7a828c', dir: [0, 0.75, 0.66] });
    },
  };
});

const vampire = creature('Vampire', () => {
  const at: V3 = [0, 1.87, 0.28];
  const frame = biped({ sh: 0.4, chest: [0.28, 0.27, 0.22], belly: [0.16, 0.23, 0.14], hips: [0.2, 0.13, 0.15], arm: 0.78, fore: 0.86, leg: 0.8, hand: 1.2, nail: 0.12, feet: 'digit', neck: [0.13, 0.1], head: at });
  const w: WingOptions = { root: [0.12, 1.66, -0.18], elbow: [0.5, 2.2, -0.34], tips: [[1.35, 2.45, -0.5], [1.42, 1.65, -0.6], [1.02, 1.05, -0.56]], end: [0.12, 1.2, -0.24] };
  return {
    frame, head: faceHead({ at, s: 1.2, gaunt: 0.8, jaw: 0.95, ears: 'bat', nose: 'hollow', brow: 1.3, fangs: 2.6 }), extra: wingBones(frame, w), style: 'hide', gloss: 0.25, eye: ember('#d01020', '#ffb0a0'), eyeGlow: 1.2, glow: '#ff2a3a', flesh: '#5a1a1e',
    tint: cracks('#6a1420', 9, 0.02, (v) => 0.5 * smooth(1.2, 1.7, v.y), 1),
    parts: (b, body, q) => {
      membrane(b.soft, body, w, '#4a1a20', 0.28);
      fur(b.soft, body, { d: 0.02 * q, w: 0.008, a: '#0c0a0c', z: '#4a424a', lift: 0.2, on: (v) => (v.y > 1.98 && v.z < 0.42 && Math.abs(v.x) < 0.14) || (v.y > 1.62 && v.y < 1.85 && v.z < 0.24 && Math.abs(v.x) < 0.32), len: (p) => (p[1] > 1.95 ? 0.3 : 0.12), flow: (p) => [p[0], -0.4, -1] });
      robe(b.soft, body, frame, { col: '#3a1018', y1: 0.42, flare: 0.1, tear: 0.4, open: 0.4 }); hoop(b.metal, [0, 1.02, 0], [0.235, 0, 0], [0, 0, 0.19], 0.024, '#a8862e', body.rigid('pelvis'));
      ball(b.glow, [0, 1.58, 0.225], [0.03, 0.038, 0.02], '#ff3a4a', body.rigid('torso'));
      both((s) => { b.metal.sweep({ pts: [v3([s * 0.17, 1.74, 0.13]), v3([s * 0.09, 1.65, 0.22]), v3([0, 1.61, 0.235])], segs: 6, rings: 30, r: () => 0.008, color: () => C('#c8a03a'), skin: body.rigid('torso') }); });
    },
  };
});

const yeti = creature('Yeti', (cfg) => {
  const at: V3 = [0, 1.76, 0.36];
  const frame = biped({ sh: 0.56, chest: [0.42, 0.35, 0.31], belly: [0.34, 0.3, 0.29], hips: [0.3, 0.18, 0.23], arm: 1.25, fore: 1.4, leg: 1.12, hand: 1.4, nail: 0.06, feet: 'plant', neck: [0.26, 0.2], head: at });
  return {
    frame, head: faceHead({ at, s: 1.42, gaunt: 0.2, jaw: 1.35, ears: 'none', nose: 'broad', brow: 1.8, fangs: 2 }), style: 'fur', headR: 0.28, eye: look('#2a9ad0', '#d8f8ff', { sclera: '#cfe6ee' }), eyeGlow: 0.5, glow: '#7adcff', flesh: '#3a3a4a',
    tint: wash('#4a5a78', (v) => (v.z > 0.42 && v.y > 1.55 ? 0.75 : v.reg[4] * 0.7 + v.reg[1] * 0.35)),
    parts: (b, body, q) => {
      fur(b.soft, body, { d: 0.021 * q, w: 0.013, a: cfg.materials.secondaryColor, z: cfg.materials.primaryColor, lift: 0.22, on: (v) => v.reg[4] < 0.5 && v.reg[3] < 0.2 && !(v.z > 0.43 && v.y > 1.56 && Math.abs(v.x) < 0.2) && !(v.z > 0.24 && v.y > 1.36 && v.y < 1.62 && Math.abs(v.x) < 0.24), len: (p) => (Math.abs(p[0]) > 0.6 ? 0.2 : p[1] > 1.8 ? 0.16 : 0.15), flow: (p) => [p[0] * 0.2, -1, -0.15] });
      horns(b, body, [[0.15, 1.92, 0.3], [0.34, 1.98, 0.26], [0.42, 2.12, 0.38], [0.34, 2.24, 0.5]], 0.06, '#2a3040', '#b8d8e8', 60);
      const rd = rng(7), t = body.rigid('torso');
      for (let i = 0; i < 9; i++) { const x = (rd() - 0.5) * 0.7, p = body.cast([x, 1.45 + rd() * 0.35, -1], [0, 0, 1]); crystal(b.glow, [p.x, p.y, p.z + 0.03], [x, 0.7, -0.9], 0.04 + rd() * 0.03, 0.22 + rd() * 0.2, '#8adcff', t, 1.1); }
    },
  };
});

const cobra = creature('Cobra', () => {
  const at: V3 = [0, 1.98, 0.26];
  const frame = biped({ sh: 0.41, chest: [0.29, 0.28, 0.22], belly: [0.21, 0.26, 0.17], hips: [0.22, 0.14, 0.17], arm: 0.8, fore: 0.86, leg: 0.88, hand: 1.02, nail: 0.06, feet: 'digit', neck: [0.13, 0.1], head: at });
  const hoodP = mirrored([ell([0.2, 1.97, 0.1], [0.19, 0.3, 0.04], 'head', 2, 0.05, [0.1, 0.25, 0.12]), ell([0.11, 2.12, 0.12], [0.13, 0.14, 0.045], 'head', 2, 0.05, [0, 0.2, 0])]);
  return {
    frame, head: muzzleHead({ at, s: 1.12, skull: [0.115, 0.08, 0.13], L: 0.16, w: [0.085, 0.055], drop: 0.03, gape: 0.045, eye: { p: [0.08, 0.045, 0.075], r: 0.022, yaw: 0.8 }, brow: 1.1, teeth: { n: 6, len: 0.016, fang: 3.4 }, nose: 'slit' }),
    extra: [...hoodP, ...tailOf(frame, [[0, 0.97, -0.14], [0, 0.6, -0.55], [0.1, 0.22, -0.95], [0.3, 0.08, -1.4]], [0.15, 0.11, 0.075, 0.015], 0)], style: 'scales', gloss: 0.5, headR: 0.26, eye: look('#c8c01a', '#f8ffb0', { pupil: 'slit', pupilR: 0.32, sclera: '#d8c02a' }), eyeGlow: 0.6, glow: '#c8ff3a',
    tint: tints(stripes('#101810', 34, 0.7, (v) => 1 - v.reg[1]), (v, out) => { if (v.z < 0.12 && v.y > 1.8 && v.y < 2.2) { const r = Math.hypot(Math.abs(v.x) - 0.2, (v.y - 1.99) * 0.8); out.lerp(C('#f0d86a'), (1 - smooth(0.05, 0.065, r)) * smooth(0.025, 0.035, r)); } }),
    parts: (b, body) => {
      const p = [[0, 1.93, 0.46], [0, 1.9, 0.6], [0.0, 1.86, 0.68]] as V3[]; both((s) => b.wet.sweep({ pts: [...p, [s * 0.03, 1.83, 0.75] as V3].map(v3), segs: 6, rings: 14, flat: 0.4, r: (t) => 0.012 * (1 - t * 0.7), color: () => C('#b02a3a'), skin: body.rigid('jaw') }));
      wrap(b.soft, body, frame, { y: [1.0, 1.12], col: '#7a2a3a', off: 0.028 }); robe(b.soft, body, frame, { col: '#8a2f3f', y1: 0.55, flare: 0.05, open: 0.75, tear: 0.1 });
      pauldron(b, body, -0.04, { r: 0.19, col: '#b8862e', rim: '#ffe49a', n: 4 }); limbs(b, body, -0.04, { col: '#b8862e', rim: '#ffe49a', arm: 0.86, leg: 0.8 });
      weapon(b, body, 'khopesh', { d: -0.04, k: 1.05, steel: '#c0a050', glow: '#a8ff2a' }); weapon(b, body, 'khopesh', { d: -0.04, k: 1.05, s: 1, steel: '#c0a050', glow: '#a8ff2a' });
    },
  };
});

const toad = creature('Toad', () => {
  const at: V3 = [0, 1.66, 0.34];
  const frame = biped({ sh: 0.46, chest: [0.4, 0.32, 0.32], belly: [0.43, 0.34, 0.42], hips: [0.33, 0.19, 0.27], arm: 0.92, fore: 1.02, leg: 1.2, hand: 1.25, nail: 0.0, feet: 'plant', neck: [0.3, 0.26], head: at });
  const E: V3 = [0.17, 0.15, 0.03];
  const face: Prim[] = [ell([0, 0.02, 0.02], [0.27, 0.15, 0.24], 'head', 0, 0.08), ell([0, -0.12, 0.04], [0.26, 0.1, 0.23], 'jaw', 1, 0.05), ell([0, -0.25, 0.05], [0.23, 0.13, 0.17], 'neck', 1, 0.07), ell([0, -0.06, 0.16], [0.3, 0.013, 0.16], 'jaw', 3, 0.006, undefined, true), ...mirrored([ell(E, 0.082, 'head', 0, 0.03), ell([0.03, 0.04, 0.25], [0.012, 0.01, 0.02], 'head', 3, 0.006, undefined, true)])];
  const o = orbHead({ at, s: 1.15, skull: [0.1, 0.1, 0.1], eye: { p: [0.18, 0.155, 0.055], r: 0.06, yaw: 0.55, open: 0.75 } });
  const warts: Prim[] = []; const rd = rng(5);
  for (let i = 0; i < 26; i++) { const a = 1.7 + rd() * 2.9, y = 1.15 + rd() * 0.65, p = castOnPrims(frame.prims.filter((q) => q.bone === 'torso'), [Math.sin(a), y, Math.cos(a)], [-Math.sin(a), 0, -Math.cos(a)]); if (Math.hypot(p[0], p[2]) < 0.6) warts.push(ell(p, 0.022 + rd() * 0.03, 'torso', 2, 0.02)); }
  return {
    frame, head: { ...o, prims: [...onHead(at, 1.15, []), ...face.map((q) => ({ ...q, a: [at[0] + q.a[0] * 1.15, at[1] + q.a[1] * 1.15, at[2] + q.a[2] * 1.15] as V3, ra: typeof q.ra === 'number' ? q.ra * 1.15 : (q.ra.map((r) => r * 1.15) as V3) })), ...o.prims] }, extra: warts, style: 'slick', gloss: 0.85, headR: 0.34, fine: [{ c: [0, 1.68, 0.5], r: 0.33, voxel: 0.6 }],
    eye: look('#d8a01a', '#ffe88a', { irisR: 0.86, pupilR: 0.42, sclera: '#d8a01a' }), glow: '#8affc0', nails: ['#2a3a1a', '#8a9a5a'],
    tint: tints(spots('#24401a', 7, 0.36, 0.85, (v) => 1 - v.reg[1]), wash('#d8c88a', (v) => v.reg[1] * 0.4)),
    parts: (b, body) => {
      b.wet.sweep({ pts: [[0.05, 1.59, 0.55], [0.08, 1.56, 0.68], [0.1, 1.4, 0.7], [0.11, 1.25, 0.66]].map((p) => v3(p as V3)), segs: 12, rings: 20, flat: 0.3, r: (t) => 0.05 + 0.02 * Math.sin(t * 3), color: (t) => C('#c84a5a').multiplyScalar(1 - t * 0.3), skin: body.rigid('jaw') });
      loincloth(b.soft, body, { a: '#4a5a22', z: '#18220a', belt: '#7a6a3a', len: 0.4, n: 24, wide: 0.05 });
      weapon(b, body, 'trident', { d: 0.01, steel: '#6a7a6a', dir: [0, 0.8, 0.6] }); shield(b, body, 0.01, 0.34, '#5a6a3a', '#a89a5a');
      for (const [x, z, r] of [[-0.2, -0.12, 0.09], [0.16, -0.18, 0.12], [0, -0.2, 0.07]]) { const p = body.cast([x, 2.5, z], [0, -1, 0]), k = body.rigid('torso'); b.soft.sweep({ pts: [p, v3([p.x, p.y + r * 1.6, p.z])], segs: 9, rings: 6, r: () => r * 0.28, color: () => C('#d8ceb0'), skin: k }); b.ivory.mesh(new THREE.SphereGeometry(r, 20, 10, 0, 6.283, 0, 1.6), new THREE.Matrix4().makeScale(1, 0.75, 1).setPosition(p.x, p.y + r * 1.5, p.z), C('#b0402a'), k); }
    },
  };
});

const cyclops = creature('Cyclops', () => {
  const at: V3 = [0, 1.9, 0.3], s = 1.4, base = faceHead({ at, s, gaunt: 0.1, jaw: 1.35, ears: 'long', nose: 'broad', brow: 1.2, fangs: 1.3 });
  const E: V3 = [0, 0.075, 0.135], er = 0.058;
  const frame = biped({ sh: 0.53, chest: [0.42, 0.34, 0.29], belly: [0.33, 0.27, 0.27], hips: [0.29, 0.17, 0.21], arm: 1.25, fore: 1.25, leg: 1.12, hand: 1.15, nail: 0.02, feet: 'plant', neck: [0.23, 0.18], head: at, muscle: 1.25 });
  // Tapa las dos cuencas y abre una sola en la frente
  const one: Prim[] = [ell([0, 0.075, 0.115], [0.13, 0.085, 0.085], 'head', 0, 0.03), cap([-0.08, 0.15, 0.155], [0.08, 0.15, 0.155], 0.03, 0.03, 'head', 2, 0.03), ell([0, 0.075, 0.2], [0.06, 0.05, 0.05], 'head', 0, 0.015, undefined, true), ell(E, er * 1.18, 'head', 0, 0.008), ell([0, 0.072, 0.19], [0.056, 0.03, 0.056], 'head', 3, 0.004, undefined, true)];
  return {
    frame, head: { ...base, prims: [...base.prims, ...one.map((q) => ({ ...q, a: q.a.map((v, i) => at[i] + v * s) as V3, b: q.b && (q.b.map((v, i) => at[i] + v * s) as V3), ra: typeof q.ra === 'number' ? q.ra * s : (q.ra.map((r) => r * s) as V3), rb: q.rb && q.rb * s, k: q.k * s }))], eyes: [{ p: E.map((v, i) => at[i] + v * s) as V3, r: er * s, yaw: 0 }] },
    style: 'hide', headR: 0.3, eye: look('#c86a12', '#ffd86a', { irisR: 0.55, pupilR: 0.32, sclera: '#e0d2b0', veins: 26 }), glow: '#ff8a2a', tint: tints(wash('#3a2418', (v) => smooth(0.55, 0.75, fbm3(v.x * 5, v.y * 5, v.z * 5)) * 0.5), wash('#9a4a34', (v) => (v.y > 1.8 && v.z > 0.6 ? 0.3 : 0))),
    parts: (b, body, q) => {
      horn(b.ivory, [[0, 2.17, 0.36], [0, 2.32, 0.38], [0, 2.45, 0.32]], 0.05, body.rigid('head'), '#3a2c20', '#cbb88e', 40);
      fur(b.soft, body, { d: 0.017 * q, w: 0.008, a: '#2a1408', z: '#a85a22', lift: 0.14, on: (v) => v.z > 0.36 && v.y < 1.79 && v.y > 1.62 && Math.abs(v.x) < 0.17, len: () => 0.24, flow: (p) => [p[0], -1, 0.12] });
      wrap(b.soft, body, frame, { y: [0.96, 1.5], a: [-0.75, 0.75], col: '#4a2c1a', off: 0.03 }); hoop(b.soft, [0, 1.06, 0.02], [0.35, 0, 0], [0, 0, 0.32], 0.035, '#33200f', body.rigid('torso')); box(b.metal, [0, 1.06, 0.36], [0.13, 0.11, 0.03], '#b08a3a', body.rigid('torso'));
      loincloth(b.soft, body, { a: '#4a2c1a', z: '#1c0f08', belt: '#33200f', len: 0.5, wide: 0.11 }); limbs(b, body, 0.08, { col: '#4d4a48', rim: '#b08a3a', arm: 1.3 });
      weapon(b, body, 'hammer', { d: 0.08, k: 1.35, glow: '#ff7a1a', steel: '#55565c' });
    },
  };
});

export const HORDE_A: Record<string, Build> = {
  v2_troll_rio: troll, v2_caballero_muerte: deathKnight, v2_naga_sacerdotisa: naga, v2_escorpion_obsidiana: scorpion, v2_dragon_magma: dragon, v2_grifo_tormenta: gryphon, v2_jabali_guerrero: boar,
  v2_rey_osario: boneKing, v2_vampiro_nocturno: vampire, v2_yeti_ancestral: yeti, v2_cobra_real: cobra, v2_sapo_pantano: toad, v2_ciclope_forjador: cyclops,
};
export type { Bufs };
