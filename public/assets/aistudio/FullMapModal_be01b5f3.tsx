import React, { useEffect, useRef } from 'react';
import { X, Compass, Shield, Skull, Sparkles } from 'lucide-react';
import { HudSnapshot } from '../data/gameTypes';
import {
  CARAVAN_RADIUS,
  GOLDEN_SANDS_RADIUS,
  OASIS_RESTORED_RADIUS,
  OCHRE_DUNES_RADIUS,
  WORLD_HALF_SIZE,
} from '../data/worldData';

interface FullMapModalProps {
  snapshot: HudSnapshot;
  onSelectDestination: (tx: number, ty: number) => void;
  onTeleportCaravan: () => void;
  onClose: () => void;
}

export const FullMapModal: React.FC<FullMapModalProps> = ({
  snapshot,
  onSelectDestination,
  onTeleportCaravan,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const half = size / 2;
    const scale = size / (WORLD_HALF_SIZE * 2);
    const toPx = (wx: number, wy: number) => ({ x: half + wx * scale, y: half + wy * scale });

    // 1. Zones
    ctx.fillStyle = '#4e3727';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#99602f';
    ctx.beginPath();
    ctx.arc(half, half, OCHRE_DUNES_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#cc904c';
    ctx.beginPath();
    ctx.arc(half, half, GOLDEN_SANDS_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();

    // Subtle PvP border dashed ring
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = 'rgba(255, 92, 92, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, OCHRE_DUNES_RADIUS * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Caravan Safe Zone
    ctx.fillStyle = '#c9b691';
    ctx.beginPath();
    ctx.arc(half, half, CARAVAN_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5c04f';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Roads to 4 Obelisks
    ctx.strokeStyle = 'rgba(235, 203, 148, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(half, 36);
    ctx.lineTo(half, size - 36);
    ctx.moveTo(36, half);
    ctx.lineTo(size - 36, half);
    ctx.stroke();

    // 4 Obelisks + Restored Oasis green/turquoise aura
    for (const ob of snapshot.obelisks) {
      const p = toPx(ob.x, ob.y);
      if (ob.restored) {
        ctx.fillStyle = 'rgba(62, 230, 208, 0.34)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, OASIS_RESTORED_RADIUS * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3ee6d0';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = ob.restored ? '#3ee6d0' : '#b29e84';
      ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
      ctx.strokeStyle = '#19140f';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);

      // Progress text under obelisk
      ctx.font = 'bold 10px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#19140f';
      const label = ob.restored
        ? `OÁSIS ${Math.ceil(ob.oasisRemainingSec)}s`
        : `${ob.sapDeposited}/${ob.sapRequired}`;
      ctx.fillText(label, p.x + 1, p.y + 19);
      ctx.fillStyle = ob.restored ? '#7af7e8' : '#f7e6c4';
      ctx.fillText(label, p.x, p.y + 18);
    }

    // Caravan label
    ctx.font = 'bold 11px Silkscreen, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#19140f';
    ctx.fillText('CARAVANA', half + 1, half - 17);
    ctx.fillStyle = '#ffe599';
    ctx.fillText('CARAVANA', half, half - 18);

    // Active Boss marker
    if (snapshot.activeBoss) {
      const ob = snapshot.obelisks.find((o) => o.id === snapshot.activeBoss?.obeliskId);
      if (ob) {
        const bp = toPx(ob.x + 7.5, ob.y + 1.5);
        ctx.fillStyle = '#ff384c';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffe073';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Walk Target
    if (snapshot.autoWalkTarget) {
      const wp = toPx(snapshot.autoWalkTarget.x, snapshot.autoWalkTarget.y);
      ctx.strokeStyle = '#3ee6d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player Marker
    const pp = toPx(snapshot.x, snapshot.y);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pp.x, pp.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#19140f';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [snapshot.x, snapshot.y, snapshot.obelisks, snapshot.activeBoss, snapshot.autoWalkTarget]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const tx = (nx - 0.5) * WORLD_HALF_SIZE * 2;
    const ty = (ny - 0.5) * WORLD_HALF_SIZE * 2;
    onSelectDestination(tx, ty);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div
        data-testid="full-map-modal"
        className="pixel-panel w-full max-w-[540px] max-h-[92vh] overflow-y-auto p-4 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between border-b border-[#5e4426] pb-2">
          <div className="flex items-center gap-2 text-[#f5c04f] font-bold text-sm">
            <Compass className="w-4 h-4" />
            <span>MAPA DO DESERTO PETRIFICADO</span>
          </div>
          <button type="button" onClick={onClose} className="pixel-btn px-2 py-1 text-xs">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-[11px] text-[#cbb694]">
          Clique em qualquer região do mapa para traçar rota automática ou escolha um Obelisco abaixo.
        </div>

        <div className="relative mx-auto w-full max-w-[360px] aspect-square border-2 border-[#f5c04f] bg-[#19140f] cursor-crosshair">
          <canvas
            ref={canvasRef}
            width={360}
            height={360}
            onClick={handleCanvasClick}
            className="w-full h-full block pixel-sprite"
          />
        </div>

        {/* 4 Regional Obelisk Quick-Nav Cards */}
        <div className="grid grid-cols-2 gap-2">
          {snapshot.obelisks.map((ob) => (
            <button
              key={ob.id}
              type="button"
              onClick={() => {
                onSelectDestination(ob.x, ob.y + 3);
                onClose();
              }}
              className="text-left p-2 bg-[#241b13] border border-[#6e522d] hover:border-[#f5c04f] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-[#f7e7c4] truncate">{ob.name}</span>
                {ob.restored ? (
                  <Sparkles className="w-3.5 h-3.5 text-[#3ee6d0] shrink-0" />
                ) : null}
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px]">
                <span className={ob.restored ? 'text-[#3ee6d0]' : 'text-[#b9a585]'}>
                  {ob.restored
                    ? `Oásis Ativo (${Math.ceil(ob.oasisRemainingSec)}s)`
                    : `Seiva: ${ob.sapDeposited}/${ob.sapRequired}`}
                </span>
                <span className="text-[#f5c04f]">IR →</span>
              </div>
            </button>
          ))}
        </div>

        {/* Legend & Return Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#5e4426] text-[10px] text-[#c7b190]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1">
              <Shield className="w-3 h-3 text-[#6ef08c]" /> Caravana (Seguro)
            </span>
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#3ee6d0]" /> Oásis Restaurado
            </span>
            <span className="flex items-center gap-1">
              <Skull className="w-3 h-3 text-[#ff5c5c]" /> Borda PvP / Chefe
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onTeleportCaravan();
              onClose();
            }}
            className="pixel-btn pixel-btn-gold px-3 py-1.5 text-[10px] font-bold"
          >
            VOLTAR À CARAVANA
          </button>
        </div>
      </div>
    </div>
  );
};
