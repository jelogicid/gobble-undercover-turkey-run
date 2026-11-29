import { HUD_HEIGHT, INK_DARK, OVEN_BLAST_RANGE, OVEN_HALF_ARC, OVEN_TEMP_LABEL } from './config.js';
import { computeVisionPolygon } from './geometry.js';

/**
 * Dedicated Thanksgiving hazard renderer: roaring 450°F roasting ovens with hearth glow,
 * forged-steel spinning carving knives with motion arcs, simmering gravy, and searchlights.
 */
export function drawRoaringOvenHazard(ctx, oven, elapsed, sprites) {
  ctx.save();
  ctx.translate(oven.x, oven.y);

  const firingUp = Math.sin(oven.dir) < -0.3;
  const mouthY = firingUp ? -24 : 18;

  if (oven.phaseState === 'warn' || oven.phaseState === 'active') {
    const active = oven.phaseState === 'active';
    const pulse = 1 + Math.sin(elapsed * 22) * 0.05;
    const range = (active ? OVEN_BLAST_RANGE : OVEN_BLAST_RANGE * (0.65 + oven.heatRatio * 0.35)) * pulse;

    ctx.save();
    ctx.translate(0, mouthY);
    const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, range);
    if (active) {
      grad.addColorStop(0, 'rgba(255, 255, 230, 0.98)');
      grad.addColorStop(0.28, 'rgba(253, 224, 71, 0.9)');
      grad.addColorStop(0.58, 'rgba(249, 115, 22, 0.76)');
      grad.addColorStop(0.84, 'rgba(220, 38, 38, 0.45)');
      grad.addColorStop(1, 'rgba(220, 38, 38, 0.02)');
    } else {
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.58)');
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
      for (let t = -2; t <= 2; t++) {
        const ang = oven.dir + t * (OVEN_HALF_ARC * 0.34);
        const len = range * (0.76 + Math.sin(elapsed * 18 + t * 2.1) * 0.14);
        ctx.fillStyle = t === 0 ? 'rgba(254, 249, 195, 0.84)' : 'rgba(251, 146, 60, 0.62)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang - 0.14) * 20, Math.sin(ang - 0.14) * 20);
        ctx.quadraticCurveTo(
          Math.cos(ang) * len * 0.64,
          Math.sin(ang) * len * 0.64,
          Math.cos(ang) * len,
          Math.sin(ang) * len,
        );
        ctx.quadraticCurveTo(
          Math.cos(ang) * len * 0.58,
          Math.sin(ang) * len * 0.58,
          Math.cos(ang + 0.14) * 20,
          Math.sin(ang + 0.14) * 20,
        );
        ctx.closePath();
        ctx.fill();
      }

      for (let i = 0; i < 14; i++) {
        const spread = ((i - 6.5) / 7) * OVEN_HALF_ARC * 0.94;
        const ang = oven.dir + spread;
        const dist = 28 + ((elapsed * 165 + i * 27) % (OVEN_BLAST_RANGE - 34));
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : '#FEF08A';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, i % 2 === 0 ? 4.0 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(0, 30, 44, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  if (firingUp) {
    // Bottom-wall cast-iron broiler oven oriented facing upward into the arena
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-42, -30, 84, 62, 10);
    ctx.fill();
    ctx.stroke();

    // Brushed cast-iron top deck & glowing open broiler grill mouth facing upward
    ctx.fillStyle = '#44403C';
    ctx.beginPath();
    ctx.roundRect(-35, -24, 70, 48, 6);
    ctx.fill();

    const mouthGlow = ctx.createLinearGradient(0, -30, 0, -6);
    mouthGlow.addColorStop(0, oven.phaseState === 'active' ? '#FEF08A' : '#FB923C');
    mouthGlow.addColorStop(1, oven.phaseState === 'cooled' ? '#38BDF8' : '#DC2626');
    ctx.fillStyle = mouthGlow;
    ctx.beginPath();
    ctx.roundRect(-28, -28, 56, 18, 5);
    ctx.fill();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cast-iron grill grates over glowing broiler mouth
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 2.6;
    for (let gx = -18; gx <= 18; gx += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, -28);
      ctx.lineTo(gx, -10);
      ctx.stroke();
    }

    // Brass temperature dial knobs on back panel
    ctx.fillStyle = '#D97706';
    for (const kx of [-20, 0, 20]) {
      ctx.beginPath();
      ctx.arc(kx, 14, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (sprites.oven) {
    ctx.drawImage(sprites.oven, -50, -52, 100, 100);
  }

  // Crisp readable 450°F Roasting Oven badge positioned cleanly inside arena bounds
  const badgeY = oven.y < HUD_HEIGHT + 92 ? 22 : firingUp ? -14 : -64;
  if (oven.phaseState === 'active' || oven.phaseState === 'warn') {
    const isHot = oven.phaseState === 'active';
    ctx.fillStyle = isHot ? '#DC2626' : '#D97706';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-34, badgeY, 68, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(OVEN_TEMP_LABEL, 0, badgeY + 15);
  } else if (oven.phaseState === 'cooled') {
    ctx.fillStyle = '#0284C7';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-36, badgeY, 72, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COOLED', 0, badgeY + 15);
  }

  ctx.restore();
}

export function drawFlyingCarvingKnife(ctx, knife) {
  ctx.save();

  // Subtle floor danger shimmer along patrol arc
  const corridorGrad = ctx.createLinearGradient(knife.ax, knife.ay, knife.bx, knife.by);
  corridorGrad.addColorStop(0, 'rgba(248, 113, 113, 0.03)');
  corridorGrad.addColorStop(0.5, 'rgba(248, 113, 113, 0.14)');
  corridorGrad.addColorStop(1, 'rgba(248, 113, 113, 0.03)');
  ctx.strokeStyle = corridorGrad;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(knife.ax, knife.ay);
  ctx.lineTo(knife.bx, knife.by);
  ctx.stroke();

  ctx.translate(knife.x, knife.y);
  ctx.scale(1.22, 1.22);

  // Sweeping forged-steel & warm crimson motion arc
  ctx.save();
  ctx.rotate(knife.spinAngle);
  const slashGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, 38);
  slashGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
  slashGrad.addColorStop(0.6, 'rgba(239, 68, 68, 0.4)');
  slashGrad.addColorStop(1, 'rgba(254, 240, 138, 0.65)');
  ctx.strokeStyle = slashGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 33, -1.45, 0.3);
  ctx.stroke();
  ctx.restore();

  // Soft warm floor shadow
  ctx.fillStyle = 'rgba(15, 8, 4, 0.48)';
  ctx.beginPath();
  ctx.ellipse(4, 13, 27, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(knife.spinAngle);

  // Brushed forged-steel chef's carving blade (painterly metallic shading, no stark white sticker look)
  const bladeGrad = ctx.createLinearGradient(-16, -12, 42, 10);
  bladeGrad.addColorStop(0, '#64748B');
  bladeGrad.addColorStop(0.32, '#CBD5E1');
  bladeGrad.addColorStop(0.58, '#E2E8F0');
  bladeGrad.addColorStop(0.82, '#94A3B8');
  bladeGrad.addColorStop(1, '#475569');
  ctx.fillStyle = bladeGrad;
  ctx.strokeStyle = '#261710';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14, -10.5);
  ctx.lineTo(27, -12);
  ctx.quadraticCurveTo(39, -6, 42, 3);
  ctx.lineTo(-14, 10.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sharp beveled cutting edge highlight
  ctx.strokeStyle = 'rgba(255, 250, 235, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-10, 7);
  ctx.lineTo(36, 2.5);
  ctx.stroke();

  // Forged spine shadow line
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-12, -7);
  ctx.lineTo(25, -8.5);
  ctx.stroke();

  // Brass bolster & rich walnut wood handle with brass rivets
  ctx.fillStyle = '#B45309';
  ctx.fillRect(-17, -8.5, 5, 17);
  ctx.strokeRect(-17, -8.5, 5, 17);

  const handleGrad = ctx.createLinearGradient(-40, -7, -17, 7);
  handleGrad.addColorStop(0, '#5C341A');
  handleGrad.addColorStop(1, '#2D170B');
  ctx.fillStyle = handleGrad;
  ctx.beginPath();
  ctx.roundRect(-40, -7, 23, 14, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(-32, 0, 2.2, 0, Math.PI * 2);
  ctx.arc(-23, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawHotGravyPuddles(ctx, puddles, elapsed) {
  for (const g of puddles) {
    ctx.save();
    ctx.translate(g.x, g.y);

    const grad = ctx.createRadialGradient(-g.rx * 0.2, -g.ry * 0.2, 6, 0, 0, g.rx);
    grad.addColorStop(0, 'rgba(180, 83, 9, 0.94)');
    grad.addColorStop(0.7, 'rgba(120, 53, 15, 0.88)');
    grad.addColorStop(1, 'rgba(69, 26, 3, 0.86)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, g.rx, g.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(254, 240, 138, 0.32)';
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
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 3.6;
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('HOT GRAVY', 0, g.ry + 16);
    ctx.fillText('HOT GRAVY', 0, g.ry + 16);
    ctx.restore();
  }
}

export function drawSearchlights(ctx, state) {
  for (const sl of state.searchlights) {
    if (state.valveCooldown <= 0) {
      const poly = computeVisionPolygon(sl.x, sl.y, sl.angle, sl.halfArc, sl.range, state.walls, 22);
      ctx.save();
      const grad = ctx.createRadialGradient(sl.x, sl.y, 10, sl.x, sl.y, sl.range);
      if (sl.alerted) {
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.76)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
      } else {
        grad.addColorStop(0, 'rgba(186, 230, 253, 0.68)');
        grad.addColorStop(0.65, 'rgba(56, 189, 248, 0.3)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.03)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = sl.alerted ? 'rgba(248, 113, 113, 0.85)' : 'rgba(186, 230, 253, 0.62)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK_DARK;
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
