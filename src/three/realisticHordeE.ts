import * as THREE from 'three';
import { anatomy, humanHead } from './realisticAnatomy';
import { rope, scar, strap, whisk } from './realisticHordeD';
import { BipedOptions, Bufs, Frame, biped, faceHead, fur, horn, loincloth } from './realisticKit';
import {
  Build, WingOptions, X, ball, beakHead, blade, bone, both, box, bug, bugTips, cap, cape, creature, ell, hoop, horns, limbs, look, onHead, orbHead, pauldron, plumage, robe, shield, spots, stripes, tailOf, tentacles, tints, wash, weapon, wingBones, wrap,
} from './realisticGear';
import { C, v3 } from './realisticSculpts';
import { PartBuffer, Prim, SkinPoint, V3, fbm3, noise3, rng, smooth } from './sculptCore';

/** Horda E: humanos malditos, guerreros y bichos de cueva. */
export const human = (iris: string, inner: string, veins = 12) => look(iris, inner, { sclera: '#8a7a6a', irisR: 0.62, pupilR: 0.4, veins });
export const lathe = (b: PartBuffer, l: Array<[number, number]>, m: THREE.Matrix4, col: string, skin: SkinPoint, seg = 48, sq = 1, gap = 0) => b.mesh(new THREE.LatheGeometry(l.map((p) => new THREE.Vector2(...p)), seg, gap, Math.PI * 2 - gap * 2).scale(1, 1, sq), m, C(col), skin);
export const at4 = (p: V3, r: V3 = [0, 0, 0]) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p);
/** Mangas de tela con arrugas. */
export const sleeves = (b: Bufs, body: Parameters<typeof strap>[1], d: number, k: number, col: string, long = true) => both((s) => { for (const [p, q, r0, r1, bn] of [[[0.36 + d, 1.72, 0], [0.76 + d, 1.3, -0.03], 0.158 * k, 0.118 * k, 'arm_L'], ...(long ? [[[0.75 + d, 1.34, -0.03], [0.95 + d, 0.96, 0.07], 0.12 * k, 0.13 * k, 'elbow_L']] : [])] as Array<[V3, V3, number, number, string]>) b.soft.sweep({ pts: [v3(X(s, p)), v3(X(s, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.01, (p[2] + q[2]) / 2])), v3(X(s, q))], segs: 18, rings: 16, r: (t) => r0 + (r1 - r0) * t, bump: (t, a) => 1 + 0.05 * Math.sin(t * 16 + a * 2) + 0.04 * Math.sin(a * 5 + t * 6), color: (t) => C(col).multiplyScalar(0.85 + 0.2 * Math.sin(t * 16)), skin: body.rigid(bone(s, bn)) }); });
export const strands = (b: PartBuffer, n: number, root: (i: number, r: number) => V3, d: V3, len: number, w: number, a: string, z: string, skin: SkinPoint, seed = 3) => { const rd = rng(seed); for (let i = 0; i < n; i++) { const p = root(i, rd()), L = len * (0.7 + rd() * 0.5), j = (rd() - 0.5) * 0.1; blade(b, [p, [p[0] + d[0] * L * 0.4 + p[0] * 0.25 + j, p[1] + d[1] * L * 0.45, p[2] + d[2] * L * 0.6], [p[0] + d[0] * L + p[0] * 0.3 + j * 1.6, p[1] + d[1] * L, p[2] + d[2] * L]], (t) => w * (1 - t * 0.85), [p[0], 0.2, p[2]], 0.35, i % 3 ? a : z, z, skin, 4, 6); } };

const samurai = creature('Samurai', () => {
  const at: V3 = [0, 1.89, 0.14];
  const frame = biped({ sh: 0.37, chest: [0.26, 0.27, 0.18], belly: [0.2, 0.25, 0.155], hips: [0.2, 0.14, 0.155], arm: 0.72, fore: 0.74, leg: 0.8, hand: 0.95, nail: 0.008, feet: 'plant', neck: [0.1, 0.08], head: at });
  return {
    frame, head: humanHead({ at, s: 1.12, brow: 1.5, jaw: 1.05, gaunt: 0.9, nose: 1.15, open: 0.016, ears: false }), style: 'hide', gloss: 0.5, headR: 0.24, fine: [{ c: [0, 1.88, 0.24], r: 0.19, voxel: 0.36 }], eye: look('#8a1a12', '#e05a3a', { sclera: '#3a1a14', irisR: 0.6, pupilR: 0.3, veins: 20 }), eyeGlow: 0.35, flesh: '#3a0c0a', nails: ['#6a5a48', '#a89478'],
    tint: tints(wash('#6e1410', (v) => (v.y > 1.72 && v.y < 1.885 && v.z > 0.16 ? 1 : 0)), wash('#b89a4a', (v) => (v.y > 1.72 && v.z > 0.2 && Math.abs(v.y - 1.8) < 0.006 && Math.abs(v.x) > 0.045 ? 0.8 : 0))),
    parts: (b, body) => {
      const hd = body.rigid('head'), jw = body.rigid('jaw'), tor = body.rigid('torso'), pv = body.rigid('pelvis'), K = at4([0, 1.93, 0.125]);
      // Kabuto: casco de láminas, visera, cuernos y protector de nuca
      lathe(b.metal, [[0.001, 0.185], [0.03, 0.182], [0.09, 0.16], [0.14, 0.105], [0.162, 0.04], [0.165, 0.012]], K, '#24262c', hd, 48, 1.12);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; b.metal.sweep({ pts: [0.02, 0.4, 0.75, 1].map((t) => { const e = t * 1.45; return v3([Math.sin(a) * 0.169 * Math.sin(e), 1.93 + 0.012 + 0.175 * Math.cos(e), 0.125 + Math.cos(a) * 0.19 * Math.sin(e)]); }), segs: 5, rings: 12, r: () => 0.0045, color: () => C('#8a6a2a'), skin: hd }); }
      ball(b.metal, [0, 2.12, 0.125], [0.022, 0.012, 0.022], '#b8923a', hd);
      for (let k = 0; k < 5; k++) lathe(b.metal, [[0.168 + k * 0.021, 0.012 - k * 0.036], [0.19 + k * 0.021, -0.026 - k * 0.036]], at4([0, 1.93, 0.125], [0, 0, 0]), k % 2 ? '#1e2026' : '#5a1612', hd, 40, 1.1, 0.98 + k * 0.05);
      b.metal.mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 24, 2.0), at4([0, 1.948, 0.155], [1.35, 0, 0]).multiply(new THREE.Matrix4().makeRotationZ(0.57)), C('#24262c'), hd);
      both((s) => { b.metal.sweep({ pts: [v3([s * 0.012, 1.985, 0.325]), v3([s * 0.1, 2.07, 0.34]), v3([s * 0.18, 2.22, 0.31]), v3([s * 0.17, 2.36, 0.27])], segs: 8, rings: 24, flat: 0.3, up: v3([0, 0, 1]), r: (t) => 0.026 * (1 - t * 0.85), color: () => C('#c89a34'), skin: hd }); });
      lathe(b.metal, [[0.001, 0.012], [0.045, 0.009], [0.05, 0]], at4([0, 1.985, 0.335], [1.45, 0, 0]), '#c89a34', hd, 24);
      both((s) => { for (let i = 0; i < 9; i++) whisk(b.soft, [s * (0.008 + i * 0.004), 1.823, 0.317 - i * 0.002], [s * (0.09 + i * 0.006), 1.79 - i * 0.006, 0.31 - i * 0.004], hd, 0.0032, '#c8c0b0'); horn(b.ivory, [[s * 0.026, 1.795, 0.283], [s * 0.027, 1.812, 0.298], [s * 0.027, 1.832, 0.3]], 0.0065, jw, '#a89050', '#e8dcb0', 4, 6); });
      strands(b.soft, 26, (i) => { const a = (i / 25) * 6.283; return [Math.sin(a) * 0.012, 1.762, 0.262 + Math.cos(a) * 0.01]; }, [0, -1, 0.15], 0.13, 0.006, '#c8c0b0', '#8a8478', jw);
      // Do: coraza lacada con cordones
      wrap(b.metal, body, frame, { y: [1.04, 1.68], col: '#1e2128', off: 0.034, rib: 0.012, seg: 56 }); for (let r = 0; r < 6; r++) for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, y = 1.1 + r * 0.098, p = body.cast([Math.sin(a) * 0.8, y, Math.cos(a) * 0.8], [-Math.sin(a), 0, -Math.cos(a)]); if (Math.hypot(p.x, p.z) > 0.36) continue; blade(b.soft, [[p.x + Math.sin(a) * 0.05, y - 0.028, p.z + Math.cos(a) * 0.05], [p.x + Math.sin(a) * 0.053, y + 0.03, p.z + Math.cos(a) * 0.053]], () => 0.0085, [Math.sin(a), 0, Math.cos(a)], 0.4, '#8a1c16', '#a8281e', tor, 5, 2); }
      const sk0 = robe(b.soft, body, frame, { col: '#24201e', y1: 0.4, flare: 0.1, folds: 13, tear: 0.04 }); sleeves(b, body, -0.08, 0.8, '#3a3430');
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.45, S = Math.sin(a), Q = Math.cos(a); for (let k = 0; k < 4; k++) { const P = sk0(a, 0.09 + k * 0.13, 0.03), y = P.y; void S; box(b.metal, [P.x, y, P.z], [0.19 + k * 0.008, 0.095, 0.014], k % 2 ? '#5a1612' : '#1e2128', pv, [-0.22 * Q, a, 0]); } }
      both((s) => { const sk = body.rigid(bone(s, 'arm_L')); for (let k = 0; k < 6; k++) box(b.metal, [s * (0.5 + k * 0.012), 1.7 - k * 0.062, 0.0], [0.022, 0.074, 0.27], k % 2 ? '#5a1612' : '#1e2128', sk, [0, 0, s * (0.42 - k * 0.03)]); box(b.metal, [s * 0.44, 1.755, 0], [0.13, 0.03, 0.25], '#8a6a2a', sk, [0, 0, -s * 0.5]); });
      limbs(b, body, -0.08, { col: '#1e2128', rim: '#8a1c16', arm: 0.8, leg: 0.9 }); hoop(b.soft, [0, 1.06, 0], [0.265, 0, 0], [0, 0, 0.225], 0.026, '#b8923a', pv);
      const sk = body.rigid('elbow_R'), Y = v3([0.12, 0.62, 0.78]).normalize(), H = v3([-0.955, 0.7, 0.15]); // katana
      b.soft.sweep({ pts: [H.clone().addScaledVector(Y, -0.2), H.clone().addScaledVector(Y, 0.12)], segs: 8, rings: 20, r: () => 0.019, bump: (t, a) => 1 + 0.18 * Math.sin(t * 50 + a * 2), color: (t) => C(Math.sin(t * 50) > 0 ? '#1a1a20' : '#c8bca0'), skin: sk }); b.metal.sweep({ pts: [H.clone().addScaledVector(Y, 0.12), H.clone().addScaledVector(Y, 0.135)], segs: 18, rings: 2, r: () => 0.055, color: () => C('#8a6a2a'), skin: sk });
      b.metal.sweep({ pts: [0.13, 0.45, 0.8, 1.12].map((t) => H.clone().addScaledVector(Y, t).add(new THREE.Vector3(0, 0.07 * t * t, -0.05 * t * t))), segs: 6, rings: 26, flat: 0.24, up: v3([1, 0, 0]), r: (t) => 0.03 * (t > 0.93 ? (1 - t) * 14 : 1), color: () => C('#c8ccd0'), skin: sk });
    },
  };
});

