import * as THREE from 'three';
import { biped, faceHead, fur, horn, loincloth, muzzleHead, quadruped } from './realisticKit';
import {
  Build, WingOptions, X, ball, bandages, beakHead, blade, bone, both, box, bug, bugTips, cap, cape, cracks, creature, crystal, ell, ember, flame, helmHead, hood, hoop, horns,
  legless, limbs, look, membrane, moss, onHead, orbHead, pauldron, plumage, robe, row, skullHead, spots, stripes, tailOf, tentacles, tints, wash, weapon, wingBones, wrap,
} from './realisticGear';
import { C, v3 } from './realisticSculpts';
import { Prim, V3, cell3, fbm3, mirrored, noise3, rng, smooth } from './sculptCore';

const mantis = creature('Mantis', () => {
  const at: V3 = [0, 1.98, 0.3];
  const frame = biped({ sh: 0.34, chest: [0.19, 0.27, 0.17], belly: [0.11, 0.2, 0.11], hips: [0.16, 0.13, 0.17], arm: 0.55, fore: 0.8, leg: 0.6, hand: 0.45, nail: 0, feet: 'digit', neck: [0.075, 0.055], head: at, muscle: 0.6 });
  frame.prims = frame.prims.filter((p) => !(p.bone.startsWith('elbow') && p.reg === 4));
  const w: WingOptions = { root: [0.09, 1.66, -0.16], elbow: [0.2, 1.6, -0.3], tips: [[0.62, 0.75, -0.95], [0.4, 0.62, -0.95]], end: [0.1, 0.75, -0.75], thick: 0.4 };
  return {
    frame, style: 'chitin', gloss: 0.8, headR: 0.24, eye: look('#c8e83a', '#f4ffb0', { sclera: '#8aa81f', irisR: 0.95, pupilR: 0.1 }), eyeGlow: 0.35, glow: '#c8ff3a',
    head: orbHead({ at, s: 1.15, skull: [0.125, 0.085, 0.085], eye: { p: [0.13, 0.055, 0.03], r: 0.062, yaw: 0.9, open: 1 }, snout: { L: 0.05, r: [0.07, 0.03], drop: 0.13 } }),
    extra: [...wingBones(frame, w), ...tailOf(frame, [[0, 1.0, -0.12], [0, 0.95, -0.42], [0, 0.78, -0.8], [0, 0.62, -1.12]], [0.13, 0.17, 0.14, 0.03], 1), ...mirrored([
      cap([0.7, 1.34, -0.03], [0.82, 1.02, 0.16], 0.075, 0.06, 'elbow_L'), cap([0.82, 1.02, 0.16], [0.84, 1.12, 0.62], 0.06, 0.05, 'elbow_L'),
      cap([0.12, 1.3, 0.1], [0.36, 1.12, 0.36], 0.035, 0.028, 'torso'), cap([0.36, 1.12, 0.36], [0.3, 0.98, 0.6], 0.028, 0.014, 'torso', 4)])],
    tint: tints(stripes('#2a4a12', 34, 0.45, (v) => (v.z < -0.2 ? 1 : 0.3)), wash('#d8a83a', (v) => v.reg[1] * 0.4)),
    parts: (b, body) => {
      membrane(b.wet, body, w, '#a8c86a', 0.05);
      both((s) => {
        const e = body.rigid(bone(s, 'elbow_L')), hd = body.rigid('head');
        blade(b.ivory, [X(s, [0.84, 1.14, 0.6]), X(s, [0.85, 1.02, 0.82]), X(s, [0.84, 0.66, 0.84]), X(s, [0.82, 0.38, 0.6])], (t) => 0.075 * Math.pow(1 - t, 0.6), [s, 0, 0.1], 0.25, '#2a3a12', '#e8d89a', e, 10, 20);
        for (let i = 0; i < 7; i++) horn(b.ivory, [X(s, [0.83, 1.02 + i * 0.012, 0.22 + i * 0.058]), X(s, [0.835, 0.95 + i * 0.012, 0.25 + i * 0.058]), X(s, [0.84, 0.9 + i * 0.012, 0.29 + i * 0.058])], 0.014, e, '#1f2a0c', '#d8c88a', 4, 7);
        b.soft.sweep({ pts: [X(s, [0.03, 2.07, 0.36]), X(s, [0.12, 2.3, 0.45]), X(s, [0.3, 2.45, 0.3]), X(s, [0.44, 2.42, 0.05])].map(v3), segs: 6, rings: 24, r: (t) => 0.01 * (1 - t * 0.8), color: () => C('#3a4a1a'), skin: hd });
        horn(b.ivory, [X(s, [0.03, 1.83, 0.37]), X(s, [0.06, 1.77, 0.43]), X(s, [0.01, 1.73, 0.45])], 0.018, body.rigid('jaw'), '#1f2a0c', '#b8a86a', 4);
      });
      pauldron(b, body, -0.11, { r: 0.14, col: '#4a6a1f', rim: '#d8c86a', buf: 'ivory', spikes: 2 });
    },
  };
});

const wraith = creature('Wraith', () => {
  const at: V3 = [0, 1.86, 0.2];
  const frame = legless(biped({ sh: 0.38, chest: [0.25, 0.26, 0.17], belly: [0.15, 0.24, 0.11], hips: [0.16, 0.14, 0.13], arm: 0.5, fore: 0.55, leg: 1, hand: 1.25, nail: 0.1, feet: 'plant', neck: [0.07, 0.06], head: at, muscle: 0.6 }));
  return {
    frame, head: skullHead({ at, s: 1.12, ember: 1.2, col: '#bcd4de' }), style: 'hide', gloss: 0.4, headR: 0.3, eye: ember('#4ac8ff', '#ffffff'), eyeGlow: 2.4, glow: '#7ae4ff', flesh: '#0c1a26', nails: ['#8ac8e0', '#e8fbff'],
    extra: [cap([0, 0.95, 0], [0, 0.45, -0.1], 0.14, 0.05, 'pelvis', 0, 0.08)], tint: tints(cracks('#7ae4ff', 9, 0.022, (v) => smooth(1.7, 1.2, v.y) * 0.9)),
    parts: (b, body) => {
      hood(b.soft, body, at, 1.25, '#1c3040', 1.1); robe(b.soft, body, frame, { col: '#1c3040', y0: 1.12, y1: 0.28, flare: 0.3, tear: 0.55, float: true, z: -0.28 }); robe(b.soft, body, frame, { col: '#35566a', y0: 1.1, y1: 0.5, flare: 0.2, tear: 0.6, float: true, z: -0.2, folds: 8 });
      cape(b.soft, body, { col: '#1c3040', sh: 0.42, y1: 0.35, tear: 0.6, wide: 1.4 }); wrap(b.soft, body, frame, { y: [1.05, 1.66], col: '#28424f', off: 0.02 }); hoop(b.metal, [0, 1.12, 0], [0.19, 0, 0], [0, 0, 0.155], 0.022, '#8aa4b0', body.rigid('torso'), 0.3);
      both((s) => { const e = body.rigid(bone(s, 'elbow_L')); for (let i = 0; i < 9; i++) { const a = i * 0.7; blade(b.soft, [X(s, [0.86 + Math.cos(a) * 0.06, 1.12, 0.02 + Math.sin(a) * 0.06]), X(s, [0.95 + Math.cos(a) * 0.13, 0.9, 0.0 + Math.sin(a) * 0.12]), X(s, [0.98 + Math.cos(a) * 0.16, 0.6 + 0.1 * Math.sin(i * 5), -0.06 + Math.sin(a) * 0.14])], (t) => 0.06 * (1 - t * 0.6), [Math.cos(a) * s, 0, Math.sin(a)], 0.08, '#28424f', '#11202a', e); } for (let i = 0; i < 4; i++) crystal(b.glow, X(s, [0.42 + i * 0.05, 1.78 - i * 0.03, -0.04]), [s * (0.3 + i * 0.25), 1, -0.2], 0.03, 0.26 - i * 0.04, '#9aeaff', body.rigid(bone(s, 'arm_L')), 1.2); });
      weapon(b, body, 'staff', { d: -0.07, wood: '#5a7a8a', glow: '#9af0ff' });
    },
  };
});

