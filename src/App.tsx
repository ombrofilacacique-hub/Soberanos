import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HudSnapshot, JoystickMode, WorldInteractable } from './data/gameTypes';
import { LocalStorageGameRepository } from './engine/GameRepository';
import { SovereignEngine } from './engine/SovereignEngine';
import { CharacterDrawerModal, DrawerTab } from './components/CharacterDrawerModal';
import { CoopModal } from './components/CoopModal';
import { FullMapModal } from './components/FullMapModal';
import { HUD } from './components/HUD';
import { NpcModal } from './components/NpcModal';
import { PauseAssetsModal } from './components/PauseAssetsModal';
import { TitleOverlay } from './components/TitleOverlay';

type ActiveModal =
  | { type: 'none' }
  | { type: 'drawer'; tab: DrawerTab }
  | { type: 'map' }
  | { type: 'coop' }
  | { type: 'pause' }
  | { type: 'npc'; entity: WorldInteractable };

const JOYSTICK_MODE_KEY = 'soberanos_joystick_mode_v1';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SovereignEngine | null>(null);
  const [snapshot, setSnapshot] = useState<HudSnapshot | null>(null);
  const [modal, setModal] = useState<ActiveModal>({ type: 'none' });
  const [mobileFrame, setMobileFrame] = useState(false);
  const [joystickMode, setJoystickMode] = useState<JoystickMode>(() => {
    try {
      return localStorage.getItem(JOYSTICK_MODE_KEY) === 'fixed' ? 'fixed' : 'free';
    } catch {
      return 'free';
    }
  });
  const [hasExistingSave] = useState(() => new LocalStorageGameRepository().hasSave());
  const [chatOpen, setChatOpen] = useState(false);
  const [lastSeenChatId, setLastSeenChatId] = useState<string | null>(null);

  const modalRef = useRef<ActiveModal>(modal);
  modalRef.current = modal;
  const chatOpenRef = useRef<boolean>(chatOpen);
  chatOpenRef.current = chatOpen;

  const toggleJoystickMode = useCallback(() => {
    setJoystickMode((prev) => {
      const next: JoystickMode = prev === 'free' ? 'fixed' : 'free';
      try {
        localStorage.setItem(JOYSTICK_MODE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const engine = new SovereignEngine(
      (snap) => setSnapshot(snap),
      (entity) => {
        engine.clearInputs();
        setModal({ type: 'npc', entity });
      }
    );
    engineRef.current = engine;

    if (canvasRef.current) {
      engine.mount(canvasRef.current);
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.setPhase('playing', true);
    } else {
      document.body.dataset.state = 'title';
    }

    const handleResize = () => engine.resizeCanvas();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (engine.getPhase() === 'title') {
        if (key === 'enter' || e.code === 'Space' || e.key === ' ') {
          e.preventDefault();
          engine.setPhase('playing');
        }
        return;
      }

      if (key === 'escape') {
        e.preventDefault();
        if (chatOpenRef.current) {
          setChatOpen(false);
          return;
        }
        if (modalRef.current.type !== 'none') {
          setModal({ type: 'none' });
          if (engine.getPhase() === 'paused') engine.setPhase('playing', true);
        } else if (engine.getPhase() === 'playing') {
          engine.setPhase('paused');
          setModal({ type: 'pause' });
        }
        return;
      }

      if (engine.getPhase() !== 'playing') return;

      if (key === 'enter' && modalRef.current.type === 'none') {
        e.preventDefault();
        engine.clearInputs();
        setChatOpen((prev) => !prev);
        return;
      }

      if (key === 'b' || key === 'i') {
        e.preventDefault();
        engine.clearInputs();
        setModal((m) => (m.type === 'drawer' && m.tab === 'equip' ? { type: 'none' } : { type: 'drawer', tab: 'equip' }));
        return;
      }
      if (key === 'f' || key === 'c') {
        e.preventDefault();
        engine.clearInputs();
        setModal((m) => (m.type === 'drawer' && m.tab === 'forge' ? { type: 'none' } : { type: 'drawer', tab: 'forge' }));
        return;
      }
      if (key === 'k') {
        e.preventDefault();
        engine.clearInputs();
        setModal((m) => (m.type === 'map' ? { type: 'none' } : { type: 'map' }));
        return;
      }
      if (key === 'm' && modalRef.current.type === 'none') {
        e.preventDefault();
        engine.toggleMount();
        return;
      }
      if (key === 'q' && modalRef.current.type === 'none') {
        e.preventDefault();
        engine.usePotion();
        return;
      }
      if (key === 'e' && modalRef.current.type === 'none') {
        e.preventDefault();
        engine.interactNearest();
        return;
      }
      if (key === 'p') {
        e.preventDefault();
        engine.setPhase('paused');
        setModal({ type: 'pause' });
        return;
      }

      if (modalRef.current.type === 'none') {
        if (e.code === 'Space' || e.key === ' ') {
          e.preventDefault();
          engine.setAttackHeld(true);
          return;
        }
        if (key === '1' || key === '2' || key === '3') {
          e.preventDefault();
          engine.castWeaponSkill((Number(key) - 1) as 0 | 1 | 2);
          return;
        }
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
          engine.setKeyState(key, true);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        engine.setAttackHeld(false);
        return;
      }
      engine.setKeyState(e.key.toLowerCase(), false);
    };

    const handleBlur = () => engine.clearInputs();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.unmount();
    };
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      engineRef.current?.setMobileMode(mobileFrame);
    });
    return () => cancelAnimationFrame(id);
  }, [mobileFrame]);

  const handleCanvasPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modalRef.current.type !== 'none') return;
    engineRef.current?.handleCanvasClick(e.clientX, e.clientY, e.pointerType);
  }, []);

  const handleCanvasWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    if (modalRef.current.type !== 'none') return;
    if (engineRef.current?.getPhase() !== 'playing') return;
    const step = e.deltaY < 0 ? 0.08 : -0.08;
    engineRef.current?.adjustCameraZoom(step);
  }, []);

  const handleEnterGame = useCallback(() => {
    engineRef.current?.setPhase('playing');
  }, []);

  const closeModal = useCallback(() => {
    setModal({ type: 'none' });
    if (engineRef.current?.getPhase() === 'paused') {
      engineRef.current.setPhase('playing', true);
    }
  }, []);

  const openDrawer = useCallback((tab: DrawerTab = 'equip') => {
    engineRef.current?.clearInputs();
    setModal({ type: 'drawer', tab });
  }, []);

  const latestChatId =
    snapshot && snapshot.chatMessages.length > 0
      ? snapshot.chatMessages[snapshot.chatMessages.length - 1].id
      : null;

  useEffect(() => {
    if (chatOpen && latestChatId) {
      setLastSeenChatId(latestChatId);
    }
  }, [chatOpen, latestChatId]);

  const unreadChatCount = (() => {
    if (chatOpen || !snapshot || snapshot.chatMessages.length === 0) return 0;
    if (!lastSeenChatId) return snapshot.chatMessages.filter((m) => !m.isLocal).length;
    const idx = snapshot.chatMessages.findIndex((m) => m.id === lastSeenChatId);
    if (idx === -1) return snapshot.chatMessages.filter((m) => !m.isLocal).length;
    return snapshot.chatMessages.slice(idx + 1).filter((m) => !m.isLocal).length;
  })();

  const handleToggleChat = useCallback(() => {
    setChatOpen((prev) => {
      const next = !prev;
      if (next) engineRef.current?.clearInputs();
      return next;
    });
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#120d0a] flex items-center justify-center">
      <div
        className={
          mobileFrame
            ? 'relative w-[420px] max-w-full h-[94vh] max-h-[860px] border-4 border-[#f5c04f] overflow-hidden shadow-2xl'
            : 'relative w-full h-full overflow-hidden'
        }
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onWheel={handleCanvasWheel}
          className="block w-full h-full pixel-sprite cursor-pointer touch-none"
        />

        {snapshot && snapshot.phase === 'title' ? (
          <TitleOverlay
            snapshot={snapshot}
            hasExistingSave={hasExistingSave}
            onEnter={handleEnterGame}
          />
        ) : null}

        {snapshot && snapshot.phase !== 'title' ? (
          <HUD
            snapshot={snapshot}
            mobileFrame={mobileFrame}
            joystickMode={joystickMode}
            chatOpen={chatOpen}
            unreadChatCount={unreadChatCount}
            onToggleChat={handleToggleChat}
            onSendChat={(text) => engineRef.current?.sendChatMessage(text)}
            onToggleChatBubbles={() => engineRef.current?.toggleChatBubbles()}
            onJoystickMove={(dx, dy) => engineRef.current?.setJoystick(dx, dy)}
            onToggleJoystickMode={toggleJoystickMode}
            onAttackStart={() => engineRef.current?.setAttackHeld(true)}
            onAttackEnd={() => engineRef.current?.setAttackHeld(false)}
            onCastSkill={(slotIdx) => engineRef.current?.castWeaponSkill(slotIdx)}
            onTogglePvp={() => engineRef.current?.togglePvpMode()}
            onToggleAuto={() => engineRef.current?.cycleAutoMode()}
            onToggleMount={() => engineRef.current?.toggleMount()}
            onUsePotion={() => engineRef.current?.usePotion()}
            onTeleportCaravan={() => engineRef.current?.teleportToCaravan()}
            onOpenDrawer={openDrawer}
            onOpenMap={() => {
              engineRef.current?.clearInputs();
              setModal({ type: 'map' });
            }}
            onOpenPause={() => {
              engineRef.current?.setPhase('paused');
              setModal({ type: 'pause' });
            }}
            onOpenCoop={() => {
              engineRef.current?.clearInputs();
              setModal({ type: 'coop' });
            }}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onToggleMobileFrame={() => setMobileFrame((v) => !v)}
            onInteractNearest={() => engineRef.current?.interactNearest()}
          />
        ) : null}

        {snapshot && modal.type === 'drawer' ? (
          <CharacterDrawerModal
            snapshot={snapshot}
            initialTab={modal.tab}
            onClose={closeModal}
            onEquipItem={(uid) => engineRef.current?.equipItem(uid)}
            onUnequipSlot={(slot) => engineRef.current?.unequipSlot(slot)}
            onSellItem={(uid) => engineRef.current?.sellInventoryItem(uid)}
            onForgeItem={(uid) =>
              engineRef.current?.forgeItem(uid) ?? { succeeded: false, message: 'Erro na forja.' }
            }
            onSetAlchemyCores={(a, b) => engineRef.current?.setAlchemyCores(a, b)}
            onSocketSeal={(uid, idx, el) => engineRef.current?.socketSeal(uid, idx, el)}
            onSelectMount={(m) => engineRef.current?.selectMount(m)}
            onOpenRelicChest={() => engineRef.current?.openRelicChest() ?? null}
          />
        ) : null}

        {snapshot && modal.type === 'map' ? (
          <FullMapModal
            snapshot={snapshot}
            onSelectDestination={(tx, ty) => engineRef.current?.setWalkDestination(tx, ty)}
            onTeleportCaravan={() => engineRef.current?.teleportToCaravan()}
            onClose={closeModal}
          />
        ) : null}

        {snapshot && modal.type === 'npc' ? (
          <NpcModal
            entity={modal.entity}
            snapshot={snapshot}
            onClose={closeModal}
            onChooseProfession={(p) => engineRef.current?.chooseProfession(p)}
            onOpenDrawerTab={openDrawer}
            onBrewPotions={() => engineRef.current?.brewPotionFromSap() ?? false}
            onOpenRelicChest={() => {
              engineRef.current?.openRelicChest();
            }}
            onDepositObelisk={(obId, amt) =>
              engineRef.current?.depositSapToObelisk(obId, amt) ?? { deposited: 0, justRestored: false }
            }
          />
        ) : null}

        {snapshot && modal.type === 'coop' ? (
          <CoopModal
            coop={snapshot.coop}
            onConnect={(name, room) =>
              engineRef.current?.connectCoop(name, room) ?? Promise.resolve(false)
            }
            onDisconnect={() => engineRef.current?.disconnectCoop() ?? Promise.resolve()}
            onClose={closeModal}
          />
        ) : null}

        {snapshot && modal.type === 'pause' ? (
          <PauseAssetsModal
            snapshot={snapshot}
            mobileFrame={mobileFrame}
            joystickMode={joystickMode}
            onResume={closeModal}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onToggleMobileFrame={() => setMobileFrame((v) => !v)}
            onToggleJoystickMode={toggleJoystickMode}
            onImportAsset={(key, file) =>
              engineRef.current?.importCustomAsset(key, file) ?? Promise.resolve(false)
            }
            onResetProgress={() => engineRef.current?.resetProgress()}
            onReturnTitle={() => {
              setModal({ type: 'none' });
              engineRef.current?.setPhase('title');
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
