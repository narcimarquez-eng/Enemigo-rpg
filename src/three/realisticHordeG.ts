import * as THREE from 'three';
import { anatomy, humanHead } from './realisticAnatomy';
import { rope, scar, strap, whisk } from './realisticHordeD';
import { at4, human, lathe, sleeves, strands } from './realisticHordeE';
import { BipedOptions, Bufs, biped, fur, horn, loincloth, muzzleHead } from './realisticKit';
import {
  Build, X, ball, beakHead, blade, bone, both, bug, cap, cape, cracks, creature, crystal, ell, ember, flame, hoop, horns, limbs, look, moss, onHead, orbHead, pauldron, robe, shield, spots, stripes, tailOf, tentacles, tints, wash, weapon, wrap,
} from './realisticGear';
import { C, v3 } from './realisticSculpts';
import { Prim, SculptedBody, V3, castOnPrims, cell3, fbm3, mirrored, noise3, rng, smooth } from './sculptCore';

/** Horda G: guardianes de templo, colosos de los elementos y gente medio bestia. */

/** Tocado real a rayas: casco, paños hasta el pecho y banda en la frente. */
const nemes = (b: Bufs, body: SculptedBody, at: V3, s: number, a: string, z: string) => {
  const hd = body.rigid('head'), T = (x: number, y: number, w: number) => v3([at[0] + x * s, at[1] + y * s, at[2] + w * s]);
  for (let i = 0; i <= 26; i++) { const k = i / 13 - 1, S = Math.sin(k * 1.75), Q = Math.cos(k * 1.75); b.soft.sweep({ pts: [T(0, 0.178, 0.04), T(S * 0.13, 0.13, 0.01 + Q * 0.115), T(S * 0.185, 0.02, -0.02 + Q * 0.11), T(S * 0.225, -0.14, -0.03 + Q * 0.07), T(S * 0.2, -0.3, 0.02 + Q * 0.06 + Math.abs(k) * 0.04)].slice(0, Math.abs(k) < 0.5 ? 2 : 5), segs: 6, rings: 20, flat: 0.55, up: v3([S, 0.2, Q]), r: (t) => 0.0135 * s * (0.55 + 0.75 * t), color: () => C(i % 2 ? a : z), skin: hd }); }
  hoop(b.metal, [at[0], at[1] + 0.105 * s, at[2] + 0.015 * s], [0.138 * s, 0, 0], [0, 0.02 * s, 0.137 * s], 0.012 * s, '#c89a3a', hd);
};
/** Collar ancho de cuentas. */
const collar = (b: Bufs, body: SculptedBody, y: number, cols: string[]) => { const t = body.rigid('torso'); cols.forEach((c, k) => { for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283, S = Math.sin(a), Q = Math.cos(a), p = body.cast([S * 0.9, y - k * 0.04 - 0.05 * Math.max(0, Q), Q * 0.9], [-S, 0, -Q]); if (Math.hypot(p.x, p.z) > 0.42) continue; ball(b.metal, [p.x + S * 0.02, p.y, p.z + Q * 0.02], [0.021, 0.023, 0.015], c, t, [0, a, 0]); } }); };

const anubis = creature('Anubis', () => {
  const at: V3 = [0, 1.98, 0.16];
  const o: BipedOptions = { sh: 0.41, chest: [0.29, 0.28, 0.19], belly: [0.18, 0.25, 0.145], hips: [0.2, 0.14, 0.155], arm: 0.82, fore: 0.86, leg: 0.88, hand: 1.02, nail: 0.03, feet: 'digit', neck: [0.115, 0.09], head: at };
  const frame = biped(o);
  return {
    frame, head: muzzleHead({ at, s: 1.12, skull: [0.09, 0.085, 0.12], L: 0.25, w: [0.06, 0.034], drop: 0.04, gape: 0.022, eye: { p: [0.056, 0.036, 0.088], r: 0.0165, yaw: 0.5 }, brow: 0.8, teeth: { n: 8, len: 0.012, fang: 2.2 }, nose: 'wet' }),
    extra: [...anatomy(o, 1), ...onHead(at, 1.12, [ell([0.068, 0.22, -0.03], [0.036, 0.15, 0.022], 'head', 0, 0.02, [0.05, 0.3, -0.12]), ell([0.07, 0.215, -0.012], [0.022, 0.115, 0.018], 'head', 3, 0.01, [0.05, 0.3, -0.12], true)])], style: 'hide', gloss: 0.45, headR: 0.32, fine: [{ c: [0, 2.02, 0.28], r: 0.3, voxel: 0.46 }],
    eye: look('#e8a81a', '#fff0a0', { sclera: '#1a120a', irisR: 0.8, pupilR: 0.3 }), eyeGlow: 0.9, glow: '#ffc83a', flesh: '#3a1e1e', nails: ['#0e0c0a', '#4a4236'], tint: wash('#c89a3a', (v) => (v.z > 0.24 && v.y > 1.99 && v.y < 2.045 && Math.abs(Math.abs(v.x) - 0.082) < 0.012 ? 0.8 : 0)),
    parts: (b, body) => {
      const pv = body.rigid('pelvis'), hd = body.rigid('head'); collar(b, body, 1.71, ['#c89a3a', '#1a5a8a', '#c89a3a', '#8a2a1a']);
      for (let i = 0; i < 15; i++) { const k = (i - 7) / 7; if (Math.abs(k) < 0.25) continue; const s = Math.sign(k), t = Math.abs(k); b.soft.sweep({ pts: [v3([s * 0.06 * t, 2.12, 0.05]), v3([s * (0.11 + 0.05 * t), 2.03, 0.03 - t * 0.05]), v3([s * (0.13 + 0.06 * t), 1.84, 0.1 - t * 0.08]), v3([s * (0.12 + 0.08 * t), 1.6, 0.3 - t * 0.1])], segs: 6, rings: 18, r: (u) => 0.014 + 0.004 * u, bump: (u) => 1 + 0.12 * Math.sin(u * 70), color: (u) => C(u > 0.9 || i % 3 === 0 ? '#c89a3a' : '#16161e'), skin: hd }); }
      robe(b.soft, body, frame, { col: '#d8ccb0', y0: 1.04, y1: 0.6, flare: 0.05, folds: 22, tear: 0.02 }); hoop(b.metal, [0, 1.05, 0], [0.225, 0, 0], [0, 0, 0.185], 0.036, '#c89a3a', pv, 0.05);
      for (let k = 0; k < 4; k++) box3(b, [0, 0.96 - k * 0.1, 0.245 + k * 0.012], [0.13 + k * 0.012, 0.09, 0.012], ['#c89a3a', '#1a5a8a'][k % 2], pv); ball(b.metal, [0, 1.05, 0.22], [0.05, 0.05, 0.025], '#1a8a7a', pv);
      limbs(b, body, -0.04, { col: '#c89a3a', rim: '#1a5a8a', arm: 0.9, leg: 0.96 }); both((s) => hoop(b.metal, X(s, [0.54, 1.52, 0]), [0.088, s * 0.03, 0], [0, 0, 0.09], 0.018, '#c89a3a', body.rigid(bone(s, 'arm_L')), 0.05));
      weapon(b, body, 'spear', { d: -0.04, k: 1.18, dir: [0, 0.95, 0.3], steel: '#c8a04a', wood: '#1c1a22', glow: '#ffc83a' }); shield(b, body, -0.04, 0.4, '#a87a2a', '#1a5a8a', 'kite', '#c89a3a');
    },
  };
});
const box3 = (b: Bufs, p: V3, s: V3, col: string, sk: ReturnType<SculptedBody['rigid']>, r: V3 = [0, 0, 0]) => b.metal.mesh(new THREE.BoxGeometry(...s), at4(p, r), C(col), sk);

