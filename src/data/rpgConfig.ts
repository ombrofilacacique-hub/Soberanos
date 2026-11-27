import {
  AffixId,
  ArmorStyle,
  ComputedStats,
  ElementId,
  EquipSlot,
  GearItem,
  MountId,
  ProfessionId,
  RarityId,
  ReactionId,
  WeaponKind,
  WeaponSkillDef,
} from './gameTypes';

export const ALL_EQUIP_SLOTS: EquipSlot[] = [
  'weapon',
  'offhand',
  'helmet',
  'chest',
  'boots',
  'cape',
  'accessory1',
  'accessory2',
];

export const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Arma Principal',
  offhand: 'Mão Secundária',
  helmet: 'Elmo',
  chest: 'Peitoral',
  boots: 'Botas',
  cape: 'Capa',
  accessory1: 'Amuleto',
  accessory2: 'Relíquia',
};

export const RARITY_CONFIG: Record<
  RarityId,
  { label: string; color: string; border: string; bg: string; sellBase: number }
> = {
  common: {
    label: 'Comum',
    color: '#d9ccb2',
    border: '#7d694f',
    bg: '#231b13',
    sellBase: 35,
  },
  rare: {
    label: 'Raro',
    color: '#5ec9ff',
    border: '#3489bd',
    bg: '#14232e',
    sellBase: 85,
  },
  epic: {
    label: 'Épico',
    color: '#d17aff',
    border: '#9c40d6',
    bg: '#251530',
    sellBase: 190,
  },
  mythic: {
    label: 'Mítico',
    color: '#ffae42',
    border: '#f5c04f',
    bg: '#2e1e0f',
    sellBase: 380,
  },
};

export const FORGE_MULTIPLIERS: number[] = [
  1.0, // +0
  1.12, // +1
  1.25, // +2
  1.4, // +3
  1.58, // +4
  1.8, // +5
  2.05, // +6
  2.35, // +7
  2.7, // +8
  3.1, // +9
  3.6, // +10
];

export const ELEMENTS: Record<
  ElementId,
  { id: ElementId; name: string; sealLabel: string; color: string; iconKey: string }
> = {
  fire: { id: 'fire', name: 'Fogo', sealLabel: 'Selo Rubro', color: '#ff6e42', iconKey: 'el_fire' },
  water: { id: 'water', name: 'Água', sealLabel: 'Selo Oásis', color: '#3ee6d0', iconKey: 'el_water' },
  earth: { id: 'earth', name: 'Terra', sealLabel: 'Selo Rochoso', color: '#c98b49', iconKey: 'el_earth' },
  wind: { id: 'wind', name: 'Vento', sealLabel: 'Selo Zéfiro', color: '#a8fff2', iconKey: 'el_wind' },
};

export const ALCHEMY_REACTIONS: Record<
  ReactionId,
  {
    id: ReactionId;
    name: string;
    cores: [ElementId, ElementId];
    color: string;
    iconKey: string;
    summary: string;
    bonusAtkMult: number;
    bonusDef: number;
    bonusSpeed: number;
    aoeBurst: boolean;
  }
> = {
  ember_storm: {
    id: 'ember_storm',
    name: 'Tempestade de Brasas',
    cores: ['fire', 'wind'],
    color: '#ff8a3d',
    iconKey: 'react_ember_storm',
    summary: 'Fogo + Vento: Explosões solares em área (+25% dano de área e queimadura).',
    bonusAtkMult: 1.25,
    bonusDef: 0,
    bonusSpeed: 0.4,
    aoeBurst: true,
  },
  petrifying_mud: {
    id: 'petrifying_mud',
    name: 'Lama Petrificante',
    cores: ['water', 'earth'],
    color: '#5ec9a8',
    iconKey: 'react_petrifying_mud',
    summary: 'Água + Terra: Reduz velocidade inimiga e amplia penetração (+14% PEN).',
    bonusAtkMult: 1.12,
    bonusDef: 8,
    bonusSpeed: 0,
    aoeBurst: false,
  },
  magma_armor: {
    id: 'magma_armor',
    name: 'Armadura de Magma',
    cores: ['fire', 'earth'],
    color: '#ff5c38',
    iconKey: 'react_magma_armor',
    summary: 'Fogo + Terra: Escudo ígneo que eleva DEF (+22) e reflete brasa.',
    bonusAtkMult: 1.1,
    bonusDef: 22,
    bonusSpeed: 0,
    aoeBurst: false,
  },
  mist_step: {
    id: 'mist_step',
    name: 'Passo de Névoa',
    cores: ['water', 'wind'],
    color: '#6ff7e8',
    iconKey: 'react_mist_step',
    summary: 'Água + Vento: Agilidade extrema (+1.1 Vel, +12% Esquiva e ASPD).',
    bonusAtkMult: 1.08,
    bonusDef: 4,
    bonusSpeed: 1.1,
    aoeBurst: false,
  },
};

