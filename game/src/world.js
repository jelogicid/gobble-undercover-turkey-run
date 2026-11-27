import {
  ARENA_PAD,
  CAMPAIGN_PAR_TIME_SEC,
  CANVAS_H,
  CANVAS_W,
  DECOY_HEARING_RADIUS,
  HUD_HEIGHT,
  MAX_HEARTS,
  MODE_CAMPAIGN,
  MODE_OVERTIME,
  OVEN_BLAST_RANGE,
  OVEN_HALF_ARC,
  STAGES,
  STARTING_DECOYS,
  THROW_MAX_RANGE,
  VALVE_SHUTDOWN_SEC,
} from './config.js';
import { rngRange } from './random.js';

export const SFX_BOX_ENTER = 'box_enter';
export const SFX_BOX_EXIT = 'box_exit';
export const SFX_LETTER_LAND = 'letter_land';
export const SFX_DASH = 'dash';
export const SFX_CORN = 'corn';
export const SFX_STAMP = 'stamp';
export const SFX_MANIFEST = 'manifest';
export const SFX_RESCUE = 'rescue';
export const SFX_SABOTAGE = 'sabotage';
export const SFX_CURIOUS = 'curious';
export const SFX_SPOTTED = 'spotted';
export const SFX_HEARTBEAT = 'heartbeat';
export const SFX_GROOVE = 'groove';
export const SFX_OVEN_ROAR = 'oven_roar';
export const SFX_GRAVY = 'gravy';
export const SFX_PERK_DRAFT = 'perk_draft';
export const SFX_DAMAGE = 'damage';
export const SFX_STAGE_CLEAR = 'stage_clear';
export const SFX_VICTORY = 'victory';
export const SFX_CAUGHT = 'caught';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function resolveCircleVsBox(x, y, radius, box) {
  const nearestX = clamp(x, box.x, box.x + box.w);
  const nearestY = clamp(y, box.y, box.y + box.h);
  const dx = x - nearestX;
  const dy = y - nearestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return { x, y };
  }
  if (distSq < 1e-6) {
    const leftPen = Math.abs(x - box.x);
    const rightPen = Math.abs(box.x + box.w - x);
    const topPen = Math.abs(y - box.y);
    const botPen = Math.abs(box.y + box.h - y);
    const minPen = Math.min(leftPen, rightPen, topPen, botPen);
    if (minPen === leftPen) return { x: box.x - radius, y };
    if (minPen === rightPen) return { x: box.x + box.w + radius, y };
    if (minPen === topPen) return { x, y: box.y - radius };
    return { x, y: box.y + box.h + radius };
  }

  const dist = Math.sqrt(distSq);
  return {
    x: nearestX + (dx / dist) * radius,
    y: nearestY + (dy / dist) * radius,
  };
}

function rayBoxHitDistance(ox, oy, dx, dy, maxDist, box) {
  const invX = Math.abs(dx) > 1e-7 ? 1 / dx : 1e9;
  const invY = Math.abs(dy) > 1e-7 ? 1 / dy : 1e9;

  const t1 = (box.x - ox) * invX;
  const t2 = (box.x + box.w - ox) * invX;
  const t3 = (box.y - oy) * invY;
  const t4 = (box.y + box.h - oy) * invY;

  const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
  const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));

  if (tmax < 0 || tmin > tmax || tmin > maxDist) return maxDist;
  return tmin >= 0 ? tmin : maxDist;
}

export function hasLineOfSight(ax, ay, bx, by, walls) {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return true;
  const ux = dx / dist;
  const uy = dy / dist;

  for (const wall of walls) {
    const hitDist = rayBoxHitDistance(ax, ay, ux, uy, dist, wall);
    if (hitDist < dist - 2) return false;
  }
  return true;
}

/**
 * Casts a fan of rays across a farmer's vision cone so both renderer and AI
 * share exact wall-occluded flashlight shadow geometry.
 */
