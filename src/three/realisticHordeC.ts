import * as THREE from 'three';
import { biped, faceHead, fur, horn, loincloth, muzzleHead, quadruped } from './realisticKit';
import {
  Build, WingOptions, X, ball, beakHead, blade, bone, both, bug, bugTips, cap, cape, cracks, creature, crystal, ell, ember, flame, hood, hoop, horns,
  limbs, look, membrane, moss, onHead, orbHead, pauldron, plumage, robe, row, skullHead, spots, stripes, tailOf, tentacles, tints, wash, weapon, wingBones, wrap,
} from './realisticGear';
import { C, v3 } from './realisticSculpts';
import { Prim, V3, castOnPrims, fbm3, mirrored, noise3, rng, smooth } from './sculptCore';

const rat = creature('Rat', () => {
  const at: V3 = [0, 1.72, 0.42];
  const frame = biped({ sh: 0.36, chest: [0.27, 0.27, 0.23], belly: [0.23, 0.25, 0.22], hips: [0.21, 0.14, 0.18], arm: 0.68, fore: 0.76, leg: 0.8, hand: 1.08, nail: 0.07, feet: 'digit', neck: [0.16, 0.11], head: at });
  return {
    frame, head: muzzleHead({ at, s: 1.12, skull: [0.1, 0.095, 0.125], L: 0.22, w: [0.066, 0.028], drop: 0.05, gape: 0.02, eye: { p: [0.07, 0.045, 0.075], r: 0.021, yaw: 0.8 }, brow: 0.7, teeth: { n: 5, len: 0.01, fang: 1 }, nose: 'wet' }),
    extra: [...onHead(at, 1.12, [ell([0.115, 0.12, -0.03], [0.075, 0.085, 0.014], 'head', 0, 0.015, [0.1, 0.35, -0.3]), ell([0.115, 0.12, -0.012], [0.055, 0.064, 0.016], 'head', 3, 0.01, [0.1, 0.35, -0.3], true)]), ...tailOf(frame, [[0, 0.95, -0.15], [0.05, 0.5, -0.5], [0.2, 0.16, -0.9], [0.55, 0.08, -1.25], [0.95, 0.1, -1.3]], [0.06, 0.045, 0.036, 0.025, 0.01], 4)],
    style: 'hide', headR: 0.33, eye: ember('#c81a1a', '#ff9a7a'), eyeGlow: 0.9, glow: '#a8ff3a', flesh: '#b87068', tint: tints(wash('#b8837a', (v) => v.reg[4] * 0.85), wash('#6a8a2a', (v) => 0.5 * smooth(0.6, 0.75, fbm3(v.x * 5, v.y * 5, v.z * 5)))),
    parts: (b, body, q) => {
      const jaw = body.rigid('head'), t = body.rigid('torso');
      both((s) => { blade(b.ivory, [X(s, [0.011, 1.62, 0.695]), X(s, [0.011, 1.57, 0.71]), X(s, [0.01, 1.52, 0.695])], (k) => 0.012 * (1 - k * 0.3), [0, 0, 1], 0.5, '#c8a04a', '#f0dc9a', jaw); for (let i = 0; i < 6; i++) b.soft.sweep({ pts: [v3([s * 0.035, 1.665, 0.66]), v3([s * 0.16, 1.68 + (i - 3) * 0.03, 0.68]), v3([s * 0.28, 1.66 + (i - 3) * 0.055, 0.62])], segs: 4, rings: 8, r: (k) => 0.0028 * (1 - k * 0.7), color: () => C('#d8d0c0'), skin: jaw }); });
      fur(b.soft, body, { d: 0.024 * q, w: 0.008, a: '#1e1814', z: '#8a7a68', lift: 0.3, on: (v) => v.reg[4] < 0.3 && v.reg[3] < 0.2 && v.reg[1] < 0.4 && v.y > 0.35 && !(v.z > 0.5 && v.y > 1.6) && !(Math.abs(v.x) > 0.1 && v.y > 1.76 && Math.abs(v.x) < 0.25), len: (p) => (p[2] < -0.05 ? 0.09 : 0.06), flow: () => [0, -1, -0.4] });
      hood(b.soft, body, [0, 1.72, 0.26], 1.0, '#3a3f22', 0.7); cape(b.soft, body, { col: '#3a3f22', sh: 0.34, y1: 0.5, tear: 0.5 }); wrap(b.soft, body, frame, { y: [1.02, 1.12], col: '#4a3018', off: 0.03 });
      for (let i = 0; i < 4; i++) { const a = -0.75 + i * 0.5, p: V3 = [Math.sin(a) * 0.3, 0.98, 0.04 + Math.cos(a) * 0.29]; b.glow.mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.1, 12), new THREE.Matrix4().setPosition(...p), C(i % 2 ? '#a8ff3a' : '#5ae0a0').multiplyScalar(0.8), t); b.soft.mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.04, 8), new THREE.Matrix4().setPosition(p[0], p[1] + 0.068, p[2]), C('#6a4a2a'), t); }
      robe(b.soft, body, frame, { col: '#4a4426', y1: 0.62, flare: 0.06, open: 0.6, tear: 0.35 });
      weapon(b, body, 'cleaver', { d: -0.09, k: 0.9, steel: '#6a6a58', glow: '#a8ff3a' }); weapon(b, body, 'cleaver', { d: -0.09, k: 0.9, s: 1, steel: '#6a6a58', glow: '#a8ff3a' });
    },
  };
});