export function resolveAlchemyReaction(a: ElementId, b: ElementId): ReactionId {
  const pair = new Set<ElementId>([a, b]);
  if (pair.has('fire') && pair.has('wind')) return 'ember_storm';
  if (pair.has('water') && pair.has('earth')) return 'petrifying_mud';
  if (pair.has('fire') && pair.has('earth')) return 'magma_armor';
  if (pair.has('water') && pair.has('wind')) return 'mist_step';
  if (a === 'fire' || b === 'fire') return 'ember_storm';
  if (a === 'earth' || b === 'earth') return 'petrifying_mud';
  return 'mist_step';
}

export const AWAKENED_AFFIXES: Record<AffixId, { name: string; desc: string }> = {
  solar_edge: { name: 'Lâmina Solar', desc: '+18% Dano contra Monstros e Chefes' },
  sand_vampirism: { name: 'Sifão de Seiva', desc: 'Recupera 4% do HP máximo ao abater' },
  oasis_bastion: { name: 'Bastião do Oásis', desc: '+16 DEF e +10% Esquiva' },
  duelist_execution: { name: 'Execução do Duelista', desc: '+15% Penetração em PvP/PK' },
  storm_haste: { name: 'Ímpeto da Duna', desc: '+0.35 ASPD e recarga mais rápida' },
};

export const MOUNTS: Record<
  MountId,
  {
    id: MountId;
    name: string;
    elementLabel: string;
    speedBonus: number;
    particleColor: string;
    idleKey: string;
    runKey: string;
  }
> = {
  fire_drake: {
    id: 'fire_drake',
    name: 'Draco das Brasas',
    elementLabel: 'Fogo',
    speedBonus: 4.5,
    particleColor: '#ff7033',
    idleKey: 'mount_fire_drake_idle',
    runKey: 'mount_fire_drake_run',
  },
  water_leviathan: {
    id: 'water_leviathan',
    name: 'Leviatã do Oásis',
    elementLabel: 'Água',
    speedBonus: 4.6,
    particleColor: '#3ee6d0',
    idleKey: 'mount_water_leviathan_idle',
    runKey: 'mount_water_leviathan_run',
  },
  wind_griffin: {
    id: 'wind_griffin',
    name: 'Grifo Zéfiro',
    elementLabel: 'Vento',
    speedBonus: 5.2,
    particleColor: '#8ef5ff',
    idleKey: 'mount_wind_griffin_idle',
    runKey: 'mount_wind_griffin_run',
  },
  earth_scorpion: {
    id: 'earth_scorpion',
    name: 'Escorpião Petrificado',
    elementLabel: 'Terra',
    speedBonus: 4.3,
    particleColor: '#e8a848',
    idleKey: 'mount_earth_scorpion_idle',
    runKey: 'mount_earth_scorpion_run',
  },
  mythic_dragon: {
    id: 'mythic_dragon',
    name: 'Soberano Dourado',
    elementLabel: 'Sol Mítico',
    speedBonus: 5.8,
    particleColor: '#ffd452',
    idleKey: 'mount_mythic_dragon_idle',
    runKey: 'mount_mythic_dragon_run',
  },
};

export const MOUNT_LIST = Object.values(MOUNTS);

export const PROFESSIONS: Record<
  Exclude<ProfessionId, 'none'>,
  { id: Exclude<ProfessionId, 'none'>; name: string; accent: string; bonuses: string[] }
> = {
  miner: {
    id: 'miner',
    name: 'Minerador das Dunas',
    accent: '#3ee6d0',
    bonuses: [
      '+50% rendimento ao minerar Seiva e Ouro',
      '+35% velocidade de mineração',
      'Chance extra de Cristais raros nos veios',
    ],
  },
  blacksmith: {
    id: 'blacksmith',
    name: 'Ferreiro Real',
    accent: '#f5c04f',
    bonuses: [
      '+15% chance de sucesso na Forja (+0 a +10)',
      '+2 Pontos de Forja extras por tentativa',
      '+12% DEF base em combate',
    ],
  },
  boss_hunter: {
    id: 'boss_hunter',
    name: 'Caçador de Soberanos',
    accent: '#ff6e54',
    bonuses: [
      '+20% dano contra Chefes e alvos de PK',
      '+10% chance de Baú de Relíquias no saque',
      '+10% Penetração de Armadura',
    ],
  },
};

