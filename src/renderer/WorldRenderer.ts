import {
  ArmorStyle,
  MobEntity,
  MountId,
  ObeliskState,
  RemotePlayerState,
  ResourceNode,
  WeatherKind,
  WeaponKind,
  WorldInteractable,
} from '../data/gameTypes';
import { ALCHEMY_REACTIONS, MOUNTS } from '../data/rpgConfig';
import {
  CARAVAN_NPCS,
  CARAVAN_RADIUS,
  GOLDEN_SANDS_RADIUS,
  OASIS_RESTORED_RADIUS,
  OCHRE_DUNES_RADIUS,
  WORLD_HALF_SIZE,
} from '../data/worldData';
import { AssetManager } from './AssetManager';

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SlashEffect {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  isRing?: boolean;
}

export interface ProjectileEffect {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  isEnemy: boolean;
}

export interface LocalHeroRenderState {
  id: string;
  name: string;
  x: number;
  y: number;
  dir: number;
  moving: boolean;
  mining: boolean;
  attacking: boolean;
  hp: number;
  maxHp: number;
  pvpEnabled: boolean;
  mounted: boolean;
  selectedMount: MountId;
  armorStyle: ArmorStyle;
  capeStyle: ArmorStyle | null;
  weaponKind: WeaponKind | null;
  hasOffhand: boolean;
  hitFlashUntil: number;
  bubbleText?: string;
  bubbleExpiresAt?: number;
}

export interface RenderContextData {
  cameraX: number;
  cameraY: number;
  zoom: number;
  shakeX: number;
  shakeY: number;
  nowMs: number;
  weather: WeatherKind;
  hero: LocalHeroRenderState;
  remotePlayers: RemotePlayerState[];
  mobs: MobEntity[];
  resources: ResourceNode[];
  obelisks: ObeliskState[];
  nearestInteractableId: string | null;
  autoWalkTarget: { x: number; y: number } | null;
  activeReactionColor: string;
  showChatBubbles: boolean;
  particles: Particle[];
  floatingTexts: FloatingText[];
  slashes: SlashEffect[];
  projectiles: ProjectileEffect[];
}

const PIXELS_PER_UNIT = 36;

export class WorldRenderer {
  private sandPattern: CanvasPattern | null = null;
  private grassPattern: CanvasPattern | null = null;
  private petrifiedPattern: CanvasPattern | null = null;
  private plazaPattern: CanvasPattern | null = null;

  constructor(private assets: AssetManager) {}

  private ensurePatterns(ctx: CanvasRenderingContext2D): void {
    if (!this.sandPattern) {
      const terrain = this.assets.getSurface('terrain');
      if (terrain) {
        // Clean sand sub-tile interior (no dark grid lines: cell is 23..122 x 25..133)
        const c = document.createElement('canvas');
        c.width = 96;
        c.height = 96;
        const cctx = c.getContext('2d');
        if (cctx) {
          cctx.imageSmoothingEnabled = false;
          cctx.drawImage(terrain, 28, 30, 90, 90, 0, 0, 96, 96);
          this.sandPattern = ctx.createPattern(c, 'repeat');
        }

        // Clean sandstone plaza sub-tile interior (no dark grid lines: cell is 936..1026 x 142..226)
        const pc = document.createElement('canvas');
        pc.width = 96;
        pc.height = 96;
        const pctx = pc.getContext('2d');
        if (pctx) {
          pctx.imageSmoothingEnabled = false;
          pctx.drawImage(terrain, 940, 144, 84, 82, 0, 0, 96, 96);
          this.plazaPattern = ctx.createPattern(pc, 'repeat');
        }
      }
    }

    if (!this.grassPattern) {
      const grass = this.assets.getSurface('tile_grass');
      if (grass) {
        const c = document.createElement('canvas');
        c.width = 160;
        c.height = 160;
        const cctx = c.getContext('2d');
        if (cctx) {
          cctx.imageSmoothingEnabled = false;
          cctx.drawImage(grass, 0, 0, grass.width, grass.height, 0, 0, 160, 160);
          this.grassPattern = ctx.createPattern(c, 'repeat');
        }
      }
    }

    if (!this.petrifiedPattern) {
      const pet = this.assets.getSurface('tile_petrified');
      if (pet) {
        const c = document.createElement('canvas');
        c.width = 180;
        c.height = 180;
        const cctx = c.getContext('2d');
        if (cctx) {
          cctx.imageSmoothingEnabled = false;
          cctx.drawImage(pet, 0, 0, pet.width, pet.height, 0, 0, 180, 180);
          this.petrifiedPattern = ctx.createPattern(c, 'repeat');
        }
      }
    }
  }

