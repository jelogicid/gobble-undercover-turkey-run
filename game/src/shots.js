import { VIEW_OVER, VIEW_PLAY, VIEW_TITLE } from './render.js';

/**
 * Deterministic preview staging for ?shot=start|stealth|kitchen|end&seed=1.
 * Sets window.__shotReady = true once the exact scene has rendered.
 */
export function stagePreviewShot(shotName, sim, renderer, bestScore) {
  const { state } = sim;

  if (shotName === 'start') {
    sim.loadStage(0);
    state.barnaby.invuln = 0;
    state.elapsed = 1.2;
    renderer.renderFrame(state, VIEW_TITLE, bestScore, false, { x: 640, y: 360 });
  } else if (shotName === 'stealth') {
    sim.loadStage(0);
    state.elapsed = 2.4;
    state.stageBannerTimer = 0;
    state.barnaby.invuln = 0;
    state.score = 450;
    state.decoyCount = 2;
    state.barnaby.x = 384;
    state.barnaby.y = 316;
    state.barnaby.inBox = true;
    state.barnaby.moving = false;
    state.farmers[0].x = 582;
    state.farmers[0].y = 304;
    state.farmers[0].facing = Math.PI - 0.05;
    state.farmers[0].aiState = 'investigate';
    state.ripples = [{ x: 742, y: 298, radius: 56, life: 0.65, maxLife: 0.85 }];
    state.ovens[0].phaseState = 'warn';
    state.ovens[0].heatRatio = 0.85;
    state.knives[0].x = 774;
    state.knives[0].y = 516;
    state.knives[0].spinAngle = 0.25;
    state.callouts = [{ x: 742, y: 230, label: 'SPECIAL DELIVERY!', fill: '#38BDF8', life: 0.9, maxLife: 1.05 }];
    renderer.renderFrame(state, VIEW_PLAY, bestScore, false, { x: 742, y: 298 });
  } else if (shotName === 'kitchen') {
    sim.loadStage(2);
    state.elapsed = 4.6;
    state.stageBannerTimer = 0;
    state.barnaby.invuln = 0;
    state.score = 1890;
    state.hearts = 2;
    state.decoyCount = 3;
    state.manifestGrabbed = true;
    state.barnaby.x = 708;
    state.barnaby.y = 398;
    state.barnaby.facing = 0;
    state.barnaby.inBox = false;
    state.barnaby.stamina = 76;

    state.ovens[0].phaseState = 'active';
    state.ovens[0].heatRatio = 1;
    state.ovens[1].phaseState = 'active';
    state.ovens[1].heatRatio = 1;
    state.ovens[2].phaseState = 'warn';
    state.ovens[2].heatRatio = 0.7;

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

    state.farmers[1].x = 1086;
    state.farmers[1].y = 206;
    state.farmers[1].facing = Math.PI * 0.72;
    state.farmers[1].aiState = 'patrol';

    renderer.renderFrame(state, VIEW_PLAY, bestScore, false, { x: 1020, y: 398 });
  } else if (shotName === 'end') {
    sim.loadStage(2);
    state.elapsed = 5.4;
    state.stageBannerTimer = 0;
    state.barnaby.invuln = 0;
    state.manifestGrabbed = true;
    state.score = 3150;
    state.hearts = 3;
    state.escaped = true;
    state.finished = true;
    state.ovens[0].phaseState = 'active';
    state.ovens[1].phaseState = 'active';
    renderer.renderFrame(state, VIEW_OVER, Math.max(bestScore, 3150), false, { x: 640, y: 360 });
  }

  window.__shotReady = true;
}
