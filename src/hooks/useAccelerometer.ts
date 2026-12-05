import { useCallback, useEffect, useRef, useState } from 'react';

export type SensorPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

interface DeviceMotionEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function useAccelerometer(active: boolean) {
  const [magnitude, setMagnitude] = useState(0);
  const [sensorDetected, setSensorDetected] = useState(false);
  const [permission, setPermission] = useState<SensorPermissionState>(() => {
    if (typeof window === 'undefined' || typeof DeviceMotionEvent === 'undefined') {
      return 'unsupported';
    }
    const dm = DeviceMotionEvent as unknown as DeviceMotionEventWithPermission;
    return typeof dm.requestPermission === 'function' ? 'prompt' : 'granted';
  });

  const baselineRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const peakDecayRef = useRef(0);
  const lastEventTimeRef = useRef(0);

  const requestMotionPermission = useCallback(async (): Promise<SensorPermissionState> => {
    if (typeof window === 'undefined' || typeof DeviceMotionEvent === 'undefined') {
      setPermission('unsupported');
      return 'unsupported';
    }
    const dm = DeviceMotionEvent as unknown as DeviceMotionEventWithPermission;
    if (typeof dm.requestPermission === 'function') {
      try {
        const res = await dm.requestPermission();
        const next: SensorPermissionState = res === 'granted' ? 'granted' : 'denied';
        setPermission(next);
        return next;
      } catch {
        setPermission('denied');
        return 'denied';
      }
    }
    setPermission('granted');
    return 'granted';
  }, []);

  // Permite probar la barra de sensibilidad o simular un fallo en ordenadores sin acelerómetro
  const simulateImpulse = useCallback((strength: number) => {
    peakDecayRef.current = Math.max(peakDecayRef.current, strength);
    setMagnitude(Number(strength.toFixed(2)));
  }, []);

  useEffect(() => {
    if (!active) {
      baselineRef.current = null;
      peakDecayRef.current = 0;
      setMagnitude(0);
      return;
    }

    if (typeof window === 'undefined' || typeof DeviceMotionEvent === 'undefined') {
      return;
    }

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.acceleration;
      const accG = event.accelerationIncludingGravity;

      let deltaMag = 0;

      if (
        acc &&
        acc.x !== null &&
        acc.y !== null &&
        acc.z !== null &&
        (Math.abs(acc.x) > 0.0001 || Math.abs(acc.y) > 0.0001 || Math.abs(acc.z) > 0.0001)
      ) {
        setSensorDetected(true);
        deltaMag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
      } else if (accG && accG.x !== null && accG.y !== null && accG.z !== null) {
        setSensorDetected(true);
        const current = { x: accG.x, y: accG.y, z: accG.z };
        if (!baselineRef.current) {
          baselineRef.current = current;
          deltaMag = 0;
        } else {
          const b = baselineRef.current;
          const dx = current.x - b.x;
          const dy = current.y - b.y;
          const dz = current.z - b.z;
          deltaMag = Math.sqrt(dx * dx + dy * dy + dz * dz);

          // Filtro paso-bajo lento para adaptar el reposo sobre la mesa sin absorber movimientos rápidos
          baselineRef.current = {
            x: b.x * 0.88 + current.x * 0.12,
            y: b.y * 0.88 + current.y * 0.12,
            z: b.z * 0.88 + current.z * 0.12,
          };
        }
      }

      // Ignora micro-ruido eléctrico inferior a 0.08 m/s²
      const cleaned = deltaMag < 0.08 ? 0 : deltaMag;
      lastEventTimeRef.current = Date.now();
      peakDecayRef.current = Math.max(cleaned, peakDecayRef.current * 0.72);
      setMagnitude(Number(peakDecayRef.current.toFixed(2)));
    };

    window.addEventListener('devicemotion', handleMotion);

    const decayInterval = window.setInterval(() => {
      if (Date.now() - lastEventTimeRef.current > 120 && peakDecayRef.current > 0.01) {
        peakDecayRef.current = peakDecayRef.current * 0.72;
        if (peakDecayRef.current < 0.03) peakDecayRef.current = 0;
        setMagnitude(Number(peakDecayRef.current.toFixed(2)));
      }
    }, 90);

    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.clearInterval(decayInterval);
    };
  }, [active]);

  return {
    magnitude,
    sensorDetected,
    permission,
    requestMotionPermission,
    simulateImpulse,
  };
}

export async function acquireWakeLock(): Promise<WakeLockSentinel | null> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    return null;
  }
  try {
    return await navigator.wakeLock.request('screen');
  } catch {
    return null;
  }
}