const falcon = creature('FalconGuard', () => {
  const at: V3 = [0, 1.98, 0.16];
  const o: BipedOptions = { sh: 0.44, chest: [0.32, 0.29, 0.21], belly: [0.2, 0.26, 0.16], hips: [0.22, 0.14, 0.165], arm: 0.94, fore: 0.96, leg: 0.95, hand: 1.06, nail: 0.012, feet: 'plant', neck: [0.13, 0.1], head: at };
  const frame = biped(o);
  return {
    frame, head: beakHead({ at, s: 1.24, L: 0.13, hook: 1.8, thick: 0.95, col: ['#1a1612', '#c8982a'], brow: 1.3 }), extra: anatomy(o, 1.1), style: 'hide', gloss: 0.35, headR: 0.26, fine: [{ c: [0, 1.98, 0.26], r: 0.2, voxel: 0.46 }], eye: look('#e87a1a', '#ffe08a', { sclera: '#2a160a', irisR: 0.9, pupilR: 0.34 }), eyeGlow: 0.7, glow: '#ffb02a', nails: ['#2a2018', '#8a7a62'],
    tint: tints(wash('#e8e0d0', (v) => (v.y > 1.88 && v.y < 2.02 && v.z > 0.2 ? 0.8 : 0)), wash('#3a2616', (v) => (v.y > 1.86 && (v.y > 2.02 || v.z < 0.2) ? 0.85 : 0)), wash('#14100c', (v) => (v.y > 1.88 && v.z > 0.18 && Math.abs(v.x) > 0.075 && Math.abs(v.x - Math.sign(v.x) * 0.105) < 0.02 && v.y < 2.02 ? 0.85 : 0))),
    parts: (b, body, q) => {
      const pv = body.rigid('pelvis'), hd = body.rigid('head'); nemes(b, body, [0, 2.0, 0.12], 1.12, '#1a4a7a', '#c89a3a');
      ball(b.glow, [0, 2.33, 0.12], [0.1, 0.1, 0.022], '#ff8a1a', hd); hoop(b.metal, [0, 2.33, 0.12], [0.11, 0, 0], [0, 0.11, 0], 0.013, '#c89a3a', hd); b.metal.sweep({ pts: [v3([0, 2.2, 0.25]), v3([0, 2.25, 0.31]), v3([0, 2.32, 0.28]), v3([0, 2.35, 0.32])], segs: 8, rings: 18, r: (t) => 0.018 * (1 - t * 0.4), color: () => C('#c89a3a'), skin: hd });
      fur(b.soft, body, { d: 0.022 * q, w: 0.018, a: '#4a3018', z: '#b8905a', lift: 0.14, on: (v) => v.y > 1.55 && v.y < 1.9 && Math.abs(v.x) < 0.34, len: () => 0.075, flow: (p) => [p[0] * 0.6, -1, 0.05] });
      collar(b, body, 1.66, ['#c89a3a', '#8a2a1a', '#1a4a7a', '#c89a3a']); wrap(b.metal, body, frame, { y: [1.02, 1.34], col: '#a87a2a', off: 0.022, rib: 0.012 });
      robe(b.soft, body, frame, { col: '#e0d6bc', y0: 1.04, y1: 0.5, flare: 0.06, folds: 26, tear: 0.02 }); hoop(b.metal, [0, 1.05, 0], [0.25, 0, 0], [0, 0, 0.2], 0.038, '#c89a3a', pv, 0.05); for (let k = 0; k < 4; k++) box3(b, [0, 0.95 - k * 0.11, 0.265 + k * 0.014], [0.15 + k * 0.014, 0.1, 0.014], ['#8a2a1a', '#c89a3a'][k % 2], pv);
      both((s) => { const sk = body.rigid(bone(s, 'arm_L')); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5; blade(b.soft, [X(s, [0.42 + r * 0.05, 1.83 - r * 0.06, t * 0.26]), X(s, [0.56 + r * 0.05, 1.74 - r * 0.075, t * 0.36]), X(s, [0.63 + r * 0.045, 1.6 - r * 0.08, t * 0.4])], (w) => 0.034 * Math.sin(Math.PI * Math.min(0.96, 0.2 + w * 0.76)), [s, 0.5, 0], 0.12, r % 2 ? '#1a4a7a' : '#a87a2a', r % 2 ? '#3a8aba' : '#e0b85a', sk, 6, 6); } });
      limbs(b, body, -0.01, { col: '#c89a3a', rim: '#8a2a1a', arm: 1.05, leg: 1.05 }); weapon(b, body, 'khopesh', { d: -0.01, k: 1.2, steel: '#d0a850', glow: '#ffb02a' }); shield(b, body, -0.01, 0.38, '#1a4a7a', '#c89a3a', 'round', '#c89a3a');
    },
  };
});

const iceGolem = creature('IceGolem', () => {
  const at: V3 = [0, 1.82, 0.28];
  const frame = biped({ sh: 0.6, chest: [0.46, 0.36, 0.33], belly: [0.27, 0.25, 0.22], hips: [0.32, 0.18, 0.24], arm: 1.25, fore: 1.75, leg: 1.35, hand: 1.6, nail: 0, feet: 'plant', neck: [0.2, 0.15], head: at, muscle: 0.7 });
  return {
    frame, head: { ...orbHead({ at, s: 1.35, skull: [0.12, 0.12, 0.125], eye: { p: [0.05, 0.03, 0.1], r: 0.02, yaw: 0.25, open: 0.6 }, jaw: true }) }, extra: onHead(at, 1.35, [cap([0, 0.075, 0.11], [0.09, 0.09, 0.08], 0.03, 0.026, 'head', 2, 0.015), ell([0, -0.02, 0.12], [0.03, 0.035, 0.03], 'head', 0, 0.015)]), style: 'stone', gloss: 0.9, headR: 0.1, eye: ember('#3ab8ff', '#f0fcff'), eyeGlow: 2, glow: '#6ad8ff', flesh: '#1a4a7a',
    tint: tints((v, out) => { const c = cell3(v.x * 7, v.y * 7, v.z * 7); out.lerp(C(c[2] > 0.5 ? '#e8f6ff' : '#6ab0d8'), 0.4 * c[2] + 0.1); }, wash('#f4faff', (v) => smooth(0.35, 0.8, v.ny) * 0.75), cracks('#4ac8ff', 5, 0.03, (v) => smooth(0.45, 0.62, fbm3(v.x * 3 + 1, v.y * 3, v.z * 3)))),
    parts: (b, body) => {
      const rd = rng(12), put = (p: V3, d: V3, r: number, h: number, on: string) => { const sk = body.rigid(on), D = v3(d).normalize(), P = v3(p); b.wet.sweep({ pts: [P.clone().addScaledVector(D, -h * 0.25), P.clone().addScaledVector(D, h * 0.7), P.clone().addScaledVector(D, h)], segs: 6, rings: 6, r: (t) => r * (t < 0.72 ? 0.8 + t * 0.35 : 1.05 * (1 - t) / 0.28), color: (t) => C('#2a7ab8').lerp(C('#e0f6ff'), t), skin: sk }); };
      both((s) => { for (let i = 0; i < 9; i++) put([s * (0.42 + rd() * 0.28), 1.76 + rd() * 0.06, (rd() - 0.5) * 0.3], [s * (0.2 + rd() * 0.8), 1, (rd() - 0.5) * 0.9], 0.04 + rd() * 0.045, 0.2 + rd() * 0.26, bone(s, 'arm_L')); for (let i = 0; i < 7; i++) put(X(s, [1.0 + rd() * 0.12, 0.86 + i * 0.055, 0.0]), [s * 1, 0.35, -0.5 + rd() * 0.5], 0.04, 0.16 + rd() * 0.14, bone(s, 'elbow_L')); put([s * 0.13, 1.99, 0.27], [s * 0.5, 1, -0.2], 0.045, 0.24, 'head'); });
      for (let i = 0; i < 5; i++) put([(i - 2) * 0.055, 2.02, 0.26 - Math.abs(i - 2) * 0.02], [(i - 2) * 0.22, 1, -0.15], 0.036, 0.2 + (i === 2 ? 0.14 : 0), 'head'); for (let i = 0; i < 14; i++) { const x = (rd() - 0.5) * 0.6; put([x, 1.35 + rd() * 0.4, -0.26], [x, 0.7, -1], 0.05, 0.24 + rd() * 0.24, 'torso'); }
      for (let i = 0; i < 12; i++) { const a = -1.2 + i * 0.22; b.wet.sweep({ pts: [v3([Math.sin(a) * 0.1, 1.735, 0.31 + Math.cos(a) * 0.1]), v3([Math.sin(a) * 0.1, 1.735 - 0.1 - rd() * 0.12, 0.32 + Math.cos(a) * 0.1])], segs: 6, rings: 6, r: (t) => 0.016 * (1 - t) + 0.001, color: () => C('#c8ecff'), skin: body.rigid('jaw') }); }
      crystal(b.glow, [0, 1.5, 0.27], [0, 0.1, 1], 0.085, 0.16, '#5ad0ff', body.rigid('torso'), 1.4);
    },
  };
});