const WEAPON_SKILL_SETS: Record<WeaponKind, WeaponSkillDef[]> = {
  scimitar: [
    {
      id: 'sand_slash',
      name: 'Corte das Dunas',
      shortName: 'CORTE',
      color: '#f5c04f',
      accent: '#ffe073',
      description: 'Golpe amplo em arco que acerta múltiplos alvos.',
      cooldownSec: 3.5,
      damageMult: 1.85,
      rangeBonus: 1.5,
      aoeRadius: 3.0,
    },
    {
      id: 'mirage_dash',
      name: 'Avanço Miragem',
      shortName: 'AVANÇO',
      color: '#3ee6d0',
      accent: '#9cf7eb',
      description: 'Investida rápida perfurando a defesa inimiga.',
      cooldownSec: 5.5,
      damageMult: 2.1,
      rangeBonus: 2.2,
      aoeRadius: 2.4,
      dashDist: 3.8,
    },
    {
      id: 'desert_cyclone',
      name: 'Ciclone do Deserto',
      shortName: 'CICLONE',
      color: '#ff8a42',
      accent: '#ffd08a',
      description: 'Redemoinho 360° com impacto explosivo.',
      cooldownSec: 8.5,
      damageMult: 2.65,
      rangeBonus: 2.4,
      aoeRadius: 4.2,
    },
  ],
  greatsword: [
    {
      id: 'titanic_cleave',
      name: 'Fenda Titânica',
      shortName: 'FENDA',
      color: '#ff9c4a',
      accent: '#ffe073',
      description: 'Corte pesado de duas mãos que estremece a areia.',
      cooldownSec: 4.0,
      damageMult: 2.2,
      rangeBonus: 1.8,
      aoeRadius: 3.6,
    },
    {
      id: 'iron_bastion',
      name: 'Postura Inabalável',
      shortName: 'BASTIÃO',
      color: '#d9a441',
      accent: '#fff0b3',
      description: 'Onda de choque defensiva com golpe esmagador.',
      cooldownSec: 7.0,
      damageMult: 1.9,
      rangeBonus: 1.6,
      aoeRadius: 3.4,
      shieldSec: 4,
    },
    {
      id: 'colossus_fall',
      name: 'Queda do Colosso',
      shortName: 'COLOSSO',
      color: '#ff5242',
      accent: '#ffc299',
      description: 'Impacto sísmico devastador em grande raio.',
      cooldownSec: 9.5,
      damageMult: 3.1,
      rangeBonus: 2.5,
      aoeRadius: 4.6,
    },
  ],
  flameblade: [
    {
      id: 'ember_arc',
      name: 'Arco Solar',
      shortName: 'SOLAR',
      color: '#ff6e38',
      accent: '#ffe073',
      description: 'Fagulha flamejante em cone frontal.',
      cooldownSec: 3.5,
      damageMult: 2.0,
      rangeBonus: 2.0,
      aoeRadius: 3.2,
    },
    {
      id: 'blazing_charge',
      name: 'Investida Ígnea',
      shortName: 'ÍGNEA',
      color: '#ff9642',
      accent: '#fff0b3',
      description: 'Avanço envolto em fogo de alto impacto.',
      cooldownSec: 6.0,
      damageMult: 2.35,
      rangeBonus: 2.4,
      aoeRadius: 3.0,
      dashDist: 4.2,
    },
    {
      id: 'supernova_sun',
      name: 'Supernova do Sol',
      shortName: 'NOVA',
      color: '#ff4433',
      accent: '#ffe073',
      description: 'Erupção incandescente em todo o redor.',
      cooldownSec: 9.0,
      damageMult: 3.0,
      rangeBonus: 2.6,
      aoeRadius: 4.8,
    },
  ],
  daggers: [
    {
      id: 'viper_flurry',
      name: 'Rajada Víbora',
      shortName: 'VÍBORA',
      color: '#3ee6d0',
      accent: '#b4fff5',
      description: 'Sequência relâmpago com alta penetração.',
      cooldownSec: 2.8,
      damageMult: 1.75,
      rangeBonus: 1.3,
      aoeRadius: 2.4,
    },
    {
      id: 'shadow_step',
      name: 'Passo Sombrio',
      shortName: 'SOMBRA',
      color: '#a970ff',
      accent: '#e0c4ff',
      description: 'Salto veloz atravessando o inimigo.',
      cooldownSec: 4.8,
      damageMult: 2.15,
      rangeBonus: 2.5,
      aoeRadius: 2.6,
      dashDist: 4.6,
    },
    {
      id: 'crimson_execute',
      name: 'Lâmina Fatal',
      shortName: 'FATAL',
      color: '#ff5268',
      accent: '#ffd1d8',
      description: 'Golpe crítico letal em alvos feridos.',
      cooldownSec: 7.5,
      damageMult: 2.8,
      rangeBonus: 1.8,
      aoeRadius: 3.0,
    },
  ],
  bow: [
    {
      id: 'piercing_arrow',
      name: 'Flecha Perfurante',
      shortName: 'PERFUR',
      color: '#6ef08c',
      accent: '#d2ffdc',
      description: 'Disparo veloz à distância com perfuração.',
      cooldownSec: 3.0,
      damageMult: 1.85,
      rangeBonus: 3.5,
      aoeRadius: 2.2,
    },
    {
      id: 'dune_volley',
      name: 'Chuva de Setas',
      shortName: 'CHUVA',
      color: '#f5c04f',
      accent: '#fff0b3',
      description: 'Salva de flechas sobre uma área distante.',
      cooldownSec: 6.0,
      damageMult: 2.3,
      rangeBonus: 3.8,
      aoeRadius: 4.2,
    },
    {
      id: 'zephyr_snipe',
      name: 'Tiro do Zéfiro',
      shortName: 'ZÉFIRO',
      color: '#3ee6d0',
      accent: '#b4fff5',
      description: 'Disparo carregado com recuo tático.',
      cooldownSec: 8.0,
      damageMult: 2.85,
      rangeBonus: 4.5,
      aoeRadius: 2.8,
    },
  ],
  staff: [
    {
      id: 'sap_bolt',
      name: 'Raio de Seiva',
      shortName: 'SEIVA',
      color: '#3ee6d0',
      accent: '#c4fff8',
      description: 'Descarga arcana concentrada à distância.',
      cooldownSec: 3.2,
      damageMult: 1.95,
      rangeBonus: 3.8,
      aoeRadius: 2.8,
    },
    {
      id: 'oasis_pulse',
      name: 'Pulso do Oásis',
      shortName: 'PULSO',
      color: '#62baff',
      accent: '#d1ecff',
      description: 'Onda de energia que repele e fere ao redor.',
      cooldownSec: 6.5,
      damageMult: 2.25,
      rangeBonus: 3.2,
      aoeRadius: 4.4,
      shieldSec: 3,
    },
    {
      id: 'arcane_meteor',
      name: 'Meteoro Astral',
      shortName: 'METEORO',
      color: '#c975ff',
      accent: '#f0d4ff',
      description: 'Impacto elemental massivo sobre os alvos.',
      cooldownSec: 9.0,
      damageMult: 3.05,
      rangeBonus: 4.2,
      aoeRadius: 4.8,
    },
  ],
  axe: [
    {
      id: 'brutal_rend',
      name: 'Dilacerar',
      shortName: 'RACHAR',
      color: '#ff7043',
      accent: '#ffd4c4',
      description: 'Golpe brutal que parte a armadura.',
      cooldownSec: 3.8,
      damageMult: 2.1,
      rangeBonus: 1.6,
      aoeRadius: 3.2,
    },
    {
      id: 'whirl_axe',
      name: 'Giro do Carrasco',
      shortName: 'GIRO',
      color: '#f5c04f',
      accent: '#ffe9a8',
      description: 'Rotação pesada atingindo todos em volta.',
      cooldownSec: 6.5,
      damageMult: 2.45,
      rangeBonus: 2.0,
      aoeRadius: 4.0,
    },
    {
      id: 'earthshaker',
      name: 'Quebra-Terra',
      shortName: 'SISMO',
      color: '#e89848',
      accent: '#ffe073',
      description: 'Fissura sísmica devastadora.',
      cooldownSec: 9.0,
      damageMult: 3.0,
      rangeBonus: 2.4,
      aoeRadius: 4.6,
    },
  ],
  spear: [
    {
      id: 'sun_thrust',
      name: 'Estocada Solar',
      shortName: 'ESTOCA',
      color: '#f5c04f',
      accent: '#fff0b3',
      description: 'Perfuração longa de precisão.',
      cooldownSec: 3.4,
      damageMult: 1.95,
      rangeBonus: 2.6,
      aoeRadius: 2.6,
    },
    {
      id: 'vault_lance',
      name: 'Salto da Lança',
      shortName: 'SALTO',
      color: '#3ee6d0',
      accent: '#b4fff5',
      description: 'Avanço perfurante de longo alcance.',
      cooldownSec: 5.8,
      damageMult: 2.3,
      rangeBonus: 2.8,
      aoeRadius: 3.0,
      dashDist: 4.4,
    },
    {
      id: 'mirage_barrage',
      name: 'Tempestade de Lanças',
      shortName: 'LANÇAS',
      color: '#ff8a42',
      accent: '#ffe073',
      description: 'Múltiplos impactos em área frontal.',
      cooldownSec: 8.5,
      damageMult: 2.8,
      rangeBonus: 3.0,
      aoeRadius: 4.2,
    },
  ],
  mace: [
    {
      id: 'crushing_blow',
      name: 'Golpe Esmagador',
      shortName: 'ESMAG',
      color: '#e8a848',
      accent: '#ffe9a8',
      description: 'Impacto contundente que ignora parte da DEF.',
      cooldownSec: 3.6,
      damageMult: 2.0,
      rangeBonus: 1.6,
      aoeRadius: 3.0,
    },
    {
      id: 'guardian_roar',
      name: 'Égide Dourada',
      shortName: 'ÉGIDE',
      color: '#f5c04f',
      accent: '#fff5cc',
      description: 'Onda protetora que reforça a defesa.',
      cooldownSec: 6.5,
      damageMult: 1.85,
      rangeBonus: 1.8,
      aoeRadius: 3.6,
      shieldSec: 4,
    },
    {
      id: 'sun_hammer',
      name: 'Martelo do Sol',
      shortName: 'MARTELO',
      color: '#ff6e42',
      accent: '#ffe073',
      description: 'Choque solar esmagador em grande área.',
      cooldownSec: 8.8,
      damageMult: 2.9,
      rangeBonus: 2.4,
      aoeRadius: 4.5,
    },
  ],
};

