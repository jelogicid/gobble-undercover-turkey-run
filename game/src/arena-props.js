import { INK_DARK } from './config.js';

/**
 * Painterly arena props and interactive heist objectives: warm oak timber crates,
 * rustic butcher-block kitchen islands, crimson velvet banquet tables, caged turkey buddies,
 * sabotage menus/valves, golden manifests, wax-sealed pickups, decoys, and escape exits.
 */
export function drawPainterlyObstacle(ctx, wall, stageSpec) {
  ctx.save();

  // Warm grounded drop shadow with bevel depth
  ctx.fillStyle = 'rgba(14, 7, 3, 0.56)';
  ctx.beginPath();
  ctx.roundRect(wall.x + 7, wall.y + 11, wall.w, wall.h, 10);
  ctx.fill();

  // Use warm rustic oak palette for kitchen butcher-blocks so they harmonize with brick/stone art
  const outerTop = wall.style === 'counter' ? '#8C5229' : stageSpec.crateInner;
  const outerMid = wall.style === 'counter' ? '#6D3B1B' : stageSpec.crateFill;
  const outerBot = wall.style === 'counter' ? '#49250E' : stageSpec.crateAccent;

  const bodyGrad = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h);
  bodyGrad.addColorStop(0, outerTop);
  bodyGrad.addColorStop(0.55, outerMid);
  bodyGrad.addColorStop(1, outerBot);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(wall.x, wall.y, wall.w, wall.h, 9);
  ctx.fill();

  // Soft warm top-left rim highlight for painterly 3D bevel
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.28)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(wall.x + 2, wall.y + 2, wall.w - 4, wall.h - 4, 7);
  ctx.stroke();

  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(wall.x, wall.y, wall.w, wall.h, 9);
  ctx.stroke();

  const inset = 7;
  const ix = wall.x + inset;
  const iy = wall.y + inset;
  const iw = wall.w - inset * 2;
  const ih = wall.h - inset * 2;

  if (wall.style === 'crate' || wall.style === 'pantry') {
    const plankGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
    plankGrad.addColorStop(0, stageSpec.crateInner);
    plankGrad.addColorStop(1, stageSpec.crateFill);
    ctx.fillStyle = plankGrad;
    ctx.beginPath();
    ctx.roundRect(ix, iy, iw, ih, 5);
    ctx.fill();
    ctx.strokeStyle = stageSpec.crateAccent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(46, 22, 8, 0.36)';
    ctx.lineWidth = 1.6;
    if (iw > ih) {
      for (let py = iy + 12; py < iy + ih - 6; py += 12) {
        ctx.beginPath();
        ctx.moveTo(ix + 4, py);
        ctx.lineTo(ix + iw - 4, py);
        ctx.stroke();
      }
    } else {
      for (let px = ix + 14; px < ix + iw - 6; px += 14) {
        ctx.beginPath();
        ctx.moveTo(px, iy + 4);
        ctx.lineTo(px, iy + ih - 4);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#3B2C22';
    const corners = [
      [ix + 3, iy + 3],
      [ix + iw - 11, iy + 3],
      [ix + 3, iy + ih - 11],
      [ix + iw - 11, iy + ih - 11],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx, cy, 8, 8);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(cx + 4, cy + 4, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3B2C22';
    }
  } else if (wall.style === 'counter') {
    // Rustic warm maple butcher-block kitchen island with plank grain, chopping board, copper skillet & herb sprig
    const woodGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
    woodGrad.addColorStop(0, '#B8743E');
    woodGrad.addColorStop(0.5, '#995929');
    woodGrad.addColorStop(1, '#6E3B16');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.roundRect(ix, iy, iw, ih, 5);
    ctx.fill();

    // Butcher-block end-grain plank lines
    ctx.strokeStyle = 'rgba(45, 20, 8, 0.36)';
    ctx.lineWidth = 1.5;
    if (iw > ih) {
      for (let py = iy + 11; py < iy + ih - 5; py += 11) {
        ctx.beginPath();
        ctx.moveTo(ix + 4, py);
        ctx.lineTo(ix + iw - 4, py);
        ctx.stroke();
      }
    } else {
      for (let px = ix + 12; px < ix + iw - 5; px += 12) {
        ctx.beginPath();
        ctx.moveTo(px, iy + 4);
        ctx.lineTo(px, iy + ih - 4);
        ctx.stroke();
      }
    }

    // Warm parchment/maple cutting board inset
    const bx = iw > ih ? wall.x + 22 : wall.x + 11;
    const by = iw > ih ? wall.y + 11 : wall.y + 22;
    const bw = iw > ih ? Math.min(84, iw - 48) : wall.w - 22;
    const bh = iw > ih ? wall.h - 22 : Math.min(72, ih - 48);
    const boardGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    boardGrad.addColorStop(0, '#E7B97A');
    boardGrad.addColorStop(1, '#C48A47');
    ctx.fillStyle = boardGrad;
    ctx.strokeStyle = '#4A260F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 4);
    ctx.fill();
    ctx.stroke();

    // Sage/rosemary sprig garnish on cutting board
    ctx.strokeStyle = '#3F6212';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.32, by + bh * 0.65);
    ctx.lineTo(bx + bw * 0.68, by + bh * 0.35);
    ctx.stroke();

    // Copper roasting pan with handle & warm specular highlight
    const px = iw > ih ? wall.x + wall.w - 34 : wall.x + wall.w / 2;
    const py = iw > ih ? wall.y + wall.h / 2 : wall.y + wall.h - 32;
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (iw > ih ? 16 : 0), py + (iw > ih ? -10 : 16));
    ctx.stroke();

    const copperGrad = ctx.createRadialGradient(px - 3, py - 3, 2, px, py, 14);
    copperGrad.addColorStop(0, '#FDBA74');
    copperGrad.addColorStop(0.55, '#C2410C');
    copperGrad.addColorStop(1, '#7C2D12');
    ctx.fillStyle = copperGrad;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (wall.style === 'table') {
    const clothGrad = ctx.createLinearGradient(ix, iy, ix, iy + ih);
    clothGrad.addColorStop(0, '#B91C1C');
    clothGrad.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = clothGrad;
    ctx.beginPath();
    ctx.roundRect(ix, iy, iw, ih, 5);
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(ix + 6, wall.y + wall.h / 2 - 8, iw - 12, 16);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.strokeRect(ix + 6, wall.y + wall.h / 2 - 8, iw - 12, 16);

    for (let px = wall.x + 36; px <= wall.x + wall.w - 36; px += 48) {
      for (const py of [wall.y + 16, wall.y + wall.h - 16]) {
        ctx.fillStyle = '#FFFBEB';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (wall.style === 'hay') {
    const hayGrad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
    hayGrad.addColorStop(0, '#F59E0B');
    hayGrad.addColorStop(0.55, '#D97706');
    hayGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = hayGrad;
    ctx.beginPath();
    ctx.roundRect(ix, iy, iw, ih, 5);
    ctx.fill();

    ctx.strokeStyle = 'rgba(254, 243, 199, 0.45)';
    ctx.lineWidth = 1.5;
    for (let s = 0; s < 8; s++) {
      const sx = ix + ((s * 37) % Math.max(12, iw - 10));
      const sy = iy + ((s * 29) % Math.max(12, ih - 10));
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 10, sy + 4);
      ctx.stroke();
    }

    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 3.5;
    for (const frac of [0.27, 0.73]) {
      ctx.beginPath();
      if (wall.w > wall.h) {
        const bx = wall.x + wall.w * frac;
        ctx.moveTo(bx, wall.y + 2);
        ctx.lineTo(bx, wall.y + wall.h - 2);
      } else {
        const by = wall.y + wall.h * frac;
        ctx.moveTo(wall.x + 2, by);
        ctx.lineTo(wall.x + wall.w - 2, by);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawCagedBuddyAndRescued(ctx, state, sprites) {
  if (state.cage) {
    const c = state.cage;
    ctx.save();
    ctx.translate(c.x, c.y);

    if (!c.rescued) {
      const pulse = 0.75 + Math.sin(state.elapsed * 5.5) * 0.25;
      const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 50);
      halo.addColorStop(0, `rgba(74, 222, 128, ${0.6 * pulse})`);
      halo.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.fill();

      if (sprites.cagedTurkey) ctx.drawImage(sprites.cagedTurkey, -38, -42, 76, 80);

      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 4;
      ctx.font = '900 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('RESCUE!', 0, -46);
      ctx.fillText('RESCUE!', 0, -46);
    } else {
      ctx.fillStyle = 'rgba(120, 53, 15, 0.55)';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-24, -15, 48, 30, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#86EFAC';
      ctx.font = '900 12px system-ui, sans-serif';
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
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 3.4;
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('THANKS!!', 0, -40);
    ctx.fillText('THANKS!!', 0, -40);
    ctx.restore();
  }
}

export function drawSabotageTarget(ctx, state) {
  const sab = state.sabotage;
  if (!sab) return;
  ctx.save();
  ctx.translate(sab.x, sab.y);

  if (!sab.done) {
    const pulse = 0.72 + Math.sin(state.elapsed * 5) * 0.28;
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
    glow.addColorStop(
      0,
      sab.kind === 'menu' ? `rgba(251, 191, 36, ${0.65 * pulse})` : `rgba(56, 189, 248, ${0.66 * pulse})`,
    );
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sab.kind === 'menu') {
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-29, -23, 58, 46, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = sab.done ? '#14532D' : '#1E293B';
    ctx.fillRect(-24, -18, 48, 36);

    ctx.fillStyle = sab.done ? '#4ADE80' : '#FCA5A5';
    ctx.font = '900 11.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sab.done ? 'TOFU' : 'MENU', 0, -2);
    ctx.fillStyle = '#FFFBEB';
    ctx.font = '800 10.5px system-ui, sans-serif';
    ctx.fillText(sab.done ? 'LOAF ✓' : 'TURKEY', 0, 12);

    if (!sab.done) {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 3.4;
      ctx.font = '900 12px system-ui, sans-serif';
      ctx.strokeText('SWAP MENU', 0, -29);
      ctx.fillText('SWAP MENU', 0, -29);
    }
  } else {
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = sab.done ? '#38BDF8' : '#EF4444';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + (sab.done ? 0.5 : 0);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -12, Math.sin(a) * -12);
      ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.stroke();
    }

    ctx.fillStyle = sab.done ? '#7DD3FC' : '#FCA5A5';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 3.6;
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = sab.done
      ? state.valveCooldown > 0
        ? `OFF ${state.valveCooldown.toFixed(1)}s`
        : 'VALVE ✓'
      : 'SHUTOFF';
    ctx.strokeText(label, 0, -29);
    ctx.fillText(label, 0, -29);
  }

  ctx.restore();
}

export function drawExitDoorAndVan(ctx, exitDoor, unlocked, elapsed) {
  ctx.save();
  ctx.translate(exitDoor.x, exitDoor.y);

  if (exitDoor.label === 'VAN') {
    const pulse = 0.72 + Math.sin(elapsed * 6) * 0.25;
    if (unlocked) {
      const glow = ctx.createRadialGradient(-28, 0, 8, -28, 0, 92);
      glow.addColorStop(0, `rgba(16, 185, 129, ${0.75 * pulse})`);
      glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-28, 0, 92, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = unlocked ? '#10B981' : '#334155';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-88, -98, 126, 36, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? 'ESCAPE VAN ▶' : 'LOCKED VAN', -25, -75);
    ctx.restore();
    return;
  }

  if (unlocked) {
    const pulse = 0.72 + Math.sin(elapsed * 6) * 0.25;
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 84);
    glow.addColorStop(0, `rgba(16, 185, 129, ${0.72 * pulse})`);
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = unlocked ? '#059669' : '#334155';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.roundRect(-30, -50, 60, 100, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = unlocked ? '#10B981' : '#475569';
  ctx.beginPath();
  ctx.roundRect(-22, -42, 44, 38, 5);
  ctx.roundRect(-22, 4, 44, 38, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 3.8;
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const text = unlocked ? exitDoor.label || 'EXIT' : 'LOCKED';
  ctx.strokeText(text, 2, -16);
  ctx.fillText(text, 2, -16);
  ctx.restore();
}

export function drawGoldenManifest(ctx, manifest, elapsed) {
  ctx.save();
  ctx.translate(manifest.x, manifest.y);
  const pulse = 1 + Math.sin(elapsed * 5.2) * 0.08;
  ctx.scale(pulse, pulse);

  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 60);
  halo.addColorStop(0, 'rgba(253, 224, 71, 0.96)');
  halo.addColorStop(0.55, 'rgba(245, 158, 11, 0.42)');
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 60, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FDE047';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-28, -18, 56, 36, 6);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-27, -17);
  ctx.lineTo(0, 4);
  ctx.lineTo(27, -17);
  ctx.stroke();

  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, 3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFBEB';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 3.8;
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText(manifest.label || 'MANIFEST', 0, 38);
  ctx.fillText(manifest.label || 'MANIFEST', 0, 38);
  ctx.restore();
}

export function drawPickups(ctx, pickups) {
  for (const item of pickups) {
    if (item.collected) continue;
    const lift = Math.sin(item.bobPhase) * 3.5;
    ctx.save();
    ctx.translate(item.x, item.y + lift);

    ctx.fillStyle = item.kind === 'stamp' ? 'rgba(56, 189, 248, 0.34)' : 'rgba(251, 191, 36, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'stamp') {
      // Warm parchment folded decoy envelope with crimson wax seal
      ctx.rotate(-0.12);
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-17, -12, 34, 24, 4);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-16, -11);
      ctx.lineTo(0, 2);
      ctx.lineTo(16, -11);
      ctx.stroke();

      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(0, 2, 4.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Harvest golden corn cob with green husk
      ctx.rotate(-0.35);
      ctx.fillStyle = '#16A34A';
      ctx.strokeStyle = INK_DARK;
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

export function drawDecoysAndRipples(ctx, state) {
  for (const rp of state.ripples) {
    const alpha = Math.max(0, Math.min(1, rp.life / rp.maxLife));
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.96})`;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.88})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rp.radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(rp.x - 15, rp.y - 11, 30, 22, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rp.x - 14, rp.y - 10);
    ctx.lineTo(rp.x, rp.y + 2);
    ctx.lineTo(rp.x + 14, rp.y - 10);
    ctx.stroke();
    ctx.restore();
  }

  for (const letter of state.flyingDecoys) {
    const px = letter.startX + (letter.landX - letter.startX) * letter.t;
    const py = letter.startY + (letter.landY - letter.startY) * letter.t - Math.sin(letter.t * Math.PI) * 52;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(letter.spin);
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-13, -9, 26, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
