import React from 'react';
import {
  AlertTriangle,
  Flame,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
  Square,
  Zap,
} from 'lucide-react';
import {
  DURATION_OPTIONS,
  GUARDIAN_THEMES,
  GuardianState,
  PUNISH_CONFIG,
  SENSITIVITY_CONFIG,
  UserProgress,
  UserSettings,
} from '../types';
import { getLevelInfo, getRankForXp } from '../utils/storage';
import { GuardianEye } from './GuardianEye';

interface FocusViewProps {
  guardianState: GuardianState;
  isRunning: boolean;
  selectedDuration: number;
  remainingSeconds: number;
  isQuickTest: boolean;
  graceActive: boolean;
  magnitude: number;
  sensorDetected: boolean;
  progress: UserProgress;
  settings: UserSettings;
  onSelectDuration: (seconds: number, isQuickTest: boolean) => void;
  onStartSession: () => void;
  onAbortSession: () => void;
  onSimulateMovement: () => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FocusView: React.FC<FocusViewProps> = ({
  guardianState,
  isRunning,
  selectedDuration,
  remainingSeconds,
  isQuickTest,
  graceActive,
  magnitude,
  sensorDetected,
  progress,
  settings,
  onSelectDuration,
  onStartSession,
  onAbortSession,
  onSimulateMovement,
}) => {
  const rank = getRankForXp(progress.xp);
  const levelInfo = getLevelInfo(progress.xp);
  const theme = GUARDIAN_THEMES[progress.activeTheme] || GUARDIAN_THEMES.emerald;
  const sensCfg = SENSITIVITY_CONFIG[settings.sensitivity];
  const punishCfg = PUNISH_CONFIG[settings.punishMode];

  const fraction =
    selectedDuration > 0 ? Math.max(0, Math.min(1, remainingSeconds / selectedDuration)) : 1;
  const ringRadius = 122;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - fraction);

  const ringColor =
    guardianState === 'failed'
      ? '#EF4444'
      : guardianState === 'warning'
        ? '#F59E0B'
        : isRunning
          ? theme.primary
          : '#262932';

  const statusMeta = (() => {
    if (guardianState === 'failed') {
      return {
        icon: ShieldAlert,
        color: 'text-[#EF4444]',
        text: 'Alarma activada · Sesión cancelada',
      };
    }
    if (guardianState === 'warning') {
      return {
        icon: AlertTriangle,
        color: 'text-[#F59E0B]',
        text: 'Vibración leve detectada · No muevas el móvil',
      };
    }
    if (isRunning && graceActive) {
      return {
        icon: Lock,
        color: 'text-[#10B981]',
        text: 'Calibrando reposo · Apoya el móvil en la mesa',
      };
    }
    if (isRunning) {
      return {
        icon: ShieldCheck,
        color: 'text-[#10B981]',
        text: 'Vigilancia activa · Pantalla bloqueada contra distracciones',
      };
    }
    return {
      icon: Lock,
      color: 'text-zinc-400',
      text: 'Vigilante dormido · Elige duración y apoya el móvil',
    };
  })();

