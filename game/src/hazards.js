import { OVEN_BLAST_RANGE, OVEN_HALF_ARC, SFX_CUES } from './config.js';
import { hasLineOfSight, normalizeAngle } from './geometry.js';
import { alertAllFarmers } from './farmer-ai.js';

/**
 * Escalating Thanksgiving hazards: cycling Cast-Iron Ovens, patrolling Carving Knives,
 * wall-occluded Midnight Searchlights, and sticky Hot Gravy slow zones.
 */
export function updateCastIronOvens(state, helpers, cues) {
  const b = state.barnaby;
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
      if (prevPhase !== 'active') cues.push(SFX_CUES.OVEN_ROAR);
    }

    if (oven.phaseState === 'active') {
      const dx = b.x - oven.x;
      const dy = b.y - oven.y;
      const dist = Math.hypot(dx, dy);
      if (dist < OVEN_BLAST_RANGE - 8) {
        const diff = Math.abs(normalizeAngle(Math.atan2(dy, dx) - oven.dir));
        if (diff < OVEN_HALF_ARC && hasLineOfSight(oven.x, oven.y, b.x, b.y, state.walls)) {
          helpers.damageBarnaby('ROASTED!', cues);
        }
      }
    }
  }
}

export function updateCarvingKnives(state, dt, helpers, cues) {
  const b = state.barnaby;
  for (const knife of state.knives) {
    knife.spinAngle += dt * 13;
    const trackLen = Math.hypot(knife.bx - knife.ax, knife.by - knife.ay) || 1;
    const t = 0.5 - 0.5 * Math.cos((state.elapsed * knife.speed) / trackLen + knife.offset);
    knife.x = knife.ax + (knife.bx - knife.ax) * t;
    knife.y = knife.ay + (knife.by - knife.ay) * t;

    // A well-timed Turkey Hop vaults cleanly over low gliding Carving Knives!
    if (b.hopRemaining <= 0 && Math.hypot(b.x - knife.x, b.y - knife.y) < 32) {
      helpers.damageBarnaby('CARVING KNIFE!', cues);
    }
  }
}

export function updateRotatingSearchlights(state, dt, helpers, cues) {
  const b = state.barnaby;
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
          state.comboMultiplier = 1;
          helpers.spawnCallout(b.x, b.y - 36, 'SEARCHLIGHT ALERT!', '#EF4444');
          cues.push(SFX_CUES.SPOTTED);
          alertAllFarmers(state, b.x, b.y);
        }
      }
    }
  }
}

export function checkHotGravyZones(state) {
  const b = state.barnaby;
  if (b.hopRemaining > 0) {
    b.inGravy = false;
    return false;
  }
  b.inGravy = false;
  for (const g of state.gravyPuddles) {
    const nx = (b.x - g.x) / g.rx;
    const ny = (b.y - g.y) / g.ry;
    if (nx * nx + ny * ny <= 1.0) {
      b.inGravy = true;
      break;
    }
  }
  return b.inGravy;
}
