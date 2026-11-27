import { VIEW_OVER, VIEW_PLAY, VIEW_TITLE } from './render.js';

/**
 * Deterministic preview staging showcasing 4 distinct illustrated arenas across
 * the 4 screenshots:
 *  - start:   Stage 1 Autumn Barn Mailroom (Full-Bleed Comic Poster Cover)
 *  - stealth: Stage 4 The Banquet Dining Hall (Parcel Box, Hot Gravy, Decoy Lure, Rescue, Swap Menu)
 *  - kitchen: Stage 3 The Roasting Kitchen (Feather Dash escape, ! Chase, Ovens, Knives, Shutoff Valve)
 *  - end:     Stage 5 Midnight Escape Yard (Victory S+ Card + Raycasted Searchlights + Escape Van)
 */
export function stagePreviewShot(shotName, sim, renderer, bestScore, bestTime) {
  const { state } = sim;

  if (shotName === 'start') {
    sim.loadStage(0, 1);
    state.stageBannerTimer = 0;
    state.barnaby.invuln = 0;
    state.elapsed = 1.6;
    state.barnaby.x = 376;
    state.barnaby.y = 370;
    state.barnaby.facing = 0.08;
    state.barnaby.inBox = false;
    // Place oven & manifest cleanly below the top title tagline (y=134) so zero text collides!
    state.ovens[0].x = 428;
    state.ovens[0].y = 204;
    state.ovens[0].phaseState = 'active';
    state.ovens[0].heatRatio = 1;
    state.manifest.x = 640;
    state.manifest.y = 212;
    state.farmers[0].x = 612;
    state.farmers[0].y = 344;
    state.farmers[0].facing = Math.PI - 0.06;
    state.farmers[0].aiState = 'investigate';
    state.farmers[0].suspicion = 0.55;
    state.ripples = [{ x: 754, y: 312, radius: 52, life: 0.65, maxLife: 0.85 }];
    state.knives[0].x = 774;
    state.knives[0].y = 486;
    state.knives[0].spinAngle = 0.45;
    state.cage.x = 176;
    state.cage.y = 472;
    state.sabotage.x = 1044;
    state.sabotage.y = 264;
    renderer.renderFrame(state, VIEW_TITLE, bestScore, bestTime, false, { x: 640, y: 360 });
  } else if (shotName === 'stealth') {
    // Stage 4: The Banquet Dining Hall — distinct arena with velvet tables, Hot Gravy, Parcel Box & Decoy Lure!
    sim.loadStage(3, 1);
    state.elapsed = 104.2;
    state.stageBannerTimer = 0;
    state.barnaby.invuln = 0;
    state.score = 3250;
    state.decoyCount = 2;
    state.barnaby.x = 204;
    state.barnaby.y = 394;
    state.barnaby.inBox = true;
    state.barnaby.moving = false;

    // Farmer 1 turned RIGHT investigating Barnaby's Decoy Letter ripple across the banquet aisle!
    state.farmers[0].x = 516;
    state.farmers[0].y = 342;
    state.farmers[0].facing = 0.14;
    state.farmers[0].aiState = 'investigate';
    state.farmers[0].suspicion = 0.62;

    state.farmers[1].x = 1024;
    state.farmers[1].y = 532;
    state.farmers[1].facing = -Math.PI * 0.78;
    state.farmers[1].aiState = 'patrol';

    state.ripples = [{ x: 694, y: 362, radius: 54, life: 0.68, maxLife: 0.85 }];
    state.callouts = [{ x: 694, y: 294, label: 'SPECIAL DELIVERY!', fill: '#38BDF8', life: 0.95, maxLife: 1.15 }];
    state.ovens[0].phaseState = 'warn';
    state.ovens[0].heatRatio = 0.85;
    state.ovens[1].phaseState = 'active';
    state.ovens[1].heatRatio = 1;
    state.knives[0].x = 554;
    state.knives[0].y = 530;
    state.knives[0].spinAngle = 0.4;
    state.knives[1].x = 706;
    state.knives[1].y = 228;
    state.knives[1].spinAngle = 2.1;

    renderer.renderFrame(
      state,
      VIEW_PLAY,
      bestScore,
      bestTime,
      false,
      { x: 380, y: 472 },
      { hideHintBar: true, hideAim: true },
    );
  } else if (shotName === 'kitchen') {
    // Stage 3: The Roasting Kitchen — Feather Dash escape from ! Chase, roaring Ovens, 3 Knives & Shutoff Valve!
    sim.loadStage(2, 1);
    state.elapsed = 78.6;
    state.stageBannerTimer = 0;
    state.barnaby.invuln = 0;
    state.barnaby.hurtFlash = 0;
    state.score = 2340;
    state.hearts = 2;
    state.decoyCount = 3;
    state.manifestGrabbed = true;
    state.rescuesCount = 2;
    state.sabotagesCount = 2;
    state.barnaby.x = 718;
    state.barnaby.y = 398;
    state.barnaby.facing = 0;
    state.barnaby.inBox = false;
    state.barnaby.dashRemaining = 0.16;
    state.barnaby.stamina = 64;
    state.barnaby.trail = [
      { x: 636, y: 398, facing: 0, alpha: 0.36 },
      { x: 676, y: 398, facing: 0, alpha: 0.58 },
    ];
    state.particles = [
      { x: 646, y: 384, vx: 0, vy: 0, life: 0.5, maxLife: 0.7, size: 6.0, color: '#FDE047' },
      { x: 666, y: 414, vx: 0, vy: 0, life: 0.5, maxLife: 0.7, size: 5.0, color: '#F97316' },
      { x: 688, y: 388, vx: 0, vy: 0, life: 0.5, maxLife: 0.7, size: 5.5, color: '#F59E0B' },
    ];

    state.ovens[0].phaseState = 'active';
    state.ovens[0].heatRatio = 1;
    state.ovens[1].phaseState = 'active';
    state.ovens[1].heatRatio = 1;
    state.ovens[2].phaseState = 'idle';
    state.ovens[2].heatRatio = 0;

    state.knives[0].x = 424;
    state.knives[0].y = 438;
    state.knives[0].spinAngle = 0.4;
    state.knives[1].x = 836;
    state.knives[1].y = 516;
    state.knives[1].spinAngle = 1.9;
    state.knives[2].x = 1054;
    state.knives[2].y = 492;
    state.knives[2].spinAngle = 2.6;

    state.farmers[0].x = 490;
    state.farmers[0].y = 326;
    state.farmers[0].facing = 0.32;
    state.farmers[0].aiState = 'chase';

    // Cleanly positioned in open kitchen corridor, clear of corner brick oven
    state.farmers[1].x = 1022;
    state.farmers[1].y = 226;
    state.farmers[1].facing = Math.PI * 0.68;
    state.farmers[1].aiState = 'patrol';

    renderer.renderFrame(
      state,
      VIEW_PLAY,
      bestScore,
      bestTime,
      false,
      { x: 1020, y: 398 },
      { hideHintBar: true },
    );
  } else if (shotName === 'end') {
    // Victory Card docked left over Stage 5 Midnight Escape Yard so right 38% showcases Searchlights & Escape Van!
    sim.loadStage(4, 1);
    state.elapsed = 142;
    state.stageBannerTimer = 0;
    state.barnaby.invuln = 0;
    state.barnaby.hurtFlash = 0;
    state.manifestGrabbed = true;
    state.score = 5450;
    state.hearts = 3;
    state.alertsTriggered = 0;
    state.rescuesCount = 5;
    state.sabotagesCount = 4;
    state.cage.rescued = true;
    state.sabotage.done = true;
    state.escaped = true;
    state.finished = true;

    // Barnaby celebrating right beside the glowing Gobble Express Van headlights!
    state.barnaby.x = 1086;
    state.barnaby.y = 414;
    state.barnaby.facing = 0;
    state.barnaby.inBox = false;

    state.farmers[1].x = 1018;
    state.farmers[1].y = 224;
    state.farmers[1].facing = Math.PI * 0.72;
    state.knives[2].x = 1054;
    state.knives[2].y = 564;
    state.ovens[1].phaseState = 'active';
    state.searchlights[0].angle = 0.2;
    state.searchlights[1].angle = 0.38;

    renderer.renderFrame(state, VIEW_OVER, Math.max(bestScore, 5450), bestTime || 142, false, { x: 640, y: 360 });
  }

  window.__shotReady = true;
}
