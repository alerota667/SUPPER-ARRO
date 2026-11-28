import {
  EnemySpawn,
  LevelDefinition,
  MovingPlatformSpawn,
  TileType,
} from './types';

function createEmptyGrid(rows: number, cols: number): TileType[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => TileType.EMPTY)
  );
}

function fillRect(
  grid: TileType[][],
  col: number,
  row: number,
  w: number,
  h: number,
  tile: TileType
): void {
  const rows = grid.length;
  const cols = grid[0].length;
  for (let r = row; r < row + h; r++) {
    if (r < 0 || r >= rows) continue;
    for (let c = col; c < col + w; c++) {
      if (c < 0 || c >= cols) continue;
      grid[r][c] = tile;
    }
  }
}

function addPipe(
  grid: TileType[][],
  col: number,
  groundRow: number,
  heightTiles: number
): void {
  const topRow = groundRow - heightTiles;
  fillRect(grid, col, topRow, 1, 1, TileType.PIPE_TOP_LEFT);
  fillRect(grid, col + 1, topRow, 1, 1, TileType.PIPE_TOP_RIGHT);
  for (let r = topRow + 1; r < groundRow; r++) {
    fillRect(grid, col, r, 1, 1, TileType.PIPE_BODY_LEFT);
    fillRect(grid, col + 1, r, 1, 1, TileType.PIPE_BODY_RIGHT);
  }
}

function addStaircase(
  grid: TileType[][],
  startCol: number,
  groundRow: number,
  height: number,
  ascending: boolean = true,
  tile: TileType = TileType.HARD_BLOCK
): void {
  for (let i = 0; i < height; i++) {
    const stepH = ascending ? i + 1 : height - i;
    fillRect(grid, startCol + i, groundRow - stepH, 1, stepH, tile);
  }
}

function addCoinLine(
  coins: Array<{ col: number; row: number }>,
  startCol: number,
  row: number,
  count: number,
  step: number = 1
): void {
  for (let i = 0; i < count; i++) {
    coins.push({ col: startCol + i * step, row });
  }
}

function addCoinArc(
  coins: Array<{ col: number; row: number }>,
  centerCol: number,
  peakRow: number,
  span: number
): void {
  const half = Math.floor(span / 2);
  for (let i = -half; i <= half; i++) {
    const norm = Math.abs(i) / Math.max(1, half);
    const rowOffset = Math.round(norm * norm * 1.6);
    coins.push({ col: centerCol + i, row: peakRow + rowOffset });
  }
}

