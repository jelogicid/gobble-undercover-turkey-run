import { getStageSpec, getTotalStages } from './stages.js';
import { updateFarmersAI } from './farmer-ai.js';
import { updateCarvingKnives, updateCastIronOvens, updateRotatingSearchlights } from './hazards.js';
import {
  launchDecoyLetter,
  updateDecoysAndRipples,
  updateSideMissionsAndPickups,
  updateTurkeyMovementAndSkills,
} from './stealth.js';
import { rngRange } from './random.js';
import {
  CAMPAIGN_PAR_TIME_SEC,
  CANVAS_H,
  CANVAS_W,
  HUD_HEIGHT,
  MAX_HEARTS,
  MODE_CAMPAIGN,
  MODE_OVERTIME,
  SFX_CUES,
  STARTING_DECOYS,
} from './config.js';

/**
 * Core fixed-timestep simulation orchestrating all 5 Thanksgiving escape stages,
 * Overtime Endless waves, Courier Perk drafts, escape progress, and S+ rank grading.
 */
export function createTurkeyEscapeSimulation(rng) {
  const state = createInitialGameState();
  const inputMemory = { prevBoxHeld: false, prevDashHeld: false, prevHopHeld: false };

  const helpers = {
    rng,
    spawnParticles: (x, y, palette, count, speedMin, speedMax) =>
      spawnBurstParticles(state, rng, x, y, palette, count, speedMin, speedMax),
    spawnCallout: (x, y, label, fill) => spawnFloatingCallout(state, x, y, label, fill),
    damageBarnaby: (reasonLabel, cues) => damageTurkeyHero(state, rng, reasonLabel, cues),
  };

  return {
    state,
    loadStage: (index, speedScale = 1) => loadEscapeStage(state, rng, index, speedScale),
    resetRun: (mode = MODE_CAMPAIGN) => resetEscapeRun(state, rng, inputMemory, mode),
    launchDecoy: (tx, ty) => launchDecoyLetter(state, tx, ty),
    applyPerk: (perkId) => applyCourierPerk(state, perkId),
    stepSimulation: (dt, controls) => stepTurkeyEscapeFrame(state, dt, controls, inputMemory, helpers),
  };
}

