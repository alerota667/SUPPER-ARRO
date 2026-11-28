import {
  Gamepad2,
  Grid,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameHUDState } from '../game/types';

interface GameHUDProps {
  hud: GameHUDState;
  muted: boolean;
  showTouchControls: boolean;
  isCompactLandscape: boolean;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onTogglePause: () => void;
  onRestartLevel: () => void;
  onOpenLevelSelect: () => void;
}

export function GameHUD({
  hud,
  muted,
  showTouchControls,
  isCompactLandscape,
  onToggleMute,
  onToggleTouchControls,
  onTogglePause,
  onRestartLevel,
  onOpenLevelSelect,
}: GameHUDProps) {
  const isPlayable = hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED';
  const lowTime = hud.timeRemaining <= 40 && hud.gameState === 'PLAYING';

  return (
    <header
      className={`w-full bg-slate-900 border-b border-slate-800 px-2.5 sm:px-4 shrink-0 ${
        isCompactLandscape ? 'py-1' : 'py-2 sm:py-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        {/* Brand & Active World */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="font-arcade text-[11px] sm:text-sm text-amber-400 tracking-tight whitespace-nowrap shrink-0">
            SUPER PIXA
          </span>
          <span
            className="hidden sm:inline-block text-slate-600"
            aria-hidden="true"
          >
            |
          </span>
          <span className="text-xs sm:text-sm font-medium text-slate-300 truncate">
            <span className="sm:hidden">W{hud.worldCode}</span>
            <span className="hidden sm:inline">
              World {hud.worldCode} · {hud.levelName}
            </span>
          </span>
        </div>

        {/* Action Controls (kept accessible in row 1 on narrow screens) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 sm:order-3">
          <button
            type="button"
            onClick={onOpenLevelSelect}
            className="h-9 min-w-9 px-2.5 sm:px-3 rounded-md bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            title="Select World"
            aria-label="Select World"
          >
            <Grid className="w-4 h-4" />
            <span className="hidden md:inline">Worlds</span>
          </button>

          {isPlayable && (
            <>
              <button
                type="button"
                onClick={onRestartLevel}
                className="h-9 min-w-9 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 text-xs font-medium inline-flex items-center justify-center transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
                title="Restart Level (R)"
                aria-label="Restart Level"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                className="h-9 min-w-9 px-2.5 sm:px-3 rounded-md bg-amber-500 hover:bg-amber-400 active:bg-amber-300 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
                title="Pause / Resume (P or Esc)"
                aria-label={hud.gameState === 'PAUSED' ? 'Resume' : 'Pause'}
              >
                {hud.gameState === 'PAUSED' ? (
                  <>
                    <Play className="w-4 h-4" />
                    <span className="hidden sm:inline">Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4" />
                    <span className="hidden sm:inline">Pause</span>
                  </>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleTouchControls}
            className={`h-9 min-w-9 px-2.5 rounded-md text-xs font-medium inline-flex items-center justify-center transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
              showTouchControls
                ? 'bg-sky-600 text-white hover:bg-sky-500'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
            title="Toggle On-Screen Controls"
            aria-label="Toggle On-Screen Controls"
            aria-pressed={showTouchControls}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="h-9 min-w-9 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 text-xs font-medium inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            title={muted ? 'Unmute Sound' : 'Mute Sound'}
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
        </div>

        {/* Tabular Telemetry */}
        <div className="w-full sm:w-auto sm:order-2 flex items-center justify-between sm:justify-center gap-3 sm:gap-5 text-xs sm:text-sm font-mono-nums border-t border-slate-800/80 pt-1 sm:border-t-0 sm:pt-0">
          <div className="flex items-baseline gap-1 whitespace-nowrap shrink-0">
            <span className="text-slate-400 text-[11px] sm:text-xs">Score</span>
            <span className="font-bold text-white">
              {String(hud.score).padStart(6, '0')}
            </span>
          </div>
          <div className="flex items-baseline gap-1 whitespace-nowrap shrink-0">
            <span className="text-amber-400 text-[11px] sm:text-xs">Coins</span>
            <span className="font-bold text-amber-300">
              {String(hud.coins).padStart(2, '0')}
            </span>
          </div>
          <div className="flex items-baseline gap-1 whitespace-nowrap shrink-0">
            <span className="text-slate-400 text-[11px] sm:text-xs">Lives</span>
            <span className="font-bold text-emerald-400">{hud.lives}</span>
          </div>
          <div className="flex items-baseline gap-1 whitespace-nowrap shrink-0">
            <span className="text-slate-400 text-[11px] sm:text-xs">Time</span>
            <span
              className={`font-bold ${
                lowTime ? 'text-rose-400' : 'text-slate-100'
              }`}
            >
              {String(hud.timeRemaining).padStart(3, '0')}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
