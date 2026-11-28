import { retroAudio } from './audio';
import {
  COINS_FOR_ONEUP,
  COYOTE_TIME,
  DEATH_JUMP_VELOCITY,
  DEFAULT_LIVES,
  ENEMY_SPEED,
  GRAVITY,
  GROW_ANIM_DURATION,
  HOPPER_JUMP_VELOCITY,
  INVULN_DURATION,
  isHazardTile,
  isQuestionTile,
  isSolidTile,
  JUMP_BUFFER_TIME,
  JUMP_CUT_MULTIPLIER,
  JUMP_VELOCITY,
  MAX_FALL_SPEED,
  PLAYER_AIR_ACCEL,
  PLAYER_AIR_DRAG,
  PLAYER_GROUND_ACCEL,
  PLAYER_GROUND_FRICTION,
  PLAYER_MAX_SPEED,
  PLAYER_SMALL_H,
  PLAYER_SMALL_W,
  PLAYER_SUPER_H,
  PLAYER_SUPER_W,
  POWERUP_SPEED,
  SCORE_BRICK,
  SCORE_COIN,
  SCORE_MUSHROOM,
  SCORE_ONEUP,
  SCORE_STOMP_BASE,
  SCORE_TIME_MULTIPLIER,
  SHELL_SLIDE_SPEED,
  STOMP_BOUNCE_VELOCITY,
  STOMP_HIGH_BOUNCE_VELOCITY,
  TILE_SIZE,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
} from './constants';
import { LEVELS } from './levels';
import {
  BlockBounce,
  Checkpoint,
  CoinEntity,
  Enemy,
  FlagpoleGoal,
  FloatingText,
  GameHUDState,
  GameState,
  InputState,
  LevelDefinition,
  MovingPlatform,
  Particle,
  Player,
  PowerUpEntity,
  TileType,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (hud: GameHUDState) => void;
  onLevelCompleted: (
    levelIndex: number,
    score: number,
    timeRemaining: number
  ) => void;
}

export class GameEngine {
  public gameState: GameState = 'TITLE';
  public currentLevelIndex: number = 0;
  public level: LevelDefinition = LEVELS[0];
  public grid: TileType[][] = [];

  public player!: Player;
  public enemies: Enemy[] = [];
  public movingPlatforms: MovingPlatform[] = [];
  public coins: CoinEntity[] = [];
  public powerUps: PowerUpEntity[] = [];
  public blockBounces: BlockBounce[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public checkpoint!: Checkpoint;
  public flagpole!: FlagpoleGoal;

  public score: number = 0;
  public levelScoreStart: number = 0;
  public coinCount: number = 0;
  public lives: number = DEFAULT_LIVES;
  public timeRemaining: number = 300;
  public elapsedTime: number = 0;

  public cameraX: number = 0;
  public cameraY: number = 0;

  public levelClearBonus: GameHUDState['levelClearBonus'] = null;
  private clearSequenceTimer: number = 0;
  private nextEntityId: number = 1;
  private standingPlatformId: number | null = null;
  private hudSyncTimer: number = 0;

  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    this.loadLevel(0, false, false);
  }

  public getHudState(): GameHUDState {
    return {
      gameState: this.gameState,
      currentLevelIndex: this.currentLevelIndex,
      worldCode: this.level.worldCode,
      levelName: this.level.name,
      theme: this.level.theme,
      score: this.score,
      coins: this.coinCount,
      lives: this.lives,
      timeRemaining: Math.ceil(this.timeRemaining),
      isSuper: this.player?.isSuper ?? false,
      checkpointReached: this.checkpoint?.activated ?? false,
      levelClearBonus: this.levelClearBonus,
    };
  }

  public emitHud(): void {
    this.callbacks.onHudUpdate(this.getHudState());
  }

  public setGameState(state: GameState): void {
    this.gameState = state;
    this.emitHud();
  }

  public startNewGame(levelIndex: number = 0): void {
    this.score = 0;
    this.coinCount = 0;
    this.lives = DEFAULT_LIVES;
    this.loadLevel(levelIndex, false, false);
    this.gameState = 'PLAYING';
    this.emitHud();
  }

  public restartCurrentLevel(): void {
    this.loadLevel(this.currentLevelIndex, false, this.player?.isSuper ?? false);
    this.gameState = 'PLAYING';
    this.emitHud();
  }

  public retryAfterGameOver(): void {
    this.lives = DEFAULT_LIVES;
    this.score = this.levelScoreStart;
    this.loadLevel(this.currentLevelIndex, false, false);
    this.gameState = 'PLAYING';
    this.emitHud();
  }

  public advanceToNextLevel(): void {
    if (this.currentLevelIndex + 1 < LEVELS.length) {
      const keepSuper = this.player?.isSuper ?? false;
      this.loadLevel(this.currentLevelIndex + 1, false, keepSuper);
      this.gameState = 'PLAYING';
      this.emitHud();
    } else {
      this.gameState = 'VICTORY';
      retroAudio.playVictory();
      this.emitHud();
    }
  }

