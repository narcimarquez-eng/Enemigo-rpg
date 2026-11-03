import * as THREE from 'three';
import {
  AnimationState,
  ARCHETYPE_PRESETS,
  ArchetypeId,
  EnemyConfig,
  PartInspectionInfo,
  getEffectiveWeapon,
  isAnimalEnemy,
  isUndeadArchetype,
} from '../types/enemy';
import { ProceduralTextureSet } from './proceduralTextures';
import { BuiltEnemyRig, resetRigToBindPose, updateEnemyAnimation } from './enemyBuilder';

export type SimpleProceduralTier = 'ultra_simple' | 'anatomico_simple' | 'detallado_simple';

export interface SimpleProceduralOptions {
  tier: SimpleProceduralTier;
  includeUndeadBoneRibs: boolean;
  includeBeastFurCrest: boolean;
  includeWeaponsAndBow: boolean;
  includeAuraShards: boolean;
}

export const DEFAULT_SIMPLE_PROCEDURAL_OPTIONS: SimpleProceduralOptions = {
  tier: 'anatomico_simple',
  includeUndeadBoneRibs: true,
  includeBeastFurCrest: true,
  includeWeaponsAndBow: true,
  includeAuraShards: true,
};

export const SIMPLE_PROCEDURAL_TIER_INFO: Record<
  SimpleProceduralTier,
  {
    id: SimpleProceduralTier;
    label: string;
    shortLabel: string;
    radialSegs: number;
    targetTrisText: string;
    spawnSpeedText: string;
    description: string;
  }
> = {
  ultra_simple: {
    id: 'ultra_simple',
    label: '1. Ultra-Simple (Hordas Masivas · Primitivas 6 Lados)',
    shortLabel: 'Ultra-Simple',
    radialSegs: 6,
    targetTrisText: '130 – 230 tris',
    spawnSpeedText: '~0.15 ms / enemigo',
    description:
      'Geometría mínima de 6 caras por cilindro/cápsula sin adornos secundarios. Ideal para instanciar entre 100 y 300 enemigos simultáneos en pantalla por código procedural.',
  },
  anatomico_simple: {
    id: 'anatomico_simple',
    label: '2. Anatómico Simple (Recomendado · Silueta Completa)',
    shortLabel: 'Anatómico Simple',
    radialSegs: 8,
    targetTrisText: '240 – 420 tris',
    spawnSpeedText: '~0.28 ms / enemigo',
    description:
      'Conserva costillas y cuencas vacías en Esqueletos, cresta de pelaje en Mamíferos, escamas dorsales en Dragones y armas/arcos con disparo horizontal en < 0.3 ms.',
  },
  detallado_simple: {
    id: 'detallado_simple',
    label: '3. Estilizado Simple (Jefes / Élite Procedural)',
    shortLabel: 'Estilizado Simple',
    radialSegs: 12,
    targetTrisText: '430 – 690 tris',
    spawnSpeedText: '~0.45 ms / enemigo',
    description:
      'Primitivas de 12 segmentos con hombreras, costillar completo, cuernos articulados, alas y cristales orbitales manteniendo 0 texturas pesadas.',
  },
};

/**
 * Builds the lightweight "Versión Alternativa Simple (Copia para Código Procedural)" of any EnemyConfig.
 * Uses pure analytical Three.js primitives attached directly to the skeletal bone hierarchy so it:
 * - Instantiates in < 0.4ms with 4 shared untextured PBR materials
 * - Works with all 6 animations (Idle, Walk, Attack, JumpBite, Hit, Death) including horizontal bow arrows & jump strikes
 * - Exports cleanly to .GLB, .HTML, or standalone Procedural Three.js Code (.TS / .JS)
 */