const hedgehog = creature('Quill', () => {
  const at: V3 = [0, 0.66, 0.78];
  const frame = quadruped({ y: 0.7, front: 0.38, rear: -0.4, width: 0.24, chest: [0.38, 0.38, 0.36], belly: [0.42, 0.42, 0.5], hips: [0.36, 0.34, 0.32], legF: 1.15, legR: 1.15, feet: 'paw', neck: [0.24, 0.15], head: at, tail: [0.12, 0.05], nail: 0.09 });
  return {
    frame, head: muzzleHead({ at, s: 1.2, skull: [0.125, 0.11, 0.13], L: 0.19, w: [0.07, 0.026], drop: 0.01, gape: 0.03, eye: { p: [0.074, 0.045, 0.09], r: 0.021, yaw: 0.6 }, brow: 1.2, teeth: { n: 8, len: 0.016, fang: 2 }, nose: 'wet' }), extra: onHead(at, 1.2, [ell([0.11, 0.095, -0.01], [0.045, 0.045, 0.018], 'head', 0, 0.02, [0, 0.4, 0])]), style: 'hide', headR: 0.3,
    eye: look('#d8481a', '#ffc85a', { sclera: '#2a120a' }), eyeGlow: 0.7, glow: '#ff8a2a', tint: wash('#c8a888', (v) => v.reg[1] * 0.5),
    parts: (b, body, q) => {
      body.scatter(0.042 * q, 21, (v) => v.ny > -0.25 && v.y > 0.55 && v.z < 0.62 && (v.y > 0.8 || v.z < 0.45)).forEach(({ p }) => {
        const [x, y, z] = [p.x, p.y, p.z], r = noise3(x * 90, y * 90, z * 90), d = new THREE.Vector3(x * 1.3, (y - 0.62) * 1.1, z * 0.5 - 0.42).normalize(), L = (0.24 + 0.3 * smooth(0.75, 1.15, y)) * (0.75 + r * 0.6), o = v3([x, y, z]);
        b.ivory.sweep({ pts: [o.clone().addScaledVector(d, -0.03), o.clone().addScaledVector(d, L * 0.55), o.clone().addScaledVector(d, L).add(new THREE.Vector3(0, -0.02, 0))], segs: 5, rings: 7, r: (t) => 0.0125 * Math.pow(1 - t, 0.55) + 0.0008, color: (t) => C(t < 0.3 ? '#3a2a1e' : t < 0.55 ? '#d8c8a0' : t < 0.8 ? '#2a1a14' : '#ff9a4a'), skin: body.skinAt(x, y, z) });
      });
      fur(b.soft, body, { d: 0.026 * q, w: 0.006, a: '#5a4430', z: '#b89a78', on: (v) => v.y < 0.7 && v.reg[4] < 0.4 && v.z < 0.8, len: () => 0.06, flow: () => [0, -1, -0.5] });
    },
  };
});

const tengu = creature('Tengu', () => {
  const at: V3 = [0, 1.92, 0.2];
  const frame = biped({ sh: 0.39, chest: [0.26, 0.27, 0.2], belly: [0.18, 0.24, 0.16], hips: [0.2, 0.14, 0.16], arm: 0.66, fore: 0.68, leg: 0.66, hand: 1, nail: 0.09, feet: 'digit', neck: [0.11, 0.09], head: at, muscle: 0.8 });
  const w: WingOptions = { root: [0.12, 1.66, -0.2], elbow: [0.42, 2.0, -0.38], tips: [[1.12, 2.25, -0.52]], end: [0.1, 1.2, -0.3], thick: 0.9 };
  return {
    frame, head: beakHead({ at, s: 1.15, L: 0.34, hook: 1.1, thick: 0.85, eye: 0.03, col: ['#101014', '#4a4650'] }), extra: wingBones(frame, w), style: 'hide', headR: 0.24, eye: ember('#e82a2a', '#ffe0a0'), eyeGlow: 1.5, glow: '#ff4a3a', nails: ['#0c0c0e', '#4a4650'], tint: wash('#c88a2a', (v) => smooth(0.42, 0.3, v.y) * 0.7),
    parts: (b, body, q) => {
      plumage(b.soft, body, w, '#0c0e18', '#2a3050', 0.6, q, '#4a3a78');
      fur(b.soft, body, { d: 0.025 * q, w: 0.017, a: '#0a0c14', z: '#2e3452', lift: 0.18, on: (v) => v.y > 1.55 && v.reg[3] < 0.2 && !(v.z > 0.33 && v.y > 1.82) && Math.abs(v.x) < 0.75, len: (p) => (p[1] > 1.82 ? 0.07 : 0.12), flow: (p) => [p[0], -0.8, p[1] > 1.8 ? -1 : 0.1] });
      const hd = body.rigid('head'), t = body.rigid('torso');
      b.soft.mesh(new THREE.LatheGeometry([[0.001, 0.17], [0.09, 0.13], [0.22, 0.05], [0.42, -0.05], [0.4, -0.055], [0.2, 0.03], [0.08, 0.09]].map((p) => new THREE.Vector2(p[0], p[1])), 48), new THREE.Matrix4().makeRotationX(-0.06).setPosition(0, 2.02, 0.16), C('#a8874a'), hd);
      for (let i = 0; i < 12; i++) { const a = i * 0.5236; b.soft.sweep({ pts: [v3([Math.sin(a) * 0.02, 2.19, 0.16 + Math.cos(a) * 0.02]), v3([Math.sin(a) * 0.22, 2.075, 0.16 + Math.cos(a) * 0.22]), v3([Math.sin(a) * 0.42, 1.975, 0.16 + Math.cos(a) * 0.42])], segs: 5, rings: 8, r: () => 0.007, color: () => C('#5a4420'), skin: hd }); }
      wrap(b.soft, body, frame, { y: [1.04, 1.66], a: [0.16, 6.12], col: '#7a1c20', off: 0.03 }); robe(b.soft, body, frame, { col: '#7a1c20', y1: 0.36, flare: 0.16, open: 0.25, tear: 0.12 }); hoop(b.soft, [0, 1.08, 0.01], [0.24, 0, 0], [0, 0, 0.215], 0.04, '#d8b45a', t);
      for (let i = 0; i < 9; i++) { const a = -1 + i * 0.25, p = body.cast([Math.sin(a) * 0.45, 1.62 - 0.12 * Math.cos(a), Math.cos(a) * 0.8], [-Math.sin(a) * 0.45, 0, -Math.cos(a)]); ball(b.wet, [p.x, p.y, p.z + 0.03], 0.034, i === 4 ? '#c82a2a' : '#5a3218', t); }
      weapon(b, body, 'staff', { d: -0.06, k: 1.05, glow: '#ff5a4a', wood: '#3a2418', dir: [0, 0.8, 0.6] });
    },
  };
});

