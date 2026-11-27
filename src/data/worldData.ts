import { MobEntity, ObeliskState, ResourceNode, WorldInteractable, ZoneInfo } from './gameTypes';

export const WORLD_HALF_SIZE = 120;
export const CARAVAN_RADIUS = 16;
export const GOLDEN_SANDS_RADIUS = 46;
export const OCHRE_DUNES_RADIUS = 84;
export const OASIS_RESTORED_RADIUS = 20;

export function getZoneInfo(x: number, y: number): ZoneInfo {
  const dist = Math.hypot(x, y);
  if (dist <= CARAVAN_RADIUS) {
    return {
      id: 'caravan',
      name: 'Acampamento da Caravana',
      safety: 'safe',
    };
  }
  if (dist <= GOLDEN_SANDS_RADIUS) {
    return {
      id: 'golden_sands',
      name: 'Areias Douradas',
      safety: 'contested',
    };
  }
  if (dist <= OCHRE_DUNES_RADIUS) {
    return {
      id: 'ochre_dunes',
      name: 'Dunas Ocre (PvP)',
      safety: 'pvp',
    };
  }
  return {
    id: 'petrified_outer',
    name: 'Deserto Petrificado (PvP)',
    safety: 'pvp',
  };
}

export function isInsideSafeZone(x: number, y: number): boolean {
  return Math.hypot(x, y) <= CARAVAN_RADIUS;
}

export const CARAVAN_NPCS: WorldInteractable[] = [
  {
    id: 'npc-caravan-master',
    kind: 'caravan_master',
    name: 'Mestre da Caravana',
    title: 'Especializações de Expedição',
    actionLabel: 'Falar com Mestre',
    x: -6.5,
    y: -4.5,
  },
  {
    id: 'npc-relic-smith',
    kind: 'relic_smith',
    name: 'Ferreiro de Relíquias',
    title: 'Forja +0 a +10 & Baús',
    actionLabel: 'Abrir Forja',
    x: 6.5,
    y: -5.0,
  },
  {
    id: 'station-forge-anvil',
    kind: 'forge_station',
    name: 'Bigorna de Forja',
    title: 'Aprimoramento Sem Quebra',
    actionLabel: 'Usar Bigorna',
    x: 9.2,
    y: -2.2,
  },
  {
    id: 'npc-oasis-alchemist',
    kind: 'oasis_alchemist',
    name: 'Alquimista do Oásis',
    title: 'Núcleos Elementais & Poções',
    actionLabel: 'Alquimia & Poções',
    x: -7.5,
    y: 4.5,
  },
];

export function createInitialObelisks(): ObeliskState[] {
  return [
    {
      id: 'north',
      name: 'Obelisco do Norte',
      x: 0,
      y: -58,
      sapDeposited: 0,
      sapRequired: 100,
      restored: false,
      oasisRemainingSec: 0,
    },
    {
      id: 'east',
      name: 'Obelisco do Leste',
      x: 58,
      y: 0,
      sapDeposited: 0,
      sapRequired: 100,
      restored: false,
      oasisRemainingSec: 0,
    },
    {
      id: 'south',
      name: 'Obelisco do Sul',
      x: 0,
      y: 58,
      sapDeposited: 0,
      sapRequired: 100,
      restored: false,
      oasisRemainingSec: 0,
    },
    {
      id: 'west',
      name: 'Obelisco do Oeste',
      x: -58,
      y: 0,
      sapDeposited: 0,
      sapRequired: 100,
      restored: false,
      oasisRemainingSec: 0,
    },
  ];
}

export function obeliskToInteractable(ob: ObeliskState): WorldInteractable {
  return {
    id: `obelisk-${ob.id}`,
    kind: 'obelisk',
    obeliskId: ob.id,
    name: ob.name,
    title: ob.restored ? 'Oásis Restaurado' : `Seiva ${ob.sapDeposited}/${ob.sapRequired}`,
    actionLabel: ob.restored ? 'Ver Oásis' : 'Canalizar Seiva',
    x: ob.x,
    y: ob.y,
  };
}