  public loadLevel(
    index: number,
    useCheckpoint: boolean,
    keepSuper: boolean
  ): void {
    this.currentLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.level = LEVELS[this.currentLevelIndex];
    this.grid = this.level.tiles.map((row) => [...row]);

    if (!useCheckpoint) {
      this.levelScoreStart = this.score;
      this.timeRemaining = this.level.timeLimit;
      this.checkpoint = {
        x: this.level.checkpointCol * TILE_SIZE,
        y: this.level.checkpointRow * TILE_SIZE,
        activated: false,
      };
    } else {
      this.timeRemaining = Math.max(120, this.timeRemaining);
    }

    const spawnCol = useCheckpoint
      ? this.level.checkpointCol
      : this.level.playerStart.col;
    const spawnRow = useCheckpoint
      ? this.level.checkpointRow - 1
      : this.level.playerStart.row;

    const w = keepSuper ? PLAYER_SUPER_W : PLAYER_SMALL_W;
    const h = keepSuper ? PLAYER_SUPER_H : PLAYER_SMALL_H;

    this.player = {
      x: spawnCol * TILE_SIZE + (TILE_SIZE - w) / 2,
      y: (spawnRow + 1) * TILE_SIZE - h,
      vx: 0,
      vy: 0,
      w,
      h,
      facing: 1,
      isSuper: keepSuper,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpHeld: false,
      invulnTimer: 0,
      growTimer: 0,
      walkFrame: 0,
      walkTimer: 0,
      dead: false,
      deathTimer: 0,
      reachedFlag: false,
      flagSlideDone: false,
      stompCombo: 0,
    };

    this.enemies = this.level.enemies.map((sp) => {
      const ew = sp.type === 'saw' ? 28 : 26;
      const eh = sp.type === 'shellback' ? 30 : sp.type === 'saw' ? 28 : 26;
      return {
        id: this.nextEntityId++,
        type: sp.type,
        x: sp.col * TILE_SIZE + (TILE_SIZE - ew) / 2,
        y: (sp.row + 1) * TILE_SIZE - eh,
        vx: (sp.facing ?? -1) * (sp.type === 'saw' ? ENEMY_SPEED * 1.35 : ENEMY_SPEED),
        vy: 0,
        w: ew,
        h: eh,
        facing: sp.facing ?? -1,
        onGround: false,
        alive: true,
        squished: false,
        squishTimer: 0,
        shellState: 'walk',
        hopTimer: 0.9 + Math.random() * 0.8,
        patrolMinX: sp.patrolCols ? sp.patrolCols[0] * TILE_SIZE : undefined,
        patrolMaxX: sp.patrolCols
          ? (sp.patrolCols[1] + 1) * TILE_SIZE
          : undefined,
        animTimer: Math.random() * 2,
      };
    });

    this.movingPlatforms = this.level.movingPlatforms.map((mp) => ({
      id: this.nextEntityId++,
      x: mp.col * TILE_SIZE,
      y: mp.row * TILE_SIZE,
      w: mp.widthTiles * TILE_SIZE,
      h: 16,
      startX: mp.col * TILE_SIZE,
      startY: mp.row * TILE_SIZE,
      endX: mp.endCol * TILE_SIZE,
      endY: mp.endRow * TILE_SIZE,
      speed: mp.speed,
      progress: 0,
      direction: 1,
      dx: 0,
      dy: 0,
    }));

    this.coins = this.level.coins.map((c, idx) => ({
      id: this.nextEntityId++,
      x: c.col * TILE_SIZE + 6,
      y: c.row * TILE_SIZE + 4,
      w: 20,
      h: 24,
      collected: false,
      bobOffset: idx * 0.45,
    }));

    this.powerUps = [];
    this.blockBounces = [];
    this.particles = [];
    this.floatingTexts = [];
    this.levelClearBonus = null;
    this.clearSequenceTimer = 0;
    this.standingPlatformId = null;

    const poleBottomY = this.level.goalGroundRow * TILE_SIZE;
    const poleHeight = TILE_SIZE * 7;
    this.flagpole = {
      x: this.level.goalCol * TILE_SIZE + 12,
      topY: poleBottomY - poleHeight,
      bottomY: poleBottomY,
      castleX: (this.level.goalCol + 5) * TILE_SIZE,
      castleY: poleBottomY,
      flagY: poleBottomY - poleHeight + 16,
    };

    this.snapCameraToPlayer();
  }

  private snapCameraToPlayer(): void {
    const levelW = this.level.cols * TILE_SIZE;
    const levelH = this.level.rows * TILE_SIZE;
    this.cameraX = Math.max(
      0,
      Math.min(levelW - VIEWPORT_WIDTH, this.player.x - VIEWPORT_WIDTH * 0.35)
    );
    this.cameraY = Math.max(
      0,
      Math.min(levelH - VIEWPORT_HEIGHT, this.player.y - VIEWPORT_HEIGHT * 0.55)
    );
  }

