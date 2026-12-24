import * as THREE from 'three';
import type { RealisticV2ArchetypeId } from '../types/realisticV2';
import type { BuiltEnemyRig } from './enemyBuilder';
import { HORDE_SKILLS } from './hordeSkills';
import { SkillPose, SkillSpec, skillPhase } from './skillFx';

const damp = THREE.MathUtils.damp;

/** Pose de habilidad: anticipación, golpe y vuelta. `offset` es el desplazamiento de la pelvis de este fotograma. */
export function poseSkill(rig: BuiltEnemyRig, pose: SkillPose, u: number, quad: boolean, offset: THREE.Vector3, delta: number) {
  const P = rig.parts, { wind: w, hit: h } = skillPhase(u), L = 20;
  const x = (b: THREE.Object3D, v: number) => { b.rotation.x = damp(b.rotation.x, v, L, delta); };
  const y = (b: THREE.Object3D, v: number) => { b.rotation.y = damp(b.rotation.y, v, L, delta); };
  const z = (b: THREE.Object3D, v: number) => { b.rotation.z = damp(b.rotation.z, v, L, delta); };
  const shake = Math.sin(u * 150) * 0.03 * h;
  const air = pose === 'leap' ? Math.sin(Math.PI * THREE.MathUtils.clamp((u - 0.16) / 0.28, 0, 1)) : 0;

  let pelvis = 0, torso = 0, head = 0, jaw = 0.08, armX = 0, armZ = 0, elbow = -0.3, leg = 0, knee = 0.08, fwd = 0, yaw = 0;
  if (quad) {
    // Se encabrita sobre las patas traseras y cae
    const rear = pose === 'charge' || pose === 'spin' ? 0.12 : pose === 'leap' ? 0.5 : 0.42;
    pelvis = -rear * w + 0.07 * h;
    head = pose === 'roar' ? -0.35 * w - 0.12 * h : 0.25 * w - 0.05 * h;
    armX = -0.75 * w * (rear / 0.42) - 0.12 * h; elbow = -0.1 - 0.7 * w * (rear / 0.42) + 0.1 * h;
    leg = rear * w; knee = 0.1 + 0.25 * w;
    jaw = 0.08 + 0.55 * h;
  } else {
    jaw = 0.08 + 0.12 * w + 0.6 * h;
    leg = -0.18 * w - 0.32 * h; knee = 0.3 * w + 0.6 * h;
    if (pose === 'roar') { torso = -0.32 * w + 0.22 * h; head = 0.3 * w - 0.35 * h; armX = 0.35 * w + 0.15 * h; armZ = 0.1 * w + 0.75 * h; elbow = -0.9 * w - 0.5 * h - 0.2; }
    if (pose === 'slam' || pose === 'leap') { torso = -0.3 * w + 0.68 * h; head = -0.15 * w - 0.35 * h; armX = -2.75 * w - 0.75 * h; armZ = 0.12 * w - 0.1 * h; elbow = -0.55 * w - 0.12 * h - 0.1; }
    if (pose === 'cast') { torso = -0.18 * w + 0.25 * h; head = 0.12 * w - 0.12 * h; armX = -0.9 * w - 1.45 * h; armZ = 0.55 * w + 0.12 * h; elbow = -1.5 * w - 0.15 * h - 0.15; }
    if (pose === 'charge') { torso = 0.35 * w + 0.6 * h; head = 0.15 * w + 0.12 * h; armX = 0.6 * w + 0.9 * h; armZ = 0.25; elbow = -1.1 * w - 0.7 * h; }
    if (pose === 'spin') { armZ = 0.35 * w + 1.15 * h; armX = 0.3 * w; torso = 0.15 * h; }
  }
  if (pose === 'charge') fwd = -0.35 * w + 1.25 * h;
  if (pose === 'spin') yaw = -0.6 * w + THREE.MathUtils.smoothstep(u, 0.34, 0.8) * Math.PI * 4;

  // Las rodillas flexionadas bajan la cadera; las patas de cuadrúpedo ya compensan solas
  offset.y += quad ? -0.02 * h : -0.045 * w - 0.12 * h;
  rig.rootBone.position.x = damp(rig.rootBone.position.x, 0, L, delta);
  rig.rootBone.position.y = damp(rig.rootBone.position.y, air * (quad ? 0.75 : 1.15), 30, delta);
  rig.rootBone.position.z = damp(rig.rootBone.position.z, fwd, L, delta);

  x(P.pelvisGroup, pelvis); z(P.pelvisGroup, 0);
  P.pelvisGroup.rotation.y = pose === 'spin' ? (u > 0.97 ? 0 : yaw) : damp(P.pelvisGroup.rotation.y, 0, L, delta);
  x(P.torsoGroup, torso); y(P.torsoGroup, shake); z(P.torsoGroup, 0);
  x(P.neckGroup, head * 0.45); x(P.headGroup, head * 0.55); y(P.headGroup, shake * 1.5); x(P.jawGroup, jaw);
  x(P.leftArmGroup, armX); x(P.rightArmGroup, armX);
  y(P.leftArmGroup, 0); y(P.rightArmGroup, 0);
  z(P.leftArmGroup, armZ); z(P.rightArmGroup, -armZ);
  x(P.leftElbowGroup, elbow); x(P.rightElbowGroup, elbow);
  const step = quad ? 0 : 0.22 * (w + h);
  x(P.leftLegGroup, leg - step); x(P.rightLegGroup, leg + step);
  x(P.leftKneeGroup, knee); x(P.rightKneeGroup, knee + step * 0.6);
}