const lavaGolem = creature('LavaGolem', () => {
  const at: V3 = [0, 1.78, 0.32];
  const frame = biped({ sh: 0.62, chest: [0.48, 0.36, 0.35], belly: [0.34, 0.28, 0.29], hips: [0.33, 0.18, 0.25], arm: 1.35, fore: 1.85, leg: 1.4, hand: 1.7, nail: 0, feet: 'plant', neck: [0.24, 0.18], head: at, muscle: 0.6 });
  return {
    frame, head: orbHead({ at, s: 1.4, skull: [0.125, 0.1, 0.13], eye: { p: [0.055, 0.03, 0.1], r: 0.019, yaw: 0.3, open: 0.7 }, jaw: true }), extra: [...onHead(at, 1.4, [cap([0.01, 0.065, 0.12], [0.1, 0.1, 0.07], 0.032, 0.03, 'head', 2, 0.015), ell([0.08, -0.07, 0.08], [0.05, 0.05, 0.06], 'jaw', 0, 0.02)]), ell([0, 1.42, 0.36], [0.17, 0.12, 0.09], 'torso', 5, 0.03, undefined, true), ell([0, 1.42, 0.27], [0.15, 0.1, 0.08], 'torso', 5, 0.01)], style: 'stone', gloss: 0.25, headR: 0.1, eye: ember('#ff7a0a', '#fff8c0'), eyeGlow: 2.4, glow: '#ff5a0a', flesh: '#ff6a12',
    tint: tints(cracks('#ff6208', 6.5, 0.075, (v) => 0.55 + 0.45 * smooth(0.4, 0.6, fbm3(v.x * 3, v.y * 3, v.z * 3)), 2.2), wash('#0e0a0a', (v) => smooth(0.4, 0.9, v.ny) * 0.5)),
    parts: (b, body) => {
      const rd = rng(5), tor = body.rigid('torso');
      both((s) => { for (let i = 0; i < 7; i++) { const x = s * (0.42 + rd() * 0.3), z = (rd() - 0.5) * 0.36; b.ivory.sweep({ pts: [v3([x, 1.72, z]), v3([x + s * 0.06, 1.95, z - 0.03]), v3([x + s * 0.1, 2.02 + rd() * 0.12, z - 0.05])], segs: 5, rings: 5, r: (t) => 0.095 * (1 - t * 0.75), color: (t) => C('#ff7a1a').lerp(C('#1c1616'), smooth(0, 0.35, t)), skin: body.rigid(bone(s, 'arm_L')) }); } for (let i = 0; i < 3; i++) flame(b.glow, X(s, [0.5 + i * 0.09, 1.92, -0.05 + i * 0.05]), 0.26, 0.05, body.rigid(bone(s, 'arm_L'))); for (let i = 0; i < 5; i++) flame(b.glow, X(s, [1.1 + (i % 2) * 0.06, 0.72 + i * 0.07, 0.05]), 0.2, 0.045, body.rigid(bone(s, 'elbow_L'))); });
      for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; flame(b.glow, [k * 0.13, 1.97 - k * k * 0.05, 0.25 - Math.abs(k) * 0.05], 0.36 - Math.abs(k) * 0.12, 0.055, body.rigid('head')); }
      const cone = (x: number, y: number, z: number, r: number) => { b.ivory.sweep({ pts: [v3([x, y - 0.1, z + 0.08]), v3([x, y + 0.1, z - 0.02]), v3([x, y + 0.2, z - 0.05])], segs: 11, rings: 10, r: (t) => r * (1 - t * 0.5), bump: (t, a) => 1 + 0.14 * Math.sin(a * 4 + t * 5), color: (t) => C('#1c1616').lerp(C('#c84a0a'), smooth(0.8, 1, t)), skin: tor }); flame(b.glow, [x, y + 0.16, z - 0.05], 0.3, r * 0.6, tor); }; cone(0.2, 1.72, -0.24, 0.13); cone(-0.22, 1.66, -0.24, 0.15); cone(0, 1.5, -0.32, 0.12);
      for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 0.035; b.glow.sweep({ pts: [v3([x, 1.36 - Math.abs(x) * 0.2, 0.38]), v3([x, 1.28, 0.375]), v3([x * 1.1, 1.18 - rd() * 0.1, 0.35])], segs: 6, rings: 9, r: (t) => 0.018 * (1 - t * 0.5), color: () => C('#ff7a12').multiplyScalar(1.2), skin: tor }); }
    },
  };
});

