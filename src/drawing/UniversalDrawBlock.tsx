import React, { useState, useRef } from 'react';
import { 
  Compass, 
  GitFork, 
  Image as ImageIcon, 
  X, 
  Maximize2 
} from 'lucide-react';
import { DrawPayload } from './types';
import { DrawingRenderer } from './DrawingRenderer';
import { MermaidView } from './MermaidView';
import { SvgView } from './SvgView';
import { DrawToolbar } from './DrawToolbar';

interface UniversalDrawBlockProps {
  payload: DrawPayload;
  className?: string;
}

export function UniversalDrawBlock({ payload, className = '' }: UniversalDrawBlockProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeSvg, setActiveSvg] = useState<SVGSVGElement | null>(null);
  const drawingSvgRef = useRef<SVGSVGElement | null>(null);

  const getTitle = () => {
    switch (payload.engine) {
      case 'drawing':
        return payload.spec.title;
      case 'mermaid':
        return payload.title || 'Technical Process Diagram';
      case 'svg':
        return payload.title || 'Architectural / Civil Illustration';
      default:
        return 'Engineering Visualization';
    }
  };

  const getBadge = () => {
    switch (payload.engine) {
      case 'drawing':
        return {
          icon: <Compass className="h-3.5 w-3.5 text-sky-400" />,
          label: `${payload.spec.type.toUpperCase().replace('-', ' ')} • SCALE ${payload.spec.scale.label}`,
          color: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
        };
      case 'mermaid':
        return {
          icon: <GitFork className="h-3.5 w-3.5 text-emerald-400" />,
          label: 'MERMAID WORKFLOW DIAGRAM',
          color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        };
      case 'svg':
        return {
          icon: <ImageIcon className="h-3.5 w-3.5 text-indigo-400" />,
          label: 'VECTOR GRAPHICS RENDER',
          color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
        };
      default:
        return {
          icon: <Compass className="h-3.5 w-3.5 text-sky-400" />,
          label: 'CAD ENGINE',
          color: 'bg-slate-700 text-slate-300 border-slate-600',
        };
    }
  };

  const badge = getBadge();
  const currentSvg = payload.engine === 'drawing' ? drawingSvgRef.current : activeSvg;

  const renderContent = () => {
    switch (payload.engine) {
      case 'drawing':
        return <DrawingRenderer ref={drawingSvgRef} spec={payload.spec} />;
      case 'mermaid':
        return <MermaidView code={payload.code} onSvgReady={setActiveSvg} />;
      case 'svg':
        return <SvgView code={payload.code} onSvgReady={setActiveSvg} />;
      default:
        return <div className="p-4 text-xs text-slate-400">Unsupported engine</div>;
    }
  };

  return (
    <>
      <div className={`rounded-2xl border border-slate-700/80 bg-slate-950 overflow-hidden shadow-xl my-3 ${className}`}>
        {/* Header Bar */}
        <div className="px-4 py-3 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border ${badge.color}`}>
              {badge.icon}
              {badge.label}
            </span>
            <h4 className="text-xs font-bold text-slate-200 tracking-tight truncate max-w-xs sm:max-w-md">
              {getTitle()}
            </h4>
          </div>

          <DrawToolbar
            payload={payload}
            svgElement={currentSvg}
            onToggleFullscreen={() => setIsFullscreen(true)}
            isFullscreen={false}
          />
        </div>

        {/* Drawing Body */}
        <div className="p-3 bg-slate-100 dark:bg-slate-900/60 overflow-x-auto flex justify-center">
          <div className="w-full max-w-5xl shadow-sm rounded-lg overflow-hidden bg-white">
            {renderContent()}
          </div>
        </div>
      </div>

      {/* Fullscreen Modal View */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-md p-4 sm:p-8 flex flex-col animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 text-white shrink-0">
            <div className="flex items-center gap-3">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-extrabold border ${badge.color}`}>
                {badge.icon}
                {badge.label}
              </span>
              <h3 className="font-bold text-base text-slate-100">{getTitle()}</h3>
            </div>
            <div className="flex items-center gap-3">
              <DrawToolbar
                payload={payload}
                svgElement={currentSvg}
                onToggleFullscreen={() => setIsFullscreen(false)}
                isFullscreen={true}
              />
              <button
                onClick={() => setIsFullscreen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center">
            <div className="w-full max-w-6xl max-h-full bg-white shadow-2xl rounded-xl overflow-auto p-2">
              {renderContent()}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
