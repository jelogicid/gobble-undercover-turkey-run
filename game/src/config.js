export const FIXED_DT = 1 / 60;
export const STORAGE_BEST_KEY = 'gobble_undercover_best_score_v2';
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const HUD_HEIGHT = 84;
export const ARENA_PAD = 38;
export const MAX_HEARTS = 3;
export const STARTING_DECOYS = 3;
export const THROW_MAX_RANGE = 350;
export const DECOY_HEARING_RADIUS = 430;
export const OVEN_BLAST_RANGE = 172;
export const OVEN_HALF_ARC = 0.44;

export const UI_BUTTONS = {
  start: { x: 455, y: 486, w: 370, h: 64 },
  restart: { x: 465, y: 458, w: 350, h: 62 },
  resume: { x: 480, y: 392, w: 320, h: 56 },
};

export const STAGES = [
  {
    key: 'mailroom',
    title: 'Autumn Barn Mailroom',
    backdropKey: 'bgBarn',
    floorBase: '#7D4B2A',
    floorPlank: '#6A3E20',
    crateFill: '#8E4E24',
    crateInner: '#AC6535',
    crateAccent: '#5C3116',
    spawn: { x: 112, y: 400 },
    manifest: { x: 640, y: 176 },
    exit: { x: 1184, y: 400 },
    walls: [
      { x: 256, y: 204, w: 62, h: 186, style: 'crate' },
      { x: 514, y: 382, w: 204, h: 56, style: 'crate' },
      { x: 842, y: 186, w: 62, h: 204, style: 'crate' },
      { x: 968, y: 486, w: 146, h: 56, style: 'crate' },
    ],
    ovens: [
      { x: 428, y: 148, dir: Math.PI / 2, cycleSec: 3.6, offsetSec: 0.3 },
    ],
    knives: [
      { ax: 774, ay: 588, bx: 774, by: 228, speed: 210, offset: 0.25 },
    ],
    farmers: [
      {
        route: [
          { x: 404, y: 288 },
          { x: 758, y: 288 },
          { x: 758, y: 568 },
          { x: 404, y: 568 },
        ],
        speed: 116,
        coneHalfAngle: 0.46,
        sightRange: 270,
      },
    ],
    pickups: [
      { kind: 'corn', x: 184, y: 186 },
      { kind: 'stamp', x: 404, y: 616 },
      { kind: 'corn', x: 966, y: 224 },
      { kind: 'stamp', x: 1042, y: 604 },
    ],
  },
  {
    key: 'pantry',
    title: 'Harvest Prep Pantry',
    backdropKey: 'bgPantry',
    floorBase: '#5C554E',
    floorPlank: '#4C453F',
    crateFill: '#6B5848',
    crateInner: '#87705C',
    crateAccent: '#43362C',
    spawn: { x: 104, y: 594 },
    manifest: { x: 1126, y: 172 },
    exit: { x: 1184, y: 594 },
    walls: [
      { x: 222, y: 312, w: 176, h: 56, style: 'pantry' },
      { x: 514, y: 162, w: 58, h: 226, style: 'pantry' },
      { x: 754, y: 392, w: 58, h: 218, style: 'pantry' },
      { x: 932, y: 264, w: 168, h: 56, style: 'pantry' },
    ],
    ovens: [
      { x: 368, y: 144, dir: Math.PI / 2, cycleSec: 3.1, offsetSec: 0.9 },
      { x: 904, y: 636, dir: -Math.PI / 2, cycleSec: 2.9, offsetSec: 0.1 },
    ],
    knives: [
      { ax: 280, ay: 492, bx: 696, by: 492, speed: 248, offset: 0.4 },
      { ax: 634, ay: 214, bx: 1030, by: 214, speed: 242, offset: 1.7 },
    ],
    farmers: [
      {
        route: [
          { x: 454, y: 220 },
          { x: 454, y: 588 },
          { x: 668, y: 588 },
          { x: 668, y: 220 },
        ],
        speed: 130,
        coneHalfAngle: 0.48,
        sightRange: 282,
      },
      {
        route: [
          { x: 874, y: 174 },
          { x: 1152, y: 174 },
          { x: 1152, y: 458 },
          { x: 874, y: 458 },
        ],
        speed: 136,
        coneHalfAngle: 0.48,
        sightRange: 276,
      },
    ],
    pickups: [
      { kind: 'stamp', x: 158, y: 204 },
      { kind: 'corn', x: 634, y: 344 },
      { kind: 'stamp', x: 872, y: 562 },
      { kind: 'corn', x: 1054, y: 382 },
    ],
  },
  {
    key: 'kitchen',
    title: 'The Roasting Kitchen',
    backdropKey: 'bgKitchen',
    floorBase: '#383B45',
    floorPlank: '#2A2D36',
    crateFill: '#475569',
    crateInner: '#64748B',
    crateAccent: '#1E293B',
    spawn: { x: 104, y: 400 },
    manifest: { x: 640, y: 400 },
    exit: { x: 1184, y: 400 },
    walls: [
      { x: 246, y: 196, w: 60, h: 162, style: 'counter' },
      { x: 246, y: 446, w: 60, h: 162, style: 'counter' },
      { x: 534, y: 242, w: 212, h: 52, style: 'counter' },
      { x: 534, y: 506, w: 212, h: 52, style: 'counter' },
      { x: 924, y: 196, w: 60, h: 162, style: 'counter' },
      { x: 924, y: 446, w: 60, h: 162, style: 'counter' },
    ],
    ovens: [
      { x: 424, y: 142, dir: Math.PI / 2, cycleSec: 2.7, offsetSec: 0.1 },
      { x: 424, y: 646, dir: -Math.PI / 2, cycleSec: 2.7, offsetSec: 1.45 },
      { x: 834, y: 142, dir: Math.PI / 2, cycleSec: 2.5, offsetSec: 0.8 },
    ],
    knives: [
      { ax: 424, ay: 318, bx: 424, by: 486, speed: 270, offset: 0.0 },
      { ax: 836, ay: 586, bx: 836, by: 224, speed: 295, offset: 1.1 },
      { ax: 1054, ay: 224, bx: 1054, by: 580, speed: 265, offset: 0.6 },
    ],
    farmers: [
      {
        route: [
          { x: 372, y: 196 },
          { x: 874, y: 196 },
          { x: 874, y: 602 },
          { x: 372, y: 602 },
        ],
        speed: 144,
        coneHalfAngle: 0.5,
        sightRange: 300,
      },
      {
        route: [
          { x: 1086, y: 186 },
          { x: 1086, y: 614 },
        ],
        speed: 142,
        coneHalfAngle: 0.5,
        sightRange: 290,
      },
    ],
    pickups: [
      { kind: 'stamp', x: 174, y: 166 },
      { kind: 'corn', x: 174, y: 626 },
      { kind: 'stamp', x: 640, y: 166 },
      { kind: 'corn', x: 640, y: 626 },
    ],
  },
];
