import { CANVAS_H, CANVAS_W, HUD_HEIGHT } from './config.js';

/**
 * Shared 2D collision, line-of-sight, and raycasted vision cone geometry
 * used by Farmer AI, Searchlights, Oven Blasts, and the Arena Renderer.
 */
export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function resolveCircleVsBox(x, y, radius, box) {
  const nearestX = clamp(x, box.x, box.x + box.w);
  const nearestY = clamp(y, box.y, box.y + box.h);
  const dx = x - nearestX;
  const dy = y - nearestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) return { x, y };

  if (distSq < 1e-6) {
    const leftPen = Math.abs(x - box.x);
    const rightPen = Math.abs(box.x + box.w - x);
    const topPen = Math.abs(y - box.y);
    const botPen = Math.abs(box.y + box.h - y);
    const minPen = Math.min(leftPen, rightPen, topPen, botPen);
    if (minPen === leftPen) return { x: box.x - radius, y };
    if (minPen === rightPen) return { x: box.x + box.w + radius, y };
    if (minPen === topPen) return { x, y: box.y - radius };
    return { x, y: box.y + box.h + radius };
  }

  const dist = Math.sqrt(distSq);
  return {
    x: nearestX + (dx / dist) * radius,
    y: nearestY + (dy / dist) * radius,
  };
}

export function rayBoxHitDistance(ox, oy, dx, dy, maxDist, box) {
  const invX = Math.abs(dx) > 1e-7 ? 1 / dx : 1e9;
  const invY = Math.abs(dy) > 1e-7 ? 1 / dy : 1e9;

  const t1 = (box.x - ox) * invX;
  const t2 = (box.x + box.w - ox) * invX;
  const t3 = (box.y - oy) * invY;
  const t4 = (box.y + box.h - oy) * invY;

  const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
  const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));

  if (tmax < 0 || tmin > tmax || tmin > maxDist) return maxDist;
  return tmin >= 0 ? tmin : maxDist;
}

export function hasLineOfSight(ax, ay, bx, by, walls) {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return true;
  const ux = dx / dist;
  const uy = dy / dist;

  for (const wall of walls) {
    const hitDist = rayBoxHitDistance(ax, ay, ux, uy, dist, wall);
    if (hitDist < dist - 2) return false;
  }
  return true;
}

export function computeVisionPolygon(originX, originY, facing, halfArc, maxRange, walls, rayCount = 26) {
  const points = [{ x: originX, y: originY }];
  for (let i = 0; i <= rayCount; i++) {
    const angle = facing - halfArc + (halfArc * 2 * i) / rayCount;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    let bestDist = maxRange;

    for (const wall of walls) {
      const hit = rayBoxHitDistance(originX, originY, ux, uy, bestDist, wall);
      if (hit < bestDist) bestDist = hit;
    }

    if (ux < -1e-6) bestDist = Math.min(bestDist, (20 - originX) / ux);
    if (ux > 1e-6) bestDist = Math.min(bestDist, (CANVAS_W - 20 - originX) / ux);
    if (uy < -1e-6) bestDist = Math.min(bestDist, (HUD_HEIGHT + 16 - originY) / uy);
    if (uy > 1e-6) bestDist = Math.min(bestDist, (CANVAS_H - 18 - originY) / uy);

    bestDist = Math.max(0, bestDist);
    points.push({ x: originX + ux * bestDist, y: originY + uy * bestDist });
  }
  return points;
}