const scarecrow = creature('Scarecrow', () => {
  const at: V3 = [0, 1.9, 0.18];
  const frame = biped({ sh: 0.42, chest: [0.27, 0.27, 0.2], belly: [0.22, 0.26, 0.19], hips: [0.2, 0.14, 0.16], arm: 0.7, fore: 0.72, leg: 0.68, hand: 1.1, nail: 0.12, feet: 'root', neck: [0.09, 0.08], head: at, muscle: 0.6 });
  const face = onHead(at, 1.25, [ell([0.062, 0.05, 0.13], [0.038, 0.032, 0.06], 'head', 3, 0.008, [0, 0, 0.45], true), cap([0, -0.045, 0.16], [0.075, -0.025, 0.13], 0.016, 0.01, 'jaw', 3, 0.006, true)]);
  return {
    frame, head: { prims: [ell([0, 1.94, 0.18], [0.17, 0.2, 0.18], 'head', 1, 0.05), cap([0, 1.78, 0.18], [0, 1.73, 0.17], 0.1, 0.13, 'neck', 1, 0.03), ...face], eyes: [1, -1].map((s) => ({ p: [s * 0.076, 1.965, 0.31] as V3, r: 0.024, yaw: 0 })), finish: () => undefined },
    style: 'bark', gloss: 0, headR: 0.3, eye: ember('#ff8a12', '#fff2a0'), eyeGlow: 2.2, glow: '#ffa01a', flesh: '#160c06', nails: ['#2a1a0c', '#8a6a3a'], tint: wash('#7a5a2a', (v) => 0.35 * noise3(v.x * 60, v.y * 60, v.z * 60)),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), t = body.rigid('torso');
      // Sombrero ajado
      b.soft.mesh(new THREE.LatheGeometry([[0.001, 0.42], [0.05, 0.4], [0.11, 0.22], [0.17, 0.05], [0.2, 0.02], [0.34, -0.03], [0.42, 0.0], [0.4, -0.02], [0.19, -0.01]].map((p) => new THREE.Vector2(...(p as [number, number]))), 40), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.12, 0, 0.14)).setPosition(0, 2.08, 0.16), C('#4a3420'), hd);
      hoop(b.soft, [0, 2.12, 0.16], [0.185, 0.026, 0], [0, 0.02, 0.185], 0.02, '#8a2a1a', hd);
      for (let i = 0; i < 5; i++) for (const k of [-1, 1]) b.soft.sweep({ pts: [v3([-0.07 + i * 0.035, 1.835 + k * 0.02 + Math.abs(i - 2) * 0.007, 0.375]), v3([-0.066 + i * 0.035, 1.835 - k * 0.02 + Math.abs(i - 2) * 0.007, 0.375])], segs: 5, rings: 3, r: () => 0.0045, color: () => C('#120a06'), skin: hd });
      wrap(b.soft, body, frame, { y: [1.0, 1.72], a: [0.28, 6.0], col: '#5a2f22', off: 0.03 }); robe(b.soft, body, frame, { col: '#5a2f22', y0: 1.0, y1: 0.55, flare: 0.14, tear: 0.35, open: 0.3 });
      const straw = (root: V3, dir: V3, n: number, L: number, sk: ReturnType<typeof body.rigid>, seed: number) => { const rd = rng(seed); for (let i = 0; i < n; i++) { const d = v3([dir[0] + (rd() - 0.5) * 1.3, dir[1] + (rd() - 0.5) * 1.3, dir[2] + (rd() - 0.5) * 1.3]).normalize(), p = v3(root), l = L * (0.6 + rd() * 0.7); b.soft.sweep({ pts: [p, p.clone().addScaledVector(d, l * 0.5), p.clone().addScaledVector(d, l).add(new THREE.Vector3(0, -l * 0.2, 0))], segs: 4, rings: 4, r: () => 0.0055, color: () => C('#c8a04a').multiplyScalar(0.6 + rd() * 0.5), skin: sk }); } };
      const n = Math.round(70 / q);
      both((s) => { straw(X(s, [0.95, 0.96, 0.07]), [s * 0.5, -1, 0.3], n, 0.24, body.rigid(bone(s, 'elbow_L')), 3); straw(X(s, [0.28, 0.2, 0]), [0, -0.8, 0], n / 2, 0.18, body.rigid(bone(s, 'knee_L')), 5); straw(X(s, [0.36, 1.76, 0]), [s * 0.6, 0.5, 0], n / 2, 0.2, t, 6); }); straw([0, 1.72, 0.12], [0, 0, 0.6], n, 0.22, t, 9); straw([0, 1.35, 0.2], [0, -0.3, 1], n / 2, 0.16, t, 10);
      weapon(b, body, 'scythe', { d: -0.03, k: 1.15, steel: '#7a6a5a', dir: [0, 0.8, 0.6] });
      for (const s of [1]) { ball(b.soft, [s * 0.4, 1.95, -0.02], [0.05, 0.05, 0.085], '#15131a', body.rigid('arm_L')); ball(b.soft, [s * 0.4, 2.02, 0.05], 0.035, '#15131a', body.rigid('arm_L')); horn(b.ivory, [[0.4, 2.02, 0.08], [0.4, 2.01, 0.12], [0.4, 1.995, 0.15]], 0.014, body.rigid('arm_L'), '#c8862a', '#3a2a1a', 3); }
    },
  };
});