const executioner = creature('Executioner', () => {
  const at: V3 = [0, 1.85, 0.2];
  const o: BipedOptions = { sh: 0.5, chest: [0.36, 0.31, 0.26], belly: [0.36, 0.3, 0.33], hips: [0.3, 0.16, 0.23], arm: 1.05, fore: 1.02, leg: 1.05, hand: 1.12, nail: 0.006, feet: 'plant', neck: [0.18, 0.13], head: at };
  const frame = biped(o);
  return {
    frame, head: humanHead({ at, s: 1.18, jaw: 1.2, ears: false }), extra: [...onHead(at, 1.18, []), ell([0, 1.33, 0.2], [0.25, 0.08, 0.13], 'torso', 0, 0.03), ell([0, 1.53, 0.2], [0.27, 0.09, 0.09], 'torso', 0, 0.03)], style: 'hide', gloss: 0.32, headR: 0.24, fine: [{ c: [0, 1.85, 0.3], r: 0.2, voxel: 0.42 }], eye: human('#4a5a5a', '#8a9a94', 20), flesh: '#9a5e50', nails: ['#6a5444', '#a08a70'],
    tint: tints(scar([-0.3, 1.6, 0.2], [-0.05, 1.42, 0.3], 0.011), scar([0.6, 1.55, 0.13], [0.72, 1.36, 0.1], 0.011), scar([0.08, 1.35, 0.36], [0.2, 1.14, 0.36], 0.012), wash('#5e120e', (v) => 0.75 * smooth(0.62, 0.7, fbm3(v.x * 6, v.y * 6, v.z * 6)) * (Math.abs(v.x) > 0.6 || v.y < 1.4 ? 1 : 0.3)), wash('#2a1a12', (v) => 0.25 * smooth(0.6, 0.75, noise3(v.x * 70, v.y * 30, v.z * 70)))),
    parts: (b, body) => {
      const hd = body.rigid('head'), nk = body.rigid('neck');
      // Capucha de cuero con dos agujeros
      const g = new THREE.SphereGeometry(1, 56, 34), P = g.getAttribute('position'), ix: number[] = [], I = g.getIndex()!;
      const q = new THREE.Vector3(), hole = (x: number, y: number, z: number) => z > 0 && Math.hypot((Math.abs(x) - 0.043) / 0.026, (y - 1.872) / 0.0165) < 1;
      for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); const lo = Math.max(0, -q.y), r = 1 + 0.03 * noise3(q.x * 6, q.y * 9, q.z * 6); P.setXYZ(i, q.x * 0.156 * r * (1 + lo * 0.35), 1.9 + (q.y > 0 ? q.y * 0.2 : q.y * 0.25), 0.205 + q.z * (q.z > 0 ? 0.226 : 0.165) * r * (1 + lo * 0.12) + (q.z > 0.6 && Math.abs(q.x) < 0.2 ? 0.02 * Math.exp(-Math.pow((q.y + 0.12) * 5, 2)) : 0)); }
      for (let i = 0; i < I.count; i += 3) { const t = [0, 1, 2].map((k) => I.getX(i + k)), x = t.reduce((a, k) => a + P.getX(k), 0) / 3, y = t.reduce((a, k) => a + P.getY(k), 0) / 3, z = t.reduce((a, k) => a + P.getZ(k), 0) / 3; if (!hole(x, y, z - 0.2)) ix.push(...t); } g.setIndex(ix); g.computeVertexNormals(); b.soft.mesh(g, new THREE.Matrix4(), C('#2a211c'), hd);
      both((s) => rope(b.soft, Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 6.283; return [s * 0.043 + Math.cos(a) * 0.027, 1.872 + Math.sin(a) * 0.018, 0.425 - Math.pow(s * 0.043 + Math.cos(a) * 0.027, 2) * 4.6]; }), 0.0035, '#6a5a44', hd, 5));
      rope(b.soft, Array.from({ length: 17 }, (_, i): V3 => { const a = (i / 16) * 6.283; return [Math.sin(a) * 0.175, 1.69 + Math.cos(a) * -0.03, 0.14 + Math.cos(a) * 0.19]; }), 0.018, '#8a7450', nk); rope(b.soft, [[0.02, 1.66, 0.33], [0.05, 1.56, 0.36], [0.04, 1.46, 0.37], [0.06, 1.36, 0.4]], 0.016, '#8a7450', body.rigid('torso'));
      wrap(b.soft, body, frame, { y: [1.0, 1.36], a: [-1.25, 1.25], col: '#4a3222', off: 0.022, hem: () => 0 }); robe(b.soft, body, frame, { col: '#4a3222', y0: 1.02, y1: 0.42, flare: 0.05, open: 1.95, folds: 5, tear: 0.1 }); robe(b.soft, body, frame, { col: '#4a3222', y0: 1.02, y1: 0.4, flare: 0.07, folds: 7, tear: 0.12 });
      strap(b.soft, body, frame, { y: 1.45, tilt: 0.27, w: 0.034, col: '#3a261a' }); strap(b.soft, body, frame, { y: 1.45, tilt: -0.27, w: 0.034, col: '#3a261a' }); const bt = strap(b.soft, body, frame, { y: 1.03, w: 0.045, col: '#2e1e14', off: 0.034 }); box(b.metal, [0, 1.03, bt[0].z + 0.012], [0.1, 0.085, 0.018], '#8a7a5a', body.rigid('pelvis'));
      limbs(b, body, 0.05, { col: '#3a261a', rim: '#7a6a4a', arm: 1.13, buf: 'soft' }); limbs(b, body, 0.05, { col: '#2e1e14', rim: '#3a261a', leg: 1.12, buf: 'soft' });
      for (let i = 0; i < 9; i++) b.metal.mesh(new THREE.TorusGeometry(0.026, 0.0075, 6, 14).scale(1, 1.4, 1), at4([0.3, 0.98 - i * 0.05, 0.2 + i * 0.003], [0, i % 2 ? 1.57 : 0, 0]), C('#6a6a68'), body.rigid('leg_L'));
      weapon(b, body, 'axe', { d: 0.05, k: 1.45, steel: '#8a8d90', wood: '#3a2618', dir: [0, 0.66, 0.75] });
    },
  };
});

