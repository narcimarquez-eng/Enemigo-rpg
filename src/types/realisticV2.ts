import type { EnemyConfig } from './enemy';
import { MATERIAL_PRESETS } from './materialPresets';
import { REALISTIC_HORDE_IDS, RealisticHordeId, hordeSheet } from './realisticHorde';

export type RealisticV2ArchetypeId =
  | 'v2_ogro_carronero' | 'v2_varano_acorazado' | 'v2_minotauro_ceniza' | 'v2_arana_osario'
  | 'v2_licantropo_escarcha' | 'v2_gargola_catedral' | 'v2_necrofago_cripta' | 'v2_cocodrilo_delta'
  | 'v2_behemot_blindado' | 'v2_sabueso_infernal' | 'v2_ent_corrompido' | 'v2_horror_abisal'
  | RealisticHordeId;

interface CrewSheet {
  n: number; name: string; title: string; quad?: boolean;
  colors: [skin: string, back: string, belly: string]; glow: string;
  skin: keyof typeof MATERIAL_PRESETS; anatomy: EnemyConfig['morphology']['anatomyCategory'];
  stats: Omit<EnemyConfig['stats'], 'headHitboxRadius' | 'torsoHitboxRadius' | 'torsoHitboxHeight'>;
}

const crew = (archetype: RealisticV2ArchetypeId, s: CrewSheet): EnemyConfig => ({
  id: `enemy-v2-${String(s.n).padStart(2, '0')}-${archetype.slice(3).replace(/_/g, '-')}`,
  name: s.name, title: s.title, raceCategory: 'realistic_v2', bodyPlan: s.quad ? 'quadruped_beast' : 'biped_titan', archetype,
  helm: s.quad ? 'draconic_snout' : 'goblin_feral_face', weapon: s.quad ? 'leap_fang_bite' : 'feral_claws_fangs', offhand: 'none', dorsal: 'none',
  morphology: {
    heightScale: 1, torsoBulk: 1, shoulderWidth: 1, hornLength: 0, hornCurve: 0.5, pauldronSize: 0.4,
    weaponScale: 1, dorsalScale: 0.5, limbLength: 1, neckLength: 0.7, tailLength: s.quad ? 1 : 0, snoutLength: 0.8,
    headCount: 1, auraShardCount: 0, meshDensity: 'high', hairStyle: 'none', furDensity: 0, hairLength: 1,
    muscleDefinition: 1, anatomyCategory: s.anatomy,
  },
  materials: {
    ...MATERIAL_PRESETS[s.skin], preset: s.skin,
    primaryColor: s.colors[0], secondaryColor: s.colors[1], underbodyColor: s.colors[2],
    emissiveColor: s.glow, emissiveIntensity: 1, metalness: 0, roughness: 0.6, texturePattern: 'none',
  },
  stats: { ...s.stats, headHitboxRadius: 0.24, torsoHitboxRadius: s.quad ? 0.45 : 0.5, torsoHitboxHeight: s.quad ? 1.1 : 1.6 },
});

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
  v2_minotauro_ceniza: crew('v2_minotauro_ceniza', {
    n: 3, name: 'Asterón, Minotauro de Ceniza', title: 'Coloso Cornudo de los Fosos Volcánicos',
    colors: ['#4a3a30', '#241a16', '#7a6248'], glow: '#ff7a1c', skin: 'feral_fur_hide', anatomy: 'Flesh',
    stats: { level: 46, tier: 'Mini-Boss', element: 'Fuego Solar', aiBehavior: 'Aggressive Berserker', hp: 46200, attack: 1260, defense: 820, speed: 132, critChance: 20, aggroRadius: 18, attackRange: 3.6, xpReward: 17400, lootTags: ['Cuerno de Asterón', 'Argolla de Bronce', 'Ceniza Viva'] },
  }),
  v2_arana_osario: crew('v2_arana_osario', {
    n: 4, name: 'Velkara, Tejedora del Osario', title: 'Araña Gigante con la Calavera en el Lomo', quad: true,
    colors: ['#231a1c', '#4a1f1a', '#5a4438'], glow: '#ff4a5a', skin: 'abyssal_obsidian', anatomy: 'Chitin',
    stats: { level: 40, tier: 'Elite', element: 'Veneno', aiBehavior: 'Ambush Stalker', hp: 27600, attack: 1080, defense: 540, speed: 164, critChance: 30, aggroRadius: 17, attackRange: 3.4, xpReward: 11800, lootTags: ['Quelícero de Velkara', 'Seda de Osario', 'Huevo Pálido'] },
  }),
  v2_licantropo_escarcha: crew('v2_licantropo_escarcha', {
    n: 5, name: 'Hrodulf, Licántropo de Escarcha', title: 'Alfa Encadenado de la Luna Blanca',
    colors: ['#6f7780', '#22282f', '#a9adb0'], glow: '#5fd0ff', skin: 'feral_fur_hide', anatomy: 'Flesh',
    stats: { level: 44, tier: 'Mini-Boss', element: 'Escarcha', aiBehavior: 'Pack Alpha Predator', hp: 34800, attack: 1220, defense: 560, speed: 176, critChance: 32, aggroRadius: 22, attackRange: 3.3, xpReward: 16200, lootTags: ['Colmillo Helado', 'Grillete Roto', 'Piel de Hrodulf'] },
  }),
  v2_gargola_catedral: crew('v2_gargola_catedral', {
    n: 6, name: 'Mórdek, Gárgola de la Catedral', title: 'Centinela de Piedra con Núcleo Rúnico',
    colors: ['#7b7f7e', '#4f5453', '#96989a'], glow: '#5fd0ff', skin: 'ancient_bone', anatomy: 'Elemental',
    stats: { level: 48, tier: 'Mini-Boss', element: 'Arcano', aiBehavior: 'Aerial Breath Sweeper', hp: 52000, attack: 1140, defense: 1260, speed: 112, critChance: 14, aggroRadius: 20, attackRange: 3.8, xpReward: 18800, lootTags: ['Corazón Rúnico', 'Fragmento de Cornisa', 'Liquen Sagrado'] },
  }),
  v2_necrofago_cripta: crew('v2_necrofago_cripta', {
    n: 7, name: 'Sorrel, Necrófago de la Cripta', title: 'Saqueador Famélico de Tumbas',
    colors: ['#8b8c74', '#585a4c', '#a59f8a'], glow: '#8fd13a', skin: 'ancient_bone', anatomy: 'Undead',
    stats: { level: 34, tier: 'Elite', element: 'Abisal', aiBehavior: 'Ambush Stalker', hp: 18400, attack: 860, defense: 360, speed: 158, critChance: 28, aggroRadius: 18, attackRange: 3.2, xpReward: 8600, lootTags: ['Uña de Sorrel', 'Tabla de Ataúd', 'Vendaje Podrido'] },
  }),
  v2_cocodrilo_delta: crew('v2_cocodrilo_delta', {
    n: 8, name: 'Sobekar, Señor del Delta', title: 'Hombre Cocodrilo con Collar de Rey',
    colors: ['#4d5a32', '#2a3520', '#b5a878'], glow: '#2fb0b8', skin: 'dragon_crimson_scales', anatomy: 'Scaled',
    stats: { level: 47, tier: 'Mini-Boss', element: 'Salvaje / Físico', aiBehavior: 'Aggressive Berserker', hp: 48800, attack: 1310, defense: 980, speed: 124, critChance: 22, aggroRadius: 17, attackRange: 3.7, xpReward: 18200, lootTags: ['Collar del Delta', 'Cresta Ósea', 'Diente de Sobekar'] },
  }),
  v2_behemot_blindado: crew('v2_behemot_blindado', {
    n: 9, name: 'Tharrox, Behemot Blindado', title: 'Rinoceronte de Guerra de Placas Vivas', quad: true,
    colors: ['#6b6258', '#453e38', '#8a7c6c'], glow: '#ffb24a', skin: 'ancient_bone', anatomy: 'Flesh',
    stats: { level: 52, tier: 'Raid Boss', element: 'Salvaje / Físico', aiBehavior: 'Shield Wall Tank', hp: 88000, attack: 1420, defense: 1640, speed: 96, critChance: 12, aggroRadius: 16, attackRange: 4.2, xpReward: 31000, lootTags: ['Cuerno de Tharrox', 'Placa Viva', 'Tuétano Pétreo'] },
  }),
  v2_sabueso_infernal: crew('v2_sabueso_infernal', {
    n: 10, name: 'Cérbax, Sabueso Infernal', title: 'Cazador de Brasas de las Puertas Negras', quad: true,
    colors: ['#231b19', '#100c0b', '#3a2822'], glow: '#ff6a12', skin: 'abyssal_obsidian', anatomy: 'Elemental',
    stats: { level: 43, tier: 'Elite', element: 'Fuego Solar', aiBehavior: 'Pack Alpha Predator', hp: 29400, attack: 1190, defense: 520, speed: 188, critChance: 30, aggroRadius: 24, attackRange: 3.5, xpReward: 13400, lootTags: ['Melena de Fuego', 'Colmillo Candente', 'Brasa Eterna'] },
  }),
  v2_ent_corrompido: crew('v2_ent_corrompido', {
    n: 11, name: 'Oldrun, Ent Corrompido', title: 'Guardián del Bosque con Savia Encendida',
    colors: ['#5a4530', '#33261a', '#7a6244'], glow: '#a8f03c', skin: 'ancient_bone', anatomy: 'Elemental',
    stats: { level: 50, tier: 'Raid Boss', element: 'Veneno', aiBehavior: 'Boss Multi-Phase', hp: 76000, attack: 1180, defense: 1180, speed: 88, critChance: 12, aggroRadius: 18, attackRange: 4.3, xpReward: 28500, lootTags: ['Savia Encendida', 'Corazón de Roble', 'Hongo Repisa'] },
  }),
  v2_horror_abisal: crew('v2_horror_abisal', {
    n: 12, name: 'Nerthul, Horror Abisal', title: 'Pescador de las Fosas con Señuelo de Luz',
    colors: ['#24505a', '#12303c', '#8fb0a4'], glow: '#48f5e0', skin: 'arcane_crystal', anatomy: 'Scaled',
    stats: { level: 49, tier: 'Raid Boss', element: 'Abisal', aiBehavior: 'Arcane Artillery', hp: 69000, attack: 1350, defense: 880, speed: 118, critChance: 24, aggroRadius: 22, attackRange: 4.0, xpReward: 27200, lootTags: ['Señuelo de Nerthul', 'Diente de Cristal', 'Aleta Luminosa'] },
  }),
  ...(Object.fromEntries(REALISTIC_HORDE_IDS.map((id) => [id, crew(id, hordeSheet(id))])) as Record<RealisticHordeId, EnemyConfig>),
};
