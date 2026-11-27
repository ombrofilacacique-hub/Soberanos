import React, { useState } from 'react';
import { Crown, Plug, PlugZap, Users, X } from 'lucide-react';
import { CoopHudState } from '../data/gameTypes';

interface CoopModalProps {
  coop: CoopHudState;
  onConnect: (playerName: string, roomId: string) => Promise<boolean>;
  onDisconnect: () => Promise<void>;
  onClose: () => void;
}

export const CoopModal: React.FC<CoopModalProps> = ({
  coop,
  onConnect,
  onDisconnect,
  onClose,
}) => {
  const [name, setName] = useState(coop.playerName || 'Soberano');
  const [room, setRoom] = useState(coop.roomId || 'main');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (coop.connecting) return;
    if (coop.connected) {
      await onDisconnect();
    } else {
      await onConnect(name, room);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div
        data-testid="coop-modal"
        className="pixel-panel w-full max-w-[360px] flex flex-col overflow-hidden"
      >
        <div className="bg-[#231a12] border-b-2 border-[#75562e] px-3 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#3ee6d0]" />
            <span className="text-xs sm:text-sm font-bold text-[#f5c04f]">
              MULTIPLAYER CO-OP
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="coop-close-btn"
            aria-label="Fechar janela CO-OP"
            className="pixel-btn px-1.5 py-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-3 space-y-3 bg-[#19140f]">
          {coop.connected ? (
            <div className="bg-[#122a27] border border-[#3ee6d0] p-2.5 space-y-1.5 text-[10px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#3ee6d0] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#6ef08c] inline-block animate-pulse" />
                  ONLINE: {coop.onlineCount}
                </span>
                <span className="px-1.5 py-0.5 bg-[#19140f] border border-[#3ee6d0]/60 text-[#ffe073] font-bold flex items-center gap-1">
                  {coop.isHost ? (
                    <>
                      <Crown className="w-3 h-3" /> HOST
                    </>
                  ) : (
                    'MEMBRO'
                  )}
                </span>
              </div>
              <div className="text-[#e8d5b3]">
                Sala: <strong className="text-[#ffe073]">{coop.roomId}</strong> · Jogador:{' '}
                <strong className="text-white">{coop.playerName}</strong>
              </div>
              <div className="text-[9px] text-[#9ee8de]">
                Outros jogadores na mesma sala aparecem em tempo real no deserto.
              </div>
            </div>
          ) : (
            <div className="text-[10px] text-[#cbb694] leading-snug">
              Conecte-se em uma sala compartilhada para explorar e caçar monstros em grupo sem perder seu progresso solo.
            </div>
          )}

          <div className="space-y-2">
            <label className="block space-y-1">
              <span className="block text-[9px] font-bold text-[#c7b08a] uppercase">
                Nome do Jogador
              </span>
              <input
                type="text"
                value={name}
                disabled={coop.connected || coop.connecting}
                onChange={(e) => setName(e.target.value)}
                maxLength={18}
                placeholder="Soberano"
                data-testid="coop-name-input"
                className="w-full px-2.5 py-1.5 bg-[#120d0a] border-2 border-[#6e522d] focus:border-[#f5c04f] outline-none text-xs text-[#f7e7c4] disabled:opacity-60"
              />
            </label>

            <label className="block space-y-1">
              <span className="block text-[9px] font-bold text-[#c7b08a] uppercase">
                Código da Sala
              </span>
              <input
                type="text"
                value={room}
                disabled={coop.connected || coop.connecting}
                onChange={(e) => setRoom(e.target.value)}
                maxLength={24}
                placeholder="main"
                data-testid="coop-room-input"
                className="w-full px-2.5 py-1.5 bg-[#120d0a] border-2 border-[#6e522d] focus:border-[#f5c04f] outline-none text-xs text-[#f7e7c4] disabled:opacity-60"
              />
            </label>
          </div>

          {coop.error ? (
            <div
              data-testid="coop-error"
              className="p-2 bg-[#2e1414] border border-[#ff5c5c] text-[10px] text-[#ffc4c4]"
            >
              {coop.error}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn px-3 py-1.5 text-[10px] font-bold"
            >
              FECHAR
            </button>
            <button
              type="submit"
              disabled={coop.connecting}
              data-testid="coop-connect-btn"
              className={`px-3.5 py-1.5 text-[10px] font-bold flex items-center gap-1.5 border-2 cursor-pointer disabled:opacity-50 ${
                coop.connected
                  ? 'bg-[#5c1c19] border-[#ff7043] text-[#ffd4c4] hover:brightness-110'
                  : 'pixel-btn pixel-btn-gold'
              }`}
            >
              {coop.connected ? (
                <>
                  <Plug className="w-3.5 h-3.5" />
                  <span>DESCONECTAR</span>
                </>
              ) : (
                <>
                  <PlugZap className="w-3.5 h-3.5" />
                  <span>{coop.connecting ? 'CONECTANDO...' : 'CONECTAR'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
