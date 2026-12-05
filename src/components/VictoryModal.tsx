import React, { useState } from 'react';
import { Award, Crown, Download, Flame, Gift, Share2, X } from 'lucide-react';
import { GUARDIAN_THEMES, MEDALS } from '../types';
import { CompletionOutcome, getLevelInfo } from '../utils/storage';
import { shareOrDownloadStoryCard } from '../utils/shareCard';
import { ConfettiCanvas } from './ConfettiCanvas';
import { GuardianEye } from './GuardianEye';

interface VictoryModalProps {
  outcome: CompletionOutcome;
  durationSeconds: number;
  isQuickTest: boolean;
  onClose: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  outcome,
  durationSeconds,
  isQuickTest,
  onClose,
}) => {
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { progress } = outcome.nextState;
  const levelInfo = getLevelInfo(progress.xp);
  const theme = GUARDIAN_THEMES[progress.activeTheme] || GUARDIAN_THEMES.emerald;

  const durationText = isQuickTest
    ? `${durationSeconds} seg`
    : `${Math.max(1, Math.round(durationSeconds / 60))} min`;

  const payload = {
    durationSeconds,
    isQuickTest,
    rankName: outcome.newRank.name,
    activeTitle: progress.activeTitle,
    streakDays: progress.streakDays,
    xpEarned: outcome.xpEarned,
    level: levelInfo.level,
    themeId: progress.activeTheme,
  };

  const handleShare = async (forceDownload: boolean) => {
    setBusy(true);
    try {
      const mode = await shareOrDownloadStoryCard(payload, forceDownload);
      setShareFeedback(
        mode === 'shared'
          ? 'Tarjeta compartida correctamente.'
          : 'Imagen 9:16 descargada para tus Stories.'
      );
    } catch {
      setShareFeedback('No se pudo generar la tarjeta en este navegador.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ConfettiCanvas />
      <div
        className="fixed inset-0 z-50 overflow-y-auto bg-[#0A0A0C]/90 backdrop-blur-md p-4 flex items-center justify-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby="victory-title"
      >
        <div className="w-full max-w-2xl bg-[#121318] border border-white/[0.1] rounded-3xl p-5 sm:p-7 my-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#10B981]">
                Victoria limpia · +{outcome.xpEarned} XP
              </p>
              <h2 id="victory-title" className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                Enfoque Impecable
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar resumen de victoria"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1A1C24] hover:bg-[#242733] text-zinc-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Notificaciones de subida de rango, cofre o medallas */}
          {(outcome.rankedUp || outcome.chestReward || outcome.newlyUnlockedMedals.length > 0) && (
            <div className="mt-4 flex flex-col gap-2.5">
              {outcome.rankedUp && (
                <div className="p-3.5 rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/35 flex items-center gap-3">
                  <Crown className="w-5 h-5 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  <div className="text-sm">
                    <span className="font-bold text-white">¡Subiste de rango! </span>
                    <span className="text-zinc-300">Ahora eres {outcome.newRank.name}.</span>
                  </div>
                </div>
              )}

              {outcome.chestReward && (
                <div className="p-3.5 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/35 flex items-center gap-3">
                  <Gift className="w-5 h-5 text-[#10B981] shrink-0" aria-hidden="true" />
                  <div className="text-sm">
                    <span className="font-bold text-white">¡Cofre sorpresa abierto! </span>
                    <span className="text-zinc-200">{outcome.chestReward.label} — </span>
                    <span className="text-zinc-400">{outcome.chestReward.detail}</span>
                  </div>
                </div>
              )}

              {outcome.newlyUnlockedMedals.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-[#191C24] border border-white/10 flex items-center gap-3">
                  <Award className="w-5 h-5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                  <div className="text-sm text-zinc-200">
                    Medallas nuevas:{' '}
                    {outcome.newlyUnlockedMedals
                      .map((id) => MEDALS.find((m) => m.id === id)?.name || id)
                      .join(', ')}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Vista previa de Tarjeta Viral 9:16 + Acciones */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            {/* Tarjeta Story 9:16 preview */}
            <div className="sm:col-span-6 flex justify-center">
              <div
                className="w-[220px] aspect-[9/16] rounded-3xl bg-[#0A0A0C] border border-white/15 p-4 flex flex-col items-center justify-between text-center shadow-2xl relative overflow-hidden"
                style={{
                  boxShadow: `0 0 40px ${theme.glow}`,
                }}
              >
                <div className="pt-1">
                  <p
                    className="font-display font-extrabold text-sm tracking-wide"
                    style={{ color: theme.primary }}
                  >
                    FOCO BRUTO
                  </p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">SIN TOCAR EL MÓVIL</p>
                </div>

                <GuardianEye state="victory" themeId={progress.activeTheme} size={102} />

                <div>
                  <p className="font-display font-extrabold text-2xl text-white font-mono-tabular">
                    {durationText}
                  </p>
                  <p className="text-xs font-bold mt-0.5" style={{ color: theme.primary }}>
                    +{outcome.xpEarned} XP
                  </p>
                </div>

                <div className="w-full rounded-2xl bg-[#121318] border border-white/[0.08] p-2.5 text-[11px] flex flex-col gap-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-400">Rango</span>
                    <span className="text-white font-semibold truncate">{outcome.newRank.name}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-400">Racha</span>
                    <span className="text-white font-semibold font-mono-tabular flex items-center gap-1">
                      <Flame className="w-3 h-3 text-[#F59E0B]" aria-hidden="true" />
                      {progress.streakDays}d
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Botones de compartir y continuar */}
            <div className="sm:col-span-6 flex flex-col gap-3">
              <h3 className="text-base font-semibold text-white">Comparte tu tarjeta 9:16</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Exporta esta tarjeta vertical en formato Stories (1080×1920) lista para Instagram, TikTok o WhatsApp.
              </p>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleShare(false)}
                className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#10B981] hover:bg-[#0EA572] text-[#051B11] font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>Compartir logro</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleShare(true)}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#1A1C24] hover:bg-[#232631] border border-white/10 text-zinc-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Descargar imagen 9:16</span>
              </button>

              {shareFeedback && (
                <p className="text-xs text-[#10B981] font-medium">{shareFeedback}</p>
              )}

              <button
                type="button"
                onClick={onClose}
                className="mt-2 w-full min-h-[44px] px-4 py-2 rounded-xl text-sm text-zinc-400 hover:text-white cursor-pointer"
              >
                Volver a Enfoque
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