const plague = creature('PlagueDoctor', () => {
  const at: V3 = [0, 1.88, 0.18];
  const frame = biped({ sh: 0.34, chest: [0.24, 0.27, 0.17], belly: [0.19, 0.25, 0.16], hips: [0.2, 0.14, 0.16], arm: 0.66, fore: 0.7, leg: 0.72, hand: 1.02, nail: 0.002, feet: 'plant', neck: [0.1, 0.085], head: at });
  return {
    frame, head: { ...beakHead({ at, s: 1.12, L: 0.36, hook: 1.5, thick: 1.05, eye: 0.024, col: ['#3a2a1e', '#5a4230'], brow: 0.3 }), eyes: [] }, extra: onHead(at, 1.12, [ell([0.052, 0.045, 0.105], [0.04, 0.04, 0.03], 'head', 0, 0.02, [0, 0.45, 0])]), style: 'hide', headR: 0.24, gloss: 0.25, eye: human('#fff', '#fff'), glow: '#b8e05a', flesh: '#2a1c14', nails: ['#1a1410', '#1a1410'], tint: wash('#2a1e18', (v) => (v.reg[4] > 0.3 || Math.abs(v.x) > 0.55 ? 0.85 : 0)),
    parts: (b, body) => {
      const hd = body.rigid('head'), tor = body.rigid('torso'), el = body.rigid('elbow_L');
      both((s) => { const m = at4([s * 0.069, 1.932, 0.318], [-0.05, s * 0.5, 0]); b.metal.mesh(new THREE.TorusGeometry(0.036, 0.008, 10, 30), m, C('#a8843a'), hd); b.wet.mesh(new THREE.SphereGeometry(0.034, 20, 12).scale(1, 1, 0.35), m, C('#1c2414'), hd); b.glow.mesh(new THREE.SphereGeometry(0.014, 12, 8).scale(1, 1, 0.4), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0095)), C('#b8e05a'), hd); for (let i = 0; i < 6; i++) ball(b.metal, v3([Math.cos(i * 1.047) * 0.037, Math.sin(i * 1.047) * 0.037, 0.007]).applyMatrix4(m).toArray() as V3, 0.0035, '#d8b45a', hd); });
      for (let i = 0; i < 12; i++) both((s) => ball(b.metal, [s * (0.058 - i * 0.0035), 1.905 - i * 0.0035, 0.34 + i * 0.021], 0.0036, '#a8843a', hd));
      lathe(b.soft, [[0.001, 0.3], [0.09, 0.298], [0.108, 0.285], [0.118, 0.1], [0.135, 0.045], [0.21, 0.02], [0.33, 0.0], [0.335, -0.008], [0.2, 0.004], [0.13, 0.02], [0.125, 0.0]], at4([0, 1.985, 0.155], [-0.1, 0, 0.03]), '#1c1816', hd); lathe(b.soft, [[0.127, 0.1], [0.137, 0.052]], at4([0, 1.986, 0.155], [-0.1, 0, 0.03]), '#5a1c18', hd);
      const HB = body.rigid('neck'); lathe(b.soft, [[0.12, 0.17], [0.15, 0.09], [0.14, 0.0], [0.2, -0.06], [0.34, -0.13], [0.42, -0.27]], at4([0, 1.83, 0.08]), '#241e1a', HB, 48, 0.85);
      robe(b.soft, body, frame, { col: '#241e1a', y0: 1.06, y1: 0.05, flare: 0.17, folds: 9, tear: 0.05 }); wrap(b.soft, body, frame, { y: [1.02, 1.7], col: '#2a231e', off: 0.03 }); wrap(b.soft, body, frame, { y: [1.04, 1.62], a: [-0.5, 0.5], col: '#3a2e26', off: 0.036 }); cape(b.soft, body, { col: '#1a1614', sh: 0.38, y1: 0.12, wide: 1.35, tear: 0.12 });
      sleeves(b, body, -0.11, 0.86, '#2a231e');
      for (let i = 0; i < 6; i++) ball(b.metal, [0, 1.12 + i * 0.09, 0.225 + 0.012 * Math.sin(i)], [0.012, 0.012, 0.006], '#a8843a', tor);
      strap(b.soft, body, frame, { y: 1.4, tilt: -0.26, w: 0.02, col: '#5a3e24', off: 0.045 }); strap(b.soft, body, frame, { y: 1.07, w: 0.026, col: '#5a3e24', off: 0.042 }); box(b.soft, [0.27, 0.95, 0.1], [0.09, 0.17, 0.2], '#5a3e24', body.rigid('pelvis'), [0, 0.3, 0]); box(b.soft, [0.315, 1.0, 0.115], [0.02, 0.09, 0.21], '#6a4a2c', body.rigid('pelvis'), [0, 0.3, 0]);
      for (let i = 0; i < 4; i++) { const x = -0.13 + i * 0.062, z = 0.24 - x * x; b.wet.mesh(new THREE.CapsuleGeometry(0.018, 0.055, 4, 10), at4([x, 1.02, z]), C(['#8ab03a', '#a83a2a', '#c8a03a', '#5a8a9a'][i]), body.rigid('pelvis')); b.soft.mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.022, 8), at4([x, 1.07, z]), C('#8a6a44'), body.rigid('pelvis')); }
      // Farol en la izquierda, bastón en la derecha
      const L: V3 = [0.95, 0.5, 0.2]; rope(b.metal, [[0.94, 0.7, 0.18], [0.95, 0.66, 0.2], [0.95, 0.62, 0.2]], 0.006, '#6a5a3a', el, 5); b.glow.mesh(new THREE.SphereGeometry(0.042, 14, 10).scale(1, 1.3, 1), at4(L), C('#c8f06a').multiplyScalar(1.3), el); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.metal.sweep({ pts: [v3([L[0] + Math.cos(a) * 0.062, 0.42, L[2] + Math.sin(a) * 0.062]), v3([L[0] + Math.cos(a) * 0.066, 0.57, L[2] + Math.sin(a) * 0.066])], segs: 5, rings: 2, r: () => 0.005, color: () => C('#6a5a3a'), skin: el }); } lathe(b.metal, [[0.001, 0.13], [0.02, 0.11], [0.085, 0.07], [0.08, 0.06]], at4([L[0], 0.505, L[2]]), '#6a5a3a', el, 24); lathe(b.metal, [[0.08, -0.07], [0.082, -0.095], [0.001, -0.1]], at4([L[0], 0.505, L[2]]), '#6a5a3a', el, 24);
      weapon(b, body, 'staff', { d: -0.11, k: 0.98, wood: '#3a281a', glow: '#b8e05a', dir: [0, 0.92, 0.36] });
    },
  };
});