export function createWorldMobs(): MobEntity[] {
  const specs: {
    id: string;
    kind: MobEntity['kind'];
    name: string;
    x: number;
    y: number;
    hp: number;
    atk: number;
    def: number;
    speed: number;
    aggroRange: number;
    attackRange: number;
  }[] = [
    // Inner Golden Sands ring (approachable mobs near Caravan edge)
    { id: 'mob-1', kind: 'scarab', name: 'Escaravelho de Seiva', x: 22, y: 6, hp: 110, atk: 14, def: 6, speed: 3.1, aggroRange: 9, attackRange: 1.9 },
    { id: 'mob-2', kind: 'scarab', name: 'Escaravelho de Seiva', x: -23, y: 8, hp: 110, atk: 14, def: 6, speed: 3.1, aggroRange: 9, attackRange: 1.9 },
    { id: 'mob-3', kind: 'scarab', name: 'Escaravelho de Seiva', x: 8, y: 24, hp: 120, atk: 15, def: 7, speed: 3.2, aggroRange: 9, attackRange: 1.9 },
    { id: 'mob-4', kind: 'scarab', name: 'Escaravelho de Seiva', x: -8, y: -25, hp: 120, atk: 15, def: 7, speed: 3.2, aggroRange: 9, attackRange: 1.9 },
    { id: 'mob-5', kind: 'jackal', name: 'Chacal das Brasas', x: 30, y: -18, hp: 175, atk: 24, def: 10, speed: 4.5, aggroRange: 11, attackRange: 2.0 },
    { id: 'mob-6', kind: 'jackal', name: 'Chacal das Brasas', x: -31, y: -19, hp: 175, atk: 24, def: 10, speed: 4.5, aggroRange: 11, attackRange: 2.0 },
    { id: 'mob-7', kind: 'jackal', name: 'Chacal das Brasas', x: 28, y: 26, hp: 185, atk: 25, def: 10, speed: 4.5, aggroRange: 11, attackRange: 2.0 },
    { id: 'mob-8', kind: 'golem', name: 'Golem de Arenito', x: -29, y: 30, hp: 260, atk: 28, def: 20, speed: 2.2, aggroRange: 9, attackRange: 2.3 },

    // Mid Ochre Dunes (PvP / Obelisk approaches)
    { id: 'mob-9', kind: 'golem', name: 'Golem de Arenito', x: 48, y: 12, hp: 310, atk: 32, def: 24, speed: 2.3, aggroRange: 10, attackRange: 2.4 },
    { id: 'mob-10', kind: 'golem', name: 'Golem de Arenito', x: -49, y: -12, hp: 310, atk: 32, def: 24, speed: 2.3, aggroRange: 10, attackRange: 2.4 },
    { id: 'mob-11', kind: 'wraith', name: 'Espectro da Duna', x: 14, y: -48, hp: 240, atk: 36, def: 14, speed: 3.8, aggroRange: 13, attackRange: 5.5 },
    { id: 'mob-12', kind: 'wraith', name: 'Espectro da Duna', x: -16, y: 50, hp: 240, atk: 36, def: 14, speed: 3.8, aggroRange: 13, attackRange: 5.5 },
    { id: 'mob-13', kind: 'jackal', name: 'Chacal Alfa das Brasas', x: 52, y: -38, hp: 255, atk: 34, def: 14, speed: 4.7, aggroRange: 12, attackRange: 2.1 },
    { id: 'mob-14', kind: 'wraith', name: 'Espectro da Duna', x: -52, y: 38, hp: 255, atk: 38, def: 15, speed: 3.9, aggroRange: 13, attackRange: 5.5 },

    // Outer Petrified Desert
    { id: 'mob-15', kind: 'golem', name: 'Guardião Petrificado', x: 75, y: 24, hp: 420, atk: 44, def: 30, speed: 2.4, aggroRange: 11, attackRange: 2.5 },
    { id: 'mob-16', kind: 'wraith', name: 'Djinn da Tempestade', x: -78, y: -22, hp: 360, atk: 48, def: 20, speed: 4.0, aggroRange: 14, attackRange: 6.0 },
    { id: 'mob-17', kind: 'jackal', name: 'Predador de Obsidiana', x: 24, y: 78, hp: 340, atk: 45, def: 18, speed: 4.9, aggroRange: 12, attackRange: 2.2 },
    { id: 'mob-18', kind: 'golem', name: 'Colosso Menor', x: -24, y: -80, hp: 440, atk: 46, def: 32, speed: 2.4, aggroRange: 11, attackRange: 2.5 },
  ];

  return specs.map((s) => ({
    ...s,
    spawnX: s.x,
    spawnY: s.y,
    maxHp: s.hp,
    alive: true,
    respawnAt: 0,
    isBoss: false,
    dir: 1,
    attackCooldown: 0,
    telegraphTimer: 0,
    telegraphDuration: 0.45,
    hitFlashUntil: 0,
    deathStartedAt: 0,
    vx: 0,
    vy: 0,
  }));
}

export function createResourceNodes(): ResourceNode[] {
  const nodes: Omit<ResourceNode, 'maxHp' | 'respawnAt'>[] = [
    { id: 'res-1', kind: 'sap_vein', x: 18, y: -11, hp: 60, tier: 1 },
    { id: 'res-2', kind: 'sap_vein', x: -19, y: 12, hp: 60, tier: 1 },
    { id: 'res-3', kind: 'gold_vein', x: 14, y: 20, hp: 75, tier: 1 },
    { id: 'res-4', kind: 'sap_vein', x: -14, y: -21, hp: 60, tier: 1 },
    { id: 'res-5', kind: 'gold_vein', x: 35, y: 14, hp: 95, tier: 2 },
    { id: 'res-6', kind: 'sap_vein', x: -35, y: -15, hp: 90, tier: 2 },
    { id: 'res-7', kind: 'crystal_cluster', x: 42, y: -30, hp: 130, tier: 3 },
    { id: 'res-8', kind: 'crystal_cluster', x: -42, y: 31, hp: 130, tier: 3 },
    { id: 'res-9', kind: 'gold_vein', x: 6, y: -44, hp: 100, tier: 2 },
    { id: 'res-10', kind: 'crystal_cluster', x: -6, y: 45, hp: 130, tier: 3 },
    { id: 'res-11', kind: 'crystal_cluster', x: 66, y: -12, hp: 150, tier: 3 },
    { id: 'res-12', kind: 'gold_vein', x: -68, y: 15, hp: 120, tier: 2 },
  ];
  return nodes.map((n) => ({
    ...n,
    maxHp: n.hp,
    respawnAt: 0,
  }));
}
