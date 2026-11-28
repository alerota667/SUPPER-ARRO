import { TILE_SIZE, VIEWPORT_HEIGHT, VIEWPORT_WIDTH } from './constants';
import { GameEngine } from './engine';
import { Enemy, MovingPlatform, TileType, WorldTheme } from './types';

interface ThemePalette {
  skyTop: string;
  skyBottom: string;
  farHill: string;
  nearHill: string;
  groundFill: string;
  groundTop: string;
  groundDetail: string;
  brickFill: string;
  brickMortar: string;
  hardBlock: string;
  hardHighlight: string;
  pipeMain: string;
  pipeHighlight: string;
  pipeShadow: string;
}

const THEME_PALETTES: Record<WorldTheme, ThemePalette> = {
  plains: {
    skyTop: '#2563eb',
    skyBottom: '#93c5fd',
    farHill: '#60a5fa',
    nearHill: '#22c55e',
    groundFill: '#9a5833',
    groundTop: '#22c55e',
    groundDetail: '#7c3f1d',
    brickFill: '#c2410c',
    brickMortar: '#431407',
    hardBlock: '#92400e',
    hardHighlight: '#d97706',
    pipeMain: '#16a34a',
    pipeHighlight: '#4ade80',
    pipeShadow: '#14532d',
  },
  cavern: {
    skyTop: '#090d1f',
    skyBottom: '#1e1b4b',
    farHill: '#1e293b',
    nearHill: '#312e81',
    groundFill: '#1e293b',
    groundTop: '#38bdf8',
    groundDetail: '#0f172a',
    brickFill: '#0284c7',
    brickMortar: '#082f49',
    hardBlock: '#334155',
    hardHighlight: '#64748b',
    pipeMain: '#0d9488',
    pipeHighlight: '#5eead4',
    pipeShadow: '#134e4a',
  },
  sky: {
    skyTop: '#0284c7',
    skyBottom: '#fef08a',
    farHill: '#7dd3fc',
    nearHill: '#e0f2fe',
    groundFill: '#b45309',
    groundTop: '#34d399',
    groundDetail: '#78350f',
    brickFill: '#d97706',
    brickMortar: '#451a03',
    hardBlock: '#64748b',
    hardHighlight: '#cbd5e1',
    pipeMain: '#059669',
    pipeHighlight: '#6ee7b7',
    pipeShadow: '#064e3b',
  },
  castle: {
    skyTop: '#14080e',
    skyBottom: '#450a0a',
    farHill: '#291521',
    nearHill: '#3b0d16',
    groundFill: '#27272a',
    groundTop: '#52525b',
    groundDetail: '#18181b',
    brickFill: '#52525b',
    brickMortar: '#09090b',
    hardBlock: '#3f3f46',
    hardHighlight: '#71717a',
    pipeMain: '#475569',
    pipeHighlight: '#94a3b8',
    pipeShadow: '#1e293b',
  },
};