const caveman = creature('Caveman', () => {
  const at: V3 = [0, 1.83, 0.26];
  const o: BipedOptions = { sh: 0.44, chest: [0.32, 0.29, 0.22], belly: [0.23, 0.26, 0.19], hips: [0.24, 0.15, 0.18], arm: 0.95, fore: 0.98, leg: 0.95, hand: 1.18, nail: 0.012, feet: 'plant', neck: [0.16, 0.115], head: at };
  const frame = biped(o);
  return {
    frame, head: humanHead({ at, s: 1.2, brow: 2.0, jaw: 1.3, nose: 1.55, lips: 1.1, open: 0.012 }), extra: [...anatomy(o, 0.95), ...onHead(at, 1.2, [cap([0, 0.052, 0.14], [0.07, 0.054, 0.11], 0.019, 0.018, 'head', 0, 0.018)])], style: 'hide', gloss: 0.15, headR: 0.26, fine: [{ c: [0, 1.84, 0.37], r: 0.21, voxel: 0.38 }], eye: human('#2a180c', '#5a3818', 16), flesh: '#8a5244', nails: ['#4a3a2a', '#8a7a5c'],
    tint: tints(wash('#4a3020', (v) => 0.55 * smooth(0.48, 0.7, fbm3(v.x * 6 + 2, v.y * 6, v.z * 6))), wash('#e0d8c8', (v) => (v.z > 0.12 && Math.abs(v.x) < 0.32 && v.y > 1.36 && v.y < 1.64 && Math.abs(Math.sin(v.y * 46 + Math.abs(v.x) * 9)) > 0.86 ? 0.6 : 0)), wash('#c84a2a', (v) => (v.z > 0.33 && Math.abs(v.y - 1.822) < 0.007 && Math.abs(v.x) > 0.045 ? 0.6 : 0))),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), jw = body.rigid('jaw'), nk = body.rigid('neck');
      fur(b.soft, body, { d: 0.0165 * q, w: 0.008, a: '#160e08', z: '#4a3220', lift: 0.25, on: (v) => v.y > 1.8 && v.reg[3] < 0.1 && ((v.y > 1.93 && v.z < 0.36) || v.z < 0.22) && Math.abs(v.x) < 0.17 && v.z < 0.38, len: (p) => (p[1] > 1.95 ? 0.24 : 0.3), flow: (p) => [p[0] * 1.6, -0.75, p[2] > 0.25 ? -0.5 : -0.6] });
      strands(b.soft, 130, (i, r) => { const a = -1.35 + (i / 129) * 2.7; return [Math.sin(a) * (0.075 + r * 0.03), 1.765 - 0.045 * Math.cos(a) - r * 0.02 + Math.abs(a) * 0.04, 0.3 + Math.cos(a) * (0.075 + r * 0.02)]; }, [0, -1, 0.12], 0.17, 0.0065, '#1a110a', '#4a3220', jw, 6);
      fur(b.soft, body, { d: 0.034 * q, w: 0.0028, a: '#1a110a', z: '#4a3220', lift: 0.15, on: (v) => (Math.abs(v.x) > 0.6 && v.y < 1.35 && v.reg[4] < 0.4) || (v.y < 0.75 && v.y > 0.15), len: () => 0.05, flow: () => [0, -1, 0.1] });
      // Piel de oso sobre un hombro
      wrap(b.soft, body, frame, { y: [0.98, 1.3], col: '#4a3420', off: 0.03, hem: (u) => 0.05 * Math.sin(u * 40) }); robe(b.soft, body, frame, { col: '#4a3420', y0: 1.03, y1: 0.56, flare: 0.07, folds: 6, tear: 0.16 }); strap(b.soft, body, frame, { y: 1.45, tilt: 0.28, w: 0.075, col: '#5a4028', off: 0.02 });
      { const rd = rng(9), list = strap(b.soft, body, frame, { y: 1.45, tilt: 0.28, w: 0.02, col: '#3a2816', off: 0.03 }); for (const p of list) for (let i = 0; i < 9; i++) { const o2: V3 = [p.x + (rd() - 0.5) * 0.06, p.y + (rd() - 0.5) * 0.13, p.z + (rd() - 0.5) * 0.03], l = 0.08 + rd() * 0.05; blade(b.soft, [o2, [o2[0] * 1.06, o2[1] - l * 0.4, o2[2] * 1.12], [o2[0] * 1.05, o2[1] - l, o2[2] * 1.1]], (t) => 0.011 * (1 - t * 0.9), [p.x, 0, p.z], 0.35, '#2a1c10', '#7a5a38', body.rigid('torso'), 4, 4); } }
      rope(b.soft, Array.from({ length: 15 }, (_, i): V3 => { const a = -1.6 + i * 0.2286; return body.cast([Math.sin(a) * 0.6, 1.68 - Math.cos(a) * 0.09, 0.05 + Math.cos(a) * 0.7], [-Math.sin(a), 0, -Math.cos(a)]).add(new THREE.Vector3(Math.sin(a) * 0.012, 0, Math.cos(a) * 0.012)).toArray() as V3; }), 0.006, '#6a4a2a', nk, 5);
      for (let i = 0; i < 9; i++) { const a = -0.8 + i * 0.2, p = body.cast([Math.sin(a) * 0.6, 1.68 - Math.cos(a) * 0.09, 0.05 + Math.cos(a) * 0.7], [-Math.sin(a), 0, -Math.cos(a)]); horn(b.ivory, [[p.x, p.y, p.z + 0.018], [p.x * 1.03, p.y - 0.035, p.z + 0.035], [p.x * 1.05, p.y - 0.07 - (i === 4 ? 0.03 : 0), p.z + 0.028]], i === 4 ? 0.016 : 0.011, body.rigid('torso'), '#8a7048', '#e6dab4', 8, 7); }
      ball(b.ivory, [0.13, 2.02, 0.2], [0.075, 0.012, 0.012], '#d8caa0', hd, [0, 0.4, 0.5]);
      weapon(b, body, 'club', { d: -0.01, k: 1.25, wood: '#4e3622', dir: [0, 0.62, 0.78] });
    },
  };
});

