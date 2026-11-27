import {
  ActiveBossHud,
  ArmorStyle,
  AutoMode,
  ChatMessage,
  CoopHudState,
  ElementId,
  EquipSlot,
  ExpeditionCargo,
  GamePhase,
  GearItem,
  HudSnapshot,
  MissionProgress,
  MobEntity,
  MountId,
  ObeliskId,
  ObeliskState,
  ProfessionId,
  RemotePlayerState,
  ResourceNode,
  WeatherState,
  WorldInteractable,
} from '../data/gameTypes';
import {
  ALCHEMY_REACTIONS,
  AWAKENED_AFFIXES,
  ELEMENTS,
  MOUNTS,
  computeHeroStats,
  getForgeSuccessChance,
  getForgeUpgradeCost,
  getItemSellPrice,
  getWeaponSkillsForWeapon,
  instantiateGear,
  resolveAlchemyReaction,
  rollLootGear,
} from '../data/rpgConfig';
import {
  CARAVAN_NPCS,
  CARAVAN_RADIUS,
  OASIS_RESTORED_RADIUS,
  WORLD_HALF_SIZE,
  createInitialObelisks,
  createResourceNodes,
  createWorldMobs,
  getZoneInfo,
  isInsideSafeZone,
  obeliskToInteractable,
} from '../data/worldData';
import { AssetManager } from '../renderer/AssetManager';
import {
  FloatingText,
  Particle,
  ProjectileEffect,
  SlashEffect,
  WorldRenderer,
} from '../renderer/WorldRenderer';
import { LocalStorageGameRepository, SavedHeroState } from './GameRepository';
import { SoundSynth } from './SoundSynth';
import {
  ServerMobState,
  applyDamageToMob,
  computeMitigatedDamage,
  reconcileRoomMobs,
} from './gameLogic';

const PIXELS_PER_UNIT = 36;
const CHAT_BUBBLE_DURATION_MS = 5500;

export class SovereignEngine {
  private repo = new LocalStorageGameRepository();
  private assets = new AssetManager();
  private renderer = new WorldRenderer(this.assets);
  private sound = new SoundSynth();

  private canvas: HTMLCanvasElement | null = null;
  private rafId = 0;
  private lastFrameMs = 0;
  private lastHudEmitMs = 0;
  private hudDirty = true;

  private phase: GamePhase = 'title';
  private hitstopTimer = 0;
  private trauma = 0;

  // Player state
  private save: SavedHeroState;
  private x = 0;
  private y = 3;
  private dir = 1;
  private hp = 500;
  private pvpEnabled = false;
  private autoMode: AutoMode = 'off';
  private autoWalkTarget: { x: number; y: number } | null = null;
  private healSeq = 1;

  private cargo: ExpeditionCargo = {
    gold: 0,
    sapCrystals: 0,
    relicChests: 0,
    comboCount: 0,
  };
  private weather: WeatherState = {
    kind: 'clear',
    secondsRemaining: 120,
  };

  private obelisks: ObeliskState[] = createInitialObelisks();
  private mobs: MobEntity[] = createWorldMobs();
  private resources: ResourceNode[] = createResourceNodes();

  // Camera
  private cameraX = 0;
  private cameraY = 3;
  private zoom = 1.05;
  private mobileMode = false;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private attackHeld = false;
  private basicCooldown = 0;
  private skillCooldowns: [number, number, number] = [0, 0, 0];
  private attackAnimUntil = 0;
  private miningAnimUntil = 0;
  private shieldUntil = 0;
  private hitFlashUntil = 0;

  // Toast
  private toastMessage: string | null = null;
  private toastUntil = 0;

  // Chat & Overhead Bubble
  private chatMessages: ChatMessage[] = [];
  private localBubbleText: string | undefined;
  private localBubbleExpiresAt = 0;
  private localChatSeq = 1;

  // Multiplayer WebSocket
  private ws: WebSocket | null = null;
  private remotePlayers = new Map<string, RemotePlayerState>();
  private lastSyncSentMs = 0;
  private coop: CoopHudState = {
    connected: false,
    connecting: false,
    isHost: false,
    onlineCount: 1,
    roomId: 'main',
    playerName: 'Soberano',
    localId: 'local',
    error: null,
  };