const ironGolem = creature('IronGolem', () => {
  const at: V3 = [0, 1.8, 0.22];
  const frame = biped({ sh: 0.6, chest: [0.47, 0.35, 0.33], belly: [0.27, 0.24, 0.23], hips: [0.31, 0.17, 0.24], arm: 1.3, fore: 1.75, leg: 1.35, hand: 1.55, nail: 0, feet: 'plant', neck: [0.2, 0.16], head: at, muscle: 0.8 });
  return {
    frame, head: helmHead({ at, s: 1.12, slit: 1.6 }), style: 'stone', gloss: 0.5, headR: 0.03, eye: ember('#ff7a12', '#fff4b0'), eyeGlow: 2, glow: '#ff7a12', extra: [ell([0, 1.5, 0.33], [0.13, 0.13, 0.08], 'torso', 3, 0.02, undefined, true), ell([0, 1.5, 0.24], 0.1, 'torso', 5, 0.01)],
    tint: tints(wash('#7a3a1c', (v) => smooth(0.5, 0.7, fbm3(v.x * 5, v.y * 5, v.z * 5)) * 0.7), cracks('#ff6a10', 5, 0.03, (v) => smooth(0.5, 0.62, fbm3(v.x * 2.5 + 4, v.y * 2.5, v.z * 2.5)))),
    parts: (b, body) => {
      const t = body.rigid('torso'), ir = '#4c4a4a', br = '#9a7436';
      hoop(b.metal, [0, 1.5, 0.35], [0.15, 0, 0], [0, 0.15, 0], 0.032, br, t); for (let i = -1; i <= 1; i++) b.metal.sweep({ pts: [v3([i * 0.07, 1.38, 0.36]), v3([i * 0.07, 1.62, 0.36])], segs: 8, rings: 6, r: () => 0.013, color: () => C(ir), skin: t });
      pauldron(b, body, 0.15, { r: 0.29, col: ir, rim: br, n: 4 }); limbs(b, body, 0.15, { col: ir, rim: br, arm: 1.85, leg: 1.38 }); hoop(b.metal, [0, 1.06, 0.01], [0.33, 0, 0], [0, 0, 0.27], 0.045, br, t);
      for (const x of [-0.2, 0.2]) { b.metal.sweep({ pts: [v3([x, 1.6, -0.3]), v3([x * 1.1, 2.0, -0.36]), v3([x * 1.15, 2.26, -0.38])], segs: 16, rings: 16, r: (k) => 0.075 + (k > 0.9 ? 0.02 : 0), color: () => C(ir), skin: t }); for (let i = 0; i < 4; i++) flame(b.glow, [x * 1.15 + (i % 2 - 0.5) * 0.05, 2.24, -0.38 + (i > 1 ? 0.03 : -0.03)], 0.2 + 0.05 * i, 0.035, t); }
      const rd = rng(5); for (let i = 0; i < 34; i++) { const a = rd() * 6.28, p = body.cast([Math.sin(a) * 0.4, 1.2 + rd() * 0.5, Math.cos(a) * 0.9], [-Math.sin(a) * 0.4, 0, -Math.cos(a)]); if (Math.hypot(p.x, p.y - 1.5) > 0.2) ball(b.metal, [p.x, p.y, p.z], 0.018, br, t); }
    },
  };
});

const bear = creature('Bear', (cfg) => {
  const at: V3 = [0, 1.16, 0.88];
  const frame = quadruped({ y: 0.9, front: 0.42, rear: -0.46, width: 0.22, chest: [0.33, 0.37, 0.36], belly: [0.31, 0.29, 0.5], hips: [0.31, 0.31, 0.32], legF: 1.55, legR: 1.45, feet: 'paw', neck: [0.26, 0.18], head: at, tail: [0.14, 0.07], nail: 0.1 });
  return {
    frame, head: muzzleHead({ at, s: 1.35, skull: [0.14, 0.12, 0.14], L: 0.17, w: [0.075, 0.05], drop: 0.045, gape: 0.03, eye: { p: [0.072, 0.045, 0.1], r: 0.017, yaw: 0.45 }, brow: 1.2, teeth: { n: 8, len: 0.02, fang: 2.2 }, nose: 'wet' }), style: 'fur', headR: 0.34, extra: onHead(at, 1.35, [ell([0.12, 0.12, -0.03], [0.045, 0.045, 0.025], 'head', 0, 0.02)]),
    eye: look('#7ae0ff', '#f0ffff', { sclera: '#1a3a4a' }), eyeGlow: 1, glow: '#7ae0ff', nails: ['#1a1a1c', '#a8b8c0'], tint: cracks('#5ad8ff', 6, 0.03, (v) => (v.y > 0.9 ? 1 : 0.4)),
    parts: (b, body, q) => {
      fur(b.soft, body, { d: 0.021 * q, w: 0.012, a: cfg.materials.secondaryColor, z: cfg.materials.primaryColor, lift: 0.28, on: (v) => v.reg[3] < 0.2 && v.reg[4] < 0.5 && !(v.z > 1.02 && v.y > 0.95), len: (p) => (p[2] > 0.75 ? 0.055 : p[1] > 1.1 ? 0.13 : 0.1), flow: (p) => [0, -0.55, p[2] > 0.7 ? -1 : -0.7] });
      const rd = rng(4); for (let i = 0; i < 13; i++) { const z = 0.5 - i * 0.085, x = (rd() - 0.5) * 0.26, p = body.cast([x, 2, z], [0, -1, 0]); crystal(b.glow, [p.x, p.y - 0.02, p.z], [x * 1.5, 1, -0.45], 0.035 + rd() * 0.03, 0.2 + rd() * 0.26, '#8ae8ff', body.skinAt(p.x, p.y, p.z), 1.15); }
      both((s) => { for (let i = 0; i < 3; i++) blade(b.ivory, [X(s, [0.27 + i * 0.03, 1.1, 0.52 - i * 0.12]), X(s, [0.4, 1.05, 0.5 - i * 0.12]), X(s, [0.44, 0.86, 0.48 - i * 0.12])], (t) => 0.075 * Math.sin(Math.PI * (0.2 + t * 0.75)), [s, 0.4, 0], 0.2, '#5a5248', '#d8ccb0', body.rigid(bone(s, 'arm_L'))); });
    },
  };
});