const oni = creature('Oni', () => {
  const at: V3 = [0, 1.84, 0.3];
  const o: BipedOptions = { sh: 0.52, chest: [0.38, 0.33, 0.27], belly: [0.3, 0.28, 0.25], hips: [0.28, 0.16, 0.2], arm: 1.15, fore: 1.2, leg: 1.1, hand: 1.28, nail: 0.055, feet: 'plant', neck: [0.2, 0.15], head: at };
  const frame = biped(o);
  return {
    frame, head: faceHead({ at, s: 1.38, gaunt: 0.4, jaw: 1.3, ears: 'long', nose: 'broad', brow: 1.7, fangs: 2.9, eyeR: 0.0255 }), extra: anatomy(o, 1.15), style: 'hide', gloss: 0.25, headR: 0.3, fine: [{ c: [0, 1.88, 0.42], r: 0.25, voxel: 0.45 }], eye: look('#8a5a12', '#e8b83a', { sclera: '#6a4a3a', irisR: 0.55, pupilR: 0.3, veins: 22 }), flesh: '#4a100e', nails: ['#1a1412', '#5a4a3c'],
    tint: tints(wash('#3a0c0c', (v) => 0.5 * smooth(0.5, 0.75, fbm3(v.x * 4, v.y * 4, v.z * 4))), scar([0.1, 1.68, 0.25], [0.3, 1.42, 0.25], 0.013, '#c87a68'), wash('#2a1a1a', (v) => { const w = Math.sin(v.y * 17 + Math.sin(v.x * 14) * 1.6 + v.z * 9); return Math.abs(v.x) > 0.5 && v.y > 1.12 && v.x > 0 ? smooth(0.35, 0.5, w) * 0.7 : 0; })),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), pv = body.rigid('pelvis');
      horns(b, body, [[0.1, 1.98, 0.42], [0.16, 2.08, 0.5], [0.19, 2.24, 0.51], [0.17, 2.38, 0.45]], 0.042, '#2a1c14', '#c8b088', 44);
      fur(b.soft, body, { d: 0.018 * q, w: 0.011, a: '#c8c0b4', z: '#f0ece4', lift: 0.35, on: (v) => v.y > 1.9 && v.z < 0.42 && v.reg[3] < 0.1 && Math.abs(v.x) < 0.2, len: () => 0.33, flow: (p) => [p[0] * 2, -0.35, -1] }); strands(b.soft, 60, (i, r) => { const a = -0.7 + (i / 59) * 1.4; return [Math.sin(a) * 0.1, 1.69 - r * 0.02, 0.44 + Math.cos(a) * 0.07]; }, [0, -1, 0.2], 0.16, 0.007, '#d8d0c4', '#f0ece4', body.rigid('jaw'), 8);
      const kilt = robe(b.soft, body, frame, { col: '#b0722a', y0: 1.03, y1: 0.52, flare: 0.1, folds: 5, tear: 0.14 }); for (let i = 0; i < 40; i++) { const a = i * 2.4, y = 0.15 + ((i * 7) % 40) / 52, w = 0.07 + (i % 3) * 0.02; const pt = (k: number, dy: number): V3 => kilt(a + k, y - dy * 2, 0.004).toArray() as V3; blade(b.soft, [pt(-w * 2, 0.01), pt(0, -0.012), pt(w * 2, 0.012)], (t) => 0.014 * Math.sin(Math.PI * (0.1 + t * 0.8)), [Math.sin(a), 0, Math.cos(a)], 0.3, '#1c120c', '#1c120c', pv, 5, 7); }
      rope(b.soft, Array.from({ length: 25 }, (_, i): V3 => { const a = (i / 24) * 6.283; return body.cast([Math.sin(a) * 0.9, 1.04, Math.cos(a) * 0.9], [-Math.sin(a), 0, -Math.cos(a)]).add(new THREE.Vector3(Math.sin(a) * 0.035, 0, Math.cos(a) * 0.035)).toArray() as V3; }), 0.042, '#d8ccb0', pv, 10); both((s) => rope(b.soft, [[s * 0.05, 1.03, 0.36], [s * 0.09, 0.9, 0.42], [s * 0.1, 0.72, 0.41]], 0.028, '#d8ccb0', pv, 9));
      for (let i = 0; i < 11; i++) { const a = -1.05 + i * 0.21, p = body.cast([Math.sin(a) * 0.7, 1.66 - Math.cos(a) * 0.12, 0.1 + Math.cos(a) * 0.8], [-Math.sin(a), 0, -Math.cos(a)]); ball(b.wet, [p.x * 1.03, p.y, p.z + 0.03], 0.042, i === 5 ? '#c8a03a' : '#2a1c18', body.rigid('torso')); }
      limbs(b, body, 0.07, { col: '#2a2826', rim: '#8a6a2a', arm: 1.3 }); void hd;
      // Kanabo: maza de hierro octogonal con clavos
      const sk = body.rigid('elbow_R'), H = v3([-1.12, 0.66, 0.15]), Y = v3([0, 0.6, 0.8]).normalize(), U = new THREE.Vector3(1, 0, 0), W = new THREE.Vector3().crossVectors(U, Y);
      b.soft.sweep({ pts: [H.clone().addScaledVector(Y, -0.25), H.clone().addScaledVector(Y, 0.2)], segs: 9, rings: 22, r: () => 0.027, bump: (t, a) => 1 + 0.12 * Math.sin(t * 60 + a), color: () => C('#5a2018'), skin: sk }); b.metal.sweep({ pts: [H.clone().addScaledVector(Y, -0.29), H.clone().addScaledVector(Y, -0.25)], segs: 14, rings: 3, r: () => 0.045, color: () => C('#5a5854'), skin: sk });
      b.metal.sweep({ pts: [H.clone().addScaledVector(Y, 0.2), H.clone().addScaledVector(Y, 1.15)], segs: 8, rings: 10, r: (t) => (0.042 + 0.05 * t) * (t > 0.97 ? 0.8 : 1), color: () => C('#3a3a3c'), skin: sk }); for (let r = 0; r < 8; r++) for (let i = 0; i < 8; i++) { const a = i * 0.785 + (r % 2) * 0.39, t = 0.34 + r * 0.105, R = 0.05 + 0.045 * (t - 0.2), d = U.clone().multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a)), p = H.clone().addScaledVector(Y, t).addScaledVector(d, R); b.metal.sweep({ pts: [p, p.clone().addScaledVector(d, 0.045)], segs: 6, rings: 3, r: (k) => 0.02 * (1 - k * 0.85), color: () => C('#8a8a88'), skin: sk }); }
    },
  };
});

const centipede = creature('Centipede', () => {
  const HY = 0.98, at: V3 = [0, HY, 0.98];
  const line: V3[] = [[0, 0.95, 0.82], [0, 0.78, 0.6], [0, 0.52, 0.42], [0, 0.36, 0.14], [0, 0.32, -0.18], [0.03, 0.3, -0.5], [0.1, 0.28, -0.82], [0.22, 0.26, -1.12], [0.4, 0.24, -1.38], [0.62, 0.22, -1.56], [0.88, 0.2, -1.64]];
  const on = (i: number) => (i < 1 ? 'neck' : i < 4 ? 'torso' : i < 5 ? 'pelvis' : i < 8 ? 'tail' : 'tailTip'), prims: Prim[] = [], tips: Array<[V3, V3, string]> = [];
  line.forEach((p, i) => { const r = 0.2 - Math.max(0, i - 5) * 0.012 - (i < 2 ? 0.03 : 0), n = line[Math.min(i + 1, line.length - 1)], m = line[Math.max(i - 1, 0)], pitch = Math.atan2(n[1] - m[1], -(n[2] - m[2]) || 0.001) , yaw = Math.atan2(n[0] - m[0], -(n[2] - m[2]) || 0.001); prims.push({ a: p, ra: [r * 1.2, r * 0.56, 0.2], rot: [i < 4 ? pitch : 0, -yaw, 0], k: i ? 0.035 : 0, bone: on(i), reg: 0 }); prims.push({ a: [p[0], p[1] + r * (i < 3 ? 0.1 : 0.3), p[2] - (i < 3 ? r * 0.25 : 0)], ra: [r * 1.22, r * 0.42, 0.195], rot: [i < 4 ? pitch : 0, -yaw, 0], k: 0.008, bone: on(i), reg: 2 }); });
  const legs: Prim[] = []; line.forEach((p, i) => { if (i < 1) return; for (const s of [1, -1]) { const up = i < 3, reach = up ? 0.34 : 0.46 - Math.max(0, i - 6) * 0.02, bn = on(i), a: V3 = [p[0] + s * 0.17, p[1] - 0.02, p[2]], k: V3 = [p[0] + s * reach * 0.72, p[1] + (up ? 0.06 : 0.17), p[2] + (up ? 0.12 : 0.04)], f: V3 = up ? [p[0] + s * reach, p[1] - 0.16, p[2] + 0.28] : [p[0] + s * reach * 1.25, 0.02, p[2] - 0.05 + 0.1 * Math.sin(i * 2.1 + s)]; const b2 = i === 1 || i === 2 ? (s > 0 ? 'arm_L' : 'arm_R') : i === 3 || i === 4 ? (s > 0 ? 'leg_L' : 'leg_R') : bn; legs.push(cap(a, k, 0.038, 0.029, b2, 4, 0.015), cap(k, f, 0.028, 0.009, b2, 4, 0.01)); tips.push([k, f, b2]); } });
  const J = (p: V3): V3 => p, frame: Frame = { joints: { pelvis: J(line[4]), torso: J(line[3]), neck: J(line[1]), head: [0, HY - 0.02, 0.9], jaw: [0, HY - 0.06, 1.02], tail: J(line[5]), tailTip: J(line[8]), arm_L: [0.17, 0.78, 0.6], elbow_L: [0.28, 0.8, 0.7], arm_R: [-0.17, 0.78, 0.6], elbow_R: [-0.28, 0.8, 0.7], leg_L: [0.17, 0.34, 0.05], knee_L: [0.36, 0.5, 0.05], leg_R: [-0.17, 0.34, 0.05], knee_R: [-0.36, 0.5, 0.05] }, bind: {}, prims: [...prims, ...legs], claws: [] };
  return {
    frame, head: orbHead({ at, s: 1.35, skull: [0.135, 0.075, 0.12], eye: { p: [0.09, 0.035, 0.07], r: 0.02, yaw: 0.8, open: 1 }, jaw: true }), extra: onHead(at, 1.35, [cap([0.06, -0.05, 0.02], [0.17, -0.05, 0.1], 0.04, 0.036, 'jaw', 4, 0.02)]), style: 'chitin', gloss: 0.75, headR: 0.3, fine: [{ c: [0, HY, 1.05], r: 0.27, voxel: 0.5 }], eye: look('#1a0806', '#4a1408', { sclera: '#0c0504', irisR: 0.95, pupilR: 0.6 }), flesh: '#2a0c08',
    tint: tints(wash('#b8622a', (v) => v.reg[4] * 0.95), wash('#5a1a0c', (v) => smooth(0.85, 1.0, v.z) * 0.7), stripes('#140806', 20.6, 0.35, (v) => v.reg[2])),
    parts: (b, body) => {
      const hd = body.rigid('head'), jw = body.rigid('jaw');
      both((s) => { horn(b.ivory, [[s * 0.215, 0.915, 1.1], [s * 0.25, 0.9, 1.22], [s * 0.17, 0.885, 1.34], [s * 0.05, 0.875, 1.36]], 0.046, jw, '#7a2a10', '#120605', 10, 12); b.soft.sweep({ pts: [v3([s * 0.06, 1.03, 1.1]), v3([s * 0.2, 1.25, 1.28]), v3([s * 0.42, 1.4, 1.3]), v3([s * 0.68, 1.36, 1.16])], segs: 7, rings: 44, r: (t) => 0.016 * (1 - t * 0.75), bump: (t) => 1 + 0.25 * Math.max(0, Math.sin(t * 130)), color: (t) => C('#b8622a').lerp(C('#4a1a0c'), t), skin: hd }); });
      for (const [k, f, bn] of tips) horn(b.ivory, [[f[0] - (f[0] - k[0]) * 0.18, f[1] - (f[1] - k[1]) * 0.18, f[2] - (f[2] - k[2]) * 0.18], [f[0], f[1], f[2]], [f[0] + Math.sign(f[0] - k[0]) * 0.02, Math.max(0, f[1] - 0.03), f[2]]], 0.0125, body.rigid(bn), '#b8622a', '#1a0a06', 5, 6);
      const tp = body.rigid('tailTip'); for (const k of [1, -1]) b.soft.sweep({ pts: [v3([0.98, 0.21, -1.66 + k * 0.06]), v3([1.18, 0.3, -1.7 + k * 0.16]), v3([1.42, 0.3, -1.68 + k * 0.28])], segs: 7, rings: 24, r: (t) => 0.022 * (1 - t * 0.8), bump: (t) => 1 + 0.2 * Math.max(0, Math.sin(t * 60)), color: () => C('#b8622a'), skin: tp });
    },
  };
});

