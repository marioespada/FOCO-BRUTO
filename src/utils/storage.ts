import {
  AppState,
  ChestReward,
  GUARDIAN_THEMES,
  GuardianThemeId,
  MessageTone,
  PUNISH_CONFIG,
  PunishMode,
  RANKS,
  RankInfo,
  SPECIAL_TITLES,
  SessionRecord,
} from '../types';

const STORAGE_KEY = 'foco_bruto_state_v1';

export const DEFAULT_APP_STATE: AppState = {
  progress: {
    xp: 0,
    streakDays: 0,
    lastCompletedDate: null,
    cleanSessionsInRow: 0,
    totalCompleted: 0,
    totalFailed: 0,
    totalFocusMinutes: 0,
    unlockedThemes: ['emerald'],
    activeTheme: 'emerald',
    unlockedTitles: ['Sin Distracciones'],
    activeTitle: 'Sin Distracciones',
    unlockedMedals: [],
    history: [],
  },
  settings: {
    sensitivity: 'medium',
    alarmSound: 'siren',
    punishMode: 'toxic',
    messageTone: 'sarcastic',
    soundEffects: true,
  },
};

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_APP_STATE);
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      progress: {
        ...DEFAULT_APP_STATE.progress,
        ...(parsed.progress || {}),
        unlockedThemes: parsed.progress?.unlockedThemes?.length
          ? parsed.progress.unlockedThemes
          : ['emerald'],
        unlockedTitles: parsed.progress?.unlockedTitles?.length
          ? parsed.progress.unlockedTitles
          : ['Sin Distracciones'],
        unlockedMedals: parsed.progress?.unlockedMedals || [],
        history: Array.isArray(parsed.progress?.history) ? parsed.progress.history : [],
      },
      settings: {
        ...DEFAULT_APP_STATE.settings,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_APP_STATE);
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

export function getRankForXp(xp: number): RankInfo {
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (xp >= rank.minXp) {
      current = rank;
    }
  }
  return current;
}

export function getLevelInfo(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  // Cada nivel requiere 100 + (level - 1) * 50 XP acumulado de forma limpia
  let level = 1;
  let threshold = 0;
  let step = 120;

  while (xp >= threshold + step) {
    threshold += step;
    level += 1;
    step = 120 + (level - 1) * 40;
  }

  const currentInLevel = xp - threshold;
  const progressPercent = Math.min(100, Math.max(0, Math.round((currentInLevel / step) * 100)));

  return {
    level,
    currentLevelXp: currentInLevel,
    nextLevelXp: step,
    progressPercent,
  };
}

const FAIL_MESSAGES: Record<MessageTone, Record<PunishMode, string[]>> = {
  motivator: {
    soft: [
      'Un pequeño desliz no define tu día. Respira, deja el móvil y vuelve a intentarlo.',
      'El impulso ganó esta ronda, pero tú tienes el control en la siguiente.',
    ],
    toxic: [
      '¡Estabas tan cerca! Tu atención vale más que esa notificación imaginaria.',
      'Cada vez que sueltas el móvil antes de tiempo, entrenas a tu cerebro a rendirse. ¡Vamos de nuevo!',
    ],
    destroyer: [
      'Caíste fuerte, pero los campeones se levantan justo cuando más duele la racha.',
      'Hoy perdiste la racha, pero mañana empieza una versión más disciplinada de ti.',
    ],
  },
  sarcastic: {
    soft: [
      '¿Seguro que esa pantalla negra te estaba llamando? Qué debilidad tan tierna.',
      'Ni diez minutos sin acariciar el teléfono. Tu fuerza de voluntad pide vacaciones.',
    ],
    toxic: [
      'Felicidades: acabas de demostrar que un trozo de vidrio manda más que tu cerebro.',
      '¿Mirar el móvil era de vida o muerte o solo querías ver la hora por quinta vez?',
      'El algoritmo de TikTok te da las gracias por tu falta de autocontrol.',
    ],
    destroyer: [
      '¡BOOM! Racha pulverizada. Tanto esfuerzo para terminar haciendo scroll sin sentido.',
      'Descanse en paz tu racha. El Vigilante ni siquiera está sorprendido, solo decepcionado.',
    ],
  },
  sergeant: {
    soft: [
      '¡MANOS FUERA DEL DISPOSITIVO, RECLUTA! Vuelve a tu puesto de estudio ahora mismo.',
      '¡Misión abortada por movimiento detectado! Reagrupa y empieza de cero.',
    ],
    toxic: [
      '¡PATÉTICO! Te pedí que no tocaras el arma y la levantaste al primer segundo.',
      '¡ATENCIÓN! Tu disciplina acaba de ser degradada. Al suelo y dame otra sesión.',
    ],
    destroyer: [
      '¡DESERCIÓN EN COMBATE! Racha eliminada del expediente. ¡Cero excusas, vuelve a empezar!',
      '¡FALLO CRÍTICO! Si no puedes dominar un teléfono quieto, ¿cómo piensas conquistar tus metas?',
    ],
  },
};

