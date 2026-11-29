import {
  CANVAS_H,
  CANVAS_W,
  HUD_HEIGHT,
  INK_DARK,
  TURKEY_HOP_DURATION,
  VIEW_OVER,
  VIEW_PAUSED,
  VIEW_PERK,
  VIEW_PLAY,
  VIEW_TITLE,
} from './config.js';
import { getStageSpec } from './stages.js';
import { computeVisionPolygon } from './geometry.js';
import {
  drawCagedBuddyAndRescued,
  drawDecoysAndRipples,
  drawExitDoorAndVan,
  drawGoldenManifest,
  drawPainterlyObstacle,
  drawPickups,
  drawSabotageTarget,
} from './arena-props.js';
import {
  drawFlyingCarvingKnife,
  drawHotGravyPuddles,
  drawRoaringOvenHazard,
  drawSearchlights,
} from './hazard-renderer.js';
import {
  drawAmbientAutumnMotes,
  drawChaseVignette,
  drawDecoyAimGuide,
  drawFeatherParticlesAndCallouts,
} from './effects.js';
import { drawControlHintBar, drawStageBanner, drawTopHud } from './hud.js';
import { drawEndScreenSummary, drawPauseOverlay, drawPerkDraftModal, drawTitlePoster } from './menus.js';

/**
 * Illustrated Canvas2D arena renderer with raycasted flashlight occlusion,
 * high-contrast hero & parcel-box silhouettes, comic farmer chases, and crisp HUD layers.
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
    drawHotGravyPuddles(ctx, state.gravyPuddles, state.elapsed);

    for (const wall of state.walls) drawPainterlyObstacle(ctx, wall, stageSpec);

    drawExitDoorAndVan(ctx, state.exitDoor, state.manifestGrabbed, state.elapsed);
    if (!state.manifestGrabbed) drawGoldenManifest(ctx, state.manifest, state.elapsed);

    drawCagedBuddyAndRescued(ctx, state, sprites);
    drawSabotageTarget(ctx, state);

    for (const oven of state.ovens) drawRoaringOvenHazard(ctx, oven, state.elapsed, sprites);

    drawPickups(ctx, state.pickups);
    drawDecoysAndRipples(ctx, state);
    drawSearchlights(ctx, state);

    for (const farmer of state.farmers) drawFarmerWithVision(ctx, farmer, state.walls, sprites, state.elapsed);
    for (const knife of state.knives) drawFlyingCarvingKnife(ctx, knife);

    drawTurkeyHero(ctx, state, sprites);

    if (viewMode === VIEW_PLAY && !options.hideAim) drawDecoyAimGuide(ctx, state, pointer);

    drawAmbientAutumnMotes(ctx, state);
    drawFeatherParticlesAndCallouts(ctx, state);
    if (viewMode === VIEW_PLAY) drawChaseVignette(ctx, state);

    if (viewMode !== VIEW_TITLE) drawTopHud(ctx, state, stageSpec, muted);
    if (viewMode === VIEW_PLAY && !options.hideBanner) drawStageBanner(ctx, state);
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
  const lip = ctx.createLinearGradient(0, HUD_HEIGHT, 0, HUD_HEIGHT + 24);
  lip.addColorStop(0, 'rgba(12, 8, 6, 0.54)');
  lip.addColorStop(1, 'rgba(12, 8, 6, 0)');
  ctx.fillStyle = lip;
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_W, 24);
}

export function drawTurkeyHero(ctx, state, sprites) {
  const b = state.barnaby;
  const damageFlicker = b.hurtFlash > 0 && Math.floor(state.elapsed * 18) % 2 === 0;
  if (damageFlicker) return;

  // Feather Dash speed-ghost afterimages
  if (sprites.turkey && b.trail.length > 0) {
    for (const ghost of b.trail) {
      ctx.save();
      ctx.globalAlpha = ghost.alpha * 0.56;
      ctx.translate(ghost.x, ghost.y);
      if (Math.cos(ghost.facing) < -0.15) ctx.scale(-1, 1);
      ctx.drawImage(sprites.turkey, -58, -56, 116, 112);
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(b.x, b.y);

  const hopFrac = b.hopRemaining > 0 ? 1 - b.hopRemaining / TURKEY_HOP_DURATION : 0;
  const hopArc = b.hopRemaining > 0 ? Math.sin(hopFrac * Math.PI) * 38 : 0;
  const hiddenNow = b.inBox && (!b.moving || state.perks?.silent_box);

  // High-contrast backlit spotlight halo so Barnaby pops at 256px thumbnail scale
  const rimRadius = b.inBox ? 76 : 78;
  const rim = ctx.createRadialGradient(0, -hopArc, 14, 0, -hopArc, rimRadius);
  if (hiddenNow) {
    rim.addColorStop(0, 'rgba(74, 222, 128, 0.56)');
    rim.addColorStop(0.6, 'rgba(16, 185, 129, 0.22)');
    rim.addColorStop(1, 'rgba(16, 185, 129, 0)');
  } else {
    rim.addColorStop(0, 'rgba(255, 251, 205, 0.72)');
    rim.addColorStop(0.55, 'rgba(251, 191, 36, 0.34)');
    rim.addColorStop(1, 'rgba(251, 191, 36, 0)');
  }
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(0, -hopArc, rimRadius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle directional objective pointer
  if (!hiddenNow && !state.finished) {
    const goal = state.manifestGrabbed ? state.exitDoor : state.manifest;
    const objAngle = Math.atan2(goal.y - b.y, goal.x - b.x);
    ctx.save();
    ctx.rotate(objAngle);
    ctx.fillStyle = state.manifestGrabbed ? '#2DD4BF' : '#FDE047';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(68, 0);
    ctx.lineTo(50, -10);
    ctx.lineTo(50, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (b.dashRemaining > 0) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.96)';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(0, -hopArc, 60, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (b.hopRemaining > 0) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, 26, 46 - hopArc * 0.35, 17 - hopArc * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (hiddenNow) {
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.96)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 22, 56, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const shadowScale = Math.max(0.55, 1 - hopArc / 74);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 28, 42 * shadowScale, 16 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const squash = 1 + b.boxPop * 0.14;
  const stretch = 1 - b.boxPop * 0.1;

  if (b.inBox && sprites.parcelBox) {
    ctx.save();
    ctx.scale(squash, stretch);
    ctx.drawImage(sprites.parcelBox, -56, -56, 112, 108);
    ctx.restore();

    // High-visibility emerald stealth pill above disguised parcel box
    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = '#BBF7D0';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-64, -84, 128, 28, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN IN BOX', 0, -65);
  } else if (sprites.turkey) {
    const facingLeft = Math.cos(b.facing) < -0.15;
    const waddleHop = b.moving ? Math.abs(Math.sin(b.waddlePhase)) * 6 : 0;
    const scaleBoost = b.hopRemaining > 0 ? 1.12 : 1;
    ctx.save();
    ctx.translate(0, -waddleHop - hopArc);
    ctx.scale((facingLeft ? -squash : squash) * scaleBoost, stretch * scaleBoost);
    ctx.drawImage(sprites.turkey, -60, -58, 120, 116);
    ctx.restore();
  }

  ctx.restore();
}

export function drawFarmerWithVision(ctx, farmer, walls, sprites, elapsed = 0) {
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
    coneGrad.addColorStop(0, 'rgba(239, 68, 68, 0.56)');
    coneGrad.addColorStop(0.65, 'rgba(220, 38, 38, 0.24)');
    coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0.03)');
  } else if (farmer.aiState === 'investigate') {
    coneGrad.addColorStop(0, 'rgba(249, 115, 22, 0.58)');
    coneGrad.addColorStop(0.65, 'rgba(245, 158, 11, 0.25)');
    coneGrad.addColorStop(1, 'rgba(245, 158, 11, 0.03)');
  } else {
    coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.54)');
    coneGrad.addColorStop(0.65, 'rgba(250, 204, 21, 0.22)');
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
      ? 'rgba(248, 113, 113, 0.68)'
      : farmer.aiState === 'investigate'
        ? 'rgba(251, 146, 60, 0.55)'
        : 'rgba(254, 240, 138, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(farmer.x, farmer.y);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 38, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  const facingRight = Math.cos(farmer.facing) > 0.12;
  const bob = Math.abs(Math.sin(farmer.stridePhase)) * 4.5;

  if (sprites.farmer) {
    ctx.save();
    ctx.translate(0, -bob);
    if (facingRight) ctx.scale(-1, 1);
    ctx.drawImage(sprites.farmer, -58, -68, 116, 126);
    ctx.restore();
  }

  // Comic fuming steam puffs when Farmer is chasing!
  if (farmer.aiState === 'chase') {
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const puff = (elapsed * 3.5 + i * 0.5) % 1;
      ctx.fillStyle = `rgba(255, 251, 235, ${0.75 * (1 - puff)})`;
      ctx.beginPath();
      ctx.arc(side * (26 + puff * 14), -48 - puff * 18, 6 + puff * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (farmer.aiState !== 'patrol' || farmer.suspicion > 0.05) {
    const isChase = farmer.aiState === 'chase';
    if (!isChase && farmer.suspicion > 0.05) {
      ctx.save();
      ctx.translate(0, -86);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = farmer.suspicion > 0.65 ? '#EF4444' : '#F59E0B';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, farmer.suspicion));
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = isChase ? '#EF4444' : '#F59E0B';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 6;
    ctx.font = '900 42px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const glyph = isChase ? '!' : '?';
    ctx.strokeText(glyph, 0, -72);
    ctx.fillText(glyph, 0, -72);
  }

  ctx.restore();
}