const elephant = creature('Elephant', () => {
  const at: V3 = [0, 1.88, 0.32];
  const o: BipedOptions = { sh: 0.56, chest: [0.44, 0.35, 0.32], belly: [0.42, 0.33, 0.38], hips: [0.35, 0.19, 0.26], arm: 1.25, fore: 1.25, leg: 1.4, hand: 1.25, nail: 0.0, feet: 'plant', neck: [0.26, 0.2], head: at };
  const frame = biped(o), K: V3[] = [[0, 1.86, 0.52], [0, 1.68, 0.66], [0, 1.44, 0.7], [0.03, 1.2, 0.7], [0.08, 1.04, 0.78], [0.14, 1.04, 0.88]], R = [0.105, 0.088, 0.07, 0.056, 0.045, 0.036];
  return {
    frame, head: { ...orbHead({ at, s: 1.5, skull: [0.135, 0.15, 0.14], eye: { p: [0.112, 0.015, 0.07], r: 0.0155, yaw: 0.85, open: 0.75 }, jaw: false }) },
    extra: [...K.slice(0, -1).map((p, i) => cap(p, K[i + 1], R[i], R[i + 1], i < 3 ? 'head' : 'jaw', 0, i ? 0.03 : 0.08)), ...onHead(at, 1.5, [ell([0.05, 0.13, 0.03], [0.07, 0.06, 0.08], 'head', 0, 0.04), ell([0.075, -0.05, 0.1], [0.045, 0.055, 0.06], 'head', 0, 0.03), ell([0.27, 0.01, -0.05], [0.17, 0.2, 0.02], 'head', 0, 0.03, [0.05, 0.5, 0.18]), ell([0.27, 0.0, -0.032], [0.14, 0.165, 0.014], 'head', 3, 0.015, [0.05, 0.5, 0.18], true)]), ell([0, 1.7, 0.42], [0.08, 0.05, 0.1], 'jaw', 0, 0.04), ...tailOf(frame, [[0, 0.95, -0.24], [0, 0.7, -0.36], [0, 0.45, -0.38]], [0.045, 0.03, 0.02])], style: 'hide', gloss: 0.15, headR: 0.5, fine: [{ c: [0, 1.75, 0.5], r: 0.45, voxel: 0.6 }], eye: look('#4a2a10', '#9a6a2a', { sclera: '#3a2a20', irisR: 0.8, pupilR: 0.36 }), flesh: '#9a6a62', nails: ['#4a443c', '#a89c88'],
    tint: tints(wash('#c89a8a', (v) => (v.y > 1.5 && Math.abs(v.x) > 0.25 && v.z > 0.18 ? 0.35 * smooth(0.3, 0.7, noise3(v.x * 13, v.y * 13, v.z * 13)) : 0)), wash('#8a2a1a', (v) => (v.y > 1.9 && v.z > 0.4 && Math.abs(v.x) < 0.09 && Math.abs(Math.sin(v.y * 40)) > 0.6 ? 0.7 : 0)), wash('#e0b03a', (v) => (v.y > 1.95 && v.z > 0.4 && Math.abs(Math.abs(v.x) - 0.12) < 0.012 ? 0.7 : 0))),
    parts: (b, body) => {
      const hd = body.rigid('head'), pv = body.rigid('pelvis'), tor = body.rigid('torso');
      both((s) => { horn(b.ivory, [[s * 0.1, 1.72, 0.5], [s * 0.16, 1.6, 0.66], [s * 0.19, 1.55, 0.86], [s * 0.15, 1.62, 1.04]], 0.05, hd, '#a08a5a', '#f0e6cc', 60, 14); hoop(b.metal, [s * 0.165, 1.59, 0.7], [0.046, 0, 0], [0, 0.03, -0.036], 0.012, '#c89a3a', hd); hoop(b.metal, [s * 0.186, 1.555, 0.84], [0.04, 0, 0], [0, 0.036, 0], 0.01, '#c89a3a', hd); });
      hoop(b.metal, [0, 2.02, 0.31], [0.2, 0, 0], [0, 0.03, 0.225], 0.02, '#c89a3a', hd, 0.05); ball(b.metal, [0, 2.04, 0.555], [0.05, 0.06, 0.02], '#c89a3a', hd); ball(b.glow, [0, 2.04, 0.572], [0.024, 0.032, 0.012], '#ff4a5a', hd); for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; ball(b.metal, [Math.sin(a) * 0.205, 1.985, 0.31 + Math.cos(a) * 0.23], 0.014, '#e0b85a', hd); }
      for (let r = 0; r < 3; r++) for (let i = 0; i < 26; i++) { const a = -1.5 + (i / 25) * 3, p = body.cast([Math.sin(a), 1.62 - r * 0.075 - Math.cos(a) * 0.08, Math.cos(a)], [-Math.sin(a), 0, -Math.cos(a)]); if (Math.hypot(p.x, p.z) > 0.56) continue; ball(b.metal, [p.x * 1.03, p.y, p.z * 1.03], r === 1 ? 0.024 : 0.017, r === 1 ? '#a8321a' : '#c89a3a', tor); }
      robe(b.soft, body, frame, { col: '#8a2a1e', y0: 1.02, y1: 0.36, flare: 0.08, folds: 15, tear: 0.03 }); hoop(b.metal, [0, 1.03, 0.02], [0.4, 0, 0], [0, 0, 0.36], 0.045, '#c89a3a', pv, 0.05); for (let k = 0; k < 4; k++) box3(b, [0, 0.93 - k * 0.12, 0.42], [0.2 + k * 0.012, 0.11, 0.014], ['#c89a3a', '#1a5a5a'][k % 2], pv, [-0.06, 0, 0]);
      pauldron(b, body, 0.11, { r: 0.27, col: '#a87a2a', rim: '#8a2a1e', n: 4 }); limbs(b, body, 0.11, { col: '#a87a2a', rim: '#8a2a1e', arm: 1.4, leg: 1.4 }); weapon(b, body, 'mace', { d: 0.11, k: 1.45, steel: '#c89a3a', wood: '#3a2416' });
      for (let i = 0; i < 12; i++) { const a = i * 0.52; blade(b.soft, [[0, 0.47, -0.38], [Math.cos(a) * 0.03, 0.39, -0.38 + Math.sin(a) * 0.03], [Math.cos(a) * 0.05, 0.28, -0.38 + Math.sin(a) * 0.05]], (t) => 0.009 * (1 - t) + 0.001, [0, 0, 1], 0.4, '#1a1410', '#3a2e26', body.rigid('tailTip'), 4, 4); }
    },
  };
});

const triton = creature('Triton', () => {
  const at: V3 = [0, 1.92, 0.16];
  const o: BipedOptions = { sh: 0.45, chest: [0.32, 0.3, 0.21], belly: [0.2, 0.26, 0.16], hips: [0.21, 0.14, 0.16], arm: 0.95, fore: 0.95, leg: 0.9, hand: 1.15, nail: 0.035, feet: 'plant', neck: [0.135, 0.1], head: at };
  const frame = biped(o);
  return {
    frame, head: humanHead({ at, s: 1.14, brow: 1.6, jaw: 1.12, gaunt: 0.7, nose: 0.85, open: 0.012, ears: false }), extra: anatomy(o, 1.1), style: 'scales', gloss: 0.75, headR: 0.24, fine: [{ c: [0, 1.92, 0.26], r: 0.19, voxel: 0.38 }], eye: look('#1ac8b8', '#c8fff0', { sclera: '#0c3a3a', irisR: 0.8, pupilR: 0.25 }), eyeGlow: 0.9, glow: '#4affe0', flesh: '#3a5a6a', nails: ['#0e2a2e', '#7ab0a8'],
    tint: tints(wash('#0e3a4a', (v) => 0.75 * smooth(0.2, -0.5, v.nz) + smooth(0.9, 0.3, v.y) * 0.5), stripes('#0e3a4a', 24, 0.4, (v) => (v.y < 1.7 ? 1 : 0), 'y'), spots('#4affe0', 14, 0.13, 0.9, (v) => (Math.abs(v.x) > 0.2 ? 1 : 0), 1.4)),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), jw = body.rigid('jaw'), pv = body.rigid('pelvis');
      const fin = (pts: V3[], root: (t: number) => V3, on: string) => { const sk = body.rigid(on); pts.forEach((p, i) => { const r = root(i / (pts.length - 1)); b.ivory.sweep({ pts: [v3(r), v3(p)], segs: 5, rings: 6, r: (t) => 0.008 * (1 - t * 0.7), color: () => C('#0e3a4a'), skin: sk }); if (i) { const a = v3(root((i - 1) / (pts.length - 1))), c = v3(pts[i - 1]), e = v3(p), f = v3(r), mid = c.clone().lerp(e, 0.5).lerp(a.clone().lerp(f, 0.5), 0.22), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, c, mid, e, f].flatMap((z) => z.toArray()), 3)); g.setIndex([0, 1, 2, 0, 2, 4, 4, 2, 3, 2, 1, 0, 4, 2, 0, 3, 2, 4]); g.computeVertexNormals(); b.wet.mesh(g, new THREE.Matrix4(), C('#2aa89a'), sk); } }); };
      both((s) => { fin([[0.2, 2.1, 0.02], [0.27, 2.04, -0.02], [0.3, 1.96, -0.03], [0.27, 1.87, 0.0], [0.2, 1.81, 0.05]].map((p) => X(s, p as V3)), (t) => X(s, [0.125, 2.0 - t * 0.12, 0.14]), 'head'); fin([[1.02, 1.32, -0.16], [1.14, 1.22, -0.26], [1.14, 1.08, -0.24], [1.08, 0.96, -0.12]].map((p) => X(s, p as V3)), (t) => X(s, [0.82 + t * 0.12, 1.26 - t * 0.26, -0.02 + t * 0.05]), bone(s, 'elbow_L')); fin([[0.3, 0.55, -0.2], [0.38, 0.42, -0.3], [0.36, 0.26, -0.26], [0.3, 0.16, -0.14]].map((p) => X(s, p as V3)), (t) => X(s, [0.27, 0.52 - t * 0.36, -0.06]), bone(s, 'knee_L')); });
      fin([[0, 2.26, 0.26], [0, 2.38, 0.12], [0, 2.36, -0.06], [0, 2.22, -0.2], [0, 2.04, -0.2]], (t) => [0, 2.12 - Math.pow(t, 2) * 0.16, 0.24 - t * 0.24], 'head');
      tentacles(b.wet, Array.from({ length: 17 }, (_, i): V3 => { const a = -1.2 + i * 0.15; return [Math.sin(a) * 0.09, 1.82 - Math.cos(a) * 0.02, 0.2 + Math.cos(a) * 0.1]; }), { len: 0.28, r: 0.017, dir: [0, -1, 0.12], a: '#0e4a4a', z: '#4affe0', skin: jw, curl: 0.12, seed: 6 }); tentacles(b.wet, Array.from({ length: 22 }, (_, i): V3 => { const a = 1.3 + i * 0.17; return [Math.sin(a) * 0.12, 2.0, 0.13 + Math.cos(a) * 0.12]; }), { len: 0.42, r: 0.018, dir: [0, -0.9, -0.3], a: '#0e4a4a', z: '#2aa89a', skin: hd, curl: 0.12, seed: 9 });
      wrap(b.metal, body, frame, { y: [1.0, 1.14], col: '#9a7a34', off: 0.024, rib: 0.01 }); robe(b.wet, body, frame, { col: '#1a5a4a', y0: 1.04, y1: 0.4, flare: 0.08, folds: 7, tear: 0.4 }); ball(b.wet, [0, 1.06, 0.215], [0.06, 0.05, 0.03], '#e8f0ec', pv); strap(b.soft, body, frame, { y: 1.48, tilt: 0.24, w: 0.034, col: '#4a5a3a' });
      for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; lathe(b.ivory, [[0.001, 0.02], [0.02, 0.016], [0.034, 0]], at4([-0.18 + i * 0.075 * (1 + a * 0), 1.36 + i * 0.05, 0.0]).multiply(at4([0, 0, body.cast([-0.18 + i * 0.075, 1.36 + i * 0.05, 1], [0, 0, -1]).z + 0.02], [1.57, 0, 0])), i % 2 ? '#e8d8c0' : '#c89a8a', body.rigid('torso'), 14); }
      pauldron(b, body, 0, { r: 0.19, col: '#9a7a34', rim: '#1a5a5a', n: 3 }); limbs(b, body, 0, { col: '#9a7a34', rim: '#1a5a5a', arm: 1.05 }); weapon(b, body, 'trident', { d: 0, k: 1.3, dir: [0, 0.95, 0.3], steel: '#c8a850', wood: '#1a4a4a' }); void q;
    },
  };
});

