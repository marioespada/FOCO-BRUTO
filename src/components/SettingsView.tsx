import React, { useState } from 'react';
import {
  Activity,
  Bell,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
  Square,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  AlarmSound,
  MessageTone,
  PUNISH_CONFIG,
  PunishMode,
  SENSITIVITY_CONFIG,
  SensitivityLevel,
  UserSettings,
} from '../types';
import { playAlarmSound, primeAudioContext, stopActiveAlarm } from '../utils/audio';
import { SensorPermissionState } from '../hooks/useAccelerometer';

interface SettingsViewProps {
  settings: UserSettings;
  liveMagnitude: number;
  sensorDetected: boolean;
  permission: SensorPermissionState;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onRequestSensorPermission: () => void;
  onSimulateImpulse: (strength: number) => void;
  onResetAllData: () => void;
}

const SENSITIVITY_LEVELS: SensitivityLevel[] = ['low', 'medium', 'extreme'];

const ALARM_OPTIONS: { id: AlarmSound; label: string; detail: string }[] = [
  { id: 'siren', label: 'Sirena policial', detail: 'Tono dual continuo de alta alerta' },
  { id: 'horn', label: 'Bocina de camión', detail: 'Graves potentes para sacudir la mesa' },
  { id: 'nuclear', label: 'Alarma nuclear', detail: 'Klaxon industrial pulsante' },
];

