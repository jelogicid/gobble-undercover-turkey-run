import {
  CAMPAIGN_PAR_TIME_SEC,
  CANVAS_H,
  CANVAS_W,
  INK_DARK,
  MODE_OVERTIME,
  UI_BUTTONS,
} from './config.js';
import { getTotalStages } from './stages.js';
import { computeHeistRank } from './simulation.js';
import { formatRunTime } from './hud.js';

/**
 * Full-bleed comic title poster, pause menu, 3-choice Overtime Perk draft modal,
 * and high-contrast Victory / Caught end screen engineered for thumbnail readability.
 */
export function drawTitlePoster(ctx, bestScore, bestTime, sprites) {
  const topGrad = ctx.createLinearGradient(0, 0, 0, 196);
  topGrad.addColorStop(0, 'rgba(11, 19, 36, 0.97)');
  topGrad.addColorStop(0.75, 'rgba(11, 19, 36, 0.72)');
  topGrad.addColorStop(1, 'rgba(11, 19, 36, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, CANVAS_W, 196);

  const botGrad = ctx.createLinearGradient(0, CANVAS_H - 196, 0, CANVAS_H);
  botGrad.addColorStop(0, 'rgba(11, 19, 36, 0)');
  botGrad.addColorStop(0.32, 'rgba(11, 19, 36, 0.78)');
  botGrad.addColorStop(1, 'rgba(11, 19, 36, 0.97)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, CANVAS_H - 196, CANVAS_W, 196);

  ctx.textAlign = 'center';

  // Eyebrow badge
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(CANVAS_W / 2 - 296, 12, 592, 30, 15);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FDE047';
  ctx.font = '900 14.5px system-ui, sans-serif';
  ctx.fillText('5-STAGE FARMYARD-TO-KITCHEN TURKEY STEALTH ESCAPE', CANVAS_W / 2, 32);

  if (sprites.turkey) ctx.drawImage(sprites.turkey, 102, 14, 134, 134);
  if (sprites.parcelBox) ctx.drawImage(sprites.parcelBox, 1044, 18, 126, 124);

  // Giant Sunset-Gold Comic Logo (legible even at 256×144)
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  ctx.fillText('GOBBLE UNDERCOVER', CANVAS_W / 2 + 5, 119);

  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 13;
  ctx.lineJoin = 'round';
  ctx.strokeText('GOBBLE UNDERCOVER', CANVAS_W / 2, 113);

  const titleGrad = ctx.createLinearGradient(0, 44, 0, 120);
  titleGrad.addColorStop(0, '#FEF9C3');
  titleGrad.addColorStop(0.45, '#FACC15');
  titleGrad.addColorStop(1, '#EA580C');
  ctx.fillStyle = titleGrad;
  ctx.fillText('GOBBLE UNDERCOVER', CANVAS_W / 2, 113);

  ctx.font = '800 18px system-ui, sans-serif';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 5;
  const tag = 'Hide in Parcel Box · Dodge 450°F Ovens & Carving Knives · Toss Decoys · Escape!';
  ctx.strokeText(tag, CANVAS_W / 2, 148);
  ctx.fillStyle = '#FFFBEB';
  ctx.fillText(tag, CANVAS_W / 2, 148);

  // Floating Bottom Command Dock
  ctx.fillStyle = 'rgba(11, 19, 36, 0.95)';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(108, 548, 1064, 152, 20);
  ctx.fill();
  ctx.stroke();

  const chips = [
    ['WASD', 'Sneak'],
    ['SPACE / E', 'Parcel Box'],
    ['F / R-CLICK', 'Turkey Hop'],
    ['L-CLICK', 'Decoy Letter'],
    ['SHIFT', 'Feather Dash'],
    ['P / M', 'Pause · SFX'],
  ];
  let chipX = 132;
  ctx.font = '800 12.5px system-ui, sans-serif';
  for (const [k, desc] of chips) {
    const kw = ctx.measureText(k).width + 16;
    const dw = ctx.measureText(desc).width + 14;
    const total = kw + dw + 6;

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(chipX, 562, total, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.textAlign = 'center';
    ctx.fillText(k, chipX + kw / 2, 582);

    ctx.fillStyle = '#E2E8F0';
    ctx.textAlign = 'left';
    ctx.fillText(desc, chipX + kw + 4, 582);

    chipX += total + 10;
  }

  const cBtn = UI_BUTTONS.startCampaign;
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.roundRect(cBtn.x, cBtn.y, cBtn.w, cBtn.h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PLAY 5-STAGE HEIST [ENTER]', cBtn.x + cBtn.w / 2, cBtn.y + 42);

  const oBtn = UI_BUTTONS.startOvertime;
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.roundRect(oBtn.x, oBtn.y, oBtn.w, oBtn.h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7DD3FC';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('OVERTIME ENDLESS [2]', oBtn.x + oBtn.w / 2, oBtn.y + 42);

  if (bestScore > 0 || bestTime > 0) {
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 12.5px system-ui, sans-serif';
    const parts = [];
    if (bestScore > 0) parts.push(`Best Score: ${bestScore}`);
    if (bestTime > 0) parts.push(`Best Escape: ${formatRunTime(bestTime)}`);
    ctx.fillText(parts.join('  ·  '), CANVAS_W / 2, 692);
  }
}

export function drawEndScreenSummary(ctx, state, bestScore, bestTime, sprites) {
  ctx.fillStyle = 'rgba(10, 15, 28, 0.38)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const px = 44;
  const py = 114;
  const pw = 740;
  const ph = 542;
  const centerX = px + pw / 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.beginPath();
  ctx.roundRect(px + 9, py + 9, pw, ph, 24);
  ctx.fill();

  ctx.fillStyle = 'rgba(11, 19, 36, 0.97)';
  ctx.strokeStyle = state.escaped ? '#14B8A6' : '#EF4444';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = state.escaped ? 'rgba(13, 148, 136, 0.32)' : 'rgba(220, 38, 38, 0.32)';
  ctx.beginPath();
  ctx.roundRect(px + 16, py + 16, pw - 32, 130, 16);
  ctx.fill();

  if (state.escaped && sprites.turkey) {
    ctx.drawImage(sprites.turkey, px + 22, py + 24, 102, 104);
  } else if (!state.escaped && sprites.farmer) {
    ctx.drawImage(sprites.farmer, px + 22, py + 22, 96, 106);
  }
  if (sprites.parcelBox) {
    ctx.drawImage(sprites.parcelBox, px + pw - 118, py + 28, 94, 92);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = state.escaped ? '#5EEAD4' : '#FCA5A5';
  ctx.font = '900 16px system-ui, sans-serif';
  const subHead =
    state.gameMode === MODE_OVERTIME
      ? `OVERTIME SHIFT · WAVE ${state.waveNumber}`
      : state.escaped
        ? 'GOBBLE EXPRESS · ALL 5 STAGES CLEARED'
        : 'THANKSGIVING DINNER ALERT';
  ctx.fillText(subHead, centerX, py + 48);

  // Giant thumbnail-proof ESCAPED! / CAUGHT! headline
  ctx.fillStyle = state.escaped ? '#2DD4BF' : '#F87171';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.font = '900 52px system-ui, sans-serif';
  const headline = state.escaped ? 'ESCAPED!' : 'CAUGHT!';
  ctx.strokeText(headline, centerX, py + 116);
  ctx.fillText(headline, centerX, py + 116);

  const rank = computeHeistRank(state);
  const rankCol = rank.startsWith('S') ? '#FACC15' : rank === 'A' ? '#2DD4BF' : '#CBD5E1';
  const displayBest = Math.max(bestScore, Math.floor(state.score));
  const cards = [
    ['SCORE', String(Math.floor(state.score)), '#FFFBEB'],
    ['BEST', String(displayBest), '#FBBF24'],
    ['TIME', formatRunTime(state.elapsed), '#38BDF8'],
    ['RANK', rank, rankCol],
  ];

  cards.forEach(([label, value, color], idx) => {
    const cx = px + 22 + idx * 176;
    const cy = py + 164;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = idx === 3 ? rankCol : '#334155';
    ctx.lineWidth = idx === 3 ? 3.8 : 2.2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 164, 108, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(label, cx + 82, cy + 32);

    ctx.fillStyle = color;
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(value, cx + 82, cy + 86);
  });

  const denom = state.gameMode === MODE_OVERTIME ? Math.max(1, state.waveNumber) : getTotalStages();
  const contracts = [
    [
      state.alertsTriggered === 0 ? '★ GHOST (0 ALERTS)' : `☆ ALERTS: ${state.alertsTriggered}`,
      state.alertsTriggered === 0,
    ],
    [`★ RESCUES: ${state.rescuesCount}/${denom}`, state.rescuesCount >= Math.min(3, denom)],
    [`★ SABOTAGE: ${state.sabotagesCount}/${denom}`, state.sabotagesCount >= Math.min(3, denom)],
  ];

  contracts.forEach(([label, earned], idx) => {
    const bx = px + 22 + idx * 236;
    const by = py + 292;
    ctx.fillStyle = earned ? 'rgba(22, 163, 74, 0.3)' : '#1E293B';
    ctx.strokeStyle = earned ? '#4ADE80' : '#475569';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, 224, 48, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = earned ? '#86EFAC' : '#CBD5E1';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText(label, bx + 112, by + 30);
  });

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 17px system-ui, sans-serif';
  const bestNote = bestTime > 0 ? ` · Best: ${formatRunTime(bestTime)}` : '';
  ctx.fillText(
    state.escaped
      ? `Barnaby escaped in the Delivery Van! (Par ${formatRunTime(CAMPAIGN_PAR_TIME_SEC)})${bestNote}`
      : 'Tip: Press SPACE for Parcel Box, F to Hop Knives, or L-Click Decoys!',
    centerX,
    py + 382,
  );

  const btn = UI_BUTTONS.restart;
  ctx.fillStyle = state.escaped ? '#10B981' : '#DC2626';
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('PLAY AGAIN [ENTER / CLICK]', btn.x + btn.w / 2, btn.y + 42);
}

export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(10, 15, 28, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(370, 224, 540, 266, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.fillText('HEIST PAUSED', CANVAS_W / 2, 304);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText('Press P or Esc to resume · Press M to toggle audio', CANVAS_W / 2, 352);

  const btn = UI_BUTTONS.resume;
  ctx.fillStyle = '#10B981';
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('RESUME HEIST [P / CLICK]', CANVAS_W / 2, btn.y + 38);
}

export function drawPerkDraftModal(ctx, state) {
  ctx.fillStyle = 'rgba(10, 15, 28, 0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(184, 156, 912, 392, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#38BDF8';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText(
    `OVERTIME WAVE ${Math.max(1, state.waveNumber - 1)} CLEARED — PREPARE FOR WAVE ${state.waveNumber}`,
    CANVAS_W / 2,
    204,
  );

  ctx.fillStyle = '#FDE047';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText('EXPRESS UPGRADE DRAFT', CANVAS_W / 2, 254);

  for (const card of UI_BUTTONS.perkCards) {
    const owned = state.perks && state.perks[card.id];
    ctx.fillStyle = owned ? 'rgba(20, 184, 166, 0.2)' : '#1E293B';
    ctx.strokeStyle = owned ? '#2DD4BF' : '#F59E0B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, card.w, card.h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(card.x + card.w / 2 - 22, card.y + 16, 44, 28, 7);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(`[${card.key}]`, card.x + card.w / 2, card.y + 35);

    ctx.fillStyle = '#FFFBEB';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText(card.title, card.x + card.w / 2, card.y + 84);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 14px system-ui, sans-serif';
    const words = card.desc.split(' ');
    const mid = Math.ceil(words.length / 2);
    ctx.fillText(words.slice(0, mid).join(' '), card.x + card.w / 2, card.y + 120);
    ctx.fillText(words.slice(mid).join(' '), card.x + card.w / 2, card.y + 142);
  }
}