const wasp = creature('Wasp', () => {
  const at: V3 = [0, 1.05, 0.66];
  const { frame, tips } = bug({ y: 0.98, thorax: [0.22, 0.22, 0.27], abdomen: { at: [0, 0.8, -0.62], r: [0.21, 0.2, 0.34] }, head: { at, r: [0.13, 0.14, 0.09] }, kneeH: 0.72, leg: 0.78, legs: [[0.2, 0.42, 0.55, 0.52, true], [0.02, 0.05, 0.05, 0.6, false], [-0.12, -0.35, -0.55, 0.56, false]] });
  Object.assign(frame.joints, { wing_L: [0.1, 1.17, 0.02], wing_R: [-0.1, 1.17, 0.02] });
  frame.prims = frame.prims.map((p) => (p.bone === 'pelvis' ? { ...p, a: [0, 0.98, -0.12] as V3, b: [0, 0.94, -0.36] as V3, ra: 0.06, rb: 0.045, k: 0.03 } : p));
  frame.joints.tail = [0, 0.94, -0.34]; frame.joints.tailTip = [0, 0.75, -0.75]; // cintura de avispa
  return {
    frame, head: orbHead({ at, s: 1.25, skull: [0.12, 0.13, 0.08], eye: { p: [0.088, 0.03, 0.03], r: 0.052, yaw: 0.85, open: 1.1 } }), extra: [ell([0, 0.62, -0.88], [0.11, 0.1, 0.16], 'tailTip', 0, 0.06, [0.75, 0, 0]), ...onHead(at, 1.25, [ell([0, -0.02, 0.065], [0.055, 0.06, 0.035], 'head', 1, 0.02)])], style: 'chitin', gloss: 0.6, headR: 0.28, fine: [{ c: [0, 1.05, 0.74], r: 0.24, voxel: 0.5 }], eye: look('#2a120a', '#6a2a12', { sclera: '#1a0a06', irisR: 0.98, pupilR: 0.01 }), flesh: '#2a1408',
    tint: (v, out) => { const Y = C('#b8841a'), K = C('#14100c'), n = 0.02 * noise3(v.x * 14, v.y * 14, v.z * 14); if (v.z < -0.3) out.copy(smooth(0.42, 0.55, Math.sin((v.z * 0.85 - v.y * 0.4 + n) * 46)) > 0.5 ? K : Y); else if (v.z > 0.55) out.copy(v.reg[1] > 0.4 || v.y < 0.95 ? Y : K); else if (v.reg[4] > 0.4 || (Math.abs(v.x) > 0.36 && v.y < 0.7)) out.copy(C('#9a5a16')); else out.lerp(v.y > 1.1 && Math.abs(Math.abs(v.x) - 0.11) < 0.026 ? Y : K, 0.92); out.multiplyScalar(0.45 + 0.55 * v.ao); },
    parts: (b, body, q) => {
      bugTips(b, body, tips); const hd = body.rigid('head'), jw = body.rigid('jaw');
      both((s) => { horn(b.ivory, [[s * 0.055, 0.93, 0.76], [s * 0.095, 0.88, 0.83], [s * 0.05, 0.84, 0.88], [s * 0.012, 0.845, 0.87]], 0.026, jw, '#c87a1a', '#120a06', 8, 9); b.soft.sweep({ pts: [v3([s * 0.045, 1.13, 0.77]), v3([s * 0.1, 1.28, 0.88]), v3([s * 0.2, 1.3, 1.02]), v3([s * 0.28, 1.2, 1.1])], segs: 7, rings: 32, r: () => 0.0115, bump: (t) => 1 + 0.18 * Math.max(0, Math.sin(t * 80)), color: () => C('#1a120c'), skin: hd }); });
      horn(b.ivory, [[0, 0.54, -0.98], [0, 0.42, -1.04], [0, 0.28, -1.0], [0, 0.18, -0.9]], 0.034, body.rigid('tailTip'), '#3a2010', '#0c0806', 8, 10);
      both((s) => { const sk = body.rigid(bone(s, 'wing_L')); for (const [L, W, yaw, y] of [[1.2, 0.27, -0.45, 1.2], [0.85, 0.22, -0.95, 1.16]] as number[][]) { const D = new THREE.Vector3(s * Math.cos(yaw), 0.42, Math.sin(yaw)).normalize(), U = new THREE.Vector3(0, 0.35, -1).addScaledVector(D, 0).normalize(), O = v3([s * 0.1, y, 0.02]), at2 = (t: number, w: number) => O.clone().addScaledVector(D, L * t).addScaledVector(U, W * w * Math.sin(Math.PI * Math.min(0.96, 0.06 + t * 0.9)) * (0.6 + t * 0.6)); const pos: number[] = [], ix: number[] = []; for (let i = 0; i <= 18; i++) for (let j = 0; j <= 4; j++) { const p = at2(i / 18, j / 2 - 1); pos.push(p.x, p.y, p.z); if (i < 18 && j < 4) { const a = i * 5 + j; ix.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); b.wet.mesh(g, new THREE.Matrix4(), C('#b8925a'), sk); for (const v of [-1, -0.45, 0.1, 0.6, 1]) b.soft.sweep({ pts: [0, 0.3, 0.6, 0.97].map((t) => at2(t, v)), segs: 4, rings: 14, r: (t) => 0.009 * (1 - t * 0.6), color: () => C('#5a3414'), skin: sk }); for (let i = 1; i < 7; i++) b.soft.sweep({ pts: [at2(i / 7, -1), at2(i / 7 + 0.05, 0.1), at2(i / 7, 1)], segs: 4, rings: 6, r: () => 0.004, color: () => C('#5a3414'), skin: sk }); } });
      fur(b.soft, body, { d: 0.024 * q, w: 0.005, a: '#4a3418', z: '#c89a4a', lift: 0.7, on: (v) => v.z > -0.2 && v.z < 0.5 && v.y > 0.9 && Math.abs(v.x) < 0.24, len: () => 0.06, flow: () => [0, 0.2, -1] });
    },
  };
});

const drowned = creature('Drowned', () => {
  const at: V3 = [0, 1.86, 0.22];
  const o: BipedOptions = { sh: 0.42, chest: [0.3, 0.29, 0.21], belly: [0.27, 0.27, 0.24], hips: [0.24, 0.15, 0.18], arm: 0.85, fore: 0.88, leg: 0.88, hand: 1.12, nail: 0.022, feet: 'plant', neck: [0.13, 0.1], head: at };
  const frame = biped(o);
  return {
    frame, head: humanHead({ at, s: 1.16, brow: 1.2, jaw: 1.08, gaunt: 1.0, nose: 0.9, open: 0.026 }), extra: [ell([0.16, 1.3, 0.22], [0.075, 0.06, 0.1], 'torso', 3, 0.02, [0, 0.4, 0], true), ...anatomy(o, 0.5)], style: 'hide', gloss: 0.55, headR: 0.24, fine: [{ c: [0, 1.86, 0.32], r: 0.2, voxel: 0.38 }], eye: look('#6a8a88', '#b8ccc4', { sclera: '#8a9a90', irisR: 0.55, pupilR: 0.18, veins: 8 }), flesh: '#4a2a34', nails: ['#2a3230', '#6a7468'],
    tint: tints(wash('#4a6a5e', (v) => 0.7 * smooth(0.45, 0.7, fbm3(v.x * 5, v.y * 5, v.z * 5))), wash('#3a2a48', (v) => 0.5 * smooth(0.6, 0.72, fbm3(v.x * 8 + 5, v.y * 8, v.z * 8))), spots('#c8c0ac', 24, 0.3, 0.7, (v) => (v.x > 0.1 && v.y > 1.35 ? 1 : 0))),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), tor = body.rigid('torso');
      body.scatter(0.075 * q, 12, (v) => (v.x > 0.12 && v.y > 1.5 && v.z < 0.24 && noise3(v.x * 7, v.y * 7, v.z * 7) > 0.42) || (v.x < -0.55 && v.y > 1.15 && noise3(v.x * 9, v.y * 9, v.z * 9) > 0.5)).forEach(({ p, n }, i) => { const r = 0.018 + (i % 4) * 0.006; b.ivory.sweep({ pts: [p.clone().addScaledVector(n, -0.005), p.clone().addScaledVector(n, r * 1.1), p.clone().addScaledVector(n, r * 1.25), p.clone().addScaledVector(n, r * 0.7)], segs: 9, rings: 9, r: (t) => (t < 0.7 ? r * (1.15 - t * 0.75) : r * 0.62 * (1 - (t - 0.7) * 2.6)), bump: (t, a) => 1 + 0.12 * Math.sin(a * 6), color: (t) => (t > 0.75 ? C('#1a2420') : C('#7a7a68').multiplyScalar(0.6 + 0.5 * t)), skin: body.skinAt(p.x, p.y, p.z) }); });
      fur(b.wet, body, { d: 0.017 * q, w: 0.011, a: '#141c10', z: '#4a5a2a', lift: 0.12, on: (v) => v.y > 1.9 && v.reg[3] < 0.1 && (v.y > 2.0 ? v.z < 0.3 : v.z < 0.22) && Math.abs(v.x) < 0.14, len: () => 0.3, flow: (p) => [p[0] * 1.2, -1, -0.35] }); tentacles(b.wet, Array.from({ length: 12 }, (_, i): V3 => [(i - 5.5) * 0.013, 1.735, 0.335 - Math.abs(i - 5.5) * 0.006]), { len: 0.2, r: 0.009, dir: [0, -1, 0.12], a: '#1e2a18', z: '#4a5a2a', skin: body.rigid('jaw'), curl: 0.06, segs: 5, seed: 11 });
      wrap(b.soft, body, frame, { y: [1.02, 1.68], a: [0.42, 5.86], col: '#1e2a3a', off: 0.03, hem: (u) => 0.04 * noise3(u * 30, 1, 1) }); robe(b.soft, body, frame, { col: '#1e2a3a', y0: 1.06, y1: 0.42, flare: 0.1, open: 0.5, tear: 0.35, folds: 8 }); robe(b.soft, body, frame, { col: '#3a3428', y0: 1.03, y1: 0.3, flare: 0.02, tear: 0.24, folds: 4 }); strap(b.soft, body, frame, { y: 1.05, w: 0.03, col: '#3a2a1c', off: 0.036 });
      both((s) => { for (let i = 0; i < 5; i++) { const p = body.cast([s * 0.17, 1.12 + i * 0.12, 0.9], [0, 0, -1]); ball(b.metal, [p.x, p.y, p.z + 0.034], [0.014, 0.014, 0.007], '#6a8a6a', tor); } b.soft.sweep({ pts: [v3([s * 0.42, 1.71, 0]), v3([s * 0.57, 1.5, 0]), v3([s * 0.73, 1.3, -0.02])], segs: 16, rings: 16, r: (t) => 0.15 - 0.03 * t, bump: (t, a) => 1 + 0.07 * Math.sin(t * 14 + a * 2), color: () => C('#1e2a3a'), skin: body.rigid(bone(s, 'arm_L')) }); });
      // Ancla con cadena
      const sk = body.rigid('elbow_R'), H = v3([-1.01, 0.68, 0.14]), Y = v3([0, 0.5, 0.86]).normalize(), rust = () => C('#5a3a28').lerp(C('#3a4240'), 0.4), m = (x: number, y: number) => H.clone().addScaledVector(Y, y).add(new THREE.Vector3(x, 0, 0));
      b.metal.sweep({ pts: [m(0, -0.25), m(0, 0.85)], segs: 10, rings: 12, r: () => 0.028, bump: (t, a) => 1 + 0.1 * noise3(t * 40, a, 1), color: rust, skin: sk }); b.metal.sweep({ pts: [m(-0.38, 0.52), m(-0.3, 0.74), m(0, 0.88), m(0.3, 0.74), m(0.38, 0.52)], segs: 9, rings: 34, r: (t) => 0.036 * (0.5 + Math.sin(Math.PI * t) * 0.6), color: rust, skin: sk }); for (const s of [1, -1]) b.metal.sweep({ pts: [m(s * 0.36, 0.56), m(s * 0.46, 0.5), m(s * 0.36, 0.38)], segs: 6, rings: 8, flat: 0.4, r: (t) => 0.07 * (1 - t) + 0.004, color: rust, skin: sk }); b.metal.sweep({ pts: [m(-0.2, 0.0), m(0.2, 0.0)], segs: 8, rings: 6, r: () => 0.023, color: rust, skin: sk }); b.metal.mesh(new THREE.TorusGeometry(0.06, 0.013, 8, 22), new THREE.Matrix4().setPosition(m(0, -0.31)), rust(), sk);
      for (let i = 0; i < 11; i++) { const t = i / 10, p = m(0, -0.36).lerp(v3([-0.35, 0.95, 0.2]), t); p.y -= 0.22 * Math.sin(Math.PI * t); b.metal.mesh(new THREE.TorusGeometry(0.026, 0.0085, 6, 12).scale(1.5, 1, 1), at4(p.toArray() as V3, [i % 2 ? 1.57 : 0, 0.4, -0.5 + t]), C('#4a4038'), sk); }
    },
  };
});