export function getWeaponSkillsForWeapon(weapon: GearItem | null | undefined): WeaponSkillDef[] {
  const kind: WeaponKind = weapon?.weaponKind ?? 'scimitar';
  return WEAPON_SKILL_SETS[kind] ?? WEAPON_SKILL_SETS.scimitar;
}

export function getScaledGearStats(item: GearItem): Required<{
  atk: number;
  def: number;
  hp: number;
  aspd: number;
  pen: number;
  evade: number;
  range: number;
}> {
  const mult = FORGE_MULTIPLIERS[Math.max(0, Math.min(10, item.upgradeLevel))] ?? 1;
  const b = item.baseStats;
  let atk = Math.round((b.atk ?? 0) * mult);
  let def = Math.round((b.def ?? 0) * mult);
  let hp = Math.round((b.hp ?? 0) * mult);
  let aspd = Number(((b.aspd ?? 0) * (1 + item.upgradeLevel * 0.03)).toFixed(2));
  let pen = Math.round((b.pen ?? 0) + item.upgradeLevel * (b.pen ? 1 : 0));
  let evade = Math.round((b.evade ?? 0) + (b.evade ? Math.floor(item.upgradeLevel / 2) : 0));
  const range = b.range ?? 0;

  // Seals socketed into item
  for (const s of item.seals) {
    if (s === 'fire') atk += 8;
    else if (s === 'earth') def += 6;
    else if (s === 'water') hp += 45;
    else if (s === 'wind') {
      aspd = Number((aspd + 0.08).toFixed(2));
      evade += 2;
    }
  }

  // Awakened affixes (+5 and +10)
  for (const af of item.affixes) {
    if (af === 'oasis_bastion') {
      def += 16;
      evade += 10;
    } else if (af === 'duelist_execution') {
      pen += 15;
    } else if (af === 'storm_haste') {
      aspd = Number((aspd + 0.35).toFixed(2));
    } else if (af === 'solar_edge') {
      atk += 18;
    }
  }

  return { atk, def, hp, aspd, pen, evade, range };
}