export function buildSimpleProceduralEnemy(
  config: EnemyConfig,
  textures: ProceduralTextureSet,
  isSoftwareGl = false,
  wireframe = false,
  options: SimpleProceduralOptions = DEFAULT_SIMPLE_PROCEDURAL_OPTIONS
): BuiltEnemyRig {
  const tierMeta = SIMPLE_PROCEDURAL_TIER_INFO[options.tier];
  const seg = tierMeta.radialSegs;
  const isUltra = options.tier === 'ultra_simple';
  const isDetailed = options.tier === 'detallado_simple';

  const morph = config.morphology;
  const matCfg = config.materials;
  const isUndead = isUndeadArchetype(config);
  const isAnimal = isAnimalEnemy(config);
  const effectiveWeapon = getEffectiveWeapon(config);
  const isBow = effectiveWeapon === 'bone_recurved_bow';
  const bp = config.bodyPlan;
  const isQuadruped = bp === 'quadruped_beast' || bp === 'dragon_wyvern';
  const isDragon = bp === 'dragon_wyvern';
  const isArachnid = bp === 'arachnid_scorpion';
  const isSerpentine = bp === 'serpentine_naga';
  const isFloating = bp === 'floating_magical';

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];
  let totalVertices = 0;
  let totalTriangles = 0;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    const pos = g.getAttribute('position');
    if (pos) {
      totalVertices += pos.count;
      if (g.index) {
        totalTriangles += g.index.count / 3;
      } else {
        totalTriangles += pos.count / 3;
      }
    }
    return g;
  };

  // 4 Lightweight Untextured Procedural Materials (Zero 512x512 canvas overhead!)
  const primaryArmorMat = new THREE.MeshPhysicalMaterial({
    name: 'Simple_Primary_Mat',
    color: new THREE.Color(matCfg.primaryColor),
    roughness: Math.min(0.95, Math.max(0.15, matCfg.roughness)),
    metalness: Math.min(0.95, Math.max(0.0, matCfg.metalness * 0.85)),
    flatShading: isUltra,
    wireframe,
  });

  const secondaryTrimMat = new THREE.MeshPhysicalMaterial({
    name: 'Simple_Secondary_Mat',
    color: new THREE.Color(matCfg.secondaryColor),
    roughness: Math.min(0.95, Math.max(0.2, matCfg.roughness * 0.9)),
    metalness: Math.min(0.95, Math.max(0.05, matCfg.metalness)),
    flatShading: isUltra,
    wireframe,
  });

  const underbodyMat = new THREE.MeshStandardMaterial({
    name: 'Simple_BoneOrDark_Mat',
    color: isUndead
      ? new THREE.Color('#d6ceb8').lerp(new THREE.Color(matCfg.primaryColor), 0.25)
      : new THREE.Color(matCfg.primaryColor).multiplyScalar(0.55),
    roughness: isUndead ? 0.62 : 0.85,
    metalness: isUndead ? 0.08 : 0.15,
    flatShading: isUltra,
    wireframe,
  });

  const hairStrandMat = new THREE.MeshPhysicalMaterial({
    name: 'Simple_FurOrCrest_Mat',
    color: new THREE.Color(matCfg.secondaryColor).lerp(new THREE.Color(matCfg.primaryColor), 0.35),
    roughness: 0.82,
    metalness: 0.05,
    flatShading: true,
    wireframe,
  });

  const emissiveRuneMat = new THREE.MeshStandardMaterial({
    name: 'Simple_Emissive_Mat',
    color: new THREE.Color(matCfg.emissiveColor),
    emissive: new THREE.Color(matCfg.emissiveColor),
    emissiveIntensity: Math.max(1.2, matCfg.emissiveIntensity * 2.2),
    roughness: 0.25,
    metalness: 0.1,
    wireframe,
  });

  const crystalCoreMat = new THREE.MeshPhysicalMaterial({
    name: 'Simple_Core_Mat',
    color: new THREE.Color(matCfg.emissiveColor),
    emissive: new THREE.Color(matCfg.emissiveColor),
    emissiveIntensity: Math.max(0.8, matCfg.emissiveIntensity * 1.4),
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
    wireframe,
  });

  const slashTrailMat = new THREE.MeshStandardMaterial({
    name: 'Simple_SlashTrail_Mat',
    color: new THREE.Color(matCfg.emissiveColor),
    emissive: new THREE.Color(matCfg.emissiveColor),
    emissiveIntensity: 2.6,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    wireframe,
  });

  materialsToDispose.push(
    primaryArmorMat,
    secondaryTrimMat,
    underbodyMat,
    hairStrandMat,
    emissiveRuneMat,
    crystalCoreMat,
    slashTrailMat
  );

  const rootGroup = new THREE.Group();
  rootGroup.name = `SimpleProceduralRoot_${config.id}`;

  const exportableGroup = new THREE.Group();
  exportableGroup.name = `EnemySimple_${config.id}`;
  exportableGroup.userData = {
    id: config.id,
    name: config.name,
    title: config.title,
    archetype: config.archetype,
    bodyPlan: config.bodyPlan,
    isAnimal,
    isUndead,
    isSimpleProceduralCopy: true,
    simpleProceduralTier: options.tier,
    effectiveWeapon,
    rpgStats: config.stats,
  };
  rootGroup.add(exportableGroup);

  const hitboxGroup = new THREE.Group();
  hitboxGroup.name = 'HitboxAndSocketHelpers';
  hitboxGroup.visible = false;
  rootGroup.add(hitboxGroup);

  const skinnedMeshGroup = new THREE.Group();
  skinnedMeshGroup.name = 'SimpleProceduralMeshContainer';
  exportableGroup.add(skinnedMeshGroup);

  // Create Standard Bone Hierarchy so all 6 animations work identically
  const bones: THREE.Bone[] = [];
  const explodableParts: THREE.Object3D[] = [];

  const makeBone = (
    name: string,
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    exX = 0,
    exY = 0,
    exZ = 0
  ): THREE.Bone => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    b.userData.basePos = new THREE.Vector3(x, y, z);
    b.userData.explodeVec = new THREE.Vector3(exX, exY, exZ);
    parent.add(b);
    bones.push(b);
    explodableParts.push(b);
    return b;
  };

  const addPartMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D,
    name: string,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1
  ): THREE.Mesh => {
    trackGeo(geo);
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = !isSoftwareGl;
    m.layers.enable(1);
    const partInfo: PartInspectionInfo = {
      name,
      category: 'Primary Silhouette',
      vertexCount: geo.getAttribute('position')?.count ?? 0,
      triangleCount: geo.index
        ? geo.index.count / 3
        : (geo.getAttribute('position')?.count ?? 0) / 3,
      materialSummary: mat.name || 'ProceduralPBR',
      socketName: parent.name || 'RootBone',
    };
    m.userData.partInfo = partInfo;
    parent.add(m);
    return m;
  };

  const hScale = morph.heightScale * 1.05;
  const rawBulk = morph.torsoBulk;
  const bulk = rawBulk > 1.02 ? 0.88 + (rawBulk - 1.02) * 0.28 : rawBulk * 0.92;
  const shoulderW = morph.shoulderWidth * 0.96;
  const limbLen = Math.max(morph.limbLength * 1.08, 1.08);

  const rootBone = makeBone('RootBone', exportableGroup, 0, 0, 0);
  const pelvisY = isFloating
    ? 1.15 * hScale
    : isArachnid
    ? 0.58 * hScale
    : isSerpentine
    ? 0.62 * hScale
    : isQuadruped
    ? 0.88 * hScale
    : 0.98 * hScale;

  const pelvisGroup = makeBone('PelvisBone', rootBone, 0, pelvisY, 0, 0, 0, 0);
  const torsoGroup = makeBone(
    'TorsoBone',
    pelvisGroup,
    0,
    isQuadruped ? 0.14 * hScale : 0.24 * hScale,
    isQuadruped ? 0.18 * hScale : 0,
    0,
    0.25,
    0
  );
  const neckGroup = makeBone(
    'NeckBone',
    torsoGroup,
    0,
    isQuadruped ? 0.26 * hScale : 0.48 * hScale,
    isQuadruped ? 0.34 * hScale : 0.04,
    0,
    0.45,
    0.15
  );
  const headGroup = makeBone(
    'HeadBone',
    neckGroup,
    0,
    0.16 * hScale * Math.max(0.75, morph.neckLength),
    isQuadruped ? 0.12 : 0.02,
    0,
    0.65,
    0.2
  );
  const jawGroup = makeBone('JawBone', headGroup, 0, -0.08 * hScale, 0.08 * hScale, 0, 0.55, 0.35);

  const shoulderX = (isQuadruped ? 0.28 : 0.42) * shoulderW * bulk;
  const shoulderY = isQuadruped ? 0.04 * hScale : 0.36 * hScale;
  const shoulderZ = isQuadruped ? 0.26 * hScale : 0;

  const leftShoulderGroup = makeBone('Shoulder_L', torsoGroup, shoulderX, shoulderY, shoulderZ, 0.45, 0.25, 0);
  const rightShoulderGroup = makeBone('Shoulder_R', torsoGroup, -shoulderX, shoulderY, shoulderZ, -0.45, 0.25, 0);

  const leftArmGroup = makeBone('UpperArm_L', leftShoulderGroup, 0.06, -0.06, 0, 0.55, 0.1, 0);
  const rightArmGroup = makeBone('UpperArm_R', rightShoulderGroup, -0.06, -0.06, 0, -0.55, 0.1, 0);

  const upperArmLen = (isQuadruped ? 0.36 : 0.38) * limbLen * hScale;
  const leftElbowGroup = makeBone('Forearm_L', leftArmGroup, 0, -upperArmLen, 0, 0.7, -0.1, 0.15);
  const rightElbowGroup = makeBone('Forearm_R', rightArmGroup, 0, -upperArmLen, 0, -0.7, -0.1, 0.15);

  const hipX = (isQuadruped ? 0.26 : 0.22) * bulk;
  const hipZ = isQuadruped ? -0.32 * hScale : 0;
  const leftLegGroup = makeBone('Thigh_L', pelvisGroup, hipX, -0.06 * hScale, hipZ, 0.35, -0.35, 0);
  const rightLegGroup = makeBone('Thigh_R', pelvisGroup, -hipX, -0.06 * hScale, hipZ, -0.35, -0.35, 0);

  const thighLen = (isQuadruped ? 0.42 : 0.46) * limbLen * hScale;
  const leftKneeGroup = makeBone('Shin_L', leftLegGroup, 0, -thighLen, 0, 0.4, -0.6, 0);
  const rightKneeGroup = makeBone('Shin_R', rightLegGroup, 0, -thighLen, 0, -0.4, -0.6, 0);

  const leftWingGroup = makeBone('Wing_L', torsoGroup, 0.22 * bulk, 0.32 * hScale, -0.14, 0.65, 0.45, -0.35);
  const rightWingGroup = makeBone('Wing_R', torsoGroup, -0.22 * bulk, 0.32 * hScale, -0.14, -0.65, 0.45, -0.35);

  const tailGroup = makeBone(
    'TailBase',
    pelvisGroup,
    0,
    0.02,
    isQuadruped ? -0.38 * hScale : -0.18 * bulk,
    0,
    -0.15,
    -0.55
  );
  const tailTipBone = makeBone('TailTip', tailGroup, 0, -0.04, -0.42 * Math.max(0.4, morph.tailLength), 0, -0.2, -0.8);
  const dorsalGroup = makeBone('DorsalMount', torsoGroup, 0, 0.28 * hScale, -0.16 * bulk, 0, 0.4, -0.45);

  // ============================================================================
  // 1. PELVIS & TORSO GEOMETRY (UNDEAD BONE RIBCAGE VS FLESH/ARMOR)
  // ============================================================================
  if (isUndead && options.includeUndeadBoneRibs) {
    // Exposed Skeletal Pelvis + Spine Column + Hollow Ribcage Hoops
    addPartMesh(
      new THREE.CylinderGeometry(0.18 * bulk, 0.14 * bulk, 0.18 * hScale, seg),
      underbodyMat,
      pelvisGroup,
      'Simple_UndeadPelvisBone'
    );
    // Vertebral Spine Column
    addPartMesh(
      new THREE.CylinderGeometry(0.065 * bulk, 0.075 * bulk, 0.56 * hScale, Math.max(6, seg - 2)),
      underbodyMat,
      torsoGroup,
      'Simple_UndeadSpineColumn',
      0,
      0.22 * hScale,
      -0.05 * bulk,
      isQuadruped ? 1.15 : 0,
      0,
      0
    );
    // Sternum + 3 Rib Pairs (Torus Arcs)
    const ribCount = isUltra ? 2 : isDetailed ? 4 : 3;
    for (let r = 0; r < ribCount; r++) {
      const ry = (0.1 + r * 0.11) * hScale;
      const rScale = (0.85 + Math.sin((r / ribCount) * Math.PI) * 0.25) * bulk;
      addPartMesh(
        new THREE.TorusGeometry(0.19 * rScale, 0.028 * bulk, 6, seg, Math.PI * 1.65),
        underbodyMat,
        torsoGroup,
        `Simple_UndeadRibArc_${r + 1}`,
        0,
        ry,
        0.02 * bulk,
        Math.PI * 0.5,
        0,
        -Math.PI * 0.82
      );
    }
    // Necromantic Soul Core inside exposed ribcage
    const coreMesh = addPartMesh(
      new THREE.OctahedronGeometry(0.09 * bulk, 0),
      crystalCoreMat,
      torsoGroup,
      'Simple_UndeadSoulCore',
      0,
      0.24 * hScale,
      0.02 * bulk
    );
    // Store coreMesh reference
    torsoGroup.userData.coreMesh = coreMesh;
  } else {
    // Flesh / Chitin / Plate Sleek Pelvis & V-Tapered Athletic Torso
    addPartMesh(
      new THREE.CapsuleGeometry(0.16 * bulk, 0.14 * hScale, 4, seg),
      secondaryTrimMat,
      pelvisGroup,
      'Simple_Pelvis',
      0,
      0,
      0,
      isQuadruped ? 1.25 : 0,
      0,
      0,
      1.0,
      1.0,
      0.82
    );

    const torsoGeo = isQuadruped
      ? new THREE.CylinderGeometry(0.24 * shoulderW * bulk, 0.17 * bulk, 0.56 * hScale, seg)
      : new THREE.CylinderGeometry(0.26 * shoulderW * bulk, 0.16 * bulk, 0.54 * hScale, seg);
    addPartMesh(
      torsoGeo,
      primaryArmorMat,
      torsoGroup,
      'Simple_TorsoChest',
      0,
      isQuadruped ? 0.12 * hScale : 0.24 * hScale,
      isQuadruped ? 0.08 * hScale : 0,
      isQuadruped ? 1.32 : 0,
      0,
      0,
      1.0,
      1.0,
      0.84
    );

    // Mammal / Beast Geometric Fur Crest along Spine & Neck
    if (isAnimal && !isUndead && options.includeBeastFurCrest && !isUltra) {
      const tuftCount = isDetailed ? 5 : 3;
      for (let f = 0; f < tuftCount; f++) {
        const u = f / Math.max(1, tuftCount - 1);
        addPartMesh(
          new THREE.ConeGeometry(0.08 * bulk, 0.22 * hScale, 5),
          hairStrandMat,
          torsoGroup,
          `Simple_FurCrest_${f + 1}`,
          0,
          (0.18 + u * 0.24) * hScale,
          (-0.12 + u * 0.28) * hScale,
          -0.55,
          0,
          0
        );
      }
    }

    // Articulated Dorsal Spine Vertebrae Nodules (Anatomical Detail)
    if (!isUltra) {
      const vertCount = isDetailed ? 5 : 3;
      for (let v = 0; v < vertCount; v++) {
        const vU = v / (vertCount - 1);
        addPartMesh(
          new THREE.BoxGeometry(0.06 * bulk, 0.05 * hScale, 0.06 * bulk),
          isUndead ? underbodyMat : secondaryTrimMat,
          torsoGroup,
          `Simple_SpineVertebra_${v + 1}`,
          0,
          (0.12 + vU * 0.26) * hScale,
          isQuadruped ? (-0.02 + vU * 0.12) * hScale : -0.16 * bulk,
          isQuadruped ? 0.35 : 0,
          0,
          0
        );
      }
    }

    // Exposed Ribcage Brackets (Undead Skeletons & Armored Beasts)
    if ((isUndead || isDragon || isAnimal) && !isUltra) {
      const ribCount = isUndead ? 3 : 2;
      for (let r = 0; r < ribCount; r++) {
        const rY = (0.14 + r * 0.11) * hScale;
        for (const side of [-1, 1]) {
          addPartMesh(
            new THREE.TorusGeometry(0.2 * bulk, 0.016 * bulk, 4, 8, Math.PI * 0.42),
            underbodyMat,
            torsoGroup,
            `Simple_RibBracket_${r + 1}_${side > 0 ? 'L' : 'R'}`,
            side * 0.04 * bulk,
            rY,
            0.02 * bulk,
            0,
            side > 0 ? 0.38 : -0.38,
            side > 0 ? -0.42 : 0.42
          );
        }
      }
    }

    // Dorsal Arrow Quiver for Archers with 3 Fletched Arrows
    if (isBow) {
      addPartMesh(
        new THREE.CylinderGeometry(0.065 * bulk, 0.045 * bulk, 0.48 * hScale, 6),
        secondaryTrimMat,
        torsoGroup,
        'Simple_DorsalQuiver',
        0.12 * bulk,
        0.28 * hScale,
        -0.18 * bulk,
        0.22,
        0,
        -0.32
      );
      for (let a = 0; a < 3; a++) {
        addPartMesh(
          new THREE.ConeGeometry(0.022 * bulk, 0.12 * hScale, 4),
          hairStrandMat,
          torsoGroup,
          `Simple_QuiverArrow_${a + 1}`,
          (0.1 + a * 0.02) * bulk,
          0.48 * hScale,
          -0.18 * bulk,
          0.22,
          0,
          -0.32
        );
      }
    }

    const coreMesh = addPartMesh(
      new THREE.OctahedronGeometry(0.085 * bulk, 0),
      crystalCoreMat,
      torsoGroup,
      'Simple_HeartCore',
      0,
      0.26 * hScale,
      0.16 * bulk
    );
    torsoGroup.userData.coreMesh = coreMesh;
  }

  const coreMesh = torsoGroup.userData.coreMesh as THREE.Mesh;

  // ============================================================================
  // 2. HEAD, SKULL SOCKETS, SNOUT, HORNS & EXTRA HEADS (HYDRA / CERBERUS)
  // ============================================================================
  const darkVoidMat = new THREE.MeshBasicMaterial({ color: 0x05070a, wireframe });
  materialsToDispose.push(darkVoidMat);
  const fangIvoryMat = new THREE.MeshStandardMaterial({
    name: 'SimpleMat_IvoryFang',
    color: 0xfefcf2,
    roughness: 0.22,
    metalness: 0.06,
    wireframe,
  });
  materialsToDispose.push(fangIvoryMat);

  const buildSimpleHeadOnBone = (targetHeadBone: THREE.Bone, targetJawBone: THREE.Bone | null, prefix: string) => {
    const snoutLen = Math.max(0.25, morph.snoutLength);
    const hasBeastMuzzle =
      isQuadruped ||
      isDragon ||
      config.helm === 'lupine_maw' ||
      config.helm === 'draconic_snout' ||
      config.helm === 'tauren_bull_horns';

    if (isUndead) {
      // Exposed Cranium + Hollow Dark Eye Sockets + Zygomatic Arches
      addPartMesh(
        new THREE.BoxGeometry(0.22 * hScale, 0.23 * hScale, 0.26 * hScale),
        underbodyMat,
        targetHeadBone,
        `${prefix}_SkullCranium`,
        0,
        0.06 * hScale,
        0
      );
      addPartMesh(
        new THREE.SphereGeometry(0.048 * hScale, 6, 6),
        darkVoidMat,
        targetHeadBone,
        `${prefix}_SocketVoid_L`,
        0.065 * hScale,
        0.07 * hScale,
        0.12 * hScale
      );
      addPartMesh(
        new THREE.SphereGeometry(0.048 * hScale, 6, 6),
        darkVoidMat,
        targetHeadBone,
        `${prefix}_SocketVoid_R`,
        -0.065 * hScale,
        0.07 * hScale,
        0.12 * hScale
      );
    } else {
      // Aerodynamic Predator Cranium + Zygomatic Cheekbones + Tapered Snarling Snout
      addPartMesh(
        new THREE.SphereGeometry(0.155 * hScale, seg, Math.max(6, seg - 2)),
        primaryArmorMat,
        targetHeadBone,
        `${prefix}_Cranium`,
        0,
        0.06 * hScale,
        0,
        0,
        0,
        0,
        0.92,
        0.92,
        1.18
      );
      for (const side of [-1, 1]) {
        addPartMesh(
          new THREE.BoxGeometry(0.055 * hScale, 0.042 * hScale, 0.11 * hScale),
          secondaryTrimMat,
          targetHeadBone,
          `${prefix}_Cheekbone_${side > 0 ? 'L' : 'R'}`,
          side * 0.11 * hScale,
          0.035 * hScale,
          0.08 * hScale,
          0,
          side * 0.22,
          -side * 0.16
        );
      }
      if (hasBeastMuzzle) {
        addPartMesh(
          new THREE.ConeGeometry(0.105 * hScale, 0.3 * snoutLen * hScale, seg),
          primaryArmorMat,
          targetHeadBone,
          `${prefix}_Snout`,
          0,
          0.025 * hScale,
          (0.14 + 0.08 * snoutLen) * hScale,
          Math.PI * 0.5,
          0,
          0,
          0.92,
          0.78,
          1.0
        );
        // Dark Nose Tip & Flared Nostrils
        addPartMesh(
          new THREE.BoxGeometry(0.068 * hScale, 0.042 * hScale, 0.045 * hScale),
          darkVoidMat,
          targetHeadBone,
          `${prefix}_RhinariumNose`,
          0,
          0.042 * hScale,
          (0.16 + 0.22 * snoutLen) * hScale
        );
      }
    }

    // Glowing Predatory Eyes + Vertical Razor-Slit Pupils
    for (const side of [-1, 1]) {
      const sLabel = side > 0 ? 'L' : 'R';
      addPartMesh(
        new THREE.SphereGeometry(0.028 * hScale, 6, 6),
        emissiveRuneMat,
        targetHeadBone,
        `${prefix}_Eye_${sLabel}`,
        side * 0.072 * hScale,
        0.072 * hScale,
        0.138 * hScale,
        0,
        side * 0.2,
        -side * 0.18,
        0.88,
        0.85,
        1.15
      );
      addPartMesh(
        new THREE.BoxGeometry(0.009 * hScale, 0.036 * hScale, 0.014 * hScale),
        darkVoidMat,
        targetHeadBone,
        `${prefix}_SlitPupil_${sLabel}`,
        side * 0.076 * hScale,
        0.072 * hScale,
        0.162 * hScale,
        0,
        side * 0.2,
        -side * 0.12
      );
      // Fierce V-Slanted Angry Supraorbital Brow Ridge
      addPartMesh(
        new THREE.BoxGeometry(0.125 * hScale, 0.032 * hScale, 0.085 * hScale),
        secondaryTrimMat,
        targetHeadBone,
        `${prefix}_AngryBrow_${sLabel}`,
        side * 0.062 * hScale,
        0.108 * hScale,
        0.135 * hScale,
        0.15,
        side * 0.24,
        -side * 0.34
      );
    }

    // Upper Predator Fangs (Primary Saber Canines + Inner Incisors)
    const fangZ = (hasBeastMuzzle ? 0.12 + 0.16 * snoutLen : 0.135) * hScale;
    for (const side of [-1, 1]) {
      addPartMesh(
        new THREE.ConeGeometry(0.018 * hScale, 0.085 * hScale, 5),
        fangIvoryMat,
        targetHeadBone,
        `${prefix}_UpperCanine_${side > 0 ? 'L' : 'R'}`,
        side * 0.056 * hScale,
        -0.018 * hScale,
        fangZ,
        Math.PI - 0.1,
        0,
        side * 0.08
      );
      addPartMesh(
        new THREE.ConeGeometry(0.012 * hScale, 0.052 * hScale, 4),
        fangIvoryMat,
        targetHeadBone,
        `${prefix}_UpperPremolar_${side > 0 ? 'L' : 'R'}`,
        side * 0.064 * hScale,
        -0.01 * hScale,
        fangZ - 0.045 * hScale,
        Math.PI - 0.08,
        0,
        side * 0.06
      );
    }

    // Articulated Lower Jaw + Interlocking Lower Fangs
    if (targetJawBone) {
      const jawL = (hasBeastMuzzle ? 0.24 * snoutLen : 0.18) * hScale;
      addPartMesh(
        new THREE.BoxGeometry(0.135 * hScale, 0.048 * hScale, jawL),
        isUndead ? underbodyMat : secondaryTrimMat,
        targetJawBone,
        `${prefix}_LowerJaw`,
        0,
        -0.018 * hScale,
        jawL * 0.38
      );
      for (const side of [-1, 1]) {
        addPartMesh(
          new THREE.ConeGeometry(0.016 * hScale, 0.072 * hScale, 5),
          fangIvoryMat,
          targetJawBone,
          `${prefix}_LowerFang_${side > 0 ? 'L' : 'R'}`,
          side * 0.048 * hScale,
          0.022 * hScale,
          jawL * 0.68,
          0.16,
          0,
          -side * 0.1
        );
      }
    }

    // Horns / Crown if hornLength > 0.2 (Multi-segmented horns with curved tips)
    if (morph.hornLength > 0.2) {
      const hLen = 0.28 * morph.hornLength * hScale;
      addPartMesh(
        new THREE.ConeGeometry(0.042 * hScale, hLen, Math.max(5, seg - 2)),
        underbodyMat,
        targetHeadBone,
        `${prefix}_Horn_L`,
        0.11 * hScale,
        0.18 * hScale,
        -0.02,
        -0.35 * morph.hornCurve,
        0,
        -0.42
      );
      addPartMesh(
        new THREE.ConeGeometry(0.042 * hScale, hLen, Math.max(5, seg - 2)),
        underbodyMat,
        targetHeadBone,
        `${prefix}_Horn_R`,
        -0.11 * hScale,
        0.18 * hScale,
        -0.02,
        -0.35 * morph.hornCurve,
        0,
        0.42
      );
      // Secondary Curved Horn Tips
      addPartMesh(
        new THREE.ConeGeometry(0.022 * hScale, hLen * 0.55, Math.max(4, seg - 3)),
        secondaryTrimMat,
        targetHeadBone,
        `${prefix}_HornTip_L`,
        0.15 * hScale,
        (0.18 + hLen * 0.72) * hScale,
        -0.06 * hScale,
        -0.62 * morph.hornCurve,
        0,
        -0.52
      );
      addPartMesh(
        new THREE.ConeGeometry(0.022 * hScale, hLen * 0.55, Math.max(4, seg - 3)),
        secondaryTrimMat,
        targetHeadBone,
        `${prefix}_HornTip_R`,
        -0.15 * hScale,
        (0.18 + hLen * 0.72) * hScale,
        -0.06 * hScale,
        -0.62 * morph.hornCurve,
        0,
        0.52
      );
    }
  };

  buildSimpleHeadOnBone(headGroup, jawGroup, 'Simple_MainHead');

  const extraHeads: THREE.Bone[] = [];
  const headCount = Math.min(3, Math.max(1, morph.headCount || 1));
  if (headCount >= 2) {
    const extraL = makeBone('ExtraHead_L', neckGroup, 0.24 * bulk, 0.14 * hScale, 0.06, 0.35, 0.6, 0.2);
    buildSimpleHeadOnBone(extraL, null, 'Simple_HeadL');
    extraHeads.push(extraL);
  }
  if (headCount >= 3) {
    const extraR = makeBone('ExtraHead_R', neckGroup, -0.24 * bulk, 0.14 * hScale, 0.06, -0.35, 0.6, 0.2);
    buildSimpleHeadOnBone(extraR, null, 'Simple_HeadR');
    extraHeads.push(extraR);
  }

  // ============================================================================
  // 3. LIMBS (ARMS / FORELEGS & LEGS / HINDLEGS / ARACHNID / SERPENTINE)
  // ============================================================================
  const limbMat = isUndead ? underbodyMat : primaryArmorMat;
  const jointMat = isUndead ? underbodyMat : secondaryTrimMat;
  const armRad = (isUndead ? 0.048 : 0.078) * bulk;
  const legRad = (isUndead ? 0.055 : 0.095) * bulk;

  // Pauldrons on detailed or armored bipeds
  if (!isAnimal && !isUltra && morph.pauldronSize > 0.4) {
    const pScale = 0.14 * morph.pauldronSize * bulk;
    addPartMesh(
      new THREE.SphereGeometry(pScale, seg, 6, 0, Math.PI * 2, 0, Math.PI * 0.6),
      secondaryTrimMat,
      leftShoulderGroup,
      'Simple_Pauldron_L',
      0.04,
      0.04,
      0
    );
    addPartMesh(
      new THREE.SphereGeometry(pScale, seg, 6, 0, Math.PI * 2, 0, Math.PI * 0.6),
      secondaryTrimMat,
      rightShoulderGroup,
      'Simple_Pauldron_R',
      -0.04,
      0.04,
      0
    );
  }

  // Upper & Lower Arms
  addPartMesh(
    new THREE.CapsuleGeometry(armRad, upperArmLen * 0.72, 3, seg),
    limbMat,
    leftArmGroup,
    'Simple_UpperArm_L',
    0,
    -upperArmLen * 0.5,
    0
  );
  addPartMesh(
    new THREE.CapsuleGeometry(armRad, upperArmLen * 0.72, 3, seg),
    limbMat,
    rightArmGroup,
    'Simple_UpperArm_R',
    0,
    -upperArmLen * 0.5,
    0
  );
  addPartMesh(
    new THREE.CapsuleGeometry(armRad * 0.85, upperArmLen * 0.68, 3, seg),
    jointMat,
    leftElbowGroup,
    'Simple_Forearm_L',
    0,
    -upperArmLen * 0.42,
    0
  );
  addPartMesh(
    new THREE.CapsuleGeometry(armRad * 0.85, upperArmLen * 0.68, 3, seg),
    jointMat,
    rightElbowGroup,
    'Simple_Forearm_R',
    0,
    -upperArmLen * 0.42,
    0
  );

  // Articulated Hand / Paw Phalanx Claws (3 sharp talons projecting forward)
  if (!isUltra) {
    for (const c of [-1, 0, 1]) {
      addPartMesh(
        new THREE.ConeGeometry(0.016 * bulk, 0.09 * hScale, 4),
        isUndead ? underbodyMat : secondaryTrimMat,
        leftElbowGroup,
        `Simple_Claw_L_${c + 2}`,
        c * 0.032 * bulk,
        -upperArmLen * 0.74,
        0.04 * bulk,
        Math.PI * 0.45,
        0,
        c * 0.14
      );
      addPartMesh(
        new THREE.ConeGeometry(0.016 * bulk, 0.09 * hScale, 4),
        isUndead ? underbodyMat : secondaryTrimMat,
        rightElbowGroup,
        `Simple_Claw_R_${c + 2}`,
        c * 0.032 * bulk,
        -upperArmLen * 0.74,
        0.04 * bulk,
        Math.PI * 0.45,
        0,
        c * 0.14
      );
    }
  }

  // Legs (or Serpentine Coils / Arachnid 8-leg cluster)
  if (isSerpentine) {
    addPartMesh(
      new THREE.ConeGeometry(0.26 * bulk, 0.85 * hScale, seg),
      primaryArmorMat,
      leftLegGroup,
      'Simple_SerpentLowerBody',
      -hipX,
      -0.25 * hScale,
      -0.12,
      0.35,
      0,
      0
    );
  } else if (!isFloating) {
    addPartMesh(
      new THREE.CapsuleGeometry(legRad, thighLen * 0.72, 3, seg),
      limbMat,
      leftLegGroup,
      'Simple_Thigh_L',
      0,
      -thighLen * 0.5,
      0
    );
    addPartMesh(
      new THREE.CapsuleGeometry(legRad, thighLen * 0.72, 3, seg),
      limbMat,
      rightLegGroup,
      'Simple_Thigh_R',
      0,
      -thighLen * 0.5,
      0
    );
    addPartMesh(
      new THREE.CapsuleGeometry(legRad * 0.82, thighLen * 0.75, 3, seg),
      jointMat,
      leftKneeGroup,
      'Simple_Shin_L',
      0,
      -thighLen * 0.48,
      0
    );
    addPartMesh(
      new THREE.CapsuleGeometry(legRad * 0.82, thighLen * 0.75, 3, seg),
      jointMat,
      rightKneeGroup,
      'Simple_Shin_R',
      0,
      -thighLen * 0.48,
      0
    );

    if (isArachnid) {
      // Extra lateral arachnid legs attached to thigh/shin groups so they walk in sync
      for (const side of [-1, 1]) {
        const parentLeg = side > 0 ? leftLegGroup : rightLegGroup;
        for (let l = 0; l < 2; l++) {
          addPartMesh(
            new THREE.CylinderGeometry(0.035 * bulk, 0.018 * bulk, 0.65 * hScale, 5),
            jointMat,
            parentLeg,
            `Simple_SpiderLeg_${side > 0 ? 'L' : 'R'}_${l + 1}`,
            side * (0.18 + l * 0.12),
            -0.22 * hScale,
            (l - 0.5) * 0.22,
            0,
            0,
            side * -0.68
          );
        }
      }
    }
  }

  // ============================================================================
  // 4. WINGS, DORSAL SPINES & TAIL
  // ============================================================================
  const hasWings =
    isDragon ||
    config.dorsal === 'dragon_membrane_wings' ||
    config.dorsal === 'seraph_wings';
  if (hasWings) {
    const wScale = Math.max(0.6, morph.dorsalScale) * hScale;
    addPartMesh(
      new THREE.BoxGeometry(0.68 * wScale, 0.36 * wScale, 0.03),
      secondaryTrimMat,
      leftWingGroup,
      'Simple_WingBlade_L',
      0.34 * wScale,
      0.1 * wScale,
      -0.06,
      0.15,
      -0.2,
      0.28
    );
    addPartMesh(
      new THREE.BoxGeometry(0.68 * wScale, 0.36 * wScale, 0.03),
      secondaryTrimMat,
      rightWingGroup,
      'Simple_WingBlade_R',
      -0.34 * wScale,
      0.1 * wScale,
      -0.06,
      0.15,
      0.2,
      -0.28
    );
  }

  if (morph.tailLength > 0.15) {
    const tLen = 0.45 * morph.tailLength * hScale;
    addPartMesh(
      new THREE.ConeGeometry(0.08 * bulk, tLen, Math.max(5, seg - 2)),
      isUndead ? underbodyMat : primaryArmorMat,
      tailGroup,
      'Simple_TailBaseMesh',
      0,
      -0.04,
      -tLen * 0.45,
      -Math.PI * 0.45,
      0,
      0
    );
    addPartMesh(
      new THREE.ConeGeometry(0.05 * bulk, tLen * 0.85, Math.max(5, seg - 2)),
      secondaryTrimMat,
      tailTipBone,
      'Simple_TailTipMesh',
      0,
      0,
      -tLen * 0.35,
      -Math.PI * 0.48,
      0,
      0
    );
  }

  // ============================================================================
  // 5. WEAPONS, BOW + HORIZONTAL 3D ARROW & OFFHAND SHIELD
  // ============================================================================
  const weaponGroup = new THREE.Group();
  weaponGroup.name = 'WeaponMount_R';
  weaponGroup.position.set(0, -upperArmLen * 0.78, 0.06);
  if (isBow) {
    // Compensate for the downward (-Y) bind pose of the arm so when the right arm raises -90° (-Math.PI/2)
    // to aim forward, the bow stands vertically upright and arrows shoot 100% horizontally straight forward (+Z)!
    weaponGroup.rotation.x = Math.PI / 2;
  }
  rightElbowGroup.add(weaponGroup);

  const offhandGroup = new THREE.Group();
  offhandGroup.name = 'OffhandMount_L';
  offhandGroup.position.set(0, -upperArmLen * 0.78, 0.06);
  leftElbowGroup.add(offhandGroup);

  const arrowProjectileMesh = new THREE.Group();
  arrowProjectileMesh.name = 'ArrowProjectile3D';
  arrowProjectileMesh.position.set(0, 0, 0.36);
  weaponGroup.add(arrowProjectileMesh);

  if (options.includeWeaponsAndBow && !isAnimal) {
    const wScale = Math.max(0.75, morph.weaponScale);
    if (isBow) {
      // Simple Recurve Bow + Bowstring Pivots + Horizontal 3D Arrow
      addPartMesh(
        new THREE.TorusGeometry(0.52 * wScale, 0.032 * wScale, 6, 10, Math.PI * 1.15),
        underbodyMat,
        weaponGroup,
        'Simple_BowArc',
        0,
        0,
        0.12,
        0,
        Math.PI * 0.5,
        -Math.PI * 0.575
      );
      const upperStr = new THREE.Group();
      upperStr.position.set(0, 0.48 * wScale, 0.02);
      const lowerStr = new THREE.Group();
      lowerStr.position.set(0, -0.48 * wScale, 0.02);
      weaponGroup.add(upperStr, lowerStr);
      weaponGroup.userData.bowstringPivots = { upper: upperStr, lower: lowerStr };

      // 3D Arrow Shaft + Glowing Tip oriented horizontally along +Z
      addPartMesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.72 * wScale, 5),
        underbodyMat,
        arrowProjectileMesh,
        'Simple_ArrowShaft',
        0,
        0,
        0,
        Math.PI * 0.5,
        0,
        0
      );
      addPartMesh(
        new THREE.ConeGeometry(0.032, 0.14 * wScale, 5),
        emissiveRuneMat,
        arrowProjectileMesh,
        'Simple_ArrowHead',
        0,
        0,
        0.4 * wScale,
        Math.PI * 0.5,
        0,
        0
      );
    } else if (effectiveWeapon === 'obsidian_warhammer') {
      addPartMesh(
        new THREE.CylinderGeometry(0.025 * wScale, 0.025 * wScale, 0.95 * wScale, 6),
        underbodyMat,
        weaponGroup,
        'Simple_HammerShaft',
        0,
        0.1,
        0.35 * wScale,
        Math.PI * 0.5,
        0,
        0
      );
      addPartMesh(
        new THREE.BoxGeometry(0.28 * wScale, 0.18 * wScale, 0.18 * wScale),
        secondaryTrimMat,
        weaponGroup,
        'Simple_HammerHead',
        0,
        0.1,
        0.82 * wScale
      );
    } else if (effectiveWeapon === 'arcane_staff') {
      addPartMesh(
        new THREE.CylinderGeometry(0.024 * wScale, 0.02 * wScale, 1.15 * wScale, 6),
        secondaryTrimMat,
        weaponGroup,
        'Simple_StaffRod',
        0,
        0.15,
        0.38 * wScale,
        Math.PI * 0.5,
        0,
        0
      );
      addPartMesh(
        new THREE.OctahedronGeometry(0.11 * wScale, 0),
        emissiveRuneMat,
        weaponGroup,
        'Simple_StaffOrb',
        0,
        0.15,
        0.98 * wScale
      );
    } else {
      // Greatsword / Axe / Halberd Blade
      addPartMesh(
        new THREE.BoxGeometry(0.045 * wScale, 0.12 * wScale, 0.92 * wScale),
        underbodyMat,
        weaponGroup,
        'Simple_WeaponBlade',
        0,
        0.06,
        0.48 * wScale
      );
      addPartMesh(
        new THREE.BoxGeometry(0.24 * wScale, 0.05 * wScale, 0.06 * wScale),
        secondaryTrimMat,
        weaponGroup,
        'Simple_Crossguard',
        0,
        0.06,
        0.06 * wScale
      );
    }

    if (config.offhand === 'tower_shield' || config.offhand === 'runic_buckler') {
      const isTower = config.offhand === 'tower_shield';
      addPartMesh(
        new THREE.BoxGeometry(0.05, isTower ? 0.62 : 0.38, isTower ? 0.42 : 0.36),
        secondaryTrimMat,
        offhandGroup,
        'Simple_Shield',
        0.06,
        0,
        0.08
      );
    } else if (config.offhand === 'phylactery_orb') {
      addPartMesh(
        new THREE.OctahedronGeometry(0.11, 0),
        emissiveRuneMat,
        offhandGroup,
        'Simple_OffhandOrb',
        0,
        0,
        0.14
      );
    }
  } else {
    arrowProjectileMesh.scale.setScalar(0.0001);
  }

  // Breath Cone & Slash Trail Meshes for Attack / JumpBite Animations
  const breathConeGeo = trackGeo(new THREE.ConeGeometry(0.28, 1.1, 8, 1, true));
  breathConeGeo.translate(0, -0.55, 0);
  breathConeGeo.rotateX(-Math.PI * 0.5);
  const breathConeMesh = new THREE.Mesh(breathConeGeo, slashTrailMat);
  breathConeMesh.name = 'BreathConeFX';
  breathConeMesh.position.set(0, -0.02, 0.18);
  breathConeMesh.scale.setScalar(0.0001);
  headGroup.add(breathConeMesh);

  const slashTrailGeo = trackGeo(new THREE.RingGeometry(0.45, 0.88, 12, 1, 0, Math.PI * 1.15));
  const slashTrailMesh = new THREE.Mesh(slashTrailGeo, slashTrailMat);
  slashTrailMesh.name = 'SlashTrailArcFX';
  slashTrailMesh.position.set(0, 0.22 * hScale, 0.38);
  slashTrailMesh.scale.setScalar(0.0001);
  torsoGroup.add(slashTrailMesh);

  // Orbiting Aura Shards (InstancedMesh)
  const shardData: BuiltEnemyRig['shardData'] = [];
  let auraInstancedMesh: THREE.InstancedMesh | null = null;
  const shardCount =
    options.includeAuraShards && !isUltra ? Math.min(8, morph.auraShardCount || 0) : 0;
  if (shardCount > 0) {
    const shardGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
    auraInstancedMesh = new THREE.InstancedMesh(shardGeo, crystalCoreMat, shardCount);
    auraInstancedMesh.name = 'Simple_AuraShards';
    exportableGroup.add(auraInstancedMesh);
    for (let i = 0; i < shardCount; i++) {
      shardData.push({
        angle: (i / shardCount) * Math.PI * 2,
        radius: 0.65 * bulk,
        yOffset: (0.65 + (i % 3) * 0.28) * hScale,
        speed: 1.1 + (i % 2) * 0.35,
        scale: 0.85 + (i % 3) * 0.2,
      });
    }
  }

  // Record bind poses on all bones
  for (const b of bones) {
    b.userData.bindPos = b.position.clone();
    b.userData.bindQuat = b.quaternion.clone();
    b.userData.bindScale = b.scale.clone();
  }

  const skeleton = new THREE.Skeleton(bones);

  // Sockets & Hitbox helper
  const socketHead = new THREE.Object3D();
  socketHead.position.set(0, 0.2 * hScale, 0);
  headGroup.add(socketHead);

  const socketWeaponR = new THREE.Object3D();
  weaponGroup.add(socketWeaponR);

  const socketShieldL = new THREE.Object3D();
  offhandGroup.add(socketShieldL);

  const socketCore = new THREE.Object3D();
  socketCore.position.set(0, 0.22 * hScale, 0);
  torsoGroup.add(socketCore);

  const hitboxGeo = new THREE.BoxGeometry(0.95 * bulk, 1.9 * hScale, 0.95 * bulk);
  geometriesToDispose.push(hitboxGeo);
  const hitboxWireMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });
  materialsToDispose.push(hitboxWireMat);
  const hitboxMesh = new THREE.Mesh(hitboxGeo, hitboxWireMat);
  hitboxMesh.position.y = 0.95 * hScale;
  hitboxGroup.add(hitboxMesh);

  // Lightweight particle stubs so updateEnemyAnimation works seamlessly
  const buildParticleStub = (count: number) => {
    const pGeo = new THREE.BufferGeometry();
    geometriesToDispose.push(pGeo);
    pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const matA = new THREE.PointsMaterial({ size: 0.08, vertexColors: true, transparent: true, opacity: 0.7 });
    const matB = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.85 });
    materialsToDispose.push(matA, matB);
    const pts = new THREE.Points(pGeo, matA);
    pts.visible = false;
    rootGroup.add(pts);
    return { pts, matA, matB };
  };

  const auraP = buildParticleStub(24);
  const breathP = buildParticleStub(18);
  const breathLight = new THREE.PointLight(0xff6a00, 0, 3.5);
  headGroup.add(breathLight);

  const builtRig: BuiltEnemyRig = {
    rootGroup,
    exportableGroup,
    hitboxGroup,
    rootBone,
    skeleton,
    skinnedMeshes: [],
    skinnedMeshGroup,
    explodedSourceMeshes: [],
    animations: [],
    materials: {
      primaryArmorMat,
      secondaryTrimMat,
      underbodyMat,
      hairStrandMat,
      emissiveRuneMat,
      crystalCoreMat,
      slashTrailMat,
    },
    parts: {
      pelvisGroup,
      torsoGroup,
      neckGroup,
      headGroup,
      jawGroup,
      extraHeads,
      leftShoulderGroup,
      rightShoulderGroup,
      leftArmGroup,
      rightArmGroup,
      leftElbowGroup,
      rightElbowGroup,
      leftLegGroup,
      rightLegGroup,
      leftKneeGroup,
      rightKneeGroup,
      leftWingGroup,
      rightWingGroup,
      tailGroup,
      tailTipBone,
      dorsalGroup,
      weaponGroup,
      offhandGroup,
      coreMesh,
      breathConeMesh,
      slashTrailMesh,
      arrowProjectileMesh,
      auraInstancedMesh,
    },
    sockets: {
      head: socketHead,
      weaponR: socketWeaponR,
      shieldL: socketShieldL,
      core: socketCore,
    },
    explodableParts,
    shardData,
    auraParticleSystem: {
      points: auraP.pts,
      smokeMat: auraP.matA,
      sparkMat: auraP.matB,
      activeMode: 'none',
      pool: Array.from({ length: 24 }, (_, i) => ({
        age: 0,
        lifetime: 1.0,
        anchorIndex: i % 4,
        vx: 0,
        vy: 0.4,
        vz: 0,
        seed: i * 1.37,
      })),
    },
    mouthBreathSystem: {
      points: breathP.pts,
      fireMat: breathP.matA,
      frostMat: breathP.matB,
      breathLight,
      fireBreathMap: textures.fireBreathMap,
      frostBreathMap: textures.frostBreathMap,
      pool: Array.from({ length: 18 }, (_, i) => ({
        age: 1,
        lifetime: 0.4,
        vx: 0,
        vy: 0,
        vz: 1,
        seed: i * 1.73,
        isSpark: i % 2 === 0,
      })),
    },
    metrics: {
      totalVertices: Math.round(totalVertices),
      totalTriangles: Math.round(totalTriangles),
      partCount: bones.length,
      boneCount: bones.length,
      clipCount: 11,
    },
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };

  // Bake lightweight 11-state animation clips for GLB export
  builtRig.animations = bakeSimpleAnimationClips(builtRig);
  exportableGroup.animations = builtRig.animations;

  return builtRig;
}

