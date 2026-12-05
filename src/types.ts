export type TabId = 'focus' | 'progress' | 'settings';

export type GuardianState = 'idle' | 'watching' | 'warning' | 'failed' | 'victory';

export type SensitivityLevel = 'low' | 'medium' | 'extreme';

export type AlarmSound = 'siren' | 'horn' | 'nuclear';

export type PunishMode = 'soft' | 'toxic' | 'destroyer';

export type MessageTone = 'motivator' | 'sarcastic' | 'sergeant';

export type GuardianThemeId = 'emerald' | 'gold' | 'cobalt' | 'crimson' | 'violet';

export interface GuardianTheme {
  id: GuardianThemeId;
  name: string;
  description: string;
  primary: string;
  glow: string;
}

export interface RankInfo {
  index: number;
  name: string;
  minXp: number;
  tagline: string;
}

export interface MedalInfo {
  id: string;
  name: string;
  description: string;
  category: 'milestone' | 'streak' | 'endurance' | 'chest';
}

export interface ChestReward {
  type: 'theme' | 'title' | 'medal' | 'xp';
  id: string;
  label: string;
  detail: string;
}

export interface SessionRecord {
  id: string;
  startedAt: string;
  durationSeconds: number;
  completed: boolean;
  xpDelta: number;
  isQuickTest: boolean;
  failReason?: string;
}

export interface UserSettings {
  sensitivity: SensitivityLevel;
  alarmSound: AlarmSound;
  punishMode: PunishMode;
  messageTone: MessageTone;
  soundEffects: boolean;
}

export interface UserProgress {
  xp: number;
  streakDays: number;
  lastCompletedDate: string | null; // YYYY-MM-DD local
  cleanSessionsInRow: number;
  totalCompleted: number;
  totalFailed: number;
  totalFocusMinutes: number;
  unlockedThemes: GuardianThemeId[];
  activeTheme: GuardianThemeId;
  unlockedTitles: string[];
  activeTitle: string;
  unlockedMedals: string[];
  history: SessionRecord[];
}

export interface AppState {
  progress: UserProgress;
  settings: UserSettings;
}

export const SENSITIVITY_CONFIG: Record<
  SensitivityLevel,
  { label: string; threshold: number; warningRatio: number; description: string }
> = {
  low: {
    label: 'Baja',
    threshold: 3.8,
    warningRatio: 0.5,
    description: 'Tolera golpes suaves en la mesa; salta al levantar el móvil.',
  },
  medium: {
    label: 'Media',
    threshold: 1.6,
    warningRatio: 0.48,
    description: 'Equilibrio ideal para escritorio o biblioteca.',
  },
  extreme: {
    label: 'Extrema',
    threshold: 0.55,
    warningRatio: 0.45,
    description: 'Cero tolerancia: cualquier vibración brusca activa la alarma.',
  },
};

export const RANKS: RankInfo[] = [
  {
    index: 0,
    name: 'Novato Distraído',
    minXp: 0,
    tagline: 'Aún miras notificaciones cada cinco minutos.',
  },
  {
    index: 1,
    name: 'Aprendiz del Silencio',
    minXp: 150,
    tagline: 'Empiezas a dominar el impulso de tocar la pantalla.',
  },
  {
    index: 2,
    name: 'Monje Digital',
    minXp: 450,
    tagline: 'El algoritmo ya no controla tu atención.',
  },
  {
    index: 3,
    name: 'Maestro de Hierro',
    minXp: 1000,
    tagline: 'Concentración impenetrable incluso bajo presión.',
  },
  {
    index: 4,
    name: 'Leyenda Inquebrantable',
    minXp: 2200,
    tagline: 'Disciplina absoluta. Tu enfoque es tu arma.',
  },
];

