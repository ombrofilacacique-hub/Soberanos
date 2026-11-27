import React, { useEffect, useRef } from 'react';
import { HudSnapshot } from '../data/gameTypes';
import {
  CARAVAN_RADIUS,
  GOLDEN_SANDS_RADIUS,
  OASIS_RESTORED_RADIUS,
  OCHRE_DUNES_RADIUS,
  WORLD_HALF_SIZE,
} from '../data/worldData';

interface MinimapProps {
  snapshot: HudSnapshot;
  compact?: boolean;
  onClick: () => void;
}

export const Minimap: React.FC<MinimapProps> = ({ snapshot, compact = false, onClick }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const half = size / 2;
    const scale = size / (WORLD_HALF_SIZE * 2);

    const toPx = (wx: number, wy: number) => ({
      x: half + wx * scale,
      y: half + wy * scale,
    });

    // Outer Petrified Desert
    ctx.fillStyle = '#5c4230';
    ctx.fillRect(0, 0, size, size);

    // Ochre Dunes ring
    ctx.fillStyle = '#a46934';
    ctx.beginPath();
    ctx.arc(half, half, OCHRE_DUNES_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();

    // Golden Sands ring
    ctx.fillStyle = '#cf944f';
    ctx.beginPath();
    ctx.arc(half, half, GOLDEN_SANDS_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();

    // Caravan Safe Zone
    ctx.fillStyle = '#c4b18d';
    ctx.beginPath();
    ctx.arc(half, half, CARAVAN_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5c04f';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Cardinal sand trails
    ctx.strokeStyle = 'rgba(236, 200, 140, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(half, 6);
    ctx.lineTo(half, size - 6);
    ctx.moveTo(6, half);
    ctx.lineTo(size - 6, half);
    ctx.stroke();

    // 4 Obelisks & Restored Oases
    for (const ob of snapshot.obelisks) {
      const p = toPx(ob.x, ob.y);
      if (ob.restored) {
        ctx.fillStyle = 'rgba(62, 230, 208, 0.34)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, OASIS_RESTORED_RADIUS * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3ee6d0';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.fillStyle = ob.restored ? '#3ee6d0' : '#9c8b78';
      ctx.fillRect(Math.round(p.x - 2.5), Math.round(p.y - 2.5), 5, 5);
      ctx.strokeStyle = '#19140f';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(p.x - 2.5), Math.round(p.y - 2.5), 5, 5);
    }

    // Active World Boss marker
    if (snapshot.activeBoss) {
      const ob = snapshot.obelisks.find((o) => o.id === snapshot.activeBoss?.obeliskId);
      if (ob) {
        const bp = toPx(ob.x + 7.5, ob.y + 1.5);
        ctx.fillStyle = '#ff384c';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffe073';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Walk destination beacon
    if (snapshot.autoWalkTarget) {
      const wp = toPx(snapshot.autoWalkTarget.x, snapshot.autoWalkTarget.y);
      ctx.strokeStyle = '#3ee6d0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player dot
    const pp = toPx(snapshot.x, snapshot.y);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pp.x, pp.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#19140f';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }, [snapshot.x, snapshot.y, snapshot.obelisks, snapshot.activeBoss, snapshot.autoWalkTarget]);

  const safetyColor =
    snapshot.zone.safety === 'safe'
      ? '#6ef08c'
      : snapshot.zone.safety === 'pvp'
        ? '#ff5c5c'
        : '#f5c04f';

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid="minimap-btn"
      title="Abrir Mapa do Deserto (K)"
      className="pixel-panel p-0.5 flex flex-col items-center gap-0.5 hover:border-[#ffe073] cursor-pointer pointer-events-auto"
    >
      <div
        className={`relative border border-[#5e4426] overflow-hidden ${
          compact ? 'w-[48px] h-[48px]' : 'w-[60px] h-[60px] sm:w-[72px] sm:h-[72px]'
        }`}
      >
        <canvas ref={canvasRef} width={96} height={96} className="w-full h-full block pixel-sprite" />
        <span className="absolute top-0.5 right-0.5 px-1 bg-[#19140f]/85 text-[6px] sm:text-[7px] text-[#f5c04f]">
          K
        </span>
      </div>
      <div className="text-[7px] sm:text-[8px] font-bold leading-none" style={{ color: safetyColor }}>
        ({Math.round(snapshot.x)}, {Math.round(snapshot.y)})
      </div>
    </button>
  );
};
