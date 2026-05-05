import React, { useEffect, useRef } from 'react';
import nipplejs from 'nipplejs';

interface MobileControlsProps {
  onMove: (data: { x: number, y: number } | null) => void;
  onInteract: () => void;
  onInventory: () => void;
  onPause: () => void;
}

export default function MobileControls({ onMove, onInteract, onInventory, onPause }: MobileControlsProps) {
  const joystickRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!joystickRef.current) return;

    // Clear any existing content to prevent zombie instances
    joystickRef.current.innerHTML = '';

    const manager: any = nipplejs.create({
      zone: joystickRef.current,
      mode: 'dynamic',
      color: 'white',
      size: 100,
    });

    manager.on('move', (_evt: any, data: any) => {
      if (data && data.vector) {
        const x = data.vector.x;
        const y = data.vector.y;
        onMove({ x, y });
      }
    });

    manager.on('end', () => {
      onMove(null);
    });

    return () => {
      manager.destroy();
    };
  }, [onMove]);

  return (
    <div className="fixed inset-0 pointer-events-none z-40">
      {/* Joystick Zone */}
      <div ref={joystickRef} className="absolute bottom-0 left-0 w-1/2 h-1/2 pointer-events-auto" />

      {/* Action Buttons */}
      <div className="absolute bottom-12 right-12 pointer-events-auto flex flex-col gap-6 items-center">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onInventory();
          }}
          className="w-16 h-16 bg-white/10 backdrop-blur-md border border-white/20 rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-2xl"
        >
          <span className="text-white text-xs font-bold tracking-widest">INV</span>
        </button>

        <button 
          onClick={(e) => {
            e.stopPropagation();
            onInteract();
          }}
          className="w-20 h-20 bg-white/20 backdrop-blur-md border border-white/20 rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-2xl"
        >
          <div className="w-12 h-12 border-2 border-white rounded-full flex items-center justify-center">
            <div className="w-4 h-4 bg-white rounded-full animate-pulse" />
          </div>
        </button>
        <span className="block text-center text-[10px] uppercase tracking-widest text-white/40 -mt-4">Interactuar</span>
      </div>

      {/* Pause Button */}
      <div className="absolute top-6 right-6 pointer-events-auto">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onPause();
          }}
          className="w-12 h-12 bg-white/10 backdrop-blur-md border border-white/20 rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-2xl"
        >
          <span className="text-white text-[10px] font-bold tracking-widest">||</span>
        </button>
      </div>

      {/* Look Zone (Right side of screen) */}
      <div className="absolute top-0 right-0 w-1/2 h-full pointer-events-auto" style={{ touchAction: 'none' }} />
    </div>
  );
}
