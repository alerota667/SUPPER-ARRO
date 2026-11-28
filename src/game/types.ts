export type GameState =
  | 'TITLE'
  | 'LEVEL_SELECT'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_CLEAR'
  | 'GAME_OVER'
  | 'VICTORY';

export type WorldTheme = 'plains' | 'cavern' | 'sky' | 'castle';

export enum TileType {
  EMPTY = 0,
  GROUND = 1,
  BRICK = 2,
  QUESTION_COIN = 3,
  QUESTION_MUSHROOM = 4,
  QUESTION_ONEUP = 5,
  USED_BLOCK = 6,
  HARD_BLOCK = 7,
  PIPE_TOP_LEFT = 8,
  PIPE_TOP_RIGHT = 9,
  PIPE_BODY_LEFT = 10,
  PIPE_BODY_RIGHT = 11,
  ONE_WAY_PLATFORM = 12,
  SPIKES = 13,
  LAVA = 14,
}

export type EnemyType = 'shroomling' | 'shellback' | 'hopper' | 'saw';

export type ShellState = 'walk' | 'shell_idle' | 'shell_sliding';

export type PowerUpType = 'mushroom' | 'oneup';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  isSuper: boolean;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpHeld: boolean;
  invulnTimer: number;
  growTimer: number;
  walkFrame: number;
  walkTimer: number;
  dead: boolean;
  deathTimer: number;
  reachedFlag: boolean;
  flagSlideDone: boolean;
  stompCombo: number;
}

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  alive: boolean;
  squished: boolean;
  squishTimer: number;
  shellState: ShellState;
  hopTimer: number;
  patrolMinX?: number;
  patrolMaxX?: number;
  animTimer: number;
}

export interface MovingPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  progress: number;
  direction: 1 | -1;
  dx: number;
  dy: number;
}

export interface CoinEntity {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  collected: boolean;
  bobOffset: number;
}

export interface PowerUpEntity {
  id: number;
  type: PowerUpType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  emergeY: number;
  emerging: boolean;
  collected: boolean;
}

export interface BlockBounce {
  col: number;
  row: number;
  timer: number;
  duration: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: boolean;
  rotation?: number;
  vRot?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Checkpoint {
  x: number;
  y: number;
  activated: boolean;
}

export interface FlagpoleGoal {
  x: number;
  topY: number;
  bottomY: number;
  castleX: number;
  castleY: number;
  flagY: number;
}

export interface EnemySpawn {
  type: EnemyType;
  col: number;
  row: number;
  facing?: 1 | -1;
  patrolCols?: [number, number];
}

export interface MovingPlatformSpawn {
  col: number;
  row: number;
  widthTiles: number;
  endCol: number;
  endRow: number;
  speed: number;
}

export interface LevelDefinition {
  id: number;
  worldCode: string;
  name: string;
  subtitle: string;
  theme: WorldTheme;
  timeLimit: number;
  cols: number;
  rows: number;
  tiles: TileType[][];
  playerStart: { col: number; row: number };
  checkpointCol: number;
  checkpointRow: number;
  goalCol: number;
  goalGroundRow: number;
  enemies: EnemySpawn[];
  movingPlatforms: MovingPlatformSpawn[];
  coins: Array<{ col: number; row: number }>;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpPressedThisFrame: boolean;
  jumpReleasedThisFrame: boolean;
}

export interface LevelProgress {
  unlocked: boolean;
  completed: boolean;
  bestScore: number;
  bestTimeRemaining: number;
}

export interface GameHUDState {
  gameState: GameState;
  currentLevelIndex: number;
  worldCode: string;
  levelName: string;
  theme: WorldTheme;
  score: number;
  coins: number;
  lives: number;
  timeRemaining: number;
  isSuper: boolean;
  checkpointReached: boolean;
  levelClearBonus: {
    timeBonus: number;
    flagBonus: number;
    totalLevelScore: number;
  } | null;
}