/** Habilidad especial de cada realista V2. */
export const REALISTIC_SKILLS: Record<RealisticV2ArchetypeId, SkillSpec> = {
  v2_ogro_carronero: {
    name: 'Terremoto del Pantano', desc: 'Hunde los puños y levanta una fila de rocas y lodo.', pose: 'slam', seconds: 2.6,
    layers: [
      { k: 'disc', t: [0.4, 1], c: '#ffb45a', r: 2.8, art: 'crack' },
      { k: 'ring', t: [0.41, 0.72], c: '#c9a46a', c2: '#6f7a3a', r: 4.2, w: 0.5 },
      { k: 'spikes', t: [0.42, 0.98], c: '#6d6250', c2: '#2c2a1c', shape: 'rock', lay: 'fan', n: 22, r: 4.4, h: 0.75 },
      { k: 'burst', t: [0.42, 0.85], c: '#8a7a4a', c2: '#4d5a2c', r: 3.2, h: 1.7, n: 180 },
    ],
  },
  v2_varano_acorazado: {
    name: 'Aliento Séptico', desc: 'Un chorro de veneno que deja el suelo corroído.', pose: 'roar', seconds: 3,
    layers: [
      { k: 'jet', t: [0.34, 0.98], c: '#c8ff3a', c2: '#3e7a12', r: 4.6, w: 1, n: 340 },
      { k: 'disc', t: [0.46, 1], c: '#5f9a1c', r: 1.7, h: 3.6, art: 'pool' },
      { k: 'burst', t: [0.5, 0.95], c: '#b8f03a', c2: '#4c8a16', r: 2.4, h: 0.8, n: 90 },
    ],
  },
  v2_minotauro_ceniza: {
    name: 'Embestida Volcánica', desc: 'Carga a cuernos bajos y abre una grieta de magma.', pose: 'charge', seconds: 2.4,
    layers: [
      { k: 'burst', t: [0.05, 0.38], c: '#ff8a2a', c2: '#5a3a2a', r: 1.4, h: 0.5, n: 80 },
      { k: 'spikes', t: [0.4, 0.98], c: '#3a2620', c2: '#ff5a12', shape: 'rock', lay: 'line', n: 16, r: 5.4, h: 1, w: 0.35 },
      { k: 'wave', t: [0.38, 0.8], c: '#ff7a1c', c2: '#ffd27a', n: 3, r: 4.6, h: 1.4, w: 0.9 },
      { k: 'ring', t: [0.42, 0.75], c: '#ff6a12', c2: '#ffc04a', r: 3, w: 0.4 },
    ],
  },
  v2_arana_osario: {
    name: 'Nido de Agujas', desc: 'Brotan aguijones de hueso en círculo a su alrededor.', pose: 'leap', seconds: 2.6,
    layers: [
      { k: 'disc', t: [0.1, 0.9], c: '#d8c8ff', r: 2.9, art: 'crack' },
      { k: 'spikes', t: [0.41, 0.98], c: '#e2d6bc', c2: '#6a1f2a', shape: 'bone', lay: 'circle', n: 34, r: 2.9, h: 1.3 },
      { k: 'ring', t: [0.42, 0.72], c: '#ff4a5a', c2: '#ffffff', r: 3.8, w: 0.3 },
    ],
  },
  v2_licantropo_escarcha: {
    name: 'Aullido Glacial', desc: 'Aúlla y una corona de hielo congela todo lo cercano.', pose: 'roar', seconds: 2.8,
    layers: [
      { k: 'disc', t: [0.06, 0.95], c: '#9fe6ff', r: 2.6, art: 'rune' },
      { k: 'ring', t: [0.38, 0.85], c: '#bff2ff', c2: '#4aa8ff', n: 4, r: 4.2, w: 0.7 },
      { k: 'spikes', t: [0.42, 1], c: '#a8e8ff', c2: '#2a7ad0', shape: 'ice', lay: 'circle', n: 28, r: 2.7, h: 1.15 },
      { k: 'vortex', t: [0.3, 1], c: '#ffffff', c2: '#8fd8ff', r: 0, h: 2.6, w: 2.1, n: 260 },
    ],
  },
  v2_gargola_catedral: {
    name: 'Juicio de Piedra', desc: 'Salta y cae mientras llueven escombros de la catedral.', pose: 'leap', seconds: 2.8,
    layers: [
      { k: 'rain', t: [0.34, 1], c: '#8a8f90', c2: '#5fd0ff', shape: 'rock', n: 18, r: 3.4, h: 4.6, w: 0.5 },
      { k: 'disc', t: [0.4, 1], c: '#5fd0ff', r: 2.4, art: 'crack' },
      { k: 'ring', t: [0.42, 0.75], c: '#a8e8ff', r: 3.8, w: 0.6 },
    ],
  },
  v2_necrofago_cripta: {
    name: 'Manos de la Cripta', desc: 'Costillas y manos de difuntos surgen de un pozo verde.', pose: 'cast', seconds: 3,
    layers: [
      { k: 'disc', t: [0.12, 1], c: '#3f7a2a', r: 1.9, h: 3, art: 'pool' },
      { k: 'spikes', t: [0.4, 1], c: '#cfc6a0', c2: '#4a8a1c', shape: 'bone', lay: 'line', n: 20, r: 4.6, h: 1.25, w: 0.75 },
      { k: 'vortex', t: [0.35, 1], c: '#b6ff5a', c2: '#2a6a2a', r: 3, h: 2.2, w: 1, n: 260 },
    ],
  },
  v2_cocodrilo_delta: {
    name: 'Rueda de la Muerte', desc: 'Gira con la cola y levanta una tromba de agua.', pose: 'spin', seconds: 2.6,
    layers: [
      { k: 'disc', t: [0.2, 1], c: '#2a8f94', r: 2.6, art: 'pool' },
      { k: 'vortex', t: [0.3, 0.98], c: '#d8fff8', c2: '#2fb0b8', r: 0, h: 2.6, w: 1.7, n: 420 },
      { k: 'ring', t: [0.42, 0.85], c: '#7ff0ea', c2: '#ffffff', n: 3, r: 3.8, w: 0.8 },
    ],
  },
  v2_behemot_blindado: {
    name: 'Bastión Sísmico', desc: 'Pisa, alza un escudo de tierra y expulsa un anillo de roca.', pose: 'slam', seconds: 2.8,
    layers: [
      { k: 'dome', t: [0.1, 1], c: '#ffb24a', r: 2.5 },
      { k: 'spikes', t: [0.42, 0.98], c: '#7a6a56', c2: '#3a2c1c', shape: 'rock', lay: 'circle', n: 30, r: 3, h: 1.1 },
      { k: 'ring', t: [0.42, 0.8], c: '#ffc46a', c2: '#a8804a', n: 3, r: 4.8, w: 0.5 },
    ],
  },
  v2_sabueso_infernal: {
    name: 'Llamarada del Averno', desc: 'Vomita fuego y tres bolas ígneas en abanico.', pose: 'roar', seconds: 2.6,
    layers: [
      { k: 'jet', t: [0.33, 0.96], c: '#ffd24a', c2: '#ff3a08', r: 4.8, w: 1.1, n: 380 },
      { k: 'orbit', t: [0.05, 0.85], c: '#ff8a1c', c2: '#ff2a00', shape: 'rock', lay: 'line', n: 3, r: 4.6, h: 1.8, w: 0.36 },
      { k: 'disc', t: [0.44, 1], c: '#ff5a10', r: 1.6, h: 3.4, art: 'crack' },
    ],
  },
  v2_ent_corrompido: {
    name: 'Abrazo de Raíces', desc: 'Raíces retorcidas atrapan al objetivo entre hojas vivas.', pose: 'slam', seconds: 3,
    layers: [
      { k: 'disc', t: [0.1, 0.95], c: '#a8f03c', r: 2.6, art: 'rune' },
      { k: 'spikes', t: [0.41, 1], c: '#5a3f26', c2: '#24340c', shape: 'root', lay: 'fan', n: 26, r: 4.6, h: 1.7 },
      { k: 'orbit', t: [0.12, 1], c: '#8fc63a', c2: '#3f6a14', shape: 'leaf', n: 14, r: 2.6, h: 2.2, w: 0.26 },
    ],
  },
  v2_horror_abisal: {
    name: 'Faro del Abismo', desc: 'El señuelo se carga y dispara un rayo de presión oceánica.', pose: 'cast', seconds: 3,
    layers: [
      { k: 'orbit', t: [0.02, 0.5], c: '#8ffff0', c2: '#1a8fa0', shape: 'bubble', n: 9, r: 0.4, h: 3, w: 0.24 },
      { k: 'beam', t: [0.38, 0.95], c: '#2fe0d0', c2: '#eafffb', r: 6, w: 0.24 },
      { k: 'ring', t: [0.4, 0.8], c: '#48f5e0', n: 3, r: 3, w: 0.4 },
      { k: 'disc', t: [0.42, 1], c: '#1a6a7a', r: 1.7, h: 4.6, art: 'pool' },
    ],
  },
  ...HORDE_SKILLS,
};
