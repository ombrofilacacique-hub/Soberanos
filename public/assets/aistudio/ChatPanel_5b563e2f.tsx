import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, MessageSquareOff, Send, X } from 'lucide-react';
import { ChatMessage } from '../data/gameTypes';

interface ChatPanelProps {
  messages: ChatMessage[];
  showChatBubbles: boolean;
  coopConnected: boolean;
  roomId: string;
  isMobile: boolean;
  onSend: (text: string) => void;
  onToggleBubbles: () => void;
  onClose: () => void;
}

const QUICK_PHRASES = ['Olá!', 'Vamos Boss!', 'PvP fora?', 'Ajuda!'];

function formatTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  showChatBubbles,
  coopConnected,
  roomId,
  isMobile,
  onSend,
  onToggleBubbles,
  onClose,
}) => {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  useEffect(() => {
    if (!isMobile) {
      inputRef.current?.focus();
    }
  }, [isMobile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setDraft('');
  };

  return (
    <div
      data-testid="chat-panel"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
      className={`pointer-events-auto pixel-panel absolute left-2 z-30 flex flex-col border-2 border-[#c99b49] bg-[#19120c]/95 shadow-2xl ${
        isMobile
          ? 'bottom-[110px] w-[calc(100%-16px)] max-w-[290px]'
          : 'bottom-[124px] w-[320px]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-1.5 px-2 py-1 bg-[#261b12] border-b border-[#6e522d]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              coopConnected ? 'bg-[#6ef08c]' : 'bg-[#f5c04f]'
            }`}
          />
          <span className="text-[9px] font-bold text-[#f5c04f] truncate">
            {coopConnected ? `CHAT · ${roomId}` : 'CHAT LOCAL'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="chat-bubble-mode-btn"
            data-bubbles={showChatBubbles ? 'on' : 'off'}
            onClick={onToggleBubbles}
            title={
              showChatBubbles
                ? 'Modo Balão na Cabeça ATIVO — clique para ocultar balões sobre os jogadores'
                : 'Modo Balão na Cabeça DESATIVADO — clique para mostrar a fala em cima do personagem'
            }
            className={`flex items-center gap-1 px-1.5 py-0.5 border text-[7.5px] font-bold cursor-pointer ${
              showChatBubbles
                ? 'bg-[#143d38] border-[#3ee6d0] text-[#b4fff5]'
                : 'bg-[#251d16] border-[#6b5336] text-[#a89578]'
            }`}
          >
            {showChatBubbles ? (
              <MessageSquare className="w-2.5 h-2.5 shrink-0" />
            ) : (
              <MessageSquareOff className="w-2.5 h-2.5 shrink-0" />
            )}
            <span>{showChatBubbles ? 'BALÃO: ON' : 'BALÃO: OFF'}</span>
          </button>

          <button
            type="button"
            data-testid="chat-close-btn"
            aria-label="Fechar Chat"
            onClick={onClose}
            className="p-0.5 bg-[#2a1f16] border border-[#7c5d33] text-[#e6cfa8] hover:border-[#f5c04f] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div
        ref={listRef}
        data-testid="chat-messages"
        className={`overflow-y-auto px-2 py-1.5 space-y-1 text-[9.5px] leading-snug ${
          isMobile ? 'h-[104px]' : 'h-[132px]'
        }`}
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-[#9e8a6c] text-[8.5px] px-2 gap-1">
            <span>Nenhuma mensagem ainda.</span>
            <span>
              {showChatBubbles
                ? 'Suas falas aparecem aqui e em balão acima da cabeça!'
                : 'Ative BALÃO: ON para exibir falas acima da cabeça.'}
            </span>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="break-words">
              <span className="text-[7.5px] text-[#8d7a5e] mr-1 tabular-nums">
                {formatTime(msg.ts)}
              </span>
              {msg.pvpEnabled ? (
                <span className="text-[7.5px] font-bold text-[#ff6666] mr-1">[PK]</span>
              ) : null}
              <span
                className={`font-bold mr-1 ${
                  msg.isLocal ? 'text-[#f5c04f]' : 'text-[#5cf2de]'
                }`}
              >
                {msg.senderName}:
              </span>
              <span className="text-[#f5ebd6]">{msg.text}</span>
            </div>
          ))
        )}
      </div>

      {/* Quick Phrases (1-tap mobile friendly) */}
      <div className="flex flex-wrap gap-1 px-2 pb-1">
        {QUICK_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => onSend(phrase)}
            className="px-1.5 py-0.5 bg-[#261c14] border border-[#6e522d] text-[7.5px] font-bold text-[#dfc9a2] hover:border-[#f5c04f] hover:text-[#ffe699] cursor-pointer"
          >
            {phrase}
          </button>
        ))}
      </div>

      {/* Input Row */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1 p-1.5 border-t border-[#594326] bg-[#140e09]"
      >
        <input
          ref={inputRef}
          type="text"
          data-testid="chat-input"
          aria-label="Mensagem de chat"
          value={draft}
          maxLength={90}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape') {
              e.preventDefault();
              onClose();
            }
          }}
          placeholder="Escreva no chat..."
          className="flex-1 min-w-0 bg-[#221912] border border-[#7c5d33] focus:border-[#f5c04f] outline-none px-2 py-1 text-[10px] text-[#fff2d6] placeholder:text-[#827057]"
        />
        <button
          type="submit"
          data-testid="chat-send-btn"
          aria-label="Enviar mensagem"
          disabled={!draft.trim()}
          className="pixel-btn pixel-btn-gold px-2 py-1 flex items-center gap-1 text-[9px] font-bold disabled:opacity-45 shrink-0"
        >
          <Send className="w-3 h-3" />
          <span>ENVIAR</span>
        </button>
      </form>
    </div>
  );
};