const satyr = creature('Satyr', () => {
  const at: V3 = [0, 1.8, 0.24];
  const o: BipedOptions = { sh: 0.4, chest: [0.28, 0.27, 0.19], belly: [0.21, 0.25, 0.17], hips: [0.22, 0.15, 0.18], arm: 0.8, fore: 0.82, leg: 1.12, hand: 1.02, nail: 0.02, feet: 'hoof', neck: [0.12, 0.095], head: at };
  const frame = biped(o);
  return {
    frame, head: humanHead({ at, s: 1.16, brow: 1.7, jaw: 0.95, gaunt: 0.9, nose: 1.5, lips: 1, open: 0.02, ears: false }), extra: [...anatomy(o, 0.95), ...onHead(at, 1.16, [ell([0.155, 0.02, 0.0], [0.065, 0.022, 0.032], 'head', 0, 0.02, [0, 0.5, -0.25])]), ...tailOf(frame, [[0, 0.98, -0.17], [0, 1.02, -0.27], [0, 0.96, -0.36]], [0.05, 0.045, 0.02])], style: 'hide', gloss: 0.2, headR: 0.25, fine: [{ c: [0, 1.8, 0.35], r: 0.2, voxel: 0.38 }], eye: look('#c8a01a', '#ffe88a', { sclera: '#5a4a2a', irisR: 0.75, pupil: 'slit', pupilR: 0.3 }), eyeGlow: 0.35, flesh: '#8a4a3a', nails: ['#16100c', '#4a3c2e'],
    tint: tints(wash('#3a2416', (v) => smooth(1.05, 0.9, v.y) * 0.9), wash('#3a5a2a', (v) => (v.y > 1.2 && Math.abs(Math.sin(Math.hypot(v.x - 0.2, v.y - 1.55) * 60)) > 0.86 && Math.hypot(v.x - 0.2, v.y - 1.55) < 0.16 && v.z > 0.05 ? 0.7 : 0))),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), pv = body.rigid('pelvis');
      horns(b, body, [[0.07, 1.96, 0.3], [0.14, 2.1, 0.22], [0.25, 2.13, 0.08], [0.32, 1.99, 0.02], [0.29, 1.86, 0.12], [0.31, 1.82, 0.22]], 0.045, '#2a2018', '#a8946a', 110);
      fur(b.soft, body, { d: 0.0185 * q, w: 0.011, a: '#24150c', z: '#6a4628', lift: 0.28, on: (v) => v.y < 1.1 && v.y > 0.13 && v.reg[4] < 0.5, len: (p) => (p[1] < 0.35 ? 0.12 : 0.09), flow: () => [0, -1, -0.12] }); fur(b.soft, body, { d: 0.014 * q, w: 0.011, a: '#24150c', z: '#6a4628', lift: 0.5, on: (v) => v.y > 1.88 && v.reg[3] < 0.1 && (v.y > 1.98 ? v.z < 0.36 : v.z < 0.24) && Math.abs(v.x) < 0.15, len: () => 0.16, flow: (p) => [p[0] * 2, -0.2, -0.8] });
      strands(b.soft, 60, (i, r) => { const a = -0.8 + (i / 59) * 1.6; return [Math.sin(a) * 0.06, 1.68 - r * 0.02, 0.33 + Math.cos(a) * 0.06]; }, [0, -1, 0.2], 0.2, 0.0075, '#24150c', '#6a4628', body.rigid('jaw'), 5); both((s) => { for (let i = 0; i < 8; i++) whisk(b.soft, [s * (0.01 + i * 0.004), 1.735, 0.395], [s * (0.08 + i * 0.006), 1.71 + i * 0.004, 0.385], hd, 0.003, '#4a3020'); });
      const ivy = Array.from({ length: 21 }, (_, i): V3 => { const t = i / 20, p = body.cast([0.28 - t * 0.42, 1.66 - t * 0.5, 1], [0, 0, -1]); return [p.x, p.y, p.z + 0.02]; }); rope(b.soft, ivy, 0.012, '#4a3a1c', body.rigid('torso')); ivy.forEach((p, i) => { for (const k of [1, -1]) blade(b.soft, [p, [p[0] + k * 0.035, p[1] + 0.02, p[2] + 0.02], [p[0] + k * 0.07, p[1] - 0.015, p[2] + 0.015]], (t) => 0.024 * Math.sin(Math.PI * Math.min(0.96, 0.2 + t * 0.76)), [0, 0, 1], 0.12, i % 3 ? '#3a5a1c' : '#6a7a2a', '#8aa84a', body.rigid('torso'), 5, 5); });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; blade(b.soft, [[Math.sin(a) * 0.14, 1.965, 0.23 + Math.cos(a) * 0.15], [Math.sin(a) * 0.19, 2.0, 0.23 + Math.cos(a) * 0.2], [Math.sin(a + 0.2) * 0.2, 2.06, 0.23 + Math.cos(a + 0.2) * 0.22]], (t) => 0.026 * Math.sin(Math.PI * Math.min(0.96, 0.2 + t * 0.76)), [Math.sin(a), 0.4, Math.cos(a)], 0.12, '#3a5a1c', '#8aa84a', hd, 5, 6); if (i % 3 === 0) ball(b.wet, [Math.sin(a) * 0.17, 1.96, 0.23 + Math.cos(a) * 0.185], 0.018, '#5a1a4a', hd); }
      strap(b.soft, body, frame, { y: 1.05, w: 0.035, col: '#4a2e1a', off: 0.03 }); for (let i = 0; i < 6; i++) { const L = 0.2 - i * 0.022, x = 0.17 + i * 0.03; b.soft.mesh(new THREE.CylinderGeometry(0.0145, 0.0145, L, 10), at4([x, 1.0 - L / 2, 0.24 - i * 0.012]), C(i % 2 ? '#b08a4a' : '#9a7438'), pv); }
      weapon(b, body, 'club', { d: -0.05, k: 1.1, wood: '#5a4026' });
    },
  };
});

