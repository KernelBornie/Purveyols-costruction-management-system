import React, { useEffect, useRef, useState, forwardRef } from 'react';
import mermaid from 'mermaid';

interface MermaidViewProps {
  code: string;
  onSvgReady?: (svgEl: SVGSVGElement | null) => void;
}

export const MermaidView = forwardRef<HTMLDivElement, MermaidViewProps>(({ code, onSvgReady }, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    const renderDiagram = async () => {
      if (!containerRef.current || !code.trim()) return;
      setLoading(true);
      setError(null);

      try {
        mermaid.initialize({
          startOnLoad: false,
          theme: 'neutral',
          securityLevel: 'loose',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          themeVariables: {
            primaryColor: '#0284c7',
            primaryTextColor: '#0f172a',
            primaryBorderColor: '#0369a1',
            lineColor: '#64748b',
            secondaryColor: '#f1f5f9',
            tertiaryColor: '#ffffff',
          },
        });

        const id = `mermaid-${Math.random().toString(36).substring(2, 9)}`;
        const cleanCode = code.replace(/```mermaid/g, '').replace(/```/g, '').trim();
        const { svg } = await mermaid.render(id, cleanCode);

        if (!isCancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
          const svgNode = containerRef.current.querySelector('svg');
          if (svgNode) {
            svgNode.style.maxWidth = '100%';
            svgNode.style.height = 'auto';
            if (onSvgReady) onSvgReady(svgNode as unknown as SVGSVGElement);
          }
          setLoading(false);
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.error('Mermaid render error:', err);
          setError(err?.message || 'Failed to render diagram structure.');
          setLoading(false);
        }
      }
    };

    renderDiagram();

    return () => {
      isCancelled = true;
    };
  }, [code, onSvgReady]);

  return (
    <div ref={ref} className="relative min-h-[140px] flex items-center justify-center p-4 overflow-x-auto bg-white dark:bg-slate-900 rounded-xl">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs text-xs font-semibold text-slate-500">
          Generating Diagram Vector...
        </div>
      )}
      {error ? (
        <div className="p-4 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 rounded-xl border border-rose-200 dark:border-rose-900 text-xs w-full">
          <p className="font-bold mb-1">Diagram Syntax Rendering Error:</p>
          <pre className="font-mono text-[10px] whitespace-pre-wrap">{error}</pre>
          <details className="mt-2 text-[10px]">
            <summary className="cursor-pointer font-bold">Show Raw Mermaid Code</summary>
            <pre className="mt-1 p-2 bg-white/50 dark:bg-slate-950 rounded font-mono">{code}</pre>
          </details>
        </div>
      ) : (
        <div ref={containerRef} className="w-full flex justify-center" />
      )}
    </div>
  );
});

MermaidView.displayName = 'MermaidView';