const mindflayer = creature('MindFlayer', () => {
  const at: V3 = [0, 1.92, 0.18];
  const frame = biped({ sh: 0.38, chest: [0.24, 0.26, 0.18], belly: [0.17, 0.24, 0.14], hips: [0.2, 0.14, 0.16], arm: 0.58, fore: 0.6, leg: 0.7, hand: 1.15, nail: 0.07, feet: 'plant', neck: [0.1, 0.09], head: at, muscle: 0.6 });
  return {
    frame, head: orbHead({ at, s: 1.12, skull: [0.135, 0.15, 0.16], eye: { p: [0.072, 0.02, 0.118], r: 0.03, yaw: 0.45, open: 0.55 }, snout: { L: 0.05, r: [0.09, 0.06], drop: 0.09 } }), extra: [ell([0, 2.12, 0.02], [0.13, 0.17, 0.2], 'head', 0, 0.06, [-0.5, 0, 0]), ...onHead(at, 1.12, [cap([0.03, 0.085, 0.15], [0.11, 0.1, 0.09], 0.022, 0.018, 'head', 2, 0.03), cap([0.05, 0.2, 0.1], [0.06, 0.3, -0.06], 0.018, 0.014, 'head', 2, 0.03)])],
    style: 'slick', gloss: 0.95, headR: 0.32, eye: ember('#e8e0ff', '#ffffff'), eyeGlow: 1.2, glow: '#b06aff', flesh: '#4a1a4a', tint: tints(cracks('#4a2a7a', 11, 0.03, (v) => (v.y > 1.95 ? 0.8 : 0.3), 0.8), spots('#c89ae8', 12, 0.2, 0.5, (v) => (v.y > 2 ? 1 : 0))),
    parts: (b, body) => {
      const hd = body.rigid('head'), jw = body.rigid('jaw');
      tentacles(b.wet, [-0.075, -0.025, 0.025, 0.075].map((x) => [x, 1.82 - Math.abs(x) * 0.2, 0.33] as V3), { len: 0.52, r: 0.036, dir: [0, -0.95, 0.28], a: '#8a6ab0', z: '#d8a0c8', skin: jw, curl: 0.16, seed: 6, segs: 11 });
      tentacles(b.wet, [-0.11, -0.05, 0, 0.05, 0.11].map((x) => [x, 1.98, -0.1] as V3), { len: 0.5, r: 0.032, dir: [0, -0.8, -0.35], a: '#6a4a90', z: '#a87ab8', skin: hd, curl: 0.2, seed: 9 });
      robe(b.soft, body, frame, { col: '#2a1a44', y1: 0.04, flare: 0.26, tear: 0.06, open: 0.12 }); robe(b.soft, body, frame, { col: '#4a2f72', y0: 1.08, y1: 0.22, flare: 0.2, open: 0.6 }); wrap(b.soft, body, frame, { y: [1.02, 1.7], col: '#2a1a44', off: 0.03 }); cape(b.soft, body, { col: '#1a1230', sh: 0.4, y1: 0.06, collar: 0.34, wide: 1.45, tear: 0.05 });
      hoop(b.metal, [0, 1.07, 0], [0.225, 0, 0], [0, 0, 0.19], 0.03, '#b8923a', body.rigid('torso')); wrap(b.metal, body, frame, { y: [1.6, 1.74], col: '#b8923a', off: 0.045 }); ball(b.glow, [0, 1.62, 0.25], [0.04, 0.05, 0.025], '#c07aff', body.rigid('torso'));
      pauldron(b, body, -0.07, { r: 0.18, col: '#3a2a5a', rim: '#b8923a', n: 3, spikes: 3 });
      both((s) => { const e = body.rigid(bone(s, 'elbow_L')); ball(b.glow, X(s, [0.98, 0.62, 0.2]), s > 0 ? 0.075 : 0.001, '#c88aff', e); if (s > 0) for (let i = 0; i < 3; i++) hoop(b.glow, [0.98, 0.62, 0.2], [0.12 * Math.cos(i), 0.12 * Math.sin(i), 0], [0, 0.06 * (i - 1), 0.11], 0.006, '#e0b8ff', e); });
      weapon(b, body, 'staff', { d: -0.07, wood: '#1f1830', glow: '#c07aff', dir: [0, 0.75, 0.66] });
    },
  };
});

const beetle = creature('Hercules', () => {
  const at: V3 = [0, 1.66, 0.36];
  const frame = biped({ sh: 0.53, chest: [0.42, 0.34, 0.3], belly: [0.3, 0.26, 0.26], hips: [0.27, 0.16, 0.21], arm: 1.05, fore: 1.25, leg: 1.05, hand: 1.05, nail: 0.06, feet: 'digit', neck: [0.22, 0.16], head: at });
  return {
    frame, head: orbHead({ at, s: 1.25, skull: [0.13, 0.1, 0.12], eye: { p: [0.115, 0.03, 0.06], r: 0.036, yaw: 0.9, open: 1 }, snout: { L: 0.09, r: [0.09, 0.06], drop: 0.05 } }), style: 'chitin', gloss: 1, headR: 0.25, eye: look('#ffb02a', '#fff0b0', { sclera: '#1a0f08', irisR: 0.92, pupilR: 0.08 }), eyeGlow: 0.7, glow: '#ffb02a',
    extra: [ell([0, 1.72, 0.1], [0.4, 0.22, 0.27], 'torso', 2, 0.05), ...mirrored([cap([0.3, 1.32, 0.1], [0.6, 1.14, 0.26], 0.05, 0.04, 'torso'), cap([0.6, 1.14, 0.26], [0.62, 0.92, 0.46], 0.04, 0.018, 'torso', 4)])],
    tint: tints(spots('#1a1408', 8, 0.32, 0.8, (v) => (v.z < 0 ? 1 : 0.2)), wash('#d8a83a', (v) => v.reg[1] * 0.35)),
    parts: (b, body) => {
      const hd = body.rigid('head'), t = body.rigid('torso');
      horn(b.ivory, [[0, 1.86, 0.32], [0, 2.18, 0.5], [0, 2.34, 0.92], [0, 2.2, 1.3]], 0.085, t, '#1a120c', '#5a3a1c', 40, 16); horn(b.ivory, [[0, 1.66, 0.56], [0, 1.68, 0.8], [0, 1.84, 1.04], [0, 2.06, 1.1]], 0.06, hd, '#1a120c', '#5a3a1c', 30, 14);
      for (const [y, z, d] of [[2.27, 0.68, -1], [2.31, 0.95, -1], [1.75, 0.88, 1]]) horn(b.ivory, [[0, y, z], [0, y + d * 0.07, z + 0.03], [0, y + d * 0.13, z + 0.07]], 0.03, d < 0 ? t : hd, '#1a120c', '#5a3a1c', 6, 8);
      both((s) => { // élitros
        const m = new THREE.Matrix4().compose(v3([s * 0.17, 1.36, -0.24]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, s * 0.12, s * 0.1)), v3([0.25, 0.58, 0.24]));
        b.ivory.mesh(new THREE.SphereGeometry(1, 34, 20, Math.PI, Math.PI), m, C('#7a7a22'), t); for (let i = 0; i < 7; i++) { const a = (i * 2.4) % 1.6 + 0.8, h = -0.7 + i * 0.22; ball(b.ivory, v3([Math.cos(a) * Math.sqrt(1 - h * h) * 0.99 * -1, h, -Math.sin(a) * Math.sqrt(1 - h * h) * 0.99]).applyMatrix4(m).toArray() as V3, [0.035, 0.045, 0.02], '#1a1408', t); }
        horn(b.ivory, [X(s, [0.05, 1.56, 0.55]), X(s, [0.12, 1.5, 0.64]), X(s, [0.04, 1.47, 0.7])], 0.024, body.rigid('jaw'), '#1a120c', '#8a6a3a', 6);
      });
      pauldron(b, body, 0.08, { r: 0.24, col: '#6a6a20', rim: '#1a120c', buf: 'ivory', spikes: 2 });
    },
  };
});

