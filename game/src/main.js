import {
  FIXED_DT,
  MODE_CAMPAIGN,
  MODE_OVERTIME,
  STORAGE_BEST_KEY,
  STORAGE_BEST_TIME_KEY,
  UI_BUTTONS,
} from './config.js';
import { makeSeededRng } from './random.js';
import { createSoundEngine } from './audio.js';
import { loadGameSprites } from './assets.js';
import {
  createHeistSimulation,
  SFX_BOX_ENTER,
  SFX_BOX_EXIT,
  SFX_CAUGHT,
  SFX_CORN,
  SFX_CURIOUS,
  SFX_DAMAGE,
  SFX_DASH,
  SFX_GRAVY,
  SFX_GROOVE,
  SFX_HEARTBEAT,
  SFX_LETTER_LAND,
  SFX_MANIFEST,
  SFX_OVEN_ROAR,
  SFX_PERK_DRAFT,
  SFX_RESCUE,
  SFX_SABOTAGE,
  SFX_SPOTTED,
  SFX_STAGE_CLEAR,
  SFX_STAMP,
  SFX_VICTORY,
} from './world.js';
import {
  CMD_PICK_PERK,
  CMD_POINTER_CLICK,
  CMD_START_OR_RESTART,
  CMD_START_OVERTIME,
  CMD_TOGGLE_MUTE,
  CMD_TOGGLE_PAUSE,
  createControls,
} from './input.js';
import { createHeistRenderer, VIEW_OVER, VIEW_PAUSED, VIEW_PERK, VIEW_PLAY, VIEW_TITLE } from './render.js';
import { stagePreviewShot } from './shots.js';

const MAX_FRAME_DELTA = 0.25;

const query = new URLSearchParams(window.location.search);
const previewShot = query.get('shot');
const parsedSeed = Number.parseInt(query.get('seed') ?? '', 10);
const activeSeed = Number.isInteger(parsedSeed) ? parsedSeed : Math.floor(Math.random() * 0xffffffff);

const canvas = document.getElementById('stage');
const announcer = document.getElementById('announcer');
const sound = createSoundEngine();
const spriteBundle = loadGameSprites();
const sim = createHeistSimulation(makeSeededRng(activeSeed));
const renderer = createHeistRenderer(canvas, spriteBundle.sprites);

