import { CANVAS_H, CANVAS_W, HUD_HEIGHT, MAX_HEARTS, MODE_OVERTIME, TURKEY_HOP_COOLDOWN } from './config.js';
import { getTotalStages } from './stages.js';
import { computeEscapeProgress } from './simulation.js';

const INK = '#1C130E';

/**
 * High-contrast, thumbnail-legible HUD displaying Stage, Escape Distance Progress Bar,
 * Score & Stealth Combo Multiplier, Decoys, Dash/Hop readiness, Alert State, and Lives.
 */
export function formatRunTime(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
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
  ctx.strokeStyle = filled ? '#FFFBEB' : INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  if (filled) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(-size * 0.34, -size * 0.36, size * 0.19, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawTopHud(ctx, state, stageSpec, muted) {
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, CANVAS_W, HUD_HEIGHT);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, HUD_HEIGHT - 3, CANVAS_W, 3);

  const totalStages = getTotalStages();

  // 1. Stage Header + Escape Distance Progress Bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 16.5px system-ui, sans-serif';
  const stageHeader =
    state.gameMode === MODE_OVERTIME
      ? `OVERTIME W${state.waveNumber}: ${stageSpec.title.toUpperCase()}`
      : `STAGE ${state.stageIndex + 1}/${totalStages}: ${stageSpec.title.toUpperCase()}`;
  ctx.fillText(stageHeader, 16, 27);

  // Escape Distance Progress Bar (high readability even at 250px thumbnail scale)
  const prog = computeEscapeProgress(state);
  const barX = 16;
  const barY = 39;
  const barW = 204;
  const barH = 18;
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 6);
  ctx.fill();
  ctx.stroke();

  const progGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  progGrad.addColorStop(0, '#10B981');
  progGrad.addColorStop(1, '#FACC15');
  ctx.fillStyle = progGrad;
  ctx.beginPath();
  ctx.roundRect(barX + 2, barY + 2, Math.max(10, (barW - 4) * prog), barH - 4, 4);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.font = '900 11.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const distText = `ESCAPE ${Math.round(prog * 100)}%`;
  ctx.strokeText(distText, barX + barW / 2, barY + 13);
  ctx.fillText(distText, barX + barW / 2, barY + 13);

  // Objective & Side Mission checklist
  const rescueOk = state.cage ? state.cage.rescued : true;
  const sabOk = state.sabotage ? state.sabotage.done : true;
  const primaryObj = state.manifestGrabbed
    ? state.exitDoor.label === 'VAN'
      ? 'REACH ESCAPE VAN!'
      : 'EXIT OPEN — GO GREEN DOOR!'
    : `STEAL ${state.manifest.label || 'MANIFEST'}`;

  ctx.textAlign = 'left';
  ctx.fillStyle = state.manifestGrabbed ? '#5EEAD4' : '#F8FAFC';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.fillText(primaryObj, 16, 78);

  ctx.font = '800 12.5px system-ui, sans-serif';
  ctx.fillStyle = rescueOk ? '#4ADE80' : '#94A3B8';
  ctx.fillText(rescueOk ? '★ RESCUE ✓' : '☆ RESCUE', 236, 53);
  ctx.fillStyle = sabOk ? '#4ADE80' : '#94A3B8';
  ctx.fillText(
    sabOk
      ? state.sabotage?.kind === 'menu'
        ? '★ TOFU ✓'
        : '★ VALVE ✓'
      : state.sabotage?.kind === 'menu'
        ? '☆ MENU'
        : '☆ VALVE',
    236,
    76,
  );

  // 2. Bold Score + Combo Multiplier Pill + Timer
  ctx.fillStyle = '#FFFBEB';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(state.score)}`, 388, 44);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText(`SCORE · ${formatRunTime(state.elapsed)}`, 388, 72);

  if (state.comboMultiplier > 1) {
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(486, 20, 52, 28, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`x${state.comboMultiplier}`, 512, 40);
  }

  // 3. Decoy Counter + Dash Stamina + Turkey Hop Meter
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38BDF8';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(`DECOYS ${state.decoyCount}`, 552, 42);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '800 11.5px system-ui, sans-serif';
  ctx.fillText('L-CLICK LURE', 552, 68);

  // DASH Bar
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(688, 16, 126, 26, 7);
  ctx.fill();
  ctx.stroke();

  const dashFill = Math.max(0, (120 * state.barnaby.stamina) / 100);
  if (dashFill > 0) {
    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.roundRect(691, 19, dashFill, 20, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 12.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHIFT DASH', 751, 33);

  // HOP Readiness Bar
  const hopReadyFrac = 1 - Math.min(1, state.barnaby.hopCooldown / TURKEY_HOP_COOLDOWN);
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(688, 50, 126, 26, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hopReadyFrac >= 0.99 ? '#F59E0B' : '#64748B';
  ctx.beginPath();
  ctx.roundRect(691, 53, Math.max(0, 120 * hopReadyFrac), 20, 5);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 12.5px system-ui, sans-serif';
  ctx.fillText(hopReadyFrac >= 0.99 ? 'F / R-CLK HOP' : 'HOP COOLING', 751, 67);

  // 4. Bold Stealth / Alert Status Badge
  const isSpotted = state.farmers.some((f) => f.aiState === 'chase') || state.lockdownFlash > 0;
  const isHopping = state.barnaby.hopRemaining > 0;
  const isHidden = state.barnaby.inBox && (!state.barnaby.moving || state.perks?.silent_box);
  const badgeColor = isSpotted ? '#DC2626' : isHopping ? '#D97706' : isHidden ? '#16A34A' : '#334155';
  const badgeLabel = isSpotted ? 'SPOTTED!' : isHopping ? 'HOPPING!' : isHidden ? 'HIDDEN' : 'SNEAKING';

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(832, 22, 146, 46, 10);
  ctx.fill();
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText(badgeLabel, 905, 52);

  // 5. Large Glossy Hearts (Lives)
  for (let i = 0; i < MAX_HEARTS; i++) {
    drawGlossyHeart(ctx, 1020 + i * 44, 48, 19.5, i < state.hearts);
  }

  // Audio Toggle Indicator
  ctx.fillStyle = muted ? '#64748B' : '#E2E8F0';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? '[M] OFF' : '[M] SFX', CANVAS_W - 14, 51);
}

export function drawStageBanner(ctx, state) {
  if (state.stageBannerTimer <= 0 || !state.stageBannerText) return;
  const alpha = Math.min(1, state.stageBannerTimer / 0.45);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(CANVAS_W / 2 - 270, HUD_HEIGHT + 14, 540, 42, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 16.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.stageBannerText, CANVAS_W / 2, HUD_HEIGHT + 41);
  ctx.restore();
}

export function drawControlHintBar(ctx) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(184, CANVAS_H - 38, 912, 26, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'WASD: Sneak  ·  SPACE/E: Parcel Box  ·  F / R-Click: Hop Knives & Gravy  ·  L-Click: Decoy  ·  SHIFT: Dash',
    CANVAS_W / 2,
    CANVAS_H - 21,
  );
}