export function computeHeroStats(
  equipped: Record<EquipSlot, GearItem | null>,
  reactionId: ReactionId,
  profession: ProfessionId,
  mounted: boolean,
  mountId: MountId,
  currentHp: number
): ComputedStats {
  const weapon = equipped.weapon;
  const offhandLockedBy2H = weapon?.handedness === '2H';

  let atk = 24;
  let def = 10;
  let maxHp = 450;
  let aspd = 1.2;
  let pen = 5;
  let evade = 4;
  let range = weapon?.baseStats.range ?? 2.8;

  for (const slot of ALL_EQUIP_SLOTS) {
    if (slot === 'offhand' && offhandLockedBy2H) continue;
    const item = equipped[slot];
    if (!item) continue;
    const s = getScaledGearStats(item);
    atk += s.atk;
    def += s.def;
    maxHp += s.hp;
    aspd += s.aspd;
    pen += s.pen;
    evade += s.evade;
  }

  const reaction = ALCHEMY_REACTIONS[reactionId];
  atk = Math.round(atk * reaction.bonusAtkMult);
  def += reaction.bonusDef;
  if (reactionId === 'petrifying_mud') pen += 14;
  if (reactionId === 'mist_step') {
    evade += 12;
    aspd += 0.2;
  }

  if (profession === 'blacksmith') def = Math.round(def * 1.12);
  if (profession === 'boss_hunter') pen += 10;

  let moveSpeed = 6.2 + reaction.bonusSpeed;
  if (mounted) {
    moveSpeed += MOUNTS[mountId].speedBonus;
  }

  aspd = Number(aspd.toFixed(2));
  evade = Math.min(60, evade);
  pen = Math.min(75, pen);
  const hp = Math.max(0, Math.min(maxHp, Math.round(currentHp)));
  const pow = Math.round(atk * 5.2 + def * 3.8 + maxHp * 0.45 + aspd * 45 + pen * 4 + evade * 3);

  return {
    pow,
    atk,
    def,
    hp,
    maxHp,
    aspd,
    pen,
    evade,
    range: Number(range.toFixed(1)),
    moveSpeed: Number(moveSpeed.toFixed(1)),
    offhandLockedBy2H,
  };
}