const raptor = creature('Raptor', () => {
  const at: V3 = [0, 1.62, 0.72];
  const frame = quadruped({ y: 1.0, front: 0.3, rear: -0.12, width: 0.17, chest: [0.17, 0.22, 0.25], belly: [0.16, 0.18, 0.3], hips: [0.18, 0.21, 0.24], legF: 0.6, legR: 1.4, feet: 'paw', neck: [0.14, 0.09], head: at, tail: [1.3, 0.13], nail: 0.075 });
  // Brazos cortos: recoge las patas delanteras
  frame.prims = frame.prims.filter((p) => !/^elbow/.test(p.bone) && !(/^arm/.test(p.bone) && p.b)); frame.claws = frame.claws.filter((c) => !c.bone.startsWith('elbow'));
  Object.assign(frame.joints, { elbow_L: [0.22, 0.86, 0.36], elbow_R: [-0.22, 0.86, 0.36] });
  const hands = mirrored([cap([0.17, 1.02, 0.36], [0.22, 0.84, 0.36], 0.06, 0.045, 'arm_L'), cap([0.22, 0.84, 0.36], [0.2, 0.86, 0.58], 0.042, 0.03, 'elbow_L'), ...[-0.03, 0, 0.03].map((d) => cap([0.2 + d * 0.5, 0.86, 0.58], [0.2 + d, 0.8, 0.68], 0.018, 0.012, 'elbow_L', 4, 0.012))]);
  return {
    frame, head: muzzleHead({ at, s: 1.12, skull: [0.09, 0.085, 0.13], L: 0.25, w: [0.066, 0.04], drop: 0.035, gape: 0.04, eye: { p: [0.068, 0.045, 0.06], r: 0.024, yaw: 0.85 }, brow: 1.5, teeth: { n: 14, len: 0.021, fang: 1.6 }, nose: 'slit' }), extra: hands, style: 'scales', gloss: 0.3, headR: 0.34,
    eye: look('#e8a81a', '#fff4a0', { pupil: 'slit', pupilR: 0.3, sclera: '#e8a81a' }), eyeGlow: 0.5, glow: '#ffd23a', tint: tints(stripes('#1a1812', 24, 0.85, (v) => (v.y > 0.8 ? 1 : 0.2)), wash('#c8442a', (v) => (v.z > 0.6 ? v.reg[2] * 0.9 : 0))),
    parts: (b, body) => {
      both((s) => { for (const d of [-0.03, 0, 0.03]) horn(b.ivory, [X(s, [0.2 + d, 0.8, 0.675]), X(s, [0.2 + d, 0.76, 0.71]), X(s, [0.2 + d, 0.71, 0.7])], 0.013, body.rigid(bone(s, 'elbow_L')), '#1a1612', '#b8a884', 4, 8); horn(b.ivory, [X(s, [0.17, 0.08, 0.02]), X(s, [0.16, 0.2, 0.09]), X(s, [0.16, 0.16, 0.17])], 0.026, body.rigid(bone(s, 'knee_L')), '#1a1612', '#b8a884', 8); });
      const rd = rng(6), cols = [['#7a1f12', '#e8662a'], ['#1a2a3a', '#3a7a9a']];
      for (let i = 0; i < 26; i++) { const t = i / 25, p = t < 0.4 ? body.cast([0, 1.95 - t * 1.4, 0.35 - t * 0.6], [0, -0.35, 1]) : body.cast([0, 1.6, 0.25 - (t - 0.4) * 2.7], [0, -1, 0]), L = 0.2 * (1 - t * 0.5), [a, z] = cols[i % 2]; if (p.z > 0.8 || p.y < 0.4) continue; for (const k of [-1, 0, 1]) blade(b.soft, [[p.x, p.y - 0.01, p.z], [p.x + k * L * 0.25, p.y + L * 0.55, p.z - L * 0.45], [p.x + k * L * 0.4, p.y + L * 0.75, p.z - L * 1.05]], (w) => 0.026 * Math.sin(Math.PI * Math.min(0.96, 0.18 + w * 0.78)), [1, 0.3, 0], 0.12, a, z, body.skinAt(p.x, p.y, p.z), 6, 6); }
      both((s) => { for (let i = 0; i < 7; i++) blade(b.soft, [X(s, [0.22, 0.86, 0.38 + i * 0.028]), X(s, [0.29, 0.76, 0.3 + i * 0.03]), X(s, [0.32, 0.6 + rd() * 0.05, 0.2 + i * 0.035])], (w) => 0.028 * Math.sin(Math.PI * Math.min(0.96, 0.2 + w * 0.76)), [s, 0.2, 0], 0.1, '#1a2a3a', '#e8662a', body.rigid(bone(s, 'elbow_L')), 6, 6); });
    },
  };
});

