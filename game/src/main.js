import {
  FIXED_DT,
  MODE_CAMPAIGN,
  MODE_OVERTIME,
  SFX_CUES,
  STORAGE_BEST_KEY,
  STORAGE_BEST_TIME_KEY,
  UI_BUTTONS,
} from './config.js';
import { makeSeededRng } from './random.js';
import { createAudioEngine } from './audio.js';
import { loadGameSprites } from './assets.js';
import { createTurkeyEscapeSimulation } from './simulation.js';
import {
  CMD_PICK_PERK,
  CMD_POINTER_CLICK,
  CMD_START_OR_RESTART,
  CMD_START_OVERTIME,
  CMD_TOGGLE_MUTE,
  CMD_TOGGLE_PAUSE,
  createInputController,
} from './input.js';
import { createArenaRenderer, VIEW_OVER, VIEW_PAUSED, VIEW_PERK, VIEW_PLAY, VIEW_TITLE } from './renderer.js';

const MAX_FRAME_DELTA = 0.25;

/**
 * Main entry point wiring the fixed-timestep turkey escape simulation,
 * keyboard/mouse controller, procedural audio engine, and Canvas2D renderer.
 */
export function startTurkeyEscapeGame() {
  const query = new URLSearchParams(window.location.search);
  const parsedSeed = Number.parseInt(query.get('seed') ?? '', 10);
  const activeSeed = Number.isInteger(parsedSeed) ? parsedSeed : Math.floor(Math.random() * 0xffffffff);

  const canvas = document.getElementById('stage');
  const announcer = document.getElementById('announcer');
  const sound = createAudioEngine();
  const spriteBundle = loadGameSprites();
  const sim = createTurkeyEscapeSimulation(makeSeededRng(activeSeed));
  const renderer = createArenaRenderer(canvas, spriteBundle.sprites);

  let bestScore = readStorageNumber(STORAGE_BEST_KEY);
  let bestTime = readStorageNumber(STORAGE_BEST_TIME_KEY);
  let lastMode = MODE_CAMPAIGN;
  let viewMode = VIEW_TITLE;

  function startHeistRun(mode) {
    lastMode = mode;
    sim.resetRun(mode);
    viewMode = VIEW_PLAY;
    if (announcer) {
      announcer.textContent =
        mode === MODE_OVERTIME
          ? 'Overtime Endless Shift started.'
          : 'Gobble Undercover 5-stage escape started. Stage 1: Autumn Barn Farmyard.';
    }
  }

  function selectOvertimePerk(index) {
    const card = UI_BUTTONS.perkCards[index];
    if (!card) return;
    sim.applyPerk(card.id);
    sound.playPickupStamp();
    viewMode = VIEW_PLAY;
  }

  const controls = createInputController(canvas, (cmd, payload) => {
    if (cmd === CMD_TOGGLE_MUTE) {
      sound.toggleMute();
      return;
    }
    if (cmd === CMD_TOGGLE_PAUSE) {
      if (viewMode === VIEW_PLAY) viewMode = VIEW_PAUSED;
      else if (viewMode === VIEW_PAUSED) viewMode = VIEW_PLAY;
      return;
    }
    if (cmd === CMD_PICK_PERK && viewMode === VIEW_PERK) {
      selectOvertimePerk(payload);
      return;
    }
    if (cmd === CMD_START_OVERTIME && (viewMode === VIEW_TITLE || viewMode === VIEW_OVER)) {
      startHeistRun(MODE_OVERTIME);
      return;
    }
    if (cmd === CMD_START_OR_RESTART && (viewMode === VIEW_TITLE || viewMode === VIEW_OVER)) {
      startHeistRun(viewMode === VIEW_OVER ? lastMode : MODE_CAMPAIGN);
      return;
    }
    if (cmd === CMD_POINTER_CLICK) {
      const point = payload;
      if (viewMode === VIEW_TITLE) {
        startHeistRun(hitRect(point, UI_BUTTONS.startOvertime) ? MODE_OVERTIME : MODE_CAMPAIGN);
        return;
      }
      if (viewMode === VIEW_OVER) {
        startHeistRun(lastMode);
        return;
      }
      if (viewMode === VIEW_PAUSED) {
        if (hitRect(point, UI_BUTTONS.resume)) viewMode = VIEW_PLAY;
        return;
      }
      if (viewMode === VIEW_PERK) {
        UI_BUTTONS.perkCards.forEach((card, idx) => {
          if (hitRect(point, card)) selectOvertimePerk(idx);
        });
        return;
      }
      if (viewMode === VIEW_PLAY && point && sim.launchDecoy(point.x, point.y)) {
        sound.playLetterThrow();
      }
    }
  });

  function dispatchAudioCues(cues) {
    for (const cue of cues) {
      switch (cue) {
        case SFX_CUES.BOX_ENTER:
          sound.playBoxEnter();
          break;
        case SFX_CUES.BOX_EXIT:
          sound.playBoxExit();
          break;
        case SFX_CUES.LETTER_LAND:
          sound.playLetterLand();
          break;
        case SFX_CUES.DASH:
          sound.playFeatherDash();
          break;
        case SFX_CUES.HOP:
          sound.playTurkeyHop();
          break;
        case SFX_CUES.CORN:
          sound.playPickupCorn();
          break;
        case SFX_CUES.STAMP:
          sound.playPickupStamp();
          break;
        case SFX_CUES.MANIFEST:
          sound.playManifestGrab();
          break;
        case SFX_CUES.RESCUE:
          sound.playRescue();
          break;
        case SFX_CUES.SABOTAGE:
          sound.playSabotage();
          break;
        case SFX_CUES.CURIOUS:
          sound.playFarmerCurious();
          break;
        case SFX_CUES.SPOTTED:
          sound.playFarmerSpotted();
          break;
        case SFX_CUES.HEARTBEAT:
          sound.playChaseHeartbeat();
          break;
        case SFX_CUES.GROOVE: {
          const chasing = sim.state.farmers.some((f) => f.aiState === 'chase');
          sound.playStealthStep(sim.state.grooveBeat, chasing);
          break;
        }
        case SFX_CUES.OVEN_ROAR:
          sound.playOvenRoar();
          break;
        case SFX_CUES.GRAVY:
          sound.playGravySquelch();
          break;
        case SFX_CUES.PERK_DRAFT:
          viewMode = VIEW_PERK;
          break;
        case SFX_CUES.DAMAGE:
          sound.playDamage();
          break;
        case SFX_CUES.STAGE_CLEAR:
          sound.playStageClear();
          break;
        case SFX_CUES.VICTORY:
        case SFX_CUES.CAUGHT: {
          if (cue === SFX_CUES.VICTORY) sound.playEscapeVictory();
          else sound.playDamage();
          const finalScore = Math.floor(sim.state.score);
          if (finalScore > bestScore) {
            bestScore = finalScore;
            writeStorageNumber(STORAGE_BEST_KEY, bestScore);
          }
          if (cue === SFX_CUES.VICTORY && sim.state.gameMode === MODE_CAMPAIGN) {
            const secs = Math.max(1, Math.floor(sim.state.elapsed));
            if (bestTime === 0 || secs < bestTime) {
              bestTime = secs;
              writeStorageNumber(STORAGE_BEST_TIME_KEY, bestTime);
            }
          }
          viewMode = VIEW_OVER;
          if (announcer) {
            announcer.textContent =
              cue === SFX_CUES.VICTORY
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

  let prevTimestamp = performance.now();
  let accumulator = 0;
  sim.loadStage(0, 1);

  // Clean runtime inspection handle for automated browser playtesting
  window.__gobbleRuntime = {
    sim,
    renderer,
    spriteBundle,
    setViewMode(nextMode) {
      viewMode = nextMode;
    },
    renderOnce(opts = {}) {
      renderer.renderFrame(
        sim.state,
        viewMode,
        Math.max(bestScore, Math.floor(sim.state.score)),
        bestTime,
        sound.muted,
        opts.pointer ?? controls.pointer,
        opts,
      );
    },
  };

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

startTurkeyEscapeGame();