const wendigo = creature('Wendigo', () => {
  const at: V3 = [0, 1.9, 0.38];
  const frame = biped({ sh: 0.4, chest: [0.25, 0.28, 0.19], belly: [0.11, 0.23, 0.11], hips: [0.18, 0.12, 0.14], arm: 0.58, fore: 0.68, leg: 0.66, hand: 1.45, nail: 0.18, feet: 'hoof', neck: [0.12, 0.09], head: at, muscle: 0.8 });
  const ribs = mirrored([0, 1, 2, 3, 4].map((i) => cap([0.06, 1.54 - i * 0.065, 0.19 - i * 0.012], [0.22 - i * 0.012, 1.56 - i * 0.065, 0.06], 0.013, 0.015, 'torso', 1, 0.018)));
  return {
    frame, head: skullHead({ at, s: 1.25, L: 0.22, ember: 1.1, teeth: 7 }), extra: ribs, style: 'hide', headR: 0.36, eye: ember('#ff3a1a', '#ffe0a0'), eyeGlow: 2.2, glow: '#ff4a2a', flesh: '#1a0d0a', nails: ['#14100c', '#7a6a4c'], tint: tints(wash('#2a1c18', (v) => (v.reg[1] > 0.5 ? 0 : 0.3 * noise3(v.x * 20, v.y * 20, v.z * 20))), wash('#7a1a10', (v) => (v.y < 1 && Math.abs(v.x) > 0.8 ? 0.55 : 0))),
    parts: (b, body, q) => {
      both((s) => { const hd = body.rigid('head'), k = (p: V3[], r: number) => horn(b.ivory, p.map((x) => X(s, x)), r, hd, '#3a2c20', '#b8a888', 24, 10); k([[0.08, 2.06, 0.32], [0.26, 2.24, 0.16], [0.46, 2.5, 0.16], [0.42, 2.82, 0.32]], 0.042); k([[0.2, 2.17, 0.21], [0.26, 2.3, 0.38], [0.22, 2.46, 0.5]], 0.028); k([[0.36, 2.36, 0.15], [0.54, 2.44, 0.2], [0.66, 2.62, 0.28]], 0.028); k([[0.45, 2.54, 0.17], [0.38, 2.7, 0.05], [0.42, 2.86, 0.0]], 0.024); k([[0.45, 2.66, 0.23], [0.58, 2.78, 0.3], [0.62, 2.9, 0.38]], 0.02); });
      fur(b.soft, body, { d: 0.022 * q, w: 0.01, a: '#0e0a08', z: '#4a3c30', lift: 0.35, on: (v) => (v.y > 1.5 && v.y < 1.92 && v.z < 0.24 && Math.abs(v.x) < 0.5) || (v.y < 1.02 && v.y > 0.5 && Math.abs(v.x) < 0.4), len: (p) => (p[1] > 1.4 ? 0.27 : 0.13), flow: (p) => [p[0] * 0.4, -1, -0.3] });
      hoop(b.soft, [0, 1.68, 0.06], [0.2, 0, 0], [0, -0.1, 0.18], 0.012, '#3a2a1a', body.rigid('torso')); for (let i = -2; i <= 2; i++) { ball(b.ivory, [i * 0.06, 1.575 + Math.abs(i) * 0.014, 0.25], [0.026, 0.028, 0.026], '#cbbd9a', body.rigid('torso')); }
    },
  };
});

