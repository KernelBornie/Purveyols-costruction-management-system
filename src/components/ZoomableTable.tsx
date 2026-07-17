import React, { useState, useRef, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Move, HelpCircle } from 'lucide-react';

interface ZoomableTableProps {
  children: React.ReactNode;
  title?: string;
}

export const ZoomableTable: React.FC<ZoomableTableProps> = ({ children, title = "Table" }) => {
  const [scale, setScale] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  
  // Touch tracking refs
  const touchStartDistRef = useRef<number | null>(null);
  const touchStartScaleRef = useRef<number>(1);
  const lastTouchRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Handle zooming using button controls
  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + 0.15, 3));
  };

  const handleZoomOut = () => {
    setScale(prev => {
      const next = Math.max(prev - 0.15, 1);
      if (next === 1) {
        setPan({ x: 0, y: 0 }); // reset pan if scale is back to 1
      }
      return next;
    });
  };

  const handleReset = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  // Mouse pan handlers (when scale > 1)
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (scale <= 1) return;
    // Don't drag if clicking buttons or inputs inside
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('select')) {
      return;
    }
    
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || scale <= 1) return;
    const newX = e.clientX - dragStartRef.current.x;
    const newY = e.clientY - dragStartRef.current.y;
    
    // Bounds check to avoid infinite panning
    const maxPanX = (scale - 1) * 300;
    const maxPanY = (scale - 1) * 200;
    
    setPan({
      x: Math.max(-maxPanX, Math.min(maxPanX, newX)),
      y: Math.max(-maxPanY, Math.min(maxPanY, newY))
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Touch handlers for Pinch and Pan
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e: TouchEvent) => {
      // 2 fingers: Pinch to zoom
      if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        touchStartDistRef.current = dist;
        touchStartScaleRef.current = scale;
      } 
      // 1 finger: Pan (only when zoomed)
      else if (e.touches.length === 1 && scale > 1) {
        const t = e.touches[0];
        lastTouchRef.current = { x: t.clientX, y: t.clientY };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && touchStartDistRef.current !== null) {
        // Prevent default browser zoom/scroll
        if (e.cancelable) e.preventDefault();
        
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        
        const ratio = dist / touchStartDistRef.current;
        const newScale = Math.max(1, Math.min(3, touchStartScaleRef.current * ratio));
        
        setScale(newScale);
        if (newScale === 1) {
          setPan({ x: 0, y: 0 });
        }
      } 
      else if (e.touches.length === 1 && scale > 1) {
        // Prevent page scroll when panning a zoomed table
        if (e.cancelable) e.preventDefault();
        
        const t = e.touches[0];
        const deltaX = t.clientX - lastTouchRef.current.x;
        const deltaY = t.clientY - lastTouchRef.current.y;
        
        lastTouchRef.current = { x: t.clientX, y: t.clientY };
        
        const maxPanX = (scale - 1) * 300;
        const maxPanY = (scale - 1) * 200;

        setPan(prev => ({
          x: Math.max(-maxPanX, Math.min(maxPanX, prev.x + deltaX)),
          y: Math.max(-maxPanY, Math.min(maxPanY, prev.y + deltaY))
        }));
      }
    };

    const handleTouchEnd = () => {
      touchStartDistRef.current = null;
    };

    // CTRL + Wheel zoom support
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        const delta = -e.deltaY * 0.01;
        setScale(prev => {
          const next = Math.max(1, Math.min(3, prev + delta));
          if (next === 1) {
            setPan({ x: 0, y: 0 });
          }
          return next;
        });
      }
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd);
    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('wheel', handleWheel);
    };
  }, [scale]);

  return (
    <div className="relative flex flex-col w-full border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
      
      {/* Zoom / Gestures Controls HUD */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/40 select-none">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title} Viewport
          </span>
          {scale > 1 && (
            <span className="inline-flex items-center gap-1 text-[9px] bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-400 px-1.5 py-0.5 rounded-full font-bold animate-pulse">
              <Move className="h-2.5 w-2.5 animate-bounce" /> Zoomed Mode (Drag to Pan)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Help Info Button */}
          <button
            onClick={() => setShowHelp(prev => !prev)}
            className="p-1.5 rounded-lg border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
            title="Gesture controls info"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>

          {/* Reset button */}
          <button
            onClick={handleReset}
            disabled={scale === 1 && pan.x === 0 && pan.y === 0}
            className="p-1.5 rounded-lg border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 text-[10px] font-bold"
            title="Reset Zoom & Pan"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="sr-only sm:not-sr-only">Reset</span>
          </button>

          {/* Scale Indicator */}
          <div className="px-2 py-1 text-[10px] font-mono font-black border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg text-slate-700 dark:text-slate-300 min-w-[50px] text-center">
            {Math.round(scale * 100)}%
          </div>

          {/* Zoom controls */}
          <div className="flex items-center border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg overflow-hidden">
            <button
              onClick={handleZoomOut}
              disabled={scale <= 1}
              className="p-1.5 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors disabled:opacity-30 disabled:cursor-not-allowed border-r border-slate-100 dark:border-slate-800 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleZoomIn}
              disabled={scale >= 3}
              className="p-1.5 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Touch Help Overlay */}
      {showHelp && (
        <div className="p-3 bg-sky-50/90 dark:bg-slate-950/90 border-b border-sky-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 space-y-1 transition-all">
          <p className="font-bold text-sky-800 dark:text-sky-400">📱 Touch & Tablet Gestures:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            <li><strong>Pinch-to-zoom</strong>: Use two fingers to scale the table up or down.</li>
            <li><strong>Pan</strong>: When zoomed in, drag with one finger to move around the table columns.</li>
          </ul>
          <p className="font-bold text-sky-800 dark:text-sky-400 mt-2">💻 Desktop Controls:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            <li><strong>Ctrl + Scroll</strong>: Hold Ctrl and scroll your mouse wheel over the table to zoom.</li>
            <li><strong>Click & Drag</strong>: When zoomed in, hold and drag with your mouse to pan around.</li>
          </ul>
        </div>
      )}

      {/* Main Gesture Sandbox */}
      <div 
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        className={`relative w-full overflow-hidden transition-shadow ${
          scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'overflow-x-auto'
        }`}
        style={{ touchAction: scale > 1 ? 'none' : 'pan-y' }}
      >
        <div
          ref={contentRef}
          style={{
            transform: `scale(${scale}) translate(${pan.x}px, ${pan.y}px)`,
            transformOrigin: '0 0',
            width: scale > 1 ? '100%' : 'auto',
            transition: isDragging ? 'none' : 'transform 0.15s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