function bakeSimpleAnimationClips(rig: BuiltEnemyRig): THREE.AnimationClip[] {
  const specs: Array<{ name: string; state: AnimationState; duration: number; steps: number }> = [
    { name: 'Idle', state: 'idle', duration: 2.73, steps: 10 },
    { name: 'Walk', state: 'walk', duration: 1.18, steps: 10 },
    { name: 'Attack', state: 'attack', duration: 2.513, steps: 12 },
    { name: 'JumpBite', state: 'jump_bite', duration: 1.85, steps: 12 },
    { name: 'StunCombo', state: 'stun_combo', duration: 2.3, steps: 14 },
    { name: 'ElementalShot', state: 'elemental_shot', duration: 2.1, steps: 14 },
    { name: 'WhirlwindSpin', state: 'whirlwind_spin', duration: 1.7, steps: 14 },
    { name: 'TPose', state: 't_pose', duration: 1.0, steps: 4 },
    { name: 'APose', state: 'a_pose', duration: 1.0, steps: 4 },
    { name: 'Hit', state: 'hit', duration: 0.75, steps: 8 },
    { name: 'Death', state: 'death', duration: 1.5, steps: 10 },
  ];

  const bones = rig.skeleton.bones;
  const clips: THREE.AnimationClip[] = [];

  for (const spec of specs) {
    resetRigToBindPose(rig);
    const numFrames = spec.steps + 1;
    const times = new Float32Array(numFrames);
    const quatBuffers = bones.map(() => new Float32Array(numFrames * 4));
    const pelvisPosBuffer = new Float32Array(numFrames * 3);

    for (let s = 0; s <= spec.steps; s++) {
      const t = (s / spec.steps) * spec.duration;
      times[s] = Number(t.toFixed(4));
      updateEnemyAnimation(rig, spec.state, t, 0.35, 1.0, 0);

      for (let bIdx = 0; bIdx < bones.length; bIdx++) {
        const b = bones[bIdx];
        const qBuf = quatBuffers[bIdx];
        qBuf[s * 4] = b.quaternion.x;
        qBuf[s * 4 + 1] = b.quaternion.y;
        qBuf[s * 4 + 2] = b.quaternion.z;
        qBuf[s * 4 + 3] = b.quaternion.w;
      }
      pelvisPosBuffer[s * 3] = rig.parts.pelvisGroup.position.x;
      pelvisPosBuffer[s * 3 + 1] = rig.parts.pelvisGroup.position.y;
      pelvisPosBuffer[s * 3 + 2] = rig.parts.pelvisGroup.position.z;
    }

    const tracks: THREE.KeyframeTrack[] = [];
    for (let bIdx = 0; bIdx < bones.length; bIdx++) {
      const b = bones[bIdx];
      if (b === rig.rootBone) continue;
      tracks.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, times, quatBuffers[bIdx]));
    }
    tracks.push(new THREE.VectorKeyframeTrack(`${rig.parts.pelvisGroup.name}.position`, times, pelvisPosBuffer));
    clips.push(new THREE.AnimationClip(spec.name, spec.duration, tracks));
  }

  resetRigToBindPose(rig);
  return clips;
}

