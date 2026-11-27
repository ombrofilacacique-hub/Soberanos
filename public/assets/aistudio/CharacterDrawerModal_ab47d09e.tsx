import React, { useMemo, useState } from 'react';
import {
  X,
  Lock,
  Hammer,
  Sparkles,
  Check,
  ArrowUp,
  ArrowDown,
  Minus,
  Coins,
  Swords,
} from 'lucide-react';
import {
  ElementId,
  EquipSlot,
  GearItem,
  HudSnapshot,
  MountId,
} from '../data/gameTypes';
import {
  ALCHEMY_REACTIONS,
  ALL_EQUIP_SLOTS,
  AWAKENED_AFFIXES,
  ELEMENTS,
  FORGE_MULTIPLIERS,
  MOUNT_LIST,
  RARITY_CONFIG,
  SLOT_LABELS,
  compareGearStats,
  getForgeSuccessChance,
  getForgeUpgradeCost,
  getItemSellPrice,
  getWeaponSkillsForWeapon,
  resolveAlchemyReaction,
} from '../data/rpgConfig';

export type DrawerTab = 'equip' | 'forge' | 'alchemy' | 'mounts';

interface CharacterDrawerModalProps {
  snapshot: HudSnapshot;
  initialTab: DrawerTab;
  onClose: () => void;
  onEquipItem: (uid: string) => void;
  onUnequipSlot: (slot: EquipSlot) => void;
  onSellItem: (uid: string) => void;
  onForgeItem: (uid: string) => { succeeded: boolean; message: string };
  onSetAlchemyCores: (a: ElementId, b: ElementId) => void;
  onSocketSeal: (uid: string, slotIdx: number, el: ElementId) => void;
  onSelectMount: (mountId: MountId) => void;
  onOpenRelicChest: () => GearItem | null;
}

const ELEMENT_ORDER: ElementId[] = ['fire', 'water', 'earth', 'wind'];
const EQUIP_SLOTS: EquipSlot[] = ALL_EQUIP_SLOTS;