const harpy = creature('Harpy', () => {
  const at: V3 = [0, 1.9, 0.18];
  const o: BipedOptions = { sh: 0.33, chest: [0.23, 0.26, 0.17], belly: [0.15, 0.24, 0.13], hips: [0.19, 0.14, 0.15], arm: 0.56, fore: 0.6, leg: 0.74, hand: 1.12, nail: 0.1, feet: 'digit', neck: [0.092, 0.075], head: at, muscle: 0.8 };
  const frame = biped(o), w: WingOptions = { root: [0.12, 1.66, -0.15], elbow: [0.5, 2.06, -0.3], tips: [[1.3, 2.32, -0.44]], end: [0.12, 1.2, -0.26], thick: 0.9 };
  return {
    frame, head: humanHead({ at, s: 1.08, brow: 0.7, jaw: 0.82, gaunt: 0.5, nose: 0.85, lips: 1.15, open: 0.014, ears: false }), extra: [...wingBones(frame, w), ...anatomy(o, 0.6), ...tailOf(frame, [[0, 0.98, -0.12], [0, 0.88, -0.3], [0, 0.78, -0.42]], [0.09, 0.06, 0.03], 2)], style: 'hide', gloss: 0.2, headR: 0.24, fine: [{ c: [0, 1.9, 0.27], r: 0.18, voxel: 0.36 }], eye: look('#8a5a12', '#e8b03a', { sclera: '#4a2e1a', irisR: 0.8, pupilR: 0.32, veins: 10 }), flesh: '#7a3a34', nails: ['#14100c', '#5a4a38'],
    tint: tints(wash('#2a1c18', (v) => (v.z > 0.2 && Math.abs(v.y - 1.92) < 0.025 && v.y > 1.89 ? 0.55 : 0)), wash('#a87a3a', (v) => smooth(0.4, 0.3, v.y) * 0.75 + (Math.abs(v.x) > 0.75 ? 0.6 : 0))),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), pv = body.rigid('tail');
      plumage(b.soft, body, w, '#3a2418', '#a87a4a', 0.62, q, '#1c120c');
      fur(b.soft, body, { d: 0.027 * q, w: 0.017, a: '#3a2418', z: '#b88a58', lift: 0.2, on: (v) => (v.y > 1.28 && v.y < 1.78 && Math.abs(v.x) < 0.42 && !(v.z > 0.1 && v.y > 1.7)) || (v.y < 1.08 && v.y > 0.48 && v.reg[4] < 0.4 && Math.abs(v.x) < 0.45), len: () => 0.1, flow: (p) => [p[0] * 0.5, -1, 0.05] });
      fur(b.soft, body, { d: 0.0125 * q, w: 0.014, a: '#1c120c', z: '#7a4e2c', lift: 0.3, on: (v) => v.y > 1.9 && v.reg[3] < 0.1 && (v.y > 2.0 ? v.z < 0.29 : v.z < 0.2) && Math.abs(v.x) < 0.14, len: () => 0.32, flow: (p) => [p[0] * 1.5, p[1] > 2 ? 0.1 : -0.8, -0.8] });
      for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; blade(b.soft, [[k * 0.05, 0.86, -0.36], [k * 0.17, 0.66, -0.62], [k * 0.3, 0.42, -0.86]], (t) => 0.055 * Math.sin(Math.PI * Math.min(0.96, 0.2 + t * 0.76)), [0, 0.7, 0.7], 0.08, '#3a2418', i % 2 ? '#a87a4a' : '#6a4426', pv, 6, 9); }
      hoop(b.metal, [0, 1.75, 0.08], [0.1, 0, 0], [0, 0.02, 0.1], 0.011, '#a8843a', body.rigid('neck'), 0.1); limbs(b, body, -0.12, { col: '#8a6a34', rim: '#5a4420', arm: 0.62 });
    },
  };
});