export function pickFailMessage(tone: MessageTone, mode: PunishMode): string {
  const pool = FAIL_MESSAGES[tone][mode];
  return pool[Math.floor(Math.random() * pool.length)];
}

export interface CompletionOutcome {
  nextState: AppState;
  xpEarned: number;
  streakBonusXp: number;
  previousRank: RankInfo;
  newRank: RankInfo;
  rankedUp: boolean;
  chestReward: ChestReward | null;
  newlyUnlockedMedals: string[];
}

export function applySessionCompletion(
  prev: AppState,
  durationSeconds: number,
  isQuickTest: boolean
): CompletionOutcome {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();

  const previousRank = getRankForXp(prev.progress.xp);

  // Calcular racha diaria
  let nextStreakDays = prev.progress.streakDays;
  if (prev.progress.lastCompletedDate === today) {
    nextStreakDays = Math.max(1, prev.progress.streakDays);
  } else if (prev.progress.lastCompletedDate === yesterday) {
    nextStreakDays = prev.progress.streakDays + 1;
  } else {
    nextStreakDays = 1;
  }

  // 10 XP por minuto completado con éxito (+ bonus por racha diaria)
  const minutes = durationSeconds / 60;
  const baseXp = isQuickTest ? 5 : Math.round(minutes * 10);
  const streakBonusXp = isQuickTest ? 2 : nextStreakDays * 5;
  const xpEarned = baseXp + streakBonusXp;

  const nextCleanStreak = prev.progress.cleanSessionsInRow + 1;
  const nextTotalCompleted = prev.progress.totalCompleted + 1;
  const nextFocusMinutes = prev.progress.totalFocusMinutes + (isQuickTest ? 0 : Math.round(minutes));

  let totalXp = prev.progress.xp + xpEarned;
  const newRank = getRankForXp(totalXp);
  const rankedUp = newRank.index > previousRank.index;

  const unlockedThemes = [...prev.progress.unlockedThemes];
  const unlockedTitles = [...prev.progress.unlockedTitles];
  const unlockedMedals = [...prev.progress.unlockedMedals];
  const newlyUnlockedMedals: string[] = [];

  const addMedal = (id: string) => {
    if (!unlockedMedals.includes(id)) {
      unlockedMedals.push(id);
      newlyUnlockedMedals.push(id);
    }
  };

  // Medallas por hitos
  addMedal('first_blood');
  if (nextCleanStreak >= 3) addMedal('hat_trick');
  if (!isQuickTest && minutes >= 45) addMedal('deep_45');
  if (!isQuickTest && minutes >= 60) addMedal('iron_hour');
  if (nextStreakDays >= 3) addMedal('streak_3');
  if (nextStreakDays >= 7) addMedal('streak_7');
  if (nextTotalCompleted >= 10) addMedal('total_10');

  // Cofre sorpresa cada 3 sesiones limpias o al subir de rango
  let chestReward: ChestReward | null = null;
  if (nextCleanStreak % 3 === 0 || rankedUp) {
    const lockedThemes = (Object.keys(GUARDIAN_THEMES) as GuardianThemeId[]).filter(
      (id) => !unlockedThemes.includes(id)
    );
    const lockedTitles = SPECIAL_TITLES.filter((t) => !unlockedTitles.includes(t));

    if (lockedThemes.length > 0) {
      const themeId = lockedThemes[0];
      unlockedThemes.push(themeId);
      addMedal('chest_collector');
      chestReward = {
        type: 'theme',
        id: themeId,
        label: `Tema: ${GUARDIAN_THEMES[themeId].name}`,
        detail: 'Nuevo aspecto desbloqueado para tu Vigilante.',
      };
    } else if (lockedTitles.length > 0) {
      const title = lockedTitles[0];
      unlockedTitles.push(title);
      addMedal('chest_collector');
      chestReward = {
        type: 'title',
        id: title,
        label: `Título: "${title}"`,
        detail: 'Ahora puedes equipar este título en tu perfil.',
      };
    } else {
      const bonusXp = 50;
      totalXp += bonusXp;
      chestReward = {
        type: 'xp',
        id: 'bonus_xp',
        label: '+50 XP Extra',
        detail: 'Cofre de maestría por mantener tu racha impecable.',
      };
    }
  }

  const record: SessionRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    startedAt: new Date().toISOString(),
    durationSeconds,
    completed: true,
    xpDelta: xpEarned,
    isQuickTest,
  };

  const nextState: AppState = {
    ...prev,
    progress: {
      ...prev.progress,
      xp: totalXp,
      streakDays: nextStreakDays,
      lastCompletedDate: today,
      cleanSessionsInRow: nextCleanStreak,
      totalCompleted: nextTotalCompleted,
      totalFocusMinutes: nextFocusMinutes,
      unlockedThemes,
      unlockedTitles,
      unlockedMedals,
      history: [record, ...prev.progress.history].slice(0, 40),
    },
  };

  return {
    nextState,
    xpEarned,
    streakBonusXp,
    previousRank,
    newRank,
    rankedUp,
    chestReward,
    newlyUnlockedMedals,
  };
}

