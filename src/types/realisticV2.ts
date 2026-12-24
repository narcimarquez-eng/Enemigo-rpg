import type { EnemyConfig } from './enemy';
import { MATERIAL_PRESETS } from './materialPresets';

export type RealisticV2ArchetypeId = 'v2_ogro_carronero' | 'v2_varano_acorazado';

/**
 * Enemigos V2: cuerpo esculpido como una sola piel (ver three/realisticSculpts.ts).
 * Responden a la paleta, las estadísticas y el nivel de optimización; los deslizadores de
 * morfología y equipo pertenecen al constructor por piezas y aquí no intervienen.
 */
export const REALISTIC_V2_PRESETS: Record<RealisticV2ArchetypeId, EnemyConfig> = {
  v2_ogro_carronero: {
    id: 'enemy-v2-01-ogro-carronero',
    name: 'Gorvak, Ogro Carroñero',
    title: 'Bruto de Ciénaga de Piel Curtida y Colmillos Partidos',
    raceCategory: 'realistic_v2',
    bodyPlan: 'biped_titan',
    archetype: 'v2_ogro_carronero',
    helm: 'goblin_feral_face',
    weapon: 'feral_claws_fangs',
    offhand: 'none',
    dorsal: 'none',
    morphology: {
      heightScale: 1, torsoBulk: 1, shoulderWidth: 1, hornLength: 0, hornCurve: 0.5, pauldronSize: 0.4,
      weaponScale: 1, dorsalScale: 0.5, limbLength: 1, neckLength: 0.6, tailLength: 0, snoutLength: 0.6,
      headCount: 1, auraShardCount: 0, meshDensity: 'high', hairStyle: 'none', furDensity: 0, hairLength: 1,
      muscleDefinition: 1, anatomyCategory: 'Flesh',
    },
    materials: {
      ...MATERIAL_PRESETS.feral_fur_hide,
      preset: 'feral_fur_hide',
      primaryColor: '#7b7a5c', secondaryColor: '#454636', underbodyColor: '#a89c74',
      emissiveColor: '#d97706', emissiveIntensity: 1, metalness: 0, roughness: 0.6, texturePattern: 'none',
    },
    stats: {
      level: 38, tier: 'Elite', element: 'Salvaje / Físico', aiBehavior: 'Aggressive Berserker',
      hp: 24800, attack: 920, defense: 610, speed: 118, critChance: 18, aggroRadius: 16, attackRange: 3.4, xpReward: 9800,
      headHitboxRadius: 0.24, torsoHitboxRadius: 0.5, torsoHitboxHeight: 1.6,
      lootTags: ['Colmillo Partido de Gorvak', 'Cuero de Ciénaga', 'Soga de Trofeos'],
    },
  },
  v2_varano_acorazado: {
    id: 'enemy-v2-02-varano-acorazado',
    name: 'Skarn, Varano Acorazado',
    title: 'Dragón Terrestre de Osteodermos y Mordedura Séptica',
    raceCategory: 'realistic_v2',
    bodyPlan: 'quadruped_beast',
    archetype: 'v2_varano_acorazado',
    helm: 'draconic_snout',
    weapon: 'leap_fang_bite',
    offhand: 'none',
    dorsal: 'none',
    morphology: {
      heightScale: 1, torsoBulk: 1, shoulderWidth: 1, hornLength: 1, hornCurve: 0.5, pauldronSize: 0.4,
      weaponScale: 1, dorsalScale: 0.5, limbLength: 1, neckLength: 0.8, tailLength: 1, snoutLength: 1,
      headCount: 1, auraShardCount: 0, meshDensity: 'high', hairStyle: 'none', furDensity: 0, hairLength: 1,
      muscleDefinition: 1, anatomyCategory: 'Scaled',
    },
    materials: {
      ...MATERIAL_PRESETS.dragon_crimson_scales,
      preset: 'dragon_crimson_scales',
      primaryColor: '#4c5138', secondaryColor: '#a08a4e', underbodyColor: '#b3a27c',
      emissiveColor: '#d97706', emissiveIntensity: 1, metalness: 0.04, roughness: 0.46, texturePattern: 'none',
    },
    stats: {
      level: 42, tier: 'Mini-Boss', element: 'Veneno', aiBehavior: 'Ambush Stalker',
      hp: 39500, attack: 1180, defense: 940, speed: 152, critChance: 26, aggroRadius: 20, attackRange: 3.8, xpReward: 15600,
      headHitboxRadius: 0.24, torsoHitboxRadius: 0.45, torsoHitboxHeight: 1.1,
      lootTags: ['Osteodermo de Skarn', 'Glándula Séptica', 'Escama Camuflada'],
    },
  },
};
