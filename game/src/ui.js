import {
  CAMPAIGN_PAR_TIME_SEC,
  CANVAS_H,
  CANVAS_W,
  MODE_OVERTIME,
  STAGES,
  UI_BUTTONS,
} from './config.js';
import { computeHeistRank } from './world.js';

const INK = '#1C130E';

export function formatRunTime(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function drawTitleOverlay(ctx, bestScore, bestTime, sprites) {
  // Subtle top & bottom framing gradients — center 60% stays 100% bright & unobstructed
  const topGrad = ctx.createLinearGradient(0, 0, 0, 178);
  topGrad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
  topGrad.addColorStop(0.72, 'rgba(15, 23, 42, 0.62)');
  topGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, CANVAS_W, 178);

  const botGrad = ctx.createLinearGradient(0, CANVAS_H - 190, 0, CANVAS_H);
  botGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
  botGrad.addColorStop(0.35, 'rgba(15, 23, 42, 0.72)');
  botGrad.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, CANVAS_H - 190, CANVAS_W, 190);

  ctx.textAlign = 'center';

  // Eyebrow badge pill
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(CANVAS_W / 2 - 246, 10, 492, 28, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FDE047';
  ctx.font = '900 13.5px system-ui, sans-serif';
  ctx.fillText('GOBBLE EXPRESS · 5-STAGE TURKEY STEALTH HEIST', CANVAS_W / 2, 29);

  // Flanking Mascots around the Giant Poster Logo
  if (sprites.turkey) ctx.drawImage(sprites.turkey, 142, 12, 114, 116);
  if (sprites.parcelBox) ctx.drawImage(sprites.parcelBox, 1024, 16, 110, 108);

  // Giant Sunset-Gold Comic Logo
  ctx.font = '900 66px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fillText('GOBBLE UNDERCOVER', CANVAS_W / 2 + 4, 108);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.strokeText('GOBBLE UNDERCOVER', CANVAS_W / 2, 103);

  const titleGrad = ctx.createLinearGradient(0, 42, 0, 110);
  titleGrad.addColorStop(0, '#FEF9C3');
  titleGrad.addColorStop(0.45, '#FACC15');
  titleGrad.addColorStop(1, '#EA580C');
  ctx.fillStyle = titleGrad;
  ctx.fillText('GOBBLE UNDERCOVER', CANVAS_W / 2, 103);

  // Crisp 1-line tagline sitting cleanly above playfield props
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  const tag = 'Hide in your Parcel Box · Toss Decoy Letters · Rescue Caged Buddies · Escape in the Van!';
  ctx.strokeText(tag, CANVAS_W / 2, 134);
  ctx.fillStyle = '#FFFBEB';
  ctx.fillText(tag, CANVAS_W / 2, 134);

  // Sleek Floating Bottom Command Dock
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(156, 558, 968, 140, 18);
  ctx.fill();
  ctx.stroke();

  const chips = [
    ['WASD / ARROWS', 'Sneak'],
    ['SPACE / E', 'Parcel Box'],
    ['LEFT CLICK', 'Decoy Letter'],
    ['SHIFT', 'Feather Dash'],
    ['P / M', 'Pause · SFX'],
  ];
  let chipX = 180;
  ctx.font = '800 12.5px system-ui, sans-serif';
  for (const [k, desc] of chips) {
    const kw = ctx.measureText(k).width + 18;
    const dw = ctx.measureText(desc).width + 16;
    const total = kw + dw + 6;

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(chipX, 572, total, 28, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.textAlign = 'center';
    ctx.fillText(k, chipX + kw / 2, 591);

    ctx.fillStyle = '#E2E8F0';
    ctx.textAlign = 'left';
    ctx.fillText(desc, chipX + kw + 4, 591);

    chipX += total + 12;
  }

  const cBtn = UI_BUTTONS.startCampaign;
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cBtn.x, cBtn.y, cBtn.w, cBtn.h, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START 5-STAGE HEIST [ENTER]', cBtn.x + cBtn.w / 2, cBtn.y + 36);

  const oBtn = UI_BUTTONS.startOvertime;
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(oBtn.x, oBtn.y, oBtn.w, oBtn.h, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7DD3FC';
  ctx.font = '900 18.5px system-ui, sans-serif';
  ctx.fillText('OVERTIME ENDLESS [2]', oBtn.x + oBtn.w / 2, oBtn.y + 36);

  if (bestScore > 0 || bestTime > 0) {
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 12px system-ui, sans-serif';
    const parts = [];
    if (bestScore > 0) parts.push(`Best Score: ${bestScore}`);
    if (bestTime > 0) parts.push(`Best Escape: ${formatRunTime(bestTime)}`);
    ctx.fillText(parts.join('  ·  '), CANVAS_W / 2, 691);
  }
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
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText('RESUME HEIST [P / CLICK]', CANVAS_W / 2, btn.y + 35);
}

export function drawPerkDraftOverlay(ctx, state) {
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

export function drawEndOverlay(ctx, state, bestScore, bestTime, sprites) {
  // Subtle midnight tint — right 38% remains bright so Stage 5 Searchlights & Escape Van shine!
  ctx.fillStyle = 'rgba(10, 15, 28, 0.36)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Left-anchored high-contrast Victory/Caught card (readable even at 250px thumbnail scale!)
  const px = 64;
  const py = 114;
  const pw = 720;
  const ph = 528;
  const centerX = px + pw / 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
  ctx.beginPath();
  ctx.roundRect(px + 8, py + 8, pw, ph, 22);
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.strokeStyle = state.escaped ? '#14B8A6' : '#EF4444';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 22);
  ctx.fill();
  ctx.stroke();

  // Header ribbon
  ctx.fillStyle = state.escaped ? 'rgba(13, 148, 136, 0.26)' : 'rgba(220, 38, 38, 0.26)';
  ctx.beginPath();
  ctx.roundRect(px + 14, py + 14, pw - 28, 120, 14);
  ctx.fill();

  if (state.escaped && sprites.turkey) {
    ctx.drawImage(sprites.turkey, px + 22, py + 22, 92, 94);
  } else if (!state.escaped && sprites.farmer) {
    ctx.drawImage(sprites.farmer, px + 22, py + 20, 88, 98);
  }
  if (sprites.parcelBox) {
    ctx.drawImage(sprites.parcelBox, px + pw - 110, py + 26, 88, 86);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = state.escaped ? '#5EEAD4' : '#FCA5A5';
  ctx.font = '900 15px system-ui, sans-serif';
  const subHead =
    state.gameMode === MODE_OVERTIME
      ? `OVERTIME SHIFT · WAVE ${state.waveNumber}`
      : state.escaped
        ? 'GOBBLE EXPRESS · ALL 5 STAGES CLEARED'
        : 'THANKSGIVING DINNER ALERT';
  ctx.fillText(subHead, centerX, py + 48);

  ctx.fillStyle = state.escaped ? '#2DD4BF' : '#F87171';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.font = '900 34px system-ui, sans-serif';
  const headline = state.escaped ? 'SPECIAL DELIVERY: ESCAPED!' : 'BUSTED FOR DINNER!';
  ctx.strokeText(headline, centerX, py + 102);
  ctx.fillText(headline, centerX, py + 102);

  // 4 Big High-Contrast Stat Tiles
  const rank = computeHeistRank(state);
  const rankCol = rank.startsWith('S') ? '#FACC15' : rank === 'A' ? '#2DD4BF' : '#CBD5E1';
  const cards = [
    ['SCORE', String(Math.floor(state.score)), '#FFFBEB'],
    ['BEST', String(bestScore), '#FBBF24'],
    ['TIME', formatRunTime(state.elapsed), '#38BDF8'],
    ['RANK', rank, rankCol],
  ];

  cards.forEach(([label, value, color], idx) => {
    const cx = px + 22 + idx * 172;
    const cy = py + 154;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = idx === 3 ? rankCol : '#334155';
    ctx.lineWidth = idx === 3 ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 160, 96, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(label, cx + 80, cy + 30);

    ctx.fillStyle = color;
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.fillText(value, cx + 80, cy + 76);
  });

  // 3 Bold Mission Contract Stamps (correct denominator in both Campaign & Overtime!)
  const denom = state.gameMode === MODE_OVERTIME ? Math.max(1, state.waveNumber) : STAGES.length;
  const contracts = [
    [
      state.alertsTriggered === 0 ? '★ GHOST (0 ALERTS)' : `☆ ALERTS: ${state.alertsTriggered}`,
      state.alertsTriggered === 0,
    ],
    [`★ RESCUES: ${state.rescuesCount}/${denom}`, state.rescuesCount >= Math.min(3, denom)],
    [`★ SABOTAGE: ${state.sabotagesCount}/${denom}`, state.sabotagesCount >= Math.min(3, denom)],
  ];

  contracts.forEach(([label, earned], idx) => {
    const bx = px + 22 + idx * 230;
    const by = py + 274;
    ctx.fillStyle = earned ? 'rgba(22, 163, 74, 0.28)' : '#1E293B';
    ctx.strokeStyle = earned ? '#4ADE80' : '#475569';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, 218, 46, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = earned ? '#86EFAC' : '#CBD5E1';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(label, bx + 109, by + 29);
  });

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 16px system-ui, sans-serif';
  const bestNote = bestTime > 0 ? ` · Best: ${formatRunTime(bestTime)}` : '';
  ctx.fillText(
    state.escaped
      ? `Barnaby escaped in the Delivery Van! (Par ${formatRunTime(CAMPAIGN_PAR_TIME_SEC)})${bestNote}`
      : 'Tip: Swap Menus to confuse Farmers & cut Valves to cool Ovens!',
    centerX,
    py + 366,
  );

  const btn = UI_BUTTONS.restart;
  ctx.fillStyle = state.escaped ? '#10B981' : '#DC2626';
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText('PLAY AGAIN [ENTER / CLICK]', btn.x + btn.w / 2, btn.y + 36);
}
