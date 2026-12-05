import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Eye, Settings } from 'lucide-react';
import {
  AppState,
  DURATION_OPTIONS,
  GuardianState,
  GuardianThemeId,
  SENSITIVITY_CONFIG,
  TabId,
  UserSettings,
} from './types';
import {
  DEFAULT_APP_STATE,
  FailOutcome,
  CompletionOutcome,
  applySessionCompletion,
  applySessionFailure,
  loadAppState,
  saveAppState,
} from './utils/storage';
import { playAlarmSound, playCue, primeAudioContext, stopActiveAlarm } from './utils/audio';
import { acquireWakeLock, useAccelerometer } from './hooks/useAccelerometer';
import { FocusView } from './components/FocusView';
import { ProgressView } from './components/ProgressView';
import { SettingsView } from './components/SettingsView';
import { VictoryModal } from './components/VictoryModal';
import { FailOverlay } from './components/FailOverlay';

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('focus');

  // Estado de sesión
  const [selectedDuration, setSelectedDuration] = useState<number>(DURATION_OPTIONS[2].seconds); // 25 min por defecto
  const [isQuickTest, setIsQuickTest] = useState<boolean>(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(DURATION_OPTIONS[2].seconds);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [graceActive, setGraceActive] = useState<boolean>(false);
  const [isWarning, setIsWarning] = useState<boolean>(false);

  // Resultados modales
  const [victoryOutcome, setVictoryOutcome] = useState<{
    outcome: CompletionOutcome;
    durationSeconds: number;
    isQuickTest: boolean;
  } | null>(null);
  const [failOutcome, setFailOutcome] = useState<FailOutcome | null>(null);

  // Refs para evitar cierres obsoletos en timers / eventos
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const sessionStartTimeRef = useRef<number>(0);
  const warningTimeoutRef = useRef<number | null>(null);
  const lastWarningCueRef = useRef<number>(0);
  const isRunningRef = useRef(isRunning);
  isRunningRef.current = isRunning;

  const sensorActive = isRunning || activeTab === 'settings';
  const { magnitude, sensorDetected, permission, requestMotionPermission, simulateImpulse } =
    useAccelerometer(sensorActive);

  // Persistir en localStorage automáticamente
  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }, []);

  // Re-adquirir Wake Lock si vuelve a la pestaña durante sesión activa
  useEffect(() => {
    const onVisibilityChange = async () => {
      if (document.visibilityState === 'visible' && isRunningRef.current && !wakeLockRef.current) {
        wakeLockRef.current = await acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const triggerFailure = useCallback(() => {
    if (!isRunningRef.current) return;
    isRunningRef.current = false;
    setIsRunning(false);
    setGraceActive(false);
    setIsWarning(false);
    releaseWakeLock();

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([300, 100, 300, 100, 500]);
      } catch {
        // ignore vibration restrictions
      }
    }

    playAlarmSound(appState.settings.alarmSound, 3200);

    const elapsed = Math.max(
      1,
      Math.round((Date.now() - sessionStartTimeRef.current) / 1000)
    );
    const outcome = applySessionFailure(appState, elapsed, isQuickTest);
    setAppState(outcome.nextState);
    setFailOutcome(outcome);
    setRemainingSeconds(selectedDuration);
  }, [appState, isQuickTest, releaseWakeLock, selectedDuration]);

  // Monitorizar acelerómetro en vivo durante sesión activa
  useEffect(() => {
    if (!isRunning || graceActive) return;

    const sens = SENSITIVITY_CONFIG[appState.settings.sensitivity];
    if (magnitude >= sens.threshold) {
      triggerFailure();
      return;
    }

    if (magnitude >= sens.threshold * sens.warningRatio) {
      setIsWarning(true);
      const now = Date.now();
      if (now - lastWarningCueRef.current > 1100) {
        lastWarningCueRef.current = now;
        playCue('warning', appState.settings.soundEffects);
      }
      if (warningTimeoutRef.current !== null) {
        window.clearTimeout(warningTimeoutRef.current);
      }
      warningTimeoutRef.current = window.setTimeout(() => {
        setIsWarning(false);
      }, 900);
    }
  }, [
    appState.settings.sensitivity,
    appState.settings.soundEffects,
    graceActive,
    isRunning,
    magnitude,
    triggerFailure,
  ]);

  // Temporizador de cuenta atrás
  useEffect(() => {
    if (!isRunning) return;

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          isRunningRef.current = false;
          setIsRunning(false);
          setGraceActive(false);
          setIsWarning(false);
          releaseWakeLock();

          setAppState((currentApp) => {
            const outcome = applySessionCompletion(currentApp, selectedDuration, isQuickTest);
            playCue(outcome.chestReward ? 'chest' : 'victory', currentApp.settings.soundEffects);
            setVictoryOutcome({
              outcome,
              durationSeconds: selectedDuration,
              isQuickTest,
            });
            return outcome.nextState;
          });
          return selectedDuration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isQuickTest, isRunning, releaseWakeLock, selectedDuration]);

  const handleSelectDuration = (seconds: number, quick: boolean) => {
    if (isRunning) return;
    setSelectedDuration(seconds);
    setRemainingSeconds(seconds);
    setIsQuickTest(quick);
  };

  const handleStartSession = async () => {
    primeAudioContext();
    await requestMotionPermission();
    wakeLockRef.current = await acquireWakeLock();

    sessionStartTimeRef.current = Date.now();
    setRemainingSeconds(selectedDuration);
    setIsWarning(false);
    setGraceActive(true);
    setIsRunning(true);
    playCue('start', appState.settings.soundEffects);

    // 1.5s de gracia para dejar el móvil apoyado sobre la mesa
    window.setTimeout(() => {
      setGraceActive(false);
    }, 1500);
  };

  const handleAbortSession = () => {
    triggerFailure();
  };

  const handleSimulateMovement = () => {
    const threshold = SENSITIVITY_CONFIG[appState.settings.sensitivity].threshold;
    simulateImpulse(threshold + 1.2);
    if (graceActive) {
      setGraceActive(false);
    }
    triggerFailure();
  };

  const handleUpdateSettings = (partial: Partial<UserSettings>) => {
    setAppState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  };

  const handleSelectTheme = (themeId: GuardianThemeId) => {
    setAppState((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        activeTheme: themeId,
      },
    }));
  };

  const handleSelectTitle = (title: string) => {
    setAppState((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        activeTitle: title,
      },
    }));
  };

  const handleResetAllData = () => {
    stopActiveAlarm();
    releaseWakeLock();
    setIsRunning(false);
    setAppState(structuredClone(DEFAULT_APP_STATE));
    setSelectedDuration(DURATION_OPTIONS[2].seconds);
    setRemainingSeconds(DURATION_OPTIONS[2].seconds);
    setIsQuickTest(false);
  };

  const guardianState: GuardianState = failOutcome
    ? 'failed'
    : victoryOutcome
      ? 'victory'
      : isWarning
        ? 'warning'
        : isRunning
          ? 'watching'
          : 'idle';

  const navItems: { id: TabId; label: string; icon: typeof Eye }[] = [
    { id: 'focus', label: 'Enfoque', icon: Eye },
    { id: 'progress', label: 'Progreso', icon: Award },
    { id: 'settings', label: 'Ajustes', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F4F4F6] flex flex-col">
      {/* Cabecera compacta (<56px) cumpliendo límite móvil y desktop */}
      <header className="sticky top-0 z-30 h-14 bg-[#0A0A0C]/90 backdrop-blur-md border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <span className="font-display font-extrabold text-lg tracking-tight text-white whitespace-nowrap shrink-0">
            FOCO BRUTO
          </span>

          {/* Navegación en escritorio */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Navegación principal">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isRunning && item.id !== 'focus'}
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[40px] px-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                    active
                      ? 'text-[#10B981] border-b-2 border-[#10B981]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <span className="text-xs font-mono-tabular text-zinc-400 whitespace-nowrap shrink-0">
            {appState.progress.xp} XP
          </span>
        </div>
      </header>

      {/* Área de contenido principal */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
        {activeTab === 'focus' && (
          <FocusView
            guardianState={guardianState}
            isRunning={isRunning}
            selectedDuration={selectedDuration}
            remainingSeconds={remainingSeconds}
            isQuickTest={isQuickTest}
            graceActive={graceActive}
            magnitude={magnitude}
            sensorDetected={sensorDetected}
            progress={appState.progress}
            settings={appState.settings}
            onSelectDuration={handleSelectDuration}
            onStartSession={handleStartSession}
            onAbortSession={handleAbortSession}
            onSimulateMovement={handleSimulateMovement}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            progress={appState.progress}
            onSelectTheme={handleSelectTheme}
            onSelectTitle={handleSelectTitle}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={appState.settings}
            liveMagnitude={magnitude}
            sensorDetected={sensorDetected}
            permission={permission}
            onUpdateSettings={handleUpdateSettings}
            onRequestSensorPermission={requestMotionPermission}
            onSimulateImpulse={simulateImpulse}
            onResetAllData={handleResetAllData}
          />
        )}
      </main>

      {/* Barra inferior fija en móvil (3 pestañas en zona de pulgar) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0A0A0C]/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
        aria-label="Navegación móvil"
      >
        <div className="grid grid-cols-3 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const disabled = isRunning && item.id !== 'focus';
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors cursor-pointer disabled:opacity-35 ${
                  active ? 'text-[#10B981]' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Pantalla de Fallo con alarma */}
      {failOutcome && (
        <FailOverlay
          message={failOutcome.message}
          xpLost={failOutcome.xpLost}
          streakBroken={failOutcome.streakBroken}
          themeId={appState.progress.activeTheme}
          onDismiss={() => {
            stopActiveAlarm();
            setFailOutcome(null);
          }}
        />
      )}

      {/* Pantalla de Victoria + Confeti + Tarjeta 9:16 */}
      {victoryOutcome && (
        <VictoryModal
          outcome={victoryOutcome.outcome}
          durationSeconds={victoryOutcome.durationSeconds}
          isQuickTest={victoryOutcome.isQuickTest}
          onClose={() => setVictoryOutcome(null)}
        />
      )}
    </div>
  );
}
