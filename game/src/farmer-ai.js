import { ARENA_PAD, CANVAS_H, CANVAS_W, HUD_HEIGHT, SFX_CUES } from './config.js';
import { clamp, hasLineOfSight, normalizeAngle, resolveCircleVsBox } from './geometry.js';

/**
 * Farmer Patrol, Suspicion, Investigate, and Cornering Chase AI with raycasted vision cones
 * and feeler-based obstacle steering around barn crates, kitchen counters, and banquet tables.
 */
export function updateFarmersAI(state, dt, helpers, cues) {
  const b = state.barnaby;
  const hiddenInBox = b.inBox && (!b.moving || state.perks.silent_box);

  for (const farmer of state.farmers) {
    const distToTurkey = evaluateFarmerVision(farmer, b, hiddenInBox, state, dt, helpers, cues);
    steerFarmerTowardGoal(farmer, state.walls, dt);

    if (distToTurkey < 35 && !hiddenInBox && b.hopRemaining <= 0) {
      helpers.damageBarnaby('CAUGHT BY FARMER!', cues);
    }
  }
}

export function evaluateFarmerVision(farmer, turkey, hiddenInBox, state, dt, helpers, cues) {
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  const distToTurkey = Math.hypot(dx, dy);
  const angleDelta = Math.abs(normalizeAngle(Math.atan2(dy, dx) - farmer.facing));

  const inCone = distToTurkey < farmer.sightRange && angleDelta < farmer.coneHalfAngle;
  const clearSight = inCone && hasLineOfSight(farmer.x, farmer.y, turkey.x, turkey.y, state.walls);

  if (clearSight && !hiddenInBox) {
    const closeness = 1 - clamp(distToTurkey / farmer.sightRange, 0, 1);
    const fillRate = 1.85 + closeness * 4.4;
    farmer.suspicion = Math.min(1, farmer.suspicion + fillRate * dt);
    if (farmer.suspicion >= 1 || farmer.aiState === 'chase') {
      if (farmer.aiState !== 'chase') {
        state.alertsTriggered += 1;
        state.stealthBonusEligible = false;
        state.comboMultiplier = 1;
        cues.push(SFX_CUES.SPOTTED);
        helpers.spawnCallout(farmer.x, farmer.y - 48, 'SPOTTED!', '#EF4444');
      }
      farmer.aiState = 'chase';
      farmer.suspicion = 1;
      farmer.investigateX = turkey.x;
      farmer.investigateY = turkey.y;
      farmer.stateTimer = 2.6;
    } else {
      if (farmer.aiState === 'patrol') cues.push(SFX_CUES.CURIOUS);
      farmer.aiState = 'investigate';
      farmer.investigateX = turkey.x;
      farmer.investigateY = turkey.y;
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

  return distToTurkey;
}

export function steerFarmerTowardGoal(farmer, walls, dt) {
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
    const probeDist = 28;
    const blockedAhead = !hasLineOfSight(
      farmer.x,
      farmer.y,
      farmer.x + Math.cos(desiredAngle) * probeDist,
      farmer.y + Math.sin(desiredAngle) * probeDist,
      walls,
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
            walls,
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

    for (const wall of walls) {
      const resolved = resolveCircleVsBox(farmer.x, farmer.y, 18, wall);
      farmer.x = resolved.x;
      farmer.y = resolved.y;
    }
  } else if (farmer.aiState === 'investigate') {
    farmer.scanPhase += dt * 3.2;
    farmer.facing = normalizeAngle(farmer.facing + Math.sin(farmer.scanPhase) * dt * 1.9);
  }
}

export function alertAllFarmers(state, targetX, targetY) {
  for (const farmer of state.farmers) {
    farmer.aiState = 'chase';
    farmer.investigateX = targetX;
    farmer.investigateY = targetY;
    farmer.stateTimer = 3.0;
  }
}