const mammoth = creature('Mammoth', () => {
  const at: V3 = [0, 1.42, 0.86];
  const frame = quadruped({ y: 1.15, front: 0.42, rear: -0.5, width: 0.25, chest: [0.4, 0.48, 0.42], belly: [0.38, 0.4, 0.52], hips: [0.35, 0.37, 0.34], legF: 1.9, legR: 1.85, feet: 'pillar', neck: [0.32, 0.24], head: at, tail: [0.45, 0.045], nail: 0 });
  const trunk: V3[] = [[0, 1.36, 1.05], [0, 1.0, 1.2], [0, 0.66, 1.2], [0, 0.4, 1.28], [0, 0.34, 1.46]], tr = [0.13, 0.095, 0.072, 0.055, 0.042];
  const base = orbHead({ at, s: 1.5, skull: [0.17, 0.185, 0.17], eye: { p: [0.145, 0.03, 0.09], r: 0.021, yaw: 0.95, open: 0.65 } });
  return {
    frame, head: base, extra: [ell([0, 1.72, 0.78], [0.18, 0.15, 0.17], 'head', 0, 0.09), ...trunk.slice(0, -1).map((a, i) => cap(a, trunk[i + 1], tr[i], tr[i + 1], i < 2 ? 'head' : 'jaw', 0, 0.03)), ...mirrored([ell([0.33, 1.42, 0.72], [0.045, 0.2, 0.15], 'head', 0, 0.03, [0, -0.6, 0.25]), cap([0.14, 1.24, 1.0], [0.18, 1.1, 1.12], 0.08, 0.07, 'head', 0, 0.05)])], style: 'fur', headR: 0.34,
    eye: look('#c87a2a', '#ffd88a', { sclera: '#3a2010' }), eyeGlow: 0.35, glow: '#8ad8ff', tint: stripes('#2a1a10', 60, 0.45, (v) => (v.z > 1.02 ? 1 : 0), 'y'),
    parts: (b, body, q) => {
      both((s) => { const hd = body.rigid('head'); horn(b.ivory, [[0.18, 1.12, 1.1], [0.34, 0.78, 1.4], [0.42, 0.72, 1.78], [0.3, 1.0, 2.06], [0.14, 1.26, 2.08]].map((p) => X(s, p as V3)), 0.082, hd, '#a08a5c', '#f2e8cc', 50, 16); hoop(b.metal, X(s, [0.29, 0.87, 1.32]), [0.075, 0, -0.02], [0, 0.062, 0.05], 0.016, '#b8903a', hd); });
      fur(b.soft, body, { d: 0.029 * q, w: 0.016, a: '#24140a', z: '#9a5e30', lift: 0.16, on: (v) => v.z < 0.98 && v.y > 0.3 && v.reg[3] < 0.2 && !(v.z > 0.9 && v.y < 1.55), len: (p) => (p[1] < 0.95 && Math.abs(p[0]) > 0.15 ? 0.27 : p[1] > 1.6 ? 0.16 : 0.2), flow: () => [0, -1, -0.12] });
      const t = body.rigid('torso'); // manta y torreta de guerra
      for (const [w, c, h] of [[0.34, '#7a1f1a', 0], [0.26, '#c8963a', 0.012], [0.22, '#7a1f1a', 0.02]] as Array<[number, string, number]>) b.soft.sweep({ pts: Array.from({ length: 17 }, (_, k) => { const a = -1.5 + k * 0.1875; return body.cast([Math.sin(a) * 1.4, 1.15 + Math.cos(a) * 1.4, -0.05], [-Math.sin(a), -Math.cos(a), 0]).add(new THREE.Vector3(Math.sin(a) * (0.05 + h), Math.cos(a) * (0.05 + h), 0)); }), segs: 12, rings: 36, flat: 0.08, up: v3([0, 1, 0]), r: () => w, color: () => C(c), skin: t });
    },
  };
});

const moth = creature('Moth', () => {
  const at: V3 = [0, 1.88, 0.22];
  const frame = biped({ sh: 0.36, chest: [0.25, 0.27, 0.21], belly: [0.18, 0.24, 0.17], hips: [0.19, 0.14, 0.17], arm: 0.52, fore: 0.56, leg: 0.56, hand: 0.95, nail: 0.07, feet: 'digit', neck: [0.13, 0.11], head: at, muscle: 0.6 });
  const wing = (s: number, pts: Array<[number, number]>, z: number) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); for (let i = 0; i < pts.length; i += 3) sh.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); const g = new THREE.ShapeGeometry(sh, 26); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, s * (0.1 + x), 1.55 + y, z - 0.18 - x * 0.22 + 0.06 * Math.sin(x * 5)); } if (s < 0 && g.index) { const ix = g.index.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } g.computeVertexNormals(); return g; };
  return {
    frame, head: orbHead({ at, s: 1.15, skull: [0.115, 0.1, 0.105], eye: { p: [0.098, 0.03, 0.055], r: 0.054, yaw: 0.75, open: 1 }, snout: { L: 0.04, r: [0.06, 0.035], drop: 0.05 } }), extra: tailOf(frame, [[0, 0.98, -0.12], [0, 0.85, -0.42], [0, 0.6, -0.68]], [0.17, 0.15, 0.04], 1), style: 'hide', headR: 0.25,
    eye: look('#7a1aff', '#ff9aff', { sclera: '#1a0a2a', irisR: 0.95, pupilR: 0.12 }), eyeGlow: 0.9, glow: '#c86aff', tint: stripes('#4a3a2a', 30, 0.5, (v) => (v.z < -0.2 ? 1 : 0)),
    parts: (b, body, q) => {
      Object.assign(frame.joints, { wing_L: [0.1, 1.55, -0.16], wing_R: [-0.1, 1.55, -0.16] });
      const I = new THREE.Matrix4();
      both((s) => {
        const sk = body.rigid(bone(s, 'wing_L')), up: Array<[number, number]> = [[0.3, 0.55], [0.9, 1.0], [1.5, 0.86], [1.42, 0.5], [1.2, 0.1], [0.95, -0.18], [0.6, -0.1], [0.25, -0.05], [0, 0]], lo: Array<[number, number]> = [[0.4, -0.05], [0.8, -0.1], [0.95, -0.35], [0.95, -0.75], [0.62, -1.05], [0.45, -1.1], [0.35, -0.9], [0.1, -0.4], [0, 0]];
        b.soft.mesh(wing(s, up, 0), I, C('#8a7258'), sk); b.soft.mesh(wing(s, lo, -0.05), I, C('#6a4a5a'), sk);
        for (const [f, d, c] of [[0.86, 0.008, '#c8b08a'], [0.7, 0.016, '#7a5c48']] as Array<[number, number, string]>) for (const [p, z] of [[up, 0], [lo, -0.05]] as Array<[Array<[number, number]>, number]>) for (const k of [1, -1]) b.soft.mesh(wing(s, p.map(([x, y]) => [x * f + 0.06, y * f] as [number, number]), z + d * k), I, C(c), sk);
        for (const [x, y, r] of [[1.02, 0.48, 0.15], [0.62, -0.62, 0.12]]) for (const k of [1, -1]) for (const [f, c, g] of [[1, '#1a0f1a', 0], [0.72, '#e8a83a', 0], [0.42, '#c86aff', 1]] as Array<[number, string, number]>) (g ? b.glow : b.soft).mesh(new THREE.CircleGeometry(r * f, 28).rotateY(k > 0 ? 0 : Math.PI), new THREE.Matrix4().makeRotationY(s * 0.2).setPosition(s * (0.1 + x), 1.55 + y, -0.18 - x * 0.22 + 0.06 * Math.sin(x * 5) + (y < 0 ? -0.05 : 0) + k * (0.034 + (1 - f) * 0.02)), C(c), sk);
        const hd = body.rigid('head'), A = [[0.05, 1.98, 0.26], [0.16, 2.16, 0.34], [0.34, 2.28, 0.3], [0.5, 2.26, 0.2]].map((p) => v3(X(s, p as V3))), cv = new THREE.CatmullRomCurve3(A);
        b.soft.sweep({ pts: A, segs: 6, rings: 20, r: (t) => 0.011 * (1 - t * 0.7), color: () => C('#c8b08a'), skin: hd }); for (let i = 2; i < 26; i++) for (const k of [1, -1]) { const p = cv.getPoint(i / 26), L = 0.09 * Math.sin((i / 26) * 3); b.soft.sweep({ pts: [p, p.clone().add(new THREE.Vector3(s * L * 0.5, k * L, 0))], segs: 4, rings: 3, r: (t) => 0.005 * (1 - t * 0.7), color: () => C('#c8b08a'), skin: hd }); }
      });
      fur(b.soft, body, { d: 0.021 * q, w: 0.012, a: '#a8967a', z: '#f4ead6', lift: 0.5, on: (v) => v.y > 1.5 && v.y < 1.83 && Math.abs(v.x) < 0.42, len: () => 0.17, flow: (p) => [p[0], -0.7, p[2]] });
      fur(b.soft, body, { d: 0.027 * q, w: 0.008, a: '#6a5844', z: '#b8a484', lift: 0.3, on: (v) => v.reg[4] < 0.4 && (v.y < 1.5 || v.y > 1.95) && v.y > 0.4 && Math.abs(v.x) < 0.9, len: () => 0.06, flow: () => [0, -1, -0.2] });
    },
  };
});