const crab = creature('Crab', () => {
  const y = 0.66, { frame, tips } = bug({ y, thorax: [0.5, 0.22, 0.4], abdomen: { at: [0, y, -0.28], r: [0.42, 0.18, 0.22] }, head: { at: [0, y + 0.02, 0.36], r: [0.28, 0.13, 0.12] }, kneeH: 0.95, leg: 1.35, legs: [[0.14, 0.28, 0.46, 1.15, true], [-0.02, -0.02, 0.0, 1.22, false], [-0.16, -0.32, -0.48, 1.15, false]] });
  const claw = (s: 1 | -1, K: number): Prim[] => { const A = bone(s, 'arm_L'), c: V3 = [s * (0.66 + 0.1 * K), 0.86 + 0.1 * K, 0.8], q = (x: number, dy: number, z: number): V3 => [c[0] + s * x * K, c[1] + dy * K, c[2] + z * K]; return [cap([s * 0.42, y, 0.28], [s * 0.72, y + 0.06, 0.46], 0.1, 0.1, A), cap([s * 0.72, y + 0.06, 0.46], q(0, -0.05, -0.12), 0.1, 0.1 * K, A), ell(c, [0.17 * K, 0.21 * K, 0.23 * K], A, 2, 0.03), cap(q(0.03, 0.1, 0.12), q(-0.02, 0.06, 0.58), 0.11 * K, 0.022 * K, A, 2), cap(q(0, -0.08, 0.14), q(-0.03, -0.02, 0.5), 0.075 * K, 0.018 * K, A, 2)]; };
  const E: V3 = [0.15, y + 0.33, 0.42];
  return {
    frame, head: { prims: mirrored([cap([0.13, y + 0.1, 0.4], [0.15, y + 0.28, 0.42], 0.035, 0.032, 'head'), ell(E, 0.052, 'head', 0, 0.01), ell([E[0] + 0.01, E[1], E[2] + 0.035], [0.042, 0.032, 0.042], 'head', 3, 0.004, undefined, true)]), eyes: [1, -1].map((s) => ({ p: X(s, E), r: 0.044, yaw: 0.15 * s })), finish: () => undefined }, extra: [...claw(1, 1), ...claw(-1, 1.55)], style: 'stone', gloss: 0.4, headR: 0.1,
    eye: look('#ff8a1a', '#ffe08a', { sclera: '#1a0f0a', pupilR: 0.25 }), eyeGlow: 0.8, glow: '#3ad8e8', nails: ['#1a1412', '#8a7a6a'], tint: tints(moss('#3a7a6a', 0.7), spots('#d8c8a8', 12, 0.22, 0.7, (v) => smooth(0, 0.5, v.ny))),
    parts: (b, body) => {
      bugTips(b, body, tips, 0.03); const rd = rng(9), t = body.rigid('torso');
      for (let i = 0; i < 26; i++) { const x = (rd() - 0.5) * 0.85, z = -0.4 + rd() * 0.7, p = body.cast([x, 1.6, z], [0, -1, 0]); if (p.y < 0.7) continue; const h = 0.05 + rd() * 0.09; b.ivory.sweep({ pts: [v3([p.x, p.y - 0.01, p.z]), v3([p.x + x * 0.05, p.y + h, p.z])], segs: 9, rings: 6, r: (k) => 0.045 * (1 - k * 0.55), bump: (_, a) => 1 + 0.12 * Math.sin(a * 5), color: (k) => C('#8a8274').multiplyScalar(0.6 + k * 0.6), skin: t }); }
      for (let i = 0; i < 6; i++) { const x = [-0.3, -0.1, 0.12, 0.3, 0.02, -0.2][i], z = [-0.2, -0.36, -0.3, -0.12, -0.1, 0.05][i], p = body.cast([x, 1.6, z], [0, -1, 0]); tentacles(b.wet, [0, 1, 2, 3, 4].map((k) => [p.x + Math.cos(k * 1.26) * 0.03, p.y - 0.01, p.z + Math.sin(k * 1.26) * 0.03] as V3), { len: 0.3, r: 0.022, dir: [x * 0.6, 1, -0.2], a: '#7a2a4a', z: '#ff9ab0', skin: t, curl: 0.25, seed: i + 2, segs: 7 }); }
      both((s) => { for (let i = 0; i < 5; i++) b.ivory.sweep({ pts: [v3([s * (0.03 + i * 0.03), y - 0.02, 0.47]), v3([s * (0.03 + i * 0.03), y - 0.12, 0.5])], segs: 6, rings: 4, r: (k) => 0.012 * (1 - k * 0.6), color: () => C('#d8c8a0'), skin: body.rigid('jaw') }); });
    },
  };
});

const gorgon = creature('Gorgon', () => {
  const at: V3 = [0, 1.92, 0.16];
  const frame = biped({ sh: 0.35, chest: [0.24, 0.26, 0.19], belly: [0.15, 0.24, 0.12], hips: [0.24, 0.17, 0.18], arm: 0.62, fore: 0.66, leg: 0.82, hand: 0.9, nail: 0.07, feet: 'plant', neck: [0.085, 0.075], head: at, muscle: 0.7 });
  return {
    frame, head: faceHead({ at, s: 1.08, gaunt: 0.35, jaw: 0.82, ears: 'none', nose: 'hook', brow: 0.75, fangs: 1.8, eyeR: 0.029 }), style: 'scales', gloss: 0.45, headR: 0.27, eye: ember('#a8e81a', '#ffffd0'), eyeGlow: 1.7, glow: '#c0ff3a', extra: tailOf(frame, [[0, 0.95, -0.14], [0.05, 0.5, -0.45], [0.2, 0.14, -0.75], [0.6, 0.08, -0.95]], [0.12, 0.09, 0.06, 0.012], 0),
    tint: wash('#c8c08a', (v) => (v.z > 0.05 && v.y > 1.72 ? 0.35 : v.reg[1] * 0.4)),
    parts: (b, body) => {
      const hd = body.rigid('head'), rd = rng(13);
      for (let i = 0; i < 24; i++) {
        const a = -1.95 + (i % 8) * 0.557, l = Math.floor(i / 8), dir = v3([Math.sin(a), 0.75 - l * 0.55, Math.cos(a + 3.14) * 0.6 + 0.1]).normalize(), p = v3([Math.sin(a) * 0.1, 2.0 - l * 0.03, 0.12 - Math.abs(Math.cos(a)) * 0.05 - l * 0.03]), L = 0.36 + rd() * 0.18, ph = rd() * 6;
        const pt = (t: number) => p.clone().addScaledVector(dir, L * t).add(new THREE.Vector3(Math.sin(ph + t * 6) * 0.07 * t, Math.cos(ph + t * 5) * 0.06 * t - 0.1 * t * t * l, 0.16 * t * t));
        b.ivory.sweep({ pts: [0, 0.25, 0.5, 0.75, 1].map(pt), segs: 9, rings: 22, r: (t) => 0.024 * (t > 0.86 ? 1.35 * Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2 * (t > 0.9 ? 1 : 0))) + 0.05 : 1 - t * 0.2), bump: (t, q) => 1 + 0.05 * Math.sin(t * 90 + q * 3), color: (t, q) => C('#1f4a26').lerp(C('#8aa84a'), 0.35 + 0.35 * Math.sin(t * 34) + (Math.cos(q) > 0.4 ? 0.2 : 0)), skin: hd });
        const h = pt(0.93); for (const k of [-1, 1]) ball(b.glow, [h.x + k * 0.017, h.y + 0.013, h.z + 0.008], 0.0065, '#ffe04a', hd);
      }
      wrap(b.metal, body, frame, { y: [1.4, 1.63], col: '#b08a3a', off: 0.022 }); robe(b.soft, body, frame, { col: '#6a5a8a', y1: 0.12, flare: 0.1, open: 0.32, tear: 0.08 }); hoop(b.metal, [0, 1.05, 0], [0.21, 0, 0], [0, 0, 0.17], 0.024, '#b08a3a', body.rigid('pelvis'));
      limbs(b, body, -0.1, { col: '#b08a3a', arm: 0.68 }); weapon(b, body, 'spear', { d: -0.1, steel: '#b8a05a', dir: [0, 0.85, 0.55] });
    },
  };
});

