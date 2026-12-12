import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Heart,
  Home,
  Pause,
  Play,
  RotateCw,
  RotateCcw,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameCanvas, GameCanvasHandle } from './components/GameCanvas';
import { gameAudio } from './game/audio';
import { LEVELS } from './game/levels';
import { GamePhase, HudSnapshot } from './game/types';

export default function App() {
  const [selectedLevelIdx, setSelectedLevelIdx] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [runKey, setRunKey] = useState(1);
  const [muted, setMuted] = useState(false);
  const [clearedLevelIds, setClearedLevelIds] = useState<number[]>([]);
  const [bestScore, setBestScore] = useState(0);
  const [finalScore, setFinalScore] = useState(0);

  const canvasHandleRef = useRef<GameCanvasHandle | null>(null);
  const currentLevel = LEVELS[selectedLevelIdx];

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    health: 100,
    maxHealth: 100,
    progress: 0,
    inBossFight: false,
    bossName: currentLevel.bossName,
    bossHp: currentLevel.bossMaxHp,
    bossMaxHp: currentLevel.bossMaxHp,
    spinReady: true,
    isSpinning: false,
  });

  const openStageWithInstructions = useCallback((levelIdx: number) => {
    setSelectedLevelIdx(levelIdx);
    setRunKey((k) => k + 1);
    setPhase('INSTRUCTIONS');
  }, []);

  const beginGameplay = useCallback(() => {
    setPhase('PLAYING');
  }, []);

  const restartStage = useCallback(() => {
    setRunKey((k) => k + 1);
    setPhase('PLAYING');
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    gameAudio.muted = next;
    setMuted(next);
  };

  const handleVictory = useCallback(
    (score: number) => {
      setFinalScore(score);
      setBestScore((prev) => Math.max(prev, score));
      setClearedLevelIds((prev) =>
        prev.includes(currentLevel.id) ? prev : [...prev, currentLevel.id]
      );
      setPhase('VICTORY');
    },
    [currentLevel.id]
  );

  const handleGameOver = useCallback((score: number) => {
    setFinalScore(score);
    setBestScore((prev) => Math.max(prev, score));
    setPhase('GAME_OVER');
  }, []);

  useEffect(() => {
    if (phase !== 'INSTRUCTIONS') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        beginGameplay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, beginGameplay]);

  const hasNextStage = selectedLevelIdx < LEVELS.length - 1;
  const hpPercent = Math.max(0, Math.min(100, (hud.health / Math.max(1, hud.maxHealth)) * 100));

  return (
    <div className="relative w-full h-[100dvh] bg-slate-950 flex flex-col items-center justify-center overflow-hidden">
      {/* Responsive comic panel frame */}
      <div className="relative w-full h-full lg:max-w-6xl lg:max-h-[760px] lg:rounded-2xl overflow-hidden bg-slate-900 lg:border-[3px] lg:border-slate-950 lg:shadow-2xl">
        <GameCanvas
          ref={canvasHandleRef}
          level={currentLevel}
          phase={phase}
          runKey={runKey}
          onHudUpdate={setHud}
          onVictory={handleVictory}
          onGameOver={handleGameOver}
        />

        {/* ==================== TOP HUD ==================== */}
        {(phase === 'PLAYING' || phase === 'PAUSED') && (
          <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 px-3 py-2.5 sm:px-5 sm:py-3 flex items-start justify-between gap-3">
            <div className="pointer-events-auto flex flex-col gap-1.5 min-w-0 flex-1 max-w-md">
              <div className="flex items-center gap-3 bg-slate-950/85 backdrop-blur-sm border-2 border-slate-900 rounded-xl px-3 py-1.5 shadow-md">
                {/* Player HP Bar + Numeric Text */}
                <div
                  className="flex items-center gap-2 shrink-0"
                  aria-label={`Health: ${hud.health} of ${hud.maxHealth}`}
                >
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                  <div className="w-20 sm:w-28 h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        hpPercent > 50
                          ? 'bg-emerald-500'
                          : hpPercent > 25
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${hpPercent}%` }}
                    />
                  </div>
                  <span className="font-comic-mono text-xs font-bold text-slate-100">
                    {hud.health}/{hud.maxHealth}
                  </span>
                </div>

                <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
                  ·
                </span>

                <span
                  className={`hidden sm:inline font-comic-mono text-xs font-bold whitespace-nowrap ${
                    hud.isSpinning
                      ? 'text-amber-300'
                      : hud.spinReady
                      ? 'text-sky-300'
                      : 'text-slate-500'
                  }`}
                >
                  {hud.isSpinning ? 'SPINNING!' : hud.spinReady ? 'SHIFT / 2x: SPIN' : 'COOLING'}
                </span>
              </div>

              {/* Stage Progress or Boss HP Bar */}
              {hud.inBossFight ? (
                <div className="bg-slate-950/90 border-2 border-purple-500/80 rounded-xl px-3 py-1.5 shadow-lg">
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span className="font-comic-display text-sm text-emerald-400 tracking-wide flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
                      {hud.bossName}
                    </span>
                    <span className="font-comic-mono text-slate-200">
                      HP {hud.bossHp}/{hud.bossMaxHp}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-950">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-purple-500 transition-[width] duration-200"
                      style={{ width: `${(hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-slate-950/80 border-2 border-slate-900 rounded-xl px-3 py-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300 mb-1">
                    <span className="truncate">{currentLevel.title}</span>
                    <span className="font-comic-mono ml-2 shrink-0">
                      {Math.round(hud.progress * 100)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-[width] duration-150"
                      style={{ width: `${hud.progress * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2 shrink-0">
              <div className="bg-amber-400 text-slate-950 comic-panel-sm rounded-xl px-3 py-1.5 text-right">
                <div className="text-[10px] font-extrabold uppercase leading-none text-slate-800">
                  Score
                </div>
                <div className="font-comic-mono text-sm sm:text-base font-bold leading-tight">
                  {hud.score.toString().padStart(5, '0')}
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-950/90 text-slate-100 border-2 border-slate-800 hover:bg-slate-800 active:scale-95 transition-transform"
              >
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => setPhase(phase === 'PAUSED' ? 'PLAYING' : 'PAUSED')}
                aria-label={phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-950/90 text-slate-100 border-2 border-slate-800 hover:bg-slate-800 active:scale-95 transition-transform"
              >
                {phase === 'PAUSED' ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
              </button>
            </div>
          </header>
        )}

        {/* Mobile Thumb Spin Button */}
        {phase === 'PLAYING' && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              canvasHandleRef.current?.triggerSpin();
            }}
            className={`absolute bottom-4 right-4 z-20 min-h-[54px] px-4 rounded-2xl comic-btn flex items-center gap-2 font-comic-display text-lg font-bold whitespace-nowrap select-none ${
              hud.isSpinning
                ? 'bg-amber-400 text-slate-950'
                : hud.spinReady
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-slate-400 opacity-75'
            }`}
            aria-label="Spin in place (Shift)"
          >
            <RotateCw className={`w-5 h-5 ${hud.isSpinning ? 'animate-spin' : ''}`} />
            <span>Spin</span>
          </button>
        )}

        {/* ==================== TITLE MENU ==================== */}
        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 z-30 bg-slate-950/84 backdrop-blur-sm comic-halftone-dark overflow-y-auto p-4 sm:p-6 flex items-center justify-center">
            <div className="w-full max-w-3xl bg-amber-50 text-slate-900 comic-panel rounded-2xl p-5 sm:p-7 my-auto">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-20 rounded-xl bg-white border-2 border-slate-900 overflow-hidden shrink-0 flex items-center justify-center p-1">
                    <img
                      src="/assets/aistudio/miranha_43e9efc8.jpg"
                      alt="Chibi Spider-Man"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-rose-700 flex items-center gap-2">
                      <span>2D Comic Action</span>
                      {bestScore > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-comic-mono text-slate-800">
                            Best Score: {bestScore}
                          </span>
                        </>
                      )}
                    </div>
                    <h1 className="font-comic-display text-3xl sm:text-5xl font-bold text-slate-950 tracking-tight leading-none mt-1 text-balance">
                      Spider-Man: Urban Swing
                    </h1>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="min-h-[44px] px-3.5 rounded-xl bg-white text-slate-900 comic-btn flex items-center gap-2 text-xs font-bold whitespace-nowrap shrink-0"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{muted ? 'Sound Off' : 'Sound On'}</span>
                </button>
              </div>

              {/* Stage Selector */}
              <div className="mt-5">
                <h2 className="font-comic-display text-lg font-bold text-slate-900 mb-2">
                  Choose Stage & Villain
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {LEVELS.map((lvl, idx) => {
                    const isSelected = idx === selectedLevelIdx;
                    const isCleared = clearedLevelIds.includes(lvl.id);
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setSelectedLevelIdx(idx)}
                        className={`text-left rounded-xl p-3.5 border-2 transition-colors min-h-[82px] ${
                          isSelected
                            ? 'bg-rose-600 text-white border-slate-950 shadow-[3px_3px_0px_#0f172a]'
                            : 'bg-white text-slate-900 border-slate-900 hover:bg-amber-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-comic-display text-base font-bold leading-tight">
                            {lvl.title}
                          </span>
                          {isCleared && (
                            <Check
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-amber-300' : 'text-emerald-600'
                              }`}
                            />
                          )}
                        </div>
                        <p
                          className={`text-xs mt-1 leading-snug font-semibold ${
                            isSelected ? 'text-amber-200' : 'text-rose-700'
                          }`}
                        >
                          Boss: {lvl.bossName}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-slate-900/15">
                <p className="text-xs text-slate-600">
                  Dodge continuous obstacles and defeat the boss to clear the stage.
                </p>
                <button
                  type="button"
                  onClick={() => openStageWithInstructions(selectedLevelIdx)}
                  className="w-full sm:w-auto min-h-[48px] px-7 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-comic-display text-xl font-bold rounded-xl comic-btn flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Play Stage {currentLevel.id}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== STARTUP CONTROLS SCREEN ==================== */}
        {phase === 'INSTRUCTIONS' && (
          <div className="absolute inset-0 z-30 bg-slate-950/82 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-xl bg-amber-50 text-slate-900 comic-panel rounded-2xl p-5 sm:p-7 my-auto">
              <div className="border-b-2 border-slate-900 pb-3">
                <div className="text-xs font-extrabold uppercase text-rose-700">
                  {currentLevel.title} · Boss: {currentLevel.bossName}
                </div>
                <h2 className="font-comic-display text-3xl font-bold text-slate-950 mt-0.5">
                  How to Control Spider-Man
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 mt-4">
                <div className="bg-white border-2 border-slate-900 rounded-xl p-3.5">
                  <div className="font-comic-display text-lg font-bold text-blue-700">
                    Single Tap / Click / Space — Shoot Web
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                    Fires a web overhead for an upward pull. Release to descend smoothly onto rooftops and run forward automatically.
                  </p>
                </div>

                <div className="bg-white border-2 border-slate-900 rounded-xl p-3.5">
                  <div className="font-comic-display text-lg font-bold text-emerald-700">
                    Click & Hold / Hold Space — High Web Swing
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                    Holding down keeps Spider-Man high in the air swinging forward continuously without hopping.
                  </p>
                </div>

                <div className="bg-white border-2 border-slate-900 rounded-xl p-3.5">
                  <div className="font-comic-display text-lg font-bold text-rose-600">
                    Shift / Double Tap / Spin Button — Spin Attack & Dodge
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                    Spins in place without lunging forward, phases safely through lasers, smashes crates, and damages the boss on impact!
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-slate-900/15">
                <button
                  type="button"
                  onClick={() => setPhase('TITLE_MENU')}
                  className="min-h-[46px] px-4 bg-white text-slate-900 font-comic-display text-lg font-bold rounded-xl comic-btn flex items-center gap-2 whitespace-nowrap"
                >
                  <Home className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={beginGameplay}
                  className="flex-1 sm:flex-initial min-h-[48px] px-7 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-comic-display text-xl font-bold rounded-xl comic-btn flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Start Battle</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== PAUSE MODAL ==================== */}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-amber-50 text-slate-900 comic-panel rounded-2xl p-6 text-center">
              <h2 className="font-comic-display text-3xl font-bold text-slate-950">Game Paused</h2>
              <p className="text-sm text-slate-700 mt-1">{currentLevel.title}</p>

              <div className="flex flex-col gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={() => setPhase('PLAYING')}
                  className="w-full min-h-[46px] bg-rose-600 text-white font-comic-display text-lg font-bold rounded-xl comic-btn flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Resume</span>
                </button>

                <button
                  type="button"
                  onClick={restartStage}
                  className="w-full min-h-[46px] bg-amber-400 text-slate-950 font-comic-display text-lg font-bold rounded-xl comic-btn flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart Stage</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPhase('TITLE_MENU')}
                  className="w-full min-h-[46px] bg-white text-slate-900 font-comic-display text-lg font-bold rounded-xl comic-btn flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Home className="w-4 h-4" />
                  <span>Main Menu</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== VICTORY / GAME OVER MODAL ==================== */}
        {(phase === 'VICTORY' || phase === 'GAME_OVER') && (
          <div className="absolute inset-0 z-30 bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-amber-50 text-slate-900 comic-panel rounded-2xl p-6 sm:p-7 text-center">
              <div
                className={`text-xs font-extrabold uppercase tracking-wider ${
                  phase === 'VICTORY' ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {phase === 'VICTORY'
                  ? `${currentLevel.title} Cleared`
                  : `Defeated in ${currentLevel.title}`}
              </div>
              <h2 className="font-comic-display text-3xl sm:text-4xl font-bold text-slate-950 leading-tight mt-1">
                {phase === 'VICTORY'
                  ? `${currentLevel.bossName} Defeated!`
                  : 'Game Over — Try Again!'}
              </h2>

              <div className="mt-5 bg-white border-2 border-slate-900 rounded-xl p-4 flex items-center justify-around">
                <div>
                  <div className="text-xs font-bold text-slate-600">Final Score</div>
                  <div className="font-comic-mono text-2xl font-bold text-slate-950">
                    {finalScore}
                  </div>
                </div>
                <div className="h-8 w-[2px] bg-slate-200" aria-hidden="true" />
                <div>
                  <div className="text-xs font-bold text-slate-600">Best Score</div>
                  <div className="font-comic-mono text-2xl font-bold text-rose-600">
                    {bestScore}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPhase('TITLE_MENU')}
                  className="min-h-[46px] px-4 py-2 bg-white text-slate-900 font-comic-display text-lg font-bold rounded-xl comic-btn flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Home className="w-4 h-4" />
                  <span>Menu</span>
                </button>

                <button
                  type="button"
                  onClick={restartStage}
                  className="min-h-[46px] px-5 py-2 bg-amber-400 text-slate-950 font-comic-display text-lg font-bold rounded-xl comic-btn flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>

                {phase === 'VICTORY' && hasNextStage && (
                  <button
                    type="button"
                    onClick={() => openStageWithInstructions(selectedLevelIdx + 1)}
                    className="min-h-[46px] px-6 py-2 bg-rose-600 text-white font-comic-display text-lg font-bold rounded-xl comic-btn flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Next Stage</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
