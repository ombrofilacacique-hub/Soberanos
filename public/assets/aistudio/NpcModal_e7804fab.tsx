import React, { useState } from 'react';
import { X, Sparkles, Hammer, FlaskConical, Check, Pickaxe, Swords } from 'lucide-react';
import { HudSnapshot, ObeliskId, ProfessionId, WorldInteractable } from '../data/gameTypes';
import { PROFESSIONS } from '../data/rpgConfig';
import { DrawerTab } from './CharacterDrawerModal';

interface NpcModalProps {
  entity: WorldInteractable;
  snapshot: HudSnapshot;
  onClose: () => void;
  onChooseProfession: (p: Exclude<ProfessionId, 'none'>) => void;
  onOpenDrawerTab: (tab: DrawerTab) => void;
  onBrewPotions: () => boolean;
  onOpenRelicChest: () => void;
  onDepositObelisk: (obeliskId: ObeliskId, amount: number) => { deposited: number; justRestored: boolean };
}

export const NpcModal: React.FC<NpcModalProps> = ({
  entity,
  snapshot,
  onClose,
  onChooseProfession,
  onOpenDrawerTab,
  onBrewPotions,
  onOpenRelicChest,
  onDepositObelisk,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const obelisk =
    entity.kind === 'obelisk' && entity.obeliskId
      ? snapshot.obelisks.find((o) => o.id === entity.obeliskId) ?? null
      : null;

  const totalSapAvailable = snapshot.sapCrystals + snapshot.cargo.sapCrystals;
  const sapIcon = snapshot.icons['loot_sap_crystal'];
  const potionIcon = snapshot.icons['loot_health_potion'];
  const chestIcon = snapshot.icons['loot_relic_chest'];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div
        data-testid="npc-modal"
        className="pixel-panel w-full max-w-[480px] max-h-[90vh] overflow-y-auto p-4 space-y-3"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-[#5e4426] pb-2">
          <div>
            <div className="text-sm font-bold text-[#f5c04f]">{entity.name}</div>
            <div className="text-[10px] text-[#cbb694]">{entity.title}</div>
          </div>
          <button type="button" onClick={onClose} className="pixel-btn px-2 py-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ==================== MESTRE DA CARAVANA (3 PROFISSÕES) ==================== */}
        {entity.kind === 'caravan_master' ? (
          <div className="space-y-2.5">
            <p className="text-xs text-[#e8d5b3] leading-relaxed">
              “Bem-vindo à Caravana Segura, viajante. Escolha sua especialização para restaurar os Obeliscos e sobreviver ao Deserto Petrificado — você pode trocar de profissão sempre que voltar aqui.”
            </p>
            <div className="space-y-2">
              {(['miner', 'blacksmith', 'boss_hunter'] as const).map((pid) => {
                const p = PROFESSIONS[pid];
                const isSelected = snapshot.profession === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    data-testid={`choose-prof-${pid}`}
                    onClick={() => {
                      onChooseProfession(pid);
                      setNotice(`Profissão ativa: ${p.name}!`);
                    }}
                    className={`w-full text-left p-2.5 border-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#2e2315] border-[#f5c04f]'
                        : 'bg-[#211811] border-[#594124] hover:border-[#c9933b]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-xs" style={{ color: p.accent }}>
                        {pid === 'miner' ? (
                          <Pickaxe className="w-3.5 h-3.5" />
                        ) : pid === 'blacksmith' ? (
                          <Hammer className="w-3.5 h-3.5" />
                        ) : (
                          <Swords className="w-3.5 h-3.5" />
                        )}
                        <span>{p.name}</span>
                      </div>
                      {isSelected ? (
                        <span className="flex items-center gap-0.5 text-[9px] text-[#6ef08c] font-bold">
                          <Check className="w-3 h-3" /> ATIVA
                        </span>
                      ) : null}
                    </div>
                    <ul className="mt-1 space-y-0.5 text-[10px] text-[#d6c29f]">
                      {p.bonuses.map((b, i) => (
                        <li key={i}>• {b}</li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* ==================== FERREIRO DE RELÍQUIAS / FORJA ==================== */}
        {entity.kind === 'relic_smith' || entity.kind === 'forge_station' ? (
          <div className="space-y-3">
            <p className="text-xs text-[#e8d5b3] leading-relaxed">
              “A bigorna da Caravana nunca destrói suas relíquias. Aprimore armas e armaduras até +10 e desperte Afixos lendários de PvE/PvP nos marcos +5 e +10!”
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDrawerTab('forge');
                }}
                className="pixel-btn pixel-btn-gold py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Hammer className="w-4 h-4" /> ABRIR FORJA (+0 a +10)
              </button>
              <button
                type="button"
                disabled={snapshot.relicChests <= 0}
                onClick={() => {
                  onOpenRelicChest();
                  setNotice('Baú de Relíquias aberto! Veja o novo item na Mochila.');
                }}
                className="pixel-btn py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-45"
              >
                {chestIcon ? <img src={chestIcon} alt="Baú" className="w-4 h-4 pixel-sprite" /> : null}
                <span>ABRIR BAÚ ({snapshot.relicChests})</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* ==================== ALQUIMISTA DO OÁSIS ==================== */}
        {entity.kind === 'oasis_alchemist' ? (
          <div className="space-y-3">
            <p className="text-xs text-[#e8d5b3] leading-relaxed">
              “Combine dois Núcleos Elementais para desencadear Reações Alquímicas em combate — ou destile seus Cristais de Seiva em Poções de Vitalidade.”
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDrawerTab('alchemy');
                }}
                className="pixel-btn pixel-btn-gold py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <FlaskConical className="w-4 h-4" /> ALQUIMIA &amp; SELOS
              </button>
              <button
                type="button"
                disabled={snapshot.sapCrystals < 4}
                onClick={() => {
                  const ok = onBrewPotions();
                  setNotice(ok ? '+3 Poções adicionadas ao seu cinto!' : 'Precisa de 4 Cristais de Seiva refinados.');
                }}
                className="pixel-btn py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-45"
              >
                {potionIcon ? <img src={potionIcon} alt="Poção" className="w-4 h-4 pixel-sprite" /> : null}
                <span>+3 POÇÕES (4 SEIVA)</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* ==================== OBELISCO DE RESTAURAÇÃO ==================== */}
        {obelisk ? (
          <div className="space-y-3">
            <div className="p-2.5 bg-[#241b13] border border-[#6e522d] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className={obelisk.restored ? 'text-[#3ee6d0]' : 'text-[#e8d5b3]'}>
                  {obelisk.restored ? 'OÁSIS RESTAURADO!' : 'ENERGIA DE SEIVA'}
                </span>
                <span className="text-[#f5c04f] tabular-nums">
                  {obelisk.restored
                    ? `${Math.ceil(obelisk.oasisRemainingSec)}s restantes`
                    : `${obelisk.sapDeposited} / ${obelisk.sapRequired}`}
                </span>
              </div>
              <div className="w-full h-3.5 bg-[#120d0a] border border-[#5e4426]">
                <div
                  className="h-full transition-all duration-200"
                  style={{
                    width: `${Math.min(100, Math.round((obelisk.sapDeposited / obelisk.sapRequired) * 100))}%`,
                    background: 'linear-gradient(90deg, #1ea395 0%, #3ee6d0 100%)',
                  }}
                />
              </div>
              <div className="text-[10px] text-[#cbb694]">
                Ao atingir 100%, transforma a região em Oásis vivo (+30% loot, veios Nv.3 extras, refino seguro) e desperta um Chefe Mundial com Baú garantido!
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#3ee6d0] bg-[#142624] border border-[#2d7068] px-2.5 py-1.5">
              <span className="flex items-center gap-1.5 font-bold">
                {sapIcon ? <img src={sapIcon} alt="Seiva" className="w-4 h-4 pixel-sprite" /> : null}
                <span>Seiva disponível para canalizar:</span>
              </span>
              <strong className="tabular-nums">{totalSapAvailable}</strong>
            </div>

            {!obelisk.restored ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={totalSapAvailable <= 0}
                  onClick={() => {
                    const r = onDepositObelisk(obelisk.id, 25);
                    if (r.justRestored) {
                      onClose();
                    } else if (r.deposited > 0) {
                      setNotice(`+${r.deposited} Cristais de Seiva canalizados no Obelisco!`);
                    }
                  }}
                  className="pixel-btn py-2 text-xs font-bold disabled:opacity-45"
                >
                  CANALIZAR +25 SEIVA
                </button>
                <button
                  type="button"
                  disabled={totalSapAvailable <= 0}
                  onClick={() => {
                    const r = onDepositObelisk(obelisk.id, 100);
                    if (r.justRestored) {
                      onClose();
                    } else if (r.deposited > 0) {
                      setNotice(`+${r.deposited} Cristais de Seiva canalizados!`);
                    }
                  }}
                  className="pixel-btn pixel-btn-gold py-2 text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-45"
                >
                  <Sparkles className="w-3.5 h-3.5" /> CANALIZAR TUDO
                </button>
              </div>
            ) : (
              <div className="text-xs text-[#6ef08c] font-bold text-center py-1">
                Oásis ativo! Derrote o Chefe Mundial nas redondezas para coletar Relíquias.
              </div>
            )}
          </div>
        ) : null}

        {notice ? (
          <div className="p-2 bg-[#162b26] border border-[#3ee6d0] text-xs font-bold text-[#a6fff4]">
            {notice}
          </div>
        ) : null}
      </div>
    </div>
  );
};
