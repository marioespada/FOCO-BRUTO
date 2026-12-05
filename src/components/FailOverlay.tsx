import React from 'react';
import { ShieldAlert, VolumeX } from 'lucide-react';
import { GuardianThemeId } from '../types';
import { GuardianEye } from './GuardianEye';

interface FailOverlayProps {
  message: string;
  xpLost: number;
  streakBroken: boolean;
  themeId: GuardianThemeId;
  onDismiss: () => void;
}

export const FailOverlay: React.FC<FailOverlayProps> = ({
  message,
  xpLost,
  streakBroken,
  themeId,
  onDismiss,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0A0C]/90 backdrop-blur-md animate-alarm-strobe"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="fail-title"
    >
      <div className="w-full max-w-md bg-[#121318] border border-[#EF4444]/60 rounded-3xl p-6 sm:p-8 text-center shadow-2xl">
        <div className="flex justify-center mb-2">
          <GuardianEye state="failed" themeId={themeId} size={140} />
        </div>

        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FCA5A5] tracking-wide">
          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          <span>¡MOVIMIENTO DETECTADO!</span>
        </div>

        <h2 id="fail-title" className="mt-2 text-2xl sm:text-3xl font-bold text-white">
          Sesión Destruida
        </h2>

        <p className="mt-3 text-sm sm:text-base text-zinc-200 leading-relaxed">
          “{message}”
        </p>

        <div className="mt-5 py-3 px-4 rounded-2xl bg-[#0A0A0C] border border-white/[0.06] flex items-center justify-center gap-4 text-sm font-mono-tabular">
          <span className="text-[#EF4444] font-bold">-{xpLost} XP</span>
          {streakBroken && (
            <>
              <span className="text-zinc-600" aria-hidden="true">·</span>
              <span className="text-[#FCA5A5]">Racha diaria rota a 0</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="mt-6 w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#EF4444] hover:bg-[#DC2626] text-white font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <VolumeX className="w-5 h-5" aria-hidden="true" />
          <span>Apagar alarma y asumir la derrota</span>
        </button>
      </div>
    </div>
  );
};
