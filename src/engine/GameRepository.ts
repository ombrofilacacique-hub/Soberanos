import {
  ElementId,
  EquipSlot,
  GearItem,
  MissionProgress,
  MountId,
  ProfessionId,
} from '../data/gameTypes';
import { instantiateGear } from '../data/rpgConfig';

export interface SavedHeroState {
  version: number;
  gold: number;
  sapCrystals: number;
  forgePoints: number;
  relicChests: number;
  potions: number;
  profession: ProfessionId;
  selectedMount: MountId;
  mounted: boolean;
  alchemyCores: [ElementId, ElementId];
  sealStock: Record<ElementId, number>;
  equipped: Record<EquipSlot, GearItem | null>;
  inventory: GearItem[];
  missions: MissionProgress;
  soundMuted: boolean;
  showChatBubbles: boolean;
}

const STORAGE_KEY = 'soberanos_save_v2';

export function createDefaultHeroSave(): SavedHeroState {
  return {
    version: 2,
    gold: 420,
    sapCrystals: 35,
    forgePoints: 0,
    relicChests: 1,
    potions: 12,
    profession: 'none',
    selectedMount: 'fire_drake',
    mounted: false,
    alchemyCores: ['fire', 'wind'],
    sealStock: {
      fire: 2,
      water: 2,
      earth: 2,
      wind: 2,
    },
    equipped: {
      weapon: instantiateGear('scimitar_nomad', 0),
      offhand: instantiateGear('nomad_buckler', 0),
      helmet: instantiateGear('helm_alchemist', 0),
      chest: instantiateGear('chest_alchemist', 0),
      boots: instantiateGear('boots_alchemist', 0),
      cape: null,
      accessory1: instantiateGear('amulet_sap', 0),
      accessory2: null,
    },
    inventory: [
      instantiateGear('flame_blade_sol', 0),
      instantiateGear('obsidian_greatsword', 0),
      instantiateGear('desert_bow', 0),
      instantiateGear('cape_sun', 0),
    ],
    missions: {
      choseProfession: false,
      reactionKills: 0,
      reactionKillsTarget: 3,
      minedSapCount: 0,
      minedSapTarget: 3,
      refinedCargoOnce: false,
      restoredObeliskOnce: false,
    },
    soundMuted: false,
    showChatBubbles: true,
  };
}

export class LocalStorageGameRepository {
  hasSave(): boolean {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEY));
    } catch {
      return false;
    }
  }

  load(): SavedHeroState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultHeroSave();
      const parsed = JSON.parse(raw) as Partial<SavedHeroState>;
      const def = createDefaultHeroSave();
      return {
        ...def,
        ...parsed,
        equipped: { ...def.equipped, ...(parsed.equipped ?? {}) },
        sealStock: { ...def.sealStock, ...(parsed.sealStock ?? {}) },
        missions: { ...def.missions, ...(parsed.missions ?? {}) },
        showChatBubbles: parsed.showChatBubbles ?? true,
      };
    } catch {
      return createDefaultHeroSave();
    }
  }

  save(state: SavedHeroState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota/private mode errors
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}