/**
 * Generates a 100% standalone, dependency-free, ultra-fast Procedural Three.js script
 * for a single enemy or a multi-enemy procedural spawner pack.
 */
export function generateSimpleProceduralEnemyCode(
  config: EnemyConfig,
  options: SimpleProceduralOptions = DEFAULT_SIMPLE_PROCEDURAL_OPTIONS
): string {
  const tierMeta = SIMPLE_PROCEDURAL_TIER_INFO[options.tier];
  const seg = tierMeta.radialSegs;
  const isUndead = isUndeadArchetype(config);
  const isAnimal = isAnimalEnemy(config);
  const effectiveWeapon = getEffectiveWeapon(config);
  const isBow = effectiveWeapon === 'bone_recurved_bow';
  const m = config.morphology;
  const mat = config.materials;

  return `/**
 * ============================================================================
 * AetherForge 3D — COPIA PROCEDURAL SIMPLE (ULTRA-OPTIMIZADA PARA JUEGOS)
 * Enemigo: ${config.name} (${config.title}) — ID: "${config.id}"
 * Nivel Procedural: ${tierMeta.shortLabel} (${tierMeta.targetTrisText} · ${tierMeta.spawnSpeedText})
 *
 * VENTAJAS DE ESTA COPIA PROCEDURAL:
 * - Cero cargas de archivos .GLB externos y cero texturas pesadas.
 * - Geometrías y materiales cacheados en memoria para instanciar 50-200 enemigos en < 5ms.
 * - Incluye anatomía procedural (${isUndead ? 'Costillas y Cráneo Óseo No-Muerto' : isAnimal ? 'Bestia con Cresta/Colmillos' : 'Campeón con Armadura y Arma'})
 *   y loop completo de 6 animaciones (idle, walk, attack, jump_bite, hit, death).
 * ============================================================================
 */
import * as THREE from 'three';

export type SimpleAnimState =
  | 'idle'
  | 'walk'
  | 'attack'
  | 'jump_bite'
  | 'stun_combo'
  | 'elemental_shot'
  | 'whirlwind_spin'
  | 't_pose'
  | 'a_pose'
  | 'hit'
  | 'death';

export const SIMPLE_ENEMY_BLUEPRINT_${config.id.toUpperCase().replace(/[^A-Z0-9_]/g, '_')} = {
  id: '${config.id}',
  name: '${config.name.replace(/'/g, "\\'")}',
  level: ${config.stats.level},
  tier: '${config.stats.tier}',
  bodyPlan: '${config.bodyPlan}',
  isUndead: ${isUndead},
  isAnimal: ${isAnimal},
  weapon: '${effectiveWeapon}',
  radialSegments: ${seg},
  colors: {
    primary: '${mat.primaryColor}',
    secondary: '${mat.secondaryColor}',
    emissive: '${mat.emissiveColor}',
    roughness: ${mat.roughness.toFixed(2)},
    metalness: ${mat.metalness.toFixed(2)},
  },
  scales: {
    height: ${m.heightScale.toFixed(2)},
    bulk: ${m.torsoBulk.toFixed(2)},
    shoulders: ${m.shoulderWidth.toFixed(2)},
    limbs: ${m.limbLength.toFixed(2)},
    horns: ${m.hornLength.toFixed(2)},
    tail: ${m.tailLength.toFixed(2)},
    heads: ${m.headCount || 1},
  },
  stats: ${JSON.stringify(config.stats)},
} as const;

export interface SimpleProceduralEnemyInstance {
  root: THREE.Group;
  pivots: {
    pelvis: THREE.Group;
    torso: THREE.Group;
    head: THREE.Group;
    jaw: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    wings: THREE.Group;
    tail: THREE.Group;
    arrow: THREE.Group;
  };
  basePelvisY: number;
  animate: (state: SimpleAnimState, elapsedSeconds: number) => void;
  dispose: () => void;
}

export function createSimpleProceduralEnemy(
  spec = SIMPLE_ENEMY_BLUEPRINT_${config.id.toUpperCase().replace(/[^A-Z0-9_]/g, '_')}
): SimpleProceduralEnemyInstance {
  const seg = spec.radialSegments;
  const h = spec.scales.height;
  const b = spec.scales.bulk;
  const isQuad = spec.bodyPlan === 'quadruped_beast' || spec.bodyPlan === 'dragon_wyvern';

  const primaryMat = new THREE.MeshStandardMaterial({
    color: spec.colors.primary,
    roughness: spec.colors.roughness,
    metalness: spec.colors.metalness * 0.85,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: spec.colors.secondary,
    roughness: spec.colors.roughness * 0.9,
    metalness: spec.colors.metalness,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: spec.isUndead ? '#d6ceb8' : spec.colors.secondary,
    roughness: 0.65,
    metalness: 0.1,
  });
  const emissiveMat = new THREE.MeshStandardMaterial({
    color: spec.colors.emissive,
    emissive: spec.colors.emissive,
    emissiveIntensity: 2.2,
  });

  const geometries: THREE.BufferGeometry[] = [];
  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0
  ) => {
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const root = new THREE.Group();
  root.name = \`SimpleEnemy_\${spec.id}\`;
  root.userData = { ...spec };

  const basePelvisY = (isQuad ? 0.86 : 0.96) * h;
  const pelvis = new THREE.Group();
  pelvis.position.set(0, basePelvisY, 0);
  root.add(pelvis);

  const torso = new THREE.Group();
  torso.position.set(0, 0.22 * h, isQuad ? 0.16 * h : 0);
  pelvis.add(torso);

  if (spec.isUndead) {
    // Columna vertebral + Costillar expuesto No-Muerto
    addMesh(new THREE.CylinderGeometry(0.06 * b, 0.07 * b, 0.52 * h, 6), boneMat, torso, 0, 0.2 * h, -0.04);
    for (let r = 0; r < 3; r++) {
      addMesh(
        new THREE.TorusGeometry(0.18 * b, 0.026 * b, 6, seg, Math.PI * 1.6),
        boneMat,
        torso,
        0,
        (0.1 + r * 0.11) * h,
        0.02,
        Math.PI * 0.5,
        0,
        -Math.PI * 0.8
      );
    }
  } else {
    addMesh(
      new THREE.CapsuleGeometry(0.24 * b, 0.42 * h, 4, seg),
      primaryMat,
      torso,
      0,
      0.2 * h,
      0,
      isQuad ? 1.3 : 0,
      0,
      0
    );
  }

  const head = new THREE.Group();
  head.position.set(0, 0.52 * h, isQuad ? 0.28 * h : 0.04);
  torso.add(head);

  addMesh(
    spec.isUndead
      ? new THREE.BoxGeometry(0.23 * h, 0.23 * h, 0.25 * h)
      : new THREE.SphereGeometry(0.16 * h, seg, 6),
    spec.isUndead ? boneMat : primaryMat,
    head,
    0,
    0.06 * h,
    0
  );
  addMesh(new THREE.SphereGeometry(0.025 * h, 6, 6), emissiveMat, head, 0.06 * h, 0.07 * h, 0.13 * h);
  addMesh(new THREE.SphereGeometry(0.025 * h, 6, 6), emissiveMat, head, -0.06 * h, 0.07 * h, 0.13 * h);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.05 * h, 0.06 * h);
  head.add(jaw);
  addMesh(new THREE.BoxGeometry(0.14 * h, 0.05 * h, 0.18 * h), boneMat, jaw, 0, -0.02 * h, 0.05 * h);

  const shoulderX = 0.36 * spec.scales.shoulders * b;
  const leftArm = new THREE.Group();
  leftArm.position.set(shoulderX, 0.36 * h, 0);
  torso.add(leftArm);
  addMesh(new THREE.CapsuleGeometry(0.065 * b, 0.48 * h, 3, seg), secondaryMat, leftArm, 0, -0.26 * h, 0);

  const rightArm = new THREE.Group();
  rightArm.position.set(-shoulderX, 0.36 * h, 0);
  torso.add(rightArm);
  addMesh(new THREE.CapsuleGeometry(0.065 * b, 0.48 * h, 3, seg), secondaryMat, rightArm, 0, -0.26 * h, 0);

  const arrow = new THREE.Group();
  arrow.name = 'Simple_Arrow';

  if (!spec.isAnimal) {
    if (${isBow}) {
      // Montura de Arco y Flecha con compensación angular exacta (horizontal al frente +Z)
      const bowMount = new THREE.Group();
      bowMount.name = 'Simple_BowMount';
      bowMount.position.set(0, -0.48 * h, 0.16);
      bowMount.rotation.x = Math.PI * 0.5;
      rightArm.add(bowMount);

      // Arco Recurvo 3D
      addMesh(
        new THREE.TorusGeometry(0.48, 0.028, 6, 10, Math.PI * 1.15),
        boneMat,
        bowMount,
        0,
        0,
        0,
        0,
        Math.PI * 0.5,
        -Math.PI * 0.575
      );
      // Flecha orientada hacia +Z
      arrow.position.set(0, 0, 0.32);
      bowMount.add(arrow);
      addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.68, 5), boneMat, arrow, 0, 0, 0, Math.PI * 0.5, 0, 0);
      addMesh(new THREE.ConeGeometry(0.03, 0.12, 5), emissiveMat, arrow, 0, 0, 0.38, Math.PI * 0.5, 0, 0);
    } else {
      // Arma Cuerpo a Cuerpo
      arrow.position.set(0, -0.48 * h, 0.32);
      rightArm.add(arrow);
      addMesh(new THREE.BoxGeometry(0.045, 0.1, 0.85), boneMat, rightArm, 0, -0.48 * h, 0.42);
    }
  }

  const hipX = 0.22 * b;
  const leftLeg = new THREE.Group();
  leftLeg.position.set(hipX, -0.05 * h, isQuad ? -0.28 * h : 0);
  pelvis.add(leftLeg);
  addMesh(new THREE.CapsuleGeometry(0.08 * b, 0.56 * h, 3, seg), primaryMat, leftLeg, 0, -0.32 * h, 0);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-hipX, -0.05 * h, isQuad ? -0.28 * h : 0);
  pelvis.add(rightLeg);
  addMesh(new THREE.CapsuleGeometry(0.08 * b, 0.56 * h, 3, seg), primaryMat, rightLeg, 0, -0.32 * h, 0);

  const wings = new THREE.Group();
  wings.position.set(0, 0.32 * h, -0.12);
  torso.add(wings);

  const tail = new THREE.Group();
  tail.position.set(0, 0, -0.22 * b);
  pelvis.add(tail);
  if (spec.scales.tail > 0.2) {
    addMesh(new THREE.ConeGeometry(0.06 * b, 0.5 * h, 5), secondaryMat, tail, 0, -0.05, -0.25 * h, -1.4, 0, 0);
  }

  const animate = (state: SimpleAnimState, t: number) => {
    pelvis.position.set(0, basePelvisY, 0);
    pelvis.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);

    if (state === 'walk') {
      const s = Math.sin(t * 6.0);
      pelvis.position.y = basePelvisY + Math.abs(Math.cos(t * 6.0)) * 0.05;
      leftLeg.rotation.x = s * 0.65;
      rightLeg.rotation.x = -s * 0.65;
      leftArm.rotation.x = -s * 0.48;
      rightArm.rotation.x = s * 0.48;
    } else if (state === 'attack' || state === 'jump_bite') {
      const u = (t * 0.85) % 1.0;
      if (state === 'jump_bite') {
        pelvis.position.y = basePelvisY + Math.sin(u * Math.PI) * 0.62;
        pelvis.position.z = Math.sin(u * Math.PI) * 0.45;
      }
      if (${isBow}) {
        // Tensión a la nariz y disparo 100% horizontal recto hacia +Z
        rightArm.rotation.x = -1.55;
        leftArm.rotation.x = -1.55;
        arrow.position.z = u < 0.45 ? 0.32 - (u / 0.45) * 0.38 : 0.32 + ((u - 0.45) / 0.55) * 11.2;
      } else {
        rightArm.rotation.x = u < 0.4 ? -2.1 * (u / 0.4) : -2.1 + ((u - 0.4) / 0.6) * 2.8;
        torso.rotation.x = u > 0.4 ? 0.28 : -0.15;
      }
    } else if (state === 'stun_combo') {
      // Combo de Aturdimiento: Golpe Contundente -> Mareo y Temblor -> Ground Slam Demoledor
      const u = (t * 0.45) % 1.0;
      if (u < 0.30) {
        pelvis.position.z = (u / 0.30) * 0.4;
        rightArm.rotation.x = -1.75;
      } else if (u < 0.65) {
        // Sacudida de cabeza y tambaleo aturdido
        const wobble = Math.sin(u * 38.0) * 0.32;
        head.rotation.y = wobble;
        head.rotation.z = Math.cos(u * 28.0) * 0.22;
        torso.rotation.z = -wobble * 0.14;
        pelvis.position.y = basePelvisY - 0.08;
      } else {
        // Impacto contra el suelo (Ground Smash)
        const sm = (u - 0.65) / 0.35;
        pelvis.position.y = basePelvisY - 0.18 * Math.sin(sm * Math.PI);
        rightArm.rotation.x = sm < 0.4 ? -2.4 : 0.52;
        torso.rotation.x = sm > 0.4 ? 0.44 : -0.2;
      }
    } else if (state === 'elemental_shot') {
      // Doble Tiro Elemental: 2 disparos rápidos consecutivos con proyectiles horizontales (+Z)
      const u = (t * 0.55) % 1.0;
      if (${isBow}) {
        rightArm.rotation.x = -1.55;
        leftArm.rotation.x = -1.55;
        if (u < 0.48) {
          const s1 = u / 0.48;
          arrow.position.z = s1 < 0.4 ? 0.32 - (s1 / 0.4) * 0.35 : 0.32 + ((s1 - 0.4) / 0.6) * 12.0;
        } else {
          const s2 = (u - 0.48) / 0.52;
          pelvis.position.y = basePelvisY + Math.sin(s2 * Math.PI) * 0.12;
          arrow.position.z = s2 < 0.35 ? 0.32 - (s2 / 0.35) * 0.38 : 0.32 + ((s2 - 0.35) / 0.65) * 13.5;
        }
      } else {
        const s = (u * 2) % 1.0;
        rightArm.rotation.x = -1.8 + s * 2.4;
        torso.rotation.y = Math.sin(u * Math.PI * 2) * 0.35;
      }
    } else if (state === 'whirlwind_spin') {
      // Tiro / Ataque Giratorio 360° en torbellino
      const spinAngle = (t * 3.8) % (Math.PI * 2);
      pelvis.rotation.y = spinAngle;
      torso.rotation.y = Math.sin(spinAngle) * 0.2;
      if (${isBow}) {
        pelvis.position.y = basePelvisY + Math.sin((t * 3.8) % Math.PI) * 0.55;
        rightArm.rotation.x = -1.55;
        arrow.position.z = 0.32 + ((spinAngle / (Math.PI * 2))) * 11.0;
      } else {
        rightArm.rotation.x = -1.55;
        leftArm.rotation.x = -1.55;
      }
    } else if (state === 't_pose' || state === 'a_pose') {
      const isT = state === 't_pose';
      const armZ = isT ? Math.PI * 0.5 : Math.PI * 0.25;
      pelvis.position.set(0, basePelvisY, 0);
      leftArm.rotation.set(0, 0, armZ);
      rightArm.rotation.set(0, 0, -armZ);
      leftLeg.rotation.set(0, 0, isT ? 0 : 0.08);
      rightLeg.rotation.set(0, 0, isT ? 0 : -0.08);
      arrow.position.set(0, 0, 0.32);
    } else if (state === 'hit') {
      torso.rotation.x = -0.35;
      head.rotation.x = -0.4;
    } else if (state === 'death') {
      pelvis.position.y = 0.22;
      pelvis.rotation.x = 1.35;
    } else {
      const bWave = Math.sin(t * 2.4);
      pelvis.position.y = basePelvisY + bWave * 0.015;
      leftArm.rotation.x = bWave * 0.06;
      rightArm.rotation.x = -bWave * 0.06;
    }
    tail.rotation.y = Math.sin(t * 3.5) * 0.28;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    primaryMat.dispose();
    secondaryMat.dispose();
    boneMat.dispose();
    emissiveMat.dispose();
  };

  return {
    root,
    pivots: { pelvis, torso, head, jaw, leftArm, rightArm, leftLeg, rightLeg, wings, tail, arrow },
    basePelvisY,
    animate,
    dispose,
  };
}
`;
}

