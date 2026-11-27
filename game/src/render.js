import {
  CANVAS_H,
  CANVAS_W,
  HUD_HEIGHT,
  OVEN_BLAST_RANGE,
  OVEN_HALF_ARC,
  STAGES,
  THROW_MAX_RANGE,
  UI_BUTTONS,
} from './config.js';
import { computeVisionPolygon } from './world.js';

export const VIEW_TITLE = 'title';
export const VIEW_PLAY = 'play';
export const VIEW_PAUSED = 'paused';
export const VIEW_OVER = 'over';

const INK = '#1C130E';

function drawGlossyHeart(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.42);
  ctx.bezierCurveTo(-size * 1.05, -size * 0.25, -size * 0.62, -size * 1.05, 0, -size * 0.36);
  ctx.bezierCurveTo(size * 0.62, -size * 1.05, size * 1.05, -size * 0.25, 0, size * 0.42);
  ctx.closePath();

  ctx.fillStyle = filled ? '#EF4444' : '#334155';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  if (filled) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(-size * 0.34, -size * 0.36, size * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawArenaFloor(ctx, stageSpec, sprites) {
  const bg = sprites[stageSpec.backdropKey];
  if (bg) {
    ctx.drawImage(bg, 0, HUD_HEIGHT, CANVAS_W, CANVAS_H - HUD_HEIGHT);
  } else {
    ctx.fillStyle = stageSpec.floorBase;
    ctx.fillRect(0, HUD_HEIGHT, CANVAS_W, CANVAS_H - HUD_HEIGHT);
    ctx.strokeStyle = stageSpec.floorPlank;
    ctx.lineWidth = 2;
    for (let y = HUD_HEIGHT + 36; y < CANVAS_H; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }
  }

  // Subtle top lip shadow under HUD bar
  const lip = ctx.createLinearGradient(0, HUD_HEIGHT, 0, HUD_HEIGHT + 22);
  lip.addColorStop(0, 'rgba(12, 8, 6, 0.45)');
  lip.addColorStop(1, 'rgba(12, 8, 6, 0)');
  ctx.fillStyle = lip;
  ctx.fillRect(0, HUD_HEIGHT, CANVAS_W, 22);
}

function drawObstacle(ctx, wall, stageSpec) {
  ctx.save();

  // Soft cast drop shadow
  ctx.fillStyle = 'rgba(12, 8, 6, 0.46)';
  ctx.beginPath();
  ctx.roundRect(wall.x + 8, wall.y + 10, wall.w, wall.h, 7);
  ctx.fill();

  // Outer frame
  ctx.fillStyle = stageSpec.crateFill;
  ctx.beginPath();
  ctx.roundRect(wall.x, wall.y, wall.w, wall.h, 7);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Inner beveled panel
  const inset = 8;
  ctx.fillStyle = stageSpec.crateInner;
  ctx.beginPath();
  ctx.roundRect(wall.x + inset, wall.y + inset, wall.w - inset * 2, wall.h - inset * 2, 4);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top bevel sheen
  ctx.fillStyle = 'rgba(255, 250, 235, 0.14)';
  ctx.fillRect(wall.x + inset + 2, wall.y + inset + 2, wall.w - inset * 2 - 4, 6);

  if (wall.style === 'crate') {
    // Diagonal wooden cross brace & corner nails
    ctx.strokeStyle = stageSpec.crateAccent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wall.x + inset + 2, wall.y + inset + 2);
    ctx.lineTo(wall.x + wall.w - inset - 2, wall.y + wall.h - inset - 2);
    ctx.stroke();

    ctx.fillStyle = INK;
    const rivets = [
      [wall.x + 13, wall.y + 13],
      [wall.x + wall.w - 13, wall.y + 13],
      [wall.x + 13, wall.y + wall.h - 13],
      [wall.x + wall.w - 13, wall.y + wall.h - 13],
    ];
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (wall.style === 'counter') {
    // Brushed kitchen stainless steel counter glint & corner bolts
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wall.x + 16, wall.y + 16);
    ctx.lineTo(wall.x + wall.w - 16, wall.y + 16);
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    for (const [rx, ry] of [
      [wall.x + 13, wall.y + 13],
      [wall.x + wall.w - 13, wall.y + 13],
      [wall.x + 13, wall.y + wall.h - 13],
      [wall.x + wall.w - 13, wall.y + wall.h - 13],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Pantry shelf slats
    ctx.strokeStyle = stageSpec.crateAccent;
    ctx.lineWidth = 1.8;
    if (wall.w > wall.h) {
      for (let sx = wall.x + 28; sx < wall.x + wall.w - 18; sx += 28) {
        ctx.beginPath();
        ctx.moveTo(sx, wall.y + inset);
        ctx.lineTo(sx, wall.y + wall.h - inset);
        ctx.stroke();
      }
    } else {
      for (let sy = wall.y + 28; sy < wall.y + wall.h - 18; sy += 28) {
        ctx.beginPath();
        ctx.moveTo(wall.x + inset, sy);
        ctx.lineTo(wall.x + wall.w - inset, sy);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function drawKnifeTracksAndBlades(ctx, knives) {
  // Floor rails first
  ctx.save();
  for (const k of knives) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(k.ax, k.ay);
    ctx.lineTo(k.bx, k.by);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 251, 235, 0.62)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    ctx.moveTo(k.ax, k.ay);
    ctx.lineTo(k.bx, k.by);
    ctx.stroke();
    ctx.setLineDash([]);

    // Track end bumpers
    for (const [ex, ey] of [
      [k.ax, k.ay],
      [k.bx, k.by],
    ]) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSpinningKnife(ctx, knife) {
  ctx.save();
  ctx.translate(knife.x, knife.y);

  // Subtle spinning danger ring
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 31, 0, Math.PI * 2);
  ctx.stroke();

  // Floor shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(3, 10, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(knife.spinAngle);

  // Steel blade
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-14, -9);
  ctx.lineTo(24, -11);
  ctx.quadraticCurveTo(36, -6, 38, 2);
  ctx.lineTo(-14, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sharp blade bevel highlight
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  ctx.lineTo(22, -8);
  ctx.lineTo(31, -2);
  ctx.lineTo(-10, -1);
  ctx.closePath();
  ctx.fill();

  // Riveted handle
  ctx.fillStyle = '#3F2A1D';
  ctx.beginPath();
  ctx.roundRect(-36, -6.5, 22, 13, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.arc(-29, 0, 2, 0, Math.PI * 2);
  ctx.arc(-20, 0, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawExitDoor(ctx, exitDoor, unlocked, elapsed) {
  ctx.save();
  ctx.translate(exitDoor.x, exitDoor.y);

  if (unlocked) {
    const pulse = 0.72 + Math.sin(elapsed * 6) * 0.25;
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 68);
    glow.addColorStop(0, `rgba(16, 185, 129, ${0.58 * pulse})`);
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.roundRect(-24, -44, 54, 94, 9);
  ctx.fill();

  // Door body
  ctx.fillStyle = unlocked ? '#10B981' : '#475569';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-27, -46, 54, 92, 9);
  ctx.fill();
  ctx.stroke();

  // Inner frame
  ctx.strokeStyle = unlocked ? '#A7F3D0' : '#94A3B8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-20, -39, 40, 78, 5);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const text = unlocked ? 'EXIT' : 'LOCKED';
  ctx.strokeText(text, 0, 5);
  ctx.fillText(text, 0, 5);

  ctx.restore();
}

function drawGoldenManifest(ctx, manifest, elapsed) {
  ctx.save();
  ctx.translate(manifest.x, manifest.y);
  const pulse = 1 + Math.sin(elapsed * 5.2) * 0.08;
  ctx.scale(pulse, pulse);

  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 52);
  halo.addColorStop(0, 'rgba(253, 224, 71, 0.92)');
  halo.addColorStop(0.55, 'rgba(245, 158, 11, 0.36)');
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();

  // Golden envelope body
  ctx.fillStyle = '#FDE047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-24, -16, 48, 32, 5);
  ctx.fill();
  ctx.stroke();

  // Envelope flap
  ctx.beginPath();
  ctx.moveTo(-23, -15);
  ctx.lineTo(0, 4);
  ctx.lineTo(23, -15);
  ctx.stroke();

  // Crimson wax seal
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, 3, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.font = '900 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText('MANIFEST', 0, 33);
  ctx.fillText('MANIFEST', 0, 33);

  ctx.restore();
}

function drawOvenHazard(ctx, oven, elapsed, sprites) {
  ctx.save();
  ctx.translate(oven.x, oven.y);

  // Heat blast cone (warn or active)
  if (oven.phaseState === 'warn' || oven.phaseState === 'active') {
    const active = oven.phaseState === 'active';
    const range = active ? OVEN_BLAST_RANGE : OVEN_BLAST_RANGE * (0.65 + oven.heatRatio * 0.35);

    const grad = ctx.createRadialGradient(0, 0, 14, 0, 0, range);
    if (active) {
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      grad.addColorStop(0.32, 'rgba(251, 146, 60, 0.85)');
      grad.addColorStop(0.7, 'rgba(239, 68, 68, 0.56)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0.03)');
    } else {
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      grad.addColorStop(0.7, 'rgba(245, 158, 11, 0.22)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0.02)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range, oven.dir - OVEN_HALF_ARC, oven.dir + OVEN_HALF_ARC);
    ctx.closePath();
    ctx.fill();

    // Telegraph arc rim during warning
    if (!active) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, range, oven.dir - OVEN_HALF_ARC, oven.dir + OVEN_HALF_ARC);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Animated ember sparks during active blast
    if (active) {
      for (let i = 0; i < 11; i++) {
        const spread = ((i - 5) / 5.5) * OVEN_HALF_ARC * 0.92;
        const ang = oven.dir + spread;
        const dist = 36 + ((elapsed * 145 + i * 29) % (OVEN_BLAST_RANGE - 42));
        const r = i % 2 === 0 ? 3.4 : 2.3;
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : '#FEF08A';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Ground shadow under stove
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 36, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  if (sprites.oven) {
    ctx.drawImage(sprites.oven, -42, -46, 84, 84);
  } else {
    ctx.fillStyle = '#1F2937';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-28, -26, 56, 52, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.fillRect(-16, -6, 32, 20);
  }

  ctx.restore();
}

function drawPickups(ctx, pickups) {
  for (const item of pickups) {
    if (item.collected) continue;
    const lift = Math.sin(item.bobPhase) * 3.5;
    ctx.save();
    ctx.translate(item.x, item.y + lift);

    // Subtle soft glow
    ctx.fillStyle = item.kind === 'stamp' ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 191, 36, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'stamp') {
      // Postage stamp pickup
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-16, -12, 32, 24, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-7, -6, 14, 12);
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Golden corn kernel cob icon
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

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(-2.5, -5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawDecoysAndRipples(ctx, state) {
  for (const rp of state.ripples) {
    const alpha = Math.max(0, Math.min(1, rp.life / rp.maxLife));
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.95})`;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.85})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    // Landed envelope icon in ripple center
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

    ctx.fillStyle = '#DC2626';
    ctx.fillRect(rp.x + 5, rp.y - 7, 5, 5);
    ctx.restore();
  }

  for (const letter of state.flyingDecoys) {
    const px = letter.startX + (letter.landX - letter.startX) * letter.t;
    const arcLift = Math.sin(letter.t * Math.PI) * 52;
    const py = letter.startY + (letter.landY - letter.startY) * letter.t - arcLift;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(px, letter.startY + (letter.landY - letter.startY) * letter.t + 6, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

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
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.lineTo(0, 2);
    ctx.lineTo(12, -8);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFarmerWithVision(ctx, farmer, walls, sprites) {
  // 1. Physically raycasted flashlight vision cone (blocked by crates/walls!)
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
    coneGrad.addColorStop(0, 'rgba(239, 68, 68, 0.62)');
    coneGrad.addColorStop(0.65, 'rgba(220, 38, 38, 0.28)');
    coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0.04)');
  } else if (farmer.aiState === 'investigate') {
    coneGrad.addColorStop(0, 'rgba(249, 115, 22, 0.58)');
    coneGrad.addColorStop(0.65, 'rgba(245, 158, 11, 0.26)');
    coneGrad.addColorStop(1, 'rgba(245, 158, 11, 0.04)');
  } else {
    coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
    coneGrad.addColorStop(0.65, 'rgba(250, 204, 21, 0.22)');
    coneGrad.addColorStop(1, 'rgba(250, 204, 21, 0.03)');
  }

  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i++) {
    ctx.lineTo(poly[i].x, poly[i].y);
  }
  ctx.closePath();
  ctx.fill();

  // Crisp subtle edge highlight on vision cone
  ctx.strokeStyle =
    farmer.aiState === 'chase'
      ? 'rgba(248, 113, 113, 0.45)'
      : farmer.aiState === 'investigate'
        ? 'rgba(251, 146, 60, 0.4)'
        : 'rgba(254, 240, 138, 0.3)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // 2. Farmer character sprite
  ctx.save();
  ctx.translate(farmer.x, farmer.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 29, 32, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  const facingRight = Math.cos(farmer.facing) > 0.12;
  const bob = Math.abs(Math.sin(farmer.stridePhase)) * 4.5;

  if (sprites.farmer) {
    ctx.save();
    ctx.translate(0, -bob);
    if (facingRight) ctx.scale(-1, 1);
    ctx.drawImage(sprites.farmer, -49, -58, 98, 108);
    ctx.restore();
  } else {
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Alert state badge (? or !)
  if (farmer.aiState !== 'patrol') {
    const isChase = farmer.aiState === 'chase';
    ctx.fillStyle = isChase ? '#EF4444' : '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const glyph = isChase ? '!' : '?';
    ctx.strokeText(glyph, 0, -64);
    ctx.fillText(glyph, 0, -64);
  }

  ctx.restore();
}

function drawBarnaby(ctx, state, sprites) {
  const b = state.barnaby;
  const flickerSkip = b.invuln > 0 && Math.floor(state.elapsed * 18) % 2 === 0;
  if (flickerSkip) return;

  // Dash afterimage trail
  if (sprites.turkey && b.trail.length > 0) {
    for (const ghost of b.trail) {
      ctx.save();
      ctx.globalAlpha = ghost.alpha * 0.42;
      ctx.translate(ghost.x, ghost.y);
      if (Math.cos(ghost.facing) < -0.15) ctx.scale(-1, 1);
      ctx.drawImage(sprites.turkey, -46, -46, 92, 88);
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(b.x, b.y);

  // Orbiting objective chevron pointing to Manifest or unlocked Exit
  const goal = state.manifestGrabbed ? state.exitDoor : state.manifest;
  const objAngle = Math.atan2(goal.y - b.y, goal.x - b.x);
  ctx.save();
  ctx.rotate(objAngle);
  ctx.fillStyle = state.manifestGrabbed ? '#2DD4BF' : '#FDE047';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(57, 0);
  ctx.lineTo(43, -8);
  ctx.lineTo(43, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Subtle green stealth shield halo when hidden motionless in Parcel Box
  const hiddenNow = b.inBox && !b.moving;
  if (hiddenNow) {
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 18, 42, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 24, 34, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const squash = 1 + b.boxPop * 0.14;
  const stretch = 1 - b.boxPop * 0.1;

  if (b.inBox && sprites.parcelBox) {
    ctx.save();
    ctx.scale(squash, stretch);
    ctx.drawImage(sprites.parcelBox, -44, -44, 88, 84);
    ctx.restore();

    ctx.fillStyle = '#4ADE80';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.6;
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('PARCEL BOX', 0, -48);
    ctx.fillText('PARCEL BOX', 0, -48);
  } else if (sprites.turkey) {
    const facingLeft = Math.cos(b.facing) < -0.15;
    const hop = b.moving ? Math.abs(Math.sin(b.waddlePhase)) * 6 : 0;
    ctx.save();
    ctx.translate(0, -hop);
    ctx.scale(facingLeft ? -squash : squash, stretch);
    ctx.drawImage(sprites.turkey, -48, -48, 96, 92);
    ctx.restore();
  } else {
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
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
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(tx, ty, 11, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(tx, ty, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTopHud(ctx, state, stageSpec, muted) {
  // Navy bar with subtle bottom trim
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, CANVAS_W, HUD_HEIGHT);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, HUD_HEIGHT - 3, CANVAS_W, 3);

  // Stage Title + Objective
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FBBF24';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText(`STAGE ${state.stageIndex + 1}/3: ${stageSpec.title.toUpperCase()}`, 22, 34);

  ctx.fillStyle = state.manifestGrabbed ? '#5EEAD4' : '#CBD5E1';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(
    state.manifestGrabbed
      ? 'EXIT UNLOCKED — REACH THE GREEN EXIT DOOR!'
      : 'OBJECTIVE: GRAB THE GOLDEN MANIFEST',
    22,
    59,
  );

  // Score
  ctx.fillStyle = '#FFFBEB';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(`SCORE ${Math.floor(state.score)}`, 448, 49);

  // Decoy Letters count
  ctx.fillStyle = '#38BDF8';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText(`DECOY LETTERS: ${state.decoyCount}`, 592, 49);

  // Teal DASH Stamina Pill
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(796, 28, 128, 28, 7);
  ctx.fill();
  ctx.stroke();

  const fillW = Math.max(0, (122 * state.barnaby.stamina) / 100);
  if (fillW > 0) {
    ctx.fillStyle = '#14B8A6';
    ctx.beginPath();
    ctx.roundRect(799, 31, fillW, 22, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(801, 32, Math.max(0, fillW - 4), 7);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DASH', 860, 46);

  // Dynamic Stealth Badge
  const isSpotted = state.farmers.some((f) => f.aiState === 'chase');
  const isHidden = state.barnaby.inBox && !state.barnaby.moving;
  const badgeColor = isSpotted ? '#DC2626' : isHidden ? '#16A34A' : '#334155';
  const badgeLabel = isSpotted ? 'SPOTTED!' : isHidden ? 'HIDDEN' : 'SNEAKING';

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(940, 27, 118, 30, 7);
  ctx.fill();
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.fillText(badgeLabel, 999, 47);

  // 3 Hearts
  for (let i = 0; i < 3; i++) {
    drawGlossyHeart(ctx, 1098 + i * 34, 44, 15, i < state.hearts);
  }

  // Audio Toggle Indicator
  ctx.fillStyle = muted ? '#64748B' : '#CBD5E1';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? '[M] OFF' : '[M] SFX', CANVAS_W - 18, 46);
}

function drawTitleOverlay(ctx, bestScore, sprites) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Parchment dispatch card with bold comic outline & drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.roundRect(196, 102, 904, 518, 22);
  ctx.fill();

  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(188, 94, 904, 518, 22);
  ctx.fill();
  ctx.stroke();

  // Warm top ribbon inside card
  ctx.fillStyle = '#FEF3C7';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(204, 110, 872, 152, 14);
  ctx.fill();
  ctx.stroke();

  if (sprites.turkey) ctx.drawImage(sprites.turkey, 214, 124, 116, 118);
  if (sprites.parcelBox) ctx.drawImage(sprites.parcelBox, 950, 128, 112, 110);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#B45309';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText('GOBBLE EXPRESS · TOP-DOWN TURKEY STEALTH HEIST', CANVAS_W / 2, 150);

  // Bold comic title with clean separation from flanking sprites
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillStyle = '#F59E0B';
  ctx.fillText('GOBBLE UNDERCOVER', CANVAS_W / 2 + 2, 216);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeText('GOBBLE UNDERCOVER', CANVAS_W / 2, 213);
  ctx.fillStyle = '#0F172A';
  ctx.fillText('GOBBLE UNDERCOVER', CANVAS_W / 2, 213);

  ctx.fillStyle = '#334155';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Courier Barnaby spotted his own name on the Thanksgiving Dinner Menu!', CANVAS_W / 2, 296);
  ctx.fillStyle = '#475569';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Steal the Golden Manifest across 3 escalating stages — evade Farmers, Ovens & Knives.', CANVAS_W / 2, 324);

  const controls = [
    ['WASD / ARROWS', '8-Way Sneaking'],
    ['HOLD SPACE / E', 'Parcel Box Disguise'],
    ['MOUSE + CLICK', 'Throw Decoy Letter'],
    ['SHIFT', 'Feather Dash (Invuln)'],
  ];

  controls.forEach(([keyLabel, desc], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 252 + col * 394;
    const by = 352 + row * 56;

    ctx.fillStyle = '#F1F5F9';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 382, 44, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(bx + 10, by + 8, 152, 28, 6);
    ctx.fill();

    ctx.fillStyle = '#FDE047';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(keyLabel, bx + 86, by + 27);

    ctx.fillStyle = '#1E293B';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(desc, bx + 176, by + 27);
  });

  // Prominent Start Button
  const btn = UI_BUTTONS.start;
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 23px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START HEIST [ENTER / CLICK]', CANVAS_W / 2, btn.y + 40);

  // Footer note
  ctx.fillStyle = '#64748B';
  ctx.font = '700 13px system-ui, sans-serif';
  const bestText = bestScore > 0 ? `Best Score: ${bestScore}   ·   ` : '';
  ctx.fillText(`${bestText}[P / ESC] Pause   ·   [M] Toggle Audio`, CANVAS_W / 2, 586);
}

function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(380, 224, 520, 260, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillText('HEIST PAUSED', CANVAS_W / 2, 304);

  ctx.fillStyle = '#475569';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Press P or Esc to resume sneaking · Press M to mute SFX', CANVAS_W / 2, 348);

  const btn = UI_BUTTONS.resume;
  ctx.fillStyle = '#0D9488';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText('RESUME HEIST [P / CLICK]', CANVAS_W / 2, btn.y + 35);
}

function drawEndOverlay(ctx, state, bestScore, sprites) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.roundRect(218, 122, 860, 476, 22);
  ctx.fill();

  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(210, 114, 860, 476, 22);
  ctx.fill();
  ctx.stroke();

  // Accent header band
  ctx.fillStyle = state.escaped ? '#CCFBF1' : '#FEE2E2';
  ctx.strokeStyle = state.escaped ? '#14B8A6' : '#F87171';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(226, 130, 828, 126, 14);
  ctx.fill();
  ctx.stroke();

  if (state.escaped && sprites.turkey) {
    ctx.drawImage(sprites.turkey, 238, 140, 102, 104);
  } else if (!state.escaped && sprites.farmer) {
    ctx.drawImage(sprites.farmer, 238, 136, 98, 108);
  }
  if (sprites.parcelBox) {
    ctx.drawImage(sprites.parcelBox, 944, 144, 98, 96);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = state.escaped ? '#0F766E' : '#B91C1C';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText(
    state.escaped ? 'GOBBLE EXPRESS · MISSION COMPLETE' : 'THANKSGIVING DINNER ALERT',
    CANVAS_W / 2,
    168,
  );

  ctx.fillStyle = state.escaped ? '#0D9488' : '#DC2626';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText(
    state.escaped ? 'SPECIAL DELIVERY: ESCAPED!' : 'BUSTED FOR DINNER!',
    CANVAS_W / 2,
    220,
  );

  // Score Summary Cards
  const cards = [
    ['FINAL SCORE', String(Math.floor(state.score)), '#0F172A'],
    ['BEST SCORE', String(bestScore), '#B45309'],
    ['STAGE REACHED', `${state.stageIndex + 1} / ${STAGES.length}`, '#0D9488'],
  ];

  cards.forEach(([label, value, color], idx) => {
    const cx = 290 + idx * 242;
    const cy = 286;
    ctx.fillStyle = '#F1F5F9';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 216, 96, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(label, cx + 108, cy + 32);

    ctx.fillStyle = color;
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.fillText(value, cx + 108, cy + 74);
  });

  ctx.fillStyle = '#475569';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(
    state.escaped
      ? 'Barnaby delivered himself safely off the Thanksgiving menu!'
      : 'Use your Parcel Box (Space/E) and Decoy Letters (Click) to outsmart the Farmer.',
    CANVAS_W / 2,
    424,
  );

  const btn = UI_BUTTONS.restart;
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('PLAY AGAIN [ENTER / CLICK]', CANVAS_W / 2, btn.y + 39);
}

export function createHeistRenderer(canvas, sprites) {
  const ctx = canvas.getContext('2d');

  function renderFrame(state, viewMode, bestScore, muted, pointer) {
    const stageSpec = STAGES[state.stageIndex] || STAGES[0];
    ctx.save();

    if (state.trauma > 0) {
      const mag = state.trauma * 0.75;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawArenaFloor(ctx, stageSpec, sprites);
    drawKnifeTracksAndBlades(ctx, state.knives);

    for (const wall of state.walls) {
      drawObstacle(ctx, wall, stageSpec);
    }

    drawExitDoor(ctx, state.exitDoor, state.manifestGrabbed, state.elapsed);
    if (!state.manifestGrabbed) {
      drawGoldenManifest(ctx, state.manifest, state.elapsed);
    }

    for (const oven of state.ovens) {
      drawOvenHazard(ctx, oven, state.elapsed, sprites);
    }

    drawPickups(ctx, state.pickups);
    drawDecoysAndRipples(ctx, state);

    for (const farmer of state.farmers) {
      drawFarmerWithVision(ctx, farmer, state.walls, sprites);
    }

    for (const knife of state.knives) {
      drawSpinningKnife(ctx, knife);
    }

    drawBarnaby(ctx, state, sprites);

    if (viewMode === VIEW_PLAY) {
      drawAimGuide(ctx, state, pointer);
    }

    // Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Comic popups
    for (const pop of state.callouts) {
      const alpha = Math.min(1, pop.life / 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeText(pop.label, pop.x, pop.y);
      ctx.fillStyle = pop.fill;
      ctx.fillText(pop.label, pop.x, pop.y);
      ctx.restore();
    }

    // Top HUD
    drawTopHud(ctx, state, stageSpec, muted);

    // Stage transition announcement toast during live play
    if (viewMode === VIEW_PLAY && state.stageBannerTimer > 0 && state.stageBannerText) {
      const alpha = Math.min(1, state.stageBannerTimer / 0.45);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(CANVAS_W / 2 - 230, HUD_HEIGHT + 16, 460, 42, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.font = '900 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.stageBannerText, CANVAS_W / 2, HUD_HEIGHT + 43);
      ctx.restore();
    }

    // Stage 1 bottom control hint bar
    if (viewMode === VIEW_PLAY && state.stageIndex === 0) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(304, CANVAS_H - 38, 672, 26, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F1F5F9';
      ctx.font = '700 12.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'WASD / Arrows: Sneak   ·   Hold SPACE / E: Parcel Box   ·   Left Click: Throw Decoy   ·   SHIFT: Dash',
        CANVAS_W / 2,
        CANVAS_H - 21,
      );
    }

    if (viewMode === VIEW_TITLE) {
      drawTitleOverlay(ctx, bestScore, sprites);
    } else if (viewMode === VIEW_PAUSED) {
      drawPauseOverlay(ctx);
    } else if (viewMode === VIEW_OVER) {
      drawEndOverlay(ctx, state, bestScore, sprites);
    }

    ctx.restore();
  }

  return { renderFrame };
}