export interface CompareRow {
  key: 'atk' | 'def' | 'hp' | 'aspd' | 'pen' | 'evade';
  label: string;
  value: number;
  delta: number;
  suffix: string;
}

export function compareGearStats(candidate: GearItem, baseline: GearItem | null): CompareRow[] {
  const c = getScaledGearStats(candidate);
  const b = baseline
    ? getScaledGearStats(baseline)
    : { atk: 0, def: 0, hp: 0, aspd: 0, pen: 0, evade: 0, range: 0 };

  const rows: CompareRow[] = [
    { key: 'atk', label: 'ATK', value: c.atk, delta: c.atk - b.atk, suffix: '' },
    { key: 'def', label: 'DEF', value: c.def, delta: c.def - b.def, suffix: '' },
    { key: 'hp', label: 'HP', value: c.hp, delta: c.hp - b.hp, suffix: '' },
    {
      key: 'aspd',
      label: 'ASPD',
      value: Number(c.aspd.toFixed(2)),
      delta: Number((c.aspd - b.aspd).toFixed(2)),
      suffix: '/s',
    },
    { key: 'pen', label: 'PEN', value: c.pen, delta: c.pen - b.pen, suffix: '%' },
    { key: 'evade', label: 'ESQ', value: c.evade, delta: c.evade - b.evade, suffix: '%' },
  ];
  return rows;
}

export function getItemSellPrice(item: GearItem): number {
  const base = RARITY_CONFIG[item.rarity].sellBase;
  return Math.round(base * (1 + item.upgradeLevel * 0.35));
}

export function getForgeUpgradeCost(currentLevel: number): { gold: number; sap: number } {
  const lv = Math.max(0, Math.min(9, currentLevel));
  return {
    gold: 40 + lv * 35,
    sap: 4 + lv * 3,
  };
}

export function getForgeSuccessChance(
  currentLevel: number,
  forgePoints: number,
  profession: ProfessionId
): number {
  const baseChances = [1.0, 0.95, 0.9, 0.82, 0.72, 0.62, 0.52, 0.42, 0.34, 0.25];
  const base = baseChances[Math.max(0, Math.min(9, currentLevel))] ?? 0.25;
  const profBonus = profession === 'blacksmith' ? 0.15 : 0;
  const pityBonus = Math.min(0.45, forgePoints * 0.03);
  return Math.min(1, Number((base + profBonus + pityBonus).toFixed(2)));
}

export interface GearTemplate {
  templateId: string;
  name: string;
  slot: EquipSlot;
  rarity: RarityId;
  handedness?: '1H' | '2H';
  weaponKind?: WeaponKind;
  armorStyle?: ArmorStyle;
  description: string;
  baseStats: GearItem['baseStats'];
  iconKey: string;
}