// ============================================================================
// WORLD 1-1: GREEN PLAINS
// ============================================================================
function buildLevel1(): LevelDefinition {
  const rows = 15;
  const cols = 132;
  const groundRow = 13;
  const grid = createEmptyGrid(rows, cols);
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];
  const movingPlatforms: MovingPlatformSpawn[] = [];

  // Continuous ground with classic pits
  fillRect(grid, 0, groundRow, cols, 2, TileType.GROUND);
  fillRect(grid, 38, groundRow, 3, 2, TileType.EMPTY); // 3-tile pit
  fillRect(grid, 64, groundRow, 3, 2, TileType.EMPTY); // 3-tile pit
  fillRect(grid, 94, groundRow, 4, 2, TileType.EMPTY); // 4-tile pit

  // Intro ? and Brick cluster
  grid[9][12] = TileType.QUESTION_COIN;
  grid[9][16] = TileType.BRICK;
  grid[9][17] = TileType.QUESTION_MUSHROOM;
  grid[9][18] = TileType.BRICK;
  grid[9][19] = TileType.QUESTION_COIN;
  grid[9][20] = TileType.BRICK;
  grid[5][18] = TileType.QUESTION_COIN;
  addCoinLine(coins, 17, 4, 3);

  // First pipes & Goomba patrol
  addPipe(grid, 26, groundRow, 2);
  addPipe(grid, 33, groundRow, 3);
  enemies.push({ type: 'shroomling', col: 21, row: groundRow - 1, facing: -1 });
  enemies.push({ type: 'shroomling', col: 30, row: groundRow - 1, facing: -1 });

  // Elevated bridge over first pit + bonus bricks
  fillRect(grid, 37, 9, 5, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 38, 8, 3);

  // Mid-level block plaza
  fillRect(grid, 46, 9, 6, 1, TileType.BRICK);
  grid[9][48] = TileType.QUESTION_COIN;
  grid[9][49] = TileType.QUESTION_ONEUP;
  fillRect(grid, 55, 6, 4, 1, TileType.BRICK);
  addCoinLine(coins, 55, 5, 4);

  enemies.push({ type: 'shroomling', col: 49, row: groundRow - 1, facing: -1 });
  enemies.push({ type: 'shroomling', col: 52, row: groundRow - 1, facing: 1 });
  enemies.push({ type: 'shellback', col: 58, row: groundRow - 1, facing: -1 });

  // Checkpoint area
  const checkpointCol = 60;
  const checkpointRow = groundRow;

  // Second pit with springy coin arc
  addCoinArc(coins, 65, 9, 3);
  addPipe(grid, 70, groundRow, 3);
  addPipe(grid, 77, groundRow, 2);
  enemies.push({ type: 'shroomling', col: 74, row: groundRow - 1, facing: -1 });

  // Brick corridor & power-up
  fillRect(grid, 82, 9, 5, 1, TileType.BRICK);
  grid[9][84] = TileType.QUESTION_MUSHROOM;
  grid[5][84] = TileType.QUESTION_COIN;
  addCoinLine(coins, 83, 8, 3);
  enemies.push({ type: 'shellback', col: 86, row: groundRow - 1, facing: -1 });

  // High platform bridge across 4-tile pit
  fillRect(grid, 92, 10, 2, 1, TileType.HARD_BLOCK);
  fillRect(grid, 94, 8, 4, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 94, 7, 4);
  fillRect(grid, 98, 10, 2, 1, TileType.HARD_BLOCK);

  // Final run-up staircase
  enemies.push({ type: 'shroomling', col: 103, row: groundRow - 1, facing: -1 });
  enemies.push({ type: 'shroomling', col: 106, row: groundRow - 1, facing: -1 });
  addStaircase(grid, 109, groundRow, 5, true, TileType.HARD_BLOCK);
  fillRect(grid, 114, groundRow - 5, 1, 5, TileType.HARD_BLOCK);

  const goalCol = 119;
  const goalGroundRow = groundRow;

  return {
    id: 1,
    worldCode: '1-1',
    name: 'Green Plains',
    subtitle: 'Sunny hills, classic blocks, and strolling Shroomlings',
    theme: 'plains',
    timeLimit: 300,
    cols,
    rows,
    tiles: grid,
    playerStart: { col: 3, row: groundRow - 1 },
    checkpointCol,
    checkpointRow,
    goalCol,
    goalGroundRow,
    enemies,
    movingPlatforms,
    coins,
  };
}

