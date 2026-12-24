import * as THREE from 'three';
import type { EnemyConfig } from '../types/enemy';
import {
  PaintInput, PartBuffer, Prim, SculptedBody, SkinPoint, V3,
  cell3, clamp01, detailNormalMap, eyeGeometry, eyeTexture, fbm3, mirrored, noise3, rng, smooth, tiledCells,
} from './sculptCore';

/** Huesos que usa la escultura; se corresponden 1 a 1 con las partes del rig de AetherForge. */
export const SCULPT_BONES = [
  'pelvis', 'torso', 'neck', 'head', 'jaw', 'tail', 'tailTip',
  'arm_L', 'elbow_L', 'arm_R', 'elbow_R', 'leg_L', 'knee_L', 'leg_R', 'knee_R', 'wing_L', 'wing_R',
];

export interface SculptPart {
  name: string;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
}

export interface RealisticSculpt {
  parts: SculptPart[];
  /** Posición de cada articulación en la pose en que se esculpió. */
  joints: Record<string, V3>;
  /** Giro (Euler XYZ) que tiene el hueso en la pose esculpida; giro 0 = pose de reposo del juego. */
  bind: Record<string, V3>;
  repaint: (config: EnemyConfig) => void;
  textures: THREE.Texture[];
}

export const VOXEL = { completo: 0.0085, high: 0.0135, medium: 0.019, low: 0.026, minimum: 0.038 } as const;
export const C0 = new THREE.Color(0.006, 0.002, 0.002);
export const v3 = (p: V3) => new THREE.Vector3(...p);
export const C = (hex: string) => new THREE.Color(hex);

export function mixInto(out: THREE.Color, c: THREE.Color, t: number) {
  out.lerp(c, clamp01(t));
}

export interface Digit { pts: V3[]; r: number; claw: number }

/** Dedos de mano o pie: falanges con nudillos y su garra. */
export function digits(list: Digit[], bone: string, reg: number, claws: Array<{ a: V3; b: V3; r: number; bone: string }>): Prim[] {
  const out: Prim[] = [];
  for (const d of list) {
    const n = d.pts.length - 1;
    for (let i = 0; i < n; i++) {
      const r0 = d.r * (1 - i * 0.14), r1 = d.r * (0.9 - i * 0.14);
      out.push({ a: d.pts[i], b: d.pts[i + 1], ra: r0, rb: r1, k: 0.012, bone, reg });
      if (i > 0) out.push({ a: d.pts[i], ra: r0 * 1.12, k: 0.01, bone, reg });
    }
    const p = v3(d.pts[n]), q = v3(d.pts[n - 1]);
    const dir = p.clone().sub(q).normalize();
    const tip = p.clone().addScaledVector(dir, d.claw);
    claws.push({ a: p.clone().addScaledVector(dir, -d.r * 0.35).toArray() as V3, b: tip.toArray() as V3, r: d.r * 0.62, bone });
  }
  return out;
}

export function addClaws(buf: PartBuffer, body: SculptedBody, claws: Array<{ a: V3; b: V3; r: number; bone: string }>, droop: number, root: THREE.Color, tip: THREE.Color) {
  for (const c of claws)
    for (const s of [1, -1]) {
      const a = v3(c.a), b = v3(c.b);
      a.x *= s; b.x *= s;
      const mid = a.clone().lerp(b, 0.5);
      mid.y += droop * 0.55;
      b.y -= droop * 0.45;
      buf.sweep({
        pts: [a, mid, b], segs: 9, rings: 8, flat: 0.8,
        r: (t) => c.r * Math.pow(1 - t, 0.62),
        color: (t) => root.clone().lerp(tip, smooth(0.15, 0.95, t)),
        skin: body.rigid(s > 0 ? c.bone : c.bone.replace(/_L$/, '_R')),
      });
    }
}

// ============================================================ OGRO CARROÑERO