export const GEAR_TEMPLATES: GearTemplate[] = [
  // Starter & Lootable Weapons
  {
    templateId: 'scimitar_nomad',
    name: 'Cimitarra do Nômade',
    slot: 'weapon',
    rarity: 'common',
    handedness: '1H',
    weaponKind: 'scimitar',
    description: 'Lâmina curva ágil para combates rápidos nas dunas.',
    baseStats: { atk: 38, aspd: 0.25, range: 3.0 },
    iconKey: 'wpn_scimitar',
  },
  {
    templateId: 'flame_blade_sol',
    name: 'Lâmina Solar Ígnea',
    slot: 'weapon',
    rarity: 'epic',
    handedness: '1H',
    weaponKind: 'flameblade',
    description: 'Espada forjada com núcleo solar; incendeia os inimigos.',
    baseStats: { atk: 74, aspd: 0.3, pen: 10, range: 3.2 },
    iconKey: 'wpn_flameblade',
  },
  {
    templateId: 'obsidian_greatsword',
    name: 'Montante Petrificada',
    slot: 'weapon',
    rarity: 'rare',
    handedness: '2H',
    weaponKind: 'greatsword',
    description: 'Arma pesada de 2 mãos. Ocupa o slot secundário para dano massivo.',
    baseStats: { atk: 88, hp: 90, pen: 12, range: 3.5 },
    iconKey: 'wpn_greatsword',
  },
  {
    templateId: 'sap_daggers',
    name: 'Adagas Gêmeas de Seiva',
    slot: 'weapon',
    rarity: 'rare',
    handedness: '1H',
    weaponKind: 'daggers',
    description: 'Velocidade extrema e penetração letal em duelos.',
    baseStats: { atk: 54, aspd: 0.55, pen: 14, evade: 6, range: 2.6 },
    iconKey: 'wpn_daggers',
  },
  {
    templateId: 'desert_bow',
    name: 'Arco Recurvo do Zéfiro',
    slot: 'weapon',
    rarity: 'epic',
    handedness: '2H',
    weaponKind: 'bow',
    description: 'Arco longo de 2 mãos capaz de abater inimigos à distância.',
    baseStats: { atk: 78, aspd: 0.35, pen: 12, range: 7.2 },
    iconKey: 'wpn_bow',
  },
  {
    templateId: 'oasis_staff',
    name: 'Cajado Cristalino do Oásis',
    slot: 'weapon',
    rarity: 'mythic',
    handedness: '2H',
    weaponKind: 'staff',
    description: 'Canalizador mítico de Seiva Viva de alcance estendido.',
    baseStats: { atk: 96, hp: 120, aspd: 0.25, pen: 16, range: 7.5 },
    iconKey: 'wpn_staff',
  },
  {
    templateId: 'titan_axe',
    name: 'Machado do Colosso',
    slot: 'weapon',
    rarity: 'epic',
    handedness: '2H',
    weaponKind: 'axe',
    description: 'Machado duplo de 2 mãos capaz de fender armaduras pesadas.',
    baseStats: { atk: 98, pen: 18, range: 3.4 },
    iconKey: 'wpn_axe',
  },
  // Offhands
  {
    templateId: 'nomad_buckler',
    name: 'Escudo da Caravana',
    slot: 'offhand',
    rarity: 'common',
    description: 'Escudo redondo reforçado com cobre e cristais de seiva.',
    baseStats: { def: 22, hp: 80, evade: 4 },
    iconKey: 'off_buckler',
  },
  {
    templateId: 'sun_aegis',
    name: 'Égide Solar Real',
    slot: 'offhand',
    rarity: 'epic',
    description: 'Escudo cerimonial de ouro que bloqueia golpes pesados.',
    baseStats: { def: 46, hp: 180, evade: 8 },
    iconKey: 'off_sunaegis',
  },
  {
    templateId: 'sap_lantern',
    name: 'Orbe Lanternário de Seiva',
    slot: 'offhand',
    rarity: 'rare',
    description: 'Amplifica energia elemental e velocidade de ataque.',
    baseStats: { atk: 24, def: 18, aspd: 0.22, pen: 8 },
    iconKey: 'off_lantern',
  },
  // Helmets, Chests, Boots (4 classes)
  {
    templateId: 'helm_alchemist',
    name: 'Turbante do Alquimista',
    slot: 'helmet',
    rarity: 'common',
    armorStyle: 'alchemist',
    description: 'Protege contra tempestades de areia e preserva o foco.',
    baseStats: { def: 14, hp: 70, evade: 4 },
    iconKey: 'helm_alchemist',
  },
  {
    templateId: 'helm_sun',
    name: 'Elmo do Campeão Solar',
    slot: 'helmet',
    rarity: 'epic',
    armorStyle: 'sun',
    description: 'Elmo dourado com pluma flamejante de alto prestígio.',
    baseStats: { atk: 18, def: 32, hp: 140 },
    iconKey: 'helm_sun',
  },
  {
    templateId: 'helm_shadow',
    name: 'Capuz das Sombras',
    slot: 'helmet',
    rarity: 'rare',
    armorStyle: 'shadow',
    description: 'Capuz leve que aumenta esquiva e penetração.',
    baseStats: { atk: 14, def: 20, evade: 10, pen: 8 },
    iconKey: 'helm_shadow',
  },
  {
    templateId: 'chest_alchemist',
    name: 'Túnica do Explorador',
    slot: 'chest',
    rarity: 'common',
    armorStyle: 'alchemist',
    description: 'Veste adaptada ao calor do deserto com frascos de seiva.',
    baseStats: { def: 24, hp: 120 },
    iconKey: 'chest_alchemist',
  },
  {
    templateId: 'chest_iron',
    name: 'Couraça Petrificada',
    slot: 'chest',
    rarity: 'rare',
    armorStyle: 'iron',
    description: 'Placas negras resistentes a impactos pesados.',
    baseStats: { def: 48, hp: 220 },
    iconKey: 'chest_iron',
  },
  {
    templateId: 'chest_sun',
    name: 'Armadura Soberana do Sol',
    slot: 'chest',
    rarity: 'mythic',
    armorStyle: 'sun',
    description: 'Armadura lendária dos antigos guardiões dos Obeliscos.',
    baseStats: { atk: 24, def: 66, hp: 310 },
    iconKey: 'chest_sun',
  },
  {
    templateId: 'boots_alchemist',
    name: 'Botas da Caravana',
    slot: 'boots',
    rarity: 'common',
    armorStyle: 'alchemist',
    description: 'Botas firmes para longas jornadas na areia.',
    baseStats: { def: 12, hp: 50, evade: 5 },
    iconKey: 'boots_alchemist',
  },
  {
    templateId: 'boots_shadow',
    name: 'Botas Zéfiro',
    slot: 'boots',
    rarity: 'epic',
    armorStyle: 'shadow',
    description: 'Leves como o vento, ampliam ASPD e esquiva.',
    baseStats: { def: 22, aspd: 0.25, evade: 12 },
    iconKey: 'boots_shadow',
  },
  // Capes
  {
    templateId: 'cape_sun',
    name: 'Manto Real do Sol',
    slot: 'cape',
    rarity: 'epic',
    armorStyle: 'sun',
    description: 'Capa escarlate bordada com o emblema solar.',
    baseStats: { atk: 16, def: 24, hp: 110 },
    iconKey: 'cape_sun',
  },
  {
    templateId: 'cape_shadow',
    name: 'Manto da Tempestade',
    slot: 'cape',
    rarity: 'rare',
    armorStyle: 'shadow',
    description: 'Manto rasgado encantado com ventos de seiva.',
    baseStats: { atk: 12, def: 16, evade: 9, aspd: 0.15 },
    iconKey: 'cape_shadow',
  },
  // Accessories
  {
    templateId: 'amulet_sap',
    name: 'Amuleto de Seiva Pura',
    slot: 'accessory1',
    rarity: 'rare',
    description: 'Cristal pulsante que fortalece a vitalidade.',
    baseStats: { hp: 160, def: 12, pen: 6 },
    iconKey: 'el_water',
  },
  {
    templateId: 'relic_solar_crest',
    name: 'Brasão Solar Antigo',
    slot: 'accessory2',
    rarity: 'epic',
    description: 'Relíquia de ataque solar recuperada de chefes.',
    baseStats: { atk: 30, pen: 10, aspd: 0.18 },
    iconKey: 'react_ember_storm',
  },
];

