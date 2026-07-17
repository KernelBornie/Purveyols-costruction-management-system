// src/components/DrawingCanvas.tsx
import React, { useState, useEffect, useRef } from 'react';
import { 
  MousePointer, 
  Slash, 
  Square, 
  Circle, 
  Type, 
  Ruler, 
  Trash2, 
  Save, 
  Download, 
  Undo2, 
  Redo2, 
  ZoomIn, 
  ZoomOut, 
  Grid, 
  Maximize, 
  Eraser, 
  Compass, 
  PenTool,
  HelpCircle,
  Eye,
  Info
} from 'lucide-react';

export interface DrawingCanvasProps {
  drawingId: string;
  drawingTitle: string;
  initialCanvasData?: string;
  onSave: (canvasJson: string) => Promise<void>;
  onClose: () => void;
}

interface Shape {
  id: string;
  type: 'line' | 'rect' | 'circle' | 'text' | 'dimension' | 'pencil' | 'stamp';
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: { x: number; y: number }[];
  text?: string;
  color: string;
  lineWidth: number;
  stampType?: 'door' | 'window' | 'column' | 'tank' | 'north-arrow';
}

export default function DrawingCanvas({ 
  drawingId, 
  drawingTitle, 
  initialCanvasData, 
  onSave, 
  onClose 
}: DrawingCanvasProps) {
  // Theme state
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  
  // Canvas navigation states
  const [zoom, setZoom] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 100, y: 100 });
  
  // Tool and style configurations
  const [currentTool, setCurrentTool] = useState<Shape['type'] | 'select' | 'eraser'>('line');
  const [selectedColor, setSelectedColor] = useState<string>('#39FF14'); // Neon Green default for CAD dark mode
  const [selectedLineWidth, setSelectedLineWidth] = useState<number>(2);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [gridSpacing, setGridSpacing] = useState<number>(25);
  const [scaleFactor, setScaleFactor] = useState<number>(0.05); // 1px = 0.05m
  const [selectedStamp, setSelectedStamp] = useState<NonNullable<Shape['stampType']>>('door');

  // Drawing and interaction tracking states
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [history, setHistory] = useState<Shape[][]>([]);
  const [historyStep, setHistoryStep] = useState<number>(-1);
  
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  
  const [startCoords, setStartCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeCoords, setActiveCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [currentPoints, setCurrentPoints] = useState<{ x: number; y: number }[]>([]);
  const [dragStartShapeCoords, setDragStartShapeCoords] = useState<Shape | null>(null);
  const [selectedShapeIndex, setSelectedShapeIndex] = useState<number | null>(null);

  // Pan tracking refs
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Overlay text input state
  const [textInput, setTextInput] = useState<{ x: number; y: number; value: string } | null>(null);

  // Load initial drawing data if present
  useEffect(() => {
    if (initialCanvasData) {
      try {
        const parsed = JSON.parse(initialCanvasData);
        if (Array.isArray(parsed)) {
          setShapes(parsed);
          setHistory([parsed]);
          setHistoryStep(0);
        }
      } catch (e) {
        console.warn('[DrawingCanvas] Failed to parse initial canvas data, starting fresh:', e);
      }
    } else {
      // Pre-seed some blueprint guidelines if empty
      const defaultShapes: Shape[] = [
        {
          id: 'guide-1',
          type: 'text',
          x1: 50,
          y1: 50,
          text: 'PROJECT BLUEPRINT BASELINE WORKBENCH',
          color: '#00F0FF',
          lineWidth: 1
        },
        {
          id: 'guide-line',
          type: 'line',
          x1: 50,
          y1: 65,
          x2: 450,
          y2: 65,
          color: '#00F0FF',
          lineWidth: 1
        }
      ];
      setShapes(defaultShapes);
      setHistory([defaultShapes]);
      setHistoryStep(0);
    }
  }, [initialCanvasData]);

  // Push state to undo/redo history helper
  const pushToHistory = (newShapes: Shape[]) => {
    const updatedHistory = history.slice(0, historyStep + 1);
    updatedHistory.push(newShapes);
    setHistory(updatedHistory);
    setHistoryStep(updatedHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyStep > 0) {
      const prevStep = historyStep - 1;
      setShapes(history[prevStep]);
      setHistoryStep(prevStep);
      setSelectedShapeIndex(null);
    }
  };

  const handleRedo = () => {
    if (historyStep < history.length - 1) {
      const nextStep = historyStep + 1;
      setShapes(history[nextStep]);
      setHistoryStep(nextStep);
      setSelectedShapeIndex(null);
    }
  };

  // Convert client cursor coords to scale-independent local canvas coords
  const getLocalCoords = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    
    // Reverse scale and pan offsets
    const x = (clientX - panOffset.x) / zoom;
    const y = (clientY - panOffset.y) / zoom;

    if (snapToGrid) {
      return {
        x: Math.round(x / gridSpacing) * gridSpacing,
        y: Math.round(y / gridSpacing) * gridSpacing
      };
    }
    return { x, y };
  };

  // Handle Mouse Events on CAD Canvas Workspace
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    // Only handle left mouse button
    if (e.button !== 0) return;

    const coords = getLocalCoords(e);
    
    // Close active text input if clicking elsewhere
    if (textInput && currentTool !== 'text') {
      finalizeTextInput();
    }

    if (currentTool === 'select') {
      // Find clicked shape index (hit testing in reverse order so topmost shape is selected)
      let foundIndex = -1;
      for (let i = shapes.length - 1; i >= 0; i--) {
        if (hitTestShape(shapes[i], coords)) {
          foundIndex = i;
          break;
        }
      }
      if (foundIndex !== -1) {
        setSelectedShapeIndex(foundIndex);
        setIsDragging(true);
        setStartCoords(coords);
        setDragStartShapeCoords(JSON.parse(JSON.stringify(shapes[foundIndex])));
      } else {
        // Clicked empty space: initiate panning
        setSelectedShapeIndex(null);
        setIsPanning(true);
        panStartRef.current = { x: e.clientX, y: e.clientY };
      }
    } else if (currentTool === 'eraser') {
      // Erase shape clicked on
      let foundIndex = -1;
      for (let i = shapes.length - 1; i >= 0; i--) {
        if (hitTestShape(shapes[i], coords)) {
          foundIndex = i;
          break;
        }
      }
      if (foundIndex !== -1) {
        const remaining = shapes.filter((_, idx) => idx !== foundIndex);
        setShapes(remaining);
        pushToHistory(remaining);
      }
    } else if (currentTool === 'text') {
      // Trigger textual insertion prompt layout
      setTextInput({ x: coords.x, y: coords.y, value: '' });
    } else if (currentTool === 'stamp') {
      // Stamp element directly on canvas
      const newStamp: Shape = {
        id: `shape-${Date.now()}`,
        type: 'stamp',
        x1: coords.x,
        y1: coords.y,
        color: selectedColor,
        lineWidth: selectedLineWidth,
        stampType: selectedStamp
      };
      const updated = [...shapes, newStamp];
      setShapes(updated);
      pushToHistory(updated);
    } else {
      // Drawing interactive elements
      setIsDrawing(true);
      setStartCoords(coords);
      setActiveCoords(coords);
      if (currentTool === 'pencil') {
        setCurrentPoints([coords]);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getLocalCoords(e);

    if (isPanning) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPanOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      panStartRef.current = { x: e.clientX, y: e.clientY };
    } else if (isDragging && selectedShapeIndex !== null && dragStartShapeCoords) {
      const dx = coords.x - startCoords.x;
      const dy = coords.y - startCoords.y;
      
      const updatedShapes = [...shapes];
      const target = updatedShapes[selectedShapeIndex];

      if (target.type === 'pencil' && dragStartShapeCoords.points) {
        target.points = dragStartShapeCoords.points.map(p => ({ x: p.x + dx, y: p.y + dy }));
      } else if (dragStartShapeCoords.x1 !== undefined && dragStartShapeCoords.y1 !== undefined) {
        target.x1 = dragStartShapeCoords.x1 + dx;
        target.y1 = dragStartShapeCoords.y1 + dy;
        if (dragStartShapeCoords.x2 !== undefined && dragStartShapeCoords.y2 !== undefined) {
          target.x2 = dragStartShapeCoords.x2 + dx;
          target.y2 = dragStartShapeCoords.y2 + dy;
        }
      }
      setShapes(updatedShapes);
    } else if (isDrawing) {
      setActiveCoords(coords);
      if (currentTool === 'pencil') {
        setCurrentPoints(prev => [...prev, coords]);
      }
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    } else if (isDragging) {
      setIsDragging(false);
      setDragStartShapeCoords(null);
      pushToHistory(shapes);
    } else if (isDrawing) {
      setIsDrawing(false);
      
      // Prevent creating 0-length shapes
      const dist = Math.sqrt(Math.pow(activeCoords.x - startCoords.x, 2) + Math.pow(activeCoords.y - startCoords.y, 2));
      if (currentTool !== 'pencil' && dist < 5) return;

      let newShape: Shape = {
        id: `shape-${Date.now()}`,
        type: currentTool as any,
        color: selectedColor,
        lineWidth: selectedLineWidth
      };

      if (currentTool === 'pencil') {
        newShape.points = currentPoints;
      } else {
        newShape.x1 = startCoords.x;
        newShape.y1 = startCoords.y;
        newShape.x2 = activeCoords.x;
        newShape.y2 = activeCoords.y;
      }

      const updated = [...shapes, newShape];
      setShapes(updated);
      pushToHistory(updated);
      setCurrentPoints([]);
    }
  };

  const finalizeTextInput = () => {
    if (textInput && textInput.value.trim() !== '') {
      const newText: Shape = {
        id: `shape-${Date.now()}`,
        type: 'text',
        x1: textInput.x,
        y1: textInput.y,
        text: textInput.value,
        color: selectedColor,
        lineWidth: selectedLineWidth
      };
      const updated = [...shapes, newText];
      setShapes(updated);
      pushToHistory(updated);
    }
    setTextInput(null);
  };

  // Simple hit testing to enable object dragging/manipulation
  const hitTestShape = (shape: Shape, click: { x: number; y: number }): boolean => {
    const threshold = 15; // Hit tolerance in pixels

    if (shape.type === 'pencil' && shape.points) {
      return shape.points.some(p => {
        const dist = Math.sqrt(Math.pow(p.x - click.x, 2) + Math.pow(p.y - click.y, 2));
        return dist < threshold;
      });
    }

    if (shape.x1 !== undefined && shape.y1 !== undefined) {
      if (shape.type === 'circle' || shape.type === 'stamp') {
        const cx = shape.x1;
        const cy = shape.y1;
        const dist = Math.sqrt(Math.pow(cx - click.x, 2) + Math.pow(cy - click.y, 2));
        if (shape.type === 'circle' && shape.x2 !== undefined && shape.y2 !== undefined) {
          const r = Math.sqrt(Math.pow(shape.x2 - cx, 2) + Math.pow(shape.y2 - cy, 2));
          return Math.abs(dist - r) < threshold || dist < threshold;
        }
        return dist < 30; // Solid stamp base area
      }

      if (shape.type === 'rect') {
        const xMin = Math.min(shape.x1, shape.x2 ?? shape.x1);
        const xMax = Math.max(shape.x1, shape.x2 ?? shape.x1);
        const yMin = Math.min(shape.y1, shape.y2 ?? shape.y1);
        const yMax = Math.max(shape.y1, shape.y2 ?? shape.y1);
        return (
          click.x >= xMin - threshold &&
          click.x <= xMax + threshold &&
          click.y >= yMin - threshold &&
          click.y <= yMax + threshold
        );
      }

      if (shape.type === 'line' || shape.type === 'dimension') {
        // Calculate distance from point to line segment
        const x1 = shape.x1;
        const y1 = shape.y1;
        const x2 = shape.x2 ?? x1;
        const y2 = shape.y2 ?? y1;
        
        const A = click.x - x1;
        const B = click.y - y1;
        const C = x2 - x1;
        const D = y2 - y1;

        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        let param = -1;
        if (lenSq !== 0) param = dot / lenSq;

        let xx, yy;
        if (param < 0) {
          xx = x1;
          yy = y1;
        } else if (param > 1) {
          xx = x2;
          yy = y2;
        } else {
          xx = x1 + param * C;
          yy = y1 + param * D;
        }

        const dist = Math.sqrt(Math.pow(click.x - xx, 2) + Math.pow(click.y - yy, 2));
        return dist < threshold;
      }

      if (shape.type === 'text') {
        const dist = Math.sqrt(Math.pow(shape.x1 - click.x, 2) + Math.pow(shape.y1 - click.y, 2));
        return dist < 40; // text anchor region hit tolerance
      }
    }
    return false;
  };

  // Dimension scaling calculation helper
  const getDimensionLabel = (x1: number, y1: number, x2: number, y2: number) => {
    const pxDist = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    const physicalMeters = pxDist * scaleFactor;
    return `${physicalMeters.toFixed(2)}m`;
  };

  // Deletion logic
  const handleDeleteSelected = () => {
    if (selectedShapeIndex !== null) {
      const remaining = shapes.filter((_, idx) => idx !== selectedShapeIndex);
      setShapes(remaining);
      pushToHistory(remaining);
      setSelectedShapeIndex(null);
    }
  };

  const handleClearCanvas = () => {
    if (window.confirm('Are you sure you want to completely clear the blueprint workspace?')) {
      setShapes([]);
      pushToHistory([]);
      setSelectedShapeIndex(null);
    }
  };

  // Export Drawing State compiled SVG to downloadable asset
  const handleExportSVG = () => {
    if (!svgRef.current) return;
    const svgContent = svgRef.current.outerHTML;
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `blueprint-revision-${drawingId || 'CAD'}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Commit vector JSON data to server state
  const handleSaveWorkspace = async () => {
    const jsonStr = JSON.stringify(shapes);
    await onSave(jsonStr);
  };

  // Helper colors for drawing
  const colorsList = theme === 'dark' 
    ? ['#39FF14', '#00F0FF', '#FFFF00', '#FF3131', '#FF5F1F', '#FFFFFF'] 
    : ['#1E3A8A', '#0D9488', '#B45309', '#BE123C', '#000000', '#475569'];

  return (
    <div className="flex flex-col h-full w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-inner font-sans select-none text-white">
      {/* CAD Header Menu Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-950 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-sky-950 border border-sky-800 rounded-lg text-sky-400">
            <Compass className="w-4 h-4 animate-spin-slow" />
          </div>
          <div>
            <span className="text-[10px] text-sky-400 font-bold uppercase tracking-wider">Blueprint Vector Workbench</span>
            <h4 className="text-xs font-bold text-slate-100">{drawingTitle}</h4>
          </div>
        </div>

        {/* Global Workbench Settings */}
        <div className="flex items-center gap-3 text-xs">
          {/* Zoom and Grid Toggles */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg p-1">
            <button
              onClick={() => setZoom(prev => Math.max(0.2, prev - 0.1))}
              className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 text-[10px] font-mono text-slate-400 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom(prev => Math.min(3, prev + 0.1))}
              className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Grid Snap Switch */}
          <button
            onClick={() => setSnapToGrid(!snapToGrid)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
              snapToGrid 
                ? 'bg-sky-950 border-sky-800 text-sky-400' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="Snap to Grid lines"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Snap {snapToGrid ? 'ON' : 'OFF'}</span>
          </button>

          {/* Scale Setting Dropdown */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
            <span className="text-[9px] text-slate-500 font-mono">Scale:</span>
            <select
              value={scaleFactor}
              onChange={(e) => setScaleFactor(parseFloat(e.target.value))}
              className="bg-transparent text-slate-300 text-[11px] focus:outline-none cursor-pointer border-none font-mono"
            >
              <option value="0.05">1px = 0.05m (1:20)</option>
              <option value="0.10">1px = 0.10m (1:10)</option>
              <option value="0.02">1px = 0.02m (1:50)</option>
              <option value="0.25">1px = 0.25m (1:100)</option>
            </select>
          </div>

          {/* Dark / Light Toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {theme === 'dark' ? '☀️ Light View' : '🌙 Blue/Dark View'}
          </button>
        </div>
      </div>

      {/* Main workspace frame */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Left Side Tool Options Column */}
        <div className="w-48 bg-slate-950 border-r border-slate-800 flex flex-col p-4 space-y-4 shrink-0 overflow-y-auto">
          <div>
            <h5 className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2">CAD Tools</h5>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                { id: 'select', label: 'Select / Move', icon: MousePointer },
                { id: 'line', label: 'Draw Line', icon: Slash },
                { id: 'rect', label: 'Rectangle Wall', icon: Square },
                { id: 'circle', label: 'Concrete Column', icon: Circle },
                { id: 'dimension', label: 'Dimension Line', icon: Ruler },
                { id: 'pencil', label: 'Sketch Pen', icon: PenTool },
                { id: 'text', label: 'Label Annotation', icon: Type },
                { id: 'stamp', label: 'Standard Stamps', icon: Compass },
                { id: 'eraser', label: 'Line Eraser', icon: Eraser },
              ].map((tool) => {
                const IconComp = tool.icon;
                const isActive = currentTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    onClick={() => {
                      setCurrentTool(tool.id as any);
                      setSelectedShapeIndex(null);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive 
                        ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' 
                        : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-900'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tool.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conditional Sub-settings for STAMPS */}
          {currentTool === 'stamp' && (
            <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800 space-y-2">
              <span className="text-[10px] text-sky-400 font-bold uppercase tracking-wider block">Stamp Asset</span>
              <div className="flex flex-col gap-1 text-[11px]">
                {[
                  { id: 'door', label: '🚪 Swinging Door' },
                  { id: 'window', label: '🪟 Double Window' },
                  { id: 'column', label: '⬛ Solid RC Column' },
                  { id: 'tank', label: '🔵 Solar Borehole Tank' },
                  { id: 'north-arrow', label: '🧭 Survey North Arrow' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedStamp(item.id as any)}
                    className={`w-full text-left px-2 py-1.5 rounded transition-all cursor-pointer ${
                      selectedStamp === item.id 
                        ? 'bg-slate-800 text-sky-400 font-bold' 
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Selection Stats */}
          {selectedShapeIndex !== null && (
            <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800/80 text-[11px] space-y-2">
              <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">Selected Shape</span>
              <div className="space-y-1 font-mono text-slate-300 text-[10px]">
                <div>Type: <span className="text-white capitalize">{shapes[selectedShapeIndex]?.type}</span></div>
                {shapes[selectedShapeIndex]?.x1 !== undefined && (
                  <>
                    <div>X1: <span className="text-white">{Math.round(shapes[selectedShapeIndex].x1!)}px</span></div>
                    <div>Y1: <span className="text-white">{Math.round(shapes[selectedShapeIndex].y1!)}px</span></div>
                  </>
                )}
                {shapes[selectedShapeIndex]?.type === 'dimension' && shapes[selectedShapeIndex]?.x2 !== undefined && (
                  <div className="text-amber-300 font-bold">
                    Length: {getDimensionLabel(
                      shapes[selectedShapeIndex].x1!, 
                      shapes[selectedShapeIndex].y1!, 
                      shapes[selectedShapeIndex].x2!, 
                      shapes[selectedShapeIndex].y2!
                    )}
                  </div>
                )}
              </div>
              <button
                onClick={handleDeleteSelected}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-red-950 hover:bg-red-900 border border-red-800 text-red-200 rounded-lg cursor-pointer transition-colors text-[10px] font-bold"
              >
                <Trash2 className="w-3 h-3" />
                Delete Object
              </button>
            </div>
          )}
        </div>

        {/* Primary Interactive Canvas Workspace Panel */}
        <div className="flex-1 bg-slate-900 relative overflow-hidden">
          {/* Overlay Dynamic Text Box Insertion Tool */}
          {textInput && (
            <div 
              className="absolute z-10 p-2 bg-slate-950 border border-sky-500 rounded-xl shadow-xl flex items-center gap-1.5"
              style={{
                left: `${textInput.x * zoom + panOffset.x}px`,
                top: `${textInput.y * zoom + panOffset.y - 15}px`,
                transform: 'translate(-50%, -50%)'
              }}
            >
              <input
                type="text"
                autoFocus
                placeholder="Annotation text..."
                value={textInput.value}
                onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') finalizeTextInput();
                  if (e.key === 'Escape') setTextInput(null);
                }}
                className="bg-slate-900 text-xs px-2.5 py-1.5 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 w-44 font-mono"
              />
              <button 
                onClick={finalizeTextInput}
                className="px-2 py-1 bg-sky-500 text-white rounded text-[10px] font-bold cursor-pointer"
              >
                Ok
              </button>
              <button 
                onClick={() => setTextInput(null)}
                className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-[10px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Interactive Vector SVG Canvas Render Engine */}
          <svg
            ref={svgRef}
            className={`w-full h-full cursor-crosshair transition-colors duration-200 ${
              theme === 'dark' ? 'bg-[#0B1528]' : 'bg-white'
            }`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
          >
            {/* Standard blueprint pattern defs */}
            <defs>
              <pattern 
                id="cad-grid" 
                width={gridSpacing} 
                height={gridSpacing} 
                patternUnits="userSpaceOnUse"
              >
                <path 
                  d={`M ${gridSpacing} 0 L 0 0 0 ${gridSpacing}`} 
                  fill="none" 
                  stroke={theme === 'dark' ? '#14223d' : '#e8edf5'} 
                  strokeWidth="1" 
                />
              </pattern>
            </defs>

            {/* Scale-Panned group container */}
            <g transform={`translate(${panOffset.x}, ${panOffset.y}) scale(${zoom})`}>
              
              {/* Infinitely panning CAD reference Grid */}
              <rect 
                x="-10000" 
                y="-10000" 
                width="20000" 
                height="20000" 
                fill="url(#cad-grid)" 
              />

              {/* Zero origin indicators */}
              <line x1="-100" y1="0" x2="100" y2="0" stroke={theme === 'dark' ? '#1e293b' : '#cbd5e1'} strokeWidth="1" strokeDasharray="3" />
              <line x1="0" y1="-100" x2="0" y2="100" stroke={theme === 'dark' ? '#1e293b' : '#cbd5e1'} strokeWidth="1" strokeDasharray="3" />

              {/* Render shapes list */}
              {shapes.map((shape, idx) => {
                const isSelected = idx === selectedShapeIndex;
                const highlightStroke = isSelected ? '#FF3131' : shape.color;
                const strokeThickness = isSelected ? shape.lineWidth + 2 : shape.lineWidth;

                switch (shape.type) {
                  case 'line':
                    return (
                      <line
                        key={shape.id}
                        x1={shape.x1}
                        y1={shape.y1}
                        x2={shape.x2}
                        y2={shape.y2}
                        stroke={highlightStroke}
                        strokeWidth={strokeThickness}
                        strokeLinecap="round"
                        opacity={isSelected ? 1 : 0.9}
                      />
                    );

                  case 'rect':
                    return (
                      <rect
                        key={shape.id}
                        x={Math.min(shape.x1!, shape.x2!)}
                        y={Math.min(shape.y1!, shape.y2!)}
                        width={Math.abs(shape.x2! - shape.x1!)}
                        height={Math.abs(shape.y2! - shape.y1!)}
                        fill="none"
                        stroke={highlightStroke}
                        strokeWidth={strokeThickness}
                        opacity={isSelected ? 1 : 0.85}
                      />
                    );

                  case 'circle': {
                    const r = Math.sqrt(Math.pow(shape.x2! - shape.x1!, 2) + Math.pow(shape.y2! - shape.y1!, 2));
                    return (
                      <circle
                        key={shape.id}
                        cx={shape.x1}
                        cy={shape.y1}
                        r={r}
                        fill="none"
                        stroke={highlightStroke}
                        strokeWidth={strokeThickness}
                        opacity={isSelected ? 1 : 0.85}
                      />
                    );
                  }

                  case 'pencil': {
                    if (!shape.points || shape.points.length === 0) return null;
                    const pathData = `M ${shape.points[0].x} ${shape.points[0].y} ` + 
                      shape.points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
                    return (
                      <path
                        key={shape.id}
                        d={pathData}
                        fill="none"
                        stroke={highlightStroke}
                        strokeWidth={strokeThickness}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        opacity={isSelected ? 1 : 0.9}
                      />
                    );
                  }

                  case 'text':
                    return (
                      <text
                        key={shape.id}
                        x={shape.x1}
                        y={shape.y1}
                        fill={highlightStroke}
                        fontSize={14}
                        fontFamily="monospace"
                        fontWeight="bold"
                        className="cursor-default select-none"
                      >
                        {shape.text}
                      </text>
                    );

                  case 'dimension': {
                    const label = getDimensionLabel(shape.x1!, shape.y1!, shape.x2!, shape.y2!);
                    const cx = (shape.x1! + shape.x2!) / 2;
                    const cy = (shape.y1! + shape.y2!) / 2;
                    // Calculate angle for rotating the label
                    const angle = Math.atan2(shape.y2! - shape.y1!, shape.x2! - shape.x1!) * (180 / Math.PI);
                    return (
                      <g key={shape.id}>
                        {/* Main Dimension Line */}
                        <line
                          x1={shape.x1}
                          y1={shape.y1}
                          x2={shape.x2}
                          y2={shape.y2}
                          stroke={highlightStroke}
                          strokeWidth={shape.lineWidth}
                          strokeDasharray="4 4"
                        />
                        {/* Start Cross ticks */}
                        <line
                          x1={shape.x1! - 5}
                          y1={shape.y1! + 5}
                          x2={shape.x1! + 5}
                          y2={shape.y1! - 5}
                          stroke={highlightStroke}
                          strokeWidth={shape.lineWidth + 1}
                        />
                        {/* End Cross ticks */}
                        <line
                          x1={shape.x2! - 5}
                          y1={shape.y2! + 5}
                          x2={shape.x2! + 5}
                          y2={shape.y2! - 5}
                          stroke={highlightStroke}
                          strokeWidth={shape.lineWidth + 1}
                        />
                        {/* Dimension Label Tag */}
                        <g transform={`translate(${cx}, ${cy}) rotate(${angle})`}>
                          <rect
                            x={-28}
                            y={-10}
                            width={56}
                            height={18}
                            fill={theme === 'dark' ? '#0B1528' : 'white'}
                            stroke={highlightStroke}
                            strokeWidth={1}
                            rx={3}
                          />
                          <text
                            x={0}
                            y={3}
                            fill={highlightStroke}
                            fontSize={10}
                            fontFamily="monospace"
                            fontWeight="bold"
                            textAnchor="middle"
                          >
                            {label}
                          </text>
                        </g>
                      </g>
                    );
                  }

                  case 'stamp': {
                    const cx = shape.x1!;
                    const cy = shape.y1!;
                    const color = highlightStroke;
                    const sw = shape.lineWidth;

                    // Standard CAD Blueprint symbols SVG
                    if (shape.stampType === 'door') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          {/* Door frame */}
                          <line x1="0" y1="0" x2="40" y2="0" stroke={color} strokeWidth={sw} />
                          {/* Swinging arc */}
                          <path d="M 40,0 A 40,40 0 0,0 0,-40" fill="none" stroke={color} strokeWidth={sw} strokeDasharray="2 2" />
                          {/* Door panel open */}
                          <line x1="0" y1="0" x2="0" y2="-40" stroke={color} strokeWidth={sw + 1} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'window') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-25" y="-6" width="50" height="12" fill={theme === 'dark' ? 'rgba(0,240,255,0.05)' : 'rgba(0,0,0,0.02)'} stroke={color} strokeWidth={sw} />
                          <line x1="-25" y1="0" x2="25" y2="0" stroke={color} strokeWidth={1} />
                          <line x1="-25" y1="-3" x2="25" y2="-3" stroke={color} strokeWidth={1} />
                          <line x1="-25" y1="3" x2="25" y2="3" stroke={color} strokeWidth={1} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'column') {
                      return (
                        <rect
                          key={shape.id}
                          x={cx - 12}
                          y={cy - 12}
                          width="24"
                          height="24"
                          fill={color}
                          opacity={0.7}
                          stroke={color}
                          strokeWidth={1}
                        />
                      );
                    }
                    if (shape.stampType === 'tank') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          {/* Tank circular profile */}
                          <circle cx="0" cy="0" r="18" fill="none" stroke={color} strokeWidth={sw} />
                          <circle cx="0" cy="0" r="14" fill="none" stroke={color} strokeWidth={1} />
                          {/* Quad crosshairs */}
                          <line x1="-22" y1="0" x2="22" y2="0" stroke={color} strokeWidth={1} strokeDasharray="1 3" />
                          <line x1="0" y1="-22" x2="0" y2="22" stroke={color} strokeWidth={1} strokeDasharray="1 3" />
                          {/* Water symbol */}
                          <text x="0" y="4" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">H2O</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'north-arrow') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="15" fill="none" stroke={color} strokeWidth={sw} />
                          {/* Arrow pointing North */}
                          <path d="M 0,-18 L 6,-4 L 2,-6 L 2,12 L -2,12 L -2,-6 L -6,-4 Z" fill={color} />
                          <text x="0" y="-22" textAnchor="middle" fill={color} fontSize={10} fontWeight="bold">N</text>
                        </g>
                      );
                    }
                    return null;
                  }

                  default:
                    return null;
                }
              })}

              {/* Ghost preview of active shape being drawn */}
              {isDrawing && currentTool !== 'pencil' && (
                <>
                  {currentTool === 'line' && (
                    <line
                      x1={startCoords.x}
                      y1={startCoords.y}
                      x2={activeCoords.x}
                      y2={activeCoords.y}
                      stroke={selectedColor}
                      strokeWidth={selectedLineWidth}
                      strokeLinecap="round"
                      opacity={0.6}
                    />
                  )}
                  {currentTool === 'rect' && (
                    <rect
                      x={Math.min(startCoords.x, activeCoords.x)}
                      y={Math.min(startCoords.y, activeCoords.y)}
                      width={Math.abs(activeCoords.x - startCoords.x)}
                      height={Math.abs(activeCoords.y - startCoords.y)}
                      fill="none"
                      stroke={selectedColor}
                      strokeWidth={selectedLineWidth}
                      opacity={0.6}
                    />
                  )}
                  {currentTool === 'circle' && (
                    <circle
                      cx={startCoords.x}
                      cy={startCoords.y}
                      r={Math.sqrt(Math.pow(activeCoords.x - startCoords.x, 2) + Math.pow(activeCoords.y - startCoords.y, 2))}
                      fill="none"
                      stroke={selectedColor}
                      strokeWidth={selectedLineWidth}
                      opacity={0.6}
                    />
                  )}
                  {currentTool === 'dimension' && (
                    <g opacity={0.6}>
                      <line
                        x1={startCoords.x}
                        y1={startCoords.y}
                        x2={activeCoords.x}
                        y2={activeCoords.y}
                        stroke={selectedColor}
                        strokeWidth={selectedLineWidth}
                        strokeDasharray="4 4"
                      />
                      <text
                        x={(startCoords.x + activeCoords.x) / 2}
                        y={(startCoords.y + activeCoords.y) / 2 - 5}
                        fill={selectedColor}
                        fontSize={11}
                        textAnchor="middle"
                        fontFamily="monospace"
                      >
                        {getDimensionLabel(startCoords.x, startCoords.y, activeCoords.x, activeCoords.y)}
                      </text>
                    </g>
                  )}
                </>
              )}
            </g>
          </svg>

          {/* Quick-Action Float Overlay (Zoom/Reset) */}
          <div className="absolute bottom-5 right-5 flex items-center gap-2 bg-slate-950/90 border border-slate-800 rounded-2xl p-2 shadow-2xl backdrop-blur-sm">
            <button
              onClick={() => {
                setZoom(1);
                setPanOffset({ x: 100, y: 100 });
              }}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 rounded-xl text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer transition-colors"
              title="Reset view standard"
            >
              Reset Viewport
            </button>
            <div className="h-4 w-px bg-slate-800" />
            <span className="text-[10px] text-slate-500 font-mono">
              Objects: {shapes.length}
            </span>
          </div>

          {/* Interactive Guidelines Help Popup Overlay */}
          <div className="absolute top-5 left-5 max-w-xs bg-slate-950/80 border border-slate-800/80 rounded-2xl p-3 backdrop-blur-xs text-slate-400 text-[10px] space-y-1.5 hidden md:block">
            <div className="flex items-center gap-1.5 text-sky-400 font-bold uppercase tracking-wider text-[9px]">
              <Info className="w-3.5 h-3.5" />
              <span>Blueprint Drafting Guides</span>
            </div>
            <p className="leading-relaxed">
              Use <strong>Snap to Grid</strong> for exact architectural spacing. 
              The <strong>Dimension Tool</strong> measures the exact physical distance in meters based on the selected CAD scale ratios.
            </p>
            <div className="pt-1 text-[9px] text-slate-500">
              🖱️ Drag blank workspace to Pan • Select tool to Move objects
            </div>
          </div>
        </div>
      </div>

      {/* Footer Settings & Styling Tools */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-slate-950 border-t border-slate-800 shrink-0">
        {/* Style selection */}
        <div className="flex items-center gap-5">
          {/* Color Palettes */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Line Color:</span>
            <div className="flex items-center gap-1.5">
              {colorsList.map((color) => (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                    selectedColor === color 
                      ? 'border-white scale-125 shadow-md shadow-white/10' 
                      : 'border-slate-800 hover:scale-110'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="h-5 w-px bg-slate-800" />

          {/* Line Weights */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Thickness:</span>
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
              {[1, 2, 4, 6].map((weight) => (
                <button
                  key={weight}
                  onClick={() => setSelectedLineWidth(weight)}
                  className={`px-2.5 py-1 text-[10px] font-mono rounded transition-colors cursor-pointer ${
                    selectedLineWidth === weight 
                      ? 'bg-slate-800 text-sky-400 font-bold' 
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {weight}px
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Global actions: Clear, Undo, Redo, Export SVG, Save Revision */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleUndo}
            disabled={historyStep <= 0}
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:text-white transition-all cursor-pointer disabled:opacity-40 disabled:hover:text-slate-500"
            title="Undo stroke"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleRedo}
            disabled={historyStep >= history.length - 1}
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:text-white transition-all cursor-pointer disabled:opacity-40 disabled:hover:text-slate-500"
            title="Redo stroke"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleClearCanvas}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-red-950 border border-slate-800 hover:border-red-900 text-slate-400 hover:text-red-200 rounded-xl text-xs font-semibold cursor-pointer transition-all"
            title="Wipe canvas clean"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Blueprint</span>
          </button>

          <button
            onClick={handleExportSVG}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold cursor-pointer transition-all"
            title="Download vector graphic asset"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export SVG</span>
          </button>

          <button
            onClick={handleSaveWorkspace}
            className="flex items-center gap-1.5 px-4.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-lg shadow-emerald-500/20"
            title="Lock revision and sync with server"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save CAD Revision</span>
          </button>
        </div>
      </div>
    </div>
  );
}