// ============================================================================
// WORLD 1-2: BRICK CAVERN
// ============================================================================
function buildLevel2(): LevelDefinition {
  const rows = 16;
  const cols = 140;
  const groundRow = 14;
  const grid = createEmptyGrid(rows, cols);
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];
  const movingPlatforms: MovingPlatformSpawn[] = [];

  // Cavern floor & stone ceiling
  fillRect(grid, 0, groundRow, cols, 2, TileType.GROUND);
  fillRect(grid, 0, 0, cols, 2, TileType.GROUND);
  // Left entry wall
  fillRect(grid, 0, 2, 1, groundRow - 2, TileType.GROUND);

  // Gap 1 with spikes at bottom
  fillRect(grid, 28, groundRow, 4, 2, TileType.EMPTY);
  fillRect(grid, 28, groundRow + 1, 4, 1, TileType.SPIKES);

  // Gap 2 (cavern chasm with moving platform)
  fillRect(grid, 56, groundRow, 7, 2, TileType.EMPTY);

  // Gap 3 (spike trench)
  fillRect(grid, 92, groundRow, 5, 2, TileType.EMPTY);
  fillRect(grid, 92, groundRow + 1, 5, 1, TileType.SPIKES);

  // Gap 4 (deep pit)
  fillRect(grid, 114, groundRow, 3, 2, TileType.EMPTY);

  // Opening coin stash & powerup
  grid[10][10] = TileType.QUESTION_COIN;
  grid[10][11] = TileType.QUESTION_MUSHROOM;
  grid[10][12] = TileType.QUESTION_COIN;
  fillRect(grid, 15, 11, 5, 1, TileType.BRICK);
  addCoinLine(coins, 15, 10, 5);
  enemies.push({ type: 'shroomling', col: 17, row: groundRow - 1, facing: -1 });
  enemies.push({ type: 'shellback', col: 22, row: groundRow - 1, facing: -1 });

  // Stone pillars & overhead secret path
  fillRect(grid, 25, 11, 2, 3, TileType.HARD_BLOCK);
  fillRect(grid, 28, 10, 4, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 28, 9, 4);
  fillRect(grid, 33, 11, 2, 3, TileType.HARD_BLOCK);

  // Upper cavern gallery
  fillRect(grid, 38, 9, 10, 1, TileType.BRICK);
  grid[9][42] = TileType.QUESTION_COIN;
  grid[9][44] = TileType.QUESTION_ONEUP;
  fillRect(grid, 40, 5, 6, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 40, 4, 6);
  enemies.push({ type: 'shroomling', col: 41, row: 8, facing: 1 });
  enemies.push({ type: 'shellback', col: 44, row: groundRow - 1, facing: -1 });
  enemies.push({ type: 'shroomling', col: 50, row: groundRow - 1, facing: -1 });

  // Moving horizontal lift across cavern chasm
  movingPlatforms.push({
    col: 56,
    row: 12,
    widthTiles: 3,
    endCol: 60,
    endRow: 12,
    speed: 68,
  });
  addCoinArc(coins, 59, 9, 5);

  // Checkpoint on safe ledge
  const checkpointCol = 66;
  const checkpointRow = groundRow;

  // Pipe maze & Shellback bowling lane
  addPipe(grid, 71, groundRow, 2);
  addPipe(grid, 77, groundRow, 3);
  addPipe(grid, 84, groundRow, 2);
  enemies.push({ type: 'shellback', col: 74, row: groundRow - 1, facing: -1 });
  enemies.push({ type: 'shroomling', col: 80, row: groundRow - 1, facing: -1 });
  enemies.push({ type: 'shroomling', col: 82, row: groundRow - 1, facing: 1 });
  grid[9][74] = TileType.QUESTION_MUSHROOM;

  // Spike trench with stepped wooden ledges
  fillRect(grid, 90, 12, 2, 2, TileType.HARD_BLOCK);
  fillRect(grid, 92, 10, 2, 1, TileType.ONE_WAY_PLATFORM);
  fillRect(grid, 95, 8, 2, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 92, 9, 2);
  addCoinLine(coins, 95, 7, 2);
  fillRect(grid, 97, 11, 2, 3, TileType.HARD_BLOCK);

  // Underground crystal ceiling break & final ascent
  fillRect(grid, 102, 10, 7, 1, TileType.BRICK);
  grid[10][105] = TileType.QUESTION_COIN;
  enemies.push({ type: 'hopper', col: 104, row: groundRow - 1, facing: -1 });
  enemies.push({ type: 'shellback', col: 109, row: groundRow - 1, facing: -1 });

  // Open sky exit near flagpole
  fillRect(grid, 119, 0, cols - 119, 2, TileType.EMPTY);
  addStaircase(grid, 118, groundRow, 4, true, TileType.HARD_BLOCK);

  const goalCol = 127;
  const goalGroundRow = groundRow;

  return {
    id: 2,
    worldCode: '1-2',
    name: 'Brick Cavern',
    subtitle: 'Subterranean masonry, spike trenches, and armored Shellbacks',
    theme: 'cavern',
    timeLimit: 300,
    cols,
    rows,
    tiles: grid,
    playerStart: { col: 3, row: groundRow - 1 },
    checkpointCol,
    checkpointRow,
    goalCol,
    goalGroundRow,
    enemies,
    movingPlatforms,
    coins,
  };
}

