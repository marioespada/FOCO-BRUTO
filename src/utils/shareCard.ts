import { GUARDIAN_THEMES, GuardianThemeId } from '../types';

export interface StoryCardPayload {
  durationSeconds: number;
  isQuickTest: boolean;
  rankName: string;
  activeTitle: string;
  streakDays: number;
  xpEarned: number;
  level: number;
  themeId: GuardianThemeId;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generateStoryCardBlob(payload: StoryCardPayload): Promise<Blob> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo.');
  }

  const theme = GUARDIAN_THEMES[payload.themeId] || GUARDIAN_THEMES.emerald;

  // Fondo OLED oscuro
  ctx.fillStyle = '#0A0A0C';
  ctx.fillRect(0, 0, width, height);

  // Resplandor radial central
  const glow = ctx.createRadialGradient(540, 740, 40, 540, 740, 540);
  glow.addColorStop(0, `${theme.primary}38`);
  glow.addColorStop(0.55, `${theme.primary}10`);
  glow.addColorStop(1, 'rgba(10, 10, 12, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Marco sutil editorial
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 56, 56, width - 112, height - 112, 48);
  ctx.stroke();

  // Logo y cabecera
  ctx.fillStyle = theme.primary;
  ctx.font = '800 54px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOCO BRUTO', 540, 185);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SESIÓN COMPLETADA SIN TOCAR EL MÓVIL', 540, 240);

  // Dibujo vectorial del Vigilante en alta resolución
  ctx.save();
  ctx.translate(540, 620);

  // Anillo exterior
  ctx.beginPath();
  ctx.arc(0, 0, 230, 0, Math.PI * 2);
  ctx.strokeStyle = '#20232C';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.setLineDash([12, 18]);
  ctx.arc(0, 0, 208, 0, Math.PI * 2);
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);

  // Forma del ojo
  ctx.beginPath();
  ctx.moveTo(-195, 0);
  ctx.quadraticCurveTo(0, -170, 195, 0);
  ctx.quadraticCurveTo(0, 170, -195, 0);
  ctx.closePath();
  ctx.fillStyle = '#121318';
  ctx.fill();
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 7;
  ctx.stroke();

  // Iris
  const irisGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 92);
  irisGrad.addColorStop(0, theme.primary);
  irisGrad.addColorStop(0.65, `${theme.primary}55`);
  irisGrad.addColorStop(1, '#0A0A0C');
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Pupila y brillo
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#0A0A0C';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-26, -26, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Dato principal: tiempo concentrado
  const timeMain = payload.isQuickTest
    ? `${payload.durationSeconds} SEGUNDOS`
    : `${Math.max(1, Math.round(payload.durationSeconds / 60))} MINUTOS`;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 108px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(timeMain, 540, 1020);

  ctx.fillStyle = theme.primary;
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`+${payload.xpEarned} XP GANADOS`, 540, 1085);

  // Tarjeta de estadísticas inferiores
  ctx.fillStyle = '#121318';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, 110, 1190, 860, 440, 36);
  ctx.fill();
  ctx.stroke();

  const rows: [string, string][] = [
    ['RANGO ACTUAL', payload.rankName],
    ['TÍTULO', payload.activeTitle],
    ['RACHA DIARIA', `${payload.streakDays} ${payload.streakDays === 1 ? 'DÍA' : 'DÍAS'}`],
    ['NIVEL', `Nivel ${payload.level}`],
  ];

  rows.forEach(([label, val], i) => {
    const y = 1285 + i * 95;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, 165, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 34px Outfit, sans-serif';
    ctx.fillText(val, 915, y);

    if (i < rows.length - 1) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(165, y + 34);
      ctx.lineTo(915, y + 34);
      ctx.stroke();
    }
  });

  // Pie de tarjeta
  ctx.textAlign = 'center';
  ctx.fillStyle = '#71717A';
  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Entrenamiento antidistracción · FOCO BRUTO', 540, 1775);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo exportar la imagen.'));
    }, 'image/png');
  });
}

export async function shareOrDownloadStoryCard(
  payload: StoryCardPayload,
  forceDownload = false
): Promise<'shared' | 'downloaded'> {
  const blob = await generateStoryCardBlob(payload);
  const fileName = `foco-bruto-${Date.now()}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    !forceDownload &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ files: [file] }))
  ) {
    try {
      await navigator.share({
        title: 'Mi logro en FOCO BRUTO',
        text: `Completé una sesión sin tocar el móvil. Rango: ${payload.rankName} · Racha: ${payload.streakDays}d.`,
        files: [file],
      });
      return 'shared';
    } catch {
      // Si el usuario cancela o el navegador bloquea archivos en share, descargamos el PNG
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
