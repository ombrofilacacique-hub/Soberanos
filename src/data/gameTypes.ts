export type GamePhase = 'title' | 'playing' | 'paused';
export type JoystickMode = 'free' | 'fixed';
export type AutoMode = 'off' | 'hunt' | 'mine';

export type ElementId = 'fire' | 'water' | 'earth' | 'wind';
export type ReactionId = 'ember_storm' | 'petrifying_mud' | 'magma_armor' | 'mist_step';

export type EquipSlot =
  | 'weapon'
  | 'offhand'
  | 'helmet'
  | 'chest'
  | 'boots'
  | 'cape'
  | 'accessory1'
  | 'accessory2';

export type RarityId = 'common' | 'rare' | 'epic' | 'mythic';
export type Handedness = '1H' | '2H';
export type WeaponKind = 'scimitar' | 'greatsword' | 'flameblade' | 'daggers' | 'bow' | 'staff' | 'axe' | 'spear' | 'mace';
export type ArmorStyle = 'iron' | 'sun' | 'shadow' | 'alchemist';

export type AffixId =
  | 'solar_edge'
  | 'sand_vampirism'
  | 'oasis_bastion'
  | 'duelist_execution'
  | 'storm_haste';

export type MountId =
  | 'fire_drake'
  | 'water_leviathan'
  | 'wind_griffin'
  | 'earth_scorpion'
  | 'mythic_dragon';

export type ProfessionId = 'none' | 'miner' | 'blacksmith' | 'boss_hunter';
export type ObeliskId = 'north' | 'east' | 'south' | 'west';
export type ZoneSafety = 'safe' | 'contested' | 'pvp';
export type WeatherKind = 'clear' | 'sandstorm' | 'eclipse';

export interface GearBaseStats {
  atk?: number;
  def?: number;
  hp?: number;
  aspd?: number;
  pen?: number;
  evade?: number;
  range?: number;
}

export interface GearItem {
  uid: string;
  templateId: string;
  name: string;
  slot: EquipSlot;
  rarity: RarityId;
  upgradeLevel: number;
  handedness?: Handedness;
  weaponKind?: WeaponKind;
  armorStyle?: ArmorStyle;
  description: string;
  baseStats: GearBaseStats;
  affixes: AffixId[];
  seals: (ElementId | null)[];
  iconKey: string;
}

export interface ComputedStats {
  pow: number;
  atk: number;
  def: number;
  hp: number;
  maxHp: number;
  aspd: number;
  pen: number;
  evade: number;
  range: number;
  moveSpeed: number;
  offhandLockedBy2H: boolean;
}

export interface WeaponSkillDef {
  id: string;
  name: string;
  shortName: string;
  color: string;
  accent: string;
  description: string;
  cooldownSec: number;
  damageMult: number;
  rangeBonus: number;
  aoeRadius: number;
  dashDist?: number;
  shieldSec?: number;
}

export interface WeaponSkillSlot {
  def: WeaponSkillDef;
  cooldownRemaining: number;
  cooldownTotal: number;
}

export interface WorldInteractable {
  id: string;
  kind: 'caravan_master' | 'relic_smith' | 'forge_station' | 'oasis_alchemist' | 'obelisk';
  obeliskId?: ObeliskId;
  name: string;
  title: string;
  actionLabel: string;
  x: number;
  y: number;
}

export interface ObeliskState {
  id: ObeliskId;
  name: string;
  x: number;
  y: number;
  sapDeposited: number;
  sapRequired: number;
  restored: boolean;
  oasisRemainingSec: number;
}

export interface ActiveBossHud {
  id: string;
  name: string;
  obeliskId: ObeliskId;
  hp: number;
  maxHp: number;
}

export interface ZoneInfo {
  id: 'caravan' | 'golden_sands' | 'ochre_dunes' | 'petrified_outer';
  name: string;
  safety: ZoneSafety;
}

export interface MissionProgress {
  choseProfession: boolean;
  reactionKills: number;
  reactionKillsTarget: number;
  minedSapCount: number;
  minedSapTarget: number;
  refinedCargoOnce: boolean;
  restoredObeliskOnce: boolean;
}

export interface ExpeditionCargo {
  gold: number;
  sapCrystals: number;
  relicChests: number;
  comboCount: number;
}

export interface WeatherState {
  kind: WeatherKind;
  secondsRemaining: number;
}

export interface CoopHudState {
  connected: boolean;
  connecting: boolean;
  isHost: boolean;
  onlineCount: number;
  roomId: string;
  playerName: string;
  localId: string;
  error: string | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
  isLocal: boolean;
  pvpEnabled: boolean;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: number; // 1 right, -1 left
  hp: number;
  maxHp: number;
  pow: number;
  atk: number;
  def: number;
  pen: number;
  evade: number;
  pvpEnabled: boolean;
  mounted: boolean;
  selectedMount: MountId;
  armorStyle: ArmorStyle;
  capeStyle: ArmorStyle | null;
  weaponKind: WeaponKind | null;
  hasOffhand: boolean;
  actionState: 'idle' | 'walk' | 'attack' | 'mine';
  attackAnimUntil: number;
  lastUpdated: number;
  bubbleText?: string;
  bubbleExpiresAt?: number;
}

export type MobKind = 'scarab' | 'golem' | 'jackal' | 'wraith' | 'boss_titan' | 'boss_wyrm';

export interface MobEntity {
  id: string;
  kind: MobKind;
  name: string;
  x: number;
  y: number;
  spawnX: number;
  spawnY: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  aggroRange: number;
  attackRange: number;
  alive: boolean;
  respawnAt: number;
  isBoss: boolean;
  obeliskId?: ObeliskId;
  dir: number;
  attackCooldown: number;
  telegraphTimer: number;
  telegraphDuration: number;
  hitFlashUntil: number;
  deathStartedAt: number;
  vx: number;
  vy: number;
}

export interface ResourceNode {
  id: string;
  kind: 'sap_vein' | 'gold_vein' | 'crystal_cluster';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  respawnAt: number;
  tier: 1 | 2 | 3;
}

export interface HudSnapshot {
  phase: GamePhase;
  stats: ComputedStats;
  cargo: ExpeditionCargo;
  weather: WeatherState;
  missions: MissionProgress;
  equipped: Record<EquipSlot, GearItem | null>;
  inventory: GearItem[];
  alchemyCores: [ElementId, ElementId];
  selectedMount: MountId;
  mounted: boolean;
  gold: number;
  sapCrystals: number;
  forgePoints: number;
  relicChests: number;
  potions: number;
  sealStock: Record<ElementId, number>;
  icons: Record<string, string>;
  heroPortraitUrl: string | null;
  activeReaction: ReactionId;
  profession: ProfessionId;
  obelisks: ObeliskState[];
  activeBoss: ActiveBossHud | null;
  autoWalkTarget: { x: number; y: number } | null;
  x: number;
  y: number;
  zone: ZoneInfo;
  pvpEnabled: boolean;
  canPvpHere: boolean;
  autoMode: AutoMode;
  soundMuted: boolean;
  toastMessage: string | null;
  nearestInteractable: WorldInteractable | null;
  weaponSkills: WeaponSkillSlot[];
  coop: CoopHudState;
  chatMessages: ChatMessage[];
  showChatBubbles: boolean;
  assetsReady: boolean;
  assetsLoadedCount: number;
  assetsTotalCount: number;
}
