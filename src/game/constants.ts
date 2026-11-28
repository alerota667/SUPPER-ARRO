import { TileType } from './types';

export const VIEWPORT_WIDTH = 800;
export const VIEWPORT_HEIGHT = 480;
export const TILE_SIZE = 32;

// Physics constants (pixels & seconds)
export const GRAVITY = 1480;
export const MAX_FALL_SPEED = 720;

export const PLAYER_SMALL_W = 22;
export const PLAYER_SMALL_H = 28;
export const PLAYER_SUPER_W = 24;
export const PLAYER_SUPER_H = 44;

export const PLAYER_GROUND_ACCEL = 1520;
export const PLAYER_AIR_ACCEL = 1040;
export const PLAYER_GROUND_FRICTION = 1650;
export const PLAYER_AIR_DRAG = 320;
export const PLAYER_MAX_SPEED = 248;

export const JUMP_VELOCITY = -575;
export const JUMP_CUT_MULTIPLIER = 0.5;
export const STOMP_BOUNCE_VELOCITY = -410;
export const STOMP_HIGH_BOUNCE_VELOCITY = -520;
export const DEATH_JUMP_VELOCITY = -480;

export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.12;
export const INVULN_DURATION = 1.6;
export const GROW_ANIM_DURATION = 0.45;

export const ENEMY_SPEED = 74;
export const SHELL_SLIDE_SPEED = 320;
export const HOPPER_JUMP_VELOCITY = -420;

export const POWERUP_SPEED = 86;

export const DEFAULT_LIVES = 3;
export const COINS_FOR_ONEUP = 100;

export const SCORE_COIN = 100;
export const SCORE_BRICK = 50;
export const SCORE_MUSHROOM = 1000;
export const SCORE_ONEUP = 1000;
export const SCORE_STOMP_BASE = 200;
export const SCORE_TIME_MULTIPLIER = 20;

export function isSolidTile(tile: TileType): boolean {
  return (
    tile === TileType.GROUND ||
    tile === TileType.BRICK ||
    tile === TileType.QUESTION_COIN ||
    tile === TileType.QUESTION_MUSHROOM ||
    tile === TileType.QUESTION_ONEUP ||
    tile === TileType.USED_BLOCK ||
    tile === TileType.HARD_BLOCK ||
    tile === TileType.PIPE_TOP_LEFT ||
    tile === TileType.PIPE_TOP_RIGHT ||
    tile === TileType.PIPE_BODY_LEFT ||
    tile === TileType.PIPE_BODY_RIGHT
  );
}

export function isQuestionTile(tile: TileType): boolean {
  return (
    tile === TileType.QUESTION_COIN ||
    tile === TileType.QUESTION_MUSHROOM ||
    tile === TileType.QUESTION_ONEUP
  );
}

export function isHazardTile(tile: TileType): boolean {
  return tile === TileType.SPIKES || tile === TileType.LAVA;
}