export function renderGame(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine
): void {
  const theme = engine.level.theme;
  const pal = THEME_PALETTES[theme];
  const camX = Math.round(engine.cameraX);
  const camY = Math.round(engine.cameraY);
  const t = engine.elapsedTime;

  // 1. Sky & Parallax Backdrop
  drawBackdrop(ctx, theme, pal, camX, t);

  ctx.save();
  ctx.translate(-camX, -camY);

  // 2. Visible Tile Range
  const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endCol = Math.min(
    engine.level.cols - 1,
    Math.ceil((camX + VIEWPORT_WIDTH) / TILE_SIZE) + 1
  );
  const startRow = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const endRow = Math.min(
    engine.level.rows - 1,
    Math.ceil((camY + VIEWPORT_HEIGHT) / TILE_SIZE) + 1
  );

  // Castle goal building behind flagpole
  drawCastle(ctx, engine.flagpole.castleX, engine.flagpole.castleY, theme);

  // Tiles
  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tile = engine.grid[r][c];
      if (tile === TileType.EMPTY) continue;

      let bounceY = 0;
      const bounce = engine.blockBounces.find(
        (b) => b.col === c && b.row === r
      );
      if (bounce) {
        const p = bounce.timer / bounce.duration;
        bounceY = -Math.sin(p * Math.PI) * 7;
      }

      drawTile(
        ctx,
        tile,
        c * TILE_SIZE,
        r * TILE_SIZE + bounceY,
        pal,
        theme,
        t
      );
    }
  }

  // 3. Moving Platforms
  for (const mp of engine.movingPlatforms) {
    drawMovingPlatform(ctx, mp, theme);
  }

  // 4. Checkpoint Flag
  drawCheckpoint(ctx, engine.checkpoint.x, engine.checkpoint.y, engine.checkpoint.activated, t);

  // 5. Flagpole
  drawFlagpole(ctx, engine, t);

  // 6. Coins
  for (const coin of engine.coins) {
    if (coin.collected) continue;
    drawCoin(ctx, coin.x, coin.y, t + coin.bobOffset);
  }

  // 7. Power-Ups
  for (const pu of engine.powerUps) {
    if (pu.collected) continue;
    drawPowerUp(ctx, pu.type, pu.x, pu.y);
  }

  // 8. Enemies
  for (const e of engine.enemies) {
    if (!e.alive) continue;
    drawEnemy(ctx, e, t);
  }

  // 9. Player
  drawPlayer(ctx, engine, t);

  // 10. Particles
  for (const pt of engine.particles) {
    const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.translate(pt.x, pt.y);
    if (pt.rotation) ctx.rotate(pt.rotation);
    ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
    ctx.restore();
  }

  // 11. Floating Texts
  ctx.font = 'bold 11px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  for (const ft of engine.floatingTexts) {
    const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#09090b';
    ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  theme: WorldTheme,
  pal: ThemePalette,
  camX: number,
  t: number
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEWPORT_HEIGHT);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);

  if (theme === 'plains') {
    // Distant clouds
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 220 - camX * 0.15 + t * 8) % (VIEWPORT_WIDTH + 180)) - 90;
      const cy = 54 + (i % 3) * 34;
      drawCloud(ctx, cx, cy, 1);
    }
    // Far mountains
    ctx.fillStyle = pal.farHill;
    for (let i = -1; i < 6; i++) {
      const hx = i * 240 - ((camX * 0.2) % 240);
      ctx.beginPath();
      ctx.moveTo(hx, VIEWPORT_HEIGHT);
      ctx.lineTo(hx + 120, 260);
      ctx.lineTo(hx + 240, VIEWPORT_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    // Near green hills
    ctx.fillStyle = pal.nearHill;
    for (let i = -1; i < 6; i++) {
      const hx = i * 210 - ((camX * 0.4) % 210);
      ctx.beginPath();
      ctx.arc(hx + 105, VIEWPORT_HEIGHT - 40, 115, Math.PI, 0);
      ctx.fill();
    }
  } else if (theme === 'cavern') {
    // Glowing crystals & rock columns
    ctx.fillStyle = pal.farHill;
    for (let i = -1; i < 8; i++) {
      const rx = i * 160 - ((camX * 0.22) % 160);
      ctx.fillRect(rx + 40, 64, 34, VIEWPORT_HEIGHT - 120);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.moveTo(rx + 105, 190);
      ctx.lineTo(rx + 120, 140);
      ctx.lineTo(rx + 135, 190);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.farHill;
    }
  } else if (theme === 'sky') {
    // Sun glow
    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.beginPath();
    ctx.arc(640, 96, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(640, 96, 30, 0, Math.PI * 2);
    ctx.fill();

    // Distant floating sky islands
    ctx.fillStyle = '#0369a1';
    for (let i = -1; i < 6; i++) {
      const ix = i * 250 - ((camX * 0.18) % 250);
      const iy = 210 + (i % 2) * 45;
      ctx.fillRect(ix + 30, iy, 90, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ix + 30, iy, 90, 5);
      ctx.fillStyle = '#0369a1';
    }
    // Cloud bank
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = -1; i < 8; i++) {
      const cx = i * 160 - ((camX * 0.35) % 160);
      drawCloud(ctx, cx, VIEWPORT_HEIGHT - 55 + (i % 2) * 14, 1.3);
    }
  } else if (theme === 'castle') {
    // Distant citadel arches & ember glow
    ctx.fillStyle = pal.farHill;
    for (let i = -1; i < 7; i++) {
      const ax = i * 180 - ((camX * 0.25) % 180);
      ctx.fillRect(ax, 120, 42, VIEWPORT_HEIGHT - 120);
      ctx.fillRect(ax + 42, 120, 138, 36);
      // Flickering torch
      const flicker = 0.75 + Math.sin(t * 9 + i) * 0.25;
      ctx.fillStyle = `rgba(249, 115, 22, ${0.25 * flicker})`;
      ctx.beginPath();
      ctx.arc(ax + 110, 210, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(ax + 106, 202, 8, 12);
      ctx.fillStyle = pal.farHill;
    }
  }
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
): void {
  ctx.beginPath();
  ctx.arc(x, y, 16 * scale, 0, Math.PI * 2);
  ctx.arc(x + 18 * scale, y - 6 * scale, 20 * scale, 0, Math.PI * 2);
  ctx.arc(x + 38 * scale, y, 16 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  x: number,
  y: number,
  pal: ThemePalette,
  theme: WorldTheme,
  t: number
): void {
  const s = TILE_SIZE;

  switch (tile) {
    case TileType.GROUND: {
      ctx.fillStyle = pal.groundFill;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = pal.groundTop;
      ctx.fillRect(x, y, s, 7);
      ctx.fillStyle = pal.groundDetail;
      ctx.fillRect(x + 5, y + 13, 6, 5);
      ctx.fillRect(x + 19, y + 20, 7, 5);
      break;
    }
    case TileType.BRICK: {
      ctx.fillStyle = pal.brickMortar;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = pal.brickFill;
      ctx.fillRect(x + 1, y + 1, 14, 14);
      ctx.fillRect(x + 17, y + 1, 14, 14);
      ctx.fillRect(x + 1, y + 17, 7, 14);
      ctx.fillRect(x + 10, y + 17, 14, 14);
      ctx.fillRect(x + 26, y + 17, 5, 14);
      break;
    }
    case TileType.QUESTION_COIN:
    case TileType.QUESTION_MUSHROOM:
    case TileType.QUESTION_ONEUP: {
      const pulse = Math.floor(t * 4) % 2 === 0;
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = pulse ? '#f59e0b' : '#fbbf24';
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      // Corner rivets
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 4, y + 4, 3, 3);
      ctx.fillRect(x + s - 7, y + 4, 3, 3);
      ctx.fillRect(x + 4, y + s - 7, 3, 3);
      ctx.fillRect(x + s - 7, y + s - 7, 3, 3);
      // ? glyph
      ctx.fillStyle = '#78350f';
      ctx.font = 'bold 16px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', x + s / 2 + 1, y + 24);
      ctx.fillStyle = '#fef3c7';
      ctx.fillText('?', x + s / 2, y + 23);
      break;
    }
    case TileType.USED_BLOCK: {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 4, y + 4, 3, 3);
      ctx.fillRect(x + s - 7, y + 4, 3, 3);
      ctx.fillRect(x + 4, y + s - 7, 3, 3);
      ctx.fillRect(x + s - 7, y + s - 7, 3, 3);
      break;
    }
    case TileType.HARD_BLOCK: {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = pal.hardBlock;
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = pal.hardHighlight;
      ctx.fillRect(x + 2, y + 2, s - 4, 4);
      ctx.fillRect(x + 2, y + 2, 4, s - 4);
      break;
    }
    case TileType.PIPE_TOP_LEFT: {
      ctx.fillStyle = pal.pipeShadow;
      ctx.fillRect(x - 2, y, s + 2, s);
      ctx.fillStyle = pal.pipeMain;
      ctx.fillRect(x, y + 2, s, s - 4);
      ctx.fillStyle = pal.pipeHighlight;
      ctx.fillRect(x + 4, y + 2, 6, s - 4);
      break;
    }
    case TileType.PIPE_TOP_RIGHT: {
      ctx.fillStyle = pal.pipeShadow;
      ctx.fillRect(x, y, s + 2, s);
      ctx.fillStyle = pal.pipeMain;
      ctx.fillRect(x, y + 2, s - 2, s - 4);
      ctx.fillStyle = pal.pipeShadow;
      ctx.fillRect(x + s - 8, y + 2, 6, s - 4);
      break;
    }
    case TileType.PIPE_BODY_LEFT: {
      ctx.fillStyle = pal.pipeShadow;
      ctx.fillRect(x + 2, y, s - 2, s);
      ctx.fillStyle = pal.pipeMain;
      ctx.fillRect(x + 4, y, s - 4, s);
      ctx.fillStyle = pal.pipeHighlight;
      ctx.fillRect(x + 7, y, 5, s);
      break;
    }
    case TileType.PIPE_BODY_RIGHT: {
      ctx.fillStyle = pal.pipeShadow;
      ctx.fillRect(x, y, s - 2, s);
      ctx.fillStyle = pal.pipeMain;
      ctx.fillRect(x, y, s - 6, s);
      break;
    }
    case TileType.ONE_WAY_PLATFORM: {
      ctx.fillStyle = theme === 'castle' ? '#71717a' : '#92400e';
      ctx.fillRect(x, y, s, 10);
      ctx.fillStyle = theme === 'castle' ? '#cbd5e1' : '#f59e0b';
      ctx.fillRect(x, y, s, 4);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(x + 7, y + 5, 3, 3);
      ctx.fillRect(x + 22, y + 5, 3, 3);
      break;
    }
    case TileType.SPIKES: {
      ctx.fillStyle = '#cbd5e1';
      for (let i = 0; i < 2; i++) {
        const sx = x + i * 16;
        ctx.beginPath();
        ctx.moveTo(sx + 1, y + s);
        ctx.lineTo(sx + 8, y + 8);
        ctx.lineTo(sx + 15, y + s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.moveTo(sx + 8, y + 8);
        ctx.lineTo(sx + 15, y + s);
        ctx.lineTo(sx + 8, y + s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
      }
      break;
    }
    case TileType.LAVA: {
      const wave = Math.sin(t * 5 + x * 0.08) * 3;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x, y + 4 + wave, s, s);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(x, y + 2 + wave, s, 6);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 4, y + 3 + wave, 10, 2);
      break;
    }
    default:
      break;
  }
}