let uidSeq = 1;
export function instantiateGear(templateId: string, upgradeLevel = 0): GearItem {
  const tpl = GEAR_TEMPLATES.find((t) => t.templateId === templateId) ?? GEAR_TEMPLATES[0];
  uidSeq += 1;
  return {
    uid: `${tpl.templateId}-${Date.now().toString(36)}-${uidSeq}`,
    templateId: tpl.templateId,
    name: tpl.name,
    slot: tpl.slot,
    rarity: tpl.rarity,
    upgradeLevel,
    handedness: tpl.handedness,
    weaponKind: tpl.weaponKind,
    armorStyle: tpl.armorStyle,
    description: tpl.description,
    baseStats: { ...tpl.baseStats },
    affixes: [],
    seals: [null, null],
    iconKey: tpl.iconKey,
  };
}

export function rollLootGear(tier: 'normal' | 'boss' | 'chest'): GearItem {
  const pool =
    tier === 'chest'
      ? GEAR_TEMPLATES.filter((t) => t.rarity === 'epic' || t.rarity === 'mythic' || t.rarity === 'rare')
      : tier === 'boss'
        ? GEAR_TEMPLATES.filter((t) => t.rarity !== 'common')
        : GEAR_TEMPLATES.filter((t) => t.rarity === 'common' || t.rarity === 'rare');
  const picked = pool[Math.floor(Math.random() * pool.length)] ?? GEAR_TEMPLATES[0];
  const bonusLv = tier === 'chest' ? (Math.random() < 0.4 ? 2 : 1) : 0;
  return instantiateGear(picked.templateId, bonusLv);
}
