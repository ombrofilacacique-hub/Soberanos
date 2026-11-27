import React from 'react';
import { HudSnapshot } from '../data/gameTypes';

interface TitleOverlayProps {
  snapshot: HudSnapshot;
  hasExistingSave: boolean;
  onEnter: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  snapshot,
  hasExistingSave,
  onEnter,
}) => {
  const ready = snapshot.assetsReady;
  const pct = Math.min(
    100,
    Math.round((snapshot.assetsLoadedCount / Math.max(1, snapshot.assetsTotalCount)) * 100)
  );
  const heroUrl = snapshot.heroPortraitUrl;
  const mountUrl = snapshot.icons['mount_mythic_dragon_run'] || snapshot.icons['mount_fire_drake_run'];
  const sapUrl = snapshot.icons['loot_sap_crystal'];

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center p-4 select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(25, 20, 15, 0.36) 0%, rgba(16, 11, 8, 0.86) 100%)',
      }}
    >
      <div className="pixel-panel w-full max-w-[440px] p-5 sm:p-7 flex flex-col items-center text-center gap-4">
        {/* Emblem Row with Real Pixel Sprites */}
        <div className="flex items-center justify-center gap-3">
          {heroUrl ? (
            <div className="w-14 h-14 bg-[#261d14] border-2 border-[#f5c04f] flex items-center justify-center p-1">
              <img
                src={heroUrl}
                alt="Herói"
                className="w-full h-full object-contain pixel-sprite"
              />
            </div>
          ) : null}
          {mountUrl ? (
            <div className="w-20 h-14 bg-[#261d14] border-2 border-[#f5c04f] flex items-center justify-center p-1">
              <img
                src={mountUrl}
                alt="Soberano"
                className="w-full h-full object-contain pixel-sprite"
              />
            </div>
          ) : null}
          {sapUrl ? (
            <div className="w-14 h-14 bg-[#172826] border-2 border-[#3ee6d0] flex items-center justify-center p-1">
              <img
                src={sapUrl}
                alt="Cristal de Seiva"
                className="w-full h-full object-contain pixel-sprite"
              />
            </div>
          ) : null}
        </div>

        {/* Game Title */}
        <div className="space-y-1.5">
          <div className="text-[10px] tracking-[0.22em] text-[#3ee6d0] uppercase">
            MMORPG DE DESERTO PIXEL-ART
          </div>
          <h1
            className="text-xl sm:text-2xl leading-tight text-[#f5c04f] tracking-wide"
            style={{
              fontFamily: "'Press Start 2P', monospace",
              textShadow: '0 3px 0 #19140f, 0 0 18px rgba(245, 192, 79, 0.32)',
            }}
          >
            SOBERANOS DAS AREIAS
          </h1>
          <div className="text-xs sm:text-sm text-[#e8d5b3] tracking-wider uppercase">
            O Deserto Petrificado
          </div>
        </div>

        {/* Concise World Pillars */}
        <div className="w-full grid grid-cols-3 gap-2 text-[10px] text-[#d6c29f]">
          <div className="bg-[#241b13] border border-[#6e522d] px-2 py-2">
            <div className="text-[#3ee6d0] font-bold">4 OBELISCOS</div>
            <div className="mt-0.5 text-[9px] text-[#b9a585]">Restaure Oásis &amp; Chefes</div>
          </div>
          <div className="bg-[#241b13] border border-[#6e522d] px-2 py-2">
            <div className="text-[#f5c04f] font-bold">FORJA +10</div>
            <div className="mt-0.5 text-[9px] text-[#b9a585]">Armas 1M / 2M &amp; Alquimia</div>
          </div>
          <div className="bg-[#241b13] border border-[#6e522d] px-2 py-2">
            <div className="text-[#ff9c4a] font-bold">5 SOBERANOS</div>
            <div className="mt-0.5 text-[9px] text-[#b9a585]">Montarias Elementais</div>
          </div>
        </div>

        {/* Asset Loading Progress or Enter CTA */}
        {!ready ? (
          <div className="w-full space-y-1.5 pt-1">
            <div className="flex justify-between text-[10px] text-[#f5c04f]">
              <span>CARREGANDO SPRITES ({snapshot.assetsLoadedCount}/{snapshot.assetsTotalCount})</span>
              <span>{pct}%</span>
            </div>
            <div className="w-full h-3 bg-[#110c09] border border-[#8c6630] p-0.5">
              <div
                className="h-full bg-[#3ee6d0] transition-all duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={onEnter}
          data-testid="enter-desert-btn"
          className="pixel-btn pixel-btn-gold w-full py-3.5 text-sm sm:text-base font-bold tracking-wider uppercase"
        >
          {hasExistingSave ? 'CONTINUAR EXPEDIÇÃO' : 'ENTRAR NO DESERTO'}
        </button>

        <div className="text-[10px] text-[#a89477] leading-relaxed">
          WASD / Setas ou Toque para mover · <span className="text-[#f5c04f]">M</span> Montar ·{' '}
          <span className="text-[#f5c04f]">B</span> Mochila · <span className="text-[#f5c04f]">K</span> Mapa
        </div>
      </div>
    </div>
  );
};