export const GUARDIAN_THEMES: Record<GuardianThemeId, GuardianTheme> = {
  emerald: {
    id: 'emerald',
    name: 'Neón Vigilante',
    description: 'Tema clásico de alta precisión.',
    primary: '#10B981',
    glow: 'rgba(16, 185, 129, 0.28)',
  },
  gold: {
    id: 'gold',
    name: 'Oro Imperial',
    description: 'Desbloqueado por constancia sin fallos.',
    primary: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.28)',
  },
  cobalt: {
    id: 'cobalt',
    name: 'Cobalto Ártico',
    description: 'Frialdad mental en estado puro.',
    primary: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.28)',
  },
  crimson: {
    id: 'crimson',
    name: 'Rubí de Hierro',
    description: 'Brillo reservado para sesiones extremas.',
    primary: '#FB7185',
    glow: 'rgba(251, 113, 133, 0.28)',
  },
  violet: {
    id: 'violet',
    name: 'Amatista Astral',
    description: 'Enfoque profundo fuera del ruido.',
    primary: '#A78BFA',
    glow: 'rgba(167, 139, 250, 0.28)',
  },
};

export const SPECIAL_TITLES: string[] = [
  'Sin Distracciones',
  'Pulso de Acero',
  'Mente Blindada',
  'Cazador de Horas',
  'Inmune al Scroll',
  'Soberano del Silencio',
];

export const MEDALS: MedalInfo[] = [
  {
    id: 'first_blood',
    name: 'Primer Bloqueo',
    description: 'Completa tu primera sesión real o de prueba.',
    category: 'milestone',
  },
  {
    id: 'hat_trick',
    name: 'Trilogía Limpia',
    description: 'Completa 3 sesiones seguidas sin tocar el móvil.',
    category: 'chest',
  },
  {
    id: 'deep_45',
    name: 'Inmersión Profunda',
    description: 'Supera una sesión de 45 minutos o más.',
    category: 'endurance',
  },
  {
    id: 'iron_hour',
    name: 'Hora de Acero',
    description: 'Completa una sesión entera de 60 minutos.',
    category: 'endurance',
  },
  {
    id: 'streak_3',
    name: 'Racha de 3 Días',
    description: 'Mantén el hábito activo durante 3 días consecutivos.',
    category: 'streak',
  },
  {
    id: 'streak_7',
    name: 'Semana Invicta',
    description: 'Alcanza una racha diaria de 7 días.',
    category: 'streak',
  },
  {
    id: 'chest_collector',
    name: 'Cazador de Cofres',
    description: 'Abre cofres de recompensa desbloqueando temas nuevos.',
    category: 'chest',
  },
  {
    id: 'total_10',
    name: 'Veterano del Enfoque',
    description: 'Acumula 10 sesiones completadas con éxito.',
    category: 'milestone',
  },
];

export const PUNISH_CONFIG: Record<
  PunishMode,
  { label: string; xpPenalty: number; breaksDailyStreak: boolean; summary: string }
> = {
  soft: {
    label: 'Suave',
    xpPenalty: 15,
    breaksDailyStreak: false,
    summary: '-15 XP · Conservas tu racha diaria',
  },
  toxic: {
    label: 'Tóxico',
    xpPenalty: 45,
    breaksDailyStreak: false,
    summary: '-45 XP · Reinicia racha limpia de cofres',
  },
  destroyer: {
    label: 'Destructor',
    xpPenalty: 100,
    breaksDailyStreak: true,
    summary: '-100 XP · Destruye tu racha diaria a 0',
  },
};

export const DURATION_OPTIONS: { label: string; seconds: number; isQuickTest: boolean }[] = [
  { label: '10 seg', seconds: 10, isQuickTest: true },
  { label: '15 min', seconds: 15 * 60, isQuickTest: false },
  { label: '25 min', seconds: 25 * 60, isQuickTest: false },
  { label: '45 min', seconds: 45 * 60, isQuickTest: false },
  { label: '60 min', seconds: 60 * 60, isQuickTest: false },
];