  render(canvas: HTMLCanvasElement, data: RenderContextData): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.ensurePatterns(ctx);

    const w = canvas.width;
    const h = canvas.height;
    const scale = PIXELS_PER_UNIT * data.zoom;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#2d1f16';
    ctx.fillRect(0, 0, w, h);

    // Transform into world coordinates centered on camera
    ctx.translate(w / 2 + data.shakeX, h / 2 + data.shakeY);
    ctx.scale(scale / PIXELS_PER_UNIT, scale / PIXELS_PER_UNIT);
    ctx.translate(-data.cameraX * PIXELS_PER_UNIT, -data.cameraY * PIXELS_PER_UNIT);

    const halfViewW = (w / 2 / (scale / PIXELS_PER_UNIT)) + 48;
    const halfViewH = (h / 2 / (scale / PIXELS_PER_UNIT)) + 48;
    const cxPx = data.cameraX * PIXELS_PER_UNIT;
    const cyPx = data.cameraY * PIXELS_PER_UNIT;

    ctx.beginPath();
    ctx.rect(cxPx - halfViewW, cyPx - halfViewH, halfViewW * 2, halfViewH * 2);
    ctx.clip();

    this.drawGroundBiomes(ctx, data, cxPx - halfViewW, cyPx - halfViewH, halfViewW * 2, halfViewH * 2);
    this.drawDecorationsAndEntities(ctx, data);
    this.drawEffects(ctx, data);

    ctx.restore();

