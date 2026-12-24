import type { EnemyConfig } from './enemy';
import type { MATERIAL_PRESETS } from './materialPresets';

type Stats = EnemyConfig['stats'];
type Tier = 'Elite' | 'Mini-Boss' | 'Raid Boss';
type Row = [
  name: string, title: string, colors: [skin: string, back: string, belly: string], glow: string,
  skin: keyof typeof MATERIAL_PRESETS, anatomy: EnemyConfig['morphology']['anatomyCategory'],
  level: number, tier: Tier, element: Stats['element'], ai: Stats['aiBehavior'], speed: number, loot: string[], quad?: 'quad',
];

/** Fichas de la horda esculpida (13 en adelante). La vida, el ataque y la recompensa salen del nivel y el rango. */
const ROWS = {
  v2_troll_rio: ['Bragg, Troll del Río', 'Devorador de Puentes Cubierto de Musgo', ['#5a6a48', '#36432a', '#8a8a64'], '#9ad04a', 'feral_fur_hide', 'Flesh', 36, 'Elite', 'Salvaje / Físico', 'Aggressive Berserker', 112, ['Nariz de Bragg', 'Garrote de Raíz', 'Musgo Curativo']],
  v2_caballero_muerte: ['Sir Malrec, Caballero de la Muerte', 'Juramento Roto en Armadura Negra', ['#2a2c30', '#15161a', '#3a3c42'], '#4ab8ff', 'abyssal_obsidian', 'Undead', 52, 'Raid Boss', 'Escarcha', 'Shield Wall Tank', 104, ['Mandoble de Malrec', 'Yelmo Astado', 'Capa del Juramento']],
  v2_naga_sacerdotisa: ['Ishara, Naga Sacerdotisa', 'Voz del Templo Hundido', ['#2f7a66', '#174a44', '#c8b478'], '#3ad8a0', 'dragon_crimson_scales', 'Scaled', 45, 'Mini-Boss', 'Arcano', 'Arcane Artillery', 134, ['Báculo de Ishara', 'Corona Solar', 'Escama Sagrada']],
  v2_escorpion_obsidiana: ['Ankrath, Escorpión de Obsidiana', 'Aguijón de Magma del Desierto Negro', ['#1c1a20', '#3a2018', '#2a2428'], '#ff8a1a', 'abyssal_obsidian', 'Chitin', 44, 'Mini-Boss', 'Fuego Solar', 'Ambush Stalker', 148, ['Aguijón de Ankrath', 'Pinza Volcánica', 'Quitina Negra'], 'quad'],
  v2_dragon_magma: ['Vulkaryx, Dragón de Magma', 'Cría de la Caldera Eterna', ['#5a1c14', '#2a0f0c', '#b8622a'], '#ff6a12', 'dragon_crimson_scales', 'Scaled', 55, 'Raid Boss', 'Fuego Solar', 'Aerial Breath Sweeper', 146, ['Corazón de Caldera', 'Ala de Vulkaryx', 'Cuerno Ígneo'], 'quad'],
  v2_grifo_tormenta: ['Aelyon, Grifo de la Tormenta', 'Señor de los Riscos Tronantes', ['#a87a42', '#5a4a3a', '#d8c8a8'], '#8ad0ff', 'feral_fur_hide', 'Flesh', 46, 'Mini-Boss', 'Arcano', 'Aerial Breath Sweeper', 182, ['Pluma de Aelyon', 'Garra de Risco', 'Pico Dorado'], 'quad'],
  v2_jabali_guerrero: ['Hrogar, Jabalí Guerrero', 'Rompefilas del Clan Colmillo', ['#6a4a38', '#3a261a', '#a07a62'], '#ff7a3a', 'feral_fur_hide', 'Flesh', 41, 'Elite', 'Salvaje / Físico', 'Aggressive Berserker', 138, ['Colmillo de Hrogar', 'Hacha del Clan', 'Hebilla de Bronce']],
  v2_rey_osario: ['Osric, Rey del Osario', 'Monarca Coronado de los Sin Carne', ['#a89a78', '#5a4c36', '#c9bc96'], '#8a5aff', 'ancient_bone', 'Undead', 54, 'Raid Boss', 'Abisal', 'Boss Multi-Phase', 106, ['Corona de Osric', 'Guadaña Real', 'Capa de Mortaja']],
  v2_vampiro_nocturno: ['Vladrek, Vampiro Nocturno', 'Conde Alado de la Luna Roja', ['#6a6068', '#3a2f38', '#9a8a90'], '#ff2a3a', 'abyssal_obsidian', 'Undead', 50, 'Mini-Boss', 'Abisal', 'Ambush Stalker', 186, ['Medallón de Sangre', 'Ala de Vladrek', 'Colmillo Doble']],
  v2_yeti_ancestral: ['Umgorr, Yeti Ancestral', 'Avalancha Viviente de la Cumbre', ['#e4ecf2', '#7a92aa', '#9ab0c4'], '#7adcff', 'feral_fur_hide', 'Flesh', 47, 'Mini-Boss', 'Escarcha', 'Aggressive Berserker', 116, ['Pelaje de Umgorr', 'Cristal de Cumbre', 'Cuerno Helado']],
  v2_cobra_real: ['Zahrakan, Cobra Real', 'Verdugo de las Dos Hojas', ['#4a5a26', '#1f2a14', '#d8c888'], '#c8ff3a', 'dragon_crimson_scales', 'Scaled', 46, 'Mini-Boss', 'Veneno', 'Ambush Stalker', 170, ['Khopesh Gemela', 'Capucha de Zahrakan', 'Veneno Real']],
  v2_sapo_pantano: ['Glopp, Sapo del Pantano', 'Lancero Barrigón de las Ciénagas', ['#5a7a34', '#34501f', '#c8c08a'], '#8affc0', 'dragon_crimson_scales', 'Flesh', 33, 'Elite', 'Veneno', 'Pack Alpha Predator', 126, ['Lengua de Glopp', 'Tridente Oxidado', 'Seta de Lomo']],
  v2_ciclope_forjador: ['Brontes, Cíclope Forjador', 'Herrero de los Rayos Olvidados', ['#a0785a', '#6a4a36', '#c09a78'], '#ff8a2a', 'feral_fur_hide', 'Flesh', 51, 'Raid Boss', 'Fuego Solar', 'Boss Multi-Phase', 98, ['Ojo de Brontes', 'Martillo de Forja', 'Delantal Ígneo']],
  v2_mantis_segadora: ['Xylith, Mantis Segadora', 'Hoja Doble de la Jungla', ['#6a8a2a', '#3a5216', '#c8b86a'], '#c8ff3a', 'dragon_crimson_scales', 'Chitin', 43, 'Elite', 'Salvaje / Físico', 'Ambush Stalker', 190, ['Guadaña de Xylith', 'Ojo Compuesto', 'Ala Membranosa']],
  v2_espectro_glacial: ['Nivareth, Espectro Glacial', 'Alma en Pena del Lago Helado', ['#6a8a9a', '#2a4454', '#b8d0da'], '#7ae4ff', 'arcane_crystal', 'Undead', 48, 'Mini-Boss', 'Escarcha', 'Arcane Artillery', 142, ['Sudario Helado', 'Báculo de Nivareth', 'Lágrima de Hielo']],
  v2_espantapajaros: ['Harrow, el Espantapájaros', 'Segador de los Campos Malditos', ['#7a5c34', '#4a341c', '#b8965a'], '#ffa01a', 'ancient_bone', 'Elemental', 38, 'Elite', 'Abisal', 'Ambush Stalker', 136, ['Sombrero de Harrow', 'Paja Maldita', 'Pluma de Cuervo']],
  v2_golem_forja: ['Ferrum, Gólem de la Forja', 'Caldera Andante de Hierro Viejo', ['#56524e', '#2f2c2a', '#6a625a'], '#ff7a12', 'abyssal_obsidian', 'Elemental', 53, 'Raid Boss', 'Fuego Solar', 'Shield Wall Tank', 84, ['Núcleo de Ferrum', 'Remache Candente', 'Chimenea Rota']],
  v2_oso_espectral: ['Bjornheim, Oso Espectral', 'Guardián de los Cristales del Norte', ['#6a7482', '#262c38', '#8a94a0'], '#7ae0ff', 'feral_fur_hide', 'Flesh', 47, 'Mini-Boss', 'Escarcha', 'Aggressive Berserker', 140, ['Cristal del Norte', 'Garra de Bjornheim', 'Piel Rúnica'], 'quad'],
  v2_raptor_salvaje: ['Skirr, Raptor Emplumado', 'Líder de la Manada Escarlata', ['#8a7a48', '#4a4224', '#d8c898'], '#ffd23a', 'dragon_crimson_scales', 'Scaled', 37, 'Elite', 'Salvaje / Físico', 'Pack Alpha Predator', 198, ['Garra Hoz', 'Pluma Escarlata', 'Diente de Skirr'], 'quad'],
  v2_cangrejo_titan: ['Karkinos, Cangrejo Titán', 'Arrecife Viviente de Pinza Colosal', ['#8a4632', '#5a2a22', '#c8a888'], '#3ad8e8', 'ancient_bone', 'Chitin', 49, 'Raid Boss', 'Salvaje / Físico', 'Shield Wall Tank', 102, ['Pinza de Karkinos', 'Coral de Lomo', 'Percebe Antiguo'], 'quad'],
  v2_gorgona_jade: ['Esthenya, Gorgona de Jade', 'La Mirada que Hace Estatuas', ['#5a8a5a', '#2f5438', '#b8c090'], '#c0ff3a', 'dragon_crimson_scales', 'Scaled', 50, 'Raid Boss', 'Veneno', 'Boss Multi-Phase', 128, ['Cabellera de Serpientes', 'Lanza de Jade', 'Ojo Pétreo']],
  v2_pantera_sombria: ['Umbra, Pantera Sombría', 'Cazadora Entre Dos Mundos', ['#1c1a24', '#0e0c14', '#2a2634'], '#b05aff', 'abyssal_obsidian', 'Flesh', 45, 'Elite', 'Abisal', 'Ambush Stalker', 204, ['Llama Violeta', 'Piel de Umbra', 'Cadena Rota'], 'quad'],
  v2_bisonte_trueno: ['Tatankar, Bisonte del Trueno', 'Estampida de las Grandes Llanuras', ['#5a3a24', '#2a1a10', '#7a5a3a'], '#ffd23a', 'feral_fur_hide', 'Flesh', 48, 'Mini-Boss', 'Arcano', 'Aggressive Berserker', 130, ['Cuerno del Trueno', 'Manta de Guerra', 'Lana de Tatankar'], 'quad'],
  v2_tiburon_corsario: ['Varn, Tiburón Corsario', 'Almirante de las Mareas de Sangre', ['#4a6472', '#2a404c', '#c8cec8'], '#3ab8ff', 'dragon_crimson_scales', 'Scaled', 46, 'Mini-Boss', 'Salvaje / Físico', 'Aggressive Berserker', 144, ['Collar de Dientes', 'Tridente de Varn', 'Aleta Dorsal']],
  v2_momia_faraon: ['Nekhemet, Momia del Faraón', 'Soberano de la Tumba Sellada', ['#6a5236', '#4a3826', '#8a7450'], '#3ad8f0', 'ancient_bone', 'Undead', 51, 'Raid Boss', 'Arcano', 'Boss Multi-Phase', 94, ['Nemes Real', 'Escarabajo Azul', 'Venda Eterna']],
  v2_demonio_brasas: ['Azgaroth, Demonio de las Brasas', 'Príncipe Alado del Noveno Foso', ['#6a1c14', '#2a0c0a', '#8a3420'], '#ff6a12', 'abyssal_obsidian', 'Elemental', 58, 'Raid Boss', 'Fuego Solar', 'Boss Multi-Phase', 128, ['Mandoble del Foso', 'Cuerno de Azgaroth', 'Brasa Soberana']],
  v2_rata_pestilente: ['Skrit, Rata Pestilente', 'Alquimista de las Cloacas', ['#6a5a4e', '#3a302a', '#b8948a'], '#a8ff3a', 'feral_fur_hide', 'Flesh', 31, 'Elite', 'Veneno', 'Ambush Stalker', 192, ['Frasco de Peste', 'Cuchilla de Skrit', 'Cola Trenzada']],
  v2_erizo_puas: ['Grumm, Erizo de Mil Púas', 'Fortaleza Rodante del Matorral', ['#8a6a50', '#4a3626', '#c8a888'], '#ff8a2a', 'feral_fur_hide', 'Flesh', 40, 'Elite', 'Salvaje / Físico', 'Shield Wall Tank', 120, ['Púa Candente', 'Coraza de Espinas', 'Hocico de Grumm'], 'quad'],
  v2_tengu_cuervo: ['Karasu, Tengu del Cuervo', 'Monje Alado de la Montaña Negra', ['#2a2c3a', '#14161f', '#5a5468'], '#ff4a3a', 'abyssal_obsidian', 'Flesh', 46, 'Mini-Boss', 'Arcano', 'Aerial Breath Sweeper', 176, ['Pluma de Karasu', 'Rosario Rojo', 'Sombrero de Paja']],
  v2_azotamentes: ["Xul'thaar, Azotamentes", 'Tejedor de Pesadillas del Vacío', ['#7a5a9a', '#4a2f6a', '#b89ac8'], '#b06aff', 'arcane_crystal', 'Flesh', 55, 'Raid Boss', 'Abisal', 'Arcane Artillery', 110, ['Tentáculo Psíquico', 'Orbe del Vacío', 'Túnica Violeta']],
  v2_escarabajo_hercules: ['Kheprion, Escarabajo Hércules', 'Ariete Acorazado del Bosque', ['#4a4218', '#1f1a0c', '#a88a4a'], '#ffb02a', 'dragon_crimson_scales', 'Chitin', 44, 'Mini-Boss', 'Salvaje / Físico', 'Shield Wall Tank', 108, ['Cuerno de Kheprion', 'Élitro Pulido', 'Placa de Quitina']],
  v2_wendigo: ['Hollow, el Wendigo', 'Hambre Eterna del Bosque Nevado', ['#5a4a42', '#2c221e', '#c8b898'], '#ff4a2a', 'ancient_bone', 'Undead', 49, 'Mini-Boss', 'Abisal', 'Ambush Stalker', 184, ['Cornamenta de Hollow', 'Garra Sangrienta', 'Collar de Huesos']],
  v2_mamut_guerra: ['Mammorak, Mamut de Guerra', 'Torre Lanuda de los Clanes del Hielo', ['#6a4a32', '#3a2616', '#8a6a50'], '#8ad8ff', 'feral_fur_hide', 'Flesh', 54, 'Raid Boss', 'Escarcha', 'Shield Wall Tank', 90, ['Colmillo de Mammorak', 'Manta de Clan', 'Lana Espesa'], 'quad'],
  v2_polilla_luna: ['Selenyx, Polilla de la Luna', 'Heraldo de los Ojos Falsos', ['#a89478', '#6a5844', '#d8c8aa'], '#c86aff', 'arcane_crystal', 'Chitin', 42, 'Elite', 'Arcano', 'Arcane Artillery', 162, ['Polvo Lunar', 'Antena Plumosa', 'Ala de Ocelos']],
  v2_basilisco: ['Drakmor, Basilisco', 'Reptil de Seis Patas y Aliento de Piedra', ['#3f6a5a', '#1f3a34', '#c8c090'], '#6aff7a', 'dragon_crimson_scales', 'Scaled', 47, 'Mini-Boss', 'Veneno', 'Ambush Stalker', 122, ['Cresta de Drakmor', 'Ojo Esmeralda', 'Escama Pétrea'], 'quad'],
  v2_miconido: ['Sporul, Micónido Anciano', 'Patriarca del Bosque de Esporas', ['#c0ac98', '#8a7078', '#e0d2c0'], '#4affd8', 'ancient_bone', 'Elemental', 39, 'Elite', 'Veneno', 'Shield Wall Tank', 88, ['Sombrero de Sporul', 'Espora Luminosa', 'Micelio Vivo']],
  v2_simio_cuatro_brazos: ['Rakshan, Simio de Cuatro Brazos', 'Campeón del Templo Perdido', ['#6a3a22', '#34190f', '#4a3a36'], '#ffa82a', 'feral_fur_hide', 'Flesh', 48, 'Mini-Boss', 'Salvaje / Físico', 'Aggressive Berserker', 146, ['Brazalete del Templo', 'Collar de Cuentas', 'Puño de Rakshan']],
  v2_pesadilla: ['Nocturna, Corcel de Pesadilla', 'Yegua de Fuego Azul del Jinete Caído', ['#1a1a24', '#0c0c12', '#2a2a38'], '#4a9aff', 'abyssal_obsidian', 'Elemental', 50, 'Mini-Boss', 'Fuego Solar', 'Pack Alpha Predator', 208, ['Crin Azul', 'Herradura Ardiente', 'Testera de Acero'], 'quad'],
  v2_leon_paramo: ['Kharzul, León del Páramo', 'Rey de Melena Negra Marcado por Cien Duelos', ['#a07a4a', '#6a4a2a', '#ae8a58'], '#ffb04a', 'feral_fur_hide', 'Flesh', 45, 'Mini-Boss', 'Salvaje / Físico', 'Pack Alpha Predator', 192, ['Melena de Kharzul', 'Colmillo del Páramo', 'Zarpa Partida'], 'quad'],
  v2_hiena_carronera: ['Zhirra, Hiena Carroñera', 'La Risa que Sigue a los Ejércitos', ['#9a7c52', '#5a4228', '#b8a07a'], '#d8c04a', 'feral_fur_hide', 'Flesh', 37, 'Elite', 'Salvaje / Físico', 'Pack Alpha Predator', 184, ['Mandíbula de Zhirra', 'Collar de Costillas', 'Piel Moteada'], 'quad'],
  v2_hipopotamo_guerra: ['Hapur, Hipopótamo de Guerra', 'Ariete Vivo del Gran Río', ['#6a5a5a', '#4a3e42', '#b08278'], '#5ab8d8', 'ancient_bone', 'Flesh', 51, 'Raid Boss', 'Salvaje / Físico', 'Shield Wall Tank', 108, ['Colmillo de Hapur', 'Cincha de Guerra', 'Piel de Río'], 'quad'],
  v2_tortuga_caiman: ['Grondar, Tortuga Caimán', 'Islote Dormido de las Ciénagas', ['#5a5236', '#3a3422', '#8a7c56'], '#8ac04a', 'dragon_crimson_scales', 'Scaled', 48, 'Mini-Boss', 'Veneno', 'Shield Wall Tank', 78, ['Pico de Grondar', 'Quilla Ósea', 'Musgo de Ciénaga'], 'quad'],
  v2_pangolin_acorazado: ['Tengri, Pangolín Acorazado', 'Guardián de Escamas Superpuestas', ['#7a5a42', '#4a321e', '#b89a80'], '#ffc86a', 'ancient_bone', 'Scaled', 42, 'Elite', 'Salvaje / Físico', 'Shield Wall Tank', 118, ['Escama de Tengri', 'Garra Excavadora', 'Lengua Seca'], 'quad'],
  v2_murcielago_gigante: ['Strigor, Murciélago Gigante', 'Hocico Rojo de las Cavernas', ['#5a3a26', '#2e1c12', '#8a5e3e'], '#ff5a5a', 'feral_fur_hide', 'Flesh', 43, 'Elite', 'Abisal', 'Aerial Breath Sweeper', 188, ['Membrana de Strigor', 'Oreja de Cazador', 'Incisivo Hueco']],
  v2_ceratops: ['Kragor, Ceratops de Asedio', 'Tres Cuernos contra la Muralla', ['#6a6844', '#46442c', '#a89870'], '#ff9a4a', 'dragon_crimson_scales', 'Scaled', 52, 'Raid Boss', 'Salvaje / Físico', 'Shield Wall Tank', 122, ['Cuerno de Kragor', 'Placa de Gola', 'Pico Córneo'], 'quad'],
  v2_camaleon_acechante: ['Zekko, Camaleón Acechante', 'Color que Nadie Recuerda Haber Visto', ['#4a8a4a', '#2a5a48', '#a8c07a'], '#4ae0c0', 'dragon_crimson_scales', 'Scaled', 40, 'Elite', 'Veneno', 'Ambush Stalker', 146, ['Lengua de Zekko', 'Escama Cambiante', 'Ojo Giratorio'], 'quad'],
  v2_hombre_morsa: ['Ulfgrim, Jarl Morsa', 'Arponero de los Hielos del Norte', ['#8a6252', '#5a4038', '#b08a76'], '#8adcff', 'feral_fur_hide', 'Flesh', 46, 'Mini-Boss', 'Escarcha', 'Shield Wall Tank', 104, ['Colmillo de Ulfgrim', 'Arpón del Jarl', 'Grasa de Foca']],
  v2_gladiador_caido: ['Varro, Gladiador Caído', 'Campeón que Volvió de la Arena', ['#a8714e', '#7e4e34', '#bd8a66'], '#ffb03a', 'feral_fur_hide', 'Flesh', 44, 'Mini-Boss', 'Salvaje / Físico', 'Shield Wall Tank', 138, ['Yelmo de Varro', 'Tridente Mellado', 'Escudo de la Arena']],
  v2_samurai_maldito: ['Kenshiro, Samurái Maldito', 'Armadura que Aún Obedece a su Señor Muerto', ['#8a7a62', '#5a4a3a', '#a0907a'], '#ff4a3a', 'ancient_bone', 'Undead', 50, 'Mini-Boss', 'Abisal', 'Aggressive Berserker', 158, ['Katana de Kenshiro', 'Máscara Lacada', 'Cuerno del Kabuto']],
  v2_verdugo: ['Morrow, el Verdugo', 'La Última Cara que Nadie Vio', ['#b08a70', '#8a6450', '#c0a088'], '#d83a2a', 'feral_fur_hide', 'Flesh', 47, 'Mini-Boss', 'Salvaje / Físico', 'Aggressive Berserker', 102, ['Hacha del Cadalso', 'Capucha de Cuero', 'Soga Usada']],
  v2_medico_peste: ['Corvinus, Médico de la Peste', 'Cura una Vez y Enferma Dos', ['#4a3a2c', '#2e241c', '#5a4838'], '#b8e05a', 'abyssal_obsidian', 'Flesh', 45, 'Mini-Boss', 'Veneno', 'Arcane Artillery', 134, ['Máscara de Pico', 'Farol de Miasma', 'Maletín de Corvinus']],
  v2_cavernicola: ['Urg, Cazador Primigenio', 'El Primero que Aprendió a Matar', ['#a07456', '#6e4a34', '#b08a6a'], '#ff9a4a', 'feral_fur_hide', 'Flesh', 36, 'Elite', 'Salvaje / Físico', 'Aggressive Berserker', 144, ['Garrote de Urg', 'Collar de Colmillos', 'Piel de Oso']],
  v2_oni_hierro: ['Shuten, Oni de Hierro', 'Ogro Rojo del Puente Roto', ['#9a2a20', '#5a1612', '#b04a38'], '#ffb03a', 'dragon_crimson_scales', 'Flesh', 53, 'Raid Boss', 'Fuego Solar', 'Aggressive Berserker', 126, ['Kanabo de Shuten', 'Cuerno de Oni', 'Cuentas Negras']],
  v2_ciempies_caverna: ['Sthenos, Ciempiés de Caverna', 'Veinte Patas sobre la Piedra Mojada', ['#3a1a12', '#22100c', '#6a3a22'], '#ff7a2a', 'abyssal_obsidian', 'Chitin', 41, 'Elite', 'Veneno', 'Ambush Stalker', 172, ['Forcípula de Sthenos', 'Anillo Quitinoso', 'Antena Larga'], 'quad'],
  v2_reina_avispa: ['Vespara, Reina Avispa', 'Soberana del Panal de Barro', ['#2a2016', '#14100c', '#c89a2a'], '#ffc82a', 'abyssal_obsidian', 'Chitin', 44, 'Mini-Boss', 'Veneno', 'Aerial Breath Sweeper', 196, ['Aguijón de Vespara', 'Ala Nervada', 'Jalea Amarga'], 'quad'],
  v2_marinero_ahogado: ['Brack, Marinero Ahogado', 'Contramaestre del Barco que no Llegó', ['#6a7a6c', '#44564e', '#7a8674'], '#5ae0c8', 'ancient_bone', 'Undead', 43, 'Elite', 'Abisal', 'Shield Wall Tank', 96, ['Ancla de Brack', 'Botón de Latón', 'Percebe Vivo']],
  v2_arpia: ['Celaeno, Arpía de los Riscos', 'Voz que Hace Soltar la Cuerda', ['#b08a72', '#6a4a36', '#c0a088'], '#ffd86a', 'feral_fur_hide', 'Flesh', 42, 'Elite', 'Arcano', 'Aerial Breath Sweeper', 190, ['Pluma de Celaeno', 'Garra de Risco', 'Torque Robado']],
  v2_orco_guerra: ['Drogath, Orco de Guerra', 'Estandarte de la Horda de Hierro', ['#626c48', '#3f482c', '#80885e'], '#ff6a2a', 'feral_fur_hide', 'Flesh', 45, 'Mini-Boss', 'Salvaje / Físico', 'Aggressive Berserker', 136, ['Hacha de Drogath', 'Colmillo Anillado', 'Hebilla de Cráneo']],
} satisfies Record<string, Row>;