function buildOgre(config: EnemyConfig, wireframe: boolean): RealisticSculpt {
  const vox = VOXEL[config.morphology.meshDensity ?? 'high'];
  const joints: Record<string, V3> = {
    pelvis: [0, 1.0, 0], torso: [0, 1.14, 0], neck: [0, 1.74, 0.13], head: [0, 1.88, 0.27], jaw: [0, 1.875, 0.33],
    tail: [0, 1.0, -0.18], tailTip: [0, 0.96, -0.24],
    arm_L: [0.45, 1.7, 0], elbow_L: [0.78, 1.3, -0.03], arm_R: [-0.45, 1.7, 0], elbow_R: [-0.78, 1.3, -0.03],
    leg_L: [0.19, 0.93, 0], knee_L: [0.27, 0.55, 0.075], leg_R: [-0.19, 0.93, 0], knee_R: [-0.27, 0.55, 0.075],
  };
  const bind: Record<string, V3> = { arm_L: [0, 0, 0.42], arm_R: [0, 0, -0.42] };
  const claws: Array<{ a: V3; b: V3; r: number; bone: string }> = [];

  // Zonas: 0 piel · 1 vientre · 2 espalda · 3 mucosa/labios · 4 manos y pies · 5 brazos
  const side: Prim[] = [
    // Torso
    { a: [0.17, 1.575, 0.15], ra: [0.19, 0.12, 0.105], rot: [0.1, 0.3, -0.3], k: 0.07, bone: 'torso', reg: 0 },
    { a: [0.33, 1.6, -0.09], b: [0.21, 1.18, -0.09], ra: 0.12, rb: 0.07, k: 0.09, bone: 'torso', reg: 2 },
    { a: [0.19, 1.66, -0.2], ra: [0.13, 0.17, 0.07], rot: [0.25, 0, 0.35], k: 0.05, bone: 'torso', reg: 2 },
    { a: [0.05, 1.73, 0.19], b: [0.36, 1.77, 0.07], ra: 0.022, rb: 0.03, k: 0.045, bone: 'torso', reg: 0 },
    { a: [0.1, 1.86, 0.07], b: [0.4, 1.76, -0.02], ra: 0.09, rb: 0.085, k: 0.09, bone: 'torso', reg: 2 },
    // Hombro y brazo
    { a: [0.5, 1.69, 0], ra: [0.155, 0.175, 0.155], rot: [0, 0, 0.55], k: 0.06, bone: 'arm_L', reg: 5 },
    { a: [0.47, 1.68, 0], b: [0.78, 1.3, -0.03], ra: 0.115, rb: 0.075, k: 0.05, bone: 'arm_L', reg: 5 },
    { a: [0.63, 1.51, 0.055], ra: [0.075, 0.15, 0.07], rot: [0, 0, 0.69], k: 0.035, bone: 'arm_L', reg: 5 },
    { a: [0.62, 1.5, -0.075], ra: [0.075, 0.17, 0.065], rot: [0, 0, 0.69], k: 0.035, bone: 'arm_L', reg: 5 },
    // Antebrazo
    { a: [0.78, 1.3, -0.03], b: [1.0, 0.89, 0.09], ra: 0.08, rb: 0.055, k: 0.03, bone: 'elbow_L', reg: 5 },
    { a: [0.855, 1.2, 0.02], ra: [0.092, 0.17, 0.085], rot: [-0.25, 0, 0.5], k: 0.04, bone: 'elbow_L', reg: 5 },
    { a: [0.795, 1.295, -0.085], ra: 0.038, k: 0.03, bone: 'elbow_L', reg: 2 },
    // Palma
    { a: [1.035, 0.815, 0.115], ra: [0.055, 0.095, 0.085], rot: [-0.3, 0, 0.42], k: 0.035, bone: 'elbow_L', reg: 4 },
    { a: [1.0, 0.82, 0.165], ra: [0.042, 0.065, 0.045], rot: [-0.3, 0, 0.3], k: 0.02, bone: 'elbow_L', reg: 4 },
    // Cadera y pierna
    { a: [0.15, 0.97, -0.11], ra: [0.155, 0.15, 0.14], k: 0.06, bone: 'pelvis', reg: 0 },
    { a: [0.18, 0.91, 0], b: [0.27, 0.56, 0.065], ra: 0.17, rb: 0.115, k: 0.05, bone: 'leg_L', reg: 0 },
    { a: [0.235, 0.78, 0.085], ra: [0.13, 0.21, 0.11], rot: [-0.12, 0, 0.16], k: 0.05, bone: 'leg_L', reg: 0 },
    { a: [0.27, 0.545, 0.12], ra: [0.068, 0.07, 0.05], k: 0.03, bone: 'knee_L', reg: 2 },
    { a: [0.27, 0.55, 0.06], b: [0.285, 0.12, -0.02], ra: 0.108, rb: 0.074, k: 0.03, bone: 'knee_L', reg: 0 },
    { a: [0.285, 0.38, -0.035], ra: [0.106, 0.165, 0.098], rot: [0.1, 0, 0], k: 0.045, bone: 'knee_L', reg: 0 },
    { a: [0.285, 0.06, -0.06], ra: [0.068, 0.062, 0.07], k: 0.03, bone: 'knee_L', reg: 4 },
    { a: [0.285, 0.12, 0.0], b: [0.305, 0.055, 0.14], ra: 0.066, rb: 0.055, k: 0.04, bone: 'knee_L', reg: 4 },
    { a: [0.305, 0.045, 0.13], ra: [0.105, 0.047, 0.09], k: 0.03, bone: 'knee_L', reg: 4 },
    { a: [0.352, 0.11, -0.02], ra: 0.025, k: 0.025, bone: 'knee_L', reg: 4 },
  ];
  side.push(
    ...digits([
      { pts: [[1.04, 0.755, 0.19], [1.075, 0.655, 0.215], [1.06, 0.575, 0.205]], r: 0.03, claw: 0.055 },
      { pts: [[1.065, 0.74, 0.145], [1.105, 0.63, 0.155], [1.085, 0.54, 0.145]], r: 0.032, claw: 0.06 },
      { pts: [[1.075, 0.74, 0.095], [1.115, 0.635, 0.09], [1.095, 0.55, 0.08]], r: 0.031, claw: 0.055 },
      { pts: [[1.07, 0.755, 0.05], [1.1, 0.67, 0.03], [1.085, 0.6, 0.02]], r: 0.027, claw: 0.045 },
      { pts: [[0.99, 0.84, 0.18], [0.975, 0.765, 0.24], [0.985, 0.695, 0.262]], r: 0.034, claw: 0.05 },
    ], 'elbow_L', 4, claws),
    ...digits([
      { pts: [[0.235, 0.045, 0.18], [0.225, 0.04, 0.25]], r: 0.04, claw: 0.045 },
      { pts: [[0.29, 0.042, 0.19], [0.295, 0.036, 0.262]], r: 0.034, claw: 0.04 },
      { pts: [[0.34, 0.04, 0.18], [0.355, 0.034, 0.24]], r: 0.031, claw: 0.036 },
      { pts: [[0.38, 0.038, 0.155], [0.402, 0.031, 0.205]], r: 0.027, claw: 0.03 },
    ], 'knee_L', 4, claws)
  );

  const face: Prim[] = [
    { a: [0.018, 1.964, 0.428], b: [0.088, 1.985, 0.395], ra: 0.026, rb: 0.028, k: 0.035, bone: 'head', reg: 0 },
    { a: [0.06, 1.9, 0.43], b: [0.115, 1.915, 0.33], ra: 0.034, rb: 0.03, k: 0.035, bone: 'head', reg: 0 },
    { a: [0.034, 1.868, 0.482], ra: [0.023, 0.021, 0.027], k: 0.012, bone: 'head', reg: 3 },
    { a: [0.018, 1.852, 0.51], ra: [0.011, 0.012, 0.014], k: 0.006, bone: 'head', reg: 3, sub: true },
    // Párpados: cuenca, bola y corte almendrado inclinado hacia dentro (mirada hostil)
    { a: [0.054, 1.934, 0.458], ra: [0.032, 0.022, 0.028], k: 0.02, bone: 'head', reg: 0, sub: true },
    { a: [0.053, 1.934, 0.425], ra: 0.0315, k: 0.01, bone: 'head', reg: 3 },
    { a: [0.055, 1.932, 0.452], ra: [0.027, 0.0135, 0.026], rot: [0, 0, 0.3], k: 0.004, bone: 'head', reg: 3, sub: true },
    // Bolsas y pliegue nasolabial
    { a: [0.045, 1.904, 0.452], b: [0.088, 1.914, 0.425], ra: 0.011, rb: 0.009, k: 0.012, bone: 'head', reg: 3 },
    { a: [0.04, 1.872, 0.475], b: [0.085, 1.822, 0.44], ra: 0.016, rb: 0.016, k: 0.018, bone: 'head', reg: 0 },
    // Mandíbula
    { a: [0.105, 1.87, 0.3], b: [0.05, 1.79, 0.425], ra: 0.044, rb: 0.038, k: 0.035, bone: 'jaw', reg: 0 },
    // Orejas
    { a: [0.185, 1.945, 0.25], ra: [0.078, 0.036, 0.015], rot: [0.2, 0.5, 0.32], k: 0.02, bone: 'head', reg: 0 },
    { a: [0.187, 1.942, 0.268], ra: [0.055, 0.021, 0.012], rot: [0.2, 0.5, 0.32], k: 0.01, bone: 'head', reg: 3, sub: true },
  ];

  const prims: Prim[] = [
    { a: [0, 0.99, -0.02], ra: [0.31, 0.17, 0.235], k: 0, bone: 'pelvis', reg: 0 },
    { a: [0, 1.19, 0.1], ra: [0.335, 0.27, 0.3], k: 0.11, bone: 'torso', reg: 1 },
    { a: [0, 1.5, 0], ra: [0.36, 0.31, 0.255], k: 0.12, bone: 'torso', reg: 0 },
    { a: [0, 1.72, -0.09], ra: [0.33, 0.18, 0.2], k: 0.1, bone: 'torso', reg: 2 },
    { a: [0, 1.74, 0.06], b: [0, 1.88, 0.24], ra: 0.16, rb: 0.115, k: 0.08, bone: 'neck', reg: 0 },
    { a: [0, 1.95, 0.3], ra: [0.122, 0.118, 0.145], k: 0.06, bone: 'head', reg: 0 },
    { a: [0, 1.9, 0.36], ra: [0.095, 0.085, 0.095], k: 0.04, bone: 'head', reg: 0 },
    ...mirrored(side),
    { a: [0, 1.64, 0.31], b: [0, 1.42, 0.4], ra: 0.03, rb: 0.012, k: 0.06, bone: 'torso', reg: 0, sub: true },
    { a: [0, 1.7, -0.32], b: [0, 1.15, -0.24], ra: 0.03, rb: 0.03, k: 0.06, bone: 'torso', reg: 2, sub: true },
    { a: [0, 1.13, 0.415], ra: 0.024, k: 0.03, bone: 'torso', reg: 1, sub: true },
    // Hocico y nariz
    { a: [0, 1.842, 0.43], ra: [0.072, 0.045, 0.06], k: 0.035, bone: 'head', reg: 0 },
    { a: [0, 1.95, 0.44], b: [0, 1.885, 0.49], ra: 0.018, rb: 0.028, k: 0.022, bone: 'head', reg: 0 },
    { a: [0, 1.872, 0.503], ra: [0.032, 0.026, 0.024], k: 0.014, bone: 'head', reg: 3 },
    { a: [0, 1.778, 0.435], ra: [0.06, 0.036, 0.048], k: 0.035, bone: 'jaw', reg: 0 },
    ...mirrored(face),
    // Labios y boca entreabierta
    { a: [-0.05, 1.838, 0.468], b: [0.05, 1.838, 0.468], ra: 0.017, k: 0.014, bone: 'head', reg: 3 },
    { a: [-0.05, 1.8, 0.466], b: [0.05, 1.8, 0.466], ra: 0.018, k: 0.014, bone: 'jaw', reg: 3 },
    { a: [0, 1.82, 0.45], ra: [0.074, 0.009, 0.085], k: 0.007, bone: 'jaw', reg: 3, sub: true },
  ];

  const body = new SculptedBody({
    prims, bones: SCULPT_BONES, regions: 6, voxel: vox, skinSoftness: 0.034, uvScale: 5,
    fine: [{ c: [0, 1.9, 0.38], r: 0.21, voxel: vox * 0.44 }],
    relief: (x, y, z, reg) => {
      const headness = smooth(1.76, 1.84, y) * smooth(0.16, 0.26, z);
      // Pliegues de piel gruesa, casi horizontales, marcados en cuello, vientre y articulaciones
      const warp = noise3(x * 6, y * 6, z * 6) * 1.6;
      const f = Math.abs(noise3(x * 5 + warp, y * 21 + warp, z * 5) - 0.5) * 2;
      const crease = 1 - smooth(0, 0.22, f);
      const zone = 0.9 * reg[1] + 0.3 * reg[2] + (1 - headness) * smooth(1.68, 1.78, y) * 0.8;
      let h = -crease * 0.0052 * zone * (1 - headness * 0.72);
      // Bultos de piel curtida
      const s = headness > 0.5 ? 95 : 44;
      const c = cell3(x * s, y * s, z * s);
      h += (c[1] - c[0]) * (headness > 0.5 ? 0.0009 : 0.0018) * (1 + reg[2] * 0.9);
      // Verrugas grandes y dispersas en hombros y espalda
      const w = cell3(x * 9.5 + 4, y * 9.5, z * 9.5);
      if (w[2] > 0.62) h += (1 - smooth(0.06, 0.2, w[0])) * 0.011 * (reg[2] + reg[5] * 0.5) * (1 - headness);
      // Venas en los brazos
      const v = Math.abs(noise3(x * 8 + 3, y * 8, z * 8) - 0.5);
      h += (1 - smooth(0, 0.035, v)) * 0.0032 * reg[5];
      // Arrugas finas de expresión
      const e = Math.abs(noise3(x * 22, y * 60 + warp * 2, z * 22) - 0.5) * 2;
      h -= (1 - smooth(0, 0.35, e)) * 0.0016 * headness;
      return h;
    },
  });

  const flesh = C('#8f3f36'), blood = C('#3d0f0b'), dirt = C('#241c14'), sun = C('#b7a06c');
  const paintBody = (cfg: EnemyConfig) => {
    const skin = C(cfg.materials.primaryColor), back = C(cfg.materials.secondaryColor), belly = C(cfg.materials.underbodyColor);
    body.paint((v: PaintInput, out) => {
      out.copy(skin);
      mixInto(out, belly, v.reg[1] * 0.85 + smooth(0.2, 0.9, v.nz) * v.reg[0] * 0.25);
      mixInto(out, back, v.reg[2] * 0.85 + smooth(0.2, 0.9, v.ny) * 0.25);
      const m = fbm3(v.x * 5, v.y * 5, v.z * 5, 3);
      mixInto(out, back, smooth(0.5, 0.72, m) * 0.6);
      mixInto(out, sun, smooth(0.56, 0.8, fbm3(v.x * 9 + 5, v.y * 9, v.z * 9, 3)) * 0.22);
      const spots = noise3(v.x * 42, v.y * 42, v.z * 42);
      mixInto(out, dirt, smooth(0.72, 0.9, spots) * 0.45);
      // Riego sanguíneo en nariz, labios, orejas, nudillos y codos
      mixInto(out, flesh, v.reg[3] * 0.62 + v.reg[4] * 0.2 * m);
      const mouth = Math.hypot(v.x * 0.9, (v.y - 1.82) * 3.2, v.z - 0.46);
      mixInto(out, blood, (1 - smooth(0.02, 0.09, mouth)) * (0.4 + 0.5 * noise3(v.x * 60, v.y * 60, v.z * 60)) * (1 - v.ao * 0.4));
      mixInto(out, dirt, (1 - smooth(0.0, 0.32, v.y)) * (0.35 + 0.4 * m) + v.reg[4] * 0.18);
      // Garganta en penumbra
      const throat = (1 - smooth(0.01, 0.02, Math.abs(v.y - 1.82))) * smooth(0.36, 0.4, v.z) * (1 - smooth(0.445, 0.485, v.z + Math.abs(v.x) * 0.5));
      mixInto(out, C0, throat);
      const cav = clamp01(0.5 + v.relief * 70);
      out.multiplyScalar((0.36 + 0.64 * v.ao) * (0.6 + 0.55 * cav));
    });
  };
  paintBody(config);

  // --- Marfil, garras y trofeos
  const ivory = new PartBuffer();
  const boneCol = C('#d8c49a'), boneDark = C('#5b3d20'), nailA = C('#2b2119'), nailB = C('#7d6a4c');
  addClaws(ivory, body, claws, 0.012, nailA, nailB);
  const tusk = (s: number, x: number, len: number, r: number, bone: string, y: number, dir: number) =>
    ivory.sweep({
      pts: [new THREE.Vector3(s * x, y, 0.452), new THREE.Vector3(s * (x + 0.012), y + dir * len * 0.5, 0.482), new THREE.Vector3(s * (x + 0.006), y + dir * len, 0.478)],
      segs: 12, rings: 12, r: (t) => r * Math.pow(1 - t, 0.55),
      bump: (t, a) => 1 + 0.05 * Math.sin(a * 7) * (1 - t),
      color: (t) => boneDark.clone().lerp(boneCol, smooth(0, 0.45, t)), skin: body.rigid(bone),
    });
  for (const s of [1, -1]) {
    tusk(s, 0.05, s > 0 ? 0.095 : 0.078, 0.0155, 'jaw', 1.796, 1);
    tusk(s, 0.031, 0.024, 0.0095, 'jaw', 1.803, 1);
    tusk(s, 0.0115, 0.02, 0.0105, 'jaw', 1.803, 1);
    tusk(s, 0.034, 0.028, 0.01, 'head', 1.838, -1);
    tusk(s, 0.0125, 0.02, 0.0115, 'head', 1.838, -1);
  }

  // --- Taparrabos de cuero, cinturón de soga y melena
  const leather = new PartBuffer();
  const hideA = C('#4a3020'), hideB = C('#1f140d'), rope = C('#8a734c');
  const waist = (ang: number, y: number, off: number) => {
    const d: V3 = [Math.sin(ang), 0, Math.cos(ang)];
    const p = body.cast([d[0] * 0.8, y, d[2] * 0.8], [-d[0], 0, -d[2]]);
    return p.add(new THREE.Vector3(d[0] * off, 0, d[2] * off));
  };
  const beltPts = Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return waist(a, 0.985 - Math.cos(a) * 0.035, 0.02);
  });
  for (const o of [0, 0.028])
    leather.sweep({
      pts: beltPts.map((p) => p.clone().add(new THREE.Vector3(0, -o, 0))), segs: 8, rings: 160, r: () => 0.017,
      bump: (t, a) => 1 + 0.16 * Math.sin(a * 2 + t * 420), color: (t) => rope.clone().multiplyScalar(0.55 + 0.4 * noise3(t * 90, o * 100, 2)),
      skin: body.rigid('pelvis'),
    });
  const rnd = rng(11);
  const thigh = (p: THREE.Vector3): SkinPoint => {
    const w = smooth(0.99, 0.72, p.y) * 0.85 * smooth(0.02, 0.13, Math.abs(p.x));
    const r = body.rigid('pelvis');
    return { idx: [r.idx[0], body.rigid(p.x > 0 ? 'leg_L' : 'leg_R').idx[0], 0, 0], w: [1 - w, w, 0, 0] };
  };
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * Math.PI * 2 + layer * 0.19;
      const front = Math.abs(Math.cos(a));
      const len = (0.16 + 0.24 * front * front) * (0.75 + rnd() * 0.4) * (layer ? 0.8 : 1);
      const top = waist(a, 0.965, 0.008 + layer * 0.012);
      const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const mid = top.clone().addScaledVector(out, 0.045).add(new THREE.Vector3(0, -len * 0.5, 0));
      const end = top.clone().addScaledVector(out, 0.03 + rnd() * 0.03).add(new THREE.Vector3((rnd() - 0.5) * 0.04, -len, 0));
      const wd = 0.082 + rnd() * 0.02, tone = 0.7 + rnd() * 0.4, tear = rnd() * 6;
      leather.sweep({
        pts: [top, mid, end], segs: 18, rings: 12, flat: 0.07, up: out,
        r: (t) => wd * (1 - 0.18 * t) * (t > 0.92 ? 1 - (t - 0.92) * 11 : 1),
        bump: (t, ang) => 1 + 0.16 * t * Math.sin(t * 13 + tear + Math.sign(Math.cos(ang)) * 2),
        color: (t, ang) => hideA.clone().lerp(hideB, t * 0.6 + 0.25 * noise3(t * 9 + tear, Math.cos(ang) * 4, i)).multiplyScalar(tone),
        skin: thigh,
      });
    }

  // Fondo de la boca: mate y sin reflejos
  const maw = new PartBuffer();
  maw.mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.Matrix4().makeScale(0.066, 0.0125, 0.06).setPosition(0, 1.8225, 0.418), C0, body.rigid('head'));
  maw.sweep({
    pts: [new THREE.Vector3(0, 1.806, 0.4), new THREE.Vector3(0, 1.811, 0.44), new THREE.Vector3(0, 1.806, 0.474)], segs: 12, rings: 8, flat: 0.4,
    r: (t) => 0.036 * Math.sqrt(1 - t * t * 0.96), color: () => C('#6e2a2c'), skin: body.rigid('jaw'),
  });

  const hair = new PartBuffer();
  const hairA = C('#0d0a08'), hairB = C('#4a3a26');
  const maneRoots = body.scatter(vox < 0.015 ? 0.0105 : vox < 0.02 ? 0.016 : 0.03, 5, (v) => {
    const crown = v.y > 1.95 && v.z < 0.37 && Math.abs(v.x) < 0.062;
    const nape = v.z < 0.24 && v.y > 1.7 && Math.abs(v.x) < 0.075 && v.nz < 0.3;
    return crown || nape;
  });
  for (const { p, n } of maneRoots) {
    const len = 0.12 + rnd() * 0.15;
    const flow = new THREE.Vector3((rnd() - 0.5) * 0.3, 0.05, -1).normalize();
    const p1 = p.clone().addScaledVector(n, len * (0.1 + rnd() * 0.12)).addScaledVector(flow, len * 0.4).add(new THREE.Vector3((rnd() - 0.5) * 0.03, 0, 0));
    const p2 = p1.clone().addScaledVector(flow, len * 0.5).add(new THREE.Vector3((rnd() - 0.5) * 0.04, -len * 0.3, 0));
    const col = hairA.clone().lerp(hairB, rnd() * 0.7);
    hair.sweep({
      pts: [p.clone().addScaledVector(n, -0.006), p1, p2], segs: 3, rings: 7, flat: 0.6,
      r: (t) => 0.0045 * (1 - t * t) + 0.0003, color: (t) => col.clone().lerp(hairB, t * 0.5), skin: body.skinAt(p.x, p.y, p.z),
    });
  }

  // --- Ojos
  const eyes = new PartBuffer();
  for (const s of [1, -1])
    eyes.mesh(eyeGeometry(0.0272), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.06, s * 0.05, 0)).setPosition(s * 0.053, 1.934, 0.425), C('#ffffff'), body.rigid('head'));

  const skinN = detailNormalMap((u, v) => {
    const a = tiledCells(u, v, 58), b = tiledCells(u, v, 27);
    return smooth(0, 0.3, a[0]) * 0.55 + smooth(0, 0.22, b[0]) * 0.8;
  }, 1.5);
  const eyeMap = eyeTexture({ sclera: '#c9b27c', scleraEdge: '#5c2417', iris: '#a8490b', irisInner: '#ffc23d', irisR: 0.5, pupil: 'round', pupilR: 0.36, veins: 34 });

  const mats = {
    skin: new THREE.MeshPhysicalMaterial({ name: 'Mat_OgreSkin', vertexColors: true, roughness: 0.6, metalness: 0, normalMap: skinN, normalScale: new THREE.Vector2(0.42, 0.42), clearcoat: 0.12, clearcoatRoughness: 0.5, wireframe }),
    ivory: new THREE.MeshPhysicalMaterial({ name: 'Mat_OgreIvory', vertexColors: true, roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.35, wireframe }),
    leather: new THREE.MeshStandardMaterial({ name: 'Mat_OgreLeather', vertexColors: true, roughness: 0.88, normalMap: skinN, wireframe }),
    hair: new THREE.MeshStandardMaterial({ name: 'Mat_OgreMane', vertexColors: true, roughness: 0.55, wireframe }),
    maw: new THREE.MeshStandardMaterial({ name: 'Mat_OgreMaw', vertexColors: true, roughness: 1, envMapIntensity: 0.15, wireframe }),
    eye: new THREE.MeshPhysicalMaterial({ name: 'Mat_OgreEye', map: eyeMap, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, wireframe }),
  };
  return {
    parts: [
      { name: 'Ogre_Body', geometry: body.geometry, material: mats.skin },
      { name: 'Ogre_Ivory', geometry: ivory.build(), material: mats.ivory },
      { name: 'Ogre_Leather', geometry: leather.build(), material: mats.leather },
      { name: 'Ogre_Mane', geometry: hair.build(), material: mats.hair },
      { name: 'Ogre_Maw', geometry: maw.build(), material: mats.maw },
      { name: 'Ogre_Eyes', geometry: eyes.build(), material: mats.eye },
    ],
    joints, bind, repaint: paintBody, textures: [skinN, eyeMap],
  };
}

