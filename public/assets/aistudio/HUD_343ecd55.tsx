import React, { useEffect, useState } from 'react';
import {
  Backpack,
  Compass,
  Menu,
  Pickaxe,
  Smartphone,
  Swords,
  Volume2,
  VolumeX,
  Wind,
  Moon,
  Sun,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  Package,
  Users,
  Skull,
  ShieldCheck,
  Gamepad2,
  MessageCircle,
} from 'lucide-react';
import { HudSnapshot, JoystickMode } from '../data/gameTypes';
import { ALCHEMY_REACTIONS, MOUNTS, PROFESSIONS } from '../data/rpgConfig';
import { ChatPanel } from './ChatPanel';
import { Minimap } from './Minimap';
import { VirtualJoystick } from './VirtualJoystick';

interface HUDProps {
  snapshot: HudSnapshot;
  mobileFrame: boolean;
  joystickMode: JoystickMode;
  chatOpen: boolean;
  unreadChatCount: number;
  onToggleChat: () => void;
  onSendChat: (text: string) => void;
  onToggleChatBubbles: () => void;
  onJoystickMove: (dx: number, dy: number) => void;
  onToggleJoystickMode: () => void;
  onAttackStart: () => void;
  onAttackEnd: () => void;
  onCastSkill: (slotIdx: 0 | 1 | 2) => void;
  onTogglePvp: () => void;
  onToggleAuto: () => void;
  onToggleMount: () => void;
  onUsePotion: () => void;
  onTeleportCaravan: () => void;
  onOpenDrawer: (tab?: 'equip' | 'forge' | 'alchemy' | 'mounts') => void;
  onOpenMap: () => void;
  onOpenPause: () => void;
  onOpenCoop: () => void;
  onToggleMute: () => void;
  onToggleMobileFrame: () => void;
  onInteractNearest: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  snapshot,
  mobileFrame,
  joystickMode,
  chatOpen,
  unreadChatCount,
  onToggleChat,
  onSendChat,
  onToggleChatBubbles,
  onJoystickMove,
  onToggleJoystickMode,
  onAttackStart,
  onAttackEnd,
  onCastSkill,
  onTogglePvp,
  onToggleAuto,
  onToggleMount,
  onUsePotion,
  onTeleportCaravan,
  onOpenDrawer,
  onOpenMap,
  onOpenPause,
  onOpenCoop,
  onToggleMute,
  onToggleMobileFrame,
  onInteractNearest,
}) => {
  const [isNarrowViewport, setIsNarrowViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );
  const isMobile = mobileFrame || isNarrowViewport;
  const [missionsOpen, setMissionsOpen] = useState(() => !isMobile);

  useEffect(() => {
    const onResize = () => setIsNarrowViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (isMobile) setMissionsOpen(false);
  }, [isMobile]);

  const { stats, cargo, weather, missions } = snapshot;
  const hpPct = Math.max(0, Math.min(100, Math.round((stats.hp / Math.max(1, stats.maxHp)) * 100)));
  const reaction = ALCHEMY_REACTIONS[snapshot.activeReaction];
  const reactionIcon = snapshot.icons[reaction.iconKey];
  const goldIcon = snapshot.icons['loot_gold_ore'];
  const sapIcon = snapshot.icons['loot_sap_crystal'];
  const potionIcon = snapshot.icons['loot_health_potion'];
  const chestIcon = snapshot.icons['loot_relic_chest'];
  const mountCfg = MOUNTS[snapshot.selectedMount];
  const mountIcon = snapshot.icons[mountCfg.runKey];

  const hasCargo = cargo.gold > 0 || cargo.sapCrystals > 0 || cargo.relicChests > 0;
  const activeOasis = snapshot.obelisks.find((o) => o.restored);

  const missionSteps = [
    {
      done: missions.choseProfession,
      label: 'Escolha profissão no Mestre da Caravana',
    },
    {
      done: missions.reactionKills >= missions.reactionKillsTarget,
      label: `Ative Reação Alquímica (${Math.min(missions.reactionKills, missions.reactionKillsTarget)}/${missions.reactionKillsTarget})`,
    },
    {
      done: missions.minedSapCount >= missions.minedSapTarget && missions.refinedCargoOnce,
      label: `Minere Seiva (${Math.min(missions.minedSapCount, missions.minedSapTarget)}/${missions.minedSapTarget}) e refine`,
    },
    {
      done: missions.restoredObeliskOnce,
      label: 'Restaure 1 Obelisco e desperte o Chefe',
    },
  ];
  const completedCount = missionSteps.filter((m) => m.done).length;

  const autoLabel =
    snapshot.autoMode === 'hunt'
      ? 'CAÇAR'
      : snapshot.autoMode === 'mine'
        ? 'MINER'
        : 'OFF';

  const autoBtnClass =
    snapshot.autoMode === 'hunt'
      ? 'bg-[#6b2019] border-[#ff7043] text-[#ffd4c4]'
      : snapshot.autoMode === 'mine'
        ? 'bg-[#13423d] border-[#3ee6d0] text-[#b4fff5]'
        : 'bg-[#2a1f16] border-[#947240] text-[#d9c49e]';

  const zoneBadgeColor =
    snapshot.zone.safety === 'safe'
      ? '#6ef08c'
      : snapshot.zone.safety === 'pvp'
        ? '#ff5c5c'
        : '#f5c04f';

  // Quarter-circle positions for the 3 weapon skills around the primary ATK button
  const skillPositions = isMobile
    ? [
        { right: '76px', bottom: '4px' },
        { right: '62px', bottom: '62px' },
        { right: '4px', bottom: '78px' },
      ]
    : [
        { right: '88px', bottom: '6px' },
        { right: '72px', bottom: '74px' },
        { right: '6px', bottom: '92px' },
      ];

  const pvpBtnClass = snapshot.pvpEnabled
    ? 'bg-[#7a1616] border-[#ff5252] text-[#ffd6d6] animate-pulse'
    : snapshot.canPvpHere
      ? 'bg-[#2f1816] border-[#b84a42] text-[#f2b3ad] hover:border-[#ff6b6b]'
      : 'bg-[#1d1915] border-[#594b3a] text-[#8f816d] opacity-75';

  return (
    <div
      data-testid="game-hud"
      data-mobile={isMobile ? 'true' : 'false'}
      className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-1.5 sm:p-2 select-none overflow-hidden"
    >
      {/* ==================== VIRTUAL JOYSTICK (LEFT 1/3 FREE OR FIXED) ==================== */}
      <VirtualJoystick mode={joystickMode} compact={isMobile} onMove={onJoystickMove} />

      {/* Subtle Joystick Mode + Chat Toggle Row above the joystick anchor */}
      <div
        className={`pointer-events-auto absolute z-20 left-2 flex items-center gap-1 ${
          isMobile ? 'bottom-[82px]' : 'bottom-[94px]'
        }`}
      >
        <button
          type="button"
          onClick={onToggleJoystickMode}
          data-testid="joystick-mode-btn"
          title={
            joystickMode === 'free'
              ? 'Joystick Livre (1/3 esquerdo da tela) — clique para fixar'
              : 'Joystick Fixo no canto — clique para deixar livre'
          }
          className="flex items-center gap-1 px-1.5 py-0.5 bg-[#1b140e]/90 border border-[#7c5d33] text-[7.5px] font-bold text-[#dfcaa2] hover:border-[#f5c04f] cursor-pointer"
        >
          <Gamepad2 className="w-2.5 h-2.5 text-[#f5c04f] shrink-0" />
          <span>{joystickMode === 'free' ? 'JOY: LIVRE' : 'JOY: FIXO'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleChat}
          data-testid="chat-btn"
          data-open={chatOpen ? 'true' : 'false'}
          title="Abrir / Fechar Chat e Modo Balão na Cabeça (Enter)"
          className={`relative flex items-center gap-1 px-1.5 py-0.5 border text-[7.5px] font-bold cursor-pointer ${
            chatOpen
              ? 'bg-[#143d38] border-[#3ee6d0] text-[#b4fff5]'
              : 'bg-[#1b140e]/90 border-[#7c5d33] text-[#dfcaa2] hover:border-[#f5c04f]'
          }`}
        >
          <MessageCircle className="w-2.5 h-2.5 text-[#3ee6d0] shrink-0" />
          <span>CHAT</span>
          {!chatOpen && unreadChatCount > 0 ? (
            <span
              data-testid="chat-unread-badge"
              className="ml-0.5 px-1 bg-[#c92a2a] text-white text-[7px] font-bold leading-tight rounded-sm"
            >
              {unreadChatCount > 9 ? '9+' : unreadChatCount}
            </span>
          ) : null}
        </button>
      </div>

      {/* Collapsible Chat Box with Overhead Speech Bubble Mode */}
      {chatOpen ? (
        <ChatPanel
          messages={snapshot.chatMessages}
          showChatBubbles={snapshot.showChatBubbles}
          coopConnected={snapshot.coop.connected}
          roomId={snapshot.coop.roomId}
          isMobile={isMobile}
          onSend={onSendChat}
          onToggleBubbles={onToggleChatBubbles}
          onClose={onToggleChat}
        />
      ) : null}

      {/* ==================== TOP BAR ==================== */}
      <div className="relative z-20 flex items-start justify-between gap-1.5">
        {/* TOP-LEFT: Hero Portrait, POW, HP, Active Reaction & Guided Missions */}
        <div className={`flex flex-col gap-1 min-w-0 ${isMobile ? 'max-w-[144px]' : 'max-w-[216px]'}`}>
          <div className={`pixel-panel flex items-center gap-1.5 pointer-events-auto ${isMobile ? 'p-1' : 'p-1.5'}`}>
            {/* Hero Portrait Button -> Opens Character Sheet */}
            <button
              type="button"
              onClick={() => onOpenDrawer('equip')}
              title="Abrir Equipamentos (B)"
              className={`relative shrink-0 bg-[#2a2016] border-2 border-[#f5c04f] flex items-center justify-center overflow-hidden cursor-pointer hover:brightness-110 ${
                isMobile ? 'w-7 h-7' : 'w-9 h-9'
              }`}
            >
              {snapshot.heroPortraitUrl ? (
                <img
                  src={snapshot.heroPortraitUrl}
                  alt="Herói"
                  className="w-full h-full object-contain pixel-sprite"
                />
              ) : null}
            </button>

            <div className="flex-1 min-w-0 space-y-0.5">
              {/* POW + Active Alchemy Reaction */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-baseline gap-0.5 min-w-0">
                  <span className="text-[7px] text-[#c7b08a]">POW</span>
                  <span
                    data-testid="hud-pow"
                    className={`font-bold text-[#f5c04f] tabular-nums ${isMobile ? 'text-[9.5px]' : 'text-xs'}`}
                  >
                    {stats.pow}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDrawer('alchemy')}
                  title={`Reação Ativa: ${reaction.name}`}
                  className="flex items-center gap-0.5 px-1 py-0.5 bg-[#241b13] border border-[#6e522d] hover:border-[#f5c04f] cursor-pointer shrink-0"
                >
                  {reactionIcon ? (
                    <img
                      src={reactionIcon}
                      alt={reaction.name}
                      className="w-2.5 h-2.5 sm:w-3 sm:h-3 object-contain pixel-sprite"
                    />
                  ) : null}
                  {!isMobile ? (
                    <span
                      className="text-[7px] font-bold truncate max-w-[54px]"
                      style={{ color: reaction.color }}
                    >
                      {reaction.name.replace('Ressonância: ', '')}
                    </span>
                  ) : null}
                </button>
              </div>

              {/* HP Bar */}
              <div className={`relative w-full bg-[#120d0a] border border-[#6b4f2b] ${isMobile ? 'h-2.5' : 'h-3'}`}>
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${hpPct}%`,
                    background: 'linear-gradient(180deg, #e84550 0%, #9c1f2b 100%)',
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[7px] sm:text-[8px] font-bold text-white drop-shadow-[0_1px_1px_#000]">
                  {stats.hp}/{stats.maxHp}
                </span>
              </div>

              {/* Zone + Weather compact row */}
              <div className="flex items-center justify-between gap-1 text-[7px] sm:text-[8px]">
                <span className="font-bold truncate" style={{ color: zoneBadgeColor }}>
                  {snapshot.zone.name}
                </span>
                <span
                  className="flex items-center gap-0.5 shrink-0 font-bold"
                  style={{
                    color:
                      weather.kind === 'sandstorm'
                        ? '#ffae42'
                        : weather.kind === 'eclipse'
                          ? '#c59bff'
                          : '#cbb694',
                  }}
                >
                  {weather.kind === 'sandstorm' ? (
                    <Wind className="w-2 h-2" />
                  ) : weather.kind === 'eclipse' ? (
                    <Moon className="w-2 h-2" />
                  ) : (
                    <Sun className="w-2 h-2" />
                  )}
                  {weather.kind === 'sandstorm'
                    ? `${Math.ceil(weather.secondsRemaining)}s`
                    : weather.kind === 'eclipse'
                      ? `${Math.ceil(weather.secondsRemaining)}s`
                      : `${Math.ceil(weather.secondsRemaining)}s`}
                </span>
              </div>
            </div>
          </div>

          {/* Profession / Active Oasis / PK Active Strip */}
          {snapshot.profession !== 'none' || activeOasis || snapshot.pvpEnabled ? (
            <div className="flex flex-wrap gap-1">
              {snapshot.pvpEnabled ? (
                <div className="pixel-panel px-1.5 py-0.5 text-[7px] font-bold text-[#ff7373] border-[#ff4d4d]">
                  PK ATIVO
                </div>
              ) : null}
              {snapshot.profession !== 'none' ? (
                <div className="pixel-panel px-1.5 py-0.5 text-[7px] sm:text-[8px] font-bold text-[#f5c04f]">
                  {PROFESSIONS[snapshot.profession].name}
                </div>
              ) : null}
              {activeOasis ? (
                <div className="pixel-panel px-1.5 py-0.5 text-[7px] sm:text-[8px] font-bold text-[#3ee6d0] border-[#3ee6d0]">
                  OÁSIS ({Math.ceil(activeOasis.oasisRemainingSec)}s)
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Collapsible Guided Missions Box */}
          <div className="pixel-panel pointer-events-auto overflow-hidden">
            <button
              type="button"
              onClick={() => setMissionsOpen((v) => !v)}
              className="w-full px-1.5 py-0.5 flex items-center justify-between text-[7.5px] sm:text-[9px] font-bold text-[#f5c04f] bg-[#241b13] cursor-pointer"
            >
              <span>MISSÕES ({completedCount}/4)</span>
              {missionsOpen ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
            {missionsOpen ? (
              <div className="px-1.5 py-1 space-y-0.5 text-[8px] leading-tight">
                {missionSteps.map((step, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-1 ${step.done ? 'text-[#6ef08c] line-through opacity-80' : 'text-[#e8d5b3]'}`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="w-2.5 h-2.5 shrink-0 mt-0.5 text-[#6ef08c]" />
                    ) : (
                      <Circle className="w-2.5 h-2.5 shrink-0 mt-0.5 text-[#b38b47]" />
                    )}
                    <span>{step.label}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* TOP-RIGHT: Resources, Utility Buttons & Minimap (Two-row clean layout on mobile) */}
        <div className="flex flex-col items-end gap-1 min-w-0 shrink-0">
          {isMobile ? (
            <>
              {/* Mobile Row 1: Currencies + Menu */}
              <div className="flex items-center gap-1 pointer-events-auto">
                <div className="pixel-panel px-1.5 py-0.5 flex items-center gap-1.5 text-[8px] font-bold">
                  <span className="flex items-center gap-0.5 text-[#ffe073]" title="Ouro Refinado">
                    {goldIcon ? (
                      <img src={goldIcon} alt="Ouro" className="w-2.5 h-2.5 pixel-sprite shrink-0" />
                    ) : null}
                    <span data-testid="hud-gold" className="tabular-nums">{snapshot.gold}</span>
                  </span>
                  <span className="flex items-center gap-0.5 text-[#3ee6d0]" title="Cristais de Seiva">
                    {sapIcon ? (
                      <img src={sapIcon} alt="Seiva" className="w-2.5 h-2.5 pixel-sprite shrink-0" />
                    ) : null}
                    <span data-testid="hud-sap" className="tabular-nums">{snapshot.sapCrystals}</span>
                  </span>
                  {snapshot.relicChests > 0 ? (
                    <button
                      type="button"
                      onClick={() => onOpenDrawer('equip')}
                      className="flex items-center gap-0.5 text-[#ffbe42] cursor-pointer"
                      title="Baús de Relíquias"
                    >
                      {chestIcon ? (
                        <img src={chestIcon} alt="Baú" className="w-2.5 h-2.5 pixel-sprite shrink-0" />
                      ) : null}
                      <span>{snapshot.relicChests}</span>
                    </button>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={onOpenPause}
                  data-testid="pause-btn"
                  title="Menu (Esc)"
                  className="pixel-btn p-1"
                >
                  <Menu className="w-3 h-3" />
                </button>
              </div>

              {/* Mobile Row 2: CO-OP + Sound + Compact Minimap */}
              <div className="flex items-start gap-1 pointer-events-auto">
                <div className="flex flex-col items-end gap-1">
                  <button
                    type="button"
                    onClick={onOpenCoop}
                    data-testid="coop-btn"
                    title="Multiplayer CO-OP"
                    className={`pixel-btn px-1.5 py-0.5 flex items-center gap-1 text-[7.5px] font-bold ${
                      snapshot.coop.connected
                        ? 'border-[#3ee6d0] text-[#b4fff5] bg-[#133834]'
                        : ''
                    }`}
                  >
                    {snapshot.coop.connected ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6ef08c] shrink-0 animate-pulse" />
                    ) : (
                      <Users className="w-2.5 h-2.5 shrink-0 text-[#f5c04f]" />
                    )}
                    <span className="leading-none whitespace-nowrap">
                      {snapshot.coop.connected ? `ON:${snapshot.coop.onlineCount}` : 'CO-OP'}
                    </span>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={onToggleMute}
                      title={snapshot.soundMuted ? 'Ativar Som' : 'Silenciar Som'}
                      className="pixel-btn p-1"
                    >
                      {snapshot.soundMuted ? <VolumeX className="w-2.5 h-2.5" /> : <Volume2 className="w-2.5 h-2.5" />}
                    </button>
                    {mobileFrame ? (
                      <button
                        type="button"
                        onClick={onToggleMobileFrame}
                        title="Expandir Desktop"
                        className="pixel-btn p-1 border-[#3ee6d0] text-[#3ee6d0]"
                      >
                        <Smartphone className="w-2.5 h-2.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
                <Minimap snapshot={snapshot} compact onClick={onOpenMap} />
              </div>
            </>
          ) : (
            <>
              {/* Desktop Row 1: Currencies & Utility Row */}
              <div className="flex items-center gap-1 pointer-events-auto">
                <div className="pixel-panel px-1.5 py-0.5 flex items-center gap-2 text-[10px] font-bold">
                  <span className="flex items-center gap-0.5 text-[#ffe073]" title="Ouro Refinado">
                    {goldIcon ? (
                      <img src={goldIcon} alt="Ouro" className="w-3.5 h-3.5 pixel-sprite shrink-0" />
                    ) : null}
                    <span data-testid="hud-gold" className="tabular-nums">{snapshot.gold}</span>
                  </span>
                  <span className="flex items-center gap-0.5 text-[#3ee6d0]" title="Cristais de Seiva">
                    {sapIcon ? (
                      <img src={sapIcon} alt="Seiva" className="w-3.5 h-3.5 pixel-sprite shrink-0" />
                    ) : null}
                    <span data-testid="hud-sap" className="tabular-nums">{snapshot.sapCrystals}</span>
                  </span>
                  {snapshot.relicChests > 0 ? (
                    <button
                      type="button"
                      onClick={() => onOpenDrawer('equip')}
                      className="flex items-center gap-0.5 text-[#ffbe42] hover:brightness-125 cursor-pointer"
                      title="Baús de Relíquias disponíveis"
                    >
                      {chestIcon ? (
                        <img src={chestIcon} alt="Baú" className="w-3.5 h-3.5 pixel-sprite shrink-0" />
                      ) : null}
                      <span>{snapshot.relicChests}</span>
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={onOpenCoop}
                  data-testid="coop-btn"
                  title={
                    snapshot.coop.connected
                      ? `CO-OP Sala "${snapshot.coop.roomId}" (${snapshot.coop.onlineCount} online)`
                      : 'Conectar ao Multiplayer CO-OP'
                  }
                  className={`pixel-btn px-1.5 py-1 flex items-center gap-1 text-[9px] font-bold ${
                    snapshot.coop.connected
                      ? 'border-[#3ee6d0] text-[#b4fff5] bg-[#133834]'
                      : ''
                  }`}
                >
                  {snapshot.coop.connected ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#6ef08c] shrink-0 animate-pulse" />
                  ) : (
                    <Users className="w-3 h-3 shrink-0 text-[#f5c04f]" />
                  )}
                  <span className="leading-none whitespace-nowrap">
                    {snapshot.coop.connected ? `ONLINE: ${snapshot.coop.onlineCount}` : 'CO-OP'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  title={snapshot.soundMuted ? 'Ativar Som' : 'Silenciar Som'}
                  className="pixel-btn p-1"
                >
                  {snapshot.soundMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={onToggleMobileFrame}
                  title={mobileFrame ? 'Expandir Desktop' : 'Visualização Mobile Vertical'}
                  className={`pixel-btn p-1 hidden md:flex ${mobileFrame ? 'border-[#3ee6d0] text-[#3ee6d0]' : ''}`}
                >
                  <Smartphone className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={onOpenPause}
                  data-testid="pause-btn"
                  title="Menu / Importar Assets (Esc)"
                  className="pixel-btn p-1"
                >
                  <Menu className="w-3 h-3" />
                </button>
              </div>

              {/* Desktop Minimap */}
              <Minimap snapshot={snapshot} onClick={onOpenMap} />
            </>
          )}

          {/* Expedition Unrefined Cargo Chip */}
          {hasCargo ? (
            <div
              data-testid="hud-cargo"
              className="pixel-panel px-1.5 py-0.5 border-[#ff9b3d] text-[7px] sm:text-[8px] text-right pointer-events-auto max-w-[132px] sm:max-w-[190px]"
            >
              <div className="flex items-center justify-end gap-1 text-[#ffb35c] font-bold">
                <Package className="w-2.5 h-2.5 shrink-0" />
                <span>CARGA (x{cargo.comboCount})</span>
              </div>
              <div className="text-[#f0dfc2] tabular-nums leading-tight">
                +{cargo.gold} Ouro · +{cargo.sapCrystals} Seiva
                {cargo.relicChests > 0 ? ` · +${cargo.relicChests} Baú` : ''}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* ==================== EPIC WORLD BOSS BAR & TOASTS ==================== */}
      {snapshot.activeBoss ? (
        <div
          data-testid="boss-hp-bar"
          className={`pixel-panel w-[calc(100%-24px)] max-w-[340px] sm:max-w-[380px] px-2.5 py-1.5 border-[#ff4d4d] absolute left-1/2 -translate-x-1/2 z-30 ${
            isMobile ? 'top-[86px]' : 'top-[14px]'
          }`}
        >
          <div className="flex items-center justify-between text-[9px] sm:text-xs font-bold mb-1">
            <span className="text-[#ff7a7a] uppercase tracking-wide truncate">
              {snapshot.activeBoss.name}
            </span>
            <span className="text-[#ffe073] tabular-nums">
              {snapshot.activeBoss.hp} / {snapshot.activeBoss.maxHp}
            </span>
          </div>
          <div className="w-full h-2.5 sm:h-3 bg-[#140a0a] border border-[#ff5c5c]">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${Math.max(0, Math.min(100, (snapshot.activeBoss.hp / Math.max(1, snapshot.activeBoss.maxHp)) * 100))}%`,
                background: 'linear-gradient(90deg, #b81d2d 0%, #ff5a36 100%)',
              }}
            />
          </div>
        </div>
      ) : null}

      {snapshot.toastMessage ? (
        <div
          data-testid="hud-toast"
          className={`pixel-panel px-2.5 py-1 border-[#3ee6d0] text-[9px] sm:text-xs font-bold text-[#f7e7c4] text-center absolute left-1/2 -translate-x-1/2 max-w-[88%] z-30 ${
            isMobile ? 'top-[126px]' : 'bottom-[118px]'
          }`}
        >
          {snapshot.toastMessage}
        </div>
      ) : null}

      {/* ==================== BOTTOM CONTROLS ==================== */}
      <div className="relative z-20 flex items-end justify-end gap-1.5 pointer-events-none">
        <div className="flex flex-col items-end gap-1 pointer-events-auto">
          {/* Contextual NPC / Forge / Obelisk Button */}
          {snapshot.nearestInteractable ? (
            <button
              type="button"
              onClick={onInteractNearest}
              data-testid="interact-btn"
              className="pixel-btn pixel-btn-gold px-2.5 py-1 text-[9px] sm:text-[10px] font-bold flex items-center gap-1 animate-pulse"
            >
              <span>{snapshot.nearestInteractable.actionLabel}</span>
              {!isMobile ? <span className="px-1 bg-[#19140f]/50 text-[8px]">E</span> : null}
            </button>
          ) : null}

          <div className="flex items-end gap-1.5">
            {/* Utility Cluster (Compact 3x2 grid on mobile, sleek row on desktop) */}
            <div
              className={
                isMobile
                  ? 'grid grid-cols-3 gap-1 pb-0.5'
                  : 'flex items-center gap-1 pb-1.5'
              }
            >
              {/* PK (PvP) Button */}
              <button
                type="button"
                onClick={onTogglePvp}
                data-testid="pvp-btn"
                data-pvp={snapshot.pvpEnabled ? 'on' : 'off'}
                title={
                  snapshot.canPvpHere
                    ? snapshot.pvpEnabled
                      ? 'Desativar Modo PvP (PK)'
                      : 'Ativar Modo PvP (PK) para atingir outros jogadores'
                    : 'PvP bloqueado na Zona Segura da Cidade'
                }
                className={`border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5 ${
                  isMobile ? 'w-[38px] h-[34px] px-0.5' : 'px-1.5 py-1 min-w-[44px]'
                } ${pvpBtnClass}`}
                style={{ boxShadow: '0 2px 0 #120c08' }}
              >
                {snapshot.canPvpHere ? (
                  <Skull className={isMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                ) : (
                  <ShieldCheck className={isMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                )}
                <span className="text-[6.5px] font-bold leading-none">
                  {snapshot.pvpEnabled ? 'PK ON' : 'PK'}
                </span>
              </button>

              {/* MONTAR (M) */}
              <button
                type="button"
                onClick={onToggleMount}
                data-testid="mount-btn"
                title="Montar / Desmontar Soberano (M)"
                className={`border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5 ${
                  isMobile ? 'w-[38px] h-[34px] px-0.5' : 'px-1.5 py-1 min-w-[48px]'
                } ${
                  snapshot.mounted
                    ? 'bg-[#362511] border-[#f5c04f] text-[#ffe599]'
                    : 'bg-[#251c14] border-[#8c6b3b] text-[#d6c29f]'
                }`}
                style={{ boxShadow: '0 2px 0 #120c08' }}
              >
                {mountIcon ? (
                  <img
                    src={mountIcon}
                    alt="Montaria"
                    className={isMobile ? 'w-4 h-3.5 object-contain pixel-sprite' : 'w-5 h-4 object-contain pixel-sprite'}
                  />
                ) : null}
                <span className="text-[6.5px] font-bold leading-none">
                  {snapshot.mounted ? 'MONT' : 'MONTAR'}
                </span>
              </button>

              {/* CARAVANA */}
              <button
                type="button"
                onClick={onTeleportCaravan}
                data-testid="caravan-btn"
                title="Retornar à Caravana (Área Segura)"
                className={`border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5 ${
                  isMobile ? 'w-[38px] h-[34px] px-0.5' : 'px-1.5 py-1 min-w-[48px]'
                } ${
                  hasCargo
                    ? 'bg-[#173632] border-[#3ee6d0] text-[#b4fff5]'
                    : 'bg-[#251c14] border-[#8c6b3b] text-[#d6c29f]'
                }`}
                style={{ boxShadow: '0 2px 0 #120c08' }}
              >
                <Compass className={isMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                <span className="text-[6.5px] font-bold leading-none">
                  {isMobile ? 'CIDADE' : 'CARAVANA'}
                </span>
              </button>

              {/* AUTO */}
              <button
                type="button"
                onClick={onToggleAuto}
                data-testid="auto-btn"
                className={`border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer active:translate-y-0.5 ${
                  isMobile ? 'w-[38px] h-[34px] px-0.5' : 'px-1.5 py-1 min-w-[50px]'
                } ${autoBtnClass}`}
                style={{ boxShadow: '0 2px 0 #120c08' }}
              >
                {snapshot.autoMode === 'mine' ? (
                  <Pickaxe className={isMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                ) : (
                  <Swords className={isMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                )}
                <span className="text-[6.5px] font-bold leading-none">
                  {isMobile ? autoLabel : `AUTO`}
                </span>
                {!isMobile ? <span className="text-[6px] leading-none opacity-90">{autoLabel}</span> : null}
              </button>

              {/* POÇÃO */}
              <button
                type="button"
                onClick={onUsePotion}
                data-testid="potion-btn"
                disabled={snapshot.potions <= 0}
                title="Usar Poção de Vida (Q)"
                className={`relative border-2 border-[#a83847] bg-[#2e1519] text-[#ffd6dc] flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-45 active:translate-y-0.5 ${
                  isMobile ? 'w-[38px] h-[34px] px-0.5' : 'px-1.5 py-1 min-w-[42px]'
                }`}
                style={{ boxShadow: '0 2px 0 #120c08' }}
              >
                {potionIcon ? (
                  <img
                    src={potionIcon}
                    alt="Poção"
                    className={isMobile ? 'w-3.5 h-3.5 object-contain pixel-sprite' : 'w-4 h-4 object-contain pixel-sprite'}
                  />
                ) : null}
                <span className="text-[6.5px] font-bold leading-none tabular-nums">x{snapshot.potions}</span>
              </button>

              {/* MOCHILA */}
              <button
                type="button"
                onClick={() => onOpenDrawer('equip')}
                data-testid="bag-btn"
                title="Mochila, Forja, Alquimia & Soberanos (B)"
                className={`pixel-btn pixel-btn-gold flex flex-col items-center justify-center gap-0.5 ${
                  isMobile ? 'w-[38px] h-[34px] px-0.5' : 'px-2 py-1 min-w-[50px]'
                }`}
              >
                <Backpack className={isMobile ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                <span className="text-[6.5px] font-bold leading-none">
                  {isMobile ? 'BAG' : 'MOCHILA'}
                </span>
              </button>
            </div>

            {/* ARPG Combat Cluster: 3 Weapon-Inherited Skills + Primary ATK Button */}
            <div
              data-testid="combat-cluster"
              className={`relative shrink-0 ${
                isMobile ? 'w-[128px] h-[132px]' : 'w-[152px] h-[154px]'
              }`}
            >
              {/* 3 Independent Weapon Skills Arc */}
              {snapshot.weaponSkills.map((sk, idx) => {
                const slotIdx = idx as 0 | 1 | 2;
                const onCd = sk.cooldownRemaining > 0.05;
                const cdRatio = onCd ? Math.min(1, sk.cooldownRemaining / Math.max(0.1, sk.cooldownTotal)) : 0;
                const pos = skillPositions[slotIdx];
                return (
                  <div
                    key={`${sk.def.id}-${slotIdx}`}
                    className={`absolute ${isMobile ? 'w-[50px] h-[50px]' : 'w-[58px] h-[58px]'}`}
                    style={{ right: pos.right, bottom: pos.bottom }}
                  >
                    {/* Crisp Unclipped Key Hint Pip (PC) */}
                    {!isMobile ? (
                      <span className="pointer-events-none absolute -top-1 -left-0.5 z-20 w-4 h-4 rounded-full bg-[#19140f] border border-[#f5c04f] flex items-center justify-center text-[7px] font-bold text-[#ffe073]">
                        {slotIdx + 1}
                      </span>
                    ) : null}

                    <button
                      type="button"
                      data-testid={`skill-btn-${slotIdx}`}
                      data-skill-id={sk.def.id}
                      data-cooldown={sk.cooldownRemaining.toFixed(1)}
                      onClick={() => onCastSkill(slotIdx)}
                      title={`${sk.def.name} (Tecla ${slotIdx + 1}) — ${sk.def.description}`}
                      className="relative w-full h-full rounded-full flex flex-col items-center justify-center overflow-hidden cursor-pointer active:scale-95 transition-transform"
                      style={{
                        background: onCd
                          ? 'radial-gradient(circle, #211914 0%, #140f0c 100%)'
                          : `radial-gradient(circle, #332418 0%, #1c140e 100%)`,
                        border: `2px solid ${onCd ? '#5e4b38' : sk.def.color}`,
                        boxShadow: onCd
                          ? '0 2px 0 #0e0906'
                          : `0 2px 0 #0e0906, inset 0 0 8px ${sk.def.color}44`,
                      }}
                    >
                      {/* Skill Accent Dot */}
                      <span
                        className="w-2 h-2 rounded-full mb-1 shrink-0"
                        style={{
                          backgroundColor: onCd ? '#6b5a47' : sk.def.accent,
                          boxShadow: onCd ? 'none' : `0 0 5px ${sk.def.color}`,
                        }}
                      />

                      {/* Skill Short Label */}
                      <span
                        className={`font-bold leading-none text-center px-0.5 whitespace-nowrap tracking-tighter ${
                          isMobile ? 'text-[5.5px]' : 'text-[6.5px]'
                        }`}
                        style={{ color: onCd ? '#917f6a' : '#fff2d6' }}
                      >
                        {sk.def.shortName}
                      </span>

                      {/* Cooldown Curtain & Seconds */}
                      {onCd ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                          <div
                            className="absolute bottom-0 left-0 right-0 bg-[#0d0907]/70"
                            style={{ height: `${Math.round(cdRatio * 100)}%` }}
                          />
                          <span className="relative z-10 text-[10px] font-bold text-[#ffe073] tabular-nums drop-shadow-[0_1px_2px_#000]">
                            {sk.cooldownRemaining.toFixed(1)}
                          </span>
                        </div>
                      ) : null}
                    </button>
                  </div>
                );
              })}

              {/* Primary ATK Button (Space / Mouse on PC, Touch Hold on Mobile) */}
              <button
                type="button"
                data-testid="atk-btn"
                aria-label="Ataque Básico"
                title="Ataque Básico (Espaço ou Clique no PC)"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onAttackStart();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onAttackEnd();
                }}
                onPointerCancel={onAttackEnd}
                onPointerLeave={onAttackEnd}
                className={`absolute right-0.5 bottom-0.5 rounded-full flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform touch-none ${
                  isMobile ? 'w-[66px] h-[66px]' : 'w-[74px] h-[74px]'
                }`}
                style={{
                  background: 'radial-gradient(circle at 35% 30%, #b83b28 0%, #6e1c14 70%, #45100c 100%)',
                  border: '3px solid #f5c04f',
                  boxShadow: '0 3px 0 #120c08, inset 0 2px 4px rgba(255, 224, 150, 0.45)',
                }}
              >
                <Swords className={isMobile ? 'w-5 h-5 text-[#ffe6a3]' : 'w-6 h-6 text-[#ffe6a3]'} />
                <span className="text-[9px] font-bold text-[#fff4d4] leading-none tracking-wide">
                  ATK
                </span>
                {!isMobile ? (
                  <span className="text-[6.5px] font-bold text-[#f5c04f]/90 leading-none">
                    ESP
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
