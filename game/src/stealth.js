import {
  ARENA_PAD,
  CANVAS_H,
  CANVAS_W,
  DECOY_HEARING_RADIUS,
  HUD_HEIGHT,
  SFX_CUES,
  THROW_MAX_RANGE,
  TURKEY_HOP_COOLDOWN,
  TURKEY_HOP_DURATION,
  VALVE_SHUTDOWN_SEC,
} from './config.js';
import { clamp, resolveCircleVsBox } from './geometry.js';
import { checkHotGravyZones } from './hazards.js';

/**
 * Player stealth & agility verbs: Sneak, Parcel Box Disguise, Feather Dash,
 * Turkey Hop (vaults over Hot Gravy & low Carving Knives), Decoy Letters, and Side Missions.
 */
export function updateTurkeyMovementAndSkills(state, dt, controls, inputMemory, helpers, cues) {
  const b = state.barnaby;
  b.invuln = Math.max(0, b.invuln - dt);
  b.hurtFlash = Math.max(0, b.hurtFlash - dt);
  b.dashRemaining = Math.max(0, b.dashRemaining - dt);
  b.hopRemaining = Math.max(0, b.hopRemaining - dt);
  b.hopCooldown = Math.max(0, b.hopCooldown - dt);
  b.boxPop = Math.max(0, b.boxPop - dt * 4.5);
  state.gravySfxCooldown = Math.max(0, state.gravySfxCooldown - dt);

  if (b.dashRemaining <= 0) {
    const regenRate = state.perks.turbo_feathers ? 28 : 20;
    b.stamina = Math.min(100, b.stamina + regenRate * dt);
  }

  // Parcel Box disguise toggle
  const wantsBox = controls.holdingBox && b.dashRemaining <= 0 && b.hopRemaining <= 0;
  if (wantsBox && !inputMemory.prevBoxHeld) {
    b.boxPop = 1;
    helpers.spawnParticles(b.x, b.y + 8, ['#D97706', '#FEF3C7', '#92400E'], 6, 30, 90);
    cues.push(SFX_CUES.BOX_ENTER);
  } else if (!wantsBox && inputMemory.prevBoxHeld) {
    b.boxPop = 0.7;
    cues.push(SFX_CUES.BOX_EXIT);
  }
  inputMemory.prevBoxHeld = wantsBox;
  b.inBox = wantsBox;

  // Feather Dash burst (outrun farmers with brief invulnerability)
  if (controls.wantsDash && !inputMemory.prevDashHeld && b.stamina >= 35 && b.dashRemaining <= 0) {
    b.dashRemaining = 0.24;
    b.stamina -= 35;
    b.invuln = Math.max(b.invuln, 0.3);
    b.inBox = false;
    helpers.spawnParticles(b.x, b.y, ['#F59E0B', '#EA580C', '#FDE047'], 12, 70, 190);
    cues.push(SFX_CUES.DASH);
  }
  inputMemory.prevDashHeld = controls.wantsDash;

  // Turkey Hop / Vault (F or Right-Click): leaps over Carving Knives & Hot Gravy spills!
  if (controls.wantsHop && !inputMemory.prevHopHeld && b.hopCooldown <= 0 && b.hopRemaining <= 0) {
    b.hopRemaining = TURKEY_HOP_DURATION;
    b.hopCooldown = TURKEY_HOP_COOLDOWN;
    b.inBox = false;
    helpers.spawnParticles(b.x, b.y + 14, ['#FDE047', '#FFFBEB', '#38BDF8'], 9, 50, 145);
    helpers.spawnCallout(b.x, b.y - 34, 'HOP!', '#FDE047');
    cues.push(SFX_CUES.HOP);
  }
  inputMemory.prevHopHeld = controls.wantsHop;

  checkHotGravyZones(state);

  let moveX = controls.axisX;
  let moveY = controls.axisY;
  b.moving = moveX !== 0 || moveY !== 0;

  if (b.moving) {
    const mag = Math.hypot(moveX, moveY);
    moveX /= mag;
    moveY /= mag;
    b.facing = Math.atan2(moveY, moveX);
    b.waddlePhase += dt * (b.dashRemaining > 0 ? 22 : 14);
    if (!b.inBox && b.hopRemaining <= 0 && helpers.rng() < dt * 9) {
      helpers.spawnParticles(
        b.x,
        b.y + 18,
        b.inGravy ? ['#B45309', '#D97706'] : ['#E7E5E4', '#FDE68A'],
        1,
        14,
        38,
      );
    }
  }

  const baseSpeed =
    b.dashRemaining > 0
      ? state.perks.turbo_feathers
        ? 470
        : 420
      : b.hopRemaining > 0
        ? 295
        : b.inBox
          ? 84
          : state.perks.turbo_feathers
            ? 250
            : 230;
  const moveSpeed = b.inGravy && b.dashRemaining <= 0 ? baseSpeed * 0.56 : baseSpeed;

  if (b.inGravy && b.moving && b.dashRemaining <= 0 && state.gravySfxCooldown <= 0) {
    state.gravySfxCooldown = 0.42;
    cues.push(SFX_CUES.GRAVY);
  }

  b.x = clamp(b.x + moveX * moveSpeed * dt, ARENA_PAD, CANVAS_W - ARENA_PAD);
  b.y = clamp(b.y + moveY * moveSpeed * dt, HUD_HEIGHT + ARENA_PAD, CANVAS_H - ARENA_PAD);

  for (const wall of state.walls) {
    const resolved = resolveCircleVsBox(b.x, b.y, b.radius, wall);
    b.x = resolved.x;
    b.y = resolved.y;
  }

  if (b.dashRemaining > 0) {
    b.trail.push({ x: b.x, y: b.y, facing: b.facing, alpha: 0.65 });
  }
  for (let i = b.trail.length - 1; i >= 0; i--) {
    b.trail[i].alpha -= dt * 3.4;
    if (b.trail[i].alpha <= 0) b.trail.splice(i, 1);
  }
}