export const CharacterDrawerModal: React.FC<CharacterDrawerModalProps> = ({
  snapshot,
  initialTab,
  onClose,
  onEquipItem,
  onUnequipSlot,
  onSellItem,
  onForgeItem,
  onSetAlchemyCores,
  onSocketSeal,
  onSelectMount,
  onOpenRelicChest,
}) => {
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  // In the 'equip' tab, starts null so clicking any item opens the side comparison popup.
  const [inspectedUid, setInspectedUid] = useState<string | null>(null);
  const [forgeUid, setForgeUid] = useState<string | null>(
    snapshot.equipped.weapon?.uid ?? snapshot.inventory[0]?.uid ?? null
  );
  const [forgeFeedback, setForgeFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [chestResult, setChestResult] = useState<GearItem | null>(null);
  const [sealElement, setSealElement] = useState<ElementId>('fire');

  const allGear = useMemo(() => {
    const list: { item: GearItem; isEquipped: boolean }[] = [];
    for (const slot of EQUIP_SLOTS) {
      const eq = snapshot.equipped[slot];
      if (eq) list.push({ item: eq, isEquipped: true });
    }
    for (const inv of snapshot.inventory) {
      list.push({ item: inv, isEquipped: false });
    }
    return list;
  }, [snapshot.equipped, snapshot.inventory]);

  const inspectedEntry = useMemo(() => {
    if (!inspectedUid) return null;
    return allGear.find((g) => g.item.uid === inspectedUid) ?? null;
  }, [allGear, inspectedUid]);

  const forgeEntry = useMemo(() => {
    return allGear.find((g) => g.item.uid === forgeUid) ?? allGear[0] ?? null;
  }, [allGear, forgeUid]);

  const activeReaction = ALCHEMY_REACTIONS[resolveAlchemyReaction(snapshot.alchemyCores[0], snapshot.alchemyCores[1])];
  const reactionIcon = snapshot.icons[activeReaction.iconKey];
  const goldIcon = snapshot.icons['loot_gold_ore'];
  const sapIcon = snapshot.icons['loot_sap_crystal'];
  const chestIcon = snapshot.icons['loot_relic_chest'];

  const renderGearIcon = (item: GearItem, sizeClass = 'w-11 h-11') => {
    const src = snapshot.icons[item.iconKey];
    const rCfg = RARITY_CONFIG[item.rarity];
    return (
      <div
        className={`relative ${sizeClass} shrink-0 flex items-center justify-center p-1`}
        style={{
          backgroundColor: rCfg.bg,
          border: `2px solid ${rCfg.border}`,
        }}
      >
        {src ? (
          <img src={src} alt={item.name} className="w-full h-full object-contain pixel-sprite" />
        ) : null}
        {item.upgradeLevel > 0 ? (
          <span className="absolute top-0 right-0 px-1 bg-[#19140f]/90 text-[8px] font-bold text-[#ffe073]">
            +{item.upgradeLevel}
          </span>
        ) : null}
        {item.handedness ? (
          <span className="absolute bottom-0 left-0 px-1 bg-[#19140f]/90 text-[7px] font-bold text-[#3ee6d0]">
            {item.handedness === '2H' ? '2M' : '1M'}
          </span>
        ) : null}
      </div>
    );
  };

  const showSideInspector = tab === 'equip' && inspectedEntry !== null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-3">
      <div className="relative flex flex-col sm:flex-row items-center sm:items-stretch justify-center gap-2 w-full max-w-[890px] max-h-[92vh]">
        {/* ==================== MAIN BACKPACK / CHARACTER PANEL ==================== */}
        <div
          data-testid="character-drawer-modal"
          className={`pixel-panel w-full ${
            showSideInspector ? 'sm:max-w-[560px]' : 'sm:max-w-[640px]'
          } max-h-[92vh] flex flex-col overflow-hidden`}
        >
          {/* Header & Tabs */}
          <div className="bg-[#231a12] border-b-2 border-[#75562e] px-3 pt-2.5 pb-2 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                {snapshot.heroPortraitUrl ? (
                  <img
                    src={snapshot.heroPortraitUrl}
                    alt="Herói"
                    className="w-7 h-7 border border-[#f5c04f] bg-[#19140f] pixel-sprite shrink-0"
                  />
                ) : null}
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#f5c04f] truncate">
                    PERSONAGEM &amp; MOCHILA
                  </div>
                  <div className="text-[10px] text-[#cbb694] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>POW <strong className="text-[#ffe073]">{snapshot.stats.pow}</strong></span>
                    <span>ATK {snapshot.stats.atk}</span>
                    <span>DEF {snapshot.stats.def}</span>
                    <span>HP {snapshot.stats.maxHp}</span>
                    <span className="text-[#ffe073] font-bold">· {snapshot.gold} Ouro</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                data-testid="drawer-close-btn"
                aria-label="Fechar mochila"
                className="pixel-btn px-2 py-1 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['equip', 'MOCHILA'],
                  ['forge', 'FORJA +10'],
                  ['alchemy', 'ALQUIMIA'],
                  ['mounts', 'SOBERANOS'],
                ] as [DrawerTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`drawer-tab-${id}`}
                  onClick={() => {
                    setTab(id);
                    setForgeFeedback(null);
                  }}
                  className={`py-1.5 text-[10px] sm:text-xs font-bold border-2 cursor-pointer transition-colors ${
                    tab === id
                      ? 'bg-[#f5c04f] border-[#fff0b3] text-[#19140f]'
                      : 'bg-[#2a1f16] border-[#6e522d] text-[#d6c29f] hover:border-[#f5c04f]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#19140f]">
            {/* ==================== TAB 1: MOCHILA & EQUIPAMENTOS ==================== */}
            {tab === 'equip' ? (
              <div className="space-y-3">
                {/* Top Stats Summary & Relic Chest Opener */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#231a12] border border-[#5e4426] p-2 text-[10px]">
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[#e8d5b3]">
                    <span>ASPD <strong className="text-[#3ee6d0]">{snapshot.stats.aspd}/s</strong></span>
                    <span>PEN <strong className="text-[#ffb35c]">{snapshot.stats.pen}%</strong></span>
                    <span>ESQ <strong className="text-[#7cd2ff]">{snapshot.stats.evade}%</strong></span>
                    <span>ALCANCE <strong className="text-[#f5c04f]">{snapshot.stats.range}m</strong></span>
                  </div>
                  {snapshot.relicChests > 0 ? (
                    <button
                      type="button"
                      data-testid="open-chest-btn"
                      onClick={() => setChestResult(onOpenRelicChest())}
                      className="pixel-btn pixel-btn-gold px-2.5 py-1 flex items-center gap-1.5 text-[10px] font-bold"
                    >
                      {chestIcon ? <img src={chestIcon} alt="Baú" className="w-4 h-4 pixel-sprite" /> : null}
                      <span>ABRIR BAÚ ({snapshot.relicChests})</span>
                    </button>
                  ) : null}
                </div>

                {chestResult ? (
                  <div className="p-2 bg-[#292012] border border-[#f5c04f] flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {renderGearIcon(chestResult, 'w-9 h-9')}
                      <div>
                        <div className="text-[10px] text-[#3ee6d0] font-bold">RELÍQUIA OBTIDA!</div>
                        <div className="font-bold" style={{ color: RARITY_CONFIG[chestResult.rarity].color }}>
                          {chestResult.name}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onEquipItem(chestResult.uid);
                        setInspectedUid(chestResult.uid);
                        setChestResult(null);
                      }}
                      className="pixel-btn pixel-btn-gold px-2.5 py-1 text-[10px] font-bold"
                    >
                      EQUIPAR
                    </button>
                  </div>
                ) : null}

                {/* 8 Independent Modular Equipment Slots */}
                <div>
                  <div className="text-[10px] font-bold text-[#c7b08a] mb-1.5 uppercase">
                    Equipados ({EQUIP_SLOTS.length} slots)
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {EQUIP_SLOTS.map((slot) => {
                      const item = snapshot.equipped[slot];
                      const lockedBy2H = slot === 'offhand' && snapshot.stats.offhandLockedBy2H;
                      const isSelected = item && inspectedEntry?.item.uid === item.uid;
                      return (
                        <button
                          key={slot}
                          type="button"
                          data-testid={`equip-slot-${slot}`}
                          onClick={() => {
                            if (item) {
                              setInspectedUid((prev) => (prev === item.uid ? null : item.uid));
                              setForgeUid(item.uid);
                            }
                          }}
                          className={`p-1.5 flex flex-col items-center gap-1 border-2 cursor-pointer transition-colors ${
                            lockedBy2H
                              ? 'bg-[#1d1414] border-[#783838] opacity-85'
                              : isSelected
                                ? 'bg-[#332617] border-[#ffe073]'
                                : 'bg-[#241b13] border-[#5e4426] hover:border-[#c9933b]'
                          }`}
                        >
                          <div className="text-[8px] font-bold text-[#c7b08a] truncate w-full text-center">
                            {SLOT_LABELS[slot].replace(' Principal', '').replace(' Secundária', ' Sec.')}
                          </div>
                          {lockedBy2H ? (
                            <div className="w-10 h-10 bg-[#140e0d] border border-[#8f3838] flex flex-col items-center justify-center gap-0.5 text-[#ff7373]">
                              <Lock className="w-3.5 h-3.5" />
                              <span className="text-[8px] font-bold">2M</span>
                            </div>
                          ) : item ? (
                            renderGearIcon(item, 'w-10 h-10')
                          ) : (
                            <div className="w-10 h-10 bg-[#16110d] border border-dashed border-[#5c462e] flex items-center justify-center text-[8px] text-[#6e5a44]">
                              VAZIO
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Inventory Grid */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold text-[#c7b08a] uppercase">
                      Mochila ({snapshot.inventory.length} itens)
                    </span>
                    <span className="text-[9px] text-[#9c8769]">
                      Clique em um item para comparar e vender
                    </span>
                  </div>
                  {snapshot.inventory.length === 0 ? (
                    <div className="p-4 text-center text-[11px] text-[#8c7a62] border border-dashed border-[#4f3a20] bg-[#1f1710]">
                      Sua mochila está vazia. Derrote monstros ou abra Baús de Relíquias!
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                      {snapshot.inventory.map((item) => {
                        const isSelected = inspectedEntry?.item.uid === item.uid;
                        const sellGold = getItemSellPrice(item);
                        return (
                          <button
                            key={item.uid}
                            type="button"
                            data-testid={`bag-item-${item.templateId}`}
                            onClick={() => {
                              setInspectedUid(item.uid);
                              setForgeUid(item.uid);
                            }}
                            className={`p-1.5 flex flex-col items-center gap-1 border-2 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#362815] border-[#ffe073]'
                                : 'bg-[#221911] border-[#4f3a20] hover:border-[#c9933b]'
                            }`}
                          >
                            {renderGearIcon(item, 'w-10 h-10')}
                            <span className="text-[8px] text-[#e8d5b3] truncate w-full text-center leading-tight">
                              {item.name}
                            </span>
                            <span className="text-[7px] text-[#e5be63] font-bold tabular-nums leading-none">
                              {sellGold}g
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* ==================== TAB 2: FORJA +0 A +10 ==================== */}
            {tab === 'forge' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 bg-[#241b13] border border-[#6e522d] p-2 text-[10px]">
                  <div className="flex items-center gap-1.5 text-[#ffe073] font-bold">
                    {goldIcon ? <img src={goldIcon} alt="Ouro" className="w-4 h-4 pixel-sprite" /> : null}
                    <span>Ouro: {snapshot.gold}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#3ee6d0] font-bold">
                    {sapIcon ? <img src={sapIcon} alt="Seiva" className="w-4 h-4 pixel-sprite" /> : null}
                    <span>Seiva: {snapshot.sapCrystals}</span>
                  </div>
                  <div className="text-right text-[#ff9c4a] font-bold">
                    Pontos de Forja: {snapshot.forgePoints}
                  </div>
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {allGear.map(({ item, isEquipped }) => (
                    <button
                      key={item.uid}
                      type="button"
                      onClick={() => {
                        setForgeUid(item.uid);
                        setForgeFeedback(null);
                      }}
                      className={`p-1 flex flex-col items-center gap-0.5 shrink-0 border-2 cursor-pointer ${
                        forgeEntry?.item.uid === item.uid
                          ? 'bg-[#332617] border-[#ffe073]'
                          : 'bg-[#221911] border-[#4f3a20]'
                      }`}
                    >
                      {renderGearIcon(item, 'w-10 h-10')}
                      <span className="text-[7px] text-[#c7b08a]">{isEquipped ? 'EQP' : 'BAG'}</span>
                    </button>
                  ))}
                </div>

                {forgeEntry ? (() => {
                  const it = forgeEntry.item;
                  const maxed = it.upgradeLevel >= 10;
                  const nextLv = Math.min(10, it.upgradeLevel + 1);
                  const cost = getForgeUpgradeCost(it.upgradeLevel);
                  const chancePct = Math.round(
                    getForgeSuccessChance(it.upgradeLevel, snapshot.forgePoints, snapshot.profession) * 100
                  );
                  const curMult = FORGE_MULTIPLIERS[it.upgradeLevel];
                  const nextMult = FORGE_MULTIPLIERS[nextLv];
                  const canPay = !maxed && snapshot.gold >= cost.gold && snapshot.sapCrystals >= cost.sap;

                  return (
                    <div className="bg-[#241b13] border-2 border-[#8c6630] p-3 space-y-3">
                      <div className="flex items-center gap-3">
                        {renderGearIcon(it, 'w-14 h-14')}
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold" style={{ color: RARITY_CONFIG[it.rarity].color }}>
                            {it.name} <span className="text-[#ffe073]">+{it.upgradeLevel}</span>
                          </div>
                          <div className="text-[10px] text-[#cbb694] mt-0.5">
                            Multiplicador: <strong>{curMult.toFixed(2)}x</strong>
                            {!maxed ? (
                              <span className="text-[#6ef08c]"> → {nextMult.toFixed(2)}x (+{nextLv})</span>
                            ) : (
                              <span className="text-[#ffe073]"> (MÁXIMO)</span>
                            )}
                          </div>
                          <div className="text-[9px] text-[#a89477] mt-0.5">
                            Nunca quebra o item! +5 e +10 despertam Afixos PvE/PvP.
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div className="p-2 bg-[#19140f] border border-[#5e4426]">
                          <div className="text-[#f5c04f] font-bold">Afixo +5</div>
                          <div className="text-[#cbb694]">
                            {it.affixes[0]
                              ? `${AWAKENED_AFFIXES[it.affixes[0]].name} — ${AWAKENED_AFFIXES[it.affixes[0]].desc}`
                              : 'Desperta ao atingir +5'}
                          </div>
                        </div>
                        <div className="p-2 bg-[#19140f] border border-[#5e4426]">
                          <div className="text-[#3ee6d0] font-bold">Afixo +10</div>
                          <div className="text-[#cbb694]">
                            {it.affixes[1]
                              ? `${AWAKENED_AFFIXES[it.affixes[1]].name} — ${AWAKENED_AFFIXES[it.affixes[1]].desc}`
                              : 'Desperta ao atingir +10'}
                          </div>
                        </div>
                      </div>

                      {forgeFeedback ? (
                        <div
                          data-testid="forge-feedback"
                          className={`p-2 border text-xs font-bold ${
                            forgeFeedback.ok
                              ? 'bg-[#132b1c] border-[#6ef08c] text-[#98ffb0]'
                              : 'bg-[#2e1c14] border-[#ff9b3d] text-[#ffd09e]'
                          }`}
                        >
                          {forgeFeedback.text}
                        </div>
                      ) : null}

                      {!maxed ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#5e4426]">
                          <div className="space-y-0.5 text-[10px]">
                            <div className="text-[#e8d5b3]">
                              Custo: <strong className="text-[#ffe073]">{cost.gold} Ouro</strong> +{' '}
                              <strong className="text-[#3ee6d0]">{cost.sap} Seiva</strong>
                            </div>
                            <div className="text-[#cbb694]">
                              Chance de sucesso:{' '}
                              <strong className={chancePct === 100 ? 'text-[#6ef08c]' : 'text-[#ffae42]'}>
                                {chancePct}%
                              </strong>
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid="forge-upgrade-btn"
                            disabled={!canPay}
                            onClick={() => {
                              const r = onForgeItem(it.uid);
                              setForgeFeedback({ ok: r.succeeded, text: r.message });
                            }}
                            className="pixel-btn pixel-btn-gold px-4 py-2 text-xs font-bold flex items-center gap-1.5 disabled:opacity-45"
                          >
                            <Hammer className="w-4 h-4" />
                            <span>FORJAR PARA +{nextLv}</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })() : null}
              </div>
            ) : null}

            {/* ==================== TAB 3: ALQUIMIA & SELOS ==================== */}
            {tab === 'alchemy' ? (
              <div className="space-y-3">
                <div className="bg-[#241b13] border-2 border-[#f5c04f] p-3 flex items-center gap-3">
                  <div className="w-14 h-14 bg-[#17120e] border-2 border-[#f5c04f] flex items-center justify-center p-1 shrink-0">
                    {reactionIcon ? (
                      <img
                        src={reactionIcon}
                        alt={activeReaction.name}
                        className="w-full h-full object-contain pixel-sprite"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-[#3ee6d0] uppercase font-bold">
                      Reação Alquímica Ativa
                    </div>
                    <div
                      data-testid="active-reaction-name"
                      className="text-sm font-bold"
                      style={{ color: activeReaction.color }}
                    >
                      {activeReaction.name}
                    </div>
                    <div className="text-[10px] text-[#e8d5b3] mt-0.5">{activeReaction.summary}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[0, 1].map((coreIdx) => (
                    <div key={coreIdx} className="bg-[#221911] border border-[#5e4426] p-2.5 space-y-2">
                      <div className="text-[10px] font-bold text-[#f5c04f]">
                        NÚCLEO {coreIdx === 0 ? 'PRIMÁRIO (A)' : 'SECUNDÁRIO (B)'}
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {ELEMENT_ORDER.map((el) => {
                          const info = ELEMENTS[el];
                          const isPicked = snapshot.alchemyCores[coreIdx] === el;
                          const elIcon = snapshot.icons[info.iconKey];
                          return (
                            <button
                              key={el}
                              type="button"
                              data-testid={`core-${coreIdx}-${el}`}
                              onClick={() => {
                                const nextA = coreIdx === 0 ? el : snapshot.alchemyCores[0];
                                const nextB = coreIdx === 1 ? el : snapshot.alchemyCores[1];
                                onSetAlchemyCores(nextA, nextB);
                              }}
                              className={`p-1.5 flex flex-col items-center gap-1 border-2 cursor-pointer ${
                                isPicked
                                  ? 'bg-[#362815] border-[#ffe073]'
                                  : 'bg-[#19140f] border-[#4a3721] hover:border-[#c9933b]'
                              }`}
                            >
                              {elIcon ? (
                                <img src={elIcon} alt={info.name} className="w-7 h-7 pixel-sprite" />
                              ) : null}
                              <span className="text-[8px] font-bold" style={{ color: info.color }}>
                                {info.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                  {(['ember_storm', 'petrifying_mud', 'magma_armor', 'mist_step'] as const).map((rid) => {
                    const r = ALCHEMY_REACTIONS[rid];
                    const active = activeReaction.id === rid;
                    return (
                      <button
                        key={rid}
                        type="button"
                        data-testid={`preset-reaction-${rid}`}
                        onClick={() => onSetAlchemyCores(r.cores[0], r.cores[1])}
                        className={`p-2 text-left border flex items-center gap-2 cursor-pointer ${
                          active
                            ? 'bg-[#2e2415] border-[#f5c04f]'
                            : 'bg-[#201811] border-[#4f3a20] hover:border-[#c9933b]'
                        }`}
                      >
                        {snapshot.icons[r.iconKey] ? (
                          <img
                            src={snapshot.icons[r.iconKey]}
                            alt={r.name}
                            className="w-7 h-7 shrink-0 pixel-sprite"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <div className="font-bold truncate" style={{ color: r.color }}>
                            {r.name}
                          </div>
                          <div className="text-[#a89477] truncate">
                            {ELEMENTS[r.cores[0]].name} + {ELEMENTS[r.cores[1]].name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {forgeEntry ? (
                  <div className="bg-[#221911] border border-[#5e4426] p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[10px] font-bold text-[#f5c04f]">
                        ENCAIXAR SELOS EM: {forgeEntry.item.name}
                      </div>
                      <div className="flex items-center gap-1">
                        {ELEMENT_ORDER.map((el) => (
                          <button
                            key={el}
                            type="button"
                            onClick={() => setSealElement(el)}
                            className={`px-1.5 py-0.5 text-[9px] border cursor-pointer ${
                              sealElement === el
                                ? 'bg-[#362815] border-[#ffe073] text-white'
                                : 'bg-[#19140f] border-[#4f3a20] text-[#b9a585]'
                            }`}
                          >
                            {ELEMENTS[el].name} ({snapshot.sealStock[el] ?? 0})
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {forgeEntry.item.seals.map((sl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onSocketSeal(forgeEntry.item.uid, idx, sealElement)}
                          className="px-2.5 py-1.5 bg-[#19140f] border-2 border-[#6e522d] hover:border-[#3ee6d0] flex items-center gap-1.5 text-[10px] cursor-pointer"
                        >
                          {sl ? (
                            <>
                              {snapshot.icons[ELEMENTS[sl].iconKey] ? (
                                <img
                                  src={snapshot.icons[ELEMENTS[sl].iconKey]}
                                  alt={ELEMENTS[sl].name}
                                  className="w-5 h-5 pixel-sprite"
                                />
                              ) : null}
                              <span style={{ color: ELEMENTS[sl].color }}>{ELEMENTS[sl].sealLabel}</span>
                            </>
                          ) : (
                            <span className="text-[#8f7c63]">+ Slot {idx + 1} ({ELEMENTS[sealElement].name})</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* ==================== TAB 4: 5 SOBERANOS (MONTARIAS) ==================== */}
            {tab === 'mounts' ? (
              <div className="space-y-2.5">
                <div className="text-[11px] text-[#cbb694]">
                  Escolha seu Soberano para cavalgar pelas dunas. Pressione <strong className="text-[#f5c04f]">M</strong> ou o botão MONTAR a qualquer momento.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MOUNT_LIST.map((m) => {
                    const isActive = snapshot.selectedMount === m.id;
                    const iconUrl = snapshot.icons[m.runKey];
                    return (
                      <div
                        key={m.id}
                        data-testid={`mount-card-${m.id}`}
                        className={`p-2.5 border-2 flex items-center gap-3 ${
                          isActive
                            ? 'bg-[#2e2315] border-[#f5c04f]'
                            : 'bg-[#211811] border-[#594124]'
                        }`}
                      >
                        <div className="w-16 h-14 bg-[#16110c] border border-[#5e4426] flex items-center justify-center p-1 shrink-0">
                          {iconUrl ? (
                            <img src={iconUrl} alt={m.name} className="w-full h-full object-contain pixel-sprite" />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs font-bold text-[#f7e7c4] truncate">{m.name}</div>
                          <div className="text-[10px] flex items-center gap-2">
                            <span style={{ color: m.particleColor }}>● {m.elementLabel}</span>
                            <span className="text-[#6ef08c]">+{m.speedBonus} VEL</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectMount(m.id)}
                            className={`pixel-btn px-2.5 py-1 text-[9px] font-bold flex items-center gap-1 ${
                              isActive ? 'pixel-btn-gold' : ''
                            }`}
                          >
                            {isActive && snapshot.mounted ? (
                              <>
                                <Check className="w-3 h-3" /> MONTADO
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3" /> MONTAR AGORA
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* ==================== SIDE ITEM INSPECTION & COMPARISON POPOVER ==================== */}
        {showSideInspector && inspectedEntry ? (() => {
          const item = inspectedEntry.item;
          const equippedInSlot = snapshot.equipped[item.slot];
          const compRows = compareGearStats(item, inspectedEntry.isEquipped ? item : equippedInSlot);
          const sellPrice = getItemSellPrice(item);
          const weaponSkills = item.slot === 'weapon' ? getWeaponSkillsForWeapon(item) : null;
          const offhandBlocked =
            !inspectedEntry.isEquipped &&
            item.slot === 'offhand' &&
            snapshot.stats.offhandLockedBy2H;

          return (
            <div
              data-testid="item-compare-popover"
              className="pixel-panel w-full sm:w-[290px] shrink-0 max-h-[82vh] sm:max-h-[92vh] flex flex-col overflow-hidden border-[#f5c04f] shadow-2xl"
            >
              {/* Popover Header */}
              <div className="bg-[#281e15] border-b-2 border-[#75562e] p-2.5 flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  {renderGearIcon(item, 'w-12 h-12')}
                  <div className="min-w-0">
                    <div
                      className="text-xs font-bold leading-snug"
                      style={{ color: RARITY_CONFIG[item.rarity].color }}
                    >
                      {item.name}
                      {item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : ''}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                      <span className="px-1.5 py-0.5 bg-[#19140f] border border-[#5e4426] text-[8px] font-bold text-[#cbb694]">
                        {SLOT_LABELS[item.slot]}
                      </span>
                      <span className="px-1.5 py-0.5 bg-[#19140f] border border-[#5e4426] text-[8px] text-[#e8d5b3]">
                        {RARITY_CONFIG[item.rarity].label}
                      </span>
                      {item.handedness ? (
                        <span className="px-1.5 py-0.5 bg-[#152d2a] border border-[#3ee6d0] text-[8px] text-[#3ee6d0] font-bold">
                          {item.handedness === '2H' ? '2M' : '1M'}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="compare-close-btn"
                  aria-label="Fechar detalhes do item"
                  onClick={() => setInspectedUid(null)}
                  className="pixel-btn p-1 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Popover Body */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 bg-[#1a140f]">
                <div className="text-[10px] text-[#bda887] leading-snug">{item.description}</div>

                {/* Comparison Header */}
                <div className="bg-[#231a12] border border-[#5e4426] p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[9px] font-bold border-b border-[#4a361e] pb-1">
                    <span className="text-[#f5c04f] uppercase">
                      {inspectedEntry.isEquipped ? 'Atributos Equipados' : 'Comparar vs. Equipado'}
                    </span>
                    {!inspectedEntry.isEquipped ? (
                      <span className="text-[#9e8a6e] truncate max-w-[115px]">
                        {equippedInSlot ? equippedInSlot.name : 'Slot vazio'}
                      </span>
                    ) : (
                      <span className="text-[#6ef08c]">EM USO</span>
                    )}
                  </div>

                  {/* Attribute Delta Rows */}
                  <div className="space-y-1" data-testid="compare-stats-list">
                    {compRows.map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between text-[10px] font-bold"
                      >
                        <span className="text-[#c9b492]">{row.label}</span>
                        <div className="flex items-center gap-2 tabular-nums">
                          <span className="text-[#fff2d6]">
                            {row.value > 0 ? `+${row.value}` : row.value}
                            {row.suffix}
                          </span>
                          {!inspectedEntry.isEquipped ? (
                            row.delta > 0 ? (
                              <span
                                data-testid={`compare-delta-${row.key}`}
                                className="inline-flex items-center gap-0.5 text-[#6ef08c] min-w-[46px] justify-end"
                              >
                                <ArrowUp className="w-3 h-3 shrink-0" />
                                +{row.delta}
                                {row.suffix}
                              </span>
                            ) : row.delta < 0 ? (
                              <span
                                data-testid={`compare-delta-${row.key}`}
                                className="inline-flex items-center gap-0.5 text-[#ff6b6b] min-w-[46px] justify-end"
                              >
                                <ArrowDown className="w-3 h-3 shrink-0" />
                                {row.delta}
                                {row.suffix}
                              </span>
                            ) : (
                              <span
                                data-testid={`compare-delta-${row.key}`}
                                className="inline-flex items-center gap-0.5 text-[#8f7e67] min-w-[46px] justify-end"
                              >
                                <Minus className="w-2.5 h-2.5 shrink-0" />
                                0{row.suffix}
                              </span>
                            )
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Weapon Inherited 3 Skills Preview */}
                {weaponSkills ? (
                  <div className="bg-[#211811] border border-[#5e4426] p-2 space-y-1">
                    <div className="flex items-center gap-1 text-[9px] font-bold text-[#3ee6d0] uppercase">
                      <Swords className="w-3 h-3" />
                      <span>Skills Herdadas (3)</span>
                    </div>
                    {weaponSkills.map((sk, idx) => (
                      <div
                        key={sk.id}
                        className="flex items-center justify-between gap-1 text-[9px] bg-[#17110c] px-1.5 py-1 border border-[#3d2d1a]"
                      >
                        <span className="font-bold truncate" style={{ color: sk.accent }}>
                          {idx + 1}. {sk.name}
                        </span>
                        <span className="text-[#a89477] shrink-0 tabular-nums">
                          {sk.cooldownSec}s
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {/* Awakened Affixes */}
                {item.affixes.length > 0 ? (
                  <div className="space-y-1 text-[9px] text-[#3ee6d0]">
                    {item.affixes.map((af) => (
                      <div key={af} className="px-1.5 py-1 bg-[#122a27] border border-[#3ee6d0]">
                        ★ {AWAKENED_AFFIXES[af].name}: {AWAKENED_AFFIXES[af].desc}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Popover Footer Actions */}
              <div className="p-2.5 bg-[#231a12] border-t-2 border-[#75562e] space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  {inspectedEntry.isEquipped ? (
                    <button
                      type="button"
                      onClick={() => {
                        onUnequipSlot(item.slot);
                      }}
                      className="pixel-btn py-1.5 text-[10px] font-bold"
                    >
                      DESEQUIPAR
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="equip-selected-btn"
                      disabled={offhandBlocked}
                      onClick={() => {
                        onEquipItem(item.uid);
                      }}
                      className="pixel-btn pixel-btn-gold py-1.5 text-[10px] font-bold disabled:opacity-45"
                    >
                      EQUIPAR
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setForgeUid(item.uid);
                      setTab('forge');
                    }}
                    className="pixel-btn py-1.5 text-[10px] font-bold text-[#f5c04f] flex items-center justify-center gap-1"
                  >
                    <Hammer className="w-3 h-3" />
                    FORJAR
                  </button>
                </div>

                {!inspectedEntry.isEquipped ? (
                  <button
                    type="button"
                    data-testid="sell-item-btn"
                    onClick={() => {
                      onSellItem(item.uid);
                      setInspectedUid(null);
                    }}
                    className="w-full py-1.5 border-2 border-[#c98b32] bg-[#4a2614] hover:bg-[#5e3018] text-[#ffe19c] text-[10px] font-bold flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-0.5"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#ffe073]" />
                    <span>VENDER (+{sellPrice} OURO)</span>
                  </button>
                ) : null}
              </div>
            </div>
          );
        })() : null}
      </div>
    </div>
  );
};