// ============================================================================
// WORLD 1-3: SKY BRIDGE
// ============================================================================
function buildLevel3(): LevelDefinition {
  const rows = 17;
  const cols = 146;
  const groundRow = 15;
  const grid = createEmptyGrid(rows, cols);
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];
  const movingPlatforms: MovingPlatformSpawn[] = [];

  // Starting sky island
  fillRect(grid, 0, groundRow, 16, 2, TileType.GROUND);
  grid[11][8] = TileType.QUESTION_MUSHROOM;
  grid[11][10] = TileType.QUESTION_COIN;
  addCoinLine(coins, 12, 11, 3);

  // Island 2 & elevated bridges
  fillRect(grid, 19, 13, 8, 1, TileType.ONE_WAY_PLATFORM);
  fillRect(grid, 22, 9, 6, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 23, 8, 4);
  enemies.push({
    type: 'shroomling',
    col: 23,
    row: 12,
    facing: -1,
    patrolCols: [19, 26],
  });

  // Island 3
  fillRect(grid, 29, 12, 10, 5, TileType.GROUND);
  grid[8][33] = TileType.QUESTION_COIN;
  grid[8][34] = TileType.BRICK;
  grid[8][35] = TileType.QUESTION_COIN;
  enemies.push({ type: 'hopper', col: 35, row: 11, facing: -1 });

  // Vertical elevator platform up to high skywalk
  movingPlatforms.push({
    col: 41,
    row: 13,
    widthTiles: 3,
    endCol: 41,
    endRow: 8,
    speed: 62,
  });

  // High skywalk islands
  fillRect(grid, 46, 8, 11, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 48, 7, 7);
  enemies.push({
    type: 'shellback',
    col: 52,
    row: 7,
    facing: -1,
    patrolCols: [46, 56],
  });

  // Lower safety island with 1-UP
  fillRect(grid, 48, 14, 9, 3, TileType.GROUND);
  grid[10][52] = TileType.QUESTION_ONEUP;

  // Mid bridge & Checkpoint island
  fillRect(grid, 60, 12, 14, 5, TileType.GROUND);
  const checkpointCol = 64;
  const checkpointRow = 12;
  grid[8][68] = TileType.QUESTION_MUSHROOM;
  enemies.push({ type: 'shroomling', col: 70, row: 11, facing: -1 });

  // Dual moving sky ferries
  movingPlatforms.push({
    col: 76,
    row: 12,
    widthTiles: 3,
    endCol: 82,
    endRow: 10,
    speed: 74,
  });
  addCoinArc(coins, 80, 8, 3);

  fillRect(grid, 86, 10, 8, 1, TileType.ONE_WAY_PLATFORM);
  enemies.push({
    type: 'hopper',
    col: 90,
    row: 9,
    facing: -1,
    patrolCols: [86, 93],
  });

  movingPlatforms.push({
    col: 96,
    row: 11,
    widthTiles: 3,
    endCol: 102,
    endRow: 13,
    speed: 78,
  });
  addCoinArc(coins, 100, 9, 3);

  // Twin tiered cloud bridges
  fillRect(grid, 106, 13, 12, 4, TileType.GROUND);
  fillRect(grid, 108, 9, 8, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 109, 8, 6);
  enemies.push({ type: 'shellback', col: 112, row: 12, facing: -1 });
  enemies.push({
    type: 'shroomling',
    col: 113,
    row: 8,
    facing: -1,
    patrolCols: [108, 115],
  });

  // Final sky stepping stones
  fillRect(grid, 121, 11, 3, 1, TileType.HARD_BLOCK);
  fillRect(grid, 126, 9, 3, 1, TileType.HARD_BLOCK);
  addCoinLine(coins, 126, 8, 3);

  // Goal sky fortress island
  fillRect(grid, 131, groundRow - 2, cols - 131, 4, TileType.GROUND);
  const goalCol = 135;
  const goalGroundRow = groundRow - 2;

  return {
    id: 3,
    worldCode: '1-3',
    name: 'Sky Bridge',
    subtitle: 'High-altitude timber spans, sky ferries, and leaping Hoppers',
    theme: 'sky',
    timeLimit: 320,
    cols,
    rows,
    tiles: grid,
    playerStart: { col: 3, row: groundRow - 1 },
    checkpointCol,
    checkpointRow,
    goalCol,
    goalGroundRow,
    enemies,
    movingPlatforms,
    coins,
  };
}