const arachne = creature('Arachne', () => {
  const at: V3 = [0, 1.92, 0.42];
  const { frame, tips } = bug({ y: 0.82, thorax: [0.22, 0.2, 0.28], abdomen: { at: [0, 0.92, -0.72], r: [0.38, 0.36, 0.46] }, head: { at, r: [0.02, 0.02, 0.02] }, kneeH: 1.12, leg: 0.95, legs: [[0.22, 0.55, 0.8, 0.72, true], [0.1, 0.2, 0.32, 0.92, false], [-0.02, -0.18, -0.3, 0.92, false], [-0.12, -0.5, -0.82, 0.8, false]] });
  frame.prims = frame.prims.filter((p) => p.bone !== 'neck' && p.bone !== 'head'); frame.joints.neck = [0, 0.95, 0.22]; frame.joints.jaw = [0, 1.86, 0.48];
  const trunk: Prim[] = [ell([0, 1.0, 0.24], [0.15, 0.2, 0.13], 'neck', 0, 0.08), ell([0, 1.24, 0.27], [0.125, 0.2, 0.1], 'neck', 0, 0.06), ell([0, 1.5, 0.29], [0.185, 0.18, 0.12], 'neck', 0, 0.06), ell([0, 1.5, 0.35], [0.14, 0.09, 0.07], 'neck', 0, 0.05)];
  const n = 'neck', w = (p: V3, q: V3, r: number, z: number) => cap(p, q, r, z, n);
  return {
    frame, head: humanHead({ at, s: 1.06, brow: 0.7, jaw: 0.82, gaunt: 0.6, nose: 0.85, lips: 1.2, open: 0.012, ears: false }),
    extra: [...trunk, cap([0, 1.62, 0.29], [0, 1.82, 0.37], 0.075, 0.058, n, 0, 0.05), ...mirrored([ell([0.21, 1.6, 0.28], [0.07, 0.075, 0.07], n, 0, 0.035), w([0.22, 1.58, 0.28], [0.4, 1.34, 0.26], 0.05, 0.038), w([0.4, 1.34, 0.26], [0.42, 1.3, 0.56], 0.038, 0.026), ell([0.42, 1.3, 0.6], [0.03, 0.032, 0.045], n, 0, 0.015), ...[-1, 0, 1].map((k) => w([0.42 + k * 0.02, 1.3, 0.63], [0.42 + k * 0.035, 1.26, 0.72], 0.011, 0.007))]), ell([0, 0.98, -1.16], [0.09, 0.07, 0.1], 'tailTip', 0, 0.04)] as Prim[],
    style: 'chitin', gloss: 0.7, headR: 0.24, fine: [{ c: [0, 1.92, 0.5], r: 0.18, voxel: 0.36 }], eye: look('#c81a3a', '#ff9aa8', { sclera: '#1a0a10', irisR: 0.8, pupilR: 0.25 }), eyeGlow: 0.9, glow: '#ff3a5a', flesh: '#5a1a2a',
    tint: tints(wash('#b8a0a8', (v) => smooth(1.12, 1.28, v.y) * (v.z > 0.05 && v.y > 1.1 && Math.abs(v.x) < 0.5 ? 0.9 : 0)), wash('#c81a2a', (v) => (v.z < -0.5 && v.ny > 0 && Math.abs(v.x) < 0.05 + 0.1 * Math.abs(Math.sin((v.z + 0.72) * 5)) ? 0.85 : 0)), stripes('#5a1a24', 20, 0.5, (v) => (v.y < 1.1 && Math.abs(v.x) > 0.36 && v.z > -0.45 ? 1 : 0), 'y')),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), nk = body.rigid(n); for (const [m, f, bn] of tips) for (const s of [1, -1]) horn(b.ivory, [X(s, [f[0] * 0.94 + m[0] * 0.06, 0.1, f[2] * 0.94 + m[2] * 0.06]), X(s, [f[0], 0.04, f[2]]), X(s, [f[0] + 0.02, 0.0, f[2] + 0.03])], 0.018, body.rigid(bone(s, bn)), '#1a0c10', '#4a3038', 5, 7);
      both((s) => { for (const [x, y, r] of [[0.03, 2.045, 0.013], [0.07, 2.02, 0.011], [0.095, 1.975, 0.009]]) ball(b.glow, [s * x, y, 0.575 - x * 0.75], r, '#ff3a5a', hd); horn(b.ivory, [[s * 0.1, 0.8, 0.44], [s * 0.12, 0.7, 0.56], [s * 0.05, 0.58, 0.58]], 0.045, body.rigid('torso'), '#2a1218', '#c8a8a0', 10, 10); for (const k of [-1, 0, 1]) horn(b.ivory, [X(s, [0.42 + k * 0.035, 1.26, 0.715]), X(s, [0.42 + k * 0.038, 1.22, 0.77]), X(s, [0.42 + k * 0.036, 1.17, 0.79])], 0.009, nk, '#1a0c10', '#7a4a52', 4, 6); });
      fur(b.soft, body, { d: 0.012 * q, w: 0.011, a: '#0e0a10', z: '#4a3a4a', lift: 0.2, on: (v) => v.y > 1.9 && v.reg[3] < 0.1 && (v.y > 2.0 ? v.z < 0.52 : v.z < 0.42) && Math.abs(v.x) < 0.14, len: (p) => (p[2] < 0.45 ? 0.5 : 0.3), flow: (p) => [p[0] * 1.4, p[1] > 2.02 ? -0.05 : -1, -0.6] });
      fur(b.soft, body, { d: 0.036 * q, w: 0.004, a: '#1a0c10', z: '#7a3a44', lift: 0.7, on: (v) => v.z < 0.1 && v.y > 0.5 && v.y < 1.35 && !(v.y > 1.05 && v.z > 0), len: () => 0.07, flow: () => [0, 0, -1] });
      // Corpiño de seda y corona de púas
      for (let i = 0; i < 25; i++) { const y = 1.625 - i * 0.026; b.soft.sweep({ pts: Array.from({ length: 33 }, (_, k) => { const a = (k / 32) * 6.283, S = Math.sin(a), Q = Math.cos(a), h = castOnPrims(trunk, [S * 0.8, y, 0.28 + Q * 0.8], [-S, 0, -Q]); return v3([h[0] + S * 0.012, h[1], h[2] + Q * 0.012]); }), segs: 6, rings: 64, r: () => 0.02, color: () => C(i % 4 === 0 ? '#8a5a6e' : '#3a1a2a'), skin: nk }); } both((s) => rope(b.soft, [[s * 0.14, 1.61, 0.4], [s * 0.16, 1.68, 0.3], [s * 0.13, 1.6, 0.18]], 0.02, '#3a1a2a', nk)); for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; horn(b.ivory, [[k * 0.105, 2.09 - k * k * 0.03, 0.44], [k * 0.14, 2.19 - k * k * 0.05, 0.4], [k * 0.17, 2.27 - Math.abs(k) * 0.1, 0.33]], 0.014, hd, '#1a0c10', '#8a5a64', 10, 7); }
      for (let i = 0; i < 26; i++) { const a = i * 0.2417, S = Math.sin(a), Q = Math.cos(a); b.wet.sweep({ pts: [v3([S * 0.18, 1.02 + 0.02 * Math.sin(i * 3), 0.23 + Q * 0.16]), v3([S * 0.24, 0.86, 0.2 + Q * 0.24]), v3([S * 0.25, 0.7 - 0.05 * Math.sin(i * 5), 0.18 + Q * 0.3])], segs: 5, rings: 8, flat: 0.3, up: v3([S, 0, Q]), r: (t) => 0.026 * (1 - t * 0.7), color: () => C(i % 2 ? '#8a7a88' : '#b8a8b4'), skin: body.rigid('torso') }); }
    },
  };
});