export function computeVisionPolygon(originX, originY, facing, halfArc, maxRange, walls, rayCount = 26) {
  const points = [{ x: originX, y: originY }];
  for (let i = 0; i <= rayCount; i++) {
    const angle = facing - halfArc + (halfArc * 2 * i) / rayCount;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    let bestDist = maxRange;

    for (const wall of walls) {
      const hit = rayBoxHitDistance(originX, originY, ux, uy, bestDist, wall);
      if (hit < bestDist) bestDist = hit;
    }

    if (ux < -1e-6) bestDist = Math.min(bestDist, (20 - originX) / ux);
    if (ux > 1e-6) bestDist = Math.min(bestDist, (CANVAS_W - 20 - originX) / ux);
    if (uy < -1e-6) bestDist = Math.min(bestDist, (HUD_HEIGHT + 16 - originY) / uy);
    if (uy > 1e-6) bestDist = Math.min(bestDist, (CANVAS_H - 18 - originY) / uy);

    bestDist = Math.max(0, bestDist);
    points.push({ x: originX + ux * bestDist, y: originY + uy * bestDist });
  }
  return points;
}

export function computeHeistRank(state) {
  if (!state.escaped && state.gameMode === MODE_CAMPAIGN) {
    return state.stageIndex >= 3 ? 'B' : 'C';
  }
  let pts = 0;
  if (state.alertsTriggered === 0) pts += 3;
  else if (state.alertsTriggered <= 2) pts += 1;
  if (state.rescuesCount >= 4) pts += 2;
  else if (state.rescuesCount >= 2) pts += 1;
  if (state.sabotagesCount >= 3) pts += 2;
  else if (state.sabotagesCount >= 1) pts += 1;
  if (state.elapsed <= CAMPAIGN_PAR_TIME_SEC) pts += 2;
  if (state.hearts === MAX_HEARTS) pts += 1;

  if (pts >= 8) return 'S+';
  if (pts >= 6) return 'S';
  if (pts >= 4) return 'A';
  return 'B';
}