const panther = creature('Panther', () => {
  const at: V3 = [0, 1.06, 0.76];
  const frame = quadruped({ y: 0.82, front: 0.38, rear: -0.44, width: 0.16, chest: [0.2, 0.25, 0.28], belly: [0.155, 0.16, 0.46], hips: [0.175, 0.19, 0.22], legF: 1.1, legR: 1.1, feet: 'paw', neck: [0.16, 0.125], head: at, tail: [1.05, 0.05], nail: 0.05 });
  return {
    frame, head: muzzleHead({ at, s: 1.18, skull: [0.125, 0.105, 0.12], L: 0.115, w: [0.075, 0.058], drop: 0.03, gape: 0.035, eye: { p: [0.068, 0.045, 0.088], r: 0.025, yaw: 0.4 }, brow: 1.1, teeth: { n: 7, len: 0.018, fang: 3 }, nose: 'wet' }), style: 'fur', gloss: 0.5, headR: 0.25,
    extra: [...onHead(at, 1.18, [ell([0.1, 0.105, -0.02], [0.04, 0.05, 0.02], 'head', 0, 0.02, [0, 0.3, -0.3])]), ...mirrored([cap([0.05, 0.95, 0.2], [0.24, 1.12, 0.02], 0.05, 0.03, 'torso', 2, 0.04), cap([0.24, 1.12, 0.02], [0.3, 1.36, -0.22], 0.03, 0.012, 'torso', 2, 0.02)])],
    eye: look('#b04aff', '#f4d8ff', { pupil: 'slit', pupilR: 0.3, sclera: '#8a2ae0' }), eyeGlow: 1.4, glow: '#b05aff', flesh: '#3a1a3a', nails: ['#1a1020', '#c8a8e8'],
    tint: (v, out) => { const c = cell3(v.x * 9, v.y * 9, v.z * 9); out.lerp(C('#a04aff').multiplyScalar(1.3), smooth(0.2, 0.26, c[0]) * (1 - smooth(0.32, 0.38, c[0])) * (c[2] > 0.45 ? 0.9 : 0) * (v.z < 0.6 ? 1 : 0.2)); },
    parts: (b, body) => {
      const cols: [string, string, string] = ['#e8b0ff', '#8a2ae0', '#1a0830'], rd = rng(3);
      for (let i = 0; i < 34; i++) { const t = i / 33, p = body.cast([(rd() - 0.5) * 0.12, 1.7, 0.6 - t * 1.15], [0, -1, 0]); flame(b.glow, [p.x, p.y - 0.01, p.z], 0.17 * (0.6 + rd() * 0.6), 0.024, body.skinAt(p.x, p.y, p.z), cols, [0, 0, -1.3], (rd() - 0.5) * 0.06); }
      for (let i = 0; i < 12; i++) { const p = body.cast([0.05 * (i / 11), 1.4, -0.95 - i * 0.05], [0, -1, 0]); if (p.y > 0.2) flame(b.glow, [p.x, p.y, p.z], 0.13 + i * 0.012, 0.026, body.skinAt(p.x, p.y, p.z), cols, [0, 0, -0.9]); }
      hoop(b.metal, [0, 0.93, 0.6], [0.175, 0, 0], [0, 0.12, -0.09], 0.022, '#6a6a78', body.rigid('neck'), 0.3);
    },
  };
});

const bison = creature('Bison', () => {
  const at: V3 = [0, 0.98, 0.9];
  const frame = quadruped({ y: 0.98, front: 0.4, rear: -0.5, width: 0.21, chest: [0.33, 0.44, 0.4], belly: [0.29, 0.29, 0.5], hips: [0.25, 0.28, 0.29], legF: 1.25, legR: 1.15, feet: 'pillar', neck: [0.3, 0.2], head: at, tail: [0.5, 0.04], nail: 0 });
  return {
    frame, head: muzzleHead({ at, s: 1.35, skull: [0.14, 0.13, 0.13], L: 0.2, w: [0.095, 0.07], drop: 0.12, gape: 0.012, eye: { p: [0.108, 0.02, 0.07], r: 0.02, yaw: 1 }, brow: 1.3, teeth: { n: 5, len: 0.012, fang: 1 }, nose: 'bull' }), extra: [ell([0, 1.3, 0.28], [0.24, 0.24, 0.32], 'torso', 2, 0.12)], style: 'fur', headR: 0.35,
    eye: ember('#e8b02a', '#fff4b0'), eyeGlow: 0.9, glow: '#ffd23a', flesh: '#2a1a18', tint: tints(wash('#1a120c', (v) => (1 - smooth(0.15, 0.4, v.y)) * 0.7), cracks('#ffc83a', 6, 0.02, (v) => (v.z < -0.1 && v.y > 0.6 ? 0.9 : 0))),
    parts: (b, body, q) => {
      horns(b, body, [[0.15, 1.12, 0.88], [0.36, 1.12, 0.88], [0.46, 1.28, 0.94], [0.4, 1.46, 1.0]], 0.07, '#1a1512', '#cbb890', 60);
      fur(b.soft, body, { d: 0.022 * q, w: 0.013, a: '#1c110a', z: '#7a4e2a', lift: 0.3, on: (v) => v.z > -0.02 && v.y > 0.5 && v.reg[3] < 0.2 && !(v.z > 1.06 && v.y < 1.08), len: (p) => (p[1] < 0.85 ? 0.24 : p[2] > 0.8 ? 0.12 : 0.15), flow: (p) => [0, -1, p[2] > 0.8 ? 0.3 : -0.3] });
      fur(b.soft, body, { d: 0.02 * q, w: 0.008, a: '#120b06', z: '#4a2e1a', on: (v) => v.y < 0.86 && v.z > 0.95 && v.z < 1.2, len: () => 0.3, flow: () => [0, -1, -0.1] });
      const t = body.rigid('torso'); // manta de guerra
      for (let i = 0; i < 2; i++) b.soft.sweep({ pts: Array.from({ length: 17 }, (_, k) => { const a = -1.75 + k * 0.219; return body.cast([Math.sin(a), 0.95 + Math.cos(a), -0.3 - i * 0.02], [-Math.sin(a), -Math.cos(a), 0]).add(new THREE.Vector3(Math.sin(a) * 0.012, Math.cos(a) * 0.012, 0)); }), segs: 10, rings: 40, flat: 0.12, up: v3([0, 1, 0]), r: () => 0.2 - i * 0.06, color: (k) => C(i ? '#d8a83a' : '#8a2418').multiplyScalar(0.8 + 0.2 * Math.sin(k * 60)), skin: t });
      both((s) => { for (let i = 0; i < 4; i++) { const p: V3 = [s * (0.2 + i * 0.012), 0.84 - i * 0.07, 0.78]; ball(b.ivory, p, 0.024, i % 2 ? '#c84a2a' : '#e0d2a8', body.rigid('neck')); } });
    },
  };
});

