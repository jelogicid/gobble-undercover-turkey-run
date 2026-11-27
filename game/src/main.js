import { FIXED_DT, STORAGE_BEST_KEY, UI_BUTTONS } from './config.js';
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
  SFX_LETTER_LAND,
  SFX_MANIFEST,
  SFX_SPOTTED,
  SFX_STAGE_CLEAR,
  SFX_STAMP,
  SFX_VICTORY,
} from './world.js';
import {
  CMD_POINTER_CLICK,
  CMD_START_OR_RESTART,
  CMD_THROW_DECOY,
  CMD_TOGGLE_MUTE,
  CMD_TOGGLE_PAUSE,
  createControls,
} from './input.js';
import { createHeistRenderer, VIEW_OVER, VIEW_PAUSED, VIEW_PLAY, VIEW_TITLE } from './render.js';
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

function loadBestScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(STORAGE_BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function storeBestScore(score) {
  try {
    window.localStorage.setItem(STORAGE_BEST_KEY, String(score));
  } catch {
    // Ignore storage restriction in private/sandbox contexts
  }
}

function hitRect(pt, rect) {
  return pt && pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
}

let bestScore = loadBestScore();
let viewMode = VIEW_TITLE;

function startFreshHeist() {
  sim.resetRun();
  viewMode = VIEW_PLAY;
  if (announcer) announcer.textContent = 'Gobble Undercover heist started. Stage 1: Autumn Barn Mailroom.';
}

const controls = createControls(canvas, (cmd, point) => {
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

  if (cmd === CMD_START_OR_RESTART && (viewMode === VIEW_TITLE || viewMode === VIEW_OVER)) {
    startFreshHeist();
    return;
  }

  if (cmd === CMD_POINTER_CLICK) {
    if (viewMode === VIEW_TITLE) {
      startFreshHeist();
      return;
    }
    if (viewMode === VIEW_OVER) {
      startFreshHeist();
      return;
    }
    if (viewMode === VIEW_PAUSED && hitRect(point, UI_BUTTONS.resume)) {
      viewMode = VIEW_PLAY;
      return;
    }
  }

  if (cmd === CMD_THROW_DECOY && viewMode === VIEW_PLAY && point) {
    if (sim.launchDecoy(point.x, point.y)) {
      sound.playLetterThrow();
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
      case SFX_CURIOUS:
        sound.playFarmerCurious();
        break;
      case SFX_SPOTTED:
        sound.playFarmerSpotted();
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
          storeBestScore(bestScore);
        }
        viewMode = VIEW_OVER;
        if (announcer) {
          announcer.textContent = cue === SFX_VICTORY
            ? `Special delivery! Barnaby escaped with score ${finalScore}.`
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
  spriteBundle.ready.then(() => stagePreviewShot(previewShot, sim, renderer, bestScore));
} else {
  let prevTimestamp = performance.now();
  let accumulator = 0;

  // Stage 1 preview sits live behind Title Screen
  sim.loadStage(0);

  function tick(now) {
    const dt = Math.min(MAX_FRAME_DELTA, Math.max(0, (now - prevTimestamp) / 1000));
    prevTimestamp = now;

    if (viewMode === VIEW_PLAY) {
      accumulator += dt;
      while (accumulator >= FIXED_DT) {
        const cues = sim.stepSimulation(FIXED_DT, controls);
        dispatchAudioCues(cues);
        accumulator -= FIXED_DT;
      }
    }

    renderer.renderFrame(sim.state, viewMode, bestScore, sound.muted, controls.pointer);
    window.requestAnimationFrame(tick);
  }

  window.requestAnimationFrame(tick);
}