  public update(rawDt: number, input: InputState): void {
    const dt = Math.min(rawDt, 0.033);
    this.elapsedTime += dt;

    if (this.gameState !== 'PLAYING') {
      return;
    }

    // Timer countdown while active
    if (!this.player.dead && !this.player.reachedFlag) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.killPlayer();
      }
    }

    this.updateMovingPlatforms(dt);
    this.updateBlockBounces(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.player.dead) {
      this.updateDeadPlayer(dt);
      this.syncHudThrottled(dt);
      return;
    }

    if (this.player.reachedFlag) {
      this.updateFlagSequence(dt);
      this.updateCamera(dt);
      this.syncHudThrottled(dt);
      return;
    }

    this.updatePlayer(dt, input);
    this.updatePowerUps(dt);
    this.updateEnemies(dt);
    this.checkCoins();
    this.checkCheckpoint();
    this.checkFlagpoleTrigger();
    this.updateCamera(dt);

    this.syncHudThrottled(dt);
  }

  private syncHudThrottled(dt: number): void {
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateMovingPlatforms(dt: number): void {
    for (const p of this.movingPlatforms) {
      const prevX = p.x;
      const prevY = p.y;
      const dist = Math.hypot(p.endX - p.startX, p.endY - p.startY);
      if (dist > 0.5) {
        const step = (p.speed * dt) / dist;
        p.progress += step * p.direction;
        if (p.progress >= 1) {
          p.progress = 1;
          p.direction = -1;
        } else if (p.progress <= 0) {
          p.progress = 0;
          p.direction = 1;
        }
        // Smooth ease-in-out near endpoints
        const eased =
          p.progress < 0.5
            ? 2 * p.progress * p.progress
            : 1 - Math.pow(-2 * p.progress + 2, 2) / 2;
        p.x = p.startX + (p.endX - p.startX) * eased;
        p.y = p.startY + (p.endY - p.startY) * eased;
      }
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    }
  }

  private updatePlayer(dt: number, input: InputState): void {
    const p = this.player;

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.growTimer > 0) p.growTimer = Math.max(0, p.growTimer - dt);

    // Carry player with standing moving platform
    if (p.onGround && this.standingPlatformId !== null) {
      const plat = this.movingPlatforms.find(
        (m) => m.id === this.standingPlatformId
      );
      if (plat) {
        p.x += plat.dx;
        p.y += plat.dy;
      }
    }

    // Horizontal input & acceleration
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0) {
      p.facing = moveDir as 1 | -1;
      const accel = p.onGround ? PLAYER_GROUND_ACCEL : PLAYER_AIR_ACCEL;
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > PLAYER_MAX_SPEED) {
        p.vx = Math.sign(p.vx) * PLAYER_MAX_SPEED;
      }
    } else {
      const friction = p.onGround ? PLAYER_GROUND_FRICTION : PLAYER_AIR_DRAG;
      if (Math.abs(p.vx) <= friction * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * friction * dt;
      }
    }

    // Coyote & Jump Buffer
    if (p.onGround) {
      p.coyoteTimer = COYOTE_TIME;
      p.stompCombo = 0;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (input.jumpPressedThisFrame) {
      p.jumpBufferTimer = JUMP_BUFFER_TIME;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    p.jumpHeld = input.jump;

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = JUMP_VELOCITY;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      this.standingPlatformId = null;
      retroAudio.playJump(p.isSuper);
      this.spawnDust(p.x + p.w / 2, p.y + p.h, 5);
    }

    // Variable jump height cut when jump key released early
    if (input.jumpReleasedThisFrame && p.vy < -140) {
      p.vy *= JUMP_CUT_MULTIPLIER;
    }

    // Gravity
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);

    // Move & resolve X
    p.x += p.vx * dt;
    this.clampPlayerHorizontally();
    this.resolvePlayerHorizontalTiles();

    // Move & resolve Y
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.onGround = false;
    this.standingPlatformId = null;

    this.resolvePlayerVerticalTiles(prevBottom);
    this.resolvePlayerMovingPlatforms(prevBottom);

    // Walk animation
    if (p.onGround && Math.abs(p.vx) > 20) {
      p.walkTimer += dt * (Math.abs(p.vx) / 140);
      if (p.walkTimer >= 0.1) {
        p.walkTimer = 0;
        p.walkFrame = (p.walkFrame + 1) % 3;
      }
    } else {
      p.walkFrame = 0;
      p.walkTimer = 0;
    }

    // Check lethal fall or hazard tiles
    if (p.y > this.level.rows * TILE_SIZE + 40) {
      this.killPlayer();
      return;
    }

    this.checkPlayerHazardTiles();
  }

  private clampPlayerHorizontally(): void {
    const levelW = this.level.cols * TILE_SIZE;
    if (this.player.x < 0) {
      this.player.x = 0;
      this.player.vx = 0;
    }
    if (this.player.x + this.player.w > levelW) {
      this.player.x = levelW - this.player.w;
      this.player.vx = 0;
    }
  }

  private getTile(col: number, row: number): TileType {
    if (col < 0 || col >= this.level.cols) return TileType.EMPTY;
    if (row < 0) return TileType.EMPTY;
    if (row >= this.level.rows) return TileType.EMPTY;
    return this.grid[row][col];
  }

  private resolvePlayerHorizontalTiles(): void {
    const p = this.player;
    const topRow = Math.floor((p.y + 3) / TILE_SIZE);
    const bottomRow = Math.floor((p.y + p.h - 3) / TILE_SIZE);

    if (p.vx > 0) {
      const rightCol = Math.floor((p.x + p.w) / TILE_SIZE);
      for (let r = topRow; r <= bottomRow; r++) {
        if (isSolidTile(this.getTile(rightCol, r))) {
          p.x = rightCol * TILE_SIZE - p.w;
          p.vx = 0;
          break;
        }
      }
    } else if (p.vx < 0) {
      const leftCol = Math.floor(p.x / TILE_SIZE);
      for (let r = topRow; r <= bottomRow; r++) {
        if (isSolidTile(this.getTile(leftCol, r))) {
          p.x = (leftCol + 1) * TILE_SIZE;
          p.vx = 0;
          break;
        }
      }
    }
  }

  private resolvePlayerVerticalTiles(prevBottom: number): void {
    const p = this.player;
    const leftCol = Math.floor((p.x + 3) / TILE_SIZE);
    const rightCol = Math.floor((p.x + p.w - 3) / TILE_SIZE);

    if (p.vy >= 0) {
      const bottomRow = Math.floor((p.y + p.h) / TILE_SIZE);
      for (let c = leftCol; c <= rightCol; c++) {
        const tile = this.getTile(c, bottomRow);
        const tileTop = bottomRow * TILE_SIZE;
        if (isSolidTile(tile)) {
          p.y = tileTop - p.h;
          p.vy = 0;
          p.onGround = true;
          return;
        }
        if (
          tile === TileType.ONE_WAY_PLATFORM &&
          prevBottom <= tileTop + 6
        ) {
          p.y = tileTop - p.h;
          p.vy = 0;
          p.onGround = true;
          return;
        }
      }
    } else if (p.vy < 0) {
      const topRow = Math.floor(p.y / TILE_SIZE);
      let hitCol = -1;
      let bestDist = Infinity;
      const pCenterX = p.x + p.w / 2;

      for (let c = leftCol; c <= rightCol; c++) {
        const tile = this.getTile(c, topRow);
        if (isSolidTile(tile)) {
          const tileCenterX = (c + 0.5) * TILE_SIZE;
          const dist = Math.abs(pCenterX - tileCenterX);
          if (dist < bestDist) {
            bestDist = dist;
            hitCol = c;
          }
        }
      }

      if (hitCol !== -1) {
        p.y = (topRow + 1) * TILE_SIZE;
        p.vy = 0;
        this.handleHeadBump(hitCol, topRow);
      }
    }
  }

  private resolvePlayerMovingPlatforms(prevBottom: number): void {
    const p = this.player;
    if (p.vy < 0) return;

    for (const plat of this.movingPlatforms) {
      const horizOverlap = p.x + p.w - 3 > plat.x && p.x + 3 < plat.x + plat.w;
      const platPrevTop = plat.y - plat.dy;
      if (
        horizOverlap &&
        prevBottom <= platPrevTop + 8 &&
        p.y + p.h >= plat.y
      ) {
        p.y = plat.y - p.h;
        p.vy = 0;
        p.onGround = true;
        this.standingPlatformId = plat.id;
        return;
      }
    }
  }

  private handleHeadBump(col: number, row: number): void {
    const tile = this.getTile(col, row);
    const tileX = col * TILE_SIZE;
    const tileY = row * TILE_SIZE;

    if (isQuestionTile(tile)) {
      this.grid[row][col] = TileType.USED_BLOCK;
      this.triggerBlockBounce(col, row);
      this.bumpEnemiesAboveBlock(col, row);

      if (tile === TileType.QUESTION_COIN) {
        this.addCoin(tileX + TILE_SIZE / 2, tileY - 8);
      } else if (tile === TileType.QUESTION_MUSHROOM) {
        this.spawnPowerUp('mushroom', tileX + 3, tileY);
      } else if (tile === TileType.QUESTION_ONEUP) {
        this.spawnPowerUp('oneup', tileX + 3, tileY);
      }
    } else if (tile === TileType.BRICK) {
      this.bumpEnemiesAboveBlock(col, row);
      if (this.player.isSuper) {
        this.grid[row][col] = TileType.EMPTY;
        this.addScore(SCORE_BRICK);
        retroAudio.playBreakBrick();
        this.spawnBrickShards(tileX + TILE_SIZE / 2, tileY + TILE_SIZE / 2);
      } else {
        this.triggerBlockBounce(col, row);
        retroAudio.playBump();
      }
    } else {
      retroAudio.playBump();
    }
  }

  private triggerBlockBounce(col: number, row: number): void {
    const existing = this.blockBounces.find(
      (b) => b.col === col && b.row === row
    );
    if (!existing) {
      this.blockBounces.push({ col, row, timer: 0, duration: 0.16 });
    }
  }

  private updateBlockBounces(dt: number): void {
    for (let i = this.blockBounces.length - 1; i >= 0; i--) {
      this.blockBounces[i].timer += dt;
      if (this.blockBounces[i].timer >= this.blockBounces[i].duration) {
        this.blockBounces.splice(i, 1);
      }
    }
  }

  private bumpEnemiesAboveBlock(col: number, row: number): void {
    const bx = col * TILE_SIZE;
    const by = row * TILE_SIZE;
    for (const e of this.enemies) {
      if (!e.alive || e.squished || e.type === 'saw') continue;
      const horiz = e.x + e.w > bx && e.x < bx + TILE_SIZE;
      const standingOn = Math.abs(e.y + e.h - by) <= 8;
      if (horiz && standingOn) {
        this.defeatEnemyByKnockout(e);
      }
    }
  }

  private spawnPowerUp(type: 'mushroom' | 'oneup', x: number, y: number): void {
    retroAudio.playPowerUpSpawn();
    this.powerUps.push({
      id: this.nextEntityId++,
      type,
      x,
      y,
      vx: POWERUP_SPEED * (this.player.facing || 1),
      vy: 0,
      w: 26,
      h: 26,
      emergeY: y - 26,
      emerging: true,
      collected: false,
    });
  }

  private updatePowerUps(dt: number): void {
    for (const pu of this.powerUps) {
      if (pu.collected) continue;

      if (pu.emerging) {
        pu.y -= 54 * dt;
        if (pu.y <= pu.emergeY) {
          pu.y = pu.emergeY;
          pu.emerging = false;
        }
      } else {
        pu.vy = Math.min(MAX_FALL_SPEED, pu.vy + GRAVITY * dt);
        pu.x += pu.vx * dt;

        // Wall collision
        const topRow = Math.floor((pu.y + 2) / TILE_SIZE);
        const bottomRow = Math.floor((pu.y + pu.h - 2) / TILE_SIZE);
        if (pu.vx > 0) {
          const rightCol = Math.floor((pu.x + pu.w) / TILE_SIZE);
          for (let r = topRow; r <= bottomRow; r++) {
            if (isSolidTile(this.getTile(rightCol, r))) {
              pu.x = rightCol * TILE_SIZE - pu.w;
              pu.vx = -Math.abs(pu.vx);
              break;
            }
          }
        } else {
          const leftCol = Math.floor(pu.x / TILE_SIZE);
          for (let r = topRow; r <= bottomRow; r++) {
            if (isSolidTile(this.getTile(leftCol, r))) {
              pu.x = (leftCol + 1) * TILE_SIZE;
              pu.vx = Math.abs(pu.vx);
              break;
            }
          }
        }

        const prevBottom = pu.y + pu.h;
        pu.y += pu.vy * dt;
        const leftCol = Math.floor((pu.x + 2) / TILE_SIZE);
        const rightCol = Math.floor((pu.x + pu.w - 2) / TILE_SIZE);
        const bottomRowY = Math.floor((pu.y + pu.h) / TILE_SIZE);
        for (let c = leftCol; c <= rightCol; c++) {
          const tile = this.getTile(c, bottomRowY);
          const tileTop = bottomRowY * TILE_SIZE;
          if (
            isSolidTile(tile) ||
            (tile === TileType.ONE_WAY_PLATFORM && prevBottom <= tileTop + 6)
          ) {
            pu.y = tileTop - pu.h;
            pu.vy = 0;
            break;
          }
        }

        if (pu.y > this.level.rows * TILE_SIZE + 40) {
          pu.collected = true;
          continue;
        }
      }

      // Check player pickup
      if (this.rectsOverlap(this.player, pu)) {
        pu.collected = true;
        if (pu.type === 'mushroom') {
          this.addScore(SCORE_MUSHROOM);
          this.spawnFloatingText(
            pu.x + pu.w / 2,
            pu.y,
            `+${SCORE_MUSHROOM}`,
            '#fbbf24'
          );
          if (!this.player.isSuper) {
            this.growPlayer();
          }
          retroAudio.playPowerUpCollect();
        } else {
          this.lives += 1;
          this.addScore(SCORE_ONEUP);
          this.spawnFloatingText(pu.x + pu.w / 2, pu.y, '1UP', '#34d399');
          retroAudio.playOneUp();
        }
        this.spawnSparkles(pu.x + pu.w / 2, pu.y + pu.h / 2, '#fef08a', 8);
      }
    }
  }

  private growPlayer(): void {
    const p = this.player;
    const oldBottom = p.y + p.h;
    p.isSuper = true;
    p.w = PLAYER_SUPER_W;
    p.h = PLAYER_SUPER_H;
    p.y = oldBottom - p.h;
    p.growTimer = GROW_ANIM_DURATION;
  }

  private shrinkPlayer(): void {
    const p = this.player;
    const oldBottom = p.y + p.h;
    p.isSuper = false;
    p.w = PLAYER_SMALL_W;
    p.h = PLAYER_SMALL_H;
    p.y = oldBottom - p.h;
    p.invulnTimer = INVULN_DURATION;
    retroAudio.playHurt();
    this.spawnSparkles(p.x + p.w / 2, p.y + p.h / 2, '#f87171', 10);
  }

  private checkPlayerHazardTiles(): void {
    const p = this.player;
    const leftCol = Math.floor((p.x + 4) / TILE_SIZE);
    const rightCol = Math.floor((p.x + p.w - 4) / TILE_SIZE);
    const topRow = Math.floor((p.y + 4) / TILE_SIZE);
    const bottomRow = Math.floor((p.y + p.h - 2) / TILE_SIZE);

    for (let r = topRow; r <= bottomRow; r++) {
      for (let c = leftCol; c <= rightCol; c++) {
        const tile = this.getTile(c, r);
        if (tile === TileType.LAVA) {
          this.killPlayer();
          return;
        }
        if (isHazardTile(tile)) {
          this.damagePlayer();
          return;
        }
      }
    }
  }

  private damagePlayer(): void {
    if (this.player.invulnTimer > 0 || this.player.dead) return;
    if (this.player.isSuper) {
      this.shrinkPlayer();
    } else {
      this.killPlayer();
    }
  }

  private killPlayer(): void {
    if (this.player.dead) return;
    this.player.dead = true;
    this.player.deathTimer = 1.6;
    this.player.vx = 0;
    this.player.vy = DEATH_JUMP_VELOCITY;
    this.lives -= 1;
    retroAudio.playHurt();
  }

  private updateDeadPlayer(dt: number): void {
    const p = this.player;
    p.deathTimer -= dt;
    p.vy += GRAVITY * 0.85 * dt;
    p.y += p.vy * dt;

    if (p.deathTimer <= 0) {
      if (this.lives > 0) {
        this.loadLevel(
          this.currentLevelIndex,
          this.checkpoint.activated,
          false
        );
        this.gameState = 'PLAYING';
        this.emitHud();
      } else {
        this.gameState = 'GAME_OVER';
        retroAudio.playGameOver();
        this.emitHud();
      }
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const prevPlayerBottom = p.y + p.h - p.vy * dt;

    for (const e of this.enemies) {
      if (!e.alive) continue;

      if (e.squished) {
        e.squishTimer -= dt;
        if (e.squishTimer <= 0) {
          e.alive = false;
        }
        continue;
      }

      e.animTimer += dt;

      // Movement logic by enemy type
      if (e.type === 'saw') {
        e.x += e.vx * dt;
        if (e.patrolMinX !== undefined && e.x < e.patrolMinX) {
          e.x = e.patrolMinX;
          e.vx = Math.abs(e.vx);
        } else if (e.patrolMaxX !== undefined && e.x + e.w > e.patrolMaxX) {
          e.x = e.patrolMaxX - e.w;
          e.vx = -Math.abs(e.vx);
        } else {
          this.bounceEnemyAtWall(e);
        }
      } else {
        // Gravity for ground enemies
        e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);

        if (e.type === 'hopper' && e.onGround) {
          e.hopTimer -= dt;
          if (e.hopTimer <= 0) {
            e.vy = HOPPER_JUMP_VELOCITY;
            e.onGround = false;
            e.hopTimer = 1.15 + Math.random() * 0.5;
          }
        }

        const speed =
          e.type === 'shellback' && e.shellState === 'shell_sliding'
            ? SHELL_SLIDE_SPEED
            : e.type === 'shellback' && e.shellState === 'shell_idle'
            ? 0
            : ENEMY_SPEED;

        if (speed > 0) {
          e.vx = e.facing * speed;
          e.x += e.vx * dt;
        }

        // Patrol bounds check
        if (e.patrolMinX !== undefined && e.x < e.patrolMinX) {
          e.x = e.patrolMinX;
          e.facing = 1;
        } else if (e.patrolMaxX !== undefined && e.x + e.w > e.patrolMaxX) {
          e.x = e.patrolMaxX - e.w;
          e.facing = -1;
        }

        // Horizontal wall bounce
        this.bounceEnemyAtWall(e);

        // Ledge check for walking shellbacks and patrol-bounded enemies
        if (
          e.onGround &&
          ((e.type === 'shellback' && e.shellState === 'walk') ||
            e.patrolMinX !== undefined)
        ) {
          const probeX = e.facing > 0 ? e.x + e.w + 2 : e.x - 2;
          const probeCol = Math.floor(probeX / TILE_SIZE);
          const probeRow = Math.floor((e.y + e.h + 4) / TILE_SIZE);
          const belowTile = this.getTile(probeCol, probeRow);
          if (
            !isSolidTile(belowTile) &&
            belowTile !== TileType.ONE_WAY_PLATFORM
          ) {
            e.facing = (e.facing * -1) as 1 | -1;
          }
        }

        // Vertical tile collision
        const prevBottom = e.y + e.h;
        e.y += e.vy * dt;
        e.onGround = false;
        const leftCol = Math.floor((e.x + 2) / TILE_SIZE);
        const rightCol = Math.floor((e.x + e.w - 2) / TILE_SIZE);
        const bottomRow = Math.floor((e.y + e.h) / TILE_SIZE);

        for (let c = leftCol; c <= rightCol; c++) {
          const tile = this.getTile(c, bottomRow);
          const tileTop = bottomRow * TILE_SIZE;
          if (
            isSolidTile(tile) ||
            (tile === TileType.ONE_WAY_PLATFORM && prevBottom <= tileTop + 6)
          ) {
            e.y = tileTop - e.h;
            e.vy = 0;
            e.onGround = true;
            break;
          }
        }

        if (e.y > this.level.rows * TILE_SIZE + 48) {
          e.alive = false;
          continue;
        }
      }

      // Sliding shell defeats other enemies
      if (e.type === 'shellback' && e.shellState === 'shell_sliding') {
        for (const other of this.enemies) {
          if (
            other.id === e.id ||
            !other.alive ||
            other.squished ||
            other.type === 'saw'
          )
            continue;
          if (this.rectsOverlap(e, other)) {
            this.defeatEnemyByKnockout(other);
          }
        }
      }

      // Player vs Enemy collision
      if (!p.dead && this.rectsOverlap(p, e)) {
        if (e.type === 'saw') {
          this.damagePlayer();
          continue;
        }

        if (e.type === 'shellback' && e.shellState === 'shell_idle') {
          // Kick shell
          const kickDir = p.x + p.w / 2 < e.x + e.w / 2 ? 1 : -1;
          e.facing = kickDir as 1 | -1;
          e.shellState = 'shell_sliding';
          e.x += kickDir * 10;
          retroAudio.playKick();
          this.addScore(100);
          this.spawnFloatingText(e.x + e.w / 2, e.y, '+100', '#fef08a');
          if (p.vy > 0 && prevPlayerBottom <= e.y + e.h * 0.6) {
            p.vy = STOMP_BOUNCE_VELOCITY;
          }
          continue;
        }

        const isStomp =
          p.vy > 0 && prevPlayerBottom <= e.y + e.h * 0.62;

        if (isStomp) {
          p.vy = p.jumpHeld
            ? STOMP_HIGH_BOUNCE_VELOCITY
            : STOMP_BOUNCE_VELOCITY;
          const pts =
            SCORE_STOMP_BASE * Math.pow(2, Math.min(3, p.stompCombo));
          p.stompCombo += 1;
          this.addScore(pts);
          this.spawnFloatingText(e.x + e.w / 2, e.y, `+${pts}`, '#ffffff');
          retroAudio.playStomp();
          this.spawnSparkles(e.x + e.w / 2, e.y + e.h / 2, '#fde68a', 6);

          if (e.type === 'shellback') {
            if (e.shellState === 'walk') {
              e.shellState = 'shell_idle';
              e.h = 22;
              e.y += 8;
              e.vx = 0;
            } else if (e.shellState === 'shell_sliding') {
              e.shellState = 'shell_idle';
              e.vx = 0;
            }
          } else {
            e.squished = true;
            e.squishTimer = 0.35;
            e.vx = 0;
          }
        } else {
          this.damagePlayer();
        }
      }
    }
  }

  private bounceEnemyAtWall(e: Enemy): void {
    const topRow = Math.floor((e.y + 3) / TILE_SIZE);
    const bottomRow = Math.floor((e.y + e.h - 3) / TILE_SIZE);

    if (e.vx > 0) {
      const rightCol = Math.floor((e.x + e.w) / TILE_SIZE);
      for (let r = topRow; r <= bottomRow; r++) {
        if (isSolidTile(this.getTile(rightCol, r))) {
          e.x = rightCol * TILE_SIZE - e.w;
          e.facing = -1;
          e.vx = -Math.abs(e.vx);
          return;
        }
      }
    } else if (e.vx < 0) {
      const leftCol = Math.floor(e.x / TILE_SIZE);
      for (let r = topRow; r <= bottomRow; r++) {
        if (isSolidTile(this.getTile(leftCol, r))) {
          e.x = (leftCol + 1) * TILE_SIZE;
          e.facing = 1;
          e.vx = Math.abs(e.vx);
          return;
        }
      }
    }
  }

  private defeatEnemyByKnockout(e: Enemy): void {
    e.alive = false;
    this.addScore(SCORE_STOMP_BASE);
    this.spawnFloatingText(
      e.x + e.w / 2,
      e.y,
      `+${SCORE_STOMP_BASE}`,
      '#fde68a'
    );
    this.spawnSparkles(e.x + e.w / 2, e.y + e.h / 2, '#fb923c', 8);
    retroAudio.playKick();
  }

  private checkCoins(): void {
    for (const c of this.coins) {
      if (c.collected) continue;
      if (this.rectsOverlap(this.player, c)) {
        c.collected = true;
        this.addCoin(c.x + c.w / 2, c.y);
      }
    }
  }

  private addCoin(x: number, y: number): void {
    this.coinCount += 1;
    this.addScore(SCORE_COIN);
    retroAudio.playCoin();
    this.spawnSparkles(x, y, '#facc15', 6);
    this.spawnFloatingText(x, y - 6, `+${SCORE_COIN}`, '#fde047');

    if (this.coinCount % COINS_FOR_ONEUP === 0) {
      this.lives += 1;
      retroAudio.playOneUp();
      this.spawnFloatingText(x, y - 22, '1UP', '#34d399');
    }
  }

  private addScore(points: number): void {
    this.score += points;
  }

  private checkCheckpoint(): void {
    if (this.checkpoint.activated) return;
    const cpBox = {
      x: this.checkpoint.x,
      y: this.checkpoint.y - TILE_SIZE * 2,
      w: TILE_SIZE,
      h: TILE_SIZE * 2,
    };
    if (this.rectsOverlap(this.player, cpBox)) {
      this.checkpoint.activated = true;
      retroAudio.playCheckpoint();
      this.spawnFloatingText(
        this.checkpoint.x + 16,
        this.checkpoint.y - 68,
        'CHECKPOINT',
        '#34d399'
      );
      this.spawnSparkles(
        this.checkpoint.x + 16,
        this.checkpoint.y - 44,
        '#34d399',
        12
      );
      this.emitHud();
    }
  }

  private checkFlagpoleTrigger(): void {
    const p = this.player;
    if (
      p.x + p.w >= this.flagpole.x &&
      p.x <= this.flagpole.x + 16 &&
      p.y + p.h >= this.flagpole.topY
    ) {
      p.reachedFlag = true;
      p.vx = 0;
      p.vy = 0;
      p.x = this.flagpole.x - p.w + 8;

      const poleLen = this.flagpole.bottomY - this.flagpole.topY;
      const heightRatio = Math.max(
        0,
        Math.min(1, (this.flagpole.bottomY - (p.y + p.h)) / poleLen)
      );
      const flagBonus = Math.max(100, Math.round(heightRatio * 10) * 200);
      const timeBonus = Math.ceil(this.timeRemaining) * SCORE_TIME_MULTIPLIER;

      this.addScore(flagBonus + timeBonus);
      this.levelClearBonus = {
        flagBonus,
        timeBonus,
        totalLevelScore: this.score - this.levelScoreStart,
      };
      this.clearSequenceTimer = 0;

      this.spawnFloatingText(
        this.flagpole.x,
        p.y,
        `+${flagBonus}`,
        '#fef08a'
      );
      retroAudio.playFlagpole();
    }
  }

  private updateFlagSequence(dt: number): void {
    const p = this.player;
    const groundTop = this.flagpole.bottomY;

    if (!p.flagSlideDone) {
      const targetPlayerY = groundTop - p.h;
      const slideSpeed = 220;
      p.y = Math.min(targetPlayerY, p.y + slideSpeed * dt);
      this.flagpole.flagY = Math.min(
        groundTop - 36,
        this.flagpole.flagY + slideSpeed * dt
      );

      if (p.y >= targetPlayerY - 1) {
        p.y = targetPlayerY;
        p.flagSlideDone = true;
        retroAudio.playLevelClear();
      }
    } else {
      this.clearSequenceTimer += dt;
      const doorX = this.flagpole.castleX + 44;
      if (p.x < doorX) {
        p.facing = 1;
        p.x += 120 * dt;
        p.walkTimer += dt;
        if (p.walkTimer >= 0.1) {
          p.walkTimer = 0;
          p.walkFrame = (p.walkFrame + 1) % 3;
        }
      }
      if (this.clearSequenceTimer >= 1.7) {
        this.gameState = 'LEVEL_CLEAR';
        this.callbacks.onLevelCompleted(
          this.currentLevelIndex,
          this.score,
          Math.ceil(this.timeRemaining)
        );
        this.emitHud();
      }
    }
  }

  private updateCamera(dt: number): void {
    const levelW = this.level.cols * TILE_SIZE;
    const levelH = this.level.rows * TILE_SIZE;

    const lookAhead = this.player.facing * 48;
    const targetX = Math.max(
      0,
      Math.min(
        levelW - VIEWPORT_WIDTH,
        this.player.x + lookAhead - VIEWPORT_WIDTH * 0.38
      )
    );
    const targetY = Math.max(
      0,
      Math.min(
        levelH - VIEWPORT_HEIGHT,
        this.player.y - VIEWPORT_HEIGHT * 0.55
      )
    );

    const smoothX = 1 - Math.exp(-8.5 * dt);
    const smoothY = 1 - Math.exp(-6.5 * dt);

    this.cameraX += (targetX - this.cameraX) * smoothX;
    this.cameraY += (targetY - this.cameraY) * smoothY;
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - 2,
        vx: (Math.random() - 0.5) * 80,
        vy: -20 - Math.random() * 45,
        size: 4 + Math.random() * 3,
        color: '#e2e8f0',
        life: 0,
        maxLife: 0.25 + Math.random() * 0.15,
        gravity: false,
      });
    }
  }

  private spawnSparkles(
    x: number,
    y: number,
    color: string,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 40,
        size: 4 + Math.random() * 3,
        color,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
        gravity: true,
      });
    }
  }

  private spawnBrickShards(x: number, y: number): void {
    const shards = [
      { vx: -95, vy: -290 },
      { vx: 95, vy: -290 },
      { vx: -65, vy: -190 },
      { vx: 65, vy: -190 },
    ];
    for (const s of shards) {
      this.particles.push({
        x,
        y,
        vx: s.vx,
        vy: s.vy,
        size: 10,
        color:
          this.level.theme === 'cavern'
            ? '#38bdf8'
            : this.level.theme === 'castle'
            ? '#64748b'
            : '#c2410c',
        life: 0,
        maxLife: 0.9,
        gravity: true,
        rotation: 0,
        vRot: (Math.random() > 0.5 ? 1 : -1) * 10,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (pt.gravity) {
        pt.vy += GRAVITY * 0.75 * dt;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.rotation !== undefined && pt.vRot !== undefined) {
        pt.rotation += pt.vRot * dt;
      }
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string
  ): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -48,
      text,
      color,
      life: 0,
      maxLife: 0.85,
    });
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      ft.y += ft.vy * dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private rectsOverlap(
    a: { x: number; y: number; w: number; h: number },
    b: { x: number; y: number; w: number; h: number }
  ): boolean {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }
}