const shark = creature('Shark', () => {
  const at: V3 = [0, 1.86, 0.3];
  const frame = biped({ sh: 0.5, chest: [0.39, 0.33, 0.28], belly: [0.28, 0.26, 0.23], hips: [0.26, 0.16, 0.2], arm: 1.08, fore: 1.1, leg: 1.02, hand: 1.1, nail: 0.05, feet: 'plant', neck: [0.26, 0.23], head: at, muscle: 1.1 });
  return {
    frame, head: muzzleHead({ at, s: 1.4, skull: [0.14, 0.115, 0.15], L: 0.26, w: [0.105, 0.045], drop: -0.02, gape: 0.055, eye: { p: [0.107, 0.03, 0.06], r: 0.017, yaw: 1.1 }, brow: 0.6, teeth: { n: 17, len: 0.026, fang: 1.1 }, nose: 'slit', tooth: '#f4f0e4', tongue: '#a03a4a' }), style: 'slick', gloss: 0.8, headR: 0.42,
    extra: [...tailOf(frame, [[0, 0.97, -0.14], [0, 0.78, -0.55], [0, 0.75, -0.95]], [0.17, 0.1, 0.045]), ell([0, 1.02, -1.12], [0.022, 0.27, 0.09], 'tailTip', 2, 0.03, [-0.45, 0, 0]), ell([0, 0.62, -1.08], [0.02, 0.16, 0.07], 'tailTip', 2, 0.03, [0.6, 0, 0]), ell([0, 1.8, -0.38], [0.03, 0.27, 0.15], 'torso', 2, 0.05, [-0.6, 0, 0]), ...mirrored([ell([0.92, 1.12, -0.16], [0.025, 0.1, 0.17], 'elbow_L', 2, 0.03, [0.7, 0, 0.4]), ...[0, 1, 2, 3].map((i) => ell([0.25, 1.86 - i * 0.012, 0.16 - i * 0.045], [0.03, 0.075, 0.007], 'neck', 3, 0.004, [0.2, 0.2, 0], true))])],
    eye: look('#c8b03a', '#fff0a0', { sclera: '#d8d0b0', pupilR: 0.42 }), glow: '#3ab8ff', flesh: '#8a2a3a', tint: tints((v, out) => { const f = smooth(-0.1, 0.25, v.nz - Math.abs(v.nx) * 0.8 - v.ny * 0.2) * (v.y < 1.8 ? 1 : 0); mixW(out, f * 0.8); }, spots('#1f3440', 10, 0.26, 0.5, (v) => smooth(0, 0.6, -v.nz)), wash('#c8d0d0', (v) => (Math.abs(v.x * 0.8 + v.y - 1.72) < 0.008 && v.z > 0 ? 0.7 : 0))),
    parts: (b, body) => {
      loincloth(b.soft, body, { a: '#2a4a5a', z: '#0f1f28', belt: '#a8874a', len: 0.42, n: 20, wide: 0.06 }); limbs(b, body, 0.05, { col: '#3a2c22', rim: '#a8874a', arm: 1.12, buf: 'soft' });
      hoop(b.soft, [0, 1.68, 0.05], [0.31, 0, 0], [0, -0.09, 0.27], 0.014, '#2a1c12', body.rigid('torso')); for (let i = -4; i <= 4; i++) { const a = i * 0.24, p = body.cast([Math.sin(a) * 0.5, 1.6 + Math.abs(i) * 0.012, Math.cos(a) * 0.9], [-Math.sin(a) * 0.5, 0, -Math.cos(a)]); blade(b.ivory, [[p.x, p.y + 0.02, p.z + 0.015], [p.x, p.y - 0.03, p.z + 0.025], [p.x, p.y - 0.08, p.z + 0.015]], (t) => 0.024 * (1 - t), [0, 0, 1], 0.35, '#e8dcc0', '#fff8e8', body.rigid('torso')); }
      weapon(b, body, 'trident', { d: 0.05, k: 1.2, steel: '#a88a4a', wood: '#2a4a5a', dir: [0, 0.75, 0.66] });
    },
  };
});
const mixW = (out: THREE.Color, k: number) => out.lerp(C('#c8cec8').multiplyScalar(0.85), k);

const mummy = creature('Mummy', () => {
  const at: V3 = [0, 1.9, 0.17];
  const frame = biped({ sh: 0.42, chest: [0.29, 0.28, 0.2], belly: [0.19, 0.25, 0.15], hips: [0.22, 0.14, 0.16], arm: 0.78, fore: 0.8, leg: 0.8, hand: 1.02, nail: 0.04, feet: 'plant', neck: [0.1, 0.085], head: at, muscle: 0.8 });
  const wrapT = (x: number, y: number, z: number) => Math.abs((((y * 13 + Math.atan2(x, z) * 0.55 + noise3(x * 4, y * 4, z * 4) * 1.1) % 1) + 1) % 1 - 0.5);
  return {
    frame, head: faceHead({ at, s: 1.12, gaunt: 1, jaw: 0.9, ears: 'none', nose: 'hollow', brow: 0.9, fangs: 0.7 }), style: 'hide', gloss: 0, headR: 0.22, eye: ember('#2ac8e8', '#e8ffff'), eyeGlow: 2, glow: '#3ad8f0', flesh: '#2a1c14',
    tint: (v, out) => { if (v.y > 1.75 && v.z > 0.24) return; const w = wrapT(v.x, v.y, v.z); out.copy(C('#cbb98e')).multiplyScalar((0.35 + 0.65 * v.ao) * (0.55 + 0.6 * smooth(0, 0.16, 0.5 - w)) * (0.8 + 0.35 * noise3(v.x * 30, v.y * 60, v.z * 30))); if (noise3(v.x * 7 + 5, v.y * 7, v.z * 7) > 0.72) out.lerp(C('#3a2a1c'), 0.8); },
    parts: (b, body) => {
      const hd = body.rigid('head'), gold = '#c89a2e', t = body.rigid('torso');
      // Nemes: tocado rayado en dos caídas
      for (let k = 0; k < 9; k++) { const a = -2.0 + k * 0.5, s = Math.sin(a), c = Math.cos(a); b.metal.sweep({ pts: [v3([0, 2.12, 0.28]), v3([s * 0.12, 2.12 - 0.02 * Math.abs(s), 0.18 - c * 0.02]), v3([s * 0.2, 1.98, 0.1 - Math.abs(c) * 0.1]), v3([s * 0.21, 1.8, 0.1 - Math.abs(c) * 0.12]), v3([s * 0.19, 1.62, 0.17 - Math.abs(c) * 0.2])], segs: 8, rings: 22, flat: 0.35, up: v3([s, 0.6, -c * 0.3]), r: () => 0.05, color: (q) => C(Math.sin(q * 60) > 0 ? gold : '#1f4a7a'), skin: hd }); }
      hoop(b.metal, [0, 2.045, 0.18], [0.145, 0, 0], [0, 0, 0.168], 0.018, gold, hd); b.metal.sweep({ pts: [v3([0, 2.05, 0.34]), v3([0, 2.12, 0.42]), v3([0, 2.2, 0.38]), v3([0, 2.2, 0.44])], segs: 9, rings: 16, r: (q) => 0.018 + (q > 0.4 && q < 0.8 ? 0.016 : 0), color: () => C(gold), skin: hd });
      wrap(b.metal, body, frame, { y: [1.56, 1.74], col: gold, off: 0.03 }); ball(b.glow, [0, 1.6, 0.25], [0.035, 0.045, 0.02], '#3ad8f0', t);
      const rd = rng(7); for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, on = i < 6 ? bone(s, 'elbow_L') : i < 9 ? 'torso' : bone(s, 'leg_L'), p: V3 = i < 6 ? [s * (0.86 + rd() * 0.1), 1.1 - rd() * 0.1, -0.02] : i < 9 ? [(rd() - 0.5) * 0.4, 1.3 + rd() * 0.2, -0.2] : [s * 0.25, 0.75, -0.08], L = 0.3 + rd() * 0.3; b.soft.sweep({ pts: [v3(p), v3([p[0] + s * 0.05, p[1] - L * 0.4, p[2] - 0.1]), v3([p[0] + s * 0.02, p[1] - L, p[2] - 0.08 - rd() * 0.12])], segs: 6, rings: 12, flat: 0.1, up: v3([0, 0.2, 1]), r: () => 0.024, bump: (q) => 1 + 0.2 * Math.sin(q * 20), color: () => C('#b8a67c'), skin: body.rigid(on) }); }
      robe(b.soft, body, frame, { col: '#d8cba4', y1: 0.6, flare: 0.06, open: 0.2, tear: 0.15 }); bandages(b.soft, body, frame, '#cbb98e', [[1.3, 0.08], [1.4, -0.1], [1.2, 0.05]]); limbs(b, body, -0.03, { col: gold, rim: '#1f4a7a', arm: 0.84 });
      weapon(b, body, 'staff', { d: -0.03, wood: '#a87a28', glow: '#3ad8f0' });
    },
  };
});