export function stepTurkeyEscapeFrame(state, dt, controls, inputMemory, helpers) {
  const cues = [];
  if (state.finished) return cues;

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

  for (const mote of state.ambientMotes) {
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    mote.rot += mote.vrot * dt;
    if (mote.x < 24) mote.x = CANVAS_W - 24;
    if (mote.x > CANVAS_W - 24) mote.x = 24;
    if (mote.y > CANVAS_H - 18) mote.y = HUD_HEIGHT + 18;
    if (mote.y < HUD_HEIGHT + 18) mote.y = CANVAS_H - 18;
  }

  updateTurkeyMovementAndSkills(state, dt, controls, inputMemory, helpers, cues);
  updateSideMissionsAndPickups(state, dt, helpers, cues);
  updateDecoysAndRipples(state, dt, helpers, cues);

  const b = state.barnaby;
  if (!state.manifestGrabbed && Math.hypot(b.x - state.manifest.x, b.y - state.manifest.y) < 42) {
    state.manifestGrabbed = true;
    state.comboMultiplier = Math.min(4, state.comboMultiplier + 1);
    state.score += 250 * state.comboMultiplier;
    helpers.spawnParticles(state.manifest.x, state.manifest.y, ['#FDE047', '#2DD4BF', '#FFFBEB'], 16, 70, 210);
    const grabbedMsg =
      state.manifest.label === 'VAN KEYS' ? 'VAN KEYS GRABBED! START THE VAN!' : 'MANIFEST GRABBED! EXIT OPEN!';
    helpers.spawnCallout(state.manifest.x, state.manifest.y - 26, grabbedMsg, '#2DD4BF');
    cues.push(SFX_CUES.MANIFEST);
  }

  if (state.manifestGrabbed && Math.hypot(b.x - state.exitDoor.x, b.y - state.exitDoor.y) < 46) {
    const stageClearBonus = 400 + (state.stealthBonusEligible ? 150 : 0);
    state.score += stageClearBonus;
    const total = getTotalStages();

    if (state.gameMode === MODE_OVERTIME) {
      state.waveNumber += 1;
      state.decoyCount = Math.min(state.perks.express_stamps ? 8 : 6, state.decoyCount + 1);
      const speedScale = 1 + Math.min(0.65, (state.waveNumber - 1) * 0.08);
      cues.push(SFX_CUES.STAGE_CLEAR);
      loadEscapeStage(state, helpers.rng, (state.waveNumber - 1) % total, speedScale);
      cues.push(SFX_CUES.PERK_DRAFT);
      return cues;
    }

    if (state.stageIndex + 1 < total) {
      cues.push(SFX_CUES.STAGE_CLEAR);
      loadEscapeStage(state, helpers.rng, state.stageIndex + 1, 1);
      return cues;
    }

    const ghostRunBonus = state.alertsTriggered === 0 ? 500 : 0;
    const speedRunBonus = state.elapsed <= CAMPAIGN_PAR_TIME_SEC ? 300 : 0;
    state.score += state.hearts * 200 + ghostRunBonus + speedRunBonus;
    state.finished = true;
    state.escaped = true;
    cues.push(SFX_CUES.VICTORY);
    return cues;
  }

  updateCastIronOvens(state, helpers, cues);
  updateRotatingSearchlights(state, dt, helpers, cues);
  updateCarvingKnives(state, dt, helpers, cues);
  updateFarmersAI(state, dt, helpers, cues);

  const anyChasing = state.farmers.some((f) => f.aiState === 'chase');
  if (anyChasing) {
    state.heartbeatTimer -= dt;
    if (state.heartbeatTimer <= 0) {
      state.heartbeatTimer = 0.62;
      cues.push(SFX_CUES.HEARTBEAT);
    }
  } else {
    state.heartbeatTimer = 0;
  }

  state.grooveTimer -= dt;
  if (state.grooveTimer <= 0) {
    state.grooveTimer = anyChasing ? 0.24 : 0.42;
    state.grooveBeat = (state.grooveBeat + 1) % 8;
    cues.push(SFX_CUES.GROOVE);
  }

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

export function loadEscapeStage(state, rng, index, speedScale = 1) {
  const total = getTotalStages();
  const spec = getStageSpec(index);
  state.stageIndex = index % total;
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
  state.barnaby.hopRemaining = 0;
  state.barnaby.hopCooldown = 0;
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
  state.particles = [];
  state.callouts = [];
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
      : `STAGE ${state.stageIndex + 1}/${total} — ${spec.title.toUpperCase()}`;
}

export function damageTurkeyHero(state, rng, reasonLabel, cues) {
  const b = state.barnaby;
  if (b.invuln > 0 || state.finished) return;

  state.hearts -= 1;
  state.stealthBonusEligible = false;
  state.comboMultiplier = 1;
  b.invuln = 1.65;
  b.hurtFlash = 1.5;
  b.inBox = false;
  b.hopRemaining = 0;
  state.trauma = 13;
  state.hitstopTimer = 0.048;
  spawnBurstParticles(state, rng, b.x, b.y, ['#EF4444', '#F97316', '#FDE047', '#FFFBEB'], 18, 85, 225);
  spawnFloatingCallout(state, b.x, b.y - 34, reasonLabel, '#FCA5A5');
  cues.push(SFX_CUES.DAMAGE);

  if (state.hearts <= 0) {
    state.finished = true;
    state.escaped = false;
    cues.push(SFX_CUES.CAUGHT);
  }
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

export function computeEscapeProgress(state) {
  if (state.escaped) return 1;
  const total = getTotalStages();
  const stageBase = state.stageIndex / total;
  const withinStage = state.manifestGrabbed ? 0.65 : 0.25;
  const xFrac = Math.max(0, Math.min(1, (state.barnaby.x - 100) / (CANVAS_W - 220)));
  return Math.max(0.04, Math.min(0.99, stageBase + (withinStage * 0.6 + xFrac * 0.4) / total));
}

export function applyCourierPerk(state, perkId) {
  if (!perkId || !Object.prototype.hasOwnProperty.call(state.perks, perkId)) return;
  state.perks[perkId] = true;
  if (perkId === 'express_stamps') state.decoyCount += 2;
  else if (perkId === 'turbo_feathers') state.barnaby.stamina = 100;
  spawnFloatingCallout(state, state.barnaby.x, state.barnaby.y - 34, 'PERK EQUIPPED!', '#38BDF8');
}

export function resetEscapeRun(state, rng, inputMemory, mode = MODE_CAMPAIGN) {
  state.gameMode = mode;
  state.waveNumber = 1;
  state.elapsed = 0;
  state.score = 0;
  state.comboMultiplier = 1;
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
  state.perks = { turbo_feathers: false, express_stamps: false, silent_box: false };
  state.barnaby.stamina = 100;
  state.particles = [];
  state.callouts = [];
  inputMemory.prevBoxHeld = false;
  inputMemory.prevDashHeld = false;
  inputMemory.prevHopHeld = false;
  loadEscapeStage(state, rng, 0, 1);
}

function createInitialGameState() {
  return {
    gameMode: MODE_CAMPAIGN,
    waveNumber: 1,
    elapsed: 0,
    stageIndex: 0,
    score: 0,
    comboMultiplier: 1,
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
    perks: { turbo_feathers: false, express_stamps: false, silent_box: false },
    ambientMotes: [],
    stageBannerTimer: 0,
    stageBannerText: '',
    barnaby: {
      x: 112,
      y: 406,
      radius: 18,
      facing: 0,
      moving: false,
      inBox: false,
      inGravy: false,
      boxPop: 0,
      dashRemaining: 0,
      hopRemaining: 0,
      hopCooldown: 0,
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
    manifest: { x: 640, y: 186, label: 'MANIFEST' },
    exitDoor: { x: 1184, y: 406, label: 'EXIT' },
  };
}

function spawnBurstParticles(state, rng, x, y, palette, count, speedMin = 55, speedMax = 175) {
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
      size: rngRange(rng, 3.8, 7.6),
      color,
    });
  }
}

function spawnFloatingCallout(state, x, y, label, fill = '#FDE047') {
  state.callouts.push({ x, y, label, fill, life: 1.15, maxLife: 1.15 });
}