const jaguar = creature('JaguarWarrior', () => {
  const at: V3 = [0, 1.9, 0.14];
  const o: BipedOptions = { sh: 0.39, chest: [0.28, 0.27, 0.19], belly: [0.19, 0.25, 0.15], hips: [0.2, 0.14, 0.155], arm: 0.82, fore: 0.84, leg: 0.88, hand: 1.0, nail: 0.006, feet: 'plant', neck: [0.115, 0.088], head: at };
  const frame = biped(o);
  return {
    frame, head: humanHead({ at, s: 1.12, brow: 1.15, jaw: 1.05, gaunt: 0.45, nose: 1.2, lips: 1.1, open: 0.008, ears: false }), extra: anatomy(o, 1), style: 'hide', gloss: 0.32, headR: 0.24, fine: [{ c: [0, 1.9, 0.24], r: 0.2, voxel: 0.36 }], eye: human('#1c0e06', '#5a3012', 12), flesh: '#8a4a38', nails: ['#6a4a34', '#b0907a'],
    tint: tints(wash('#14202a', (v) => (v.z > 0.2 && Math.abs(v.y - 1.925) < 0.026 && v.y > 1.8 ? 0.85 : 0)), wash('#c83a1a', (v) => (v.z > 0.24 && v.y > 1.815 && v.y < 1.893 && Math.abs(Math.sin(v.x * 70)) > 0.75 ? 0.7 : 0)), wash('#1a5a6a', (v) => (Math.abs(v.x) > 0.45 && v.y > 1.2 && Math.abs(Math.sin(v.y * 44)) > 0.8 ? 0.6 : 0))),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), jw = body.rigid('jaw'), pv = body.rigid('pelvis'), tor = body.rigid('torso');
      const pelt = (y: number) => (p: number, r: number) => (fbm3(p * 9 + y, r * 9, y * 3) > 0.52 ? '#1c120a' : '#c88a3a');
      // Yelmo con cabeza de jaguar: cráneo, hocico abierto y quijada bajo la barbilla
      const M = at4([0, 1.985, 0.125]), g = new THREE.SphereGeometry(1, 44, 30, 0, 6.2832, 0, 1.75), P = g.getAttribute('position'), col: number[] = [], c = new THREE.Color(); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), sn = Math.max(0, z); P.setXYZ(i, x * (0.162 - 0.04 * sn * sn), y * (0.15 - 0.02 * sn), z * (z > 0 ? 0.25 : 0.165) + 0.01); } g.computeVertexNormals(); void col; void c; void pelt; b.soft.mesh(g, M, C('#c0843a'), hd);
      const rd = rng(7); for (let i = 0; i < 80; i++) { const a = rd() * 6.283, e = rd() * 1.35, sn = Math.max(0, Math.cos(a) * Math.sin(e)); const p: V3 = [Math.sin(a) * Math.sin(e) * (0.163 - 0.04 * sn * sn), 1.985 + Math.cos(e) * (0.151 - 0.02 * sn), 0.135 + Math.cos(a) * Math.sin(e) * (Math.cos(a) > 0 ? 0.251 : 0.166)]; b.soft.mesh(new THREE.TorusGeometry(0.013, 0.0055, 5, 9, 4.6), at4(p).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e)).normalize()))), C('#1a100a'), hd); }
      ball(b.soft, [0, 2.0, 0.365], [0.06, 0.045, 0.06], '#d8a860', hd); ball(b.wet, [0, 2.03, 0.415], [0.026, 0.016, 0.018], '#3a1a16', hd); both((s) => { ball(b.soft, [s * 0.04, 1.975, 0.375], [0.043, 0.034, 0.05], '#e8d8b0', hd); ball(b.wet, [s * 0.075, 2.075, 0.285], 0.021, '#e8c02a', hd); ball(b.maw, [s * 0.082, 2.077, 0.301], [0.006, 0.013, 0.008], '#0a0604', hd); b.soft.sweep({ pts: [v3([s * 0.045, 2.1, 0.31]), v3([s * 0.1, 2.105, 0.25])], segs: 7, rings: 6, r: () => 0.016, color: () => C('#a86a2a'), skin: hd }); ball(b.soft, [s * 0.115, 2.135, 0.12], [0.042, 0.046, 0.02], '#c0843a', hd, [0, s * 0.4, -s * 0.4]); ball(b.soft, [s * 0.117, 2.137, 0.132], [0.026, 0.03, 0.014], '#4a2a1a', hd, [0, s * 0.4, -s * 0.4]); horn(b.ivory, [[s * 0.05, 1.965, 0.39], [s * 0.052, 1.92, 0.4], [s * 0.05, 1.885, 0.385]], 0.0135, hd, '#a88a4a', '#f0e6c8', 6, 8); for (let i = 0; i < 4; i++) horn(b.ivory, [[s * (0.07 + i * 0.011), 1.975, 0.355 - i * 0.035], [s * (0.072 + i * 0.011), 1.945, 0.355 - i * 0.035]], 0.009, hd, '#a88a4a', '#f0e6c8', 4, 6); b.soft.sweep({ pts: [v3([s * 0.14, 1.95, 0.11]), v3([s * 0.135, 1.83, 0.14]), v3([s * 0.08, 1.755, 0.26]), v3([s * 0.012, 1.745, 0.31])], segs: 10, rings: 18, flat: 0.55, r: (t) => 0.03 + 0.008 * t, color: (t) => C(noise3(t * 14, s, 3) > 0.58 ? '#1c120a' : '#d8a860'), skin: jw }); horn(b.ivory, [[s * 0.045, 1.765, 0.305], [s * 0.047, 1.81, 0.318]], 0.0115, jw, '#a88a4a', '#f0e6c8', 4, 7); });
      for (let i = 0; i < 21; i++) { const k = (i - 10) / 10, a = k * 1.15, L = 0.42 - Math.abs(k) * 0.1, r: V3 = [Math.sin(a) * 0.12, 2.06 + Math.cos(a) * 0.05, 0.04]; blade(b.soft, [r, [r[0] + Math.sin(a) * L * 0.5, r[1] + Math.cos(a) * L * 0.55, -0.03], [r[0] + Math.sin(a) * L, r[1] + Math.cos(a) * L, -0.14]], (t) => 0.034 * Math.sin(Math.PI * Math.min(0.96, 0.18 + t * 0.78)), [0, 0.2, 1], 0.1, ['#0e6a4a', '#a82a1a', '#1a5a9a'][i % 3], ['#3ac88a', '#e87a3a', '#5ab8d8'][i % 3], hd, 6, 9); }
      // Piel moteada a la espalda, taparrabos bordado y maza de obsidiana
      wrap(b.soft, body, frame, { y: [1.0, 1.32], col: '#c89a5a', off: 0.024 }); cape(b.soft, body, { col: '#b87a34', sh: 0.34, y1: 0.5, wide: 1.05, tear: 0.2 }); fur(b.soft, body, { d: 0.03 * q, w: 0.012, a: '#8a5a24', z: '#d8a45a', lift: 0.3, on: (v) => v.y > 1.62 && v.y < 1.82 && v.z < 0.1 && Math.abs(v.x) < 0.44, len: () => 0.08, flow: (p) => [p[0], -1, -0.2] });
      loincloth(b.soft, body, { a: '#a82a1a', z: '#e0b03a', belt: '#1a5a6a', len: 0.52, n: 12, wide: 0.09 }); collar(b, body, 1.69, ['#1a8a7a', '#c89a3a', '#1a8a7a']); ball(b.metal, [0, 1.05, 0.2], [0.06, 0.05, 0.025], '#1a8a7a', pv);
      limbs(b, body, -0.06, { col: '#8a5a24', rim: '#1a8a7a', arm: 0.9, leg: 0.95, buf: 'soft' }); both((s) => { for (let i = 0; i < 10; i++) { const a = i * 0.628; blade(b.soft, [X(s, [0.274 + Math.sin(a) * 0.1, 0.5, 0.04 + Math.cos(a) * 0.1]), X(s, [0.274 + Math.sin(a) * 0.15, 0.42, 0.04 + Math.cos(a) * 0.15]), X(s, [0.274 + Math.sin(a) * 0.16, 0.33, 0.04 + Math.cos(a) * 0.16])], (t) => 0.026 * Math.sin(Math.PI * Math.min(0.96, 0.2 + t * 0.76)), [Math.sin(a), 0, Math.cos(a)], 0.12, '#0e6a4a', '#3ac88a', body.rigid(bone(s, 'knee_L')), 5, 5); } });
      const sk = body.rigid('elbow_R'), H = v3([-0.97, 0.665, 0.14]), Y = v3([0, 0.5, 0.86]).normalize(), U = new THREE.Vector3(0, 0.86, -0.5); b.soft.sweep({ pts: [H.clone().addScaledVector(Y, -0.2), H.clone().addScaledVector(Y, 0.2), H.clone().addScaledVector(Y, 0.92)], segs: 10, rings: 26, flat: 0.36, up: v3([1, 0, 0]), r: (t) => (t < 0.32 ? 0.024 : 0.06 * (t > 0.97 ? 0.8 : 1)), color: (t) => C('#5a3a20').multiplyScalar(0.8 + 0.3 * noise3(t * 30, 1, 1)), skin: sk }); for (const e of [1, -1]) for (let i = 0; i < 7; i++) { const p = H.clone().addScaledVector(Y, 0.27 + i * 0.095).addScaledVector(U, e * 0.055); b.wet.sweep({ pts: [p, p.clone().addScaledVector(U, e * 0.07)], segs: 4, rings: 4, flat: 0.2, up: v3([1, 0, 0]), r: (t) => 0.05 * (1 - t * 0.75), color: () => C('#0e0e14'), skin: sk }); }
      shield(b, body, -0.06, 0.34, '#c89a3a', '#a82a1a', 'round', '#1a8a7a'); void tor;
    },
  };
});

