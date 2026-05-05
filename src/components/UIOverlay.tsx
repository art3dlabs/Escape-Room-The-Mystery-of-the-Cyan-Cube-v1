import { GameState, GAME_STATES } from '../constants';
import { allPuzzles } from '../gameLogic';
import { audioService } from '../services/audioService';

interface UIOverlayProps {
  gameState: GameState;
  onStart: (difficulty: number) => void;
  onResume: () => void;
  onRestart: () => void;
  puzzlesSolved: number;
  totalPuzzles: number;
  timeElapsed: number;
  difficulty: number;
  setDifficulty: (d: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isMobile: boolean;
  tooltip?: string | null;
}

export default function UIOverlay({ 
  gameState, 
  onStart, 
  onResume, 
  onRestart, 
  puzzlesSolved, 
  totalPuzzles,
  timeElapsed,
  difficulty,
  setDifficulty,
  isMuted,
  onToggleMute,
  isMobile,
  tooltip
}: UIOverlayProps) {
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (gameState === GAME_STATES.PLAYING) {
    return (
      <>
        <div id="hud" className={`hud-panel flex flex-col gap-2 ${isMobile ? 'min-w-[150px] p-4 scale-90 origin-top-left' : 'min-w-[200px] p-6'}`}>
          <div className="flex justify-between items-baseline border-b border-white/10 pb-1">
            <h3 className="text-[8px] uppercase tracking-[0.2em] text-white/50">Tiempo</h3>
            <span className="font-mono text-emerald-400 text-base">{formatTime(timeElapsed)}</span>
          </div>
          
          <div>
            <h3 className="text-[8px] uppercase tracking-[0.2em] text-white/50 mb-0.5">Objetivo</h3>
            <p id="objectiveText" className="text-xs font-light tracking-wide text-white/90 italic serif">
              {puzzlesSolved < totalPuzzles ? "Encontrar la Llave Maestra y Escapar" : "¡La salida está abierta!"}
            </p>
          </div>

          <div className="pt-1 border-t border-white/5 flex items-center justify-between">
            <span className="text-[8px] uppercase tracking-widest text-white/40">Puzzles</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-white text-base">{puzzlesSolved}</span>
              <span className="text-white/20">/</span>
              <span className="font-mono text-white/50">{totalPuzzles}</span>
            </div>
          </div>
        </div>

        {/* Crosshair */}
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-50 flex flex-col items-center justify-center">
          {tooltip ? (
            <div className="relative flex items-center justify-center">
              {/* Hand Icon for Interaction */}
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white drop-shadow-md">
                <path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"></path>
                <path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"></path>
                <path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"></path>
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"></path>
              </svg>
            </div>
          ) : (
            <div className="w-1.5 h-1.5 bg-white/50 rounded-full shadow-[0_0_4px_rgba(0,0,0,0.5)]"></div>
          )}
        </div>
      </>
    );
  }

  const renderSoundToggle = () => (
    <button 
      onClick={onToggleMute}
      className="absolute top-8 right-8 w-10 h-10 bg-white/5 backdrop-blur-md border border-white/10 rounded-full flex items-center justify-center text-white/50 hover:text-white transition-colors z-[60]"
    >
      {isMuted ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"></path><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
      )}
    </button>
  );

  if (gameState === GAME_STATES.MENU) {
    return (
      <div id="blocker" className="absolute inset-0 bg-black flex justify-center items-center z-50 text-center">
        {renderSoundToggle()}
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-800 via-black to-black"></div>
        <div id="instructions" className="relative w-[90%] max-w-[600px] p-12 bg-zinc-900/50 backdrop-blur-3xl rounded-[2rem] border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)]">
          <h1 className="text-6xl font-light text-white mb-2 tracking-tighter">ESCAPE ROOM</h1>
          <p className="text-[10px] uppercase tracking-[0.5em] text-white/30 mb-8">Protocolo de Inmersión v2.5</p>
          
          <div className="w-12 h-[1px] bg-white/20 mx-auto mb-10"></div>
          
          <div className="mb-12">
            <h4 className="text-[10px] uppercase tracking-widest text-white/30 mb-4">Seleccionar Dificultad</h4>
            <div className="flex justify-center gap-4">
              {[4, 7, 10].map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    audioService.play('click');
                    setDifficulty(d);
                  }}
                  className={`px-6 py-2 rounded-full text-[10px] uppercase tracking-widest transition-all border ${
                    difficulty === d 
                      ? 'bg-white text-black border-white' 
                      : 'bg-transparent text-white/50 border-white/10 hover:border-white/30'
                  }`}
                >
                  {d === 4 ? 'Fácil' : d === 7 ? 'Normal' : 'Experto'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-12 text-left border-t border-white/5 pt-8">
            <div className="space-y-2">
              <h4 className="text-[10px] uppercase tracking-widest text-white/30">Navegación</h4>
              <p className="text-xs text-white/70 font-light">WASD / Flechas para moverte</p>
              <p className="text-xs text-white/70 font-light">Ratón para mirar</p>
            </div>
            <div className="space-y-2">
              <h4 className="text-[10px] uppercase tracking-widest text-white/30">Interacción</h4>
              <p className="text-xs text-white/70 font-light">Click / E para interactuar</p>
              <p className="text-xs text-white/70 font-light">I / 1-9 para Inventario</p>
            </div>
          </div>

          <button 
            id="startPrompt" 
            onClick={() => onStart(difficulty)} 
            className="group relative px-16 py-5 bg-white text-black rounded-full font-bold text-xs tracking-[0.3em] uppercase overflow-hidden transition-all hover:scale-105 active:scale-95"
          >
            <span className="relative z-10">Iniciar Secuencia</span>
            <div className="absolute inset-0 bg-emerald-400 translate-y-full transition-transform group-hover:translate-y-0"></div>
          </button>
        </div>
      </div>
    );
  }

