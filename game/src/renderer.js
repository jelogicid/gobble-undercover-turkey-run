import {
  CANVAS_H,
  CANVAS_W,
  HUD_HEIGHT,
  OVEN_BLAST_RANGE,
  OVEN_HALF_ARC,
  THROW_MAX_RANGE,
  TURKEY_HOP_DURATION,
} from './config.js';
import { getStageSpec } from './stages.js';
import { computeVisionPolygon } from './geometry.js';
import { drawControlHintBar, drawStageBanner, drawTopHud } from './hud.js';
import { drawEndScreenSummary, drawPauseOverlay, drawPerkDraftModal, drawTitlePoster } from './menus.js';

export const VIEW_TITLE = 'title';
export const VIEW_PLAY = 'play';
export const VIEW_PAUSED = 'paused';
export const VIEW_PERK = 'perk';
export const VIEW_OVER = 'over';

const INK = '#1C130E';

/**
 * Illustrated Canvas2D arena renderer with raycasted flashlight/searchlight occlusion,
 * scaled high-visibility hero/farmer/hazard silhouettes, Turkey Hop elevation arcs,
 * autumn motes, feather particles, and comic callouts.
 */
export function createArenaRenderer(canvas, sprites) {
  const ctx = canvas.getContext('2d');

  function renderFrame(state, viewMode, bestScore, bestTime, muted, pointer, options = {}) {
    const stageSpec = getStageSpec(state.stageIndex);
    ctx.save();

    if (state.trauma > 0) {
      const mag = state.trauma * 0.72;
      ctx.translate(Math.sin(state.elapsed * 97) * mag, Math.cos(state.elapsed * 113) * mag);
    }

    drawArenaFloor(ctx, stageSpec, sprites);
    drawGravyPuddles(ctx, state.gravyPuddles, state.elapsed);
    drawKnifeTracks(ctx, state.knives);

    for (const wall of state.walls) drawObstacle(ctx, wall, stageSpec);

    drawExitDoor(ctx, state.exitDoor, state.manifestGrabbed, state.elapsed);
    if (!state.manifestGrabbed) drawGoldenManifest(ctx, state.manifest, state.elapsed);

    drawCagedBuddyAndRescued(ctx, state, sprites);
    drawSabotageTarget(ctx, state);

    for (const oven of state.ovens) drawOvenHazard(ctx, oven, state.elapsed, sprites);

    drawPickups(ctx, state.pickups);
    drawDecoysAndRipples(ctx, state);
    drawSearchlights(ctx, state);

    for (const farmer of state.farmers) drawFarmerWithVision(ctx, farmer, state.walls, sprites);
    for (const knife of state.knives) drawSpinningKnife(ctx, knife);

    drawTurkeyHero(ctx, state, sprites);

    if (viewMode === VIEW_PLAY && !options.hideAim) drawAimGuide(ctx, state, pointer);

    drawAmbientAndParticles(ctx, state);

    if (viewMode !== VIEW_TITLE) drawTopHud(ctx, state, stageSpec, muted);
    if (viewMode === VIEW_PLAY) drawStageBanner(ctx, state);
    if (viewMode === VIEW_PLAY && state.stageIndex === 0 && !options.hideHintBar) drawControlHintBar(ctx);

    if (viewMode === VIEW_TITLE) drawTitlePoster(ctx, bestScore, bestTime, sprites);
    else if (viewMode === VIEW_PAUSED) drawPauseOverlay(ctx);
    else if (viewMode === VIEW_PERK) drawPerkDraftModal(ctx, state);
    else if (viewMode === VIEW_OVER) drawEndScreenSummary(ctx, state, bestScore, bestTime, sprites);

    ctx.restore();
  }

  return { renderFrame };
}

export function drawArenaFloor(ctx, stageSpec, sprites) {
  ctx.fillStyle = '#24140B';
  ctx.fillRect(0, 0, CANVAS_W, HUD_HEIGHT);
  const bg = sprites[stageSpec.backdropKey];
  if (bg) {
    ctx.drawImage(bg, 0, HUD_HEIGHT, CANVAS_W, CANVAS_H - HUD_HEIGHT);
  } else {
    ctx.fillStyle = stageSpec.floorBase;
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_W, CANVAS_H - HUD_HEIGHT);
  }
  const lip = ctx.createLinearGradient(0, HUD_HEIGHT, 0, HUD_HEIGHT + 22);
  lip.addColorStop(0, 'rgba(12, 8, 6, 0.48)');
  lip.addColorStop(1, 'rgba(12, 8, 6, 0)');
  ctx.fillStyle = lip;
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_W, 22);
}