export interface FailOutcome {
  nextState: AppState;
  xpLost: number;
  streakBroken: boolean;
  message: string;
}

export function applySessionFailure(
  prev: AppState,
  elapsedSeconds: number,
  isQuickTest: boolean
): FailOutcome {
  const punish = PUNISH_CONFIG[prev.settings.punishMode];
  const xpLost = Math.min(prev.progress.xp, punish.xpPenalty);
  const nextXp = Math.max(0, prev.progress.xp - punish.xpPenalty);
  const streakBroken = punish.breaksDailyStreak && prev.progress.streakDays > 0;
  const message = pickFailMessage(prev.settings.messageTone, prev.settings.punishMode);

  const record: SessionRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    startedAt: new Date().toISOString(),
    durationSeconds: elapsedSeconds,
    completed: false,
    xpDelta: -xpLost,
    isQuickTest,
    failReason: 'Movimiento detectado',
  };

  const nextState: AppState = {
    ...prev,
    progress: {
      ...prev.progress,
      xp: nextXp,
      streakDays: punish.breaksDailyStreak ? 0 : prev.progress.streakDays,
      lastCompletedDate: punish.breaksDailyStreak ? null : prev.progress.lastCompletedDate,
      cleanSessionsInRow: 0,
      totalFailed: prev.progress.totalFailed + 1,
      history: [record, ...prev.progress.history].slice(0, 40),
    },
  };

  return {
    nextState,
    xpLost,
    streakBroken,
    message,
  };
}