export function launchDecoyLetter(state, targetX, targetY) {
  if (state.finished || state.decoyCount <= 0) return false;
  const b = state.barnaby;
  const dx = targetX - b.x;
  const dy = targetY - b.y;
  const rawDist = Math.hypot(dx, dy);
  const dist = clamp(rawDist, 45, THROW_MAX_RANGE);
  const ang = rawDist > 1 ? Math.atan2(dy, dx) : b.facing;

  const landX = clamp(b.x + Math.cos(ang) * dist, ARENA_PAD + 14, CANVAS_W - ARENA_PAD - 14);
  const landY = clamp(b.y + Math.sin(ang) * dist, HUD_HEIGHT + ARENA_PAD + 8, CANVAS_H - ARENA_PAD - 14);

  state.decoyCount -= 1;
  state.flyingDecoys.push({
    startX: b.x,
    startY: b.y,
    landX,
    landY,
    t: 0,
    spin: 0,
  });
  return true;
}

export function updateDecoysAndRipples(state, dt, helpers, cues) {
  for (let i = state.flyingDecoys.length - 1; i >= 0; i--) {
    const letter = state.flyingDecoys[i];
    letter.t += dt * 2.9;
    letter.spin += dt * 11;
    if (letter.t >= 1) {
      state.ripples.push({
        x: letter.landX,
        y: letter.landY,
        radius: 14,
        life: 0.85,
        maxLife: 0.85,
      });
      helpers.spawnCallout(letter.landX, letter.landY - 18, 'SPECIAL DELIVERY!', '#38BDF8');
      cues.push(SFX_CUES.LETTER_LAND);

      const hearRadius = state.perks.express_stamps ? DECOY_HEARING_RADIUS * 1.35 : DECOY_HEARING_RADIUS;
      for (const farmer of state.farmers) {
        const distToDecoy = Math.hypot(farmer.x - letter.landX, farmer.y - letter.landY);
        if (farmer.aiState !== 'chase' && distToDecoy <= hearRadius) {
          farmer.aiState = 'investigate';
          farmer.investigateX = letter.landX;
          farmer.investigateY = letter.landY;
          farmer.stateTimer = 4.2;
          farmer.scanPhase = 0;
          cues.push(SFX_CUES.CURIOUS);
        }
      }
      state.flyingDecoys.splice(i, 1);
    }
  }

  for (let i = state.ripples.length - 1; i >= 0; i--) {
    const rp = state.ripples[i];
    rp.radius += 190 * dt;
    rp.life -= dt;
    if (rp.life <= 0) state.ripples.splice(i, 1);
  }
}