// ============================================================================
// WORLD 1-4: LAVA CITADEL
// ============================================================================
function buildLevel4(): LevelDefinition {
  const rows = 15;
  const cols = 150;
  const groundRow = 13;
  const grid = createEmptyGrid(rows, cols);
  const coins: Array<{ col: number; row: number }> = [];
  const enemies: EnemySpawn[] = [];
  const movingPlatforms: MovingPlatformSpawn[] = [];

  // Citadel floor & heavy fortress ceiling
  fillRect(grid, 0, groundRow, cols, 2, TileType.HARD_BLOCK);
  fillRect(grid, 0, 0, cols, 2, TileType.HARD_BLOCK);
  fillRect(grid, 0, 2, 1, groundRow - 2, TileType.HARD_BLOCK);

  // Lava moats
  const lavaMoats: Array<[number, number]> = [
    [18, 4],
    [35, 6],
    [54, 4],
    [74, 8],
    [98, 5],
    [115, 7],
  ];
  for (const [startCol, width] of lavaMoats) {
    fillRect(grid, startCol, groundRow, width, 2, TileType.EMPTY);
    fillRect(grid, startCol, groundRow + 1, width, 1, TileType.LAVA);
  }

  // Opening gauntlet
  grid[9][9] = TileType.QUESTION_MUSHROOM;
  grid[9][11] = TileType.QUESTION_COIN;
  enemies.push({ type: 'shellback', col: 14, row: groundRow - 1, facing: -1 });

  // First lava moat bridge + spinning saw hazard
  fillRect(grid, 19, 10, 2, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 19, 9, 2);
  enemies.push({ type: 'hopper', col: 25, row: groundRow - 1, facing: -1 });
  enemies.push({
    type: 'saw',
    col: 29,
    row: groundRow - 1,
    facing: 1,
    patrolCols: [27, 33],
  });

  // Second lava moat with moving magma lift
  movingPlatforms.push({
    col: 35,
    row: 11,
    widthTiles: 2,
    endCol: 39,
    endRow: 11,
    speed: 78,
  });
  addCoinArc(coins, 38, 8, 3);

  // Castle interior keep
  fillRect(grid, 43, 9, 9, 1, TileType.BRICK);
  grid[9][46] = TileType.QUESTION_MUSHROOM;
  grid[9][48] = TileType.QUESTION_ONEUP;
  addCoinLine(coins, 44, 8, 2);
  enemies.push({ type: 'shellback', col: 46, row: groundRow - 1, facing: -1 });
  enemies.push({
    type: 'saw',
    col: 49,
    row: 8,
    facing: -1,
    patrolCols: [44, 51],
  });

  // Third lava moat with stone arch
  fillRect(grid, 55, 11, 2, 1, TileType.HARD_BLOCK);
  addCoinLine(coins, 55, 10, 2);

  // Checkpoint chamber
  const checkpointCol = 62;
  const checkpointRow = groundRow;
  grid[9][66] = TileType.QUESTION_MUSHROOM;
  enemies.push({ type: 'hopper', col: 69, row: groundRow - 1, facing: -1 });

  // Wide magma lake with twin moving platforms & saw patrol
  movingPlatforms.push({
    col: 74,
    row: 11,
    widthTiles: 2,
    endCol: 77,
    endRow: 9,
    speed: 76,
  });
  fillRect(grid, 78, 9, 2, 1, TileType.HARD_BLOCK);
  addCoinLine(coins, 78, 8, 2);
  movingPlatforms.push({
    col: 80,
    row: 10,
    widthTiles: 2,
    endCol: 83,
    endRow: 12,
    speed: 76,
  });

  // Post-lake gauntlet
  fillRect(grid, 86, 10, 8, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 87, 9, 6);
  enemies.push({
    type: 'saw',
    col: 89,
    row: groundRow - 1,
    facing: 1,
    patrolCols: [85, 95],
  });
  enemies.push({ type: 'shellback', col: 92, row: 9, facing: -1, patrolCols: [86, 93] });

  // Fifth lava moat
  fillRect(grid, 99, 10, 3, 1, TileType.ONE_WAY_PLATFORM);
  addCoinLine(coins, 99, 9, 3);

  // Final fortress bridge & saw guardian
  enemies.push({ type: 'hopper', col: 107, row: groundRow - 1, facing: -1 });
  enemies.push({
    type: 'saw',
    col: 110,
    row: groundRow - 1,
    facing: -1,
    patrolCols: [106, 113],
  });

  movingPlatforms.push({
    col: 115,
    row: 11,
    widthTiles: 3,
    endCol: 119,
    endRow: 11,
    speed: 86,
  });
  addCoinArc(coins, 118, 8, 3);

  // Open royal courtyard for final flagpole
  fillRect(grid, 124, 0, cols - 124, 2, TileType.EMPTY);
  addStaircase(grid, 125, groundRow, 4, true, TileType.HARD_BLOCK);
  enemies.push({ type: 'shellback', col: 123, row: groundRow - 1, facing: -1 });

  const goalCol = 134;
  const goalGroundRow = groundRow;

  return {
    id: 4,
    worldCode: '1-4',
    name: 'Lava Citadel',
    subtitle: 'Basalt halls, magma lifts, spinning saws, and the Royal Banner',
    theme: 'castle',
    timeLimit: 350,
    cols,
    rows,
    tiles: grid,
    playerStart: { col: 3, row: groundRow - 1 },
    checkpointCol,
    checkpointRow,
    goalCol,
    goalGroundRow,
    enemies,
    movingPlatforms,
    coins,
  };
}

export const LEVELS: LevelDefinition[] = [
  buildLevel1(),
  buildLevel2(),
  buildLevel3(),
  buildLevel4(),
];
