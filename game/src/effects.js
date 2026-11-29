import { CANVAS_H, CANVAS_W, HUD_HEIGHT, INK_DARK, THROW_MAX_RANGE } from './config.js';

/**
 * Atmospheric Thanksgiving particles, floating comic callouts, chase tension vignette,
 * and decoy letter targeting guide.
 */
export function drawAmbientAutumnMotes(ctx, state) {
  if (!state.ambientMotes || state.ambientMotes.length === 0) return;
  const palette =
    state.stageIndex === 2
      ? ['#FB923C', '#FDE047', '#F87171']
      : ['#D97706', '#DC2626', '#F59E0B'];
  ctx.save();
  for (const m of state.ambientMotes) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rot);
    ctx.globalAlpha = state.stageIndex === 2 ? 0.58 : 0.44;
    ctx.fillStyle = palette[m.tone % palette.length];
    ctx.beginPath();
    if (state.stageIndex === 2) ctx.arc(0, 0, m.size * 0.46, 0, Math.PI * 2);
    else ctx.ellipse(0, 0, m.size, m.size * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawFeatherParticlesAndCallouts(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const pop of state.callouts) {
    const alpha = Math.min(1, pop.life / 0.35);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 5.4;
    ctx.lineJoin = 'round';
    ctx.strokeText(pop.label, pop.x, pop.y);
    ctx.fillStyle = pop.fill;
    ctx.fillText(pop.label, pop.x, pop.y);
    ctx.restore();
  }
}

export function drawDecoyAimGuide(ctx, state, pointer) {
  if (!pointer || state.decoyCount <= 0) return;
  const b = state.barnaby;
  const dx = pointer.x - b.x;
  const dy = pointer.y - b.y;
  const dist = Math.min(THROW_MAX_RANGE, Math.hypot(dx, dy));
  const ang = Math.atan2(dy, dx);
  const tx = b.x + Math.cos(ang) * dist;
  const ty = b.y + Math.sin(ang) * dist;

  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(tx, ty, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawChaseVignette(ctx, state) {
  const anyChasing = state.farmers.some((f) => f.aiState === 'chase') || state.lockdownFlash > 0;
  if (!anyChasing) return;
  const pulse = 0.22 + Math.sin(state.elapsed * 9) * 0.08;
  ctx.save();
  const vig = ctx.createRadialGradient(
    CANVAS_W * 0.5,
    HUD_HEIGHT + (CANVAS_H - HUD_HEIGHT) * 0.5,
    CANVAS_W * 0.34,
    CANVAS_W * 0.5,
    HUD_HEIGHT + (CANVAS_H - HUD_HEIGHT) * 0.5,
    CANVAS_W * 0.62,
  );
  vig.addColorStop(0, 'rgba(220, 38, 38, 0)');
  vig.addColorStop(1, `rgba(220, 38, 38, ${pulse})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_W, CANVAS_H - HUD_HEIGHT);
  ctx.restore();
}