const basilisk = creature('Basilisk', () => {
  const at: V3 = [0, 0.86, 1.06];
  const frame = quadruped({ y: 0.6, front: 0.5, rear: -0.5, width: 0.3, chest: [0.32, 0.25, 0.36], belly: [0.34, 0.24, 0.52], hips: [0.29, 0.22, 0.28], legF: 1.2, legR: 1.2, feet: 'paw', neck: [0.2, 0.14], head: at, tail: [1.5, 0.19], nail: 0.08 });
  return {
    frame, head: muzzleHead({ at, s: 1.4, skull: [0.135, 0.09, 0.14], L: 0.25, w: [0.1, 0.075], drop: 0.03, gape: 0.06, eye: { p: [0.09, 0.055, 0.07], r: 0.028, yaw: 0.75 }, brow: 1.7, teeth: { n: 14, len: 0.025, fang: 1.7 }, nose: 'slit' }), style: 'scales', gloss: 0.3, headR: 0.4,
    eye: look('#5aff6a', '#f0ffc0', { pupil: 'slit', pupilR: 0.28, sclera: '#1f8a3a' }), eyeGlow: 1.6, glow: '#6aff7a', extra: mirrored([-0.02, -0.24].map((z) => cap([0.3, 0.56, z], [0.5, 0.36, z + 0.05], 0.075, 0.055, 'torso')).concat([-0.02, -0.24].flatMap((z) => [cap([0.5, 0.36, z + 0.05], [0.52, 0.06, z + 0.1], 0.052, 0.045, 'torso'), ell([0.53, 0.045, z + 0.15], [0.07, 0.04, 0.1], 'torso', 4)]))),
    tint: tints(stripes('#1a2a2c', 17, 0.7), wash('#8a8a86', (v) => 0.7 * smooth(0.55, 0.65, fbm3(v.x * 3.5, v.y * 3.5, v.z * 3.5)))),
    parts: (b, body) => {
      row(b.ivory, body, 30, (t) => [[0, 1.6, 0.85 - t * 2.35], [0, -1, 0]], (t) => 0.34 * Math.sin(Math.PI * (0.18 + t * 0.78)), [0, 1, -0.35], 0.24, 0.22, '#1f3a38', '#7ad8a0');
      both((s) => { for (let i = 0; i < 5; i++) horn(b.ivory, [X(s, [0.12 + i * 0.012, 0.98 - i * 0.04, 0.96]), X(s, [0.22 + i * 0.025, 1.08 - i * 0.075, 0.84]), X(s, [0.27 + i * 0.03, 1.15 - i * 0.1, 0.68])], 0.03, body.rigid('head'), '#1a2a2a', '#b8c8a0', 20, 9); row(b.ivory, body, 14, (t) => [[s * 1.1, 0.62, 0.55 - t * 1.2], [-s, 0, 0]], () => 0.13, [s, 0.35, -0.5], 0.3, 0.4, '#1f3a38', '#a8c89a'); });
      const rd = rng(8); for (let i = 0; i < 9; i++) { const x = (rd() - 0.5) * 0.4, z = 0.4 - rd() * 1.0, p = body.cast([x, 1.5, z], [0, -1, 0]); crystal(b.glow, [p.x, p.y - 0.02, p.z], [x * 2, 1, -0.3], 0.025, 0.14, '#7aff9a', body.skinAt(p.x, p.y, p.z), 0.9); }
    },
  };
});