const demon = creature('Demon', () => {
  const at: V3 = [0, 1.9, 0.34];
  const frame = biped({ sh: 0.56, chest: [0.44, 0.35, 0.3], belly: [0.29, 0.26, 0.23], hips: [0.28, 0.17, 0.21], arm: 1.25, fore: 1.25, leg: 1.15, hand: 1.2, nail: 0.09, feet: 'hoof', neck: [0.22, 0.17], head: at, muscle: 1.25 });
  const w: WingOptions = { root: [0.16, 1.68, -0.22], elbow: [0.55, 2.3, -0.42], tips: [[1.5, 2.6, -0.6], [1.6, 1.8, -0.72], [1.2, 1.15, -0.66]], end: [0.16, 1.25, -0.28], thick: 1.3 };
  return {
    frame, head: muzzleHead({ at, s: 1.28, skull: [0.125, 0.11, 0.13], L: 0.13, w: [0.085, 0.062], drop: 0.05, gape: 0.05, eye: { p: [0.07, 0.045, 0.092], r: 0.021, yaw: 0.4 }, brow: 1.9, teeth: { n: 9, len: 0.024, fang: 2.4 }, nose: 'slit' }), extra: [...wingBones(frame, w), ...tailOf(frame, [[0, 0.97, -0.16], [0, 0.55, -0.6], [0.1, 0.35, -1.0], [0.2, 0.6, -1.35]], [0.1, 0.065, 0.045, 0.02])], style: 'hide', gloss: 0.25, headR: 0.3,
    eye: ember('#ff9a1a', '#fffad0'), eyeGlow: 2, glow: '#ff6a12', flesh: '#5a1208', tint: tints(cracks('#ff5a0a', 5.5, 0.032, (v) => smooth(0.45, 0.6, fbm3(v.x * 2.4, v.y * 2.4, v.z * 2.4))), wash('#140806', (v) => smooth(0.6, 0.1, v.y) * 0.8)),
    parts: (b, body) => {
      membrane(b.soft, body, w, '#4a120c', 0.25); horns(b, body, [[0.1, 2.04, 0.32], [0.3, 2.16, 0.22], [0.44, 2.36, 0.3], [0.38, 2.6, 0.5]], 0.075, '#140c0a', '#8a3a22', 80); horns(b, body, [[0.14, 1.93, 0.28], [0.26, 1.88, 0.24], [0.3, 1.76, 0.36]], 0.035, '#140c0a', '#8a3a22', 30);
      for (let i = 0; i < 16; i++) { const p = body.cast([Math.sin(i * 2.4) * 0.09, 2.4, 0.38 - i * 0.018], [0, -1, 0]); flame(b.glow, [p.x, p.y - 0.01, p.z], 0.2 + (i % 4) * 0.05, 0.034, body.rigid('head')); }
      blade(b.ivory, [[0.2, 0.6, -1.33], [0.23, 0.72, -1.46], [0.26, 0.86, -1.54]], (t) => 0.085 * Math.sin(Math.PI * Math.min(0.98, 0.25 + t * 0.73)), [1, 0, 0], 0.25, '#140c0a', '#8a3a22', body.rigid('tailTip'));
      loincloth(b.soft, body, { a: '#2a0f0a', z: '#0c0504', belt: '#8a6a2a', len: 0.5, wide: 0.09 }); box(b.metal, [0, 1.02, 0.26], [0.14, 0.12, 0.05], '#a8823a', body.rigid('pelvis')); limbs(b, body, 0.11, { col: '#2f2a28', rim: '#a8823a', arm: 1.28 });
      weapon(b, body, 'greatsword', { d: 0.11, k: 1.35, steel: '#3a3432', glow: '#ff7a1a' });
    },
  };
});

export const HORDE_B: Record<string, Build> = {
  v2_mantis_segadora: mantis, v2_espectro_glacial: wraith, v2_espantapajaros: scarecrow, v2_golem_forja: ironGolem, v2_oso_espectral: bear, v2_raptor_salvaje: raptor, v2_cangrejo_titan: crab,
  v2_gorgona_jade: gorgon, v2_pantera_sombria: panther, v2_bisonte_trueno: bison, v2_tiburon_corsario: shark, v2_momia_faraon: mummy, v2_demonio_brasas: demon,
};