// ============================================================ DRAGÓN VARANO ACORAZADO

function buildMonitor(config: EnemyConfig, wireframe: boolean): RealisticSculpt {
  const vox = VOXEL[config.morphology.meshDensity ?? 'high'] * 0.96;
  const joints: Record<string, V3> = {
    pelvis: [0, 0.92, -0.45], torso: [0, 0.95, -0.05], neck: [0, 1.05, 0.45], head: [0, 1.3, 0.8], jaw: [0, 1.27, 0.86],
    tail: [0, 0.93, -0.68], tailTip: [0, 0.76, -1.14],
    arm_L: [0.21, 0.88, 0.36], elbow_L: [0.31, 0.52, 0.24], arm_R: [-0.21, 0.88, 0.36], elbow_R: [-0.31, 0.52, 0.24],
    leg_L: [0.18, 0.9, -0.48], knee_L: [0.28, 0.56, -0.28], leg_R: [-0.18, 0.9, -0.48], knee_R: [-0.28, 0.56, -0.28],
  };
  const claws: Array<{ a: V3; b: V3; r: number; bone: string }> = [];
  // Zonas: 0 lomo · 1 vientre · 2 cabeza · 3 patas · 4 boca
  const side: Prim[] = [
    // Pata trasera
    { a: [0.17, 0.86, -0.46], ra: [0.11, 0.22, 0.19], rot: [-0.35, 0, 0.25], k: 0.07, bone: 'leg_L', reg: 0 },
    { a: [0.19, 0.84, -0.44], b: [0.28, 0.57, -0.28], ra: 0.125, rb: 0.078, k: 0.05, bone: 'leg_L', reg: 3 },
    { a: [0.28, 0.56, -0.28], b: [0.275, 0.3, -0.56], ra: 0.076, rb: 0.044, k: 0.03, bone: 'knee_L', reg: 3 },
    { a: [0.28, 0.47, -0.41], ra: [0.062, 0.12, 0.062], rot: [0.8, 0, 0], k: 0.03, bone: 'knee_L', reg: 3 },
    { a: [0.275, 0.3, -0.565], b: [0.285, 0.075, -0.45], ra: 0.044, rb: 0.042, k: 0.02, bone: 'knee_L', reg: 3 },
    { a: [0.285, 0.05, -0.42], ra: [0.07, 0.04, 0.075], k: 0.025, bone: 'knee_L', reg: 3 },
    // Pata delantera
    { a: [0.2, 0.92, 0.33], ra: [0.1, 0.2, 0.15], rot: [0.35, 0, 0.2], k: 0.07, bone: 'arm_L', reg: 0 },
    { a: [0.22, 0.86, 0.35], b: [0.31, 0.53, 0.24], ra: 0.1, rb: 0.066, k: 0.045, bone: 'arm_L', reg: 3 },
    { a: [0.31, 0.52, 0.24], b: [0.3, 0.14, 0.36], ra: 0.066, rb: 0.042, k: 0.025, bone: 'elbow_L', reg: 3 },
    { a: [0.315, 0.42, 0.29], ra: [0.06, 0.12, 0.062], rot: [-0.3, 0, 0], k: 0.03, bone: 'elbow_L', reg: 3 },
    { a: [0.31, 0.55, 0.19], ra: 0.03, k: 0.03, bone: 'elbow_L', reg: 3 },
    { a: [0.302, 0.055, 0.4], ra: [0.072, 0.042, 0.07], k: 0.03, bone: 'elbow_L', reg: 3 },
    // Cabeza: cejas, pómulos, músculo de la mandíbula
    { a: [0.082, 1.392, 0.85], b: [0.054, 1.352, 1.01], ra: 0.026, rb: 0.016, k: 0.02, bone: 'head', reg: 2 },
    { a: [0.095, 1.26, 0.83], ra: [0.045, 0.075, 0.085], k: 0.04, bone: 'head', reg: 2 },
    { a: [0.078, 1.3, 0.94], b: [0.045, 1.268, 1.14], ra: 0.03, rb: 0.024, k: 0.025, bone: 'head', reg: 2 },
    { a: [0.03, 1.283, 1.225], ra: [0.02, 0.018, 0.024], k: 0.014, bone: 'head', reg: 2 },
    { a: [0.042, 1.289, 1.236], ra: [0.011, 0.007, 0.012], rot: [0, 0.6, 0.3], k: 0.005, bone: 'head', reg: 4, sub: true },
    // Ojo lateral con párpado escamoso
    { a: [0.09, 1.34, 0.955], ra: [0.022, 0.024, 0.032], k: 0.018, bone: 'head', reg: 2, sub: true },
    { a: [0.068, 1.343, 0.95], ra: 0.0305, k: 0.008, bone: 'head', reg: 2 },
    { a: [0.096, 1.342, 0.966], ra: [0.026, 0.0155, 0.026], rot: [0.28, 0.95, 0], k: 0.004, bone: 'head', reg: 4, sub: true },
    // Mandíbula inferior
    { a: [0.078, 1.225, 0.86], b: [0.026, 1.182, 1.17], ra: 0.036, rb: 0.025, k: 0.025, bone: 'jaw', reg: 2 },
  ];
  const toes = (cx: number, cz: number, bone: string) =>
    digits([-1.2, -0.4, 0.4, 1.2].map((t) => ({
      pts: [
        [cx + t * 0.036, 0.05, cz + 0.02], [cx + t * 0.058, 0.055, cz + 0.095 - Math.abs(t) * 0.012], [cx + t * 0.068, 0.028, cz + 0.15 - Math.abs(t) * 0.018],
      ] as V3[], r: 0.026, claw: 0.065,
    })), bone, 3, claws);
  side.push(...toes(0.285, -0.4, 'knee_L'), ...toes(0.302, 0.43, 'elbow_L'));

  const prims: Prim[] = [
    { a: [0, 0.9, -0.46], ra: [0.17, 0.19, 0.25], k: 0, bone: 'pelvis', reg: 0 },
    { a: [0, 0.85, -0.12], ra: [0.215, 0.215, 0.42], k: 0.12, bone: 'torso', reg: 1 },
    { a: [0, 0.9, 0.22], ra: [0.2, 0.245, 0.29], k: 0.1, bone: 'torso', reg: 0 },
    { a: [0, 1.04, -0.5], b: [0, 1.09, 0.28], ra: 0.075, rb: 0.085, k: 0.09, bone: 'torso', reg: 0 },
    { a: [0, 0.99, 0.38], b: [0, 1.17, 0.62], ra: 0.165, rb: 0.122, k: 0.08, bone: 'neck', reg: 0 },
    { a: [0, 1.17, 0.62], b: [0, 1.3, 0.82], ra: 0.122, rb: 0.105, k: 0.04, bone: 'neck', reg: 0 },
    { a: [0, 0.95, 0.46], b: [0, 1.14, 0.8], ra: 0.09, rb: 0.055, k: 0.06, bone: 'neck', reg: 1 },
    // Cola
    { a: [0, 0.92, -0.6], b: [0, 0.77, -1.12], ra: 0.145, rb: 0.092, k: 0.08, bone: 'tail', reg: 0 },
    { a: [0, 0.77, -1.12], b: [0.06, 0.6, -1.5], ra: 0.092, rb: 0.056, k: 0.03, bone: 'tailTip', reg: 0 },
    { a: [0.06, 0.6, -1.5], b: [0.2, 0.53, -1.86], ra: 0.056, rb: 0.014, k: 0.03, bone: 'tailTip', reg: 0 },
    // Cráneo
    { a: [0, 1.325, 0.86], ra: [0.108, 0.088, 0.125], k: 0.05, bone: 'head', reg: 2 },
    { a: [0, 1.325, 0.95], b: [0, 1.272, 1.2], ra: 0.066, rb: 0.044, k: 0.04, bone: 'head', reg: 2 },
    { a: [0, 1.19, 0.9], b: [0, 1.172, 1.18], ra: 0.05, rb: 0.03, k: 0.03, bone: 'jaw', reg: 1 },
    ...mirrored(side),
    // Boca hendida hasta el pómulo
    { a: [0, 1.225, 1.12], ra: [0.12, 0.0135, 0.215], rot: [0.12, 0, 0], k: 0.008, bone: 'jaw', reg: 4, sub: true },
  ];

  // Tamaño de escama variable: placas grandes en el lomo, finas en cabeza, patas y vientre
  const scale = (x: number, y: number, z: number, reg: Float32Array): [number, number, number] => {
    if (reg[2] > 0.5) return cell3(x * 46, y * 46, z * 40);
    if (reg[1] > 0.5 && y < 0.78 + Math.max(0, z - 0.3) * 0.75) return cell3(x * 9, y * 9, z * 25);
    if (reg[3] > 0.5) return cell3(x * 34, y * 30, z * 34);
    return cell3(x * 24, y * 24, z * 19);
  };
  const body = new SculptedBody({
    prims, bones: SCULPT_BONES, regions: 5, voxel: vox, skinSoftness: 0.034, uvScale: 4,
    fine: [{ c: [0, 1.28, 1.0], r: 0.27, voxel: vox * 0.44 }],
    relief: (x, y, z, reg) => {
      const c = scale(x, y, z, reg);
      const amp = reg[2] > 0.5 ? 0.0032 : reg[1] > 0.5 ? 0.0032 : reg[3] > 0.5 ? 0.0042 : 0.0068;
      let h = (smooth(0, 0.32, c[1] - c[0]) - 0.5) * amp * (0.7 + 0.6 * c[2]) * (1 - reg[4]);
      // Pliegues de piel en cuello y axilas
      const f = Math.abs(noise3(x * 5, y * 5 + z * 9, z * 14 - y * 8) - 0.5) * 2;
      h -= (1 - smooth(0, 0.2, f)) * 0.006 * smooth(0.3, 0.45, z) * (1 - smooth(0.72, 0.82, z)) * (1 - reg[3]);
      return h;
    },
  });

  const black = C('#0b0a08'), mouthCol = C('#7a2f35'), dust = C('#6f5a3f');
  const paintBody = (cfg: EnemyConfig) => {
    const back = C(cfg.materials.primaryColor), mark = C(cfg.materials.secondaryColor), belly = C(cfg.materials.underbodyColor);
    body.paint((v, out) => {
      const id = scale(v.x, v.y, v.z, v.reg)[2];
      const low = clamp01((-0.05 - v.ny) / 0.6) * (1 - v.reg[3] * 0.4);
      out.copy(back);
      // Bandas irregulares de camuflaje
      const w = fbm3(v.x * 4, v.y * 4, v.z * 4, 3);
      const band = Math.sin(v.z * 17 + w * 7 + Math.abs(v.x) * 5);
      mixInto(out, mark, smooth(0.25, 0.75, band) * 0.75 * (1 - low));
      mixInto(out, black, smooth(0.45, 0.95, -band) * 0.6 * (1 - low));
      mixInto(out, mark, (id > 0.88 ? 0.28 : 0) * (1 - low));
      mixInto(out, belly, low * 0.92);
      mixInto(out, mark, v.reg[2] * 0.22 * w);
      mixInto(out, mouthCol, v.reg[4] * 0.95);
      const inside = (1 - smooth(0.004, 0.02, Math.abs(v.y - 1.225 + (v.z - 1.12) * 0.12))) * smooth(0.92, 0.98, v.z) * (1 - v.ao);
      mixInto(out, mouthCol, inside * 1.4);
      mixInto(out, C0, (1 - smooth(0.012, 0.022, Math.abs(v.y - 1.225 + (v.z - 1.12) * 0.12))) * smooth(0.9, 0.95, v.z) * (1 - smooth(0.02, 0.05, Math.abs(v.x) + Math.max(0, v.z - 1.1) * 0.35)) * 0.85);
      mixInto(out, dust, (1 - smooth(0, 0.3, v.y)) * 0.55);
      out.multiplyScalar((0.32 + 0.68 * v.ao) * (0.5 + 0.75 * clamp01(0.5 + v.relief * 110)) * (0.82 + 0.36 * id));
    });
  };
  paintBody(config);

  const ivory = new PartBuffer();
  const hornA = C('#1a1511'), hornB = C('#8d7a5a'), tooth = C('#e6d9b4'), gum = C('#6d3a2a');
  addClaws(ivory, body, claws, 0.03, C('#14110e'), C('#4d4335'));
  // Dientes siguiendo el arco de las mandíbulas
  const rnd = rng(23);
  for (const s of [1, -1])
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const x = 0.074 - 0.05 * t - 0.012 * t * t * t, z = 0.955 + 0.245 * t;
      const big = (i % 3 === 1 ? 1.4 : 0.85) * (0.85 + rnd() * 0.3);
      for (const up of [true, false]) {
        if (!up && i % 2) continue;
        const y = 1.228 - (z - 1.12) * 0.12 + (up ? 0.022 : -0.02);
        const L = (up ? 0.036 : 0.03) * big, d = up ? -1 : 1;
        ivory.sweep({
          pts: [new THREE.Vector3(s * x, y, z), new THREE.Vector3(s * (x + 0.004), y + d * L * 0.55, z + 0.002), new THREE.Vector3(s * x, y + d * L, z - 0.009)],
          segs: 8, rings: 6, r: (q) => 0.0068 * Math.sqrt(big) * Math.pow(1 - q, 0.7), color: (q) => gum.clone().lerp(tooth, smooth(0, 0.35, q)), skin: body.rigid(up ? 'head' : 'jaw'),
        });
      }
    }
  const horn = (pts: V3[], r: number, skin: SkinPoint) =>
    ivory.sweep({
      pts: pts.map(v3), segs: 14, rings: 48, r: (t) => r * Math.pow(1 - t, 0.75),
      bump: (t, a) => 1 + 0.035 * Math.sin(t * 90) * (1 - t) + 0.03 * Math.sin(a * 6 + t * 3),
      color: (t) => hornA.clone().lerp(hornB, smooth(0.1, 1, t) * 0.9).multiplyScalar(0.85 + 0.2 * Math.sin(t * 90)), skin,
    });
  for (const s of [1, -1]) {
    horn([[s * 0.066, 1.365, 0.83], [s * 0.1, 1.44, 0.72], [s * 0.128, 1.475, 0.57], [s * 0.12, 1.5, 0.4]], 0.032, body.rigid('head'));
    horn([[s * 0.1, 1.315, 0.79], [s * 0.165, 1.33, 0.7], [s * 0.18, 1.35, 0.61]], 0.021, body.rigid('head'));
    horn([[s * 0.1, 1.25, 0.78], [s * 0.15, 1.235, 0.71], [s * 0.16, 1.24, 0.65]], 0.016, body.rigid('head'));
  }
  // Doble hilera de osteodermos desde la nuca hasta la cola
  for (let i = 0; i < 44; i++) {
    const t = i / 43, z = 0.66 - 2.35 * t;
    const env = 0.35 + 0.95 * Math.exp(-((t - 0.33) ** 2) / 0.05) + (t > 0.72 ? 0.12 : 0);
    for (const s of [1, -1]) {
      const off = (0.045 - 0.026 * t) * s + (z < -1.2 ? ((-1.2 - z) / 0.66) ** 1.4 * 0.16 : 0);
      const p = body.cast([off, 1.9, z + (s > 0 ? 0 : 0.026)], [0, -1, 0]);
      if (p.y < 0.35) continue;
      const L = 0.085 * env * (0.85 + rnd() * 0.3);
      ivory.sweep({
        pts: [p.clone().add(new THREE.Vector3(0, -0.014, 0.01)), p.clone().add(new THREE.Vector3(s * L * 0.18, L * 0.6, -L * 0.18)), p.clone().add(new THREE.Vector3(s * L * 0.3, L, -L * 0.75))],
        segs: 9, rings: 8, flat: 0.42, up: new THREE.Vector3(1, 0, 0), r: (q) => (0.017 + 0.024 * env) * Math.pow(1 - q, 0.7),
        color: (q) => hornA.clone().lerp(hornB, q * q * 0.95), skin: body.skinAt(p.x, p.y, p.z),
      });
    }
  }

  const maw = new PartBuffer();
  maw.mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.Matrix4().makeRotationX(0.12).scale(new THREE.Vector3(0.062, 0.018, 0.15)).setPosition(0, 1.226, 1.02), C0, body.rigid('head'));
  const wet = new PartBuffer();
  const tongue = C('#8c3a52');
  wet.sweep({ pts: [new THREE.Vector3(0, 1.21, 0.95), new THREE.Vector3(0, 1.208, 1.08), new THREE.Vector3(0, 1.194, 1.17)], segs: 12, rings: 12, flat: 0.35, r: (t) => 0.026 * (1 - t * 0.55) * (t > 0.92 ? 0.6 : 1), color: () => tongue, skin: body.rigid('jaw') });

  const eyes = new PartBuffer();
  for (const s of [1, -1])
    eyes.mesh(eyeGeometry(0.0265), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, s * 0.95, 0)).setPosition(s * 0.068, 1.343, 0.95), C('#ffffff'), body.rigid('head'));

  const scaleN = detailNormalMap((u, v) => {
    const a = tiledCells(u, v, 22, 0.55);
    return smooth(0, 0.35, a[0]) + 0.25 * smooth(0, 0.3, tiledCells(u, v, 61)[0]);
  }, 1.7);
  const eyeMap = eyeTexture({ sclera: '#d99a1f', scleraEdge: '#3a1c06', iris: '#d9780f', irisInner: '#ffe066', irisR: 0.72, pupil: 'slit', pupilR: 0.42, veins: 6 });
  const mats = {
    skin: new THREE.MeshPhysicalMaterial({ name: 'Mat_MonitorScales', vertexColors: true, roughness: 0.46, metalness: 0.04, normalMap: scaleN, normalScale: new THREE.Vector2(0.65, 0.65), clearcoat: 0.14, clearcoatRoughness: 0.5, wireframe }),
    ivory: new THREE.MeshPhysicalMaterial({ name: 'Mat_MonitorHorn', vertexColors: true, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.35, wireframe }),
    maw: new THREE.MeshStandardMaterial({ name: 'Mat_MonitorMaw', vertexColors: true, roughness: 1, envMapIntensity: 0.15, wireframe }),
    wet: new THREE.MeshPhysicalMaterial({ name: 'Mat_MonitorTongue', vertexColors: true, roughness: 0.22, clearcoat: 1, wireframe }),
    eye: new THREE.MeshPhysicalMaterial({ name: 'Mat_MonitorEye', map: eyeMap, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, wireframe }),
  };
  return {
    parts: [
      { name: 'Monitor_Body', geometry: body.geometry, material: mats.skin },
      { name: 'Monitor_Horn', geometry: ivory.build(), material: mats.ivory },
      { name: 'Monitor_Maw', geometry: maw.build(), material: mats.maw },
      { name: 'Monitor_Tongue', geometry: wet.build(), material: mats.wet },
      { name: 'Monitor_Eyes', geometry: eyes.build(), material: mats.eye },
    ],
    joints, bind: {}, repaint: paintBody, textures: [scaleN, eyeMap],
  };
}

export function buildRealisticSculpt(config: EnemyConfig, wireframe: boolean): RealisticSculpt | null {
  if (config.archetype === 'v2_ogro_carronero') return buildOgre(config, wireframe);
  if (config.archetype === 'v2_varano_acorazado') return buildMonitor(config, wireframe);
  return null;
}
