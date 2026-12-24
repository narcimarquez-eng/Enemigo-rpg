import * as THREE from 'three';
import type { EnemyConfig } from '../types/enemy';
import { buildProceduralEnemy } from './enemyBuilder';
import { createProceduralTextureSet } from './proceduralTextures';
import { GAME_LEVELS, type GameLevel, gamePackToGLB, packForGame } from './gamePack';

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/** Reconstruye el enemigo en reposo y lo reduce al nivel pedido. Solo para esculturas V2. */
export async function packRealistic(config: EnemyConfig, level: GameLevel) {
  const rig = buildProceduralEnemy(config, createProceduralTextureSet(1), false, false);
  try {
    if (!rig.sculpt) throw new Error('La versión para juegos solo está disponible en los Realistas V2.');
    return await packForGame({ name: slug(config.name.split(',')[0]), root: rig.exportableGroup, meshes: rig.skinnedMeshes, bones: rig.skeleton.bones, boneInverses: rig.skeleton.boneInverses, clips: rig.animations, bake: true, focus: rig.parts.headGroup.getWorldPosition(new THREE.Vector3()) }, level);
  } finally { rig.dispose(); }
}

export async function buildGameGLB(config: EnemyConfig, level: GameLevel) {
  const pack = await packRealistic(config, level), data = await gamePackToGLB(pack);
  pack.dispose();
  return { data, triangles: pack.triangles, vertices: pack.vertices, draws: pack.draws, filename: `${slug(config.name.split(',')[0])}_${GAME_LEVELS[level].suffix}.glb` };
}
