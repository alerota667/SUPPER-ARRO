import { Check, Flag, Play, RotateCcw, Trophy } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { GameHUDState, LevelProgress, WorldTheme } from '../game/types';

interface GameOverlaysProps {
  hud: GameHUDState;
  progress: Record<number, LevelProgress>;
  onStartGame: (levelIndex: number) => void;
  onOpenLevelSelect: () => void;
  onResume: () => void;
  onRestartLevel: () => void;
  onRetryGameOver: () => void;
  onNextLevel: () => void;
  onBackToTitle: () => void;
}

const THEME_ACCENTS: Record<WorldTheme, string> = {
  plains: 'from-sky-600/30 to-emerald-600/30 border-emerald-500/40',
  cavern: 'from-indigo-900/60 to-sky-900/40 border-sky-500/40',
  sky: 'from-sky-500/30 to-amber-500/30 border-amber-400/40',
  castle: 'from-rose-950/70 to-orange-900/40 border-rose-500/40',
};

export function GameOverlays({
  hud,
  progress,
  onStartGame,
  onOpenLevelSelect,
  onResume,
  onRestartLevel,
  onRetryGameOver,
  onNextLevel,
  onBackToTitle,
}: GameOverlaysProps) {
  if (hud.gameState === 'PLAYING') return null;

  if (hud.gameState === 'TITLE') {
    return (
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        <div className="w-full max-w-lg max-h-full overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl p-4 sm:p-7 text-center shadow-2xl">
          <p className="text-[11px] sm:text-xs font-medium text-amber-400 tracking-wide mb-1.5">
            Four-World Retro Platformer
          </p>
          <h1 className="font-arcade text-sm sm:text-2xl text-white leading-relaxed mb-2 sm:mb-3">
            SUPER PIXA ADVENTURE
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4 sm:mb-6">
            Dash across sunny plains, brick caverns, sky bridges, and the lava
            citadel. Stomp enemies, smash bricks, grab Super Mushrooms, and
            reach every flagpole.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-4 sm:mb-6">
            <button
              type="button"
              onClick={() => onStartGame(0)}
              className="min-h-11 px-5 sm:px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-300 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Adventure</span>
            </button>
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="min-h-11 px-4 sm:px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-600 border border-slate-600 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Select World
            </button>
          </div>

          <div className="border-t border-slate-800 pt-3 text-[11px] sm:text-xs text-slate-400 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span>Move: A / D or Left / Right</span>
            <span aria-hidden="true">·</span>
            <span>Jump: W / Up / Space</span>
            <span aria-hidden="true">·</span>
            <span>Touch: Thumb Pad</span>
          </div>
        </div>
      </div>
    );
  }

  if (hud.gameState === 'LEVEL_SELECT') {
    return (
      <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        <div className="w-full max-w-2xl max-h-full overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl p-4 sm:p-6 shadow-2xl">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-arcade text-sm sm:text-lg text-white">
                SELECT WORLD
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Choose any stage to jump straight into the action
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToTitle}
              className="min-h-10 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium whitespace-nowrap shrink-0"
            >
              Back
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LEVELS.map((lvl, idx) => {
              const stat = progress[idx];
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => onStartGame(idx)}
                  className={`text-left rounded-lg border bg-gradient-to-br p-3.5 sm:p-4 transition-transform hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    THEME_ACCENTS[lvl.theme]
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-arcade text-[11px] sm:text-xs text-amber-300">
                      WORLD {lvl.worldCode}
                    </span>
                    {stat?.completed && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
                        <Check className="w-3.5 h-3.5" />
                        Cleared
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-white mb-1">
                    {lvl.name}
                  </h3>
                  <p className="text-xs text-slate-300 line-clamp-2 mb-2.5">
                    {lvl.subtitle}
                  </p>
                  <div className="flex items-center justify-between text-xs font-mono-nums text-slate-300 border-t border-white/10 pt-2">
                    <span>
                      Best:{' '}
                      {stat?.bestScore
                        ? String(stat.bestScore).padStart(6, '0')
                        : '000000'}
                    </span>
                    <span className="text-amber-300 font-sans font-medium">
                      Play Stage
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (hud.gameState === 'PAUSED') {
    return (
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
        <div className="w-full max-w-sm max-h-full overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl p-5 sm:p-6 text-center shadow-2xl">
          <h2 className="font-arcade text-base sm:text-lg text-amber-400 mb-1.5">
            PAUSED
          </h2>
          <p className="text-xs text-slate-400 mb-4 sm:mb-5">
            World {hud.worldCode} · {hud.levelName}
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="w-full min-h-11 py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 active:bg-amber-300 text-slate-950 font-semibold text-sm transition-colors"
            >
              Resume Game
            </button>
            <button
              type="button"
              onClick={onRestartLevel}
              className="w-full min-h-11 py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors"
            >
              Restart World
            </button>
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="w-full min-h-11 py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors"
            >
              Select World
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full min-h-10 py-2 px-4 rounded-lg bg-slate-800/70 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-colors"
            >
              Title Screen
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.gameState === 'LEVEL_CLEAR') {
    const isFinalLevel = hud.currentLevelIndex >= LEVELS.length - 1;
    return (
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
        <div className="w-full max-w-md max-h-full overflow-y-auto bg-slate-900 border border-emerald-500/40 rounded-xl p-5 sm:p-6 text-center shadow-2xl">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto mb-2.5">
            <Flag className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <h2 className="font-arcade text-sm sm:text-lg text-emerald-400 mb-1">
            WORLD {hud.worldCode} CLEAR
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mb-4">
            {hud.levelName} Complete
          </p>

          {hud.levelClearBonus && (
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 mb-4 space-y-1.5 text-xs sm:text-sm font-mono-nums">
              <div className="flex justify-between text-slate-300">
                <span>Flagpole Bonus</span>
                <span className="text-amber-300 font-bold">
                  +{hud.levelClearBonus.flagBonus}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Time Bonus</span>
                <span className="text-amber-300 font-bold">
                  +{hud.levelClearBonus.timeBonus}
                </span>
              </div>
              <div className="flex justify-between text-white border-t border-slate-800 pt-1.5 font-bold">
                <span>Total Score</span>
                <span>{String(hud.score).padStart(6, '0')}</span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onNextLevel}
              className="min-h-11 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isFinalLevel ? 'Claim Victory' : 'Next World'}</span>
            </button>
            <button
              type="button"
              onClick={onRestartLevel}
              className="min-h-11 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Replay
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.gameState === 'GAME_OVER') {
    return (
      <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
        <div className="w-full max-w-sm max-h-full overflow-y-auto bg-slate-900 border border-rose-500/40 rounded-xl p-5 sm:p-6 text-center shadow-2xl">
          <h2 className="font-arcade text-base sm:text-lg text-rose-400 mb-2">
            GAME OVER
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mb-1.5">
            Out of lives in World {hud.worldCode}
          </p>
          <p className="text-xs font-mono-nums text-slate-400 mb-4 sm:mb-5">
            Score: {String(hud.score).padStart(6, '0')} · Coins: {hud.coins}
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onRetryGameOver}
              className="w-full min-h-11 py-2.5 px-4 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry World {hud.worldCode}</span>
            </button>
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="w-full min-h-11 py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors"
            >
              Select World
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full min-h-10 py-2 px-4 rounded-lg bg-slate-800/70 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-colors"
            >
              Title Screen
            </button>
          </div>
        </div>
      </div>
    );
  }

  // VICTORY
  return (
    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-md max-h-full overflow-y-auto bg-slate-900 border border-amber-400/50 rounded-xl p-5 sm:p-7 text-center shadow-2xl">
        <div className="w-12 h-12 rounded-full bg-amber-400/15 text-amber-400 flex items-center justify-center mx-auto mb-2.5">
          <Trophy className="w-6 h-6" />
        </div>
        <h2 className="font-arcade text-sm sm:text-lg text-amber-400 mb-2">
          ADVENTURE COMPLETE
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 mb-4">
          You conquered all four worlds of Super Pixa Adventure and raised the
          Royal Banner!
        </p>

        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 mb-5 space-y-1.5 text-xs sm:text-sm font-mono-nums">
          <div className="flex justify-between text-slate-300">
            <span>Final Score</span>
            <span className="text-amber-300 font-bold">
              {String(hud.score).padStart(6, '0')}
            </span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Coins Collected</span>
            <span className="text-amber-300 font-bold">{hud.coins}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Remaining Lives</span>
            <span className="text-emerald-400 font-bold">{hud.lives}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => onStartGame(0)}
            className="min-h-11 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={onOpenLevelSelect}
            className="min-h-11 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
          >
            Select World
          </button>
        </div>
      </div>
    </div>
  );
}