  if (gameState === GAME_STATES.PAUSED) {
    return (
      <div id="gameoverScreen" className="absolute inset-0 bg-black/60 backdrop-blur-xl flex justify-center items-center z-50 text-center">
        {renderSoundToggle()}
        <div className="w-[90%] max-w-[600px] p-12 bg-zinc-900/80 rounded-[2rem] border border-white/10 shadow-2xl flex flex-col md:flex-row gap-12">
          <div className="flex-1 flex flex-col justify-center">
            <h2 className="text-4xl font-light text-white mb-2 tracking-tighter text-left">Pausa</h2>
            <p className="text-[10px] uppercase tracking-widest text-white/30 mb-8 text-left">Protocolo en espera</p>
            <div className="flex flex-col gap-4">
              <button onClick={onResume} className="w-full py-4 bg-white text-black rounded-full text-xs font-bold uppercase tracking-widest hover:bg-emerald-400 transition-colors">Reanudar</button>
              <button onClick={onRestart} className="w-full py-4 bg-white/5 text-white rounded-full text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-colors">Abortar Misión</button>
            </div>
          </div>
          
          <div className="flex-1 bg-black/40 p-8 rounded-3xl border border-white/5 text-left">
            <h3 className="text-[10px] uppercase tracking-widest text-white/30 mb-6 font-bold">Estado del Sistema</h3>
            <div className="space-y-4 max-h-[200px] overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-white/10">
              {allPuzzles.map((puzzle) => (
                <div key={puzzle.id} className="flex items-center justify-between group">
                  <div className="flex flex-col">
                    <span className="text-xs text-white/80 group-hover:text-white transition-colors">{puzzle.name}</span>
                    <span className="text-[9px] text-white/20 uppercase tracking-tighter">{puzzle.id.replace('demo_', '')}</span>
                  </div>
                  <div className={`w-1.5 h-1.5 rounded-full ${puzzle.id === 'escapeDoor' ? 'bg-emerald-500' : 'bg-white/10'}`}></div>
                </div>
              ))}
            </div>
            <div className="mt-8 pt-6 border-t border-white/5 flex items-baseline gap-2">
              <span className="text-4xl font-light text-white tracking-tighter">{puzzlesSolved}</span>
              <span className="text-xs text-white/20 uppercase tracking-widest font-bold">Completados</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === GAME_STATES.VICTORY) {
    return (
      <div id="victoryScreen" className="absolute inset-0 bg-emerald-950 flex justify-center items-center z-50 text-center">
        {renderSoundToggle()}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-500/20 via-transparent to-transparent"></div>
        <div className="relative p-12">
          <h1 className="text-8xl font-light text-white mb-2 tracking-tighter">ÉXITO</h1>
          <p className="text-[10px] uppercase tracking-[1em] text-emerald-400/60 mb-12">Extracción Completada</p>
          
          <div className="bg-black/40 backdrop-blur-md p-8 rounded-3xl border border-white/10 mb-12 inline-block">
            <div className="grid grid-cols-2 gap-12">
              <div className="text-left">
                <span className="text-[10px] uppercase tracking-widest text-white/30 block mb-1">Tiempo Final</span>
                <span className="text-3xl font-mono text-white">{formatTime(timeElapsed)}</span>
              </div>
              <div className="text-left">
                <span className="text-[10px] uppercase tracking-widest text-white/30 block mb-1">Dificultad</span>
                <span className="text-3xl font-light text-white">{difficulty === 4 ? 'Fácil' : difficulty === 7 ? 'Normal' : 'Experto'}</span>
              </div>
            </div>
          </div>

          <br/>
          <button onClick={onRestart} className="px-16 py-5 bg-white text-black rounded-full font-bold text-xs uppercase tracking-[0.3em] hover:scale-105 transition-transform">Reiniciar Sistema</button>
        </div>
      </div>
    );
  }

  return null;
}