const orc = creature('Orc', () => {
  const at: V3 = [0, 1.83, 0.31];
  const o: BipedOptions = { sh: 0.5, chest: [0.36, 0.32, 0.25], belly: [0.26, 0.27, 0.21], hips: [0.26, 0.16, 0.19], arm: 1.08, fore: 1.12, leg: 1.02, hand: 1.2, nail: 0.022, feet: 'plant', neck: [0.2, 0.15], head: at };
  const frame = biped(o);
  return {
    frame, head: faceHead({ at, s: 1.3, gaunt: 0.2, jaw: 1.42, ears: 'long', nose: 'broad', brow: 1.6, fangs: 1.2, eyeR: 0.025 }), extra: anatomy(o, 1.1), style: 'hide', gloss: 0.28, headR: 0.29, fine: [{ c: [0, 1.87, 0.43], r: 0.24, voxel: 0.45 }], eye: look('#6a2a0e', '#c86a22', { sclera: '#5a4a34', irisR: 0.55, pupilR: 0.34, veins: 18 }), flesh: '#6a3a34', nails: ['#1c1812', '#5a4e3a'],
    tint: tints(wash('#c8bca0', (v) => (v.z > 0.34 && v.y > 1.78 && Math.abs(Math.abs(v.x) - 0.075) < 0.022 && Math.sin(v.y * 90) > -0.2 ? 0.55 * smooth(0.3, 0.5, noise3(v.x * 60, v.y * 60, v.z * 60)) : 0)), scar([0.04, 1.99, 0.46], [0.11, 1.8, 0.47], 0.006, '#a89080'), scar([-0.28, 1.6, 0.24], [0.05, 1.36, 0.26], 0.013, '#a89080'), wash('#3a4228', (v) => 0.45 * smooth(0.5, 0.72, fbm3(v.x * 5, v.y * 5, v.z * 5)))),
    parts: (b, body, q) => {
      const hd = body.rigid('head'), jw = body.rigid('jaw'), tor = body.rigid('torso'), pv = body.rigid('pelvis');
      both((s) => { horn(b.ivory, [[s * 0.056, 1.715, 0.545], [s * 0.072, 1.755, 0.575], [s * 0.076, 1.81, 0.572], [s * 0.07, 1.85, 0.555]], 0.019, jw, '#7a5c34', '#ded0a4', 16, 10); b.metal.mesh(new THREE.TorusGeometry(0.022, 0.0045, 7, 18), at4([s * 0.3, 1.93, 0.22], [0, 0.6, 0]), C('#a8843a'), hd); }); b.metal.mesh(new THREE.TorusGeometry(0.02, 0.0045, 7, 18), at4([0, 1.795, 0.625], [0.3, 0, 0]), C('#8a7a5a'), hd);
      fur(b.soft, body, { d: 0.013 * q, w: 0.009, a: '#120c08', z: '#3a2618', lift: 0.6, on: (v) => v.y > 1.97 && Math.abs(v.x) < 0.05 && v.z < 0.42, len: () => 0.2, flow: () => [0, 0.2, -1] }); b.soft.sweep({ pts: [v3([0, 2.02, 0.16]), v3([0, 2.06, 0.02]), v3([0.02, 1.86, -0.16]), v3([0.05, 1.58, -0.3])], segs: 9, rings: 36, r: (t) => 0.036 * (1 - t * 0.55), bump: (t, a) => 1 + 0.22 * Math.abs(Math.sin(t * 26 + a)), color: (t) => C(t > 0.3 && t < 0.36 ? '#a8843a' : '#1a110a'), skin: hd });
      wrap(b.soft, body, frame, { y: [1.03, 1.34], col: '#3e2a1a', off: 0.026 }); strap(b.soft, body, frame, { y: 1.46, tilt: -0.27, w: 0.042, col: '#4a3220' }); const st = strap(b.soft, body, frame, { y: 1.06, w: 0.044, col: '#2e1e12', off: 0.04 }); for (const k of [0, 3, 6, 9, 27, 30, 33]) ball(b.metal, st[k].clone().multiplyScalar(1).add(new THREE.Vector3(st[k].x * 0.04, 0, st[k].z * 0.05)).toArray() as V3, 0.018, '#8a8a86', pv);
      { const p = at4([0, 1.06, st[0].z + 0.02]); b.ivory.mesh(new THREE.SphereGeometry(0.055, 18, 14).scale(1, 1.05, 0.7), p, C('#cbbd96'), pv); both((s) => ball(b.maw, [s * 0.021, 1.065, st[0].z + 0.053], [0.014, 0.016, 0.01], '#0c0806', pv)); box(b.ivory, [0, 1.005, st[0].z + 0.035], [0.05, 0.04, 0.03], '#b8a982', pv); }
      loincloth(b.soft, body, { a: '#3e2a1a', z: '#6a4e34', belt: '#2e1e12', len: 0.5, wide: 0.1 }); fur(b.soft, body, { d: 0.02 * q, w: 0.016, a: '#2a2018', z: '#7a6650', lift: 0.45, on: (v) => v.y > 1.66 && v.y < 1.88 && v.z < 0.12 && Math.abs(v.x) < 0.52, len: () => 0.15, flow: (p) => [p[0] * 1.2, -1, -0.4] });
      pauldron(b, body, 0.05, { r: 0.23, col: '#4a4c4e', rim: '#7a6a4a', spikes: 3, n: 3, only: 1 }); limbs(b, body, 0.05, { col: '#4a4c4e', rim: '#7a6a4a', arm: 1.22, leg: 1.12 }); for (let i = 0; i < 6; i++) { const p = body.cast([-0.24 + i * 0.075, 1.6 - i * 0.075, 0.9], [0, 0, -1]); void tor; ball(b.metal, [p.x, p.y, p.z + 0.02], 0.013, '#8a8a86', tor); }
      weapon(b, body, 'axe', { d: 0.05, k: 1.15, steel: '#7a7e80', wood: '#4a3220' }); shield(b, body, 0.05, 0.34, '#5a3e28', '#4a4c4e', 'round', '#6a6c6e');
    },
  };
});

export const HORDE_E: Record<string, Build> = {
  v2_samurai_maldito: samurai, v2_verdugo: executioner, v2_medico_peste: plague, v2_cavernicola: caveman, v2_oni_hierro: oni,
  v2_ciempies_caverna: centipede, v2_reina_avispa: wasp, v2_marinero_ahogado: drowned, v2_arpia: harpy, v2_orco_guerra: orc,
};