    // Weather / Atmospheric Overlay in screen space
    this.drawWeatherOverlay(ctx, w, h, data.weather, data.nowMs);
  }

  private drawGroundBiomes(
    ctx: CanvasRenderingContext2D,
    data: RenderContextData,
    viewX: number,
    viewY: number,
    viewW: number,
    viewH: number
  ): void {
    const P = PIXELS_PER_UNIT;
    const halfPx = WORLD_HALF_SIZE * P;
    const fillX = Math.max(-halfPx, viewX);
    const fillY = Math.max(-halfPx, viewY);
    const fillW = Math.max(0, Math.min(halfPx, viewX + viewW) - fillX);
    const fillH = Math.max(0, Math.min(halfPx, viewY + viewH) - fillY);

    const maxCornerDist = Math.hypot(
      Math.max(Math.abs(fillX), Math.abs(fillX + fillW)),
      Math.max(Math.abs(fillY), Math.abs(fillY + fillH))
    );
    const goldenPx = GOLDEN_SANDS_RADIUS * P;
    const ochrePx = OCHRE_DUNES_RADIUS * P;

    if (maxCornerDist <= goldenPx) {
      // Viewport is completely inside Golden Sands — single fast fillRect
      ctx.fillStyle = this.sandPattern || '#d49a56';
      if (fillW > 0 && fillH > 0) {
        ctx.fillRect(fillX, fillY, fillW, fillH);
      }
    } else if (maxCornerDist <= ochrePx) {
      // Viewport is completely inside Ochre Dunes — skip outer Petrified layer
      ctx.fillStyle = '#a46b38';
      if (fillW > 0 && fillH > 0) {
        ctx.fillRect(fillX, fillY, fillW, fillH);
        if (this.sandPattern) {
          ctx.save();
          ctx.globalAlpha = 0.45;
          ctx.fillStyle = this.sandPattern;
          ctx.fillRect(fillX, fillY, fillW, fillH);
          ctx.restore();
        }
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, goldenPx, 0, Math.PI * 2);
      ctx.fillStyle = this.sandPattern || '#d49a56';
      ctx.fill();
      ctx.restore();
    } else {
      // 1. Outer Petrified Desert (only visible rect!)
      ctx.fillStyle = this.petrifiedPattern || '#4e3727';
      if (fillW > 0 && fillH > 0) {
        ctx.fillRect(fillX, fillY, fillW, fillH);
      }

      // 2. Ochre Dunes
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, ochrePx, 0, Math.PI * 2);
      ctx.fillStyle = '#a46b38';
      ctx.fill();
      if (this.sandPattern) {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = this.sandPattern;
        ctx.fill();
      }
      ctx.restore();

      // 3. Golden Sands
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, goldenPx, 0, Math.PI * 2);
      ctx.fillStyle = this.sandPattern || '#d49a56';
      ctx.fill();
      ctx.restore();
    }

    // 4. Cardinal sand trails toward 4 Obelisks
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 194, 134, 0.36)';
    ctx.lineWidth = 4.2 * P;
    ctx.beginPath();
    ctx.moveTo(0, -68 * P);
    ctx.lineTo(0, 68 * P);
    ctx.moveTo(-68 * P, 0);
    ctx.lineTo(68 * P, 0);
    ctx.stroke();
    ctx.restore();

    // 5. PvP Border Dashed Ring (outside Golden Sands)
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.strokeStyle = 'rgba(255, 82, 82, 0.48)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, GOLDEN_SANDS_RADIUS * P, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 6. Caravan Safe Zone Plaza
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, CARAVAN_RADIUS * P, 0, Math.PI * 2);
    ctx.fillStyle = this.plazaPattern || '#c9aa76';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 192, 79, 0.72)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();

    // 7. Restored Oasis circles around Obelisks
    for (const ob of data.obelisks) {
      if (!ob.restored) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(ob.x * P, ob.y * P, OASIS_RESTORED_RADIUS * P, 0, Math.PI * 2);
      ctx.fillStyle = this.grassPattern || 'rgba(62, 200, 140, 0.35)';
      ctx.globalAlpha = 0.75;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#3ee6d0';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // 8. Auto-walk target beacon
    if (data.autoWalkTarget) {
      const pulse = 1 + Math.sin(data.nowMs * 0.008) * 0.2;
      ctx.save();
      ctx.strokeStyle = '#3ee6d0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(data.autoWalkTarget.x * P, data.autoWalkTarget.y * P, 14 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawDecorationsAndEntities(ctx: CanvasRenderingContext2D, data: RenderContextData): void {
    const P = PIXELS_PER_UNIT;
    const viewPad = 24;
    const minX = data.cameraX - viewPad;
    const maxX = data.cameraX + viewPad;
    const minY = data.cameraY - viewPad;
    const maxY = data.cameraY + viewPad;

    type DrawItem = { sortY: number; draw: () => void };
    const queue: DrawItem[] = [];

    // Static Caravan props (clean vertical gaps, no bleed from row above)
    queue.push({
      sortY: 2.0,
      draw: () => this.drawPropCell(ctx, 10.5 * P, 1.5 * P, 130, 104, 936, 266, 386, 272), // Wagon
    });
    queue.push({
      sortY: -2.0,
      draw: () => {
        const flicker = 0.85 + Math.sin(data.nowMs * 0.015) * 0.15;
        ctx.save();
        ctx.fillStyle = `rgba(255, 145, 45, ${0.22 * flicker})`;
        ctx.beginPath();
        ctx.arc(1.2 * P, -2.0 * P, 42 * flicker, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        this.drawPropCell(ctx, 1.2 * P, -2.0 * P, 62, 62, 875, 576, 190, 182); // Campfire
      },
    });
    queue.push({
      sortY: 4.5,
      draw: () => this.drawPropCell(ctx, -10.8 * P, 4.5 * P, 112, 98, 1098, 540, 266, 224), // Alchemist tent
    });
    queue.push({
      sortY: -2.2,
      draw: () => this.drawPropCell(ctx, 9.2 * P, -2.2 * P, 76, 62, 640, 588, 238, 172), // Forge anvil
    });

    // Deterministic desert palms & boulders
    for (let i = 0; i < 24; i++) {
      const ang = (i * 137.5 * Math.PI) / 180;
      const rad = 19 + (i % 6) * 14;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (px < minX || px > maxX || py < minY || py > maxY) continue;
      queue.push({
        sortY: py,
        draw: () => {
          if (i % 3 === 0) {
            this.drawPropCell(ctx, px * P, py * P, 88, 108, 18, 15, 250, 355); // Palm
          } else if (i % 3 === 1) {
            this.drawPropCell(ctx, px * P, py * P, 56, 70, 510, 42, 190, 348); // Cactus
          } else {
            this.drawPropCell(ctx, px * P, py * P, 64, 52, 24, 415, 175, 150); // Boulder
          }
        },
      });
    }

    // Resource Nodes
    for (const res of data.resources) {
      if (res.hp <= 0) continue;
      if (res.x < minX || res.x > maxX || res.y < minY || res.y > maxY) continue;
      queue.push({
        sortY: res.y,
        draw: () => {
          const sx = res.kind === 'sap_vein' ? 24 : res.kind === 'gold_vein' ? 210 : 420;
          this.drawPropCell(ctx, res.x * P, res.y * P, 62, 54, sx, 582, 200, 180);
          if (res.hp < res.maxHp) {
            this.drawMiniHpBar(ctx, res.x * P, res.y * P - 34, 40, res.hp / res.maxHp, '#3ee6d0');
          }
        },
      });
    }

    // 4 Obelisks
    for (const ob of data.obelisks) {
      if (ob.x < minX - 10 || ob.x > maxX + 10 || ob.y < minY - 10 || ob.y > maxY + 10) continue;
      queue.push({
        sortY: ob.y,
        draw: () => {
          const sx = ob.restored ? 715 : 535;
          this.drawPropCell(ctx, ob.x * P, ob.y * P, 86, 128, sx, 265, 185, 280);
          const highlighted = data.nearestInteractableId === `obelisk-${ob.id}`;
          this.drawNameTag(
            ctx,
            ob.x * P,
            ob.y * P - 72,
            ob.restored ? `${ob.name} (Oásis)` : `${ob.name} (${ob.sapDeposited}/${ob.sapRequired})`,
            ob.restored ? '#3ee6d0' : highlighted ? '#ffe073' : '#e8d5b3'
          );
        },
      });
    }

    // Caravan NPCs
    for (const npc of CARAVAN_NPCS) {
      if (npc.kind === 'forge_station') continue; // anvil already drawn
      if (npc.x < minX || npc.x > maxX || npc.y < minY || npc.y > maxY) continue;
      queue.push({
        sortY: npc.y,
        draw: () => {
          const col = npc.kind === 'caravan_master' ? 0 : npc.kind === 'relic_smith' ? 1 : 2;
          this.drawCharacterNpc(ctx, npc.x * P, npc.y * P, col);
          const highlighted = data.nearestInteractableId === npc.id;
          this.drawNameTag(
            ctx,
            npc.x * P,
            npc.y * P - 46,
            npc.name,
            highlighted ? '#ffe073' : '#f5c04f'
          );
        },
      });
    }

    // Mobs & Bosses
    for (const mob of data.mobs) {
      const dying = !mob.alive && mob.deathStartedAt > 0 && data.nowMs - mob.deathStartedAt < 400;
      if (!mob.alive && !dying) continue;
      if (mob.x < minX || mob.x > maxX || mob.y < minY || mob.y > maxY) continue;
      queue.push({
        sortY: mob.y,
        draw: () => this.drawMob(ctx, mob, data.nowMs, dying),
      });
    }

    // Remote Players
    for (const rp of data.remotePlayers) {
      if (rp.x < minX || rp.x > maxX || rp.y < minY || rp.y > maxY) continue;
      queue.push({
        sortY: rp.y,
        draw: () => this.drawRemotePlayer(ctx, rp, data.nowMs, data.showChatBubbles),
      });
    }

    // Local Hero
    queue.push({
      sortY: data.hero.y,
      draw: () => this.drawLocalHero(ctx, data.hero, data.nowMs, data.activeReactionColor, data.showChatBubbles),
    });

    queue.sort((a, b) => a.sortY - b.sortY);
    for (const item of queue) {
      item.draw();
    }
  }

  private drawPropCell(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    dw: number,
    dh: number,
    sx: number,
    sy: number,
    sw: number,
    sh: number
  ): void {
    const props = this.assets.getSurface('props');
    if (!props) return;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 7, 5, 0.34)';
    ctx.beginPath();
    ctx.ellipse(wx, wy + 6, dw * 0.36, dh * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(props, sx, sy, sw, sh, wx - dw / 2, wy - dh + 10, dw, dh);
    ctx.restore();
  }

  private drawCharacterNpc(ctx: CanvasRenderingContext2D, wx: number, wy: number, col: number): void {
    const chars = this.assets.getSurface('characters');
    if (!chars) return;
    const cw = chars.width / 4;
    const ch = chars.height / 3;
    const sx = col * 320 + 40;
    const sy = ch * 2 + 12;
    const dw = 66;
    const dh = 66;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 7, 5, 0.38)';
    ctx.beginPath();
    ctx.ellipse(wx, wy + 4, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(chars, sx, sy, cw * 0.85, ch - 12, wx - dw / 2, wy - dh + 8, dw, dh);
    ctx.restore();
  }

  private drawMob(ctx: CanvasRenderingContext2D, mob: MobEntity, nowMs: number, dying: boolean): void {
    const P = PIXELS_PER_UNIT;
    const wx = mob.x * P;
    const wy = mob.y * P;

    ctx.save();
    if (dying) {
      const t = Math.min(1, (nowMs - mob.deathStartedAt) / 400);
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.translate(wx, wy);
      ctx.rotate(mob.dir * t * 0.85);
      ctx.translate(-wx, -wy);
    }

    // Attack telegraph ring
    if (mob.alive && mob.telegraphTimer > 0) {
      const pct = Math.min(1, 1 - mob.telegraphTimer / Math.max(0.1, mob.telegraphDuration));
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 76, 56, 0.85)';
      ctx.fillStyle = 'rgba(255, 76, 56, 0.18)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(wx, wy, mob.attackRange * P * 0.78 * (0.5 + 0.5 * pct), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Shadow
    ctx.fillStyle = 'rgba(10, 7, 5, 0.42)';
    ctx.beginPath();
    ctx.ellipse(wx, wy + 5, mob.isBoss ? 42 : 22, mob.isBoss ? 14 : 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const frame = Math.floor(nowMs / 170) % 4;
    if (mob.isBoss) {
      const sheet = this.assets.getSurface('bosses');
      if (sheet) {
        const fw = sheet.width / 4;
        const fh = sheet.height / 2;
        const row = mob.kind === 'boss_wyrm' ? 1 : 0;
        const size = 128;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(mob.dir < 0 ? -1 : 1, 1);
        if (nowMs < mob.hitFlashUntil) ctx.filter = 'brightness(2.2)';
        ctx.drawImage(sheet, frame * fw, row * fh, fw, fh, -size / 2, -size + 14, size, size);
        ctx.restore();
      }
    } else {
      const sheet = this.assets.getSurface('monsters');
      if (sheet) {
        const fw = sheet.width / 4;
        const fh = sheet.height / 4;
        const row =
          mob.kind === 'scarab'
            ? 0
            : mob.kind === 'golem'
              ? 1
              : mob.kind === 'jackal'
                ? 2
                : 3;
        const w = 74;
        const h = 62;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(mob.dir < 0 ? -1 : 1, 1);
        if (nowMs < mob.hitFlashUntil) ctx.filter = 'brightness(2.2)';
        ctx.drawImage(sheet, frame * fw, row * fh, fw, fh, -w / 2, -h + 10, w, h);
        ctx.restore();
      }
    }

    // Strictly hide HP bar if dead or 0 HP!
    if (mob.alive && mob.hp > 0) {
      const barY = mob.isBoss ? wy - 118 : wy - 56;
      const barW = mob.isBoss ? 88 : 48;
      this.drawMiniHpBar(ctx, wx, barY, barW, mob.hp / Math.max(1, mob.maxHp), '#e84550');
      this.drawNameTag(ctx, wx, barY - 7, mob.name, mob.isBoss ? '#ff8f7a' : '#f2dfbd', 9);
    }

    ctx.restore();
  }

  private drawLocalHero(
    ctx: CanvasRenderingContext2D,
    hero: LocalHeroRenderState,
    nowMs: number,
    reactionColor: string,
    showChatBubbles: boolean
  ): void {
    const P = PIXELS_PER_UNIT;
    const wx = hero.x * P;
    const wy = hero.y * P;

    // Aura ring around hero
    ctx.save();
    ctx.strokeStyle = hero.pvpEnabled ? '#ff4d4d' : reactionColor;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(wx, wy + 4, 20, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    this.drawHumanoidOrMounted(ctx, wx, wy, hero, nowMs);

    const headOffsetY = hero.mounted ? 76 : 58;
    this.drawMiniHpBar(ctx, wx, wy - headOffsetY, 44, hero.hp / Math.max(1, hero.maxHp), '#5cf088');
    this.drawNameTag(
      ctx,
      wx,
      wy - headOffsetY - 8,
      hero.pvpEnabled ? `[PK] ${hero.name}` : hero.name,
      hero.pvpEnabled ? '#ff7070' : '#ffe073',
      10
    );

    if (showChatBubbles && hero.bubbleText && hero.bubbleExpiresAt && nowMs < hero.bubbleExpiresAt) {
      const remaining = (hero.bubbleExpiresAt - nowMs) / 1000;
      const alpha = remaining < 0.6 ? Math.max(0, remaining / 0.6) : 1;
      this.drawSpeechBubble(ctx, wx, wy - headOffsetY - 24, hero.bubbleText, alpha, true);
    }
  }

  private drawRemotePlayer(
    ctx: CanvasRenderingContext2D,
    rp: RemotePlayerState,
    nowMs: number,
    showChatBubbles: boolean
  ): void {
    const P = PIXELS_PER_UNIT;
    const wx = rp.x * P;
    const wy = rp.y * P;
    const moving = Math.hypot(rp.vx, rp.vy) > 0.25;
    const attacking = nowMs < rp.attackAnimUntil || rp.actionState === 'attack';

    this.drawHumanoidOrMounted(
      ctx,
      wx,
      wy,
      {
        id: rp.id,
        name: rp.name,
        x: rp.x,
        y: rp.y,
        dir: rp.dir,
        moving,
        mining: rp.actionState === 'mine',
        attacking,
        hp: rp.hp,
        maxHp: rp.maxHp,
        pvpEnabled: rp.pvpEnabled,
        mounted: rp.mounted,
        selectedMount: rp.selectedMount,
        armorStyle: rp.armorStyle,
        capeStyle: rp.capeStyle,
        weaponKind: rp.weaponKind,
        hasOffhand: rp.hasOffhand,
        hitFlashUntil: 0,
      },
      nowMs
    );

    const headOffsetY = rp.mounted ? 76 : 58;
    this.drawMiniHpBar(
      ctx,
      wx,
      wy - headOffsetY,
      44,
      rp.hp / Math.max(1, rp.maxHp),
      rp.pvpEnabled ? '#ff5c5c' : '#3ee6d0'
    );
    this.drawNameTag(
      ctx,
      wx,
      wy - headOffsetY - 8,
      rp.pvpEnabled ? `[PK] ${rp.name}` : rp.name,
      rp.pvpEnabled ? '#ff7070' : '#7af7e8',
      10
    );

    if (showChatBubbles && rp.bubbleText && rp.bubbleExpiresAt && nowMs < rp.bubbleExpiresAt) {
      const remaining = (rp.bubbleExpiresAt - nowMs) / 1000;
      const alpha = remaining < 0.6 ? Math.max(0, remaining / 0.6) : 1;
      this.drawSpeechBubble(ctx, wx, wy - headOffsetY - 24, rp.bubbleText, alpha, false);
    }
  }

  private drawHumanoidOrMounted(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    actor: LocalHeroRenderState,
    nowMs: number
  ): void {
    const facingLeft = actor.dir < 0;
    const frame = Math.floor(nowMs / (actor.moving ? 120 : 210)) % 4;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 7, 5, 0.42)';
    ctx.beginPath();
    ctx.ellipse(wx, wy + 5, actor.mounted ? 30 : 16, actor.mounted ? 10 : 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (nowMs < actor.hitFlashUntil) {
      ctx.filter = 'brightness(2.2)';
    }

    if (actor.mounted) {
      const cfg = MOUNTS[actor.selectedMount];
      const mountKey = actor.moving ? cfg.runKey : cfg.idleKey;
      const mountSurf = this.assets.getSurface(mountKey) ?? this.assets.getSurface(cfg.runKey);
      const bob = actor.moving ? Math.sin(nowMs * 0.018) * 2.5 : Math.sin(nowMs * 0.005) * 1.2;

      if (mountSurf) {
        const fw = mountSurf.width / 4;
        const fh = mountSurf.height;
        const mw = 96;
        const mh = 86;
        ctx.save();
        ctx.translate(wx, wy);
        // Mount strips face left by default, so flip when moving right!
        ctx.scale(facingLeft ? 1 : -1, 1);
        ctx.drawImage(mountSurf, frame * fw, 0, fw, fh, -mw / 2, -mh + 14 + bob, mw, mh);
        ctx.restore();
      }

      // Seated rider layered on saddle
      const seated = this.assets.getSurface('rig_mounted');
      if (seated) {
        const colMap: Record<ArmorStyle, number> = {
          iron: 1,
          sun: 2,
          shadow: 3,
          alchemist: 4,
        };
        const col = colMap[actor.armorStyle] ?? 4;
        const cw = seated.width / 5;
        const rw = 44;
        const rh = 48;
        ctx.save();
        ctx.translate(wx, wy - 28 + bob);
        ctx.scale(facingLeft ? -1 : 1, 1);
        ctx.drawImage(seated, col * cw, 0, cw, seated.height, -rw / 2, -rh / 2, rw, rh);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // On foot: use combat/mine sprite sheets for dynamic actions, or equipped armor rig
    if (actor.attacking) {
      const isRanged = actor.weaponKind === 'bow' || actor.weaponKind === 'staff';
      const sheet = this.assets.getSurface(isRanged ? 'hero_combat_ranged' : 'hero_combat_melee');
      if (sheet) {
        const fw = sheet.width / 4;
        const fh = isRanged ? sheet.height / 2 : sheet.height / 3;
        const row = isRanged
          ? actor.weaponKind === 'staff'
            ? 1
            : 0
          : actor.weaponKind === 'greatsword' || actor.weaponKind === 'axe'
            ? 2
            : actor.hasOffhand
              ? 1
              : 0;
        const atkFrame = (Math.floor(nowMs / 85) % 3) + 1;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(facingLeft ? -1 : 1, 1);
        ctx.drawImage(sheet, atkFrame * fw, row * fh, fw, fh, -34, -56, 68, 62);
        ctx.restore();
        ctx.restore();
        return;
      }
    }

    if (actor.mining) {
      const wm = this.assets.getSurface('hero_walk_mine');
      if (wm) {
        const fw = wm.width / 4;
        const fh = wm.height / 2;
        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(facingLeft ? -1 : 1, 1);
        ctx.drawImage(wm, frame * fw, fh, fw, fh, -34, -56, 68, 62);
        ctx.restore();
        ctx.restore();
        return;
      }
    }

    // Modular equipped armor + cape + weapon
    const armorSheet = this.assets.getSurface('rig_armors');
    const armorColMap: Record<ArmorStyle, number> = {
      iron: 0,
      sun: 1,
      shadow: 2,
      alchemist: 3,
    };
    const col = armorColMap[actor.armorStyle] ?? 3;
    const walkBob = actor.moving ? Math.abs(Math.sin(nowMs * 0.014)) * 3 : 0;

    // Cape behind character
    if (actor.capeStyle) {
      const capes = this.assets.getSurface('rig_capes');
      if (capes) {
        const cw = capes.width / 4;
        const ch = capes.height / 4;
        const cCol = armorColMap[actor.capeStyle] ?? 1;
        ctx.save();
        ctx.translate(wx + (facingLeft ? 8 : -8), wy - 24 - walkBob);
        ctx.scale(facingLeft ? -1 : 1, 1);
        ctx.drawImage(capes, cCol * cw, 2 * ch, cw, ch, -18, -16, 36, 36);
        ctx.restore();
      }
    }

    if (armorSheet) {
      const cw = armorSheet.width / 4;
      const ch = armorSheet.height / 3;
      const row = actor.moving ? 1 : 0;
      ctx.save();
      ctx.translate(wx, wy - walkBob);
      ctx.scale(facingLeft ? -1 : 1, 1);
      ctx.drawImage(armorSheet, col * cw, row * ch, cw, ch, -30, -56, 60, 60);

      // In-world weapon in hand
      const wpns = this.assets.getSurface('rig_weapons');
      if (wpns && actor.weaponKind) {
        const wIdxMap: Record<WeaponKind, number> = {
          scimitar: 0,
          greatsword: 1,
          flameblade: 2,
          axe: 3,
          mace: 4,
          spear: 5,
          staff: 7,
          daggers: 0,
          bow: 0,
        };
        const wIdx = wIdxMap[actor.weaponKind] ?? 0;
        const ww = wpns.width / 9;
        ctx.drawImage(wpns, wIdx * ww, 0, ww, wpns.height * 0.45, 6, -38, 22, 30);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawSpeechBubble(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    text: string,
    alpha: number,
    isLocal: boolean
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 10px Silkscreen, monospace';

    // Word wrap into max 2 lines
    const maxLineW = 148;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxLineW && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    const finalLines = lines.slice(0, 2);
    if (lines.length > 2) {
      finalLines[1] = finalLines[1].slice(0, Math.max(1, finalLines[1].length - 2)) + '..';
    }

    const textW = Math.max(...finalLines.map((l) => ctx.measureText(l).width), 28);
    const boxW = Math.ceil(textW + 14);
    const lineH = 12;
    const boxH = finalLines.length * lineH + 10;
    const boxX = Math.round(wx - boxW / 2);
    const boxY = Math.round(wy - boxH - 6);

    // Bubble fill & crisp pixel border
    ctx.fillStyle = 'rgba(22, 16, 11, 0.94)';
    ctx.fillRect(boxX, boxY, boxW, boxH);

    ctx.strokeStyle = isLocal ? '#f5c04f' : '#3ee6d0';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Pointer triangle down to head
    ctx.fillStyle = 'rgba(22, 16, 11, 0.94)';
    ctx.beginPath();
    ctx.moveTo(wx - 5, boxY + boxH - 1);
    ctx.lineTo(wx + 5, boxY + boxH - 1);
    ctx.lineTo(wx, boxY + boxH + 6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isLocal ? '#f5c04f' : '#3ee6d0';
    ctx.beginPath();
    ctx.moveTo(wx - 5, boxY + boxH);
    ctx.lineTo(wx, boxY + boxH + 6);
    ctx.lineTo(wx + 5, boxY + boxH);
    ctx.stroke();

    // Text
    ctx.fillStyle = '#fff5de';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    finalLines.forEach((line, idx) => {
      ctx.fillText(line, wx, boxY + 5 + idx * lineH);
    });

    ctx.restore();
  }

  private drawMiniHpBar(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    width: number,
    ratio: number,
    fillColor: string
  ): void {
    const pct = Math.max(0, Math.min(1, ratio));
    const h = 5;
    const x = Math.round(wx - width / 2);
    const y = Math.round(wy);
    ctx.fillStyle = '#120c09';
    ctx.fillRect(x - 1, y - 1, width + 2, h + 2);
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, Math.round(width * pct), h);
  }

  private drawNameTag(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    label: string,
    color: string,
    fontSize = 10
  ): void {
    ctx.save();
    ctx.font = `bold ${fontSize}px Silkscreen, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#120c09';
    ctx.strokeText(label, wx, wy);
    ctx.fillStyle = color;
    ctx.fillText(label, wx, wy);
    ctx.restore();
  }

  private drawEffects(ctx: CanvasRenderingContext2D, data: RenderContextData): void {
    const P = PIXELS_PER_UNIT;

    // Slashes & Skill AoE rings
    for (const s of data.slashes) {
      if (!s.active) continue;
      const t = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, t);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.isRing ? 4 : 5;
      ctx.beginPath();
      if (s.isRing) {
        ctx.arc(s.x * P, s.y * P, s.radius * P * (1 - t * 0.35), 0, Math.PI * 2);
      } else {
        ctx.arc(s.x * P, s.y * P, s.radius * P * 0.72, s.angle - 0.9, s.angle + 0.9);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles
    for (const p of data.projectiles) {
      if (!p.active) continue;
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x * P, p.y * P, p.isEnemy ? 6 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const pt of data.particles) {
      if (!pt.active) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x * P - pt.size / 2, pt.y * P - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }

    // Floating Combat Texts
    for (const ft of data.floatingTexts) {
      if (!ft.active) continue;
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `bold ${Math.round(12 * ft.scale)}px Silkscreen, monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#120c09';
      ctx.strokeText(ft.text, ft.x * P, ft.y * P);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x * P, ft.y * P);
      ctx.restore();
    }
  }

  private drawWeatherOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    weather: WeatherKind,
    nowMs: number
  ): void {
    if (weather === 'sandstorm') {
      ctx.save();
      ctx.fillStyle = 'rgba(214, 145, 58, 0.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255, 224, 155, 0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        const y = ((i * 73 + nowMs * 0.08) % (h + 40)) - 20;
        const x = ((i * 197 + nowMs * 0.65) % (w + 180)) - 180;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 90, y + 12);
        ctx.stroke();
      }
      ctx.restore();
    } else if (weather === 'eclipse') {
      ctx.save();
      ctx.fillStyle = 'rgba(42, 22, 68, 0.22)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
}