export function drawTurkeyHero(ctx, state, sprites) {
  const b = state.barnaby;
  const damageFlicker = b.hurtFlash > 0 && Math.floor(state.elapsed * 18) % 2 === 0;
  if (damageFlicker) return;

  if (sprites.turkey && b.trail.length > 0) {
    for (const ghost of b.trail) {
      ctx.save();
      ctx.globalAlpha = ghost.alpha * 0.52;
      ctx.translate(ghost.x, ghost.y);
      if (Math.cos(ghost.facing) < -0.15) ctx.scale(-1, 1);
      ctx.drawImage(sprites.turkey, -54, -52, 108, 104);
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(b.x, b.y);

  const hopFrac = b.hopRemaining > 0 ? 1 - b.hopRemaining / TURKEY_HOP_DURATION : 0;
  const hopArc = b.hopRemaining > 0 ? Math.sin(hopFrac * Math.PI) * 34 : 0;

  // High-visibility warm spotlight behind hero so Barnaby pops at 250px thumbnail scale
  if (!b.inBox) {
    const rim = ctx.createRadialGradient(0, -hopArc, 14, 0, -hopArc, 64);
    rim.addColorStop(0, 'rgba(254, 240, 138, 0.44)');
    rim.addColorStop(0.65, 'rgba(251, 191, 36, 0.18)');
    rim.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, -hopArc, 64, 0, Math.PI * 2);
    ctx.fill();
  }

  const hiddenNow = b.inBox && (!b.moving || state.perks?.silent_box);

  if (!hiddenNow && !state.finished) {
    const goal = state.manifestGrabbed ? state.exitDoor : state.manifest;
    const objAngle = Math.atan2(goal.y - b.y, goal.x - b.x);
    ctx.save();
    ctx.rotate(objAngle);
    ctx.fillStyle = state.manifestGrabbed ? '#2DD4BF' : '#FDE047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(62, 0);
    ctx.lineTo(46, -9);
    ctx.lineTo(46, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (b.dashRemaining > 0) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (b.hopRemaining > 0) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 22, 42 - hopArc * 0.35, 16 - hopArc * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (hiddenNow) {
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.9)';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 20, 48, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const shadowScale = Math.max(0.55, 1 - hopArc / 72);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 38 * shadowScale, 15 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const squash = 1 + b.boxPop * 0.14;
  const stretch = 1 - b.boxPop * 0.1;

  if (b.inBox && sprites.parcelBox) {
    ctx.save();
    ctx.scale(squash, stretch);
    ctx.drawImage(sprites.parcelBox, -48, -48, 96, 92);
    ctx.restore();

    ctx.fillStyle = '#4ADE80';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('PARCEL BOX', 0, -52);
    ctx.fillText('PARCEL BOX', 0, -52);
  } else if (sprites.turkey) {
    const facingLeft = Math.cos(b.facing) < -0.15;
    const waddleHop = b.moving ? Math.abs(Math.sin(b.waddlePhase)) * 6 : 0;
    const scaleBoost = b.hopRemaining > 0 ? 1.08 : 1;
    ctx.save();
    ctx.translate(0, -waddleHop - hopArc);
    ctx.scale((facingLeft ? -squash : squash) * scaleBoost, stretch * scaleBoost);
    ctx.drawImage(sprites.turkey, -55, -54, 110, 106);
    ctx.restore();
  }

  ctx.restore();
}

export function drawFarmerWithVision(ctx, farmer, walls, sprites) {
  const poly = computeVisionPolygon(
    farmer.x,
    farmer.y,
    farmer.facing,
    farmer.coneHalfAngle,
    farmer.sightRange,
    walls,
    28,
  );

  ctx.save();
  const coneGrad = ctx.createRadialGradient(farmer.x, farmer.y, 12, farmer.x, farmer.y, farmer.sightRange);
  if (farmer.aiState === 'chase') {
    coneGrad.addColorStop(0, 'rgba(239, 68, 68, 0.66)');
    coneGrad.addColorStop(0.65, 'rgba(220, 38, 38, 0.28)');
    coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0.04)');
  } else if (farmer.aiState === 'investigate') {
    coneGrad.addColorStop(0, 'rgba(249, 115, 22, 0.62)');
    coneGrad.addColorStop(0.65, 'rgba(245, 158, 11, 0.28)');
    coneGrad.addColorStop(1, 'rgba(245, 158, 11, 0.04)');
  } else {
    coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.56)');
    coneGrad.addColorStop(0.65, 'rgba(250, 204, 21, 0.24)');
    coneGrad.addColorStop(1, 'rgba(250, 204, 21, 0.03)');
  }

  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle =
    farmer.aiState === 'chase'
      ? 'rgba(248, 113, 113, 0.62)'
      : farmer.aiState === 'investigate'
        ? 'rgba(251, 146, 60, 0.5)'
        : 'rgba(254, 240, 138, 0.38)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(farmer.x, farmer.y);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 36, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const facingRight = Math.cos(farmer.facing) > 0.12;
  const bob = Math.abs(Math.sin(farmer.stridePhase)) * 4.5;

  if (sprites.farmer) {
    ctx.save();
    ctx.translate(0, -bob);
    if (facingRight) ctx.scale(-1, 1);
    ctx.drawImage(sprites.farmer, -55, -64, 110, 120);
    ctx.restore();
  }

  if (farmer.aiState !== 'patrol' || farmer.suspicion > 0.05) {
    const isChase = farmer.aiState === 'chase';
    if (!isChase && farmer.suspicion > 0.05) {
      ctx.save();
      ctx.translate(0, -82);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = farmer.suspicion > 0.65 ? '#EF4444' : '#F59E0B';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, farmer.suspicion));
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = isChase ? '#EF4444' : '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const glyph = isChase ? '!' : '?';
    ctx.strokeText(glyph, 0, -70);
    ctx.fillText(glyph, 0, -70);
  }

  ctx.restore();
}