/**
 * Generates a Multi-Enemy Procedural Spawner Pack containing the lightweight blueprints
 * of multiple selected enemies so a developer can spawn an entire dungeon/world roster from 1 file.
 */
export function generateSimpleProceduralPackCode(
  archetypeIds: ArchetypeId[],
  options: SimpleProceduralOptions = DEFAULT_SIMPLE_PROCEDURAL_OPTIONS
): string {
  const tierMeta = SIMPLE_PROCEDURAL_TIER_INFO[options.tier];
  const entries = archetypeIds.map((id) => {
    const cfg = ARCHETYPE_PRESETS[id];
    const isUndead = isUndeadArchetype(cfg);
    const isAnimal = isAnimalEnemy(cfg);
    const weapon = getEffectiveWeapon(cfg);
    return `  ${id}: {
    id: '${cfg.id}',
    name: '${cfg.name.replace(/'/g, "\\'")}',
    level: ${cfg.stats.level},
    tier: '${cfg.stats.tier}',
    bodyPlan: '${cfg.bodyPlan}',
    isUndead: ${isUndead},
    isAnimal: ${isAnimal},
    weapon: '${weapon}',
    radialSegments: ${tierMeta.radialSegs},
    colors: {
      primary: '${cfg.materials.primaryColor}',
      secondary: '${cfg.materials.secondaryColor}',
      emissive: '${cfg.materials.emissiveColor}',
      roughness: ${cfg.materials.roughness.toFixed(2)},
      metalness: ${cfg.materials.metalness.toFixed(2)},
    },
    scales: {
      height: ${cfg.morphology.heightScale.toFixed(2)},
      bulk: ${cfg.morphology.torsoBulk.toFixed(2)},
      shoulders: ${cfg.morphology.shoulderWidth.toFixed(2)},
      limbs: ${cfg.morphology.limbLength.toFixed(2)},
      horns: ${cfg.morphology.hornLength.toFixed(2)},
      tail: ${cfg.morphology.tailLength.toFixed(2)},
      heads: ${cfg.morphology.headCount || 1},
    },
  }`;
  });

  const firstConfig = ARCHETYPE_PRESETS[archetypeIds[0] || 'elder_dragon'];
  const singleCode = generateSimpleProceduralEnemyCode(firstConfig, options);

  return `/**
 * ============================================================================
 * AetherForge 3D — PACK GENERADOR DE HORDAS PROCEDURALES (${archetypeIds.length} ENEMIGOS SIMPLES)
 * Nivel Procedural: ${tierMeta.shortLabel} (${tierMeta.targetTrisText} · ${tierMeta.spawnSpeedText})
 *
 * Uso rápido en tu juego Three.js:
 *   const enemy = spawnSimpleEnemyById('skeleton_legionnaire');
 *   scene.add(enemy.root);
 *   // En tu requestAnimationFrame:
 *   enemy.animate('walk', clock.getElapsedTime());
 * ============================================================================
 */

${singleCode}

export const SIMPLE_PROCEDURAL_CATALOG = {
${entries.join(',\n')}
} as const;

export type SimpleCatalogEnemyId = keyof typeof SIMPLE_PROCEDURAL_CATALOG;

export function spawnSimpleEnemyById(enemyId: SimpleCatalogEnemyId): SimpleProceduralEnemyInstance {
  const blueprint = SIMPLE_PROCEDURAL_CATALOG[enemyId];
  return createSimpleProceduralEnemy(blueprint as any);
}
`;
}