function drawMovingPlatform(
  ctx: CanvasRenderingContext2D,
  mp: MovingPlatform,
  theme: WorldTheme
): void {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(mp.x, mp.y, mp.w, mp.h);
  ctx.fillStyle = theme === 'castle' ? '#f97316' : '#f59e0b';
  ctx.fillRect(mp.x + 2, mp.y + 2, mp.w - 4, 6);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(mp.x + 2, mp.y + 8, mp.w - 4, mp.h - 10);
}

function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  activated: boolean,
  t: number
): void {
  const poleX = x + 14;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(poleX, y - 62, 4, 62);
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(poleX + 2, y - 64, 5, 0, Math.PI * 2);
  ctx.fill();

  const wave = activated ? Math.sin(t * 8) * 2 : 0;
  ctx.fillStyle = activated ? '#10b981' : '#64748b';
  ctx.beginPath();
  ctx.moveTo(poleX + 4, y - 58);
  ctx.lineTo(poleX + 26, y - 49 + wave);
  ctx.lineTo(poleX + 4, y - 40);
  ctx.closePath();
  ctx.fill();
}

function drawFlagpole(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  t: number
): void {
  const fp = engine.flagpole;
  // Base block
  ctx.fillStyle = '#334155';
  ctx.fillRect(fp.x - 10, fp.bottomY - 14, 24, 14);
  // Pole
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(fp.x, fp.topY, 5, fp.bottomY - fp.topY);
  // Finial orb
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(fp.x + 2.5, fp.topY, 7, 0, Math.PI * 2);
  ctx.fill();
  // Pennant
  const wave = Math.sin(t * 7) * 2.5;
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(fp.x + 5, fp.flagY);
  ctx.lineTo(fp.x + 38, fp.flagY + 11 + wave);
  ctx.lineTo(fp.x + 5, fp.flagY + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(fp.x + 11, fp.flagY + 8, 7, 7);
}

function drawCastle(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  theme: WorldTheme
): void {
  const w = 112;
  const h = 112;
  const topY = groundY - h;

  ctx.fillStyle = theme === 'castle' ? '#3f3f46' : '#64748b';
  ctx.fillRect(x, topY + 24, w, h - 24);
  // Upper keep
  ctx.fillRect(x + 22, topY, w - 44, 34);
  // Battlements
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x + i * 24, topY + 16, 14, 10);
  }
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(x + 22 + i * 26, topY - 10, 14, 10);
  }
  // Arched gate
  ctx.fillStyle = '#09090b';
  ctx.fillRect(x + w / 2 - 16, groundY - 40, 32, 40);
  ctx.beginPath();
  ctx.arc(x + w / 2, groundY - 40, 16, Math.PI, 0);
  ctx.fill();
  // Banner
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(x + w / 2 - 2, topY - 28, 4, 20);
  ctx.fillRect(x + w / 2 + 2, topY - 28, 16, 10);
}

function drawCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number
): void {
  const bob = Math.sin(t * 4) * 2.5;
  const spinWidth = Math.max(4, Math.abs(Math.cos(t * 4.5)) * 18);
  const cx = x + 10;
  const cy = y + 12 + bob;

  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.ellipse(cx, cy, spinWidth / 2 + 1, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(cx, cy, spinWidth / 2, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (spinWidth > 8) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx - 1.5, cy - 5, 3, 10);
  }
}

function drawPowerUp(
  ctx: CanvasRenderingContext2D,
  type: 'mushroom' | 'oneup',
  x: number,
  y: number
): void {
  const capColor = type === 'mushroom' ? '#ef4444' : '#10b981';
  // Stem
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(x + 6, y + 13, 14, 13);
  // Eyes on stem
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 9, y + 16, 2, 4);
  ctx.fillRect(x + 15, y + 16, 2, 4);
  // Cap
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.arc(x + 13, y + 13, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x + 1, y + 11, 24, 4);
  // Spots
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + 8, y + 7, 3, 0, Math.PI * 2);
  ctx.arc(x + 18, y + 7, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, t: number): void {
  if (e.type === 'shroomling') {
    if (e.squished) {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(e.x, e.y + e.h - 8, e.w, 8);
      return;
    }
    const step = Math.floor(e.animTimer * 6) % 2;
    // Cap
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(e.x + e.w / 2, e.y + 12, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(e.x + 1, e.y + 10, e.w - 2, 6);
    // Face
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(e.x + 5, e.y + 15, e.w - 10, 7);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(e.x + 7, e.y + 15, 3, 4);
    ctx.fillRect(e.x + e.w - 10, e.y + 15, 3, 4);
    // Feet
    ctx.fillStyle = '#451a03';
    ctx.fillRect(e.x + 2, e.y + e.h - 5 + (step ? 1 : 0), 8, 5);
    ctx.fillRect(e.x + e.w - 10, e.y + e.h - 5 + (step ? 0 : 1), 8, 5);
  } else if (e.type === 'shellback') {
    if (e.shellState === 'walk') {
      const step = Math.floor(e.animTimer * 6) % 2;
      // Head
      ctx.fillStyle = '#fde047';
      const headX = e.facing > 0 ? e.x + e.w - 10 : e.x;
      ctx.fillRect(headX, e.y + 4, 10, 12);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(e.facing > 0 ? headX + 6 : headX + 2, e.y + 7, 2, 4);
      // Shell
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(e.x + e.w / 2, e.y + 18, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(e.x + 4, e.y + 16, e.w - 8, 5);
      // Feet
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(e.x + 4, e.y + e.h - 6 + (step ? 1 : 0), 7, 6);
      ctx.fillRect(e.x + e.w - 11, e.y + e.h - 6 + (step ? 0 : 1), 7, 6);
    } else {
      // Idle or sliding shell
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(e.x + e.w / 2, e.y + e.h - 4, 13, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(e.x + 2, e.y + e.h - 6, e.w - 4, 5);
      if (e.shellState === 'shell_sliding') {
        const stripeX = e.x + 6 + ((Math.floor(t * 20) % 2) * 8);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(stripeX, e.y + 6, 5, 10);
      }
    }
  } else if (e.type === 'hopper') {
    const squish = e.onGround && e.hopTimer < 0.25 ? 3 : 0;
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(e.x + e.w / 2, e.y + 14 + squish, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(e.x + 1, e.y + 14 + squish, e.w - 2, e.h - 14 - squish);
    // Eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(e.x + 6, e.y + 10 + squish, 5, 5);
    ctx.fillRect(e.x + e.w - 11, e.y + 10 + squish, 5, 5);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(e.x + 8, e.y + 12 + squish, 2, 3);
    ctx.fillRect(e.x + e.w - 10, e.y + 12 + squish, 2, 3);
  } else if (e.type === 'saw') {
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 9);
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-4, -10);
      ctx.lineTo(0, -16);
      ctx.lineTo(4, -10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  t: number
): void {
  const p = engine.player;

  // Blink during invulnerability
  if (p.invulnTimer > 0 && Math.floor(t * 18) % 2 === 0) {
    return;
  }

  ctx.save();
  // Growth shimmer
  if (p.growTimer > 0 && Math.floor(t * 24) % 2 === 0) {
    ctx.globalAlpha = 0.65;
  }

  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  ctx.translate(cx, cy);
  if (p.facing < 0) {
    ctx.scale(-1, 1);
  }

  const w = p.w;
  const h = p.h;
  const left = -w / 2;
  const top = -h / 2;
  const legOffset = !p.onGround ? 3 : p.walkFrame === 1 ? 2 : p.walkFrame === 2 ? -2 : 0;

  // Boots
  ctx.fillStyle = '#78350f';
  ctx.fillRect(left + 2, top + h - 6 + (legOffset > 0 ? -2 : 0), 8, 6);
  ctx.fillRect(left + w - 10, top + h - 6 + (legOffset < 0 ? -2 : 0), 8, 6);

  // Overalls (Blue)
  ctx.fillStyle = '#2563eb';
  const torsoY = p.isSuper ? top + 20 : top + 13;
  const torsoH = p.isSuper ? 18 : 10;
  ctx.fillRect(left + 3, torsoY, w - 6, torsoH);
  // Gold buttons
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(left + 5, torsoY + 2, 3, 3);
  ctx.fillRect(left + w - 8, torsoY + 2, 3, 3);

  // Shirt / Arms (Red)
  ctx.fillStyle = '#ef4444';
  const armY = p.isSuper ? top + 17 : top + 12;
  ctx.fillRect(left + 1, armY, w - 2, p.isSuper ? 7 : 5);
  if (!p.onGround) {
    // Raised jump arm
    ctx.fillRect(left + w - 4, armY - 6, 5, 7);
  }

  // Head (Peach)
  ctx.fillStyle = '#fed7aa';
  const headH = p.isSuper ? 14 : 11;
  ctx.fillRect(left + 3, top + 5, w - 6, headH);

  // Eyes & Mustache
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(left + w - 8, top + 8, 3, 4);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(left + w - 9, top + headH, 7, 3);

  // Cap (Crimson with white Pixa badge)
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(left + 2, top, w - 4, 6);
  ctx.fillRect(left + 4, top + 4, w - 2, 3); // brim
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(left + w / 2 - 2, top + 1, 5, 3);

  ctx.restore();
}
