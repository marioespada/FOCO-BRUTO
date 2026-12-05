import { AlarmSound } from '../types';

let sharedAudioCtx: AudioContext | null = null;
let activeStopFn: (() => void) | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function primeAudioContext(): void {
  getAudioContext();
}

export function stopActiveAlarm(): void {
  if (activeStopFn) {
    activeStopFn();
    activeStopFn = null;
  }
}

export function playAlarmSound(type: AlarmSound, durationMs = 2600): () => void {
  stopActiveAlarm();
  const ctx = getAudioContext();
  if (!ctx) return () => {};

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.exponentialRampToValueAtTime(0.45, now + 0.04);
  master.connect(ctx.destination);

  const nodesToStop: AudioScheduledSourceNode[] = [];
  let timerId: number | null = null;

  if (type === 'siren') {
    // Sirena policial dual-tono con barrido de frecuencia
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(760, now);

    lfo.type = 'triangle';
    lfo.frequency.setValueAtTime(2.6, now);
    lfoGain.gain.setValueAtTime(240, now);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);

    osc.connect(filter);
    filter.connect(master);

    osc.start(now);
    lfo.start(now);
    nodesToStop.push(osc, lfo);
  } else if (type === 'horn') {
    // Bocina de camión grave bitonal
    const freqs = [185, 233, 277];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.32, now);

      // Pulsos de bocinazo
      gain.gain.setValueAtTime(0.32, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.65);
      gain.gain.setValueAtTime(0.35, now + 0.8);
      gain.gain.setValueAtTime(0.35, now + 1.5);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 1.65);
      gain.gain.setValueAtTime(0.35, now + 1.8);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);

      osc.start(now);
      nodesToStop.push(osc);
    });
  } else {
    // Alarma nuclear pulsante (klaxon industrial)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const pulseGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(440, now);
    osc2.frequency.setValueAtTime(454, now);

    // Envolvente rítmica rápida de emergencia
    for (let i = 0; i < 6; i++) {
      const start = now + i * 0.44;
      pulseGain.gain.setValueAtTime(0.02, start);
      pulseGain.gain.linearRampToValueAtTime(0.85, start + 0.05);
      osc1.frequency.setValueAtTime(520, start + 0.05);
      osc1.frequency.linearRampToValueAtTime(340, start + 0.36);
      osc2.frequency.setValueAtTime(532, start + 0.05);
      osc2.frequency.linearRampToValueAtTime(352, start + 0.36);
      pulseGain.gain.exponentialRampToValueAtTime(0.02, start + 0.39);
    }

    osc1.connect(pulseGain);
    osc2.connect(pulseGain);
    pulseGain.connect(master);

    osc1.start(now);
    osc2.start(now);
    nodesToStop.push(osc1, osc2);
  }

  const cleanup = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    try {
      const stopAt = ctx.currentTime + 0.06;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.01), ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.0001, stopAt);
      nodesToStop.forEach((node) => {
        try {
          node.stop(stopAt + 0.02);
        } catch {
          // already stopped
        }
      });
    } catch {
      // ignore cleanup errors
    }
    if (activeStopFn === cleanup) {
      activeStopFn = null;
    }
  };

  activeStopFn = cleanup;
  timerId = window.setTimeout(cleanup, durationMs);
  return cleanup;
}

export function playCue(cue: 'start' | 'warning' | 'victory' | 'chest', enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (cue === 'start') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  } else if (cue === 'warning') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  } else if (cue === 'victory') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.09;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  } else if (cue === 'chest') {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.11;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.2, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }
}
