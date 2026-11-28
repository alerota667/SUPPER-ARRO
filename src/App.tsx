import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameOverlays } from './components/GameOverlays';
import { TouchControls } from './components/TouchControls';
import { retroAudio } from './game/audio';
import {
  DEFAULT_LIVES,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
} from './game/constants';
import { GameEngine } from './game/engine';
import { LEVELS } from './game/levels';
import { renderGame } from './game/renderer';
import { GameHUDState, InputState, LevelProgress } from './game/types';

const PROGRESS_STORAGE_KEY = 'super_pixa_progress_v1';

function loadSavedProgress(): Record<number, LevelProgress> {
  const initial: Record<number, LevelProgress> = {};
  LEVELS.forEach((_, idx) => {
    initial[idx] = {
      unlocked: true,
      completed: false,
      bestScore: 0,
      bestTimeRemaining: 0,
    };
  });
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Record<number, LevelProgress>;
    for (const key of Object.keys(parsed)) {
      const idx = Number(key);
      if (initial[idx]) {
        initial[idx] = { ...initial[idx], ...parsed[idx], unlocked: true };
      }
    }
  } catch {
    // Ignore invalid storage
  }
  return initial;
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth < 768
  );
}

function detectCompactLandscape(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth > window.innerHeight && window.innerHeight <= 540;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [progress, setProgress] = useState<Record<number, LevelProgress>>(() =>
    loadSavedProgress()
  );
  const [muted, setMuted] = useState<boolean>(() => retroAudio.isMuted());
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() =>
    detectTouchDevice()
  );
  const [isCompactLandscape, setIsCompactLandscape] = useState<boolean>(() =>
    detectCompactLandscape()
  );

  const [hud, setHud] = useState<GameHUDState>({
    gameState: 'TITLE',
    currentLevelIndex: 0,
    worldCode: LEVELS[0].worldCode,
    levelName: LEVELS[0].name,
    theme: LEVELS[0].theme,
    score: 0,
    coins: 0,
    lives: DEFAULT_LIVES,
    timeRemaining: LEVELS[0].timeLimit,
    isSuper: false,
    checkpointReached: false,
    levelClearBonus: null,
  });

  // Track raw key & touch states
  const keyStateRef = useRef({
    left: false,
    right: false,
    jump: false,
  });
  const touchStateRef = useRef({
    left: false,
    right: false,
    jump: false,
  });
  const prevJumpDownRef = useRef(false);

  const resetInputs = useCallback(() => {
    keyStateRef.current = { left: false, right: false, jump: false };
    touchStateRef.current = { left: false, right: false, jump: false };
    prevJumpDownRef.current = false;
  }, []);

  const handleLevelCompleted = useCallback(
    (levelIndex: number, score: number, timeRemaining: number) => {
      setProgress((prev) => {
        const cur = prev[levelIndex] ?? {
          unlocked: true,
          completed: false,
          bestScore: 0,
          bestTimeRemaining: 0,
        };
        const updated: Record<number, LevelProgress> = {
          ...prev,
          [levelIndex]: {
            unlocked: true,
            completed: true,
            bestScore: Math.max(cur.bestScore, score),
            bestTimeRemaining: Math.max(cur.bestTimeRemaining, timeRemaining),
          },
        };
        try {
          localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage error
        }
        return updated;
      });
    },
    []
  );

  // Initialize engine once
  if (!engineRef.current) {
    engineRef.current = new GameEngine({
      onHudUpdate: (nextHud) => setHud(nextHud),
      onLevelCompleted: handleLevelCompleted,
    });
  }

  // Track responsive orientation & viewport changes
  useEffect(() => {
    const updateLayout = () => {
      setIsCompactLandscape(detectCompactLandscape());
    };
    window.addEventListener('resize', updateLayout);
    window.addEventListener('orientationchange', updateLayout);
    return () => {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('orientationchange', updateLayout);
    };
  }, []);

  // Unlock Web Audio API on first user gesture
  useEffect(() => {
    const unlockAudio = () => {
      retroAudio.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Clear touch inputs whenever leaving active gameplay
  useEffect(() => {
    if (hud.gameState !== 'PLAYING') {
      touchStateRef.current = { left: false, right: false, jump: false };
    }
  }, [hud.gameState]);

  const handleStartGame = useCallback(
    (levelIndex: number) => {
      retroAudio.unlock();
      resetInputs();
      engineRef.current?.startNewGame(levelIndex);
    },
    [resetInputs]
  );

  const handleTogglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.gameState === 'PLAYING') {
      resetInputs();
      engine.setGameState('PAUSED');
    } else if (engine.gameState === 'PAUSED') {
      resetInputs();
      engine.setGameState('PLAYING');
    }
  }, [resetInputs]);

  const handleRestartLevel = useCallback(() => {
    retroAudio.unlock();
    resetInputs();
    engineRef.current?.restartCurrentLevel();
  }, [resetInputs]);

  const handleRetryGameOver = useCallback(() => {
    retroAudio.unlock();
    resetInputs();
    engineRef.current?.retryAfterGameOver();
  }, [resetInputs]);

  const handleNextLevel = useCallback(() => {
    retroAudio.unlock();
    resetInputs();
    engineRef.current?.advanceToNextLevel();
  }, [resetInputs]);

  const handleOpenLevelSelect = useCallback(() => {
    resetInputs();
    engineRef.current?.setGameState('LEVEL_SELECT');
  }, [resetInputs]);

  const handleBackToTitle = useCallback(() => {
    resetInputs();
    engineRef.current?.loadLevel(0, false, false);
    engineRef.current?.setGameState('TITLE');
  }, [resetInputs]);

  const handleToggleMute = useCallback(() => {
    setMuted(retroAudio.toggleMute());
  }, []);

  const handleLeftTouch = useCallback((pressed: boolean) => {
    touchStateRef.current.left = pressed;
  }, []);

  const handleRightTouch = useCallback((pressed: boolean) => {
    touchStateRef.current.right = pressed;
  }, []);

  const handleJumpTouch = useCallback((pressed: boolean) => {
    touchStateRef.current.jump = pressed;
  }, []);

  // Keyboard listeners + blur/visibility safety
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const engine = engineRef.current;
      if (!engine) return;

      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (code === 'ArrowLeft' || code === 'KeyA') {
        keyStateRef.current.left = true;
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        keyStateRef.current.right = true;
      } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        keyStateRef.current.jump = true;
      }

      if (e.repeat) return;

      if (code === 'KeyP' || code === 'Escape') {
        if (engine.gameState === 'PLAYING') {
          resetInputs();
          engine.setGameState('PAUSED');
        } else if (engine.gameState === 'PAUSED') {
          resetInputs();
          engine.setGameState('PLAYING');
        }
      } else if (code === 'KeyR') {
        if (
          engine.gameState === 'PLAYING' ||
          engine.gameState === 'PAUSED'
        ) {
          handleRestartLevel();
        }
      } else if (
        code === 'Enter' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        if (engine.gameState === 'TITLE') {
          handleStartGame(0);
        } else if (engine.gameState === 'LEVEL_CLEAR') {
          handleNextLevel();
        } else if (engine.gameState === 'GAME_OVER') {
          handleRetryGameOver();
        } else if (engine.gameState === 'PAUSED') {
          resetInputs();
          engine.setGameState('PLAYING');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') {
        keyStateRef.current.left = false;
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        keyStateRef.current.right = false;
      } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        keyStateRef.current.jump = false;
      }
    };

    const onFocusLost = () => {
      resetInputs();
      if (engineRef.current?.gameState === 'PLAYING') {
        engineRef.current.setGameState('PAUSED');
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        onFocusLost();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onFocusLost);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onFocusLost);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    handleNextLevel,
    handleRestartLevel,
    handleRetryGameOver,
    handleStartGame,
    resetInputs,
  ]);

  // Main requestAnimationFrame loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const engine = engineRef.current;
      const canvas = canvasRef.current;

      if (engine && canvas) {
        const jumpDown =
          keyStateRef.current.jump || touchStateRef.current.jump;
        const jumpPressedThisFrame = jumpDown && !prevJumpDownRef.current;
        const jumpReleasedThisFrame = !jumpDown && prevJumpDownRef.current;
        prevJumpDownRef.current = jumpDown;

        const input: InputState = {
          left: keyStateRef.current.left || touchStateRef.current.left,
          right: keyStateRef.current.right || touchStateRef.current.right,
          jump: jumpDown,
          jumpPressedThisFrame,
          jumpReleasedThisFrame,
        };

        engine.update(rawDt, input);

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          renderGame(ctx, engine);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const showLandscapeTouchDock =
    showTouchControls && isCompactLandscape && hud.gameState === 'PLAYING';
  const showPortraitTouchDock =
    showTouchControls && !isCompactLandscape && hud.gameState === 'PLAYING';

  return (
    <div className="h-[100dvh] w-full game-shell bg-slate-950 text-slate-100 flex flex-col items-center justify-center sm:p-4 lg:p-6 overflow-hidden select-none">
      <div className="w-full h-full sm:h-auto sm:max-h-full max-w-5xl bg-slate-900 sm:border sm:border-slate-800 sm:rounded-xl overflow-hidden shadow-2xl flex flex-col">
        <GameHUD
          hud={hud}
          muted={muted}
          showTouchControls={showTouchControls}
          isCompactLandscape={isCompactLandscape}
          onToggleMute={handleToggleMute}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onTogglePause={handleTogglePause}
          onRestartLevel={handleRestartLevel}
          onOpenLevelSelect={handleOpenLevelSelect}
        />

        {/* Stage Row (flanked by controls in landscape mobile, full width otherwise) */}
        <div
          className={`flex-1 min-h-0 w-full bg-slate-950 flex ${
            showLandscapeTouchDock
              ? 'flex-row items-stretch justify-between'
              : 'flex-col items-center justify-center'
          }`}
        >
          {showLandscapeTouchDock && (
            <TouchControls
              layout="landscape"
              onLeftChange={handleLeftTouch}
              onRightChange={handleRightTouch}
              onJumpChange={handleJumpTouch}
              onPause={handleTogglePause}
              onRestart={handleRestartLevel}
            />
          )}

          {/* Responsive Aspect-Locked Game Viewport */}
          <div
            className={`relative flex items-center justify-center overflow-hidden bg-slate-950 touch-none ${
              showLandscapeTouchDock
                ? 'order-2 flex-1 min-w-0 min-h-0 h-full'
                : 'w-full flex-1 min-h-0 sm:flex-none sm:aspect-[5/3]'
            }`}
          >
            <canvas
              ref={canvasRef}
              width={VIEWPORT_WIDTH}
              height={VIEWPORT_HEIGHT}
              className="max-w-full max-h-full w-auto h-auto aspect-[5/3] object-contain pixel-canvas block"
            />

            <GameOverlays
              hud={hud}
              progress={progress}
              onStartGame={handleStartGame}
              onOpenLevelSelect={handleOpenLevelSelect}
              onResume={handleTogglePause}
              onRestartLevel={handleRestartLevel}
              onRetryGameOver={handleRetryGameOver}
              onNextLevel={handleNextLevel}
              onBackToTitle={handleBackToTitle}
            />
          </div>
        </div>

        {/* Portrait Touch Controls */}
        {showPortraitTouchDock && (
          <TouchControls
            layout="portrait"
            onLeftChange={handleLeftTouch}
            onRightChange={handleRightTouch}
            onJumpChange={handleJumpTouch}
            onPause={handleTogglePause}
            onRestart={handleRestartLevel}
          />
        )}

        {/* Quiet Footer Hint (hidden on compact landscape & mobile play to maximize stage height) */}
        <footer
          className={`bg-slate-900 border-t border-slate-800 px-4 py-2 items-center justify-between gap-2 text-xs text-slate-400 shrink-0 ${
            isCompactLandscape ? 'hidden' : 'hidden sm:flex'
          }`}
        >
          <span>
            {hud.isSuper ? 'Super State Active' : 'Small State'}
            {hud.checkpointReached ? ' · Checkpoint Saved' : ''}
          </span>
          <span>
            Move: Arrows / WASD · Jump: Space (Hold for higher jump) · Pause: P
          </span>
        </footer>
      </div>
    </div>
  );
}
