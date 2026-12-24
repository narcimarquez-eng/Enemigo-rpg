import * as THREE from 'three';
import type { EnemyConfig } from '../types/enemy';
import type { RealisticV2ArchetypeId } from '../types/realisticV2';
import type { BuiltEnemyRig } from './enemyBuilder';
import { buildRealisticCrew } from './realisticCrew';
import { SkillFx } from './skillFx';
import { REALISTIC_SKILLS } from './sculptSkill';
import { SCULPT_BONES, buildRealisticSculpt } from './realisticSculpts';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _one = new THREE.Vector3(1, 1, 1);

/**
 * Cambia el cuerpo hecho de piezas por una escultura de piel continua, conservando el esqueleto,
 * las animaciones, los sockets, los hitboxes y la exportación GLB del rig original.
 */
export function applyRealisticSculpt(rig: BuiltEnemyRig, config: EnemyConfig, wireframe: boolean): void {
  const sculpt = buildRealisticSculpt(config, wireframe) ?? buildRealisticCrew(config, wireframe);
  if (!sculpt) return;

  const P = rig.parts;
  const boneOf: Record<string, THREE.Bone> = {
    pelvis: P.pelvisGroup, torso: P.torsoGroup, neck: P.neckGroup, head: P.headGroup, jaw: P.jawGroup,
    tail: P.tailGroup, tailTip: P.tailTipBone,
    arm_L: P.leftArmGroup, elbow_L: P.leftElbowGroup, arm_R: P.rightArmGroup, elbow_R: P.rightElbowGroup,
    leg_L: P.leftLegGroup, knee_L: P.leftKneeGroup, leg_R: P.rightLegGroup, knee_R: P.rightKneeGroup,
    wing_L: P.leftWingGroup, wing_R: P.rightWingGroup,
  };

  // 1. Fuera el cuerpo anterior y sus adornos
  for (const mesh of rig.skinnedMeshes) mesh.removeFromParent();
  for (const mesh of rig.explodedSourceMeshes) mesh.removeFromParent();
  P.coreMesh.visible = false;
  for (const child of P.weaponGroup.children) if (child !== P.slashTrailMesh) child.visible = false;
  rig.skinnedMeshes = [];
  rig.explodedSourceMeshes = [];
  rig.explodableParts = [];

  // El rig por piezas cuelga las patas de la raíz; con piel continua deben seguir a la pelvis y al
  // pecho, o la malla se estiraría al saltar o caer.
  P.pelvisGroup.add(P.leftLegGroup, P.rightLegGroup);
  if (P.leftArmGroup.parent === rig.rootBone) P.torsoGroup.add(P.leftArmGroup, P.rightArmGroup);

  // 2. Lleva cada articulación a su sitio en la escultura (de padres a hijos)
  const place = (bone: THREE.Bone, world: THREE.Matrix4) => {
    bone.parent!.updateWorldMatrix(true, false);
    _m.copy(bone.parent!.matrixWorld).invert().multiply(world);
    _m.decompose(bone.position, bone.quaternion, bone.scale);
  };
  const restPos = new Map<THREE.Bone, THREE.Vector3>();
  for (const name of SCULPT_BONES) {
    const bone = boneOf[name];
    const [x, y, z] = sculpt.joints[name] ?? sculpt.joints.torso; // las alas son opcionales
    _q.setFromEuler(new THREE.Euler(...(sculpt.bind[name] ?? [0, 0, 0])));
    // Un hijo sin giro propio hereda la orientación de su padre
    if (!sculpt.bind[name]) bone.parent!.getWorldQuaternion(_q);
    place(bone, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q, _one));
    bone.updateWorldMatrix(false, true);
    restPos.set(bone, bone.position.clone());
  }
  rig.exportableGroup.updateMatrixWorld(true);

  // 3. Esqueleto con la pose esculpida como referencia
  const bones = rig.skeleton.bones;
  const skeleton = new THREE.Skeleton(bones, bones.map((b) => b.matrixWorld.clone().invert()));
  rig.skeleton = skeleton;
  const remap = SCULPT_BONES.map((n) => bones.indexOf(boneOf[n]));
  const resolve = P.pelvisGroup.userData.partInfo ? () => P.pelvisGroup.userData.partInfo : undefined;

  let tris = 0, verts = 0;
  for (const part of sculpt.parts) {
    const si = part.geometry.getAttribute('skinIndex') as THREE.BufferAttribute;
    const sw = part.geometry.getAttribute('skinWeight') as THREE.BufferAttribute;
    for (let i = 0; i < si.array.length; i++) si.array[i] = sw.array[i] > 0 ? remap[si.array[i]] : 0;
    const mesh = new THREE.SkinnedMesh(part.geometry, part.material);
    mesh.name = `Sculpt_${part.name}`;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.layers.enable(1);
    mesh.userData.resolvePartByPoint = resolve;
    mesh.bind(skeleton, new THREE.Matrix4());
    rig.skinnedMeshGroup.add(mesh);
    rig.skinnedMeshes.push(mesh);
    tris += part.geometry.getIndex()!.count / 3;
    verts += part.geometry.getAttribute('position').count;
  }

  // 4. Reposo del juego = todos los giros a cero, con las nuevas proporciones
  for (const bone of bones) {
    const rest = restPos.get(bone);
    if (rest) {
      bone.position.copy(rest);
      bone.quaternion.identity();
      if (bone.userData.basePos) (bone.userData.basePos as THREE.Vector3).copy(rest);
    }
    bone.userData.bindPos = bone.position.clone();
    bone.userData.bindQuat = bone.quaternion.clone();
    bone.userData.bindScale = bone.scale.clone(); // las alas compensan la escala del grupo dorsal
  }
  rig.exportableGroup.updateMatrixWorld(true);

  // El hitbox de cabeza (segundo gizmo) sigue a la nueva cabeza
  const [hx, hy, hz] = sculpt.joints.head;
  rig.hitboxGroup.children[1]?.position.set(hx, hy + 0.05, hz + 0.08);

  rig.metrics.totalTriangles = Math.round(tris);
  rig.metrics.totalVertices = verts;
  rig.sculpt = { repaint: sculpt.repaint, materials: sculpt.parts.map((p) => p.material) };

  // Los efectos cuelgan fuera del grupo exportable: no entran en el GLB
  const fx = new SkillFx(REALISTIC_SKILLS[config.archetype as RealisticV2ArchetypeId], new THREE.Vector3(hx, hy - 0.02, hz + 0.3));
  rig.rootGroup.add(fx.group);
  rig.skill = { fx, start: null };

  const baseDispose = rig.dispose;
  rig.dispose = () => {
    baseDispose();
    skeleton.dispose();
    fx.dispose();
    for (const p of sculpt.parts) { p.geometry.dispose(); p.material.dispose(); }
    for (const t of sculpt.textures) t.dispose();
  };
}
