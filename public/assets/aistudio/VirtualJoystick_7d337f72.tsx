import React, { useRef, useState } from 'react';
import { JoystickMode } from '../data/gameTypes';

interface VirtualJoystickProps {
  mode: JoystickMode;
  compact?: boolean;
  onMove: (dx: number, dy: number) => void;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  mode,
  compact = false,
  onMove,
}) => {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const fixedBaseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [dragging, setDragging] = useState(false);
  const [freeOrigin, setFreeOrigin] = useState<{ x: number; y: number } | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const ringSize = compact ? 64 : 74;
  const knobSize = compact ? 28 : 32;
  const maxKnob = Math.round(ringSize * 0.42);

  // ==================== FIXED MODE ====================
  const updateFixedFromClient = (clientX: number, clientY: number) => {
    const el = fixedBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxKnob) {
      dx = (dx / dist) * maxKnob;
      dy = (dy / dist) * maxKnob;
    }
    setOffset({ x: dx, y: dy });
    onMove(dx / maxKnob, dy / maxKnob);
  };

  const handleFixedDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFixedFromClient(e.clientX, e.clientY);
  };

  const handleFixedMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateFixedFromClient(e.clientX, e.clientY);
  };

  const handleFixedEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerId.current = null;
    setDragging(false);
    setOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  // ==================== FREE FLOATING MODE (LEFT 1/3 OF SCREEN) ====================
  const handleFreeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const zone = zoneRef.current;
    if (!zone) return;
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);

    const rect = zone.getBoundingClientRect();
    const half = ringSize / 2;
    const localX = Math.max(half + 4, Math.min(rect.width - half - 4, e.clientX - rect.left));
    const localY = Math.max(half + 4, Math.min(rect.height - half - 4, e.clientY - rect.top));

    originRef.current = { x: rect.left + localX, y: rect.top + localY };
    setFreeOrigin({ x: localX, y: localY });
    setOffset({ x: 0, y: 0 });
    setDragging(true);
    onMove(0, 0);
  };

  const handleFreeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    let dx = e.clientX - originRef.current.x;
    let dy = e.clientY - originRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxKnob) {
      dx = (dx / dist) * maxKnob;
      dy = (dy / dist) * maxKnob;
    }
    setOffset({ x: dx, y: dy });
    onMove(dx / maxKnob, dy / maxKnob);
  };

  const handleFreeEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerId.current = null;
    setDragging(false);
    setFreeOrigin(null);
    setOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const renderJoystickVisual = (isActive: boolean) => (
    <div
      className="rounded-full flex items-center justify-center relative pointer-events-none"
      style={{
        width: `${ringSize}px`,
        height: `${ringSize}px`,
        backgroundColor: isActive ? 'rgba(46, 32, 23, 0.78)' : 'rgba(46, 32, 23, 0.42)',
        border: `2.5px solid ${isActive ? '#f5c56b' : 'rgba(201, 147, 59, 0.7)'}`,
        boxShadow: isActive
          ? 'inset 0 0 0 2px #261812, 0 4px 10px rgba(0, 0, 0, 0.55)'
          : 'inset 0 0 0 1px rgba(38, 24, 18, 0.65)',
      }}
    >
      <span className="absolute top-1 text-[7px] text-[#c9933b]">▲</span>
      <span className="absolute bottom-1 text-[7px] text-[#c9933b]">▼</span>
      <span className="absolute left-1 text-[7px] text-[#c9933b]">◀</span>
      <span className="absolute right-1 text-[7px] text-[#c9933b]">▶</span>

      <div
        className="rounded-full pointer-events-none"
        style={{
          width: `${knobSize}px`,
          height: `${knobSize}px`,
          transform: `translate(${isActive ? offset.x : 0}px, ${isActive ? offset.y : 0}px)`,
          backgroundColor: isActive ? '#e8b85a' : 'rgba(184, 124, 40, 0.75)',
          border: '2px solid #261812',
          boxShadow: 'inset 0 2px 0 #fae09b, inset 0 -2px 0 #7a4c11',
        }}
      />
    </div>
  );

  if (mode === 'fixed') {
    return (
      <div
        ref={fixedBaseRef}
        role="application"
        aria-label="Joystick Virtual Fixo de Movimento"
        data-testid="virtual-joystick"
        data-mode="fixed"
        onPointerDown={handleFixedDown}
        onPointerMove={handleFixedMove}
        onPointerUp={handleFixedEnd}
        onPointerCancel={handleFixedEnd}
        className="absolute left-3 bottom-3 z-10 pointer-events-auto select-none touch-none cursor-grab active:cursor-grabbing"
        style={{ width: `${ringSize}px`, height: `${ringSize}px` }}
      >
        {renderJoystickVisual(dragging)}
      </div>
    );
  }

  // Free floating joystick across the left 1/3 of the viewport
  return (
    <div
      ref={zoneRef}
      role="application"
      aria-label="Zona Livre do Joystick Virtual (1/3 Esquerdo)"
      data-testid="virtual-joystick"
      data-mode="free"
      onPointerDown={handleFreeDown}
      onPointerMove={handleFreeMove}
      onPointerUp={handleFreeEnd}
      onPointerCancel={handleFreeEnd}
      className="absolute left-0 bottom-0 top-[28%] w-[33.5%] z-10 pointer-events-auto select-none touch-none cursor-grab active:cursor-grabbing"
    >
      {dragging && freeOrigin ? (
        <div
          className="absolute pointer-events-none"
          style={{
            left: `${freeOrigin.x - ringSize / 2}px`,
            top: `${freeOrigin.y - ringSize / 2}px`,
          }}
        >
          {renderJoystickVisual(true)}
        </div>
      ) : (
        <div className="absolute left-3 bottom-3 opacity-60 pointer-events-none">
          {renderJoystickVisual(false)}
        </div>
      )}
    </div>
  );
};