const myconid = creature('Myconid', () => {
  const at: V3 = [0, 1.76, 0.24];
  const frame = biped({ sh: 0.46, chest: [0.33, 0.33, 0.28], belly: [0.34, 0.3, 0.3], hips: [0.31, 0.2, 0.26], arm: 0.88, fore: 1.25, leg: 1.35, hand: 1.3, nail: 0, feet: 'root', neck: [0.25, 0.22], head: at, muscle: 0.6 });
  return {
    frame, head: faceHead({ at, s: 1.35, gaunt: 0.5, jaw: 1.15, ears: 'none', nose: 'broad', brow: 1.2, fangs: 0.3 }), style: 'bark', gloss: 0.25, headR: 0.25, eye: ember('#3ae8c8', '#f0fff8'), eyeGlow: 1.8, glow: '#4affd8', flesh: '#2a3a3a', nails: ['#5a4a3a', '#a8987a'], tint: tints(spots('#4affd8', 11, 0.13, 0.9, (v) => smooth(0.45, 0.6, noise3(v.x * 3, v.y * 3, v.z * 3)), 1.2), wash('#a87a8a', (v) => 0.4 * smooth(1.2, 0.2, v.y))),
    parts: (b, body) => {
      const hd = body.rigid('head'), t = body.rigid('torso');
      const shroom = (p: V3, R: number, H: number, sk: typeof hd, tilt: V3, stem = 0) => {
        const M = new THREE.Matrix4().compose(v3(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...tilt)), new THREE.Vector3(1, 1, 1)), pf: Array<[number, number]> = [[0.001, H], [R * 0.35, H * 0.96], [R * 0.7, H * 0.72], [R * 0.93, H * 0.35], [R, H * 0.05], [R * 0.95, -H * 0.05]];
        if (stem) b.soft.sweep({ pts: [v3([0, -stem, 0]).applyMatrix4(M), v3([0, 0.02, 0]).applyMatrix4(M)], segs: 10, rings: 8, r: (k) => R * (0.3 - 0.08 * k), color: () => C('#d8cbb8'), skin: sk });
        b.wet.mesh(new THREE.LatheGeometry(pf.map((q) => new THREE.Vector2(...q)), 48), M, C('#7a2a5a'), sk); b.soft.mesh(new THREE.LatheGeometry([[R * 0.96, -H * 0.04], [R * 0.2, H * 0.12], [0.001, H * 0.12]].map((q) => new THREE.Vector2(q[0], q[1])), 48), M, C('#e0c8c0'), sk);
        for (let i = 0; i < Math.round(26 * Math.min(1, R * 2)); i++) { const a = (i / Math.round(26 * Math.min(1, R * 2))) * 6.283; b.soft.sweep({ pts: [v3([Math.sin(a) * R * 0.2, H * 0.1, Math.cos(a) * R * 0.2]).applyMatrix4(M), v3([Math.sin(a) * R * 0.94, -H * 0.05, Math.cos(a) * R * 0.94]).applyMatrix4(M)], segs: 4, rings: 5, r: () => 0.006, color: () => C('#a8848a'), skin: sk }); }
        const rd = rng(Math.round(R * 1000)); for (let i = 0; i < 16; i++) { const a = rd() * 6.28, k = 0.15 + rd() * 0.72, h = H * Math.sqrt(1 - k * k) * 0.985; ball(i % 3 ? b.soft : b.glow, v3([Math.sin(a) * R * k, h, Math.cos(a) * R * k]).applyMatrix4(M).toArray() as V3, [R * 0.09, R * 0.035 + 0.006, R * 0.09], i % 3 ? '#f0d8d0' : '#4affd8', sk); }
      };
      shroom([0, 1.98, 0.16], 0.56, 0.38, hd, [-0.1, 0, 0.05]);
      for (const [x, y, z, R, rz, rx] of [[0.4, 1.86, -0.08, 0.15, -0.5, -0.2], [0.5, 1.8, 0.1, 0.1, -0.8, 0.2], [-0.42, 1.84, 0, 0.17, 0.6, 0], [-0.22, 1.6, -0.34, 0.14, 0.5, -1.0], [0.16, 1.42, -0.36, 0.17, -0.3, -1.2], [-0.05, 1.22, -0.36, 0.1, 0, -1.3]]) shroom([x, y, z], R, R * 0.75, t, [rx, 0, rz], 0.12);
      tentacles(b.soft, Array.from({ length: 18 }, (_, i) => { const a = i * 0.349; return [Math.sin(a) * 0.3, 1.04, 0.02 + Math.cos(a) * 0.29] as V3; }), { len: 0.42, r: 0.014, dir: [0, -1, 0], a: '#8a7a6a', z: '#4affd8', skin: body.rigid('pelvis'), curl: 0.08, segs: 5 });
      weapon(b, body, 'club', { d: 0.01, k: 1.15, wood: '#6a5a6a' });
    },
  };
});

const ape = creature('Ape', () => {
  const at: V3 = [0, 1.78, 0.38];
  const frame = biped({ sh: 0.57, chest: [0.44, 0.35, 0.31], belly: [0.32, 0.27, 0.27], hips: [0.28, 0.17, 0.22], arm: 1.25, fore: 1.4, leg: 1.02, hand: 1.3, nail: 0.02, feet: 'plant', neck: [0.25, 0.2], head: at, muscle: 1.2 });
  // Segundo par de brazos, unido al tronco
  const arms = mirrored([cap([0.36, 1.36, 0.06], [0.62, 1.1, 0.2], 0.115, 0.095, 'torso', 0, 0.06), cap([0.62, 1.1, 0.2], [0.5, 1.12, 0.6], 0.1, 0.07, 'torso', 0, 0.03), ell([0.48, 1.13, 0.68], [0.085, 0.09, 0.1], 'torso', 4, 0.03), ...[0, 1, 2, 3].map((i) => cap([0.5, 1.19 - i * 0.045, 0.76], [0.42, 1.18 - i * 0.045, 0.74], 0.027, 0.025, 'torso', 4, 0.012))]);
  return {
    frame, head: faceHead({ at, s: 1.4, gaunt: 0.2, jaw: 1.4, ears: 'none', nose: 'hollow', brow: 2, fangs: 2.2 }), extra: [...arms, cap([0, 1.78, 0.5], [0, 1.68, 0.64], 0.1, 0.085, 'head', 0, 0.05), ell([0, 1.98, 0.28], [0.06, 0.1, 0.16], 'head', 2, 0.06)], style: 'fur', headR: 0.3, eye: look('#ff9a1a', '#fff0a0', { sclera: '#3a1a08' }), eyeGlow: 0.8, glow: '#ffa82a', flesh: '#3a2220',
    tint: tints(wash('#2a2426', (v) => (v.z > 0.42 && v.y > 1.55 ? 0.8 : v.reg[1] * 0.6 + v.reg[4] * 0.8)), wash('#ffb03a', (v) => (v.z > 0.2 && v.y > 1.3 && v.y < 1.7 && Math.abs(Math.hypot(v.x, v.y - 1.52) - 0.11) < 0.012 ? 1 : 0))),
    parts: (b, body, q) => {
      fur(b.soft, body, { d: 0.024 * q, w: 0.012, a: '#1c100c', z: '#9a4a22', lift: 0.25, on: (v) => v.reg[4] < 0.45 && v.reg[3] < 0.2 && !(v.z > 0.4 && v.y > 1.55 && Math.abs(v.x) < 0.2) && !(v.z > 0.2 && v.y > 1.15 && v.y < 1.72 && Math.abs(v.x) < 0.3), len: (p) => (Math.abs(p[0]) > 0.6 ? 0.15 : p[1] > 1.85 ? 0.12 : 0.1), flow: (p) => [p[0] * 0.3, -1, -0.2] });
      limbs(b, body, 0.12, { col: '#8a6426', rim: '#e8c05a', arm: 1.4 }); loincloth(b.soft, body, { a: '#8a5a1a', z: '#3a1f08', belt: '#e8c05a', len: 0.42, wide: 0.05 }); pauldron(b, body, 0.12, { r: 0.25, col: '#8a6426', rim: '#e8c05a', only: -1, spikes: 3 });
      both((s) => hoop(b.metal, X(s, [0.56, 1.11, 0.4]), [0.09, 0, 0.02], [0, 0.1, 0], 0.022, '#e8c05a', body.rigid('torso')));
      for (let i = -4; i <= 4; i++) { const p = body.cast([i * 0.06, 1.72 - 0.13 * Math.cos(i * 0.36), 1.2], [0, 0, -1]); ball(b.wet, [p.x, p.y, p.z + 0.015], 0.036, i % 2 ? '#a83a1a' : '#4a2a16', body.rigid('torso')); }
    },
  };
});