  const StatusIcon = statusMeta.icon;
  const cleanMod = progress.cleanSessionsInRow % 3;
  const sessionsToChest = cleanMod === 0 ? 3 : 3 - cleanMod;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Columna principal: Vigilante + Temporizador + Controles */}
      <section className="lg:col-span-7 bg-[#121318] border border-white/[0.07] rounded-3xl p-5 sm:p-8 flex flex-col items-center">
        {/* Encabezado compacto con metadatos limpios */}
        <div className="w-full flex items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
          <div className="min-w-0">
            <p className="text-xs text-zinc-400 truncate">
              {rank.name} · Nivel {levelInfo.level}
            </p>
            <h2 className="text-base sm:text-lg font-semibold text-white truncate">
              {progress.activeTitle}
            </h2>
          </div>
          <div className="flex items-center gap-4 shrink-0 text-right">
            <div>
              <p className="text-xs text-zinc-400">Racha</p>
              <p className="text-sm sm:text-base font-bold font-mono-tabular text-white flex items-center justify-end gap-1">
                <Flame className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                {progress.streakDays}d
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">XP</p>
              <p className="text-sm sm:text-base font-bold font-mono-tabular text-[#10B981]">
                {progress.xp}
              </p>
            </div>
          </div>
        </div>

        {/* Estado explícito (Icono + Texto, nunca solo color) */}
        <div className={`mt-5 flex items-center gap-2 text-xs sm:text-sm font-medium ${statusMeta.color}`}>
          <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center">{statusMeta.text}</span>
        </div>

        {/* Anillo circular + Vigilante */}
        <div className="relative my-6 flex items-center justify-center w-[268px] h-[268px] sm:w-[290px] sm:h-[290px]">
          <svg
            viewBox="0 0 272 272"
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="136"
              cy="136"
              r={ringRadius}
              fill="none"
              stroke="#1C1E26"
              strokeWidth="6"
            />
            <circle
              cx="136"
              cy="136"
              r={ringRadius}
              fill="none"
              stroke={ringColor}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-300"
            />
          </svg>

          <GuardianEye state={guardianState} themeId={progress.activeTheme} size={172} />
        </div>

        {/* Lectura gigante del temporizador */}
        <div className="text-center">
          <div className="text-5xl sm:text-6xl font-bold font-mono-tabular tracking-tight text-white">
            {formatClock(remainingSeconds)}
          </div>
          <p className="mt-1.5 text-xs text-zinc-400 font-mono-tabular">
            {isRunning
              ? `Movimiento: ${magnitude.toFixed(2)} m/s² · Límite ${sensCfg.threshold.toFixed(2)}`
              : isQuickTest
                ? 'Modo prueba rápida · 10 segundos para testear sensores y alarma'
                : `Recompensa estimada: +${Math.round((selectedDuration / 60) * 10)} XP + bonus de racha`}
          </p>
        </div>

        {/* Selector rápido de duración */}
        <div className="w-full mt-6">
          <div
            className="grid grid-cols-5 gap-1.5 p-1.5 bg-[#0A0A0C] border border-white/[0.06] rounded-2xl"
            role="group"
            aria-label="Duración de la sesión"
          >
            {DURATION_OPTIONS.map((opt) => {
              const selected =
                selectedDuration === opt.seconds && isQuickTest === opt.isQuickTest;
              return (
                <button
                  key={opt.label}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onSelectDuration(opt.seconds, opt.isQuickTest)}
                  className={`min-h-[44px] px-1.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] ${
                    selected
                      ? 'bg-[#1D2029] text-white border border-white/10'
                      : 'text-zinc-400 hover:text-white disabled:opacity-40'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Botón principal en zona de pulgar */}
        <div className="w-full mt-5 flex flex-col gap-3">
          {!isRunning ? (
            <button
              type="button"
              onClick={onStartSession}
              className="w-full min-h-[54px] px-6 py-3.5 rounded-2xl bg-[#10B981] hover:bg-[#0EA572] active:scale-[0.99] text-[#051B11] font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>Iniciar Vigilancia</span>
            </button>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onAbortSession}
                className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#1A1C24] hover:bg-[#232631] border border-white/10 text-zinc-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Rendirse y cancelar</span>
              </button>

              {(!sensorDetected || isQuickTest) && (
                <button
                  type="button"
                  onClick={onSimulateMovement}
                  className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/40 text-[#FCA5A5] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Zap className="w-4 h-4" aria-hidden="true" />
                  <span>Simular levantamiento</span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Columna secundaria: Reglas activas y próximo cofre */}
      <aside className="lg:col-span-5 flex flex-col gap-5">
        <div className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
          <h3 className="text-base font-semibold text-white">Contrato de Vigilancia</h3>
          <p className="mt-1 text-sm text-zinc-400 leading-relaxed">
            Al pulsar iniciar, el acelerómetro monitoriza tu dispositivo y bloquea el apagado de pantalla. Si lo levantas antes de 00:00, salta la alarma.
          </p>

          <dl className="mt-5 divide-y divide-white/[0.06] text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Sensibilidad</dt>
              <dd className="font-medium text-white font-mono-tabular">
                {sensCfg.label} ({sensCfg.threshold} m/s²)
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Modo de castigo</dt>
              <dd className="font-medium text-white">{punishCfg.label}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Penalización si fallas</dt>
              <dd className="font-medium text-[#FCA5A5] font-mono-tabular">
                -{punishCfg.xpPenalty} XP
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Sesiones para cofre</dt>
              <dd className="font-medium text-[#10B981] font-mono-tabular">
                Faltan {sessionsToChest}
              </dd>
            </div>
          </dl>
        </div>

        {/* Progreso rápido al siguiente nivel */}
        <div className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-white">Nivel {levelInfo.level}</h3>
            <span className="text-xs font-mono-tabular text-zinc-400">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full bg-[#0A0A0C] rounded-full overflow-hidden border border-white/[0.05]">
            <div
              className="h-full bg-[#10B981] transition-all duration-500 rounded-full"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-zinc-400">
            {progress.totalCompleted} completadas · {progress.totalFocusMinutes} min totales de enfoque
          </p>
        </div>
      </aside>
    </div>
  );
};
