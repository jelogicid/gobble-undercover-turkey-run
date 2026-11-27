export const FIXED_DT = 1 / 60;
export const STORAGE_BEST_KEY = 'gobble_undercover_best_score_v2';
export const STORAGE_BEST_TIME_KEY = 'gobble_undercover_best_time_v2';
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
export const VALVE_SHUTDOWN_SEC = 7.5;
export const CAMPAIGN_PAR_TIME_SEC = 180;

export const MODE_CAMPAIGN = 'campaign';
export const MODE_OVERTIME = 'overtime';

export const UI_BUTTONS = {
  startCampaign: { x: 286, y: 616, w: 364, h: 58 },
  startOvertime: { x: 666, y: 616, w: 328, h: 58 },
  restart: { x: 248, y: 556, w: 352, h: 58 },
  resume: { x: 480, y: 402, w: 320, h: 56 },
  perkCards: [
    { x: 224, y: 300, w: 256, h: 176, id: 'turbo_feathers', key: '1', title: 'TURBO FEATHERS', desc: '+40% Dash Recharge & Faster Sprint' },
    { x: 512, y: 300, w: 256, h: 176, id: 'express_stamps', key: '2', title: 'EXPRESS STAMPS', desc: '+2 Decoys & Wider Lure Radius' },
    { x: 800, y: 300, w: 256, h: 176, id: 'silent_box', key: '3', title: 'SILENT PARCEL', desc: 'Creep Slowly Inside Box Undetected' },
  ],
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
    manifestLabel: 'MANIFEST',
    exitLabel: 'EXIT',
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
      { x: 428, y: 162, dir: Math.PI / 2, cycleSec: 3.6, offsetSec: 0.3 },
    ],
    knives: [
      { ax: 774, ay: 588, bx: 774, by: 228, speed: 210, offset: 0.25 },
    ],
    gravyPuddles: [],
    searchlights: [],
    cage: { x: 176, y: 584 },
    sabotage: { kind: 'menu', x: 1044, y: 202 },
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
      { kind: 'corn', x: 966, y: 294 },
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
    manifestLabel: 'MANIFEST',
    exitLabel: 'EXIT',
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
    gravyPuddles: [],
    searchlights: [],
    cage: { x: 158, y: 422 },
    sabotage: { kind: 'valve', x: 634, y: 618 },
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
    manifestLabel: 'MANIFEST',
    exitLabel: 'EXIT',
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
    gravyPuddles: [],
    searchlights: [],
    cage: { x: 174, y: 274 },
    sabotage: { kind: 'valve', x: 356, y: 530 },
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
          { x: 1026, y: 218 },
          { x: 1026, y: 586 },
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
  {
    key: 'banquet',
    title: 'The Banquet Dining Hall',
    backdropKey: 'bgBanquet',
    floorBase: '#6B3228',
    floorPlank: '#54251E',
    crateFill: '#7F1D1D',
    crateInner: '#B91C1C',
    crateAccent: '#FDE68A',
    manifestLabel: 'MANIFEST',
    exitLabel: 'EXIT',
    spawn: { x: 104, y: 400 },
    manifest: { x: 632, y: 166 },
    exit: { x: 1184, y: 400 },
    walls: [
      { x: 266, y: 230, w: 230, h: 58, style: 'table' },
      { x: 266, y: 500, w: 230, h: 58, style: 'table' },
      { x: 760, y: 230, w: 230, h: 58, style: 'table' },
      { x: 760, y: 500, w: 230, h: 58, style: 'table' },
    ],
    ovens: [
      { x: 632, y: 642, dir: -Math.PI / 2, cycleSec: 2.8, offsetSec: 0.4 },
      { x: 1086, y: 144, dir: Math.PI / 2, cycleSec: 2.6, offsetSec: 1.4 },
    ],
    knives: [
      { ax: 554, ay: 184, bx: 554, by: 588, speed: 272, offset: 0.3 },
      { ax: 706, ay: 588, bx: 706, by: 184, speed: 278, offset: 1.7 },
    ],
    gravyPuddles: [
      { x: 630, y: 394, rx: 62, ry: 34 },
      { x: 1064, y: 320, rx: 46, ry: 28 },
    ],
    searchlights: [],
    cage: { x: 380, y: 394 },
    sabotage: { kind: 'menu', x: 874, y: 394 },
    farmers: [
      {
        route: [
          { x: 192, y: 170 },
          { x: 524, y: 170 },
          { x: 524, y: 618 },
          { x: 192, y: 618 },
        ],
        speed: 142,
        coneHalfAngle: 0.52,
        sightRange: 295,
      },
      {
        route: [
          { x: 732, y: 174 },
          { x: 1044, y: 174 },
          { x: 1044, y: 612 },
          { x: 732, y: 612 },
        ],
        speed: 146,
        coneHalfAngle: 0.52,
        sightRange: 295,
      },
    ],
    pickups: [
      { kind: 'stamp', x: 176, y: 170 },
      { kind: 'corn', x: 380, y: 622 },
      { kind: 'stamp', x: 874, y: 622 },
      { kind: 'corn', x: 1084, y: 540 },
    ],
  },
  {
    key: 'yard',
    title: 'Midnight Escape Yard',
    backdropKey: 'bgYard',
    floorBase: '#273043',
    floorPlank: '#1E2534',
    crateFill: '#92400E',
    crateInner: '#D97706',
    crateAccent: '#78350F',
    manifestLabel: 'VAN KEYS',
    exitLabel: 'VAN',
    spawn: { x: 102, y: 400 },
    manifest: { x: 640, y: 400 },
    exit: { x: 1184, y: 400 },
    walls: [
      { x: 244, y: 204, w: 66, h: 150, style: 'hay' },
      { x: 244, y: 448, w: 66, h: 150, style: 'hay' },
      { x: 536, y: 248, w: 208, h: 52, style: 'hay' },
      { x: 536, y: 500, w: 208, h: 52, style: 'hay' },
      { x: 912, y: 204, w: 66, h: 150, style: 'hay' },
      { x: 912, y: 448, w: 66, h: 150, style: 'hay' },
    ],
    ovens: [
      { x: 422, y: 140, dir: Math.PI / 2, cycleSec: 2.5, offsetSec: 0.2 },
      { x: 846, y: 648, dir: -Math.PI / 2, cycleSec: 2.5, offsetSec: 1.3 },
    ],
    knives: [
      { ax: 422, ay: 296, bx: 422, by: 536, speed: 290, offset: 0.0 },
      { ax: 846, ay: 540, bx: 846, by: 264, speed: 300, offset: 1.2 },
      { ax: 1054, ay: 204, bx: 1054, by: 596, speed: 285, offset: 0.5 },
    ],
    gravyPuddles: [],
    searchlights: [
      { x: 422, y: 398, startAngle: 0.4, speed: 0.88, halfArc: 0.24, range: 210 },
      { x: 846, y: 398, startAngle: 3.4, speed: -0.94, halfArc: 0.24, range: 210 },
    ],
    cage: { x: 168, y: 612 },
    sabotage: { kind: 'valve', x: 640, y: 168 },
    farmers: [
      {
        route: [
          { x: 356, y: 190 },
          { x: 874, y: 190 },
          { x: 874, y: 604 },
          { x: 356, y: 604 },
        ],
        speed: 152,
        coneHalfAngle: 0.52,
        sightRange: 305,
      },
      {
        route: [
          { x: 1018, y: 222 },
          { x: 1018, y: 584 },
        ],
        speed: 150,
        coneHalfAngle: 0.52,
        sightRange: 295,
      },
    ],
    pickups: [
      { kind: 'stamp', x: 168, y: 178 },
      { kind: 'corn', x: 640, y: 624 },
      { kind: 'stamp', x: 786, y: 400 },
      { kind: 'corn', x: 1018, y: 618 },
    ],
  },
];
