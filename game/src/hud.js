import {
  CANVAS_H,
  CANVAS_W,
  HUD_HEIGHT,
  INK_DARK,
  MAX_HEARTS,
  MODE_OVERTIME,
  TURKEY_HOP_COOLDOWN,
} from './config.js';
import { getTotalStages } from './stages.js';
import { computeEscapeProgress } from './simulation.js';

/**
 * Thumbnail-proof high-contrast HUD displaying Stage title, Escape Progress Bar,
 * oversized Score & Combo Multiplier, Decoy Lures, Dash/Hop readiness, Status Badge, and Lives.
 */
export function drawTopHud(ctx, state, stageSpec, muted) {
  ctx.fillStyle = '#0B1324';
  ctx.fillRect(0, 0, CANVAS_W, HUD_HEIGHT);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, HUD_HEIGHT - 3, CANVAS_W, 3);

  const totalStages = getTotalStages();

  // 1. Bold Stage Header + High-Contrast Escape Distance Progress Bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 16px system-ui, sans-serif';
  const stageHeader =
    state.gameMode === MODE_OVERTIME
      ? `OVERTIME W${state.waveNumber} · ${stageSpec.title.toUpperCase()}`
      : `STAGE ${state.stageIndex + 1}/${totalStages} · ${stageSpec.title.toUpperCase()}`;
  ctx.fillText(stageHeader, 16, 27);

  const prog = computeEscapeProgress(state);
  const barX = 16;
  const barY = 38;
  const barW = 248;
  const barH = 24;
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 7);
  ctx.fill();
  ctx.stroke();

  const progGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  progGrad.addColorStop(0, '#10B981');
  progGrad.addColorStop(1, '#FACC15');
  ctx.fillStyle = progGrad;
  ctx.beginPath();
  ctx.roundRect(barX + 2, barY + 2, Math.max(14, (barW - 4) * prog), barH - 4, 5);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 3.2;
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const distText = `ESCAPE ${Math.round(prog * 100)}%`;
  ctx.strokeText(distText, barX + barW / 2, barY + 17);
  ctx.fillText(distText, barX + barW / 2, barY + 17);

  // Primary Objective line
  const primaryObj = state.manifestGrabbed
    ? state.exitDoor.label === 'VAN'
      ? 'REACH ESCAPE VAN!'
      : 'EXIT OPEN — GO GREEN DOOR!'
    : `STEAL ${state.manifest.label || 'MANIFEST'}`;

  ctx.textAlign = 'left';
  ctx.fillStyle = state.manifestGrabbed ? '#5EEAD4' : '#F8FAFC';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillText(primaryObj, 16, 82);

  // 2. Oversized Score + Combo Multiplier + Run Timer (crystal-clear at 256px)
  ctx.fillStyle = '#FFFBEB';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(state.score)}`, 392, 48);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText(`SCORE · ${formatRunTime(state.elapsed)}`, 392, 76);

  if (state.comboMultiplier > 1) {
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(500, 18, 54, 34, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`x${state.comboMultiplier}`, 527, 42);
  }

  // 3. Decoy Counter + Dash & Turkey Hop Readiness Bars
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38BDF8';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(`DECOYS ${state.decoyCount}`, 572, 44);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '800 12.5px system-ui, sans-serif';
  ctx.fillText('L-CLICK LURE', 572, 72);

  // DASH Bar
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(710, 16, 134, 28, 7);
  ctx.fill();
  ctx.stroke();

  const dashFill = Math.max(0, (128 * state.barnaby.stamina) / 100);
  if (dashFill > 0) {
    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.roundRect(713, 19, dashFill, 22, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHIFT DASH', 777, 35);

  // HOP Readiness Bar
  const hopReadyFrac = 1 - Math.min(1, state.barnaby.hopCooldown / TURKEY_HOP_COOLDOWN);
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(710, 52, 134, 28, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hopReadyFrac >= 0.99 ? '#F59E0B' : '#64748B';
  ctx.beginPath();
  ctx.roundRect(713, 55, Math.max(0, 128 * hopReadyFrac), 22, 5);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13.5px system-ui, sans-serif';
  ctx.fillText(hopReadyFrac >= 0.99 ? 'F / R-CLK HOP' : 'HOP COOLING', 777, 71);

  // 4. Giant High-Contrast Stealth / Alert Status Badge
  const isSpotted = state.farmers.some((f) => f.aiState === 'chase') || state.lockdownFlash > 0;
  const isHopping = state.barnaby.hopRemaining > 0;
  const isHidden = state.barnaby.inBox && (!state.barnaby.moving || state.perks?.silent_box);
  const badgeColor = isSpotted ? '#DC2626' : isHopping ? '#D97706' : isHidden ? '#16A34A' : '#334155';
  const badgeLabel = isSpotted ? 'SPOTTED!' : isHopping ? 'HOPPING!' : isHidden ? 'HIDDEN' : 'SNEAKING';

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(862, 20, 160, 54, 12);
  ctx.fill();
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(badgeLabel, 942, 55);

  // 5. Oversized Glossy Hearts (Lives)
  for (let i = 0; i < MAX_HEARTS; i++) {
    drawGlossyHeart(ctx, 1064 + i * 50, 50, 23, i < state.hearts);
  }

  // Audio Toggle Indicator
  ctx.fillStyle = muted ? '#64748B' : '#E2E8F0';
  ctx.font = '900 13.5px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? '[M] OFF' : '[M] SFX', CANVAS_W - 14, 53);
}

export function drawGlossyHeart(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.44);
  ctx.bezierCurveTo(-size * 1.08, -size * 0.25, -size * 0.64, -size * 1.06, 0, -size * 0.36);
  ctx.bezierCurveTo(size * 0.64, -size * 1.06, size * 1.08, -size * 0.25, 0, size * 0.44);
  ctx.closePath();

  ctx.fillStyle = filled ? '#EF4444' : '#334155';
  ctx.fill();
  ctx.strokeStyle = filled ? '#FFFBEB' : INK_DARK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  if (filled) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.arc(-size * 0.34, -size * 0.36, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function formatRunTime(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function drawStageBanner(ctx, state) {
  if (state.stageBannerTimer <= 0 || !state.stageBannerText) return;
  const alpha = Math.min(1, state.stageBannerTimer / 0.45);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(CANVAS_W / 2 - 280, HUD_HEIGHT + 14, 560, 44, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 17.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.stageBannerText, CANVAS_W / 2, HUD_HEIGHT + 42);
  ctx.restore();
}

export function drawControlHintBar(ctx) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(172, CANVAS_H - 38, 936, 28, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '700 12.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'WASD: Sneak  ·  SPACE/E: Parcel Box  ·  F / R-Click: Hop Knives & Gravy  ·  L-Click: Decoy  ·  SHIFT: Dash',
    CANVAS_W / 2,
    CANVAS_H - 20,
  );
}
