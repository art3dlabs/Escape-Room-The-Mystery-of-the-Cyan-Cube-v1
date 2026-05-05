import { useState, useRef, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import UIOverlay from './components/UIOverlay';
import MobileControls from './components/MobileControls';
import { allPuzzles, Puzzle } from './gameLogic';
import { GAME_STATES, GameState } from './constants';
import { audioService } from './services/audioService';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GAME_STATES.MENU);
  const [inventory, setInventory] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [puzzlesSolved, setPuzzlesSolved] = useState(0);
  const [activePuzzle, setActivePuzzle] = useState<{ id: string; object: any } | null>(null);
  const [puzzleInput, setPuzzleInput] = useState('');
  const [puzzleProgress, setPuzzleProgress] = useState<number[]>([0, 0, 0]);
  
  const [carriedItem, setCarriedItem] = useState<string | null>(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [difficulty, setDifficulty] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileInventory, setShowMobileInventory] = useState(false);
  const ignorePauseRef = useRef(false);

  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
      const isMob = /android|iphone|ipad|ipod/i.test(userAgent);
      setIsMobile(isMob);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    audioService.setMuted(newMuted);
  };
  const [tooltip, setTooltip] = useState<string | null>(null);
  
  const canvasRef = useRef<{ lock: () => void; unlock: () => void; handleInteraction: () => void; setJoystickData: (data: { x: number, y: number } | null) => void }>(null);

  useEffect(() => {
    let interval: any;
    if (gameState === GAME_STATES.PLAYING) {
      interval = setInterval(() => {
        setTimeElapsed(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState]);

  const startGame = (diff: number) => {
    setDifficulty(diff);
    setTimeElapsed(0);
    audioService.play('click');
    audioService.startMusic();
    canvasRef.current?.lock();
    setGameState(GAME_STATES.PLAYING);
  };

  const resumeGame = () => {
    audioService.play('click');
    canvasRef.current?.lock();
    setGameState(GAME_STATES.PLAYING);
  };

  const restartGame = () => {
    audioService.play('click');
    setInventory([]);
    setSelectedItem(null);
    setCarriedItem(null);
    setPuzzlesSolved(0);
    setGameState(GAME_STATES.MENU);
  };

  const addToInventory = (item: string) => {
    if (!inventory.includes(item)) {
      setInventory(prev => [...prev, item]);
      setCarriedItem(null);
      setMessage(`Has guardado ${item} en el inventario`);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleCarry = (item: string) => {
    setCarriedItem(item);
    setMessage(`Llevas: ${item}. Pulsa 'I' para guardarlo.`);
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSelectItem = (item: string) => {
    audioService.play('click');
    if (selectedItem === item) {
      setSelectedItem(null);
      setCarriedItem(null);
      setMessage(`Deseleccionado: ${item}`);
    } else {
      setSelectedItem(item);
      setCarriedItem(item);
      setMessage(`Seleccionado: ${item}`);
    }
    setTimeout(() => setMessage(null), 2000);
  };

  const handlePuzzleSolved = (puzzleId: string) => {
    setPuzzlesSolved(prev => prev + 1);
    if (puzzleId === 'escapeDoor') {
      ignorePauseRef.current = true;
      setGameState(GAME_STATES.VICTORY);
      canvasRef.current?.unlock();
      setTimeout(() => { ignorePauseRef.current = false; }, 500);
    }
  };

  const handleInteract = (puzzleId: string, object: any) => {
    const puzzle = allPuzzles.find(p => p.id === puzzleId);
    if (puzzle && puzzle.checkSolution) {
      ignorePauseRef.current = true;
      setActivePuzzle({ id: puzzleId, object });
      setGameState(GAME_STATES.PUZZLE);
      canvasRef.current?.unlock();
      setTimeout(() => { ignorePauseRef.current = false; }, 500);
    }
  };

  const submitPuzzle = () => {
    if (!activePuzzle) return;
    const puzzle = allPuzzles.find(p => p.id === activePuzzle.id);
    if (puzzle && puzzle.checkSolution && puzzle.checkSolution(puzzleInput)) {
      audioService.play('success');
      activePuzzle.object.userData.solved = true;
      // Update texture if it has one
      if (activePuzzle.object.userData.texture_solved) {
        activePuzzle.object.material.map = activePuzzle.object.userData.texture_solved;
        activePuzzle.object.material.needsUpdate = true;
      }
      handlePuzzleSolved(activePuzzle.id);
      onClosePuzzle();
      setMessage("¡Correcto!");
    } else {
      audioService.play('error');
      setMessage("Código incorrecto...");
    }
    setTimeout(() => setMessage(null), 2000);
  };

  const onClosePuzzle = () => {
    audioService.play('click');
    setActivePuzzle(null);
    setPuzzleInput('');
    setGameState(GAME_STATES.PLAYING);
    canvasRef.current?.lock();
  };

  const removeFromInventory = (item: string) => {
    setInventory(prev => prev.filter(i => i !== item));
    setSelectedItem(null);
    setCarriedItem(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    // Number keys 1-9
    if (e.key >= '1' && e.key <= '9') {
      const index = parseInt(e.key) - 1;
      if (inventory[index]) {
        handleSelectItem(inventory[index]);
      }
    }
    // 'i' key to unlock cursor for inventory interaction OR store carried item
    if (e.key.toLowerCase() === 'i') {
      if (carriedItem) {
        addToInventory(carriedItem);
        return;
      }

      if (gameState === GAME_STATES.PLAYING) {
        ignorePauseRef.current = true;
        canvasRef.current?.unlock();
        // Just unlock cursor, don't pause. But since unlocking triggered pause, we skip it.
        setTimeout(() => { ignorePauseRef.current = false; }, 500);
      } else if (gameState === GAME_STATES.PAUSED) {
        canvasRef.current?.lock();
        setGameState(GAME_STATES.PLAYING);
      }
    }

    if (e.key === 'Escape') {
      if (gameState === GAME_STATES.PUZZLE) {
        onClosePuzzle();
      } else if (gameState === GAME_STATES.PLAYING || gameState === GAME_STATES.PAUSED) {
        // The GameCanvas unlock listener handles the camera reset
        if (!ignorePauseRef.current) {
          setGameState(GAME_STATES.PAUSED);
        }
      }
    }
  };

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inventory, selectedItem, gameState, carriedItem]);

  const handleJoystickMove = useCallback((data: { x: number, y: number } | null) => {
    canvasRef.current?.setJoystickData(data);
  }, []);

  const handleMobileInteract = useCallback(() => {
    canvasRef.current?.handleInteraction();
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black font-sans">
      <GameCanvas 
        ref={canvasRef} 
        onPickup={addToInventory} 
        onCarry={handleCarry}
        onMessage={setMessage} 
        onTooltip={setTooltip}
        inventory={inventory}
        selectedItem={selectedItem}
        carriedItem={carriedItem}
        onPuzzleSolved={handlePuzzleSolved}
        onInteract={handleInteract}
        onPause={() => {
          setGameState(prev => {
            if (!ignorePauseRef.current && prev === GAME_STATES.PLAYING) {
              return GAME_STATES.PAUSED;
            }
            return prev;
          });
        }}
        difficulty={difficulty}
        onRemoveFromInventory={removeFromInventory}
        isMobile={isMobile}
      />
      
      <UIOverlay 
        gameState={gameState} 
        onStart={startGame} 
        onResume={resumeGame}
        onRestart={restartGame}
        puzzlesSolved={puzzlesSolved}
        totalPuzzles={allPuzzles.length}
        timeElapsed={timeElapsed}
        difficulty={difficulty}
        setDifficulty={setDifficulty}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        isMobile={isMobile}
        tooltip={tooltip}
      />

      {isMobile && gameState === GAME_STATES.PLAYING && (
        <MobileControls 
          onMove={handleJoystickMove}
          onInteract={handleMobileInteract}
          onInventory={() => {
            if (carriedItem) {
              addToInventory(carriedItem);
            } else {
              setShowMobileInventory(!showMobileInventory);
            }
          }}
          onPause={() => setGameState(GAME_STATES.PAUSED)}
        />
      )}

      {/* Puzzle Modal */}
      {gameState === GAME_STATES.PUZZLE && activePuzzle && (
        <div className="overlay z-[60]">
          <div className="overlay-content max-w-md">
            <h2 className="text-2xl text-white mb-2 font-light tracking-tight">
              {allPuzzles.find(p => p.id === activePuzzle.id)?.name}
            </h2>
            <p className="text-[10px] uppercase tracking-widest text-white/40 mb-8">
              {allPuzzles.find(p => p.id === activePuzzle.id)?.description}
            </p>

            {(activePuzzle.id === 'demo_2DPuzzleTrigger') ? (
              <div className="flex flex-col items-center gap-8 mb-8">
                <div className="grid grid-cols-3 gap-4">
                  {puzzleProgress.map((val, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        const next = [...puzzleProgress];
                        next[i] = (next[i] + 1) % 3;
                        setPuzzleProgress(next);
                        if (next[0] === 1 && next[1] === 1 && next[2] === 1) {
                          activePuzzle.object.userData.solved = true;
                          handlePuzzleSolved(activePuzzle.id);
                          onClosePuzzle();
                          setMessage("¡Mecanismo desbloqueado! Algo ha aparecido...");
                        }
                      }}
                      className={`w-16 h-16 rounded-2xl transition-all ${
                        val === 0 ? 'bg-zinc-800' : val === 1 ? 'bg-emerald-500' : 'bg-blue-500'
                      } border border-white/5 hover:scale-105`}
                    />
                  ))}
                </div>
                <p className="text-[10px] uppercase tracking-widest text-white/20">Pista: Todos deben ser verdes</p>
              </div>
            ) : (
              <input 
                autoFocus
                type="text" 
                value={puzzleInput}
                onChange={(e) => setPuzzleInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitPuzzle()}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white text-xl tracking-[0.5em] text-center focus:outline-none focus:border-emerald-500/50 transition-colors mb-8"
                placeholder={activePuzzle.id === 'demo_colorSequence' ? "R, G, B..." : "••••"}
              />
            )}

            <div className="flex gap-4">
              {activePuzzle.id !== 'demo_2DPuzzleTrigger' && (
                <button onClick={submitPuzzle} className="flex-1 py-4 bg-white text-black rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-400 transition-colors">Confirmar</button>
              )}
              <button onClick={onClosePuzzle} className="flex-1 py-4 bg-white/5 text-white rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 transition-colors">
                {activePuzzle.id === 'demo_2DPuzzleTrigger' ? 'Cerrar' : 'Cancelar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inventory UI */}
      {gameState === GAME_STATES.PLAYING && (!isMobile || showMobileInventory) && (
        <div className={`absolute ${isMobile ? 'top-24 left-1/2 -translate-x-1/2 bg-black/80 p-4 rounded-2xl border border-white/10 backdrop-blur-md flex-wrap justify-center' : 'bottom-8 left-8'} flex gap-4 z-50`}>
          {inventory.map((item, i) => (
            <button 
              key={i} 
              onClick={() => {
                handleSelectItem(item);
                if (isMobile) setShowMobileInventory(false);
              }}
              className={`inventory-item w-16 h-16 !mb-0 ${selectedItem === item ? 'selected' : ''}`}
            >
              <div className="absolute -top-2 -right-2 w-5 h-5 bg-white text-black text-[10px] font-bold rounded-full flex items-center justify-center shadow-lg">
                {i + 1}
              </div>
              <div className={`text-[8px] uppercase tracking-tighter text-center px-1 leading-tight`}>
                {item}
              </div>
            </button>
          ))}
          {inventory.length === 0 && (
            <div className="h-16 flex items-center px-4">
              <span className="text-[10px] uppercase tracking-[0.3em] text-white/20">Inventario Vacío</span>
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      {message && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 bg-white text-black px-8 py-4 rounded-full text-xs font-bold uppercase tracking-[0.2em] z-[70] shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300">
          {message}
        </div>
      )}

      {/* Tooltip */}
      {gameState === GAME_STATES.PLAYING && tooltip && (
        <div className="tooltip">
          {tooltip}
        </div>
      )}

      {/* Crosshair */}
      {gameState === GAME_STATES.PLAYING && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 bg-white rounded-full pointer-events-none z-20 shadow-[0_0_10px_rgba(255,255,255,0.5)]"></div>
      )}
    </div>
  );
}