const TONE_OPTIONS: { id: MessageTone; label: string; sample: string }[] = [
  { id: 'motivator', label: 'Motivador', sample: 'Tu atención vale más que una notificación.' },
  { id: 'sarcastic', label: 'Sarcástico / Tóxico', sample: 'Un trozo de vidrio manda más que tú.' },
  { id: 'sergeant', label: 'Sargento', sample: '¡Manos fuera del dispositivo, recluta!' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  liveMagnitude,
  sensorDetected,
  permission,
  onUpdateSettings,
  onRequestSensorPermission,
  onSimulateImpulse,
  onResetAllData,
}) => {
  const [testingSound, setTestingSound] = useState<AlarmSound | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const sensIndex = SENSITIVITY_LEVELS.indexOf(settings.sensitivity);
  const sensCfg = SENSITIVITY_CONFIG[settings.sensitivity];

  // Escala visual fija hasta 5.0 m/s² para comparar fácil los 3 umbrales
  const meterMax = 5.0;
  const meterPercent = Math.min(100, Math.round((liveMagnitude / meterMax) * 100));
  const thresholdPercent = Math.min(100, Math.round((sensCfg.threshold / meterMax) * 100));
  const wouldTrigger = liveMagnitude >= sensCfg.threshold;
  const wouldWarn = !wouldTrigger && liveMagnitude >= sensCfg.threshold * sensCfg.warningRatio;

  const handleTestSound = (sound: AlarmSound) => {
    primeAudioContext();
    if (testingSound === sound) {
      stopActiveAlarm();
      setTestingSound(null);
      return;
    }
    setTestingSound(sound);
    playAlarmSound(sound, 2200);
    window.setTimeout(() => {
      setTestingSound((curr) => (curr === sound ? null : curr));
    }, 2250);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Columna izquierda: Calibración del acelerómetro */}
      <section className="lg:col-span-6 bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-[#10B981]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-white">Calibración del Sensor</h2>
          </div>
          <span className="text-xs font-mono-tabular text-zinc-400">
            Umbral: {sensCfg.threshold} m/s²
          </span>
        </div>

        <p className="mt-2 text-sm text-zinc-400">{sensCfg.description}</p>

        {/* Slider de sensibilidad + botones rápidos */}
        <div className="mt-5">
          <label htmlFor="sensitivity-slider" className="sr-only">
            Nivel de sensibilidad del acelerómetro
          </label>
          <input
            id="sensitivity-slider"
            type="range"
            min={0}
            max={2}
            step={1}
            value={sensIndex}
            onChange={(e) => {
              const idx = Number(e.target.value);
              onUpdateSettings({ sensitivity: SENSITIVITY_LEVELS[idx] });
            }}
            className="w-full accent-[#10B981] cursor-pointer h-2 bg-[#0A0A0C] rounded-lg"
          />
          <div className="mt-3 grid grid-cols-3 gap-2">
            {SENSITIVITY_LEVELS.map((lvl) => {
              const active = settings.sensitivity === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onUpdateSettings({ sensitivity: lvl })}
                  className={`min-h-[44px] rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                      : 'bg-[#0A0A0C] border-white/[0.07] text-zinc-400 hover:text-white'
                  }`}
                >
                  {SENSITIVITY_CONFIG[lvl].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Medidor en tiempo real */}
        <div className="mt-6 p-4 rounded-2xl bg-[#0A0A0C] border border-white/[0.06]">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs font-medium text-zinc-300">
              Medidor de movimiento en vivo
            </span>
            <span
              className={`text-sm font-bold font-mono-tabular ${
                wouldTrigger
                  ? 'text-[#EF4444]'
                  : wouldWarn
                    ? 'text-[#F59E0B]'
                    : 'text-[#10B981]'
              }`}
            >
              {liveMagnitude.toFixed(2)} m/s² ·{' '}
              {wouldTrigger ? 'ALARMA' : wouldWarn ? 'Vibración' : 'Estable'}
            </span>
          </div>

          <div className="relative h-4 w-full bg-[#161820] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-100 rounded-full ${
                wouldTrigger
                  ? 'bg-[#EF4444]'
                  : wouldWarn
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#10B981]'
              }`}
              style={{ width: `${meterPercent}%` }}
            />
            {/* Línea vertical de umbral */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
              style={{ left: `${thresholdPercent}%` }}
              title={`Umbral actual: ${sensCfg.threshold} m/s²`}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-400">
              {sensorDetected
                ? 'Acelerómetro activo. Golpea suave la mesa para calibrar.'
                : permission === 'prompt'
                  ? 'Autoriza el sensor para medir vibración real.'
                  : 'Sin lectura de hardware aquí; puedes probar impulsos simulados.'}
            </p>
            <div className="flex items-center gap-2">
              {permission === 'prompt' && (
                <button
                  type="button"
                  onClick={onRequestSensorPermission}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#10B981] text-[#051B11] text-xs font-bold cursor-pointer"
                >
                  Activar sensor
                </button>
              )}
              <button
                type="button"
                onClick={() => onSimulateImpulse(sensCfg.threshold * 0.65)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#181A22] hover:bg-[#222530] border border-white/10 text-xs text-zinc-200 cursor-pointer flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>Vibrar mesa</span>
              </button>
              <button
                type="button"
                onClick={() => onSimulateImpulse(Math.min(4.8, sensCfg.threshold + 0.9))}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/40 text-xs text-[#FCA5A5] cursor-pointer"
              >
                Simular golpe
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Columna derecha: Alarma, Castigo, Tono y Reset */}
      <div className="lg:col-span-6 flex flex-col gap-6">
        {/* Sonido de alarma */}
        <section className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <Bell className="w-5 h-5 text-[#EF4444]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-white">Sonido de Alarma</h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {ALARM_OPTIONS.map((opt) => {
              const selected = settings.alarmSound === opt.id;
              const isPlaying = testingSound === opt.id;
              return (
                <div
                  key={opt.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                    selected
                      ? 'bg-[#191C24] border-[#10B981]/50'
                      : 'bg-[#0A0A0C] border-white/[0.06]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ alarmSound: opt.id })}
                    className="flex-1 text-left min-h-[44px] flex flex-col justify-center cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-white">{opt.label}</span>
                    <span className="text-xs text-zinc-400">{opt.detail}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTestSound(opt.id)}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#1F222C] hover:bg-[#2A2E3B] text-xs font-medium text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current text-[#EF4444]" aria-hidden="true" />
                        <span>Detener</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
                        <span>Probar sonido</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Efectos de sonido UI</p>
              <p className="text-xs text-zinc-400">Avisos al iniciar, vibrar o ganar</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEffects}
              onClick={() => onUpdateSettings({ soundEffects: !settings.soundEffects })}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                settings.soundEffects
                  ? 'bg-[#10B981]/15 border-[#10B981]/50 text-[#10B981]'
                  : 'bg-[#0A0A0C] border-white/10 text-zinc-400'
              }`}
            >
              {settings.soundEffects ? 'Activados' : 'Silenciados'}
            </button>
          </div>
        </section>

        {/* Modo de castigo y Tono de mensajes */}
        <section className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6 flex flex-col gap-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ShieldAlert className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">Modo de Castigo</h3>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['soft', 'toxic', 'destroyer'] as PunishMode[]).map((mode) => {
                const active = settings.punishMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateSettings({ punishMode: mode })}
                    className={`min-h-[44px] px-2 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EF4444]/15 border-[#EF4444]/60 text-[#FCA5A5]'
                        : 'bg-[#0A0A0C] border-white/[0.06] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {PUNISH_CONFIG[mode].label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              {PUNISH_CONFIG[settings.punishMode].summary}
            </p>
          </div>

          <div className="pt-4 border-t border-white/[0.06]">
            <div className="flex items-center gap-2 mb-3">
              <MessageSquare className="w-5 h-5 text-[#10B981]" aria-hidden="true" />
              <h3 className="text-base font-semibold text-white">Tono de los Mensajes</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {TONE_OPTIONS.map((t) => {
                const active = settings.messageTone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({ messageTone: t.id })}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#10B981]/15 border-[#10B981]/60 text-[#10B981]'
                        : 'bg-[#0A0A0C] border-white/[0.06] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-zinc-400 italic">
              “{TONE_OPTIONS.find((t) => t.id === settings.messageTone)?.sample}”
            </p>
          </div>
        </section>

        {/* Reiniciar datos con confirmación en dos pasos */}
        <section className="bg-[#121318] border border-white/[0.07] rounded-3xl p-6">
          {!confirmReset ? (
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-white">Reiniciar Datos</h3>
                <p className="text-xs text-zinc-400">
                  Borra XP, rangos, medallas, historial y ajustes guardados.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-4 rounded-xl bg-[#1A1C24] hover:bg-[#EF4444]/20 border border-white/10 hover:border-[#EF4444]/50 text-sm font-medium text-zinc-200 hover:text-[#FCA5A5] flex items-center gap-2 shrink-0 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reiniciar</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium text-[#FCA5A5]">
                ¿Seguro que quieres borrar todo tu progreso y volver a 0 XP? Esta acción no se puede deshacer.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData();
                    setConfirmReset(false);
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-sm font-bold cursor-pointer"
                >
                  Sí, borrar todo
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#1E2028] text-zinc-200 text-sm font-medium cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