function readStorageNumber(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function writeStorageNumber(key, val) {
  try {
    window.localStorage.setItem(key, String(Math.floor(val)));
  } catch {
    // Ignore storage restrictions in sandboxed views
  }
}

function hitRect(pt, rect) {
  return pt && pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
}

let bestScore = readStorageNumber(STORAGE_BEST_KEY);
let bestTime = readStorageNumber(STORAGE_BEST_TIME_KEY);
let lastMode = MODE_CAMPAIGN;
let viewMode = VIEW_TITLE;

function startHeist(mode) {
  lastMode = mode;
  sim.resetRun(mode);
  viewMode = VIEW_PLAY;
  if (announcer) {
    announcer.textContent =
      mode === MODE_OVERTIME
        ? 'Overtime Endless Shift started.'
        : 'Gobble Undercover 5-stage campaign started. Stage 1: Autumn Barn Mailroom.';
  }
}

function choosePerk(index) {
  const card = UI_BUTTONS.perkCards[index];
  if (!card) return;
  sim.applyPerk(card.id);
  sound.playPickupStamp();
  viewMode = VIEW_PLAY;
}

const controls = createControls(canvas, (cmd, payload) => {
  if (cmd === CMD_TOGGLE_MUTE) {
    sound.toggleMute();
    return;
  }

  if (cmd === CMD_TOGGLE_PAUSE) {
    if (viewMode === VIEW_PLAY) {
      viewMode = VIEW_PAUSED;
    } else if (viewMode === VIEW_PAUSED) {
      viewMode = VIEW_PLAY;
    }
    return;
  }

  if (cmd === CMD_PICK_PERK && viewMode === VIEW_PERK) {
    choosePerk(payload);
    return;
  }

  if (cmd === CMD_START_OVERTIME && (viewMode === VIEW_TITLE || viewMode === VIEW_OVER)) {
    startHeist(MODE_OVERTIME);
    return;
  }

  if (cmd === CMD_START_OR_RESTART && (viewMode === VIEW_TITLE || viewMode === VIEW_OVER)) {
    startHeist(viewMode === VIEW_OVER ? lastMode : MODE_CAMPAIGN);
    return;
  }

  if (cmd === CMD_POINTER_CLICK) {
    const point = payload;
    if (viewMode === VIEW_TITLE) {
      if (hitRect(point, UI_BUTTONS.startOvertime)) {
        startHeist(MODE_OVERTIME);
      } else {
        startHeist(MODE_CAMPAIGN);
      }
      return;
    }
    if (viewMode === VIEW_OVER) {
      startHeist(lastMode);
      return;
    }
    if (viewMode === VIEW_PAUSED) {
      if (hitRect(point, UI_BUTTONS.resume)) viewMode = VIEW_PLAY;
      return;
    }
    if (viewMode === VIEW_PERK) {
      UI_BUTTONS.perkCards.forEach((card, idx) => {
        if (hitRect(point, card)) choosePerk(idx);
      });
      return;
    }
    // Strictly only throws a decoy when already inside live gameplay (no click-through waste!)
    if (viewMode === VIEW_PLAY && point) {
      if (sim.launchDecoy(point.x, point.y)) {
        sound.playLetterThrow();
      }
    }
  }
});

function dispatchAudioCues(cues) {
  for (const cue of cues) {
    switch (cue) {
      case SFX_BOX_ENTER:
        sound.playBoxEnter();
        break;
      case SFX_BOX_EXIT:
        sound.playBoxExit();
        break;
      case SFX_LETTER_LAND:
        sound.playLetterLand();
        break;
      case SFX_DASH:
        sound.playFeatherDash();
        break;
      case SFX_CORN:
        sound.playPickupCorn();
        break;
      case SFX_STAMP:
        sound.playPickupStamp();
        break;
      case SFX_MANIFEST:
        sound.playManifestGrab();
        break;
      case SFX_RESCUE:
        sound.playRescue();
        break;
      case SFX_SABOTAGE:
        sound.playSabotage();
        break;
      case SFX_CURIOUS:
        sound.playFarmerCurious();
        break;
      case SFX_SPOTTED:
        sound.playFarmerSpotted();
        break;
      case SFX_HEARTBEAT:
        sound.playChaseHeartbeat();
        break;
      case SFX_GROOVE: {
        const chasing = sim.state.farmers.some((f) => f.aiState === 'chase');
        sound.playStealthStep(sim.state.grooveBeat, chasing);
        break;
      }
      case SFX_OVEN_ROAR:
        sound.playOvenRoar();
        break;
      case SFX_GRAVY:
        sound.playGravySquelch();
        break;
      case SFX_PERK_DRAFT:
        viewMode = VIEW_PERK;
        break;
      case SFX_DAMAGE:
        sound.playDamage();
        break;
      case SFX_STAGE_CLEAR:
        sound.playStageClear();
        break;
      case SFX_VICTORY:
      case SFX_CAUGHT: {
        if (cue === SFX_VICTORY) sound.playEscapeVictory();
        else sound.playDamage();

        const finalScore = Math.floor(sim.state.score);
        if (finalScore > bestScore) {
          bestScore = finalScore;
          writeStorageNumber(STORAGE_BEST_KEY, bestScore);
        }
        if (cue === SFX_VICTORY && sim.state.gameMode === MODE_CAMPAIGN) {
          const secs = Math.max(1, Math.floor(sim.state.elapsed));
          if (bestTime === 0 || secs < bestTime) {
            bestTime = secs;
            writeStorageNumber(STORAGE_BEST_TIME_KEY, bestTime);
          }
        }
        viewMode = VIEW_OVER;
        if (announcer) {
          announcer.textContent = cue === SFX_VICTORY
            ? `Special delivery! Barnaby escaped all 5 stages with score ${finalScore}.`
            : `Busted for dinner with score ${finalScore}.`;
        }
        break;
      }
      default:
        break;
    }
  }
}

if (previewShot) {
  spriteBundle.ready.then(() => stagePreviewShot(previewShot, sim, renderer, bestScore, bestTime));
} else {
  let prevTimestamp = performance.now();
  let accumulator = 0;

  sim.loadStage(0, 1);

  function tick(now) {
    const dt = Math.min(MAX_FRAME_DELTA, Math.max(0, (now - prevTimestamp) / 1000));
    prevTimestamp = now;

    if (viewMode === VIEW_PLAY) {
      accumulator += dt;
      while (accumulator >= FIXED_DT && viewMode === VIEW_PLAY) {
        const cues = sim.stepSimulation(FIXED_DT, controls);
        dispatchAudioCues(cues);
        accumulator -= FIXED_DT;
      }
    }

    renderer.renderFrame(sim.state, viewMode, bestScore, bestTime, sound.muted, controls.pointer);
    window.requestAnimationFrame(tick);
  }

  window.requestAnimationFrame(tick);
}