const nightmare = creature('Nightmare', () => {
  const at: V3 = [0, 1.66, 0.88];
  const frame = quadruped({ y: 1.12, front: 0.42, rear: -0.48, width: 0.17, chest: [0.24, 0.32, 0.33], belly: [0.21, 0.24, 0.5], hips: [0.23, 0.27, 0.28], legF: 0.9, legR: 0.95, feet: 'pillar', neck: [0.22, 0.13], head: at, tail: [0.35, 0.05], nail: 0 });
  return {
    frame, head: muzzleHead({ at, s: 1.25, skull: [0.105, 0.115, 0.13], L: 0.32, w: [0.078, 0.056], drop: 0.14, gape: 0.03, eye: { p: [0.087, 0.045, 0.075], r: 0.024, yaw: 0.95 }, brow: 1.4, teeth: { n: 10, len: 0.017, fang: 1.6 }, nose: 'bull' }), extra: onHead(at, 1.25, [cap([0.055, 0.12, -0.01], [0.075, 0.24, 0.0], 0.032, 0.008, 'head', 0, 0.02)]), style: 'hide', gloss: 0.55, headR: 0.4,
    eye: ember('#3a8aff', '#ffffff'), eyeGlow: 2.2, glow: '#4a9aff', flesh: '#1a1a3a', tint: tints(cracks('#3a8aff', 5.5, 0.026, (v) => smooth(0.48, 0.62, fbm3(v.x * 3, v.y * 3, v.z * 3)) + (v.y < 0.35 ? 0.7 : 0)), wash('#08080c', (v) => smooth(0.4, 0.1, v.y) * 0.7)),
    parts: (b, body) => {
      const cols: [string, string, string] = ['#d8f4ff', '#2a7aff', '#0a1450'], rd = rng(12);
      for (let i = 0; i < 46; i++) { const t = i / 45, p = body.cast([(rd() - 0.5) * 0.08, 2.3, 0.88 - t * 0.6], [0, -1, 0]); if (p.y < 1.2) continue; flame(b.glow, [p.x, p.y - 0.02, p.z], 0.3 * (0.6 + rd() * 0.7), 0.036, body.skinAt(p.x, p.y, p.z), cols, [(rd() - 0.5) * 0.4, 0, -0.9], (rd() - 0.5) * 0.08); }
      for (let i = 0; i < 16; i++) { const L = 0.5 + rd() * 0.4, x = (rd() - 0.5) * 0.08; b.glow.sweep({ pts: [v3([x, 1.2, -0.8]), v3([x * 2, 1.15, -1.05]), v3([x * 3 + (rd() - 0.5) * 0.1, 0.85, -1.2]), v3([x * 4, 1.1 - L, -1.2 - rd() * 0.2])], segs: 6, rings: 14, flat: 0.5, r: (t) => 0.03 * Math.sin(Math.PI * Math.min(0.98, 0.25 + t * 0.73)), color: (t) => C(cols[0]).lerp(C(cols[1]), Math.min(1, t * 1.6)), skin: body.rigid('tail') }); }
      both((s) => { for (const [z, on] of [[0.42, 'elbow_L'], [-0.5, 'knee_L']] as Array<[number, string]>) for (let i = 0; i < 9; i++) { const a = i * 0.698, p = body.cast([s * 0.2 + Math.sin(a) * 0.4, 0.17, z + Math.cos(a) * 0.4], [-Math.sin(a), 0, -Math.cos(a)]); if (p.distanceTo(v3([s * 0.2, 0.17, z])) < 0.4) flame(b.glow, [p.x, 0.12, p.z], 0.15 + rd() * 0.08, 0.026, body.rigid(bone(s, on)), cols, [0, 0, -0.5]); } });
      horns(b, body, [[0.05, 1.83, 0.96], [0.12, 1.98, 0.94], [0.16, 2.14, 1.02], [0.12, 2.26, 1.14]], 0.034, '#0c0c14', '#6a7a9a', 40);
      // Testera y silla de acero
      for (let i = 0; i < 4; i++) { const z = 0.99 + i * 0.075, p = body.cast([0, 2.2, z], [0, -1, 0]); blade(b.metal, [[p.x, p.y + 0.012, p.z - 0.05], [p.x, p.y + 0.03, p.z + 0.01], [p.x, p.y - 0.005, p.z + 0.07]], (t) => 0.06 * (1 - i * 0.12) * Math.sin(Math.PI * (0.2 + t * 0.6)), [1, 0, 0], 0.2, '#2a2e3a', '#6a7488', body.rigid('head')); }
      for (let i = 0; i < 3; i++) b.metal.sweep({ pts: Array.from({ length: 13 }, (_, k) => { const a = -1.7 + k * 0.283; return body.cast([Math.sin(a), 1.12 + Math.cos(a), 0.36 - i * 0.1], [-Math.sin(a), -Math.cos(a), 0]).add(new THREE.Vector3(Math.sin(a) * 0.015, Math.cos(a) * 0.015, 0)); }), segs: 8, rings: 30, flat: 0.14, up: v3([0, 1, 0]), r: () => 0.075, color: () => C('#343a4a').multiplyScalar(1 - i * 0.15), skin: body.rigid('torso') });
    },
  };
});

export const HORDE_C: Record<string, Build> = {
  v2_rata_pestilente: rat, v2_erizo_puas: hedgehog, v2_tengu_cuervo: tengu, v2_azotamentes: mindflayer, v2_escarabajo_hercules: beetle, v2_wendigo: wendigo,
  v2_mamut_guerra: mammoth, v2_polilla_luna: moth, v2_basilisco: basilisk, v2_miconido: myconid, v2_simio_cuatro_brazos: ape, v2_pesadilla: nightmare,
};
