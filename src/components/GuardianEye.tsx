import React from 'react';
import { GUARDIAN_THEMES, GuardianState, GuardianThemeId } from '../types';

interface GuardianEyeProps {
  state: GuardianState;
  themeId: GuardianThemeId;
  size?: number;
}

export const GuardianEye: React.FC<GuardianEyeProps> = ({ state, themeId, size = 188 }) => {
  const theme = GUARDIAN_THEMES[themeId] || GUARDIAN_THEMES.emerald;

  const palette = (() => {
    if (state === 'failed') {
      return {
        color: '#EF4444',
        glow: 'rgba(239, 68, 68, 0.35)',
        label: '¡MOVIMIENTO DETECTADO!',
      };
    }
    if (state === 'warning') {
      return {
        color: '#F59E0B',
        glow: 'rgba(245, 158, 11, 0.32)',
        label: '¡Quieto! Vibración leve',
      };
    }
    if (state === 'watching') {
      return {
        color: theme.primary,
        glow: theme.glow,
        label: 'Vigilando tu móvil',
      };
    }
    if (state === 'victory') {
      return {
        color: theme.primary,
        glow: theme.glow,
        label: 'Sesión completada',
      };
    }
    return {
      color: theme.primary,
      glow: 'rgba(255, 255, 255, 0.06)',
      label: 'Vigilante dormido',
    };
  })();

  const wrapperAnimClass =
    state === 'failed'
      ? 'animate-guardian-rage'
      : state === 'warning'
        ? 'animate-guardian-tremble'
        : state === 'idle'
          ? 'animate-guardian-breathe'
          : '';

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Halo radial reactivo */}
      <div
        className="absolute rounded-full blur-2xl transition-colors duration-300 pointer-events-none"
        style={{
          width: size * 0.95,
          height: size * 0.95,
          backgroundColor: palette.glow,
          opacity: state === 'idle' ? 0.35 : 0.9,
        }}
      />

      <div className={`relative ${wrapperAnimClass}`} style={{ width: size, height: size }}>
        <svg
          viewBox="0 0 200 200"
          width={size}
          height={size}
          role="img"
          aria-label={`Estado del vigilante: ${palette.label}`}
          className="overflow-visible"
        >
          <defs>
            <radialGradient id="irisGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={palette.color} stopOpacity="0.95" />
              <stop offset="62%" stopColor={palette.color} stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0A0A0C" stopOpacity="0.95" />
            </radialGradient>
            <linearGradient id="radarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.color} stopOpacity="0.55" />
              <stop offset="100%" stopColor={palette.color} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Anillo exterior mecánico con marcas de precisión */}
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="#1F2229"
            strokeWidth="2"
          />
          <circle
            cx="100"
            cy="100"
            r="84"
            fill="none"
            stroke={palette.color}
            strokeOpacity={state === 'idle' ? 0.18 : 0.45}
            strokeWidth="1.5"
            strokeDasharray="4 10"
          />

          {/* Barrido de radar solo cuando vigila */}
          {state === 'watching' && (
            <g className="origin-center animate-radar-sweep" style={{ transformOrigin: '100px 100px' }}>
              <path
                d="M100,100 L100,16 A84,84 0 0,1 168,52 Z"
                fill="url(#radarGrad)"
                opacity="0.22"
              />
            </g>
          )}

          {/* Esclerótica oscura / carcasa ocular */}
          <path
            d="M 22 100 Q 100 32 178 100 Q 100 168 22 100 Z"
            fill="#121318"
            stroke={palette.color}
            strokeWidth={state === 'idle' ? '1.5' : '2.5'}
            strokeOpacity={state === 'idle' ? 0.35 : 0.9}
          />

          {/* Contenido interior del ojo (si no está dormido) */}
          {state !== 'idle' ? (
            <g className={state === 'watching' ? 'animate-guardian-scan' : ''}>
              {/* Iris */}
              <circle
                cx="100"
                cy="100"
                r={state === 'failed' ? 30 : 34}
                fill="url(#irisGrad)"
                stroke={palette.color}
                strokeWidth="2"
              />
              {/* Anillo interno segmentado */}
              <circle
                cx="100"
                cy="100"
                r="23"
                fill="none"
                stroke={palette.color}
                strokeWidth="1.5"
                strokeDasharray="10 5"
                opacity="0.8"
              />
              {/* Pupila */}
              {state === 'failed' ? (
                /* Pupila vertical de furia / bloqueo */
                <path
                  d="M100 76 L108 100 L100 124 L92 100 Z"
                  fill="#0A0A0C"
                  stroke="#FCA5A5"
                  strokeWidth="1.5"
                />
              ) : state === 'warning' ? (
                <circle cx="100" cy="100" r="10" fill="#0A0A0C" stroke="#FDE68A" strokeWidth="1.5" />
              ) : (
                <circle cx="100" cy="100" r="14" fill="#0A0A0C" />
              )}

              {/* Brillo especular */}
              <circle cx="91" cy="90" r="4.5" fill="#FFFFFF" opacity="0.85" />
              <circle cx="110" cy="108" r="2" fill="#FFFFFF" opacity="0.45" />
            </g>
          ) : (
            /* Párpado cerrado en modo dormido */
            <g>
              <path
                d="M 28 100 Q 100 124 172 100"
                fill="none"
                stroke={palette.color}
                strokeOpacity="0.55"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <line x1="65" y1="108" x2="60" y2="118" stroke={palette.color} strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
              <line x1="100" y1="112" x2="100" y2="124" stroke={palette.color} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
              <line x1="135" y1="108" x2="140" y2="118" stroke={palette.color} strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}

          {/* Ceño fruncido agresivo al fallar */}
          {state === 'failed' && (
            <g stroke="#EF4444" strokeWidth="4" strokeLinecap="round">
              <line x1="42" y1="56" x2="88" y2="74" />
              <line x1="158" y1="56" x2="112" y2="74" />
            </g>
          )}

          {/* Destello de victoria */}
          {state === 'victory' && (
            <g stroke={palette.color} strokeWidth="2.5" strokeLinecap="round" opacity="0.9">
              <line x1="100" y1="16" x2="100" y2="28" />
              <line x1="56" y1="30" x2="64" y2="40" />
              <line x1="144" y1="30" x2="136" y2="40" />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