export type RealisticHordeId = keyof typeof ROWS;
export const REALISTIC_HORDE_IDS = Object.keys(ROWS) as RealisticHordeId[];

const TIER = { Elite: [690, 21, 15, 260], 'Mini-Boss': [940, 26, 19, 370], 'Raid Boss': [1480, 27, 25, 570] } as const;
const tough: Partial<Record<Stats['aiBehavior'], number>> = { 'Shield Wall Tank': 1.45, 'Ambush Stalker': 0.68, 'Arcane Artillery': 0.75, 'Pack Alpha Predator': 0.7 };

/** Datos listos para `crew()`. */
export function hordeSheet(id: RealisticHordeId) {
  const i = REALISTIC_HORDE_IDS.indexOf(id), [name, title, colors, glow, skin, anatomy, level, tier, element, aiBehavior, speed, lootTags, quad] = ROWS[id] as Row;
  const [hp, atk, def, xp] = TIER[tier], k = tough[aiBehavior] ?? 1, tens = (v: number, s = 10) => Math.round(v / s) * s;
  return {
    n: 13 + i, name, title, colors, glow, skin, anatomy, quad: quad === 'quad',
    stats: {
      level, tier, element, aiBehavior, speed, lootTags, hp: tens(level * hp * (0.75 + k * 0.25), 100), attack: tens(level * atk * (1.12 - k * 0.12)), defense: tens(level * def * k),
      critChance: Math.round(10 + speed / 10 + (k < 1 ? 5 : 0)), aggroRadius: aiBehavior === 'Arcane Artillery' ? 23 : 16 + (i % 6), attackRange: tier === 'Raid Boss' ? 4.2 : quad ? 3.7 : 3.5, xpReward: tens(level * xp, 100),
    },
  };
}