export function createHeistSimulation(rng) {
  const state = {
    gameMode: MODE_CAMPAIGN,
    waveNumber: 1,
    elapsed: 0,
    stageIndex: 0,
    score: 0,
    hearts: MAX_HEARTS,
    decoyCount: STARTING_DECOYS,
    trauma: 0,
    manifestGrabbed: false,
    escaped: false,
    finished: false,
    stealthBonusEligible: true,
    alertsTriggered: 0,
    rescuesCount: 0,
    sabotagesCount: 0,
    valveCooldown: 0,
    lockdownFlash: 0,
    hitstopTimer: 0,
    heartbeatTimer: 0,
    grooveTimer: 0,
    grooveBeat: 0,
    gravySfxCooldown: 0,
    perks: {
      turbo_feathers: false,
      express_stamps: false,
      silent_box: false,
    },
    ambientMotes: [],
    stageBannerTimer: 0,
    stageBannerText: '',
    barnaby: {
      x: 112,
      y: 400,
      radius: 18,
      facing: 0,
      moving: false,
      inBox: false,
      inGravy: false,
      boxPop: 0,
      dashRemaining: 0,
      stamina: 100,
      invuln: 0,
      hurtFlash: 0,
      waddlePhase: 0,
      trail: [],
    },
    walls: [],
    ovens: [],
    knives: [],
    gravyPuddles: [],
    searchlights: [],
    cage: null,
    rescuedBuddies: [],
    sabotage: null,
    farmers: [],
    pickups: [],
    flyingDecoys: [],
    ripples: [],
    particles: [],
    callouts: [],
    manifest: { x: 640, y: 176, label: 'MANIFEST' },
    exitDoor: { x: 1184, y: 400, label: 'EXIT' },
  };

  let prevBoxHeld = false;
  let prevDashHeld = false;

  function spawnParticles(x, y, palette, count, speedMin = 55, speedMax = 175) {
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const spd = rngRange(rng, speedMin, speedMax);
      const color = palette[Math.floor(rng() * palette.length)];
      const maxLife = rngRange(rng, 0.35, 0.72);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: maxLife,
        maxLife,
        size: rngRange(rng, 3.2, 6.8),
        color,
      });
    }
  }

  function spawnCallout(x, y, label, fill = '#FDE047') {
    state.callouts.push({
      x,
      y,
      label,
      fill,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  function loadStage(index, speedScale = 1) {
    const spec = STAGES[index % STAGES.length];
    state.stageIndex = index % STAGES.length;
    state.manifestGrabbed = false;
    state.stealthBonusEligible = true;
    state.valveCooldown = 0;
    state.lockdownFlash = 0;

    state.barnaby.x = spec.spawn.x;
    state.barnaby.y = spec.spawn.y;
    state.barnaby.facing = 0;
    state.barnaby.inBox = false;
    state.barnaby.inGravy = false;
    state.barnaby.boxPop = 0;
    state.barnaby.dashRemaining = 0;
    state.barnaby.invuln = 1.0;
    state.barnaby.hurtFlash = 0;
    state.barnaby.trail = [];

    state.walls = spec.walls.map((w) => ({ ...w }));
    state.manifest = { ...spec.manifest, label: spec.manifestLabel || 'MANIFEST' };
    state.exitDoor = { ...spec.exit, label: spec.exitLabel || 'EXIT' };
    state.gravyPuddles = (spec.gravyPuddles || []).map((g) => ({ ...g }));
    state.searchlights = (spec.searchlights || []).map((sl) => ({
      ...sl,
      angle: sl.startAngle,
      speed: sl.speed * speedScale,
      alerted: false,
    }));

    state.cage = spec.cage ? { ...spec.cage, rescued: false } : null;
    state.rescuedBuddies = [];
    state.sabotage = spec.sabotage ? { ...spec.sabotage, done: false } : null;

    state.ovens = spec.ovens.map((o) => ({
      ...o,
      cycleSec: Math.max(1.8, o.cycleSec / speedScale),
      phaseState: 'idle',
      heatRatio: 0,
    }));

    state.knives = spec.knives.map((k) => ({
      ...k,
      speed: k.speed * speedScale,
      x: k.ax,
      y: k.ay,
      spinAngle: 0,
    }));

    state.farmers = spec.farmers.map((f) => {
      const start = f.route[0];
      const next = f.route[1 % f.route.length];
      return {
        route: f.route.map((wp) => ({ ...wp })),
        speed: f.speed * speedScale,
        coneHalfAngle: f.coneHalfAngle,
        sightRange: f.sightRange,
        x: start.x,
        y: start.y,
        waypointIndex: 1 % f.route.length,
        facing: Math.atan2(next.y - start.y, next.x - start.x),
        aiState: 'patrol',
        suspicion: 0,
        investigateX: start.x,
        investigateY: start.y,
        stateTimer: 0,
        scanPhase: 0,
        stridePhase: 0,
      };
    });

    state.pickups = spec.pickups.map((p) => ({
      ...p,
      collected: false,
      bobPhase: rng() * Math.PI * 2,
    }));

    state.flyingDecoys = [];
    state.ripples = [];
    state.hitstopTimer = 0;
    state.ambientMotes = Array.from({ length: 18 }, () => ({
      x: rngRange(rng, 40, CANVAS_W - 40),
      y: rngRange(rng, HUD_HEIGHT + 24, CANVAS_H - 24),
      vx: rngRange(rng, -18, 22),
      vy: rngRange(rng, 8, 26),
      rot: rngRange(rng, 0, Math.PI * 2),
      vrot: rngRange(rng, -1.6, 1.6),
      size: rngRange(rng, 4, 8),
      tone: Math.floor(rng() * 3),
    }));
    state.stageBannerTimer = 2.1;
    state.stageBannerText =
      state.gameMode === MODE_OVERTIME
        ? `OVERTIME WAVE ${state.waveNumber} — ${spec.title.toUpperCase()}`
        : `STAGE ${state.stageIndex + 1}/${STAGES.length} — ${spec.title.toUpperCase()}`;
  }

  function resetRun(mode = MODE_CAMPAIGN) {
    state.gameMode = mode;
    state.waveNumber = 1;
    state.elapsed = 0;
    state.score = 0;
    state.hearts = MAX_HEARTS;
    state.decoyCount = STARTING_DECOYS;
    state.trauma = 0;
    state.escaped = false;
    state.finished = false;
    state.alertsTriggered = 0;
    state.rescuesCount = 0;
    state.sabotagesCount = 0;
    state.grooveTimer = 0;
    state.grooveBeat = 0;
    state.gravySfxCooldown = 0;
    state.perks = {
      turbo_feathers: false,
      express_stamps: false,
      silent_box: false,
    };
    state.barnaby.stamina = 100;
    state.particles = [];
    state.callouts = [];
    prevBoxHeld = false;
    prevDashHeld = false;
    loadStage(0, 1);
  }

  function launchDecoy(targetX, targetY) {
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

  function damageBarnaby(reasonLabel, cues) {
    const b = state.barnaby;
    if (b.invuln > 0 || state.finished) return;

    state.hearts -= 1;
    state.stealthBonusEligible = false;
    b.invuln = 1.65;
    b.hurtFlash = 1.5;
    b.inBox = false;
    state.trauma = 13;
    state.hitstopTimer = 0.048;
    spawnParticles(b.x, b.y, ['#EF4444', '#F97316', '#FDE047', '#FFFBEB'], 16, 80, 220);
    spawnCallout(b.x, b.y - 30, reasonLabel, '#FCA5A5');
    cues.push(SFX_DAMAGE);

    if (state.hearts <= 0) {
      state.finished = true;
      state.escaped = false;
      cues.push(SFX_CAUGHT);
    }
  }

  function stepSimulation(dt, controls) {
    const cues = [];
    if (state.finished) return cues;

    // Brief comic hitstop freeze-frame on dramatic impacts
    if (state.hitstopTimer > 0) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
      state.trauma = Math.max(0, state.trauma - dt * 16);
      return cues;
    }

    state.elapsed += dt;
    state.trauma = Math.max(0, state.trauma - dt * 30);
    state.stageBannerTimer = Math.max(0, state.stageBannerTimer - dt);
    state.valveCooldown = Math.max(0, state.valveCooldown - dt);
    state.lockdownFlash = Math.max(0, state.lockdownFlash - dt);

    // Drift atmospheric autumn leaves / kitchen embers
    for (const mote of state.ambientMotes) {
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.rot += mote.vrot * dt;
      if (mote.x < 24) mote.x = CANVAS_W - 24;
      if (mote.x > CANVAS_W - 24) mote.x = 24;
      if (mote.y > CANVAS_H - 18) mote.y = HUD_HEIGHT + 18;
      if (mote.y < HUD_HEIGHT + 18) mote.y = CANVAS_H - 18;
    }

    const b = state.barnaby;
    b.invuln = Math.max(0, b.invuln - dt);
    b.hurtFlash = Math.max(0, b.hurtFlash - dt);
    b.dashRemaining = Math.max(0, b.dashRemaining - dt);
    b.boxPop = Math.max(0, b.boxPop - dt * 4.5);
    state.gravySfxCooldown = Math.max(0, state.gravySfxCooldown - dt);

    if (b.dashRemaining <= 0) {
      const regenRate = state.perks.turbo_feathers ? 28 : 20;
      b.stamina = Math.min(100, b.stamina + regenRate * dt);
    }

    // Parcel Box disguise toggle
    const wantsBox = controls.holdingBox && b.dashRemaining <= 0;
    if (wantsBox && !prevBoxHeld) {
      b.boxPop = 1;
      spawnParticles(b.x, b.y + 8, ['#D97706', '#FEF3C7', '#92400E'], 6, 30, 90);
      cues.push(SFX_BOX_ENTER);
    } else if (!wantsBox && prevBoxHeld) {
      b.boxPop = 0.7;
      cues.push(SFX_BOX_EXIT);
    }
    prevBoxHeld = wantsBox;
    b.inBox = wantsBox;

    // Feather Dash activation
    if (controls.wantsDash && !prevDashHeld && b.stamina >= 35 && b.dashRemaining <= 0) {
      b.dashRemaining = 0.24;
      b.stamina -= 35;
      b.invuln = Math.max(b.invuln, 0.3);
      b.inBox = false;
      spawnParticles(b.x, b.y, ['#F59E0B', '#EA580C', '#FDE047'], 12, 70, 190);
      cues.push(SFX_DASH);
    }
    prevDashHeld = controls.wantsDash;

    // Check Gravy Spill slow zone (Stage 4 Banquet Dining Hall)
    b.inGravy = false;
    for (const g of state.gravyPuddles) {
      const nx = (b.x - g.x) / g.rx;
      const ny = (b.y - g.y) / g.ry;
      if (nx * nx + ny * ny <= 1.0) {
        b.inGravy = true;
        break;
      }
    }

    // 8-way sneaking movement with wall collision
    let moveX = controls.axisX;
    let moveY = controls.axisY;
    b.moving = moveX !== 0 || moveY !== 0;

    if (b.moving) {
      const mag = Math.hypot(moveX, moveY);
      moveX /= mag;
      moveY /= mag;
      b.facing = Math.atan2(moveY, moveX);
      b.waddlePhase += dt * (b.dashRemaining > 0 ? 22 : 14);
      if (!b.inBox && rng() < dt * 9) {
        spawnParticles(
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
        : b.inBox
          ? 84
          : state.perks.turbo_feathers
            ? 250
            : 230;
    const moveSpeed = b.inGravy && b.dashRemaining <= 0 ? baseSpeed * 0.56 : baseSpeed;
    if (b.inGravy && b.moving && b.dashRemaining <= 0 && state.gravySfxCooldown <= 0) {
      state.gravySfxCooldown = 0.42;
      cues.push(SFX_GRAVY);
    }
    b.x = clamp(b.x + moveX * moveSpeed * dt, ARENA_PAD, CANVAS_W - ARENA_PAD);
    b.y = clamp(b.y + moveY * moveSpeed * dt, HUD_HEIGHT + ARENA_PAD, CANVAS_H - ARENA_PAD);

    for (const wall of state.walls) {
      const resolved = resolveCircleVsBox(b.x, b.y, b.radius, wall);
      b.x = resolved.x;
      b.y = resolved.y;
    }

    // Dash afterimage trail
    if (b.dashRemaining > 0) {
      b.trail.push({ x: b.x, y: b.y, facing: b.facing, alpha: 0.65 });
    }
    for (let i = b.trail.length - 1; i >= 0; i--) {
      b.trail[i].alpha -= dt * 3.4;
      if (b.trail[i].alpha <= 0) b.trail.splice(i, 1);
    }

    // Side Mission 1: Rescue Caged Turkey Buddy
    if (state.cage && !state.cage.rescued && Math.hypot(b.x - state.cage.x, b.y - state.cage.y) < 42) {
      state.cage.rescued = true;
      state.rescuesCount += 1;
      state.score += 250;
      b.stamina = Math.min(100, b.stamina + 45);
      spawnParticles(state.cage.x, state.cage.y, ['#FDE047', '#F97316', '#A16207', '#FFFBEB'], 16, 70, 200);
      spawnCallout(state.cage.x, state.cage.y - 26, '+250 BUDDY RESCUED!', '#4ADE80');
      cues.push(SFX_RESCUE);

      // Freed buddy darts away across the room & lures nearby farmers!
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
        spawnParticles(buddy.x, buddy.y, ['#4ADE80', '#FDE047'], 8, 40, 120);
        state.rescuedBuddies.splice(i, 1);
      }
    }

    // Side Mission 2: Sabotage (Menu Swap -> Tofu Loaf OR Gas/Power Valve)
    if (state.sabotage && !state.sabotage.done && Math.hypot(b.x - state.sabotage.x, b.y - state.sabotage.y) < 40) {
      state.sabotage.done = true;
      state.sabotagesCount += 1;
      if (state.sabotage.kind === 'menu') {
        state.score += 200;
        state.decoyCount += 1;
        state.hitstopTimer = 0.032;
        spawnParticles(state.sabotage.x, state.sabotage.y, ['#4ADE80', '#FFFBEB', '#FDE047'], 14);
        spawnCallout(state.sabotage.x, state.sabotage.y - 24, 'TOFU SWAP! +200 · +1 DECOY', '#4ADE80');
        // Confuses farmers: brief curious pause & reduced vigilance for this stage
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
        state.score += 175;
        state.hitstopTimer = 0.032;
        state.valveCooldown = VALVE_SHUTDOWN_SEC;
        spawnParticles(state.sabotage.x, state.sabotage.y, ['#38BDF8', '#E2E8F0', '#BAE6FD'], 18, 60, 190);
        const msg = state.searchlights.length > 0 ? 'POWER & OVENS CUT! +175' : 'OVENS COOLED 7.5s! +175';
        spawnCallout(state.sabotage.x, state.sabotage.y - 24, msg, '#38BDF8');
      }
      cues.push(SFX_SABOTAGE);
    }

    // Flying Decoy Letters & Sound Ripples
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
        spawnCallout(letter.landX, letter.landY - 18, 'SPECIAL DELIVERY!', '#38BDF8');
        cues.push(SFX_LETTER_LAND);

        const hearRadius = state.perks.express_stamps ? DECOY_HEARING_RADIUS * 1.35 : DECOY_HEARING_RADIUS;
        for (const farmer of state.farmers) {
          const distToDecoy = Math.hypot(farmer.x - letter.landX, farmer.y - letter.landY);
          if (farmer.aiState !== 'chase' && distToDecoy <= hearRadius) {
            farmer.aiState = 'investigate';
            farmer.investigateX = letter.landX;
            farmer.investigateY = letter.landY;
            farmer.stateTimer = 4.2;
            farmer.scanPhase = 0;
            cues.push(SFX_CURIOUS);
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

    // Collectibles: Corn & Postage Stamps
    for (const item of state.pickups) {
      if (item.collected) continue;
      item.bobPhase += dt * 4.2;
      if (Math.hypot(b.x - item.x, b.y - item.y) < 34) {
        item.collected = true;
        if (item.kind === 'stamp') {
          state.decoyCount += 1;
          state.score += 100;
          spawnParticles(item.x, item.y, ['#38BDF8', '#FFFBEB', '#EF4444'], 9);
          spawnCallout(item.x, item.y - 18, '+100 · +1 DECOY', '#7DD3FC');
          cues.push(SFX_STAMP);
        } else {
          state.score += 50;
          b.stamina = Math.min(100, b.stamina + 28);
          spawnParticles(item.x, item.y, ['#FDE047', '#F59E0B', '#FFFBEB'], 8);
          spawnCallout(item.x, item.y - 18, '+50 CORN', '#FDE047');
          cues.push(SFX_CORN);
        }
      }
    }

    // Golden Manifest / Van Keys objective
    if (!state.manifestGrabbed && Math.hypot(b.x - state.manifest.x, b.y - state.manifest.y) < 40) {
      state.manifestGrabbed = true;
      state.score += 250;
      spawnParticles(state.manifest.x, state.manifest.y, ['#FDE047', '#2DD4BF', '#FFFBEB'], 16, 70, 210);
      const grabbedMsg =
        state.manifest.label === 'VAN KEYS' ? 'VAN KEYS GRABBED! START THE VAN!' : 'MANIFEST GRABBED! EXIT OPEN!';
      spawnCallout(state.manifest.x, state.manifest.y - 26, grabbedMsg, '#2DD4BF');
      cues.push(SFX_MANIFEST);
    }

    // Unlocked Green Exit Door / Escape Van
    if (state.manifestGrabbed && Math.hypot(b.x - state.exitDoor.x, b.y - state.exitDoor.y) < 44) {
      const stageClearBonus = 400 + (state.stealthBonusEligible ? 150 : 0);
      state.score += stageClearBonus;

      if (state.gameMode === MODE_OVERTIME) {
        state.waveNumber += 1;
        state.decoyCount = Math.min(state.perks.express_stamps ? 8 : 6, state.decoyCount + 1);
        const speedScale = 1 + Math.min(0.65, (state.waveNumber - 1) * 0.08);
        cues.push(SFX_STAGE_CLEAR);
        loadStage((state.waveNumber - 1) % STAGES.length, speedScale);
        cues.push(SFX_PERK_DRAFT);
        return cues;
      }

      if (state.stageIndex + 1 < STAGES.length) {
        cues.push(SFX_STAGE_CLEAR);
        loadStage(state.stageIndex + 1, 1);
        return cues;
      }

      const ghostRunBonus = state.alertsTriggered === 0 ? 500 : 0;
      const speedRunBonus = state.elapsed <= CAMPAIGN_PAR_TIME_SEC ? 300 : 0;
      state.score += state.hearts * 200 + ghostRunBonus + speedRunBonus;
      state.finished = true;
      state.escaped = true;
      cues.push(SFX_VICTORY);
      return cues;
    }

    // Cast-Iron Ovens (paused when Gas Valve shutdown is active)
    for (const oven of state.ovens) {
      if (state.valveCooldown > 0) {
        oven.phaseState = 'cooled';
        oven.heatRatio = 0;
        continue;
      }
      const prevPhase = oven.phaseState;
      const cyclePos = ((state.elapsed + oven.offsetSec) % oven.cycleSec) / oven.cycleSec;
      if (cyclePos < 0.48) {
        oven.phaseState = 'idle';
        oven.heatRatio = 0;
      } else if (cyclePos < 0.72) {
        oven.phaseState = 'warn';
        oven.heatRatio = (cyclePos - 0.48) / 0.24;
      } else {
        oven.phaseState = 'active';
        oven.heatRatio = 1;
        if (prevPhase !== 'active') cues.push(SFX_OVEN_ROAR);
      }

      if (oven.phaseState === 'active') {
        const dx = b.x - oven.x;
        const dy = b.y - oven.y;
        const dist = Math.hypot(dx, dy);
        if (dist < OVEN_BLAST_RANGE - 8) {
          const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - oven.dir));
          if (diff < OVEN_HALF_ARC && hasLineOfSight(oven.x, oven.y, b.x, b.y, state.walls)) {
            damageBarnaby('ROASTED!', cues);
          }
        }
      }
    }

    // Stage 5 Rotating Searchlights (physically occluded by hay bales & cut when Power Valve is active)
    const hiddenInBox = b.inBox && (!b.moving || state.perks.silent_box);
    for (const sl of state.searchlights) {
      sl.alerted = false;
      if (state.valveCooldown > 0) continue;
      sl.angle = normalizeAngle(sl.angle + sl.speed * dt);

      const dx = b.x - sl.x;
      const dy = b.y - sl.y;
      const dist = Math.hypot(dx, dy);
      if (!hiddenInBox && dist < sl.range) {
        const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - sl.angle));
        if (diff < sl.halfArc && hasLineOfSight(sl.x, sl.y, b.x, b.y, state.walls)) {
          sl.alerted = true;
          if (state.lockdownFlash <= 0) {
            state.lockdownFlash = 1.4;
            state.alertsTriggered += 1;
            state.stealthBonusEligible = false;
            spawnCallout(b.x, b.y - 34, 'SEARCHLIGHT ALERT!', '#EF4444');
            cues.push(SFX_SPOTTED);
            for (const farmer of state.farmers) {
              farmer.aiState = 'chase';
              farmer.investigateX = b.x;
              farmer.investigateY = b.y;
              farmer.stateTimer = 3.0;
            }
          }
        }
      }
    }

    // Gliding Carving Knives
    for (const knife of state.knives) {
      knife.spinAngle += dt * 13;
      const trackLen = Math.hypot(knife.bx - knife.ax, knife.by - knife.ay) || 1;
      const t = 0.5 - 0.5 * Math.cos((state.elapsed * knife.speed) / trackLen + knife.offset);
      knife.x = knife.ax + (knife.bx - knife.ax) * t;
      knife.y = knife.ay + (knife.by - knife.ay) * t;

      if (Math.hypot(b.x - knife.x, b.y - knife.y) < 31) {
        damageBarnaby('CARVING KNIFE!', cues);
      }
    }

    // Farmers Patrol / Investigate / Chase AI with Raycasted LOS
    for (const farmer of state.farmers) {
      const dx = b.x - farmer.x;
      const dy = b.y - farmer.y;
      const distToTurkey = Math.hypot(dx, dy);
      const angleDelta = Math.abs(normalizeAngle(Math.atan2(dy, dx) - farmer.facing));

      const inCone = distToTurkey < farmer.sightRange && angleDelta < farmer.coneHalfAngle;
      const clearSight = inCone && hasLineOfSight(farmer.x, farmer.y, b.x, b.y, state.walls);

      if (clearSight && !hiddenInBox) {
        // Fair suspicion ramp: instant up close, brief grace window at far cone edge
        const closeness = 1 - clamp(distToTurkey / farmer.sightRange, 0, 1);
        const fillRate = 1.85 + closeness * 4.4;
        farmer.suspicion = Math.min(1, farmer.suspicion + fillRate * dt);
        if (farmer.suspicion >= 1 || farmer.aiState === 'chase') {
          if (farmer.aiState !== 'chase') {
            state.alertsTriggered += 1;
            state.stealthBonusEligible = false;
            cues.push(SFX_SPOTTED);
            spawnCallout(farmer.x, farmer.y - 44, 'SPOTTED!', '#EF4444');
          }
          farmer.aiState = 'chase';
          farmer.suspicion = 1;
          farmer.investigateX = b.x;
          farmer.investigateY = b.y;
          farmer.stateTimer = 2.6;
        } else {
          if (farmer.aiState === 'patrol') cues.push(SFX_CURIOUS);
          farmer.aiState = 'investigate';
          farmer.investigateX = b.x;
          farmer.investigateY = b.y;
          farmer.stateTimer = 2.0;
        }
      } else if (farmer.aiState === 'chase') {
        farmer.stateTimer -= dt;
        if (farmer.stateTimer <= 0) {
          farmer.aiState = 'investigate';
          farmer.stateTimer = 1.6;
          farmer.suspicion = 0.45;
          farmer.scanPhase = 0;
        }
      } else if (farmer.aiState === 'investigate') {
        farmer.stateTimer -= dt;
        farmer.suspicion = Math.max(0, farmer.suspicion - dt * 0.45);
        if (farmer.stateTimer <= 0) {
          farmer.aiState = 'patrol';
          farmer.suspicion = 0;
        }
      } else {
        farmer.suspicion = Math.max(0, farmer.suspicion - dt * 0.8);
      }

      let goalX;
      let goalY;
      let moveSpd;
      if (farmer.aiState === 'chase') {
        goalX = farmer.investigateX;
        goalY = farmer.investigateY;
        moveSpd = farmer.speed * 1.46;
      } else if (farmer.aiState === 'investigate') {
        goalX = farmer.investigateX;
        goalY = farmer.investigateY;
        moveSpd = farmer.speed * 0.96;
      } else {
        const wp = farmer.route[farmer.waypointIndex];
        goalX = wp.x;
        goalY = wp.y;
        moveSpd = farmer.speed;
        if (Math.hypot(goalX - farmer.x, goalY - farmer.y) < 14) {
          farmer.waypointIndex = (farmer.waypointIndex + 1) % farmer.route.length;
        }
      }

      const distToGoal = Math.hypot(goalX - farmer.x, goalY - farmer.y);
      if (distToGoal > 12) {
        let desiredAngle = Math.atan2(goalY - farmer.y, goalX - farmer.x);
        // Lightweight obstacle-avoidance feelers so farmers glide around crates & counters cleanly
        const probeDist = 28;
        const blockedAhead = !hasLineOfSight(
          farmer.x,
          farmer.y,
          farmer.x + Math.cos(desiredAngle) * probeDist,
          farmer.y + Math.sin(desiredAngle) * probeDist,
          state.walls,
        );
        if (blockedAhead) {
          for (const offset of [0.85, -0.85, 1.5, -1.5]) {
            const tryAng = desiredAngle + offset;
            if (
              hasLineOfSight(
                farmer.x,
                farmer.y,
                farmer.x + Math.cos(tryAng) * probeDist,
                farmer.y + Math.sin(tryAng) * probeDist,
                state.walls,
              )
            ) {
              desiredAngle = tryAng;
              break;
            }
          }
        }
        const turnDelta = normalizeAngle(desiredAngle - farmer.facing);
        farmer.facing = normalizeAngle(farmer.facing + turnDelta * Math.min(1, dt * 8.5));
        farmer.x = clamp(farmer.x + Math.cos(farmer.facing) * moveSpd * dt, ARENA_PAD, CANVAS_W - ARENA_PAD);
        farmer.y = clamp(farmer.y + Math.sin(farmer.facing) * moveSpd * dt, HUD_HEIGHT + ARENA_PAD, CANVAS_H - ARENA_PAD);
        farmer.stridePhase += dt * (farmer.aiState === 'chase' ? 14 : 9.5);

        for (const wall of state.walls) {
          const resolved = resolveCircleVsBox(farmer.x, farmer.y, 18, wall);
          farmer.x = resolved.x;
          farmer.y = resolved.y;
        }
      } else if (farmer.aiState === 'investigate') {
        farmer.scanPhase += dt * 3.2;
        farmer.facing = normalizeAngle(farmer.facing + Math.sin(farmer.scanPhase) * dt * 1.9);
      }

      if (distToTurkey < 34 && !hiddenInBox) {
        damageBarnaby('CAUGHT BY FARMER!', cues);
      }
    }

    // Dynamic chase tension heartbeat & procedural sneaky bass groove
    const anyChasing = state.farmers.some((f) => f.aiState === 'chase');
    if (anyChasing) {
      state.heartbeatTimer -= dt;
      if (state.heartbeatTimer <= 0) {
        state.heartbeatTimer = 0.62;
        cues.push(SFX_HEARTBEAT);
      }
    } else {
      state.heartbeatTimer = 0;
    }

    state.grooveTimer -= dt;
    if (state.grooveTimer <= 0) {
      state.grooveTimer = anyChasing ? 0.24 : 0.42;
      state.grooveBeat = (state.grooveBeat + 1) % 8;
      cues.push(SFX_GROOVE);
    }

    // Update particles & floating callouts
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.callouts.length - 1; i >= 0; i--) {
      const pop = state.callouts[i];
      pop.y -= 30 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.callouts.splice(i, 1);
    }

    return cues;
  }

  function applyPerk(perkId) {
    if (!perkId || !Object.prototype.hasOwnProperty.call(state.perks, perkId)) return;
    state.perks[perkId] = true;
    if (perkId === 'express_stamps') {
      state.decoyCount += 2;
    } else if (perkId === 'turbo_feathers') {
      state.barnaby.stamina = 100;
    }
    spawnCallout(state.barnaby.x, state.barnaby.y - 34, 'PERK EQUIPPED!', '#38BDF8');
  }

  return {
    state,
    loadStage,
    resetRun,
    launchDecoy,
    applyPerk,
    stepSimulation,
  };
}
