import React, { useState } from 'react';
import { 
  Download, 
  FileText, 
  FileCode, 
  Layers, 
  Maximize2, 
  Minimize2, 
  Check, 
  Copy,
  FileType
} from 'lucide-react';
import { DrawPayload } from './types';
import { downloadPNG, downloadPDF, downloadSVG, downloadDXF } from './export';

interface DrawToolbarProps {
  payload: DrawPayload;
  svgElement?: SVGSVGElement | null;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
}

export function DrawToolbar({ payload, svgElement, onToggleFullscreen, isFullscreen }: DrawToolbarProps) {
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const getExportName = () => {
    if (payload.engine === 'drawing') return payload.spec.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if ('title' in payload && payload.title) return payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return `purveyols-${payload.engine}-plan`;
  };

  const handleCopySource = () => {
    let text = '';
    if (payload.engine === 'drawing') text = JSON.stringify(payload.spec, null, 2);
    else if (payload.engine === 'mermaid' || payload.engine === 'svg') text = payload.code;
    else text = JSON.stringify(payload, null, 2);

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPNG = async () => {
    if (!svgElement) return;
    setExporting(true);
    try {
      await downloadPNG(svgElement, getExportName(), 300);
    } catch (e) {
      console.error(e);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!svgElement) return;
    setExporting(true);
    try {
      await downloadPDF(svgElement, getExportName());
    } catch (e) {
      console.error(e);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadDXF = () => {
    if (payload.engine !== 'drawing') return;
    downloadDXF(payload.spec, getExportName());
  };

  const handleDownloadSVG = () => {
    if (!svgElement) return;
    downloadSVG(svgElement, getExportName());
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {/* PNG 300 DPI */}
      <button
        onClick={handleDownloadPNG}
        disabled={exporting || !svgElement}
        title="Download 300 DPI High-Resolution Image"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition border border-slate-700 cursor-pointer disabled:opacity-50"
      >
        <Download className="h-3 w-3 text-sky-400" />
        <span>PNG</span>
      </button>

      {/* PDF */}
      <button
        onClick={handleDownloadPDF}
        disabled={exporting || !svgElement}
        title="Download Print-Ready Vector PDF"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition border border-slate-700 cursor-pointer disabled:opacity-50"
      >
        <FileText className="h-3 w-3 text-rose-400" />
        <span>PDF</span>
      </button>

      {/* DXF for AutoCAD (if technical drawing) */}
      {payload.engine === 'drawing' && (
        <button
          onClick={handleDownloadDXF}
          title="Download AutoCAD DXF CAD File"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition border border-slate-700 cursor-pointer"
        >
          <Layers className="h-3 w-3 text-emerald-400" />
          <span>DXF (CAD)</span>
        </button>
      )}

      {/* SVG */}
      <button
        onClick={handleDownloadSVG}
        disabled={!svgElement}
        title="Download Scalable Vector Graphics (SVG)"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition border border-slate-700 cursor-pointer disabled:opacity-50"
      >
        <FileType className="h-3 w-3 text-amber-400" />
        <span>SVG</span>
      </button>

      {/* Copy Code / Spec */}
      <button
        onClick={handleCopySource}
        title="Copy Specification / Source"
        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition border border-slate-700 cursor-pointer"
      >
        {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
        <span className="hidden sm:inline">{copied ? 'Copied' : 'Source'}</span>
      </button>

      {/* Fullscreen Toggle */}
      {onToggleFullscreen && (
        <button
          onClick={onToggleFullscreen}
          title={isFullscreen ? "Exit Fullscreen" : "Inspect Fullscreen"}
          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition border border-slate-700 cursor-pointer ml-1"
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}
