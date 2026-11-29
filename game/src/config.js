export const FIXED_DT = 1 / 60;
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const HUD_HEIGHT = 96;
export const ARENA_PAD = 38;
export const INK_DARK = '#1C130E';

export const MAX_HEARTS = 3;
export const STARTING_DECOYS = 3;
export const THROW_MAX_RANGE = 350;
export const DECOY_HEARING_RADIUS = 430;
export const OVEN_BLAST_RANGE = 186;
export const OVEN_HALF_ARC = 0.45;
export const OVEN_TEMP_LABEL = '450°F';
export const VALVE_SHUTDOWN_SEC = 7.5;
export const CAMPAIGN_PAR_TIME_SEC = 180;
export const TURKEY_HOP_DURATION = 0.34;
export const TURKEY_HOP_COOLDOWN = 0.95;

export const MODE_CAMPAIGN = 'campaign';
export const MODE_OVERTIME = 'overtime';

export const VIEW_TITLE = 'title';
export const VIEW_PLAY = 'play';
export const VIEW_PAUSED = 'paused';
export const VIEW_PERK = 'perk';
export const VIEW_OVER = 'over';

export const CMD_START_OR_RESTART = 'confirm';
export const CMD_START_OVERTIME = 'overtime';
export const CMD_PICK_PERK = 'perk';
export const CMD_TOGGLE_PAUSE = 'pause';
export const CMD_TOGGLE_MUTE = 'mute';
export const CMD_POINTER_CLICK = 'click';

export const STORAGE_BEST_KEY = 'gobble_undercover_best_score_v5';
export const STORAGE_BEST_TIME_KEY = 'gobble_undercover_best_time_v5';

export const OVERTIME_PERKS = [
  {
    id: 'turbo_feathers',
    key: '1',
    title: 'TURBO FEATHERS',
    desc: '+40% Dash Recharge & Faster Sprint',
  },
  {
    id: 'express_stamps',
    key: '2',
    title: 'EXPRESS STAMPS',
    desc: '+2 Decoys & Wider Lure Radius',
  },
  {
    id: 'silent_box',
    key: '3',
    title: 'SILENT PARCEL',
    desc: 'Creep Slowly Inside Box Undetected',
  },
];

export const UI_BUTTONS = {
  startCampaign: { x: 222, y: 608, w: 432, h: 66 },
  startOvertime: { x: 676, y: 608, w: 382, h: 66 },
  restart: { x: 186, y: 552, w: 454, h: 66 },
  resume: { x: 470, y: 402, w: 340, h: 60 },
  perkCards: OVERTIME_PERKS.map((perk, idx) => ({
    x: 224 + idx * 288,
    y: 300,
    w: 256,
    h: 176,
    ...perk,
  })),
};

export const SFX_CUES = Object.freeze({
  BOX_ENTER: 'box_enter',
  BOX_EXIT: 'box_exit',
  LETTER_LAND: 'letter_land',
  DASH: 'dash',
  HOP: 'hop',
  CORN: 'corn',
  STAMP: 'stamp',
  MANIFEST: 'manifest',
  RESCUE: 'rescue',
  SABOTAGE: 'sabotage',
  CURIOUS: 'curious',
  SPOTTED: 'spotted',
  HEARTBEAT: 'heartbeat',
  GROOVE: 'groove',
  OVEN_ROAR: 'oven_roar',
  GRAVY: 'gravy',
  PERK_DRAFT: 'perk_draft',
  DAMAGE: 'damage',
  STAGE_CLEAR: 'stage_clear',
  VICTORY: 'victory',
  CAUGHT: 'caught',
});
