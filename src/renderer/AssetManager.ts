export interface AssetManifestEntry {
  key: string;
  filename: string;
  chromaKey?: boolean;
}

export const ASSET_MANIFEST: AssetManifestEntry[] = [
  { key: 'hero_walk_mine', filename: 'hero_walk_mine_sheet_a22d8f7d.png', chromaKey: true },
  { key: 'hero_combat_melee', filename: 'hero_combat_melee_sheet_5c997255.png', chromaKey: true },
  { key: 'hero_combat_ranged', filename: 'hero_combat_ranged_sheet_c47886c0.png', chromaKey: true },
  { key: 'hero_mounted_seated', filename: 'hero_mounted_seated_sheet_6d9a7526.png', chromaKey: true },
  { key: 'rig_hero_base', filename: 'rig_hero_base_4f08efe2.png', chromaKey: true },
  { key: 'rig_armors', filename: 'rig_armors_4classes_ca6a850b.png', chromaKey: true },
  { key: 'rig_capes', filename: 'rig_capes_4classes_653b4860.png', chromaKey: true },
  { key: 'rig_mounted', filename: 'rig_mounted_5classes_557f013a.png', chromaKey: true },
  { key: 'rig_weapons', filename: 'rig_weapons_inworld_847ca3ec.png', chromaKey: true },
  { key: 'characters', filename: 'characters_sheet_9f318b40.png', chromaKey: true },
  { key: 'monsters', filename: 'monsters_sheet_5cae320b_5cae320b.png', chromaKey: true },
  { key: 'bosses', filename: 'bosses_sheet_91b4ec98.png', chromaKey: true },
  { key: 'equipment', filename: 'equipment_4classes_sheet_f49f5b28.png', chromaKey: true },
  { key: 'arsenal', filename: 'arsenal_weapons_shields_sheet_860c5386.png', chromaKey: true },
  { key: 'seals_loot', filename: 'seals_loot_sheet_7ad13ea0.png', chromaKey: true },
  { key: 'props', filename: 'props_environment_sheet_0c19c44a.png', chromaKey: true },
  { key: 'terrain', filename: 'terrain_tileset_61c81ef8.png', chromaKey: false },
  { key: 'tile_grass', filename: 'tile_oasis_grass_seamless_ce49eb24_ce49eb24.png', chromaKey: false },
  { key: 'tile_water', filename: 'tile_oasis_water_seamless_ce49eb24.png', chromaKey: false },
  { key: 'tile_petrified', filename: 'tile_petrified_earth_seamless_7aef8502.png', chromaKey: false },
  { key: 'mount_fire_drake_idle', filename: 'soberano_fire_drake_idle_strip_444fe388_444fe388.png', chromaKey: true },
  { key: 'mount_fire_drake_run', filename: 'soberano_fire_drake_run_strip_261ef452.png', chromaKey: true },
  { key: 'mount_water_leviathan_idle', filename: 'soberano_water_leviathan_idle_strip_f5498e0e_f5498e0e.png', chromaKey: true },
  { key: 'mount_water_leviathan_run', filename: 'soberano_water_leviathan_run_strip_2356f15e_2356f15e.png', chromaKey: true },
  { key: 'mount_wind_griffin_idle', filename: 'soberano_wind_griffin_idle_strip_0d45c933_0d45c933.png', chromaKey: true },
  { key: 'mount_wind_griffin_run', filename: 'soberano_wind_griffin_run_strip_511b330e.png', chromaKey: true },
  { key: 'mount_earth_scorpion_idle', filename: 'soberano_earth_scorpion_idle_strip_5f27721a.png', chromaKey: true },
  { key: 'mount_earth_scorpion_run', filename: 'soberano_earth_scorpion_run_strip_69e06846.png', chromaKey: true },
  { key: 'mount_mythic_dragon_idle', filename: 'soberano_mythic_dragon_run_strip_71f8bf16_71f8bf16.png', chromaKey: true },
  { key: 'mount_mythic_dragon_run', filename: 'soberano_mythic_dragon_run_strip_fb35ed69.png', chromaKey: true },
];