  // Pooled FX ring buffers
  private particles: Particle[] = Array.from({ length: 140 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    color: '#ffe073',
    life: 0,
    maxLife: 1,
  }));
  private particleIdx = 0;

  private floatingTexts: FloatingText[] = Array.from({ length: 48 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: -1.5,
    text: '',
    color: '#ffffff',
    scale: 1,
    life: 0,
    maxLife: 1,
  }));
  private floatIdx = 0;

  private slashes: SlashEffect[] = Array.from({ length: 24 }, () => ({
    active: false,
    x: 0,
    y: 0,
    angle: 0,
    radius: 2,
    color: '#ffe073',
    life: 0,
    maxLife: 0.2,
  }));
  private slashIdx = 0;

  private projectiles: ProjectileEffect[] = Array.from({ length: 32 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    color: '#3ee6d0',
    life: 0,
    isEnemy: false,
  }));
  private projIdx = 0;

  constructor(
    private onSnapshot: (snap: HudSnapshot) => void,
    private onInteractNpc: (entity: WorldInteractable) => void
  ) {
    this.save = this.repo.load();
    this.sound.muted = this.save.soundMuted;
    const st = this.computeStats();
    this.hp = st.maxHp;
  }

  private loopYieldTimer: ReturnType<typeof setTimeout> | null = null;
  private unmounted = false;

  mount(canvas: HTMLCanvasElement): void {
    this.unmounted = false;
    this.canvas = canvas;
    this.resizeCanvas();
    void this.assets.loadAll(() => {
      this.hudDirty = true;
      this.emitSnapshot();
    });
    this.lastFrameMs = performance.now();
    this.emitSnapshot();
    const loop = (now: number) => {
      if (this.unmounted) return;
      const rawDt = (now - this.lastFrameMs) / 1000;
      this.lastFrameMs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      const t0 = performance.now();
      this.tick(dt, now);
      const cost = performance.now() - t0;
      if (cost > 24) {
        this.loopYieldTimer = setTimeout(() => {
          if (!this.unmounted) this.rafId = requestAnimationFrame(loop);
        }, 16);
      } else {
        this.rafId = requestAnimationFrame(loop);
      }
    };
    this.rafId = requestAnimationFrame(loop);
  }

  unmount(): void {
    this.unmounted = true;
    cancelAnimationFrame(this.rafId);
    if (this.loopYieldTimer !== null) {
      clearTimeout(this.loopYieldTimer);
      this.loopYieldTimer = null;
    }
    void this.disconnectCoop();
  }

  resizeCanvas(): void {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round(rect.width * dpr));
    const h = Math.max(240, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  setMobileMode(mobile: boolean): void {
    this.mobileMode = mobile;
    this.resizeCanvas();
  }

  getPhase(): GamePhase {
    return this.phase;
  }

  setPhase(next: GamePhase, resumeOnly = false): void {
    this.phase = next;
    if (typeof document !== 'undefined') {
      document.body.dataset.state = next;
      if (next === 'playing' && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
    if (next === 'playing' && !resumeOnly) {
      this.clearInputs();
    }
    this.hudDirty = true;
    this.emitSnapshot();
  }

  clearInputs(): void {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.attackHeld = false;
  }

  setKeyState(key: string, down: boolean): void {
    if (down) this.keys.add(key);
    else this.keys.delete(key);
  }

  setJoystick(dx: number, dy: number): void {
    this.joyX = Math.max(-1, Math.min(1, dx));
    this.joyY = Math.max(-1, Math.min(1, dy));
    if (Math.hypot(dx, dy) > 0.15) {
      this.autoWalkTarget = null;
    }
  }

  setAttackHeld(held: boolean): void {
    this.attackHeld = held;
    if (held && this.phase === 'playing') {
      this.tryBasicAttack();
    }
  }

  adjustCameraZoom(delta: number): void {
    this.zoom = Math.max(0.7, Math.min(1.65, Number((this.zoom + delta).toFixed(2))));
  }

  handleCanvasClick(clientX: number, clientY: number, pointerType: string): void {
    if (!this.canvas || this.phase !== 'playing') return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / Math.max(1, rect.width);
    const sx = (clientX - rect.left) * dpr;
    const sy = (clientY - rect.top) * dpr;
    const scale = PIXELS_PER_UNIT * this.zoom;
    const wx = this.cameraX + (sx - this.canvas.width / 2) / scale;
    const wy = this.cameraY + (sy - this.canvas.height / 2) / scale;

    // Check if clicked near an enemy -> attack / move to it
    const clickedMob = this.mobs.find((m) => m.alive && Math.hypot(m.x - wx, m.y - wy) < 1.8);
    if (clickedMob) {
      this.dir = clickedMob.x >= this.x ? 1 : -1;
      const dist = Math.hypot(clickedMob.x - this.x, clickedMob.y - this.y);
      if (dist <= this.computeStats().range + 0.6) {
        this.tryBasicAttack();
      } else {
        this.autoWalkTarget = { x: clickedMob.x, y: clickedMob.y };
      }
      return;
    }

    // Check if clicked near a remote player when PK active
    if (this.pvpEnabled && !isInsideSafeZone(this.x, this.y)) {
      const clickedPlayer = Array.from(this.remotePlayers.values()).find(
        (p) => p.hp > 0 && Math.hypot(p.x - wx, p.y - wy) < 1.8
      );
      if (clickedPlayer) {
        this.dir = clickedPlayer.x >= this.x ? 1 : -1;
        const dist = Math.hypot(clickedPlayer.x - this.x, clickedPlayer.y - this.y);
        if (dist <= this.computeStats().range + 0.6) {
          this.tryBasicAttack();
        } else {
          this.autoWalkTarget = { x: clickedPlayer.x, y: clickedPlayer.y };
        }
        return;
      }
    }

    // Check if clicked near NPC/Obelisk
    const interactable = this.getAllInteractables().find((i) => Math.hypot(i.x - wx, i.y - wy) < 2.2);
    if (interactable) {
      if (Math.hypot(interactable.x - this.x, interactable.y - this.y) <= 3.6) {
        this.onInteractNpc(interactable);
      } else {
        this.autoWalkTarget = { x: interactable.x, y: interactable.y + 1.5 };
      }
      return;
    }

    if (pointerType === 'mouse') {
      this.autoWalkTarget = {
        x: Math.max(-WORLD_HALF_SIZE + 2, Math.min(WORLD_HALF_SIZE - 2, wx)),
        y: Math.max(-WORLD_HALF_SIZE + 2, Math.min(WORLD_HALF_SIZE - 2, wy)),
      };
    }
  }

  setWalkDestination(tx: number, ty: number): void {
    this.autoWalkTarget = {
      x: Math.max(-WORLD_HALF_SIZE + 2, Math.min(WORLD_HALF_SIZE - 2, tx)),
      y: Math.max(-WORLD_HALF_SIZE + 2, Math.min(WORLD_HALF_SIZE - 2, ty)),
    };
    this.autoMode = 'off';
    this.hudDirty = true;
  }

  teleportToCaravan(): void {
    this.x = 0;
    this.y = 3;
    this.autoWalkTarget = null;
    this.pvpEnabled = false;
    this.refineCargoIfAny();
    this.showToast('Retornou à Caravana Segura!');
    this.healSeq += 1;
    const st = this.computeStats();
    this.hp = st.maxHp;
    this.sendSyncNow();
    this.hudDirty = true;
  }

  togglePvpMode(): void {
    if (isInsideSafeZone(this.x, this.y)) {
      this.pvpEnabled = false;
      this.showToast('Saia da Caravana Segura para ativar o modo PK!');
      this.hudDirty = true;
      return;
    }
    this.pvpEnabled = !this.pvpEnabled;
    this.showToast(
      this.pvpEnabled
        ? 'MODO PK ATIVO! Ataque outros jogadores fora da cidade.'
        : 'Modo PK desativado.'
    );
    this.sendSyncNow();
    this.hudDirty = true;
  }

  cycleAutoMode(): void {
    this.autoMode = this.autoMode === 'off' ? 'hunt' : this.autoMode === 'hunt' ? 'mine' : 'off';
    this.autoWalkTarget = null;
    this.showToast(
      this.autoMode === 'hunt'
        ? 'Modo Auto-Caça ativado!'
        : this.autoMode === 'mine'
          ? 'Modo Auto-Mineração ativado!'
          : 'Modo Automático desativado.'
    );
    this.hudDirty = true;
  }

  toggleMount(): void {
    this.save.mounted = !this.save.mounted;
    this.repo.save(this.save);
    this.sound.playPickup();
    this.spawnBurst(this.x, this.y, MOUNTS[this.save.selectedMount].particleColor, 10);
    this.sendSyncNow();
    this.hudDirty = true;
  }

  selectMount(mountId: MountId): void {
    this.save.selectedMount = mountId;
    this.save.mounted = true;
    this.repo.save(this.save);
    this.sound.playPickup();
    this.spawnBurst(this.x, this.y, MOUNTS[mountId].particleColor, 14);
    this.sendSyncNow();
    this.hudDirty = true;
  }

  usePotion(): void {
    const st = this.computeStats();
    if (this.save.potions <= 0 || this.hp >= st.maxHp) return;
    this.save.potions -= 1;
    const heal = Math.round(st.maxHp * 0.42);
    this.hp = Math.min(st.maxHp, this.hp + heal);
    this.healSeq += 1;
    this.repo.save(this.save);
    this.sound.playHeal();
    this.spawnFloatingText(this.x, this.y - 1.2, `+${heal} HP`, '#6ef08c', 1.1);
    this.spawnBurst(this.x, this.y, '#6ef08c', 10);
    this.sendSyncNow();
    this.hudDirty = true;
  }

  interactNearest(): void {
    const nearest = this.getNearestInteractable();
    if (nearest) {
      this.onInteractNpc(nearest);
    }
  }

  toggleMute(): void {
    this.save.soundMuted = !this.save.soundMuted;
    this.sound.muted = this.save.soundMuted;
    this.repo.save(this.save);
    this.hudDirty = true;
  }

  // ==================== CHAT & OVERHEAD BUBBLES ====================

  toggleChatBubbles(): void {
    this.save.showChatBubbles = !this.save.showChatBubbles;
    this.repo.save(this.save);
    this.showToast(
      this.save.showChatBubbles
        ? 'Balões de conversa acima da cabeça: ATIVADOS'
        : 'Balões de conversa acima da cabeça: OCULTOS'
    );
    this.hudDirty = true;
  }

  sendChatMessage(text: string): void {
    const trimmed = text.trim().slice(0, 90);
    if (!trimmed) return;
    const now = Date.now();

    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.coop.connected) {
      this.ws.send(JSON.stringify({ type: 'chat:send', text: trimmed }));
      // Show overhead bubble immediately for snappy feedback
      this.localBubbleText = trimmed;
      this.localBubbleExpiresAt = now + CHAT_BUBBLE_DURATION_MS;
      this.sound.playChat();
      this.hudDirty = true;
      return;
    }

    // Local / Offline Chat + Overhead Speech Bubble
    const msg: ChatMessage = {
      id: `local-${now.toString(36)}-${this.localChatSeq++}`,
      senderId: this.coop.localId,
      senderName: this.coop.playerName || 'Soberano',
      text: trimmed,
      ts: now,
      isLocal: true,
      pvpEnabled: this.pvpEnabled,
    };
    this.chatMessages = [...this.chatMessages.slice(-59), msg];
    this.localBubbleText = trimmed;
    this.localBubbleExpiresAt = now + CHAT_BUBBLE_DURATION_MS;
    this.sound.playChat();
    this.hudDirty = true;
  }

  // ==================== INVENTORY / FORGE / ALCHEMY / NPCS ====================

  equipItem(uid: string): void {
    const idx = this.save.inventory.findIndex((i) => i.uid === uid);
    if (idx === -1) return;
    const item = this.save.inventory[idx];
    const current = this.save.equipped[item.slot];
    this.save.inventory.splice(idx, 1);
    if (current) this.save.inventory.push(current);
    this.save.equipped[item.slot] = item;

    if (item.slot === 'weapon' && item.handedness === '2H' && this.save.equipped.offhand) {
      this.save.inventory.push(this.save.equipped.offhand);
      this.save.equipped.offhand = null;
    }
    this.repo.save(this.save);
    this.sound.playPickup();
    this.sendSyncNow();
    this.hudDirty = true;
  }

  unequipSlot(slot: EquipSlot): void {
    const item = this.save.equipped[slot];
    if (!item) return;
    this.save.equipped[slot] = null;
    this.save.inventory.push(item);
    this.repo.save(this.save);
    this.sendSyncNow();
    this.hudDirty = true;
  }

  sellInventoryItem(uid: string): void {
    const idx = this.save.inventory.findIndex((i) => i.uid === uid);
    if (idx === -1) return;
    const item = this.save.inventory[idx];
    const price = getItemSellPrice(item);
    this.save.inventory.splice(idx, 1);
    this.save.gold += price;
    this.repo.save(this.save);
    this.sound.playPickup();
    this.showToast(`Vendido ${item.name} por +${price} Ouro!`);
    this.hudDirty = true;
  }

  forgeItem(uid: string): { succeeded: boolean; message: string } {
    const item = this.findGearByUid(uid);
    if (!item) return { succeeded: false, message: 'Item não encontrado.' };
    if (item.upgradeLevel >= 10) return { succeeded: false, message: 'Já está no nível máximo +10.' };

    const cost = getForgeUpgradeCost(item.upgradeLevel);
    if (this.save.gold < cost.gold || this.save.sapCrystals < cost.sap) {
      return { succeeded: false, message: 'Ouro ou Seiva insuficientes.' };
    }

    this.save.gold -= cost.gold;
    this.save.sapCrystals -= cost.sap;

    const chance = getForgeSuccessChance(
      item.upgradeLevel,
      this.save.forgePoints,
      this.save.profession
    );
    const ok = Math.random() <= chance;

    if (ok) {
      item.upgradeLevel += 1;
      this.save.forgePoints = 0;
      if (item.upgradeLevel === 5 && item.affixes.length < 1) {
        const pool = Object.keys(AWAKENED_AFFIXES) as (keyof typeof AWAKENED_AFFIXES)[];
        item.affixes.push(pool[Math.floor(Math.random() * pool.length)]);
      } else if (item.upgradeLevel === 10 && item.affixes.length < 2) {
        const pool = (Object.keys(AWAKENED_AFFIXES) as (keyof typeof AWAKENED_AFFIXES)[]).filter(
          (a) => !item.affixes.includes(a)
        );
        item.affixes.push(pool[Math.floor(Math.random() * pool.length)] ?? 'solar_edge');
      }
      this.repo.save(this.save);
      this.sound.playForge(true);
      this.sendSyncNow();
      this.hudDirty = true;
      return {
        succeeded: true,
        message: `Sucesso! ${item.name} aprimorado para +${item.upgradeLevel}!`,
      };
    }

    this.save.forgePoints += this.save.profession === 'blacksmith' ? 3 : 1;
    this.repo.save(this.save);
    this.sound.playForge(false);
    this.hudDirty = true;
    return {
      succeeded: false,
      message: `A forja falhou, mas o item está intacto! (+Pontos de Forja)`,
    };
  }

  setAlchemyCores(a: ElementId, b: ElementId): void {
    this.save.alchemyCores = [a, b];
    this.repo.save(this.save);
    const rid = resolveAlchemyReaction(a, b);
    this.showToast(`Reação ativa: ${ALCHEMY_REACTIONS[rid].name}`);
    this.hudDirty = true;
  }

  socketSeal(uid: string, slotIdx: number, el: ElementId): void {
    const item = this.findGearByUid(uid);
    if (!item || slotIdx < 0 || slotIdx >= item.seals.length) return;
    if ((this.save.sealStock[el] ?? 0) <= 0) {
      this.showToast(`Sem ${ELEMENTS[el].sealLabel} no estoque.`);
      return;
    }
    const prev = item.seals[slotIdx];
    if (prev) this.save.sealStock[prev] = (this.save.sealStock[prev] ?? 0) + 1;
    this.save.sealStock[el] -= 1;
    item.seals[slotIdx] = el;
    this.repo.save(this.save);
    this.sound.playPickup();
    this.hudDirty = true;
  }

  openRelicChest(): GearItem | null {
    if (this.save.relicChests <= 0) return null;
    this.save.relicChests -= 1;
    const item = rollLootGear('chest');
    this.save.inventory.push(item);
    this.repo.save(this.save);
    this.sound.playForge(true);
    this.hudDirty = true;
    return item;
  }

  chooseProfession(p: Exclude<ProfessionId, 'none'>): void {
    this.save.profession = p;
    this.save.missions.choseProfession = true;
    this.repo.save(this.save);
    this.sound.playPickup();
    this.hudDirty = true;
  }

  brewPotionFromSap(): boolean {
    if (this.save.sapCrystals < 4) return false;
    this.save.sapCrystals -= 4;
    this.save.potions += 3;
    this.repo.save(this.save);
    this.sound.playHeal();
    this.hudDirty = true;
    return true;
  }

  depositSapToObelisk(obId: ObeliskId, amount: number): { deposited: number; justRestored: boolean } {
    const ob = this.obelisks.find((o) => o.id === obId);
    if (!ob || ob.restored) return { deposited: 0, justRestored: false };

    const totalAvail = this.save.sapCrystals + this.cargo.sapCrystals;
    const needed = Math.max(0, ob.sapRequired - ob.sapDeposited);
    const toSpend = Math.min(amount, totalAvail, needed);
    if (toSpend <= 0) return { deposited: 0, justRestored: false };

    let rem = toSpend;
    const fromCargo = Math.min(rem, this.cargo.sapCrystals);
    this.cargo.sapCrystals -= fromCargo;
    rem -= fromCargo;
    this.save.sapCrystals -= rem;

    ob.sapDeposited += toSpend;
    let justRestored = false;
    if (ob.sapDeposited >= ob.sapRequired) {
      ob.restored = true;
      ob.oasisRemainingSec = 180;
      justRestored = true;
      this.save.missions.restoredObeliskOnce = true;
      this.spawnBossForObelisk(ob);
      this.showToast(`${ob.name} restaurado! Chefe Mundial despertou!`);
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.coop.connected) {
      this.ws.send(JSON.stringify({ type: 'obelisk:deposit', obeliskId: obId, amount: toSpend }));
    }

    this.repo.save(this.save);
    this.sound.playForge(true);
    this.hudDirty = true;
    return { deposited: toSpend, justRestored };
  }

  async importCustomAsset(key: string, file: File): Promise<boolean> {
    const ok = await this.assets.importCustomAsset(key, file);
    if (ok) this.hudDirty = true;
    return ok;
  }

  resetProgress(): void {
    this.repo.clear();
    this.save = this.repo.load();
    this.cargo = { gold: 0, sapCrystals: 0, relicChests: 0, comboCount: 0 };
    this.x = 0;
    this.y = 3;
    const st = this.computeStats();
    this.hp = st.maxHp;
    this.healSeq += 1;
    this.hudDirty = true;
  }

  // ==================== MULTIPLAYER CO-OP / PK WEBSOCKET ====================

  async connectCoop(playerName: string, roomId: string): Promise<boolean> {
    const cleanName = playerName.trim().slice(0, 18) || 'Soberano';
    const cleanRoom = roomId.trim().slice(0, 24) || 'main';
    await this.disconnectCoop();

    this.coop = {
      ...this.coop,
      connecting: true,
      error: null,
      playerName: cleanName,
      roomId: cleanRoom,
    };
    this.hudDirty = true;

    return new Promise((resolve) => {
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
        this.ws = ws;
        let settled = false;

        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            this.coop.connecting = false;
            this.coop.error = 'Tempo limite de conexão com a sala.';
            this.hudDirty = true;
            resolve(false);
          }
        }, 6000);

        ws.onopen = () => {
          const st = this.computeStats();
          const armorStyle = this.getArmorStyle();
          const capeStyle = this.save.equipped.cape?.armorStyle ?? null;
          ws.send(
            JSON.stringify({
              type: 'join',
              playerName: cleanName,
              roomId: cleanRoom,
              x: this.x,
              y: this.y,
              hp: this.hp,
              maxHp: st.maxHp,
              pow: st.pow,
              atk: st.atk,
              def: st.def,
              pen: st.pen,
              evade: st.evade,
              pvpEnabled: this.pvpEnabled,
              mounted: this.save.mounted,
              selectedMount: this.save.selectedMount,
              armorStyle,
              capeStyle,
              weaponKind: this.save.equipped.weapon?.weaponKind ?? null,
              hasOffhand: Boolean(this.save.equipped.offhand && !st.offhandLockedBy2H),
            })
          );
        };

        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
            if (msg.type === 'joined' && !settled) {
              settled = true;
              clearTimeout(timeout);
              this.coop = {
                connected: true,
                connecting: false,
                isHost: Boolean(msg.isHost),
                onlineCount: Math.max(1, this.remotePlayers.size + 1),
                roomId: String(msg.roomId || cleanRoom),
                playerName: cleanName,
                localId: String(msg.clientId || 'local'),
                error: null,
              };
              this.showToast(`Conectado à sala ${this.coop.roomId}!`);
              this.hudDirty = true;
              resolve(true);
            }
            this.handleServerMessage(msg);
          } catch {
            // ignore malformed frame
          }
        };

        ws.onerror = () => {
          if (!settled) {
            settled = true;
            clearTimeout(timeout);
            this.coop.connecting = false;
            this.coop.connected = false;
            this.coop.error = 'Falha ao conectar ao servidor WebSocket.';
            this.hudDirty = true;
            resolve(false);
          }
        };

        ws.onclose = () => {
          this.remotePlayers.clear();
          this.coop = {
            ...this.coop,
            connected: false,
            connecting: false,
            onlineCount: 1,
          };
          this.hudDirty = true;
        };
      } catch {
        this.coop.connecting = false;
        this.coop.error = 'WebSocket indisponível.';
        this.hudDirty = true;
        resolve(false);
      }
    });
  }

  async disconnectCoop(): Promise<void> {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.remotePlayers.clear();
    this.coop = {
      ...this.coop,
      connected: false,
      connecting: false,
      isHost: false,
      onlineCount: 1,
      error: null,
    };
    this.hudDirty = true;
  }

  private handleServerMessage(msg: Record<string, unknown>): void {
    const type = String(msg.type || '');
    const now = Date.now();

    if (type === 'room:state') {
      const nextOnline = Number(msg.onlineCount) || 1;
      const nextHost = String(msg.hostId || '') === this.coop.localId;
      const countChanged = nextOnline !== this.coop.onlineCount || nextHost !== this.coop.isHost;
      this.coop.onlineCount = nextOnline;
      this.coop.isHost = nextHost;

      const serverPlayers = (msg.players as RemotePlayerState[]) || [];
      const seen = new Set<string>();
      for (const sp of serverPlayers) {
        if (sp.id === this.coop.localId) continue;
        seen.add(sp.id);
        const existing = this.remotePlayers.get(sp.id);
        this.remotePlayers.set(sp.id, {
          ...sp,
          bubbleText: existing?.bubbleText,
          bubbleExpiresAt: existing?.bubbleExpiresAt,
        });
      }
      for (const id of this.remotePlayers.keys()) {
        if (!seen.has(id)) this.remotePlayers.delete(id);
      }

      const serverMobs = (msg.mobs as ServerMobState[]) || [];
      reconcileRoomMobs(this.mobs, serverMobs, now);

      const serverObelisks = msg.obelisks as ObeliskState[] | undefined;
      let obeliskChanged = false;
      if (Array.isArray(serverObelisks)) {
        obeliskChanged = serverObelisks.some((so, i) => {
          const prev = this.obelisks[i];
          return !prev || prev.restored !== so.restored || prev.sapDeposited !== so.sapDeposited;
        });
        this.obelisks = serverObelisks.map((o) => ({ ...o }));
      }
      if (countChanged || obeliskChanged) {
        this.hudDirty = true;
      }
      return;
    }

    if (type === 'mob:damaged') {
      const mobId = String(msg.mobId || '');
      const attackerId = String(msg.attackerId || '');
      const damage = Number(msg.damage) || 0;
      const isCrit = Boolean(msg.isCrit);
      const hp = Math.max(0, Number(msg.hp) || 0);
      const killed = Boolean(msg.killed) || hp <= 0;
      const mob = this.mobs.find((m) => m.id === mobId);

      if (mob) {
        const wasAlive = mob.alive;
        mob.hp = killed ? 0 : hp;
        mob.hitFlashUntil = now + 110;
        if (killed) {
          mob.alive = false;
          if (wasAlive) mob.deathStartedAt = now;
          mob.telegraphTimer = 0;
        }
        if (attackerId !== this.coop.localId && damage > 0) {
          this.spawnFloatingText(mob.x, mob.y - 1.1, `${damage}`, isCrit ? '#ffe073' : '#ffffff', isCrit ? 1.15 : 0.95);
        }
        if (killed && wasAlive && attackerId === this.coop.localId) {
          this.grantMobLoot(mob);
        }
      }
      this.hudDirty = true;
      return;
    }

    if (type === 'pk:hit') {
      const attackerId = String(msg.attackerId || '');
      const attackerName = String(msg.attackerName || 'Jogador');
      const targetId = String(msg.targetId || '');
      const targetName = String(msg.targetName || 'Jogador');
      const damage = Number(msg.damage) || 0;
      const evaded = Boolean(msg.evaded);
      const isCrit = Boolean(msg.isCrit);
      const targetHp = Math.max(0, Number(msg.targetHp) || 0);
      const killed = Boolean(msg.killed) || targetHp <= 0;

      if (targetId === this.coop.localId) {
        // Authoritative PK damage applied directly to local victim's HP!
        if (evaded) {
          this.spawnFloatingText(this.x, this.y - 1.4, 'ESQUIVA', '#7cd2ff', 1.0);
        } else {
          this.hp = targetHp;
          this.hitFlashUntil = now + 140;
          this.trauma = Math.min(1, this.trauma + 0.45);
          this.sound.playHit(isCrit);
          this.spawnFloatingText(
            this.x,
            this.y - 1.4,
            `-${damage}`,
            isCrit ? '#ffe073' : '#ff4d4d',
            isCrit ? 1.25 : 1.05
          );
          this.spawnBurst(this.x, this.y, '#ff4d4d', 12);

          if (killed) {
            this.handleLocalDeath(`Derrotado em PK por ${attackerName}!`);
          }
        }
      } else {
        const rp = this.remotePlayers.get(targetId);
        if (rp) {
          rp.hp = targetHp;
          if (attackerId !== this.coop.localId) {
            this.spawnFloatingText(
              rp.x,
              rp.y - 1.4,
              evaded ? 'ESQUIVA' : `-${damage}`,
              evaded ? '#7cd2ff' : '#ff5c5c',
              1.05
            );
          }
          if (killed) {
            this.spawnBurst(rp.x, rp.y, '#ff4d4d', 16);
            if (attackerId === this.coop.localId) {
              this.save.gold += 30;
              this.repo.save(this.save);
              this.showToast(`Você derrotou ${targetName} em PK! (+30 Ouro)`);
            }
          }
        }
      }
      this.hudDirty = true;
      return;
    }

    if (type === 'obelisk:updated') {
      const obs = msg.obelisks as ObeliskState[] | undefined;
      if (Array.isArray(obs)) {
        this.obelisks = obs.map((o) => ({ ...o }));
      }
      if (msg.justRestored) {
        const ob = this.obelisks.find((o) => o.id === msg.obeliskId);
        if (ob) {
          this.spawnBossForObelisk(ob);
          this.showToast(`${ob.name} restaurado por ${String(msg.actorName || 'Grupo')}!`);
        }
      }
      this.hudDirty = true;
      return;
    }

    if (type === 'chat:message') {
      const raw = msg.message as Omit<ChatMessage, 'isLocal'>;
      if (!raw || !raw.text) return;
      const isLocal = raw.senderId === this.coop.localId;
      const full: ChatMessage = {
        ...raw,
        isLocal,
      };
      this.chatMessages = [...this.chatMessages.slice(-59), full];

      if (isLocal) {
        this.localBubbleText = full.text;
        this.localBubbleExpiresAt = now + CHAT_BUBBLE_DURATION_MS;
      } else {
        const rp = this.remotePlayers.get(raw.senderId);
        if (rp) {
          rp.bubbleText = full.text;
          rp.bubbleExpiresAt = now + CHAT_BUBBLE_DURATION_MS;
        }
      }
      this.sound.playChat();
      this.hudDirty = true;
    }
  }

  private sendSyncNow(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.coop.connected) return;
    const st = this.computeStats();
    const moving = this.isPlayerMoving();
    const now = Date.now();
    this.ws.send(
      JSON.stringify({
        type: 'player:sync',
        x: this.x,
        y: this.y,
        vx: moving ? this.dir * 3 : 0,
        vy: 0,
        dir: this.dir,
        hp: this.hp,
        maxHp: st.maxHp,
        healSeq: this.healSeq,
        pow: st.pow,
        atk: st.atk,
        def: st.def,
        pen: st.pen,
        evade: st.evade,
        pvpEnabled: this.pvpEnabled,
        mounted: this.save.mounted,
        selectedMount: this.save.selectedMount,
        armorStyle: this.getArmorStyle(),
        capeStyle: this.save.equipped.cape?.armorStyle ?? null,
        weaponKind: this.save.equipped.weapon?.weaponKind ?? null,
        hasOffhand: Boolean(this.save.equipped.offhand && !st.offhandLockedBy2H),
        actionState: now < this.attackAnimUntil ? 'attack' : now < this.miningAnimUntil ? 'mine' : moving ? 'walk' : 'idle',
        attackAnimUntil: this.attackAnimUntil,
      })
    );
  }

  // ==================== COMBAT & SKILLS ====================

  castWeaponSkill(slotIdx: 0 | 1 | 2): void {
    if (this.phase !== 'playing') return;
    if (this.skillCooldowns[slotIdx] > 0.05) return;

    const skills = getWeaponSkillsForWeapon(this.save.equipped.weapon);
    const skill = skills[slotIdx];
    if (!skill) return;

    const st = this.computeStats();
    this.skillCooldowns[slotIdx] = skill.cooldownSec;
    this.attackAnimUntil = Date.now() + 340;
    this.sound.playSlash();

    if (skill.dashDist) {
      this.x = Math.max(-WORLD_HALF_SIZE + 2, Math.min(WORLD_HALF_SIZE - 2, this.x + this.dir * skill.dashDist));
    }
    if (skill.shieldSec) {
      this.shieldUntil = Date.now() + skill.shieldSec * 1000;
    }

    this.spawnSlash(this.x, this.y, this.dir > 0 ? 0 : Math.PI, skill.aoeRadius, skill.color, true);
    this.spawnBurst(this.x, this.y, skill.accent, 14);
    this.performDamageSweep(
      this.x + this.dir * 0.6,
      this.y,
      st.range + skill.rangeBonus,
      skill.aoeRadius,
      Math.round(st.atk * skill.damageMult),
      true
    );
    this.sendSyncNow();
    this.hudDirty = true;
  }

  private tryBasicAttack(): void {
    if (this.basicCooldown > 0) return;
    const st = this.computeStats();
    this.basicCooldown = 1 / Math.max(0.6, st.aspd);
    const now = Date.now();
    this.attackAnimUntil = now + 280;
    this.sound.playSlash();

    const wKind = this.save.equipped.weapon?.weaponKind;
    const isRanged = wKind === 'bow' || wKind === 'staff';
    if (isRanged) {
      this.spawnProjectile(this.x, this.y - 0.5, this.dir * 16, 0, wKind === 'staff' ? '#3ee6d0' : '#ffe073', false);
    } else {
      const reaction = ALCHEMY_REACTIONS[resolveAlchemyReaction(this.save.alchemyCores[0], this.save.alchemyCores[1])];
      this.spawnSlash(this.x + this.dir * 0.7, this.y - 0.3, this.dir > 0 ? 0 : Math.PI, st.range, reaction.color, false);
    }

    // Check if near a resource node to mine instead when no mob in front
    const nearMob = this.mobs.find((m) => m.alive && Math.hypot(m.x - this.x, m.y - this.y) <= st.range + 0.8);
    const nearPk =
      this.pvpEnabled && !isInsideSafeZone(this.x, this.y)
        ? Array.from(this.remotePlayers.values()).find(
            (p) => p.hp > 0 && Math.hypot(p.x - this.x, p.y - this.y) <= st.range + 0.8
          )
        : undefined;

    if (nearMob || nearPk) {
      this.performDamageSweep(this.x, this.y, st.range + 0.9, 2.2, st.atk, false);
    } else {
      const nearRes = this.resources.find((r) => r.hp > 0 && Math.hypot(r.x - this.x, r.y - this.y) <= st.range + 0.9);
      if (nearRes) {
        this.mineResource(nearRes);
      }
    }
    this.sendSyncNow();
  }

  private performDamageSweep(
    originX: number,
    originY: number,
    reach: number,
    aoeRadius: number,
    baseDamage: number,
    isSkill: boolean
  ): void {
    const st = this.computeStats();
    const now = Date.now();
    const isCrit = Math.random() < 0.22;
    const rawDamage = Math.round(baseDamage * (isCrit ? 1.45 : 1.0));
    let hitSomething = false;

    // 1. Hit Mobs
    for (const mob of this.mobs) {
      if (!mob.alive || mob.hp <= 0) continue;
      const dist = Math.hypot(mob.x - originX, mob.y - originY);
      if (dist <= Math.max(reach, aoeRadius)) {
        hitSomething = true;
        const profBonus = this.save.profession === 'boss_hunter' && mob.isBoss ? 1.2 : 1.0;
        const dmgInput = Math.round(rawDamage * profBonus);

        if (this.ws && this.ws.readyState === WebSocket.OPEN && this.coop.connected) {
          // Optimistic local damage + authoritative server kill/hp confirmation
          const localOutcome = applyDamageToMob(mob, dmgInput, st.pen, now);
          this.ws.send(
            JSON.stringify({
              type: 'mob:damage',
              mobId: mob.id,
              rawDamage: dmgInput,
              pen: st.pen,
              isCrit,
            })
          );
          if (localOutcome.hitApplied) {
            this.spawnFloatingText(mob.x, mob.y - 1.2, `${localOutcome.damage}${isCrit ? '!' : ''}`, isCrit ? '#ffe073' : '#ffffff', isCrit ? 1.2 : 1.0);
            this.spawnBurst(mob.x, mob.y, '#ff9c4a', isSkill ? 14 : 7);
            if (localOutcome.killed) {
              this.grantMobLoot(mob);
            }
          }
        } else {
          const outcome = applyDamageToMob(mob, dmgInput, st.pen, now);
          if (outcome.hitApplied) {
            this.spawnFloatingText(mob.x, mob.y - 1.2, `${outcome.damage}${isCrit ? '!' : ''}`, isCrit ? '#ffe073' : '#ffffff', isCrit ? 1.2 : 1.0);
            this.spawnBurst(mob.x, mob.y, '#ff9c4a', isSkill ? 14 : 7);
            if (outcome.killed) {
              this.grantMobLoot(mob);
            }
          }
        }
      }
    }

    // 2. Hit Remote Players in PK (outside Caravan safe zone)
    if (this.pvpEnabled && !isInsideSafeZone(this.x, this.y) && this.coop.connected && this.ws?.readyState === WebSocket.OPEN) {
      const pkBonus = this.save.profession === 'boss_hunter' ? 1.2 : 1.0;
      const pkRaw = Math.round(rawDamage * pkBonus);
      for (const rp of this.remotePlayers.values()) {
        if (rp.hp <= 0 || isInsideSafeZone(rp.x, rp.y)) continue;
        const dist = Math.hypot(rp.x - originX, rp.y - originY);
        if (dist <= Math.max(reach, aoeRadius)) {
          hitSomething = true;
          const previewDmg = computeMitigatedDamage(pkRaw, st.pen, rp.def);
          this.ws.send(
            JSON.stringify({
              type: 'pk:attack',
              targetId: rp.id,
              rawDamage: pkRaw,
              isCrit,
            })
          );
          this.spawnFloatingText(rp.x, rp.y - 1.3, `${previewDmg}${isCrit ? '!' : ''}`, '#ff5c5c', isCrit ? 1.2 : 1.05);
          this.spawnBurst(rp.x, rp.y, '#ff4d4d', 10);
        }
      }
    }

    if (hitSomething) {
      this.sound.playHit(isCrit);
      if (isSkill || isCrit) {
        this.hitstopTimer = 0.04;
        this.trauma = Math.min(1, this.trauma + 0.25);
      }
      this.hudDirty = true;
    }
  }

  private grantMobLoot(mob: MobEntity): void {
    this.sound.playKill();
    const oasisBonus = this.isInsideAnyRestoredOasis(mob.x, mob.y) ? 1.3 : 1.0;
    const goldGain = Math.round((mob.isBoss ? 180 : 18 + Math.random() * 14) * oasisBonus);
    const sapGain = Math.round((mob.isBoss ? 22 : 2 + Math.random() * 2) * oasisBonus);
    this.cargo.gold += goldGain;
    this.cargo.sapCrystals += sapGain;
    this.cargo.comboCount += 1;

    this.save.missions.reactionKills += 1;

    if (mob.isBoss || Math.random() < (this.save.profession === 'boss_hunter' ? 0.22 : 0.12)) {
      this.cargo.relicChests += 1;
      this.spawnFloatingText(mob.x, mob.y - 1.8, '+1 BAÚ!', '#ffe073', 1.25);
    } else {
      this.spawnFloatingText(mob.x, mob.y - 1.7, `+${goldGain}g +${sapGain} Seiva`, '#3ee6d0', 0.95);
    }

    if (mob.isBoss) {
      const gear = rollLootGear('boss');
      this.save.inventory.push(gear);
      this.showToast(`Chefe derrotado! ${gear.name} adicionado à Mochila!`);
    }

    this.repo.save(this.save);
    this.hudDirty = true;
  }

  private mineResource(res: ResourceNode): void {
    const now = Date.now();
    this.miningAnimUntil = now + 350;
    const power = this.save.profession === 'miner' ? 35 : 24;
    res.hp = Math.max(0, res.hp - power);
    this.sound.playHit(false);
    this.spawnBurst(res.x, res.y, res.kind === 'gold_vein' ? '#ffe073' : '#3ee6d0', 10);

    if (res.hp <= 0) {
      res.respawnAt = now + 14000;
      const mult = this.save.profession === 'miner' ? 1.5 : 1.0;
      const sap = Math.round((res.kind === 'gold_vein' ? 2 : 5) * res.tier * mult);
      const gold = Math.round((res.kind === 'gold_vein' ? 24 : 8) * res.tier * mult);
      this.cargo.sapCrystals += sap;
      this.cargo.gold += gold;
      this.cargo.comboCount += 1;
      this.save.missions.minedSapCount += 1;
      this.sound.playPickup();
      this.spawnFloatingText(res.x, res.y - 1.2, `+${sap} Seiva +${gold}g`, '#3ee6d0', 1.05);
      this.repo.save(this.save);
    }
    this.hudDirty = true;
  }

  private spawnBossForObelisk(ob: ObeliskState): void {
    const existing = this.mobs.find((m) => m.isBoss && m.alive && m.obeliskId === ob.id);
    if (existing) return;
    const isWyrm = ob.id === 'east' || ob.id === 'south';
    this.mobs.push({
      id: `boss-${ob.id}-${Date.now().toString(36)}`,
      kind: isWyrm ? 'boss_wyrm' : 'boss_titan',
      name: isWyrm ? 'Serpe Cristalina do Oásis' : 'Colosso Solar Petrificado',
      x: ob.x + 7.5,
      y: ob.y + 1.5,
      spawnX: ob.x + 7.5,
      spawnY: ob.y + 1.5,
      hp: 1650,
      maxHp: 1650,
      atk: 64,
      def: 28,
      speed: 3.1,
      aggroRange: 18,
      attackRange: 3.4,
      alive: true,
      respawnAt: 0,
      isBoss: true,
      obeliskId: ob.id,
      dir: 1,
      attackCooldown: 0,
      telegraphTimer: 0,
      telegraphDuration: 0.6,
      hitFlashUntil: 0,
      deathStartedAt: 0,
      vx: 0,
      vy: 0,
    });
  }

  private handleLocalDeath(reason: string): void {
    this.x = 0;
    this.y = 3;
    this.pvpEnabled = false;
    this.autoMode = 'off';
    this.autoWalkTarget = null;
    this.cargo = {
      gold: Math.floor(this.cargo.gold * 0.5),
      sapCrystals: Math.floor(this.cargo.sapCrystals * 0.5),
      relicChests: this.cargo.relicChests,
      comboCount: 0,
    };
    const st = this.computeStats();
    this.hp = st.maxHp;
    this.healSeq += 1;
    this.showToast(reason);
    this.sendSyncNow();
    this.hudDirty = true;
  }

  private refineCargoIfAny(): void {
    if (this.cargo.gold > 0 || this.cargo.sapCrystals > 0 || this.cargo.relicChests > 0) {
      this.save.gold += this.cargo.gold;
      this.save.sapCrystals += this.cargo.sapCrystals;
      this.save.relicChests += this.cargo.relicChests;
      this.save.missions.refinedCargoOnce = true;
      this.showToast(`Carga refinada! +${this.cargo.gold} Ouro · +${this.cargo.sapCrystals} Seiva`);
      this.cargo = { gold: 0, sapCrystals: 0, relicChests: 0, comboCount: 0 };
      this.sound.playPickup();
      this.repo.save(this.save);
      this.hudDirty = true;
    }
  }

  // ==================== TICK LOOP ====================

  private tick(dt: number, nowMs: number): void {
    const realNow = Date.now();
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.phase === 'title') {
      // Live camera tour around the Caravan Camp
      this.cameraX = Math.cos(nowMs * 0.00025) * 4.5;
      this.cameraY = Math.sin(nowMs * 0.00025) * 3.0;
      this.renderFrame(realNow);
      return;
    }

    if (this.phase === 'paused') {
      this.renderFrame(realNow);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.renderFrame(realNow);
      return;
    }

    // Cooldowns
    this.basicCooldown = Math.max(0, this.basicCooldown - dt);
    for (let i = 0; i < 3; i++) {
      this.skillCooldowns[i] = Math.max(0, this.skillCooldowns[i] - dt);
    }

    // Weather cycle
    this.weather.secondsRemaining -= dt;
    if (this.weather.secondsRemaining <= 0) {
      this.weather = {
        kind:
          this.weather.kind === 'clear'
            ? 'sandstorm'
            : this.weather.kind === 'sandstorm'
              ? 'eclipse'
              : 'clear',
        secondsRemaining: 95,
      };
      this.hudDirty = true;
    }

    // Obelisk oasis timers (when offline)
    if (!this.coop.connected) {
      for (const ob of this.obelisks) {
        if (ob.restored) {
          ob.oasisRemainingSec = Math.max(0, ob.oasisRemainingSec - dt);
          if (ob.oasisRemainingSec <= 0) {
            ob.restored = false;
            ob.sapDeposited = 0;
          }
        }
      }
    }

    // Resource respawns
    for (const res of this.resources) {
      if (res.hp <= 0 && res.respawnAt > 0 && realNow >= res.respawnAt) {
        res.hp = res.maxHp;
        res.respawnAt = 0;
      }
    }

    // Movement
    this.updatePlayerMovement(dt);

    // Safe Zone logic: auto refine cargo & disable PK
    if (isInsideSafeZone(this.x, this.y)) {
      if (this.pvpEnabled) {
        this.pvpEnabled = false;
        this.hudDirty = true;
      }
      if (this.cargo.gold > 0 || this.cargo.sapCrystals > 0 || this.cargo.relicChests > 0) {
        this.refineCargoIfAny();
      }
      const st = this.computeStats();
      if (this.hp < st.maxHp) {
        this.hp = Math.min(st.maxHp, this.hp + dt * 28);
      }
    }

    if (this.attackHeld) {
      this.tryBasicAttack();
    }

    // Auto-hunt / Auto-mine
    this.updateAutoMode(dt);

    // Mobs & Projectiles
    this.updateMobs(dt, realNow);
    this.updateProjectiles(dt, realNow);
    this.updateEffects(dt);

    // Smooth camera follow
    this.cameraX += (this.x - this.cameraX) * Math.min(1, dt * 10);
    this.cameraY += (this.y - this.cameraY) * Math.min(1, dt * 10);

    // Network sync (~13 Hz)
    if (this.coop.connected && realNow - this.lastSyncSentMs >= 75) {
      this.lastSyncSentMs = realNow;
      this.sendSyncNow();
    }

    // Toast expiry
    if (this.toastMessage && realNow > this.toastUntil) {
      this.toastMessage = null;
      this.hudDirty = true;
    }

    this.renderFrame(realNow);

    if (this.hudDirty || nowMs - this.lastHudEmitMs > 450) {
      this.lastHudEmitMs = nowMs;
      this.hudDirty = false;
      this.emitSnapshot();
    }
  }

  private isPlayerMoving(): boolean {
    let dx = this.joyX;
    let dy = this.joyY;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    return Math.hypot(dx, dy) > 0.1 || this.autoWalkTarget !== null;
  }

  private updatePlayerMovement(dt: number): void {
    const st = this.computeStats();
    let dx = this.joyX;
    let dy = this.joyY;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    if (Math.hypot(dx, dy) > 0.1) {
      this.autoWalkTarget = null;
      const len = Math.hypot(dx, dy);
      dx /= Math.max(1, len);
      dy /= Math.max(1, len);
      this.x += dx * st.moveSpeed * dt;
      this.y += dy * st.moveSpeed * dt;
      if (Math.abs(dx) > 0.08) this.dir = dx >= 0 ? 1 : -1;
    } else if (this.autoWalkTarget) {
      const tx = this.autoWalkTarget.x - this.x;
      const ty = this.autoWalkTarget.y - this.y;
      const dist = Math.hypot(tx, ty);
      if (dist <= 0.35) {
        this.autoWalkTarget = null;
      } else {
        const vx = tx / dist;
        const vy = ty / dist;
        this.x += vx * st.moveSpeed * dt;
        this.y += vy * st.moveSpeed * dt;
        if (Math.abs(vx) > 0.08) this.dir = vx >= 0 ? 1 : -1;
      }
    }

    this.x = Math.max(-WORLD_HALF_SIZE + 2, Math.min(WORLD_HALF_SIZE - 2, this.x));
    this.y = Math.max(-WORLD_HALF_SIZE + 2, Math.min(WORLD_HALF_SIZE - 2, this.y));
  }

  private updateAutoMode(_dt: number): void {
    if (this.autoMode === 'off') return;
    const st = this.computeStats();

    if (this.autoMode === 'hunt') {
      let best: MobEntity | null = null;
      let bestDist = Infinity;
      for (const m of this.mobs) {
        if (!m.alive || m.hp <= 0) continue;
        const d = Math.hypot(m.x - this.x, m.y - this.y);
        if (d < bestDist) {
          bestDist = d;
          best = m;
        }
      }
      if (best) {
        this.dir = best.x >= this.x ? 1 : -1;
        if (bestDist <= st.range + 0.4) {
          this.autoWalkTarget = null;
          this.tryBasicAttack();
        } else {
          this.autoWalkTarget = { x: best.x, y: best.y };
        }
      }
    } else if (this.autoMode === 'mine') {
      let best: ResourceNode | null = null;
      let bestDist = Infinity;
      for (const r of this.resources) {
        if (r.hp <= 0) continue;
        const d = Math.hypot(r.x - this.x, r.y - this.y);
        if (d < bestDist) {
          bestDist = d;
          best = r;
        }
      }
      if (best) {
        this.dir = best.x >= this.x ? 1 : -1;
        if (bestDist <= st.range + 0.4) {
          this.autoWalkTarget = null;
          this.tryBasicAttack();
        } else {
          this.autoWalkTarget = { x: best.x, y: best.y };
        }
      }
    }
  }

  private updateMobs(dt: number, realNow: number): void {
    const st = this.computeStats();

    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (!m.alive || m.hp <= 0) {
        m.alive = false;
        m.hp = 0;
        if (!this.coop.connected && m.respawnAt > 0 && realNow >= m.respawnAt) {
          if (m.isBoss) {
            this.mobs.splice(i, 1);
          } else {
            m.alive = true;
            m.hp = m.maxHp;
            m.x = m.spawnX;
            m.y = m.spawnY;
            m.respawnAt = 0;
          }
        }
        continue;
      }

      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      const dx = this.x - m.x;
      const dy = this.y - m.y;
      const dist = Math.hypot(dx, dy);

      // Telegraph winding up before hit
      if (m.telegraphTimer > 0) {
        m.telegraphTimer -= dt;
        if (m.telegraphTimer <= 0) {
          if (m.kind === 'wraith') {
            const len = Math.max(0.1, dist);
            this.spawnProjectile(m.x, m.y - 0.5, (dx / len) * 10, (dy / len) * 10, '#62f5e6', true, m.atk);
          } else if (dist <= m.attackRange + 0.9 && !isInsideSafeZone(this.x, this.y)) {
            this.damageLocalPlayer(m.atk, m.name);
          }
          m.attackCooldown = m.isBoss ? 1.8 : 1.5;
        }
        continue;
      }

      if (dist <= m.aggroRange && !isInsideSafeZone(this.x, this.y)) {
        m.dir = dx >= 0 ? 1 : -1;
        if (m.kind === 'wraith') {
          // Kiter/Ranged policy: keeps distance ~4.5m
          if (dist < 3.4) {
            m.x -= (dx / dist) * m.speed * dt;
            m.y -= (dy / dist) * m.speed * dt;
          } else if (dist > m.attackRange) {
            m.x += (dx / dist) * m.speed * dt;
            m.y += (dy / dist) * m.speed * dt;
          }
          if (dist <= m.attackRange + 0.5 && m.attackCooldown <= 0) {
            m.telegraphTimer = m.telegraphDuration;
          }
        } else if (m.kind === 'jackal') {
          // Flanker/Charger policy: orbits slightly while closing in fast
          if (dist > m.attackRange * 0.9) {
            const perpX = -dy / dist;
            const perpY = dx / dist;
            m.x += ((dx / dist) + perpX * 0.35) * m.speed * dt;
            m.y += ((dy / dist) + perpY * 0.35) * m.speed * dt;
          } else if (m.attackCooldown <= 0) {
            m.telegraphTimer = m.telegraphDuration;
          }
        } else {
          // Swarmer / Golem / Boss policy
          if (dist > m.attackRange * 0.85) {
            m.x += (dx / dist) * m.speed * dt;
            m.y += (dy / dist) * m.speed * dt;
          } else if (m.attackCooldown <= 0) {
            m.telegraphTimer = m.telegraphDuration;
          }
        }
      } else {
        // Return gently to spawn patrol
        const sx = m.spawnX - m.x;
        const sy = m.spawnY - m.y;
        const sd = Math.hypot(sx, sy);
        if (sd > 1.5) {
          m.x += (sx / sd) * m.speed * 0.5 * dt;
          m.y += (sy / sd) * m.speed * 0.5 * dt;
          m.dir = sx >= 0 ? 1 : -1;
        }
      }

      // Clamp mob out of safe zone
      if (Math.hypot(m.x, m.y) < CARAVAN_RADIUS + 1.5) {
        const len = Math.max(0.1, Math.hypot(m.x, m.y));
        m.x = (m.x / len) * (CARAVAN_RADIUS + 1.5);
        m.y = (m.y / len) * (CARAVAN_RADIUS + 1.5);
      }
    }

    // Keep player hp clamped to maxHp
    if (this.hp > st.maxHp) this.hp = st.maxHp;
  }

  private damageLocalPlayer(rawAtk: number, sourceName: string): void {
    const st = this.computeStats();
    const shieldMult = Date.now() < this.shieldUntil ? 0.65 : 1.0;
    if (Math.random() < st.evade / 100) {
      this.spawnFloatingText(this.x, this.y - 1.3, 'ESQUIVA', '#7cd2ff', 0.95);
      return;
    }
    const dmg = Math.round(computeMitigatedDamage(rawAtk, 5, st.def) * shieldMult);
    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlashUntil = Date.now() + 100;
    this.sound.playHit(false);
    this.spawnFloatingText(this.x, this.y - 1.3, `-${dmg}`, '#ff6b6b', 1.0);

    if (this.hp <= 0) {
      this.handleLocalDeath(`Você caiu diante de ${sourceName}!`);
    }
    this.hudDirty = true;
  }

  private updateProjectiles(dt: number, realNow: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.isEnemy && !isInsideSafeZone(this.x, this.y) && Math.hypot(p.x - this.x, p.y - this.y) < 0.9) {
        p.active = false;
        this.damageLocalPlayer(30, 'Espectro da Duna');
      } else if (!p.isEnemy) {
        const hitMob = this.mobs.find((m) => m.alive && Math.hypot(m.x - p.x, m.y - p.y) < 1.1);
        if (hitMob) {
          p.active = false;
          this.spawnBurst(hitMob.x, hitMob.y, p.color, 6);
          hitMob.hitFlashUntil = realNow + 80;
        }
      }
    }
  }

  private updateEffects(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) pt.active = false;
      else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }
    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) ft.active = false;
      else ft.y += ft.vy * dt;
    }
    for (const s of this.slashes) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) s.active = false;
    }
  }

  private renderFrame(realNow: number): void {
    if (!this.canvas) return;
    const st = this.computeStats();
    const reaction = ALCHEMY_REACTIONS[resolveAlchemyReaction(this.save.alchemyCores[0], this.save.alchemyCores[1])];
    const shakeMag = this.trauma * this.trauma * 10;
    const shakeX = (Math.random() * 2 - 1) * shakeMag;
    const shakeY = (Math.random() * 2 - 1) * shakeMag;

    this.renderer.render(this.canvas, {
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      zoom: this.zoom,
      shakeX,
      shakeY,
      nowMs: realNow,
      weather: this.weather.kind,
      hero: {
        id: this.coop.localId,
        name: this.coop.playerName || 'Soberano',
        x: this.x,
        y: this.y,
        dir: this.dir,
        moving: this.isPlayerMoving(),
        mining: realNow < this.miningAnimUntil,
        attacking: realNow < this.attackAnimUntil,
        hp: this.hp,
        maxHp: st.maxHp,
        pvpEnabled: this.pvpEnabled,
        mounted: this.save.mounted,
        selectedMount: this.save.selectedMount,
        armorStyle: this.getArmorStyle(),
        capeStyle: this.save.equipped.cape?.armorStyle ?? null,
        weaponKind: this.save.equipped.weapon?.weaponKind ?? null,
        hasOffhand: Boolean(this.save.equipped.offhand && !st.offhandLockedBy2H),
        hitFlashUntil: this.hitFlashUntil,
        bubbleText: this.localBubbleText,
        bubbleExpiresAt: this.localBubbleExpiresAt,
      },
      remotePlayers: Array.from(this.remotePlayers.values()),
      mobs: this.mobs,
      resources: this.resources,
      obelisks: this.obelisks,
      nearestInteractableId: this.getNearestInteractable()?.id ?? null,
      autoWalkTarget: this.autoWalkTarget,
      activeReactionColor: reaction.color,
      showChatBubbles: this.save.showChatBubbles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      slashes: this.slashes,
      projectiles: this.projectiles,
    });
  }

  // ==================== HELPERS ====================

  private getArmorStyle(): ArmorStyle {
    return (
      this.save.equipped.chest?.armorStyle ??
      this.save.equipped.helmet?.armorStyle ??
      'alchemist'
    );
  }

  private computeStats() {
    const rid = resolveAlchemyReaction(this.save.alchemyCores[0], this.save.alchemyCores[1]);
    return computeHeroStats(
      this.save.equipped,
      rid,
      this.save.profession,
      this.save.mounted,
      this.save.selectedMount,
      this.hp
    );
  }

  private findGearByUid(uid: string): GearItem | null {
    for (const slot of Object.keys(this.save.equipped) as EquipSlot[]) {
      const eq = this.save.equipped[slot];
      if (eq?.uid === uid) return eq;
    }
    return this.save.inventory.find((i) => i.uid === uid) ?? null;
  }

  private isInsideAnyRestoredOasis(x: number, y: number): boolean {
    return this.obelisks.some((ob) => ob.restored && Math.hypot(ob.x - x, ob.y - y) <= OASIS_RESTORED_RADIUS);
  }

  private getAllInteractables(): WorldInteractable[] {
    return [...CARAVAN_NPCS, ...this.obelisks.map(obeliskToInteractable)];
  }

  private getNearestInteractable(): WorldInteractable | null {
    let best: WorldInteractable | null = null;
    let bestDist = 3.5;
    for (const it of this.getAllInteractables()) {
      const d = Math.hypot(it.x - this.x, it.y - this.y);
      if (d < bestDist) {
        bestDist = d;
        best = it;
      }
    }
    return best;
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastUntil = Date.now() + 3400;
    this.hudDirty = true;
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles[this.particleIdx];
      this.particleIdx = (this.particleIdx + 1) % this.particles.length;
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 3.5;
      pt.active = true;
      pt.x = x;
      pt.y = y - 0.3;
      pt.vx = Math.cos(a) * spd;
      pt.vy = Math.sin(a) * spd - 0.5;
      pt.size = 3 + Math.random() * 3;
      pt.color = color;
      pt.maxLife = 0.35 + Math.random() * 0.25;
      pt.life = pt.maxLife;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    const ft = this.floatingTexts[this.floatIdx];
    this.floatIdx = (this.floatIdx + 1) % this.floatingTexts.length;
    ft.active = true;
    ft.x = x + (Math.random() - 0.5) * 0.4;
    ft.y = y;
    ft.vy = -1.35;
    ft.text = text;
    ft.color = color;
    ft.scale = scale;
    ft.maxLife = 0.95;
    ft.life = 0.95;
  }

  private spawnSlash(x: number, y: number, angle: number, radius: number, color: string, isRing: boolean): void {
    const s = this.slashes[this.slashIdx];
    this.slashIdx = (this.slashIdx + 1) % this.slashes.length;
    s.active = true;
    s.x = x;
    s.y = y;
    s.angle = angle;
    s.radius = radius;
    s.color = color;
    s.isRing = isRing;
    s.maxLife = isRing ? 0.32 : 0.18;
    s.life = s.maxLife;
  }

  private spawnProjectile(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    isEnemy: boolean,
    _atk = 30
  ): void {
    const p = this.projectiles[this.projIdx];
    this.projIdx = (this.projIdx + 1) % this.projectiles.length;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.color = color;
    p.life = 0.85;
    p.isEnemy = isEnemy;
  }

  private emitSnapshot(): void {
    const st = this.computeStats();
    const activeReaction = resolveAlchemyReaction(this.save.alchemyCores[0], this.save.alchemyCores[1]);
    const boss = this.mobs.find((m) => m.isBoss && m.alive && m.hp > 0);
    const activeBoss: ActiveBossHud | null = boss
      ? {
          id: boss.id,
          name: boss.name,
          obeliskId: boss.obeliskId ?? 'north',
          hp: boss.hp,
          maxHp: boss.maxHp,
        }
      : null;

    const skills = getWeaponSkillsForWeapon(this.save.equipped.weapon).map((def, i) => ({
      def,
      cooldownRemaining: this.skillCooldowns[i],
      cooldownTotal: def.cooldownSec,
    }));

    this.onSnapshot({
      phase: this.phase,
      stats: st,
      cargo: { ...this.cargo },
      weather: { ...this.weather },
      missions: { ...this.save.missions },
      equipped: { ...this.save.equipped },
      inventory: [...this.save.inventory],
      alchemyCores: [...this.save.alchemyCores] as [ElementId, ElementId],
      selectedMount: this.save.selectedMount,
      mounted: this.save.mounted,
      gold: this.save.gold,
      sapCrystals: this.save.sapCrystals,
      forgePoints: this.save.forgePoints,
      relicChests: this.save.relicChests,
      potions: this.save.potions,
      sealStock: { ...this.save.sealStock },
      icons: this.assets.icons,
      heroPortraitUrl: this.assets.heroPortraitUrl,
      activeReaction,
      profession: this.save.profession,
      obelisks: this.obelisks.map((o) => ({ ...o })),
      activeBoss,
      autoWalkTarget: this.autoWalkTarget ? { ...this.autoWalkTarget } : null,
      x: this.x,
      y: this.y,
      zone: getZoneInfo(this.x, this.y),
      pvpEnabled: this.pvpEnabled,
      canPvpHere: !isInsideSafeZone(this.x, this.y),
      autoMode: this.autoMode,
      soundMuted: this.save.soundMuted,
      toastMessage: this.toastMessage,
      nearestInteractable: this.getNearestInteractable(),
      weaponSkills: skills,
      coop: { ...this.coop },
      chatMessages: [...this.chatMessages],
      showChatBubbles: this.save.showChatBubbles,
      assetsReady: this.assets.ready,
      assetsLoadedCount: this.assets.loadedCount,
      assetsTotalCount: this.assets.totalCount,
    });
  }
}
