import React from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Gift,
  Lock,
  Palette,
  XCircle,
} from 'lucide-react';
import {
  GUARDIAN_THEMES,
  GuardianThemeId,
  MEDALS,
  RANKS,
  UserProgress,
} from '../types';
import { getLevelInfo, getRankForXp } from '../utils/storage';

interface ProgressViewProps {
  progress: UserProgress;
  onSelectTheme: (themeId: GuardianThemeId) => void;
  onSelectTitle: (title: string) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  progress,
  onSelectTheme,
  onSelectTitle,
}) => {
  const rank = getRankForXp(progress.xp);
  const nextRank = RANKS[rank.index + 1] || null;
  const levelInfo = getLevelInfo(progress.xp);
  const cleanMod = progress.cleanSessionsInRow % 3;

  return (
    <div className="flex flex-col gap-6">
      {/* Cabecera de nivel, XP y racha */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-zinc-400">
                Nivel {levelInfo.level} · {progress.activeTitle}
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white">{rank.name}</h2>
              <p className="mt-1 text-sm text-zinc-400">{rank.tagline}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-zinc-400">XP Total</p>
              <p className="text-2xl font-bold font-mono-tabular text-[#10B981]">{progress.xp}</p>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span>Progreso de nivel</span>
              <span className="font-mono-tabular">
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
              </span>
            </div>
            <div className="h-3 w-full bg-[#0A0A0C] rounded-full overflow-hidden border border-white/[0.06]">
              <div
                className="h-full bg-[#10B981] transition-all duration-500 rounded-full"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            {nextRank && (
              <p className="mt-2.5 text-xs text-zinc-400 font-mono-tabular">
                Faltan {Math.max(0, nextRank.minXp - progress.xp)} XP para {nextRank.name}
              </p>
            )}
          </div>
        </div>

        {/* Métricas de racha y cofres */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="bg-[#121318] border border-white/[0.07] rounded-3xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs">Racha diaria</span>
              <Flame className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="text-3xl font-bold font-mono-tabular text-white">
                {progress.streakDays}
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                {progress.streakDays === 1 ? 'día consecutivo' : 'días consecutivos'}
              </p>
            </div>
          </div>

          <div className="bg-[#121318] border border-white/[0.07] rounded-3xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs">Próximo cofre</span>
              <Gift className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="text-3xl font-bold font-mono-tabular text-white">{cleanMod}/3</p>
              <p className="text-xs text-zinc-400 mt-0.5">sesiones sin fallos</p>
            </div>
          </div>

          <div className="bg-[#121318] border border-white/[0.07] rounded-3xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs">Completadas</span>
              <CheckCircle2 className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold font-mono-tabular text-white">
                {progress.totalCompleted}
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                {progress.totalFailed} fallidas
              </p>
            </div>
          </div>

          <div className="bg-[#121318] border border-white/[0.07] rounded-3xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs">Tiempo enfocado</span>
              <Clock className="w-4 h-4 text-zinc-300" aria-hidden="true" />
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold font-mono-tabular text-white">
                {progress.totalFocusMinutes}
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">minutos acumulados</p>
            </div>
          </div>
        </div>
      </section>

      {/* Escalera de 5 Rangos Evolutivos */}
      <section className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Crown className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-white">Rangos Evolutivos</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {RANKS.map((r) => {
            const unlocked = progress.xp >= r.minXp;
            const isCurrent = r.index === rank.index;
            return (
              <div
                key={r.name}
                className={`rounded-2xl p-4 border transition-colors ${
                  isCurrent
                    ? 'bg-[#10B981]/10 border-[#10B981]/50'
                    : unlocked
                      ? 'bg-[#171920] border-white/[0.08]'
                      : 'bg-[#0D0E12] border-white/[0.04] opacity-55'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 font-mono-tabular">
                  <span>0{r.index + 1}</span>
                  <span>{r.minXp} XP</span>
                </div>
                <p className="mt-2 font-semibold text-sm text-white">{r.name}</p>
                <p className="mt-1 text-xs text-zinc-400 leading-snug">{r.tagline}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personalización del Vigilante (Temas y Títulos de Cofres) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Palette className="w-5 h-5 text-[#10B981]" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-white">Aspectos del Vigilante</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(Object.keys(GUARDIAN_THEMES) as GuardianThemeId[]).map((themeId) => {
              const t = GUARDIAN_THEMES[themeId];
              const isUnlocked = progress.unlockedThemes.includes(themeId);
              const isActive = progress.activeTheme === themeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => onSelectTheme(t.id)}
                  className={`min-h-[64px] text-left p-3.5 rounded-2xl border flex items-center gap-3 transition-all ${
                    isActive
                      ? 'bg-[#191C24] border-white/25'
                      : isUnlocked
                        ? 'bg-[#0F1014] border-white/[0.06] hover:border-white/15 cursor-pointer'
                        : 'bg-[#0C0D10] border-white/[0.04] opacity-45 cursor-not-allowed'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full shrink-0 border border-white/20"
                    style={{ backgroundColor: t.primary }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">{t.name}</p>
                    <p className="text-xs text-zinc-400 truncate">
                      {isActive ? 'Equipado' : isUnlocked ? 'Disponible' : 'Bloqueado (Cofre)'}
                    </p>
                  </div>
                  {!isUnlocked && <Lock className="w-4 h-4 text-zinc-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Títulos especiales */}
        <div className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
          <h3 className="text-lg font-semibold text-white mb-1">Títulos Coleccionables</h3>
          <p className="text-xs text-zinc-400 mb-4">
            Consigue títulos nuevos abriendo cofres cada 3 sesiones limpias.
          </p>
          <div className="flex flex-wrap gap-2">
            {progress.unlockedTitles.map((title) => {
              const active = progress.activeTitle === title;
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => onSelectTitle(title)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                      : 'bg-[#0F1014] border-white/[0.08] text-zinc-300 hover:text-white'
                  }`}
                >
                  {title}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Vitrina de Medallas */}
      <section className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#10B981]" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-white">Vitrina de Medallas</h3>
          </div>
          <span className="text-xs font-mono-tabular text-zinc-400">
            {progress.unlockedMedals.length} / {MEDALS.length} desbloqueadas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MEDALS.map((medal) => {
            const unlocked = progress.unlockedMedals.includes(medal.id);
            return (
              <div
                key={medal.id}
                className={`rounded-2xl p-4 border ${
                  unlocked
                    ? 'bg-[#161820] border-[#10B981]/30'
                    : 'bg-[#0D0E12] border-white/[0.05] opacity-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Award
                    className={`w-5 h-5 ${unlocked ? 'text-[#10B981]' : 'text-zinc-600'}`}
                    aria-hidden="true"
                  />
                  <span className="text-xs text-zinc-400">
                    {unlocked ? 'Obtenida' : 'Bloqueada'}
                  </span>
                </div>
                <p className="mt-2.5 font-semibold text-sm text-white">{medal.name}</p>
                <p className="mt-1 text-xs text-zinc-400 leading-snug">{medal.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Historial de Sesiones */}
      <section className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Historial de Sesiones</h3>
        {progress.history.length === 0 ? (
          <p className="text-sm text-zinc-400 py-6 text-center">
            Aún no tienes sesiones registradas. Completa tu primer bloque en Enfoque.
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {progress.history.slice(0, 15).map((item) => {
              const dateStr = new Date(item.startedAt).toLocaleString('es-ES', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              const durationLabel = item.isQuickTest
                ? `${item.durationSeconds}s (Prueba)`
                : `${Math.max(1, Math.round(item.durationSeconds / 60))} min`;

              return (
                <li key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#EF4444] shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {item.completed ? 'Sesión superada' : item.failReason || 'Sesión fallida'}
                      </p>
                      <p className="text-xs text-zinc-400 font-mono-tabular">
                        {dateStr} · {durationLabel}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold font-mono-tabular shrink-0 ${
                      item.xpDelta >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                    }`}
                  >
                    {item.xpDelta >= 0 ? `+${item.xpDelta}` : item.xpDelta} XP
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
