import React, { useState } from 'react';
import { X, Upload, RotateCcw, Volume2, VolumeX, Smartphone, Play, Gamepad2 } from 'lucide-react';
import { HudSnapshot, JoystickMode } from '../data/gameTypes';
import { ASSET_MANIFEST } from '../renderer/AssetManager';

interface PauseAssetsModalProps {
  snapshot: HudSnapshot;
  mobileFrame: boolean;
  joystickMode: JoystickMode;
  onResume: () => void;
  onToggleMute: () => void;
  onToggleMobileFrame: () => void;
  onToggleJoystickMode: () => void;
  onImportAsset: (key: string, file: File) => Promise<boolean>;
  onResetProgress: () => void;
  onReturnTitle: () => void;
}

export const PauseAssetsModal: React.FC<PauseAssetsModalProps> = ({
  snapshot,
  mobileFrame,
  joystickMode,
  onResume,
  onToggleMute,
  onToggleMobileFrame,
  onToggleJoystickMode,
  onImportAsset,
  onResetProgress,
  onReturnTitle,
}) => {
  const [showAssets, setShowAssets] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const handleFile = async (key: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await onImportAsset(key, file);
    setUploadStatus(ok ? `Asset "${file.name}" aplicado com sucesso!` : 'Falha ao carregar imagem.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3">
      <div
        data-testid="pause-modal"
        className="pixel-panel w-full max-w-[460px] max-h-[90vh] overflow-y-auto p-4 space-y-3"
      >
        <div className="flex items-center justify-between border-b border-[#5e4426] pb-2">
          <div className="text-sm font-bold text-[#f5c04f]">MENU DA EXPEDIÇÃO</div>
          <button type="button" onClick={onResume} className="pixel-btn px-2 py-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onResume}
            className="pixel-btn pixel-btn-gold w-full py-2.5 text-xs font-bold flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" /> CONTINUAR JOGANDO
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="pixel-btn py-2 text-[11px] font-bold flex items-center justify-center gap-1.5"
            >
              {snapshot.soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{snapshot.soundMuted ? 'SOM: MUDO' : 'SOM: ATIVO'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMobileFrame}
              className="pixel-btn py-2 text-[11px] font-bold flex items-center justify-center gap-1.5"
            >
              <Smartphone className="w-4 h-4" />
              <span>{mobileFrame ? 'MODO DESKTOP' : 'MODO MOBILE'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleJoystickMode}
            data-testid="pause-joystick-mode-btn"
            className="pixel-btn w-full py-2 text-[11px] font-bold flex items-center justify-center gap-1.5 text-[#f5c04f]"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>
              {joystickMode === 'free'
                ? 'JOYSTICK: LIVRE (1/3 ESQUERDO)'
                : 'JOYSTICK: FIXO NO CANTO'}
            </span>
          </button>

          {/* Runtime Asset Upload Fallback */}
          <button
            type="button"
            onClick={() => setShowAssets((v) => !v)}
            className="pixel-btn w-full py-2 text-[11px] font-bold flex items-center justify-center gap-1.5 text-[#3ee6d0]"
          >
            <Upload className="w-4 h-4" />
            <span>
              IMPORTAR ASSETS ({snapshot.assetsLoadedCount}/{snapshot.assetsTotalCount} carregados)
            </span>
          </button>

          {showAssets ? (
            <div className="bg-[#16110d] border border-[#5e4426] p-2.5 space-y-2 max-h-[240px] overflow-y-auto">
              <div className="text-[10px] text-[#cbb694]">
                Substitua qualquer folha de sprites em tempo real (os 4 arquivos .jpg das montarias e folhas com fundo sólido recebem recorte automático de transparência):
              </div>
              {uploadStatus ? (
                <div className="text-[10px] text-[#6ef08c] font-bold">{uploadStatus}</div>
              ) : null}
              <div className="space-y-1.5">
                {ASSET_MANIFEST.map((entry) => (
                  <label
                    key={entry.key}
                    className="flex items-center justify-between gap-2 px-2 py-1 bg-[#221911] border border-[#4a3721] hover:border-[#f5c04f] cursor-pointer text-[10px]"
                  >
                    <span className="truncate text-[#e8d5b3]">{entry.filename}</span>
                    <span className="text-[#f5c04f] font-bold shrink-0">TROCAR</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => void handleFile(entry.key, e)}
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onReturnTitle}
            className="pixel-btn w-full py-2 text-[11px] font-bold"
          >
            VOLTAR À TELA INICIAL
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="pixel-btn w-full py-2 text-[11px] font-bold text-[#ff8787] flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> REINICIAR PROGRESSO
            </button>
          ) : (
            <div className="p-2 bg-[#2b1414] border border-[#ff5c5c] space-y-2 text-center">
              <div className="text-[10px] text-[#ffd4d4]">
                Apagar todo o progresso salvo e começar uma nova expedição?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="pixel-btn py-1.5 text-[10px]"
                >
                  CANCELAR
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    onResume();
                  }}
                  className="border-2 border-[#ff5c5c] bg-[#8f2121] text-white py-1.5 text-[10px] font-bold cursor-pointer"
                >
                  CONFIRMAR RESET
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