function chromaKeyEdgeFlood(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0);

  const w = c.width;
  const h = c.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Detect corner background color (almost white or almost black)
  const r0 = d[0];
  const g0 = d[1];
  const b0 = d[2];
  const a0 = d[3];
  if (a0 < 20) {
    // Already transparent
    return c;
  }

  const isWhiteBg = r0 > 235 && g0 > 235 && b0 > 235;
  const isBlackBg = r0 < 18 && g0 < 18 && b0 < 18;
  if (!isWhiteBg && !isBlackBg) return c;

  const isBg = (idx: number): boolean => {
    const a = d[idx + 3];
    if (a < 16) return true;
    const r = d[idx];
    const g = d[idx + 1];
    const b = d[idx + 2];
    if (isWhiteBg) {
      return r > 236 && g > 236 && b > 236 && Math.max(Math.abs(r - g), Math.abs(g - b)) < 18;
    }
    return r < 22 && g < 22 && b < 22;
  };

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (!isBg(idx)) return;
    visited[pos] = 1;
    queue[tail++] = pos;
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    d[pos * 4 + 3] = 0;
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) pushIfBg(x - 1, y);
    if (x < w - 1) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y < h - 1) pushIfBg(x, y + 1);
  }

  ctx.putImageData(imgData, 0, 0);
  return c;
}

export class AssetManager {
  private surfaces = new Map<string, HTMLCanvasElement>();
  icons: Record<string, string> = {};
  heroPortraitUrl: string | null = null;
  loadedCount = 0;
  totalCount = ASSET_MANIFEST.length;
  ready = false;

