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
  Eraser, 
  Compass, 
  PenTool,
  Info,
  ChevronDown,
  ChevronRight,
  Search
} from 'lucide-react';

export interface DrawingCanvasProps {
  drawingId: string;
  drawingTitle: string;
  initialCanvasData?: string;
  onSave: (canvasJson: string) => Promise<void>;
  onClose: () => void;
}

export interface Shape {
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
  stampType?: 
    | 'door' 
    | 'window' 
    | 'outlet' 
    | 'switch' 
    | 'light' 
    | 'panel' 
    | 'column' 
    | 'beam' 
    | 'wall' 
    | 'slab' 
    | 'strip-footing' 
    | 'raft-foundation' 
    | 'pile-foundation' 
    | 'drain' 
    | 'valve' 
    | 'sprinkler' 
    | 'hydrant' 
    | 'fence-post' 
    | 'gate' 
    | 'bridge' 
    | 'culvert' 
    | 'borehole' 
    | 'test-pit' 
    | 'piezometer' 
    | 'gwt' 
    | 'survey-point' 
    | 'north-arrow' 
    | 'scale-bar' 
    | 'spot-elevation' 
    | 'grid-axis' 
    | 'hatch-pattern' 
    | 'security-camera' 
    | 'cctv-monitor';
}

const STAMP_CATEGORIES = [
  {
    name: 'Civil & Structural',
    stamps: [
      { id: 'column', label: 'Concrete Column', icon: '⬛' },
      { id: 'beam', label: 'RC Beam Segment', icon: '➖' },
      { id: 'wall', label: 'Brick Wall Section', icon: '🧱' },
      { id: 'slab', label: 'Slab Grid', icon: '🟪' },
      { id: 'strip-footing', label: 'Strip Footing', icon: '🪜' },
      { id: 'raft-foundation', label: 'Raft Foundation', icon: '🥞' },
      { id: 'pile-foundation', label: 'Pile Foundation', icon: '🪡' },
      { id: 'door', label: 'Swinging Door', icon: '🚪' },
      { id: 'window', label: 'Double Window', icon: '🪟' },
    ]
  },
  {
    name: 'Electrical Power',
    stamps: [
      { id: 'outlet', label: 'Power Outlet 240V', icon: '🔌' },
      { id: 'switch', label: 'Toggle Switch', icon: '🎛️' },
      { id: 'light', label: 'Ceiling Light', icon: '💡' },
      { id: 'panel', label: 'Breaker Panel DB', icon: '⚡' },
    ]
  },
  {
    name: 'Plumbing & Retic',
    stamps: [
      { id: 'drain', label: 'Drain Gulley', icon: '🕳️' },
      { id: 'valve', label: 'Control Valve', icon: '🚰' },
      { id: 'sprinkler', label: 'Sprinkler Head', icon: 'Shower' },
      { id: 'hydrant', label: 'Fire Hydrant', icon: '🚨' },
    ]
  },
  {
    name: 'Fencing & Gates',
    stamps: [
      { id: 'fence-post', label: 'Fence Post', icon: '🪵' },
      { id: 'gate', label: 'Security Gate', icon: '🚪' },
    ]
  },
  {
    name: 'Civil Infrastructure',
    stamps: [
      { id: 'bridge', label: 'Bridge Crossing', icon: '🌉' },
      { id: 'culvert', label: 'Pipe Culvert', icon: '⭕' },
    ]
  },
  {
    name: 'Geotech & Water',
    stamps: [
      { id: 'borehole', label: 'Borehole BH', icon: '🪘' },
      { id: 'test-pit', label: 'Test Pit TP', icon: '⛏️' },
      { id: 'piezometer', label: 'Piezometer PZ', icon: '🌡️' },
      { id: 'gwt', label: 'GWT Indicator', icon: '🌊' },
    ]
  },
  {
    name: 'Survey & Plan',
    stamps: [
      { id: 'survey-point', label: 'Benchmark BM', icon: '🚩' },
      { id: 'north-arrow', label: 'North Arrow', icon: '🧭' },
      { id: 'scale-bar', label: 'Scale Bar', icon: '📏' },
      { id: 'spot-elevation', label: 'Spot Elevation', icon: '📍' },
    ]
  },
  {
    name: 'Annotations',
    stamps: [
      { id: 'grid-axis', label: 'Grid Axis Line', icon: '🎯' },
      { id: 'hatch-pattern', label: 'Hatch Pattern', icon: '🏁' },
    ]
  },
  {
    name: 'Security CCTV',
    stamps: [
      { id: 'security-camera', label: 'CCTV Camera', icon: '📹' },
      { id: 'cctv-monitor', label: 'CCTV Monitor', icon: '🖥️' },
    ]
  }
];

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
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 250, y: 150 });
  
  // Tool and style configurations
  const [currentTool, setCurrentTool] = useState<Shape['type'] | 'select' | 'eraser'>('line');
  const [selectedColor, setSelectedColor] = useState<string>('#39FF14'); // Neon Green default for CAD dark mode
  const [selectedLineWidth, setSelectedLineWidth] = useState<number>(2);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [gridSpacing, setGridSpacing] = useState<number>(25);
  const [scaleFactor, setScaleFactor] = useState<number>(0.05); // 1px = 0.05m
  const [selectedStamp, setSelectedStamp] = useState<NonNullable<Shape['stampType']>>('column');

  // Sidebar search and accordion state
  const [stampSearch, setStampSearch] = useState<string>('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>('Civil & Structural');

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

  // Center the canvas viewport dynamically on mount
  useEffect(() => {
    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const initialX = rect.width > 0 ? (rect.width / 2) : 250;
      const initialY = rect.height > 0 ? (rect.height / 2) : 150;
      setPanOffset({ x: initialX, y: initialY });
    }
  }, []);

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
          x1: -180,
          y1: -100,
          text: 'PROJECT BLUEPRINT BASELINE WORKBENCH',
          color: '#00F0FF',
          lineWidth: 1
        },
        {
          id: 'guide-line',
          type: 'line',
          x1: -180,
          y1: -85,
          x2: 180,
          y2: -85,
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

      const newShape: Shape = {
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
        return dist < 40;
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

  // Recenter blueprint workspace
  const handleRecenter = () => {
    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      setZoom(1);
      setPanOffset({
        x: rect.width > 0 ? rect.width / 2 : 250,
        y: rect.height > 0 ? rect.height / 2 : 150
      });
    } else {
      setZoom(1);
      setPanOffset({ x: 250, y: 150 });
    }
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

  // Export svg to local downloadable file
  const handleExportSVG = () => {
    if (!svgRef.current) return;
    const svgContent = svgRef.current.outerHTML;
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `blueprint-${drawingId || 'draft'}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Save revision
  const handleSaveWorkspace = async () => {
    const jsonStr = JSON.stringify(shapes);
    await onSave(jsonStr);
  };

  const colorsList = theme === 'dark' 
    ? ['#39FF14', '#00F0FF', '#FFFF00', '#FF3131', '#FF5F1F', '#FFFFFF'] 
    : ['#1E3A8A', '#0D9488', '#B45309', '#BE123C', '#000000', '#475569'];

  return (
    <div className="flex flex-col h-full w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-inner font-sans select-none text-white">
      {/* CAD Header Menu Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-950 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-sky-950 border border-sky-800 rounded-lg text-sky-400">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-sky-400 font-bold uppercase tracking-wider">Civil Drafting Suite</span>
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
            {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
        </div>
      </div>

      {/* Main workspace frame */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Left Side Tool Options Column */}
        <div className="w-56 bg-slate-950 border-r border-slate-800 flex flex-col p-3 space-y-3.5 shrink-0 overflow-y-auto scrollbar-thin">
          <div>
            <h5 className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2">CAD Drawing Tools</h5>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'select', label: 'Pointer', icon: MousePointer },
                { id: 'line', label: 'Line', icon: Slash },
                { id: 'rect', label: 'Rect', icon: Square },
                { id: 'circle', label: 'Circle', icon: Circle },
                { id: 'dimension', label: 'Dim (Ruler)', icon: Ruler },
                { id: 'pencil', label: 'Pen Sketch', icon: PenTool },
                { id: 'text', label: 'Text Label', icon: Type },
                { id: 'stamp', label: 'Stamps / Blocks', icon: Compass },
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
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                      isActive 
                        ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20 col-span-2' 
                        : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-900'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tool.label}</span>
                  </button>
                );
              })}
              <button
                onClick={() => {
                  setCurrentTool('eraser');
                  setSelectedShapeIndex(null);
                }}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer col-span-2 ${
                  currentTool === 'eraser'
                    ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/20'
                    : 'bg-slate-900/40 text-rose-400 hover:text-rose-200 hover:bg-slate-900 border border-slate-900'
                }`}
              >
                <Eraser className="w-3.5 h-3.5 shrink-0" />
                <span>Element Eraser</span>
              </button>
            </div>
          </div>

          {/* Collapsible CAD Stamp Libraries */}
          {currentTool === 'stamp' && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-sky-400 font-bold uppercase tracking-wider block">Stamp Libraries</span>
                <span className="text-[8px] bg-slate-900 px-1.5 py-0.5 rounded text-slate-500 font-mono">33 Blocks</span>
              </div>

              {/* Search Block bar */}
              <div className="relative mb-2">
                <Search className="w-3 h-3 absolute left-2.5 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search CAD stamps..."
                  value={stampSearch}
                  onChange={(e) => setStampSearch(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-[10px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Accordion list */}
              <div className="space-y-1.5">
                {STAMP_CATEGORIES.map((category) => {
                  const filteredStamps = category.stamps.filter(s => 
                    s.label.toLowerCase().includes(stampSearch.toLowerCase()) ||
                    s.id.toLowerCase().includes(stampSearch.toLowerCase())
                  );

                  if (filteredStamps.length === 0) return null;

                  const isExpanded = expandedCategory === category.name || stampSearch.trim() !== '';

                  return (
                    <div key={category.name} className="border border-slate-800/60 rounded-xl overflow-hidden bg-slate-900/30">
                      <button
                        onClick={() => setExpandedCategory(expandedCategory === category.name ? null : category.name)}
                        className="w-full flex items-center justify-between px-2.5 py-2 bg-slate-900/60 hover:bg-slate-900 hover:text-slate-100 text-slate-400 text-[10px] font-bold tracking-wide cursor-pointer transition-colors"
                      >
                        <span className="truncate">{category.name}</span>
                        {isExpanded ? <ChevronDown className="w-3 h-3 text-slate-500" /> : <ChevronRight className="w-3 h-3 text-slate-500" />}
                      </button>

                      {isExpanded && (
                        <div className="p-1.5 grid grid-cols-1 gap-1 bg-slate-950/40">
                          {filteredStamps.map((item) => (
                            <button
                              key={item.id}
                              onClick={() => setSelectedStamp(item.id as any)}
                              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[11px] transition-all cursor-pointer text-left ${
                                selectedStamp === item.id 
                                  ? 'bg-sky-950/60 border border-sky-850/80 text-sky-400 font-bold' 
                                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'
                              }`}
                              title={item.label}
                            >
                              <span className="w-4 text-center text-xs">{item.icon === 'Shower' ? '🚿' : item.icon}</span>
                              <span className="truncate">{item.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Selection Stats */}
          {selectedShapeIndex !== null && (
            <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800/80 text-[11px] space-y-2">
              <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block">Selected Shape</span>
              <div className="space-y-1 font-mono text-slate-300 text-[10px]">
                <div>Type: <span className="text-white capitalize">{shapes[selectedShapeIndex]?.type}</span></div>
                {shapes[selectedShapeIndex]?.stampType && (
                  <div>Block: <span className="text-sky-400 uppercase font-bold">{shapes[selectedShapeIndex]?.stampType}</span></div>
                )}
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
                <Trash2 className="w-3.5 h-3.5" />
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
              <line x1="-150" y1="0" x2="150" y2="0" stroke={theme === 'dark' ? '#1e293b' : '#cbd5e1'} strokeWidth="1" strokeDasharray="3" />
              <line x1="0" y1="-150" x2="0" y2="150" stroke={theme === 'dark' ? '#1e293b' : '#cbd5e1'} strokeWidth="1" strokeDasharray="3" />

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
                        <line
                          x1={shape.x1}
                          y1={shape.y1}
                          x2={shape.x2}
                          y2={shape.y2}
                          stroke={highlightStroke}
                          strokeWidth={shape.lineWidth}
                          strokeDasharray="4 4"
                        />
                        <line
                          x1={shape.x1! - 5}
                          y1={shape.y1! + 5}
                          x2={shape.x1! + 5}
                          y2={shape.y1! - 5}
                          stroke={highlightStroke}
                          strokeWidth={shape.lineWidth + 1}
                        />
                        <line
                          x1={shape.x2! - 5}
                          y1={shape.y2! + 5}
                          x2={shape.x2! + 5}
                          y2={shape.y2! - 5}
                          stroke={highlightStroke}
                          strokeWidth={shape.lineWidth + 1}
                        />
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

                    if (shape.stampType === 'door') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <line x1="0" y1="0" x2="40" y2="0" stroke={color} strokeWidth={sw} />
                          <path d="M 40,0 A 40,40 0 0,0 0,-40" fill="none" stroke={color} strokeWidth={sw} strokeDasharray="2 2" />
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
                    if (shape.stampType === 'outlet') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-15" y="-20" width="30" height="40" fill={theme === 'dark' ? '#0B1528' : '#fff'} stroke={color} strokeWidth={sw} />
                          <circle cx="-6" cy="-8" r="4" fill="none" stroke={color} strokeWidth={1} />
                          <circle cx="6" cy="-8" r="4" fill="none" stroke={color} strokeWidth={1} />
                          <line x1="-15" y1="5" x2="15" y2="5" stroke={color} strokeWidth={1} />
                          <text x="0" y="15" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">240V</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'switch') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-15" y="-15" width="30" height="30" fill={theme === 'dark' ? '#0B1528' : '#fff'} stroke={color} strokeWidth={sw} />
                          <line x1="-10" y1="0" x2="10" y2="0" stroke={color} strokeWidth={2} />
                          <polygon points="10,-4 15,0 10,4" fill={color} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'light') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="14" fill="none" stroke={color} strokeWidth={sw} />
                          <line x1="-10" y1="-10" x2="10" y2="10" stroke={color} strokeWidth={1.5} />
                          <line x1="-10" y1="10" x2="10" y2="-10" stroke={color} strokeWidth={1.5} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'panel') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-20" y="-30" width="40" height="60" fill={theme === 'dark' ? '#1E293B' : '#F1F5F9'} stroke={color} strokeWidth={sw} />
                          <line x1="-20" y1="-30" x2="20" y2="30" stroke={color} strokeWidth={1} />
                          <line x1="-20" y1="30" x2="20" y2="-30" stroke={color} strokeWidth={1} />
                          <rect x="-10" y="-15" width="20" height="30" fill={color} opacity={0.3} />
                          <text x="0" y="5" textAnchor="middle" fill={color} fontSize={9} fontWeight="bold">DB</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'column') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-12" y="-12" width="24" height="24" fill={color} opacity={0.6} stroke={color} strokeWidth={sw} />
                          <line x1="-12" y1="-12" x2="12" y2="12" stroke={color} strokeWidth={1} />
                          <line x1="-12" y1="12" x2="12" y2="-12" stroke={color} strokeWidth={1} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'beam') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-40" y="-8" width="80" height="16" fill={theme === 'dark' ? '#1E293B' : '#E2E8F0'} stroke={color} strokeWidth={sw} />
                          <line x1="-40" y1="-4" x2="40" y2="-4" stroke={color} strokeWidth={1} strokeDasharray="3 3" />
                          <line x1="-40" y1="4" x2="40" y2="4" stroke={color} strokeWidth={1} strokeDasharray="3 3" />
                          <text x="0" y="3" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">BEAM</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'wall') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-50" y="-6" width="100" height="12" fill={theme === 'dark' ? '#334155' : '#94A3B8'} stroke={color} strokeWidth={sw} />
                          <line x1="-50" y1="-6" x2="-38" y2="6" stroke={color} strokeWidth={1} />
                          <line x1="-30" y1="-6" x2="-18" y2="6" stroke={color} strokeWidth={1} />
                          <line x1="-10" y1="-6" x2="2" y2="6" stroke={color} strokeWidth={1} />
                          <line x1="10" y1="-6" x2="22" y2="6" stroke={color} strokeWidth={1} />
                          <line x1="30" y1="-6" x2="42" y2="6" stroke={color} strokeWidth={1} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'slab') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-40" y="-40" width="80" height="80" fill={theme === 'dark' ? '#1E293B' : '#F1F5F9'} stroke={color} strokeWidth={sw} />
                          <line x1="-20" y1="-40" x2="-20" y2="40" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <line x1="0" y1="-40" x2="0" y2="40" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <line x1="20" y1="-40" x2="20" y2="40" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <line x1="-40" y1="-20" x2="40" y2="-20" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <line x1="-40" y1="0" x2="40" y2="0" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <line x1="-40" y1="20" x2="40" y2="20" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <text x="0" y="4" textAnchor="middle" fill={color} fontSize={9} fontWeight="bold">SLAB</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'strip-footing') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-30" y="-15" width="60" height="30" fill={theme === 'dark' ? '#334155' : '#CBD5E1'} stroke={color} strokeWidth={sw} />
                          <rect x="-15" y="-15" width="30" height="30" fill="none" stroke={color} strokeWidth={1} />
                          <text x="0" y="4" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">FTG</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'raft-foundation') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-50" y="-30" width="100" height="60" fill={theme === 'dark' ? '#1E293B' : '#E2E8F0'} stroke={color} strokeWidth={sw} />
                          <line x1="-50" y1="-30" x2="50" y2="30" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <line x1="-50" y1="30" x2="50" y2="-30" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <text x="0" y="4" textAnchor="middle" fill={color} fontSize={9} fontWeight="bold">RAFT</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'pile-foundation') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-10" y="-25" width="20" height="50" fill={theme === 'dark' ? '#475569' : '#94A3B8'} stroke={color} strokeWidth={sw} />
                          <rect x="-16" y="-30" width="32" height="10" fill={color} opacity={0.6} stroke={color} strokeWidth={1} />
                          <line x1="-10" y1="25" x2="0" y2="35" stroke={color} strokeWidth={sw} />
                          <line x1="10" y1="25" x2="0" y2="35" stroke={color} strokeWidth={sw} />
                          <text x="0" y="5" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">PILE</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'drain') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="12" fill="none" stroke={color} strokeWidth={sw} />
                          <circle cx="0" cy="0" r="6" fill="none" stroke={color} strokeWidth={1} />
                          <line x1="-12" y1="-12" x2="12" y2="12" stroke={color} strokeWidth={1} />
                          <line x1="-12" y1="12" x2="12" y2="-12" stroke={color} strokeWidth={1} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'valve') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <polygon points="-12,-8 -12,8 12,-8 12,8" fill="none" stroke={color} strokeWidth={sw} />
                          <circle cx="0" cy="0" r="3" fill={color} />
                          <line x1="0" y1="0" x2="0" y2="-12" stroke={color} strokeWidth={1.5} />
                          <line x1="-6" y1="-12" x2="6" y2="-12" stroke={color} strokeWidth={1.5} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'sprinkler') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="6" fill="none" stroke={color} strokeWidth={sw} />
                          <line x1="0" y1="-6" x2="0" y2="-16" stroke={color} strokeWidth={1.5} />
                          <path d="M -8,-14 Q 0,-22 8,-14" fill="none" stroke={color} strokeWidth={1} strokeDasharray="2 2" />
                          <text x="0" y="14" textAnchor="middle" fill={color} fontSize={7} fontWeight="bold">SPK</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'hydrant') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-8" y="-18" width="16" height="36" fill={theme === 'dark' ? '#0B1528' : '#fff'} stroke={color} strokeWidth={sw} rx={4} />
                          <line x1="-12" y1="-8" x2="12" y2="-8" stroke={color} strokeWidth={sw} />
                          <circle cx="-10" cy="-8" r="3" fill={color} />
                          <circle cx="10" cy="-8" r="3" fill={color} />
                          <circle cx="0" cy="4" r="4" fill={color} />
                          <text x="0" y="24" textAnchor="middle" fill={color} fontSize={7} fontWeight="bold">F.H.</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'fence-post') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="6" fill={color} stroke={color} strokeWidth={1} />
                          <rect x="-2" y="-2" width="4" height="4" fill={theme === 'dark' ? '#0B1528' : '#fff'} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'gate') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-3" y="-25" width="6" height="50" fill={color} />
                          <line x1="0" y1="0" x2="40" y2="-10" stroke={color} strokeWidth={sw} />
                          <path d="M 0,0 A 40,40 0 0,0 38,-12" fill="none" stroke={color} strokeWidth={1} strokeDasharray="3 3" />
                          <rect x="37" y="-25" width="6" height="50" fill={color} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'bridge') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-40" y="-12" width="80" height="24" fill={theme === 'dark' ? '#1E293B' : '#E2E8F0'} stroke={color} strokeWidth={sw} />
                          <line x1="-35" y1="-12" x2="-35" y2="12" stroke={color} strokeWidth={2} />
                          <line x1="35" y1="-12" x2="35" y2="12" stroke={color} strokeWidth={2} />
                          <path d="M -30,0 Q 0,-15 30,0" fill="none" stroke={color} strokeWidth={1.5} />
                          <path d="M -30,0 Q 0,15 30,0" fill="none" stroke={color} strokeWidth={1.5} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'culvert') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-25" y="-15" width="50" height="30" fill={theme === 'dark' ? '#334155' : '#CBD5E1'} stroke={color} strokeWidth={sw} />
                          <circle cx="0" cy="0" r="10" fill={theme === 'dark' ? '#0B1528' : '#fff'} stroke={color} strokeWidth={1.5} />
                          <line x1="-25" y1="-15" x2="25" y2="15" stroke={color} strokeWidth={1} opacity={0.3} />
                          <line x1="-25" y1="15" x2="25" y2="-15" stroke={color} strokeWidth={1} opacity={0.3} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'borehole') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="12" fill={theme === 'dark' ? '#1E293B' : '#F1F5F9'} stroke={color} strokeWidth={sw} />
                          <circle cx="0" cy="0" r="5" fill={color} />
                          <line x1="0" y1="12" x2="0" y2="30" stroke={color} strokeWidth={1.5} strokeDasharray="3 3" />
                          <text x="0" y="-16" textAnchor="middle" fill={color} fontSize={9} fontWeight="bold">BH</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'test-pit') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-14" y="-14" width="28" height="28" fill={theme === 'dark' ? '#1E293B' : '#F1F5F9'} stroke={color} strokeWidth={sw} />
                          <line x1="-14" y1="-14" x2="14" y2="14" stroke={color} strokeWidth={1} />
                          <text x="0" y="4" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">TP</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'piezometer') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="8" fill="none" stroke={color} strokeWidth={sw} />
                          <line x1="0" y1="-12" x2="0" y2="12" stroke={color} strokeWidth={1} />
                          <line x1="-12" y1="0" x2="12" y2="0" stroke={color} strokeWidth={1} />
                          <circle cx="0" cy="0" r="3" fill={color} />
                          <text x="0" y="-12" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">PZ</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'gwt') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <line x1="-30" y1="0" x2="30" y2="0" stroke={color} strokeWidth={2} />
                          <line x1="-20" y1="4" x2="20" y2="4" stroke={color} strokeWidth={1.5} />
                          <line x1="-10" y1="8" x2="10" y2="8" stroke={color} strokeWidth={1} />
                          <text x="0" y="-6" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">▼ GWT</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'survey-point') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <polygon points="0,-12 -12,8 12,8" fill="none" stroke={color} strokeWidth={sw} />
                          <circle cx="0" cy="1" r="3" fill={color} />
                          <text x="0" y="-15" textAnchor="middle" fill={color} fontSize={8} fontWeight="bold">BM</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'north-arrow') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="15" fill="none" stroke={color} strokeWidth={sw} />
                          <path d="M 0,-18 L 6,-4 L 2,-6 L 2,12 L -2,12 L -2,-6 L -6,-4 Z" fill={color} />
                          <text x="0" y="-22" textAnchor="middle" fill={color} fontSize={10} fontWeight="bold">N</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'scale-bar') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <line x1="0" y1="0" x2="100" y2="0" stroke={color} strokeWidth={2} />
                          <line x1="0" y1="-5" x2="0" y2="5" stroke={color} strokeWidth={2} />
                          <line x1="50" y1="-5" x2="50" y2="5" stroke={color} strokeWidth={2} />
                          <line x1="100" y1="-5" x2="100" y2="5" stroke={color} strokeWidth={2} />
                          <rect x="0" y="-5" width="50" height="5" fill={color} />
                          <text x="0" y="14" fill={color} fontSize={8} fontFamily="monospace" textAnchor="middle">0</text>
                          <text x="50" y="14" fill={color} fontSize={8} fontFamily="monospace" textAnchor="middle">50m</text>
                          <text x="100" y="14" fill={color} fontSize={8} fontFamily="monospace" textAnchor="middle">100m</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'spot-elevation') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <line x1="-8" y1="0" x2="8" y2="0" stroke={color} strokeWidth={1.5} />
                          <line x1="0" y1="-8" x2="0" y2="8" stroke={color} strokeWidth={1.5} />
                          <circle cx="0" cy="0" r="2" fill={color} />
                          <text x="12" y="4" fill={color} fontSize={9} fontWeight="bold" fontFamily="monospace">+145.20m</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'grid-axis') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <circle cx="0" cy="0" r="10" fill={theme === 'dark' ? '#0B1528' : '#fff'} stroke={color} strokeWidth={sw} />
                          <text x="0" y="3" textAnchor="middle" fill={color} fontSize={9} fontWeight="bold" fontFamily="monospace">A</text>
                          <line x1="0" y1="10" x2="0" y2="120" stroke={color} strokeWidth={1} strokeDasharray="4 4" />
                        </g>
                      );
                    }
                    if (shape.stampType === 'hatch-pattern') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-30" y="-20" width="60" height="40" fill="none" stroke={color} strokeWidth={sw} />
                          <line x1="-30" y1="-10" x2="-20" y2="-20" stroke={color} strokeWidth={1} />
                          <line x1="-30" y1="10" x2="-10" y2="-20" stroke={color} strokeWidth={1} />
                          <line x1="-20" y1="20" x2="10" y2="-20" stroke={color} strokeWidth={1} />
                          <line x1="0" y1="20" x2="30" y2="-10" stroke={color} strokeWidth={1} />
                          <line x1="20" y1="20" x2="30" y2="10" stroke={color} strokeWidth={1} />
                        </g>
                      );
                    }
                    if (shape.stampType === 'security-camera') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-16" y="-10" width="32" height="16" fill={theme === 'dark' ? '#0B1528' : '#fff'} stroke={color} strokeWidth={sw} rx={2} />
                          <circle cx="10" cy="-2" r="3" fill={color} />
                          <line x1="-12" y1="6" x2="-20" y2="16" stroke={color} strokeWidth={2} />
                          <line x1="0" y1="6" x2="-8" y2="16" stroke={color} strokeWidth={1.5} />
                          <polygon points="-24,14 -16,18 -18,10" fill={color} />
                          <text x="0" y="-14" textAnchor="middle" fill={color} fontSize={7} fontWeight="bold">CCTV</text>
                        </g>
                      );
                    }
                    if (shape.stampType === 'cctv-monitor') {
                      return (
                        <g key={shape.id} transform={`translate(${cx}, ${cy})`}>
                          <rect x="-20" y="-15" width="40" height="26" fill={theme === 'dark' ? '#1E293B' : '#E2E8F0'} stroke={color} strokeWidth={sw} rx={1} />
                          <rect x="-16" y="-11" width="32" height="18" fill={theme === 'dark' ? '#090D16' : '#fff'} stroke={color} strokeWidth={0.5} />
                          <polygon points="-8,11 -12,18 12,18 8,11" fill={color} />
                          <circle cx="0" cy="-2" r="4" fill={color} opacity={0.6} />
                          <line x1="-10" y1="-2" x2="10" y2="-2" stroke={color} strokeWidth={0.5} />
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
              onClick={handleRecenter}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 rounded-xl text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer transition-colors"
              title="Recenter and align view to drawing origin"
            >
              Recenter to Origin
            </button>
            <div className="h-4 w-px bg-slate-800" />
            <span className="text-[10px] text-slate-500 font-mono">
              Elements: {shapes.length}
            </span>
          </div>

          {/* Interactive Guidelines Help Popup Overlay */}
          <div className="absolute top-5 left-5 max-w-xs bg-slate-950/80 border border-slate-800/80 rounded-2xl p-3 backdrop-blur-xs text-slate-400 text-[10px] space-y-1.5 hidden md:block">
            <div className="flex items-center gap-1.5 text-sky-400 font-bold uppercase tracking-wider text-[9px]">
              <Info className="w-3.5 h-3.5" />
              <span>Drafting Engineering Controls</span>
            </div>
            <p className="leading-relaxed">
              Activate <strong>Stamps / Blocks</strong> to access over 30 professional architectural and engineering symbols. Click the canvas to place a symbol precisely.
            </p>
            <div className="pt-0.5 text-[9px] text-slate-500">
              🖱️ Drag background to Pan • Wheel to Zoom • Select to Drag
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
            <span>Clear Workspace</span>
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