const flytrap = creature('Flytrap', () => {
  const at: V3 = [0, 1.78, 0.36];
  const frame = biped({ sh: 0.42, chest: [0.27, 0.3, 0.22], belly: [0.2, 0.26, 0.17], hips: [0.27, 0.18, 0.24], arm: 0.7, fore: 0.75, leg: 0.95, hand: 0.9, nail: 0, feet: 'root', neck: [0.13, 0.11], head: at, muscle: 0.5 });
  const head: Prim[] = [ell([0, 1.86, 0.44], [0.3, 0.12, 0.32], 'head', 0, 0.02, [-0.42, 0, 0]), ell([0, 1.79, 0.49], [0.26, 0.09, 0.28], 'head', 3, 0.02, [-0.42, 0, 0], true), ell([0, 1.62, 0.46], [0.28, 0.11, 0.3], 'jaw', 0, 0.02, [0.22, 0, 0]), ell([0, 1.7, 0.5], [0.245, 0.09, 0.265], 'jaw', 3, 0.02, [0.22, 0, 0], true), cap([0, 1.6, 0.1], [0, 1.74, 0.22], 0.13, 0.14, 'head', 0, 0.06)];
  return {
    frame, head: { prims: head, eyes: [], finish: () => undefined }, style: 'slick', gloss: 0.6, headR: 0.42, fine: [{ c: [0, 1.75, 0.48], r: 0.42, voxel: 0.6 }], eye: look('#fff', '#fff'), flesh: '#a82a3a', glow: '#e8ff5a', nails: ['#2a3a14', '#6a7a3a'],
    tint: tints(moss('#8aa83a', 0.5), spots('#c8405a', 15, 0.26, 0.75, (v) => (v.y > 1.4 ? 1 : 0.3)), stripes('#2a4a1a', 30, 0.5, (v) => (v.y < 1.55 ? 1 : 0), 'z'), wash('#ff8a9a', (v) => v.reg[3] * 0.45 * smooth(0.45, 0.6, noise3(v.x * 40, v.y * 40, v.z * 40)))),
    parts: (b, body) => {
      const hd = body.rigid('head'), jw = body.rigid('jaw'), pv = body.rigid('pelvis'), rd = rng(3);
      const rim = (a: number, up: boolean): V3 => up ? [Math.sin(a) * 0.285, 1.83 + (Math.cos(a) * 0.3) * 0.4, 0.46 + Math.cos(a) * 0.275] : [Math.sin(a) * 0.265, 1.655 - Math.cos(a) * 0.07, 0.47 + Math.cos(a) * 0.275];
      for (let i = 0; i < 23; i++) { const a = -1.75 + (i / 22) * 3.5; for (const up of [true, false]) { if (!up && i % 2) continue; const p = rim(a, up), d = up ? -1 : 1, L = 0.15 + rd() * 0.04; horn(b.ivory, [p, [p[0] * 1.12, p[1] + d * L * 0.45, p[2] + Math.cos(a) * 0.05], [p[0] * 1.08, p[1] + d * L, p[2] + Math.cos(a) * 0.03]], 0.017, up ? hd : jw, '#5a7a2a', '#f0ecc8', 8, 8); } }
      b.wet.sweep({ pts: [v3([0, 1.68, 0.36]), v3([0, 1.7, 0.58]), v3([0.05, 1.63, 0.78]), v3([0.1, 1.48, 0.88])], segs: 10, rings: 24, flat: 0.4, r: (t) => 0.06 * (1 - t * 0.7), color: (t) => C('#8a1a3a').lerp(C('#e86a7a'), t), skin: jw }); for (let i = 0; i < 9; i++) b.wet.sweep({ pts: [v3([(rd() - 0.5) * 0.3, 1.8, 0.45 + rd() * 0.2]), v3([(rd() - 0.5) * 0.3, 1.68, 0.5 + rd() * 0.2])], segs: 4, rings: 4, r: () => 0.004, color: () => C('#e8ffb0'), skin: hd });
      both((s) => { ball(b.glow, [s * 0.16, 2.0, 0.42], 0.026, '#e8ff5a', hd); ball(b.glow, [s * 0.1, 2.035, 0.36], 0.016, '#e8ff5a', hd); ball(b.maw, [s * 0.165, 2.003, 0.445], [0.007, 0.018, 0.009], '#0a0a04', hd); });
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + r * 0.35, S = Math.sin(a), Q = Math.cos(a), L = r ? 0.42 : 0.55, y = r ? 1.62 : 1.02, R = r ? 0.17 : 0.24; if (r && Q > 0.75) continue; blade(b.soft, [[S * R, y, Q * R], [S * (R + L * 0.55), y + (r ? 0.1 : 0.02), Q * (R + L * 0.55)], [S * (R + L), y - L * 0.55, Q * (R + L)]], (t) => 0.105 * Math.sin(Math.PI * Math.min(0.97, 0.16 + t * 0.81)), [S * 0.3, 1, Q * 0.3], 0.08, i % 2 ? '#2a4a1a' : '#3e6424', '#8aa83a', r ? body.rigid('torso') : pv, 8, 10); }
      both((s) => { const el = body.rigid(bone(s, 'elbow_L')), O: V3 = [s * 0.98, 0.72, 0.13]; for (const k of [1, -1]) { b.wet.sweep({ pts: [v3(O), v3([O[0] + k * 0.1, 0.62, 0.24]), v3([O[0] + k * 0.03, 0.46, 0.36])], segs: 12, rings: 12, flat: 0.35, up: v3([k, 0.3, 0]), r: (t) => 0.095 * Math.sin(Math.PI * Math.min(0.95, 0.2 + t * 0.75)), color: (t) => C('#4e7a2a').lerp(C('#a82a3a'), t * 0.6), skin: el }); for (let i = 0; i < 6; i++) { const t = i / 5; horn(b.ivory, [[O[0] + k * 0.085, 0.64 - t * 0.15, 0.24 + t * 0.12], [O[0] + k * 0.03, 0.6 - t * 0.15, 0.27 + t * 0.12]], 0.009, el, '#5a7a2a', '#f0ecc8', 4, 6); } } });
      tentacles(b.soft, Array.from({ length: 10 }, (_, i): V3 => { const a = i * 0.628; return [Math.sin(a) * 0.2, 0.95, Math.cos(a) * 0.18]; }), { len: 0.85, r: 0.03, dir: [0, -1, 0], a: '#2e4a1c', z: '#6a5a2a', skin: pv, curl: 0.25, seed: 8 });
      both((s) => { for (let i = 0; i < 9; i++) { const t = i / 8, p: V3 = t < 0.5 ? [s * (0.44 + t * 0.7), 1.66 - t * 0.8, 0.05] : [s * (0.79 + (t - 0.5) * 0.35), 1.26 - (t - 0.5) * 0.8, 0.06]; horn(b.ivory, [p, [p[0] + s * 0.08, p[1] + 0.05, p[2] - 0.06]], 0.018, body.rigid(bone(s, t < 0.5 ? 'arm_L' : 'elbow_L')), '#4a5a2a', '#d8d09a', 5, 7); } });
    },
  };
});

export const HORDE_G: Record<string, Build> = {
  v2_guardian_chacal: anubis, v2_guardian_halcon: falcon, v2_golem_glaciar: iceGolem, v2_golem_lava: lavaGolem, v2_guerrero_elefante: elephant,
  v2_triton_abismo: triton, v2_satiro: satyr, v2_tejedora: arachne, v2_guerrero_jaguar: jaguar, v2_planta_carnivora: flytrap,
};
