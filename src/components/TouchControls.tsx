import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  RotateCcw,
} from 'lucide-react';

interface TouchControlsProps {
  layout: 'portrait' | 'landscape';
  onLeftChange: (pressed: boolean) => void;
  onRightChange: (pressed: boolean) => void;
  onJumpChange: (pressed: boolean) => void;
  onPause: () => void;
  onRestart: () => void;
}

export function TouchControls({
  layout,
  onLeftChange,
  onRightChange,
  onJumpChange,
  onPause,
  onRestart,
}: TouchControlsProps) {
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const dpadPointersRef = useRef<Map<number, 'left' | 'right'>>(new Map());
  const jumpPointersRef = useRef<Set<number>>(new Set());

  const [activeDir, setActiveDir] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const [activeJump, setActiveJump] = useState(false);

  const syncDpad = useCallback(() => {
    let left = false;
    let right = false;
    for (const dir of dpadPointersRef.current.values()) {
      if (dir === 'left') left = true;
      if (dir === 'right') right = true;
    }
    setActiveDir({ left, right });
    onLeftChange(left);
    onRightChange(right);
  }, [onLeftChange, onRightChange]);

  const syncJump = useCallback(() => {
    const down = jumpPointersRef.current.size > 0;
    setActiveJump(down);
    onJumpChange(down);
  }, [onJumpChange]);

  const resolveDpadDir = (clientX: number): 'left' | 'right' => {
    const el = dpadRef.current;
    if (!el) return 'left';
    const rect = el.getBoundingClientRect();
    return clientX < rect.left + rect.width / 2 ? 'left' : 'right';
  };

  // Clear all pointers on unmount or window blur/hide to prevent stuck keys
  useEffect(() => {
    const clearAll = () => {
      if (dpadPointersRef.current.size > 0) {
        dpadPointersRef.current.clear();
        syncDpad();
      }
      if (jumpPointersRef.current.size > 0) {
        jumpPointersRef.current.clear();
        syncJump();
      }
    };

    const onVisChange = () => {
      if (document.hidden) clearAll();
    };

    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', onVisChange);
      clearAll();
    };
  }, [syncDpad, syncJump]);

  const handleDpadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture error if synthetic event
    }
    dpadPointersRef.current.set(e.pointerId, resolveDpadDir(e.clientX));
    syncDpad();
  };

  const handleDpadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dpadPointersRef.current.has(e.pointerId)) return;
    const el = dpadRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const margin = 44;
      if (
        e.clientX < rect.left - margin ||
        e.clientX > rect.right + margin ||
        e.clientY < rect.top - margin ||
        e.clientY > rect.bottom + margin
      ) {
        dpadPointersRef.current.delete(e.pointerId);
        syncDpad();
        return;
      }
    }
    const nextDir = resolveDpadDir(e.clientX);
    if (dpadPointersRef.current.get(e.pointerId) !== nextDir) {
      dpadPointersRef.current.set(e.pointerId, nextDir);
      syncDpad();
    }
  };

  const handleDpadPointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dpadPointersRef.current.delete(e.pointerId)) {
      syncDpad();
    }
  };

  const handleJumpPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture error
    }
    jumpPointersRef.current.add(e.pointerId);
    syncJump();
  };

  const handleJumpPointerRelease = (
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (jumpPointersRef.current.delete(e.pointerId)) {
      syncJump();
    }
  };

  const dpadElement = (
    <div
      ref={dpadRef}
      onPointerDown={handleDpadPointerDown}
      onPointerMove={handleDpadPointerMove}
      onPointerUp={handleDpadPointerRelease}
      onPointerCancel={handleDpadPointerRelease}
      onLostPointerCapture={handleDpadPointerRelease}
      onContextMenu={(e) => e.preventDefault()}
      className="flex items-center gap-2 touch-none select-none"
      role="group"
      aria-label="Directional movement controls"
    >
      <div
        className={`w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-xl border flex items-center justify-center transition-colors ${
          activeDir.left
            ? 'bg-amber-500 border-amber-300 text-slate-950 scale-[0.97]'
            : 'bg-slate-800/95 border-slate-700 text-slate-100'
        }`}
        aria-label="Move Left"
      >
        <ArrowLeft className="w-7 h-7 pointer-events-none" />
      </div>

      <div
        className={`w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-xl border flex items-center justify-center transition-colors ${
          activeDir.right
            ? 'bg-amber-500 border-amber-300 text-slate-950 scale-[0.97]'
            : 'bg-slate-800/95 border-slate-700 text-slate-100'
        }`}
        aria-label="Move Right"
      >
        <ArrowRight className="w-7 h-7 pointer-events-none" />
      </div>
    </div>
  );

  const jumpElement = (
    <button
      type="button"
      onPointerDown={handleJumpPointerDown}
      onPointerUp={handleJumpPointerRelease}
      onPointerCancel={handleJumpPointerRelease}
      onLostPointerCapture={handleJumpPointerRelease}
      onPointerLeave={(e) => {
        // Only clear on leave if pointer capture is unavailable (e.g., mouse)
        if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          handleJumpPointerRelease(e);
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`w-20 h-16 sm:w-24 sm:h-[70px] rounded-xl border font-semibold text-xs inline-flex flex-col items-center justify-center gap-0.5 transition-colors touch-none select-none ${
        activeJump
          ? 'bg-rose-400 border-rose-200 text-slate-950 scale-[0.97]'
          : 'bg-rose-600 border-rose-500 text-white'
      }`}
      aria-label="Jump"
    >
      <ArrowUp className="w-6 h-6 pointer-events-none" />
      <span className="pointer-events-none">Jump</span>
    </button>
  );

  if (layout === 'landscape') {
    return (
      <>
        {/* Bottom-left corner thumb D-pad */}
        <div className="order-1 flex flex-col justify-end p-2 shrink-0 select-none touch-none bg-slate-950">
          {dpadElement}
        </div>

        {/* Bottom-right corner Jump + Pause/Restart */}
        <div className="order-3 flex flex-col items-end justify-between p-2 shrink-0 select-none touch-none gap-2 bg-slate-950">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRestart}
              className="w-10 h-10 rounded-lg bg-slate-800/95 active:bg-slate-600 border border-slate-700 text-slate-200 flex items-center justify-center"
              aria-label="Restart Level"
              title="Restart Level"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPause}
              className="w-10 h-10 rounded-lg bg-slate-800/95 active:bg-slate-600 border border-slate-700 text-slate-200 flex items-center justify-center"
              aria-label="Pause Game"
              title="Pause Game"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
          {jumpElement}
        </div>
      </>
    );
  }

  // Portrait thumb deck cleanly below playfield
  return (
    <div
      className="w-full bg-slate-900 border-t border-slate-800 px-3 py-3 flex items-center justify-between gap-2 select-none touch-none shrink-0"
      aria-label="On-screen game controls"
    >
      {dpadElement}

      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={onPause}
          className="h-10 px-3 rounded-lg bg-slate-800 active:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          aria-label="Pause Game"
        >
          <Pause className="w-3.5 h-3.5" />
          <span>Pause</span>
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="h-9 px-3 rounded-lg bg-slate-800/80 active:bg-slate-700 border border-slate-700/80 text-slate-300 text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap"
          aria-label="Restart Level"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Restart</span>
        </button>
      </div>

      {jumpElement}
    </div>
  );
}