function drawGravyPuddles(ctx, puddles, elapsed) {
  for (const g of puddles) {
    ctx.save();
    ctx.translate(g.x, g.y);

    const grad = ctx.createRadialGradient(-g.rx * 0.2, -g.ry * 0.2, 6, 0, 0, g.rx);
    grad.addColorStop(0, 'rgba(180, 83, 9, 0.92)');
    grad.addColorStop(0.7, 'rgba(120, 53, 15, 0.88)');
    grad.addColorStop(1, 'rgba(69, 26, 3, 0.84)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, g.rx, g.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-g.rx * 0.24, -g.ry * 0.24, g.rx * 0.34, g.ry * 0.22, -0.25, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const pulse = (elapsed * 1.4 + i * 0.27) % 1;
      const bx = Math.cos(i * 1.9) * g.rx * 0.46;
      const by = Math.sin(i * 2.3) * g.ry * 0.44;
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.75 * (1 - pulse)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bx, by, 3 + pulse * 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('HOT GRAVY', 0, 4);
    ctx.fillText('HOT GRAVY', 0, 4);
    ctx.restore();
  }
}

function drawObstacle(ctx, wall, stageSpec) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 8, 6, 0.5)';
  ctx.beginPath();
  ctx.roundRect(wall.x + 8, wall.y + 10, wall.w, wall.h, 8);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h);
  bodyGrad.addColorStop(0, stageSpec.crateInner);
  bodyGrad.addColorStop(1, stageSpec.crateFill);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(wall.x, wall.y, wall.w, wall.h, 7);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke();

  const inset = 8;
  ctx.fillStyle = stageSpec.crateInner;
  ctx.beginPath();
  ctx.roundRect(wall.x + inset, wall.y + inset, wall.w - inset * 2, wall.h - inset * 2, 4);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (wall.style === 'crate') {
    ctx.strokeStyle = stageSpec.crateAccent;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(wall.x + inset + 2, wall.y + inset + 2);
    ctx.lineTo(wall.x + wall.w - inset - 2, wall.y + wall.h - inset - 2);
    ctx.stroke();
  } else if (wall.style === 'counter') {
    const steelGrad = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.w, wall.y + wall.h);
    steelGrad.addColorStop(0, '#64748B');
    steelGrad.addColorStop(0.5, '#475569');
    steelGrad.addColorStop(1, '#334155');
    ctx.fillStyle = steelGrad;
    ctx.fillRect(wall.x + inset + 1, wall.y + inset + 1, wall.w - inset * 2 - 2, wall.h - inset * 2 - 2);

    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (wall.w > wall.h) ctx.roundRect(wall.x + 28, wall.y + 13, 66, wall.h - 26, 4);
    else ctx.roundRect(wall.x + 13, wall.y + 30, wall.w - 26, 54, 4);
    ctx.fill();
    ctx.stroke();
  } else if (wall.style === 'table') {
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(wall.x + 12, wall.y + wall.h / 2 - 7, wall.w - 24, 14);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(wall.x + 12, wall.y + wall.h / 2 - 7, wall.w - 24, 14);

    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    for (let px = wall.x + 34; px <= wall.x + wall.w - 34; px += 46) {
      ctx.beginPath();
      ctx.arc(px, wall.y + 16, 6.5, 0, Math.PI * 2);
      ctx.arc(px, wall.y + wall.h - 16, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (wall.style === 'hay') {
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 3.2;
    for (const frac of [0.28, 0.72]) {
      ctx.beginPath();
      if (wall.w > wall.h) {
        const bx = wall.x + wall.w * frac;
        ctx.moveTo(bx, wall.y + 3);
        ctx.lineTo(bx, wall.y + wall.h - 3);
      } else {
        const by = wall.y + wall.h * frac;
        ctx.moveTo(wall.x + 3, by);
        ctx.lineTo(wall.x + wall.w - 3, by);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawCagedBuddyAndRescued(ctx, state, sprites) {
  if (state.cage) {
    const c = state.cage;
    ctx.save();
    ctx.translate(c.x, c.y);

    if (!c.rescued) {
      const pulse = 0.75 + Math.sin(state.elapsed * 5.5) * 0.25;
      const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 48);
      halo.addColorStop(0, `rgba(74, 222, 128, ${0.56 * pulse})`);
      halo.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();

      if (sprites.cagedTurkey) ctx.drawImage(sprites.cagedTurkey, -36, -40, 72, 76);

      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.6;
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('RESCUE!', 0, -42);
      ctx.fillText('RESCUE!', 0, -42);
    } else {
      ctx.fillStyle = 'rgba(120, 53, 15, 0.5)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-22, -14, 44, 28, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#86EFAC';
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FREED ✓', 0, 4);
    }
    ctx.restore();
  }

  for (const buddy of state.rescuedBuddies) {
    ctx.save();
    ctx.translate(buddy.x, buddy.y - Math.abs(Math.sin(buddy.phase)) * 8);
    if (sprites.turkey) ctx.drawImage(sprites.turkey, -36, -36, 72, 70);
    ctx.fillStyle = '#4ADE80';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('THANKS!!', 0, -40);
    ctx.fillText('THANKS!!', 0, -40);
    ctx.restore();
  }
}

function drawSabotageTarget(ctx, state) {
  const sab = state.sabotage;
  if (!sab) return;
  ctx.save();
  ctx.translate(sab.x, sab.y);

  if (!sab.done) {
    const pulse = 0.72 + Math.sin(state.elapsed * 5) * 0.28;
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
    glow.addColorStop(
      0,
      sab.kind === 'menu' ? `rgba(251, 191, 36, ${0.6 * pulse})` : `rgba(56, 189, 248, ${0.62 * pulse})`,
    );
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sab.kind === 'menu') {
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-28, -22, 56, 44, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sab.done ? '#14532D' : '#1E293B';
    ctx.fillRect(-23, -17, 46, 34);

    ctx.fillStyle = sab.done ? '#4ADE80' : '#FCA5A5';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sab.done ? 'TOFU' : 'MENU', 0, -2);
    ctx.fillStyle = '#FFFBEB';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.fillText(sab.done ? 'LOAF ✓' : 'TURKEY', 0, 11);

    if (!sab.done) {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.font = '900 11.5px system-ui, sans-serif';
      ctx.strokeText('SWAP MENU', 0, -28);
      ctx.fillText('SWAP MENU', 0, -28);
    }
  } else {
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = sab.done ? '#38BDF8' : '#EF4444';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + (sab.done ? 0.5 : 0);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -12, Math.sin(a) * -12);
      ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.stroke();
    }

    ctx.fillStyle = sab.done ? '#7DD3FC' : '#FCA5A5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.font = '900 11.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = sab.done
      ? state.valveCooldown > 0
        ? `OFF ${state.valveCooldown.toFixed(1)}s`
        : 'VALVE ✓'
      : 'SHUTOFF';
    ctx.strokeText(label, 0, -28);
    ctx.fillText(label, 0, -28);
  }

  ctx.restore();
}

function drawSearchlights(ctx, state) {
  for (const sl of state.searchlights) {
    if (state.valveCooldown <= 0) {
      const poly = computeVisionPolygon(sl.x, sl.y, sl.angle, sl.halfArc, sl.range, state.walls, 22);
      ctx.save();
      const grad = ctx.createRadialGradient(sl.x, sl.y, 10, sl.x, sl.y, sl.range);
      if (sl.alerted) {
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.74)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
      } else {
        grad.addColorStop(0, 'rgba(186, 230, 253, 0.66)');
        grad.addColorStop(0.65, 'rgba(56, 189, 248, 0.3)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.03)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = sl.alerted ? 'rgba(248, 113, 113, 0.8)' : 'rgba(186, 230, 253, 0.58)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = state.valveCooldown > 0 ? '#475569' : sl.alerted ? '#EF4444' : '#E0F2FE';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawKnifeTracks(ctx, knives) {
  ctx.save();
  for (const k of knives) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(k.ax, k.ay);
    ctx.lineTo(k.bx, k.by);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 251, 235, 0.64)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(k.ax, k.ay);
    ctx.lineTo(k.bx, k.by);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawSpinningKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.scale(1.16, 1.16);

  ctx.strokeStyle = 'rgba(248, 113, 113, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(3, 10, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(knife.spinAngle);

  const bladeGrad = ctx.createLinearGradient(-14, -10, 38, 9);
  bladeGrad.addColorStop(0, '#CBD5E1');
  bladeGrad.addColorStop(0.5, '#FFFFFF');
  bladeGrad.addColorStop(1, '#94A3B8');
  ctx.fillStyle = bladeGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-14, -9.5);
  ctx.lineTo(25, -11.5);
  ctx.quadraticCurveTo(38, -6, 40, 2);
  ctx.lineTo(-14, 9.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D97706';
  ctx.fillRect(-16, -7.5, 4, 15);
  ctx.strokeRect(-16, -7.5, 4, 15);

  ctx.fillStyle = '#3F2A1D';
  ctx.beginPath();
  ctx.roundRect(-38, -6.5, 22, 13, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(-30, 0, 2.2, 0, Math.PI * 2);
  ctx.arc(-21, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawExitDoor(ctx, exitDoor, unlocked, elapsed) {
  ctx.save();
  ctx.translate(exitDoor.x, exitDoor.y);

  if (exitDoor.label === 'VAN') {
    const pulse = 0.72 + Math.sin(elapsed * 6) * 0.25;
    if (unlocked) {
      const glow = ctx.createRadialGradient(-28, 0, 8, -28, 0, 88);
      glow.addColorStop(0, `rgba(16, 185, 129, ${0.7 * pulse})`);
      glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-28, 0, 88, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = unlocked ? '#10B981' : '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-84, -96, 118, 32, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? 'ESCAPE VAN ▶' : 'LOCKED VAN', -25, -75);
    ctx.restore();
    return;
  }

  if (unlocked) {
    const pulse = 0.72 + Math.sin(elapsed * 6) * 0.25;
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 78);
    glow.addColorStop(0, `rgba(16, 185, 129, ${0.65 * pulse})`);
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 78, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = unlocked ? '#059669' : '#334155';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.roundRect(-28, -48, 56, 96, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = unlocked ? '#10B981' : '#475569';
  ctx.beginPath();
  ctx.roundRect(-20, -40, 40, 36, 4);
  ctx.roundRect(-20, 4, 40, 36, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const text = unlocked ? exitDoor.label || 'EXIT' : 'LOCKED';
  ctx.strokeText(text, 2, -16);
  ctx.fillText(text, 2, -16);
  ctx.restore();
}

function drawGoldenManifest(ctx, manifest, elapsed) {
  ctx.save();
  ctx.translate(manifest.x, manifest.y);
  const pulse = 1 + Math.sin(elapsed * 5.2) * 0.08;
  ctx.scale(pulse, pulse);

  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 56);
  halo.addColorStop(0, 'rgba(253, 224, 71, 0.94)');
  halo.addColorStop(0.55, 'rgba(245, 158, 11, 0.38)');
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FDE047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-26, -17, 52, 34, 5);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-25, -16);
  ctx.lineTo(0, 4);
  ctx.lineTo(25, -16);
  ctx.stroke();

  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, 3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText(manifest.label || 'MANIFEST', 0, 35);
  ctx.fillText(manifest.label || 'MANIFEST', 0, 35);
  ctx.restore();
}

function drawOvenHazard(ctx, oven, elapsed, sprites) {
  ctx.save();
  ctx.translate(oven.x, oven.y);

  if (oven.phaseState === 'warn' || oven.phaseState === 'active') {
    const active = oven.phaseState === 'active';
    const range = active ? OVEN_BLAST_RANGE : OVEN_BLAST_RANGE * (0.65 + oven.heatRatio * 0.35);

    const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, range);
    if (active) {
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
      grad.addColorStop(0.32, 'rgba(251, 146, 60, 0.88)');
      grad.addColorStop(0.7, 'rgba(239, 68, 68, 0.6)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0.04)');
    } else {
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.56)');
      grad.addColorStop(0.7, 'rgba(245, 158, 11, 0.24)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0.02)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range, oven.dir - OVEN_HALF_ARC, oven.dir + OVEN_HALF_ARC);
    ctx.closePath();
    ctx.fill();

    if (active) {
      for (let i = 0; i < 12; i++) {
        const spread = ((i - 5.5) / 6) * OVEN_HALF_ARC * 0.92;
        const ang = oven.dir + spread;
        const dist = 36 + ((elapsed * 145 + i * 29) % (OVEN_BLAST_RANGE - 42));
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : '#FEF08A';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, i % 2 === 0 ? 3.8 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 28, 40, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sprites.oven) ctx.drawImage(sprites.oven, -47, -50, 94, 94);

  if (oven.phaseState === 'cooled') {
    ctx.fillStyle = '#7DD3FC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('COOLED', 0, -52);
    ctx.fillText('COOLED', 0, -52);
  }
  ctx.restore();
}

function drawPickups(ctx, pickups) {
  for (const item of pickups) {
    if (item.collected) continue;
    const lift = Math.sin(item.bobPhase) * 3.5;
    ctx.save();
    ctx.translate(item.x, item.y + lift);

    ctx.fillStyle = item.kind === 'stamp' ? 'rgba(56, 189, 248, 0.28)' : 'rgba(251, 191, 36, 0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'stamp') {
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-16, -12, 32, 24, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-7, -6, 14, 12);
    } else {
      ctx.rotate(-0.35);
      ctx.fillStyle = '#16A34A';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-6, 5, 7, 11, -0.4, 0, Math.PI * 2);
      ctx.ellipse(6, 5, 7, 11, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(0, -1, 9, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawDecoysAndRipples(ctx, state) {
  for (const rp of state.ripples) {
    const alpha = Math.max(0, Math.min(1, rp.life / rp.maxLife));
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.95})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.85})`;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(rp.x - 14, rp.y - 10, 28, 20, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rp.x - 13, rp.y - 9);
    ctx.lineTo(rp.x, rp.y + 2);
    ctx.lineTo(rp.x + 13, rp.y - 9);
    ctx.stroke();
    ctx.restore();
  }

  for (const letter of state.flyingDecoys) {
    const px = letter.startX + (letter.landX - letter.startX) * letter.t;
    const py = letter.startY + (letter.landY - letter.startY) * letter.t - Math.sin(letter.t * Math.PI) * 52;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(letter.spin);
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-13, -9, 26, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawAimGuide(ctx, state, pointer) {
  if (!pointer || state.decoyCount <= 0) return;
  const b = state.barnaby;
  const dx = pointer.x - b.x;
  const dy = pointer.y - b.y;
  const dist = Math.min(THROW_MAX_RANGE, Math.hypot(dx, dy));
  const ang = Math.atan2(dy, dx);
  const tx = b.x + Math.cos(ang) * dist;
  const ty = b.y + Math.sin(ang) * dist;

  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.68)';
  ctx.lineWidth = 2.4;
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

function drawAmbientAndParticles(ctx, state) {
  if (state.ambientMotes && state.ambientMotes.length > 0) {
    const palette =
      state.stageIndex === 2
        ? ['#FB923C', '#FDE047', '#F87171']
        : ['#D97706', '#DC2626', '#F59E0B'];
    ctx.save();
    for (const m of state.ambientMotes) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.globalAlpha = state.stageIndex === 2 ? 0.55 : 0.42;
      ctx.fillStyle = palette[m.tone % palette.length];
      ctx.beginPath();
      if (state.stageIndex === 2) ctx.arc(0, 0, m.size * 0.44, 0, Math.PI * 2);
      else ctx.ellipse(0, 0, m.size, m.size * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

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
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.strokeText(pop.label, pop.x, pop.y);
    ctx.fillStyle = pop.fill;
    ctx.fillText(pop.label, pop.x, pop.y);
    ctx.restore();
  }
}