export function updateSideMissionsAndPickups(state, dt, helpers, cues) {
  const b = state.barnaby;

  // Side Mission 1: Rescue Caged Turkey Buddy
  if (state.cage && !state.cage.rescued && Math.hypot(b.x - state.cage.x, b.y - state.cage.y) < 44) {
    state.cage.rescued = true;
    state.rescuesCount += 1;
    state.comboMultiplier = Math.min(4, state.comboMultiplier + 1);
    const pts = 250 * state.comboMultiplier;
    state.score += pts;
    b.stamina = Math.min(100, b.stamina + 45);
    helpers.spawnParticles(state.cage.x, state.cage.y, ['#FDE047', '#F97316', '#A16207', '#FFFBEB'], 16, 70, 200);
    helpers.spawnCallout(state.cage.x, state.cage.y - 28, `+${pts} BUDDY RESCUED!`, '#4ADE80');
    cues.push(SFX_CUES.RESCUE);

    state.rescuedBuddies.push({
      x: state.cage.x,
      y: state.cage.y,
      tx: state.exitDoor.x - 40,
      ty: clamp(state.cage.y + (state.cage.y > 380 ? -150 : 150), HUD_HEIGHT + 80, CANVAS_H - 80),
      phase: 0,
      life: 2.8,
    });

    for (const farmer of state.farmers) {
      if (farmer.aiState !== 'chase' && Math.hypot(farmer.x - state.cage.x, farmer.y - state.cage.y) < 460) {
        farmer.aiState = 'investigate';
        farmer.investigateX = state.cage.x + 80;
        farmer.investigateY = state.cage.y;
        farmer.stateTimer = 3.5;
        farmer.scanPhase = 0;
      }
    }
  }

  for (let i = state.rescuedBuddies.length - 1; i >= 0; i--) {
    const buddy = state.rescuedBuddies[i];
    const dx = buddy.tx - buddy.x;
    const dy = buddy.ty - buddy.y;
    const d = Math.hypot(dx, dy);
    buddy.phase += dt * 20;
    buddy.life -= dt;
    if (d > 8) {
      buddy.x += (dx / d) * 285 * dt;
      buddy.y += (dy / d) * 285 * dt;
    }
    if (buddy.life <= 0 || d <= 12) {
      helpers.spawnParticles(buddy.x, buddy.y, ['#4ADE80', '#FDE047'], 8, 40, 120);
      state.rescuedBuddies.splice(i, 1);
    }
  }

  // Side Mission 2: Sabotage (Menu Swap -> Tofu Loaf OR Gas/Power Shutoff Valve)
  if (state.sabotage && !state.sabotage.done && Math.hypot(b.x - state.sabotage.x, b.y - state.sabotage.y) < 42) {
    state.sabotage.done = true;
    state.sabotagesCount += 1;
    state.comboMultiplier = Math.min(4, state.comboMultiplier + 1);
    if (state.sabotage.kind === 'menu') {
      const pts = 200 * state.comboMultiplier;
      state.score += pts;
      state.decoyCount += 1;
      state.hitstopTimer = 0.032;
      helpers.spawnParticles(state.sabotage.x, state.sabotage.y, ['#4ADE80', '#FFFBEB', '#FDE047'], 14);
      helpers.spawnCallout(state.sabotage.x, state.sabotage.y - 26, `TOFU SWAP! +${pts}`, '#4ADE80');
      for (const farmer of state.farmers) {
        farmer.sightRange = Math.max(200, farmer.sightRange * 0.82);
        if (farmer.aiState === 'patrol') {
          farmer.aiState = 'investigate';
          farmer.investigateX = farmer.x;
          farmer.investigateY = farmer.y;
          farmer.stateTimer = 3.0;
          farmer.suspicion = 0.35;
        }
      }
    } else {
      const pts = 175 * state.comboMultiplier;
      state.score += pts;
      state.hitstopTimer = 0.032;
      state.valveCooldown = VALVE_SHUTDOWN_SEC;
      helpers.spawnParticles(state.sabotage.x, state.sabotage.y, ['#38BDF8', '#E2E8F0', '#BAE6FD'], 18, 60, 190);
      const msg = state.searchlights.length > 0 ? `POWER CUT! +${pts}` : `OVENS COOLED! +${pts}`;
      helpers.spawnCallout(state.sabotage.x, state.sabotage.y - 26, msg, '#38BDF8');
    }
    cues.push(SFX_CUES.SABOTAGE);
  }

  // Collectibles: Corn & Postage Stamps
  for (const item of state.pickups) {
    if (item.collected) continue;
    item.bobPhase += dt * 4.2;
    if (Math.hypot(b.x - item.x, b.y - item.y) < 35) {
      item.collected = true;
      if (item.kind === 'stamp') {
        state.decoyCount += 1;
        state.score += 100 * state.comboMultiplier;
        helpers.spawnParticles(item.x, item.y, ['#38BDF8', '#FFFBEB', '#EF4444'], 9);
        helpers.spawnCallout(item.x, item.y - 18, `+${100 * state.comboMultiplier} · +1 DECOY`, '#7DD3FC');
        cues.push(SFX_CUES.STAMP);
      } else {
        state.score += 50 * state.comboMultiplier;
        b.stamina = Math.min(100, b.stamina + 28);
        helpers.spawnParticles(item.x, item.y, ['#FDE047', '#F59E0B', '#FFFBEB'], 8);
        helpers.spawnCallout(item.x, item.y - 18, `+${50 * state.comboMultiplier} CORN`, '#FDE047');
        cues.push(SFX_CUES.CORN);
      }
    }
  }
}