  async loadAll(onProgress?: () => void): Promise<void> {
    this.loadedCount = 0;
    const loadedEntries = await Promise.all(
      ASSET_MANIFEST.map(async (entry) => {
        try {
          const img = await this.loadImage(`/assets/aistudio/${entry.filename}`);
          return { entry, img };
        } catch {
          return { entry, img: null };
        }
      })
    );

    for (let i = 0; i < loadedEntries.length; i++) {
      const { entry, img } = loadedEntries[i];
      if (img) {
        const processed = entry.chromaKey ? chromaKeyEdgeFlood(img) : this.toCanvas(img);
        this.surfaces.set(entry.key, processed);
      }
      this.loadedCount = i + 1;
      if (i % 4 === 3 || i === loadedEntries.length - 1) {
        onProgress?.();
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    this.buildIcons();
    this.ready = true;
    onProgress?.();
  }

  async importCustomAsset(key: string, file: File): Promise<boolean> {
    try {
      const url = URL.createObjectURL(file);
      const img = await this.loadImage(url);
      URL.revokeObjectURL(url);
      const entry = ASSET_MANIFEST.find((e) => e.key === key);
      const processed = entry?.chromaKey !== false ? chromaKeyEdgeFlood(img) : this.toCanvas(img);
      this.surfaces.set(key, processed);
      this.buildIcons();
      return true;
    } catch {
      return false;
    }
  }

  getSurface(key: string): HTMLCanvasElement | undefined {
    return this.surfaces.get(key);
  }

  private toCanvas(img: HTMLImageElement): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const ctx = c.getContext('2d');
    if (ctx) ctx.drawImage(img, 0, 0);
    return c;
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load ${src}`));
      img.src = src;
    });
  }

  private cropDataUrl(key: string, sx: number, sy: number, sw: number, sh: number, outSize = 64): string | null {
    const surf = this.surfaces.get(key);
    if (!surf) return null;
    const c = document.createElement('canvas');
    c.width = outSize;
    c.height = outSize;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(surf, sx, sy, sw, sh, 0, 0, outSize, outSize);
    return c.toDataURL('image/png');
  }

  private buildIcons(): void {
    // 1. Seals & Loot (1200x896 -> 4x3 grid -> 300x298.6)
    const sl = this.surfaces.get('seals_loot');
    if (sl) {
      const cw = sl.width / 4;
      const ch = sl.height / 3;
      const map: [string, number, number][] = [
        ['el_fire', 0, 0],
        ['el_water', 1, 0],
        ['el_earth', 2, 0],
        ['el_wind', 3, 0],
        ['react_ember_storm', 0, 1],
        ['react_petrifying_mud', 1, 1],
        ['react_magma_armor', 2, 1],
        ['react_mist_step', 3, 1],
        ['loot_sap_crystal', 0, 2],
        ['loot_gold_ore', 1, 2],
        ['loot_health_potion', 2, 2],
        ['loot_relic_chest', 3, 2],
      ];
      for (const [k, col, row] of map) {
        const url = this.cropDataUrl('seals_loot', col * cw, row * ch, cw, ch, 64);
        if (url) this.icons[k] = url;
      }
    }

    // 2. Arsenal weapons & shields (1024x1024 -> 4x4 grid -> 256x256)
    const ar = this.surfaces.get('arsenal');
    if (ar) {
      const cw = ar.width / 4;
      const ch = ar.height / 4;
      const map: [string, number, number][] = [
        ['wpn_scimitar', 0, 0],
        ['wpn_greatsword', 1, 0],
        ['wpn_mace', 2, 0],
        ['wpn_staff', 3, 0],
        ['wpn_flameblade', 0, 1],
        ['wpn_spear', 1, 1],
        ['wpn_axe', 2, 1],
        ['wpn_crystal_spear', 3, 1],
        ['wpn_staff_alt', 0, 2],
        ['wpn_fire_staff', 1, 2],
        ['wpn_daggers', 2, 2],
        ['wpn_bow', 3, 2],
        ['off_buckler', 0, 3],
        ['off_tower', 1, 3],
        ['off_sunaegis', 2, 3],
        ['off_lantern', 3, 3],
      ];
      for (const [k, col, row] of map) {
        const url = this.cropDataUrl('arsenal', col * cw, row * ch, cw, ch, 64);
        if (url) this.icons[k] = url;
      }
    }

    // 3. Equipment 4 classes (1024x1024 -> 4x4 grid -> 256x256)
    const eq = this.surfaces.get('equipment');
    if (eq) {
      const cw = eq.width / 4;
      const ch = eq.height / 4;
      const classes = ['iron', 'sun', 'shadow', 'alchemist'];
      classes.forEach((cls, col) => {
        const h = this.cropDataUrl('equipment', col * cw, 1 * ch, cw, ch, 64);
        const chs = this.cropDataUrl('equipment', col * cw, 2 * ch, cw, ch, 64);
        const bt = this.cropDataUrl('equipment', col * cw, 3 * ch, cw, ch, 64);
        if (h) this.icons[`helm_${cls}`] = h;
        if (chs) this.icons[`chest_${cls}`] = chs;
        if (bt) this.icons[`boots_${cls}`] = bt;
      });
    }

    // 4. Capes (1024x1024 -> 4x4 grid, row 0 has clean front icons)
    const cp = this.surfaces.get('rig_capes');
    if (cp) {
      const cw = cp.width / 4;
      const ch = cp.height / 4;
      const classes = ['iron', 'sun', 'shadow', 'alchemist'];
      classes.forEach((cls, col) => {
        const url = this.cropDataUrl('rig_capes', col * cw, 0, cw, ch, 64);
        if (url) this.icons[`cape_${cls}`] = url;
      });
    }

    // 5. Mount thumbnails (1024x256 -> 4 frames of 256x256)
    const mountKeys = [
      'mount_fire_drake_run',
      'mount_water_leviathan_run',
      'mount_wind_griffin_run',
      'mount_earth_scorpion_run',
      'mount_mythic_dragon_run',
    ];
    for (const mk of mountKeys) {
      const surf = this.surfaces.get(mk);
      if (surf) {
        const fw = surf.width / 4;
        const url = this.cropDataUrl(mk, 0, 0, fw, surf.height, 84);
        if (url) this.icons[mk] = url;
      }
    }

    // 6. Hero portrait from hero_walk_mine frame 0 (top-left head crop)
    const hw = this.surfaces.get('hero_walk_mine');
    if (hw) {
      const fw = hw.width / 4;
      const fh = hw.height / 2;
      this.heroPortraitUrl = this.cropDataUrl('hero_walk_mine', fw * 0.2, 0, fw * 0.65, fh * 0.52, 64);
    }
  }
}
